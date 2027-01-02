// Taksitler (v2.0.4): Operasyon Merkezi'ndeki kalıcı modül. Grup › alt grup (servis plakası › güzergâh, site › blok…),
// taksit kartı (ad, bilgi notu, telefon, toplam, taksitler), kart üstünde tahsilat/ödeme girişi, gecikme uyarısı,
// makbuz ve ekstre PDF'i, Excel'den ilk yükleme. Hareketler Kasa'ya kendiliğinden düşer (routes/cash.mjs bu servisi okur).
// Hesap kuralı server/lib/plans.mjs içinde (saf, testli); burada yalnızca doğrulama, kayıt ve yetki vardır.
import { historyAccounts, historyCardEntries, pastBounces, pastHeldReturns, readHistory } from "../lib/devir/history.mjs";
import { assertNotDevirRow, devirClosedError, devirRunOf } from "../lib/devir/kurallar.mjs";
// 2.5.2 D4a tur 2: devir tabanının ertesi günü (YYYY-MM-DD; UTC takvim aritmetiği).
const nextDayOfBase = iso => new Date(Date.parse(`${iso}T00:00:00Z`) + 86_400_000).toISOString().slice(0, 10);
import { randomUUID } from "node:crypto";
import { HttpError, limited, ok, readJson, sendBuffer, text } from "../lib/http.mjs";
import { matrixText, parseAmount, roundMoney } from "../lib/money.mjs";
import { toMinor } from "../lib/minor.mjs";
import { bankForm } from "../lib/bank/module-ref.mjs";
import { posMetaOf } from "../lib/bank/pos.mjs";
import { ledgerBalanceMinor, writeOffBalanceGuard } from "../lib/bank/doubtful.mjs";
import { canUser, seesPlans } from "../lib/permissions.mjs";
import { allocate, dayText, daysUntil, distribute, isoDay, mapHeaders, parseDay, unplannedCut } from "../lib/plans.mjs";
import { createAccountLines } from "../lib/account-lines.mjs";
import { debtIdOf } from "../lib/cover-scope.mjs";
import { oldRulePinnedPlans } from "../lib/ledger-opening.mjs";
import { itemNumbers, itemText, numberedView, planItemNumbers, withNo } from "../lib/plan-item-no.mjs";
import { isDevirCardEntry, waivesRemaining, waivesSql } from "../lib/accounts.mjs";
import { writtenBy } from "../lib/as-of.mjs";
import { extractSchedules, spreadPaid } from "../lib/insight/schedules.mjs";
import { tabContext } from "../lib/insight/dues.mjs";
import { planStatementPdf, receiptPdf } from "../lib/plan-report.mjs";
import { createReportHeader } from "../lib/report-header.mjs";
import { tablePdf, tl } from "../lib/report-pdf.mjs";
import { methodInput } from "../lib/pay-method.mjs";
import { systemClock } from "../lib/clock.mjs";
import { IMPORT_SCOPES, createImportRequests } from "../lib/import-request.mjs";
import { assertRowVersion, rowVersion, sameFields } from "../lib/row-version.mjs";
import { recordingHidden } from "../lib/cash-opening.mjs";
import { foldPersonName } from "../lib/names.mjs";

const DATE = /^\d{4}-\d{2}-\d{2}$/;
// v2.0.26 (G6): toplu aktarımda bir satırın iç işlemini geri alıp nedeniyle atlamak için (kapanmış dönem).
export class SkippedRow extends Error {}
// v2.0.26 (G1): 2.0.13 öncesi kapatılmış kartta closed_at boştur; kapanış günü (vazgeçilen kalanın, 689, tarihi) son güncelleme
// gününden okunur (routes/ledger.mjs). Kart güncellenince o gün kaymasın diye UPDATE'e eklenir: güncellemeden önceki gün yazılır
// (SQLite UPDATE'te sağ taraf eski satırı okur).
export const FREEZE_CLOSE = "closed_at = CASE WHEN status = 'closed' AND closed_at IS NULL THEN substr(updated_at, 1, 10) ELSE closed_at END";
const validDate = value => DATE.test(value) && !Number.isNaN(new Date(value).getTime());
const MAX_ITEMS = 360;
const MAX_IMPORT = 100_000;

// accounts (v2.0.6): cari servisi daha sonra kurulur; her taksit kartı bir cariye aittir (plans.account_id).
export function registerPlanRoutes(router, { store, bank, auth, audit, events, trash, dataset = null, cash = null, period = null, accounts = () => null, cheques = () => null, invoices = () => null, returnRecut = () => null, bankModule = () => null, now: clock = systemClock }) {
  // İş saati (v2.1.0): context.now (config.now).
  const now = () => clock().toISOString();
  const today = () => isoDay(clock());
  const newId = prefix => `${prefix}-${randomUUID()}`;
  const changed = (user, detail = {}) => events?.publish("workspace.changed", { kind: "plans", actorId: user.id, actorName: user.display_name, ...detail }, { except: user.id });
  // Kayda bağlı kartın hareketi kişinin işlem geçmişini de değiştirir (v2.0.6): açık ekranlardaki kart yenilensin.
  const touchedCase = (user, plan) => {
    if (plan?.caseKey) changed(user, { kind: "activity", caseKey: plan.caseKey, datasetKey: plan.caseSource || "" });
  };
  const currentSource = () => (dataset?.currentKey ? dataset.currentKey() : "");
  const amountOf = (value, label = "Tutar") => {
    const amount = parseAmount(value);
    if (!Number.isFinite(amount) || amount < 0 || amount > 1e12) throw new HttpError(400, `${label} geçerli bir sayı olmalı.`);
    return roundMoney(amount);
  };
  const dateOf = (value, label = "Tarih", fallback = "") => {
    const date = text(value) || fallback;
    if (!validDate(date)) throw new HttpError(400, `${label} için geçerli bir tarih seçin.`);
    return date;
  };

  // ---------- Gruplar ----------
  const groupRows = () => store.all("SELECT id, parent_id AS parentId, name, position FROM plan_groups ORDER BY position, name COLLATE NOCASE");
  const groupOrNull = id => (id ? store.get("SELECT id, parent_id AS parentId, name FROM plan_groups WHERE id = ?", id) : null);
  const groupTree = () => {
    const rows = groupRows();
    const counts = new Map();
    for (const row of store.all("SELECT group_id AS g, subgroup_id AS s, COUNT(*) AS n FROM plans WHERE deleted_at IS NULL GROUP BY group_id, subgroup_id")) {
      if (row.g) counts.set(row.g, (counts.get(row.g) || 0) + row.n);
      if (row.s) counts.set(row.s, (counts.get(row.s) || 0) + row.n);
    }
    // Gruplar cari ve taksit kartında ortaktır (v2.0.6). v2.0.11: gruptaki cari sayısı ve bunların kaçının açık taksit
    // kartı olmadığı da döner; Taksitler'de "42 C 0079 (0)" gibi boş görünen grup aslında carisi olan gruptur.
    const people = new Map();
    const bump = (id, key) => {
      if (!id) return;
      if (!people.has(id)) people.set(id, { accounts: 0, free: 0 });
      people.get(id)[key] += 1;
    };
    for (const row of store.all(`SELECT a.group_id AS g, a.subgroup_id AS s,
        EXISTS (SELECT 1 FROM plans p WHERE p.account_id = a.id AND p.deleted_at IS NULL AND p.status = 'active') AS carded
        FROM accounts a WHERE a.deleted_at IS NULL AND a.status = 'active' AND (a.group_id IS NOT NULL OR a.subgroup_id IS NOT NULL)`)) {
      for (const id of [row.g, row.s]) {
        bump(id, "accounts");
        if (!row.carded) bump(id, "free");
      }
    }
    const node = row => ({ id: row.id, name: row.name, count: counts.get(row.id) || 0, accounts: people.get(row.id)?.accounts || 0, withoutPlan: people.get(row.id)?.free || 0 });
    const groups = rows.filter(row => !row.parentId).map(row => ({ ...node(row), subgroups: [] }));
    const byId = new Map(groups.map(group => [group.id, group]));
    for (const row of rows.filter(row => row.parentId)) byId.get(row.parentId)?.subgroups.push(node(row));
    return groups;
  };
  // Aynı adlı grup ikinci kez açılmaz (Excel'den yüklemede de kullanılır); ad boşsa null döner.
  // folded (isteğe bağlı; 2.5.0 S231 = A): içe aktarmanın grup bulucusu (groupFinder) — verilirse NOCASE bulamayınca Türkçe harf katlamalı TEK grup
  // (S228 sırası); açılan grup bulucuya eklenir. Elle grup açma, tek kart ve tek cari formu bulucusuz çağırır (bugünkü kural DEĞİŞMEZ).
  function ensureGroup(user, name, parentId = null, folded = null) {
    const clean = limited(name, 80, "Grup adı");
    if (!clean) return null;
    const found = store.get("SELECT id FROM plan_groups WHERE name = ? COLLATE NOCASE AND COALESCE(parent_id, '') = ?", clean, parentId || "");
    if (found) return found.id;
    const similar = folded ? folded.find(clean, parentId) : "";
    if (similar) return similar;
    const id = newId("group");
    const position = (store.get("SELECT COALESCE(MAX(position), 0) AS p FROM plan_groups WHERE COALESCE(parent_id, '') = ?", parentId || "")?.p || 0) + 1;
    store.run("INSERT INTO plan_groups (id, parent_id, name, position, created_by, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?)", id, parentId, clean, position, user.id, now(), now());
    audit(user, "plan.group.created", id, { name: clean, parentId });
    folded?.add(id, clean, parentId);
    return id;
  }
  // 2.5.0 S231 = A (S228 sırası): içe aktarmalarda (taksit Excel / Sheets, cari Excel / Sheets, Tablodan Aktar) grup / alt grup adı, NOCASE (yalnız A–Z)
  // karşılaştırması bulamazsa Türkçe harf katlamalı (lib/names.mjs foldPersonName: I / ı, İ / i, Ş Ğ Ü Ö Ç, boşluk) aynı üst gruptaki TEK gruba bağlanır;
  // birden çok aday varsa bulunamaz (çağıran bugünkü gibi yeni grup açar). Ad haritası yükleme başına BİR KEZ, ilk sorulduğunda tek okumayla kurulur
  // (ders 47); yüklemede açılan grup add ile eklenir (harita kurulmadan önceki add gereksiz: kurulurken güncel tablo okunur). Haritadaki aday geri
  // alınmış iç işlemde (kilitli dönem satırı) açılmış olabilir: YALNIZ bu yüklemede eklenen aday için güncel satır kimlikle okunup ad yeniden denetlenir
  // (haritayı kuran okumadaki gruplar yükleme içinde silinmez / yeniden adlandırılmaz). created (isteğe bağlı): gerçekten açılan grubun kimliği bildirilir.
  function groupFinder({ created = null } = {}) {
    let map = null;
    const fresh = new Set();
    const keyOf = (folded, parentId) => `${parentId || ""}\u0000${folded}`;
    const put = (id, name, parentId) => {
      const key = keyOf(foldPersonName(name), parentId);
      let ids = map.get(key);
      if (!ids) map.set(key, (ids = new Set()));
      ids.add(id);
    };
    const ready = () => {
      if (!map) {
        map = new Map();
        for (const row of store.all("SELECT id, parent_id AS parentId, name FROM plan_groups")) put(row.id, row.name, row.parentId);
      }
      return map;
    };
    const alive = (id, parentId, wanted) => {
      const row = store.get("SELECT name FROM plan_groups WHERE id = ? AND COALESCE(parent_id, '') = ?", id, parentId || "");
      return Boolean(row) && foldPersonName(row.name) === wanted;
    };
    return {
      add(id, name, parentId = null) {
        if (map && id) {
          put(id, name, parentId);
          fresh.add(id);
        }
        if (id) created?.(id);
      },
      find(name, parentId = null) {
        const wanted = foldPersonName(name);
        if (!wanted) return "";
        const ids = ready().get(keyOf(wanted, parentId));
        if (!ids?.size) return "";
        const live = [...ids].filter(id => !fresh.has(id) || alive(id, parentId, wanted));
        return live.length === 1 ? live[0] : "";
      },
    };
  }
  // folded (isteğe bağlı; yalnız içe aktarma — cari Excel / Sheets): ensureGroup'a geçer. Tek kart ve tek cari formu vermez.
  const resolveGroups = (body, user, folded = null) => {
    let groupId = text(body.groupId) || null;
    let subgroupId = text(body.subgroupId) || null;
    // Ad yazılmışsa (yeni grup) oluşturulur; kimlik verilmişse doğrulanır.
    if (!groupId && text(body.groupName)) groupId = ensureGroup(user, body.groupName, null, folded);
    if (groupId && !groupOrNull(groupId)) throw new HttpError(400, "Seçilen grup artık yok; listeyi yenileyin.");
    if (groupId && groupOrNull(groupId).parentId) throw new HttpError(400, "Alt grup, grup olarak seçilemez.");
    if (!subgroupId && text(body.subgroupName)) {
      if (!groupId) throw new HttpError(400, "Alt grup için önce grup seçin.");
      subgroupId = ensureGroup(user, body.subgroupName, groupId, folded);
    }
    if (subgroupId) {
      const sub = groupOrNull(subgroupId);
      if (!sub || sub.parentId !== groupId) throw new HttpError(400, "Alt grup seçilen gruba ait değil.");
    }
    return { groupId, subgroupId };
  };

  router.get("/api/workspace/plans/groups", async ({ req, res }) => {
    auth.requirePermission(req, "plans.view");
    ok(res, groupTree());
  });
  router.post("/api/workspace/plans/groups", async ({ req, res }) => {
    const user = auth.requirePermission(req, "plans.manage");
    const body = await readJson(req);
    const parentId = text(body.parentId) || null;
    if (parentId) {
      const parent = groupOrNull(parentId);
      if (!parent || parent.parentId) throw new HttpError(400, "Alt grup yalnızca bir grubun altına eklenir.");
    }
    const name = limited(body.name, 80, "Grup adı");
    if (!name) throw new HttpError(400, parentId ? "Alt grubun adını yazın (ör. 15 Temmuz, A Blok)." : "Grubun adını yazın (ör. 42 C 1070, Yıldız Sitesi).");
    const id = store.tx(() => ensureGroup(user, name, parentId));
    changed(user, { groups: true });
    ok(res, { id, groups: groupTree() });
  });
  router.put("/api/workspace/plans/groups/:id", async ({ req, res, params }) => {
    const user = auth.requirePermission(req, "plans.manage");
    const group = groupOrNull(limited(params.id, 120, "Grup"));
    if (!group) throw new HttpError(404, "Grup bulunamadı.");
    const body = await readJson(req);
    const name = limited(body.name, 80, "Grup adı");
    if (!name) throw new HttpError(400, "Grubun adını yazın.");
    const clash = store.get("SELECT id FROM plan_groups WHERE name = ? COLLATE NOCASE AND COALESCE(parent_id, '') = ? AND id <> ?", name, group.parentId || "", group.id);
    if (clash) throw new HttpError(400, `“${name}” adlı bir ${group.parentId ? "alt grup" : "grup"} zaten var.`);
    store.run("UPDATE plan_groups SET name = ?, updated_at = ? WHERE id = ?", name, now(), group.id);
    audit(user, "plan.group.renamed", group.id, { previous: group.name, name });
    changed(user, { groups: true });
    ok(res, { groups: groupTree() });
  });
  router.delete("/api/workspace/plans/groups/:id", async ({ req, res, params }) => {
    const user = auth.requirePermission(req, "plans.manage");
    const group = groupOrNull(limited(params.id, 120, "Grup"));
    if (!group) throw new HttpError(404, "Grup bulunamadı.");
    const column = group.parentId ? "subgroup_id" : "group_id";
    const used = store.get(`SELECT COUNT(*) AS n FROM plans WHERE deleted_at IS NULL AND ${column} = ?`, group.id).n;
    if (used) throw new HttpError(409, `Bu ${group.parentId ? "alt grupta" : "grupta"} ${used} taksit kartı var. Önce kartları başka gruba taşıyın.`);
    store.tx(() => {
      const children = store.all("SELECT * FROM plan_groups WHERE parent_id = ? ORDER BY position", group.id);
      for (const child of children) {
        const childUsed = store.get("SELECT COUNT(*) AS n FROM plans WHERE deleted_at IS NULL AND subgroup_id = ?", child.id).n;
        if (childUsed) throw new HttpError(409, "Grubun alt gruplarında taksit kartı var. Önce kartları taşıyın.");
        store.run("DELETE FROM plan_groups WHERE id = ?", child.id);
      }
      // 2.5.8 (S-258-34 = A): grup, alt gruplarıyla birlikte Silinenler'de durur.
      trash?.add({
        kind: "plan-group",
        ref: group.id,
        title: group.name,
        detail: group.parentId ? `Alt grup · ${groupOrNull(group.parentId)?.name || ""}` : children.length ? `${children.length} alt grubuyla` : "",
        payload: { group: store.get("SELECT * FROM plan_groups WHERE id = ?", group.id), children, plans: store.all(`SELECT id FROM plans WHERE ${column} = ?`, group.id).map(row => row.id) },
        user,
      });
      store.run("DELETE FROM plan_groups WHERE id = ?", group.id);
      store.run(`UPDATE plans SET ${column} = NULL WHERE ${column} = ?`, group.id);
      audit(user, "plan.group.deleted", group.id, { name: group.name, parentId: group.parentId });
    });
    changed(user, { groups: true });
    ok(res, { groups: groupTree() });
  });

  // ---------- Kart okuma ----------
  const PLAN_SQL = `SELECT p.id, p.account_id AS accountId, p.ref_no AS refNo, p.registered_on AS registeredOn, p.case_key AS caseKey, p.case_source AS caseSource, p.case_title AS caseTitle, p.group_id AS groupId, p.subgroup_id AS subgroupId, p.name, p.note, p.phone, p.total, p.status, p.covers_balance AS coversBalance, p.closed_at AS closedAt, p.close_rule AS closeRule,
      p.invoice_id AS invoiceId, COALESCE((SELECT i.number FROM invoices i WHERE i.id = p.invoice_id), '') AS invoiceNumber,
      p.created_by AS createdBy, p.created_at AS createdAt, p.updated_at AS updatedAt, COALESCE(u.display_name, '') AS actorName,
      COALESCE(g.name, '') AS groupName, COALESCE(s.name, '') AS subgroupName, COALESCE(ac.name, '') AS accountName, COALESCE(ac.ref_no, '') AS accountRef
    FROM plans p LEFT JOIN users u ON u.id = p.created_by LEFT JOIN plan_groups g ON g.id = p.group_id LEFT JOIN plan_groups s ON s.id = p.subgroup_id
      LEFT JOIN accounts ac ON ac.id = p.account_id AND ac.deleted_at IS NULL`;
  // updatedAt: taksit düzeltme formunun iyimser kilidi (BİRLEŞİK TUR 3, YAN-B).
  const itemsOf = planId => store.all("SELECT id, seq, due_date AS dueDate, amount, note, updated_at AS updatedAt FROM plan_items WHERE plan_id = ? ORDER BY due_date, seq", planId);
  const entriesOf = planId =>
    store.all(
      `SELECT e.id, e.item_id AS itemId, e.kind, e.amount, e.date, e.note, e.method, e.receipt_no AS receiptNo, e.cheque_id AS chequeId, e.opening, e.fin_ref AS finRef, e.created_by AS createdBy, e.created_at AS createdAt, e.updated_at AS updatedAt,
              COALESCE(u.display_name, '') AS actorName
       FROM plan_entries e LEFT JOIN users u ON u.id = e.created_by WHERE e.plan_id = ? ORDER BY e.date, e.created_at, e.rowid`,
      planId,
    ).filter(entry => writtenBy(store, entry.createdAt));
  const planRow = id => {
    const plan = store.get(`${PLAN_SQL} WHERE p.id = ? AND p.deleted_at IS NULL`, limited(id, 120, "Kart"));
    if (!plan) throw new HttpError(404, "Taksit kartı bulunamadı. Silinmiş olabilir.");
    return plan;
  };
  // 2.4.9 C1 TUR 1 (C1 dar kontrol ORTA; cari yazımındaki desen — routes/accounts.mjs addEntry): kart isteğin başında okunur; gövde beklenirken (await readJson)
  // kart silinirse tahsilat / iade / tahsilat düzeltmesi / taksit ekleme / taksit düzeltmesi SİLİNMİŞ KARTA yazılıyordu (yanıt 404, kayıt yazılmış). Yazım
  // işleminin İÇİNDE (store.tx / bank.post prepare) kart yeniden denetlenir: silinmişse 404, hiçbir şey yazılmaz. Otomatik Dağıt ve kart düzenleme işlemin
  // içinde detail() → planRow ile zaten geri alınır.
  const assertPlanLive = planId => {
    planRow(planId);
  };
  // 2.5.7 (G4): geçen yılın taksitli faturasının kartı yeni yıl dosyasında faturaya bağlı görünmez (faturası arşivde); tutarı biten kartta bağ arşiv başvurusundan okunur — kart devirden sonra da "İade Edildi".
  const ofInvoice = plan => (plan.invoiceId || Number(plan.total) > 0.005 || !store.get("SELECT 1 AS found FROM archive_refs WHERE src_table = 'plans' AND src_id = ? AND field = 'invoice_id' AND archive_id <> ''", plan.id) ? plan : { ...plan, invoiceId: "arsiv" });
  const shape = (plan, user) => {
    const items = itemsOf(plan.id);
    const entries = entriesOf(plan.id);
    const ledger = allocate(ofInvoice(plan), items, entries, { today: today() });
    const manage = canUser(user, "plans.manage");
    const bankLinked = entries.filter(entry => entry.finRef && !entry.opening).length;
    return {
      ...plan,
      ...ledger,
      // Yargıç K1 (plan §3.8 "Taksit kartı"): banka bağlı tahsilatı olan kart silinmez; Sil'in nedeni kartta görünür yazılır.
      deleteBlock: bankLinked ? bankLinkedText(bankLinked) : "",
      // Çekle yapılan tahsilat (v2.0.7) çekin kartından yönetilir (tahsil/karşılıksız/geri al); burada düzeltilmez.
      // Açılış (devir) kaydını (v2.0.8) yalnız kart yöneten roller düzeltir.
      entries: entries.map(entry => ({ ...entry, opening: Boolean(entry.opening), editable: !entry.chequeId && (manage || (!entry.opening && entry.createdBy === user.id)) })),
      canManage: manage,
      canCollect: canUser(user, "plans.collect"),
    };
  };
  const detail = (id, user) => shape(planRow(id), user);
  // 2.5.0 Ç5-B (S50 = A, M1a, M1e, K8-3): cariye bağlı kartın taksit kalanı TEK YÜKÜMLÜLÜK KUYRUĞU'ndan (lib/obligation-queue.mjs) — kart seçilmeden alınan cari tahsilatının
  // kapattığı pay dahil ("Taksitler, zil ve takvim bunu gösterir"); accountPaid = o pay. Görünüm katmanı: kartın kendi hesabı (allocate; shape / forAccount / summariesByAccount —
  // cari defteri ve WhatsApp Ç5-C'ye kadar bunu okur) DEĞİŞMEZ. Carisiz eski kartta ve işlem içinde allocate aynen.
  const queueOf = () => (store.inTransaction ? null : invoices()?.allObligations?.() || null);
  function withQueue(plan, ledger, all, day = today()) {
    const map = plan.accountId && all ? all.get(plan.accountId)?.installments.get(plan.id) : null;
    if (!map) return ledger;
    const closed = plan.status === "closed";
    // 2.5.0 Ç7b tur 3b (karar (6) "Borçta Kalsın", S205 = A): kalanı düşülmüş (eski kural) kapalı kart bugünkü gibi kartın kendi hesabıyla ve "Kapalı" kalemlerle gösterilir (frozen);
    // Borçta Kalsın ile kapatılmış kartın kalanı carinin borcunda durur → kuyruktan AÇIK kart gibi gösterilir (Ödenen / Kalan / durum), kalemin günü kuyruğun vadesi (kapanışın
    // ertesi günü; kapanıştan önce vadesi geçmiş kalem kendi vadesinde — lib/accounts.mjs keptDueSql, Tek Yükümlülük Kuyruğu'nun girdisi). Kartın durumu "Kapalı" kalır.
    const frozen = closed && waivesRemaining(plan);
    const kept = closed && !frozen;
    // 2.5.3 G1 — madde 4 (B 203, S-K4B3-1 = C): kilitten sonra kilitli döneme ait faturaya yazılan iadenin kartın taksitini kapatan payı Tahsil Edilen değil, İade ile Kapanan.
    const notes = frozen ? null : heldNotesOf(plan, map);
    const items = ledger.items.map(item => {
      const row = notes ? notedRow(map.get(item.id), notes) : map.get(item.id);
      const remaining = roundMoney(Math.min(item.amount, row ? row.remaining : 0));
      const accountPaid = row ? roundMoney(row.byAccount) : 0;
      const dueDate = kept && row?.vade ? row.vade : item.dueDate;
      const days = kept && row?.vade ? daysUntil(row.vade, day) : item.days;
      const state = remaining <= 0.005 ? "paid" : frozen ? "closed" : days < 0 ? "overdue" : days === 0 ? "today" : days <= 7 ? "upcoming" : "open";
      // held: kalanın şüpheli kuyruğundaki kısmı (M13) — takvim / zil / Vade Takip kalemine girmez (S3; Vade Takip'te şüpheli ayrı satır).
      const held = row ? roundMoney(Math.min(remaining, row.doubtful || 0)) : 0;
      // ownRemaining: kartın KENDİ hesabıyla kalan (allocate) — S118 = B (tur 2b-2): tahsilat formunun önerdiği tutar bundan (sınır ve soru da kartın kendi kalanından).
      // paid (Ç5-B kapanış düzeltmesi, S129 = A — KULLANICI KARARI 12.11 13:26 AYNEN: "taksit satırının 'Ödenen'i de TEK KUYRUKTAN gösterilir (ekranda tek sayı …)"):
      // satırın Ödenen'i = taksitin kuyrukta TAHSİL EDİLEN kısmı (lib/obligation-queue.mjs `collected`: kart tahsilatı + kart seçilmeden alınan tahsilatın / avansın payı);
      // kartın kendi tahsilatı ownPaid'de. Kapatılmış kartta bugünkü gösterim AYNEN (kural yazılmadı — kapanış dar kontrolünün kapsam dışı gözlemi).
      // returned (birleşik tur 8, S151 = B / S158 = A): satırın faturasız iade / Değersiz Alacak ile kapanan kısmı — tahsilat değildir, Ödenen'e girmez, ayrı gösterilir.
      const paid = frozen ? item.paid : roundMoney(Math.min(item.amount, row ? row.collected || 0 : 0));
      const returned = frozen || !row ? 0 : roundMoney(Math.max(0, Math.min(item.amount - paid, row.returned || 0)));
      // nettedNote / nettedBuy (S-254-KART-KALAN = B, S-255-9 = A): satırın Alacak Yaz / alışla kapanan kısmı — Ödenen'e girmez, ayrı gösterilir.
      const nettedNote = frozen || !row ? 0 : roundMoney(Math.max(0, Math.min(item.amount - paid - returned, row.nettedNote || 0)));
      const nettedBuy = frozen || !row ? 0 : roundMoney(Math.max(0, Math.min(item.amount - paid - returned - nettedNote, row.nettedBuy || 0)));
      // returnClosed (madde 4): taksitin TAMAMI bu sınıftaki iadeyle kapandı (para almadan) — satırın durumu 'İade ile Kapandı'.
      const returnClosed = Boolean(notes) && state === "paid" && paid <= 0.005 && row?.noted > 0.005;
      // discount (S-258-7 = A): nettedNote'un taksit indiriminden gelen kısmı — ekranda "İndirim" adıyla.
      const discount = nettedNote > 0 ? roundMoney(Math.min(nettedNote, discountOf(row))) : 0;
      return { ...item, ...(discount ? { discount } : {}), ...(kept ? { dueDate, days, planDueDate: item.dueDate } : {}), remaining, ownRemaining: item.remaining, paid, returned, nettedNote, nettedBuy, ownPaid: item.paid, held, accountPaid, partial: remaining > 0.005 && remaining < item.amount - 0.005, state, ...(returnClosed ? { returnClosed: true } : {}) };
    });
    // Ç5-B tur 2a (O-3): taksitlere bölünmemiş kalan ("rest") ve Taksit İadesi ("back") kuyruk kalanındadır (kalemleri queueExtras: takvim / zil / Vade Takip / nakit akışı).
    // Ç5-B tur 2b-2 (ekran yürüyüşü 1 Y2; BAŞ MİMAR KARARI 11.11 05:48 — sunum, S91 = A'nın sonucu): bu kalemin günü geçmişse kart da "Gecikti" sayılır (Taksitler'in Geciken
    // sekmesi, liste göstergesi, kart penceresindeki Geciken kutusu) — zil / Vade Takip / cari kartındaki gecikmişle AYNI sayı. Geciken tutarı (totals.overdue) bu kalemi de
    // sayar, taksit sayısı (overdueCount) yalnız taksitleri; kalemler ayrı (overdueExtras — kutu metni "taksitlendirilmemiş kalan"ı ayrı söyler). Bugün açılan taksitsiz
    // kart Gecikti olmaz (kalemin günü kartın açılış günü; ertesi günden — S1).
    const extras = queueExtras(plan, all, day);
    const lateExtras = extras.filter(item => item.state === "overdue");
    const overdue = items.filter(item => item.state === "overdue");
    const next = items.find(item => item.remaining > 0.005 && item.state !== "closed") || null;
    const remaining = roundMoney(items.reduce((sum, item) => sum + item.remaining, 0) + extras.reduce((sum, item) => sum + item.remaining, 0));
    const accountPaid = roundMoney(items.reduce((sum, item) => sum + item.accountPaid, 0));
    let state = ledger.state;
    // Ç5-B tur 2b-1 (DK-C5BT2A G-2; beklenen v2.4.9 lib/plans.mjs allocate "total > 0 && kalan 0 && hepsi ödendi"): kuyruk kalanı Mevcut Borç kartında taksitlere
    // bölünmemiş borcu İÇERMEZ (o kısım alttaki borç kalemi olarak kalır — lib/accounts.mjs coverTotal = min(tutar, taksitler)); taksiti olmayan kartta taksit listesi boş →
    // "hepsi ödendi" doğru sayılıyor, kart açılır açılmaz "Bitti" oluyordu (v2.4.9: Aktif). Bitti için ayrıca: kartın KENDİ kalanı 0 (v2.4.9 kuralı) YA DA taksiti olup
    // taksitlere bölünmemiş kapsam kalmamış (S50 = A: kart seçilmeden alınan tahsilatın kapattığı taksitler — bugünkü gibi) YA DA gösterilen Kalan 0 (aşağıda).
    const overdueExtras = lateExtras.map(item => ({ key: item.key, label: item.label, amount: item.remaining }));
    // S129 = A (KULLANICI KARARI 12.11 13:26 AYNEN: "taksit kartının penceresindeki 'Tahsil Edilen' / 'Kalan' göstergeleri, Taksitler listesindeki aynı sütunlar ve taksit
    // satırının 'Ödenen'i de TEK KUYRUKTAN gösterilir (ekranda tek sayı: örnekte kart 900, bağsız tahsilat 500 → Tahsil Edilen 500 · Kalan 400; kart 600, bağsız tahsilat
    // 800 → Kalan 0 · Tamamlandı); tahsilat formunun sınırı / sorusu / önerilen tutarı S118 = B'deki gibi kartın KENDİ kalanından kalır"): totals.paid / totals.remaining
    // GÖSTERİLEN sayılardır (shownTotals); kartın kendi hesabı totals.ownPaid / ownRemaining (lib/plans.mjs allocate) — sınır, Mutabakat Testi, mutabakat motoru bunları okur.
    const shownMap = notes ? notedMap(map, notes) : map;
    let shown = frozen ? { paid: ledger.totals.paid, remaining: ledger.totals.remaining, returned: 0, nettedNote: 0, nettedBuy: 0 } : shownTotals(plan, ledger.totals, shownMap, all.get(plan.accountId));
    // Bölünmemiş kısma düşen indirim ("rest" satırı) da İndirim'dir.
    const discount = frozen ? 0 : roundMoney(Math.min(shown.nettedNote, [...(map?.values() || [])].reduce((sum, row) => sum + discountOf(row), 0)));
    if (!frozen && all.get(plan.accountId)?.avansSplit?.has(plan.id)) shown = splitShown(ledger.totals, remaining, shown);
    // 2.5.7 (A32; S129 = A: "Kalan 0 · Tamamlandı"): Mevcut Borç kartı, bölünmemiş kısmı da kapanınca (gösterilen Kalan 0) biter; o kısmı hâlâ açık olan bitmez. Taksitsiz Yeni Borç / fatura kartı bugünkü gibi.
    // 2.5.8: kaporalı faturanın kartında o kısım kaporaya ayrılmıştır, kuyruk kalanının içindedir; kalanı kapanınca kart biter (kapora silinip yerine sonradan ödenmiş de olsa).
    const ownLeft = roundMoney(ledger.totals?.remaining ?? 0);
    const unsplit = unsplitRow(plan, all.get(plan.accountId));
    const advance = frozen ? 0 : unsplit?.deducted || 0;
    const unplanned = plan.coversBalance ? roundMoney(Math.max(0, (ledger.totals?.total ?? 0) - (ledger.totals?.planned ?? 0))) : 0;
    const settled = (ledger.totals?.total ?? 0) > 0.005 && remaining <= 0.005 && items.every(item => item.state === "paid") && (ownLeft <= 0.005 || (unsplit?.reserved > 0.005 && unplanned <= unsplit.reserved + 0.005) || (items.length > 0 && unplanned <= 0.005) || (all.get(plan.accountId)?.coverage?.has(plan.id) && shown.remaining <= 0.005));
    if (!closed) state = settled || (ledger.returnedAll && remaining <= 0.005) ? "done" : overdue.length || lateExtras.length ? "overdue" : "active";
    return {
      ...ledger,
      items,
      // ownOverdue: kartın kendi hesabıyla gecikmiş (taksit − kart tahsilatı; eski anlam) — onarım / göç karşılaştırmaları için.
      totals: { ...ledger.totals, paid: shown.paid, remaining: shown.remaining, returned: shown.returned, nettedNote: shown.nettedNote, nettedBuy: shown.nettedBuy, ...(discount ? { discount } : {}), ...(advance ? { advance } : {}), queueRemaining: remaining, accountPaid, overdue: roundMoney(overdue.reduce((sum, item) => sum + item.remaining, 0) + lateExtras.reduce((sum, item) => sum + item.remaining, 0)), overdueCount: overdue.length, overdueRest: roundMoney(lateExtras.reduce((sum, item) => sum + item.remaining, 0)), overdueExtras, ownOverdue: ledger.totals.overdue ?? 0 },
      next: next ? { id: next.id, seq: next.seq, dueDate: next.dueDate, remaining: next.remaining, days: next.days, state: next.state } : null,
      // S118 = B: kartın KENDİ hesabıyla sıradaki taksit (formun önerdiği tutar; ledger.next = allocate).
      ownNext: ledger.next || null,
      state,
      // madde 4: kart penceresinin Hareketler'indeki iade satırları (bu sınıftaki iadenin kapattığı taksitler — para hareketi değildir, Tahsilat / Ödeme toplamına girmez).
      ...(notes ? { returnRows: returnRowsOf(ledger.items, map, notes) } : {}),
    };
  }
  // 2.5.3 G1 — madde 4 (B 203; S-K4B3-1 = C — KULLANICI 05.12.2026 07:14 UTC AYNEN: "önerini uygula"; öneri: "kartta iadenin kapattığı kısım ayrı görünsün (taksitte 'İade ile Kapandı',
  // Hareketler'de iade satırı, 'Tahsil Edilen' yalnız para, ayrı 'İade ile Kapanan' göstergesi)"): kilit VARKEN kilitli döneme ait faturaya yazılan iade kartı küçültmez, kartın en eski açık
  // taksitlerini kapatır (S-K4B2 / S-K4B3-2 — P1 ailesi; kuyruk bu payı satırın `collected`ına sayar). Bu pay tahsilat değildir (S151 = B / S158 = A: "iade tahsilat değildir … HER kartta"):
  // gösterimde Tahsil Edilen'den İade ile Kapanan'a (`returned`) geçer. YALNIZ GÖSTERİM — Kalan (Toplam − Tahsil Edilen − İade ile Kapanan), Gecikmiş, bakiye, kapama sırası, sınır DEĞİŞMEZ.
  // Sınıf: kartı kapatan satış iadesi (kuyruğun byNote'u — iade kimliği → TL) kartın KENDİ faturasının iadesi ya da kesim kaydı bu kartı taşıyan iade (iade kartı küçültseydi kapanış kaydı olmazdı). Mevcut Borç kartının sınıfı
  // (keptCoverPlans) kuyrukta zaten İade ile Kapanan'da — kendi faturası olmadığından burada seçilmez. Sorgu yalnız kartı iade kapatmışsa (byNote) ve kart başına bir kez.
  function heldNotesOf(plan, map) {
    const ids = new Set();
    for (const row of map.values()) for (const id of Object.keys(row?.byNote || {})) if (id) ids.add(id);
    if (!ids.size) return null;
    const invoiceId = store.get("SELECT invoice_id AS i FROM plans WHERE id = ?", plan.id)?.i || "";
    // Devirli dosyada kartın faturası arşivde (kartın fatura bağı boş, iadenin asıl fatura bağı arşiv kimliği): iadenin YAZILDIĞI ANDAKİ kesim kaydı (heldCutItems — P1) bu kartı adıyla
    // taşır; devirli = devirsiz. Mevcut Borç kartının sınıfı (iadenin keptCovers kaydında bu kart) kuyrukta zaten İade ile Kapanan'da — seçilmez (iki kez sayılmaz).
    const rows = store
      .all("SELECT id, number, issue_date AS date, original_id AS originalId, payment_json AS j FROM invoices WHERE id IN (SELECT value FROM json_each(?)) AND kind = 'sale_return'", JSON.stringify([...ids]))
      .filter(row => {
        ids.delete(row.id);
        const payment = paymentOf(row.j);
        if (payment.keptCovers && typeof payment.keptCovers === "object" && (Array.isArray(payment.keptCovers) ? payment.keptCovers.includes(plan.id) : plan.id in payment.keptCovers)) return false;
        return (invoiceId !== "" && row.originalId === invoiceId) || Boolean(payment.heldCutItems && typeof payment.heldCutItems === "object" && payment.heldCutItems[plan.id]);
      });
    // İkinci devirde iade de arşivdedir: devrin geçmişinden okunur.
    if (ids.size) rows.push(...pastHeldReturns(store, plan.accountId, plan.id, [...ids]));
    return rows.length ? new Map(rows.map(row => [row.id, { number: row.number || "", date: String(row.date || "") }])) : null;
  }
  const paymentOf = text => {
    try {
      const payment = JSON.parse(text || "{}");
      return payment && typeof payment === "object" ? payment : {};
    } catch {
      return {};
    }
  };
  const notedOf = (row, notes) => roundMoney(Object.entries(row?.byNote || {}).reduce((sum, [id, amount]) => sum + (notes.has(id) ? Number(amount) || 0 : 0), 0));
  function notedRow(row, notes) {
    const noted = row ? Math.min(notedOf(row, notes), Number(row.collected) || 0) : 0;
    if (!(noted > 0.005)) return row;
    return { ...row, collected: roundMoney((Number(row.collected) || 0) - noted), returned: roundMoney((Number(row.returned) || 0) + noted), noted };
  }
  const notedMap = (map, notes) => new Map([...map].map(([key, row]) => [key, key === "back" ? row : notedRow(row, notes) || row]));
  function returnRowsOf(items, map, notes) {
    const numbers = itemNumbers(items);
    const rows = [];
    for (const item of items) {
      for (const [id, amount] of Object.entries(map.get(item.id)?.byNote || {})) {
        if (!notes.has(id) || !(Number(amount) > 0.005)) continue;
        rows.push({ id, number: notes.get(id).number, date: notes.get(id).date, itemId: item.id, no: numbers.get(item.id) ?? null, amount: roundMoney(Number(amount)) });
      }
    }
    return rows.sort((a, b) => a.date.localeCompare(b.date) || (a.no ?? 0) - (b.no ?? 0));
  }
  // S129 = A — kartın GÖSTERİLEN tahsil edileni ve kalanı (kart penceresi, Taksitler listesi, cari kartı, PDF / Excel / raporlar aynı sayı):
  //   Tahsil Edilen = taksitlerin (ve taksitlendirilmemiş kalanın) kuyrukta TAHSİL EDİLEN kısmı (`collected`: kart tahsilatı + kart seçilmeden alınan tahsilatın / avansın
  //                   payı) = satırların Ödenen toplamı; Mevcut Borç kartının taksitlere BÖLÜNMEMİŞ kısmına yazılan kart tahsilatı (o kısım kuyrukta kartın kalemi değildir —
  //                   alttaki borç kalemi olarak durur) kartın kendi hesabından, bugünkü gibi eklenir.
  //   Kalan = Toplam − Tahsil Edilen (kâhin KARARLAR Y6-4: "Kart kalan = toplam − ödenen").
  // Karar örnekleri yalnız PARAYLA kapanışı söyler. Para dışı kapanışta (elle Alacak / alış faturasıyla netleşme, iade ya da kırpma — EK-2B 32) karar yok: o tutar "tahsil
  // edilen" sayılmaz, kartın göstergesi bugünkü gibi kalır (kapanış düzeltme turu raporu "TOPLU SORULACAKLAR").
  const sumOf = (map, field) => {
    let sum = 0;
    for (const [key, row] of map) if (key !== "back") sum += row[field] || 0;
    return roundMoney(sum);
  };
  const collectedOf = map => sumOf(map, "collected");
  // Birleşik tur 8 (S151 = B, S158 = A): taksitlerin (ve taksitlendirilmemiş kalanın) faturasız iade / Değersiz Alacak ile kapanan kısmı.
  const returnedOf = map => sumOf(map, "returned");
  //   Birleşik tur 8 (S151 = B, S158 = A): iade / Değersiz Alacak ile kapanan kısım Tahsil Edilen DEĞİLDİR, `returned` (İade ile Kapanan) olarak ayrı durur; Kalan = Toplam −
  //   Tahsil Edilen − İade ile Kapanan (Kalan'ın sayısı değişmez: önceden iade Tahsil Edilen'in içindeydi). Tahsil Edilen + Kalan + İade ile Kapanan = Toplam (fazla tahsilat hariç).
  //   2.5.5 (S-254-KART-KALAN = B, S-255-9 = A): Alacak Yaz (nettedNote) ve alış (nettedBuy) ile kapanan kısım da Kalan'dan düşer, kendi adıyla. Tahsil Edilen + İade ile Kapanan + Alacak Yaz ile
  //   Kapanan + Alış ile Kapanan + Kalan = Toplam (fazla tahsilat hariç): sırayla, her biri kartın geri kalanını aşmadan.
  //   2.5.7 (A32; S129 = A, S-254-KART-KALAN = B, S-255-9 = A, S151 = B): Mevcut Borç kartının taksitlere bölünmemiş kısmını kapatan tahsilat / iade / Alacak Yaz / alış da (kuyruk: coverage.extra)
  //   kendi adıyla düşer: para karttan alınmış, carinin kartından alınmış ya da bölünmemiş kısım Otomatik Dağıt ile bölünmüş olsun, kartın Kalan'ı aynıdır.
  // Borç Yaz'ın azaltılmasıyla karttan düşen ödenmiş pay (kart kesiminin izi; silinen borç geri yüklenince düşülür). İadenin payı kendi belgesindedir (coverFreed). Yalnız alınanı tutarını aşan kartta okunur.
  const trimFreedOf = planId => roundMoney(store.all("SELECT type, payload_json AS json FROM audit_events WHERE entity_id = ? AND type IN ('plan.trimmed', 'plan.grown')", planId).reduce((sum, row) => sum + (row.type === "plan.grown" ? -1 : 1) * (Number(paymentOf(row.json).freed) || 0), 0));
  function shownTotals(plan, totals, map, tyk) {
    const total = totals.total || 0;
    const extra = tyk?.coverage?.get(plan.id)?.extra || {};
    const collected = collectedOf(map);
    const [returnedRaw, noteRaw, buyRaw] = ["returned", "nettedNote", "nettedBuy"].map(field => sumOf(map, field) + (extra[field] || 0));
    const unplannedPaid = tyk?.coverage?.has(plan.id) ? Math.max(0, Math.min(totals.extra || 0, totals.unplanned || 0), extra.collected || 0) : 0;
    // Kartın KENDİ fazla tahsilatı (kart toplamını aşan; K8 "Fazlasını Avans Yaz" — plan §3.10/3) bugünkü gibi Tahsil Edilen'de görünür ("fazla ₺…" notuyla; karar yok).
    const ownOver = roundMoney((totals.ownPaid ?? totals.paid ?? 0) - total);
    // S-258-62 = A: iadenin ya da borcu azaltmanın karşılıksız bıraktığı para öbür borçtadır, burada ikinci kez görünmez.
    const over = ownOver > 0 ? Math.max(0, roundMoney(ownOver - bouncedOf(plan.id) - (tyk?.coverage?.get(plan.id)?.freed || 0) - trimFreedOf(plan.id))) : 0;
    const paid = roundMoney(Math.min(total, collected + unplannedPaid) + over);
    const returned = roundMoney(Math.max(0, Math.min(returnedRaw, total - Math.min(total, collected + unplannedPaid))));
    let left = Math.max(0, total - paid - returned);
    const nettedNote = roundMoney(Math.min(noteRaw, left));
    left -= nettedNote;
    const nettedBuy = roundMoney(Math.min(buyRaw, left));
    return { paid, remaining: roundMoney(left - nettedBuy), returned, nettedNote, nettedBuy };
  }
  // Cari kartı / Cari Listesi (routes/accounts.mjs): kartın özetine (kartın kendi hesabı) aynı gösterilen sayıları verir. tyk: carinin kuyruğu (obligationsFor / allObligations
  // öğesi); yoksa ya da kart kapalıysa null (özet değişmez). Dönüş { paid, remaining, returned, nettedNote, nettedBuy }.
  function shownTotalsOf(plan, tyk) {
    const map = tyk && !waivesRemaining(plan) ? tyk.installments?.get(plan.id) : null;
    if (!map || !plan.totals) return null;
    const shown = shownTotals(plan, plan.totals, map, tyk);
    if (!tyk.avansSplit?.has(plan.id)) return shown;
    let remaining = 0;
    for (const row of map.values()) remaining += Number(row?.remaining) || 0;
    return splitShown(plan.totals, roundMoney(remaining), shown);
  }
  // 2.5.3 P1c — KS43-1 = A / KS44-1 = A (KULLANICI KARARLARI 12.12.2026 15:54 UTC / 13.12.2026 03:40 UTC, AYNEN: "hepsinde önerin" / "Öenirini uygula"): kapsayan Mevcut Borç kartının kilitli
  // iadeli sınıfında 'Fazlasını Avans Yaz' ile görünen Kalan'ı aşan tahsilat yazılmış kartta (yazıldığı anda bölünmüş — lib/obligation-queue.mjs avansSplit; sınıf sonradan bitse de) 'Tahsil
  // Edilen' karttan alınan paranın TAMAMI (kartın kendi tahsilatı — kart seçilmeden alınan sayılmaz, karta dönen avans ikinci kez sayılmaz); Kalan tek kuyruktan (taksitlerin açık kalanı). İade ile
  // Kapanan bugünkü gibi. YALNIZ GÖSTERİM; bu kartlar dışında AYNEN.
  function splitShown(own, remaining, shown) {
    return { paid: roundMoney(Math.max(0, Number(own.ownPaid ?? own.paid) || 0)), remaining: roundMoney(Math.max(0, remaining)), returned: shown.returned, nettedNote: shown.nettedNote, nettedBuy: shown.nettedBuy };
  }
  // Birleşik tur 8 (S142 = A — KULLANICI KARARI 13.11 03:44 AYNEN: "cari kartındaki taksit kartı satırında durum etiketi ve 'sıradaki taksit' de aynı (tek) hesaptan"): cari
  // kartının taksit kartı özeti kart penceresinin görünümünü (detailView ile aynı withQueue) taşır — Tahsil Edilen / Kalan, durum, geciken taksit sayısı, sıradaki taksit.
  // plan: forAccount öğesi (kartın kendi hesabı + taksitleri); tyk: carinin kuyruğu. Kuyruk yoksa (carisiz, işlem içi) null — özet kartın kendi hesabında kalır.
  function queueSummaryOf(plan, tyk) {
    if (!tyk || !plan?.accountId || !Array.isArray(plan.items) || !plan.totals) return null;
    const view = withQueue(plan, plan, new Map([[plan.accountId, tyk]]));
    return view === plan ? null : { totals: view.totals, state: view.state, next: view.next };
  }
  // Ç5-B tur 2a (O-3, S91 = A — vadesiz kayıt kayıt gününde vadeli kalem; C5 §2.10 madde 9 "Vade Takip gecikmiş tutarı = gecikmiş"): kuyruğun kart kalemlerinden TAKSİT
  // OLMAYANLAR — kartın taksitlere bölünmemiş kalanı (vade = kartın açılış günü) ve Taksit İadesi (iadeler tahsilatı aşınca; vade = son iade günü) — takvim / zil / Vade Takip /
  // nakit akışı kalemidir. Önceden gecikmişte sayılıyor, bu listelerde görünmüyordu (dar kontrol DK-C5B O-3). Kapatılmış kartta yok (kalan Kartı Kapat ile kapanır).
  const QUEUE_EXTRAS = [["rest", "Taksitlendirilmemiş Kalan"], ["back", "Taksit İadesi"]];
  /** 2.5.8 (S-258-44 = A): faturanın kartında taksitlere bölünmemiş kısım — düşen avansın karşılığı. Mevcut Borç kartında o kısım alttaki borçtadır (null). */
  const unsplitRow = (plan, tyk) => (plan.coversBalance && tyk && !tyk.coverage?.has(plan.id) ? tyk.installments?.get(plan.id)?.get("rest") || null : null);
  function queueExtras(plan, all, day) {
    // 2.5.0 Ç7b tur 3b: Borçta Kalsın ile kapatılmış kartın kalemleri de (kalan borçta); kalanı düşülmüş eski kapalı kartta yok.
    const map = plan.accountId && all && !waivesRemaining(plan) ? all.get(plan.accountId)?.installments.get(plan.id) : null;
    if (!map) return [];
    const out = [];
    for (const [key, label] of QUEUE_EXTRAS) {
      const row = map.get(key);
      const remaining = roundMoney(row?.remaining || 0);
      if (!row || !(remaining > 0.005)) continue;
      const days = daysUntil(row.vade, day);
      const state = days < 0 ? "overdue" : days === 0 ? "today" : days <= 7 ? "upcoming" : "open";
      out.push({ id: key, key, seq: 0, label, dueDate: row.vade, amount: roundMoney(row.amount), remaining, held: roundMoney(Math.min(remaining, row.doubtful || 0)), days, state, partial: remaining < roundMoney(row.amount) - 0.005 });
    }
    return out;
  }
  // Ç5-B tur 2b-1 (DK-C5BT2A G-1; tasarım §5 "tek cari: her istekte hesaplanır"): kart ekranı ve kartın yazım yanıtları kuyruğu YALNIZ kartın carisi için kurar
  // (invoices.obligationsFor — önbelleğin artımlı yolunun cari başına kurduğu sonuçla aynı işlev). Önceden bütün carilerin kuyruğu (allObligations → allSettled) okunuyordu:
  // yazımdan hemen sonra bütün carilerin izi yeniden hesaplanıyordu (100 bin satırda kart tahsilatı yanıtı ~0,15 → ~1,1 sn). Eşdeğerlik: test/tyk-tur2b1-250.test.mjs
  // (yanıt = ardından okuma = bütün carilerin kuyruğu). Liste (Taksitler) bütün carilerin kuyruğunu okumayı sürdürür.
  const AUDITOR = { id: "plans", role: "admin", permissions: [] };
  const queueFor = accountId => (store.inTransaction ? null : queueBuild(accountId));
  // 2.5.0 Ç7b aday düzeltme turu (YB-1; ana oturumun ekran yürüyüşü ORTA bulgusu): kuyruğu işlem İÇİNDE de kuran yol — YALNIZ Kartı Kapat onayının denetimi (shownRemaining)
  // çağırır. invoices.obligationsOf işlem içinde önbelleğe okumaz / yazmaz (kesinleşmemiş veri saklanmaz); queueFor / queueOf'un işlem içindeki davranışı (kuyruk yok) DEĞİŞMEDİ.
  function queueBuild(accountId) {
    if (!accountId) return null;
    const module = invoices();
    if (!module?.obligationsOf || module.legacyView) return null;
    const ledgerOf = () => {
      try {
        return accounts()?.detail ? accounts().detail(accountId, AUDITOR, { withRemaining: false }).ledger || null : null;
      } catch {
        return null; // silinmiş cari: kuyruk yok (carisiz kart gibi kartın kendi hesabı)
      }
    };
    // Ç5-B son tur (hız): aynı veri durumunda carinin kuyruğu bir kez kurulur (invoices.obligationsOf — yazım yanıtından hemen sonraki kart okuması yeniden kurmaz).
    const result = module.obligationsOf(accountId, ledgerOf);
    return result ? new Map([[accountId, result]]) : null;
  }
  // Kart ekranı (GET): kartın kendi hesabı + kuyruk görünümü.
  // 2.5.1 Mİ (S-Mİ1-1 = A): pencerenin, makbuzun ve kart ekstresinin taksit numarası görünen numara (lib/plan-item-no.mjs; kartın kendi vadesinden — shaped.items).
  // 2.5.2 UD #4586 devam 4 (ud4586e — BM-UD4586E-K8, BAŞ MİMAR KARARI; S118 = B "sınır, soru ve formda önerilen tutar kartın KENDİ kalanından"): kilitli hâlde kart küçülmez (S-KS35-2 = A),
  // ama kartın KENDİ hesabı 2.5.1'deki gibi — kuralına giren iadenin kartta tutulan payı (invoices.ownCardHeld) iadenin GÜNÜNDE kartı kesmiş sayılır (2.5.1'de iade kartı keserdi). Kesim kuralı
  // shrinkPlan / cutTargets'ın AYNISI, SANAL: iade başına (yazım sırası) o güne kadarki kart tahsilatlarıyla kesim = min(pay, o günkü kalan); önce allocate'e göre en eski açık taksitler, artarsa
  // sondan. Sonra MEVCUT allocate (lib/plans.mjs — değişmez) sanal taksitler + (toplam − kesim) + tahsilatlarla. history: kesimin tarihçesi (bütün tahsilatlar); entries: son allocate (düzeltmede
  // düzeltilen hariç). Dönüş { cut, ledger } ya da null (pay yok). YALNIZ assertRoom ve tek kartın ayrıntısı (detailView) çağırır — liste / özet / kuyruk yolları DEĞİŞMEZ.
  function heldLedger(plan, items, history, entries, held) {
    if (!held?.returns?.length) return null;
    const virtual = items.map(item => ({ ...item, amount: roundMoney(Number(item.amount) || 0) }));
    let cutTotal = 0;
    for (const part of held.returns) {
      const before = history.filter(entry => String(entry.date || "") <= part.date);
      const net = before.reduce((sum, entry) => sum + (entry.kind === "in" ? Number(entry.amount) || 0 : -(Number(entry.amount) || 0)), 0);
      const left = roundMoney(Math.max(0, (Number(plan.total) || 0) - cutTotal - Math.max(0, roundMoney(net))));
      const cut = roundMoney(Math.min(Number(part.amount) || 0, left));
      if (!(cut > 0.005)) continue;
      const open = new Map(allocate({ total: 0 }, virtual, before, { today: today() }).items.map(item => [item.id, item.remaining]));
      const byDue = [...virtual].sort((a, b) => (a.dueDate === b.dueDate ? a.seq - b.seq : a.dueDate < b.dueDate ? -1 : 1));
      let rest = cut;
      // 2.5.3 P1 (S-DKUD4586E-1 öneri A, S-FARK251-1 = B): iadenin KESİM KAYDI varsa (yazıldığı anda kestiği taksitler — invoices.ownCardHeld `items`) kendi hesap o taksitleri keser
      // (tahsilat silinse de, önceki iade iptal edilse de kayıttaki taksit); kaydı olmayan iade (ve kaydı aşan pay) bugünkü gibi en eski açık taksitten.
      for (const rec of Array.isArray(part.items) ? part.items : []) {
        if (!(rest > 0.005)) break;
        const item = virtual.find(row => row.id === rec?.id);
        if (!item) continue;
        const take = roundMoney(Math.min(rest, Number(rec.take) || 0, item.amount));
        if (!(take > 0.005)) continue;
        item.amount = roundMoney(item.amount - take);
        rest = roundMoney(rest - take);
      }
      for (const item of byDue) {
        if (!(rest > 0.005)) break;
        const take = roundMoney(Math.min(rest, open.get(item.id) || 0, item.amount));
        if (!(take > 0.005)) continue;
        item.amount = roundMoney(item.amount - take);
        rest = roundMoney(rest - take);
      }
      for (const item of [...byDue].reverse()) {
        if (!(rest > 0.005)) break;
        const take = roundMoney(Math.min(rest, item.amount));
        if (!(take > 0.005)) continue;
        item.amount = roundMoney(item.amount - take);
        rest = roundMoney(rest - take);
      }
      cutTotal = roundMoney(cutTotal + cut - rest);
    }
    if (!(cutTotal > 0.005)) return null;
    return { cut: cutTotal, ledger: allocate({ total: roundMoney((Number(plan.total) || 0) - cutTotal), status: plan.status }, virtual, entries, { today: today() }) };
  }
  // 2.5.5: devirle gelen kartın tek açılış satırı parayı en eski taksitten doldurur; geçmişi varsa eski yılın tahsilatları kendi taksitleriyle okunur. Yalnız 'hangi taksit açık' sorusunda (taksit
  // seçerek tahsilat ve kart penceresinin satır düğmesi / önerisi); kartın toplamları değişmez.
  function withPastEntries(planId, accountId, entries, { tolerant = false } = {}) {
    const past = entries.some(isDevirCardEntry) ? historyCardEntries(store, accountId, planId, { tolerant }) : null;
    if (!past) return entries;
    const back = bouncesOf(planId).map(({ id, amount, date, at }) => ({ id, itemId: "", kind: "out", amount, date, createdAt: at }));
    const fresh = entries.filter(entry => !isDevirCardEntry(entry) && !past.some(old => old.id === `plan-entry:${entry.id}`));
    return [...past, ...(back.length ? [...back, ...fresh].sort((a, b) => (a.date === b.date ? String(a.createdAt).localeCompare(String(b.createdAt)) : a.date < b.date ? -1 : 1)) : fresh)];
  }
  // Devir kartına geçen yıl sayılmış, yeni yılda dönen çekler: tahsilatı kartın açılış ödemesinin içindedir, dönüşü cari satırıdır — kartın KENDİ tahsilatından düşer (S118 = B sınırı, fazla tahsilat).
  const bouncesOf = planId => (devirCardRun(planId) ? pastBounces(store, { planId }) : []);
  const bouncedOf = planId => roundMoney(bouncesOf(planId).reduce((sum, row) => sum + (Number(row.amount) || 0), 0));
  function withPast(plan, view) {
    const entries = entriesOf(plan.id);
    const all = withPastEntries(plan.id, plan.accountId, entries);
    if (all === entries) return view;
    const own = allocate(plan, itemsOf(plan.id), all, { today: today() });
    const left = new Map(own.items.map(item => [item.id, item.remaining]));
    const bounced = bouncedOf(plan.id);
    const ownPaid = roundMoney((view.totals.ownPaid ?? view.totals.paid) - bounced);
    const totals = bounced > 0.005 ? { ...view.totals, ownPaid, ownRemaining: roundMoney(Math.max(0, view.totals.total - ownPaid)), extra: roundMoney(Math.max(0, ownPaid - view.totals.total)), pastBounced: bounced } : view.totals;
    return { ...view, totals, items: view.items.map(item => ({ ...item, ownRemaining: left.get(item.id) ?? item.ownRemaining })), ownNext: own.next || null };
  }
  // Tek kartın ayrıntısı: kartın KENDİ hesabının dört alanı (formun okuduğu — sıradaki taksit, satırın kendi kalanı, kendi kalan, fazla tahsilat) tutulan payla; gösterilen sayılar (S129 = A) aynen.
  function withHeld(plan, view) {
    const held = invoices()?.ownCardHeld?.(plan.id);
    if (!held) return view;
    const entries = entriesOf(plan.id);
    // Devirle gelen kartta hangi taksitin açık olduğu ve iadenin yazıldığı gün kartta kalan geçmişle okunur (withPast ile aynı küme); toplamlar kartın kendi satırlarından.
    const past = withPastEntries(plan.id, plan.accountId, entries);
    const own = heldLedger(plan, itemsOf(plan.id), past, entries, held);
    if (!own) return view;
    const ledger = past === entries ? own.ledger : heldLedger(plan, itemsOf(plan.id), past, past, held).ledger;
    const left = new Map(ledger.items.map(item => [item.id, item.remaining]));
    return {
      ...view,
      items: view.items.map(item => (left.has(item.id) ? { ...item, ownRemaining: left.get(item.id) } : item)),
      // Geçen yıl sayılıp yeni yılda dönen çek kartın parası değildir: "fazla" ondan doğmaz (2.5.8 T2-80).
      totals: { ...view.totals, ownRemaining: own.ledger.totals.remaining, extra: roundMoney(Math.max(0, own.ledger.totals.extra - bouncedOf(plan.id))) },
      ownNext: ledger.next || null,
    };
  }
  // 2.5.3 P1 — B 259: kartın KENDİ kalanı tutulan iade payıyla (withHeld'in ownRemaining'i; tutulan pay yoksa null — çağıran Toplam − ödenen kullanır).
  // 2.5.3 P1f (hız): pre — liste yolunun TEK sorguda okuduğu fatura (invoices.heldInvoicesOf); verilmezse kart başına okunur.
  function heldOwnRemaining(planId, pre = null) {
    const plan = store.get("SELECT id, total, status, account_id AS accountId FROM plans WHERE id = ? AND deleted_at IS NULL", planId);
    const held = plan ? invoices()?.ownCardHeld?.(plan.id, pre) : null;
    if (!held) return null;
    const entries = entriesOf(plan.id);
    const own = heldLedger(plan, itemsOf(plan.id), withPastEntries(plan.id, plan.accountId, entries, { tolerant: true }), entries, held);
    return own ? roundMoney(own.ledger.totals.remaining) : null;
  }
  const detailView = (id, user) => {
    const plan = planRow(id);
    const shaped = shape(plan, user);
    const view = withQueue(plan, shaped, queueFor(plan.accountId));
    return numberedView(withRoom(plan, withDiscount(withHeld(plan, withPast(plan, view === shaped ? shaped : { ...shaped, ...view })))), itemNumbers(shaped.items));
  };
  // ---------- Taksit indirimi (S-258-7 = A) ----------
  // Kartın Toplam'ı değişmez; cariye tek Alacak Yaz satırı yazılır, hangi taksitten ne kadar düştüğü satırın izindedir ('account.discount.spread'). Kalan, borç ve gecikmiş borç sırasından okunur
  // (lib/obligation-queue.mjs closeDiscount). Satır silinince kart eski hâline döner.
  // Kartın indirimleri: kartta yazılan ve faturanın düzenlenmesiyle eski kartından taşınan (carryDiscounts).
  const DISCOUNT_LINKS = "('plan.discounted', 'plan.discount.carried')";
  const discountIdsOf = planId => store.all(`SELECT payload_json AS json FROM audit_events WHERE entity_id = ? AND type IN ${DISCOUNT_LINKS} ORDER BY rowid`, planId).map(row => JSON.parse(row.json).entryId);
  const discountOf = row => Object.values(row?.discounts || {}).reduce((sum, amount) => sum + amount, 0);
  // İndirimin taksit başına payı (taksit → TL). İz yoksa kuyruk kurulmadan null.
  function discountRows(planId) {
    if (!store.get(`SELECT 1 AS found FROM audit_events WHERE entity_id = ? AND type IN ${DISCOUNT_LINKS} LIMIT 1`, planId)) return null;
    const accountId = store.get("SELECT account_id AS id FROM plans WHERE id = ? AND deleted_at IS NULL", planId)?.id || "";
    return queueBuild(accountId)?.get(accountId)?.installments.get(planId) || null;
  }
  /** Taksitlerin kartın KENDİ hesabıyla kalanından (S118 = B) indirim payı düşülür; o taksitte yer kalmayan pay sıradaki açık taksitten. */
  function lessDiscount(items, shares, field = "remaining") {
    let rest = 0;
    const out = items.map(item => {
      const share = shares.get(item.id) || 0;
      const take = Math.min(share, item[field]);
      rest = roundMoney(rest + share - take);
      return { ...item, [field]: roundMoney(item[field] - take) };
    });
    for (const item of out) {
      const take = Math.min(rest, item[field]);
      item[field] = roundMoney(item[field] - take);
      rest = roundMoney(rest - take);
    }
    return out;
  }
  // Tahsilat formunun önerisi (sıradaki taksit) ve satırların kendi kalanı indirimli.
  function withDiscount(view) {
    if (!view?.totals?.discount) return view;
    const items = lessDiscount(view.items, new Map(view.items.map(item => [item.id, item.discount || 0])), "ownRemaining");
    const next = items.find(item => item.ownRemaining > 0.005);
    return { ...view, items, ownNext: next && view.ownNext ? { id: next.id, seq: next.seq, dueDate: next.dueDate, remaining: next.ownRemaining, days: next.days, state: next.state } : null };
  }
  // open: [{ id, left }] (kuruş, vade sırasıyla). "last": son taksitten başlayarak; "equal": açık taksitlere eşit, kalanı küçük olan taksit kadarını alır, kuruş farkı son taksitte.
  function spreadDiscount(open, amount, spread) {
    const rows = open.map(row => ({ ...row, take: 0 }));
    let rest = amount;
    if (spread === "last") for (const row of [...rows].reverse()) rest -= row.take = Math.min(rest, row.left);
    else while (rest > 0) {
      const live = rows.filter(row => row.left > row.take);
      if (!live.length) break;
      const share = Math.floor(rest / live.length);
      for (const row of share ? live : live.slice(-1)) {
        const take = Math.min(share || rest, row.left - row.take);
        row.take += take;
        rest -= take;
      }
    }
    return Object.fromEntries(rows.filter(row => row.take > 0).map(row => [row.id, row.take / 100]));
  }
  const spreadOf = entryId => {
    const row = store.get("SELECT payload_json AS json FROM audit_events WHERE entity_id = ? AND type = 'account.discount.spread' ORDER BY rowid DESC LIMIT 1", entryId);
    return row ? JSON.parse(row.json) : null;
  };
  // Payları yalnız gerekince yazar; removed: dağıtımı değiştiren, silinen indirim — geri yüklenince öbürlerinin önceki payları buradan döner (respreadRestored).
  function writeSpread(user, entryId, last, items, removed = "") {
    const { undo: _, ...kept } = last;
    if (JSON.stringify(last.items) !== JSON.stringify(items)) audit(user, "account.discount.spread", entryId, { ...kept, items, ...(removed ? { undo: { by: removed, items: last.items } } : {}) });
  }
  /** Kartın indirimleri bugünkü taksitlere yeniden dağıtılır (Otomatik Dağıt; indirimin tutarı değişince, indirim silinince). Çağıranın işleminde. */
  function respreadPlan(user, planId, { removed = "" } = {}) {
    const rows = discountRows(planId);
    if (!rows) return;
    const items = itemsOf(planId).filter(item => rows.has(item.id));
    const amounts = new Map();
    for (const item of items) for (const [id, amount] of Object.entries(rows.get(item.id).discounts || {})) amounts.set(id, (amounts.get(id) || 0) + Math.round(amount * 100));
    const open = items.map(item => ({ id: item.id, left: Math.round((rows.get(item.id).remaining + discountOf(rows.get(item.id))) * 100) }));
    // Yazılış sırasıyla: önce yazılan indirim önce yerleşir.
    for (const entryId of discountIdsOf(planId).filter(id => amounts.has(id))) {
      const last = spreadOf(entryId);
      const shares = spreadDiscount(open, amounts.get(entryId), last?.spread);
      for (const row of open) row.left -= Math.round((shares[row.id] || 0) * 100);
      if (last) writeSpread(user, entryId, last, shares, removed);
    }
  }
  const discountCard = (accountId, entryId) => {
    const planId = spreadOf(entryId)?.planId;
    return planId ? store.get("SELECT id FROM plans WHERE id = ? AND account_id = ? AND deleted_at IS NULL", planId, accountId)?.id || "" : "";
  };
  const respreadDiscount = (user, accountId, entryId, { removed = false } = {}) => {
    const planId = discountCard(accountId, entryId);
    if (planId) respreadPlan(user, planId, { removed: removed ? entryId : "" });
  };
  const discountedAfter = (planId, since) => Boolean(store.get(`SELECT 1 AS found FROM audit_events WHERE entity_id = ? AND type IN ${DISCOUNT_LINKS} AND created_at > ? LIMIT 1`, planId, since));
  /** since: silinen, düzeltilen ya da geri gelen kaydın (tahsilat, iade, Alacak Yaz, Mahsup Et) yazım anı. Ondan sonra indirim yapılmış kartlarda indirimler bugünkü taksitlere yeniden dağıtılır: kayıt hiç yazılmamış (silinmemiş) gibi (S-258-91). */
  function respreadAfter(user, accountId, since, entryId = "") {
    if (!accountId || !since || (entryId && spreadOf(entryId))) return; // indirim satırının kendisi: respreadDiscount / respreadRestored
    for (const { id } of store.all("SELECT id FROM plans WHERE account_id = ? AND deleted_at IS NULL", accountId)) if (discountedAfter(id, since)) respreadPlan(user, id);
  }
  /** Silinenler'den dönen indirim hiç silinmemiş gibidir: kendi payları ve silinmesinin değiştirdiği öbür payları geri gelir. Taksitler ya da indirimler o arada değiştiyse yeniden dağıtılır. */
  function respreadRestored(user, accountId, entryId, since) {
    const planId = discountCard(accountId, entryId);
    if (!planId) return;
    const current = new Set(itemsOf(planId).map(item => item.id));
    const moved = discountIdsOf(planId).map(id => [id, spreadOf(id)]).filter(([, last]) => last?.undo?.by === entryId);
    const known = [spreadOf(entryId).items, ...moved.map(([, last]) => last.undo.items)].every(items => Object.keys(items).every(id => current.has(id)));
    if (!known || discountedAfter(planId, since)) respreadPlan(user, planId);
    else for (const [id, last] of moved) writeSpread(user, id, last, last.undo.items);
  }
  /** Faturanın kaldırılmış son indirimli kartı ('' = yok): taksitsiz kaydedilip sonra yeniden taksitlendirilen faturada indirimler oradan taşınır (S-258-91). */
  const lastDiscountedCard = invoiceId => store.get(`SELECT p.id FROM plans p WHERE p.invoice_id = ? AND p.deleted_at IS NOT NULL AND EXISTS (SELECT 1 FROM audit_events a WHERE a.entity_id = p.id AND a.type IN ${DISCOUNT_LINKS}) ORDER BY p.deleted_at DESC, p.rowid DESC LIMIT 1`, invoiceId)?.id || "";
  /** Fatura düzenlenince kurulan yeni taksit kartı, kaldırılan kartın indirimlerini taşır; yeni taksitlere yeniden dağıtılır. */
  function carryDiscounts(user, fromId, toId) {
    const { rowid } = store.get("SELECT COALESCE(MAX(rowid), 0) AS rowid FROM audit_events");
    const ids = discountIdsOf(fromId).filter(id => store.get("SELECT 1 AS found FROM account_entries WHERE id = ? AND kind = 'credit'", id));
    for (const entryId of ids) {
      audit(user, "plan.discount.carried", toId, { entryId, from: fromId });
      audit(user, "account.discount.spread", entryId, { ...spreadOf(entryId), planId: toId, items: {} });
    }
    if (!ids.length) return;
    respreadPlan(user, toId);
    // Değişiklik Geçmişi ara adımı (payı boş satır) değil sonucu yazar.
    store.run("DELETE FROM audit_events WHERE rowid > ?1 AND type = 'account.discount.spread' AND EXISTS (SELECT 1 FROM audit_events n WHERE n.entity_id = audit_events.entity_id AND n.type = audit_events.type AND n.rowid > audit_events.rowid)", rowid);
  }
  /**
   * İndirimli kartın borcu kalkınca indirim müşteriye alacak kalmasın: işlem reddedilir, önce indirim satırı silinir (Değersiz Alacak'taki kural: S-DKM2-2 = A, S-DKM2T3-1 = A). Yazımdan önce kurulur,
   * yazımdan sonra check(): kart silinmiş, başka cariye geçmiş, faturası iptal edilmiş ya da tutarı indirimin altına inmişse 409. debt: işlemden sonra kartın borcundan kalan (peşin ve düşülen avans hariç).
   * Mevcut Borç kartında borç kartın dışındadır: ancak borcu azalan kartla birlikte cari eksiye düşerse. Mal iadesi denetlenmez: iade belgesinin tutarını kullanıcı yazar.
   * debtIds: silinen, iptal edilen ya da düzeltilen borç. Kartın borcu oysa (S-258-101) kart artık durmasa da — fatura taksitsiz kaydedilmiş, Mevcut Borç kartı kapatılmış ya da silinmiş — indirim açıkta kalmaz.
   */
  function discountGuard(accountId, user, { debtIds = [] } = {}) {
    const cards = !accountId ? [] : store.all(
      `SELECT p.id, p.name, p.total, p.status, p.invoice_id AS invoiceId, p.covers_balance AS covers, p.deleted_at AS deletedAt, SUM(e.amount) AS discount,
              COALESCE(NULLIF(p.invoice_id, ''), (SELECT COALESCE(NULLIF(json_extract(c.payload_json, '$.coverDebt'), ''), json_extract(c.payload_json, '$.saleMoveId')) FROM audit_events c WHERE c.entity_id = p.id AND c.type = 'plan.created' LIMIT 1)) AS debtId,
              (SELECT i.number FROM invoices i WHERE i.id = p.invoice_id) AS number
         FROM plans p CROSS JOIN audit_events a ON a.entity_id = p.id AND a.type IN ${DISCOUNT_LINKS}
         CROSS JOIN account_entries e ON e.id = json_extract(a.payload_json, '$.entryId') AND e.kind = 'credit' AND e.account_id = p.account_id
        WHERE p.account_id = ? GROUP BY p.id`, accountId,
    ).filter(card => !card.deletedAt || debtIds.includes(card.debtId));
    if (!cards.length) return null;
    const lost = (card, debt) => {
      if (debtIds.includes(card.debtId) && (debt === undefined || debt < card.discount - 0.005)) return true;
      if (card.deletedAt) return false;
      const now = store.get("SELECT total, status, invoice_id AS invoiceId, account_id AS accountId, deleted_at AS deletedAt FROM plans WHERE id = ?", card.id);
      const gone = Boolean(now.deletedAt) || now.accountId !== accountId;
      const less = now.total < card.total - 0.005;
      if (card.covers && !card.invoiceId) return !gone && (less || (now.status === "closed" && card.status !== "closed")) && ledgerBalanceMinor(store, accountId) < 0;
      if (gone || now.invoiceId !== card.invoiceId) return debt === undefined || debt < card.discount - 0.005;
      return less && now.total < card.discount - 0.005;
    };
    return {
      check(what, { debt } = {}) {
        const card = cards.find(row => lost(row, debt));
        const where = card && (!seesPlans(user) ? "müşterinin taksit kartına" : `${card.deletedAt && card.invoiceId ? `${card.number} faturasının taksitlerine` : `“${card.name}” taksit kartına`} ${tl(card.discount)}`);
        if (card) throw new HttpError(409, `${what}: ${where} indirim yazılmış; bu işlemden sonra indirim müşterinin alacağı olarak kalırdı. Önce cari kartındaki “Taksit indirimi” satırını silin, sonra yeniden deneyin.`, { code: "plan-discount-left", planId: card.id });
      },
    };
  }
  // Değersiz satırı olan caride kart küçülür ya da silinirken: bakiye ve (S-258-99 = A) kartın kendi borcundan yazılmış tutar. Mevcut Borç kartı borç değildir, yalnız bakiye.
  const writeOffGuardOf = (card, action) => invoices()?.writeOffGuardOf?.(card.accountId, card.coversBalance ? "" : card.id, action) ?? writeOffBalanceGuard(store, card.accountId, { action });
  const trDay = day => day.split("-").reverse().join(".");
  /** İndirim kartın açılışından önce durmaz: kartın (faturanın) günü indirimin gününden sonraya alınmaz (S-258-91). Taksitsiz kaydedilmiş faturada planId kaldırılan karttır. */
  function assertDiscountDay(planId, day) {
    const first = store.get("SELECT MIN(date) AS day FROM account_entries WHERE kind = 'credit' AND id IN (SELECT value FROM json_each(?))", JSON.stringify(discountIdsOf(planId))).day || "";
    if (!first || day <= first) return;
    const live = store.get("SELECT 1 AS found FROM plans WHERE id = ? AND deleted_at IS NULL", planId);
    throw new HttpError(409, `${live ? "Kartta" : "Faturada"} ${trDay(first)} günlü taksit indirimi var; ${live ? "kartın" : "faturanın"} günü ondan sonraya alınamaz. Önce cari kartındaki “Taksit indirimi” satırının gününü ileri alın ya da satırı silin.`, { code: "discount-day", planId });
  }
  /** Cari kartından düzeltilen indirim: kartın açılışından önceye alınmaz, kartın kalanını aşmaz (S-258-91). Taksit kartlarını görmeyen kişiye kartın günü ve kalanı yazılmaz (S-258-19 = A). */
  function assertDiscountEdit(user, accountId, previous, input) {
    const planId = discountCard(accountId, previous.id);
    const plan = planId ? planRow(planId) : null;
    const seen = seesPlans(user);
    if (!plan) {
      // Kartı kaldırılmış indirim (S-258-101): gün faturanın gününden önce, tutar müşterinin borcundan büyük olamaz.
      const gone = store.get("SELECT i.issue_date AS day FROM plans p LEFT JOIN invoices i ON i.id = p.invoice_id AND i.status = 'issued' WHERE p.id = ? AND p.account_id = ?", spreadOf(previous.id)?.planId || "", accountId);
      if (gone?.day && input.date !== previous.date && input.date < gone.day) throw new HttpError(409, `Taksit indiriminin günü, faturanın ${trDay(gone.day)} gününden önce olamaz.`, { code: "discount-day", field: "date" });
      const room = gone ? roundMoney(previous.amount + Math.max(0, ledgerBalanceMinor(store, accountId)) / 100) : 0;
      if (gone && roundMoney(input.amount - previous.amount) > 0.005 && input.amount > room + 0.005) throw new HttpError(409, `İndirim müşterinin borcundan (${tl(room)}) büyük olamaz.`, { code: "discount-over", field: "amount", remaining: room });
      return;
    }
    if (input.date !== previous.date && input.date < plan.registeredOn) throw new HttpError(409, `Taksit indiriminin günü, kartın açıldığı ${seen ? `${trDay(plan.registeredOn)} gününden` : "günden"} önce olamaz.`, { code: "discount-day", field: "date", ...(seen ? { planId } : {}) });
    if (!(roundMoney(input.amount - previous.amount) > 0.005)) return;
    const own = [...(discountRows(planId)?.values() || [])].reduce((sum, row) => sum + (row.discounts?.[previous.id] || 0), 0);
    const left = roundMoney(shownRemaining(plan, user) + own);
    if (input.amount > left + 0.005) throw new HttpError(409, `İndirim kartın kalanından ${seen ? `(${tl(left)}) ` : ""}büyük olamaz.`, { code: "discount-over", field: "amount", ...(seen ? { remaining: left } : {}) });
  }
  // Kartın indirimlerinin toplamı; devirle gelen kartta geçen yılınkiler geçmişten.
  function liveDiscount(planId, accountId) {
    const ids = new Set(discountIdsOf(planId));
    if (!ids.size) return 0;
    const now = store.get("SELECT COALESCE(SUM(amount), 0) AS sum FROM account_entries WHERE kind = 'credit' AND account_id = ? AND id IN (SELECT value FROM json_each(?))", accountId, JSON.stringify([...ids])).sum;
    const past = devirCardRun(planId) ? readHistory(store, accountId, { tolerant: true })?.lines || [] : [];
    return roundMoney(past.reduce((sum, line) => sum + (line.kind === "credit" && ids.has(line.id) ? line.credit : 0), now));
  }
  /** Silinen indirimin kartında o an kalan (Silinenler yüküne yazılır); indirim satırı değilse null. */
  const discountLeft = (user, accountId, entryId) => {
    const planId = discountCard(accountId, entryId);
    return planId ? shownRemaining(planRow(planId), user) : null;
  };
  /** Silinenler'den dönen indirim kartın gününden önce durmaz, kalanını aşmaz (S-258-101); silindiğinden beri kalan azalmadıysa hiç silinmemiş gibi döner. Satır yazılmadan önce. */
  function assertDiscountBack(user, accountId, entryId, { amount, date, cardLeft = amount }) {
    const planId = discountCard(accountId, entryId);
    if (!planId) return;
    const plan = planRow(planId);
    const seen = seesPlans(user);
    if (date < plan.registeredOn) throw new HttpError(409, `Taksit indirimi geri yüklenemez: indirim ${trDay(date)} günlü, taksit kartı ${seen ? `${trDay(plan.registeredOn)} gününde` : "daha sonra"} açılmış. Önce kartın gününü geri alın ya da indirimi karttan yeniden yazın.`, { code: "discount-day", ...(seen ? { planId } : {}) });
    const left = shownRemaining(plan, user);
    if (Math.min(amount, cardLeft) > left + 0.005) throw new HttpError(409, `Taksit indirimi geri yüklenemez: indirim ${tl(amount)}, ${seen ? `kartın kalanı ${tl(left)}` : "kartın kalanı daha az"}; fazlası müşterinin alacağı olarak kalırdı. İndirimi, kalanı aşmayacak şekilde karttaki İndirim ile yeniden yazın.`, { code: "discount-over", ...(seen ? { remaining: left, planId } : {}) });
  }
  /** Silinenler'den dönen indirimin kartı silinmiş ya da borcu kalkmışsa aynı ret: önce kart geri gelir. Mevcut Borç kartının bilinen borcu Silinenler'de ya da iptal edilmişse indirim, müşterinin
   *  öbür borcu dursa da dönmez (S-258-101 = A). Çağıranın işleminde, satır yazıldıktan sonra. */
  function assertDiscountHome(accountId, entryId) {
    const planId = spreadOf(entryId)?.planId;
    const card = planId ? store.get("SELECT name, total, status, invoice_id AS invoiceId, covers_balance AS covers, account_id AS accountId, deleted_at AS deletedAt FROM plans WHERE id = ?", planId) : null;
    if (!card) return;
    const debtId = [...coverDebts([planId]).values()][0] || saleSources([planId]).get(planId) || "";
    const discount = store.get("SELECT COALESCE(SUM(amount), 0) AS sum FROM account_entries WHERE kind = 'credit' AND account_id = ? AND id IN (SELECT value FROM json_each(?))", accountId, JSON.stringify(discountIdsOf(planId))).sum;
    const own = !card.covers || card.invoiceId;
    if (!card.deletedAt && card.accountId === accountId && card.total > discount - 0.005 && (own || card.status !== "closed")) return;
    const credit = ledgerBalanceMinor(store, accountId) < 0;
    const debtGone = !own && debtId && store.get("SELECT 1 AS found FROM trash WHERE ref = ?1 AND restored_at IS NULL UNION ALL SELECT 1 FROM invoices WHERE id = ?1 AND status <> 'issued'", debtId);
    if (!own && !credit && !debtGone) return;
    throw new HttpError(409, `Taksit indirimi geri yüklenemez: “${card.name}” taksit kartı silinmiş, yenilenmiş ya da borcu kalkmış; indirim müşterinin ${debtGone && !credit ? "öbür borcundan düşerdi" : "alacağı olarak kalırdı"}. Kart Silinenler'deyse önce kartı ve borcunu geri yükleyin; değilse indirimi bugünkü karttaki İndirim ile yeniden yazın.`, { code: "plan-discount-left", planId });
  }
  // 2.5.3 G1b — açık nokta (a) (S118 = B; KS41-2 = B / KS42-1 = A; dk-g1 ön kapsam (6)): Tahsilat formunun sınırı ve önerisi sunucunun tahsilat sınırıyla AYNI hesaptan (roomOf —
  // assertRoom'un kalanı; cari kartının seçicisindeki collectLeft ile aynı küme ve hesap). Yalnız sınırın kartın kendi hesabından ayrılabildiği AÇIK kartlarda: Mevcut Borç kartı
  // (içine aldığı faturaya kilit varken iadesi yazılınca sınır görünen Kalan) ve kilit varken iadesi kartta pay tutan kart. Önceden form kartın kendi kalanını (ör. 900) önerip
  // "Kalan 900" diyordu, sunucu 900'ü görünen Kalan 600'le reddediyordu; aradaki iade de "carinin avansı" diye yazılıyordu. Gösterilen sayılar (Tahsil Edilen / Kalan / taksit
  // satırları), 409 kuralı ve bakiye DEĞİŞMEZ; yalnız formun okuduğu alan eklenir (kart penceresi ve kayıttaki Taksit Planı — aynı görünüm, S129 = A).
  // 2.5.4 d4: alan kartın ÜST düzeyinde (collectLeft) — toplamların içinde değil: gösterilen bir toplam değildir, formun sınırıdır.
  function withRoom(plan, view) {
    if (!view || plan?.status !== "active" || !((plan.coversBalance && !plan.invoiceId) || view.totals?.discount || invoices()?.ownCardHeld?.(plan.id))) return view;
    const room = roomOf(plan.id);
    return room ? { ...view, collectLeft: room.left } : view;
  }
  // 2.5.0 Ç7b aday düzeltme turu (YB-1): kart penceresinin GÖSTERDİĞİ kalan (detailView ile aynı kural — S129 = A tek kuyruk: totals.remaining) işlemin İÇİNDE, güncel kartla.
  // Önceden denetim detail() → shape() okuyordu: işlem içinde kuyruk kurulmadığı için kartın KENDİ hesabı (allocate) çıkıyordu — cari kartından tahsilat girilmiş kartta pencere
  // "Kalan 2.500" diye onay alıyor, sunucu "güncel kalan 3.000,00 TL" diye reddediyordu (pencere ikinci kez soruyordu). Karşılaştırma yazımla aynı işlemde (BEGIN IMMEDIATE):
  // denetimle yazım arasına başka yazım giremez. Carisiz kart / eski kapama görünümü: kuyruk yok → kartın kendi kalanı (pencere de onu gösterir).
  const shownRemaining = (plan, user) => {
    const shaped = shape(plan, user);
    const view = withQueue(plan, shaped, queueBuild(plan.accountId));
    return roundMoney(Number(view?.totals?.remaining) || 0);
  };
  // Yazım yanıtı (kart açma / düzenleme / durum, Otomatik Dağıt, taksit ve tahsilat işlemleri): okumayla aynı görünüm (O-2) + bütün carilerin kuyruk önbelleği BURADA yenilenir.
  // Ç5-B son tur (hız; iş listesi D "HIZ KABUL ÖLÇÜMÜ" 11.11 08:49 — hedef: çalışma dalına göre yazım + ilk okumalar toplamı ve hiçbir TEK yol kötüleşmesin): tur 2b-1 yanıtı
  // tek carinin kuyruğuna indirince bütün carilerin izinin taranması (100 bin satırda ~1 sn) yazımdan sonraki İLK liste / zil okumasına kaymıştı (zil 1,9–2,1 → 3,1–3,3 sn).
  // Tarama yeniden yazım yanıtında (çalışma dalındaki yeri); carinin kuyruğu yine BİR kez kurulur (obligationsOf'un sonucu artımlı yenilemede kullanılır — invoices.mjs).
  // İz taramasını yazımdan da okumadan da kaldırmak "kirli küme" tasarımıdır (önbelleğin yapısal işi; tasarım notu §13.3 — bu turda yapılmadı).
  // Kartları görmeyenin yazdığı karşılık yalnız kartın kimliğidir.
  const writeView = (id, user) => {
    if (!seesPlans(user)) return { id };
    const view = detailView(id, user);
    queueOf();
    return view;
  };

  // Sıra No (v2.0.5): Excel'deki "S.N" kolonu ya da kart açılırken verilen numara. Sayı olanlar sayı gibi sıralanır
  // ("2" < "10"); boş ya da sayı olmayan numara en sona.
  const refCompare = (a, b) => {
    const x = String(a.refNo || "");
    const y = String(b.refNo || "");
    if (!x || !y) return x ? -1 : y ? 1 : 0;
    return x.localeCompare(y, "tr", { numeric: true });
  };
  // Yeni kartın numarası: sayı olan en büyük numaradan bir sonraki.
  const nextRef = () => {
    let max = 0;
    for (const row of store.all("SELECT ref_no AS refNo FROM plans WHERE deleted_at IS NULL")) {
      const value = Number(String(row.refNo || "").replace(",", "."));
      if (Number.isFinite(value) && value > max) max = Math.floor(value);
    }
    return String(max + 1);
  };
  const SORTS = new Set(["no", "name", "due", "remaining", "registered"]);
  const STATUSES = new Set(["active", "overdue", "done", "closed", "all"]);
  const listQuery = params => ({
    q: text(params.get("q")).slice(0, 120),
    group: text(params.get("group")),
    subgroup: text(params.get("subgroup")),
    status: STATUSES.has(text(params.get("status"))) ? text(params.get("status")) : "active",
    sort: SORTS.has(text(params.get("sort"))) ? text(params.get("sort")) : "no",
    // Kayda bağlı kartlar (v2.0.6): yalnız bu kaydın kartları (açık veri oturumunda).
    caseKey: text(params.get("caseKey")).slice(0, 200),
    // Carinin kartları (v2.0.6).
    account: text(params.get("account")).slice(0, 120),
  });

  // Liste: her kart için özet (taksitler ve hareketler bellekte tek geçişte eşlenir; 5 bin kartta da hızlıdır).
  // ids (v2.1.0, §3.11): yalnız bu kartlar (mutabakat kapısı dokunulan kartları denetler); kartın hesabı aynıdır.
  function list(user, { q = "", group = "", subgroup = "", status = "active", sort = "no", caseKey = "", caseSource = "", account = "", ids = null } = {}) {
    const only = ids ? JSON.stringify([...ids]) : null;
    // ids: tekli + deleted_at indeksini kapatır (birincil anahtar seçilir; değer aynı).
    let plans = only ? store.all(`${PLAN_SQL} WHERE +p.deleted_at IS NULL AND p.id IN (SELECT value FROM json_each(?)) ORDER BY p.name COLLATE NOCASE, p.created_at`, only) : store.all(`${PLAN_SQL} WHERE p.deleted_at IS NULL ORDER BY p.name COLLATE NOCASE, p.created_at`);
    if (caseKey) plans = plans.filter(plan => plan.caseKey === caseKey && (!caseSource || plan.caseSource === caseSource));
    if (account) plans = plans.filter(plan => plan.accountId === account);
    const items = new Map();
    for (const item of only ? store.all("SELECT id, plan_id AS planId, seq, due_date AS dueDate, amount FROM plan_items WHERE plan_id IN (SELECT value FROM json_each(?)) ORDER BY due_date, seq", only) : store.all("SELECT id, plan_id AS planId, seq, due_date AS dueDate, amount FROM plan_items ORDER BY due_date, seq")) {
      if (!items.has(item.planId)) items.set(item.planId, []);
      items.get(item.planId).push(item);
    }
    const entries = new Map();
    for (const entry of only ? store.all("SELECT id, plan_id AS planId, item_id AS itemId, kind, amount, date FROM plan_entries WHERE plan_id IN (SELECT value FROM json_each(?)) ORDER BY date, created_at, rowid", only) : store.all("SELECT id, plan_id AS planId, item_id AS itemId, kind, amount, date FROM plan_entries ORDER BY date, created_at, rowid")) {
      if (!entries.has(entry.planId)) entries.set(entry.planId, []);
      entries.get(entry.planId).push(entry);
    }
    const day = today();
    const queue = queueOf();
    const needle = String(q || "").toLocaleLowerCase("tr-TR").trim();
    const digits = needle.replace(/\D/g, "");
    const totals = { total: 0, paid: 0, remaining: 0, overdue: 0, overdueCount: 0, month: 0, count: 0 };
    const month = day.slice(0, 7);
    const out = [];
    for (const plan of plans) {
      if (group && plan.groupId !== group) continue;
      if (subgroup && plan.subgroupId !== subgroup) continue;
      if (needle) {
        const hay = `${plan.name} ${plan.note} ${plan.groupName} ${plan.subgroupName}`.toLocaleLowerCase("tr-TR");
        const phoneHit = digits.length >= 3 && String(plan.phone || "").replace(/\D/g, "").includes(digits);
        const refHit = String(plan.refNo || "").toLocaleLowerCase("tr-TR") === needle;
        if (!hay.includes(needle) && !phoneHit && !refHit) continue;
      }
      const ledger = withQueue(plan, allocate(ofInvoice(plan), items.get(plan.id) || [], entries.get(plan.id) || [], { today: day }), queue, day);
      if (status === "active" && !["active", "overdue"].includes(ledger.state)) continue;
      if (status === "overdue" && ledger.state !== "overdue") continue;
      if (status === "done" && ledger.state !== "done") continue;
      if (status === "closed" && ledger.state !== "closed") continue;
      totals.total = roundMoney(totals.total + ledger.totals.total);
      totals.paid = roundMoney(totals.paid + ledger.totals.paid);
      totals.remaining = roundMoney(totals.remaining + ledger.totals.remaining);
      totals.overdue = roundMoney(totals.overdue + ledger.totals.overdue);
      totals.overdueCount += ledger.totals.overdueCount;
      // Y2 (tur 2b-2): gecikmiş taksitlendirilmemiş kalan / Taksit İadesi (tutar totals.overdue'da; ayrıca gösterilir).
      totals.overdueRest = roundMoney((totals.overdueRest || 0) + (ledger.totals.overdueRest || 0));
      totals.month = roundMoney(totals.month + ledger.items.filter(item => item.dueDate.startsWith(month) && item.remaining > 0.005 && item.state !== "closed").reduce((sum, item) => sum + item.remaining, 0));
      totals.count += 1;
      out.push({
        id: plan.id,
        accountId: plan.accountId || "",
        accountName: plan.accountName || "",
        refNo: plan.refNo || "",
        registeredOn: plan.registeredOn || "",
        caseKey: plan.caseKey || "",
        caseSource: plan.caseSource || "",
        caseTitle: plan.caseTitle || "",
        name: plan.name,
        phone: plan.phone,
        note: plan.note,
        groupId: plan.groupId,
        subgroupId: plan.subgroupId,
        groupName: plan.groupName,
        subgroupName: plan.subgroupName,
        status: plan.status,
        state: ledger.state,
        ...(ledger.returnedAll ? { returnedAll: true } : {}),
        totals: ledger.totals,
        // 2.5.1 Mİ (S-Mİ1-1 = A): Taksitler listesinin (ekran + PDF) "N. taksit"i görünen numara.
        next: withNo(ledger.next, itemNumbers(items.get(plan.id) || [])),
        itemCount: ledger.items.length,
      });
    }
    // Sıralama: Sıra No (varsayılan; Excel'deki sıra), ad, vade (önce gecikenler, sonra vadesi en yakın), kalan (çoktan aza).
    const rank = plan => (plan.state === "overdue" ? 0 : plan.state === "active" ? 1 : plan.state === "done" ? 2 : 3);
    const byName = (a, b) => a.name.localeCompare(b.name, "tr");
    const compare = {
      no: (a, b) => refCompare(a, b) || byName(a, b),
      name: byName,
      due: (a, b) => rank(a) - rank(b) || (a.next?.days ?? 9e9) - (b.next?.days ?? 9e9) || byName(a, b),
      remaining: (a, b) => b.totals.remaining - a.totals.remaining || byName(a, b),
      registered: (a, b) => String(b.registeredOn).localeCompare(String(a.registeredOn)) || refCompare(a, b),
    }[sort] || ((a, b) => refCompare(a, b) || byName(a, b));
    out.sort(compare);
    return { plans: out, totals, sort, canManage: canUser(user, "plans.manage"), canCollect: canUser(user, "plans.collect"), today: day };
  }

  router.get("/api/workspace/plans", async ({ req, res, url }) => {
    const user = auth.requirePermission(req, "plans.view");
    const data = list(user, { ...listQuery(url.searchParams), caseSource: currentSource() });
    // v2.0.22: sol menü rozeti yalnız sayıyı ister (count=1); kartların tamamı (binlerce kartta ~200 KB) gönderilmez.
    if (url.searchParams.get("count") === "1") return ok(res, { total: data.plans.length, totals: data.totals, today: data.today });
    ok(res, data);
  });

  // Kaydın taksit kartları (v2.0.6): kişinin kartındaki "Taksit planı" bölümü ve Tahsilat penceresi buradan okur.
  router.get("/api/workspace/cases/:key/plans", async ({ req, res, params }) => {
    const user = auth.requirePermission(req, "plans.view");
    const key = limited(params.key, 200, "Kayıt");
    ok(res, { plans: forCase(key, currentSource(), user), canManage: canUser(user, "plans.manage"), canCollect: canUser(user, "plans.collect") });
  });

  // Liste PDF'i (v2.0.5): ekrandaki süzgeçler ve sıralamayla (durum, grup › alt grup, arama). Yazdır düğmesi de bunu kullanır.
  const STATUS_TEXT = { active: "Devam Eden", overdue: "Geciken", done: "Biten", closed: "Kapalı", all: "Tümü" };
  const STATE_TEXT = { overdue: "Gecikti", active: "Devam ediyor", done: "Tamamlandı", closed: "Kapalı" };
  router.get("/api/workspace/plans/liste.pdf", async ({ req, res, url }) => {
    const user = auth.requirePermission(req, "plans.view");
    const query = listQuery(url.searchParams);
    const data = list(user, query);
    const groupName = id => store.get("SELECT name FROM plan_groups WHERE id = ?", id)?.name || "";
    const title = limited(url.searchParams.get("title"), 60, "Başlık") || "Taksitler";
    const subtitle = [STATUS_TEXT[query.status], query.group ? groupName(query.group) : "Tüm gruplar", query.subgroup ? groupName(query.subgroup) : "", query.q ? `“${query.q}”` : ""].filter(Boolean).join(" · ");
    const pdf = tablePdf({
      now: clock(),
      title: `${title} Listesi`,
      subtitle,
      // v2.0.6: kayıt tarihi ve bilgi notu da basılır (yatay sayfada notun yeri var; uzun not satır içinde sarılır).
      headers: ["No", "Ad Soyad", "Grup", "Telefon", "Kayıt / Borç Tarihi", "Toplam", "Ödenen", "Kalan", "Sıradaki Vade", "Durum", "Bilgi Notu"],
      types: ["text", "text", "text", "text", "text", "money", "money", "money", "text", "text", "text"],
      rows: data.plans.map(plan => [
        plan.refNo,
        plan.name,
        [plan.groupName, plan.subgroupName].filter(Boolean).join(" › "),
        plan.phone,
        dayText(plan.registeredOn),
        tl(plan.totals.total),
        tl(plan.totals.paid),
        tl(plan.totals.remaining),
        plan.next ? `${dayText(plan.next.dueDate)} · ${itemText(plan.next.no)}` : "",
        `${plan.returnedAll && plan.state === "done" ? "İade Edildi" : STATE_TEXT[plan.state] || ""}${plan.totals.overdueCount ? ` · ${plan.totals.overdueCount} taksit geciken` : ""}${plan.totals.overdueRest ? ` · taksitlendirilmemiş kalan ${tl(plan.totals.overdueRest)} geciken` : ""}`,
        plan.note || "",
      ]),
      summary: [["Kart", String(data.totals.count)], ["Kalan Alacak", tl(data.totals.remaining)], ["Geciken", `${tl(data.totals.overdue)} · ${data.totals.overdueCount} taksit${data.totals.overdueRest ? ` + taksitlendirilmemiş kalan ${tl(data.totals.overdueRest)}` : ""}`], ["Bu Ay Beklenen", tl(data.totals.month)], ["Tahsil Edilen", tl(data.totals.paid)]],
      userName: user.display_name || user.username || "",
      // Liste okula ya da veliye verilebilir: altbilgide program adı değil firma adı (v2.0.6).
      ...header.pdf({ brand: office() }),
    });
    audit(user, "plan.list.exported", "list", { ...query, count: data.totals.count });
    sendBuffer(res, pdf, { type: "application/pdf", name: `${title}-listesi ${dayText(today())}.pdf`, inline: url.searchParams.get("download") !== "1" });
  });

  // ---------- Kart yazma ----------
  const planInput = (body, user, previous = null) => {
    const name = limited(body.name, 160, "Ad Soyad");
    if (!name) throw new HttpError(400, "Ad Soyad (ya da kurum adı) yazın.");
    const phone = limited(body.phone, 60, "Telefon");
    const note = limited(body.note, 1000, "Bilgi notu");
    const total = amountOf(body.total, "Toplam tutar");
    const refNo = limited(body.refNo, 30, "Sıra No");
    // Kayıt tarihi: kişinin kaydedildiği gün (v2.0.6). v2.0.12: boş bırakılırsa carinin kayıt tarihi, cari yoksa bugün.
    const ownerDay = String(body.accountId || "").trim() ? store.get("SELECT registered_on AS day FROM accounts WHERE id = ? AND deleted_at IS NULL", String(body.accountId).trim().slice(0, 120))?.day || "" : "";
    // S-258-8 = A: Yeni Borç kartının tarihi borcun (satışın) günüdür — boşsa bugün; carinin kayıt tarihi yalnız mevcut borcu taksitlendiren kartta.
    const covers = previous ? Boolean(previous.coversBalance) : body.coversBalance === true || body.coversBalance === "1" || body.coversBalance === "true";
    const dayName = covers ? "Kayıt Tarihi" : "Borç Tarihi";
    const registeredOn = dateOf(body.registeredOn, dayName, (previous || covers ? ownerDay : "") || debtDay(body.firstDue));
    // v2.0.13: kart ileri tarihle açılamaz (Kayıt Tarihi kartın işlem tarihidir; vadeler bundan önce olamaz).
    if (registeredOn > today()) throw new HttpError(400, `${dayName} ileri bir tarih olamaz.`, { code: "date-future" });
    // Tablodaki kayıt (v2.0.6): kart, açık veri oturumundaki bir kayda bağlanır; boş kimlik bağı kaldırır.
    const caseKey = limited(body.caseKey, 200, "Kayıt");
    const caseSource = caseKey ? limited(body.caseSource, 200, "Veri oturumu") || currentSource() : "";
    const caseTitle = caseKey ? limited(body.caseTitle, 200, "Kayıt adı") : "";
    // Yeni ya da değişen bağ, açık veri oturumundaki gerçek bir kayda gitmeli: başka oturumun anahtarı ya da yanlış yazılmış
    // bir anahtar bağlanamaz (başka oturumda kurulmuş bağ, o kayıt bu oturumda olmadığı için olduğu gibi korunur).
    const linkChanged = caseKey !== String(previous?.caseKey || "") || caseSource !== String(previous?.caseSource || "");
    if (caseKey && linkChanged && caseSource === currentSource() && dataset?.hasRecord && !dataset.hasRecord(caseKey)) throw new HttpError(400, "Bağlanacak kayıt açık veri oturumunda bulunamadı. Tablodan seçerek bağlayın.");
    // Cari (v2.0.6): kart bir cariye aittir. Verilmezse kart açılırken ad, telefon ve gruptan yeni cari açılır.
    const accountId = limited(body.accountId, 120, "Cari");
    if (accountId && accountId !== String(previous?.accountId || "") && !accounts()?.exists(accountId)) throw new HttpError(400, "Seçilen cari bulunamadı; silinmiş olabilir. Listeden yeniden seçin.");
    return { name, phone, note, total, refNo, registeredOn, caseKey, caseSource, caseTitle, accountId, ...resolveGroups(body, user) };
  };
  // Taksitleri yeniden kurar: mevcut taksitler silinir; taksite bağlı hareketler serbest kalır (havuza düşer).
  function replaceItems(planId, items) {
    store.run("UPDATE plan_entries SET item_id = NULL WHERE plan_id = ?", planId);
    store.run("DELETE FROM plan_items WHERE plan_id = ?", planId);
    const stamp = now();
    items.forEach((item, index) => {
      store.run("INSERT INTO plan_items (id, plan_id, seq, due_date, amount, note, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)", newId("item"), planId, index + 1, item.dueDate, item.amount, item.note || "", stamp, stamp);
    });
  }
  const distributionInput = (body, total, from = "") => {
    const count = Math.trunc(Number(body.count));
    if (!Number.isInteger(count) || count < 1 || count > MAX_ITEMS) throw new HttpError(400, `Taksit sayısı 1 ile ${MAX_ITEMS} arasında olmalı.`);
    const firstDue = dateOf(body.firstDue, "İlk vade");
    // v2.0.13: ilk vade kartın Kayıt Tarihi'nden (işlem/satış tarihi) önce olamaz.
    if (period && from) period.dueDate(firstDue, { from, label: "İlk Vade" });
    const everyMonths = Math.trunc(Number(body.everyMonths) || 1);
    if (everyMonths < 1 || everyMonths > 12) throw new HttpError(400, "Taksit aralığı 1–12 ay olmalı.");
    if (!(total > 0)) throw new HttpError(400, "Taksitlere bölmek için toplam tutar gerekli.");
    return distribute({ total, count, firstDue, everyMonths });
  };

  // v2.0.13: carinin taksitlendirilebilir borcu = bakiye − kartlara girmiş açık borç. Böylece aynı borç iki karta bölünemez; ikinci kez taksitlendirme istenirse ne kadarının serbest olduğu söylenir.
  // 2.5.5 (S-C5C-4 = A, SK-57 / SK-58 / SK-59 = A): kartlara girmiş borç = carinin BÜTÜN kartlarının (Mevcut Borç, Yeni Borç, taksitli fatura) GÖSTERİLEN Kalan'ı — tek borç sırasından. Kuyruk
  // kurulamazsa Mevcut Borç kartlarının kendi kalanı (önceki kural). Taksit İadesi kalemi kartın Kalan'ında yoktur: yeni borçtur, taksitlendirilebilir.
  // tyk: carinin hazır kuyruğu (toplu kart bir kez okur). Dönüş: free (taksitlendirilebilecek borç), kept (Borçta Kalsın ile kapatılmış, yeniden açılabilen en büyük kalanlı kart: { name, remaining }), total (kartların Kalan toplamı), own (ownPlanId kartının
  // Kalan'ı), debt (carinin borcu).
  function coverageOf(accountId, user, exceptPlanId = "", tyk = undefined, ownPlanId = "") {
    const account = accounts()?.detail ? accounts().detail(accountId, user, { withRemaining: false }) : null;
    if (!account) return { free: 0, kept: null, total: 0, own: 0, backed: 0, debt: 0 };
    const queue = tyk === undefined ? queueByLedger(accountId, account.ledger) : tyk;
    let covered = 0;
    let ownLeft = 0;
    let backed = 0;
    let kept = null;
    for (const plan of account.plans || []) {
      const row = store.get("SELECT covers_balance AS covers, status, close_rule AS closeRule FROM plans WHERE id = ?", plan.id);
      // 2.5.0 Ç7b tur 3b: Borçta Kalsın ile kapatılmış kart borcu taşımayı sürdürür (Tek Yükümlülük Kuyruğu'nda kalemleri kapanış ertesinden vadeli) — aynı borç yeni kartla ikinci kez
      // taksitlendirilmez (kart Yeniden Aç ile açılır); kalanı düşülmüş eski kart sayılmaz.
      if (plan.id === exceptPlanId || !row || waivesRemaining(row)) continue;
      const own = row.covers ? roundMoney(Math.max(0, (Number(plan.totals?.total) || 0) - (Number(plan.totals?.paid) || 0))) : 0;
      const remaining = queue ? shownTotalsOf(plan, queue)?.remaining ?? own : own;
      covered = roundMoney(covered + remaining);
      if (plan.id === ownPlanId) {
        ownLeft = remaining;
        // Kalan'ın bugün duran borca düşen kısmı: taksitlerin kalanı ile bölünmemiş kısmın durduğu borç.
        const rows = queue?.installments?.get(plan.id);
        backed = rows ? roundMoney([...rows.values()].reduce((sum, row) => sum + (Number(row.remaining) || 0), Number(queue.coverage?.get(plan.id)?.whole) || 0)) : remaining;
      }
      if (row.status !== "closed") continue;
      if (remaining > (kept?.remaining || 0.005)) kept = { name: plan.name, remaining };
    }
    const debt = Math.max(0, Number(account.totals?.balance) || 0);
    return { free: roundMoney(Math.max(0, debt - covered)), kept, total: covered, own: ownLeft, backed, debt };
  }
  const uncoveredDebt = (accountId, user, exceptPlanId, tyk) => coverageOf(accountId, user, exceptPlanId, tyk).free;
  // 2.5.0 Ç7b tur 3 — karar (4) / 2B-S3 = A (docs/erp/C7B-FATURA-TASARIM.md §16.3): kart küçülmesi vadesi EN ÖNCE gelen taksitin AÇIK kısmından başlar; ödenmiş kısma
  // dokunulmaz (açık kısım kart ekranının kendi hesabıyla — lib/plans.mjs allocate; bağlı tahsilat önce kendi taksitine). Açık kısım yetmezse artanı eski yönle (sondan) —
  // çağıranlar keseni kartın kalanıyla sınırladığından olmaz. Önceden taksitler SONDAN geriye kesiliyordu (vadesi uzak taksit önce gidiyordu).
  // Dönüş: [{ item, take }] — kesilecek taksitler sırasıyla (açılış onarımının kilit denetimi de bunu okur: cutTargets).
  // open (2.5.0 Ç7b tur 3 devamı — kabul B'nin d42 farkı, ders 6): verilirse taksitin AÇIK kısmı Tek Yükümlülük Kuyruğu'ndan okunur (kart ekranının gösterdiği Kalan — S129;
  // itemId → kuyruk satırı). Yalnız trimCovers verir: orada küçülen tutar kuyruğun dağıtamadığı FAZLADIR — bağsız alacak (faturasız stok iadesi, Alacak Yaz) en önce gelen taksiti
  // kuyrukta ZATEN kapatmıştır; kartın kendi hesabıyla (allocate) "açık" sayılan o taksit kesilirse alacak carinin öbür borcuna kayar (d42 T1: kart Kalan 500 · elle borç 200;
  // kararın ve kâhinin beklediği kart 200 · elle borç 500 — S140 = A / S151 = B). İade faturası / iptal yolları (shrinkPlan, closeForInvoice) kartın kendi hesabını okur (karar (4)).
  // order "tail" (2.5.0 Ç7b tur 3 devam 3 — S218 = B; tasarım §16.9): YALNIZ açılış onarımı (2.1.0; 2.0.24–2.0.26'da yanlış büyümüş kartı küçülten) ve onun kilit aynası — ESKİ YÖN:
  // son taksitten geriye, taksit tutarından (onarım eski bir hatayı geri alır; 2.1.0'dan beri her kurulum bu kartları bu yönle onardı). Karar (4) yalnız YENİ küçülmeler içindir
  // (iade, iptal / silme, trimCovers). Ziyaret edilen her taksit (kesilen 0 olsa da) döner — eski cutPlan / ayna döngüsüyle birebir.
  const unplannedOf = (planId, items) => roundMoney((Number(store.get("SELECT total FROM plans WHERE id = ?", planId)?.total) || 0) - items.reduce((sum, item) => sum + (Number(item.amount) || 0), 0));
  function cutTargets(planId, cut, open = null, { order = "due", unsplit = false } = {}) {
    const items = itemsOf(planId);
    if (order === "tail") {
      const tail = [];
      let rest = roundMoney(Number(cut) || 0);
      for (const item of [...items].reverse()) {
        if (!(rest > 0.005)) break;
        const take = roundMoney(Math.min(rest, Number(item.amount) || 0));
        tail.push({ item, take });
        rest = roundMoney(rest - take);
      }
      return tail;
    }
    const shaped = open
      ? new Map(items.map(item => [item.id, roundMoney(Math.max(0, Math.min(Number(item.amount) || 0, Number(open.get(item.id)?.remaining) || 0)))]))
      : new Map(allocate({ total: 0 }, items, entriesOf(planId), { today: today() }).items.map(item => [item.id, item.remaining]));
    const out = [];
    const left = new Map(items.map(item => [item.id, Number(item.amount) || 0]));
    let rest = roundMoney(Number(cut) || 0);
    for (const item of items) {
      if (!(rest > 0.005)) break;
      const take = roundMoney(Math.min(rest, shaped.get(item.id) || 0));
      if (!(take > 0.005)) continue;
      out.push({ item, take });
      left.set(item.id, roundMoney(left.get(item.id) - take));
      rest = roundMoney(rest - take);
    }
    // unsplit (2.5.8; stoktan iade — karar (4) "ödenmiş kısma dokunulmaz"): açık taksit kalmadıysa artan, kartın taksitlere bölünmemiş kısmından düşer.
    if (unsplit && rest > 0.005) rest = roundMoney(Math.max(0, rest - Math.max(0, unplannedOf(planId, items))));
    for (const item of [...items].reverse()) {
      if (!(rest > 0.005)) break;
      const take = roundMoney(Math.min(rest, left.get(item.id)));
      if (!(take > 0.005)) continue;
      const found = out.find(row => row.item.id === item.id);
      if (found) found.take = roundMoney(found.take + take);
      else out.push({ item, take });
      left.set(item.id, roundMoney(left.get(item.id) - take));
      rest = roundMoney(rest - take);
    }
    return out;
  }
  // Kartı karar (4) sırasıyla küçültür (tahsilat bağlı taksit satırı silinmez, sıfırlanır). Yeni toplamı döndürür.
  // log (2.5.0 İzleyen küçük tur — S238 = A; tasarım §19.3): verilirse kesilen her taksit (kimlik, sıra, vade, not, kesilen) eklenir — iade belgesine yazılır, iade iptali aynı taksitlere geri yazar.
  // share (2.5.7): azalan borcun karttaki payı (shareOf) — taksitler o borcun taksitlerdeki payı kadar küçülür, artanı onun taksitlere bölünmemiş kısmından düşer; yoksa öbür borcun taksitleri kesilir ve o
  // borç vadesiz kalıp gecikmiş görünürdü.
  function cutPlan(plan, cut, user, { accountId = "", reason = "", open = null, order = "due", log = null, share = null, unsplit = false, targets = null, freed = 0 } = {}) {
    const loose = share?.loose > 0.005 ? Math.max(0, Math.min(share.loose, cut - share.planned, plan.total - itemsOf(plan.id).reduce((sum, item) => sum + (Number(item.amount) || 0), 0))) : 0;
    for (const { item, take } of targets || cutTargets(plan.id, roundMoney(cut - loose), open, { order, unsplit })) {
      if (log && take > 0.005) log.push({ id: item.id, seq: item.seq, dueDate: item.dueDate, note: item.note || "", take: roundMoney(take) });
      const amount = roundMoney((Number(item.amount) || 0) - take);
      const linked = store.get("SELECT 1 AS found FROM plan_entries WHERE item_id = ?", item.id);
      if (amount <= 0.005 && !linked) store.run("DELETE FROM plan_items WHERE id = ?", item.id);
      else store.run("UPDATE plan_items SET amount = ?, updated_at = ? WHERE id = ?", amount, now(), item.id);
    }
    const total = roundMoney(plan.total - cut);
    store.run(`UPDATE plans SET ${FREEZE_CLOSE}, total = ?, updated_by = ?, updated_at = ? WHERE id = ?`, total, user.id, now(), plan.id);
    audit(user, "plan.trimmed", plan.id, { accountId, from: plan.total, to: total, reason, ...(freed > 0.005 ? { freed } : {}) });
    return total;
  }
  // v2.0.24: iade faturası asıl faturayı taksitlendiren kartı (kendi kartı ya da faturayı kapsayan Mevcut Borç kartı)
  // küçültür; kalanı (toplam − net tahsilat) aşılmaz. Küçülen tutarı döndürür. order "tail" yalnız açılış onarımında (S218 = B — cutTargets).
  // 2.5.0 S234 = A (docs/erp/C7B-FATURA-TASARIM.md §18.2): karar (4) Borçta Kalsın ile kapatılmış (kalanı carinin borcunda) karta da uygulanır — kart küçülür, Kalan = carinin karttaki
  // borcu. Kalanı düşülmüş eski kurallı ('2.4.9') kapalı kart bugünkü gibi küçülmez (kalanı zaten borçta değil); açılış onarımı (order "tail") kapalı kartı bugünkü gibi atlar.
  const shrinkable = (row, order = "due") => Boolean(row) && (row.status !== "closed" || (order !== "tail" && !waivesRemaining(row)));
  function shrinkPlan(user, planId, amount, note = "", { order = "due", log = null, share = null } = {}) {
    const row = store.get("SELECT id, name, total, status, close_rule AS closeRule, account_id AS accountId FROM plans WHERE id = ? AND deleted_at IS NULL", planId);
    if (!shrinkable(row, order)) return 0;
    const plan = { id: row.id, name: row.name, total: Number(row.total) || 0 };
    const left = roundMoney(Math.max(0, plan.total - Math.max(0, netPaid(plan.id))));
    const cut = roundMoney(Math.min(Number(amount) || 0, left));
    if (!(cut > 0.005)) return 0;
    cutPlan(plan, cut, user, { accountId: row.accountId, reason: note || "İade", order, log, share });
    return cut;
  }
  // 2.5.3 P1c — KS42-4 = A (KULLANICI 12.12.2026 10:43 UTC, AYNEN: "1A 2A 3A 4A"; Y41-1 (d) — "kilitliyken yazılmış iade, kilit kalkınca kart iade KAYDINA göre küçülür"; kâhin k43-04
  // "kart 900 − 300 = 600, sondan, t3 0"): YALNIZ kilit kalkınca, içine aldığı faturaya kilit varken yazılmış iadesi olan Mevcut Borç kartını iadenin kaydettiği tutar kadar SONDAN keser
  // (routes/invoices.mjs relockCovers). shrinkPlan'ın sınırı (kartın kendi kalanı) burada YOK: kart ödenmiş tutarın altına da inebilir (KS42-4 = A — 'Fazlasını Avans Yaz'la kapanmış kartta
  // fazla zaten carinin avansıdır; kuyruk bölünmeyi kayıttan okur). Sınır kartın tutarı. Öbür küçülme yolları (iade, iptal, trimCovers, açılış onarımı) DEĞİŞMEZ. Kesilen tutarı döndürür.
  // 2.5.3 P1d — KS42-4 = A ("kart iade KAYDINA göre küçülür"; P1c'nin sondan kesmesi kâhin k40-10 / k40-13'te gecikmişi 300 → 600 yaptı — gerileme): list verilirse (iadenin YAZILDIĞI
  // ANDA kaydedilen dağılım: [{ id, take }] — routes/invoices.mjs retarget keptCoverItems; kilit yokken o anda kesilecek taksitler) kart ÖNCE o taksitlerden kesilir (kayıt sırasıyla; her
  // taksitten en çok kaydın payı ve taksitin tutarı; ödenmişin altına da), YALNIZ kaydın karşılamadığı artan sondan. list yoksa (kayıtsız iade) davranış P1c'deki gibi (sondan).
  function shrinkTail(user, planId, amount, note = "", { log = null, list = null } = {}) {
    const row = store.get("SELECT id, name, total, status, close_rule AS closeRule, account_id AS accountId FROM plans WHERE id = ? AND deleted_at IS NULL", planId);
    if (!shrinkable(row)) return 0;
    const plan = { id: row.id, name: row.name, total: Number(row.total) || 0 };
    const cut = roundMoney(Math.min(Number(amount) || 0, plan.total));
    if (!(cut > 0.005)) return 0;
    if (!Array.isArray(list)) {
      cutPlan(plan, cut, user, { accountId: row.accountId, reason: note || "İade", order: "tail", log });
      return cut;
    }
    const items = itemsOf(planId);
    const left = new Map(items.map(item => [item.id, Number(item.amount) || 0]));
    const targets = [];
    // Kaydın taksitlere yazılmayan kısmı iade yazılırken kartın taksitlere bölünmemiş kısmındaydı: oradan düşer (S-258-76 = A).
    let rest = roundMoney(cut - Math.min(unplannedCut(cut, list), Math.max(0, unplannedOf(planId, items))));
    const take = (item, wanted) => {
      const amountTaken = roundMoney(Math.min(rest, wanted, left.get(item.id) || 0));
      if (!(amountTaken > 0.005)) return;
      const found = targets.find(target => target.item.id === item.id);
      if (found) found.take = roundMoney(found.take + amountTaken);
      else targets.push({ item, take: amountTaken });
      left.set(item.id, roundMoney(left.get(item.id) - amountTaken));
      rest = roundMoney(rest - amountTaken);
    };
    const byId = new Map(items.map(item => [item.id, item]));
    for (const rec of list) {
      if (!(rest > 0.005)) break;
      const item = byId.get(String(rec?.id || ""));
      if (item) take(item, Number(rec.take) || 0);
    }
    for (const item of [...items].reverse()) {
      if (!(rest > 0.005)) break;
      take(item, Number.POSITIVE_INFINITY);
    }
    const done = roundMoney(cut - rest);
    if (!(done > 0.005)) return 0;
    for (const { item, take: amountTaken } of targets) {
      if (log) log.push({ id: item.id, seq: item.seq, dueDate: item.dueDate, note: item.note || "", take: amountTaken });
      const next = roundMoney((Number(item.amount) || 0) - amountTaken);
      const linked = store.get("SELECT 1 AS found FROM plan_entries WHERE item_id = ?", item.id);
      if (next <= 0.005 && !linked) store.run("DELETE FROM plan_items WHERE id = ?", item.id);
      else store.run("UPDATE plan_items SET amount = ?, updated_at = ? WHERE id = ?", next, now(), item.id);
    }
    const total = roundMoney(plan.total - done);
    store.run(`UPDATE plans SET ${FREEZE_CLOSE}, total = ?, updated_by = ?, updated_at = ? WHERE id = ?`, total, user.id, now(), plan.id);
    audit(user, "plan.trimmed", plan.id, { accountId: row.accountId, from: plan.total, to: total, reason: note || "İade" });
    return done;
  }
  // 2.5.3 P1 (S-DKUD4586E-1 öneri A, S-FARK251-1 = B; KB-1 'SÜRÜCÜ İÇİN': "kilit kalkınca kart iadenin KAYDETTİĞİ taksitler kadar küçülür"): kartı iadenin KESİM KAYDINDAKİ taksitlerden keser
  // (list: [{ id, take }] — iadenin yazıldığı anda kestiği; routes/invoices.mjs heldCutItems). Her taksitten en çok kaydın payı ve taksitin tutarı; toplam en çok `amount` ve kartın kalanı
  // (shrinkPlan'ın sınırı). Taksit satırı cutPlan'daki gibi silinir ya da (tahsilat bağlıysa) sıfırlanır; log cutPlan'ın biçimiyle (yeniden konmada aynı taksitlere geri büyüme — growForInvoice).
  // Kesilen tutarı döndürür; kayıttaki taksit kartta yoksa (silinmiş) atlanır — artanı çağıran bugünkü yolla (shrinkPlan) keser.
  function shrinkListed(user, planId, list, amount, note = "", { log = null } = {}) {
    const row = store.get("SELECT id, name, total, status, close_rule AS closeRule, account_id AS accountId FROM plans WHERE id = ? AND deleted_at IS NULL", planId);
    if (!shrinkable(row) || !Array.isArray(list) || !list.length) return 0;
    const total = Number(row.total) || 0;
    let rest = roundMoney(Math.min(Number(amount) || 0, Math.max(0, total - Math.max(0, netPaid(row.id)))));
    let cut = 0;
    for (const rec of list) {
      if (!(rest > 0.005)) break;
      const item = store.get("SELECT id, seq, due_date AS dueDate, note, amount FROM plan_items WHERE id = ? AND plan_id = ?", String(rec?.id || ""), row.id);
      if (!item) continue;
      const take = roundMoney(Math.min(rest, Number(rec.take) || 0, Number(item.amount) || 0));
      if (!(take > 0.005)) continue;
      if (log) log.push({ id: item.id, seq: item.seq, dueDate: item.dueDate, note: item.note || "", take });
      const left = roundMoney((Number(item.amount) || 0) - take);
      const linked = store.get("SELECT 1 AS found FROM plan_entries WHERE item_id = ?", item.id);
      if (left <= 0.005 && !linked) store.run("DELETE FROM plan_items WHERE id = ?", item.id);
      else store.run("UPDATE plan_items SET amount = ?, updated_at = ? WHERE id = ?", left, now(), item.id);
      cut = roundMoney(cut + take);
      rest = roundMoney(rest - take);
    }
    if (!(cut > 0.005)) return 0;
    const next = roundMoney(total - cut);
    store.run(`UPDATE plans SET ${FREEZE_CLOSE}, total = ?, updated_by = ?, updated_at = ? WHERE id = ?`, next, user.id, now(), row.id);
    audit(user, "plan.trimmed", row.id, { accountId: row.accountId, from: total, to: next, reason: note || "İade" });
    return cut;
  }
  function leftOf(planId) {
    const row = store.get("SELECT total FROM plans WHERE id = ? AND deleted_at IS NULL", planId);
    return row ? roundMoney(Math.max(0, (Number(row.total) || 0) - Math.max(0, netPaid(planId)))) : 0;
  }
  // v2.1.0 (R5): kırpılmamış kalan — fazla tahsilatlı kartta (ödenen > toplam; fazlası avans) eksidir.
  function signedLeftOf(planId) {
    const row = store.get("SELECT total FROM plans WHERE id = ? AND deleted_at IS NULL", planId);
    return row ? roundMoney((Number(row.total) || 0) - Math.max(0, netPaid(planId))) : 0;
  }
  // 2.5.0 Ç7b tur 3 devamı: carinin kart taksitlerinin kuyruktaki kalanı (planId → itemId → kuyruk satırı; TL) — trimCovers'ın küçülme sırası (cutTargets open). İşlem içinde de
  // kurulur (obligationsOf'un işlem yolu — önbelleğe yazmaz). Eski kapama görünümünde (legacyView) ya da kuyruk kurulamazsa null → kartın kendi hesabı.
  function queueByLedger(accountId, ledger) {
    const module = invoices();
    if (!accountId || !ledger || !module?.obligationsOf || module.legacyView) return null;
    try {
      return module.obligationsOf(accountId, () => ledger) || null;
    } catch {
      return null;
    }
  }
  const openByQueue = (accountId, ledger) => queueByLedger(accountId, ledger)?.installments || null;
  // v2.0.13 (simülasyon bulgusu "iade taksitten düşmüyor"): cariye alacak yazılınca (müşteri iadesi) borç, mevcut borcu
  // taksitlendiren kartların kalanından küçük kalabilir. Kartlar borçtan büyük kalmasın: fazlası en yeni karttan
  // başlayarak, son taksitten geriye doğru düşülür (ödenmiş taksitlere dokunulmaz). Aynı işlemin içinde çalışır.
  // Hız (ders 47; 2.5.0 Ç7b tur 3 devam 3 — kabul E): yalnız defter (bakiye), kart özetinin KENDİ toplamları ve defter satırları okunur → withRemaining: false (Tek Yükümlülük
  // Kuyruğu ve Kalan eki kurulmaz; shown olmadan özet ve bakiye iki yolda aynı — eşdeğerlik test/c7b-tur3-hiz-250.test.mjs). Kuyruk gerekirse openByQueue kendisi kurar.
  // 2.5.0 S234 = A (§18.2): Borçta Kalsın ile kapatılmış Mevcut Borç kartı da kırpılır (kalanı carinin borcundadır — karar (4) kapalı karta da); kalanı düşülmüş eski kurallı kapalı kart
  // bugünkü gibi atlanır. closed: false — İPTAL yolu (settleCoverOnCancel; S226 = C: iptalde kapalı kart bugünkü gibi değişmez).
  // 2.5.3 P1b — KS41-2 = B / KS42-1 = A (KULLANICI KARARLARI 12.12.2026 07:57 / 10:43 UTC; S-KLDK-2 = A AYNEN): keep — kilit VARKEN yazılmış (kuralına giren) iadenin asıl faturasını içine alan
  // Mevcut Borç kartları KÜÇÜLMEZ (iade ve kart seçilmeden alınan paranın payı kartın GÖRÜNEN Kalan'ını düşer, kartın tutarını değil). Bu kartlar kırpmaya girmez; carinin borcundan kalan
  // kısım öbür kartlara bu kartların GÖRÜNEN (tek kuyruk) kalanı düşülerek ölçülür. keep boşsa davranış AYNEN.
  // 2.5.4 P1 EKİ — S-P1-IKIKEZ = A (KULLANICI 22.12.2026, AYNEN: "önerini uygula" — 900'lük kartta doğrusu 600; kilit kalkınca kart ikinci kez küçülmez): kilit varken yazılmış iadenin karttaki
  // payı, kilit kalkınca kartın tutarından düşmek üzere BEKLER (invoices.pendingCoverCuts → relockCovers). Kırpma bekleyen payı saymazsa aynı para karttan iki kez düşer (900 → 600 → 300; iki kartta
  // ilk kart 0 olur, tahsilatı reddedilir). Bu yüzden her kart, bekleyen payı düşüldükten SONRA kalacak tutarıyla ölçülür. keepShare: yazılmakta olan iadenin kart başına payı (kaydı henüz yok).
  // 2.5.5 (S-KD3-3 = a): geçen yılın taksitli faturasının KENDİ kartı yeni yıl dosyasında faturaya bağlı görünmez (faturası arşivde; bağ arşiv başvurusunda) — orada da kırpılmaz. Geçmişi olmayan dosyada bugünkü gibi.
  const pastOwnCard = (planId, accountId) => Boolean(devirCardRun(planId)) && historyAccounts(store).has(accountId) && Boolean(store.get("SELECT 1 AS found FROM archive_refs WHERE src_table = 'plans' AND src_id = ? AND field = 'invoice_id' AND archive_id <> ''", planId));
  // 2.5.7 (A41, A39; S-256-10 = A, S151 = B, ikiz ilkesi — prensip §2 2c): kart GÖRÜNEN Kalan'ıyla ölçülür. Kart seçilmeden alınan para ve Alacak Yaz kartın taksitlerini kuyrukta zaten kapatmıştır;
  // kartın kendi hesabı (toplam − karta bağlı tahsilat) onları açık sayıyor, kart o kadar da kesiliyor, ödenmiş taksit yeniden gecikmiş oluyordu.
  //   returnId: yazılmakta olan iade (stok hareketi ya da iade faturası). İade kartı KÜÇÜLTÜR (2B-S3 = A, S166 = B), kartı ödemiş sayılmaz → ölçü iadenin satırları yokken okunur. Stok iadesinde
  //     bütün kartlar; iade faturasında (originalId: asıl fatura) yalnız o faturayı taşıyan kart. Öbür kartlar iadeden artan avansla ödenir (2B-S3 = A), bugünkü kalanlarıyla ölçülür.
  //   limit: iadenin kalan tutarı (kendi kartı ve kapsayan kartı kestikten sonra) — kesinti onu aşmaz.
  //   only (2.5.8): yalnız bu kart kırpılır; öbür kartların bölünmemiş kısmı dahil GÖSTERİLEN Kalan'ı bakiyeden düşülür (geri büyüyen kartın karşılıksız payı — carryToDeleted).
  //   Asıl fatura dışında borç da taşıyan kartta iadeden sonraki dağılım bugünkü gibi kalır (S244 = C: kartın kendi hesabı, S-C5C-4 = A).
  function trimCovers(accountId, user, note = "", { closed = true, keep = [], keepShare = {}, returnId = "", originalId = "", limit = Infinity, beside = false, shares = null, only = "" } = {}) {
    const account = accounts()?.detail ? accounts().detail(accountId, user, { withRemaining: false }) : null;
    if (!account) return [];
    const kept = new Set(only ? (account.plans || []).filter(plan => plan.id !== only).map(plan => plan.id) : keep);
    const shownView = only ? queueByLedger(accountId, account.ledger) : null;
    let pending;
    const leftOf = (plan, share = 0) => {
      pending ??= invoices()?.pendingCoverCuts?.(accountId) || new Map();
      return Math.max(0, roundMoney((Number(plan.totals?.total) || 0) - Math.max(0, Number(plan.totals?.paid) || 0) - (pending.get(plan.id) || 0) - share));
    };
    let keptShown = 0;
    let queue;
    let room = limit;
    const covering = [];
    const besideIds = [];
    for (const plan of account.plans || []) {
      if (plan.status === "closed" && !closed) continue;
      if (only && kept.has(plan.id)) {
        if (!waivesRemaining(store.get("SELECT status, close_rule AS closeRule FROM plans WHERE id = ?", plan.id))) keptShown = roundMoney(keptShown + Math.max(0, (shownView && shownTotalsOf(plan, shownView)?.remaining) ?? leftOf(plan)));
        continue;
      }
      if (kept.has(plan.id)) {
        if (queue === undefined) queue = openByQueue(accountId, account.ledger);
        const open = queue?.get(plan.id);
        const left = leftOf(plan, Number(keepShare[plan.id]) || 0);
        keptShown = roundMoney(keptShown + (open ? Math.min(left, [...open.values()].reduce((sum, row) => sum + Math.max(0, Number(row.remaining) || 0), 0)) : left));
        continue;
      }
      const row = store.get("SELECT covers_balance AS c, total, status, close_rule AS closeRule, created_at AS createdAt, invoice_id AS invoiceId FROM plans WHERE id = ?", plan.id);
      if (!shrinkable(row)) continue;
      if (beside && !(row?.c && !row.invoiceId)) besideIds.push(plan.id);
      // v2.0.24: faturanın kendi kartı faturanın açığını izler (iade faturasıyla küçülür); bakiyeye göre kırpılmaz.
      if (row?.c && !row.invoiceId && !pastOwnCard(plan.id, accountId)) covering.push({ id: plan.id, name: plan.name, total: Number(row.total) || 0, createdAt: row.createdAt, left: Math.min(Number(row.total) || 0, leftOf(plan)) });
    }
    if (covering.length) {
      const cards = new Map((account.plans || []).map(plan => [plan.id, plan]));
      const before = returnId ? queueByLedger(accountId, account.ledger.filter(line => line.sourceId !== returnId)) : null;
      const after = originalId || !returnId ? queueByLedger(accountId, account.ledger) : null;
      if (after) queue = after.installments;
      const ownCarded = Boolean(originalId) && Boolean(store.get("SELECT 1 AS found FROM plans WHERE invoice_id = ?1 AND deleted_at IS NULL UNION ALL SELECT 1 FROM archive_refs WHERE src_table = 'plans' AND field = 'invoice_id' AND archive_id = ?1", originalId));
      // Faturada payı olan kartlar (taksitleri ya da bölünmemiş kısmı): varsa, faturayı yalnız kendisinden önceki borç olarak gören kart faturanın kartı sayılmaz.
      // Önceki görünümde kart az önce kesilmiş hâliyledir (borcun açılan yeri öbür karta kayar): sonraki görünümde payı olan kart varsa o geçerlidir.
      const holdersIn = view => covering.filter(({ id }) => {
        const row = originalId ? view?.coverage?.get(id) : null;
        return row?.takes?.[`inv:${originalId}`] > 0.005 || row?.wholeOn?.[`inv:${originalId}`] > 0.005;
      });
      const holders = new Set((holdersIn(after).length ? holdersIn(after) : holdersIn(before)).map(plan => plan.id));
      for (const plan of covering) {
        if (originalId) plan.share = shareOf(before?.coverage?.get(plan.id), `inv:${originalId}`);
        // İade faturanın tamamını kapattıysa fatura iadeden sonraki kapsamda yoktur (taksiti olmayan kart): iadeden önceki kapsamdan okunur. Taksitli faturanın borcu kendi kartındadır, burada aranmaz.
        const debtsOf = view => (originalId && view?.coverage?.get(plan.id)?.debts) || [];
        const debts = (ownCarded ? [after] : [after, before]).map(debtsOf).find(list => list.includes(`inv:${originalId}`)) || [];
        plan.own = debts.length > 0 && (!holders.size || holders.has(plan.id));
        plan.mixed = plan.own && debts.length > 1;
        if (plan.mixed) {
          const map = covering.length > 1 ? after?.installments?.get(plan.id) : null;
          if (map) plan.left = Math.max(0, Math.min(plan.left, roundMoney(plan.total - collectedOf(map))));
          continue;
        }
        // Kart iadeden önce ödenmiş olsa da altındaki borçtan büyük kalamaz: iadeden sonra taksitlerin hiçbirinde açık görünmeyen Kalan (gap) kadar da küçülür.
        if (plan.own) {
          const card = cards.get(plan.id);
          const rows = after?.installments?.get(plan.id);
          const open = [...(rows?.values() || [])].reduce((sum, row) => sum + Math.max(0, Number(row?.remaining) || 0), 0);
          // Bölünmemiş kısmın iadeyle kapanan payı Kalan'da görünmez; kart iade kadar yine küçülür (S-256-10 = A) — tamamı bölünmüş kartla aynı.
          const returned = after?.coverage?.get(plan.id)?.extra?.returned || 0;
          const closedRest = Object.values(after?.coverage?.get(plan.id)?.extra || {}).reduce((sum, value) => sum + value, 0);
          const unplanned = Math.max(0, (card.totals?.total || 0) - (card.totals?.planned || 0) - closedRest);
          plan.gap = rows ? roundMoney(Math.min(plan.left, Math.max(0, (shownTotalsOf(card, after)?.remaining || 0) - open - unplanned) + returned)) : 0;
        }
        const view = originalId && !plan.own ? after : before || after;
        const shown = view ? shownTotalsOf(cards.get(plan.id), view) : null;
        if (shown) plan.left = Math.max(0, Math.min(plan.left, shown.remaining));
      }
    }
    const covered = covering.reduce((sum, plan) => roundMoney(sum + plan.left), 0);
    // beside (2.5.7; fatura iptali, azalan / silinen Borç Yaz): carinin kendi borcunu yazan öbür kartlarının (Yeni Borç, taksitli fatura) gösterilen Kalan'ı da bakiyenin içindedir; kapsayan karta kalan ondan sonrasıdır.
    let besideShown = 0;
    if (covering.length && besideIds.length) {
      const view = queueByLedger(accountId, account.ledger);
      for (const plan of account.plans || []) if (besideIds.includes(plan.id)) besideShown = roundMoney(besideShown + Math.max(0, (view && shownTotalsOf(plan, view)?.remaining) ?? leftOf(plan)));
    }
    let excess = Math.min(room, roundMoney(covered - Math.max(0, (Number(account.totals?.balance) || 0) - keptShown - besideShown)));
    const changedPlans = [];
    for (const plan of covering.sort((a, b) => Number(Boolean(b.own)) - Number(Boolean(a.own)) || (a.createdAt < b.createdAt ? 1 : -1))) {
      const over = roundMoney(Math.min(Math.max(0, excess), plan.left));
      const cut = roundMoney(Math.max(over, Math.min(room, plan.gap || 0)));
      if (!(cut > 0.005)) continue;
      // Kesilecek taksitler: kuyruktaki açık kısımdan; asıl faturayı taşıyan kartta kartın kendi hesabından (shrinkPlan ile aynı taksitler — bağlı ve bağsız ödenmiş fatura aynı sonucu verir).
      if (queue === undefined) queue = openByQueue(accountId, account.ledger);
      const items = [];
      const total = cutPlan(plan, cut, user, { accountId, reason: note || "İade / alacak", open: plan.own && !plan.mixed ? null : queue?.get(plan.id) || null, log: items, share: shares?.get(plan.id) || plan.share || null, unsplit: Boolean(returnId) && !originalId });
      changedPlans.push({ id: plan.id, name: plan.name, from: plan.total, to: total, cut, items });
      excess = roundMoney(excess - over);
      room = roundMoney(room - cut);
    }
    return changedPlans;
  }
  // Müşterinin, kaydın yazılmasından ÖNCEKİ tek borç sırası, kartları ve bakiyesi. returnId: yazılmış ama öncesi sorulan iade belgesi; change: onun borçtan düştüğü tutar (geri ödenen kısım düşmez).
  function coverBefore(user, accountId, returnId = "") {
    const account = accounts()?.detail?.(accountId, user, { withRemaining: false });
    if (!account) return null;
    const lines = returnId ? account.ledger.filter(line => line.sourceId !== returnId) : account.ledger;
    const change = returnId ? roundMoney(account.ledger.reduce((sum, line) => (line.sourceId === returnId ? sum + (Number(line.credit) || 0) - (Number(line.debit) || 0) : sum), 0)) : 0;
    return { cards: account.plans || [], view: queueByLedger(accountId, lines), balance: roundMoney((Number(account.totals?.balance) || 0) + change), change };
  }
  // S-258-62 = A, S-258-64 = A: bir işin borcu azalınca (iade, Düzenle, silme) KENDİ kartı küçülür; borç birden çok karta bölünmüşse kartların taksitleri tek liste gibi kesilir (S-258-87). Kartlar yalnız o borcu,
  // borcun da tamamını taşıyorsa kesilecek kısımlar azalmadan önceki tek borç sırasından okunur
  // (kartın kendi hesabı cariden alınan parayı görmez): önce açık kısım, vadesi önce gelenden; taksitlere bölünmemiş kısım, borcun kendi vadesinde duran bir taksit gibidir. Açığı aşan azalma, müşterinin başka
  // açık borcu varsa ödenmiş kısımdan da düşer: o para karşılıksız kalmıştır, öbür borca sayılır (freed; trace: belgesi olmayan azalmada kartın izine yazılır). Kart birden çok borcu taşıyorsa, borcun kart dışında kısmı varsa (KS38-3 = A) ya da müşterinin başka
  // borcu yokken kartta sıra farkı doğmuyorsa null: çağıran bugünkü yolu izler. Kart açılmadan önce alınmış peşinat kart dışında açık kısım değildir. key: azalan borcun sıradaki anahtarı; dry: kart yazılmaz, yalnız kesilecekler döner. Dönüş: [{ id, cut, items, freed }].
  function cutOwnCover(user, accountId, before, { key, amount, note = "", trace = false, dry = false }) {
    let alone = false;
    const holders = amount > 0.005 ? [...(before?.view?.coverage || [])].filter(([, row]) => row.debts.includes(key)) : [];
    if (!holders.length || holders.some(([, cover]) => cover.sole?.key !== key)) return null;
    // Borcun hiçbir karta alınmamış kısmı: en son açılan kartın dışarıda bıraktığı.
    if (Math.min(...holders.map(([, cover]) => cover.sole.outside - (cover.stockCut || 0))) > 0.005) return null;
    const rows = new Map();
    const parts = [];
    let unsplit = 0;
    for (const [planId, cover] of holders) {
      const row = store.get("SELECT id, name, total, status, close_rule AS closeRule FROM plans WHERE id = ? AND deleted_at IS NULL", planId);
      const card = before.cards.find(plan => plan.id === planId);
      const map = before.view.installments?.get(planId);
      if (!shrinkable(row) || !card?.totals || !map) return null;
      rows.set(planId, row);
      const own = itemsOf(planId).map(item => ({ planId, item, vade: item.dueDate, amount: Number(item.amount) || 0, open: Math.max(0, Math.min(Number(item.amount) || 0, Number(map.get(item.id)?.remaining) || 0)) }));
      const planned = roundMoney(own.reduce((sum, part) => sum + part.open, 0));
      const loose = roundMoney((Number(row.total) || 0) - own.reduce((sum, part) => sum + part.amount, 0));
      if (loose > 0.005) parts.push({ planId, item: null, vade: cover.sole.vade, amount: loose, open: Math.max(0, Math.min(loose, roundMoney((shownTotalsOf(card, before.view)?.remaining || 0) - planned))) });
      unsplit = roundMoney(unsplit + Math.max(0, loose));
      parts.push(...own);
    }
    // Aynı vadede bölünmemiş kısım önce.
    parts.sort((a, b) => (a.vade < b.vade ? -1 : a.vade > b.vade ? 1 : Number(Boolean(a.item)) - Number(Boolean(b.item))));
    const open = roundMoney(parts.reduce((sum, part) => sum + part.open, 0));
    // Müşterinin bu kartların dışındaki açık borcu.
    const others = roundMoney(before.balance - open);
    alone = !(others > 0.005) && !trace && holders.length > 1;
    if (!(others > 0.005) && !alone && !(unsplit > 0.005 && amount < open - 0.005)) return null;
    let rest = Math.min(amount, roundMoney(parts.reduce((sum, part) => sum + part.amount, 0)));
    const takeUpTo = limit => {
      for (const part of parts) {
        const take = roundMoney(Math.min(rest, limit(part) - (part.take || 0)));
        if (!(take > 0.005)) continue;
        part.take = roundMoney((part.take || 0) + take);
        rest = roundMoney(rest - take);
      }
    };
    takeUpTo(part => part.open);
    for (const part of parts) part.closed = part.take || 0;
    if (others > 0.005) takeUpTo(part => part.amount);
    const cuts = [];
    for (const [id, row] of rows) {
      const own = parts.filter(part => part.planId === id && part.take > 0.005);
      const cut = roundMoney(own.reduce((sum, part) => sum + part.take, 0));
      if (!(cut > 0.005)) continue;
      const freed = roundMoney(own.reduce((sum, part) => sum + part.take - part.closed, 0));
      const targets = own.filter(part => part.item);
      const items = targets.map(({ item, take }) => ({ id: item.id, seq: item.seq, dueDate: item.dueDate, note: item.note || "", take }));
      if (!dry) cutPlan({ id, name: row.name, total: Number(row.total) || 0 }, cut, user, { accountId, reason: note || "İade", targets, freed: trace ? freed : 0 });
      cuts.push({ id, cut, items, freed });
    }
    return cuts.length ? Object.assign(cuts, { alone }) : null;
  }
  // Kartın iadeden önceki Kalan'ı.
  const leftBefore = (before, planId) => Number(shownTotalsOf(before.cards.find(plan => plan.id === planId), before.view)?.remaining) || 0;
  // Geçen yılın taksitli faturasının kendi kartı da değilse Mevcut Borç kartıdır.
  const isCover = (planId, accountId) => Boolean(store.get("SELECT 1 AS found FROM plans WHERE id = ? AND covers_balance = 1 AND COALESCE(invoice_id, '') = '' AND deleted_at IS NULL", planId)) && !pastOwnCard(planId, accountId);
  const bankLinkedText = count => `Bu kartta banka hesabına bağlı ${count} tahsilat/iade var; kart silinmez. Önce o hareketleri karttan tek tek silin (banka hesabından düşer, eksi bakiye denetlenir), sonra kartı silin.`;
  const GROW_COVER = "Bu kart carinin açıldığı günkü borcunu taksitlendirir; tutarı büyütülemez (küçültülebilir). Sonradan doğan borç için cari kartında + Taksit Planı → Carinin Mevcut Borcu ile yeni kart açın.";
  function assertRestorable(planId) {
    // v2.0.26 (A4): silinen kart geri gelince borcu ve tahsilatları deftere döner; kapanmış dönemdeyse geri yüklenmez
    // (silmedeki kuralın aynısı). Kartla birlikte geri gelecek silinmiş cari de kapanmış dönemde hareketliyse durur.
    const head = store.get("SELECT registered_on AS registeredOn, covers_balance AS covers, account_id AS accountId FROM plans WHERE id = ?", planId);
    if (head) {
      if (!head.covers) period?.assertOpen(head.registeredOn, "Bu kartın Borç Tarihi");
      const firstEntry = store.get("SELECT MIN(date) AS day FROM plan_entries WHERE plan_id = ?", planId)?.day;
      if (firstEntry) period?.assertOpen(firstEntry, "Bu kartın ilk tahsilatı");
      assertCloseOpen(planId, "Kart geri yüklenemez.");
      if (head.accountId && store.get("SELECT 1 AS found FROM accounts WHERE id = ? AND deleted_at IS NOT NULL", head.accountId)) accounts()?.assertUnlocked?.(head.accountId, "kartla birlikte geri yüklenemez");
    }
  }
  // S-258-12 = A: silinen Mevcut Borç kartı hiç silinmemiş gibi döner; kart silinmeden önce ya da silindikten sonra alınan para taksitlerinden düşer. Yalnız taksitlendirdiği borç artık yoksa
  // (silindi, azaltıldı, başka karta alındı) dönmez: carinin kartlarının GÖSTERİLEN Kalan'ı borcunu ya da (yerine yeni borç yazılmışsa) kartın Kalan'ı kendi borcunu aşar. Geri yükleme işleminin içinde, kart yazıldıktan sonra çağrılır (ret her şeyi geri alır).
  function assertRestoredFits(planId, user) {
    const plan = store.get("SELECT account_id AS accountId, covers_balance AS covers, invoice_id AS invoiceId, status, close_rule AS closeRule FROM plans WHERE id = ?", planId);
    if (!plan?.covers || plan.invoiceId || !plan.accountId || waivesRemaining(plan)) return;
    const { total, own, backed, debt } = coverageOf(plan.accountId, user, "", undefined, planId);
    const why = total > debt + 0.005 ? `kartların kalanı ${tl(total)}, carinin borcu ${tl(debt)}` : own > backed + 0.005 ? `kartın kalanı ${tl(own)}, taksitlendirdiği borçtan kalan ${tl(backed)}` : "";
    if (own > 0.005 && why) throw new HttpError(409, `Bu kart geri yüklenemez: taksitlendirdiği borç bu arada silinmiş, azaltılmış ya da başka bir taksit kartına alınmış (${why} olurdu). Taksitlendirilmemiş borç için cari kartında + Taksit Planı → Carinin Mevcut Borcu ile yeni kart açın.`, { code: "cover-exceeds" });
  }
  // v2.0.26 (gözden geçirme G1): kapatılan kartın vazgeçilen kalanı ana defterde kapatıldığı gün 689'a yazılır (routes/ledger.mjs:
  // closed_at, 2.0.13 öncesi kapatılmışta son güncelleme günü; Kayıt Tarihi'nden önce değil). O gün kapanmış dönemdeyse kart yeniden
  // açılmaz, silinmez, geri yüklenmez; tutarı, carisi, tahsilatı ve iadesi değişmez (vazgeçilen tutar kilitli mizandadır; kilit izi
  // integrity.mjs "plans_close_lock"). Önceden yalnız Kayıt Tarihi ve ilk tahsilat soruluyor, kilitli mizan sessizce değişiyordu.
  // 2.5.0 Ç7b tur 3b (§17.1): YALNIZ kalanı düşülmüş (eski kural, göç 53 '2.4.9') kartta — Borçta Kalsın kartının kapanışı defter olayı değildir (689 yok; lib/accounts.mjs
  // waivesRemaining), kilitli günde kapanmış olsa da Yeniden Aç / tahsilat / silme kapanış gününe takılmaz (Kayıt Tarihi ve tahsilat günlerinin kendi kilitleri aynen).
  const closeDayOf = planId => {
    const row = store.get("SELECT status, close_rule AS closeRule, COALESCE(closed_at, substr(updated_at, 1, 10)) AS closedOn, COALESCE(NULLIF(registered_on, ''), substr(created_at, 1, 10)) AS startOn FROM plans WHERE id = ?", planId);
    if (!row || !waivesRemaining(row)) return "";
    return row.closedOn && row.closedOn > row.startOn ? row.closedOn : row.startOn;
  };
  // 2.5.2 D4a tur 2: kartın devir çalışma kimliği (devirle gelen kart; boşsa kart bu dosyada açıldı).
  const devirCardRun = planId => store.get("SELECT devir_run AS run FROM plans WHERE id = ?", planId)?.run || "";
  // 2.5.2 D4a tur 2 (BM-DKDV (3); eksik yol — kart kapama): devredilmiş yılda (≤ devir tabanı) kapatılmış kart yeni yılda yeniden açılmaz / değişmez — kapanışı devrin açılışına girdi.
  function closedInDevir(planId) {
    const base = period?.devirBase?.() || "";
    const closed = base ? store.get("SELECT status, COALESCE(closed_at, substr(updated_at, 1, 10)) AS closedOn FROM plans WHERE id = ?", planId) : null;
    return closed?.status === "closed" && closed.closedOn && closed.closedOn <= base ? { closedOn: closed.closedOn, base } : null;
  }
  function assertCloseOpen(planId, what) {
    const closed = closedInDevir(planId);
    if (closed) throw devirClosedError(closed.closedOn, closed.base, "Bu kart");
    const lock = period?.lockedUntil?.() || "";
    const day = lock ? closeDayOf(planId) : "";
    if (day && day <= lock) throw new HttpError(409, `Bu kart ${dayText(day)} tarihinde kapatıldı (kalan alacaktan vazgeçildi); ${dayText(lock)} ve öncesi kapatılmış (kilitli) dönemdir. ${what} Gerekirse yönetici dönem kilidini açmalı.`, { code: "period-locked", lockedUntil: lock });
  }
  // v2.0.26 (gözden geçirme G2): kartın tahsilatları kartın carisinin hesabına (120/320/336) yazılır; kapanmış dönemde tahsilatı
  // olan kartın carisi değişirse kilitli dönemin cari bakiyeleri kayar (kilit izi integrity.mjs "plans_party_lock").
  function assertPartyOpen(planId) {
    // 2.5.2 D4a tur 2: devirle gelen kartın (plans.devir_run) carisi değişmez — kartın K kalanı devrin cari satırında (kart → net pay).
    assertNotDevirRow({ devirRun: devirCardRun(planId) }, { what: "Bu taksit kartının carisi", action: "değiştirilemez" });
    const lock = period?.lockedUntil?.() || "";
    const first = lock ? store.get("SELECT MIN(date) AS day FROM plan_entries WHERE plan_id = ? AND date <= ?", planId, lock)?.day : "";
    if (first) throw new HttpError(409, `Bu kartın ${dayText(lock)} ve öncesinde (kapatılmış dönem) tahsilatı var (${dayText(first)}); carisi değiştirilemez. Kapanmış dönemin cari bakiyeleri değişirdi. Gerekirse yönetici dönem kilidini açmalı.`, { code: "period-locked", lockedUntil: lock });
  }
  // Müşteriyle yeniden anlaşma: kapatılmış kartın borcu yeni kartla değil, o kart yeniden açılıp bölünerek taksitlendirilir.
  const closedWay = ({ kept }, user) =>
    !kept ? ""
      : seesPlans(user) ? ` Kapattığınız “${kept.name}” kartında ${tl(kept.remaining)} duruyor; yeniden taksitlendirmek için o kartı Yeniden Aç ile açıp Otomatik Dağıt ile bölün.`
      : " Kapatılmış bir taksit kartında kalan borç duruyor; yeniden taksitlendirmeyi kartları görebilen biri yapmalı.";
  function assertCoverable(accountId, total, user, exceptPlanId = "") {
    if (!accountId) throw new HttpError(400, "Mevcut borcu taksitlendirmek için cari seçin.");
    const coverage = coverageOf(accountId, user, exceptPlanId);
    const { free } = coverage;
    const way = closedWay(coverage, user);
    if (!(free > 0)) throw new HttpError(400, `Bu carinin taksitlendirilecek borcu yok (bakiye sıfır ya da borcun tamamı zaten bir taksit kartında). Yeni satış ya da hizmet için "Yeni borç" seçin.${way}`);
    if (total > free + 0.005) throw new HttpError(400, `Carinin taksitlendirilebilecek borcu ${tl(free)}; toplam bundan büyük olamaz. Fazlası yeni borçsa ayrı kart açın ya da "Yeni borç" seçin.${way}`, { code: "cover-exceeds", free });
  }

  router.post("/api/workspace/plans", async ({ req, res }) => {
    const user = auth.requirePermission(req, "plans.manage");
    const body = await readJson(req);
    const id = newId("plan");
    const result = store.tx(() => {
      const input = planInput(body, user);
      const accountId = input.accountId || accounts()?.createFromPlan(user, input) || "";
      // v2.0.7: cari kayda bağlıysa kart da o kayda bağlanır (kişinin kartında taksitler görünsün).
      if (accountId && !input.caseKey) {
        const owner = store.get("SELECT case_key AS caseKey, case_source AS caseSource, case_title AS caseTitle FROM accounts WHERE id = ? AND deleted_at IS NULL", accountId);
        if (owner?.caseKey) Object.assign(input, { caseKey: owner.caseKey, caseSource: owner.caseSource, caseTitle: owner.caseTitle });
      }
      // v2.0.11: kartta grup seçilmediyse carinin grubu alınır (toplu taksitlendirmedeki gibi); böylece Taksitler'deki
      // grup süzgeci ve sayıları cariyle tutarlı kalır ("42 C 0079 · 3 kart · 3 cari").
      if (accountId && !input.groupId) {
        const owner = store.get("SELECT group_id AS groupId, subgroup_id AS subgroupId FROM accounts WHERE id = ? AND deleted_at IS NULL", accountId);
        if (owner?.groupId) Object.assign(input, { groupId: owner.groupId, subgroupId: owner.subgroupId || null });
      }
      // v2.0.13: "mevcut borcu taksitlendir" seçildiyse kart carinin defterine ikinci kez borç yazmaz.
      const covers = body.coversBalance === true || body.coversBalance === "1" || body.coversBalance === "true";
      if (covers) assertCoverable(accountId, input.total, user);
      // Yeni borç kartı cariye Kayıt Tarihi'nde borç yazar: kapanmış döneme yazılamaz.
      else period?.assertOpen(input.registeredOn, "Kartın Borç Tarihi");
      const stamp = now();
      store.run(
        "INSERT INTO plans (id, account_id, ref_no, registered_on, case_key, case_source, case_title, group_id, subgroup_id, name, note, phone, total, status, covers_balance, created_by, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'active', ?, ?, ?, ?)",
        id, accountId, input.refNo || nextRef(), input.registeredOn, input.caseKey, input.caseSource, input.caseTitle, input.groupId, input.subgroupId, input.name, input.note, input.phone, input.total, covers ? 1 : 0, user.id, stamp, stamp,
      );
      // Kayıt bitince taksit sorulmaz; "count" verilmişse (kartı açarken "otomatik dağıt" seçildiyse) kurulur.
      if (text(body.mode) === "auto" || Number(body.count) > 0) replaceItems(id, distributionInput(body, input.total, input.registeredOn));
      audit(user, "plan.created", id, { name: input.name, total: input.total, groupId: input.groupId, subgroupId: input.subgroupId, accountId, coversBalance: covers });
      if (covers) nameCoverDebts(accountId);
      return detail(id, user);
    });
    changed(user, { planId: id });
    changed(user, { kind: "accounts", accountId: result.accountId || "" });
    // Ç5-B tur 2a (O-2): yazım yanıtı okumayla (GET) AYNI görünüm — kartın kendi hesabı + kuyruk (işlem kesinleştikten sonra; işlem içinde kuyruk okunmaz).
    ok(res, writeView(id, user));
  });

  // 2.5.7 (D5): Yeni Taksit Kartı formu "Carinin Mevcut Borcu"nda tutarı carinin borcuyla değil, taksitlendirilebilecek borçla doldurur (kaydetme denetimi assertCoverable ile aynı hesap).
  router.get("/api/workspace/plans/taksitlendirilebilir", async ({ req, res, url }) => {
    const user = auth.requirePermission(req, "plans.manage");
    const coverage = coverageOf(text(url.searchParams.get("account")), user);
    ok(res, { free: coverage.free, way: closedWay(coverage, user).trim() });
  });

  router.get("/api/workspace/plans/:id", async ({ req, res, params }) => {
    const user = auth.requirePermission(req, "plans.view");
    ok(res, detailView(params.id, user));
  });

  // 2.5.0 BİRLEŞİK TUR 3 (3a; iyimser kilit, lib/row-version.mjs): kart düzenleme formu açıldığı andaki kartın sürümünü (updatedAt) gönderir; kart o andan sonra
  // değiştiyse (başka biri tutarı / adı düzeltti, cari adı değişti) 409 plan-stale. Önceden tam form (bütün alanlar) öbür kişinin düzeltmesini sessizce geri yazıyordu
  // (B tutarı 1.000 → 1.200 yaptı, yalnız notu değiştiren A'nın formu 1.000'i yazdı). Gövdede updatedAt yoksa (Kartı Kapat / Yeniden Aç, eski istemci) denetim yok.
  const PLAN_STALE = { code: "plan-stale", message: "Bu taksit kartı siz açtıktan sonra başka biri tarafından değiştirildi; değişikliğiniz kaydedilmedi. Kartı yenileyip yeniden deneyin." };
  router.put("/api/workspace/plans/:id", async ({ req, res, params }) => {
    const user = auth.requirePermission(req, "plans.manage");
    const opened = planRow(params.id);
    const body = await readJson(req);
    let wrote = false;
    const cards = [];
    const result = store.tx(() => {
      // Kart yazım işleminin İÇİNDE yeniden okunur (birleşik tur 1 deseni): gövde beklenirken kart değiştiyse denetimler ve gövdede olmayan alanlar GÜNCEL karttan;
      // silindiyse 404.
      const previous = planRow(opened.id);
      const input = planInput({ ...previous, ...body }, user, previous);
      const status = body.status === undefined ? previous.status : body.status === "closed" ? "closed" : "active";
      // 2.5.0 BİRLEŞİK TUR 4 (tur 3 dar kontrolü ORTA-1; Kasa açılışındaki desen): "değişiklik yok" kısa yolu işlemin İÇİNDE, GÜNCEL kartla ve sürüm denetiminden
      // ÖNCE — birleşmiş girdi kartta yazılacak her alanda güncel kartla aynıysa hiçbir şey yazılmaz, 200 + güncel kart. Önceden yanıtı kopan KENDİ kaydının yeniden
      // gönderimi (aynı form, eski sürüm) 409 "değişikliğiniz kaydedilmedi" alıyordu (kaydedilmişti). Carisiz eski kart (ilk düzenlemede cari açılır) kısa yola girmez.
      const sameAccount = Boolean(previous.accountId) && (input.accountId || previous.accountId) === previous.accountId;
      if (sameAccount && status === previous.status && sameFields(previous, input, { texts: ["name", "phone", "note", "refNo", "registeredOn", "caseKey", "caseSource", "caseTitle", "groupId", "subgroupId"], numbers: ["total"] })) return detail(previous.id, user);
      assertRowVersion(body, previous, PLAN_STALE);
      wrote = true;
      // v2.0.23 (gözden geçirme): faturanın kendi taksit kartının tutarı ve carisi faturadan gelir; burada değişince fatura ile
      // kart ayrışıyordu (fatura 3.000 açık, kart 2.000). Ad, grup, not ve kapatma burada serbest.
      if (previous.invoiceId && (roundMoney(input.total) !== roundMoney(Number(previous.total) || 0) || (input.accountId && input.accountId !== previous.accountId))) {
        throw new HttpError(409, `Bu kart ${previous.invoiceNumber || "bir fatura"} ile açıldı; tutarı ve carisi faturadan gelir. Değiştirmek için faturada Düzenle'yi ya da iade faturasını kullanın.`, { code: "invoice-linked", invoiceId: previous.invoiceId });
      }
      // Kapanmış dönem: yeni borç kartının tutarı, carisi ya da Kayıt Tarihi değişemez (o dönemin cari bakiyesi değişir).
      if (!previous.coversBalance && (roundMoney(input.total) !== roundMoney(Number(previous.total) || 0) || (input.accountId && input.accountId !== previous.accountId) || input.registeredOn !== previous.registeredOn)) {
        period?.assertOpen(previous.registeredOn, "Bu kartın Borç Tarihi");
        period?.assertOpen(input.registeredOn, "Kartın yeni Borç Tarihi");
      }
      // Cari boşaltılamaz: eski kartta (göç öncesinden kalma, cari yoksa) ilk düzenlemede cari açılır.
      const accountId = input.accountId || previous.accountId || accounts()?.createFromPlan(user, input) || "";
      // v2.0.26 (gözden geçirme G1, G2): kapanmış dönemde kapatılmış kart yeniden açılmaz; tutarı, carisi, Kayıt Tarihi değişmez.
      // Kapanmış dönemde tahsilatı olan kartın carisi değişmez (Mevcut Borç kartında da). Kilit bugünse kart bugün kapatılamaz
      // (vazgeçilen kalan kilitli güne yazılırdı).
      const moneyChange = roundMoney(input.total) !== roundMoney(Number(previous.total) || 0) || accountId !== previous.accountId || input.registeredOn !== previous.registeredOn;
      // S-258-49 = A: kalanı borçta duran kart devirden sonra da yeniden açılır (borç yeni yılın açılışındadır, sayı değişmez); aynı istekte tutar, cari ve Kayıt Tarihi değişemez.
      if (previous.status === "closed" && status !== "closed") { if (moneyChange || waivesRemaining(previous)) assertCloseOpen(previous.id, "Kart yeniden açılamaz."); }
      else if (previous.status === "closed" && moneyChange) assertCloseOpen(previous.id, "Kartın tutarı, carisi ve Kayıt Tarihi değiştirilemez.");
      if (previous.status !== "closed" && status === "closed") period?.assertOpen(today(), "Kartın kapatılma günü");
      // 2.5.0 Ç7b (YB-1; docs/erp/C7B-FATURA-TASARIM.md §2.4): Kartı Kapat onayı eskimiş "Kalan X" ile verilemez — istemci onayladığı kalanı gönderir (closeRemaining, TL); işlemin
      // İÇİNDE kartın GÜNCEL kalanı (kart penceresinin gösterdiği totals.remaining) kuruşu kuruşuna aynı değilse 409 plan-close-stale + güncel kalan; istemci güncel kalanla yeniden
      // sorar. Alan yoksa (eski istemci) bugünkü gibi. Kapatmanın defter / cari etkisi DEĞİŞMEDİ (karar (6) / KG-23 → Ç7b tur 3).
      if (previous.status !== "closed" && status === "closed" && body.closeRemaining !== undefined && body.closeRemaining !== null) {
        // Ç7b aday düzeltme turu: kart penceresinin GÖSTERDİĞİ kalan (shownRemaining; işlem içinde kuyruk dahil) — önceden kartın kendi hesabı (detail) okunuyordu.
        const current = shownRemaining(previous, user);
        if (Math.round(current * 100) !== Math.round((Number(body.closeRemaining) || 0) * 100)) {
          throw new HttpError(409, `Kartın kalanı siz onayladıktan sonra değişti; güncel kalan ${new Intl.NumberFormat("tr-TR", { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(current)} TL. Kartı Kapat yeniden sorulacak.`, { code: "plan-close-stale", remaining: current });
        }
      }
      if (accountId !== previous.accountId) assertPartyOpen(previous.id);
      // 2.5.2 D4a tur 2: devir kartının tutarı ve Kayıt Tarihi değişmez (devrin açılışı kartın K kalanıyla hesaplandı).
      if (moneyChange) assertNotDevirRow({ devirRun: devirCardRun(previous.id) }, { what: "Bu taksit kartının tutarı ve Kayıt Tarihi", action: "değiştirilemez" });
      // v2.0.23 (3. gözden geçirme): Mevcut Borç kartı açıldığı andaki borcu taksitlendirir; tutarı sonradan büyütülünce kart
      // yeni borcu da sayıyor ya da başka faturayı "ödenmiş" gösteriyordu. Yeni borç için yeni kart açılır.
      if (previous.coversBalance && !previous.invoiceId && input.total > roundMoney(Number(previous.total) || 0) + 0.005) throw new HttpError(409, GROW_COVER, { code: "cover-grow" });
      if (previous.coversBalance && status === "active" && (input.total > roundMoney(Number(previous.total) || 0) + 0.005 || accountId !== previous.accountId)) {
        const paid = roundMoney(entriesOf(previous.id).reduce((sum, e) => sum + (e.kind === "in" ? Number(e.amount) || 0 : -(Number(e.amount) || 0)), 0));
        assertCoverable(accountId, roundMoney(input.total - paid), user, previous.id);
      }
      // 2.5.1 M2 tur 4 — S-DKM2T3-1 = A (aynı sınıf: kartın tutarının düşürülmesi / başka cariye taşınması Borç Yaz'ın tutar düşürmesiyle aynı sayıları verir): eski cari eksiye düşerse ret.
      const writeOffGuard = moneyChange && previous.accountId ? writeOffGuardOf(previous, "plan-edit") : null;
      const discounts = moneyChange ? discountGuard(previous.accountId, user) : null;
      if (input.registeredOn > previous.registeredOn) assertDiscountDay(previous.id, input.registeredOn);
      store.run(
        `UPDATE plans SET ${FREEZE_CLOSE}, account_id = ?, ref_no = ?, registered_on = ?, case_key = ?, case_source = ?, case_title = ?, group_id = ?, subgroup_id = ?, name = ?, note = ?, phone = ?, total = ?, status = ?, updated_by = ?, updated_at = ? WHERE id = ?`,
        accountId, input.refNo, input.registeredOn, input.caseKey, input.caseSource, input.caseTitle, input.groupId, input.subgroupId, input.name, input.note, input.phone, input.total, status, user.id, now(), previous.id,
      );
      // Kapatma tarihi (v2.0.13): vazgeçilen kalan ana defterde bu tarihte yazılır; yeniden açılınca silinir.
      // 2.5.0 Ç7b tur 3b (karar (6) "Borçta Kalsın"; §17.1): kapatma kuralı işareti durum değişince '' (Borçta Kalsın) — Yeniden Aç → yeniden Kapat YENİ kuralla (eski kurallı kart
      // yeniden açılınca düşülen kalan bugünkü gibi geri gelir; yeni kapatma kalanı borçta bırakır).
      if (status !== previous.status) store.run("UPDATE plans SET closed_at = ?, close_rule = '' WHERE id = ?", status === "closed" ? today() : null, previous.id);
      // v2.1.0 (§3.11 bank:event): tahsilatların işlem başlığı kopyasındaki cari (party_id) kartın carisinden gelir; cari değişince
      // kopyalar aynı işlemde yenilenir (bank.post "assign"; para satırı değişmez).
      if (accountId !== previous.accountId && bank) {
        const eventIds = store.all("SELECT DISTINCT event_id AS id FROM plan_entries WHERE plan_id = ? AND event_id <> ''", previous.id).map(row => row.id);
        if (eventIds.length) bank.post({ user, module: "plans", op: "assign", prev: { accountId: previous.accountId }, write: ctx => ctx.affected(eventIds) });
      }
      writeOffGuard?.check();
      discounts?.check("Taksit kartı düzenlenemez");
      audit(user, "plan.updated", previous.id, { previous: { name: previous.name, total: previous.total, status: previous.status, accountId: previous.accountId }, ...input, accountId, status });
      // S-258-77: Yeni Borç kartı carinin borcudur; tutarı, günü ya da carisi değişince, silinince ondan sonra yazılmış iadeler yeniden paylaştırılır (Borç Yaz gibi).
      // Yalnız tutarı büyüyen kartta iadelerin payı yerinde kalır (S242 = A).
      const grewOnly = accountId === previous.accountId && input.registeredOn === previous.registeredOn && input.total > (Number(previous.total) || 0);
      if (moneyChange && !grewOnly && !previous.coversBalance) for (const id of new Set([previous.accountId, accountId].filter(Boolean))) cards.push(...(returnRecut()?.settleAfter(user, id, previous.createdAt, "Taksit kartı düzeltildi") || []));
      return detail(previous.id, user);
    });
    if (wrote) {
      for (const planId of new Set([opened.id, ...cards])) changed(user, { planId });
      changed(user, { kind: "accounts", accountId: result.accountId || "" });
    }
    ok(res, writeView(result.id, user));
  });

  router.delete("/api/workspace/plans/:id", async ({ req, res, params, url }) => {
    const user = auth.requirePermission(req, "plans.manage");
    const plan = planRow(params.id);
    if (plan.invoiceId) throw new HttpError(409, `Bu kart ${plan.invoiceNumber || "bir fatura"} ile açıldı (vadeli satışın taksitleri). Kaldırmak için faturayı iptal edin ya da iade faturası kesin.`, { code: "invoice-linked", invoiceId: plan.invoiceId });
    const linked = cheques()?.countForPlan ? cheques().countForPlan(plan.id) : 0;
    // Silinen kart cari bakiyesinden ve Kasa'dan düşer: kapanmış dönemdeki borcu ya da tahsilatı varsa silinemez.
    if (!plan.coversBalance) period?.assertOpen(plan.registeredOn, "Bu kartın Borç Tarihi");
    const firstEntry = store.get("SELECT MIN(date) AS day FROM plan_entries WHERE plan_id = ?", plan.id)?.day;
    if (firstEntry) period?.assertOpen(firstEntry, "Bu kartın ilk tahsilatı");
    assertCloseOpen(plan.id, "Kart silinemez.");
    // 2.5.2 D4a tur 2: devirle gelen kart silinmez (kartın K kalanı devrin cari satırında — silinince yeni yılın cari bakiyesi kayardı).
    assertNotDevirRow({ devirRun: devirCardRun(plan.id) }, { what: "Bu taksit kartı", action: "silinemez" });
    if (linked) throw new HttpError(409, `Bu karta sayılmış ${linked} çek/senet var. Önce Çek/Senet'ten evrakı silin ya da başka karta taşıyın.`);
    // Yargıç K1 (plan §3.8 "Taksit kartı", Aşama 8, Ek A 13): banka hesabına bağlı tahsilatı/iadesi olan kart silinmez (kart silinince satırları
    // hesaptan sessizce düşüyordu: bank.cancel ve eksi bakiye denetimi atlanıyordu). Önce o hareketler tek tek silinir (bank.cancel, K7).
    const bankLinked = store.get("SELECT COUNT(*) AS n FROM plan_entries WHERE plan_id = ? AND fin_ref <> '' AND opening = 0", plan.id).n;
    if (bankLinked) throw new HttpError(409, bankLinkedText(bankLinked), { code: "plan-bank-linked", count: bankLinked });
    // v2.0.26 (A4): kartın tahsilat ve iadeleri Kasa'dan/bankadan düşer; toplam etki eksi bakiye denetiminden geçer (açılış/devir
    // ve çekle gelen tahsilat Kasa'ya hiç girmemişti, sayılmaz).
    cash?.guardRemove?.(store.all("SELECT kind, amount, method, date FROM plan_entries WHERE plan_id = ? AND opening = 0 AND cheque_id = ''", plan.id), url.searchParams.get("cashForce") === "1", "Bu kart silinince tahsilat ve iadeleriyle birlikte");
    // Kart silme de merkezi para yazımından geçer (K6; bank.post op 'delete'): kartın nakit hareketleri Kasa'dan düşer.
    let cards = [];
    const remove = () => {
      // 2.5.1 M2 tur 4 — S-DKM2T3-1 = A ("taksit kartı silme de aynı sınıf — ölçülür, aynı kuralla ele alınır"; ölçüm: kart silinince Borç Yaz silmesiyle aynı sayılar): Değersiz Alacak satırı olan
      // caride kartın silinmesi cariyi eksiye götürüyorsa fatura iptaliyle aynı ret (lib/bank/doubtful.mjs writeOffBalanceGuard).
      const writeOffGuard = plan.accountId ? writeOffGuardOf(plan, "plan-delete") : null;
      const discounts = discountGuard(plan.accountId, user);
      // Yumuşak silme: taksitler ve hareketler yerinde durur; yönetim panelinden geri yüklenir. Kasa'dan düşer.
      store.run("UPDATE plans SET deleted_by = ?, deleted_at = ? WHERE id = ?", user.id, now(), plan.id);
      writeOffGuard?.check();
      discounts?.check("Taksit kartı silinemez");
      audit(user, "plan.deleted", plan.id, { name: plan.name, total: plan.total });
      if (!plan.coversBalance) cards = returnRecut()?.settleAfter(user, plan.accountId, plan.createdAt, "Taksit kartı silindi") || [];
    };
    // Birleşik tur 8 (DK-B7 ORTA-1; BAŞ MİMAR KARARI 13.11 09:54): silinirken görünürlüğü kalkan nakit satırlarının özeti Silinenler için yazılır (lib/cash-opening.mjs recordingHidden).
    recordingHidden(store, "plan", plan.id, () => (bank ? bank.post({ user, module: "plans", op: "delete", prev: { planId: plan.id, name: plan.name, total: plan.total }, write: remove }) : store.tx(remove)));
    for (const planId of [plan.id, ...cards]) changed(user, { planId });
    changed(user, { kind: "cash" });
    ok(res, { id: plan.id });
  });

  router.post("/api/workspace/plans/:id/distribute", async ({ req, res, params }) => {
    const user = auth.requirePermission(req, "plans.manage");
    const plan = planRow(params.id);
    const body = await readJson(req);
    let cards = [];
    const result = store.tx(() => {
      let writeOffGuard = null;
      let discounts = null;
      let resized = false;
      const total = body.total === undefined || body.total === "" ? plan.total : amountOf(body.total, "Toplam tutar");
      if (roundMoney(total) !== roundMoney(Number(plan.total) || 0)) {
        // v2.0.23 (2. gözden geçirme): Otomatik Dağıt da kartın toplamını değiştirir; Düzenle'deki denetimler burada da geçerli
        // (faturanın kartı faturayla ayrışıyor, Mevcut Borç kartı carinin borcunu aşıyor, kilitli dönemin bakiyesi değişiyordu).
        if (plan.invoiceId) throw new HttpError(409, `Bu kart ${plan.invoiceNumber || "bir fatura"} ile açıldı; tutarı faturadan gelir. Taksit sayısı ve vadeleri buradan değişir; tutar için faturada Düzenle'yi ya da iade faturasını kullanın.`, { code: "invoice-linked", invoiceId: plan.invoiceId });
        if (!plan.coversBalance) period?.assertOpen(plan.registeredOn, "Bu kartın Borç Tarihi");
        else if (total > roundMoney(Number(plan.total) || 0) + 0.005) throw new HttpError(409, GROW_COVER, { code: "cover-grow" });
        assertCloseOpen(plan.id, "Kartın tutarı değiştirilemez.");
        assertNotDevirRow({ devirRun: devirCardRun(plan.id) }, { what: "Bu taksit kartının tutarı", action: "değiştirilemez" });
        // 2.5.1 M2 tur 5 — ORTA-A (dar kontrol DK-M2T4; BAŞ MİMAR KARARI 28.11 08:22: "Kararın metni kart toplamını düşüren her yolu kapsıyor"): S-DKM2T3-1 = A (28.11 04:49 UTC — KULLANICI
        // KARARIYLA ÖNERİ UYGULANDI, 20:26 yetkisi; AYNEN: "taksit kartı silme de aynı sınıf — ölçülür, aynı kuralla ele alınır") — Otomatik Dağıt kartın toplamını değiştiriyorsa kart
        // düzenlemesiyle AYNI denetim: yazımdan ÖNCE kurulur, kart ve taksitler yazıldıktan SONRA denetlenir; ret işlemin içinde (store.tx) — hiçbir şey yazılmaz. Dönem kilidi önce (yukarıda).
        resized = !plan.coversBalance && total < (Number(plan.total) || 0);
        writeOffGuard = plan.accountId ? writeOffGuardOf(plan, "plan-distribute") : null;
        discounts = discountGuard(plan.accountId, user);
        store.run(`UPDATE plans SET ${FREEZE_CLOSE}, total = ?, updated_by = ?, updated_at = ? WHERE id = ?`, total, user.id, now(), plan.id);
      }
      // 2.5.8: avansla kapanan kısım bölünmez (kapora sonraki taksitlere kaymaz).
      const advance = (plan.accountId && unsplitRow(plan, queueByLedger(plan.accountId, accounts()?.detail?.(plan.accountId, user, { withRemaining: false })?.ledger))?.deducted) || 0;
      if (advance > 0.005 && !(total - advance > 0.005)) throw new HttpError(409, "Kartın tamamı avansla ödendi; taksitlere bölünecek tutar yok.", { code: "plan-advance-covers" });
      const items = distributionInput(body, roundMoney(total - advance), plan.registeredOn);
      replaceItems(plan.id, items);
      // Faturada yazılı düşen avans kartın bölünmemiş kısmıyla aynı kalır (Düzenle farkı ondan hesaplar).
      store.run("UPDATE invoices SET payment_json = json_set(payment_json, '$.advance', ?) WHERE plan_id = ? AND payment_json LIKE '%\"deductAdvance\":true%'", advance, plan.id);
      writeOffGuard?.check();
      discounts?.check("Otomatik Dağıt kaydedilemez");
      respreadPlan(user, plan.id);
      audit(user, "plan.distributed", plan.id, { total, count: items.length, firstDue: items[0].dueDate, ...(advance > 0.005 ? { advance } : {}) });
      if (resized) cards = returnRecut()?.settleAfter(user, plan.accountId, plan.createdAt, "Taksit kartı düzeltildi") || [];
      return detail(plan.id, user);
    });
    for (const planId of [plan.id, ...cards]) changed(user, { planId });
    ok(res, writeView(result.id, user));
  });

  // İndirim (S-258-7 = A). Gövde: amount, spread ("equal" kalan taksitlere eşit, "last" son taksitten), remaining (pencerede görünen Kalan), writeOffOk, istek kimliği.
  router.post("/api/workspace/plans/:id/discount", async ({ req, res, params }) => {
    const user = auth.requirePermission(req, "plans.manage");
    if (!canUser(user, "accounts.manage")) throw new HttpError(403, "İndirim müşterinin borcundan da düşer; bunun için cari kartına Alacak Yaz yetkisi gerekir. Yöneticinize başvurun.", { code: "discount-permission", permission: "accounts.manage" });
    const plan = planRow(params.id);
    const body = await readJson(req);
    const amount = amountOf(body.amount, "İndirim tutarı");
    if (!(amount > 0)) throw new HttpError(400, "İndirim tutarı sıfırdan büyük olmalı.", { field: "amount" });
    const spread = text(body.spread) || "equal";
    if (!["equal", "last"].includes(spread)) throw new HttpError(400, "İndirimin taksitlere nasıl dağıtılacağını seçin.", { field: "spread" });
    const created = bank.post({
      user,
      module: "plan",
      op: "create",
      requestId: banking.requestId(req, body),
      scope: "plan.discount",
      body: { ...body, planId: plan.id },
      write: () => {
        const live = planRow(plan.id);
        const account = live.accountId ? store.get("SELECT id, name, type FROM accounts WHERE id = ? AND deleted_at IS NULL", live.accountId) : null;
        if (!account) throw new HttpError(409, "Bu kart bir cariye bağlı değil; indirim müşterinin borcundan düşülemez. Düzenle'den cariyi seçin, sonra indirimi yeniden yazın.", { code: "discount-no-account" });
        if (live.status === "closed") throw new HttpError(409, "Bu taksit kartı kapatıldı; kapalı karta indirim yazılmaz. Kartı önce Yeniden Aç ile açın ya da indirimi cari kartında Alacak Yaz ile girin.", { code: "plan-closed" });
        const rows = queueBuild(account.id)?.get(account.id)?.installments.get(live.id) || new Map();
        const left = shownRemaining(live, user);
        if (body.remaining !== undefined && Math.abs((Number(body.remaining) || 0) - left) > 0.005) throw new HttpError(409, `Kart siz açtıktan sonra değişti; indirim yazılmadı. Kartın güncel kalanı ${tl(left)}. Kartı yenileyip yeniden deneyin.`, { code: "plan-stale", remaining: left });
        if (amount > left + 0.005) throw new HttpError(400, `İndirim kartın kalanından (${tl(left)}) büyük olamaz.`, { code: "discount-over", field: "amount", remaining: left });
        // S-258-91: Mevcut Borç kartının bölünmemiş kısmında indirimin duracağı taksit yoktur. Devreden taksitli satışın kaporaya ayrılan kısmı bölünmeyi beklemez.
        const loose = live.coversBalance && !live.invoiceId ? roundMoney(Number(live.total) - itemsOf(live.id).reduce((sum, item) => sum + Number(item.amount), 0) - (rows.get("rest")?.deducted || 0)) : 0;
        if (loose > 0.005) throw new HttpError(409, `Kartın ${tl(loose)} tutarı daha taksitlere bölünmemiş. Önce Otomatik Dağıt ya da + Taksit ile bölün, sonra indirimi yazın.`, { code: "discount-unplanned", unplanned: loose });
        const open = itemsOf(live.id).map(item => ({ id: item.id, left: Math.round((rows.get(item.id)?.remaining || 0) * 100) }));
        const items = spreadDiscount(open, Math.round(amount * 100), spread);
        const entry = accounts().discountEntry(user, account, { amount, planName: live.name, planId: live.id, writeOffOk: body.writeOffOk === true });
        audit(user, "account.discount.spread", entry.id, { accountId: account.id, planId: live.id, spread, items });
        audit(user, "plan.discounted", live.id, { name: live.name, amount, spread, accountId: account.id, entryId: entry.id });
        return entry;
      },
    });
    if (!created?.replayed) changed(user, { planId: plan.id });
    ok(res, { ...writeView(plan.id, user), entryId: created?.replayed ? created.refId : created.id, ...(created?.replayed ? { replayed: true } : {}) });
  });

  // ---------- Taksitler (elle) ----------
  const itemInput = (body, plan = null) => {
    const dueDate = dateOf(body.dueDate, "Vade");
    if (period && plan?.registeredOn) period.dueDate(dueDate, { from: plan.registeredOn, label: "Taksit Vadesi" });
    return { dueDate, amount: amountOf(body.amount, "Taksit tutarı"), note: limited(body.note, 200, "Açıklama") };
  };
  const itemOf = (planId, itemId) => {
    const item = store.get("SELECT id, seq, due_date AS dueDate, amount, note FROM plan_items WHERE plan_id = ? AND id = ?", planId, limited(itemId, 120, "Taksit"));
    // 2.5.0 BS-3 (g): ileti cari / stok / tahsilat düzeltmesiyle aynı üslupta (silinmiş olabileceği söylenir).
    if (!item) throw new HttpError(404, "Taksit bulunamadı. Başka biri silmiş olabilir.");
    return item;
  };
  router.post("/api/workspace/plans/:id/items", async ({ req, res, params }) => {
    const user = auth.requirePermission(req, "plans.manage");
    const plan = planRow(params.id);
    const input = itemInput(await readJson(req), plan);
    if (!(input.amount > 0)) throw new HttpError(400, "Taksit tutarı sıfırdan büyük olmalı.");
    const count = store.get("SELECT COUNT(*) AS n FROM plan_items WHERE plan_id = ?", plan.id).n;
    if (count >= MAX_ITEMS) throw new HttpError(400, `Bir kartta en fazla ${MAX_ITEMS} taksit olabilir.`);
    const id = newId("item");
    store.tx(() => {
      assertPlanLive(plan.id);
      const seq = (store.get("SELECT COALESCE(MAX(seq), 0) AS s FROM plan_items WHERE plan_id = ?", plan.id)?.s || 0) + 1;
      const stamp = now();
      store.run("INSERT INTO plan_items (id, plan_id, seq, due_date, amount, note, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)", id, plan.id, seq, input.dueDate, input.amount, input.note, stamp, stamp);
      audit(user, "plan.item.created", id, { planId: plan.id, ...input });
    });
    changed(user, { planId: plan.id });
    ok(res, writeView(plan.id, user));
  });
  // 2.5.0 BİRLEŞİK TUR 3 (YAN-B; iyimser kilit, lib/row-version.mjs): taksit düzeltme formu açıldığı andaki taksitin sürümünü (updatedAt) gönderir; taksit o andan sonra
  // değiştiyse 409 plan-item-stale. Önceden tam form öbür kişinin düzeltmesini sessizce geri yazıyordu (B taksiti 500 → 300 yaptı, yalnız vadeyi değiştiren A'nın formu
  // 500'ü yazdı). Gövdede updatedAt yoksa (eski istemci) denetim yok.
  const ITEM_STALE = { code: "plan-item-stale", message: "Bu taksit siz açtıktan sonra başka biri tarafından değiştirildi; düzeltmeniz kaydedilmedi. Kartı yenileyip yeniden deneyin." };
  router.put("/api/workspace/plans/:id/items/:itemId", async ({ req, res, params }) => {
    const user = auth.requirePermission(req, "plans.manage");
    const plan = planRow(params.id);
    const opened = itemOf(plan.id, params.itemId);
    const body = await readJson(req);
    // Erken doğrulama (alan iletileri); karar aşağıda işlemin İÇİNDE güncel taksitle yinelenir.
    const early = itemInput({ ...opened, ...body }, plan);
    if (!(early.amount > 0)) throw new HttpError(400, "Taksit tutarı sıfırdan büyük olmalı.");
    const wrote = store.tx(() => {
      const live = planRow(plan.id); // assertPlanLive: gövde beklenirken kart silindiyse 404
      // 2.5.0 BS-3 (g): gövde beklenirken TAKSİT silinirse 404 (kart denetimiyle aynı desen; önceden UPDATE 0 satır, 200 ve "taksit düzeltildi" geçmişi).
      // BİRLEŞİK TUR 3: taksit işlemin içinde GÜNCEL hâliyle okunur; sürüm denetimi, gövdede olmayan alanlar ve Değişiklik Geçmişi'nin "önceki"si ondan.
      const previous = itemOf(plan.id, opened.id);
      const input = itemInput({ ...previous, ...body }, live);
      if (!(input.amount > 0)) throw new HttpError(400, "Taksit tutarı sıfırdan büyük olmalı.");
      // 2.5.0 BİRLEŞİK TUR 4 (tur 3 dar kontrolü ORTA-1; Kasa açılışındaki desen): "değişiklik yok" kısa yolu burada — işlemin İÇİNDE, GÜNCEL taksitle, sürüm
      // denetiminden ÖNCE. Vade, tutar ve açıklama güncel taksitle aynıysa hiçbir şey yazılmaz (200 + güncel kart): yanıtı kopan kendi düzeltmesinin yeniden
      // gönderimi 409 "düzeltmeniz kaydedilmedi" almaz (kaydedilmişti); öbür kişi aynı değeri girmişse de 409 yok. Farklı içerikte sürüm denetimi aynen.
      if (sameFields(previous, input, { texts: ["dueDate", "note"], numbers: ["amount"] })) return false;
      assertRowVersion(body, rowVersion(store, "plan_items", previous.id), ITEM_STALE);
      store.run("UPDATE plan_items SET due_date = ?, amount = ?, note = ?, updated_at = ? WHERE id = ?", input.dueDate, input.amount, input.note, now(), previous.id);
      audit(user, "plan.item.updated", previous.id, { planId: plan.id, previous, ...input });
      return true;
    });
    if (wrote) changed(user, { planId: plan.id });
    ok(res, writeView(plan.id, user));
  });
  const otherItems = (planId, itemId) => store.all("SELECT id, amount FROM plan_items WHERE plan_id = ? AND id <> ? ORDER BY id", planId, itemId).map(item => `${item.id}=${roundMoney(item.amount)}`).join(";");
  router.delete("/api/workspace/plans/:id/items/:itemId", async ({ req, res, params }) => {
    const user = auth.requirePermission(req, "plans.manage");
    const plan = planRow(params.id);
    const previous = itemOf(plan.id, params.itemId);
    store.tx(() => {
      // 2.5.8 (S-258-34 = A): taksit, ona bağlı tahsilatların kimlikleriyle Silinenler'de durur.
      const { __rowid: rowid, ...row } = store.get("SELECT rowid AS __rowid, * FROM plan_items WHERE id = ?", previous.id);
      const no = planItemNumbers(store, [plan.id]).get(previous.id);
      const entries = store.all("SELECT id FROM plan_entries WHERE item_id = ?", previous.id).map(entry => entry.id);
      trash?.add({
        kind: "plan-item",
        ref: previous.id,
        title: plan.name,
        detail: `${no ? `${itemText(no)} · ` : ""}${tl(previous.amount)} · vade ${previous.dueDate.split("-").reverse().join(".")}`,
        payload: { row, rowid, entries, total: plan.total, sum: roundMoney(store.get("SELECT SUM(amount) AS sum FROM plan_items WHERE plan_id = ?", plan.id).sum), others: otherItems(plan.id, previous.id), trace: store.get("SELECT COALESCE(MAX(rowid), 0) AS seq FROM audit_events").seq },
        user,
      });
      store.run("UPDATE plan_entries SET item_id = NULL WHERE item_id = ?", previous.id);
      store.run("DELETE FROM plan_items WHERE id = ?", previous.id);
      audit(user, "plan.item.deleted", previous.id, { planId: plan.id, planName: plan.name, ...previous });
    });
    changed(user, { planId: plan.id });
    ok(res, writeView(plan.id, user));
  });

  /** Silinenler'den geri yükleme (2.5.8, S-258-34 = A): aynı vade, tutar ve açıklama; hâlâ bağsız duran tahsilatları yeniden bağlanır. */
  function restoreItem(user, item, { row, rowid, entries = [], total = 0, sum = 0, others = "", trace = 0, recutSince = "", trimmed = false }) {
    const plan = store.get("SELECT id, name, total, account_id AS accountId, deleted_at AS deletedAt FROM plans WHERE id = ?", row.plan_id);
    if (!plan) throw new HttpError(409, "Taksit geri yüklenmedi: taksit kartı artık yok.", { code: "plan-item-restore" });
    if (plan.deletedAt) throw new HttpError(409, `Taksit geri yüklenmedi: “${plan.name}” taksit kartı silinmiş. Önce kartı geri yükleyin.`, { code: "plan-item-restore" });
    // İadesi silinince ya da iptal edilince kart, silinen taksitle birlikte kendiliğinden eski taksitlerine büyümüş olabilir.
    if (store.get("SELECT 1 AS found FROM plan_items WHERE id = ?", row.id)) throw new HttpError(409, `Taksit geri yüklenmedi: “${plan.name}” kartında zaten duruyor (iade geri alınınca kartın taksitleri yeniden kuruldu).`, { code: "plan-item-restore" });
    if (trimmed) throw new HttpError(409, `Taksit geri yüklenmedi: silindikten sonra başka bir borç ya da fatura silindi ve “${plan.name}” ile carinin öbür taksit kartları o günkü duruma göre yeniden kuruldu. Gerekiyorsa kartın taksitlerini elle düzeltin.`, { code: "plan-item-restore" });
    // İadenin kestiği taksit silinmişken iade geri alındıysa kart öbür taksitlere büyümüştür: kesik taksit eklenirse vadelerin payı iade hiç yapılmamış karttan ayrılırdı.
    if (otherItems(plan.id, row.id) !== others && store.get("SELECT 1 AS found FROM audit_events WHERE rowid > ? AND type = 'plan.grown' AND entity_id = ? LIMIT 1", trace, plan.id))
      throw new HttpError(409, `Taksit geri yüklenmedi: silindikten sonra bir iade geri alındı ve “${plan.name}” kartının taksitleri yeniden kuruldu. Gerekiyorsa kartın taksitlerini elle düzeltin.`, { code: "plan-item-restore" });
    const left = store.get("SELECT COALESCE(SUM(amount), 0) AS amount, COUNT(*) AS n FROM plan_items WHERE plan_id = ?", plan.id);
    // Taksitleri kart tutarını zaten aşan (elle yazılmış) kart, tutarı değişmediyse silmeden önceki toplamına kadar döner.
    const room = roundMoney(plan.total) === roundMoney(total) ? Math.max(roundMoney(total), sum) : roundMoney(plan.total);
    if (roundMoney(left.amount + row.amount) > room + 0.004 || left.n >= MAX_ITEMS)
      throw new HttpError(409, `Taksit geri yüklenmedi: “${plan.name}” kartının taksitleri bu arada yeniden düzenlendi (taksitler ${tl(left.amount)}, kart ${tl(plan.total)}; ${tl(row.amount)} sığmıyor). Gerekiyorsa kartın taksitlerini elle düzeltin.`, { code: "plan-item-restore" });
    let bound = 0;
    let cards = [];
    store.tx(() => {
      const free = Number(rowid) > 0 && !store.get("SELECT 1 AS found FROM plan_items WHERE rowid = ?", rowid);
      const values = { ...(free ? { rowid: Number(rowid) } : {}), ...row };
      store.run(`INSERT INTO plan_items (${Object.keys(values).join(", ")}) VALUES (${Object.keys(values).map(() => "?").join(", ")})`, ...Object.values(values));
      for (const id of entries) bound += store.run("UPDATE plan_entries SET item_id = ? WHERE id = ? AND plan_id = ? AND item_id IS NULL", row.id, id, plan.id).changes;
      trash.markRestored(item.id, user);
      audit(user, "plan.item.restored", row.id, { planId: plan.id, planName: plan.name, dueDate: row.due_date, amount: row.amount });
      // Taksit Silinenler'deyken yazılmış iadeler, taksit hiç silinmemiş gibi yeniden paylaştırılır (ikiz ilkesi; S-258-68 ve S-258-77 = A'nın yolu).
      if (plan.accountId) cards = returnRecut()?.settleAfter(user, plan.accountId, recutSince && recutSince < item.deleted_at ? recutSince : item.deleted_at, `Taksit geri yüklendi: ${plan.name}`) || [];
    });
    for (const planId of new Set([plan.id, ...cards])) changed(user, { planId });
    const lost = entries.length - bound;
    return `Taksit “${plan.name}” kartına geri geldi.${lost ? ` Taksite bağlı ${lost} tahsilat bu arada silinmiş ya da başka taksite sayılmış; yeniden bağlanmadı.` : ""}`;
  }
  /** Boş taksit grubu: alt grupları ve silinmiş kartlarının grup bağıyla döner. */
  function restoreGroup(user, item, { group, children = [], plans: members = [] }) {
    const word = group.parent_id ? "alt grup" : "grup";
    if (group.parent_id && !groupOrNull(group.parent_id)) throw new HttpError(409, `“${group.name}” alt grubu geri yüklenmedi: bağlı olduğu grup silinmiş. Önce o grubu geri yükleyin.`, { code: "plan-group-restore" });
    if (store.get("SELECT 1 AS found FROM plan_groups WHERE name = ? COLLATE NOCASE AND COALESCE(parent_id, '') = ?", group.name, group.parent_id || "")) throw new HttpError(409, `“${group.name}” geri yüklenmedi: bu adda bir ${word} zaten var.`, { code: "plan-group-restore" });
    store.tx(() => {
      for (const row of [group, ...children]) store.run(`INSERT INTO plan_groups (${Object.keys(row).join(", ")}) VALUES (${Object.keys(row).map(() => "?").join(", ")})`, ...Object.values(row));
      for (const id of members) store.run(`UPDATE plans SET ${group.parent_id ? "subgroup_id" : "group_id"} = ? WHERE id = ? AND ${group.parent_id ? "subgroup_id IS NULL AND group_id = ?" : "group_id IS NULL"}`, group.id, id, ...(group.parent_id ? [group.parent_id] : []));
      trash.markRestored(item.id, user);
      audit(user, "plan.group.restored", group.id, { name: group.name, parentId: group.parent_id });
    });
    changed(user, { groups: true });
    return `“${group.name}” ${word === "grup" ? "grubu" : "alt grubu"} geri geldi.`;
  }

  // ---------- Hareketler: tahsilat ve ödeme/iade ----------
  const entryInput = (body, planId) => {
    const kind = text(body.kind) || "in";
    if (!["in", "out"].includes(kind)) throw new HttpError(400, "Hareket türü tahsilat ya da ödeme olmalı.");
    const amount = amountOf(body.amount);
    if (!(amount > 0)) throw new HttpError(400, "Tutar sıfırdan büyük olmalı.");
    const date = period ? period.movementDate(body) : dateOf(body.date, "Tarih", today());
    const note = limited(body.note, 300, "Açıklama");
    let itemId = text(body.itemId) || null;
    if (itemId && kind === "out") itemId = null;
    if (itemId && !store.get("SELECT 1 AS found FROM plan_items WHERE id = ? AND plan_id = ?", itemId, planId)) throw new HttpError(400, "Seçilen taksit bu kartta yok; kartı yenileyin.");
    return { kind, amount, date, note, itemId, method: methodInput(body.method) };
  };
  const entryOf = (planId, entryId) => {
    const entry = store.get("SELECT id, item_id AS itemId, kind, amount, date, note, method, receipt_no AS receiptNo, cheque_id AS chequeId, opening, event_id AS eventId, fin_ref AS finRef, created_by AS createdBy, created_at AS createdAt FROM plan_entries WHERE plan_id = ? AND id = ?", planId, limited(entryId, 120, "Hareket"));
    if (!entry) throw new HttpError(404, "Hareket bulunamadı. Başka biri silmiş olabilir.");
    return entry;
  };
  // 2.5.0 BİRLEŞİK TUR 1 (YB-1): hareket düzeltmesinde iyimser kilit (lib/row-version.mjs; gövdede updatedAt varsa).
  const ENTRY_STALE = { code: "plan-entry-stale", message: "Bu taksit hareketi siz açtıktan sonra başka biri tarafından değiştirildi; düzeltmeniz kaydedilmedi. Kartı yenileyip yeniden deneyin." };
  const requireEntryRight = (user, entry) => {
    if (entry.chequeId) throw new HttpError(409, "Bu tahsilat bir çek/senetten geldi; Çek/Senet'teki evraktan düzeltin (karşılıksız, geri al ya da sil).", { code: "cheque-linked", chequeId: entry.chequeId });
    if (entry.opening && !canUser(user, "plans.manage")) throw new HttpError(403, "Açılış (devir) kaydını yalnızca yönetici, uzman ve muhasebe değiştirebilir.");
    if (entry.createdBy !== user.id && !canUser(user, "plans.manage")) throw new HttpError(403, "Başkasının girdiği hareketi yalnızca yönetici, uzman ve muhasebe değiştirebilir.");
  };
  // Makbuz numarası: ofis genelinde artan sayaç (tahsilatlarda). Silinen makbuzun numarası yeniden verilmez.
  const nextReceipt = () => {
    const current = Number(store.setting("plans.receiptSeq", "0")) || 0;
    store.setSetting("plans.receiptSeq", String(current + 1));
    return current + 1;
  };

  // v2.0.13 (mutabakat testi bulgusu): kartın net tahsilatı (tahsilat − iade) eksiye düşemez. Tahsil edilenden fazla
  // iade, iadeden sonra tahsilatın silinmesi ya da küçültülmesi kartı "eksi ödenmiş" bırakıyor, kalan toplamdan büyük
  // görünüyordu (iadede kart kırpması toplamı eksiye düşürüyordu).
  const netPaid = (planId, exceptId = "") => roundMoney(store.all("SELECT id, kind, amount, created_at AS createdAt FROM plan_entries WHERE plan_id = ?", planId).filter(e => e.id !== exceptId && writtenBy(store, e.createdAt)).reduce((sum, e) => sum + (e.kind === "in" ? Number(e.amount) || 0 : -(Number(e.amount) || 0)), 0) - bouncedOf(planId));
  const assertNetPaid = (planId, change, exceptId = "", user = null) => {
    const after = roundMoney(netPaid(planId, exceptId) + change);
    if (after < -0.005 && user && !seesPlans(user)) throw new HttpError(400, "İade ya da düzeltme sonrası kartta tahsil edilen tutar eksiye düşer. İade tahsil edilenden fazla olamaz.", { code: "refund-exceeds" });
    if (after < -0.005) throw new HttpError(400, `Bu kartta tahsil edilen net tutar ${tl(roundMoney(after - change))}; iade ya da düzeltme sonrası ${tl(after)} olur. İade tahsil edilenden fazla olamaz.`, { code: "refund-exceeds" });
  };
  // 2.3.0 İz 3.1 — K8 hedef kuralı (plan §3.10/3, Özet K8): yeni tahsilat (create), Silinenler'den geri yükleme (restore) ve tutarı BÜYÜYEN
  // düzeltme (update) kartın kalanını bank.post adım 2'de (prepare: istek kimliğinden SONRA, Benzer İşlem'den ÖNCE, aynı BEGIN IMMEDIATE
  // içinde) yeniden okur: kalan 0 → 409 plan-paid; tutar kalanı aşıyor → 409 plan-overpay; seçilen taksit ödenmiş → 409 installment-paid.
  // "Fazlasını Avans Yaz" (overpay:true) yalnız plans.manage sahibine açık (yetkisizde 403 plan-overpay-permission): fazlası kartta "extra"
  // (lib/plans.mjs allocate), caride alacak olur. Taksite Aktar (op 'move', routes/plan-transfer.mjs) yeni para değildir; bugünkü kuralla
  // (payments-exceed uyarısıyla izinli) kalır. Mevcut veride bulunan fazla tahsilat okunur ve gösterilir, değiştirilmez. Karşılaştırma kuruş
  // tamsayısıyla (toMinor): kalan 0,01 iken 0,02 aşar, 0,01 geçer. 2.2.0'a kadar kural yoktu (davranış 2.0.26 gibi): kalan 0 olan karta da,
  // kalanı aşan tutar da yazılıyordu.
  const AVANS = "Fazlasını Avans Yaz";
  const K8_WHAT = { create: "yeni tahsilat yazılmaz", restore: "silinen tahsilat geri yüklenmez", update: "tahsilat tutarı büyütülmez" };
  // avans: "Fazlasını Avans Yaz" seçeneği olan yollarda ipucu metne girer; çek/senet yolunda (routes/cheques.mjs) seçenek yok → ipucu yok.
  // 2.5.3 G1 — madde 5 (B 262, BM-UD4586E-B2): K8 sınırının kalanı TEK yerde — assertRoom (ret / kabul) ve cari kartının Tahsilat seçicisi (routes/accounts.mjs collectLeft) aynı
  // hesabı okur. Hesap AYNEN (önceki assertRoom gövdesi): kartın kendi kalanı tutulan iade payıyla (heldLedger), içine aldığı faturaya kilit varken iadesi yazılmış Mevcut Borç kartında
  // görünen Kalan daha küçükse o (coverKeptLeft — yalnız yeni tahsilat / geri yükleme).
  function roomOf(planId, row = null, { exceptId = "", op = "create" } = {}) {
    const plan = row || store.get("SELECT total, status, account_id AS accountId FROM plans WHERE id = ? AND deleted_at IS NULL", planId);
    if (!plan) return null;
    // 2.5.2 ud4586e (K8 — BM-UD4586E-K8): kilitli hâlde kuralına giren iadenin kartta tutulan payı kartın KENDİ kalanından düşer (toplam − tutulan pay − net kart tahsilatı).
    const held = invoices()?.ownCardHeld?.(planId) || null;
    const entries = held ? entriesOf(planId) : null;
    // 2.5.8 (ET-06): iade geçen yıldaysa o gün kartta kalan, geçen yılın kendi tahsilatlarıyla okunur (kartın açılış satırı 31.12 günlüdür).
    const own = held ? heldLedger({ total: plan.total, status: plan.status }, itemsOf(planId), withPastEntries(planId, plan.accountId, entries, { tolerant: true }), entries.filter(entry => entry.id !== exceptId), held) : null;
    let left = roundMoney(Math.max(0, (Number(plan.total) || 0) - (own ? own.cut : 0) - Math.max(0, netPaid(planId, exceptId))));
    // 2.5.3 P1b — KS41-2 = B / KS42-1 = A / KS42-2 = A (KULLANICI KARARLARI 12.12.2026 07:57 / 10:43 UTC): içine aldığı faturaya kilit VARKEN yazılmış iadesi olan (kilit hâlâ kapsıyor) Mevcut
    // Borç kartında sınır kartın GÖRÜNEN Kalan'ı (iadenin ve kart seçilmeden alınan paranın kapattığı düşülmüş); aşan seçeneksiz RET, 'Fazlasını Avans Yaz'da fazla = tutar − görünen Kalan
    // (avans — tek kuyruk). Var olan tahsilatın düzeltmesi (update) bugünkü kuralla. Sınıf dışında davranış AYNEN.
    const kept = op !== "update" ? invoices()?.coverKeptLeft?.(planId) || null : null;
    // S-258-7 = A: indirim kartın kendi kalanından düşer; form ve sınır indirimli kalanı okur. Bölünmemiş tutardaki indirimin taksit payı yoktur, indirimin tamamı düşer (S-258-101).
    const discounts = discountRows(planId);
    if (discounts) left = roundMoney(Math.max(0, left - Math.max(liveDiscount(planId, plan.accountId), [...discounts.values()].reduce((sum, row) => sum + discountOf(row), 0))));
    const shownRule = kept !== null && toMinor(kept.left) < toMinor(left);
    if (shownRule) left = kept.left;
    return { own, kept, shownRule, left, discounts };
  }
  function assertRoom(user, planId, amount, { itemId = null, overpay = false, exceptId = "", op = "create", avans = true } = {}) {
    const row = store.get("SELECT total, status, account_id AS accountId FROM plans WHERE id = ? AND deleted_at IS NULL", planId);
    if (!row) return;
    let split = null;
    // 2.5.3 P1b — KS41-5 = A (KULLANICI 12.12.2026 07:57 UTC, AYNEN: "hepsinde önerin" — "kapalı karta Taksit Tahsilatı girilemez; düzenlenmiş kartta sınır düzenlenmiş tutar") + KS42-3 = A
    // (Yeniden Aç görmüş kart açık sayılır, normal sınırla): Kartı Kapat görmüş (durumu Kapalı) karta YENİ tahsilat yazılmaz — yeni tahsilat ve Silinenler'den geri yükleme (para karta yeniden
    // girer); "Fazlasını Avans Yaz" da bu kuralı aşmaz. Düzenle ile yeniden kurulmuş kartın sınırı aşağıda (kartın güncel tutarı).
    // 2.5.3 P1f — B4 (S-P1-FREN = A — KULLANICI 21.12.2026 08:58 UTC, AYNEN: "önerini uygula ANCAK düzeltmeleri ana oturumda sen yap, ajana verme"; iş listesi D BM-253-SORU-P1FREN: "Kartı Kapat'la
    // kapanmış kartta var olan tahsilat büyütülemez"): tutarı BÜYÜYEN düzeltme de (op 'update' — çağıran yalnız büyümede çağırır) aynı ret; küçültme, silme, tutarı değişmeyen düzeltme serbest
    // (dar kontrol dk-p1 B4: kapalı kartta 300'lük tahsilat 500'e büyütülebiliyordu — kapalı karta para giriyordu).
    if (row.status === "closed") {
      const what = K8_WHAT[op] || K8_WHAT.create;
      throw new HttpError(409, `Bu taksit kartı kapatıldı (Kartı Kapat); kapalı karta tahsilat girilmez, ${what}. Parayı cari kartından (taksit kartı seçmeden) tahsilat olarak yazın ya da kartı önce Yeniden Aç ile açın.`, { code: "plan-closed", planId, amount });
    }
    // 2.5.2 ud4586e (K8 — BM-UD4586E-K8; dar kontrol dk-ud4586d DÜŞÜK, KULLANICI KARARIYLA bu turda — S-UD4586-4 = A): kilitli hâlde kuralına giren iadenin kartta tutulan payı kartın KENDİ
    // kalanından düşer (2.5.1'deki "kartın kendi kalanı": toplam − tutulan pay − net kart tahsilatı); taksit seçiminde pay en eski açık taksiti kapatmış sayılır (heldLedger). Ret kodları /
    // iletileri aynen. Pay yoksa (işaretli iadesi olmayan kart — tek sorgu; kilit yok) bugünkü hesap.
    const { own, kept, shownRule, left, discounts } = roomOf(planId, row, { exceptId, op });
    const leftMinor = toMinor(left);
    const amountMinor = toMinor(roundMoney(Number(amount) || 0));
    const rule = leftMinor <= 0 ? "plan-paid" : amountMinor > leftMinor ? "plan-overpay" : "";
    if (rule) {
      const manage = canUser(user, "plans.manage");
      const excess = roundMoney(Math.max(0, amount - left));
      const what = K8_WHAT[op] || K8_WHAT.create;
      if (!seesPlans(user) && !(overpay && manage)) throw new HttpError(overpay ? 403 : 409, `Tutar taksit kartının kalanını aşıyor; ${what}. Parayı cari kartından tahsilat olarak yazın.`, { code: overpay ? "plan-overpay-permission" : rule, planId, amount });
      if (overpay) {
        if (!manage) throw new HttpError(403, `Kartın kalanını aşan tahsilatı (avans) yalnızca yönetici, uzman ve muhasebe yazabilir; yöneticinize başvurun. Kalan ${tl(left)}, girilen ${tl(amount)}.`, { code: "plan-overpay-permission", permission: "plans.manage", planId, remaining: left, amount, excess });
        // 2.5.3 P1c — KS42-2 = A / KS43-2 = A: sınıftaki kartta bölünme yazıldığı anda — karta bağlanan görünen Kalan (çağıran hareketle birlikte iade belgesine yazar: invoices.keepSplit).
        if (shownRule && op === "create") split = { returnId: kept.returnId, bound: left };
      } else {
        const hint = !avans ? "" : manage ? ` Gerçekten bu karta avans yazılacaksa "${AVANS}" ile kaydedin.` : " Bu karta avans yazılacaksa yöneticinize başvurun.";
        if (shownRule) throw new HttpError(409, `Tutar kartın Kalan'ını aşıyor: kartın görünen Kalan'ı ${tl(left)} (kilitli dönemdeki faturaya yazılan iade ve kart seçilmeden alınan tahsilatlar kartın taksitlerini kapattı), girilen ${tl(amount)}, fazlası ${tl(excess)}; ${what}. Kalan kadar yazın; fazlasını cari tahsilatına (avans) yazın.${hint}`, { code: rule, planId, remaining: left, amount, excess });
        if (rule === "plan-paid") throw new HttpError(409, `Bu kart ödendi (kalan ${tl(0)}); ${what}. Fazla alınan parayı sonraki karta ya da cari tahsilatına (avans) yazın.${hint}`, { code: "plan-paid", planId, remaining: 0, amount, excess });
        // Birleşik tur 8 (dar kontrol Ç5-B kapanış 2 DÜŞÜK-C): soru metni formun açıklamasındaki nitelemeyi taşır — sınır kartın KENDİ kalanıdır (S118 = B, kural değişmedi);
        // kart penceresi tek kuyruktan daha küçük Kalan gösterebilir (S129 = A).
        throw new HttpError(409, `Tutar kartın kalanını aşıyor: kartın kendi tahsilatlarına göre kalan ${tl(left)}, girilen ${tl(amount)}, fazlası ${tl(excess)}; ${what}. Kalan kadar yazın; fazlasını sonraki karta ya da cari tahsilatına (avans) yazın.${hint}`, { code: "plan-overpay", planId, remaining: left, amount, excess });
      }
    }
    if (itemId) {
      const all = entriesOf(planId);
      const history = withPastEntries(planId, row.accountId, all);
      const entries = history.filter(entry => entry.id !== exceptId);
      const rows = itemsOf(planId);
      const card = { total: row.total, status: row.status };
      const held = own && history !== all ? heldLedger(card, rows, history, entries, invoices()?.ownCardHeld?.(planId)) : own;
      const { items: open } = held ? held.ledger : allocate(card, rows, entries, { today: today() });
      const item = (discounts ? lessDiscount(open, new Map([...discounts].map(([id, row]) => [id, discountOf(row)]))) : open).find(candidate => candidate.id === itemId);
      const no = item ? itemNumbers(rows).get(item.id) : null;
      if (item && toMinor(item.remaining) <= 0) throw new HttpError(409, `Seçilen ${no}. taksit ödendi (kalan ${tl(0)}); tahsilatı açık bir taksite ya da "En Eski Açık Taksite (önerilen)" seçeneğiyle yazın.`, { code: "installment-paid", planId, itemId, seq: item.seq, no });
    }
    return split;
  }
  // v2.0.24 (mutabakat bulgusu): faturanın kendi kartında tahsilat eklenince/düzeltilince/silinince kartın kalanı faturanın
  // açığına eşitlenir (iade avansa taşmışken tahsilat silinirse kart, iadenin düşürdüğü kısmı da geri istiyordu).
  const syncInvoiceCard = (user, planId) => {
    const invoiceId = store.get("SELECT invoice_id AS id FROM plans WHERE id = ?", planId)?.id;
    if (invoiceId) invoices()?.syncOwnCard?.(user, invoiceId);
  };
  // v2.1.0 Aşama 8 (plan §3.7 #6): havale/EFT tahsilatı ve iadesi banka hesabına bağlanır (fin_ref), istek kimliği, Benzer İşlem, K7 (iadede ve
  // düzeltme/silmede hesaptan para çıkar), bankadan iade bank.move ister. K8 hedef kuralları (plan-paid / plan-overpay): 2.3.0, assertRoom (yukarıda).
  const banking = bankForm(bankModule);
  router.post("/api/workspace/plans/:id/entries", async ({ req, res, params }) => {
    const user = auth.requirePermission(req, "plans.collect");
    const plan = planRow(params.id);
    assertCloseOpen(plan.id, "Kartın tahsilatı ve iadesi değiştirilemez.");
    const body = await readJson(req);
    const input = store.tx(() => entryInput(body, plan.id));
    if (input.kind === "out" && !canUser(user, "plans.manage")) throw new HttpError(403, "Ödeme/iade girişi yönetici, uzman ve muhasebe yetkisidir.");
    // 2.2.0: kart yolu POS'tur (tahsilat POS satışı, iade POS İadesi; posId, taksit sayısı, provizyon işlem başlığına).
    const finRef = banking.ref({ method: input.method, value: body.bankAccountId, date: input.date, posId: body.posId, posRefundOf: body.posRefundOf });
    banking.requireOut(user, input.kind === "out", finRef);
    const k7 = banking.negative([finRef], input.date, banking.forced(body));
    const id = newId("entry");
    let split = null; // 2.5.3 P1c: sınıftaki kartta 'Fazlasını Avans Yaz'lı tahsilatın bölünmesi (assertRoom)
    // v2.1.0 (bank.post): tahsilat/iade, İşlem No'lu işlem başlığı ve işlem geçmişi tek işlemde.
    const created = bank.post({
      user,
      module: "plan",
      op: "create",
      requestId: banking.requestId(req, body),
      scope: "plan.entry.create",
      body: { ...body, planId: plan.id },
      similarOk: body.similarOk === true,
      // Hakem K4 (plan §3.3 sırası "1 istek kimliği → 2 prepare/hedef kuralları"): iadenin kart ve Kasa ön denetimleri istek kimliği bakışından
      // SONRA, işlemin içinde. Önceden önce çalışıyordu: kartın net tahsilatını ve Kasa'yı 0'a indiren iadenin yinelemesi 400 "iade tahsil
      // edilenden fazla" ya da 409 "Kasa eksiye düşer" alıyordu.
      prepare: () => {
        assertPlanLive(plan.id);
        // K8 (2.3.0): tahsilatta kartın kalanı işlemin içinde yeniden okunur (plan-paid / plan-overpay / installment-paid; Benzer İşlem'den önce).
        if (input.kind === "in") {
          split = assertRoom(user, plan.id, input.amount, { itemId: input.itemId, overpay: body.overpay === true, op: "create" });
          return;
        }
        assertNetPaid(plan.id, -input.amount, "", user);
        cash?.guardOut?.(input.amount, input.date, body.cashForce === true, input.method);
      },
      write: () => {
        k7.capture();
        const receiptNo = input.kind === "in" ? nextReceipt() : null;
        store.run("INSERT INTO plan_entries (id, plan_id, item_id, kind, amount, date, note, receipt_no, method, fin_ref, event_id, created_by, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)", id, plan.id, input.itemId, input.kind, input.amount, input.date, input.note, receiptNo, input.method, finRef, bank.eventFor("plan_entries", { ...input, cheque_id: "", opening: 0, fin_ref: finRef, pos: finRef ? posMetaOf(body) : null }), user.id, now());
        audit(user, input.kind === "in" ? "plan.collected" : "plan.refunded", id, { planId: plan.id, planName: plan.name, ...input, finRef, receiptNo });
        if (split) invoices()?.keepSplit?.(split.returnId, id, split.bound);
        syncInvoiceCard(user, plan.id);
        return { id };
      },
      guard: k7.guard,
    });
    k7.prime(created);
    if (!created?.replayed) {
      changed(user, { planId: plan.id });
      changed(user, { kind: "cash" });
      touchedCase(user, plan);
    }
    ok(res, { ...writeView(plan.id, user), entryId: created?.replayed ? created.refId : id, ...(created?.replayed ? { replayed: true } : {}) });
  });
  router.put("/api/workspace/plans/:id/entries/:entryId", async ({ req, res, params }) => {
    const user = auth.requirePermission(req, "plans.collect");
    const plan = planRow(params.id);
    // Gövde okunmadan önceki denetimler yalnız erken yanıt içindir (yok / yetkisiz / kilitli dönem); karar aşağıda işlemin İÇİNDE güncel satırla yinelenir.
    const opened = entryOf(plan.id, params.entryId);
    requireEntryRight(user, opened);
    // 2.5.2 D4a tur 1 — devir satırı koruması (lib/devir/kurallar.mjs; tasarım §4.4 madde 3): devrin yazdığı açılış satırı normal ekrandan değişmez.
    assertNotDevirRow({ devirRun: devirRunOf(store, "plan_entries", opened.id) }, { what: "Bu taksit hareketi", date: opened.date });
    period?.assertOpen(opened.date, "Bu taksit hareketi");
    assertCloseOpen(plan.id, "Kartın tahsilatı ve iadesi değiştirilemez.");
    const body = await readJson(req);
    // 2.5.0 BİRLEŞİK TUR 1 (YB-1; routes/accounts.mjs PUT entries ile aynı): kartın net tahsilatı, K8 kalanı, Kasa ve banka (K7) denetimleri, gövdeyle
    // birleştirme ve Değişiklik Geçmişi'nin "önceki"si yazım işleminin İÇİNDE yeniden okunan güncel hareketten (önceden isteğin başındaki okuma gövde beklenirken
    // eskiyordu: arada başka kullanıcı aynı hareketi düzeltirse Kasa "Engelle" atlanıyor, küçülen tahsilat "büyümüyor" sayılıp K8 sorusu atlanıyordu). Gövdede
    // updatedAt varsa iyimser kilit: hareket form açıldıktan sonra değiştiyse 409.
    const current = []; // bank.post'un "prev"i: prepare güncel satırı koyar (adım 3 ondan sonra okur)
    let step = null;
    const result = bank.post({
      user,
      module: "plan",
      op: "update",
      prev: current,
      requestId: banking.requestId(req, body),
      scope: "plan.entry.update",
      body: { ...body, entryId: opened.id },
      // K8 (2.3.0, plan §3.10/3 update): yalnız tutarı BÜYÜYEN tahsilat düzeltmesinde kartın kalanı (bu satır hariç) işlemin içinde yeniden okunur.
      prepare: () => {
        assertPlanLive(plan.id);
        // 2.5.0 BS-3 (f): gövde beklenirken TAHSİLAT silinirse 404 (kart denetimiyle aynı desen; önceden UPDATE 0 satır, 200 ve "düzeltildi" geçmişi).
        const previous = entryOf(plan.id, opened.id);
        assertRowVersion(body, rowVersion(store, "plan_entries", previous.id), ENTRY_STALE);
        requireEntryRight(user, previous);
        period?.assertOpen(previous.date, "Bu taksit hareketi");
        assertCloseOpen(plan.id, "Kartın tahsilatı ve iadesi değiştirilemez.");
        const input = entryInput({ ...previous, ...body, kind: previous.kind }, plan.id);
        assertNetPaid(plan.id, previous.kind === "in" ? input.amount : -input.amount, previous.id, user);
        cash?.guardChange?.(previous, input, body.cashForce === true);
        // Açılış (devir) satırı para satırı değildir: hesaba bağlanmaz.
        const moved = (previous.method || "cash") !== input.method || Math.abs(Number(previous.amount) - input.amount) > 0.004 || previous.date !== input.date;
        const finRef = previous.opening ? "" : banking.ref({ method: input.method, value: body.bankAccountId, date: input.date, previous: { method: previous.method || "cash", finRef: previous.finRef }, changed: moved, posId: body.posId, posRefundOf: body.posRefundOf });
        if (finRef !== (previous.finRef || "")) banking.requireOut(user, previous.kind === "out", finRef);
        const k7 = banking.negative([previous.finRef, finRef], previous.date < input.date ? previous.date : input.date, banking.forced(body));
        current.push(previous);
        step = { previous, input, finRef, k7 };
        if (previous.kind === "in" && !previous.opening && toMinor(input.amount) > toMinor(Number(previous.amount) || 0)) assertRoom(user, plan.id, input.amount, { overpay: body.overpay === true, exceptId: previous.id, op: "update" });
      },
      write: () => {
        const { previous, input, finRef, k7 } = step;
        k7.capture();
        // 2.5.1 M2 tur 5 — SK-64 = A (28.11 06:13 UTC — KULLANICI KARARIYLA ÖNERİ UYGULANDI, 20:26 yetkisi; AYNEN: "Değersiz Alacak satırı olan caride Ödeme satırının silinmesi … cariyi eksiye
        // götürüyorsa … reddedilsin … Öneri A: Değersiz'li caride eksiye götüren her kayıt değişikliği tek kural."): kartın ödeme / iade hareketinin (out) tutarı düşürülünce cari kartındaki Ödeme
        // satırıyla aynı denetim. Tahsilat (in) düzeltmesi DENETLENMEZ (BM-M2T4-3: tahsilat artışı avans — kabul).
        const writeOffGuard = previous.kind === "out" && plan.accountId ? writeOffBalanceGuard(store, plan.accountId, { action: "plan-entry-edit" }) : null;
        // Açılış (opening) satırı para satırı değildir: olay almaz; eski (olaysız) tahsilat düzeltilince olay alır.
        const eventId = bank.eventFor("plan_entries", { kind: previous.kind, date: input.date, method: input.method, opening: previous.opening ? 1 : 0, cheque_id: previous.chequeId || "", fin_ref: finRef, event_id: previous.eventId, pos: finRef ? posMetaOf(body) : null });
        store.run("UPDATE plan_entries SET item_id = ?, amount = ?, date = ?, note = ?, method = ?, fin_ref = ?, event_id = ?, updated_by = ?, updated_at = ? WHERE id = ?", input.itemId, input.amount, input.date, input.note, input.method, finRef, eventId, user.id, now(), previous.id);
        audit(user, "plan.entry.updated", previous.id, { planId: plan.id, previous, ...input, finRef });
        syncInvoiceCard(user, plan.id);
        if (input.itemId !== previous.itemId || input.date !== previous.date || roundMoney(input.amount) !== roundMoney(previous.amount)) step.cards = returnRecut()?.settleAfter(user, plan.accountId, previous.createdAt, "Taksit tahsilatı düzeltildi");
        writeOffGuard?.check();
        return { id: previous.id };
      },
      guard: (outcome, ctx) => step?.k7.guard?.(outcome, ctx),
    });
    step?.k7.prime(result);
    for (const planId of new Set([plan.id, ...(step?.cards || [])])) changed(user, { planId });
    changed(user, { kind: "cash" });
    touchedCase(user, plan);
    ok(res, writeView(plan.id, user));
  });
  router.delete("/api/workspace/plans/:id/entries/:entryId", async ({ req, res, params, url }) => {
    const user = auth.requirePermission(req, "plans.collect");
    const plan = planRow(params.id);
    const previous = entryOf(plan.id, params.entryId);
    requireEntryRight(user, previous);
    // 2.5.2 D4a tur 1 — devir satırı koruması (lib/devir/kurallar.mjs; tasarım §4.4 madde 3): devrin yazdığı açılış satırı normal ekrandan değişmez.
    assertNotDevirRow({ devirRun: devirRunOf(store, "plan_entries", previous.id) }, { what: "Bu taksit hareketi", date: previous.date });
    period?.assertOpen(previous.date, "Bu taksit hareketi");
    assertCloseOpen(plan.id, "Kartın tahsilatı ve iadesi değiştirilemez.");
    if (previous.kind === "in") assertNetPaid(plan.id, 0, previous.id, user);
    if (!previous.opening && !previous.chequeId) cash?.guardChange?.(previous, null, url.searchParams.get("cashForce") === "1", previous.kind === "in" ? "Bu taksit tahsilatı silinince" : "Bu taksit iadesi silinince");
    const k7 = banking.negative([previous.finRef], previous.date, banking.forced(null, url));
    let cards = [];
    const result = bank.post({
      user,
      module: "plan",
      op: "delete",
      prev: previous,
      guard: k7.guard,
      write: () => {
        k7.capture();
        // 2.5.1 M2 tur 5 — SK-64 = A (AYNEN yukarıda, PUT): kartın ödeme / iade hareketinin SİLİNMESİ cariyi eksiye götürüyorsa ret.
        const writeOffGuard = previous.kind === "out" && plan.accountId ? writeOffBalanceGuard(store, plan.accountId, { action: "plan-entry-delete" }) : null;
        store.run("DELETE FROM plan_entries WHERE id = ?", previous.id);
        trash?.add({ kind: "plan-entry", ref: previous.id, title: plan.name, detail: previous.note || (previous.opening ? "Açılış (devir)" : previous.kind === "in" ? "Taksit Tahsilatı" : "Taksit Ödemesi / İadesi"), payload: { ...previous, opening: previous.opening ? 1 : 0, planId: plan.id, planName: plan.name }, user });
        audit(user, "plan.entry.deleted", previous.id, { planId: plan.id, planName: plan.name, ...previous });
        syncInvoiceCard(user, plan.id);
        cards = returnRecut()?.settleAfter(user, plan.accountId, previous.createdAt, "Taksit tahsilatı silindi") || [];
        writeOffGuard?.check();
        return { id: previous.id };
      },
    });
    k7.prime(result);
    for (const planId of new Set([plan.id, ...cards])) changed(user, { planId });
    changed(user, { kind: "cash" });
    touchedCase(user, plan);
    ok(res, writeView(plan.id, user));
  });

  // ---------- PDF: ekstre ve makbuz ----------
  const office = () => store.setting("office.name", "");
  // 2.4.5 madde 6c: rapor / ekstre PDF başlığı Tabela Adı ayarından (boşsa bugünkü unvan); makbuz ve belge unvanı değişmez.
  const header = createReportHeader({ store });
  router.get("/api/workspace/plans/:id/ekstre.pdf", async ({ req, res, params, url }) => {
    const user = auth.requirePermission(req, "plans.view");
    // S129 = A: ekstre kart penceresiyle AYNI sayıları basar (gösterge, satırın Ödenen / Kalan / Durum'u — kuyruk görünümü; önce kartın kendi hesabıydı: ekran ≠ PDF).
    const plan = detailView(params.id, user);
    const pdf = planStatementPdf(plan, { ...header.pdf(), userName: user.display_name || user.username || "", now: clock() });
    audit(user, "plan.statement.exported", plan.id, { name: plan.name });
    sendBuffer(res, pdf, { type: "application/pdf", name: `Taksit-ekstresi ${plan.name}.pdf`, inline: url.searchParams.get("download") !== "1" });
  });
  router.get("/api/workspace/plans/:id/entries/:entryId/makbuz.pdf", async ({ req, res, params, url }) => {
    const user = auth.requirePermission(req, "plans.view");
    // S129 = A: makbuzdaki Tahsil edilen / Kalan borç kart penceresiyle aynı (kuyruk görünümü).
    const plan = detailView(params.id, user);
    const entry = plan.entries.find(item => item.id === params.entryId);
    if (!entry) throw new HttpError(404, "Hareket bulunamadı.");
    // Açılış (devir) kaydı programda alınmış bir tahsilat değildir; makbuzu kesilmez (v2.0.8).
    if (entry.opening) throw new HttpError(409, "Açılış (devir) kaydının makbuzu olmaz: bu tutar programa girmeden önce ödenmişti.");
    const pdf = receiptPdf(plan, entry, { officeName: office(), userName: user.display_name || user.username || "", now: clock() });
    sendBuffer(res, pdf, { type: "application/pdf", name: `Makbuz ${entry.receiptNo ? `No ${entry.receiptNo} ` : ""}${plan.name} ${dayText(entry.date)}.pdf`, inline: url.searchParams.get("download") !== "1" });
  });

  // ---------- Excel'den ilk yükleme ----------
  // Tarayıcı dosyayı okur (hof-excel-worker.js) ve seçilen sayfanın hücre matrisini gönderir. Başlıklar rollerle
  // eşlenir (istemci düzeltebilir); her satır bir kart olur, grup/alt grup adları tanımlanır, taksitler dağıtılır.
  // Aynı ad + grup ile açık bir kart varsa satır atlanır (yeniden yükleme çift kart açmaz).
  // v2.0.8: sayfadaki ay kolonları ("Eylül", "Ekim taksiti"…) ya da sıralı taksit kolonları ("1. Taksit Tarihi/Tutarı")
  // gerçek vade ve tutarlarıyla okunur (tablodan aktarma ile aynı motor, insight/schedules.mjs); Ödenen / Kalan kolonu
  // açılış (devir) olur; kartlar açık tablodaki aynı kişinin kaydına bağlanır.
  const SHEET_KEY = "excel";
  const matrixRows = (matrix, headerAt, headers) =>
    matrix.slice(headerAt + 1, headerAt + 1 + MAX_IMPORT).map((row, index) => {
      const object = { __sheet: SHEET_KEY, __hofSheet: SHEET_KEY, __hofKey: `excel-${index}`, __row: index };
      if (!Array.isArray(row)) return object;
      headers.forEach((header, column) => {
        if (header) object[header] = row[column] ?? "";
      });
      return object;
    });
  const scheduleShape = (matrix, headerAt, headers, { dueDay = 1, firstDue = "" } = {}) => {
    const objects = matrixRows(matrix, headerAt, headers);
    const { tabs, records } = extractSchedules({ rows: objects, tabs: [SHEET_KEY], now: clock(), dueDay, defaultFirstDue: firstDue });
    const tab = tabs[0] || null;
    // Toplam + taksit sayısı biçimi Excel yüklemesinde kullanıcının eşlemesiyle kurulur (aşağıdaki yol); motor yalnız
    // ay ve sıralı taksit kolonları için kullanılır.
    if (!tab || tab.shape === "summary") return { shape: null, records: new Map() };
    return { shape: tab.shape, shapeText: tab.shapeText, monthMode: tab.monthMode, columns: tab.columns, records: new Map(records.map(record => [record.key, record])) };
  };
  router.post("/api/workspace/plans/import/preview", async ({ req, res }) => {
    auth.requirePermission(req, "plans.manage");
    const body = await readJson(req, { limit: 20_000_000 });
    const matrix = matrixText(body.matrix); // 31e: sayı hücresi Türkçe ondalık metin (money.mjs cellText)
    const headerAt = matrix.findIndex(row => Array.isArray(row) && row.filter(cell => String(cell ?? "").trim()).length >= 2);
    if (headerAt < 0) throw new HttpError(400, "Sayfada başlık satırı bulunamadı.");
    const headers = matrix[headerAt].map(cell => String(cell ?? "").trim());
    const roles = mapHeaders(headers);
    const schedule = scheduleShape(matrix, headerAt, headers);
    // Ay / taksit kolonları taksit olarak okunuyorsa "ilk vade", "taksit sayısı", "taksit tutarı" rolleri kullanılmaz;
    // o kolonlar eşlemede "Kullanma" gösterilir (yanlışlıkla ilk vade sanılan "1. Taksit Tarihi" gibi).
    if (schedule.shape) {
      const scheduled = new Set(schedule.columns);
      for (const [index, role] of Object.entries(roles)) if (scheduled.has(headers[Number(index)]) || ["firstDue", "count", "installment"].includes(role)) delete roles[index];
    }
    const hasTable = dataset?.hasData ? dataset.hasData() : false;
    ok(res, { headerAt, headers, roles, rows: matrix.length - headerAt - 1, schedule: schedule.shape ? { shape: schedule.shape, shapeText: schedule.shapeText, monthMode: schedule.monthMode, columns: schedule.columns, count: schedule.records.size } : null, hasTable });
  });
  // Açık tablodaki kayıtlar: ad (ve telefon) ile kesin eşleşen tek kayıt varsa kart ona bağlanır (kişi bir kez girilir).
  async function recordIndex() {
    if (!dataset?.view) return null;
    let view;
    try {
      view = await dataset.view();
    } catch {
      return null;
    }
    const rows = (view.rows || []).filter(row => row?.__hofKey && !String(row.__hofKey).startsWith("free:"));
    if (!rows.length) return null;
    const byTab = new Map();
    for (const row of rows) {
      const tab = String(row.__sheet || "");
      if (!byTab.has(tab)) byTab.set(tab, []);
      byTab.get(tab).push(row);
    }
    const fold = foldPersonName; // S223: kişi adı karşılaştırmasının tek yardımcısı (lib/names.mjs; sonuç önceki yerel katlamayla aynı)
    const digits = value => String(value ?? "").replace(/\D/g, "");
    const index = new Map();
    const now = clock();
    for (const [tab, scope] of byTab) {
      const context = tabContext(scope, { now });
      const nameColumn = context.primary.person;
      if (!nameColumn) continue;
      for (const row of scope) {
        const name = fold(row[nameColumn]);
        if (!name) continue;
        if (!index.has(name)) index.set(name, []);
        index.get(name).push({ key: row.__hofKey, phone: digits(context.primary.phone ? row[context.primary.phone] : ""), title: String(row[nameColumn]).trim(), tab });
      }
    }
    const carded = linkedCases(currentSource());
    return {
      find(name, phone) {
        const hits = index.get(fold(name)) || [];
        const wanted = digits(phone);
        const matched = hits.filter(hit => !(wanted.length >= 7 && hit.phone.length >= 7) || hit.phone === wanted);
        return matched.length === 1 ? { ...matched[0], carded: carded.has(matched[0].key) } : null;
      },
    };
  }
  // 2.4.8 I1: kalıcı istek kimliği (lib/import-request.mjs; kapsam "plan.import"): yanıt kaybolup yeniden "Kartları Oluştur"a basılınca yükleme ikinci kez
  // işlenmez, ilk yüklemenin raporu döner (replayed; aktarım kimliği ve Geri Al aynı). Denetim ve kayıt yüklemenin işleminde (tablo dizini okuması işlemden önce).
  const imports = createImportRequests({ store, now: clock });
  router.post("/api/workspace/plans/import", async ({ req, res }) => {
    const user = auth.requirePermission(req, "plans.manage");
    const body = await readJson(req, { limit: 20_000_000 });
    const ticket = imports.ticket(req, body, user, IMPORT_SCOPES.plans);
    const matrix = matrixText(body.matrix); // 31e: sayı hücresi Türkçe ondalık metin (money.mjs cellText)
    const headerAt = Math.max(0, Math.trunc(Number(body.headerAt) || 0));
    const roles = body.roles && typeof body.roles === "object" ? body.roles : {};
    const columnOf = role => {
      const found = Object.entries(roles).find(([, value]) => value === role);
      return found ? Number(found[0]) : -1;
    };
    const col = Object.fromEntries(["seq", "registered", "group", "subgroup", "name", "phone", "total", "count", "firstDue", "installment", "note", "paid", "remaining"].map(role => [role, columnOf(role)]));
    if (col.name < 0) throw new HttpError(400, "Ad Soyad kolonunu seçin.");
    const headers = (Array.isArray(matrix[headerAt]) ? matrix[headerAt] : []).map(value => String(value ?? "").trim());
    const dueDay = Math.min(28, Math.max(1, Math.trunc(Number(body.dueDay) || 1)));
    const defaults = { count: Math.trunc(Number(body.defaultCount) || 0), firstDue: text(body.defaultFirstDue), groupName: limited(body.groupName, 80, "Grup adı"), subgroupName: limited(body.subgroupName, 80, "Alt grup adı") };
    // Ay / sıralı taksit kolonları (v2.0.8): taksitler oradan; yoksa toplam + taksit sayısı + ilk vade eşit bölünür.
    const schedule = scheduleShape(matrix, headerAt, headers, { dueDay, firstDue: defaults.firstDue });
    if (!schedule.shape && col.total < 0 && col.installment < 0) throw new HttpError(400, "Toplam tutar (ya da taksit tutarı) kolonunu seçin.");
    // Tablodaki kayıtlara bağ (v2.0.8; varsayılan açık): aynı ad (+ telefon) ile tek kayıt.
    const linkRecords = !(body.linkRecords === false || body.linkRecords === "0" || body.linkRecords === 0 || body.linkRecords === "false");
    const records = linkRecords ? await recordIndex() : null;
    const cell = (row, index) => (index >= 0 ? String(row[index] ?? "").trim() : "");
    const rows = matrix.slice(headerAt + 1, headerAt + 1 + MAX_IMPORT);
    const report = { created: 0, skipped: [], groups: 0, linked: 0, records: 0, opening: 0, shape: schedule.shape || "summary", importId: "" };
    const skip = (index, reason) => report.skipped.push({ row: headerAt + index + 2, reason });
    const before = store.get("SELECT COUNT(*) AS n FROM plan_groups").n;
    const source = currentSource();
    const importId = newId("import");
    const undo = { plans: [], openings: [], links: [], accounts: [], accountLinks: [], payments: [], groups: [], source };
    const replayed = store.tx(() => {
      const prior = imports.replay(ticket);
      if (prior) return prior;
      // Sıra No kolonu yoksa ya da hücre boşsa numara mevcut en büyük numaradan devam eder.
      let autoRef = Number(nextRef()) - 1;
      const groupsBefore = new Set(store.all("SELECT id FROM plan_groups").map(row => row.id));
      // 2.5.0 Ç7b P7 (S219 = A): açık kartlar (ad + grup → sahibinin carisi ve telefonu) yükleme başına BİR KEZ okunur, bu yüklemede açılan kart
      // eklenir (ders 47: satır başına kart taraması yok). Ad eşleşmesi SQLite NOCASE ile aynı: yalnız ASCII harfler katlanır (cari eşleştirmesi gibi).
      // 2.5.0 S223 = A / S228 = A: ikinci harita Türkçe katlamalı adla (lib/names.mjs foldPersonName); bugünkü (NOCASE) denetim kişinin kartını bulamazsa
      // (sonuç "") yalnız Türkçe katlamada aynı olup NOCASE'te farklı yazılan kartlara bakılır. Cari de aynı sırayla (people: yükleme başına ad haritası).
      const nocase = value => String(value).replace(/[A-Z]/g, letter => letter.toLowerCase());
      const cardKey = (cardName, groupId) => `${nocase(cardName)}\u0000${groupId || ""}`;
      const foldKey = (cardName, groupId) => `${foldPersonName(cardName)}\u0000${groupId || ""}`;
      const openCards = new Map();
      const foldedCards = new Map();
      const people = accounts()?.personIndex ? accounts().personIndex() : null;
      const folded = groupFinder(); // S231 = A: yükleme başına grup bulucusu (NOCASE bulamazsa Türkçe harf katlamalı tek grup)
      const push = (map, key, card) => {
        if (!map.has(key)) map.set(key, []);
        map.get(key).push(card);
      };
      const addCard = (cardName, groupId, card) => {
        push(openCards, cardKey(cardName, groupId), card);
        push(foldedCards, foldKey(cardName, groupId), card);
      };
      for (const card of store.all(
        `SELECT p.name, COALESCE(p.group_id, '') AS groupId, CASE WHEN a.id IS NULL THEN '' ELSE p.account_id END AS accountId, CASE WHEN a.id IS NULL THEN p.phone ELSE a.phone END AS phone
         FROM plans p LEFT JOIN accounts a ON a.id = p.account_id AND p.account_id <> '' AND a.deleted_at IS NULL
         WHERE p.deleted_at IS NULL`,
      ))
        addCard(card.name, card.groupId, { accountId: card.accountId, phone: card.phone });
      rows.forEach((row, index) => {
        if (!Array.isArray(row) || !row.some(value => String(value ?? "").trim())) return;
        const name = cell(row, col.name).slice(0, 160);
        if (!name) return skip(index, "Ad Soyad boş");
        const groupName = (cell(row, col.group) || defaults.groupName).slice(0, 80);
        const subgroupName = (cell(row, col.subgroup) || defaults.subgroupName).slice(0, 80);
        const phone = cell(row, col.phone).slice(0, 60);
        // Taksitler: motordan (ay / sıralı kolonlar) ya da eşit bölme.
        let items = [];
        let total = Number.NaN;
        const scheduled = schedule.shape ? schedule.records.get(`excel-${index}`) : null;
        if (schedule.shape) {
          if (!scheduled) return skip(index, "Taksit kolonları okunamadı");
          const error = scheduled.issues.find(issue => issue.level === "error");
          if (error) return skip(index, error.text);
          items = scheduled.items.map(item => ({ dueDate: item.dueDate, amount: item.amount, paid: item.paid, label: item.label }));
          total = scheduled.total;
        } else {
          let count = Math.trunc(Number(cell(row, col.count).replace(/\D+/g, ""))) || defaults.count || 0;
          const installment = col.installment >= 0 ? parseAmount(cell(row, col.installment)) : Number.NaN;
          total = col.total >= 0 ? parseAmount(cell(row, col.total)) : Number.NaN;
          if (!Number.isFinite(total) && Number.isFinite(installment) && count > 0) total = roundMoney(installment * count);
          if (!Number.isFinite(total) || total < 0) return skip(index, "Toplam tutar okunamadı");
          if (!count && Number.isFinite(installment) && installment > 0) count = Math.max(1, Math.round(total / installment));
          const firstDue = parseDay(cell(row, col.firstDue)) || defaults.firstDue;
          if (count > 0 && total > 0 && validDate(firstDue)) items = distribute({ total, count: Math.min(count, MAX_ITEMS), firstDue }).map(item => ({ ...item, paid: 0, label: "" }));
          // Ödenen (ya da Toplam − Kalan) açılış olarak en eski taksitten düşülür.
          const paidValue = col.paid >= 0 ? parseAmount(cell(row, col.paid)) : Number.NaN;
          const remainingValue = col.remaining >= 0 ? parseAmount(cell(row, col.remaining)) : Number.NaN;
          const paid = Number.isFinite(paidValue) && paidValue > 0 ? paidValue : Number.isFinite(remainingValue) && remainingValue >= 0 && total >= remainingValue ? roundMoney(total - remainingValue) : 0;
          if (paid > 0.004) {
            if (!items.length) return skip(index, "Ödenen tutar var ama taksitler kurulamadı (taksit sayısı ve ilk vade gerekli)");
            const left = spreadPaid(items, paid);
            if (left > 0.004) return skip(index, `Ödenen tutar taksitlerin toplamından ${roundMoney(left)} fazla`);
          }
        }
        // Tablodaki kayıt: kesin tek eşleşme bağlanır; o kaydın kartı zaten varsa satır atlanır (çift kart yok).
        const record = records ? records.find(name, phone) : null;
        // Kayıt tarihi kolonu yoksa ya da okunamıyorsa yükleme günü; v2.0.12: kart mevcut bir cariye bağlanırsa onun tarihi.
        const excelDay = parseDay(cell(row, col.registered)) || (scheduled?.registeredOn || "");
        const registeredOn = excelDay || today();
        // Gruplar yalnızca kart açılacak satırlar için tanımlanır (atlanan satır boş grup bırakmaz). v2.0.26 (G6): grup, cari ve kart
        // iç işlemde (SAVEPOINT) açılır; kartın Kayıt Tarihi kapanmış dönemdeyse hepsi geri alınır, satır nedeniyle atlanır (yükleme
        // durmaz). 2. gözden geçirme İ2: grup önceden iç işlemin DIŞINDA açılıyordu; kilit yüzünden atlanan satır boş grup bırakıyor
        // (Geri Al'sız; aktarım kaydı yoktu) ve rapor "groups: 1" diyordu.
        let person;
        let outcome;
        let accountId;
        let start;
        try {
          ({ person, outcome, accountId, start } = store.tx(() => {
            const g = groupName ? ensureGroup(user, groupName, null, folded) : null;
            const sg = g && subgroupName ? ensureGroup(user, subgroupName, g, folded) : null;
            // 2.5.0 Ç7b P7 (S219 = A): aynı ad + aynı gruptaki açık kart yalnız AYNI KİŞİNİNSE satır atlanır; kişi kartın bağlanacağı cariyi bulan
            // kuralla (routes/accounts.mjs planDuplicate → planPerson / samePerson) belirlenir. Telefonu farklı aynı adlı kişinin kartı kendi carisiyle
            // açılır; kişi kesin seçilemiyorsa atlanır (çift kart / borç açılmaz). Önceden yalnız ada bakılıyordu (aynı adlı ikinci kişinin kartı açılmıyordu).
            const cards = openCards.get(cardKey(name, g)) || [];
            const asked = { name, phone, groupId: g || "", caseKey: record?.key || "", caseSource: record ? source : "" };
            let duplicate = accounts()?.planDuplicate ? accounts().planDuplicate(asked, cards, people) : cards.length ? "same" : "";
            if (!duplicate && accounts()?.planDuplicate) {
              const folded = (foldedCards.get(foldKey(name, g)) || []).filter(card => !cards.includes(card));
              if (folded.length) duplicate = accounts().planDuplicate(asked, folded, people);
            }
            if (duplicate === "same") throw new SkippedRow("Aynı adla açık kart var");
            if (duplicate === "unknown") throw new SkippedRow("Aynı adlı birden çok kişi var; telefonunu ekleyip yeniden yükleyin");
            if (record?.carded) throw new SkippedRow("Tablodaki kaydının taksit kartı zaten var");
            const who = { name, phone, note: cell(row, col.note).slice(0, 1000), registeredOn, groupId: g, subgroupId: sg, caseKey: record?.key || "", caseSource: record ? source : "", caseTitle: record?.title || "" };
            // Cari (v2.0.6): aynı ad ve telefonla (ya da telefonsuz aynı ad ve grupla) tek bir cari varsa ona bağlanır; yoksa açılır.
            const result = {};
            const id = accounts()?.createFromPlan(user, who, result, people) || "";
            const day = scheduledStart(registeredOn, items); // S-258-8 = A: Excel'de tarih yoksa borcun günü yükleme günüdür (ilk vade daha eskiyse o)
            const reason = lockedStartReason(day);
            if (reason) throw new SkippedRow(reason);
            return { person: who, outcome: result, accountId: id, start: day };
          }));
        } catch (error) {
          if (!(error instanceof SkippedRow)) throw error;
          return skip(index, error.message);
        }
        // Sıra No: tablodaki numara ya da (atlanan satır numara yemesin diye kart açılacağı kesinleşince) sıradaki numara.
        const refNo = cell(row, col.seq).slice(0, 30) || String((autoRef += 1));
        if (accountId && !outcome.created) report.linked += 1;
        if (outcome.created) undo.accounts.push(accountId);
        if (outcome.linked) undo.accountLinks.push({ accountId, caseKey: person.caseKey });
        const created = createScheduled(user, { ...person, registeredOn: start, accountId, refNo, total }, { importId, items, openingDate: today(), openingNote: "Excel'de ödenmiş (açılış)" });
        addCard(person.name, person.groupId, { accountId, phone: accountId ? store.get("SELECT phone FROM accounts WHERE id = ?", accountId)?.phone ?? "" : person.phone });
        if (!items.length && total > 0) store.run("UPDATE plans SET total = ? WHERE id = ?", roundMoney(total), created.id);
        undo.plans.push(created.id);
        undo.openings.push(...created.openingIds);
        if (record) report.records += 1;
        report.opening = roundMoney(report.opening + items.reduce((sum, item) => sum + Math.min(Number(item.paid) || 0, Number(item.amount) || 0), 0));
        report.created += 1;
      });
      report.groups = store.get("SELECT COUNT(*) AS n FROM plan_groups").n - before;
      undo.groups = store.all("SELECT id FROM plan_groups").map(row => row.id).filter(id => !groupsBefore.has(id));
      if (report.created) {
        report.importId = importId;
        const summary = { created: report.created, linked: 0, accountsCreated: undo.accounts.length, paymentsMoved: 0, total: 0, opening: report.opening, remaining: 0, skipped: report.skipped.length };
        store.run("INSERT INTO plan_imports (id, kind, source, title, summary_json, undo_json, created_by, created_at) VALUES (?, 'excel', ?, ?, ?, ?, ?, ?)", importId, source, `Excel: ${limited(body.fileName, 150, "Dosya adı") || "dosya"}`, JSON.stringify(summary), JSON.stringify(undo), user.id, now());
      }
      audit(user, "plan.imported", "import", { created: report.created, skipped: report.skipped.length, groups: report.groups, records: report.records, opening: report.opening, shape: report.shape, importId: report.importId, file: limited(body.fileName, 200, "Dosya adı") });
      imports.remember(ticket, report);
      return null;
    });
    if (replayed) return ok(res, replayed);
    changed(user, { groups: true });
    changed(user, { kind: "accounts" });
    if (report.records) changed(user, { kind: "dues", datasetKey: source });
    ok(res, report);
  });

  // ---------- Diğer modüller için ----------
  // Kasa (v2.1.0, K5): taksit hareketleri Kasa'ya tek kaynaktan (lib/bank/money-lines.mjs, kaynak 6) düşer. Bu satır listesi yalnız eski
  // tablo raporunun (routes/reports.mjs) nakit akışı içindir (plan §11.1 A11, Aşama 14).
  // Açılış (devir) kaydı (v2.0.8) Kasa'ya girmez: o para bu programın kasasından geçmedi.
  const cashSource = { table: "plan_entries e JOIN plans p ON p.id = e.plan_id AND p.deleted_at IS NULL", where: "e.cheque_id = '' AND e.opening = 0", kind: "e.kind", amount: "e.amount", date: "e.date", method: "e.method" };
  const cashEntries = (after = "") =>
    store.all(
      `SELECT e.id, e.kind, 'plan' AS source, e.method, e.amount, e.date, e.note AS description, e.plan_id AS planId, p.name AS planName,
              e.created_by AS actorId, COALESCE(u.display_name, '') AS actorName, e.created_at AS createdAt, e.updated_at AS updatedAt
       FROM ${cashSource.table} LEFT JOIN users u ON u.id = e.created_by
       WHERE ${cashSource.where}${after ? ` AND ${cashSource.date} > ?` : ""}`,
      ...(after ? [after] : []),
    );
  // Tahsilat takvimi ve bildirimler: vadesi geçen, bugün ve 7 gün içinde gelecek açık taksitler.
  // v2.0.23 (2. gözden geçirme): birleşik listelerde (takvim, bildirim, yaşlandırma, nakit akış, vade takip) kartın payı kartın
  // kalanını (tutar − tahsil edilen) aşmaz. Tutarı Düzenle ile küçültülüp taksitleri yeniden dağıtılmayan kartta taksitler
  // toplamı tutardan büyük kalıyor, fark listelerde fazladan sayılıyordu; fazlası son vadeli taksitlerden düşülür.
  function capToRemaining(ledger) {
    let room = Math.max(0, Number(ledger.totals?.remaining) || 0);
    return ledger.items.map(item => {
      const remaining = roundMoney(Math.min(item.remaining, room));
      room = roundMoney(room - remaining);
      return remaining === item.remaining ? item : { ...item, remaining, ...(item.held ? { held: Math.min(item.held, remaining) } : {}), partial: remaining > 0.005 && remaining < item.amount - 0.005 };
    });
  }
  function dueItems(day = today()) {
    const out = [];
    // 2.5.0 Ç7b tur 3b (karar (6) "… ertesi günden gecikmiş, hatırlatma gider"): Borçta Kalsın ile kapatılmış kartın kalanı da zile / takvime girer (kalanı düşülmüş eski kart girmez).
    const plans = store.all(`${PLAN_SQL} WHERE p.deleted_at IS NULL AND NOT ${waivesSql("p")}`);
    if (!plans.length) return out;
    const queue = queueOf();
    const items = new Map();
    for (const item of store.all("SELECT id, plan_id AS planId, seq, due_date AS dueDate, amount FROM plan_items ORDER BY due_date, seq")) {
      if (!items.has(item.planId)) items.set(item.planId, []);
      items.get(item.planId).push(item);
    }
    const entries = new Map();
    for (const entry of store.all("SELECT id, plan_id AS planId, item_id AS itemId, kind, amount, date FROM plan_entries")) {
      if (!entries.has(entry.planId)) entries.set(entry.planId, []);
      entries.get(entry.planId).push(entry);
    }
    for (const plan of plans) {
      const ledger = withQueue(plan, allocate(plan, items.get(plan.id) || [], entries.get(plan.id) || [], { today: day }), queue, day);
      // 2.5.1 Mİ (S-Mİ1-1 = A): zil / takvim etiketi "N. taksit" görünen numarayla.
      const numbers = itemNumbers(items.get(plan.id) || []);
      for (const item of [...capToRemaining(ledger), ...queueExtras(plan, queue, day)]) {
        const amount = roundMoney(item.remaining - (item.held || 0));
        if (amount <= 0.005 || item.state === "open" || item.state === "closed") continue;
        const where = [plan.groupName, plan.subgroupName].filter(Boolean).join(" › ");
        out.push({
          id: `plan|${plan.id}|${item.id}`,
          source: "plan",
          planId: plan.id,
          itemId: item.id,
          person: plan.name,
          accountName: plan.accountName || "",
          caseNo: where,
          caseKey: plan.caseKey || "",
          caseSource: plan.caseSource || "",
          caseTitle: plan.caseTitle || "",
          tab: "",
          label: item.key ? item.label : itemText(numbers.get(item.id)),
          kind: "date",
          dueDate: item.dueDate,
          dueText: dayText(item.dueDate),
          amount,
          partial: item.partial || amount < item.remaining - 0.005,
          days: item.days,
          state: item.state === "today" ? "today" : item.state === "overdue" ? "overdue" : "upcoming",
          phone: plan.phone,
          // 2.4.3 (keşif A21): aynı adlı kişiler takvimde ve bildirimde Cari No / kart No ile ayırt edilir.
          accountId: plan.accountId || "",
          accountRef: plan.accountRef || "",
          refNo: plan.refNo || "",
        });
      }
    }
    return out;
  }
  // Nakit akışı (v2.0.7): açık kartların kalanı olan TÜM taksitleri (vade penceresi yok; ayrımı rapor motoru yapar).
  function openItems(day = today(), { withoutDoubtful = false } = {}) {
    const out = [];
    const plans = store.all(
      // 2.5.0 Ç7b tur 3b: Borçta Kalsın ile kapatılmış kartın kalanı da açık alacaktır (Vade Takip, nakit akışı, yaşlandırma); kalanı düşülmüş eski kart girmez.
      `SELECT p.id, p.name, p.phone, p.ref_no AS refNo, p.total, p.status, p.close_rule AS closeRule, p.account_id AS accountId, COALESCE(a.name, '') AS accountName FROM plans p LEFT JOIN accounts a ON a.id = p.account_id AND a.deleted_at IS NULL WHERE p.deleted_at IS NULL AND NOT ${waivesSql("p")}`,
    );
    if (!plans.length) return out;
    const queue = queueOf();
    const items = new Map();
    for (const item of store.all("SELECT id, plan_id AS planId, seq, due_date AS dueDate, amount FROM plan_items ORDER BY due_date, seq")) {
      if (!items.has(item.planId)) items.set(item.planId, []);
      items.get(item.planId).push(item);
    }
    const entries = new Map();
    for (const entry of store.all("SELECT id, plan_id AS planId, item_id AS itemId, kind, amount, date FROM plan_entries ORDER BY date, created_at, rowid")) {
      if (!entries.has(entry.planId)) entries.set(entry.planId, []);
      entries.get(entry.planId).push(entry);
    }
    for (const plan of plans) {
      const ledger = withQueue(plan, allocate(plan, items.get(plan.id) || [], entries.get(plan.id) || [], { today: day }), queue, day);
      // 2.5.1 Mİ (S-Mİ1-1 = A): Vade Takip / nakit akışı etiketi "N. taksit" görünen numarayla.
      const numbers = itemNumbers(items.get(plan.id) || []);
      for (const item of [...capToRemaining(ledger), ...queueExtras(plan, queue, day)]) {
        // withoutDoubtful (Vade Takip; 2.5.0 Ç5-B M13): kalanın şüpheli kuyruğundaki kısmı kalem değildir. Nakit akışı ve yaşlandırma (dilimlere dahil) bugünkü gibi.
        const amount = roundMoney(item.remaining - (withoutDoubtful ? item.held || 0 : 0));
        if (amount <= 0.005 || item.state === "closed") continue;
        // Vade takip (v2.0.9) kartı, cariyi ve taksiti de gösterir; nakit akışı yalnız tarih/tutar/kaynağı okur.
        out.push({ date: item.dueDate, direction: "in", amount, source: "plan", label: `${item.key ? item.label : itemText(numbers.get(item.id))}${item.partial || amount < item.remaining - 0.005 ? " (kalan)" : ""}`, party: plan.name, ref: { type: "plan", id: plan.id }, seq: item.seq, fullAmount: item.amount, partial: Boolean(item.partial) || amount < item.remaining - 0.005, phone: plan.phone || "", refNo: plan.refNo || "", accountId: plan.accountId || "", accountName: plan.accountName || "" });
      }
    }
    return out;
  }
  const fingerprint = () => {
    const row = store.get("SELECT (SELECT COUNT(*) || '/' || COALESCE(MAX(COALESCE(updated_at, created_at)), '') FROM plan_entries) AS e, (SELECT COUNT(*) || '/' || COALESCE(MAX(updated_at), '') FROM plan_items) AS i, (SELECT COUNT(*) || '/' || COALESCE(MAX(updated_at), '') || '/' || COUNT(deleted_at) FROM plans) AS p");
    return `${row.e}|${row.i}|${row.p}`;
  };

  // Kayda bağlı kartlar (v2.0.6): kişinin kartı için taksitleriyle; açık olanlar önce.
  // Birleşik tur 8 (S129 = A — dar kontrol Ç5-B kapanış 2 ORTA-A): kaydın detayındaki "Taksit Planı" bölümü ve oradan açılan Tahsilat penceresi kart penceresiyle AYNI görünüm
  // (detailView: kartın kendi hesabı + kuyruk görünümü; formun sınırı ownRemaining / ownNext — S118 = B). Carinin kuyruğu cari başına bir kez kurulur.
  // 2.5.4 d4: kilitli iadenin kartta tuttuğu pay da kart penceresindeki sırayla (withHeld → withRoom) — sıradaki taksit ve ₺ düğmesi iki yerde aynı.
  function forCase(caseKey, caseSource, user) {
    if (!caseKey) return [];
    const queues = new Map();
    return store
      .all(`${PLAN_SQL} WHERE p.deleted_at IS NULL AND p.case_key = ? AND (? = '' OR p.case_source = ?) ORDER BY (p.status = 'active') DESC, p.created_at`, caseKey, caseSource || "", caseSource || "")
      .map(plan => {
        const shaped = shape(plan, user);
        // 2.5.1 Mİ (S-Mİ1-1 = A): Tablo'nun taksit bloğu kart penceresiyle aynı görünen numara.
        const numbers = itemNumbers(shaped.items);
        if (!plan.accountId) return numberedView(shaped, numbers);
        if (!queues.has(plan.accountId)) queues.set(plan.accountId, queueFor(plan.accountId));
        const view = withQueue(plan, shaped, queues.get(plan.accountId));
        return numberedView(withRoom(plan, withDiscount(withHeld(plan, withPast(plan, view === shaped ? shaped : { ...shaped, ...view })))), numbers);
      });
  }
  // Kayda bağlı kartların hareketleri: kişinin işlem geçmişinde tahsilat / ödeme olarak listelenir.
  function entriesForCase(caseKey, caseSource) {
    if (!caseKey) return [];
    const rows = store.all(
      `SELECT e.id, e.plan_id AS planId, p.name AS planName, e.item_id AS itemId, i.seq AS itemSeq, e.kind, e.amount, e.date, e.note, e.receipt_no AS receiptNo, e.opening,
              e.created_by AS actorId, e.created_at AS createdAt, e.updated_at AS updatedAt, COALESCE(u.display_name, '') AS actorName
       FROM plan_entries e JOIN plans p ON p.id = e.plan_id AND p.deleted_at IS NULL LEFT JOIN plan_items i ON i.id = e.item_id LEFT JOIN users u ON u.id = e.created_by
       WHERE p.case_key = ? AND (? = '' OR p.case_source = ?)`,
      caseKey, caseSource || "", caseSource || "",
    );
    // 2.5.1 Mİ (S-Mİ1-1 = A): Tablo'daki işlem geçmişinin "· N. taksit"i görünen numara (itemNo); itemSeq saklanan sıra (aynen).
    const numbers = rows.length ? planItemNumbers(store, rows.map(row => row.planId)) : new Map();
    return rows.map(row => ({ ...row, itemNo: row.itemId ? numbers.get(row.itemId) ?? null : null }));
  }

  // Cari (v2.0.6): carilerin taksit özetleri tek geçişte (liste ve bakiye için) ve bir carinin kartları ayrıntılı.
  // accountIds (v2.1.0, §3.11): yalnız bu carilerin kartları (mutabakat kapısı dokunulan carileri denetler).
  // Birleşik tur 8 (S142 = A; hız kabulü — Cari Listesi her kartta tam withQueue ile %20–40 yavaşlıyordu): Cari Listesi satırının ihtiyacı olan kuyruk görünümü yalnız sıradaki
  // taksit ve geciken taksit sayısı — withQueue'nun AYNI kuralı (taksit kalanı = min(tutar, kuyruk kalanı); durum gün sayısından; sıradaki = kalanı olan ilk taksit). Kapatılmış
  // ya da kuyruğu olmayan kartta null (satır kartın kendi hesabında). Eşdeğerlik: test/tyk-birlesik8-ekranlar-250 (Cari Listesi = kart penceresi).
  function queueBrief(plan, ledger, all) {
    const map = plan.accountId && all && plan.status !== "closed" ? all.get(plan.accountId)?.installments.get(plan.id) : null;
    if (!map) return null;
    let next = null;
    let overdueCount = 0;
    for (const item of ledger.items) {
      const row = map.get(item.id);
      const remaining = roundMoney(Math.min(item.amount, row ? row.remaining : 0));
      if (remaining <= 0.005) continue;
      const days = item.days;
      const state = days < 0 ? "overdue" : days === 0 ? "today" : days <= 7 ? "upcoming" : "open";
      if (state === "overdue") overdueCount += 1;
      if (!next) next = { id: item.id, seq: item.seq, dueDate: item.dueDate, remaining, days, state };
    }
    return { next, overdueCount };
  }
  // queue (birleşik tur 8, S142 = A): bütün carilerin kuyruğu (kullanıcı isteğindeki Cari Listesi) — verilirse özete kart penceresinin durumu / sıradaki taksiti / geciken taksit
  // sayısı `view` alanında eklenir; totals / state / next kartın KENDİ hesabında kalır (bakiye ve Mutabakat Testi onları okur).
  function summariesByAccount(accountIds = null, { queue = null } = {}) {
    const only = accountIds ? JSON.stringify([...accountIds]) : null;
    const plans = only ? store.all(`${PLAN_SQL} WHERE +p.deleted_at IS NULL AND p.account_id <> '' AND p.account_id IN (SELECT value FROM json_each(?))`, only) : store.all(`${PLAN_SQL} WHERE p.deleted_at IS NULL AND p.account_id <> ''`);
    const out = new Map();
    if (!plans.length) return out;
    const planIds = only ? JSON.stringify(plans.map(plan => plan.id)) : null;
    const items = new Map();
    for (const item of planIds ? store.all("SELECT id, plan_id AS planId, seq, due_date AS dueDate, amount FROM plan_items WHERE plan_id IN (SELECT value FROM json_each(?)) ORDER BY due_date, seq", planIds) : store.all("SELECT id, plan_id AS planId, seq, due_date AS dueDate, amount FROM plan_items ORDER BY due_date, seq")) {
      if (!items.has(item.planId)) items.set(item.planId, []);
      items.get(item.planId).push(item);
    }
    const entries = new Map();
    for (const entry of planIds ? store.all("SELECT id, plan_id AS planId, item_id AS itemId, kind, amount, date FROM plan_entries WHERE plan_id IN (SELECT value FROM json_each(?)) ORDER BY date, created_at, rowid", planIds) : store.all("SELECT id, plan_id AS planId, item_id AS itemId, kind, amount, date FROM plan_entries ORDER BY date, created_at, rowid")) {
      if (!entries.has(entry.planId)) entries.set(entry.planId, []);
      entries.get(entry.planId).push(entry);
    }
    const day = today();
    for (const plan of plans) {
      const ledger = allocate(ofInvoice(plan), items.get(plan.id) || [], entries.get(plan.id) || [], { today: day });
      // 2.5.1 Mİ-1: Cari Listesi'nin "… gün gecikti (N. taksit)" eki — görünen numara (lib/plan-item-no.mjs; kart penceresiyle aynı kaynak).
      const numbers = itemNumbers(items.get(plan.id) || []);
      const brief = queue ? queueBrief(plan, ledger, queue) : null;
      const view = brief ? { ...brief, next: withNo(brief.next, numbers) } : null;
      if (!out.has(plan.accountId)) out.set(plan.accountId, []);
      out.get(plan.accountId).push({ id: plan.id, name: plan.name, total: plan.total, coversBalance: Boolean(plan.coversBalance), status: plan.status, closeRule: plan.closeRule, state: ledger.state, totals: ledger.totals, next: withNo(ledger.next, numbers), itemCount: ledger.items.length, ...(view ? { view } : {}) });
    }
    return out;
  }
  const { returnCuts, saleSources, coverDebts, coverTraces, ledgerPlansByAccount } = createAccountLines({ store });
  function forAccount(accountId, user) {
    if (!accountId) return [];
    const cutsOf = returnCuts();
    const imported = new Set(store.all("SELECT id FROM plans WHERE account_id = ? AND import_id <> ''", accountId).map(row => row.id));
    // 2.5.4 (BM-254-IKI-KART): devirle gelen kartın devrin net satırındaki payı (lib/account-lines.mjs ile aynı alan) — yalnız devir kartında; öbür kartların yanıtı değişmez.
    const devirShares = new Map(store.all("SELECT id, devir_open_minor AS share FROM plans WHERE account_id = ? AND devir_run <> ''", accountId).map(row => [row.id, row.share]));
    const rows = store.all(`${PLAN_SQL} WHERE p.deleted_at IS NULL AND p.account_id = ? ORDER BY (p.status = 'active') DESC, p.created_at`, accountId).filter(plan => writtenBy(store, plan.createdAt));
    const covering = rows.filter(plan => plan.coversBalance && !imported.has(plan.id)).map(plan => plan.id);
    const sales = saleSources(covering);
    const traces = coverTraces(covering);
    // 2.5.2 D4a TUR 13 — O1 (S-DKA611-1 = A): Ana Defter'in eski kural kararı (lib/ledger-opening.mjs oldRulePinnedPlans) — cari defteri (lib/accounts.mjs excelPaid) aynı kartı aynı yerde tutar.
    // 2.5.2 G1 (S-DKA611-1 = A, BM-G1-0): cari tarafı frozenInside verir — 'ikisi de içeride' kart da (donmuş defterde maddesi varsa) eski yerinde (lib/account-lines.mjs ile AYNI karar).
    const pinned = imported.size ? oldRulePinnedPlans(store, { ids: rows.filter(plan => imported.has(plan.id) && !plan.coversBalance).map(plan => plan.id), frozenInside: true }) : new Set();
    return rows.map(plan => {
      const shaped = shape(plan, user);
      const seqOf = new Map(shaped.items.map(item => [item.id, item.seq]));
      return { ...shaped, itemCount: shaped.items.length, returnCuts: cutsOf.get(plan.id) || 0, importId: imported.has(plan.id) ? "import" : "", saleMoveId: sales.get(plan.id) || "", ...traces.get(plan.id), entries: shaped.entries.map(entry => ({ ...entry, itemSeq: entry.itemId ? seqOf.get(entry.itemId) || null : null })), ...(pinned.has(plan.id) ? { pinnedOld: 1 } : {}), ...(devirShares.has(plan.id) ? { devirOpenMinor: devirShares.get(plan.id) } : {}) };
    });
  }
  // 2.5.8: kartın BORCU — açılırken bütün açığı karta giren tek borç — bir kez bulunup kartın açılış izine yazılır (`coverDebt`; satışla açılan kartın saleMoveId'si gibi). Kapsam seçimi
  // (lib/cover-scope.mjs) onu tutara bakmadan tanır: fatura sonradan büyüse, karttan önceki ödeme silinse, kartın Toplam'ı inse de kart o borcun kartı kalır, eski borç kendi vadesiyle durur.
  // Tek borç bulunmazsa boş yazılır, kart o borçları eskiden yeniye içine almış sayılır. Tutarı karta eşit tek borcu borcu belirsiz bir kart da görmüşse (S-258-66 = A) seçim tutar eşitliğiyle sürer
  // (`coverSame`). Devirle gelen kartın payı devirde yazılmıştır, aranmaz. accountId boşsa borcu yazılmamış bütün kartlar (Toplu Taksit; önceki sürümün kartları ilk açılışta): sıralar tek okumada (ders 47).
  function nameCoverDebts(accountId = "") {
    const rows = store.all(
      `SELECT p.id, p.account_id AS accountId, p.created_at AS createdAt, e.rowid AS seq, COALESCE(CASE WHEN json_valid(e.payload_json) THEN json_extract(e.payload_json, '$.total') END, p.total) AS opened, ABS(p.total - COALESCE(CASE WHEN json_valid(e.payload_json) THEN json_extract(e.payload_json, '$.total') END, p.total)) > 0.005 AS resized
       FROM plans p JOIN audit_events e ON e.entity_id = p.id AND e.type = 'plan.created'
       WHERE p.covers_balance = 1 AND p.deleted_at IS NULL AND COALESCE(p.invoice_id, '') = '' AND COALESCE(p.import_id, '') = '' AND COALESCE(p.devir_run, '') = '' AND p.account_id <> '' AND (?1 = '' OR p.account_id = ?1)
         AND CASE WHEN json_valid(e.payload_json) THEN json_type(e.payload_json, '$.coverDebt') IS NULL ELSE 0 END`, accountId,
    );
    if (!rows.length) return 0;
    const module = invoices();
    const queues = accountId ? new Map([[accountId, queueByLedger(accountId, accounts()?.detail?.(accountId, AUDITOR, { withRemaining: false })?.ledger)]]) : module?.legacyView ? null : module?.allObligations?.();
    const found = rows.map(row => ({ ...row, cover: queues?.get(row.accountId)?.coverage?.get(row.id) })).filter(row => row.cover);
    // S-258-81 = A: güncellemeden önce tutarı değişmiş ya da faturasından iade yazılmış kartın borcu bilinemez. Açılırken tutarı karta eşit bir başka faturası karttan sonra Düzenle ile değişmiş
    // kartınki de (twin): bugün tutarı tutan tek fatura kartın borcu olmayabilir. O müşterinin eski kartlarının hepsi boş yazılır: biri borcunu bilip öbürü bilmezse iki kartın payı karışır; önceki
    // sürümün sayısı sürer.
    const returned = ({ cover, createdAt }) => cover.sole && store.get("SELECT 1 AS found FROM invoices WHERE original_id = ? AND kind = 'sale_return' AND status = 'issued' AND created_at > ?", debtIdOf(cover.sole.key), createdAt);
    const twin = ({ accountId: owner, seq, opened, cover }) => cover.sole && store.all("SELECT i.id, i.try_payable AS payable, MIN(e.rowid) AS first, json_extract(e.payload_json, '$.before.payable') AS was FROM invoices i JOIN audit_events e ON e.entity_id = i.id AND e.type = 'invoice.edited' AND e.rowid > ?2 AND json_valid(e.payload_json) WHERE i.account_id = ?1 AND i.status = 'issued' GROUP BY i.id", owner, seq)
      .some(invoice => invoice.id !== debtIdOf(cover.sole.key) && Math.abs(invoice.was - opened) <= 0.005 && Math.abs(invoice.payable - opened) > 0.005);
    const changed = new Set(found.filter(row => row.resized || returned(row) || twin(row)).map(row => row.accountId));
    const write = () => {
      for (const { seq, cover, accountId: owner } of found) {
        const near = cover.near && !changed.has(owner);
        const debt = !changed.has(owner) && cover.sole && !(cover.sole.outside > 0.005) ? debtIdOf(cover.sole.key) : "";
        // Borcu belli kartta yalnız o borcun tutarı; değilse carinin bütün borçlarınınki.
        const kept = debt && !near ? (cover.base?.[debt] ? { [debt]: cover.base[debt] } : null) : cover.base;
        const base = kept ? [JSON.stringify(kept)] : [];
        store.run(`UPDATE audit_events SET payload_json = json_set(payload_json, '$.coverDebt', ?${near ? ", '$.coverSame', 1" : ""}${base.length ? ", '$.coverBase', json(?)" : ""}) WHERE rowid = ?`, debt, ...base, seq);
      }
    };
    if (store.inTransaction) write();
    else store.tx(write);
    module?.forgetSettled?.(found.map(row => row.accountId));
    return found.length;
  }
  // Carinin toplu taksitlendirmesi (routes/accounts.mjs): kartı cariye bağlı açar, isterse taksitleri dağıtır.
  // v2.0.12: kartın Kayıt Tarihi carinin kayıt tarihidir (kişi bir kez kaydolur; kart açıldığı gün değil).
  // refNo verilirse (toplu taksitlendirme sayacı) kart tablosu her kartta yeniden taranmaz.
  // v2.0.13: coversBalance = carinin mevcut borcunu (veresiye satış, açılış) taksitlendirir; ikinci kez borç yazmaz.
  // v2.0.15: faturadan açılan kartın Kayıt Tarihi fatura tarihidir (registeredOn) ve kart faturaya bağlıdır (invoiceId).
  // saleMoveId (Ç5-B kapanış düzeltmesi, ORTA-1): stoktan veresiye satışla açılan kartın satışı (stok hareketi) — kartın açılış izine yazılır (saleSources okur). Satışı belli kartın borcu ayrıca
  // aranmaz; borçtan açılan kartınkini çağıran yazar (nameCoverDebts).
  function createForAccount(user, account, { total, count = 0, firstDue = "", everyMonths = 1, name = "", note = "", refNo = "", coversBalance = false, registeredOn: fixedOn = "", invoiceId = "", saleMoveId = "" }) {
    const id = newId("plan");
    const amount = roundMoney(Number(total) || 0);
    const registeredOn = fixedOn || (!coversBalance ? debtDay(count > 0 ? firstDue : "") : account.registeredOn && account.registeredOn <= today() ? account.registeredOn : today());
    if (count > 0 && period) period.dueDate(firstDue, { from: registeredOn, label: "İlk Vade" });
    if (!coversBalance) period?.assertOpen(registeredOn, "Kartın Borç Tarihi");
    const stamp = now();
    store.run(
      "INSERT INTO plans (id, account_id, ref_no, registered_on, case_key, case_source, case_title, group_id, subgroup_id, name, note, phone, total, status, covers_balance, created_by, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'active', ?, ?, ?, ?)",
      id, account.id, refNo || nextRef(), registeredOn, account.caseKey || "", account.caseSource || "", account.caseTitle || "", account.groupId || null, account.subgroupId || null, (name || account.name).slice(0, 160), (note || "").slice(0, 1000), account.phone || "", amount, coversBalance ? 1 : 0, user.id, stamp, stamp,
    );
    if (count > 0 && amount > 0) replaceItems(id, distribute({ total: amount, count: Math.min(count, MAX_ITEMS), firstDue, everyMonths }));
    if (invoiceId) store.run("UPDATE plans SET invoice_id = ? WHERE id = ?", invoiceId, id);
    audit(user, "plan.created", id, { name: name || account.name, total: amount, accountId: account.id, bulk: true, coversBalance, invoiceId, saleMoveId: coversBalance && !invoiceId ? String(saleMoveId || "") : "", ...(coversBalance && !invoiceId && saleMoveId ? { coverDebt: "" } : {}) });
    return id;
  }
  // Satıştan iade iptal edilince (v2.0.15): iadenin küçülttüğü taksit kartı geri büyür — tutar son taksite eklenir; kart,
  // faturanın taksitlendirilen kalanını aşmaz (cap). Kapatılmış kart değişmez.
  // 2.5.0 S234 = A (§18.2): küçülmenin tersi — Borçta Kalsın ile kapatılmış kart da (iade kapalı kartı küçültür; iade iptali / düzenlemesi geri büyütür, son taksite — S216 = C).
  // Kalanı düşülmüş eski kurallı kapalı kart bugünkü gibi değişmez.
  // items (2.5.0 İzleyen küçük tur — S238 = A, tasarım §19.3): iadenin kestiği taksitler (cutPlan log'u; iade belgesinde kayıtlı) — büyüme önce bunlara TERS sırayla geri yazılır (taksit duruyorsa tutarı
  // artar, silinmişse aynı kimlik / sıra / vade / notla yeniden açılır: iade hiç olmamış gibi). Kayıtla karşılanmayan büyüme (kaydı olmayan eski iade) bugünkü gibi son taksite.
  // unplanned (2.5.7): büyümenin taksitlere bölünmemiş kısma ait payı — yalnız kartın tutarı artar, taksit yazılmaz (silinen Borç Yaz'ın geri yüklenmesi, iadenin silinmesi ve iptali; lib/plans.mjs unplannedCut).
  function growForInvoice(user, planId, amount, cap, note = "", { items = null, unplanned = 0, freed = 0 } = {}) {
    const plan = store.get("SELECT id, name, total, status, close_rule AS closeRule FROM plans WHERE id = ? AND deleted_at IS NULL", planId);
    if (!shrinkable(plan)) return null;
    const grow = roundMoney(Math.min(Number(amount) || 0, (Number(cap) || 0) - (Number(plan.total) || 0)));
    if (!(grow > 0.005)) return null;
    const stamp = now();
    let rest = roundMoney(Math.max(0, grow - unplanned));
    for (const row of Array.isArray(items) ? [...items].reverse() : []) {
      if (!(rest > 0.005)) break;
      const back = roundMoney(Math.min(rest, Number(row?.take) || 0));
      if (!(back > 0.005) || !row?.id) continue;
      const found = store.get("SELECT id, plan_id AS planId, amount FROM plan_items WHERE id = ?", row.id);
      if (found && found.planId !== plan.id) continue;
      if (found) store.run("UPDATE plan_items SET amount = ?, updated_at = ? WHERE id = ?", roundMoney((Number(found.amount) || 0) + back), stamp, found.id);
      else {
        // 2.5.3 P1 — B 263 (BAŞ MİMAR KARARI, dk-ud4586e B-4): geri gelen taksit eski sıra numarasıyla yazılır; kart o arada yeniden dağıtılmış / taksit eklenmişse (Otomatik Dağıt
        // 1…n, Taksit Ekle en büyük + 1) o numara başka taksitte olabilir → kartın en büyük numarasının bir fazlası (görünen numara vade sırasından — lib/plan-item-no.mjs; tutar ve vade aynen).
        const wanted = Number(row.seq) || 1;
        const taken = store.get("SELECT 1 AS found FROM plan_items WHERE plan_id = ? AND seq = ?", plan.id, wanted);
        const seq = taken ? (store.get("SELECT COALESCE(MAX(seq), 0) AS n FROM plan_items WHERE plan_id = ?", plan.id)?.n || 0) + 1 : wanted;
        store.run("INSERT INTO plan_items (id, plan_id, seq, due_date, amount, note, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)", row.id, plan.id, seq, String(row.dueDate || today()), back, String(row.note || ""), stamp, stamp);
      }
      rest = roundMoney(rest - back);
    }
    const last = rest > 0.005 ? store.get("SELECT id, amount FROM plan_items WHERE plan_id = ? ORDER BY due_date DESC, seq DESC LIMIT 1", plan.id) : null;
    if (!(rest > 0.005)) {
      // kayıtlı taksitler büyümenin tamamını karşıladı
    } else if (last) store.run("UPDATE plan_items SET amount = ?, updated_at = ? WHERE id = ?", roundMoney((Number(last.amount) || 0) + rest), stamp, last.id);
    else {
      // v2.0.17 (stres testi bulgusu): iade kartı tümüyle küçültmüşse (taksit satırı kalmamışsa) iade iptalinde borç
      // yeniden karta yazılır — yeni bir taksit satırı açılır (vade: son tahsilat tarihi ya da bugün). Aksi hâlde cari
      // borçlanır ama taksit kartı 0'da kalır (kart ile cari uyuşmaz).
      const lastEntry = store.get("SELECT MAX(date) AS date FROM plan_entries WHERE plan_id = ?", plan.id)?.date || "";
      const seq = (store.get("SELECT COALESCE(MAX(seq), 0) AS n FROM plan_items WHERE plan_id = ?", plan.id)?.n || 0) + 1;
      store.run("INSERT INTO plan_items (id, plan_id, seq, due_date, amount, note, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)", newId("item"), plan.id, seq, lastEntry > today() ? lastEntry : today(), rest, note || "İade iptali", stamp, stamp);
    }
    store.run(`UPDATE plans SET ${FREEZE_CLOSE}, total = ?, updated_by = ?, updated_at = ? WHERE id = ?`, roundMoney((Number(plan.total) || 0) + grow), user.id, stamp, plan.id);
    audit(user, "plan.grown", plan.id, { from: plan.total, to: roundMoney((Number(plan.total) || 0) + grow), reason: note || "İade iptali", ...(freed > 0.005 ? { freed } : {}) });
    return { id: plan.id, grow };
  }
  // Fatura iptalinde faturanın kartı: tahsilatı yoksa kaldırılır (Silinenler'e gitmez; fatura iptalle geri gelmez — EK-2B 35).
  // 2.5.0 Ç7b tur 3 — S15 = A (docs/erp/C7B-FATURA-TASARIM.md §16.4): tahsilatı varsa iptal KABUL — kartın kalanı karar (4) sırasıyla kesilir (kart tutarı = net tahsilat), kart
  // kapanır; kartın tahsilatları carinin alacağı olarak kalır (fatura borcu kalkınca avans; yeni madde yok, kalan 0 olduğundan "kalan düşüldü" satırı / 689 yazılmaz).
  // paid: "reject" — Düzenle ve Sil yolları (eski etkiler geri alınırken) tahsilatlı kartta bugünkü gibi 409 (muhasebe kâhini s58: tahsilatlı kartta silme red).
  function removeForInvoice(user, invoiceId, { paid: paidRule = "reject" } = {}) {
    const ids = [];
    for (const plan of store.all("SELECT id, name FROM plans WHERE invoice_id = ? AND deleted_at IS NULL", invoiceId)) {
      const paid = store.get("SELECT COUNT(*) AS n FROM plan_entries WHERE plan_id = ?", plan.id).n;
      if (paid && paidRule !== "close") throw new HttpError(409, `Faturanın taksit kartında ${seesPlans(user) ? `(“${plan.name}”) ` : ""}${paid} tahsilat var; fatura bu yoldan kaldırılamaz. Faturayı İptal Et ile iptal edin (kartın tahsilatları carinin avansı olur) ya da borcu düşürmek için iade faturası kesin.`, { code: "plan-has-payments", planId: plan.id });
      const linked = cheques()?.countForPlan ? cheques().countForPlan(plan.id) : 0;
      if (linked) throw new HttpError(409, `Faturanın taksit kartına sayılmış ${linked} çek/senet var; önce evrakı karttan ayırın.`, { code: "plan-has-cheques", planId: plan.id });
      if (paid) {
        // Kartı Kapat'la önceden kapatılmış kart (kalanı düşülmüş — "Kart kapatıldı · kalan düşüldü"): iptal kalanı ikinci kez düşerdi (bakiye −tutar) → bugünkü gibi 409
        // S217 = A (D 20.11 04:15 (5)): ileti "Önce kartı Yeniden Aç ile açın." (Yeniden Aç → İptal Et görünür yolu; Borçta Kalsın tur 3b'de yeniden sınanır).
        if (store.get("SELECT status FROM plans WHERE id = ?", plan.id)?.status === "closed") throw new HttpError(409, `Faturanın taksit kartı ${seesPlans(user) ? `(“${plan.name}”) ` : ""}kapatılmış ve ${paid} tahsilatı var; fatura iptal edilemez. Önce kartı Yeniden Aç ile açın.`, { code: "plan-has-payments", planId: plan.id });
        closeForInvoice(user, plan.id, { reason: "invoice-cancelled", invoiceId });
        ids.push(plan.id);
        continue;
      }
      store.run("UPDATE plans SET deleted_by = ?, deleted_at = ?, updated_at = ? WHERE id = ?", user.id, now(), now(), plan.id);
      audit(user, "plan.deleted", plan.id, { name: plan.name, invoiceId, reason: "invoice-cancelled" });
      ids.push(plan.id);
    }
    return ids;
  }
  // 2.5.0 Ç7b tur 3 — S15 = A / S206 = A / S211 = A (§16.4): borcu kalkan kart kapanır. Kalanı varsa karar (4) sırasıyla kesilir (kart tutarı = net tahsilat; fazlası zaten carinin
  // alacağıdır — avans), kart kapanır (kapatma günü bugün; kilitliyse 409 — Kartı Kapat'la aynı kural). Kalan 0 olduğundan kapanış maddesi / "kalan düşüldü" satırı yazılmaz.
  // Aynı işlemin içinde çağrılır. Kapanmış ya da silinmiş kart değişmez.
  function closeForInvoice(user, planId, { reason = "invoice-cancelled", invoiceId = "", note = "" } = {}) {
    const row = store.get("SELECT id, name, total, status, account_id AS accountId, invoice_id AS invoiceId FROM plans WHERE id = ? AND deleted_at IS NULL", planId);
    if (!row || row.status === "closed") return false;
    period?.assertOpen(today(), "Kartın kapatılma günü");
    // Faturanın KENDİ kartı (S15): iptal edilen faturanın kartı faturadan AYRILIR (invoice_id boşalır — kapının "faturayla açılan kart yalnız kesilmiş faturada yaşar" kuralı;
    // iz audit'te) ve tutarı 0'a iner — kart artık borç taşımaz; tahsilatlarının tamamı kartın fazlasıdır: carinin bağsız alacağı (avans; Tek Yükümlülük Kuyruğu "Taksit kartından
    // artan ödeme" — kartın son tahsilat gününde). Mevcut Borç kartı (S206 / S211): kalanı kadar kesilir (tutar = net tahsilat).
    const own = Boolean(row.invoiceId);
    const cut = own ? roundMoney(Number(row.total) || 0) : leftOf(row.id);
    if (cut > 0.005) cutPlan({ id: row.id, name: row.name, total: Number(row.total) || 0 }, cut, user, { accountId: row.accountId, reason: note || "Fatura iptali" });
    store.run(`UPDATE plans SET status = 'closed', closed_at = ?, close_rule = '', ${own ? "invoice_id = '', " : ""}updated_by = ?, updated_at = ? WHERE id = ?`, today(), user.id, now(), row.id);
    audit(user, "plan.updated", row.id, { previous: { status: row.status, total: row.total, invoiceId: row.invoiceId || "" }, status: "closed", reason, invoiceId: invoiceId || row.invoiceId || "", total: roundMoney((Number(row.total) || 0) - (cut > 0.005 ? cut : 0)) });
    return true;
  }
  // Hız (ders 47): carinin açık Mevcut Borç kartı (faturasız, covers_balance) var mı — yoksa iptalin kart yolu (kapsama okuması, cari kartı) hiç hesaplanmaz.
  const hasOpenCover = accountId => Boolean(accountId && store.get("SELECT 1 AS found FROM plans WHERE account_id = ? AND deleted_at IS NULL AND status = 'active' AND covers_balance = 1 AND invoice_id = '' LIMIT 1", accountId));
  // 2.5.0 İzleyen küçük tur (S234-c; tasarım §19.5): küçülebilecek Mevcut Borç kartı (açık ya da Borçta Kalsın ile kapatılmış — shrinkable) var mı — Düzenle'nin kapsam okumasından önce (ders 47).
  const hasShrinkableCover = accountId => Boolean(accountId && store.get("SELECT 1 AS found FROM plans WHERE account_id = ? AND deleted_at IS NULL AND covers_balance = 1 AND invoice_id = '' AND (status = 'active' OR (status = 'closed' AND close_rule = '')) LIMIT 1", accountId));
  // 2.5.0 Ç7b tur 3 — S206 = A / S210 = A / S211 = A (+ karar (4); docs/erp/C7B-FATURA-TASARIM.md §16.4, §16.8): fatura iptal edilince carinin borcu düşer.
  //  (1) Faturayı içine almış Mevcut Borç kartları (coverIds — çağıran iptalden ÖNCE faturanın kart paylarından okur) KAPANIR: kalanı karar (4) sırasıyla kesilir (kart tutarı = net
  //      tahsilat), kartın tahsilatları carinin alacağı olarak kalır (avans). Kartta başka borç da varsa (S210 — elle Borç + fatura) o borç kartın dışına çıkar, kendi vadesiyle
  //      carinin kuyruğuna döner (kart artık onu taksitlendirmez); bakiye değişmez. Kalan 0 olduğundan kapanış maddesi / "kalan düşüldü" satırı yazılmaz.
  //      Önceden (tur 3'ün ilk kodu) çok kalemli kart faturanın payı kadar küçülüp AÇIK kalıyordu (karar (4)'ün genel metni) — S210 = A özel kararı genelin önünde (D 20.11 04:15 (3)).
  //  (2) Faturayı içine almamış öbür Mevcut Borç kartları borçtan büyük kalırsa iade / alacaktaki kuralla (trimCovers — en yeni karttan, karar (4) sırasıyla; kartın kalanıyla sınırlı,
  //      fazlası carinin avansı) küçülür; bu küçülmeyle kalanı 0'a inen kart da kapanır (borcu kalkan kart kalmaz). Dönüş: değişen kartlar.
  function settleCoverOnCancel(user, accountId, note = "", { coverIds = [] } = {}) {
    const changedIds = [];
    if (!hasOpenCover(accountId)) return changedIds;
    for (const planId of coverIds) {
      const own = store.get("SELECT 1 AS found FROM plans WHERE id = ? AND account_id = ? AND deleted_at IS NULL AND status = 'active' AND covers_balance = 1 AND invoice_id = ''", planId, accountId);
      if (own && closeForInvoice(user, planId, { reason: "cover-invoice-cancelled", note })) changedIds.push(planId);
    }
    for (const plan of trimCovers(accountId, user, note || "Fatura iptali", { closed: false, beside: true })) {
      if (!changedIds.includes(plan.id)) changedIds.push(plan.id);
      if (leftOf(plan.id) <= 0.005) closeForInvoice(user, plan.id, { reason: "cover-invoice-cancelled", note });
    }
    return changedIds;
  }
  // 2.5.7 (A28; S-256-7 = A): taksitlendirilmiş Borç Yaz azaltılınca / silinince onu içine almış Mevcut Borç kartı, kart açılırken var olan borçların yetmediği kadar küçülür: vadesi en önce gelen açık
  // taksitten (shrinkPlan, 2B-S3 = A); carinin borcundan büyük kalan kart iadedeki gibi kırpılır (trimCovers). Kartın yerine geçecek borç varsa kart durur (600 + 400'e 500'lük kart: 400 silinince
  // 500). Kalanı biten kart faturanın iptalindeki gibi kapanır (S206 = A). Borç artınca kart büyümez (S242 = A). debtCovers yazımdan ÖNCE okunur; küçülebilecek kart yoksa null.
  // 2.5.8 (S-258-42 = A): kart açıldığı gün yazılan Alacak Yaz / alış borcu netleştirdiyse borç hiçbir kartta görünmez (boş harita); kart yine bakiyeden büyük kaldığı kadar kırpılır.
  const coverageNow = (accountId, user) => {
    const account = accounts()?.detail?.(accountId, user, { withRemaining: false });
    return account ? queueByLedger(accountId, account.ledger)?.coverage : null;
  };
  // Kartın içine aldığı borç: stoktan iade kartı küçülttüyse o pay da (iade kartın borcunu kapatır, borcu karttan çıkarmaz) — silinen borç iadeden önceki kartla ölçülür.
  // Taksitlere bölünmemiş kısım da (whole) o borçlardadır: karttan sonra yazılan başka borç onu gizlemez.
  // Borcun karttaki payı: taksitlerdeki (planned) ve taksitlere bölünmemiş kısımdaki (loose).
  const shareOf = (row, key) => ({ planned: row?.takes?.[key] || 0, loose: row?.wholeOn?.[key] || 0 });
  // Önce açılmış kartın bölünmemiş kısmına ayrılmış borç o kartındır (borrowed): bu kartın içine aldığı borç sayılmaz, silinen borcun yerine geçmez.
  const taken = row => roundMoney(Object.values(row?.takes || {}).reduce((sum, value) => sum + value, 0) - (row?.borrowed || 0) + (row?.whole || 0) + Math.min(row?.spare || 0, row?.stockCut || 0));
  function debtCovers(accountId, entryId, user) {
    if (!hasShrinkableCover(accountId)) return null;
    const before = coverBefore(user, accountId);
    const key = `line:${entryId}`;
    const shares = new Map();
    for (const [planId, row] of before?.view?.coverage || []) if (row.takes?.[key] > 0.005 || row.debts?.includes(key) || row.opened?.includes(key)) shares.set(planId, { was: taken(row), share: shareOf(row, key) });
    return { key, before, shares };
  }
  // Faturayı içine almış Mevcut Borç kartları (fatura iptali, S206 = A): shares = taksitlerin faturadaki payı (kart / bağ defteri). Taksitleri faturadan artık pay taşımayan ama bölünmemiş kısmı hâlâ
  // faturada duran kart da: [kart kimliği, pay].
  function invoiceCovers(accountId, invoiceId, shares, user, view = coverageNow(accountId, user)) {
    const key = `inv:${invoiceId}`;
    // Kartın hangi borcu taşıdığı borç sırasından okunur: önce açılmış kartın taksitleri daha yazılmamışsa kapama defteri o kartın faturasını sonraki işin kartında görür; o kart iptalle kapanmaz.
    const other = planId => view?.get(planId)?.debts?.length > 0 && !view.get(planId).debts.includes(key);
    const out = new Map(Object.entries(shares || {}).filter(([planId, value]) => Number(value) > 0.005 && !other(planId)));
    for (const [planId, row] of view || []) if (row.wholeOn?.[key] > 0.005) out.set(planId, roundMoney((Number(out.get(planId)) || 0) + row.wholeOn[key]));
    return [...out];
  }
  // Düzenlenecek faturanın kartlardaki payı (kart → shareOf); yalnız bölünmemiş kısımda duran payı varsa.
  function invoiceShares(accountId, invoiceId, user) {
    const out = new Map();
    for (const [planId, row] of coverageNow(accountId, user) || []) if (row.wholeOn?.[`inv:${invoiceId}`] > 0.005) out.set(planId, shareOf(row, `inv:${invoiceId}`));
    return out;
  }
  // S-258-113 = A: kart açıldıktan sonra büyümüş borç geri azalınca önce artan kısım gider, kart yalnız yetmeyen kadar küçülür. Dönüş: azalışın kartlara düşebilecek payı.
  function beyondGrowth(view, key, decrease) {
    const grew = [...(view?.coverage?.values() || [])].filter(row => row.debts.includes(key)).map(row => row.grew?.[debtIdOf(key)] || 0);
    return grew.length ? roundMoney(decrease - Math.min(decrease, ...grew)) : decrease;
  }
  // Dönüş: { ids, cuts: { [kart]: { cut, items, rest, closed } } } — cuts Silinenler'deki kayda yazılır; borç geri yüklenince kart aynı taksitlerle geri büyür (regrowForDebt).
  function shrinkForDebt(user, accountId, covers, decrease, note, { removed = false } = {}) {
    const cuts = {};
    const add = (planId, cut, items) => {
      const row = (cuts[planId] ||= { cut: 0, items: [] });
      row.cut = roundMoney(row.cut + cut);
      row.items.push(...items);
      // Taksitlere bölünmemiş kısımdan kesilen pay: geri yüklemede yalnız kartın tutarına döner, taksit olmaz.
      row.rest = roundMoney((row.rest || 0) + cut - items.reduce((sum, item) => sum + (Number(item.take) || 0), 0));
    };
    const limit = covers ? beyondGrowth(covers.before?.view, covers.key, decrease) : 0;
    if (!(limit > 0.005)) return { ids: [], cuts };
    const own = cutOwnCover(user, accountId, covers.before, { key: covers.key, amount: limit, note, trace: true });
    for (const cut of own || []) {
      add(cut.id, cut.cut, cut.items);
      if (cut.freed) cuts[cut.id].freed = cut.freed;
    }
    const after = own ? null : coverageNow(accountId, user);
    let room = limit;
    for (const [planId, { was, share }] of own ? [] : covers.shares) {
      const items = [];
      const cut = shrinkPlan(user, planId, roundMoney(Math.min(room, Math.max(0, was - taken(after?.get(planId))))), note, { log: items, share });
      if (!(cut > 0)) continue;
      room = roundMoney(room - cut);
      add(planId, cut, items);
    }
    // Bölünmemiş kısım kesilince ona sayılmış ödeme avansa döner, Kalan yeniden doğabilir: kartlar borcu aşmayana kadar sürer.
    for (let more = !own; more && room > 0.005; ) {
      const trimmed = trimCovers(accountId, user, note, { limit: room, beside: true });
      for (const plan of trimmed) {
        add(plan.id, plan.cut, plan.items || []);
        room = roundMoney(room - plan.cut);
      }
      more = trimmed.length > 0;
    }
    if (removed) for (const planId of new Set([...covers.shares.keys(), ...Object.keys(cuts)])) if (leftOf(planId) <= 0.005 && store.get("SELECT 1 AS found FROM plans WHERE id = ? AND status = 'active'", planId)) {
      closeForInvoice(user, planId, { reason: "cover-debt-removed", note });
      (cuts[planId] ||= { cut: 0, items: [], rest: 0 }).closed = true;
    }
    return { ids: Object.keys(cuts), cuts };
  }
  // Silinen Borç Yaz Silinenler'den dönünce: silmenin karttan kestiği taksitler kendi vade ve notuyla geri gelir, silmenin kapattığı kart yeniden açılır (stok iadesinin silinmesiyle aynı yol). Kart hiç
  // silinmemiş gibi olur; arada başka kart açılmışsa kartların görünen Kalan'ı carinin borcunu aşmasın diye fazlası bu karttan geri alınır (trimCovers — silmedeki ölçünün aynısı; öbür kartlar değişmez).
  // S-258-14 = A (ET-14): recut — silme ile geri yükleme arasında yazılmış iadeler bütün kartlar büyüdükten SONRA kartı yeniden keser; geri almanın ölçüsü ondan sonra okunur.
  // Karttaki iki borç da silinmişse kartı son silinen kapatır; öbürü önce dönse de kart açılır (kullanıcının kapattığı kart kapalı kalır).
  const closedByRemoval = planId => store.get("SELECT json_extract(payload_json, '$.reason') AS reason FROM audit_events WHERE entity_id = ? AND type = 'plan.updated' AND json_extract(payload_json, '$.status') = 'closed' AND json_extract(payload_json, '$.previous.status') <> 'closed' ORDER BY rowid DESC LIMIT 1", planId)?.reason === "cover-debt-removed";
  function regrowForDebt(user, accountId, cuts, note, { recut = null, exceptId = "" } = {}) {
    const grown = [];
    for (const [planId, row] of Object.entries(cuts && typeof cuts === "object" ? cuts : {})) {
      const plan = store.get("SELECT total, status, close_rule AS closeRule FROM plans WHERE id = ? AND deleted_at IS NULL AND account_id = ? AND covers_balance = 1", planId, accountId);
      const amount = plan ? roundMoney(Number(row?.cut) || 0) : 0;
      if (!plan || !(amount > 0.005 || row?.closed) || waivesRemaining(plan)) continue;
      if (plan.status === "closed" && (row.closed || closedByRemoval(planId))) {
        store.run("UPDATE plans SET status = 'active', closed_at = NULL, updated_by = ?, updated_at = ? WHERE id = ?", user.id, now(), planId);
        audit(user, "plan.updated", planId, { previous: { status: "closed", total: plan.total }, status: "active", reason: "cover-debt-restored", note });
      }
      if (growForInvoice(user, planId, amount, roundMoney((Number(plan.total) || 0) + amount), note, { items: Array.isArray(row.items) ? row.items : null, unplanned: Number(row.rest) || 0, freed: Number(row.freed) || 0 })) grown.push({ id: planId, grow: amount });
    }
    const ids = recut?.() || [];
    for (const plan of grown) carryToDeleted(accountId, trimCovers(accountId, user, note, { only: plan.id, limit: plan.grow }), exceptId);
    return [...new Set([...grown.map(plan => plan.id), ...ids])];
  }
  /** Carinin Silinenler'deki en son Borç Yaz'ı. */
  const deletedDebt = (accountId, exceptId = "") => store.get("SELECT id, payload_json AS json FROM trash WHERE restored_at IS NULL AND kind = 'account-entry' AND id <> ? AND json_valid(payload_json) AND json_extract(payload_json, '$.accountId') = ? AND json_extract(payload_json, '$.kind') = 'debt' ORDER BY deleted_at DESC, rowid DESC LIMIT 1", exceptId, accountId);
  // S-258-37 = A: kart, borcu hâlâ Silinenler'de olduğu için büyüyemiyorsa büyüyemeyen pay o borcun kaydına yazılır; borç geri yüklenince karta döner (iki borç hangi sırayla dönerse dönsün).
  function carryToDeleted(accountId, trimmed, exceptId = "") {
    const debt = trimmed.length ? deletedDebt(accountId, exceptId) : null;
    if (!debt) return;
    const payload = JSON.parse(debt.json);
    for (const plan of trimmed) {
      const row = ((payload.cards ||= {})[plan.id] ||= { cut: 0, items: [], rest: 0 });
      row.cut = roundMoney((Number(row.cut) || 0) + plan.cut);
      row.items = [...(row.items || []), ...(plan.items || [])];
      row.rest = roundMoney((Number(row.rest) || 0) + plan.cut - (plan.items || []).reduce((sum, item) => sum + (Number(item.take) || 0), 0));
    }
    store.run("UPDATE trash SET payload_json = ? WHERE id = ?", JSON.stringify(payload), debt.id);
  }
  /** İade silinince (iptal edilince, düzeltilince) büyüyen kart: taksitlendirdiği borç Silinenler'deyse büyümenin karşılıksız payı geri alınır (S-258-37 = A). grown: [{ id, grow }]. */
  function settleGrown(user, accountId, grown, note) {
    if (!grown?.length || !accountId || !deletedDebt(accountId)) return;
    for (const plan of grown) carryToDeleted(accountId, trimCovers(accountId, user, note, { only: plan.id, limit: plan.grow }));
  }
  // Cari adı/telefonu değişince, adı/telefonu eski cariyle aynı olan kartlar da güncellenir (farklı adlı kart dokunulmaz).
  function followAccount(accountId, previous, next) {
    if (previous.name !== next.name) store.run(`UPDATE plans SET ${FREEZE_CLOSE}, name = ?, updated_at = ? WHERE account_id = ? AND name = ?`, next.name, now(), accountId, previous.name);
    if (previous.phone !== next.phone) store.run(`UPDATE plans SET ${FREEZE_CLOSE}, phone = ?, updated_at = ? WHERE account_id = ? AND phone = ?`, next.phone, now(), accountId, previous.phone);
  }
  const countForAccount = accountId => store.get("SELECT COUNT(*) AS n FROM plans WHERE deleted_at IS NULL AND account_id = ?", accountId).n;
  const receiptSeq = () => nextReceipt();

  // ---------- Aktarma (v2.0.8): tablodan ya da Excel'den kart ----------
  // Kartı taksitleriyle açar; Excel'e göre ödenmiş kısım her taksit için bir açılış (devir) kaydıdır: taksiti kapatır,
  // carinin bakiyesine sayılır, Kasa'ya girmez, makbuzu yoktur. Çağıran tek işlem bloğu (store.tx) içinde çağırır.
  // items: [{ dueDate, amount, paid, label }] (vade sırasıyla). Dönüş: { id, openingIds }.
  // v2.0.13: aktarılan (tarihsel) kartın işlem tarihi en geç ilk vadesidir: Kayıt Tarihi bilinmiyorsa ya da ilk
  // vadeden sonraysa ilk vade alınır (vade, kartın işlem tarihinden önce olamaz).
  function scheduledStart(registeredOn, items = []) {
    const firstDue = items.map(item => item.dueDate).filter(Boolean).sort()[0] || "";
    let start = registeredOn && registeredOn <= today() ? registeredOn : today();
    if (firstDue && firstDue < start) start = firstDue;
    return start;
  }
  // v2.0.26 (gözden geçirme G6): aktarılan kart cariye Kayıt Tarihi'nde borç yazar; o gün kapanmış dönemdeyse kişi aktarılmaz,
  // nedeni aktarım raporuna yazılır (önceden bütün aktarım kapıda nedensiz 409 ile duruyordu).
  // S-258-8 = A: tarihi yazılmamış Yeni Borç bugüne yazılır; ilk vade geçmişteyse o güne (vade borçtan önce olamaz).
  const debtDay = firstDue => scheduledStart(today(), /^\d{4}-\d{2}-\d{2}$/.test(text(firstDue)) ? [{ dueDate: text(firstDue) }] : []);
  function lockedStartReason(start) {
    // 2.5.2 D4a tur 2 (BM-DKDV (3); eksik yol — Excel / Sheets taksit yüklemesi, Tablodan Aktar): devredilmiş yıla (≤ devir tabanı) Kayıt Tarihi düşen kart açılmaz.
    const base = period?.devirBase?.() || "";
    if (base && start && start <= base) return `Kartın Kayıt Tarihi (${dayText(start)}; ilk vade ya da kayıt günü) devredilmiş yılda (${base.slice(0, 4)} yılı ${dayText(base)} tarihinde devredildi; hareketleri arşivde); kart açılmadı. Kayıt Tarihi ${dayText(nextDayOfBase(base))} ya da sonrası olmalı.`;
    const lock = period?.lockedUntil?.() || "";
    return lock && start && start <= lock ? `Kartın Kayıt Tarihi (${dayText(start)}; ilk vade ya da kayıt günü) kapatılmış (kilitli) dönemde (${dayText(lock)} ve öncesi); kart açılmadı. Yönetici dönem kilidini açarsa yeniden aktarın.` : "";
  }
  // 2.4.4 (5b) coversBalance: kayda bağlı carinin borcu (ör. "önce cari açın" formundaki Açılış Bakiyesi = kayıttaki Kalan Borç) zaten defterde;
  // kart "Carinin Mevcut Borcu"nu taksitlendirir (covers_balance = 1: carinin defterine ikinci kez borç yazmaz; lib/accounts.mjs). Excel'de ödenmiş
  // kısım carinin bakiyesindedir: açılış (devir) satırı yazılmaz, taksitler ödenmemiş kısımlarıyla kurulur (tamamı ödenmiş taksit kurulmaz).
  function createScheduled(user, input, { importId = "", items: given = [], openingDate = today(), openingNote = "Excel'de ödenmiş", coversBalance = false } = {}) {
    const id = newId("plan");
    const items = coversBalance
      ? given.map(item => ({ ...item, amount: roundMoney((Number(item.amount) || 0) - Math.min(Number(item.paid) || 0, Number(item.amount) || 0)), paid: 0 })).filter(item => item.amount > 0.004)
      : given;
    const total = roundMoney(items.reduce((sum, item) => sum + (Number(item.amount) || 0), 0));
    const registeredOn = scheduledStart(input.registeredOn, items);
    // Kart, taksitleri ve açılış kayıtları tek damga taşır: geri alma denetimi (plan-transfer.mjs) "created_at =
    // updated_at" ile kartın aktarımdan sonra dokunulmadığını anlar; iki ayrı now() milisaniye sınırında ayrışabiliyordu.
    const stamp = now();
    store.run(
      "INSERT INTO plans (id, account_id, ref_no, registered_on, case_key, case_source, case_title, group_id, subgroup_id, name, note, phone, total, status, import_id, covers_balance, created_by, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'active', ?, ?, ?, ?, ?)",
      id, input.accountId || "", input.refNo || nextRef(), registeredOn, input.caseKey || "", input.caseKey ? input.caseSource || currentSource() : "", input.caseKey ? input.caseTitle || input.name : "", input.groupId || null, input.subgroupId || null, String(input.name).slice(0, 160), String(input.note || "").slice(0, 1000), String(input.phone || "").slice(0, 60), total, importId, coversBalance ? 1 : 0, user.id, stamp, stamp,
    );
    const openingIds = [];
    items.slice(0, MAX_ITEMS).forEach((item, index) => {
      const itemId = newId("item");
      store.run("INSERT INTO plan_items (id, plan_id, seq, due_date, amount, note, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)", itemId, id, index + 1, item.dueDate, roundMoney(item.amount), String(item.label || "").slice(0, 200), stamp, stamp);
      const paid = roundMoney(Math.min(Number(item.paid) || 0, Number(item.amount) || 0));
      if (paid > 0.004) {
        const entryId = newId("entry");
        // Excel'de ödenmiş (açılış/devir): Kasa'ya girmez, para satırı değildir.
        store.run("INSERT INTO plan_entries (id, plan_id, item_id, kind, amount, date, note, receipt_no, opening, created_by, created_at) VALUES (?, ?, ?, 'in', ?, ?, ?, NULL, 1, ?, ?)", entryId, id, itemId, paid, openingDate, openingNote, user.id, stamp);
        // Yazılan satırın kendisi denetlenir (gözden geçirme D10).
        bank.assertWrittenNonMoney("plan_entries", entryId);
        openingIds.push(entryId);
      }
    });
    audit(user, "plan.created", id, { name: input.name, total, accountId: input.accountId || "", importId, items: items.length, opening: roundMoney(items.reduce((sum, item) => sum + Math.min(Number(item.paid) || 0, Number(item.amount) || 0), 0)), coversBalance });
    return { id, openingIds, total };
  }
  // Programda kayıt kartından girilmiş tahsilatı karta taşır (Kasa toplamı değişmez: kayıt tahsilatı olarak çıkar, taksit
  // tahsilatı olarak aynı tarih ve tutarla girer; giren kişi ve giriş zamanı korunur). v2.0.26 (A2): ödeme yolu da korunur
  // (önceden kolon yazılmıyor, havale/POS tahsilatı karta nakit olarak geçiyordu). Tanınmayan yol hata verir (B7).
  // v2.1.0 (bank.post op 'move'): taşınan tahsilat kayıt tahsilatının işlem başlığını (event_id) taşır — İşlem No ve yol aynı, olayın
  // kopyasında kaynak tablo plan_entries olur. Olaysız eski tahsilat taşınırken olay alır. Çağıran bank.post işleminin içindedir.
  function adoptPayment(user, planId, payment, itemId = null, fallbackNote = "Kayıt kartından tahsilat") {
    const entryId = newId("entry");
    const method = methodInput(payment.method);
    // GG2 (plan §3.5 K13/7): taşınan tahsilat banka hesabı bağını (fin_ref) taşır; önceden bağ düşüyor, tutar hesaptan Hesabı Atanmamış'a geçiyordu.
    const finRef = bank.keepRef(payment.fin_ref, { method, date: payment.date }).ref;
    store.run(
      "INSERT INTO plan_entries (id, plan_id, item_id, kind, amount, date, note, receipt_no, opening, method, fin_ref, event_id, created_by, created_at, updated_by, updated_at) VALUES (?, ?, ?, 'in', ?, ?, ?, NULL, 0, ?, ?, ?, ?, ?, ?, ?)",
      entryId, planId, itemId, roundMoney(payment.amount), payment.date, String(payment.note || fallbackNote).slice(0, 300), method, finRef,
      bank.eventFor("plan_entries", { kind: "in", date: payment.date, method, opening: 0, cheque_id: "", event_id: payment.event_id || "" }), payment.created_by || user.id, payment.created_at || now(), user.id, now(),
    );
    return entryId;
  }
  // 2.4.4 (5a): kayda bağlı carinin TAKSİT DIŞI tahsilatı karta yazılır (Tablodan Aktar). Yeni para hareketi DEĞİL: aynı para hareketi cari
  // satırından taksit tahsilatı satırına taşınır (bank.post op 'move'; çağıran cari satırını aynı işlemde siler). Tutar, tarih, yol, banka hesabı
  // bağı, işlem başlığı (event_id → İşlem No), giren kişi ve giriş zamanı aynı kalır: carinin bakiyesi (cari 'in' alacağı → kartın 'plan-in'
  // alacağı, aynı cari) ve Kasa / Banka değişmez; K11 (bir olay = bir etkin satır) bank.post'un sonunda denetlenir. Yazım, kayıt tahsilatı
  // taşımasıyla AYNI ortak yazıcıdadır (adoptPayment, K6 izinli listede "yardimci"): para tablosuna ikinci bir ham yazım yeri açılmaz.
  // Karttaki satıra makbuz numarası verilmez; geri alınınca carinin satırı numarasıyla döner.
  const adoptAccountEntry = (user, planId, entry, itemId = null) => adoptPayment(user, planId, entry, itemId, "Cari tahsilatı");
  // Açık veri oturumunda kartı olan kayıtlar (silinmemiş kartlar): takvim bu kişilerin tablodaki ödeme kalemlerini
  // ikinci kez saymaz; aktarma "kartı var" der.
  const linkedCases = source => new Set(store.all("SELECT case_key AS k FROM plans WHERE deleted_at IS NULL AND case_key <> '' AND case_source = ?", source || "").map(row => row.k));

  return { restoreItem, restoreGroup, coverBefore, cutOwnCover, beyondGrowth, leftBefore, isCover, respreadPlan, respreadDiscount, respreadAfter, respreadRestored, lastDiscountedCard, carryDiscounts, discountGuard, discountLeft, assertDiscountBack, assertDiscountDay, assertDiscountEdit, assertDiscountHome, shownTotalsOf, queueSummaryOf, queueLedger: (plan, ledger, queue, day) => withQueue(plan, ledger, queue, day), queueAll: queueOf, uncoveredDebt, invoiceCovers, invoiceShares, assertRestorable, assertRestoredFits, assertCloseOpen, bouncedOf, assertRoom, collectRoom: planId => roomOf(planId)?.left ?? null, closeDayOf, trimCovers, shrinkPlan, shrinkListed, shrinkTail, heldOwnRemaining, cutTargets, settleCoverOnCancel, debtCovers, shrinkForDebt, regrowForDebt, settleGrown, hasOpenCover, hasShrinkableCover, leftOf, signedLeftOf, syncInvoiceCard, cashEntries, dueItems, openItems, fingerprint, ledgerPlansByAccount, list, detail, forCase, entriesForCase, summariesByAccount, forAccount, createForAccount, nameCoverDebts, removeForInvoice, growForInvoice, followAccount, countForAccount, receiptSeq, nextRef, validDistribution: distributionInput, resolveGroups, groupTree, ensureGroup, groupFinder,createScheduled, scheduledStart, lockedStartReason, adoptPayment, adoptAccountEntry, linkedCases };
}
