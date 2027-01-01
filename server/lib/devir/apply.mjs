// 2.5.2 D4b TUR 1 — devri UYGULAYAN kodun birinci yarısı: KOPYADA ÜRET → DOĞRULA (docs/devir/D3-D4-TASARIM.md §4.1 adım 3–7; tasarım notu docs/devir/2.5.2-DEVAM/d4b1-tasarim.md).
// TAKAS YOK (D4b TUR 2): canlı şirket dosyası bu modülde HİÇBİR koşulda açılıp yazılmaz — yalnız salt okunur bağlantıdan VACUUM INTO ile TEK tutarlı kopya alınır; iki çalışma dosyası
// (arsiv.sqlite, yeni-yil.sqlite) bu kopyadan doğar ve her yazım onların KENDİ bağlantısındadır (iş parçacığında — lib/devir/devir-worker.mjs; ana iş parçacığı tek büyük işlem açmaz, §4.11).
// Yazım kümesi D3'ün devir planıdır (lib/devir/plan.mjs buildDevirPlan — "devir planı = yazım kümesi", §3.1): bu modül planı hesaplamaz, yalnız UYGULAR ve sonra iki dosyayı ÖLÇER.
// Tek borç sırası / defter rotası / şüpheli defter türetmesi (D4a TUR 2) BURADA DEĞİŞTİRİLMEZ; onlara bağlı değişmezler ölçülür, "bekleyen" sınıfında raporlanır (§4 tasarım notu).
import { copyFileSync, existsSync, mkdirSync, readdirSync, rmSync, statSync, statfsSync } from "node:fs";
import path from "node:path";
import { randomUUID } from "node:crypto";
import { DEVIR_HISTORY_DAY, DEVIR_TABLE_CLASSES, PLAN_IMPORT_DAY, excelLateSql } from "./plan-reader.mjs";
import { frozenValuationCards } from "../ledger-snapshots.mjs";
import { correctedPricesAt, cutPricesOf, latePricesOf, writeDevirPrices } from "../stock-price.mjs";
import { kalemKunyesi } from "./open-items.mjs";
import { localDayOf } from "../general-ledger.mjs";
import { ARCHIVE_MARK_KEY, DEVIR_YEARS_KEY, devirYearsOfSetting } from "./archives.mjs";
import { pruneVouchersThrough } from "../ledger-vouchers.mjs";
import { pruneThrough } from "../ledger-snapshots.mjs";
import { mergeFloor } from "../number-floor.mjs";
import { assertLines, openingLines } from "../bank/voucher.mjs";
import { newEventId, nextEventNo } from "../bank/event-no.mjs";
import { CASH_OPENING_TEXT } from "../cash-opening.mjs";
import { closeDaySql } from "../accounts.mjs";

// 2.5.2 D4a TUR 5 (2a): hesabı atanmamış alt hesap → ana hesabı (lib/bank/voucher.mjs UNASSIGNED_SUB'un tersi; 102.00 / 108.00 dışındaki "atanmamış" satır — ör. 300 / 309 — yazılmadı listesinde kalır).
const UNASSIGNED_ROLE = Object.freeze({ "102.00": "102", "108.00": "108" });
export const DEVIR_WORK_DIR = "devir-calisma";
export const WORK_FILES = Object.freeze({ arsiv: "arsiv.sqlite", yeniYil: "yeni-yil.sqlite" });
/** Boş alan çarpanı (tasarım §4.1 adım 3): iki çalışma dosyası + budama / göç sırasında günlük payı. */
export const SPACE_FACTOR = 3;
/**
 * 2.5.2 D4b tur 2: 001'in TAKASI için boş alan çarpanı. Yeni yıl açılışta uygulanırken (lib/company-backups.mjs applyStagedRestore) canlının güvenlik yedeği (VACUUM INTO) ve hazırlığın kopyası
 * da yer ister (≈ 2 × dosya) — o anda arşiv, hazırlanan yeni yıl ve canlı da diskte. Yer yetmezse açılışta hazırlık uygulanmaz ve kayıt geri alınır (veri güvende ama devir boşa gider).
 */
export const ROOT_SWAP_SPACE_FACTOR = 5;
const RUN_ID = /^devir-\d{4}-[a-z0-9-]{4,60}$/;
const TABLE = /^[a-z_][a-z0-9_]*$/;

/**
 * Uygulayıcının tablo kuralı (§2 sınıflaması; DEVIR_TABLE_CLASSES ile AYNI tablo kümesi — test/devir-d4b1-sinif.test.mjs ikisinin şemayla eşitliğini denetler; şemaya sınıfsız tablo
 * eklenince test KIRMIZI). arsiv: "aynen" | "budanir" (> K) | "bosaltilir" | "anonim" (WhatsApp içerik / telefon / PDF — B-1) | "evrak" / "supheli" / "kart" / "pos" (sahibinin tarihiyle);
 * yeniYil: "aynen" | "budanir" (≤ K + açılış) | "acik-kalir" (planın açık kümesi kalır) | "alan" (yalnız devir alanı güncellenir) | "fis" / "donmus" (dar işlevler).
 */
export const APPLY_RULES = Object.freeze({
  users: { arsiv: "aynen", yeniYil: "aynen" }, roles: { arsiv: "aynen", yeniYil: "aynen" },
  sessions: { arsiv: "bosaltilir", yeniYil: "aynen" }, mobile_access: { arsiv: "bosaltilir", yeniYil: "aynen" }, mobile_codes: { arsiv: "bosaltilir", yeniYil: "aynen" },
  mobile_devices: { arsiv: "bosaltilir", yeniYil: "aynen" }, mobile_sessions: { arsiv: "bosaltilir", yeniYil: "aynen" },
  settings: { arsiv: "alan", yeniYil: "alan" }, records: { arsiv: "aynen", yeniYil: "aynen" }, overrides: { arsiv: "aynen", yeniYil: "aynen" }, deleted_records: { arsiv: "aynen", yeniYil: "aynen" },
  notes: { arsiv: "aynen", yeniYil: "aynen" }, phones: { arsiv: "aynen", yeniYil: "aynen" }, liens: { arsiv: "aynen", yeniYil: "aynen" }, tasks: { arsiv: "aynen", yeniYil: "aynen" },
  messages: { arsiv: "aynen", yeniYil: "aynen" }, case_notes: { arsiv: "aynen", yeniYil: "aynen" }, source_snapshots: { arsiv: "aynen", yeniYil: "aynen" }, case_documents: { arsiv: "aynen", yeniYil: "aynen" },
  chat_conversations: { arsiv: "aynen", yeniYil: "aynen" }, chat_members: { arsiv: "aynen", yeniYil: "aynen" }, chat_messages: { arsiv: "aynen", yeniYil: "aynen" },
  dataset_rows: { arsiv: "aynen", yeniYil: "aynen" }, dataset_imports: { arsiv: "aynen", yeniYil: "aynen" }, free_sheets: { arsiv: "aynen", yeniYil: "aynen" }, free_rows: { arsiv: "aynen", yeniYil: "aynen" },
  free_cells: { arsiv: "aynen", yeniYil: "aynen" }, free_history: { arsiv: "aynen", yeniYil: "aynen" }, plan_groups: { arsiv: "aynen", yeniYil: "aynen" }, accounts: { arsiv: "aynen", yeniYil: "aynen" },
  stock_items: { arsiv: "aynen", yeniYil: "aynen" }, audit_events: { arsiv: "aynen", yeniYil: "aynen" }, error_log: { arsiv: "aynen", yeniYil: "aynen" }, integrity_log: { arsiv: "aynen", yeniYil: "aynen" }, edoc_usage: { arsiv: "aynen", yeniYil: "aynen" },
  edoc_usage_meta: { arsiv: "aynen", yeniYil: "aynen" }, einvoice_inbox: { arsiv: "aynen", yeniYil: "aynen" }, invoice_repeats: { arsiv: "aynen", yeniYil: "aynen" },
  trade_docs: { arsiv: "aynen", yeniYil: "aynen" }, trade_doc_lines: { arsiv: "aynen", yeniYil: "aynen" }, // 2.5.8 göç 71
  message_sends: { arsiv: "anonim", yeniYil: "aynen" }, wa_batches: { arsiv: "aynen", yeniYil: "aynen" }, wa_jobs: { arsiv: "anonim", yeniYil: "aynen" }, wa_job_pdfs: { arsiv: "anonim", yeniYil: "aynen" },
  maliyet_sekmeler: { arsiv: "aynen", yeniYil: "aynen" }, maliyet_kartlar: { arsiv: "aynen", yeniYil: "aynen" }, maliyet_satirlar: { arsiv: "aynen", yeniYil: "aynen" },
  maliyet_adimlar: { arsiv: "aynen", yeniYil: "aynen" }, maliyet_hucreler: { arsiv: "aynen", yeniYil: "aynen" }, maliyet_basliklar: { arsiv: "aynen", yeniYil: "aynen" },
  staff_members: { arsiv: "aynen", yeniYil: "aynen" }, pos_terminals: { arsiv: "aynen", yeniYil: "aynen" }, pos_rates: { arsiv: "aynen", yeniYil: "aynen" }, fx_rates: { arsiv: "aynen", yeniYil: "aynen" },
  bank_holidays: { arsiv: "aynen", yeniYil: "aynen" }, bank_accounts: { arsiv: "aynen", yeniYil: "alan" }, bank_statements: { arsiv: "aynen", yeniYil: "aynen" },
  bank_statement_lines: { arsiv: "aynen", yeniYil: "aynen" }, bank_matches: { arsiv: "aynen", yeniYil: "aynen" }, request_keys: { arsiv: "aynen", yeniYil: "aynen" },
  backup_meta: { arsiv: "aynen", yeniYil: "aynen" }, edoc_usage_defter: { arsiv: "aynen", yeniYil: "aynen" },
  payments: { arsiv: "budanir", yeniYil: "budanir" }, cash_entries: { arsiv: "budanir", yeniYil: "budanir" }, account_entries: { arsiv: "budanir", yeniYil: "budanir" },
  stock_moves: { arsiv: "budanir", yeniYil: "budanir" }, plan_entries: { arsiv: "budanir", yeniYil: "budanir" }, plan_imports: { arsiv: "budanir", yeniYil: "budanir" },
  fin_events: { arsiv: "budanir", yeniYil: "budanir" }, bank_lines: { arsiv: "budanir", yeniYil: "budanir" }, vat_offsets: { arsiv: "budanir", yeniYil: "budanir" },
  invoice_offsets: { arsiv: "budanir", yeniYil: "budanir" }, invoices: { arsiv: "budanir", yeniYil: "budanir" }, invoice_lines: { arsiv: "budanir", yeniYil: "budanir" },
  ledger_vouchers: { arsiv: "budanir", yeniYil: "fis" }, ledger_voucher_lines: { arsiv: "budanir", yeniYil: "fis" },
  ledger_snapshots: { arsiv: "donmus", yeniYil: "donmus" }, ledger_snapshot_runs: { arsiv: "donmus", yeniYil: "donmus" }, ledger_valuation_cards: { arsiv: "donmus", yeniYil: "donmus" },
  pos_sales: { arsiv: "pos", yeniYil: "acik-kalir" }, pos_items: { arsiv: "pos", yeniYil: "acik-kalir" }, bank_plans: { arsiv: "aynen", yeniYil: "acik-kalir" }, bank_jobs: { arsiv: "aynen", yeniYil: "acik-kalir" },
  trash: { arsiv: "aynen", yeniYil: "aynen" }, cheques: { arsiv: "evrak", yeniYil: "acik-kalir" }, cheque_events: { arsiv: "evrak", yeniYil: "acik-kalir" },
  cheque_collections: { arsiv: "evrak", yeniYil: "acik-kalir" }, doubtful_receivables: { arsiv: "supheli", yeniYil: "acik-kalir" }, doubtful_provisions: { arsiv: "supheli", yeniYil: "acik-kalir" },
  plans: { arsiv: "kart", yeniYil: "alan" }, plan_items: { arsiv: "kart", yeniYil: "aynen" },
  // 2.5.2 D4a tur 2 (göç 58 / 59): KDV açılışı ≤K / >K budanır (yeni yılda açılış); arşiv başvurusu iki dosyada aynen (yeni yıla bu devrin satırları eklenir).
  vat_openings: { arsiv: "budanir", yeniYil: "budanir" }, archive_refs: { arsiv: "aynen", yeniYil: "aynen" },
  // 2.5.2 D4a TUR 6 (göç 60; BM-D4A4-1 (3)): kayıt tahsilatı alt defterinin (336.90) devir açılışı — KDV açılışı gibi ≤K / >K budanır (yeni yılda yeniden açılış).
  payment_openings: { arsiv: "budanir", yeniYil: "budanir" },
  // 2.5.2 D4a TUR 6 (göç 63): KDV Özeti detayının devir açılışı — date = KDV günü; arşivde > K budanır (fatura arşivde AYNEN), yeni yılda ≤ K budanır (bir önceki devrin satırları).
  vat_invoice_openings: { arsiv: "budanir", yeniYil: "budanir" },
  // 2.5.2 D4a TUR 6 (göç 61; S-D4B1-1): ürün kartı fiyat geçmişi iki dosyada aynen (arşivin kart fiyatı K fiyatına çekilir — prepareArchive; geçmişe yazmaz).
  stock_price_history: { arsiv: "aynen", yeniYil: "aynen" },
  // 2.5.5 (göç 69): devrin borç sırası geçmişi — önceki devrin satırları arşivde kalır, yeni yılda budanır (yerine bu devrinkiler).
  devir_history: { arsiv: "budanir", yeniYil: "budanir" },
});

/**
 * Şemanın tabloları ↔ iki sınıf listesi (planın DEVIR_TABLE_CLASSES'ı ve uygulayıcının APPLY_RULES'u). Dönüş: { kuralsiz (şemada var, uygulayıcı kuralı yok), sinifsiz (şemada var, plan
 * sınıfı yok), fazla (kuralı var, şemada yok — göç öncesi dosyada olağan) }. Boş değilse devir uygulanmaz (değişmez "tablo-kurali"); yeni tablo eklenince test KIRMIZI.
 */
export function tableRuleProblems(tables) {
  const names = new Set([...tables].filter(name => !String(name).startsWith("sqlite_")));
  return {
    kuralsiz: [...names].filter(name => !Object.hasOwn(APPLY_RULES, name)).sort(),
    sinifsiz: [...names].filter(name => !Object.hasOwn(DEVIR_TABLE_CLASSES, name)).sort(),
    fazla: Object.keys(APPLY_RULES).filter(name => !names.has(name)).sort(),
  };
}

const has = (store, table) => Boolean(store.get("SELECT 1 AS found FROM sqlite_master WHERE type = 'table' AND name = ?", table));
const hasColumn = (store, table, column) => store.all(`PRAGMA table_info(${table})`).some(row => row.name === column);
const quote = value => `'${String(value).replaceAll("'", "''")}'`;
export const nextDayOf = day => {
  const date = new Date(`${day}T00:00:00Z`);
  date.setUTCDate(date.getUTCDate() + 1);
  return date.toISOString().slice(0, 10);
};
export const dayBeforeOf = day => {
  const date = new Date(`${day}T00:00:00Z`);
  date.setUTCDate(date.getUTCDate() - 1);
  return date.toISOString().slice(0, 10);
};
const changes = result => Number(result?.changes) || 0;

/** Çalışma kimliği: devir-<yıl>-<benzersiz>. Klasör adı da odur (Windows'ta açılır — ders 33). */
export const newRunId = year => `devir-${year}-${randomUUID().slice(0, 8)}`;
export const isRunId = value => RUN_ID.test(String(value || ""));
export const workRootOf = companyDataDir => path.join(companyDataDir, DEVIR_WORK_DIR);
export function workDirOf(companyDataDir, runId) {
  if (!isRunId(runId)) throw new TypeError("devir çalışma kimliği geçersiz");
  return path.join(workRootOf(companyDataDir), runId);
}

/** Çalışma klasörünü siler — YALNIZ kendi tam yolu (ders 36); Windows'ta tutulan dosyada yeniden denemeli (rmSync maxRetries; ders 48). Dönüş: silindi mi. */
export function removeWorkDir(dir) {
  const root = path.dirname(path.resolve(dir));
  if (path.basename(root) !== DEVIR_WORK_DIR || !isRunId(path.basename(dir))) throw new TypeError(`devir çalışma klasörü değil: ${dir}`);
  rmSync(dir, { recursive: true, force: true, maxRetries: 8, retryDelay: 100 });
  return !existsSync(dir);
}
/** Önceki çalışmadan kalan bütün çalışma klasörleri (kesinti / süreç ölümü — tasarım §4.2). keep: silinmeyecek kimlikler. Dönüş: silinen adlar. */
export function cleanStaleWork(companyDataDir, { keep = new Set(), log = null } = {}) {
  const root = workRootOf(companyDataDir);
  let names = [];
  try {
    names = readdirSync(root, { withFileTypes: true }).filter(entry => entry.isDirectory() && isRunId(entry.name)).map(entry => entry.name);
  } catch {
    return [];
  }
  const removed = [];
  for (const name of names) {
    if (keep.has(name)) continue;
    try {
      if (removeWorkDir(path.join(root, name))) removed.push(name);
    } catch (error) {
      log?.warn?.(`Yarıda kalan devir çalışma klasörü silinemedi (${name}): ${error.message}`);
    }
  }
  return removed;
}

/** Dosya + -wal boyu (bayt). */
export function dataFileBytes(file) {
  let total = 0;
  for (const name of [file, `${file}-wal`]) {
    try {
      total += statSync(name).size;
    } catch {
      // yok
    }
  }
  return total;
}
/** Boş alan denetimi (tasarım §4.1 adım 3). free: test için verilen bayt (YALNIZ TEST). Dönüş: { ok, free, need }. */
export function checkFreeSpace({ dir, need, free = null }) {
  let available = free;
  if (available === null || available === undefined) {
    const stats = statfsSync(dir);
    available = Number(stats.bavail) * Number(stats.bsize);
  }
  return { ok: available >= need, free: available, need };
}
export { isDiskFull } from "../db.mjs";

/**
 * TEK tutarlı kopya ve ondan iki çalışma dosyası (tasarım §4.1 adım 3; G1.3 canlı dosya değişmez). openReadOnly: (yol) → salt okunur bağlantı (canlının VACUUM INTO'su; WAL anlık
 * görüntüsü). Dönüş: { arsiv, yeniYil } yolları.
 */
export function makeWorkCopies({ livePath, workDir, openReadOnly }) {
  mkdirSync(workDir, { recursive: true });
  const arsiv = path.join(workDir, WORK_FILES.arsiv);
  const yeniYil = path.join(workDir, WORK_FILES.yeniYil);
  const source = openReadOnly(livePath);
  try {
    source.exec(`VACUUM INTO ${quote(arsiv)}`);
  } finally {
    source.close();
  }
  copyFileSync(arsiv, yeniYil);
  return { arsiv, yeniYil };
}

// ---------- Tablo sayıları (değişmez Y2) ----------
/** Her tablonun satır sayısı; B / A tablolarında DEVIR_TABLE_CLASSES'ın tarih ifadesiyle ≤K ve >K. */
export function tableCountsOf(store, K) {
  const out = {};
  for (const { name } of store.all("SELECT name FROM sqlite_master WHERE type = 'table' AND name NOT LIKE 'sqlite_%' ORDER BY name")) {
    const spec = DEVIR_TABLE_CLASSES[name];
    const total = Number(store.get(`SELECT COUNT(*) AS n FROM ${name}`).n) || 0;
    if (spec?.date) {
      const before = Number(store.get(`SELECT COUNT(*) AS n FROM ${name} t WHERE COALESCE(${spec.date}, '') <= ?`, K).n) || 0;
      out[name] = { toplam: total, kOncesi: before, kSonrasi: total - before };
      // 2.5.2 D4a TUR 10 (7a): K'den sonra yüklenmiş Excel açılışı (>K tarihli) arşivde de KALIR — arşiv beklentisine eklenir (devirsiz / bu satırı olmayan dosyada alan yok).
      if (name === "plan_entries" && hasColumn(store, "plan_entries", "devir_run") && hasColumn(store, "plans", "import_id")) {
        const late = Number(store.get(`SELECT COUNT(*) AS n FROM plan_entries t WHERE ${excelLateSql("t", "?1")}`, K).n) || 0;
        if (late) out[name].excelIz = late;
      }
    } else out[name] = { toplam: total };
  }
  return out;
}

// ---------- ARŞİV kopyası (≤K) — tasarım §4.1 adım 5 ----------
/**
 * >K satırları budar (sınıf tablosu). Evrak / şüpheli / kart / POS sahibinin tarihiyle; ≤K evrakın durumu K'deki son olaydan geri kurulur; K'den sonra kapanan şüpheli kayıt ve kartın
 * kapanışı geri alınır (arşivde o anki hâl). Dokunulmaz tablolara dokunulmaz. Dış işlemin içinde. Dönüş: { tablo: silinen satır }.
 */
export function pruneArchive(store, K) {
  const out = {};
  const del = (table, sql, ...args) => {
    if (!has(store, table)) return;
    out[table] = (out[table] || 0) + changes(store.run(sql, ...args));
  };
  // Çocuklar önce (sahibin tarihiyle).
  del("invoice_lines", "DELETE FROM invoice_lines WHERE invoice_id IN (SELECT id FROM invoices WHERE issue_date > ?)", K);
  del("invoices", "DELETE FROM invoices WHERE issue_date > ?", K);
  del("bank_lines", "DELETE FROM bank_lines WHERE event_id IN (SELECT id FROM fin_events WHERE date > ?)", K);
  // K'den SONRA ters kaydedilmiş ≤K banka işlemi K'de etkindi (ters kaydı arşive girmez): durum geri kurulur (100 bin verisinde ölçüldü — Mutabakat "ters kaydı yok").
  if (has(store, "fin_events") && hasColumn(store, "fin_events", "reversed_by")) {
    out["fin_events.durum"] = changes(store.run(
      "UPDATE fin_events SET status = 'active', reversed_by = '' WHERE status = 'reversed' AND date <= ? AND reversed_by IN (SELECT id FROM fin_events WHERE date > ?)",
      K, K,
    ));
  }
  for (const table of ["payments", "cash_entries", "account_entries", "stock_moves", "fin_events", "vat_offsets", "invoice_offsets", "vat_openings", "payment_openings", "vat_invoice_openings"]) del(table, `DELETE FROM ${table} WHERE date > ?`, K);
  // 2.5.2 D4a TUR 10 (7a; BM-D4A9-4 (3)): K'den sonra yüklenmiş, Kayıt Tarihi ≤K kartın Excel açılışı K'de ödenmiştir (genel defter ve cari defter Kayıt Tarihi'nde sayar) → arşivde KALIR.
  if (has(store, "plan_entries")) {
    const late = hasColumn(store, "plan_entries", "devir_run") && hasColumn(store, "plans", "import_id") ? ` AND NOT ${excelLateSql("plan_entries", "?1")}` : "";
    del("plan_entries", `DELETE FROM plan_entries WHERE date > ?1${late}`, K);
  }
  del("plan_imports", `DELETE FROM plan_imports WHERE ${PLAN_IMPORT_DAY} > ?`, K);
  del("devir_history", `DELETE FROM devir_history WHERE ${DEVIR_HISTORY_DAY} > ?`, K);
  if (has(store, "ledger_vouchers")) {
    const pruned = pruneVouchersThrough(store, K, { keep: "through" });
    out.ledger_vouchers = pruned.ledger_vouchers;
    out.ledger_voucher_lines = pruned.ledger_voucher_lines;
  }
  // Evrak: K'den sonra alınan / verilen evrak (olay, tahsile verme ile); ≤K evrakın K sonrası olayları ve tahsile vermeleri.
  if (has(store, "cheques")) {
    del("cheque_collections", "DELETE FROM cheque_collections WHERE cheque_id IN (SELECT id FROM cheques WHERE issue_date > ?) OR given_date > ?", K, K);
    del("cheque_events", "DELETE FROM cheque_events WHERE cheque_id IN (SELECT id FROM cheques WHERE issue_date > ?) OR date > ?", K, K);
    del("cheques", "DELETE FROM cheques WHERE issue_date > ?", K);
    // K'den sonra kapanan (tahsil / geri alma / karşılıksız) tahsile verme K'de bankada tahsildeydi (100 bin verisinde ölçüldü — >K "cheque-withdraw" maddesi, Mutabakat "kapatan olay yok").
    if (hasColumn(store, "cheque_collections", "closed_date")) out["cheque_collections.durum"] = changes(store.run("UPDATE cheque_collections SET status = 'pending', closed_date = '', close_event_id = '' WHERE status <> 'pending' AND closed_date > ?", K));
    // Kalan evrakın durumu = K'deki son olayın vardığı durum (olay sırası tarih, yazım anı, rowid — ekranların sırası; önceki devrin satırı gününün ilk olayı — plan-reader.mjs chequesAt ile aynı).
    const last = column => `(SELECT e.${column} FROM cheque_events e WHERE e.cheque_id = cheques.id ORDER BY e.date DESC, e.kind = 'devir', e.created_at DESC, e.rowid DESC LIMIT 1)`;
    // Önceki devrin olayı bankadaki evrakta "bank" yazar; evrakın kendi durumu portföydür (bankada oluşu cheque_collections'ta).
    const lastStatus = `REPLACE(${last("to_status")}, 'bank', 'portfolio')`;
    out["cheques.durum"] = changes(store.run(
      `UPDATE cheques SET status = ${lastStatus}, status_date = ${last("date")}
        WHERE EXISTS (SELECT 1 FROM cheque_events e WHERE e.cheque_id = cheques.id) AND (status <> ${lastStatus} OR status_date > ?)`,
      K,
    ));
  }
  if (has(store, "doubtful_receivables")) {
    del("doubtful_provisions", "DELETE FROM doubtful_provisions WHERE doubtful_id IN (SELECT id FROM doubtful_receivables WHERE date > ?) OR date > ?", K, K);
    del("doubtful_receivables", "DELETE FROM doubtful_receivables WHERE date > ?", K);
    out["doubtful_receivables.kapanis"] = changes(store.run("UPDATE doubtful_receivables SET status = 'open', closed_date = '', close_event_id = '' WHERE status <> 'open' AND closed_date > ?", K));
  }
  if (has(store, "plans")) {
    const later = "SELECT id FROM plans WHERE COALESCE(registered_on, '') > ?";
    del("plan_entries", `DELETE FROM plan_entries WHERE plan_id IN (${later})`, K);
    del("plan_items", `DELETE FROM plan_items WHERE plan_id IN (${later})`, K);
    del("plans", "DELETE FROM plans WHERE COALESCE(registered_on, '') > ?", K);
    // K'den sonra kapatılan kart K'de açıktı: kapanış günü programın TANIMIYLA (lib/accounts.mjs closeDaySql — closed_at, eski kartta son güncelleme günü; D3 okuyucusuyla aynı) > K ise
    // kart arşivde açık (100 bin verisinde ölçüldü: yalnız closed_at boşaltmak >K "plan-close" maddesini son güncelleme gününe taşıyordu).
    if (hasColumn(store, "plans", "closed_at") && hasColumn(store, "plans", "registered_on")) {
      out["plans.kapanis"] = changes(store.run(`UPDATE plans SET status = 'active', closed_at = NULL WHERE status = 'closed' AND substr(${closeDaySql("plans")}, 1, 10) > ?`, K));
    }
  }
  if (has(store, "pos_sales")) {
    del("pos_items", "DELETE FROM pos_items WHERE sale_id IN (SELECT id FROM pos_sales WHERE date > ?)", K);
    del("pos_sales", "DELETE FROM pos_sales WHERE date > ?", K);
    // K'den sonra bankaya geçen kalem arşivde (K'de) bekleyendir.
    out["pos_items.durum"] = changes(store.run("UPDATE pos_items SET status = 'pending', settled_on = '', event_id = '' WHERE status <> 'pending' AND settled_on > ?", K));
  }
  return out;
}

/** Arşivin ortak katman / KVKK hazırlığı (oturum, mobil boşaltılır; WhatsApp içerik / telefon / PDF anonim ize — B-1; örnek kimliği yenilenir — G8). */
export function scrubArchive(store) {
  const out = {};
  for (const table of ["sessions", "mobile_access", "mobile_codes", "mobile_devices", "mobile_sessions"]) if (has(store, table)) out[table] = changes(store.run(`DELETE FROM ${table}`));
  if (has(store, "wa_job_pdfs")) out.wa_job_pdfs = changes(store.run("DELETE FROM wa_job_pdfs"));
  // PDF'in kendisi 2.4.9 B3'ten beri wa_job_pdfs'te (yukarıda silindi); iş satırının eski PDF sütununa dokunulmaz (göç dışında anılmaz — test/whatsapp-b3-pdf-249.test.mjs T8).
  if (has(store, "wa_jobs")) out.wa_jobs = changes(store.run("UPDATE wa_jobs SET phone_e164 = '', params_json = '[]', pdf_name = '' WHERE phone_e164 <> '' OR params_json <> '[]' OR pdf_name <> ''"));
  if (has(store, "message_sends")) out.message_sends = changes(store.run("UPDATE message_sends SET phone = '', body = '' WHERE phone <> '' OR body <> ''"));
  return out;
}

const setSetting = (store, key, value, at) =>
  store.run("INSERT INTO settings (key, value, updated_at) VALUES (?, ?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = excluded.updated_at", key, value, at);
const settingOf = (store, key) => store.get("SELECT value FROM settings WHERE key = ?", key)?.value ?? "";

/**
 * Arşiv kopyasının bütün adımı (tasarım §4.1 adım 5): (kilit ≥ K ise) kilit K−1'e geri çekilir → >K budama → kapanış fişleri kilitle AYNI işlemde (postAll lockThrough: kilit + freezeSync)
 * → arşiv işareti, oturum / mobil / WhatsApp hazırlığı, örnek kimliği. services: devir-worker.mjs servicesFor(store). Dönüş: { budama, hazirlik, fisler, kilit }.
 */
export function prepareArchive(store, services, { K, plan, runId, companyId = "", user, at }) {
  const { period, ledger } = services;
  const out = {};
  const before = period.lockedUntil() || "";
  // 2.5.8: kilitli yılın saklanan ürün kartları (S236 = A; plan ve yeni yılın açılışı onları okur). Kilit aşağıda geri çekilince K kapsamdan çıkar, artık okunamaz.
  const frozen = frozenValuationCards(store);
  const kept = (K <= frozen.cover && frozen.runs.find(run => run.from < K && K <= run.through)?.cards) || new Map();
  if (before && before >= K) {
    // C2 §11 (D4): kilit önceden K'de (ya da sonrasında) ise kapanış fişi yazılamaz — kopyada önce kilit K'den önceki güne çekilir (yalnız (K−1, K] yeniden donar).
    const back = dayBeforeOf(K);
    store.tx(() => {
      period.setLock(back);
      ledger.snapshots.lockChanged({ previous: before, next: back, user, reason: "devir", sync: true });
    });
    out.kilitGeriCekildi = { onceki: before, yeni: back };
  }
  out.budama = store.tx(() => store.raw("devir.apply.arsiv", () => pruneArchive(store, K)));
  // 2.5.2 D4a TUR 6 (S-D4B1-1 = A): arşivin ürün kartları K günü sonundaki fiyatı taşır (planın değerlemesi — plan-reader cardPricesAtCut — ile aynı); kapanışla dondurulan kartlar da
  // K günününkü olur, arşivin raporları kapanış fişleriyle aynı değeri okur. updated_at değişmez → fiyat geçmişine (göç 61 tetikleyicisi) yazılmaz. Yalnız ARŞİV kopyası.
  const cutPrices = cutPricesOf(store, K);
  // Yalnız değeri KARTTAN gelen ürüne: içinde yılın faturalı alışı ya da açılışı olan ürünün açılışı alışların ortalamasıdır (planın dayanağı), kilitteki kart fiyatı ona girmez.
  const averaged = new Set((plan.newYear?.stok || []).filter(row => row.dayanak === "ortalama").map(row => row.urun));
  for (const [id, card] of kept) if (!averaged.has(id)) cutPrices.set(id, card.unitPrice);
  // Arşivin kartları bu fiyatlarla donar (stock-price.mjs lockPricesOf devrin kestiği günde bunları okur; yeni yılda elle yazılan fiyat arşive girmez).
  store.tx(() => store.raw("devir.apply.arsiv", () => writeDevirPrices(store, K, cutPrices, at)));
  if (cutPrices.size) {
    out.kartFiyatiK = store.tx(() => store.raw("devir.apply.arsiv", () => {
      const update = store.db.prepare("UPDATE stock_items SET unit_price = ? WHERE id = ?");
      let n = 0;
      for (const [id, price] of cutPrices) n += changes(update.run(price, id));
      // Kilitten sonra Hizmet'e / Ürün'e çevrilen ya da silinmişken geri yüklenen kart da arşivde kilitteki hâliyledir.
      const asLocked = store.db.prepare("UPDATE stock_items SET kind = ?, deleted_at = COALESCE(?, deleted_at) WHERE id = ?");
      for (const [id, card] of kept) asLocked.run(card.kind, card.deletedAt && localDayOf(card.deletedAt) <= K ? card.deletedAt : null, id);
      return n;
    }));
  }
  const closing = (plan.archive?.kapanisFisleri || []).map(voucher => ({
    type: voucher.type, cls: voucher.journalClass, date: voucher.date, description: voucher.description, source: `devir:${runId}`, requestKey: `${runId}:${voucher.kod}`, lines: voucher.lines,
  }));
  if (closing.length) out.fisler = ledger.vouchers.postAll(user, closing, { lockThrough: K }).map(item => ({ id: item.id, no: item.noText, tarih: item.date, tutarMinor: item.totalMinor }));
  else {
    out.fisler = [];
    store.tx(() => {
      const previous = period.lockedUntil() || "";
      if (previous !== K) {
        period.setLock(K);
        ledger.snapshots.lockChanged({ previous, next: K, user, reason: "devir", sync: true });
      }
    });
  }
  out.hazirlik = store.tx(() =>
    store.raw("devir.apply.arsiv", () => {
      const scrub = scrubArchive(store);
      setSetting(store, ARCHIVE_MARK_KEY, JSON.stringify({ companyId, year: String(K.slice(0, 4)), cutoff: K, runId, createdAt: at }), at);
      setSetting(store, "meta.instanceId", `arsiv-${randomUUID()}`, at);
      return scrub;
    }),
  );
  out.kilit = period.lockedUntil() || "";
  return out;
}

// ---------- YENİ YIL kopyası (>K + açılışlar) — tasarım §4.1 adım 6 ----------
/** KDV Özeti detayının devir açılışı (göç 63): KDV günü K'den sonra olan ≤K faturaların fatura × oran satırları. Tablo / sütun yoksa 0. Dönüş: yazılan satır sayısı. */
function keepVatDetail(store, K, { runId, at }) {
  if (!has(store, "vat_invoice_openings") || !has(store, "invoices") || !has(store, "invoice_lines") || !hasColumn(store, "invoices", "vat_period")) return 0;
  const vatDay = "(CASE WHEN i.kind = 'purchase' AND i.vat_period <> '' AND i.vat_period <> substr(i.issue_date, 1, 7) THEN i.vat_period || '-01' ELSE i.issue_date END)";
  const party = hasColumn(store, "invoices", "party_json") ? "COALESCE(json_extract(i.party_json, '$.name'), '')" : "''";
  return changes(
    store.run(
      `INSERT INTO vat_invoice_openings (id, invoice_id, invoice_no, invoice_date, party, kind, date, rate, net, vat, withheld, head_vat, head_withheld, devir_run, created_at)
       SELECT 'devir-kdv:' || i.id || ':' || l.vat_rate, i.id, COALESCE(i.number, ''), i.issue_date, ${party}, i.kind, ${vatDay}, l.vat_rate, SUM(l.net * i.rate), SUM(l.vat * i.rate),
              SUM(l.withheld * i.rate),
              CASE WHEN ROW_NUMBER() OVER (PARTITION BY i.id ORDER BY l.vat_rate) = 1 THEN i.try_vat ELSE 0 END,
              CASE WHEN ROW_NUMBER() OVER (PARTITION BY i.id ORDER BY l.vat_rate) = 1 THEN i.try_withheld ELSE 0 END, ?, ?
       FROM invoice_lines l JOIN invoices i ON i.id = l.invoice_id AND i.status = 'issued'
       WHERE i.issue_date <= ? AND ${vatDay} > ? GROUP BY i.id, l.vat_rate`,
      runId,
      at || new Date().toISOString(),
      K,
      K,
    ),
  );
}
/**
 * KTA-X: K'de bankaya geçmemiş POS kayıtlarının (plan-reader.mjs POS_CARRY_SALES_SQL — budamanın 'done' tümleyeni) yeni yılda kalan izini işaretler: modül satırı (account_entries — devir_role
 * 'pos'; plan_entries) ve işlem başlığı (fin_events) devir_run = bu devir. Önceki devrin izi bu devirde yeniden işaretlenir (iki yıla yayılan bekleyen kayıt). Dönüş: işaretlenen satır.
 */
function keepPosTrace(store, K, runId) {
  if (!has(store, "pos_sales") || !has(store, "pos_items") || !has(store, "fin_events") || !hasColumn(store, "fin_events", "devir_run")) return 0;
  const events = `SELECT s.event_id FROM pos_sales s WHERE s.date <= ?1 AND EXISTS (SELECT 1 FROM pos_items i WHERE i.sale_id = s.id AND (i.status = 'pending' OR i.settled_on > ?1))`;
  let n = 0;
  if (has(store, "account_entries") && hasColumn(store, "account_entries", "devir_role")) {
    n += changes(store.run(`UPDATE account_entries SET devir_run = ?2, devir_role = 'pos' WHERE date <= ?1 AND event_id <> '' AND event_id IN (${events})`, K, runId));
  }
  if (has(store, "plan_entries") && hasColumn(store, "plan_entries", "devir_run")) n += changes(store.run(`UPDATE plan_entries SET devir_run = ?2 WHERE date <= ?1 AND event_id <> '' AND event_id IN (${events})`, K, runId));
  // KTA-POS2 (S-KTAPOS-2 = A; göç 67): kayıt (dosya) tahsilatı (payments) ve stok satışı (stock_moves) da İZ — devir_run + devir_role 'pos'. Stok okuyucuları izi süzer (miktar / değer 0 —
  // stok açılışı K miktarını taşır), kayıt okuyucuları da (≤K kayıt tahsilatları budandı; 336.90 açılışı payment_openings'te); para okuyucuları POS kaydının karşılığı olarak okur.
  for (const table of ["payments", "stock_moves"]) {
    if (has(store, table) && hasColumn(store, table, "devir_run") && hasColumn(store, table, "devir_role")) {
      n += changes(store.run(`UPDATE ${table} SET devir_run = ?2, devir_role = 'pos' WHERE date <= ?1 AND event_id <> '' AND event_id IN (${events})`, K, runId));
    }
  }
  if (n) n += changes(store.run(`UPDATE fin_events SET devir_run = ?2 WHERE date <= ?1 AND id IN (${events})`, K, runId));
  // KTA-POS (S-KTAX-1 = A) — fatura peşini: ≤K fatura yeni yılda budanır (yerine cari / fatura açılışı); faturaya bağlı kalan iz satırı para satırı okuyucusunda (lib/bank/money-lines.mjs
  // kaynak 4 — faturasıyla birlikte okur) görünmez, Mutabakat'ta yetim fatura bağı olurdu. İz satırı yeni yıl kopyasında cari tahsilatı izine çevrilir (source ''; source_id — eski faturanın
  // kimliği — bilgi olarak kalır) ve işlem başlığının türü satırdan yeniden türetilir (lib/bank/event-copy.mjs COPY_SQL: '' → party_in / party_out). Arşiv kopyası ve canlı dosya DEĞİŞMEZ.
  if (n && hasColumn(store, "account_entries", "devir_role")) {
    const pesin = `SELECT event_id FROM account_entries WHERE devir_run = ?1 AND devir_role = 'pos' AND source = 'invoice' AND event_id <> ''`;
    store.run(`UPDATE fin_events SET type = CASE WHEN direction = 'out' THEN 'party_out' ELSE 'party_in' END WHERE devir_run = ?1 AND type = 'invoice_cash' AND id IN (${pesin})`, runId);
    store.run("UPDATE account_entries SET source = '' WHERE devir_run = ?1 AND devir_role = 'pos' AND source = 'invoice'", runId);
  }
  return n;
}
/**
 * 2.5.2 birleşik tur D (2) — (e)-iv (BM-EIV-YU): keepPosTrace'in yeni yılda bıraktığı ≤K iz satırları (cari satırı, işlem başlığı) ≤K belgeye bağlı olabilir — POS'la tahsil edilip
 * Kapatılacak Fatura ile faturaya bağlanan tahsilat (account_entries.invoice_id, fin_events.invoice_id) ya da iade geri ödemesinin bağı (account_entries.refund_of). ≤K belge yeni yıl
 * kopyasında budanır; bağ yönlendirmesi (plan-reader linksAfter → 9 / 9b) yalnız K'den SONRAKİ satırları kapsar → iz satırının bağı yetim kalıyor, yeni yılın Mutabakat'ı ('Fatura kapama
 * bağı ve mahsup fişleri') kırmızı, devir 'Devir Denetimi Tutmadı' ile duruyordu. İz satırı K'nin resminin parçasıdır (cari okuyucuları 0 sayar — tahsilat K bakiyesinde, devrin cari
 * açılışında): bağın yeni yılda işlevi yok — 9b'nin 'kapanmış ≤K belgeye yönelen bağ' biçimiyle '' + arşiv başvurusu (B1: bağ sessizce kopmaz; arşivdeki satır AYNEN). Sonuç bağsız eşle
 * (düzen ivB) aynı: devirli = devirsiz. Dönüş (okuma, budamadan ÖNCE): [{ table, rowId, field, invoiceId, year, no, date }] (year boş: devredilen yıl).
 * 2.5.5 para-2: ikinci devirde bağın hedefi önceki devrin kalemi de olabilir (fatura o yılın arşivindedir): yıl, belge no ve gün kalemin künyesinden.
 */
function posTraceBondsOf(store, K) {
  if (!has(store, "pos_sales") || !has(store, "pos_items") || !has(store, "invoices")) return [];
  const events = `SELECT s.event_id FROM pos_sales s WHERE s.date <= ?1 AND EXISTS (SELECT 1 FROM pos_items i WHERE i.sale_id = s.id AND (i.status = 'pending' OR i.settled_on > ?1))`;
  const out = [];
  for (const [table, key, fields] of [["account_entries", "event_id", ["invoice_id", "refund_of"]], ["fin_events", "id", ["invoice_id"]]]) {
    if (!has(store, table) || !hasColumn(store, table, key)) continue;
    for (const field of fields) {
      if (!hasColumn(store, table, field)) continue;
      const rows = store.all(
        `SELECT t.id, d.id AS inv, COALESCE(d.number, '') AS no, d.issue_date AS day FROM ${table} t JOIN invoices d ON d.id = t.${field} AND d.issue_date <= ?1
          WHERE t.date <= ?1 AND t.${key} <> '' AND t.${key} IN (${events}) ORDER BY t.id`,
        K,
      );
      for (const row of rows) out.push({ table, rowId: row.id, field, invoiceId: row.inv, no: row.no, date: row.day || "" });
      const kalemler = store.all(
        `SELECT t.id, t.${field} AS inv, COALESCE(k.note, '') AS note FROM ${table} t LEFT JOIN account_entries k ON k.id = t.${field}
          WHERE t.${field} LIKE 'devir-____-kalem-%' AND t.date <= ?1 AND t.${key} <> '' AND t.${key} IN (${events}) ORDER BY t.id`,
        K,
      );
      for (const row of kalemler) {
        const { yil, no, tarih } = kalemKunyesi(row.inv, row.note) || { yil: "", no: "", tarih: "" };
        out.push({ table, rowId: row.id, field, invoiceId: row.inv, year: yil, no, date: tarih });
      }
    }
  }
  return out;
}
/** posTraceBondsOf'un okuduğu bağlar (yalnız bu devrin iz satırlarında) '' + arşiv başvurusu (archive_refs — apply 9b ile aynı sütunlar). Dönüş: boşaltılan bağ sayısı. */
function posTraceBondsCut(store, bonds, { runId, at, K }) {
  if (!bonds.length) return 0;
  const insertRef = has(store, "archive_refs")
    ? store.db.prepare("INSERT OR REPLACE INTO archive_refs (id, devir_run, src_table, src_id, field, year, doc_no, doc_date, archive_id, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)")
    : null;
  let n = 0;
  for (const bond of bonds) {
    if (!changes(store.run(`UPDATE ${bond.table} SET ${bond.field} = '' WHERE id = ? AND ${bond.field} = ? AND devir_run = ?`, bond.rowId, bond.invoiceId, runId))) continue;
    insertRef?.run(`${runId}:${bond.table}:${bond.rowId}:${bond.field}`, runId, bond.table, bond.rowId, bond.field, bond.year || K.slice(0, 4), bond.no, bond.date, bond.invoiceId, at || new Date().toISOString());
    n += 1;
  }
  return n;
}
/**
 * KTA-POS (S-KTAX-1 = A; BM netleştirmesi (3)) — kısmi aktarım: K'de bankaya geçmemiş POS kaydının K ve öncesinde bankaya geçmiş taksitleri eski yılda kalır (arşivde AYNEN; gün fişleri ≤K
 * budandı). Yeni yıl kopyasında bu taksitler silinir; kaydın başlığı (brüt, komisyon, vergi, net), iz satırının tutarı ve işlem başlığının kopyası kalan (bekleyen) taksitlerin toplamına
 * çekilir — taksit başına brüt / komisyon / valör devirsizle AYNI kalır, K+1 açılışı (routes/ledger.mjs) iz tutarından (bekleyen brüt) ve kalan taksitlerin ≤K komisyonundan.
 * KTA-POS2 ((2b) ve S-KTAPOS-1 = B — kullanıcı 10.12.2026 11:10 UTC; göç 67): kendi ≤K iadesi olan kısmi kayıt da taşınır. İade kaydı da aynı kuralla kısmi olabilir (kalemlerinden biri
 * K ve öncesinde bankaya geçmiş): yalnız bekleyen kalemleri kalır, başlığı (brüt, komisyon iadesi, vergi, net) onlardan. Kalemler YENİDEN DAĞITILMAZ — iade kalemleri asıl satışın taksit
 * sırasına bağlı, devirsizdeki gibi kalır. Asıl satışın yeni yıla gelmeyen kısmı satışın devir_base alanına yazılır: { gross, commission, tax } kaydın BÜTÜNÜ, refunded: { gross,
 * commission, tax } eski yılda kalan iade parçaları (bütün kalemleri K ve öncesinde bankaya geçmiş — budanan — iade kaydı ve kısmi iadenin geçmiş kalemleri). POS iade denetimi
 * (lib/bank/pos.mjs devirBaseOf) üst sınırı, ret iletisini ve komisyon iadesinin oranını bunlardan okur: devirli = devirsiz. keepPosTrace'ten SONRA (iz işaretli). Dönüş: yeniden
 * yazılan kayıt.
 */
function carryPartialPos(store, K, runId) {
  if (!has(store, "pos_sales") || !has(store, "pos_items") || !hasColumn(store, "fin_events", "devir_run")) return 0;
  const carried = alias => `EXISTS (SELECT 1 FROM pos_items i WHERE i.sale_id = ${alias}.id AND (i.status = 'pending' OR i.settled_on > ?1))`;
  const partial = alias => `EXISTS (SELECT 1 FROM pos_items i WHERE i.sale_id = ${alias}.id AND i.status = 'settled' AND i.settled_on <> '' AND i.settled_on <= ?1)`;
  const records = store.all(`SELECT s.id, s.event_id AS eventId, s.kind FROM pos_sales s WHERE s.date <= ?1 AND s.status = 'active' AND s.kind IN ('sale', 'refund') AND ${carried("s")} AND ${partial("s")}`, K);
  // Asıl satışların taşımadan ÖNCEKİ hâli: yeni yıla taşınan, kısmi ya da ≤K iadesi olan satış — kendi başlığı ve ≤K iadelerinin toplamı (K sonrası iade yeni yılda aynen kalır).
  const refundsSql = `SELECT COALESCE(SUM(r.gross_minor), 0) AS gross, COALESCE(SUM(r.commission_refund_minor), 0) AS commission, COALESCE(SUM(r.tax_minor), 0) AS tax
    FROM pos_sales r WHERE r.origin_id = ?2 AND r.kind = 'refund' AND r.status = 'active' AND r.date <= ?1`;
  const origins = hasColumn(store, "pos_sales", "devir_base")
    ? store.all(
        `SELECT s.id, s.gross_minor AS gross, s.commission_minor AS commission, s.tax_minor AS tax FROM pos_sales s WHERE s.date <= ?1 AND s.kind = 'sale' AND s.status = 'active' AND ${carried("s")}
           AND (${partial("s")} OR EXISTS (SELECT 1 FROM pos_sales r WHERE r.origin_id = s.id AND r.kind = 'refund' AND r.status = 'active' AND r.date <= ?1))`,
        K,
      ).map(row => ({ ...row, refunds: store.get(refundsSql, K, row.id) }))
    : [];
  for (const record of records) {
    store.run("DELETE FROM pos_items WHERE sale_id = ?1 AND status = 'settled' AND settled_on <> '' AND settled_on <= ?2", record.id, K);
    const sum = store.get("SELECT COALESCE(SUM(gross_minor), 0) AS gross, COALESCE(SUM(commission_minor), 0) AS commission, COALESCE(SUM(tax_minor), 0) AS tax, COALESCE(SUM(net_minor), 0) AS net FROM pos_items WHERE sale_id = ? AND status <> 'void'", record.id);
    const gross = Number(sum.gross) || 0;
    // İade kaydında kalemlerin komisyonu iadenin komisyon iadesidir (başlıkta commission_refund_minor; commission_minor 0 — lib/bank/pos.mjs writeRefund).
    if (record.kind === "refund") store.run("UPDATE pos_sales SET gross_minor = ?2, commission_refund_minor = ?3, tax_minor = ?4, net_minor = ?5 WHERE id = ?1", record.id, gross, Number(sum.commission) || 0, Number(sum.tax) || 0, Number(sum.net) || 0);
    else store.run("UPDATE pos_sales SET gross_minor = ?2, commission_minor = ?3, tax_minor = ?4, net_minor = ?5 WHERE id = ?1", record.id, gross, Number(sum.commission) || 0, Number(sum.tax) || 0, Number(sum.net) || 0);
    // KTA-POS2: kayıt tahsilatı (payments) ve stok satışı (stock_moves) izinin tutarı da kalan brüte (stok izinin miktarı stok okuyucularında süzülür — göç 67).
    for (const table of ["account_entries", "plan_entries", "payments", "stock_moves"]) {
      if (has(store, table) && hasColumn(store, table, "devir_run")) store.run(`UPDATE ${table} SET amount = ?3 WHERE event_id = ?1 AND event_id <> '' AND devir_run = ?2 AND date <= ?4`, record.eventId, runId, gross / 100, K);
    }
    store.run("UPDATE fin_events SET amount_minor = ?2, try_minor = ?2 WHERE id = ?1 AND devir_run = ?3", record.eventId, gross, runId);
  }
  // Eski yılda kalan iade parçaları = taşımadan önceki ≤K iadeler − yeni yılda kalan ≤K iadeler (taşınan iade kaydının — kısmiyse kalan kalemlerinin — başlığı).
  const keptRefundsSql = `${refundsSql} AND ${carried("r")}`;
  for (const origin of origins) {
    const kept = store.get(keptRefundsSql, K, origin.id);
    const refunded = { gross: Number(origin.refunds.gross) - Number(kept.gross), commission: Number(origin.refunds.commission) - Number(kept.commission), tax: Number(origin.refunds.tax) - Number(kept.tax) };
    const now = store.get("SELECT gross_minor AS gross FROM pos_sales WHERE id = ?", origin.id);
    if (!refunded.gross && !refunded.commission && !refunded.tax && Number(now?.gross) === Number(origin.gross)) continue;
    const base = { gross: Number(origin.gross), commission: Number(origin.commission), tax: Number(origin.tax), refunded };
    store.run("UPDATE pos_sales SET devir_base = ?2 WHERE id = ?1", origin.id, JSON.stringify(base));
  }
  return records.length;
}

/**
 * ≤K budama (B tabloları; fiş defteri dar işlevle; A tablolarında planın açık kümesi kalır). Açık evrakın ≤K olayları silinir (yerine tek "devir" olayı — writeOpenings). Dış işlemin içinde.
 * Dönüş: { tablo: silinen satır }.
 */
export function pruneNewYear(store, K, plan, { runId = "", at = "", firstAt = "" } = {}) {
  const out = {};
  const del = (table, sql, ...args) => {
    if (!has(store, table)) return;
    out[table] = (out[table] || 0) + changes(store.run(sql, ...args));
  };
  // 2.5.7 (S-255-18 = A): kesim gününden önceki belgeler budanınca o günün fiyatı artık onlardan okunamaz — yanlış fiyatı düşmüş ürünlerin doğru fiyatı saklanır; Ocak'ta girilen Aralık tarihli
  // belgenin yeni yıl kartına yazdığı fiyat da (o belge de budanır). Önceki yılın kaydının yerine geçer.
  if (has(store, "stock_items")) writeDevirPrices(store, K, correctedPricesAt(store, K), at, latePricesOf(store, K, firstAt));
  // 2.5.2 D4a TUR 6 — KDV Özeti detayı (göç 63; BAŞ MİMAR KARARI BM-D4A3-1 (3)): K'den önce tarihli ama KDV günü (alışta KDV İndirim Dönemi'nin ilk günü — report-center KDV Özeti
  // vatDay ile AYNI kural) K'den SONRA olan faturanın KDV satırları, fatura budanmadan ÖNCE yeni yıl dosyasında saklanır (fatura × oran; başlık KDV'si / tevkifatı en düşük oranlı satırda).
  out.vat_invoice_openings = keepVatDetail(store, K, { runId, at });
  // 2.5.2 birleşik tur D (2) — (e)-iv: iz kalacak satırların ≤K belge bağı fatura budanmadan ÖNCE okunur (künye arşiv başvurusuna — aşağıda posTraceBondsCut).
  const posBonds = runId ? posTraceBondsOf(store, K) : [];
  del("invoice_lines", "DELETE FROM invoice_lines WHERE invoice_id IN (SELECT id FROM invoices WHERE issue_date <= ?)", K);
  del("invoices", "DELETE FROM invoices WHERE issue_date <= ?", K);
  // KTA-X (S-D4A11-2 = A; BM-D4A13-1 (1)): K'de bankaya geçmemiş POS kaydının ≤K modül satırı (cari tahsilatı / fatura peşini, taksit kartı tahsilatı) ve işlem başlığı yeni yılda İZ olarak
  // KALIR (POS kaydı, Asıl POS İşlemi ve yeni yıldaki banka aktarımı ona bağlı; başlığı satırsız kalan kayıt açılış onarımında boşa düşerdi — lib/bank/repair.mjs). İz devir_run'ı (bu devir)
  // taşır, cari satırı ayrıca devir_role = 'pos' — cari okuyucuları izi 0 sayar (bakiye carinin devir açılışında), defter onu K+1 açılışına çevirir (routes/ledger.mjs rows). Desteklenmeyen
  // alt durumlar (kayıt tahsilatı, stok satışı, kısmi aktarım …) ön denetimde DURDURUR (preflight.mjs posKarsilanmayan) — buraya ulaşmaz. Devirsiz dosyada / bekleyen POS yoksa küme boş.
  const posKept = runId ? keepPosTrace(store, K, runId) : 0;
  if (posKept) out.posIz = posKept;
  const posBondCut = posKept ? posTraceBondsCut(store, posBonds, { runId, at, K }) : 0;
  if (posBondCut) out.posIzBag = posBondCut;
  const posPart = posKept ? carryPartialPos(store, K, runId) : 0;
  if (posPart) out.posKismi = posPart;
  // KTA-POS2: kayıt tahsilatı ve stok satışı izi de budamadan ayrılır (göç 67).
  const notTrace = table => (runId && ["account_entries", "plan_entries", "fin_events", "payments", "stock_moves"].includes(table) && hasColumn(store, table, "devir_run") ? " AND devir_run <> ?" : "");
  del("bank_lines", `DELETE FROM bank_lines WHERE event_id IN (SELECT id FROM fin_events WHERE date <= ?${notTrace("fin_events")})`, K, ...(notTrace("fin_events") ? [runId] : []));
  for (const table of ["payments", "cash_entries", "account_entries", "stock_moves", "plan_entries", "fin_events", "vat_offsets", "invoice_offsets", "vat_openings", "payment_openings", "vat_invoice_openings"]) del(table, `DELETE FROM ${table} WHERE date <= ?${notTrace(table)}`, K, ...(notTrace(table) ? [runId] : []));
  del("plan_imports", `DELETE FROM plan_imports WHERE ${PLAN_IMPORT_DAY} <= ?`, K);
  del("devir_history", `DELETE FROM devir_history WHERE ${DEVIR_HISTORY_DAY} <= ?`, K);
  if (has(store, "ledger_vouchers")) {
    const pruned = pruneVouchersThrough(store, K, { keep: "after" });
    out.ledger_vouchers = pruned.ledger_vouchers;
    out.ledger_voucher_lines = pruned.ledger_voucher_lines;
  }
  const openCheques = JSON.stringify((plan.newYear?.evraklar || []).map(row => row.evrak));
  if (has(store, "cheques")) {
    const closed = "SELECT id FROM cheques WHERE issue_date <= ? AND id NOT IN (SELECT value FROM json_each(?))";
    del("cheque_collections", `DELETE FROM cheque_collections WHERE cheque_id IN (${closed})`, K, openCheques);
    // 2.5.2 D4a TUR 4 (İş 2d; d4a4-tasarim.md §1 cheque:collections): AÇIK evrağın K ve öncesinde KAPANMIŞ tahsil kaydı (Bankaya Tahsile Ver → Bankadan Geri Al / tahsil / karşılıksız,
    // kapanışı ≤K) yeni yılda hiçbir şey taşımaz — evrağın K durumu onu saymaz (plan-reader: closed_date ≤ K → bankada değil), Ana Defter maddesiz bırakır; başlıkları (fin_events ≤K)
    // yukarıda budandı. Arşivde aynen (evrak sınıfı). K'de bankada olan (kapanışı yok ya da K'den sonra) kayıt KALIR (devir olayı + K sonrası kapanış ona bağlı).
    if (hasColumn(store, "cheque_collections", "closed_date")) del("cheque_collections", "DELETE FROM cheque_collections WHERE closed_date <> '' AND closed_date <= ?", K);
    del("cheque_events", `DELETE FROM cheque_events WHERE cheque_id IN (${closed}) OR date <= ?`, K, openCheques, K);
    del("cheques", `DELETE FROM cheques WHERE id IN (${closed})`, K, openCheques);
  }
  const openDoubtful = JSON.stringify((plan.newYear?.supheli || []).map(row => row.kayit));
  if (has(store, "doubtful_receivables")) {
    const closed = "SELECT id FROM doubtful_receivables WHERE date <= ? AND id NOT IN (SELECT value FROM json_each(?))";
    del("doubtful_provisions", `DELETE FROM doubtful_provisions WHERE doubtful_id IN (${closed})`, K, openDoubtful);
    del("doubtful_receivables", `DELETE FROM doubtful_receivables WHERE id IN (${closed})`, K, openDoubtful);
  }
  if (has(store, "pos_sales")) {
    const done = "SELECT s.id FROM pos_sales s WHERE s.date <= ? AND NOT EXISTS (SELECT 1 FROM pos_items i WHERE i.sale_id = s.id AND (i.status = 'pending' OR i.settled_on > ?))";
    del("pos_items", `DELETE FROM pos_items WHERE sale_id IN (${done})`, K, K);
    del("pos_sales", `DELETE FROM pos_sales WHERE id IN (${done})`, K, K);
  }
  del("bank_plans", "DELETE FROM bank_plans WHERE planned_date <= ? AND status <> 'planned'", K);
  del("bank_jobs", "DELETE FROM bank_jobs WHERE due_date <= ? AND status <> 'pending'", K);
  return out;
}

/**
 * Planın yazım kümesi (tasarım notu §3). services: { period, ledger, bank } (bank: lib/bank/post.mjs createBank — kasa / banka açılışı tek kaynaktan, işlem başlığıyla). Dış işlemin içinde.
 * Dönüş: { yazilan: { tür: adet }, yazilmadi: [{ tur, adet, neden }], arsivBasvurulari: [...] }.
 */
export function writeOpenings(store, services, { K, plan, runId, user, at, liveLock = "", firstAt = "" }) {
  const { period, ledger, bank } = services;
  const next = nextDayOf(K);
  const dayStart = `${next}T00:00:00.000Z`;
  const by = String(user?.id || "system");
  const written = { cari: 0, kasa: 0, banka: 0, bankaHesabi: 0, stok: 0, kart: 0, evrak: 0, supheli: 0, fis: 0, bag: 0, ayar: 0 };
  const skipped = [];
  const archiveRefs = [];
  const ny = plan.newYear || {};
  // Kilit önce K'ye (canlı kilit K'den sonraysa N-13 açılış günü kilitli kalırdı); canlı kilit pruneThrough'tan sonra yeniden dondurularak geri konur.
  const lockBefore = period.lockedUntil() || "";
  if (lockBefore !== K) period.setLock(K);
  // 1. Cari (planın sırası: net / toplam satırları → açık kalemler vade sırasıyla).
  const insertEntry = store.db.prepare(
    `INSERT INTO account_entries (id, account_id, kind, amount, date, note, source, source_id, due_date, expected_date, is_opening, created_by, created_at, devir_run, devir_role)
     VALUES (?, ?, ?, ?, ?, ?, '', ?, ?, ?, ?, ?, ?, ?, ?)`,
  );
  const accountExists = store.db.prepare("SELECT 1 AS found FROM accounts WHERE id = ?");
  for (const account of ny.cariler || []) {
    if (!accountExists.get(account.cari)) throw Object.assign(new Error(`devir: cari bulunamadı (${account.cari})`), { devirNeden: "yazim-reddedildi" });
    for (const line of account.satirlar || []) {
      // BM-6 (göç 62; BAŞ MİMAR KARARI BM-D4A3-1 (2) = B): ödeme rolündeki açık kalem borç / alacak satırı olarak yazılır, rolü ayrı işaret sütununda — tek borç sırası onu ödeme sayar
      // (lib/obligation-input.mjs withExtras); öbür okuyucular sütunu okumaz.
      insertEntry.run(line.kimlik, account.cari, line.yon === "debt" ? "debt" : "credit", line.tutarMinor / 100, line.tarih || next, line.aciklama || "Devir", "", line.vade || "", line.beklenenTarih || "", line.acilis ? 1 : 0, by, dayStart, runId, line.tur === "acik-kalem" && line.rol === "odeme" ? "odeme" : "");
      written.cari += 1;
    }
  }
  // 1b. 2.5.2 KTA-HAZIR — KS36-2 = A (kullanıcı 05.12.2026 07:14 UTC, AYNEN: "önerini uygula" — "reddedilir — devirli = devirsiz"): devredilen yılda (≤K) hareketi olup K bakiyesi 0
  // ve açık kalemi olmadığı için hiç devir satırı almayan carinin türü yeni yılda da değişmez (devirsiz eşinde Dönem Kilidi K → period-locked). Yeni yıl dosyasında ≤K hareketin izi
  // kalmadığından iz burada arşiv başvurusu olarak yazılır (yalnız işaret: src_table 'accounts', field 'type'; para / defter satırı DEĞİL) — routes/accounts.mjs tür değiştirme reddi
  // (assertTypeDevirBase) okur. Satırı yazılan cari işaret ALMAZ (devir satırı zaten reddedilir — assertTypeFree); cari planda birden çok hesap satırıyla gelse de tek işaret.
  const typeMarks = new Map();
  for (const account of ny.cariler || []) {
    const mark = typeMarks.get(account.cari) || { moved: false, rows: 0 };
    mark.moved ||= Boolean(account.borcMinor || account.alacakMinor);
    mark.rows += (account.satirlar || []).length;
    typeMarks.set(account.cari, mark);
  }
  for (const [cari, mark] of typeMarks) if (mark.moved && !mark.rows) archiveRefs.push({ tablo: "accounts", satir: cari, alan: "type", arsiv: { yil: K.slice(0, 4) }, eskiHedef: "" });
  // 2. Kasa (tek kaynak para satırı: işlem başlığıyla) ve 3. banka açılışları.
  const cash = ny.kasa;
  const bankRows = (ny.banka || []).filter(row => row.bankaHesabi && row.minor);
  const bankAccounts = has(store, "bank_accounts") ? store.all("SELECT id, kind, gl, gl_sub, currency, name, opening_date AS openingDate FROM bank_accounts WHERE COALESCE(opening_date, '') <= ? ORDER BY id", K) : [];
  const hasLoose = (ny.banka || []).some(row => row.atanmamis && !row.bankaHesabi && !row.posTerminali && row.minor && UNASSIGNED_ROLE[row.alt] === row.hesap);
  if ((cash && cash.minor) || bankRows.length || bankAccounts.length || hasLoose) {
    bank.post({
      user,
      module: "devir",
      op: "create",
      write: () => {
        if (cash && cash.minor) {
          const entry = { kind: cash.minor > 0 ? "in" : "out", amount: Math.abs(cash.minor) / 100, date: cash.tarih || next, description: CASH_OPENING_TEXT, method: "cash" };
          const eventId = bank.eventFor("cash_entries", entry);
          store.run(
            "INSERT INTO cash_entries (id, kind, amount, date, description, method, event_id, is_opening, created_by, created_at, devir_run) VALUES (?, ?, ?, ?, ?, ?, ?, 1, ?, ?, ?)",
            cash.kimlik, entry.kind, entry.amount, entry.date, entry.description, entry.method, eventId, by, dayStart, runId,
          );
          // İşlem başlığı da devir satırıdır (Devri Yenile / Geri Al yalnız kendi satırlarını bulur — G-2).
          if (eventId) store.run("UPDATE fin_events SET devir_run = ? WHERE id = ?", runId, eventId);
          written.kasa += 1;
        }
        // K'de var olan her hesap: açılış günü K+1 (tasarım §1.3; bakiye 0 da olsa).
        for (const row of bankAccounts) {
          store.run("UPDATE bank_accounts SET opening_date = ? WHERE id = ?", next, row.id);
          written.bankaHesabi += 1;
        }
        const byId = new Map(bankAccounts.map(row => [row.id, row]));
        for (const row of bankRows) {
          const account = byId.get(row.bankaHesabi);
          if (!account || (account.currency && account.currency !== "TRY")) {
            skipped.push({ tur: "banka", kimlik: row.kimlik, neden: account ? "doviz-hesabi" : "hesap-yok" });
            continue;
          }
          const amount = row.hesap === "102" ? row.minor : -row.minor;
          const lines = openingLines({ id: account.id, kind: account.kind, gl: account.gl, glSub: account.gl_sub, currency: account.currency || "TRY" }, { amount, tryMinor: amount });
          if (lines.length) assertLines(lines);
          const event = bank.voucher({ type: "opening", date: next, bankRef: account.id, currency: account.currency || "TRY", description: `Açılış Bakiyesi · ${account.name || ""}`.trim(), origin: "devir", originKey: row.kimlik }, lines);
          store.run("UPDATE fin_events SET devir_run = ? WHERE id = ?", runId, event.id);
          written.banka += 1;
        }
        // 2.5.2 D4a TUR 5 (İş 1 — 2a; S-D4B2-1 = A; d4a5-tasarim.md): hesabı atanmamış 102.00 / 108.00 bakiyesi AYNI atanmamış alt hesaba K+1 açılışı — TEK Banka Fişi (açılış türü,
        // hesapsız: bankRef ''), satırları Devir Kapanışı'nın (lib/bank/voucher.mjs carryLines) TERSİ: borç bakiyesi B 102.00 / 108.00 — A 500 rolü (defterde 519, effectiveGl), alacak
        // bakiyesi ters yön. Başlık devir izli (Devri Geri Al / Yenile bulur). POS tanımına bağlı 108.NN (pos-bekleyen) KAPSAM DIŞI — yazılmadı listesinde kalır.
        const loose = (ny.banka || []).filter(row => row.atanmamis && !row.bankaHesabi && !row.posTerminali && row.minor && UNASSIGNED_ROLE[row.alt] === row.hesap);
        if (loose.length) {
          const lines = [];
          for (const row of loose) {
            const role = row.hesap === "102" ? "bank" : "pos";
            const minor = Math.abs(row.minor);
            const debit = row.minor > 0;
            lines.push({ role, gl: row.hesap, sub: row.alt, ref: "", side: debit ? "D" : "C", tryMinor: minor, currency: "TRY", fxMinor: minor });
            lines.push({ role: "opening", gl: "500", side: debit ? "C" : "D", tryMinor: minor, currency: "TRY", fxMinor: minor });
          }
          assertLines(lines);
          const event = bank.voucher({ type: "opening", date: next, bankRef: "", currency: "TRY", description: "Açılış Bakiyesi · Hesabı Atanmamış Eski Hareketler", origin: "devir", originKey: `devir-${K.slice(0, 4)}-banka-atanmamis` }, lines);
          store.run("UPDATE fin_events SET devir_run = ? WHERE id = ?", runId, event.id);
          written.bankaAtanmamis = loose.length;
        }
      },
    });
  }
  // KTA-X: POS tanımına bağlı 108.NN'nin K bakiyesi = POS kaydı izlerinin brütü − ≤K komisyonu (planın newYear.pos; yazım budamada — keepPosTrace) → yazılmış sayılır ('posIz'). Tutmayan /
  // desteklenmeyen POS ön denetimde durur; buraya gelirse (eski plan) eskisi gibi yazılamayan kalem.
  const posCarried = row => {
    if (!row.posTerminali || row.bankaHesabi) return false;
    const sums = ny.pos?.posBazinda?.[row.posTerminali];
    return Boolean(sums) && !(ny.pos?.desteklenmeyen || []).some(item => item.posId === row.posTerminali) && Number(sums.netMinor) === Number(row.minor);
  };
  for (const row of (ny.banka || []).filter(row => row.minor && posCarried(row))) written.posIz = (written.posIz || 0) + 1;
  for (const row of (ny.banka || []).filter(row => !row.bankaHesabi && row.minor && !posCarried(row) && !(row.atanmamis && !row.posTerminali && UNASSIGNED_ROLE[row.alt] === row.hesap))) skipped.push({ tur: row.posTerminali ? "pos" : "banka-atanmamis", kimlik: row.kimlik, hesap: row.alt || row.hesap, minor: row.minor, neden: "tur-2" });
  // 4. Stok (ürün ürün; miktar eksi dahil, değer planın — yearEnd).
  const insertMove = store.db.prepare(
    "INSERT INTO stock_moves (id, item_id, kind, qty, unit_price, amount, date, note, pay, is_opening, created_by, created_at, devir_run) VALUES (?, ?, ?, ?, ?, ?, ?, 'Devir Açılışı', 'none', 1, ?, ?, ?)",
  );
  for (const row of ny.stok || []) {
    // 2.5.2 D4a TUR 6 (S-D4A4-1 = A): açılışın DEĞERİ tutardır (amount = planın değeri, kuruş) — Ana Defter, stok değerlemesi, Stok Hareketleri, Mutabakat stock:opening ve 519 beklenen
    // devir izli açılışta tutarı okur (general-ledger.mjs stockOpeningValue). Birim fiyat yalnız gösterim: planın birim maliyeti çarpımda değeri vermiyorsa değer ÷ miktar.
    const qty = Math.abs(row.miktar);
    const valueMinor = row.degerMinor || 0;
    const plain = row.birimMaliyet || 0;
    const unit = qty > 0 && Math.round(qty * plain * 100) !== valueMinor ? valueMinor / 100 / qty : plain;
    insertMove.run(row.kimlik, row.urun, row.miktar >= 0 ? "in" : "out", qty, unit, valueMinor / 100, row.tarih || next, by, dayStart, runId);
    written.stok += 1;
  }
  // 5. Taksit kartı: ≤K tahsilat tek açılış (K+1), kartın kalanı.
  const insertPlanEntry = store.db.prepare("INSERT INTO plan_entries (id, plan_id, item_id, kind, amount, date, note, opening, created_by, created_at, devir_run) VALUES (?, ?, NULL, 'in', ?, ?, 'Devir Açılışı', 1, ?, ?, ?)");
  const markPlan = store.db.prepare("UPDATE plans SET devir_run = ?, devir_open_minor = ? WHERE id = ?");
  // KTA-X: K'de bankaya geçmemiş POS kaydının kart satırı (keepPosTrace — devir_run bu devir, opening 0, ≤K) yeni yılda kendi satırıyla İZ olarak durur → kartın açılışına girmez
  // (7a'daki Excel izi gibi): kartın ödenmişi (bütün satırların toplamı — routes/plans.mjs, lib/plans.mjs ve öbür SUM okuyucuları) iki kez sayılmaz; carinin defterinde iz tutarsız (lib/accounts.mjs).
  const posIzOfCard = new Map(
    has(store, "plan_entries") && hasColumn(store, "plan_entries", "devir_run") && runId
      ? store.all("SELECT plan_id AS planId, SUM(CASE WHEN kind = 'out' THEN -1 ELSE 1 END * CAST(ROUND(amount * 100) AS INTEGER)) AS minor FROM plan_entries WHERE devir_run = ? AND opening = 0 AND date <= ? GROUP BY plan_id", runId, K).map(row => [row.planId, Number(row.minor) || 0])
      : [],
  );
  for (const row of ny.kartlar || []) {
    // 2.5.2 D4a TUR 2 (kart → net pay): açılış HER kartta yazılır (ödenen 0 da olsa) — carinin defteri (lib/accounts.mjs isDevirCardEntry) devir kartını bu izden tanır.
    // 2.5.2 D4a TUR 10 (7a): K'den sonra yüklenmiş Excel açılışı yeni yılda kendi satırıyla (iz) durur — açılışa girmez (kartın ödenmişi iki kez sayılmasın).
    insertPlanEntry.run(row.kimlik, row.kart, (row.odenenMinor - (row.excelIzMinor || 0) - (posIzOfCard.get(row.kart) || 0)) / 100, row.tarih || next, by, dayStart, runId);
    // 2.5.4 (BM-254-IKI-KART): devir_open_minor carili kartta kartın net satırda tutabileceği en çok paydır (lib/obligation-queue.mjs withDevir okur); carisiz kartta kartın kendi kalanı — Ana Defter'in 127 açılışı.
    markPlan.run(runId, (row.cari ? row.siraPayiMinor : row.kalanMinor) || 0, row.kart);
    written.kart += 1;
  }
  // 6. Evrak: ≤K olayları tek "devir" olayına (K+1); yazım anı K+1 gün başı (K sonrası olaylardan ÖNCE sıralanır — D4a raporu §14).
  const insertChequeEvent = store.db.prepare(
    "INSERT INTO cheque_events (id, cheque_id, kind, date, amount, account_id, from_status, to_status, note, effects_json, created_by, created_at, devir_run) VALUES (?, ?, 'devir', ?, ?, '', '', ?, ?, '[]', ?, ?, ?)",
  );
  for (const row of ny.evraklar || []) {
    insertChequeEvent.run(row.kimlik, row.evrak, row.tarih || next, row.minor / 100, row.durum, `Devir · ${row.seriNo || ""}`.trim(), by, dayStart, runId);
    written.evrak += 1;
  }
  // 6b. 2.5.2 D4a TUR 5 (İş 4; BM-D4A4-1 (2) = (a)): K'de bankada tahsilde olan evrağın verilme kaydı (cheque_collections; bekleyen ya da K'den sonra kapanan) yeni yıl dosyasında devrin gününe
  // taşınır, başlığı devrin yazdığı "Bankaya Tahsile Ver" başlığıdır (para satırı yok — NON_MONEY_TYPES; devir izli, İşlem No'lu; ≤K başlık budandı). Ana Defter bu kaydı zaten devrin gününe
  // türetiyor (routes/ledger.mjs devirDates — tek tarih). Arşivde kayıt AYNEN; tutar değişmez (evrağın tutarı).
  if (has(store, "cheque_collections") && has(store, "fin_events") && (ny.evraklar || []).length) {
    const kept = JSON.stringify((ny.evraklar || []).map(row => row.evrak));
    // 2.5.2 D4a TUR 7 (İş 3; BM-D4A6-1 (1)): tahsil fişinin numarası plandan (≤K başlık bu kopyada budandı) — kayıt kimliğiyle eşleşir.
    const slipNo = new Map((ny.evraklar || []).filter(row => row.tahsilFisi?.kayit).map(row => [row.tahsilFisi.kayit, row.tahsilFisi.no || ""]));
    const moved = store.all(
      `SELECT k.id, k.cheque_id AS chequeId, k.bank_account_id AS accountId, k.given_date AS givenDate, c.amount, c.account_id AS party, c.instrument, c.serial_no AS serialNo
       FROM json_each(?) j CROSS JOIN cheque_collections k ON k.cheque_id = j.value JOIN cheques c ON c.id = k.cheque_id
       WHERE k.given_date <= ? AND (k.status = 'pending' OR (k.closed_date <> '' AND k.closed_date > ?)) ORDER BY k.given_date, k.rowid`,
      kept, K, K,
    );
    if (moved.length) {
      bank.post({
        user,
        module: "devir",
        op: "create",
        write: ctx => {
          for (const row of moved) {
            const { year, seq, no } = nextEventNo(store, next, { now: () => new Date(at) });
            const id = newEventId();
            const minor = Math.round(Math.abs(Number(row.amount) || 0) * 100);
            const title = `${row.instrument === "note" ? "Senet" : "Çek"}${row.serialNo ? ` No ${row.serialNo}` : ""}`;
            store.run(
              `INSERT INTO fin_events (id, year, seq, no, type, date, status, origin, origin_key, src_table, src_id, bank_ref, direction, amount_minor, try_minor, currency, method, party_id, cheque_id, description, created_by, created_at, devir_run)
               VALUES (?, ?, ?, ?, 'cheque_deposit', ?, 'active', 'devir', ?, 'cheque_collections', ?, ?, '', ?, ?, 'TRY', '', ?, ?, ?, ?, ?, ?)`,
              id, year, seq, no, next, `devir-${K.slice(0, 4)}-tahsil-${row.id}`, row.id, row.accountId, minor, minor, String(row.party || ""), row.chequeId, `Devir · Bankada Tahsilde · ${title}`, by, at, runId,
            );
            bank.assertWrittenNonMoney("fin_events", id);
            ctx?.events?.add(id);
            ctx?.created?.add(id);
            store.run("UPDATE cheque_collections SET given_date = ?, event_id = ? WHERE id = ?", next, id, row.id);
            // 2.5.2 D4a TUR 6 (İş 7; BM-D4A5-1 (5)): asıl verilme günü arşiv başvurusunda (G-4, göç 59) — evrak kartının "Bankada Tahsilde" etiketi onu gösterir (devirsizle aynı; sayılar
            // değişmez — defter ve süre hesabı given_date'i okur).
            archiveRefs.push({ tablo: "cheque_collections", satir: row.id, alan: "given_date", arsiv: { yil: K.slice(0, 4), no: slipNo.get(row.id) || "", tarih: row.givenDate || "" }, eskiHedef: "" });
            written.evrakTahsil = (written.evrakTahsil || 0) + 1;
          }
        },
      });
    }
  }
  // 7. Şüpheli: açık kaydın K+1 açılış tutarları (N-12; ≤K maddesinin bastırılması D4a TUR 2).
  const markDoubtful = store.db.prepare("UPDATE doubtful_receivables SET devir_run = ?, devir_open_minor = ?, devir_provision_minor = ? WHERE id = ?");
  // 2.5.2 D4a TUR 5 (İş 2 — 2b; d4a5-tasarim.md): planın cari satırları M13 gereği "128 hariç" — değişmez "carinin bakiyesi (CH + 128) K = K+1" için kaydın K'deki açık tutarı carinin kartına
  // devrin gününde AYRI borç satırı olarak yazılır (kimlik planın şüpheli kimliği; açılış, devir izli). Defterde B kontrol hesabı / A 519; şüpheli yükleyicisi aynı gün B 128 / A kontrol hesabı
  // (lib/doubtful-gl.mjs "Şüpheli Alacak Devir Açılışı") → netinde B 128 / A 519 (N-12). Ayırıcı bu satırı alacak saymaz (borç satırı; devir- kimlikli alacaklar da sayılmaz).
  for (const row of ny.supheli || []) {
    markDoubtful.run(runId, row.kalanMinor || 0, row.karsilikMinor || 0, row.kayit);
    if (row.kalanMinor > 0 && row.cari) {
      if (!accountExists.get(row.cari)) throw Object.assign(new Error(`devir: şüpheli kaydın carisi bulunamadı (${row.cari})`), { devirNeden: "yazim-reddedildi" });
      const note = `Devir: Şüpheli Alacak (Kayıt ${String(row.kayitTarihi || "").split("-").reverse().join(".")})`;
      // 2.5.2 birleşik tur D (4) — BM-KTB-R (a): vade = planın asıl günü (borcun devirsiz yaşlandırmadaki günü) — Alacak Yaşlandırma devir satırını vadesiyle okur (devirli = devirsiz);
      // şüpheli pay gecikmişe girmez (borç sırası şüpheliyi düşer), bakiye / defter değişmez. Eski plan (vade yok) eskisi gibi boş.
      // 2.5.3 P4a (B 236 / B 228 — S-BRLD-2 = A, KULLANICI 11.12.2026 19:56 UTC F-4 = A): satır KALEMLERE BÖLÜNÜR — planın parçaları (lib/devir/plan.mjs doubtfulPieces: kalem başına
      // pay, kalemin asıl günü Vade Tarihi'nde, kimlik `<kimlik>:<sıra><k|f>`); toplamı kaydın K'deki açık tutarı (devir_open_minor) — bakiye / defter DEĞİŞMEZ (defter kaydın açılışından,
      // lib/general-ledger.mjs satırı nete katmaz). Birden çok parçada açıklamaya kalemin günü eklenir. Parçasız plan (eski biçim) eskisi gibi tek satır.
      const pieces = Array.isArray(row.parcalar) && row.parcalar.length ? row.parcalar : [{ kimlik: row.kimlik, vade: row.vade || "", minor: row.kalanMinor }];
      for (const piece of pieces) {
        // 2.5.4 D1 tur 2: faturasız payda vade ile hareket günü ayrıysa (piece.gun) açıklama hareket gününü taşır — tek parçada da (doubtful-piece.mjs movementDayOf).
        const day = piece.gun || (pieces.length > 1 ? piece.vade : "");
        const text = day ? `${note.slice(0, -1)} · Kalem ${day.split("-").reverse().join(".")})` : note;
        insertEntry.run(piece.kimlik, row.cari, "debt", piece.minor / 100, row.tarih || next, text, piece.kart || "", piece.vade || "", "", 1, by, dayStart, runId, "");
        written.cari += 1;
      }
    }
    written.supheli += 1;
  }
  // 8. N-13 (iç API: fiş + izi aynı işlemde).
  if (ny.acilisFisi) {
    const voucher = ny.acilisFisi;
    ledger.vouchers.post(user, { type: voucher.type, cls: voucher.journalClass, date: voucher.date, description: voucher.description, source: `devir:${runId}`, requestKey: `${runId}:${voucher.kod}`, lines: voucher.lines });
    written.fis += 1;
  }
  // 9. Bağlar: açık kaleme yönelen → devir kalemi; kapanmış ≤K belgeye yönelen → '' (arşiv başvurusu tablosu G-4 YOK — TUR 2; listede).
  for (const link of ny.baglar || []) {
    if (!TABLE.test(link.tablo) || !TABLE.test(link.alan) || !has(store, link.tablo) || !hasColumn(store, link.tablo, link.alan)) {
      skipped.push({ tur: "bag", tablo: link.tablo, alan: link.alan, satir: link.satir, neden: "alan-yok" });
      continue;
    }
    const value = link.tur === "acik-kalem" ? link.yeniHedef : "";
    if (changes(store.run(`UPDATE ${link.tablo} SET ${link.alan} = ? WHERE id = ?`, value, link.satir))) written.bag += 1;
    // 2.5.2 D4a TUR 5 (İş 3): evrağın fatura bağı devir kalemine yönelse de başvurusu yazılır (routes/cheques.mjs kilit metni arşivdeki faturanın künyesini oradan okur); 2.5.4 D1b tur 2: iadenin
    // asıl fatura bağı da (tek borç sırası faturanın kendi kartını oradan bulur — archive-invoices.mjs archiveReturnLinksOf). Hangi bağların künye taşıdığı planda: plan.mjs archiveOf.
    if (link.tur !== "acik-kalem" || link.arsiv) archiveRefs.push({ tablo: link.tablo, satir: link.satir, alan: link.alan, arsiv: link.arsiv || null, eskiHedef: link.eskiHedef || "", kullanici: link.kullanici === true });
  }
  // 9b. G-4 (göç 59): kapanmış ≤K belgeye yönelen bağın arşivdeki karşılığı — bağ boşaltıldı, başvuru kalır (B1: bağ sessizce kopmaz).
  if (archiveRefs.length && has(store, "archive_refs")) {
    const insertRef = store.db.prepare("INSERT OR REPLACE INTO archive_refs (id, devir_run, src_table, src_id, field, year, doc_no, doc_date, archive_id, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)");
    // 2.5.4 D1b tur 2: kullanıcının devirden sonra yazdığı iade kendi başvurusunu taşır (archive-invoices.mjs writeReturnArchiveRef) ve Yenile'de durur; devrinki de yazılsaydı aynı iade iki satır
    // olurdu — başvuruları toplayan okuyucu (routes/invoices.mjs archivedCardHeld) iadeyi iki kez sayardı.
    const userRef = store.db.prepare("SELECT 1 AS found FROM archive_refs WHERE src_table = ? AND src_id = ? AND field = ? AND devir_run = ''");
    for (const ref of archiveRefs) {
      // Kullanıcının satırı (Devri Yenile'nin çevirdiği bağ — renew.mjs 5) sonraki yenilemede de durur; bağın bugünkü hedefiyle yenilenir.
      if (!ref.kullanici && userRef.get(ref.tablo, ref.satir, ref.alan)) continue;
      const owner = ref.kullanici ? "" : runId;
      insertRef.run(`${owner || "kullanici"}:${ref.tablo}:${ref.satir}:${ref.alan}`, owner, ref.tablo, ref.satir, ref.alan, String(ref.arsiv?.yil || K.slice(0, 4)), String(ref.arsiv?.no || ""), String(ref.arsiv?.tarih || ""), String(ref.eskiHedef || ""), at);
      written.arsivBasvurusu = (written.arsivBasvurusu || 0) + 1;
    }
  }
  // 9c. G-3 (göç 58): vergi açılışı hesap × dönem (KDV Özeti / Ocak mahsubu dönem kırılımını buradan okur; defter maddesi routes/ledger.mjs rows — açılış sınıfı, karşı 519).
  if ((ny.vergi || []).length && has(store, "vat_openings")) {
    const insertVat = store.db.prepare("INSERT INTO vat_openings (id, account, period, minor, date, devir_run, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)");
    for (const row of ny.vergi) {
      insertVat.run(row.kimlik, String(row.hesap), String(row.donem || ""), Number(row.minor) || 0, row.tarih || next, runId, dayStart);
      written.vergi = (written.vergi || 0) + 1;
    }
  }
  // 2.5.2 D4a TUR 4 (İş 2c; d4a4-tasarim.md §2c): mahsup ayırımı artık "yazılamayan" değil — D4a TUR 3'ten beri iki türü de yeni yılda karşılanıyor: 'yeni-yila-ayrildi' payı ≤K belgenin
  // devir kalemi olarak yazılır ve mahsubun bağı ona yönelir (9. adım, BM-T2-1 = (b)); 'k-de-kapandi' mahsubu K kuyruğunda uygulanmış sayılır, yeni yılda yeniden uygulanmaz (BM-T4-1 —
  // lib/obligation-queue.mjs withDevir (4)). Sayısı yazılanlarda; takas şartını (routes/devir.mjs unwrittenMoney) artık durdurmaz (kanıt: devir-d4a4-bekleyen — devirli = devirsiz).
  if ((ny.mahsupAyirmalari || []).length) written.mahsupAyirimi = ny.mahsupAyirmalari.length;
  // 9d. 2.5.2 D4a TUR 6 (göç 60; BM-D4A4-1 (3)): kayıt (dosya) tahsilatlarının 336.90 bakiyesi (planın 'kayit-tahsilati' satırı) kayıt tahsilatı alt defterinin açılışı olarak — ayrı tablo
  // (kayıt tahsilatı satırı DEĞİL: Tahsilat raporları / Kasa / Banka okuyucuları onu Ocak hareketi saymaz). Defter maddesi routes/ledger.mjs rows (açılış sınıfı, karşı 519). Carisiz öbür
  // cari kontrol hücresi ('carisiz') AYNEN yazılmadı listesinde (sahibi yok).
  const paymentOpenings = has(store, "payment_openings") ? (ny.digerAltDefter || []).filter(row => row.neden === "kayit-tahsilati" && row.minor) : [];
  if (paymentOpenings.length) {
    const insertPaymentOpening = store.db.prepare("INSERT INTO payment_openings (id, account, sub, minor, date, devir_run, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)");
    for (const row of paymentOpenings) {
      insertPaymentOpening.run(row.kimlik, String(row.hesap), String(row.alt || ""), Number(row.minor) || 0, row.tarih || next, runId, dayStart);
      written.kayitTahsilati = (written.kayitTahsilati || 0) + 1;
    }
  }
  const otherSubledger = (ny.digerAltDefter || []).filter(row => !paymentOpenings.includes(row));
  for (const [tur, list] of [["vergi", has(store, "vat_openings") ? [] : ny.vergi], ["diger-alt-defter", otherSubledger], ["sablon", ny.sablonlar]]) {
    // 2.5.2 D4b tur 2: tutar da (kuruş, mutlak toplam) — takas şartı (routes/devir.mjs unwrittenMoney) ve iletisi.
    if (list?.length) skipped.push({ tur, adet: list.length, minor: list.reduce((sum, row) => sum + Math.abs(Number(row.minor ?? row.tutarMinor) || 0), 0), neden: tur === "vergi" ? "goc-g3" : "tur-2" });
  }
  // 10. Ayarlar: devir yılları (taban), fatura numara tabanı (seri, K yılı).
  const years = devirYearsOfSetting(settingOf(store, DEVIR_YEARS_KEY)).filter(item => item.year !== String(K.slice(0, 4)));
  // first (2.5.5): Devri Yenile'de yılın İLK devir anı. Kilit K'ye o an konmuştur; borç sırası (lib/obligation-input.mjs withDevirLocks) o anı okur, yenileme anını değil.
  years.push({ year: String(K.slice(0, 4)), cutoff: K, runId, at, ...(firstAt && firstAt < at ? { first: firstAt } : {}) });
  setSetting(store, DEVIR_YEARS_KEY, JSON.stringify(years), at);
  written.ayar += 1;
  if (has(store, "settings")) {
    let floor = {};
    try {
      floor = JSON.parse(settingOf(store, "invoice.numberFloor") || "{}") || {};
    } catch {
      floor = {};
    }
    // Budanan ≤K belgelerin seri + yıl başına en büyük sırası (budamadan ÖNCE okunur — çağıran verir: plan.meta.numaraTabani yoksa budamadan önceki sayım).
    for (const row of services.floorRows || []) {
      const key = `${row.series}${Number(row.year)}`;
      floor[key] = mergeFloor(floor[key] || null, { seq: Number(row.seq), number: row.number, issueDate: row.issueDate });
    }
    if ((services.floorRows || []).length) {
      setSetting(store, "invoice.numberFloor", JSON.stringify(floor), at);
      written.ayar += 1;
    }
  }
  // 11. Donmuş defter: ≤K yok, kapsam K; canlı kilit K'den sonraysa (K, kilit] yeni yılın verisiyle yeniden donar.
  const pruned = pruneThrough(store, K, { user, now: () => new Date(at) });
  let relock = null;
  if (liveLock && liveLock > K) {
    period.setLock(liveLock);
    relock = ledger.snapshots.lockChanged({ previous: K, next: liveLock, user, reason: "devir", sync: true });
  }
  return { yazilan: written, yazilmadi: skipped, arsivBasvurulari: archiveRefs, donmus: { ...pruned, yenidenDondurma: relock ? { kilit: liveLock, eylem: relock.action } : null } };
}

/** Budamadan ÖNCE: ≤K belgelerin (seri, yıl) başına en büyük sırası — fatura numara tabanına (G3). */
export function floorRowsOf(store, K) {
  if (!has(store, "invoices") || !hasColumn(store, "invoices", "seq")) return [];
  return store.all(
    `SELECT i.series, i.year, i.seq, i.number, i.issue_date AS issueDate FROM invoices i
      JOIN (SELECT series, year, MAX(seq) AS seq FROM invoices WHERE issue_date <= ? AND seq > 0 AND COALESCE(series, '') <> '' GROUP BY series, year) m ON m.series = i.series AND m.year = i.year AND m.seq = i.seq
      WHERE i.issue_date <= ?`,
    K, K,
  );
}

// ---------- DEĞİŞMEZLER (tasarım §4.1 adım 7; tasarım notu §4) ----------
/**
 * Tek borç sırasına / defter rotasına (D4a TUR 2) ya da KDV açılışına (G-3) BAĞLI hesaplar. D4b tur 1–D4a TUR 6 arasında bunların farkı 'bekleyen' sınıfında ölçülüyordu (kabul koşulu
 * değil). 2.5.2 D4a TUR 7 (İş 2 — 'BEKLEYEN' SINIFININ KALDIRILMASI; BM-D4A6-1 (4) (g); d4a7-tasarim.md §0 (b)): sınıf KALKTI — aşağıdaki üç değişmez (yeni-k-oncesi-madde,
 * devirli-devirsiz-bekleyen, mutabakat-yeni-yil) her koşuda TAM denetimdir (kabul: true; kırmızıysa kuru koşu da takas da durur). Ayrım yalnız Devir Raporu'nda iki satır olarak kalır.
 */
const PARTY_LIKE = new Set(["101", "103", "120", "121", "126", "127", "128", "129", "131", "136", "159", "320", "321", "326", "331", "336", "340", "436"]);
const VAT = new Set(["190", "191", "193", "360", "391"]);
export function pendingRuleAccount(account) {
  const code = String(account || "");
  return PARTY_LIKE.has(code) || VAT.has(code) || code === "519" || /^[67]/.test(code);
}

/** Ana Defter maddelerinden hesap / alt hesap / cari bakiyeleri (kuruş; borç artı). range: { from, to } (yoksa hepsi). */
export function balancesOf(entries, { from = "", to = "" } = {}) {
  const out = new Map();
  for (const entry of entries) {
    if ((from && entry.date <= from) || (to && entry.date > to)) continue;
    for (const line of entry.lines || []) {
      const key = `${line.account}|${line.sub || ""}|${line.party || ""}`;
      out.set(key, (out.get(key) || 0) + (Number(line.debit) || 0) - (Number(line.credit) || 0));
    }
  }
  return out;
}
const accountOfKey = key => key.split("|")[0];
/**
 * K ve öncesi tarihli, KAPANIŞ FİŞİ (Kapanış Fişi / Önceki Yıl Sonucu Fişi — yalnız devrin kapanış akışı yazar) DIŞINDAKİ fişlerin ve ters kayıtlarının 590 / 591 net borcu (kuruş; tek
 * toplu sorgu — ders 47):
 *   · S-DKDV-1 = B (kullanıcı 03.12.2026): Açılış Eşleştirme fişiyle yıl içinde 590 / 591'e yazılan tutar;
 *   · DEVİR PLANI §11 karar 1 (kullanıcı 20.10.2026): önceki devrin Devir Açılış Fişi'yle 590 / 591'in OLDUĞU GİBİ açılan tutarı (ikinci ve sonraki devirlerde);
 *   · yıl içinde fişle yapılan 590 / 591 hareketleri (ör. mali müşavirin kâr dağıtımı).
 * Geçmiş yılın payını 570 / 580'e devrin kendisi aktarır (S-255-21 = A, KULLANICI 24.12.2026): plan verilince (aktarılan pay) beklenenden düşülür.
 * 2.5.3 P5: bunlar 'bu yılın dönem sonucu' DEĞİLDİR — denetim yalnız bu devrin kapanış fişlerinin 590 / 591'e yazdığını planın dönem sonucuyla karşılaştırır. Fiş DIŞI
 * bir yoldan (modül kaydı) 590 / 591'e yazılan tutar sayılmaz — denetim yine durdurur.
 */
function voucherResultOf(store, K, plan) {
  const aktarilan = (plan.archive?.aktarimlar || []).reduce((sum, row) => sum + row.tutarMinor, 0);
  if (!has(store, "ledger_vouchers") || !has(store, "ledger_voucher_lines")) return 0;
  return Number(store.get(
    `SELECT COALESCE(SUM(l.debit_minor - l.credit_minor), 0) AS n FROM ledger_vouchers v CROSS JOIN ledger_voucher_lines l ON l.voucher_id = v.id
     WHERE l.account IN ('590', '591') AND v.date <= ? AND v.type NOT IN ('closing', 'prior-year-result')
       AND NOT (v.type = 'reversal' AND v.reversal_of IN (SELECT id FROM ledger_vouchers WHERE type IN ('closing', 'prior-year-result')))`,
    K,
  ).n) + aktarilan || 0;
}
const diffMaps = (want, got) => {
  const out = [];
  for (const key of new Set([...want.keys(), ...got.keys()])) {
    const a = want.get(key) || 0;
    const b = got.get(key) || 0;
    if (a !== b) out.push({ anahtar: key, hesap: accountOfKey(key), beklenenMinor: a, bulunanMinor: b, farkMinor: b - a });
  }
  return out.sort((x, y) => (x.anahtar < y.anahtar ? -1 : x.anahtar > y.anahtar ? 1 : 0));
};

/**
 * İki kopyada değişmezler. live: { balances (Map, bütün maddeler), balancesK (≤K), counts (tableCountsOf), stockQty (Map ürün → miktar ×1000, ≤K) } — budamadan ÖNCE yeni yıl kopyasından
 * (canlının tutarlı kopyası) ölçülür. arsiv / yeniYil: { store, entries (build()), period, snapshots, integrity } — yazımdan SONRA. Dönüş: [{ kod, ad, dosya, kabul, ok, ayrinti }].
 */
export function measureInvariants({ K, plan, live, arsiv, yeniYil, writtenRows = {} }) {
  const out = [];
  const push = (kod, ad, dosya, kabul, ok, ayrinti = null) => out.push({ kod, ad, dosya, kabul, ok: Boolean(ok), ...(ayrinti ? { ayrinti } : {}) });
  const next = nextDayOf(K);
  // A1 / Y1: arşivde K'den sonra, yeni yılda K ve öncesi tarihli B satırı yok.
  const rowsOutside = (store, side) => {
    const bad = [];
    for (const [table, spec] of Object.entries(DEVIR_TABLE_CLASSES)) {
      if (spec.sinif !== "B" || !has(store, table) || table.startsWith("ledger_snapshot") || table === "ledger_valuation_cards") continue;
      const op = side === "arsiv" ? ">" : "<=";
      // 2.5.2 D4a TUR 10 (7a): arşivde kalan K sonrası yüklenmiş Excel açılışı (Kayıt Tarihi ≤K — K'de ödenmiş) K sonrası satır sayılmaz.
      let keep = side === "arsiv" && table === "plan_entries" && hasColumn(store, "plan_entries", "devir_run") && hasColumn(store, "plans", "import_id") ? ` AND NOT ${excelLateSql("t", "?1")}` : "";
      // KTA-X: yeni yılda K'de bankaya geçmemiş POS kaydının izi (devir_run dolu modül satırı / işlem başlığı; olayı etkin bir POS kaydının) ≤K satır sayılmaz — dar tanım: yalnız bekleyen
      // POS kaydına bağlı iz (başka devir satırı ≤K'de kalırsa yine kırmızı).
      if (side === "yeni" && ["account_entries", "plan_entries", "fin_events"].includes(table) && hasColumn(store, table, "devir_run") && has(store, "pos_sales")) {
        keep += ` AND NOT (t.devir_run <> '' AND ${table === "fin_events" ? "t.id" : "t.event_id"} IN (SELECT s.event_id FROM pos_sales s WHERE s.date <= ?1 AND EXISTS (SELECT 1 FROM pos_items i WHERE i.sale_id = s.id AND (i.status = 'pending' OR i.settled_on > ?1))))`;
      }
      // KTA-POS2 (göç 67): kayıt tahsilatının / stok satışının izi aynı dar tanımla — ayrıca rolü 'pos' olmalı (devrin stok açılışı ya da başka satır ≤K'de kalırsa yine kırmızı).
      if (side === "yeni" && ["payments", "stock_moves"].includes(table) && hasColumn(store, table, "devir_role") && has(store, "pos_sales")) {
        keep += ` AND NOT (t.devir_run <> '' AND t.devir_role = 'pos' AND t.event_id IN (SELECT s.event_id FROM pos_sales s WHERE s.date <= ?1 AND EXISTS (SELECT 1 FROM pos_items i WHERE i.sale_id = s.id AND (i.status = 'pending' OR i.settled_on > ?1))))`;
      }
      const n = Number(store.get(`SELECT COUNT(*) AS n FROM ${table} t WHERE COALESCE(${spec.date}, '') ${op} ?1${keep}`, K).n) || 0;
      if (n) bad.push({ tablo: table, satir: n });
    }
    return bad;
  };
  const a1 = rowsOutside(arsiv.store, "arsiv");
  push("arsiv-k-sonrasi-satir", "Arşivde Kesim Gününden Sonra Satır Yok", "arsiv", true, !a1.length, a1.length ? { tablolar: a1 } : null);
  const a1m = arsiv.entries.filter(entry => entry.date > K).length;
  push("arsiv-k-sonrasi-madde", "Arşivde Kesim Gününden Sonra Ana Defter Maddesi Yok", "arsiv", true, a1m === 0, a1m ? { madde: a1m } : null);
  const y1 = rowsOutside(yeniYil.store, "yeni");
  push("yeni-k-oncesi-satir", "Yeni Yılda Kesim Günü ve Öncesi Satır Yok (Budanan Tablolar)", "yeni-yil", true, !y1.length, y1.length ? { tablolar: y1 } : null);
  const y6 = yeniYil.entries.filter(entry => entry.date <= K);
  push("yeni-k-oncesi-madde", "Yeni Yılda Kesim Günü ve Öncesi Tarihli Ana Defter Maddesi Yok", "yeni-yil", true, y6.length === 0, y6.length ? { madde: y6.length, ornek: y6.slice(0, 5).map(entry => ({ id: entry.id, tarih: entry.date })) } : null);
  // A2 / A3 / A5: arşivin kapanıştan sonraki bakiyeleri.
  const arsivBal = balancesOf(arsiv.entries, { to: K });
  const leftover = [...arsivBal].filter(([key, minor]) => /^[67]/.test(accountOfKey(key)) && minor);
  push("arsiv-sonuc-sifir", "Arşiv Kapanıştan Sonra 6 / 7 Sınıfı Sıfır", "arsiv", true, leftover.length === 0, leftover.length ? { hesaplar: leftover.slice(0, 20).map(([anahtar, minor]) => ({ anahtar, minor })) } : null);
  const result = plan.archive?.donemSonucuMinor;
  if (result !== null && result !== undefined) {
    const got = (arsivBal.get("590||") || 0) + (arsivBal.get("591||") || 0);
    // S-DKDV-1 = B (kullanıcı 03.12.2026, BM-SORU-1): Açılış Eşleştirme ile yıl içinde 590 / 591'e yazılan tutar YILIN kârının parçasıdır — arşivde 590'da kalır, denetim planın dönem
    // sonucunu bu açılışla BİRLİKTE karşılaştırır (ters kaydı dahil). 2.5.3 P5 (DEVİR PLANI §11.1): önceki devrin açılış fişiyle gelen 590 / 591 ve yıl içinde fişle yapılan 590 / 591
    // hareketleri de arşivde 590 / 591'de kalır (beklenene eklenir) — ölçülen yalnız bu devrin kapanış fişlerinin yazdığı tutardır (voucherResultOf). Fiş dışı yoldan yazılan tutar yine tutmaz.
    const want = -result + voucherResultOf(arsiv.store, K, plan);
    push("arsiv-donem-sonucu", "Arşiv 590 / 591 = Planın Dönem Sonucu", "arsiv", true, got === want, got === want ? null : { beklenenMinor: want, bulunanMinor: got });
  }
  const planClosing = new Map((plan.archive?.kapanisBakiyeleri || []).map(row => [`${row.hesap}|${row.alt || ""}|${row.cari || ""}`, row.minor]));
  const arsivBalance = new Map([...arsivBal].filter(([key]) => /^[1-5]/.test(accountOfKey(key)) && arsivBal.get(key)));
  const a5 = diffMaps(planClosing, arsivBalance);
  push("arsiv-kapanis-bakiyeleri", "Arşiv Hesap Bakiyeleri = Planın Kapanış Bakiyeleri (Hesap, Alt Hesap, Cari)", "arsiv", true, a5.length === 0, a5.length ? { farklar: a5.slice(0, 30), adet: a5.length } : null);
  // A4 / Y4: kilit, kapsam, taban.
  const arsivLock = arsiv.period.lockedUntil() || "";
  const arsivCover = arsiv.snapshots.coverage?.() ?? "";
  push("arsiv-kilit", "Arşiv Kilidi ve Donmuş Defter Kapsamı = Kesim Günü", "arsiv", true, arsivLock === K && arsivCover === K, { kilit: arsivLock, kapsam: arsivCover });
  const yeniLock = yeniYil.period.lockedUntil() || "";
  const yeniCover = yeniYil.snapshots.coverage?.() ?? "";
  const yeniBase = yeniYil.period.devirBase?.() || "";
  const wantLock = live.lock && live.lock > K ? live.lock : K;
  push("yeni-kilit", "Yeni Yıl Kilidi, Kapsamı ve Devir Tabanı", "yeni-yil", true, yeniLock === wantLock && yeniCover === wantLock && yeniBase === K, { kilit: yeniLock, kapsam: yeniCover, taban: yeniBase, beklenenKilit: wantLock });
  // Y0: şemadaki her tablonun uygulayıcı kuralı ve plan sınıfı var (yoksa o tablo devirde bilinmeyen biçimde kalırdı).
  const rules = tableRuleProblems(Object.keys(live.counts));
  push("tablo-kurali", "Şemadaki Her Tablonun Devir Kuralı Var", "iki-dosya", true, !rules.kuralsiz.length && !rules.sinifsiz.length, rules.kuralsiz.length || rules.sinifsiz.length ? { kuralsiz: rules.kuralsiz, sinifsiz: rules.sinifsiz } : null);
  // Y2: tablo sayıları (sınıf tablosuna göre).
  const arsivCounts = tableCountsOf(arsiv.store, K);
  const yeniCounts = tableCountsOf(yeniYil.store, K);
  const countProblems = [];
  for (const [table, rule] of Object.entries(APPLY_RULES)) {
    const was = live.counts[table];
    if (!was) continue;
    const a = arsivCounts[table];
    const y = yeniCounts[table];
    const written = writtenRows[table] || 0;
    if (rule.arsiv === "aynen" && table !== "audit_events" && a?.toplam !== was.toplam) countProblems.push({ tablo: table, dosya: "arsiv", beklenen: was.toplam, bulunan: a?.toplam });
    if (rule.arsiv === "bosaltilir" && a?.toplam !== 0) countProblems.push({ tablo: table, dosya: "arsiv", beklenen: 0, bulunan: a?.toplam });
    if (rule.arsiv === "budanir" && !table.startsWith("ledger_vouchers") && table !== "ledger_voucher_lines" && a?.toplam !== was.kOncesi + (was.excelIz || 0)) countProblems.push({ tablo: table, dosya: "arsiv", beklenen: was.kOncesi + (was.excelIz || 0), bulunan: a?.toplam });
    if (rule.yeniYil === "aynen" && !["audit_events", "settings", "archive_refs"].includes(table) && y?.toplam !== was.toplam) countProblems.push({ tablo: table, dosya: "yeni-yil", beklenen: was.toplam, bulunan: y?.toplam });
    if (rule.yeniYil === "budanir" && y?.toplam !== was.kSonrasi + written) countProblems.push({ tablo: table, dosya: "yeni-yil", beklenen: was.kSonrasi + written, bulunan: y?.toplam });
  }
  push("tablo-sayilari", "Tablo Sayıları (Arşiv ≤K + Yeni Yıl >K = Devir Öncesi; Dokunulmazlar Aynı)", "iki-dosya", true, countProblems.length === 0, countProblems.length ? { tablolar: countProblems } : null);
  // Y3: stok ürün ürün (plan).
  // KTA-POS2: stok satışının bekleyen POS izi (devir_role 'pos') açılış değil — süzülür (göç 67).
  const stockTrace = hasColumn(yeniYil.store, "stock_moves", "devir_role") ? " AND devir_role = ''" : "";
  const opened = new Map(yeniYil.store.all(`SELECT item_id AS urun, SUM(CASE kind WHEN 'in' THEN qty ELSE -qty END) AS miktar, SUM(amount) AS deger FROM stock_moves WHERE devir_run <> ''${stockTrace} GROUP BY item_id`).map(row => [row.urun, row]));
  const stockWrong = [];
  for (const row of plan.newYear?.stok || []) {
    const got = opened.get(row.urun);
    const qty = Math.round((Number(got?.miktar) || 0) * 1000);
    const value = Math.round((Number(got?.deger) || 0) * 100);
    const archiveQty = live.stockQty.get(row.urun) || 0;
    if (qty !== Math.round(row.miktar * 1000) || value !== (row.degerMinor || 0) || archiveQty !== qty) stockWrong.push({ urun: row.urun, planMiktar: row.miktar, acilisMiktar: qty / 1000, arsivMiktar: archiveQty / 1000, planDegerMinor: row.degerMinor, acilisDegerMinor: value });
  }
  if (opened.size !== (plan.newYear?.stok || []).length) stockWrong.push({ urun: "*", planUrun: (plan.newYear?.stok || []).length, acilisUrun: opened.size });
  push("stok-urun", "Stok Ürün Ürün: Arşiv Kesim Günü Miktarı = Yeni Yıl Açılışı (Miktar ve Değer)", "iki-dosya", true, stockWrong.length === 0, stockWrong.length ? { urunler: stockWrong.slice(0, 20) } : null);
  // Y5: hesap bazında DEVİRLİ = DEVİRSİZ — yeni yıl (bütün) = canlı (bütün) − canlı (≤K) + arşiv (K, kapanıştan sonra).
  const want = new Map();
  for (const [key, minor] of live.balances) want.set(key, minor);
  for (const [key, minor] of live.balancesK) want.set(key, (want.get(key) || 0) - minor);
  for (const [key, minor] of arsivBal) if (/^[1-5]/.test(accountOfKey(key))) want.set(key, (want.get(key) || 0) + minor);
  for (const [key, minor] of [...want]) if (!minor) want.delete(key);
  const yeniBal = balancesOf(yeniYil.entries);
  for (const [key, minor] of [...yeniBal]) if (!minor) yeniBal.delete(key);
  const y5 = diffMaps(want, yeniBal);
  const y5ok = y5.filter(row => !pendingRuleAccount(row.hesap));
  const y5pending = y5.filter(row => pendingRuleAccount(row.hesap));
  push("devirli-devirsiz", "Hesap Bazında Devirli = Devirsiz (Tek Borç Sırasına Bağlı Olmayan Hesaplar)", "yeni-yil", true, y5ok.length === 0, y5ok.length ? { farklar: y5ok.slice(0, 30), adet: y5ok.length } : null);
  push("devirli-devirsiz-bekleyen", "Hesap Bazında Devirli = Devirsiz (Cari, 519, KDV, 6 / 7 Sınıfı)", "yeni-yil", true, y5pending.length === 0, y5pending.length ? { farklar: y5pending.slice(0, 40), adet: y5pending.length } : null);
  // M1 / M2: tam Mutabakat.
  const mutabakat = (side, result, kabul) => {
    const failed = (result?.checks || []).filter(check => check.ok === false).map(check => ({
      kod: check.code, ad: String(check.name || check.title || "").slice(0, 160), adet: check.count ?? null,
      // 2.5.2 D4a TUR 2: Devir Raporu'nda farkın tutarı ve ilk örnekler (yalnız denetimin verdiği alanlar).
      ...(check.difference !== undefined ? { fark: check.difference } : {}), ...(check.ledger !== undefined ? { defter: check.ledger, beklenen: check.subledger } : {}),
      ...(Array.isArray(check.sample) && check.sample.length ? { ornek: check.sample.slice(0, 5) } : {}),
    }));
    push(`mutabakat-${side}`, `Mutabakat Testi (${side === "arsiv" ? "Arşiv" : "Yeni Yıl"})`, side === "arsiv" ? "arsiv" : "yeni-yil", kabul, Boolean(result) && failed.length === 0, failed.length ? { kirmizi: failed } : null);
  };
  mutabakat("arsiv", arsiv.integrity, true);
  mutabakat("yeni-yil", yeniYil.integrity, true);
  void next;
  return out;
}
