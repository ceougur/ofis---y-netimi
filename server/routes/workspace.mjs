// Ortak çalışma alanı: dosya işlemleri, görevler, mesajlar, raporlar, merkezi notlar ve veri kaynağı.
import { methodInput } from "../lib/pay-method.mjs";
import { NAME_COLUMN, shownColumns, shownRow } from "../lib/dataset.mjs";
import { HttpError, limited, ok, parseJson, readJson, sendBuffer, text } from "../lib/http.mjs";
import { buildXlsx } from "../lib/xlsx-write.mjs";
import { foldName, nameConflict, resolveUserByName } from "../lib/names.mjs";
import { parseAmount, roundMoney } from "../lib/money.mjs";
import { bankForm } from "../lib/bank/module-ref.mjs";
import { posMetaOf } from "../lib/bank/pos.mjs";
import { ownCaseRows } from "../lib/case-page.mjs";
import { canUser } from "../lib/permissions.mjs";
import { waNumber } from "../lib/whatsapp/alici.mjs";
import { rowTitle } from "./trash.mjs";
import { systemClock } from "../lib/clock.mjs";

const CASE_KEY_MAX = 300;

export function registerWorkspaceRoutes(router, { store, bank, auth, access = null, audit, dataset, clientState, config, events, chat, profile, free, trash, plans = () => null, period = null, cash = () => null, bankModule = () => null, now: clock = systemClock, schemaGate = null }) {
  // İş saati (v2.1.0): context.now (config.now).
  const now = () => clock().toISOString();
  // KTA-POS2 (S-KTAPOS-2 = A; göç 67): yıl sonu devrinin bekleyen POS izi (kayıt tahsilatı, devir_role 'pos') kayıt tahsilatı DEĞİL — ≤K kayıt tahsilatları gibi (budandı; 336.90
  // açılışı payment_openings'te) kayıt ekranlarında / sayımlarda yok. Para okuyucuları (lib/bank/money-lines.mjs, POS) izi POS kaydının karşılığı olarak okur. Sütun yoksa koşul yok.
  const paymentTrace = (alias, glue = "AND") => (store.all("PRAGMA table_info(payments)").some(column => column.name === "devir_role") ? ` ${glue} ${alias}devir_role = ''` : "");
  // Görev kişiye kimliğiyle bağlıysa yalnızca kimlik belirler (ad değiştirerek başkasının görevi görülemez);
  // serbest yazılmış, kişiye bağlanamamış eski görevlerde ad eşleşmesi geçerlidir.
  const assignedTo = (user, task) => {
    const assigneeId = task.assigneeId ?? task.assignee_id ?? null;
    return assigneeId ? assigneeId === user.id : Boolean(foldName(task.assignee)) && foldName(task.assignee) === foldName(user.display_name);
  };
  const ownTask = (user, task) => assignedTo(user, task) || (task.actorId ?? task.created_by) === user.id;
  const visibleTasks = (user, rows) => (canUser(user, "tasks.viewAll") ? rows : rows.filter(row => ownTask(user, row)));
  // Diğer bilgisayarlardaki açık ekranlar değişikliği anında görsün (işlemi yapan hariç; onun ekranı zaten güncel).
  const changed = (user, kind, detail = {}, users = null) => {
    // Tablo görünümünü değiştiren işlemler (düzeltme, silme, geri alma, yeni kayıt, kaynak) analizi de eskitir.
    if (kind === "records" || kind === "source") profile?.invalidate();
    // Veri oturumuna özgü değişiklikler oturum anahtarını taşır; başka oturumdaki ekranlar boşuna yenilenmez (v2.0.1).
    const scoped = kind === "records" || kind === "source" ? { datasetKey: dataset.currentKey() } : {};
    return events?.publish("workspace.changed", { kind, actorId: user.id, actorName: user.display_name, ...scoped, ...detail }, { except: user.id, users });
  };
  // Sayfa şeridindeki kayıt sayısı (2.0.25 gözden geçirme): sekme gizlenince/geri gelince aynı kullanıcının öbür pencereleri
  // dahil bütün açık ekranlar şeridi yeniler ("source" olayı işlemi yapan kullanıcıya gitmez).
  const pageCounts = user => events?.publish("workspace.changed", { kind: "sessions", counts: true, actorId: user.id, actorName: user.display_name });
  // Görev olayları (başlık, atanan) yalnızca o görevi görebilenlere gider: tüm görevleri görme yetkisi olanlar,
  // görevin atandığı ve görevi oluşturan kişi. Personel başkalarının görevlerini canlı kanaldan da öğrenemez.
  const taskAudience = task => store.all("SELECT id, role, role_key, grants_json, display_name FROM users WHERE active = 1 AND deleted_at IS NULL")
    .filter(member => (access ? access.can(member, "tasks.viewAll") : canUser(member, "tasks.viewAll")) || ownTask(member, task))
    .map(member => member.id);
  const newId = prefix => auth.newId(prefix);
  const caseKeyOf = (value, label = "Dosya kimliği") => {
    const key = limited(value, CASE_KEY_MAX, label);
    if (!key) throw new HttpError(400, `${label} gerekli.`);
    return key;
  };
  // 31e İNCELE + tur 7 N6: bayat "satir:" anahtarına kayıt bağı yazımı 409 record-gone (dataset.liveKey; belge yüklemesi de: routes/documents.mjs).
  const liveCaseKey = key => (dataset?.liveKey ? dataset.liveKey(key) : key);
  // v1.5.0: tek ve kalıcı çalışma verisi var; arayüzün gönderdiği kaynak adı ne olursa olsun düzeltmeler, silmeler ve
  // yeni kayıtlar ona bağlanır (güncelleme sırasında açık kalan eski sayfalar eski kaynak adını gönderse bile).
  const sourceNameOf = () => dataset.currentKey();

  const paymentInput = body => {
    const amount = parseAmount(body.amount);
    if (!Number.isFinite(amount) || amount <= 0 || amount > 1e12) throw new HttpError(400, "Geçerli bir tahsilat tutarı gerekli.");
    // v2.0.26 (A1): tarih Kasa, cari, stok ve taksitle aynı kurala bağlı (lib/period.mjs): geçersiz tarih 400, ileri tarih 400,
    // kilitli dönem 409 "period-locked". Önceden yalnız mutabakat kapısı yakalıyordu ve kullanıcı nedeni belirsiz bir 409
    // görüyordu; "2025-02-30" gibi takvimde olmayan gün de geçiyordu. Tarih boş bırakılırsa bugün (eski davranış).
    const raw = text(body.date);
    const date = period
      ? period.movementDate(raw ? { date: raw } : {}, { label: "Tahsilat Tarihi" })
      : raw || clock.today();
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || Number.isNaN(new Date(date).getTime())) throw new HttpError(400, "Geçerli bir tahsilat tarihi gerekli.");
    return { amount: roundMoney(amount), date };
  };
  // Kasa etkisi (eksi bakiye denetimi): kayıt tahsilatı her zaman Kasa'ya/bankaya giriştir.
  const cashSide = payment => (payment ? { kind: "in", amount: payment.amount, method: payment.method || "cash", date: payment.date } : null);
  // 2.4.5 madde 1 (K1; ürün sahibi: "tablo verisinden hiçbir para kaydı doğmaz"): tablodaki kayıttan yeni tahsilat ve eski kayıt tahsilatının düzeltmesi
  // KAPALI → 410 "case-payments-closed"; tahsilat Cari'den girilir. Silme (→ Silinenler) ve Silinenler'den geri yükleme AÇIK (eski veri düzeltilebilsin); eski
  // satırlar Kasa'da, Banka'da ve defterde (A 602) aynen durur. Kapı her şeyden ÖNCE (yalnız oturum denetiminden sonra): yetki, gövde, tarih, istek kimliği
  // yinelemesi (bank.post) ona ulaşmaz — anahtar açıkken işlenmiş bir isteğin yinelemesi de 410 alır, veri değişmez. Anahtar yalnız testlerde açık (config.mjs).
  const casePaymentsOpen = config?.legacyCasePayments === true;
  const assertCasePaymentsOpen = req => {
    auth.requireUser(req);
    if (!casePaymentsOpen) throw new HttpError(410, "Kayıt tahsilatı kapatıldı; tahsilat Cari'den girilir.", { code: "case-payments-closed" });
  };


  // ---- Geriye dönük uyumlu toplu durum ----
  router.get("/api/workspace/state", async ({ req, res }) => {
    const user = auth.requireUser(req);
    const rows = sql => store.all(sql);
    const records = rows("SELECT id, case_key AS caseKey, source_name AS sourceName, values_json AS valuesJson, version, created_at AS createdAt, updated_at AS updatedAt FROM records ORDER BY created_at DESC")
      .map(({ valuesJson, ...row }) => ({ ...row, values: parseJson(valuesJson) }));
    ok(res, {
      activeUser: { id: user.id, name: user.display_name, role: user.role, active: true },
      users: rows("SELECT id, username, display_name AS name, role, active FROM users ORDER BY display_name"),
      cases: records.slice().sort((a, b) => (a.updatedAt < b.updatedAt ? 1 : -1)),
      records,
      overrides: rows(`SELECT o.id, o.case_key AS caseKey, o.source_name AS sourceName, o.field, o.value, o.version, o.updated_by AS updatedBy, COALESCE(u.display_name, '') AS actorName, o.updated_at AS updatedAt FROM overrides o LEFT JOIN users u ON u.id = o.updated_by ORDER BY o.updated_at DESC`),
      deletedRecords: rows(`SELECT d.id, d.case_key AS caseKey, d.source_name AS sourceName, d.deleted_by AS deletedBy, COALESCE(u.display_name, '') AS actorName, d.deleted_at AS deletedAt FROM deleted_records d LEFT JOIN users u ON u.id = d.deleted_by ORDER BY d.deleted_at DESC`),
      // Mesajlar artık sohbetten ve yalnızca kişinin taraf olduğu yazışmalardan gelir (eski tablo herkese açıktı).
      messages: chat.legacyList(user, 100),
      tasks: visibleTasks(user, rows(`SELECT t.id, t.title, t.case_key AS caseKey, COALESCE(a.display_name, t.assignee) AS assignee, t.assignee_id AS assigneeId, t.due_date AS dueDate, t.priority, t.status, t.created_by AS actorId, COALESCE(u.display_name, '') AS actorName, t.created_at AS createdAt, t.completed_at AS completedAt, t.completed_by AS completedBy, COALESCE(c.display_name, t.completed_by) AS completedByName FROM tasks t LEFT JOIN users u ON u.id = t.created_by LEFT JOIN users c ON c.id = t.completed_by LEFT JOIN users a ON a.id = t.assignee_id ORDER BY t.created_at DESC`)),
      notes: rows(`SELECT n.id, n.case_key AS caseKey, n.note, n.created_by AS actorId, COALESCE(u.display_name, '') AS actorName, n.created_at AS createdAt FROM notes n LEFT JOIN users u ON u.id = n.created_by ORDER BY n.created_at DESC`),
      phones: rows(`SELECT p.id, p.case_key AS caseKey, p.phone, p.label, p.created_by AS actorId, COALESCE(u.display_name, '') AS actorName, p.created_at AS createdAt FROM phones p LEFT JOIN users u ON u.id = p.created_by ORDER BY p.created_at DESC`),
      // KTA-POS2 (S-KTAPOS-2 = A; göç 67): devrin bekleyen POS izi (devir_role 'pos') kayıt tahsilatı değil — ≤K kayıt tahsilatları gibi görünmez.
      payments: rows(`SELECT p.id, p.case_key AS caseKey, p.amount, p.date, p.note, p.created_by AS actorId, COALESCE(u.display_name, '') AS actorName, p.created_at AS createdAt FROM payments p LEFT JOIN users u ON u.id = p.created_by${paymentTrace("p.", "WHERE")} ORDER BY p.created_at DESC`),
      liens: rows(`SELECT l.id, l.case_key AS caseKey, l.title, l.placed_at AS placedAt, l.expires_at AS expiresAt, l.status, l.created_by AS actorId, COALESCE(u.display_name, '') AS actorName, l.created_at AS createdAt FROM liens l LEFT JOIN users u ON u.id = l.created_by ORDER BY l.created_at DESC`),
      events: canUser(user, "audit.view")
        ? rows("SELECT id, type, entity_id AS entityId, actor_id AS actorId, actor_name AS actorName, payload_json AS payloadJson, created_at AS createdAt FROM audit_events ORDER BY created_at DESC LIMIT 500").map(({ payloadJson, ...row }) => ({ ...row, payload: parseJson(payloadJson) }))
        : [],
    });
  });

  router.post("/api/workspace/profile", async ({ req, res }) => {
    const user = auth.requireUser(req);
    const body = await readJson(req);
    const name = limited(body.name, 120, "Ad soyad");
    if (!name) throw new HttpError(400, "Personel adı gerekli.");
    const conflict = nameConflict(store, { name, exceptId: user.id });
    if (conflict) throw new HttpError(409, conflict);
    store.run("UPDATE users SET display_name = ?, updated_at = ? WHERE id = ?", name, now(), user.id);
    audit({ ...user, display_name: name }, "profile.updated", user.id, { name });
    ok(res, { id: user.id, name, role: user.role });
  });

  router.get("/api/workspace/users", async ({ req, res }) => {
    auth.requireUser(req);
    // Özel rol (v2.0.10) adıyla gelir; yerleşik rolün adı arayüzde sektöre göre verilir.
    ok(res, store.all("SELECT id, display_name AS name, role, role_key FROM users WHERE active = 1 AND deleted_at IS NULL ORDER BY display_name COLLATE NOCASE").map(({ role_key: roleKey, ...row }) => ({ ...row, roleLabel: access?.labelOf({ role_key: roleKey }) || "" })));
  });

  // ---- Kaynak satırları: yeni kayıt, silme, hücre düzeltme ----
  // sheet: kaydın eklendiği sekme (v1.7.0). Kayıt o sekmede görünür; sekme sonradan kaldırılırsa alanlarının en çok
  // örtüştüğü sekmeye yerleşir (dataset.view).
  const createRecord = (user, source, values, requestedKey, sheet = "") => {
    const clean = {};
    for (const [key, value] of Object.entries(values || {}).slice(0, 500)) {
      const name = String(key).trim().slice(0, 200);
      const content = String(value ?? "").trim().slice(0, 20_000);
      if (name && !name.startsWith("__") && content) clean[name] = content;
    }
    if (!Object.keys(clean).length) throw new HttpError(400, "En az bir bilgi girilmelidir.");
    // Form görünen sekme adını gönderir; kayıt asıl (Excel'deki) sekme adıyla saklanır (v2.0.2).
    const tab = String((dataset.originalTab ? dataset.originalTab(String(sheet || "").trim()) : sheet) || "").trim().slice(0, 200);
    // Kayıt Adı (2.5.4): programın ad sütununa ya da Excel'in kendi KAYIT ADI sütununa yazılır.
    let nameOf = null;
    if (clean[NAME_COLUMN]) {
      const { [NAME_COLUMN]: name, ...rest } = clean;
      nameOf = () => {
        const field = dataset.nameField(user, { values: { ...rest, ...(tab ? { __sheet: tab } : {}) }, value: name });
        if (field === NAME_COLUMN) return;
        delete clean[NAME_COLUMN];
        clean[field] = name;
      };
    }
    // Kimlik: verinin kimlik kolonu (1.6.0, ör. "HASTA NO"), yoksa dosya numarası kolonları, o da yoksa yeni kimlik.
    const identity = dataset.identity?.();
    const identityValue = identity?.mode === "column" ? String(clean[identity.column] || "").trim().replace(/\s+/g, " ") : "";
    const fallbackKey = identityValue || clean.ESAS || clean["DOSYA NO"] || clean["Dosya No"] || clean["Dosya no"];
    const key = limited(requestedKey || fallbackKey || newId("case"), CASE_KEY_MAX, "Kayıt kimliği");
    if (store.get("SELECT id FROM records WHERE source_name = ? AND case_key = ?", source, key) || store.get("SELECT 1 AS found FROM dataset_rows WHERE dataset_key = ? AND case_key = ? LIMIT 1", source, key)) {
      throw new HttpError(409, `"${key}" kimlikli bir kayıt tabloda zaten var.`);
    }
    nameOf?.();
    const recordId = newId("record");
    const timestamp = now();
    const stored = tab ? { ...clean, __sheet: tab } : clean;
    store.run("INSERT INTO records (id, source_name, case_key, values_json, created_by, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?)", recordId, source, key, JSON.stringify(stored), user.id, timestamp, timestamp);
    audit(user, "source.row.created", recordId, { sourceName: source, caseKey: key, ...(tab ? { sheet: tab } : {}) });
    changed(user, "records", { caseKey: key });
    return { id: recordId, sourceName: source, caseKey: key, values: clean, sheet: tab, createdAt: timestamp };
  };

  router.get("/api/workspace/records", async ({ req, res, url }) => {
    auth.requireUser(req);
    const source = text(url.searchParams.get("sourceName")) ? dataset.currentKey() : "";
    const rows = store.all("SELECT id, source_name AS sourceName, case_key AS caseKey, values_json AS valuesJson, version, created_at AS createdAt, updated_at AS updatedAt FROM records WHERE (? = '' OR source_name = ?) ORDER BY created_at DESC", source, source);
    ok(res, rows.map(({ valuesJson, ...row }) => ({ ...row, values: parseJson(valuesJson) })));
  });

  router.post("/api/workspace/records", async ({ req, res }) => {
    const user = auth.requirePermission(req, "records.create");
    const body = await readJson(req);
    // Serbest sayfada "Yeni kayıt": sayfanın ilk boş satırına yazılır (v2.0.1).
    const freeRecord = free && text(body.sheet) ? free.addRecord(user, text(body.sheet), body.values) : null;
    if (freeRecord) {
      changed(user, "records", { caseKey: freeRecord.caseKey });
      return ok(res, { caseKey: freeRecord.caseKey, sheet: text(body.sheet) });
    }
    ok(res, createRecord(user, sourceNameOf(body), body.values, text(body.caseKey || body.case_key), text(body.sheet)));
  });

  // v1.0.0 "Yeni kayıt" penceresinin sabit alanları için uyumluluk ucu.
  router.post("/api/workspace/cases", async ({ req, res }) => {
    const user = auth.requirePermission(req, "records.create");
    const body = await readJson(req);
    const values = { "DOSYA NO": body.caseKey, "BORÇLU": body.client, "ALACAKLI": body.creditor, "İCRA DAİRESİ": body.court, "TELEFON": body.phone };
    ok(res, createRecord(user, sourceNameOf(body), values, text(body.caseKey)));
  });

  // ---- Sekmeler (v2.0.2): kalemle yeniden adlandırma ve silme (gizleme; Yönetim → Silinenler'den geri gelir) ----
  router.post("/api/workspace/tabs/rename", async ({ req, res }) => {
    const user = auth.requirePermission(req, "sources.manage");
    const body = await readJson(req);
    const result = dataset.renameTab(user, text(body.tab).slice(0, 300), body.name);
    changed(user, "source", { tab: result.name });
    ok(res, result);
  });
  router.post("/api/workspace/tabs/hide", async ({ req, res }) => {
    const user = auth.requirePermission(req, "sources.manage");
    const body = await readJson(req);
    const result = dataset.hideTab(user, text(body.tab).slice(0, 300));
    changed(user, "source", { tab: result.name });
    pageCounts(user);
    ok(res, result);
  });
  router.post("/api/workspace/tabs/unhide", async ({ req, res }) => {
    const user = auth.requirePermission(req, "sources.manage");
    const body = await readJson(req);
    const result = dataset.unhideTab(user, text(body.original).slice(0, 300));
    changed(user, "source", { tab: result.name });
    pageCounts(user);
    ok(res, result);
  });

  // ---- Sütunlar (v2.0.6): ortadaki tabloda bir sütunun tamamını ekleme ve silme (silme gizlemedir; Silinenler'den geri gelir) ----
  // Sekmenin görünen sütunları (sıralı) ve her sütunda dolu hücre sayısı.
  async function tabColumnsOf(tab) {
    const key = dataset.layoutTab(tab);
    const view = await dataset.view();
    const rows = view.rows.filter(row => String(row.__hofSheet || row.__sheet || "") === key).map(row => shownRow(row, view.columns));
    const filled = new Map(shownColumns(rows, view.columns).map(column => [column, 0]));
    for (const row of rows) {
      for (const [column, value] of Object.entries(row)) {
        if (column.startsWith("__") || !column.trim()) continue;
        if (!filled.has(column)) filled.set(column, 0);
        if (String(value ?? "").trim()) filled.set(column, filled.get(column) + 1);
      }
    }
    return { key, columns: [...filled.keys()], filled };
  }
  // 2.5.5 E2: sütun ekleme / gizleme / geri alma tabloyu değiştirir → "records" (açık ekranlar tabloyu yeniler; "source" yalnız sekme ve kaynak bilgisidir).
  router.post("/api/workspace/columns/add", async ({ req, res }) => {
    const user = auth.requirePermission(req, "sources.manage");
    const body = await readJson(req);
    const tab = text(body.tab).slice(0, 300);
    const { columns } = await tabColumnsOf(tab);
    const aliases = Object.values(profile?.profile?.().columns || {});
    const result = dataset.addColumn(user, { tab, after: text(body.after).slice(0, 200), name: body.name, existing: columns, reserved: aliases });
    changed(user, "records", { column: result.name });
    ok(res, result);
  });
  router.post("/api/workspace/columns/hide", async ({ req, res }) => {
    const user = auth.requirePermission(req, "sources.manage");
    const body = await readJson(req);
    const tab = text(body.tab).slice(0, 300);
    const column = text(body.column).slice(0, 200);
    const { columns, filled } = await tabColumnsOf(tab);
    const result = dataset.hideColumn(user, { tab, column, existing: columns, filled: filled.get(column) || 0 });
    changed(user, "records", { column });
    ok(res, { ...result, filled: filled.get(column) || 0 });
  });
  router.post("/api/workspace/columns/unhide", async ({ req, res }) => {
    const user = auth.requirePermission(req, "sources.manage");
    const body = await readJson(req);
    const result = dataset.unhideColumn(user, { tab: text(body.tab).slice(0, 300), column: text(body.column).slice(0, 200) });
    changed(user, "records", { column: result.column });
    ok(res, result);
  });

  // Sütun sırası (2.5.4 MI-1): sekme başına, bütün bilgisayarlarda; yalnız yönetici değiştirir. order null → Excel / Sheets sırası.
  router.post("/api/workspace/columns/order", async ({ req, res }) => {
    const user = auth.requirePermission(req, "sources.manage");
    const body = await readJson(req);
    const result = dataset.setColumnOrder(user, { tab: text(body.tab).slice(0, 300), order: body.order, expected: body.expected });
    changed(user, "records", {});
    ok(res, result);
  });

  router.get("/api/workspace/deleted", async ({ req, res, url }) => {
    auth.requireUser(req);
    const source = text(url.searchParams.get("sourceName")) ? dataset.currentKey() : "";
    ok(res, store.all(`SELECT d.id, d.case_key AS caseKey, d.source_name AS sourceName, d.deleted_by AS deletedBy, COALESCE(u.display_name, '') AS actorName, d.deleted_at AS deletedAt FROM deleted_records d LEFT JOIN users u ON u.id = d.deleted_by WHERE (? = '' OR d.source_name = ?) ORDER BY d.deleted_at DESC`, source, source));
  });

  // 2.5.7 K1: silinen kaydın kullanıcının yazdığı adı izde durur (satır sonradan tablodan kalkarsa da okunur).
  const rowNameOf = (source, key) => {
    const row =
      store.get("SELECT tab, values_json AS valuesJson FROM dataset_rows WHERE dataset_key = ? AND case_key = ? LIMIT 1", source, key) ||
      store.get("SELECT '' AS tab, values_json AS valuesJson FROM records WHERE source_name = ? AND case_key = ?", source, key);
    const values = row ? parseJson(row.valuesJson) : null;
    return (values && dataset?.recordNames?.([{ datasetKey: source, key, tab: row.tab || values.__sheet || "", values }])[0]) || rowTitle(values);
  };
  router.post("/api/workspace/deleted", async ({ req, res }) => {
    const user = auth.requirePermission(req, "records.delete");
    const body = await readJson(req);
    const source = sourceNameOf(body);
    const key = caseKeyOf(body.caseKey || body.case_key, "Silinecek kayıt kimliği");
    if (free?.isFreeKey(key)) throw new HttpError(400, "Serbest sayfanın satırı sayfanın kendi × düğmesiyle silinir.");
    const existing = store.get("SELECT id FROM deleted_records WHERE source_name = ? AND case_key = ?", source, key);
    const recordId = existing?.id || newId("deleted");
    store.run("INSERT INTO deleted_records (id, source_name, case_key, deleted_by, deleted_at) VALUES (?, ?, ?, ?, ?) ON CONFLICT(source_name, case_key) DO UPDATE SET deleted_by = excluded.deleted_by, deleted_at = excluded.deleted_at", recordId, source, key, user.id, now());
    audit(user, "source.row.deleted", recordId, { sourceName: source, caseKey: key, name: rowNameOf(source, key) });
    changed(user, "records", { caseKey: key });
    ok(res, { id: recordId, sourceName: source, caseKey: key });
  });

  router.post("/api/workspace/deleted/restore", async ({ req, res }) => {
    const user = auth.requirePermission(req, "records.delete");
    const body = await readJson(req);
    const source = sourceNameOf(body);
    const key = caseKeyOf(body.caseKey, "Geri alınacak kayıt kimliği");
    const removed = store.run("DELETE FROM deleted_records WHERE source_name = ? AND case_key = ?", source, key).changes;
    if (!removed) throw new HttpError(404, "Silinmiş kayıt bulunamadı.");
    audit(user, "source.row.restored", key, { sourceName: source, caseKey: key });
    changed(user, "records", { caseKey: key });
    ok(res, true);
  });

  router.get("/api/workspace/overrides", async ({ req, res, url }) => {
    auth.requireUser(req);
    const source = text(url.searchParams.get("sourceName")) ? dataset.currentKey() : "";
    const key = text(url.searchParams.get("caseKey"));
    // Serbest sayfa satırı: alanların ham değerleri (formüller "=..." olarak) doğrudan hücrelerden.
    if (key && free?.isFreeKey(key)) return ok(res, free.rawByKey(key));
    ok(res, store.all(`SELECT o.id, o.case_key AS caseKey, o.source_name AS sourceName, o.field, o.value, o.version, o.updated_by AS updatedBy, COALESCE(u.display_name, '') AS actorName, o.updated_at AS updatedAt FROM overrides o LEFT JOIN users u ON u.id = o.updated_by WHERE (? = '' OR o.source_name = ?) AND (? = '' OR o.case_key = ?) ORDER BY o.updated_at DESC`, source, source, key, key));
  });

  router.post("/api/workspace/overrides", async ({ req, res }) => {
    const user = auth.requirePermission(req, "records.edit");
    const body = await readJson(req);
    const source = sourceNameOf(body);
    const key = liveCaseKey(caseKeyOf(body.caseKey || body.case_key, "Dosya kimliği"));
    let field = limited(body.field, 200, "Alan adı");
    if (!field) throw new HttpError(400, "Dosya ve alan bilgisi gerekli.");
    // "__sheet", "__hofKey" gibi iç alanlar düzenlenemez (kaydı başka sekmeye taşıyamaz).
    if (String(field).trim().startsWith("__")) throw new HttpError(400, "Bu alan düzenlenemez.");
    const value = limited(body.value ?? "", 20_000, "Değer");
    // Serbest sayfanın satırı: düzeltme doğrudan hücreye yazılır (tek doğru kaynak sayfanın kendisidir).
    if (free?.isFreeKey(key)) {
      const sheet = free.setByField(user, key, field, value);
      changed(user, "records", { caseKey: key, free: sheet.id });
      return ok(res, { id: key, version: 0, free: sheet.id });
    }
    // Kayıt Adı (2.5.4): sekmenin ad sütununa çözülür; sütun da ad da yoksa yazılacak bir şey yoktur.
    if (field === NAME_COLUMN) {
      field = dataset.nameField(user, { caseKey: key, value });
      if (!field) return ok(res, { id: null, version: 0 });
    }
    const old = store.get("SELECT id, value, version, updated_by, updated_at FROM overrides WHERE source_name = ? AND case_key = ? AND field = ?", source, key, field);
    const expectedVersion = body.expectedVersion == null ? null : Number(body.expectedVersion);
    // Değer tabanlı iyimser kilit (v2.0.2): istemci ekranda gördüğü değeri "previous" olarak gönderir; o arada başkası
    // değiştirdiyse (düzeltme ya da kaynak) üzerine yazılmaz, 409 ile güncel değer ve kim/ne zaman döner.
    if (typeof body.previous === "string" && !body.force) {
      const current = old ? old.value : dataset.baseValue?.(key, field);
      if (current !== null && current !== undefined && current !== body.previous) {
        const by = old?.updated_by ? store.get("SELECT display_name AS name FROM users WHERE id = ?", old.updated_by)?.name || "" : "";
        throw new HttpError(409, `Bu alan siz bakarken değişti${by ? ` (${by})` : ""}. Güncel değer: “${current}”.`, { code: "CONFLICT", currentValue: current, by, at: old?.updated_at || null });
      }
    }
    if (old && expectedVersion !== null && old.version !== expectedVersion) throw new HttpError(409, "Bu alan başka bir kullanıcı tarafından değiştirildi. Sayfayı yenileyip tekrar deneyin.", { code: "CONFLICT", currentValue: old.value, currentVersion: old.version });
    const itemId = old?.id || newId("override");
    const version = (old?.version || 0) + 1;
    store.run("INSERT INTO overrides (id, source_name, case_key, field, value, version, updated_by, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?) ON CONFLICT(source_name, case_key, field) DO UPDATE SET value = excluded.value, version = excluded.version, updated_by = excluded.updated_by, updated_at = excluded.updated_at", itemId, source, key, field, value, version, user.id, now());
    audit(user, "source.cell.updated", itemId, { sourceName: source, caseKey: key, field, previousValue: old?.value || "", value, version, action: text(body.action) || undefined });
    changed(user, "records", { caseKey: key });
    ok(res, { id: itemId, version });
  });

  // İşaretlenen hata kaydı için "Sorun yok" (v2.0.2).
  router.post("/api/workspace/records/:key/unflag", async ({ req, res, params }) => {
    const user = auth.requirePermission(req, "records.edit");
    const result = dataset.unflag(user, decodeURIComponent(params.key));
    profile?.invalidate?.();
    changed(user, "records", { caseKey: result.key });
    ok(res, result);
  });

  // ---- Dosya işlemleri ----
  router.get("/api/workspace/cases/:key/activity", async ({ req, res, params }) => {
    const user = auth.requireUser(req);
    const key = caseKeyOf(params.key);
    const list = (sql, type, ...args) => store.all(sql, key, ...args).map(row => ({ ...row, type }));
    // Taksit Kartlarını Görme yetkisi olmayana kartın hareketleri gösterilmez (aşağıdaki cari hareketleriyle aynı kural).
    const planEntries = canUser(user, "plans.view") && plans()?.entriesForCase ? plans().entriesForCase(key, dataset.currentKey()) : [];
    // 2.4.3 (keşif A2): kayıt bir cariye bağlıysa kayıt kartından girilen tahsilat cari defterine yazılır (hof-workspace.js actions.payment);
    // o carinin tahsilat ve ödemeleri de kişinin geçmişinde görünür ve Toplam Tahsilat'a girer (önceden geçmişte yalnız not görünüyordu).
    // Bağ /cases/:key/account ile aynı kuralla (açık veri oturumu) bulunur; Cari Görüntüleme yetkisi olmayana gösterilmez.
    const linkedAccount = canUser(user, "accounts.view") ? store.get("SELECT id, ref_no AS refNo, name FROM accounts WHERE deleted_at IS NULL AND case_key = ? AND case_source = ? ORDER BY created_at LIMIT 1", key, dataset.currentKey()) : null;
    // 2.4.9 UI tur A (ORTA-1): "Kredi Kartına İade" satırı (giriş + kart yolu + bağı bir Kredi Kartı hesabı; cari kartındaki cardRefund işaretiyle aynı
    // tanım) geçmişte "POS" değil "Kredi Kartına İade" yazsın. Kart hesapları bir kez okunur (yalnız kart yollu giriş varsa).
    let cardIds = null;
    const cardAccountIds = () => {
      if (cardIds) return cardIds;
      try {
        cardIds = new Set(store.all("SELECT id FROM bank_accounts WHERE kind = 'card'").map(row => row.id));
      } catch {
        cardIds = new Set(); // banka tabloları yoksa (göç öncesi veri)
      }
      return cardIds;
    };
    const accountEntries = linkedAccount
      ? store
          .all(
            `SELECT e.id, e.kind, e.amount, e.date, e.note, e.method, e.fin_ref AS finRef, e.receipt_no AS receiptNo, e.created_by AS actorId, e.created_at AS createdAt, e.updated_at AS updatedAt, COALESCE(u.display_name, '') AS actorName
             FROM account_entries e LEFT JOIN users u ON u.id = e.created_by WHERE e.account_id = ? AND e.kind IN ('in', 'out')`,
            linkedAccount.id,
          )
          .map(({ finRef, ...entry }) => ({ ...entry, ...(entry.kind === "in" && entry.method === "card" && cardAccountIds().has(finRef) ? { cardRefund: true } : {}), type: "account-entry", accountId: linkedAccount.id, accountRefNo: linkedAccount.refNo || "", accountName: linkedAccount.name }))
      : [];
    // Başka sayfada aynı Dosya No'lu kişiye yazılan not, telefon ve haciz burada görünmez; kime ait olduğu bilinmeyen satır "unsure" ile gelir (S-258-21). Eski kayıt tahsilatının
    // sayfası hiç yazılmamıştır: satır kalır, Toplam Tahsilat değişmez.
    const own = ownCaseRows(store, dataset, { key, page: sourceNameOf() });
    const items = [
      // 2.3.0 İz 5.6: not / telefon / haciz satırları düzeltilip silinebilir; düzeltme izi (updatedAt, updatedByName) tahsilattaki gibi.
      ...own(list(`SELECT n.id, n.note AS text, n.created_at AS createdAt, n.updated_at AS updatedAt, COALESCE(u.display_name, '') AS actorName, COALESCE(e.display_name, '') AS updatedByName FROM notes n LEFT JOIN users u ON u.id = n.created_by LEFT JOIN users e ON e.id = n.updated_by WHERE n.case_key = ?`, "note")),
      ...own(list(`SELECT p.id, p.phone, p.label, p.created_at AS createdAt, p.updated_at AS updatedAt, COALESCE(u.display_name, '') AS actorName, COALESCE(e.display_name, '') AS updatedByName FROM phones p LEFT JOIN users u ON u.id = p.created_by LEFT JOIN users e ON e.id = p.updated_by WHERE p.case_key = ?`, "phone")),
      ...own(list(`SELECT p.id, p.amount, p.date, p.note, p.method, p.fin_ref AS finRef, p.created_by AS actorId, p.created_at AS createdAt, p.updated_at AS updatedAt, COALESCE(u.display_name, '') AS actorName, COALESCE(e.display_name, '') AS updatedByName FROM payments p LEFT JOIN users u ON u.id = p.created_by LEFT JOIN users e ON e.id = p.updated_by WHERE p.case_key = ?${paymentTrace("p.")}`, "payment")),
      ...own(list(`SELECT l.id, l.title, l.placed_at AS placedAt, l.expires_at AS expiresAt, l.status, l.created_at AS createdAt, l.updated_at AS updatedAt, COALESCE(u.display_name, '') AS actorName, COALESCE(e.display_name, '') AS updatedByName FROM liens l LEFT JOIN users u ON u.id = l.created_by LEFT JOIN users e ON e.id = l.updated_by WHERE l.case_key = ?`, "lien")),
      // Dosya geçmişindeki görevler de görev yetkisine uyar (personel yalnızca kendi görevlerini görür). Başka sayfada aynı Dosya No'lu kişiye verilen görev burada görünmez.
      ...visibleTasks(user, list(`SELECT t.id, t.title, COALESCE(a.display_name, t.assignee) AS assignee, t.assignee_id AS assigneeId, t.due_date AS dueDate, t.priority, t.status, t.created_by AS actorId, t.created_at AS createdAt, COALESCE(u.display_name, '') AS actorName FROM tasks t LEFT JOIN users u ON u.id = t.created_by LEFT JOIN users a ON a.id = t.assignee_id WHERE t.case_key = ? AND t.case_source IN ('', ?)`, "task", sourceNameOf())),
      // Kayda bağlı taksit kartlarının tahsilat ve ödemeleri (v2.0.6): karttan girilen tahsilat kişinin geçmişinde de görünür.
      ...planEntries.map(entry => ({ ...entry, type: "plan-entry" })),
      ...accountEntries,
      // v2.0.1: eskiden yeniye (yeni eklenen en altta), tıpkı bir defter gibi.
    ].sort((a, b) => (a.createdAt < b.createdAt ? -1 : a.createdAt > b.createdAt ? 1 : 0));
    const totals = store.get(`SELECT COALESCE(SUM(amount), 0) AS paid FROM payments WHERE case_key = ?${paymentTrace("")}`, key);
    const planPaid = planEntries.reduce((sum, entry) => sum + (entry.kind === "in" ? entry.amount : -entry.amount), 0);
    const accountPaid = accountEntries.reduce((sum, entry) => sum + (entry.kind === "in" ? entry.amount : -entry.amount), 0);
    ok(res, { caseKey: key, items, paidTotal: Math.round((totals.paid + planPaid + accountPaid) * 100) / 100, planPaid: Math.round(planPaid * 100) / 100, accountPaid: Math.round(accountPaid * 100) / 100, account: linkedAccount ? { id: linkedAccount.id, refNo: linkedAccount.refNo || "", name: linkedAccount.name } : null });
  });

  router.post("/api/workspace/cases/:key/notes", async ({ req, res, params }) => {
    const user = auth.requirePermission(req, "notes.write");
    const body = await readJson(req);
    const key = liveCaseKey(caseKeyOf(params.key));
    const note = limited(body.note, 5000, "Not");
    if (!note) throw new HttpError(400, "Not metni gerekli.");
    const itemId = newId("note");
    store.run("INSERT INTO notes (id, case_key, note, created_by, created_at) VALUES (?, ?, ?, ?, ?)", itemId, key, note, user.id, now());
    audit(user, "case.note.created", itemId, { caseKey: key, caseSource: sourceNameOf() });
    changed(user, "activity", { caseKey: key });
    ok(res, { id: itemId });
  });

  // Türk numarası yalın rakamlarıyla saklanır. Yurt dışı numara yazıldığı gibi durur (S-258-103 = A): sondaki not ("(2)", "dahili 12") ancak ayracıyla ayırt edilir; baştaki 00 kartta tanınmadığı
  // için + olur.
  const casePhone = value => {
    const raw = text(value);
    const plain = raw.replace(/[^\d+]/g, "");
    if (plain.length < 7 || plain.length > 20) throw new HttpError(400, "Geçerli bir telefon numarası gerekli.");
    const foreign = /^[^\d+]*(?:\+|00)[\s(]*(?!90)[1-9]/.test(raw) && !waNumber(raw).wa.startsWith("90");
    return foreign ? limited(raw.replace(/^([^\d+]*)00/, "$1+"), 60, "Telefon") : plain;
  };
  router.post("/api/workspace/cases/:key/phones", async ({ req, res, params }) => {
    const user = auth.requirePermission(req, "phones.create");
    const body = await readJson(req);
    const key = liveCaseKey(caseKeyOf(params.key));
    const phone = casePhone(body.phone);
    const itemId = newId("phone");
    store.run("INSERT INTO phones (id, case_key, phone, label, created_by, created_at) VALUES (?, ?, ?, ?, ?, ?)", itemId, key, phone, limited(body.label, 60, "Etiket") || "Telefon", user.id, now());
    audit(user, "case.phone.created", itemId, { caseKey: key, caseSource: sourceNameOf() });
    changed(user, "activity", { caseKey: key });
    ok(res, { id: itemId });
  });

  // v2.1.0 Aşama 8 (plan §3.7 #7): havale/EFT tahsilatı banka hesabına bağlanır (fin_ref; tek hesapta kendiliğinden, birden çokta seçim zorunlu),
  // kalıcı istek kimliği (aynı istek ikinci kez yazılmaz), Benzer İşlem (hesaba bağlı satırda; similarOk), hesap bazında eksi bakiye (K7; düzeltme
  // ve silmede hesaptan para çıkar). Bağ kuralları (K4, geri yükleme, kapı) bank.post'ta kendiliğinden.
  const banking = bankForm(bankModule);
  router.post("/api/workspace/cases/:key/payments", async ({ req, res, params }) => {
    assertCasePaymentsOpen(req);
    const user = auth.requirePermission(req, "payments.create");
    const body = await readJson(req);
    const key = liveCaseKey(caseKeyOf(params.key));
    const { amount, date } = paymentInput(body);
    const method = methodInput(body.method);
    // 2.2.0: kart yolu POS'tur (posId; tek POS kendiliğinden) — taksit sayısı, provizyon, kart son 4 hanesi işlem başlığına (POS kancası).
    const finRef = banking.ref({ method, value: body.bankAccountId, date, posId: body.posId });
    const k7 = banking.negative([finRef], date, banking.forced(body));
    const itemId = newId("payment");
    // v2.1.0 (bank.post, plan §3.3): satır, işlem başlığı (İşlem No) ve işlem geçmişi tek işlemde.
    const created = bank.post({
      user,
      module: "payment",
      op: "create",
      requestId: banking.requestId(req, body),
      scope: "payment.create",
      body: { ...body, caseKey: key },
      similarOk: body.similarOk === true,
      write: () => {
        k7.capture();
        store.run(
          "INSERT INTO payments (id, case_key, amount, date, note, case_title, method, fin_ref, event_id, created_by, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)",
          itemId, key, amount, date, limited(body.note, 500, "Açıklama"), limited(body.caseTitle, 200, "Kayıt adı"), method, finRef, bank.eventFor("payments", { date, method, fin_ref: finRef, pos: finRef ? posMetaOf(body) : null }), user.id, now(),
        );
        audit(user, "case.payment.created", itemId, { caseKey: key, amount, date, method, finRef });
        return { id: itemId };
      },
      guard: k7.guard,
    });
    k7.prime(created);
    changed(user, "activity", { caseKey: key });
    if (!created?.replayed) changed(user, "cash");
    ok(res, created?.replayed ? { id: created.refId, replayed: true } : { id: itemId });
  });

  // Tahsilat düzeltme ve silme (v2.0.1). Herkes kendi girdiği tahsilatı, kasa yetkisi olanlar tüm tahsilatları
  // düzeltebilir/silebilir. Eski ve yeni değerler denetim kaydına yazılır.
  const editablePayment = (req, id) => {
    const user = auth.requirePermission(req, "payments.create");
    const payment = store.get("SELECT id, case_key AS caseKey, amount, date, note, method, event_id AS eventId, fin_ref AS finRef, created_by AS createdBy FROM payments WHERE id = ?", limited(id, 120, "Tahsilat"));
    if (!payment) throw new HttpError(404, "Tahsilat bulunamadı. Başka biri silmiş olabilir.");
    if (payment.createdBy !== user.id && !canUser(user, "cash.manage")) throw new HttpError(403, "Başkasının girdiği tahsilatı yalnızca kasa yetkisi olanlar (yönetici, muhasebe) değiştirebilir.");
    return { user, payment };
  };
  // v2.0.26 (A1): düzeltme ve silme dönem kilidine (kilitli dönemdeki tahsilat değişmez, kilitli tarihe taşınmaz) ve eksi
  // bakiye denetimine (Uyar/Engelle; nakitten çıkan tahsilat Kasa'yı eksiye düşürecekse sorulur) bağlı.
  router.put("/api/workspace/payments/:id", async ({ req, res, params }) => {
    assertCasePaymentsOpen(req);
    const { user, payment } = editablePayment(req, params.id);
    period?.assertOpen(payment.date, "Bu tahsilat");
    const body = await readJson(req);
    const { amount, date } = paymentInput(body);
    const note = limited(body.note, 500, "Açıklama");
    const method = methodInput(body.method, payment.method || "cash");
    const moved = (payment.method || "cash") !== method || Math.abs(Number(payment.amount) - amount) > 0.004 || payment.date !== date;
    const finRef = banking.ref({ method, value: body.bankAccountId, date, previous: { method: payment.method || "cash", finRef: payment.finRef }, changed: moved, posId: body.posId });
    cash()?.guardChange?.(cashSide(payment), cashSide({ amount, date, method }), body.cashForce === true);
    const k7 = banking.negative([payment.finRef, finRef], payment.date < date ? payment.date : date, banking.forced(body));
    const result = bank.post({
      user,
      module: "payment",
      op: "update",
      prev: payment,
      requestId: banking.requestId(req, body),
      scope: "payment.update",
      body: { ...body, paymentId: payment.id },
      write: () => {
        k7.capture();
        store.run("UPDATE payments SET amount = ?, date = ?, note = ?, method = ?, fin_ref = ?, event_id = ?, updated_by = ?, updated_at = ? WHERE id = ?", amount, date, note, method, finRef, bank.eventFor("payments", { date, method, fin_ref: finRef, event_id: payment.eventId, pos: finRef ? posMetaOf(body) : null }), user.id, now(), payment.id);
        audit(user, "case.payment.updated", payment.id, { caseKey: payment.caseKey, previous: { amount: payment.amount, date: payment.date, note: payment.note, method: payment.method || "cash", finRef: payment.finRef }, amount, date, note, method, finRef });
        return { id: payment.id };
      },
      guard: k7.guard,
    });
    k7.prime(result);
    changed(user, "activity", { caseKey: payment.caseKey });
    changed(user, "cash");
    ok(res, { id: payment.id });
  });
  router.delete("/api/workspace/payments/:id", async ({ req, res, params, url }) => {
    const { user, payment } = editablePayment(req, params.id);
    period?.assertOpen(payment.date, "Bu tahsilat");
    cash()?.guardChange?.(cashSide(payment), null, url.searchParams.get("cashForce") === "1", "Bu tahsilat silinince");
    const k7 = banking.negative([payment.finRef], payment.date, banking.forced(null, url));
    const result = bank.post({
      user,
      module: "payment",
      op: "delete",
      prev: payment,
      guard: k7.guard,
      write: () => {
        k7.capture();
        // Silme, Silinenler kaydı ve işlem geçmişi tek işlemde (v2.0.26, B5): yarıda kesilirse üçü birden yazılmaz; önceden
        // satır silinip Silinenler'e yazılamadan kesinti olursa tahsilat iz bırakmadan kayboluyordu. Yükte ödeme yolu da
        // var (A1): geri yüklenen havale/POS tahsilatı nakde dönmez. v2.1.0: yükte işlem başlığı da var (geri yüklenince aynı olay).
        const full = store.get("SELECT id, case_key AS caseKey, case_title AS caseTitle, amount, date, note, method, event_id AS eventId, fin_ref AS finRef, created_by AS createdBy, created_at AS createdAt FROM payments WHERE id = ?", payment.id);
        if (!full) throw new HttpError(404, "Tahsilat bulunamadı. Başka biri silmiş olabilir.");
        store.run("DELETE FROM payments WHERE id = ?", payment.id);
        // Silinenler (v2.0.2): yönetim panelinden geri yüklenebilir.
        trash?.add({ kind: "payment", ref: payment.id, title: full.caseTitle || full.caseKey || "Tahsilat", detail: full.note, payload: full, user });
        audit(user, "case.payment.deleted", payment.id, { caseKey: payment.caseKey, caseTitle: full.caseTitle, amount: payment.amount, date: payment.date, note: payment.note, method: full.method, finRef: full.finRef });
        return { id: payment.id };
      },
    });
    k7.prime(result);
    changed(user, "activity", { caseKey: payment.caseKey });
    changed(user, "cash");
    ok(res, { id: payment.id });
  });

  router.post("/api/workspace/cases/:key/liens", async ({ req, res, params }) => {
    const user = auth.requirePermission(req, "liens.create");
    const body = await readJson(req);
    const key = liveCaseKey(caseKeyOf(params.key));
    const placed = new Date(text(body.placedAt));
    if (Number.isNaN(placed.getTime())) throw new HttpError(400, "Geçerli bir haciz tarihi gerekli.");
    const expires = new Date(placed);
    expires.setFullYear(expires.getFullYear() + 1);
    const itemId = newId("lien");
    store.run("INSERT INTO liens (id, case_key, title, placed_at, expires_at, status, created_by, created_at) VALUES (?, ?, ?, ?, ?, 'active', ?, ?)", itemId, key, limited(body.title, 200, "Haciz başlığı") || "Haciz", placed.toISOString(), expires.toISOString(), user.id, now());
    audit(user, "case.lien.created", itemId, { caseKey: key, caseSource: sourceNameOf(), expiresAt: expires.toISOString() });
    changed(user, "activity", { caseKey: key });
    ok(res, { id: itemId, expiresAt: expires.toISOString() });
  });

  // ---- İşlem geçmişi düzeltme ve silme (2.3.0 İz 5.6; müşteri talebi 6) ----
  // Kayıt detay kartındaki not, telefon ve haciz satırları düzeltilip silinebilir. Yetki: kayıt düzeltme (records.edit) + satır türünün
  // kendi yetkisi (notes.write / phones.create / liens.create). Silinen satır Silinenler'e gider (trash; routes/trash.mjs geri yükler),
  // her adım denetim kaydına yazılır. Taksit hareketi ve görev kendi modülünden düzenlenir (ekranda "Kayda Git"); burada ucu yoktur.
  // Haciz düzeltmede düşüm tarihi yeniden hesaplanır (konulduğu tarih + 1 yıl); Haciz Uyarıları listesi (GET /liens) etkin satırlardan
  // okunduğu için silinen/düzeltilen hacze kendiliğinden uyar.
  const HISTORY = {
    // SQL cümleleri sabittir (tablo adı değişkenle kurulmaz): K6 statik tarayıcı (test/banka-210-post-statik.test.mjs) para tablosu yazımını ayırt edebilsin.
    note: { permission: "notes.write", label: "Not", select: "SELECT id, case_key AS caseKey, note, created_by AS createdBy, created_at AS createdAt FROM notes WHERE id = ?", remove: "DELETE FROM notes WHERE id = ?" },
    phone: { permission: "phones.create", label: "Telefon", select: "SELECT id, case_key AS caseKey, phone, label, created_by AS createdBy, created_at AS createdAt FROM phones WHERE id = ?", remove: "DELETE FROM phones WHERE id = ?" },
    lien: { permission: "liens.create", label: "Haciz", select: "SELECT id, case_key AS caseKey, title, placed_at AS placedAt, expires_at AS expiresAt, status, created_by AS createdBy, created_at AS createdAt FROM liens WHERE id = ?", remove: "DELETE FROM liens WHERE id = ?" },
  };
  const editableHistory = (req, kind, id) => {
    const spec = HISTORY[kind];
    const user = auth.requirePermission(req, "records.edit");
    auth.requirePermission(req, spec.permission);
    const row = store.get(spec.select, limited(id, 120, spec.label));
    if (!row) throw new HttpError(404, `${spec.label} kaydı bulunamadı. Başka biri silmiş olabilir.`);
    return { user, row, spec };
  };
  const lienInput = body => {
    const placed = new Date(text(body.placedAt));
    if (Number.isNaN(placed.getTime())) throw new HttpError(400, "Geçerli bir haciz tarihi gerekli.");
    const expires = new Date(placed);
    expires.setFullYear(expires.getFullYear() + 1);
    return { title: limited(body.title, 200, "Haciz başlığı") || "Haciz", placedAt: placed.toISOString(), expiresAt: expires.toISOString() };
  };
  const historyDelete = (kind, apiPath) => {
    router.delete(`/api/workspace/${apiPath}/:id`, async ({ req, res, params }) => {
      const { user, row, spec } = editableHistory(req, kind, params.id);
      const title = kind === "note" ? row.note : kind === "phone" ? `${row.label}: ${row.phone}` : row.title;
      // Silme, Silinenler kaydı ve denetim kaydı tek işlemde (tahsilat silmedeki B5 kuralı: yarıda kesilirse üçü birden yazılmaz).
      store.tx(() => {
        store.run(spec.remove, row.id);
        trash?.add({ kind, ref: row.id, title: String(title || spec.label).slice(0, 120), detail: `Kayıt: ${row.caseKey}`, payload: row, user });
        audit(user, `case.${kind}.deleted`, row.id, { caseKey: row.caseKey, ...row });
      });
      changed(user, "activity", { caseKey: row.caseKey });
      ok(res, { id: row.id });
    });
  };
  router.put("/api/workspace/notes/:id", async ({ req, res, params }) => {
    const { user, row } = editableHistory(req, "note", params.id);
    const body = await readJson(req);
    const note = limited(body.note, 5000, "Not");
    if (!note) throw new HttpError(400, "Not metni gerekli.");
    store.run("UPDATE notes SET note = ?, updated_by = ?, updated_at = ? WHERE id = ?", note, user.id, now(), row.id);
    audit(user, "case.note.updated", row.id, { caseKey: row.caseKey, previous: { note: row.note }, note });
    changed(user, "activity", { caseKey: row.caseKey });
    ok(res, { id: row.id });
  });
  router.put("/api/workspace/phones/:id", async ({ req, res, params }) => {
    const { user, row } = editableHistory(req, "phone", params.id);
    const body = await readJson(req);
    const phone = text(body.phone) === row.phone ? row.phone : casePhone(body.phone);   // dokunulmayan numara aynen kalır
    const label = limited(body.label, 60, "Etiket") || "Telefon";
    store.run("UPDATE phones SET phone = ?, label = ?, updated_by = ?, updated_at = ? WHERE id = ?", phone, label, user.id, now(), row.id);
    audit(user, "case.phone.updated", row.id, { caseKey: row.caseKey, previous: { phone: row.phone, label: row.label }, phone, label });
    changed(user, "activity", { caseKey: row.caseKey });
    ok(res, { id: row.id });
  });
  router.put("/api/workspace/liens/:id", async ({ req, res, params }) => {
    const { user, row } = editableHistory(req, "lien", params.id);
    const { title, placedAt, expiresAt } = lienInput(await readJson(req));
    store.run("UPDATE liens SET title = ?, placed_at = ?, expires_at = ?, updated_by = ?, updated_at = ? WHERE id = ?", title, placedAt, expiresAt, user.id, now(), row.id);
    audit(user, "case.lien.updated", row.id, { caseKey: row.caseKey, previous: { title: row.title, placedAt: row.placedAt, expiresAt: row.expiresAt }, title, placedAt, expiresAt });
    changed(user, "activity", { caseKey: row.caseKey });
    ok(res, { id: row.id, expiresAt });
  });
  historyDelete("note", "notes");
  historyDelete("phone", "phones");
  historyDelete("lien", "liens");

  router.get("/api/workspace/liens", async ({ req, res, url }) => {
    auth.requireUser(req);
    const days = Math.max(1, Math.min(365, Number(url.searchParams.get("days") || 7)));
    const current = clock().getTime();
    const threshold = current + days * 86_400_000;
    const items = store.all(`SELECT l.id, l.case_key AS caseKey, l.title, l.placed_at AS placedAt, l.expires_at AS expiresAt, l.status, l.created_by AS actorId, COALESCE(u.display_name, '') AS actorName FROM liens l LEFT JOIN users u ON u.id = l.created_by WHERE l.status = 'active' ORDER BY l.expires_at`)
      .filter(item => {
        const time = new Date(item.expiresAt).getTime();
        return time <= threshold && time >= current;
      });
    ok(res, { days, upcoming: items, total: items.length });
  });

  // ---- Görevler ve mesajlar ----
  const TASK_LIST_LIMIT = 500;
  // Görevin kaydı hangi sayfada, hangi sekmede (dataset.placeOf); sayfası yazılmamış eski görevde alan yok, ekran açık tabloya bakar.
  const withPlace = ({ caseSource, caseTab, ...task }) => (task.caseKey && caseSource && dataset?.placeOf ? { ...task, place: { session: caseSource, ...dataset.placeOf(caseSource, task.caseKey, caseTab) } } : task);
  router.get("/api/workspace/tasks", async ({ req, res, url }) => {
    const user = auth.requireUser(req);
    const status = text(url.searchParams.get("status")) || "open";
    const mine = url.searchParams.get("mine") === "1";
    const given = !mine && url.searchParams.get("given") === "1";
    // 2.5.5 E1: kişiye göre süzülen listede sınır SÜZGEÇTEN SONRA uygulanır (ofisin 500 acil görevi kişinin kendi görevlerini gizliyordu).
    const personal = mine || given || !canUser(user, "tasks.viewAll");
    const rows = store.all(`SELECT t.id, t.title, t.case_key AS caseKey, t.case_source AS caseSource, t.case_tab AS caseTab, COALESCE(a.display_name, t.assignee) AS assignee, t.assignee_id AS assigneeId, t.due_date AS dueDate, t.priority, t.status, t.created_by AS actorId, COALESCE(u.display_name, '') AS actorName, t.created_at AS createdAt, t.completed_at AS completedAt, COALESCE(c.display_name, t.completed_by) AS completedByName FROM tasks t LEFT JOIN users u ON u.id = t.created_by LEFT JOIN users c ON c.id = t.completed_by LEFT JOIN users a ON a.id = t.assignee_id WHERE (? = 'all' OR t.status = ?) ORDER BY CASE t.priority WHEN 'urgent' THEN 0 WHEN 'high' THEN 1 ELSE 2 END, CASE WHEN t.due_date = '' THEN 1 ELSE 0 END, t.due_date, t.created_at DESC LIMIT ?`, status, status, personal ? -1 : TASK_LIST_LIMIT);
    const shown = mine ? rows.filter(row => assignedTo(user, row)) : given ? rows.filter(row => row.actorId === user.id) : visibleTasks(user, rows);
    ok(res, shown.slice(0, TASK_LIST_LIMIT).map(withPlace));
  });

  router.post("/api/workspace/tasks", async ({ req, res }) => {
    const user = auth.requirePermission(req, "tasks.create");
    const body = await readJson(req);
    const title = limited(body.title, 300, "Görev");
    if (!title) throw new HttpError(400, "Görev başlığı gerekli.");
    const priority = ["normal", "high", "urgent"].includes(text(body.priority)) ? text(body.priority) : "normal";
    const itemId = newId("task");
    const key = liveCaseKey(limited(body.caseKey || body.case_key, CASE_KEY_MAX, "Dosya kimliği"));
    const typed = limited(body.assignee, 120, "Atanan kişi") || user.display_name;
    // v2.0.10: arayüz kişiyi listeden seçer ve kimliğini gönderir (aynı adlı iki kullanıcı karışmaz). Kimlik yoksa (eski
    // istemci) yazılan ad tek bir kullanıcıya denk geliyorsa görev o kişiye kimliğiyle bağlanır.
    const pickedId = limited(body.assigneeId, 120, "Atanan kişi");
    const picked = pickedId ? store.get("SELECT id, display_name FROM users WHERE id = ? AND active = 1", pickedId) : null;
    if (pickedId && !picked) throw new HttpError(400, "Seçilen kişi bulunamadı ya da hesabı kapalı.");
    const person = picked || resolveUserByName(store, typed);
    const assignee = person?.display_name || typed;
    const assigneeId = person?.id || null;
    const caseSource = key ? sourceNameOf() : "";
    const caseTab = key && dataset?.originalTab ? dataset.originalTab(text(body.caseTab).slice(0, 300)) : "";
    store.run("INSERT INTO tasks (id, title, case_key, case_source, case_tab, assignee, assignee_id, due_date, priority, status, created_by, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'open', ?, ?)", itemId, title, key, caseSource, caseTab, assignee, assigneeId, text(body.dueDate).slice(0, 10), priority, user.id, now());
    audit(user, "task.created", itemId, { title, caseKey: key, assignee });
    // Öncelik ve son tarih olayda da gider: acil görev alan kişinin ekranında kırmızı uyarı çıkar (v2.0.5).
    changed(user, "task", { taskId: itemId, caseKey: key || null, title, assignee, assigneeId, priority, dueDate: text(body.dueDate).slice(0, 10) }, taskAudience({ assignee, assignee_id: assigneeId, created_by: user.id }));
    ok(res, { id: itemId });
  });

  router.post("/api/workspace/tasks/:id/complete", async ({ req, res, params }) => {
    const user = auth.requirePermission(req, "tasks.complete");
    const item = store.get("SELECT id, status, assignee, assignee_id, created_by, case_key FROM tasks WHERE id = ?", params.id);
    // Tüm görevleri görme yetkisi olmayan yalnızca kendisine atanan görevi tamamlayabilir (varlığı da gizlenir).
    if (!item || (!canUser(user, "tasks.viewAll") && !ownTask(user, item))) throw new HttpError(404, "Görev bulunamadı.");
    store.run("UPDATE tasks SET status = 'completed', completed_at = ?, completed_by = ? WHERE id = ?", now(), user.id, params.id);
    audit(user, "task.completed", params.id);
    changed(user, "task", { caseKey: item.case_key || null }, taskAudience(item));
    ok(res, true);
  });

  // Eski "Mesajlar" uçları: güncelleme sırasında açık kalan eski sayfalar için. Artık sohbet tablolarını kullanır ve
  // yalnızca kullanıcının taraf olduğu yazışmaları (ve ofis kanalını) döndürür.
  router.get("/api/workspace/messages", async ({ req, res, url }) => {
    const user = auth.requireUser(req);
    ok(res, chat.legacyList(user, url.searchParams.get("limit") || 50));
  });

  router.post("/api/workspace/messages", async ({ req, res }) => {
    const user = auth.requirePermission(req, "messages.create");
    const body = await readJson(req);
    const recipient = limited(body.to, 120, "Alıcı");
    const message = limited(body.message, 2000, "Mesaj");
    if (!recipient || !message) throw new HttpError(400, "Alıcı ve mesaj gerekli.");
    const sent = chat.legacySend(user, { to: recipient, message, caseKey: limited(body.caseKey || body.case_key, CASE_KEY_MAX, "Dosya kimliği") });
    ok(res, { id: sent.id });
  });

  router.get("/api/workspace/reports", async ({ req, res }) => {
    auth.requirePermission(req, "reports.view");
    const count = (sql, ...args) => store.get(sql, ...args);
    const users = store.all("SELECT id, display_name AS name, role, role_key FROM users WHERE active = 1 AND deleted_at IS NULL ORDER BY display_name").map(({ role_key: roleKey, ...row }) => ({ ...row, roleLabel: access?.labelOf({ role_key: roleKey }) || "" }));
    // Tahsilat (v2.0.8): kişinin programda aldığı tüm tahsilatlar — kayıt kartı, taksit kartı ve cari; Kasa'ya giren
    // tahsilatlarla aynı kaynaklar (çekle alınan ve açılış/devir kayıtları hariç). Önceden yalnız kayıt kartı sayılıyordu;
    // tablodan taksit kartına aktarılan tahsilat da girenin adıyla sayılmaya devam eder.
    const COLLECTED = `SELECT COALESCE(SUM(amount), 0) AS total FROM (
        SELECT amount, created_by FROM payments${paymentTrace("", "WHERE")}
        UNION ALL SELECT e.amount, e.created_by FROM plan_entries e JOIN plans p ON p.id = e.plan_id AND p.deleted_at IS NULL WHERE e.kind = 'in' AND e.opening = 0 AND e.cheque_id = ''
        UNION ALL SELECT e.amount, e.created_by FROM account_entries e JOIN accounts a ON a.id = e.account_id AND a.deleted_at IS NULL WHERE e.kind = 'in' AND e.source = ''
      )`;
    const report = users.map(item => ({
      userId: item.id,
      userName: item.name,
      role: item.role,
      roleLabel: item.roleLabel,
      tasksCreated: count("SELECT COUNT(*) AS count FROM tasks WHERE created_by = ?", item.id).count,
      tasksCompleted: count("SELECT COUNT(*) AS count FROM tasks WHERE completed_by = ? OR completed_by = ?", item.id, item.name).count,
      notes: count("SELECT COUNT(*) AS count FROM notes WHERE created_by = ?", item.id).count,
      calls: count("SELECT COUNT(*) AS count FROM phones WHERE created_by = ?", item.id).count,
      collections: count(`${COLLECTED} WHERE created_by = ?`, item.id).total,
      dataEntries: count("SELECT COUNT(*) AS count FROM audit_events WHERE actor_id = ?", item.id).count,
      messages: count("SELECT COUNT(*) AS count FROM chat_messages WHERE sender_id = ?", item.id).count,
    }));
    ok(res, {
      generatedAt: now(),
      report,
      totals: {
        tasks: count("SELECT COUNT(*) AS count FROM tasks").count,
        completedTasks: count("SELECT COUNT(*) AS count FROM tasks WHERE status = 'completed'").count,
        notes: count("SELECT COUNT(*) AS count FROM notes").count,
        payments: count(COLLECTED).total,
        events: count("SELECT COUNT(*) AS count FROM audit_events").count,
      },
    });
  });

  // ---- Ofis geneli istemci ayarları (veri kaynağı, senkron sıklığı, kolon eşlemesi) ----
  router.get("/api/workspace/client-state", async ({ req, res }) => {
    auth.requireUser(req);
    // appVersion: açık ekranlar sunucu güncellendiğinde bunu fark edip yenilenmeyi önerir.
    // schemaGate (2.5.0 BS-7): şirketin verisi programın daha yeni bir sürümüyle açılmışsa ekran uyarı şeridini gösterir (hof-license.js).
    ok(res, { ...clientState.read(), appVersion: config?.version || null, schemaGate: schemaGate || null });
  });

  router.put("/api/workspace/client-state", async ({ req, res }) => {
    const user = auth.requirePermission(req, "sources.manage");
    const body = await readJson(req, { limit: 200_000 });
    const key = text(body.key);
    if (key === "sheetUrl") {
      // Arayüzün kaynak yazması: v1.0.0 tarayıcısından gelen Sheet bağlantısı (veri yokken) çalışma verisine bağlanır;
      // aksi hâlde veri kaynağı Ayarlar → Veri bölümünden yönetilir.
      const adopted = await dataset.adoptLegacySheetUrl(user, body.value);
      if (adopted.adopted) changed(user, "source");
      ok(res, clientState.read());
      return;
    }
    const result = clientState.update(user, key, body.value);
    changed(user, "source");
    ok(res, result);
  });

  // 1.4.0 ve öncesinin kaynak uçları: güncelleme sırasında açık kalmış eski sayfalar içindir; veriyi değiştirmez.
  const refreshRequired = () => {
    throw new HttpError(409, "DestekOfis güncellendi. Sayfayı yenileyip veriyi Ayarlar → Veri bölümünden yönetin.");
  };
  router.delete("/api/workspace/sources/active", async ({ req }) => {
    auth.requirePermission(req, "sources.manage");
    refreshRequired();
  });
  router.post("/api/workspace/sources/excel", async ({ req }) => {
    auth.requirePermission(req, "sources.manage");
    refreshRequired();
  });

  // Yeni kayıt formunun kolonları: sekme verilirse yalnızca o sekmenin kolonları (sayfanın kendi sırasıyla, uygulamada
  // eklenen kayıtların fazladan alanları sonda); verilmezse tüm kolonlar.
  router.get("/api/workspace/sources/columns", async ({ req, res, url }) => {
    auth.requireUser(req);
    const view = await dataset.view();
    const tab = text(url.searchParams.get("tab"));
    const rows = view.rows || [];
    // Serbest sayfa: kolonlar sayfanın kendi başlıklarıdır (sayfa henüz boş olsa da).
    const freeHeaders = free && tab ? free.headersByName(tab) : null;
    if (freeHeaders) return ok(res, { sheetUrl: rows.length ? dataset.currentKey() : "", connected: view.connected, tab, columns: freeHeaders, excel: false, free: true });
    const scoped = tab ? rows.filter(row => String(row.__sheet || "") === tab) : rows;
    // name (2.5.4): "Kayıt Adı" kutusunun yazacağı sütun; sütun silinmişse "" (kutu yok). columns bu sütunu içermez.
    const target = scoped.length ? scoped : rows;
    const tabs = [...new Set(target.map(row => String(row.__sheet || "")))].map(title => view.columns?.[title]).filter(Boolean);
    const names = new Set(tabs.map(item => item.name).filter(Boolean));
    const name = tabs.length === 1 ? tabs[0].name || (tabs[0].nameHidden ? "" : NAME_COLUMN) : tabs.length ? NAME_COLUMN : "";
    ok(res, { sheetUrl: rows.length ? dataset.currentKey() : "", connected: view.connected, tab: tab && scoped.length ? tab : "", columns: shownColumns(target, view.columns).filter(column => !names.has(column)), name, excel: false });
  });

  // ---- Excel'e dışa aktarma (v2.0.1) ----
  // Tabloda görünen birleşik veri (düzeltmeler, yeni kayıtlar, hesaplanan formüller dahil). tab: yalnızca o sekme;
  // all=1: her sekme ayrı sayfada; ikisi de yoksa tüm kayıtlar tek sayfada.
  router.get("/api/workspace/export.xlsx", async ({ req, res, url }) => {
    const user = auth.requirePermission(req, "records.export");
    const view = await dataset.view();
    const rows = (view.rows || []).map(row => shownRow(row, view.columns));
    if (!rows.length) throw new HttpError(404, "Dışa aktarılacak kayıt yok.");
    const tab = text(url.searchParams.get("tab"));
    const all = url.searchParams.get("all") === "1";
    const label = String(dataset.info?.().label || "DestekOfis").replace(/\.(xlsx|xls|csv)$/i, "") || "DestekOfis";
    const groups = new Map();
    for (const title of (view.tabs || []).map(item => item.title)) groups.set(title, []);
    for (const row of rows) {
      const key = String(row.__sheet || "");
      if (!groups.has(key)) groups.set(key, []);
      groups.get(key).push(row);
    }
    let sheets;
    if (all) sheets = [...groups].filter(([, list]) => list.length).map(([name, list]) => ({ name: name || "Kayıtlar", rows: list }));
    else if (tab) {
      if (!groups.get(tab)?.length) throw new HttpError(404, "Sekme bulunamadı; sayfayı yenileyip tekrar deneyin.");
      sheets = [{ name: tab, rows: groups.get(tab) }];
    } else sheets = [{ name: label, rows }];
    // Başlıklarda ofisin verdiği kolon adları (kalemle değiştirilen) kullanılır.
    const aliases = profile?.profile?.().columns || {};
    for (const sheet of sheets) {
      sheet.columns = shownColumns(sheet.rows, view.columns);
      sheet.headers = sheet.columns.map(column => aliases[column] || column);
    }
    const total = sheets.reduce((sum, sheet) => sum + sheet.rows.length, 0);
    const file = buildXlsx(sheets, { now: clock(), title: label });
    audit(user, "dataset.exported", dataset.currentKey(), { tab: all ? "" : tab, all, rows: total, sheets: sheets.length });
    const suffix = all ? "tüm sekmeler" : tab && sheets[0].name !== label ? sheets[0].name : "";
    sendBuffer(res, file, {
      type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      name: `${label}${suffix ? ` - ${suffix}` : ""}.xlsx`,
      headers: { "x-hof-rows": String(total) },
    });
  });

  // ---- Merkezi dosya notları (arayüzdeki "Notu kaydet") ----
  router.get("/api/workspace/case-notes", async ({ req, res, url }) => {
    auth.requireUser(req);
    const since = text(url.searchParams.get("since"));
    const rows = store.all("SELECT case_key AS caseKey, note, version, updated_at AS updatedAt FROM case_notes WHERE (? = '' OR updated_at > ?) ORDER BY updated_at", since, since);
    ok(res, { notes: rows, serverTime: now() });
  });

  router.put("/api/workspace/case-notes/:key", async ({ req, res, params }) => {
    const user = auth.requirePermission(req, "notes.write");
    const body = await readJson(req);
    const key = liveCaseKey(caseKeyOf(params.key));
    const note = limited(body.note ?? "", 10_000, "Not");
    const old = store.get("SELECT note, version, updated_by AS updatedBy, updated_at AS updatedAt FROM case_notes WHERE case_key = ?", key);
    // 2.5.5 (son inceleme Y-1): base, yazanın kutusunda açılışta duran nottur. Kayıtlı not o değilse bu arada başka biri yazmıştır: üzerine yazılmaz, kayıtlı not döner (istemci ikisini birlikte
    // kaydetmeyi önerir). Boş not kaybedilecek bir şey değildir; kutuda tablonun kendi metni duruyor olabilir. base göndermeyen eski istemci önceki gibi yazar.
    const plain = value => text(value).replace(/\r\n/g, "\n");
    if (typeof body.base === "string" && old?.note && plain(old.note) !== plain(body.base) && plain(old.note) !== plain(note)) {
      const writer = store.get("SELECT display_name AS name FROM users WHERE id = ?", old.updatedBy || "")?.name || "";
      throw new HttpError(409, "Bu kaydın notu bu arada değişti; üzerine yazılmadı.", { code: "case-note-stale", note: old.note, by: writer, at: old.updatedAt });
    }
    const version = (old?.version || 0) + 1;
    store.run("INSERT INTO case_notes (case_key, note, version, updated_by, updated_at) VALUES (?, ?, ?, ?, ?) ON CONFLICT(case_key) DO UPDATE SET note = excluded.note, version = excluded.version, updated_by = excluded.updated_by, updated_at = excluded.updated_at", key, note, version, user.id, now());
    audit(user, "case.status_note.updated", key, { caseKey: key, previous: old?.note ?? null, length: note.length });
    changed(user, "note", { caseKey: key });
    ok(res, { caseKey: key, version });
  });

  router.post("/api/workspace/case-notes/import", async ({ req, res }) => {
    const user = auth.requirePermission(req, "notes.write");
    const body = await readJson(req, { limit: 5_000_000 });
    const entries = Object.entries(body.notes && typeof body.notes === "object" ? body.notes : {}).slice(0, 20_000);
    let imported = 0;
    store.tx(() => {
      for (const [rawKey, rawNote] of entries) {
        const key = String(rawKey).trim().slice(0, CASE_KEY_MAX);
        const note = String(rawNote ?? "").slice(0, 10_000);
        if (!key || !note.trim()) continue;
        imported += store.run("INSERT INTO case_notes (case_key, note, version, updated_by, updated_at) VALUES (?, ?, 1, ?, ?) ON CONFLICT(case_key) DO NOTHING", key, note, user.id, now()).changes;
      }
    });
    if (imported) audit(user, "case.status_note.imported", "bulk", { imported });
    ok(res, { imported });
  });
}
