// 2.5.2 D4b TUR 1 — devri UYGULAYAN iş parçacığı: KOPYADA ÜRET → DOĞRULA (docs/devir/D3-D4-TASARIM.md §4.1 adım 3–7, §4.11; tasarım notu docs/devir/2.5.2-DEVAM/d4b1-tasarim.md).
// Ana iş parçacığı (routes/devir.mjs) bakım kipini açar, devir yedeğini alır, boş alanı denetler ve bu iş parçacığını başlatır; bütün kopya / budama / açılış / değişmez işi BURADA, iki
// çalışma dosyasının KENDİ bağlantılarında yapılır (ana iş parçacığı tek büyük işlem açmaz; olay döngüsü tutulmaz). Canlı dosya yalnız salt okunur bağlantıyla, yalnız VACUUM INTO için
// açılır — yazılmaz. Aşama iletileri { type: "progress", asama }; sonuç { type: "result", ok, sonuc } ya da { ok: false, neden: { kod, ayrinti } } / { ok: false, error }.
// Bütün bağlantılar her yolda kapanır (Windows: çalışma klasörünü ana iş parçacığı siler — açık tutamak kalmamalı, ders 48).
// YALNIZ TEST: workerData.test { kes: aşama (o noktada iş parçacığı ölür — kesinti benzetimi; temizlik çalışmaz), diskDolu: aşama (o noktada SQLITE_FULL), bozGeri: aşama ("degismez":
// değişmezden önce yeni yıl kopyasında bir kasa satırının tutarı değiştirilir — değişmez denetiminin dişi) }. Üretimde verilmez.
import { isMainThread, parentPort, workerData } from "node:worker_threads";
import { createClock } from "../clock.mjs";
import { createStore, openDatabase } from "../db.mjs";
import { createIntegrity } from "../integrity.mjs";
import { createMoneyLines } from "../bank/money-lines.mjs";
import { createBank } from "../bank/post.mjs";
import { createPeriod } from "../period.mjs";
import { createRouter } from "../router.mjs";
import { registerAccountRoutes } from "../../routes/accounts.mjs";
import { registerLedgerRoutes } from "../../routes/ledger.mjs";
import { registerPlanRoutes } from "../../routes/plans.mjs";
import { registerStockRoutes } from "../../routes/stock.mjs";
import { runPreview } from "./plan-worker.mjs";
import { devirReport } from "./report.mjs";
import { balancesOf, floorRowsOf, isDiskFull, makeWorkCopies, measureInvariants, prepareArchive, pruneNewYear, tableCountsOf, writeOpenings } from "./apply.mjs";
import path from "node:path";
import { doubtfulAboveBalance, renewNewYear, returnStopsOf, sessionDiff } from "./renew.mjs";
import { doubtfulState } from "../bank/doubtful.mjs";
import { collectHistory, writeHistory } from "./history.mjs";
import { createObligationInput } from "../obligation-input.mjs";
import * as queue from "../obligation-queue.mjs";

const quote = value => `'${String(value).replaceAll("'", "''")}'`;

/** KTA-2 (f): tutmayan değişmezin fark satırlarına cari / ürün adı (cariAd / urunAd) — yalnız ileti verisi; ad okunamazsa boş kalır (ileti kimliği yazmaz). */
export function degismezAdlariEkle(rows, store) {
  const nameOf = (sql, id) => {
    try {
      return String(store.get(sql, id)?.name || "");
    } catch {
      return "";
    }
  };
  const cariOf = key => String(key || "").split("|")[2] || "";
  for (const row of rows) {
    const a = row.ayrinti;
    if (!a) continue;
    for (const diff of [...(a.farklar || []), ...(a.hesaplar || [])]) {
      const cari = cariOf(diff.anahtar);
      if (cari && diff.cariAd === undefined) diff.cariAd = nameOf("SELECT name FROM accounts WHERE id = ?", cari);
    }
    for (const item of a.urunler || []) if (item.urun && item.urun !== "*" && item.urunAd === undefined) item.urunAd = nameOf("SELECT name FROM stock_items WHERE id = ?", item.urun);
  }
}

/**
 * 2.5.8 ET-55 (S-258-41 = B): 128 Şüpheli Ticari Alacaklar'ı tutmayan carinin, devirle bağı boşalan (faturası yeni yıla kalem olarak geçmeyen) Kapatılacak Fatura'lı yeni yıl tahsilatları ve çekleri —
 * iletinin çaresi: [{ cari, tur ("in" | "cheque" | "note"), no, tutarMinor, tarih, faturaNo, engel }]. engel: evrakın bağı bu hâliyle değişmez — "banka" tahsilde, "islem" tahsil / ciro edilmiş. Canlı dosyada bugün tamamı şüpheliden düşen satırın bağı farkı doğuramaz, yazılmaz. Salt okunur.
 */
export function bagliParalar(bozuk, plan, store) {
  const cariler = new Set(bozuk.flatMap(row => row.ayrinti?.farklar || []).map(diff => String(diff.anahtar || "").split("|")).filter(([hesap, , cari]) => hesap === "128" && cari).map(([, , cari]) => cari));
  if (!cariler.size) return [];
  const { allocations } = doubtfulState(store, { parties: [...cariler] });
  const out = [];
  for (const bag of plan.newYear.baglar) {
    if (bag.yeniHedef || bag.alan !== "invoice_id" || !["account_entries", "cheque_events"].includes(bag.tablo)) continue;
    const row = bag.tablo === "account_entries"
      ? store.get("SELECT e.id, e.account_id AS cari, a.name AS ad, 'in' AS tur, e.receipt_no AS no, e.amount AS tutar, e.date AS tarih FROM account_entries e JOIN accounts a ON a.id = e.account_id WHERE e.id = ? AND e.kind = 'in' AND e.source = '' AND e.doubtful_skip <> 1", bag.satir)
      : store.get("SELECT e.id, c.account_id AS cari, a.name AS ad, c.instrument AS tur, c.serial_no AS no, c.amount AS tutar, v.date AS tarih, CASE WHEN EXISTS (SELECT 1 FROM cheque_collections k WHERE k.cheque_id = c.id AND k.status = 'pending') THEN 'banka' WHEN (SELECT COUNT(*) FROM cheque_events x WHERE x.cheque_id = c.id) > 1 THEN 'islem' ELSE '' END AS engel FROM cheque_events v JOIN cheques c ON c.id = v.cheque_id AND c.direction = 'in' AND c.deleted_at IS NULL JOIN accounts a ON a.id = c.account_id JOIN account_entries e ON e.source = 'cheque' AND e.kind = 'credit' AND e.account_id = c.account_id AND e.source_id = c.id WHERE v.id = ? AND v.kind = 'receive'", bag.satir);
    if (!row || !cariler.has(row.cari)) continue;
    const tutarMinor = Math.round(Number(row.tutar) * 100);
    const dusen = (allocations.get(`account:${row.id}`)?.records || []).reduce((sum, item) => sum + item.minor, 0);
    if (dusen < tutarMinor) out.push({ cari: row.ad, tur: row.tur, no: String(row.no || ""), tutarMinor, tarih: row.tarih, faturaNo: bag.arsiv?.no || "", engel: row.engel || "" });
  }
  return out.sort((a, b) => a.cari.localeCompare(b.cari, "tr") || (a.tarih < b.tarih ? -1 : a.tarih > b.tarih ? 1 : 0));
}

export const DEVIR_STEPS = Object.freeze(["kip", "yedek", "alan", "kopya", "plan", "arsiv", "yeni-yil", "degismez"]);

/** Bir kopyanın hizmetleri (lib/integrity-scan-worker.mjs kurulumunun aynısı; yazılabilir bağlantı, arka plan yazıcısı yok). */
export function servicesFor(store, time, { bank = false } = {}) {
  const now = createClock({ time, fixed: true });
  const router = createRouter();
  const services = {};
  const context = { store, now, audit: () => {}, events: null, trash: null, auth: null, bank: null, config: {}, canWriteInBackground: () => true };
  services.period = createPeriod({ store, now });
  services.money = createMoneyLines(store);
  services.plans = registerPlanRoutes(router, { ...context, period: services.period, accounts: () => services.accounts, cheques: () => null, invoices: () => null });
  services.accounts = registerAccountRoutes(router, { ...context, period: services.period, plans: () => services.plans, cheques: () => null });
  services.stock = registerStockRoutes(router, { ...context, period: services.period, accounts: () => services.accounts, plans: () => services.plans });
  services.ledger = registerLedgerRoutes(router, { ...context, period: services.period, accounts: () => services.accounts, integrity: () => null, money: services.money });
  services.integrity = createIntegrity({ store, ledger: () => services.ledger, accounts: () => services.accounts, stock: () => services.stock, plans: () => services.plans, period: () => services.period, money: () => services.money, now });
  if (bank) services.bank = createBank({ store, now });
  services.now = now;
  return services;
}

const diskFull = step => Object.assign(new Error(`database or disk is full (${step})`), { code: "SQLITE_FULL", devirNeden: "disk-dolu" });
const stop = (kod, ayrinti = null) => Object.assign(new Error(kod), { devirNeden: kod, ayrinti });

/** Kopyada üret → doğrula (adım 3–7). Dönüş: sonuç nesnesi (JSON). Hata: devirNeden alanlı Error (çağıran nedeni iletiye çevirir). */
export function runApplyDry({ livePath, workDir, job, time, previewStamp = "", runId, user, companyId = "", test = {}, progress = () => {}, report = null, onPlan = null }) {
  let raporJson = "";
  const step = name => {
    progress(name);
    if (test?.kes === name) process.exit(7);
    if (test?.diskDolu === name) throw diskFull(name);
  };
  const timings = {};
  let lap = performance.now();
  const mark = name => {
    timings[name] = Math.round(performance.now() - lap);
    lap = performance.now();
  };
  const opened = [];
  const open = (file, readOnly = false) => {
    const db = openDatabase(file, { readOnly });
    opened.push(db);
    return db;
  };
  const close = db => {
    try {
      db?.close();
    } catch {
      // zaten kapalı
    }
  };
  try {
    // 3. TEK tutarlı kopya, iki çalışma dosyası.
    const files = makeWorkCopies({ livePath, workDir, openReadOnly: file => open(file, true) });
    mark("kopya");
    step("kopya");
    // 4. Kopyada plan yeniden (D3'ün AYNI işlevi; salt okunur) + budamadan ÖNCEKİ ölçüler (canlının tutarlı kopyası).
    const pristineDb = open(files.yeniYil, true);
    const pristine = createStore(pristineDb);
    const ps = servicesFor(pristine, time);
    let preview;
    let live;
    pristineDb.exec("BEGIN");
    try {
      preview = runPreview({ store: pristine, ledger: ps.ledger, job });
      // 2.5.2 D4c TUR 4 (İş 1 — B1, BM-D4A13-1 (3)): değişmezler Ana Defter'in KARMA yevmiyesini okur (kilitli dönem DONMUŞ satırlardan — planın okuduğu kaynak, plan-reader
      // ledger.book). Önceden güncel kuralla baştan türetme (build) okunuyordu: kilitli dönemi eski kuralla donmuş ve Kural Farkı Düzeltme Fişi'yle düzeltilmiş dosyada fişin
      // düzelttiği fark değişmezlerde İKİ KEZ sayılıyor, devir '519 beklenen 1.800 / bulunan 4.200' ile duruyordu. Donmuş = güncel türetme olan dosyada ikisi aynı.
      const entries = ps.ledger.book({ live: ps.ledger.build() });
      live = {
        balances: balancesOf(entries),
        balancesK: balancesOf(entries, { to: job.K }),
        counts: tableCountsOf(pristine, job.K),
        // KTA-POS2 (göç 67): önceki devrin bekleyen POS izi (stok satışı, devir_role 'pos') miktar değil — okuyucu tablosu.
        stockQty: new Map(pristine.all(`SELECT item_id AS urun, CAST(ROUND(SUM(CASE kind WHEN 'in' THEN qty ELSE -qty END) * 1000) AS INTEGER) AS q FROM stock_moves WHERE date <= ?${pristine.all("PRAGMA table_info(stock_moves)").some(c => c.name === "devir_role") ? " AND devir_role = ''" : ""} GROUP BY item_id`, job.K).map(row => [row.urun, Number(row.q) || 0])),
        lock: ps.period.lockedUntil() || "",
        floorRows: floorRowsOf(pristine, job.K),
      };
    } finally {
      pristineDb.exec("COMMIT");
      close(pristineDb);
    }
    mark("plan");
    const plan = preview.plan;
    if (previewStamp && plan.meta.veriSurumu !== previewStamp) throw stop("on-izleme-bayat", { onceki: previewStamp, simdiki: plan.meta.veriSurumu });
    // 2.5.2 D4a TUR 6 (İş 6): ölçüm için ön denetim / değişmez atlama alanları KALDIRILDI (BM-D4A3-1 (4)).
    if (preview.onDenetim?.durdurur?.length) throw stop("on-denetim", { iletiler: preview.onDenetim.durdurur });
    // 2.5.2 D4c TUR 2 (Devri Yenile): yeni plan ve budamadan önceki numara tabanı satırları çağırana (renew — yeni yıl kopyası yerinde yazılır).
    onPlan?.(plan, live.floorRows);
    step("plan");
    const at = new Date(time).toISOString();
    // 5. Arşiv kopyası.
    const arsivDb = open(files.arsiv);
    const arsivStore = createStore(arsivDb);
    const as = servicesFor(arsivStore, time);
    const arsivSonuc = prepareArchive(arsivStore, as, { K: job.K, plan, runId, companyId, user, at });
    mark("arsiv");
    step("arsiv");
    // 6. Yeni yıl kopyası (TEK işlem).
    const yeniDb = open(files.yeniYil);
    const yeniStore = createStore(yeniDb);
    const ys = servicesFor(yeniStore, time, { bank: true });
    ys.floorRows = live.floorRows;
    const yeniSonuc = yeniStore.tx(() =>
      yeniStore.raw("devir.apply.yeni-yil", () => {
        // 2.5.5 (S-KD3-3 = a): borç sırasının geçmişi budamadan ÖNCE toplanır, açılışlar yazıldıktan sonra yazılır.
        // 2.5.8 ET-07 (S-258-13 = A): iki seçenekte de — "Sadece Bakiyeyi Aktar" da açık kalemleri ve taksit kartlarını taşır, yalnız özet satırı tektir (önceden geçmişi yazılmıyordu).
        const input = createObligationInput({ store: yeniStore });
        const collected = collectHistory(yeniStore, input, job.K);
        const budama = pruneNewYear(yeniStore, job.K, plan, { runId, at, firstAt: job.devirAni });
        if (test?.diskDolu === "budama") throw diskFull("budama");
        const yazim = writeOpenings(yeniStore, ys, { K: job.K, plan, runId, user, at, liveLock: live.lock, firstAt: job.devirAni });
        const gecmis = writeHistory(yeniStore, { input, queue }, { K: job.K, runId, at, collected });
        return { budama, ...yazim, gecmis };
      }),
    );
    mark("yeni-yil");
    step("yeni-yil");
    // YALNIZ TEST: değişmez denetiminin dişi (kopyada bir açılış satırı bozulur).
    if (test?.boz === "kasa") yeniStore.raw("test.boz", () => yeniStore.run("UPDATE cash_entries SET amount = amount + 1 WHERE devir_run <> ''"));
    if (test?.boz === "arsiv") arsivStore.raw("test.boz", () => arsivStore.run("UPDATE cash_entries SET amount = amount + 1 WHERE rowid = (SELECT MAX(rowid) FROM cash_entries)"));
    // 2.5.2 D4a TUR 7 (mutasyon M06'da bulundu): YALNIZ yeni yılın Mutabakat'ını kırmızıya çeviren bozma — K sonrası son evrak bağı var olmayan devir kalemine yönelir (bakiyeler değişmez).
    // (Hedef satır önce ayrı okunur: evrak olayının devir sütunlarına dokunan UPDATE yoktur — devir-d4a4-kilit-istisna kaynak taraması.)
    if (test?.boz === "bag") {
      const target = yeniStore.get("SELECT MAX(rowid) AS r FROM cheque_events WHERE invoice_id <> '' AND devir_run = ''")?.r;
      if (target) yeniStore.raw("test.boz", () => yeniStore.run("UPDATE cheque_events SET invoice_id = 'devir-0000-kalem-inv:yok' WHERE rowid = ?", target));
    }
    // 7. Değişmezler (iki kopyada).
    const writtenRows = {};
    // KTA-POS2 (göç 67): payments'ta artık bekleyen POS izi (kayıt tahsilatı) kalır — 'tablo-sayilari' yazılanı sayar.
    for (const table of ["account_entries", "cash_entries", "stock_moves", "plan_entries", "fin_events", "cheque_events", "vat_openings", "payment_openings", "vat_invoice_openings", "payments"]) writtenRows[table] = Number(yeniStore.get(`SELECT COUNT(*) AS n FROM ${table} WHERE devir_run = ?`, runId).n) || 0;
    writtenRows.devir_history = Number(yeniStore.get("SELECT COUNT(*) AS n FROM devir_history WHERE run_id = ?", runId).n) || 0; // 2.5.5 (göç 69): çalışma kimliği run_id sütununda
    writtenRows.bank_lines = Number(yeniStore.get("SELECT COUNT(*) AS n FROM bank_lines WHERE event_id IN (SELECT id FROM fin_events WHERE devir_run = ?)", runId).n) || 0;
    const measure = (store, services) => {
      store.db.exec("BEGIN");
      try {
        return { store, entries: services.ledger.book({ live: services.ledger.build() }), period: services.period, snapshots: services.ledger.snapshots, integrity: services.integrity.run() };
      } finally {
        store.db.exec("COMMIT");
      }
    };
    const arsivOlcum = measure(arsivStore, as);
    const yeniOlcum = measure(yeniStore, ys);
    const degismezler = measureInvariants({ K: job.K, plan, live, arsiv: arsivOlcum, yeniYil: yeniOlcum, writtenRows });
    mark("degismez");
    step("degismez");
    // 2.5.2 D4b tur 2: Devir Raporu plan ↔ ÖLÇÜM (yeni yılın ölçülmüş açılışı = yeni yıl bakiyesi − canlının K sonrası hareketleri; report.mjs "Plan ↔ Ölçüm Farkı" sütunu). Rapor METNE
    // burada çevrilir (ana iş parçacığı ayrıştırmaz — olay döngüsü; arşiv klasörüne aynen yazılır).
    const later = new Map(live.balances);
    for (const [key, minor] of live.balancesK) later.set(key, (later.get(key) || 0) - minor);
    const measuredOpening = new Map();
    const yeniBalances = balancesOf(yeniOlcum.entries);
    for (const key of new Set([...yeniBalances.keys(), ...later.keys()])) {
      const minor = (yeniBalances.get(key) || 0) - (later.get(key) || 0);
      if (minor) measuredOpening.set(key, minor);
    }
    raporJson = JSON.stringify(devirReport(plan, preview.onDenetim || null, { companyLabel: job.company?.label || "", measured: measuredOpening, preparedBy: job.hazirlayan || "", preparedAt: job.hazirlanma || "" }));
    // Arşivin günlük kipi DELETE (tek dosya; tasarım §4.1 adım 5). Yeni yıl dosyasının günlüğü ana dosyaya işlenir (takasta yanında -wal kalmasın — tur 2, ders 48).
    arsivDb.exec("PRAGMA journal_mode = DELETE");
    yeniDb.exec("PRAGMA wal_checkpoint(TRUNCATE)");
    // 2.5.2 D4a TUR 7 (İş 2): 'bekleyen' sınıfı kalktı — HER değişmez tam denetimdir (kabul alanı rapor biçimi için kalır, hep true).
    const bozuk = degismezler.filter(row => !row.ok);
    // KTA-2 (f) (DEVİR NEDEN DURDU): 'Devir Denetimi Tutmadı' iletisinin verisi — farkın carisi / ürünü ADIYLA (iletiler.mjs degismezFarklari iç kimliği yazmaz). Yalnız tutmayan
    // değişmezin ayrıntısına ad eklenir; değişmezlerin HESABI ve sonucu AYNEN.
    if (bozuk.length) degismezAdlariEkle(bozuk, yeniStore);
    // 2.5.2 D4a TUR 6 (İş 4 (b)): bir değişmez tutmadıysa CANLI dosyanın Mutabakat Testi de ölçülür (salt okunur; yalnız bu durumda — tutan devirde ek süre yok). İleti "Mutabakat Testi'ni
    // çalıştırın" adımını yalnız canlıda da kırmızı varsa yazar. Ölçülemezse null (ileti eski adımı yazar).
    let canliMutabakat = null;
    let bagliPara = [];
    if (degismezler.some(row => !row.ok)) {
      try {
        const liveDb = open(livePath, true);
        const liveStore = createStore(liveDb);
        const ls = servicesFor(liveStore, time);
        liveDb.exec("BEGIN");
        try {
          const checks = ls.integrity.run()?.checks || [];
          canliMutabakat = { kirmizi: checks.filter(check => check.ok === false).map(check => String(check.name || check.title || check.code || "").slice(0, 160)) };
          bagliPara = bagliParalar(bozuk, plan, liveStore);
        } finally {
          liveDb.exec("COMMIT");
          close(liveDb);
        }
      } catch {
        canliMutabakat = null;
      }
    }
    const sonuc = {
      calisma: runId,
      plan: { veriSurumu: plan.meta.veriSurumu, K: plan.meta.K, acilisGunu: plan.meta.acilisGunu, secenek: plan.meta.secenek },
      arsiv: arsivSonuc,
      yeniYil: yeniSonuc,
      tablolar: { canli: live.counts },
      degismezler,
      ...(canliMutabakat ? { canliMutabakat } : {}),
      sureler: timings,
    };
    if (bozuk.length) throw stop("degismez", { degismezler: bozuk, bagliPara, sonuc });
    report?.(raporJson);
    return sonuc;
  } finally {
    for (const db of opened) close(db);
  }
}

/**
 * 2.5.3 MS/UX (dar kontrol dk-msux BULGU 1): düzeltme oturumunda Dönem Kilidi değişince kilitli dönemin defteri oturumda donar (ledger.mjs canWrite); büyük şirkette dondurma sürerken Bitir'e
 * basılırsa koşu yarıda kalır ve oturum dosyasında BEKLER. Burada tamamlanmadan ön denetim 'Dönem Kilidi Dondurması Sürüyor' diye dururdu; yeniden açılan oturumda onu sürdürecek kimse yoktu
 * (çıkmaz). Bekleyen koşu yoksa dosyaya yazılmaz.
 */
function finishSessionFreeze(sessionPath, time) {
  const db = openDatabase(sessionPath);
  try {
    const store = createStore(db);
    const { snapshots } = servicesFor(store, time).ledger;
    if (snapshots.state().pending) store.tx(() => snapshots.finishPendingSync());
  } finally {
    db.close();
  }
}

/**
 * 2.5.2 D4c TUR 2 — DEVRİ YENİLE (docs/devir/2.5.2-DEVAM/d4c2-tasarim.md §B): düzeltilmiş kaynak (sessionPath) ↔ taban (basePath) farkı → devrin kendi yolu (runApplyDry) düzeltilmiş kaynakta
 * (yeni arşiv + yeni plan) → canlı yeni yılın KOPYASINDA yerinde yeniden yazım (renew.mjs renewNewYear) → Mutabakat önce / sonra. Canlı dosya ve arşiv DEĞİŞMEZ (takas ana iş parçacığında).
 * Çıktılar workDir'de: arsiv.sqlite (yeni arşiv), yenile-yeni-yil.sqlite (yeni yıl), yeni-yil.sqlite (devrin kendi çıktısı — yalnız ölçü / KDV detayı; takasa girmez).
 */
export function runRenewDry({ livePath, basePath, sessionPath, workDir, job, time, runId, oldRunId, user, companyId = "", eskiKartlar = [], test = {}, progress = () => {}, report = null }) {
  const opened = [];
  const open = (file, readOnly = false) => {
    const db = openDatabase(file, { readOnly });
    opened.push(db);
    return db;
  };
  try {
    progress("yenile-fark");
    finishSessionFreeze(sessionPath, time);
    const sessionDb = open(sessionPath, true);
    const sessionStore = createStore(sessionDb);
    sessionDb.exec(`ATTACH DATABASE ${quote(basePath)} AS b`);
    const diff = sessionDiff({ sessionStore, K: job.K });
    sessionDb.exec("DETACH DATABASE b");
    if (diff.sema.length) throw stop("yenile-sema", { tablolar: diff.sema });
    // 2.5.4 yenile (S-254-D2-2 = A): valörü Ocak'a düşen Aralık POS'u kendi nedeniyle durur; yanında gerçekten Ocak tarihli kayıt varsa iki neden birlikte.
    const tasinan = diff.tasinan.length ? { kod: "yenile-tasinan-kalem", ayrinti: { kalemler: diff.tasinan } } : null;
    if (diff.kSonrasi.length) throw stop("yenile-k-sonrasi", { tablolar: diff.kSonrasi, kayit: diff.kSonrasiKayit, kayitlar: diff.kSonrasiKayitlar, ek: tasinan ? [tasinan] : [] });
    if (tasinan) throw stop(tasinan.kod, tasinan.ayrinti);
    // Önceki planın bağları (kullanıcının devirden sonra değiştirdiği bağ korunur) — tabanın ön izlemesi (salt okunur).
    progress("yenile-onceki-plan");
    const baseDb = open(basePath, true);
    const baseStore = createStore(baseDb);
    const bs = servicesFor(baseStore, time);
    let oldPlan;
    baseDb.exec("BEGIN");
    try {
      oldPlan = runPreview({ store: baseStore, ledger: bs.ledger, job }).plan;
    } finally {
      baseDb.exec("COMMIT");
    }
    // Devrin kendi yolu düzeltilmiş kaynakta (yeni arşiv; değişmezler).
    let newPlan = null;
    let floorRows = [];
    let sonuc;
    try {
      sonuc = runApplyDry({ livePath: sessionPath, workDir, job, time, runId, user, companyId, test, progress, report, onPlan: (plan, rows) => ((newPlan = plan), (floorRows = rows)) });
    } catch (error) {
      if (!["on-denetim", "degismez"].includes(error?.devirNeden)) throw error;
      // DEVİR NEDEN DURDU: yeni yılda iadesi olan faturanın değişmesi ve şüphelideki faturanın iptali / iadesi aynı Bitir'de yazılır; ancak sonraki Bitir'de çıkmaz.
      const reader = open(livePath, true);
      for (const [name, file] of [["b", basePath], ["s", sessionPath]]) reader.exec(`ATTACH DATABASE ${quote(file)} AS ${name}`);
      const ek = returnStopsOf(createStore(reader), job.K);
      sessionDb.exec(`ATTACH DATABASE ${quote(basePath)} AS b`);
      const supheli = error.devirNeden === "degismez" ? doubtfulAboveBalance(sessionStore, job.K) : [];
      throw Object.assign(error, { ayrinti: { ...error.ayrinti, ek, ...(supheli.length ? { supheli } : {}) } });
    }
    // Yeni yıl: canlının tutarlı kopyası, yerinde yeniden yazım (TEK işlem).
    progress("yenile-yeni-yil");
    const target = path.join(workDir, "yenile-yeni-yil.sqlite");
    const liveDb = open(livePath, true);
    try {
      liveDb.exec(`VACUUM INTO ${quote(target)}`);
    } finally {
      liveDb.close();
    }
    const nyDb = open(target);
    const nyStore = createStore(nyDb);
    const ns = servicesFor(nyStore, time, { bank: true });
    ns.floorRows = floorRows;
    const redsOf = () => {
      nyDb.exec("BEGIN");
      try {
        return (ns.integrity.run()?.checks || []).filter(check => check.ok === false).map(check => String(check.name || check.title || check.code || "").slice(0, 160));
      } finally {
        nyDb.exec("COMMIT");
      }
    };
    const before = redsOf();
    nyDb.exec(`ATTACH DATABASE ${quote(basePath)} AS b`);
    nyDb.exec(`ATTACH DATABASE ${quote(sessionPath)} AS s`);
    nyDb.exec(`ATTACH DATABASE ${quote(path.join(workDir, "yeni-yil.sqlite"))} AS n`);
    const at = new Date(time).toISOString();
    let yenile;
    try {
      yenile = nyStore.tx(() => nyStore.raw("devir.renew.yeni-yil", () => renewNewYear(nyStore, ns, { K: job.K, diff, oldRunId, runId, oldPlan, newPlan, kaynak: { once: baseStore, sonra: sessionStore }, user, at, firstAt: job.devirAni, eskiKartlar })));
    } finally {
      for (const name of ["b", "s", "n"]) nyDb.exec(`DETACH DATABASE ${name}`);
    }
    if (test?.boz === "yenile-kasa") nyStore.raw("test.boz", () => nyStore.run("UPDATE cash_entries SET amount = amount + 1 WHERE devir_run = ?", runId));
    const after = redsOf();
    const yeniKirmizi = after.filter(name => !before.includes(name));
    nyDb.exec("PRAGMA wal_checkpoint(TRUNCATE)");
    if (yeniKirmizi.length) throw stop("yenile-mutabakat", { kirmizi: yeniKirmizi });
    return { ...sonuc, yenile: { fark: { ayarlar: diff.ayarlar, tablolar: Object.fromEntries(Object.entries(diff.tablolar).map(([t, row]) => [t, { eklenen: row.eklenen.length, degisen: row.degisen.length, silinen: row.silinen.length }])) }, ...yenile, mutabakat: { once: before, sonra: after } } };
  } finally {
    for (const db of opened) {
      try {
        db.close();
      } catch {
        // kapalı
      }
    }
  }
}

if (!isMainThread && workerData?.devirYenile) {
  let reply;
  try {
    let raporJson = "";
    const sonuc = runRenewDry({ ...workerData, progress: asama => parentPort.postMessage({ type: "progress", asama }), report: text => (raporJson = text) });
    reply = { type: "result", ok: true, json: JSON.stringify(sonuc), raporJson };
  } catch (error) {
    const kod = error?.devirNeden || (isDiskFull(error) ? "disk-dolu" : "");
    reply = kod
      ? { type: "result", ok: false, neden: { kod, ayrinti: error?.ayrinti ? JSON.parse(JSON.stringify(error.ayrinti)) : null }, message: String(error?.message || "") }
      : { type: "result", ok: false, status: Number(error?.status) || 500, code: error?.code || "", message: String(error?.message || error), stack: String(error?.stack || "") };
  }
  parentPort.postMessage(reply);
}

// 2.5.2 D4c tur 1 — Devri Geri Al'ın "devirden sonra girilen kayıt" sayımı (lib/devir/undo.mjs countAfterDevir; iki dosya salt okunur — olay döngüsü tutulmaz, ders 47).
if (!isMainThread && workerData?.devirGeriAlSay) {
  let reply;
  try {
    const { countAfterDevir } = await import("./undo.mjs");
    reply = { type: "result", ok: true, json: JSON.stringify(countAfterDevir(workerData)) };
  } catch (error) {
    reply = { type: "result", ok: false, message: String(error?.message || error), stack: String(error?.stack || "") };
  }
  parentPort.postMessage(reply);
}

if (!isMainThread && workerData?.devirUygula) {
  let reply;
  try {
    let raporJson = "";
    const sonuc = runApplyDry({ ...workerData, progress: asama => parentPort.postMessage({ type: "progress", asama }), report: text => (raporJson = text) });
    reply = { type: "result", ok: true, json: JSON.stringify(sonuc), raporJson };
  } catch (error) {
    const kod = error?.devirNeden || (isDiskFull(error) ? "disk-dolu" : "");
    reply = kod
      ? { type: "result", ok: false, neden: { kod, ayrinti: error?.ayrinti ? JSON.parse(JSON.stringify(error.ayrinti)) : null }, message: String(error?.message || "") }
      : { type: "result", ok: false, status: Number(error?.status) || 500, code: error?.code || "", message: String(error?.message || error), stack: String(error?.stack || "") };
  }
  parentPort.postMessage(reply);
}
