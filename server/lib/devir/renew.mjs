// 2.5.2 D4c TUR 2 — DEVRİ YENİLE (docs/devir/2.5.2-DEVAM/d4c2-tasarim.md §B Y-1 … Y-8; d4c-yenile-tasarim.md §1, §8).
// Yenile = devrin KENDİ yolunun düzeltilmiş kaynakta yeniden koşusu + yeni yıl dosyasının YERİNDE (kopyada) yeniden yazımı:
//   1. düzeltme oturumu DEVİR KAYNAĞININ çalışma kopyasında (ilk devirde devir öncesi yedeğin veri dosyası; sonraki Yenile'de arsiv/<yıl>/devir-kaynagi.sqlite);
//   2. Bitir: oturumun kaynağa göre farkı okunur (sessionDiff — K sonrası değişiklik DURDURUR), devrin iş parçacığı (runApplyDry) düzeltilmiş kaynaktan YENİ arşivi ve yeni planı üretir;
//   3. canlı yeni yılın KOPYASINDA önceki devrin yazdığı satırlar kalkar, değiştirdiği alanlar eski değerine döner, sabit (D sınıfı) kayıtların düzeltmesi birleştirilir, devrin writeOpenings'i
//      YENİ planla YENİ çalışma kimliğiyle yazar (renewNewYear). Kullanıcının K sonrası kayıtları dokunulmaz; bağları korunur ya da Yenile DURUR (S-YEN-1 = A).
// Bu modül dosya taşımaz (takas routes/devir.mjs, günlük bu modülde); iş parçacığında çalışır (olay döngüsü tutulmaz — ders 47).
import { existsSync, mkdirSync, readFileSync, renameSync, rmSync, writeFileSync } from "node:fs";
import path from "node:path";
import { randomUUID } from "node:crypto";
import { DEVIR_TABLE_CLASSES, POS_CARRY_SALES_SQL, doubtfulAt } from "./plan-reader.mjs";
import { removeDevirVouchers } from "../ledger-vouchers.mjs";
import { nextDayOf, writeOpenings } from "./apply.mjs";
import { ARCHIVE_ROOT, archiveDirOf, archiveFileOf, readArchiveFacts, readDevirYears } from "./archives.mjs";
import { ARCHIVE_TRASH_DIR } from "./swap.mjs";
import { invoiceItemKey, invoiceShareKey } from "./doubtful-piece.mjs";
import { sourceOf } from "./history.mjs";
import { entryOffsets, kalemKunyesi, pastManualEntries, writtenByDevir } from "./open-items.mjs";
import { doubtfulState } from "../bank/doubtful.mjs";
import { createObligationInput } from "../obligation-input.mjs";
import { buildObligations, devirSideOf } from "../obligation-queue.mjs";
import { withArchiveDb } from "./archive-invoices.mjs";
import { DEVIR_PRICES_KEY, correctedPricesAt, cutBasesOf, devirPricesOf, fallenOf, lastTraceAt, newYearPrices, refreshCardPrices, samePrice, writeDevirPrices } from "../stock-price.mjs";

export const RENEW_JOURNAL = "devri-yenile.json";
export const DEVIR_SOURCE_FILE = "devir-kaynagi.sqlite";
export const RENEW_TIMEOUT_MS = 2 * 60 * 60_000;
export const newRenewId = year => `yenile-${year}-${randomUUID().slice(0, 8)}`;
export const isRenewId = value => /^yenile-\d{4}-[0-9a-f]{8}$/.test(String(value || ""));
/** G14 (4) uyarısı AYNEN (d4c-yenile-tasarim.md §8). */
export const RENEW_WARNING = "Bu yılın beyannamesi verildiyse ya da e-Defter beratı yüklendiyse burada yapacağınız düzeltme yasal defterinizi ve beyannamenizi değiştirmez; düzeltme beyannamesi gerekebilir. Mali müşavirinizle görüşün.";
/** İkinci onay: bugün (K+1)-04-30'dan sonraysa (yıllık beyan dönemi geçti). */
export const needsSecondConfirm = (today, year) => String(today || "") > `${Number(year) + 1}-04-30`;
/** Gerekçe: en az üç harf. */
export const reasonOk = value => (String(value ?? "").match(/\p{L}/gu) || []).length >= 3;
/** Oturumda yazmaya izinli uçlar (düzeltme ekranları + oturumun Dönem Kilidi); dışındaki her yazma 403 (e-Belge / e-SMM ayrıca kapalı). */
// 2.5.3 MS/UX (ORTA-2; DEVIR-PLANI G7 'düzeltme … → arşiv yeniden kilitlenir ve donar'): kilidi değiştiren uç (PUT /api/admin/period-lock) oturumun KOPYASINDA açık — geçen yılı yıl sonuna
// kadar kilitleyip devreden dosyada (kılavuzun önerdiği düzen) kilit geriye alınmadan hiçbir ≤K kaydı düzeltilemiyordu ve tek çıkış Devri Geri Al'dı. Kilidin kuralları çalışma yılındakiyle
// AYNI (gelecek tarih, Kural Farkı fişi, POS ön adımı, dondurma, kart yeniden kurma): oturum, aynı adımların devirden ÖNCE yapılmış hâline eşittir (kâhin: test/msux-oturum-kilidi-253).
export const RENEW_WRITE_ALLOWED = /^\/api\/(?:workspace\/(?:invoices|accounts|cash|stock|cheques|plans|payments|bank|client-state|tabs|tax)(?:\/|$)|admin\/period-lock$)/;
export const RENEW_SEND_BLOCKED = /^\/api\/workspace\/invoices\/[^/]+\/(?:send|edoc|cancel-edoc|integrator)/;

const has = (store, table) => Boolean(store.get("SELECT 1 AS found FROM sqlite_master WHERE type = 'table' AND name = ?", table));
const columnsOf = (store, table, schema = "main") => store.all(`PRAGMA ${schema}.table_info(${table})`).map(row => row.name);
// Satır anahtarı: `id`; yoksa birincil anahtar sütunları (json_array — WITHOUT ROWID tablolarında rowid yok); o da yoksa rowid.
function keyExprOf(store, table, schema = "main") {
  const info = store.all(`PRAGMA ${schema}.table_info(${table})`);
  if (info.some(row => row.name === "id")) return "id";
  const pk = info.filter(row => row.pk > 0).sort((a, b) => a.pk - b.pk).map(row => `"${row.name}"`);
  return pk.length ? `json_array(${pk.join(", ")})` : "rowid";
}
const quote = value => `'${String(value).replaceAll("'", "''")}'`;
const ident = name => {
  if (!/^[a-z_][a-z0-9_]*$/.test(name)) throw new TypeError(`geçersiz ad: ${name}`);
  return name;
};
const minorOf = value => Math.round((Number(value) || 0) * 100);

// Farka girmeyen tablolar: türetilmiş (donmuş defter, Mutabakat Günlüğü), iz / anahtar (denetim izi, istek anahtarı), çöp kutusu (oturumda silmenin izi bugünün tarihiyle — K sonrası sayılırdı),
// ürün fiyat geçmişi (kartı izler; K'deki fiyat geçmişten okunur), ortak katman (O sınıfı). Ayarlar ayrı (yeni yıla taşınmaz; raporda listelenir).
const DIFF_SKIP = new Set(["audit_events", "error_log", "integrity_log", "request_keys", "ledger_snapshots", "ledger_snapshot_runs", "ledger_valuation_cards", "edoc_usage", "edoc_usage_meta", "edoc_usage_defter", "backup_meta", "trash", "deleted_records", "source_snapshots", "stock_price_history", "settings", "chat_conversations", "chat_members", "chat_messages", "message_sends", "wa_batches", "wa_jobs", "wa_job_pdfs"]);
// A sınıfının yeni yılda HER ZAMAN duran tabloları (budanmaz): D gibi birleştirilir, devrin işaret sütunları karşılaştırmaya girmez.
const NEVER_PRUNED = new Set(["plans", "plan_items"]);
// Devrin yeni yıl dosyasında değiştirdiği sütunlar (karşılaştırmada sayılmaz; geri dönüş ayrıca).
// 2.5.4 yenile: devir kartın fatura bağını boşaltır (plan.mjs links) → invoice_id de. Karşılaştırma ve yazma aynı listeden okur: yeni yıldaki boş bağ boş kalır.
const DEVIR_TOUCHED = Object.freeze({ bank_accounts: ["opening_date"], plans: ["devir_run", "devir_open_minor", "invoice_id"], doubtful_receivables: ["devir_run", "devir_open_minor", "devir_provision_minor"], cheque_collections: ["given_date", "event_id"] });

// 2.5.4 yenile (S4): yalnız damgası değişen satır DEĞİŞMİŞ sayılmaz — geri alınan düzeltme satırı eski hâline getirir ama damgası yenidir; önceden 'geri alın, Bitir'e basın' diyen durak geri alınca
// da duruyordu. İade iptali silinen taksiti aynı kimlik / vade / tutarla yeniden açar (routes/plans.mjs growForInvoice): onda açılış damgası da yenidir.
// 2.5.8 (S-258-112): şüpheli kaydın kendi borcu (held_debts) da programın notudur.
const STAMPS = Object.freeze(["updated_at", "updated_by", "held_debts"]);
const contentCols = (table, cols) => cols.filter(col => !STAMPS.includes(col) && !(table === "plan_items" && col === "created_at"));

// 2.5.4 yenile (S3): oturumda girilip SİLİNEN Ocak kaydının ölü izi (tabanda yok; işlem başlığı iptal, POS satışı geçersiz, evrak silinmiş) 'kesim gününden sonra' sayılmaz. Arşive girmez (K'de
// budanır), yeni yıla da taşınmaz (yeni yıl canlının kopyasıdır). Ters kaydedilmiş fiş, iptal edilen fatura (numarası kullanılmıştır) ve tabandaki her kayıt burada YOK: durdurur.
const deadParent = (table, col, when) => `EXISTS (SELECT 1 FROM main.${table} p WHERE p.id = t.${col} AND ${when}) AND NOT EXISTS (SELECT 1 FROM b.${table} p WHERE p.id = t.${col})`;
const DEAD_TRACE = Object.freeze({
  fin_events: "t.status = 'cancelled'",
  bank_lines: deadParent("fin_events", "event_id", "p.status = 'cancelled'"),
  bank_plans: "t.status = 'cancelled'",
  doubtful_receivables: "t.status = 'cancelled'",
  doubtful_provisions: "t.status = 'cancelled'",
  pos_sales: "t.status = 'void'",
  pos_items: `t.status = 'void' AND ${deadParent("pos_sales", "sale_id", "p.status = 'void'")}`,
  cheques: "COALESCE(t.deleted_at, '') <> ''",
  cheque_events: deadParent("cheques", "cheque_id", "COALESCE(p.deleted_at, '') <> ''"),
});
// İletideki kayıt sayısı: bir işlemin satırları (kasa hareketi + işlem başlığı + banka satırları …) TEK kayıttır.
const RECORD_KEY = Object.freeze({
  bank_lines: () => "t.event_id",
  cheque_events: () => "t.cheque_id",
  invoice_lines: () => "t.invoice_id",
  ledger_voucher_lines: () => "t.voucher_id",
  pos_items: schema => `COALESCE((SELECT x.event_id FROM ${schema}.pos_sales x WHERE x.id = t.sale_id), t.sale_id)`,
});
const recordKeyOf = (table, cols, key, schema) => RECORD_KEY[table]?.(schema) || `COALESCE(${["event_id", "source_id", "invoice_id"].filter(col => cols.includes(col) && table !== "fin_events").map(col => `NULLIF(t.${col}, ''), `).join("")}${key}, '')`;

// Durma iletisinde adıyla yazılan kayıtlar: bir işlemin satırlarından ilk eşleşen tablo adı verir. x: satır; cari yoksa boş.
const cariOf = (schema, id) => `COALESCE((SELECT a.name FROM ${schema}.accounts a WHERE a.id = ${id}), '')`;
const NAMED = Object.freeze([
  ["invoices", s => `SELECT x.kind AS tur, ${cariOf(s, "x.account_id")} AS cari, x.issue_date AS gun, x.try_payable * 100 AS minor, COALESCE(x.number, '') AS no`],
  ["cheques", s => `SELECT x.instrument AS tur, x.due_date AS vade, ${cariOf(s, "x.account_id")} AS cari, x.issue_date AS gun, x.amount * 100 AS minor, x.serial_no AS no`],
  ["plans", s => `SELECT 'plan' AS tur, ${cariOf(s, "x.account_id")} AS cari, x.registered_on AS gun, x.total * 100 AS minor, x.name AS ad`],
  ["doubtful_receivables", s => `SELECT 'doubtful' AS tur, ${cariOf(s, "x.account_id")} AS cari, x.date AS gun, x.amount_minor AS minor`],
  ["account_entries", s => `SELECT x.kind AS tur, ${cariOf(s, "x.account_id")} AS cari, x.date AS gun, x.amount * 100 AS minor`],
  ["plan_entries", s => `SELECT 'plan-' || x.kind AS tur, ${cariOf(s, `(SELECT p.account_id FROM ${s}.plans p WHERE p.id = x.plan_id)`)} AS cari, x.date AS gun, x.amount * 100 AS minor`],
  ["invoice_offsets", s => `SELECT 'offset' AS tur, ${cariOf(s, "x.account_id")} AS cari, x.date AS gun, x.amount * 100 AS minor`],
  ["payments", () => "SELECT 'payment' AS tur, '' AS cari, x.date AS gun, x.amount * 100 AS minor"],
  ["stock_moves", s => `SELECT 'stock-' || x.kind AS tur, ${cariOf(s, "x.account_id")} AS cari, x.date AS gun, x.amount * 100 AS minor`],
  ["cash_entries", () => "SELECT 'cash-' || x.kind AS tur, '' AS cari, x.date AS gun, x.amount * 100 AS minor"],
  ["ledger_vouchers", () => "SELECT 'voucher' AS tur, '' AS cari, x.date AS gun, x.total_minor AS minor"],
  ["fin_events", s => `SELECT 'bank' AS tur, ${cariOf(s, "x.party_id")} AS cari, x.date AS gun, x.try_minor AS minor`],
]);
/** Kayıtların adı: rows Map(tablo → { keys, key, cols }). Dönüş: Map(kayıt anahtarı → { tur, cari, gun, minor, no?, ad? }), günüyle sıralı. */
function namedRecords(store, rows, schemas) {
  const out = new Map();
  for (const [table, sql] of NAMED) {
    const row = rows.get(table);
    if (!row?.keys.length) continue;
    for (const schema of schemas) {
      const list = store.all(`${sql(schema)}, ${recordKeyOf(table, row.cols, row.key, schema).replaceAll("t.", "x.")} AS kayit FROM ${schema}.${ident(table)} x WHERE ${row.key} IN (SELECT value FROM json_each(?)) ORDER BY x.rowid`, JSON.stringify(row.keys));
      for (const { kayit, minor, ...item } of list) if (!out.has(kayit)) out.set(kayit, { ...item, minor: Math.round(Number(minor) || 0) });
    }
  }
  return new Map([...out].sort((a, b) => (a[1].gun < b[1].gun ? -1 : a[1].gun > b[1].gun ? 1 : 0)));
}

/**
 * Kesim gününden sonra tarihli oturum farklarının ayrımı (S3 + valörü Ocak'a düşen Aralık POS'u — S-254-D2-2 = A): ölü iz sayılmaz; satışı K ve öncesinde olan POS kaleminin satırları (kalem ve
 * yazıldıysa gün fişi) 'kesim gününden sonra tarihli kayıt' değil, yeni yıla taşınan POS satışıdır. late: Map(tablo → { keys, key, cols }).
 */
function splitLate(store, late, K) {
  const out = { kSonrasi: [], kayit: 0, kayitlar: [], tasinan: [] };
  const named = new Map();
  const schemas = ["main", "b"];
  const posItems = late.get("pos_items");
  const posKeys = new Set();
  const posEvents = new Set();
  const sales = new Map();
  const dead = new Map();
  for (const [table, { keys }] of late) {
    if (!DEAD_TRACE[table]) continue;
    const t = ident(table);
    dead.set(table, new Set(store.all(`SELECT t.id AS k FROM main.${t} t WHERE t.id IN (SELECT value FROM json_each(?)) AND NOT EXISTS (SELECT 1 FROM b.${t} o WHERE o.id = t.id) AND ${DEAD_TRACE[table]}`, JSON.stringify(keys)).map(row => row.k)));
  }
  if (posItems) {
    const live = JSON.stringify(posItems.keys.filter(k => !dead.get("pos_items").has(k)));
    for (const schema of schemas) {
      for (const row of store.all(
        `SELECT i.id, i.event_id AS event, i.value_date AS valor, s.id AS sale, s.date, s.gross_minor AS minor, (SELECT a.name FROM ${schema}.fin_events e JOIN ${schema}.accounts a ON a.id = e.party_id WHERE e.id = s.event_id) AS cari
          FROM ${schema}.pos_items i JOIN ${schema}.pos_sales s ON s.id = i.sale_id WHERE s.date <= ? AND i.id IN (SELECT value FROM json_each(?)) ORDER BY i.value_date`, K, live,
      )) {
        posKeys.add(row.id);
        if (row.event) posEvents.add(row.event);
        if (!sales.has(row.sale)) sales.set(row.sale, { tarih: row.date, minor: Number(row.minor) || 0, valor: row.valor || "", cari: row.cari || "" });
      }
    }
  }
  const records = new Set();
  for (const [table, { keys, key, cols }] of late) {
    const t = ident(table);
    let rest = keys.filter(k => !dead.get(table)?.has(k) && !(table === "pos_items" && posKeys.has(k)) && !(table === "fin_events" && posEvents.has(k)));
    if (table === "bank_lines" && posEvents.size && rest.length) {
      const day = JSON.stringify([...posEvents]);
      const own = new Set(schemas.flatMap(schema => store.all(`SELECT id AS k FROM ${schema}.bank_lines WHERE event_id IN (SELECT value FROM json_each(?))`, day).map(row => row.k)));
      rest = rest.filter(k => !own.has(k));
    }
    if (!rest.length) continue;
    out.kSonrasi.push({ tablo: table, adet: rest.length });
    named.set(table, { keys: rest, key, cols });
    for (const schema of schemas) for (const row of store.all(`SELECT DISTINCT ${recordKeyOf(table, cols, key, schema)} AS k FROM ${schema}.${t} t WHERE ${key} IN (SELECT value FROM json_each(?))`, JSON.stringify(rest))) records.add(row.k);
  }
  out.kayit = records.size;
  out.kayitlar = [...namedRecords(store, named, schemas).values()].slice(0, 5);
  if (sales.size) out.tasinan.push({ tur: "pos", adet: sales.size, satislar: [...sales.values()].slice(0, 5) });
  return out;
}

/**
 * Oturumun kaynağa göre farkı (iki dosya salt okunur; birinci bağlantıya taban ATTACH). Dönüş: { sema: [tablo], kSonrasi: [{ tablo, adet }], kSonrasiKayit, tasinan: [{ tur, adet, satislar }], tablolar: { tablo: { sinif, eklenen, degisen, silinen,
 * kOncesi: [anahtar] } }, ayarlar: [anahtar] }. Anahtar `id` (yoksa birincil anahtar, o da yoksa rowid).
 */
export function sessionDiff({ sessionStore, K }) {
  const out = { sema: [], kSonrasi: [], kSonrasiKayit: 0, kSonrasiKayitlar: [], tasinan: [], tablolar: {}, ayarlar: [] };
  const lateRows = new Map();
  const tables = sessionStore.all("SELECT name FROM main.sqlite_master WHERE type = 'table' AND name NOT LIKE 'sqlite_%' ORDER BY name").map(row => row.name);
  const baseTables = new Set(sessionStore.all("SELECT name FROM b.sqlite_master WHERE type = 'table'").map(row => row.name));
  for (const table of tables) {
    const spec = DEVIR_TABLE_CLASSES[table];
    if (DIFF_SKIP.has(table) || spec?.sinif === "O") continue;
    if (!baseTables.has(table)) {
      out.sema.push(table);
      continue;
    }
    const cols = columnsOf(sessionStore, table);
    const baseCols = columnsOf(sessionStore, table, "b");
    if (cols.join(",") !== baseCols.join(",")) {
      out.sema.push(table);
      continue;
    }
    const key = keyExprOf(sessionStore, table);
    const list = contentCols(table, cols).map(col => `"${col}"`).join(", ");
    const t = ident(table);
    const changed = sessionStore.all(
      `SELECT k FROM (SELECT ${key} AS k, ${list} FROM main.${t} EXCEPT SELECT ${key} AS k, ${list} FROM b.${t})
       UNION SELECT k FROM (SELECT ${key} AS k, ${list} FROM b.${t} EXCEPT SELECT ${key} AS k, ${list} FROM main.${t})`,
    ).map(row => row.k);
    if (!changed.length) continue;
    const keys = JSON.stringify(changed);
    const inMain = new Map(sessionStore.all(`SELECT ${key} AS k${spec?.date ? `, ${spec.date} AS d` : ""} FROM main.${t} t WHERE ${key} IN (SELECT value FROM json_each(?))`, keys).map(row => [row.k, row.d ?? ""]));
    const inBase = new Map(sessionStore.all(`SELECT ${key} AS k${spec?.date ? `, ${spec.date.replaceAll("FROM fin_events", "FROM b.fin_events").replaceAll("FROM invoices", "FROM b.invoices").replaceAll("FROM ledger_vouchers", "FROM b.ledger_vouchers").replaceAll("FROM ledger_snapshot_runs", "FROM b.ledger_snapshot_runs")} AS d` : ""} FROM b.${t} t WHERE ${key} IN (SELECT value FROM json_each(?))`, keys).map(row => [row.k, row.d ?? ""]));
    const row = { sinif: spec?.sinif || "?", eklenen: [], degisen: [], silinen: [], kSonrasiAdet: 0 };
    for (const k of changed) {
      const a = inMain.has(k);
      const b = inBase.has(k);
      // Budanmayan tablodan yalnız oturumda AÇILMIŞ kart: Kayıt Tarihi kesim gününden sonraysa o da yeni yılın kaydıdır.
      if (spec?.date && (!NEVER_PRUNED.has(table) || (table === "plans" && a && !b))) {
        const late = (a && String(inMain.get(k) || "") > K) || (b && String(inBase.get(k) || "") > K);
        if (late) {
          if (!lateRows.has(table)) lateRows.set(table, { keys: [], key, cols });
          lateRows.get(table).keys.push(k);
          row.kSonrasiAdet += 1;
          continue;
        }
      }
      if (a && !b) row.eklenen.push(k);
      else if (!a && b) row.silinen.push(k);
      else row.degisen.push(k);
    }
    out.tablolar[table] = row;
  }
  if (lateRows.size) {
    const split = splitLate(sessionStore, lateRows, K);
    Object.assign(out, { kSonrasi: split.kSonrasi, kSonrasiKayit: split.kayit, kSonrasiKayitlar: split.kayitlar, tasinan: split.tasinan });
  }
  if (baseTables.has("settings")) {
    out.ayarlar = sessionStore.all(
      `SELECT key FROM (SELECT key, value FROM main.settings EXCEPT SELECT key, value FROM b.settings) UNION SELECT key FROM (SELECT key, value FROM b.settings EXCEPT SELECT key, value FROM main.settings) ORDER BY key`,
    ).map(row => row.key);
  }
  return out;
}

const KALEM = "devir-____-kalem-%";
// Devir kalemine bağ taşıyabilen sütunlar (planın bağ alanları — plan.mjs links; aynı ad hangi tabloda varsa).
const BOND_FIELDS = ["invoice_id", "refund_of", "counter_id", "original_id", "entry_id"];
const AMOUNT_TABLES = new Set(["account_entries", "invoice_offsets"]);
// 2.5.4: geçerliliği kalmamış kayıt kalemi tutmaz — iptal edilmiş belge (iade faturası) ile silinmiş çekin / senedin izi bağını sütununda taşır; devirsiz dosyada da faturanın iptaline engel değildir.
// 2.5.5: karşılıksız çıkmış çekin / senedin bağı da tutmaz (BOUNCED_BOND) ama satırı yaşar: kalem kalkarsa bağı 5. adımda arşiv başvurusuna döner.
const LIVE_BOND = Object.freeze({
  invoices: " AND status <> 'cancelled'",
  cheque_events: " AND EXISTS (SELECT 1 FROM cheques c WHERE c.id = cheque_id AND COALESCE(c.deleted_at, '') = '')",
});
const BOUNCED_BOND = "EXISTS (SELECT 1 FROM cheques c WHERE c.id = cheque_id AND c.status = 'bounced')";

/** Yeni yıl kopyasında devir kalemine bağlı KULLANICI kayıtları: Map(kalem → { minor, satirlar: [{ tablo, satir, tarih, minor, tur }] }). */
export function bondsOfNewYear(store) {
  const out = new Map();
  for (const { name } of store.all("SELECT name FROM sqlite_master WHERE type = 'table' AND name NOT LIKE 'sqlite_%'")) {
    const cols = columnsOf(store, name);
    const fields = BOND_FIELDS.filter(field => cols.includes(field));
    if (!fields.length) continue;
    const own = cols.includes("devir_run") ? " AND COALESCE(devir_run, '') = ''" : "";
    const dateCol = cols.includes("date") ? "date" : cols.includes("issue_date") ? "issue_date" : "''";
    const amountCol = AMOUNT_TABLES.has(name) && cols.includes("amount") ? "amount" : "0";
    const kindCol = cols.includes("kind") ? "kind" : "''";
    const live = `${cols.includes("deleted_at") ? " AND COALESCE(deleted_at, '') = ''" : ""}${LIVE_BOND[name] || ""}`;
    for (const field of fields) {
      for (const row of store.all(`SELECT ${keyExprOf(store, name)} AS id, ${ident(field)} AS kalem, ${dateCol} AS tarih, ${amountCol} AS tutar, ${kindCol} AS tur, ${name === "cheque_events" ? BOUNCED_BOND : "0"} AS olu FROM ${ident(name)} WHERE ${field} LIKE ?${own}${live}`, KALEM)) {
        const acc = out.get(row.kalem) || { minor: 0, satirlar: [] };
        const minor = Math.abs(minorOf(row.tutar));
        acc.minor += minor;
        acc.satirlar.push({ tablo: name, satir: row.id, alan: field, tarih: row.tarih || "", minor, tur: row.tur || "", ...(row.olu ? { olu: true } : {}) });
        out.set(row.kalem, acc);
      }
    }
  }
  return out;
}

/**
 * Kalemi olmayan (31.12'de kapanmış ya da netleşmiş) belgenin mahsubu, devirde ya da ilk Devri Yenile'de arşiv başvurusuna çevrilmiştir; mahsup yaşar, bağın ölçüsü aynıdır.
 * Dönüş: bondsOfNewYear biçiminde yeni Map (kalem kimliği devrin vereceği kimlik; cari: mahsubun carisi).
 */
function withEmptiedOffsets(store, bonds, year) {
  const out = new Map([...bonds].map(([kalem, bond]) => [kalem, { ...bond, satirlar: [...bond.satirlar] }]));
  if (!has(store, "archive_refs") || !has(store, "invoice_offsets")) return out;
  for (const row of store.all(
    `SELECT DISTINCT o.id, o.account_id AS cari, o.amount AS tutar, o.date AS tarih, r.field AS alan, r.archive_id AS belge, CASE WHEN r.field = 'invoice_id' OR o.counter_type = 'invoice' THEN 'inv' ELSE 'line' END AS tur
     FROM main.archive_refs r JOIN main.invoice_offsets o ON o.id = r.src_id WHERE r.src_table = 'invoice_offsets' AND r.archive_id <> ''
       AND ((r.field = 'invoice_id' AND o.invoice_id = '') OR (r.field = 'counter_id' AND o.counter_id = ''))`,
  )) {
    const kalem = `devir-${year}-kalem-${row.tur}:${row.belge}`;
    const bond = out.get(kalem) || { minor: 0, satirlar: [], bosalan: true };
    const minor = Math.abs(minorOf(row.tutar));
    out.set(kalem, { ...bond, cari: row.cari, minor: bond.minor + minor, satirlar: [...bond.satirlar, { tablo: "invoice_offsets", satir: row.id, alan: row.alan, tarih: row.tarih, minor, tur: "" }] });
  }
  return out;
}

/**
 * S-YEN-1 = A (M9): devir kalemine bağlı K sonrası kayıt varken kalem yeni planda yoksa, başka cariye geçtiyse ya da tutarı bağlı tutarın ALTINA (ve önceki tutarın altına) indiyse çakışma.
 * oldItems / newItems: Map(kalem → { cari, minor }). Dönüş: [{ kalem, neden, cari, eskiMinor, yeniMinor, bagliMinor, satirlar }].
 * 2.5.4 D1b tur 2 — unchangedItems: önceki planın BUGÜNKÜ kodla yeniden kurulmuş kalemleri (düzeltmesiz). Kalem orada da aynı ya da daha az (ya da hiç yok) ise onu düşüren kullanıcının düzeltmesi
 * değil, sürümler arasındaki hesap farkıdır → çakışma değil: yeni devir de bu dosyada aynı kalemi yazardı. Önceden böyle bir cari, düzeltme yapılmasa da bütün şirketin yenilemesini durduruyordu.
 */
export function renewConflicts({ bonds, oldItems, newItems, unchangedItems = oldItems }) {
  const out = [];
  for (const [kalem, bond] of bonds) {
    const satirlar = bond.satirlar.filter(row => !row.olu);
    if (bond.satirlar.length && !satirlar.length) continue; // kaleme bağlı bütün kayıtlar yeni yılda kalkmış
    const before = oldItems.get(kalem) || null;
    const after = newItems.get(kalem) || null;
    const base = { kalem, cari: before?.cari || after?.cari || "", eskiMinor: before?.minor ?? null, yeniMinor: after?.minor ?? null, bagliMinor: bond.minor, satirlar: satirlar.slice(0, 20) };
    const uncorrected = unchangedItems.get(kalem)?.minor ?? (before ? 0 : Infinity);
    const lowered = (after?.minor ?? 0) < Math.min(before?.minor ?? Infinity, uncorrected);
    if (!after) {
      if (lowered) out.push({ ...base, neden: "kalem-yok" });
    } else if (before && before.cari !== after.cari) out.push({ ...base, neden: "cari-degisti" });
    else if (bond.minor > after.minor && lowered) out.push({ ...base, neden: "tutar-dustu" });
  }
  return out.sort((a, b) => (a.kalem < b.kalem ? -1 : a.kalem > b.kalem ? 1 : 0));
}

/**
 * 2.5.8 (S-258-13 = A, S-YEN-1 = A): yeni yılda bağlanan geçen yıl belgesinin KENDİ tutarı — Kapatılacak Fatura'nın ve Mahsup Et'in sınırı: faturada kendi açığı, elle Borç / Alacak Yaz'da mahsupları
 * düşülmüş tam tutarı. 31.12'de karşı belgeye netleşmiş kısım yeni yılda serbesttir: devrin yazdığı NET kalemle ölçülse bağa yeten belge Bitir'i durdurur, bağın altına inen belge geçerdi.
 * Ölçü planınki gibi 31.12'dedir: iki dosyada da duran Ocak kayıtları (devirden önce yazılmış tahsilat, iade, mahsup, şüpheli) sayılmaz — sayılsa bağın kendisi belgeden iki kez düşerdi.
 * store: geçen yılın dosyası (taban ya da düzeltilmiş); wanted: Map(kalem → cari). Dönüş: Map(kalem → { cari, minor, belgeNo }); iptal edilmiş, silinmiş, taksitlendirilmiş belge ile öbür
 * kalem türleri listede yoktur.
 */
function ownAmounts(store, K, wanted) {
  const out = new Map();
  const input = createObligationInput({ store });
  const memo = read => {
    const known = new Map();
    return cari => {
      if (!known.has(cari)) known.set(cari, read(cari));
      return known.get(cari);
    };
  };
  const doubtful = doubtfulAt(store, K).byParty;
  const queueOf = memo(cari => {
    const lines = (input.ledgerLines({ ids: [cari] }).get(cari) || []).filter(line => line.date <= K);
    const written = new Set(lines.filter(line => line.origin === "invoice").map(line => line.sourceId));
    const settled = input.accountSettleInput(cari, lines, nextDayOf(K));
    settled.invoices = settled.invoices.filter(invoice => written.has(invoice.id));
    settled.offsets = settled.offsets.filter(offset => offset.date <= K);
    return buildObligations(input.withExtras(settled, input.obligationExtras(cari, doubtful), cari));
  });
  const usedOf = memo(cari => entryOffsets(store, cari, K));
  const manual = (cari, id, amount) => ({ cari, minor: minorOf(amount) - minorOf(usedOf(cari).get(id)), belgeNo: "" });
  // Bu dosyadan da önceki yılın belgesi (ikinci devir): kendi satırı yoktur, devrin geçmişindedir.
  const older = memo(cari => new Map([
    ...[...(devirSideOf(queueOf(cari)) || [])].filter(([id]) => invoiceItemKey(id)).map(([id, state]) => [sourceOf(id), { cari, minor: minorOf(state.remaining), belgeNo: "" }]),
    ...["debt", "credit"].flatMap(kind => pastManualEntries(store, cari, kind)).map(row => [sourceOf(row.id), manual(cari, sourceOf(row.id), row.amount)]),
  ]));
  for (const [kalem, owner] of wanted) {
    const id = sourceOf(kalem);
    const doc = store.get("SELECT account_id AS cari, number AS no, status, plan_id AS kart FROM invoices WHERE id = ?", id);
    const entry = doc ? null : store.get("SELECT account_id AS cari, amount FROM account_entries WHERE id = ? AND source = '' AND kind IN ('debt', 'credit')", id);
    const own = doc
      ? doc.status === "issued" && !doc.kart ? { cari: doc.cari, minor: minorOf(queueOf(doc.cari).invoices.get(id)?.open), belgeNo: doc.no || "" } : null
      : entry ? manual(entry.cari, id, entry.amount) : older(owner).get(id);
    if (own) out.set(kalem, own);
  }
  return out;
}

// 2.5.4 D1: şüpheliye alınmış faturada bağın kapatabileceği tutar, kalem + aynı faturanın şüpheli payıdır (tek borç sırası ikisini tek fatura sayar). Yalnız kaleme bakılsa, düzeltme payı
// faturadan faturaya kaydırınca (ör. vade değişti) kapatılabilir tutar düşmediği hâlde yenileme çakışma diye dururdu. shares: [şüpheli satırın kimliği, kuruş].
function addInvoiceShares(items, shares) {
  const byInvoice = new Map([...items].filter(([id]) => invoiceItemKey(id)).map(([id, item]) => [invoiceItemKey(id), item]));
  for (const [id, minor] of shares) {
    const item = byInvoice.get(invoiceShareKey(id));
    if (item) item.minor += minor;
  }
  return items;
}

/** Planın açık kalemleri: Map(kalem → { cari, minor }); fatura kaleminde şüpheli payı da içindedir. */
export function planItemsOf(plan) {
  const out = new Map();
  // 2.5.2 D4c TUR 4 — İş 7 (BM-D5T3-1 (4)): kalemin carisinin adı ve belgesinin numarası da (çakışma iletisi; aynı adlı iki cari belge no ile ayrışır). Karşılaştırma alanları AYNEN.
  for (const account of plan?.newYear?.cariler || []) for (const line of account.satirlar || []) if (line.tur === "acik-kalem") out.set(line.kimlik, { cari: account.cari, minor: Math.abs(Number(line.tutarMinor) || 0), ad: account.ad || "", belgeNo: line.belge?.no || "" });
  return addInvoiceShares(out, (plan?.newYear?.supheli || []).flatMap(row => (row.parcalar || []).map(piece => [piece.kimlik, piece.minor])));
}

const sameRow = (store, table, key, cols) => {
  const list = cols.map(col => `"${col}"`).join(", ");
  const t = ident(table);
  const n = store.get(`SELECT COUNT(*) AS n FROM (SELECT ${list} FROM main.${t} WHERE id = ?1 EXCEPT SELECT ${list} FROM b.${t} WHERE id = ?1)`, key).n;
  const m = store.get(`SELECT COUNT(*) AS n FROM (SELECT ${list} FROM b.${t} WHERE id = ?1 EXCEPT SELECT ${list} FROM main.${t} WHERE id = ?1)`, key).n;
  return !Number(n) && !Number(m);
};

// 2.5.7 (S-YEN-1 = A yalnız ELLE ya da Excel'den değiştirilen fiyatı durdurur): yeni yılda yalnız ALIŞIN değiştirdiği Alış Fiyatı çakışma değildir. Yeni yılda duran alış varsa onun fiyatı kalır,
// yoksa oturumunki geçer. Dönüş: kartın fiyatı ya da null (kartın başka alanı da değişmiş, ya da fiyat elle değişmiş — bugünkü kural).
function renewedCardPrice(store, id, cols) {
  if (!sameRow(store, "stock_items", id, cols.filter(col => col !== "unit_price"))) return null;
  const prices = newYearPrices(store, id);
  if (prices.some(row => row.trace && !store.get("SELECT 1 AS found FROM b.audit_events WHERE id = ?", row.trace))) return null;
  const last = prices.at(-1);
  if (last?.kind === "document") return last.price;
  if (sameRow(store, "stock_items", id, cols)) return null;
  // Oturumun KARTI okunmaz: kaynak devir öncesidir, düzeltilen Aralık belgesinden sonra yeni yılda iptal edilmiş Ocak alışının fiyatını taşıyabilir. Oturumda fiyat yazılmadıysa yeni yılın kartı
  // doğrudur (carrySessionPrices onu düşen Aralık belgesinden arındırmıştır).
  return newDevirPrices(store).session?.[id] ?? priceIn(store, "main", id);
}
const newDevirPrices = store => JSON.parse(store.get("SELECT value FROM n.settings WHERE key = ?", DEVIR_PRICES_KEY)?.value || "{}");
const priceIn = (store, schema, id) => Number(store.get(`SELECT unit_price AS price FROM ${schema}.stock_items WHERE id = ?`, id)?.price) || 0;
// Yeni yılın yanlış alışı sonradan iptal edilirse kart kesim gününün DÜZELTİLMİŞ fiyatına döner (stock-price.mjs). O fiyat oturumun KARTINDAN okunmaz: kaynak devir öncesidir, kart Ocak alışını da
// taşır; oturumda yazılanlardan okunur (latePricesOf session). Ocak'ta girilmiş Aralık belgesi (late) devirden ÖNCE yazıldıysa yeni yılın sırasındadır; oturumda eklenen Aralık belgesi ise kesim gününün
// fiyatıdır (yeni yılda duran alış ondan sonra gelir). late, üstüne yazdığı alış yeni yılda duruyorsa kalır; öyle bir alış yoksa oturumun fiyatı geçer. Kaynak bütün oturumları taşır: önceki Yenile'nin
// yazdığı kayıt okunmaz (o düzeltme geri alınmış olabilir).
function carrySessionPrices(store, K, at) {
  const { prices = {}, late = {}, session = {} } = newDevirPrices(store);
  for (const [id, price] of Object.entries(session)) {
    prices[id] = price;
    if (late[id] && !newYearPrices(store, id).some(row => row.kind === "document" && !row.late && row.at < late[id].at)) delete late[id];
  }
  const before = devirPricesOf(store);
  const ids = [...new Set([...Object.keys(before.prices), ...Object.keys(prices)])].filter(id => store.get("SELECT 1 AS found FROM stock_items WHERE id = ?", id));
  const old = cutBasesOf(store, ids);
  writeDevirPrices(store, K, prices, at, { late });
  // Oturumda düşen ya da düzeltilen Aralık belgesinin (geç belge dahil) fiyatını taşıyan kart: oturumun kartı değişmediyse aşağıdaki aktarım ürüne uğramaz.
  const fallen = Object.entries(before.K === K ? before.late : {}).filter(([id, row]) => late[id]?.price !== row.price).map(([itemId, row]) => ({ itemId, id: "", at: row.at, price: row.price }));
  // 2.5.7'den önceki devirden beri düşmüş bir belgenin fiyatını taşıyan karta dokunulmaz: fiyatı oturumdan ÖNCE de düzelmişti, yöneticiye sorulur (stock-price.mjs staleCardPrices).
  const source = store.all("PRAGMA database_list").find(row => row.name === "b").file;
  const earlier = (ids.length && withArchiveDb(source, db => ({ prices: correctedPricesAt(db, K), fallen: fallenOf(db) }))) || { prices: new Map(), fallen: new Map() };
  const asked = id => session[id] === undefined && !(before.K === K && id in before.prices) && earlier.prices.has(id) && samePrice(earlier.prices.get(id), prices[id])
    && (earlier.fallen.get(id) || []).some(row => samePrice(row.price, old.get(id)));
  for (const [itemId, price] of cutBasesOf(store, ids)) if (!samePrice(price, old.get(itemId)) && !asked(itemId)) fallen.push({ itemId, id: "", at: "", price: old.get(itemId) });
  if (fallen.length) refreshCardPrices(store, fallen, lastTraceAt(store) || at);
}

/** 'İki yerde' durağının kayıtları kullanıcının gördüğü adlarla: taksit satırları kartında toplanır. Dönüş: { adlar: [{ tur, ad, cari }], adet } (adet: ayrı kart sayısı). */
function clashNames(store, clash) {
  const cards = new Map();
  for (const { tablo, satir } of clash) {
    const own = (table, sql) => ["main", "s", "b"].map(schema => store.get(sql(schema), satir)).find(Boolean) || null;
    const planId = tablo === "plan_items" ? own("plan_items", schema => `SELECT plan_id AS id FROM ${schema}.plan_items WHERE id = ?`)?.id : satir;
    const table = tablo === "plan_items" ? "plans" : tablo;
    const key = `${table}|${planId || satir}`;
    if (cards.has(key)) continue;
    const named = ["plans", "accounts", "stock_items", "bank_accounts"].includes(table)
      ? ["main", "s", "b"].map(schema => store.get(table === "plans" ? `SELECT p.name AS ad, COALESCE(a.name, '') AS cari FROM ${schema}.plans p LEFT JOIN ${schema}.accounts a ON a.id = p.account_id WHERE p.id = ?` : `SELECT name AS ad, '' AS cari FROM ${schema}.${table} WHERE id = ?`, planId || satir)).find(Boolean)
      : null;
    cards.set(key, named?.ad ? { tur: table, ad: named.ad, cari: named.cari } : null);
  }
  return { adlar: [...cards.values()].filter(Boolean).slice(0, 5), adet: cards.size };
}

const PLAN_CARD = Object.freeze({ plans: "id", plan_items: "plan_id" });
// Kartın kullanıcı yazısı: tutarını ve taksitlerini etkilemez — yeni yıldaki hâli kalır.
const CARD_TEXT = Object.freeze(["name", "note", "phone", "ref_no", "group_id", "subgroup_id"]);
const CARD_CLOSE = Object.freeze(["status", "closed_at", "close_rule"]);
const cardCols = (store, table) => contentCols(table, columnsOf(store, table)).filter(col => !(DEVIR_TOUCHED[table] || []).includes(col)).sort();
const cardRows = (store, schema, table, id, cols) => store.all(`SELECT ${cols.map(col => `"${col}"`).join(", ")} FROM ${schema}.${table} WHERE ${PLAN_CARD[table]} = ? ORDER BY id`, id).map(row => ({ ...row }));
/** Devri Yenile açılırken kopyada iptal edilen iadenin büyüttüğü kartların iptalden ÖNCEKİ satırları. db: iptalden sonraki kopya; before: önceki tabanın yolu. Dönüş: [{ id, plans: [satır], plan_items: [satır] }]. */
export function cardsBeforeCancel(db, before) {
  const store = { all: (sql, ...args) => db.prepare(sql).all(...args) };
  db.exec(`ATTACH DATABASE '${before.replaceAll("'", "''")}' AS o`);
  try {
    const cols = Object.fromEntries(Object.keys(PLAN_CARD).map(table => [table, cardCols(store, table)]));
    const changed = Object.entries(PLAN_CARD).flatMap(([table, key]) => {
      const list = cols[table].map(col => `"${col}"`).join(", ");
      return [["main", "o"], ["o", "main"]].map(([x, y]) => `SELECT "${key}" AS id FROM (SELECT ${list} FROM ${x}.${table} EXCEPT SELECT ${list} FROM ${y}.${table})`);
    }).join(" UNION ");
    return store.all(changed).map(({ id }) => ({ id, ...Object.fromEntries(Object.keys(PLAN_CARD).map(table => [table, cardRows(store, "o", table, id, cols[table])])) }));
  } finally {
    db.exec("DETACH DATABASE o");
  }
}
/**
 * O kartların yeni yıldaki hâli. İade 2.5.7 ve öncesinde iptal edildiyse kart yeni yılda büyümedi (fatura arşivdedir), oturumun kopyasında büyür (devredilmemiş dosyadaki gibi); 2.5.8'de iptal kartı yeni
 * yılda da büyütür, iki hâl de kullanıcının değişikliği değildir. Dönüş: Map(kart → { ayni, yazisi, kapandi, oturumda, tam }): ayni — kartın tutarı, durumu ve taksitleri devirden sonra yeni yılda elle
 * değişmemiş; yazisi — yalnız yazısı (CARD_TEXT) değişmiş; kapandi — yalnız kapatılmış; oturumda — kullanıcı onu düzeltme oturumunda değiştirmiş; tam — toplamı oturumdakiyle aynı (söylenecek eksik yok).
 */
function grownCards(store, eskiKartlar, diff) {
  const out = new Map();
  const touched = new Set(["eklenen", "degisen", "silinen"].flatMap(key => diff.tablolar.plans?.[key] || []));
  const items = ["eklenen", "degisen", "silinen"].flatMap(key => diff.tablolar.plan_items?.[key] || []);
  if (items.length) for (const row of store.all("SELECT plan_id AS id FROM s.plan_items WHERE id IN (SELECT value FROM json_each(?1)) UNION SELECT plan_id FROM b.plan_items WHERE id IN (SELECT value FROM json_each(?1))", JSON.stringify(items))) touched.add(row.id);
  for (const card of eskiKartlar) {
    const [live, grownHere] = ["main", "b"].map(schema => Object.fromEntries(Object.keys(PLAN_CARD).map(table => [table, cardRows(store, schema, table, card.id, cardCols(store, table))])));
    const same = drop => [card, grownHere].some(base => Object.keys(PLAN_CARD).every(table => {
      const text = rows => JSON.stringify(rows.map(row => Object.entries(row).filter(([col]) => table !== "plans" || !drop.includes(col))));
      return text(live[table]) === text(base[table]);
    }));
    const ayni = same(CARD_TEXT);
    const kapandi = !ayni && live.plans[0]?.status === "closed" && same([...CARD_TEXT, ...CARD_CLOSE]);
    const tam = Boolean(store.get("SELECT 1 AS found FROM main.plans p JOIN s.plans x ON x.id = p.id AND x.total = p.total WHERE p.id = ?", card.id));
    out.set(card.id, { ayni, yazisi: ayni && !same([]), kapandi, oturumda: touched.has(card.id), tam });
  }
  return out;
}
/** Kart oturumdaki hâliyle bütün olarak yeni yıla yazılır (kartın toplamı taksitlerinin toplamıdır; yarım aktarılmaz). yazisi: kartın yazısı yeni yılda değişmiş, o hâli kalır. */
function writeCard(store, id, yazisi) {
  for (const table of Object.keys(PLAN_CARD)) {
    const cols = columnsOf(store, table).filter(col => !(DEVIR_TOUCHED[table] || []).includes(col) && !(yazisi && table === "plans" && CARD_TEXT.includes(col)));
    const all = columnsOf(store, table).map(col => `"${col}"`).join(", ");
    const key = PLAN_CARD[table];
    if (table === "plan_items") {
      store.run("DELETE FROM main.plan_items WHERE plan_id = ?1 AND id NOT IN (SELECT id FROM s.plan_items WHERE plan_id = ?1)", id);
      store.run(`INSERT INTO main.plan_items (${all}) SELECT ${all} FROM s.plan_items WHERE plan_id = ?1 AND id NOT IN (SELECT id FROM main.plan_items WHERE plan_id = ?1)`, id);
    }
    const set = cols.filter(col => col !== "id").map(col => `"${col}" = (SELECT x."${col}" FROM s.${table} x WHERE x.id = ${table}.id)`).join(", ");
    store.run(`UPDATE main.${table} SET ${set} WHERE ${key} = ?1`, id);
  }
}

/**
 * S-254-D2-1 = A: oturumda kalkan taksite (ya da kaldırılan karta) yeni yılda bağlanmış tahsilat. Taksit silinirse tahsilat olmayan taksite bağlı kalırdı. Dönüş: { satirlar: Set(taksit), taksitler:
 * [{ kart, cari, vade, tutarMinor, kartKalkiyor, tahsilatlar: [{ tarih, minor, evrak }] }] } — yeni yılda değişmiş taksit burada yok ('iki yerde' durağı).
 */
function heldInstallments(store, diff, grown = new Map()) {
  const out = { satirlar: new Set(), taksitler: [] };
  const push = (row, tahsilatlar, kartKalkiyor) => out.taksitler.push({ kart: row.kart || "", cari: row.cari || "", vade: row.vade || "", tutarMinor: minorOf(row.tutar), kartKalkiyor, tahsilatlar: tahsilatlar.map(item => ({ tarih: item.date, minor: minorOf(item.amount), evrak: item.evrak === 1 })) });
  const items = diff.tablolar.plan_items?.silinen || [];
  if (items.length && has(store, "plan_items")) {
    const compare = contentCols("plan_items", columnsOf(store, "plan_items"));
    for (const row of store.all("SELECT i.id, i.plan_id AS planId, i.due_date AS vade, i.amount AS tutar, p.name AS kart, a.name AS cari FROM main.plan_items i JOIN main.plans p ON p.id = i.plan_id LEFT JOIN main.accounts a ON a.id = p.account_id WHERE i.id IN (SELECT value FROM json_each(?)) ORDER BY p.name, i.due_date", JSON.stringify(items))) {
      const bound = store.all("SELECT date, amount, COALESCE(cheque_id, '') <> '' AS evrak FROM main.plan_entries WHERE item_id = ? ORDER BY date", row.id);
      if (!bound.length || !(grown.get(row.planId)?.ayni ?? sameRow(store, "plan_items", row.id, compare))) continue;
      out.satirlar.add(row.id);
      push(row, bound, false);
    }
  }
  // Faturanın iptali tahsilatsız kartı kaldırır; kartın yeni yılda tahsilatı ya da evrakı varsa kart onlarla birlikte kaybolurdu.
  const plans = diff.tablolar.plans?.degisen || [];
  if (plans.length && has(store, "plans")) {
    for (const row of store.all("SELECT p.id, p.total AS tutar, p.name AS kart, a.name AS cari FROM main.plans p JOIN s.plans x ON x.id = p.id LEFT JOIN main.accounts a ON a.id = p.account_id WHERE p.id IN (SELECT value FROM json_each(?)) AND x.deleted_at IS NOT NULL AND p.deleted_at IS NULL ORDER BY p.name", JSON.stringify(plans))) {
      const bound = store.all("SELECT date, amount, 0 AS evrak FROM main.plan_entries WHERE plan_id = ?1 AND COALESCE(devir_run, '') = '' AND COALESCE(cheque_id, '') = '' UNION ALL SELECT issue_date, amount, 1 FROM main.cheques WHERE plan_id = ?1 AND COALESCE(deleted_at, '') = '' ORDER BY 1", row.id);
      if (bound.length) push(row, bound, true);
    }
  }
  return out;
}

/**
 * S-KD3-3 = a (devirli = devirsiz): iadesi olan fatura iptal edilmez, düzenlenmez, miktarından çok iade edilmez. Yeni yılda kesilmiş iadeyi düzeltme oturumu göremez; Bitir bakar. Düzenleme
 * fatura satırlarını yeniden yazar (kimlikleri değişir): iadenin bağlı olduğu satır kalmaz. Oturumda dokunulmamış fatura durdurmaz (ölçü tabanla karşılaştırılır).
 * Dönüş: [{ fatura, no, tarih, cari, neden: "iptal" | "duzenleme" | "miktar", iadeler: [{ no, tarih, ad, miktar, birim }], asan: { ad, birim, faturada, once, sonra } | null }].
 */
function brokenReturns(store, K) {
  if (!has(store, "invoices") || !has(store, "invoice_lines")) return [];
  const returned = schema => `COALESCE((SELECT SUM(l.qty) FROM ${schema}.invoice_lines l JOIN ${schema}.invoices i ON i.id = l.invoice_id AND i.status = 'issued' AND i.issue_date <= ?1 WHERE l.origin_line_id = o.id), 0)`;
  const rows = store.all(
    `SELECT f.id AS fatura, f.number AS no, f.issue_date AS tarih, COALESCE(a.name, '') AS cari, o.id AS satir, o.name AS ad, o.unit AS birim, r.number AS iadeNo, r.issue_date AS iadeGunu, n.qty AS miktar,
            COALESCE(y.status, '') AS durum, x.qty AS faturada, ${returned("s")} AS once, o.qty - ${returned("b")} AS tabanKalan
     FROM main.invoices r JOIN main.invoice_lines n ON n.invoice_id = r.id JOIN b.invoice_lines o ON o.id = n.origin_line_id JOIN b.invoices f ON f.id = o.invoice_id AND f.status = 'issued' AND f.issue_date <= ?1
     LEFT JOIN s.invoices y ON y.id = f.id LEFT JOIN s.invoice_lines x ON x.id = o.id LEFT JOIN main.accounts a ON a.id = r.account_id
     WHERE r.kind IN ('sale_return', 'purchase_return') AND r.status = 'issued' AND r.issue_date > ?1 ORDER BY f.issue_date, f.id, r.issue_date, r.rowid, n.rowid`,
    K,
  );
  const sonra = new Map();
  for (const row of rows) sonra.set(row.satir, (sonra.get(row.satir) || 0) + row.miktar);
  const EPS = 0.0005;
  const out = new Map();
  for (const row of rows) {
    const kalan = row.faturada - row.once;
    const neden = row.durum !== "issued" ? "iptal" : row.faturada === null ? "duzenleme" : kalan + EPS < Math.min(sonra.get(row.satir), row.tabanKalan) ? "miktar" : "";
    if (!neden) continue;
    const key = neden === "miktar" ? row.satir : row.fatura;
    const asan = neden === "miktar" ? { ad: row.ad, birim: row.birim, faturada: row.faturada, once: row.once, sonra: sonra.get(row.satir) } : null;
    const item = out.get(key) || { fatura: row.fatura, no: row.no || "", tarih: row.tarih, cari: row.cari, neden, iadeler: [], asan };
    item.iadeler.push({ no: row.iadeNo || "", tarih: row.iadeGunu, ad: row.ad, miktar: row.miktar, birim: row.birim });
    out.set(key, item);
  }
  return [...out.values()];
}

// Kartın taksitleri (vade, tutar, sayı) verilen andan sonra yeni yılda değişmiş mi — denetim izinden (routes/plans.mjs).
const itemsChangedAfter = (store, planId, at) => store.all(
  `SELECT type, payload_json AS payload FROM main.audit_events WHERE created_at > ?1 AND ((entity_id = ?2 AND type IN ('plan.updated', 'plan.distributed', 'plan.trimmed', 'plan.grown', 'plan.recut'))
     OR (type IN ('plan.item.created', 'plan.item.updated', 'plan.item.deleted') AND json_valid(payload_json) AND json_extract(payload_json, '$.planId') = ?2))`, at, planId,
).some(row => {
  if (row.type !== "plan.updated") return true;
  const { previous, total } = JSON.parse(row.payload || "{}") || {};
  return total !== undefined && minorOf(total) !== minorOf(previous?.total);
});
/**
 * Yeni yılda yazılmış iadenin "hangi taksiti kapattı" kaydı (routes/invoices.mjs captureHeld) yazıldığı günkü borç sırasıdır; devredilmemiş dosyada sonradan yapılan hiçbir düzeltme onu değiştirmez.
 * Devri Yenile de değiştirmez. Tek ayrık: borç geçmişini yazmayan sürümün (2.5.4 ve öncesi) devrinde yazılmış kayıt sırası yanlış kurulmuş olabilir — yeni yazılan geçmişle yeniden kurulur; ancak o
 * sıra bugün duran satırlardan AYNEN çıkıyorsa (iadeden sonra silinen, iptal edilen ya da düzeltilen kayıt varsa o günkü sıra bilinemez) ve taksitler iadeden sonra değişmemişse. Tutarı değişecekse
 * kayıt AYNEN kalır: kartın küçülmesi o tutara bağlıdır.
 */
const itemParts = items => JSON.stringify((items || []).map(item => [item.id, minorOf(item.take)]));
function replayReturns(store, K, rows, decide) {
  const write = (row, list) => store.run("UPDATE main.invoices SET payment_json = ? WHERE id = ?", JSON.stringify({ ...row.payment, heldCutItems: list && { [row.planId]: list } }), row.id);
  for (const row of rows) write(row, undefined);
  for (const row of rows) {
    const input = createObligationInput({ store });
    const lines = (input.ledgerLines({ ids: [row.accountId] }).get(row.accountId) || []).filter(line => line.date <= K || String(line.id).startsWith("devir-") || line.devirCard || line.devirOpening || line.sourceId === row.id || String(line.at || "") <= row.at);
    const cuts = buildObligations(input.accountInput(row.accountId, row.day, lines)).installments.get(row.planId) || new Map();
    const list = store.all("SELECT id, seq, due_date AS dueDate, note FROM main.plan_items WHERE plan_id = ? ORDER BY due_date, seq", row.planId)
      .map(item => ({ id: item.id, seq: Number(item.seq) || 0, dueDate: item.dueDate || "", note: item.note || "", take: Number(cuts.get(item.id)?.byNote?.[row.id]) || 0 })).filter(item => item.take > 0.005);
    write(row, decide(row, list, row.payment.heldCutItems[row.planId]));
  }
}
/** Yeniden kurulabilecek kayıtlar (önceki devrin satırları kalkmadan okunur): önceki devir geçmiş yazmamışsa, bugün duran satırlardan aynen çıkanlar. */
function oldOrderReturns(store, { K, runId }) {
  if (!has(store, "invoices") || !has(store, "plan_items")) return [];
  if (has(store, "devir_history") && store.get("SELECT 1 AS found FROM main.devir_history WHERE run_id = ? LIMIT 1", runId)) return [];
  const rows = store.all(
    "SELECT id, account_id AS accountId, payment_json AS json, created_at AS at, issue_date AS day FROM main.invoices WHERE kind = 'sale_return' AND status = 'issued' AND issue_date > ? AND payment_json LIKE '%heldCutItems%' ORDER BY created_at, rowid", K,
  ).flatMap(row => {
    const payment = JSON.parse(row.json);
    const [planId] = Object.keys(payment.heldCutItems || {});
    return planId && store.get("SELECT 1 AS found FROM main.plans WHERE id = ? AND devir_run = ?", planId, runId) && !itemsChangedAfter(store, planId, row.at) ? [{ ...row, payment, planId }] : [];
  });
  const same = new Set();
  replayReturns(store, K, rows, (row, list, old) => {
    if (itemParts(list) === itemParts(old)) same.add(row.id);
    return old;
  });
  return rows.filter(row => same.has(row.id));
}
function rewriteReturnItems(store, K, rows) {
  const total = items => items.reduce((sum, item) => sum + minorOf(item.take), 0);
  let changed = 0;
  replayReturns(store, K, rows, (row, list, old) => {
    if (total(list) !== total(old) || itemParts(list) === itemParts(old)) return old;
    changed += 1;
    return list;
  });
  return changed;
}

/**
 * Oturumda (main; taban b) şüphelideki faturası iptal ya da iade edilmiş cari: kesim gününde borcu şüphelideki tutarın altına inmişse devrin denetimi tutmaz.
 * Dönüş: [{ cari, borcMinor, supheliMinor, belgeler: [{ no, minor, iadeMinor }] }] — iptalde iadeMinor 0.
 */
export function doubtfulAboveBalance(store, K) {
  if (!has(store, "doubtful_receivables") || !has(store, "invoices")) return [];
  const rows = store.all(
    `SELECT f.account_id AS id, COALESCE(NULLIF(f.number, ''), 'numarasız fatura') AS no, f.try_payable AS tutar, 0 AS iade FROM main.invoices f JOIN b.invoices o ON o.id = f.id AND o.status = 'issued'
       WHERE f.kind = 'sale' AND f.status = 'cancelled' AND f.issue_date <= ?1 AND f.account_id IN (SELECT account_id FROM main.doubtful_receivables WHERE status = 'open')
     UNION ALL SELECT r.account_id, COALESCE(NULLIF(f.number, ''), 'numarasız fatura'), f.try_payable, r.try_payable FROM main.invoices r JOIN main.invoices f ON f.id = r.original_id
       WHERE r.kind = 'sale_return' AND r.status = 'issued' AND r.issue_date <= ?1 AND NOT EXISTS (SELECT 1 FROM b.invoices o WHERE o.id = r.id AND o.status = 'issued')
         AND r.account_id IN (SELECT account_id FROM main.doubtful_receivables WHERE status = 'open')`, K,
  );
  const byAccount = new Map();
  for (const row of rows) byAccount.set(row.id, [...(byAccount.get(row.id) || []), { no: row.no, minor: minorOf(row.tutar), iadeMinor: minorOf(row.iade) }]);
  const ledgers = byAccount.size ? createObligationInput({ store }).ledgerLines({ ids: [...byAccount.keys()] }) : new Map();
  const out = [];
  for (const [id, belgeler] of byAccount) {
    const borcMinor = (ledgers.get(id) || []).reduce((sum, line) => (line.date <= K ? sum + minorOf(line.debit) - minorOf(line.credit) : sum), 0);
    const { records, state } = doubtfulState(store, { parties: [id] });
    const supheliMinor = records.reduce((sum, record) => sum + (state.get(record.id)?.remaining || 0), 0);
    if (supheliMinor > borcMinor) out.push({ cari: store.get("SELECT name FROM main.accounts WHERE id = ?", id)?.name || "", borcMinor, supheliMinor, belgeler });
  }
  return out;
}
/** Devrin kendi yolu durduğunda (ön denetim, değişmez) yeni yıldaki iadelerin durumu da okunur: nedenler birlikte yazılır. Dönüş: ek neden dizisi. */
export function returnStopsOf(store, K) {
  const broken = brokenReturns(store, K);
  return broken.length ? [{ kod: "yenile-iadeli-fatura", ayrinti: { faturalar: broken.slice(0, 5), adet: broken.length } }] : [];
}

const bondKeyOf = ({ tablo, satir, alan }) => `${tablo}|${satir}|${alan}`;

/**
 * Canlı yeni yılın KOPYASINDA Yenile (dış işlemin içinde; bağlantıya taban `b`, düzeltilmiş kaynak `s`, yeni planın yeni yıl çıktısı `n` ATTACH edilmiş).
 * services: devir-worker.mjs servicesFor(store, time, { bank: true }) — floorRows düzeltilmiş kaynaktan. kaynak: { once, sonra } — taban ve düzeltilmiş dosyanın kendi store'ları. Dönüş: { sonuc } ya da hata (devirNeden "yenile-*", ayrinti).
 */
export function renewNewYear(store, services, { K, diff, oldRunId, runId, oldPlan, newPlan, kaynak, user, at, firstAt = "", eskiKartlar = [] }) {
  const stop = (kod, ayrinti) => Object.assign(new Error(kod), { devirNeden: kod, ayrinti });
  const nedenler = []; // 1–3. adımların durma nedenleri BİRLİKTE gösterilir (DEVİR NEDEN DURDU)
  const next = nextDayOf(K);
  const out = { silinen: {}, geriDonen: {}, birlestirilen: {}, korunanBag: [], yeniYildaKalan: [], ayarlar: diff.ayarlar || [] };
  // 0. Ön koşullar: önceki devrin satırları bu dosyada (devir.years aynı çalışma).
  // 1. Açık evrak / şüpheli / POS: yeni planın yeni yıla taşıdığı küme yeni yıl dosyasındakiyle AYNI olmalı (oturumda bunlar değiştiyse yerinde birleştirme yapılamaz — DURUR).
  const moved = [];
  const setOf = rows => new Set(rows);
  const sameSet = (a, b) => a.size === b.size && [...a].every(item => b.has(item));
  // Kümelerin farkı adıyla: yalnız birinde olan kayıtlar (düzeltilmiş kaynakta, yoksa yeni yılda).
  const namesOf = (table, keys) => {
    const cols = columnsOf(store, table);
    return [...namedRecords(store, new Map([[table, { keys, key: "id", cols: cols.filter(col => !["event_id", "source_id", "invoice_id"].includes(col)) }]]), ["s", "main"].filter(schema => columnsOf(store, table, schema).length)).values()];
  };
  const differ = (a, b) => [...[...a].filter(id => !b.has(id)), ...[...b].filter(id => !a.has(id))];
  if (has(store, "cheques")) {
    const want = setOf((newPlan.newYear?.evraklar || []).map(row => row.evrak));
    const now = setOf(store.all("SELECT id FROM main.cheques WHERE issue_date <= ?", K).map(row => row.id));
    if (!sameSet(want, now)) moved.push({ tur: "evrak", yeni: want.size, simdiki: now.size, kayitlar: namesOf("cheques", differ(want, now)) });
  }
  if (has(store, "doubtful_receivables")) {
    const want = setOf((newPlan.newYear?.supheli || []).map(row => row.kayit));
    const now = setOf(store.all("SELECT id FROM main.doubtful_receivables WHERE date <= ?", K).map(row => row.id));
    if (!sameSet(want, now)) moved.push({ tur: "supheli", yeni: want.size, simdiki: now.size, kayitlar: namesOf("doubtful_receivables", differ(want, now)) });
  }
  if (has(store, "pos_sales")) {
    const done = "SELECT x.id FROM s.pos_sales x WHERE x.date <= ?1 AND NOT EXISTS (SELECT 1 FROM s.pos_items i WHERE i.sale_id = x.id AND (i.status = 'pending' OR i.settled_on > ?1))";
    const want = setOf(store.all(`SELECT id FROM s.pos_sales WHERE date <= ?1 AND id NOT IN (${done})`, K).map(row => row.id));
    const now = setOf(store.all("SELECT id FROM main.pos_sales WHERE date <= ?", K).map(row => row.id));
    if (!sameSet(want, now)) moved.push({ tur: "pos", yeni: want.size, simdiki: now.size });
  }
  // A sınıfının oturumda değişen ≤K satırı yeni yıl dosyasında da duruyorsa (açık evrak / şüpheli / POS / bekleyen banka işi) DURUR.
  for (const [table, row] of Object.entries(diff.tablolar)) {
    if (row.sinif !== "A" || NEVER_PRUNED.has(table) || !has(store, table)) continue;
    const keys = [...row.eklenen, ...row.degisen, ...row.silinen];
    if (!keys.length) continue;
    const present = Number(store.get(`SELECT COUNT(*) AS n FROM main.${ident(table)} WHERE ${keyExprOf(store, table)} IN (SELECT value FROM json_each(?))`, JSON.stringify(keys)).n) || 0;
    if (present) moved.push({ tur: "tablo", tablo: table, adet: present, kayitlar: NAMED.some(([name]) => name === table) ? namesOf(table, keys) : [] });
  }
  if (moved.length) nedenler.push({ kod: "yenile-tasinan-kalem", ayrinti: { kalemler: moved } });
  // 2. Çakışma (S-YEN-1 = A): kalem bağları.
  const bonds = bondsOfNewYear(store);
  const carried = like => store.all("SELECT id, account_id AS cari, amount FROM main.account_entries WHERE devir_run = ? AND id LIKE ?", oldRunId, like).map(row => ({ ...row, minor: Math.abs(minorOf(row.amount)) }));
  const oldItems = addInvoiceShares(new Map(carried(KALEM).map(row => [row.id, { cari: row.cari, minor: row.minor }])), carried("devir-____-supheli-%").map(row => [row.id, row.minor]));
  const openedItems = new Set(store.all("SELECT id, created_at AS createdAt FROM main.account_entries WHERE devir_run = ? AND id LIKE ?", oldRunId, KALEM).filter(row => !writtenByDevir(row)).map(row => row.id));
  const newPlanItems = planItemsOf(newPlan);
  const oldPlanItems = planItemsOf(oldPlan);
  // İş 7: çakışma satırına cari adı ve belge no (yeni planın kalemi; kalem kalmadıysa önceki planınki; ad yoksa yeni yıl dosyasındaki cari kartı).
  const accountName = id => (id && has(store, "accounts") ? store.get("SELECT name FROM main.accounts WHERE id = ?", id)?.name || "" : "");
  const broken = brokenReturns(store, K);
  const brokenItems = new Set(broken.map(row => invoiceItemKey(`devir-${K.slice(0, 4)}-kalem-inv:${row.fatura}`)));
  // Kaleme yalnız o iade bağlıysa neden iadenin kendi iletisindedir (iki ileti aynı şeyi söylemez).
  const onlyReturns = row => row.satirlar.every(item => item.tablo === "invoices") && brokenItems.has(invoiceItemKey(row.kalem));
  // Yeni planın kalemi bağa yetmiyorsa ya da yoksa ölçü belgenin kendi tutarıdır (ownAmounts); yetiyorsa çakışma olamaz, sıra kurulmaz.
  const [oldFull, newFull, unchangedFull] = [new Map(oldItems), new Map(newPlanItems), new Map(oldPlanItems)];
  const measured = withEmptiedOffsets(store, bonds, K.slice(0, 4));
  const short = [...measured].filter(([kalem, bond]) => !(newPlanItems.get(kalem)?.minor >= bond.minor)).map(([kalem, bond]) => [kalem, bond.cari || store.get("SELECT account_id AS cari FROM main.account_entries WHERE id = ?", kalem)?.cari || ""]);
  const [ownOnce, ownSonra] = short.length ? [kaynak.once, kaynak.sonra].map(source => ownAmounts(source, K, new Map(short))) : [new Map(), new Map()];
  for (const [kalem, own] of ownOnce) {
    oldFull.set(kalem, own);
    unchangedFull.set(kalem, own);
    if (ownSonra.get(kalem)?.minor > 0) newFull.set(kalem, ownSonra.get(kalem));
    else newFull.delete(kalem);
  }
  for (const [kalem, bond] of measured) if (bond.bosalan && !ownOnce.has(kalem)) measured.delete(kalem);
  const conflicts = renewConflicts({ bonds: measured, oldItems: oldFull, newItems: newFull, unchangedItems: unchangedFull })
    .filter(row => !onlyReturns(row))
    .map(row => {
      const item = newPlanItems.get(row.kalem) || oldPlanItems.get(row.kalem) || {};
      return { ...row, cariAd: item.ad || accountName(row.cari), belgeNo: item.belgeNo || ownOnce.get(row.kalem)?.belgeNo || "" };
    });
  if (conflicts.length) nedenler.push({ kod: "yenile-cakisma", ayrinti: { cakisma: conflicts } });
  if (broken.length) nedenler.push({ kod: "yenile-iadeli-fatura", ayrinti: { faturalar: broken.slice(0, 5), adet: broken.length } });
  // Önceki devrin açılış fişi kullanıcı tarafından ters kaydedildiyse DURUR (fiş silinmeden önce sayılır).
  // 3. Sabit (D) ve hiç budanmayan (A: kart) kayıtların düzeltmesi: eklenen → yeni yıla eklenir; değişen → yeni yıldaki satır kaynaktaki (taban) gibiyse düzeltilir, değilse DURUR (iki yerde
  //    değişti); silinen → yeni yılda KALIR (listede). 2.5.4 yenile — TAKSİT satırı ayrı: kartın toplamı taksitlerinin toplamıdır, yarım aktarılan taksit kartı sessizce bozar → oturumda değişen satır
  //    yeni yılda yoksa (yeniden dağıtılmış kart) DURUR; silinen satır yeni yılda da silinir (değişmişse ya da yoksa DURUR; yeni yıl tahsilatı bağlıysa kendi nedeniyle DURUR — S-254-D2-1 = A).
  const clash = [];
  if (has(store, "stock_items")) carrySessionPrices(store, K, at);
  const liveLock = services.period.lockedUntil() || "";
  const eskiSirali = liveLock >= K ? oldOrderReturns(store, { K, runId: oldRunId }) : [];
  const grown = grownCards(store, eskiKartlar, diff);
  const held = heldInstallments(store, diff, grown);
  const ownCard = (table, key) => grown.size > 0 && Object.hasOwn(PLAN_CARD, table) && Boolean(store.get(table === "plans" ? "SELECT 1 AS found FROM json_each(?1) j WHERE j.value = ?2" : "SELECT 1 AS found FROM json_each(?1) j WHERE j.value IN (SELECT plan_id FROM s.plan_items WHERE id = ?2 UNION SELECT plan_id FROM b.plan_items WHERE id = ?2)", JSON.stringify([...grown.keys()]), key));
  for (const [table, row] of Object.entries(diff.tablolar)) {
    if (!(row.sinif === "D" || NEVER_PRUNED.has(table)) || !has(store, table)) continue;
    const cols = columnsOf(store, table);
    if (!cols.includes("id")) {
      if (row.eklenen.length || row.degisen.length) clash.push({ tablo: table, adet: row.eklenen.length + row.degisen.length, neden: "anahtarsiz" });
      continue;
    }
    const rest = keys => keys.filter(key => !ownCard(table, key)); // yeni yılda iptal edilmiş iadenin büyüttüğü kartlar aşağıda bütün olarak taşınır
    const skip = new Set(DEVIR_TOUCHED[table] || []);
    const written = cols.filter(col => !skip.has(col));
    const compare = contentCols(table, written);
    const list = cols.map(col => `"${col}"`).join(", ");
    const t = ident(table);
    let added = 0;
    for (const key of rest(row.eklenen)) {
      const exists = store.get(`SELECT 1 AS found FROM main.${t} WHERE id = ?`, key);
      if (exists) {
        clash.push({ tablo: table, satir: key, neden: "iki-yerde-eklendi" });
        continue;
      }
      added += Number(store.run(`INSERT INTO main.${t} (${list}) SELECT ${list} FROM s.${t} WHERE id = ?`, key).changes) || 0;
    }
    let updated = 0;
    for (const key of rest(row.degisen)) {
      const exists = store.get(`SELECT 1 AS found FROM main.${t} WHERE id = ?`, key);
      if (!exists && table === "plan_items") {
        clash.push({ tablo: table, satir: key, neden: "yeni-yilda-yok" });
        continue;
      }
      if (!exists) {
        out.yeniYildaKalan.push({ tablo: table, satir: key, neden: "yeni-yilda-silinmis" });
        continue;
      }
      const price = table === "stock_items" ? renewedCardPrice(store, key, compare) : null;
      if (price === null && !sameRow(store, table, key, compare)) {
        clash.push({ tablo: table, satir: key, neden: "iki-yerde-degisti" });
        continue;
      }
      const set = written.filter(col => col !== "id").map(col => (price !== null && col === "unit_price" ? `"${col}" = ?2` : `"${col}" = (SELECT "${col}" FROM s.${t} WHERE id = ?1)`)).join(", ");
      if (set) updated += Number(store.run(`UPDATE main.${t} SET ${set} WHERE id = ?1`, key, ...(price !== null ? [price] : [])).changes) || 0;
    }
    let removed = 0;
    for (const key of rest(row.silinen)) {
      // Kartın kendisi oturumda kalıcı silindiyse (yüklemenin geri alınması) kart yeni yılda kalır, taksitleri de.
      if (table !== "plan_items" || !store.get("SELECT 1 AS found FROM b.plan_items i JOIN s.plans p ON p.id = i.plan_id WHERE i.id = ?", key)) out.yeniYildaKalan.push({ tablo: table, satir: key, neden: "kaynakta-silindi" });
      else if (!sameRow(store, table, key, compare)) clash.push({ tablo: table, satir: key, neden: "iki-yerde-degisti" });
      else if (!held.satirlar.has(key)) removed += Number(store.run("DELETE FROM main.plan_items WHERE id = ?", key).changes) || 0;
    }
    if (added || updated || removed) out.birlestirilen[table] = { eklenen: added, degisen: updated, ...(removed ? { silinen: removed } : {}) };
  }
  const heldPlans = new Set([...held.satirlar].map(id => store.get("SELECT plan_id AS id FROM main.plan_items WHERE id = ?", id)?.id));
  let cards = 0;
  for (const [id, { ayni, yazisi, kapandi, oturumda, tam }] of grown) {
    if (ayni && !(yazisi && oturumda)) {
      if (!heldPlans.has(id)) writeCard(store, id, yazisi);
      cards += 1;
    } else if (oturumda) clash.push({ tablo: "plans", satir: id, neden: "iki-yerde-degisti" });
    else if (!tam) out.yeniYildaKalan.push({ tablo: "plans", satir: id, neden: "yeni-yilda-degismis", kapandi, ...store.get("SELECT p.name AS ad, COALESCE(a.name, '') AS cari FROM main.plans p LEFT JOIN main.accounts a ON a.id = p.account_id WHERE p.id = ?", id) });
  }
  if (cards) out.birlestirilen.iade_kartlari = { degisen: cards };
  if (clash.length) nedenler.push({ kod: "yenile-iki-yerde", ayrinti: { ...clashNames(store, clash), kayitlar: clash.slice(0, 40) } });
  if (held.taksitler.length) nedenler.push({ kod: "yenile-taksit-tahsilati", ayrinti: { taksitler: held.taksitler.slice(0, 5), adet: held.taksitler.length } });
  if (nedenler.length) throw stop(nedenler[0].kod, { ...nedenler[0].ayrinti, ek: nedenler.slice(1) });
  // 3b. KTA-2 (d) — KTA-X raporu §5 X.4 #6: K'de bankaya geçmemiş POS kaydının yeni yılda İZ olarak kalan ≤K satırları (apply.mjs keepPosTrace — devrin YAZMADIĞI, kullanıcının kendi satırları;
  // yalnız devir_run ile işaretli) silinmez, YENİ çalışmaya işaretlenir (devrin budamasıyla aynı sonuç: writeOpenings kartın iz toplamını yeni kimlikle okur; yeni yıldaki banka aktarımı ve
  // Asıl POS İşlemi onlara bağlı). Önceden 4. adım onları devrin yazdıkları sanıp siliyordu → Yenile POS izli dosyada Mutabakat'a takılıyordu. Küme: devrin KENDİ ölçüsü (plan-reader.mjs
  // POS_CARRY_SALES_SQL — keepPosTrace'in kümesi; KTA-POS'un yeni taşıdığı türler ek kodsuz) — oturumda değişmez (1. adım). Yalnız önceki devrin işaretli satırları; devrin yazdığı açılışların
  // işlem bağı bu kümede değildir.
  out.posIz = {};
  if (has(store, "pos_sales") && has(store, "pos_items")) {
    const events = `SELECT c.eventId FROM (${POS_CARRY_SALES_SQL}) c WHERE c.eventId <> ''`;
    for (const table of ["account_entries", "plan_entries", "payments", "stock_moves"]) {
      if (!has(store, table) || !columnsOf(store, table).includes("devir_run") || !columnsOf(store, table).includes("event_id")) continue;
      out.posIz[table] = Number(store.run(`UPDATE main.${table} SET devir_run = ?2 WHERE devir_run = ?3 AND event_id IN (${events})`, K, runId, oldRunId).changes) || 0;
    }
    if (has(store, "fin_events") && columnsOf(store, "fin_events").includes("devir_run")) out.posIz.fin_events = Number(store.run(`UPDATE main.fin_events SET devir_run = ?2 WHERE devir_run = ?3 AND id IN (${events})`, K, runId, oldRunId).changes) || 0;
    // 2.5.2 birleşik tur D (2) — (e)-iv: iz satırının ≤K belge bağının arşiv başvurusu (apply.mjs posTraceBondsCut — budamada yazılır, Yenile budamayı yeniden koşmaz) yeni çalışmaya geçen iz
    // satırıyla birlikte taşınır; yoksa 4. adım onu önceki devrin satırı diye siler ve bağ başvurusuz kalır (B1: bağ sessizce kopmaz).
    if (has(store, "archive_refs")) {
      let moved = 0;
      for (const table of ["account_entries", "fin_events"]) {
        if (!has(store, table) || !columnsOf(store, table).includes("devir_run")) continue;
        moved += Number(store.run(
          `UPDATE main.archive_refs SET devir_run = ?1, id = ?1 || substr(id, length(?2) + 1)
            WHERE devir_run = ?2 AND src_table = ?3 AND substr(id, 1, length(?2) + 1) = ?2 || ':' AND src_id IN (SELECT id FROM main.${table} WHERE devir_run = ?1)`,
          runId, oldRunId, table,
        ).changes) || 0;
      }
      if (moved) out.posIz.archive_refs = moved;
    }
  }
  // 4. Önceki devrin yazdıkları kalkar (yalnız devir izli satırlar; kullanıcı satırı devir_run = '').
  const voucher = removeDevirVouchers(store, oldRunId);
  if (voucher.tersKayitli) throw stop("yenile-fis-ters", { adet: voucher.tersKayitli });
  out.silinen.ledger_vouchers = voucher.ledger_vouchers;
  const del = (table, sql, ...args) => {
    if (!has(store, table)) return;
    out.silinen[table] = (out.silinen[table] || 0) + (Number(store.run(sql, ...args).changes) || 0);
  };
  // Evrak tahsil kaydının verilme günü arşiv başvurusundan geri gelir (devrin 6b adımı onu K+1'e taşımıştı).
  if (has(store, "archive_refs") && has(store, "cheque_collections")) {
    out.geriDonen.cheque_collections = Number(store.run(
      `UPDATE main.cheque_collections SET given_date = (SELECT r.doc_date FROM main.archive_refs r WHERE r.devir_run = ?1 AND r.src_table = 'cheque_collections' AND r.src_id = cheque_collections.id AND r.field = 'given_date')
        WHERE id IN (SELECT src_id FROM main.archive_refs WHERE devir_run = ?1 AND src_table = 'cheque_collections' AND field = 'given_date' AND doc_date <> '')`,
      oldRunId,
    ).changes) || 0;
  }
  // 2.5.4 D1 tur 2: önceki devrin arşiv başvurusuna çevirdiği bağlar (5. adım; başvurular aşağıda silinmeden okunur).
  const emptied = new Set(has(store, "archive_refs") ? store.all("SELECT src_table AS tablo, src_id AS satir, field AS alan FROM main.archive_refs WHERE devir_run = ?", oldRunId).map(bondKeyOf) : []);
  del("devir_history", "DELETE FROM main.devir_history WHERE run_id = ?", oldRunId); // yenisi 6. adımda
  del("bank_lines", "DELETE FROM main.bank_lines WHERE event_id IN (SELECT id FROM main.fin_events WHERE devir_run = ?)", oldRunId);
  for (const table of ["cash_entries", "account_entries", "stock_moves", "plan_entries", "cheque_events", "vat_openings", "payment_openings", "vat_invoice_openings", "archive_refs"]) del(table, `DELETE FROM main.${table} WHERE devir_run = ?`, oldRunId);
  // KTA-POS2 (S-KTAPOS-2 = A; göç 67) — rol bilerek: önceki devrin işaretinde KALAN satırlar 3b'de yeni çalışmaya geçmemiş olanlardır. stock_moves'ta bunlar devrin açılışı (devir_role '')
  // ve yeni kümede artık bekleyen POS'u olmayan kaydın izi (devir_role 'pos'; devrin budaması da onu silerdi — stok okuyucuları izi zaten saymaz, miktar açılıştan: stok bozulmaz);
  // payments'ta devir açılış yazmaz — yalnız böyle bir iz kalabilir (taze devirde budanırdı). Yeni kümedeki izler 3b'de yeni kimliğe geçti: bir kez taşınır, silinmez.
  if (has(store, "payments") && columnsOf(store, "payments").includes("devir_role")) del("payments", "DELETE FROM main.payments WHERE devir_run = ? AND devir_role = 'pos'", oldRunId);
  del("fin_events", "DELETE FROM main.fin_events WHERE devir_run = ?", oldRunId);
  if (has(store, "plans")) out.geriDonen.plans = Number(store.run("UPDATE main.plans SET devir_run = '', devir_open_minor = 0 WHERE devir_run = ?", oldRunId).changes) || 0;
  if (has(store, "doubtful_receivables")) out.geriDonen.doubtful_receivables = Number(store.run("UPDATE main.doubtful_receivables SET devir_run = '', devir_open_minor = 0, devir_provision_minor = 0 WHERE devir_run = ?", oldRunId).changes) || 0;
  // Banka hesabının açılış günü: K'de var olan hesap devirde K+1 olmuştu — kaynaktaki (düzeltilmiş) günüe döner (writeOpenings yeniden K+1 yapar).
  if (has(store, "bank_accounts")) {
    out.geriDonen.bank_accounts = Number(store.run(
      "UPDATE main.bank_accounts SET opening_date = (SELECT x.opening_date FROM s.bank_accounts x WHERE x.id = bank_accounts.id) WHERE opening_date = ?1 AND id IN (SELECT id FROM s.bank_accounts WHERE COALESCE(opening_date, '') <= ?2)",
      next, K,
    ).changes) || 0;
  }
  // 5. Bağlar: yeni planın bağı yeni yıldaki değer ÖNCEKİ devrin yazdığı değerse uygulanır; kullanıcı devirden sonra bağı değiştirdiyse KORUNUR (listede).
  // 2.5.4 D1b: önceki devrin yazdığı değer DOSYADAN okunur — belgenin devir kalemi dosyadaysa bağ ona yönelmişti, yoksa boşaltılmıştı (kart bağı hep boşalır — plan.mjs links). Önceki PLANDAN okunmaz: o plan
  // bugünkü kodla yeniden kurulur, eski sürümün yazmadığı kalemi gösterebilir; devrin boşalttığı bağ 'kullanıcı değiştirdi' sayılıp korunur, iade / tahsilat faturasından kopardı.
  // 2.5.4 D1 tur 2: `bagsiz` bağın faturasının kalemi dosyadadır ama devir bağı boşaltmıştı (plan.mjs) — başvurusu varsa yazdığı değer ''.
  // 2.5.8: belge yeni yılda seçilince yazılan 0,00 TL'lik kalem (open-items.mjs openReopened) devrin yazdığı değildir.
  const writtenBy = link => (link.tablo === "plans" || (link.bagsiz && emptied.has(bondKeyOf(link))) ? "" : ["inv", "line"].map(kind => `devir-${K.slice(0, 4)}-kalem-${kind}:${link.eskiHedef}`).find(id => oldItems.has(id) && !openedItems.has(id)) || "");
  const oldLinks = new Map((oldPlan?.newYear?.baglar || []).map(link => [bondKeyOf(link), link]));
  const links = [];
  for (const link of newPlan.newYear?.baglar || []) {
    if (!/^[a-z_][a-z0-9_]*$/.test(link.tablo) || !/^[a-z_][a-z0-9_]*$/.test(link.alan) || !has(store, link.tablo) || !columnsOf(store, link.tablo).includes(link.alan)) {
      links.push(link);
      continue;
    }
    const before = oldLinks.get(bondKeyOf(link));
    const wrote = before ? writtenBy(before) : null;
    const current = store.get(`SELECT ${link.alan} AS v FROM main.${link.tablo} WHERE id = ?`, link.satir)?.v ?? null;
    if (current === null || (wrote !== null && current !== wrote)) {
      out.korunanBag.push({ tablo: link.tablo, satir: link.satir, alan: link.alan, deger: current });
      continue;
    }
    links.push(link);
  }
  // 2.5.4 D1b tur 2: yeni planda kalemi kalmayan belgeye (çakışma değil — 2. adım) kullanıcının devirden SONRA yazdığı bağ, devirden önce yazılmış olsaydı devrin vereceği biçimi alır: '' + arşiv başvurusu
  // (plan.mjs links). Plan bu kayıtları görmez (devir anındaki veriden kurulur); bağ silinen kalemde kalsaydı Mutabakat 'Fatura kapama bağı' kırmızı olur, yenileme dururdu. Başvuru kullanıcının satırıdır
  // (kullanici — devir_run = ''): devrinki olsaydı 4. adım sonraki yenilemede siler, plan görmediğinden yeniden yazılmazdı (boş bağ başvurusuz kalır, ikinci yenileme dururdu).
  const bound = new Set(links.map(bondKeyOf));
  const documentOf = id => store.get("SELECT number AS no, issue_date AS tarih FROM s.invoices WHERE id = ?", id) || store.get("SELECT '' AS no, date AS tarih FROM s.account_entries WHERE id = ?", id);
  // İkinci devirde belge önceki devrin kalemidir: künyesi o kalemden.
  const noteOf = id => store.get("SELECT note FROM s.account_entries WHERE id = ?", id)?.note;
  for (const [kalem, bond] of bonds) {
    if (newPlanItems.has(kalem)) continue;
    const eskiHedef = kalem.replace(/^devir-\d{4}-kalem-(inv|line):/, "");
    const arsiv = kalemKunyesi(eskiHedef, noteOf(eskiHedef)) || { yil: K.slice(0, 4), ...documentOf(eskiHedef) };
    for (const { tablo, satir, alan, tarih } of bond.satirlar) if (!bound.has(bondKeyOf({ tablo, satir, alan }))) links.push({ tablo, satir, alan, tarih, eskiHedef, yeniHedef: "", tur: "arsiv-basvurusu", arsiv, kullanici: true });
  }
  out.korunanBag = out.korunanBag.filter(row => !links.some(link => bondKeyOf(link) === bondKeyOf(row)));
  const plan = { ...newPlan, newYear: { ...newPlan.newYear, baglar: links } };
  // 6. Yeni açılışlar devrin KENDİ yazımıyla (yeni çalışma kimliği). Kilit: yeni yılın bugünkü kilidi.
  const yazim = writeOpenings(store, services, { K, plan, runId, user, at, liveLock, firstAt });
  // KDV Özeti detayı (budamada yazılır; yeni yıl dosyasında ≤K fatura yok) yeni planın yeni yıl çıktısından.
  if (has(store, "vat_invoice_openings")) {
    const cols = columnsOf(store, "vat_invoice_openings").map(col => `"${col}"`).join(", ");
    out.birlestirilen.vat_invoice_openings = { eklenen: Number(store.run(`INSERT INTO main.vat_invoice_openings (${cols}) SELECT ${cols} FROM n.vat_invoice_openings WHERE devir_run = ?`, runId).changes) || 0 };
  }
  // Borç sırası geçmişi düzeltilmiş eski yıldan: yeni planın yeni yıl çıktısından.
  if (has(store, "devir_history")) {
    const cols = columnsOf(store, "devir_history").map(col => `"${col}"`).join(", ");
    out.birlestirilen.devir_history = { eklenen: Number(store.run(`INSERT INTO main.devir_history (${cols}) SELECT ${cols} FROM n.devir_history WHERE run_id = ?`, runId).changes) || 0 };
  }
  if (liveLock >= K) out.birlestirilen.iade_taksitleri = { degisen: rewriteReturnItems(store, K, eskiSirali) };
  // 7. KTA-2 (d) — S-DKD2-1 = A (B1): takastan ÖNCE yeni yılın devir satırları devrin DENETLENMİŞ yeni yılıyla (n — runApplyDry'ın değişmezlerden geçmiş çıktısı, aynı çalışma kimliği)
  // karşılaştırılır; fark varsa Yenile durur (dış işlem geri alınır, takas yok — veri değişmez).
  const farklar = renewDevirDiff(store, runId);
  if (farklar.length) throw stop("yenile-denetim", { farklar: farklar.slice(0, 20), adet: farklar.length });
  return { ...out, yazim };
}

/**
 * KTA-2 (d) — S-DKD2-1 = A (B1): devrin yazdığı satırların (devir_run = runId) toplamları iki şemada (main: Yenile'nin yeni yılı; n: devrin denetlenmiş yeni yılı) aynı anahtarla:
 * hesap kodu + alt hesap + cari başına GENEL — cari satırları (cari · tür), kasa (tür · yöntem), stok (ürün: değer ve miktar), taksit kartı (satır ve kartın devirdeki kalanı), şüpheli
 * alacak, çek / senet olayı, banka / POS (bankaya yazılan defter satırı: hesap · alt hesap · taraf — KTA-POS'un POS satırları da ek kodsuz), KDV ve ödeme açılışları, açılış fişi (hesap ·
 * alt hesap · cari). Her tablo TEK gruplama sorgusuyla (öğe başına okuma yok — ders 47); iki şemada da bulunmayan tablo atlanır. Dönüş: [{ tur, ad, beklenen, bulunan, miktar? }] —
 * beklenen n'den, bulunan main'den (kuruş; miktarda adet). Ad, kullanıcının gördüğü ad (cari / ürün / kart adı, hesap kodu).
 */
export function renewDevirDiff(store, runId) {
  const tableIn = (schema, table) => Boolean(store.get(`SELECT 1 AS found FROM ${schema}.sqlite_master WHERE type = 'table' AND name = ?`, table));
  const colsIn = (schema, table) => store.all(`PRAGMA ${schema}.table_info(${table})`).map(row => row.name);
  const both = (table, ...need) => ["main", "n"].every(schema => tableIn(schema, table) && need.every(col => colsIn(schema, table).includes(col)));
  const minor = col => `SUM(CAST(ROUND(${col} * 100) AS INTEGER))`;
  const groups = [];
  if (both("account_entries", "devir_run")) groups.push({ tur: "cari", sql: s => `SELECT 'cari|' || account_id || '|' || kind AS k, account_id AS ref, kind AS sub, ${minor("amount")} AS v FROM ${s}.account_entries WHERE devir_run = ?1 GROUP BY account_id, kind` });
  if (both("cash_entries", "devir_run")) groups.push({ tur: "kasa", sql: s => `SELECT 'kasa|' || kind || '|' || COALESCE(method, '') AS k, '' AS ref, kind AS sub, ${minor("amount")} AS v FROM ${s}.cash_entries WHERE devir_run = ?1 GROUP BY kind, method` });
  if (both("stock_moves", "devir_run")) {
    groups.push({ tur: "stok", sql: s => `SELECT 'stok|' || item_id || '|' || kind AS k, item_id AS ref, kind AS sub, ${minor("amount")} AS v FROM ${s}.stock_moves WHERE devir_run = ?1 GROUP BY item_id, kind` });
    groups.push({ tur: "stok-miktar", miktar: true, sql: s => `SELECT 'stok-miktar|' || item_id || '|' || kind AS k, item_id AS ref, kind AS sub, SUM(CAST(ROUND(qty * 1000) AS INTEGER)) AS v FROM ${s}.stock_moves WHERE devir_run = ?1 GROUP BY item_id, kind` });
  }
  if (both("plan_entries", "devir_run")) groups.push({ tur: "taksit", sql: s => `SELECT 'taksit|' || plan_id || '|' || kind AS k, plan_id AS ref, kind AS sub, ${minor("amount")} AS v FROM ${s}.plan_entries WHERE devir_run = ?1 GROUP BY plan_id, kind` });
  if (both("plans", "devir_run", "devir_open_minor")) groups.push({ tur: "taksit-kalan", sql: s => `SELECT 'taksit-kalan|' || id AS k, id AS ref, '' AS sub, SUM(devir_open_minor) AS v FROM ${s}.plans WHERE devir_run = ?1 GROUP BY id` });
  if (both("doubtful_receivables", "devir_run", "devir_open_minor", "devir_provision_minor")) {
    groups.push({ tur: "supheli", sql: s => `SELECT 'supheli|' || id AS k, id AS ref, '' AS sub, SUM(devir_open_minor) AS v FROM ${s}.doubtful_receivables WHERE devir_run = ?1 GROUP BY id` });
    groups.push({ tur: "supheli-karsilik", sql: s => `SELECT 'supheli-karsilik|' || id AS k, id AS ref, '' AS sub, SUM(devir_provision_minor) AS v FROM ${s}.doubtful_receivables WHERE devir_run = ?1 GROUP BY id` });
  }
  if (both("cheque_events", "devir_run")) groups.push({ tur: "evrak", sql: s => `SELECT 'evrak|' || cheque_id AS k, cheque_id AS ref, '' AS sub, ${minor("amount")} AS v FROM ${s}.cheque_events WHERE devir_run = ?1 GROUP BY cheque_id` });
  if (both("fin_events", "devir_run") && both("bank_lines", "event_id")) {
    groups.push({ tur: "banka", sql: s => `SELECT 'banka|' || l.gl || '|' || l.sub || '|' || l.side AS k, l.gl AS ref, l.sub AS sub, SUM(l.try_minor) AS v FROM ${s}.bank_lines l JOIN ${s}.fin_events e ON e.id = l.event_id WHERE e.devir_run = ?1 GROUP BY l.gl, l.sub, l.side` });
    groups.push({ tur: "banka-olay", sql: s => `SELECT 'banka-olay|' || type || '|' || COALESCE(party_id, '') AS k, COALESCE(party_id, '') AS ref, type AS sub, SUM(try_minor) AS v FROM ${s}.fin_events WHERE devir_run = ?1 GROUP BY type, party_id` });
  }
  if (both("vat_openings", "devir_run")) groups.push({ tur: "kdv", sql: s => `SELECT 'kdv|' || account || '|' || period AS k, account AS ref, period AS sub, SUM(minor) AS v FROM ${s}.vat_openings WHERE devir_run = ?1 GROUP BY account, period` });
  if (both("payment_openings", "devir_run")) groups.push({ tur: "odeme", sql: s => `SELECT 'odeme|' || account || '|' || sub AS k, account AS ref, sub AS sub, SUM(minor) AS v FROM ${s}.payment_openings WHERE devir_run = ?1 GROUP BY account, sub` });
  if (both("ledger_vouchers", "source") && both("ledger_voucher_lines", "party")) {
    groups.push({ tur: "fis", sql: s => `SELECT 'fis|' || l.account || '|' || l.sub || '|' || l.party AS k, l.party AS ref, l.account || '|' || l.sub AS sub, SUM(l.debit_minor - l.credit_minor) AS v FROM ${s}.ledger_voucher_lines l JOIN ${s}.ledger_vouchers v ON v.id = l.voucher_id WHERE v.source = 'devir:' || ?1 GROUP BY l.account, l.sub, l.party` });
  }
  const out = [];
  for (const group of groups) {
    const expected = new Map(store.all(group.sql("n"), runId).map(row => [row.k, row]));
    const found = new Map(store.all(group.sql("main"), runId).map(row => [row.k, row]));
    for (const key of new Set([...expected.keys(), ...found.keys()])) {
      const a = Number(expected.get(key)?.v) || 0;
      const b = Number(found.get(key)?.v) || 0;
      if (a === b) continue;
      const row = expected.get(key) || found.get(key);
      out.push({ tur: group.tur, ref: String(row.ref ?? ""), sub: String(row.sub ?? ""), beklenen: a, bulunan: b, ...(group.miktar ? { miktar: true } : {}) });
    }
  }
  return nameDevirDiff(store, out);
}

/** Farkın kullanıcı adı (cari / ürün / kart / evrak adı main'den, hesap kodu) — yalnız fark satırları için (çoğunda hiç). */
function nameDevirDiff(store, rows) {
  const nameOf = (table, id, col = "name") => {
    if (!id || !has(store, table)) return "";
    try {
      return String(store.get(`SELECT ${col} AS v FROM main.${table} WHERE id = ?`, id)?.v || "");
    } catch {
      return "";
    }
  };
  const MONTHS = ["Ocak", "Şubat", "Mart", "Nisan", "Mayıs", "Haziran", "Temmuz", "Ağustos", "Eylül", "Ekim", "Kasım", "Aralık"];
  const monthText = period => (/^\d{4}-\d{2}$/.test(period) ? `${MONTHS[Number(period.slice(5)) - 1]} ${period.slice(0, 4)}` : "");
  const cari = id => {
    const name = nameOf("accounts", id);
    return name ? `“${name}” carisinin` : "bir carinin";
  };
  return rows.map(row => {
    let ad;
    if (row.tur === "cari") ad = `${cari(row.ref)} devir açılışı`;
    else if (row.tur === "kasa") ad = "Kasanın devir açılışı";
    else if (row.tur === "stok" || row.tur === "stok-miktar") ad = `${nameOf("stock_items", row.ref) ? `“${nameOf("stock_items", row.ref)}” ürününün` : "bir ürünün"} devir açılış ${row.tur === "stok" ? "değeri" : "miktarı"}`;
    else if (row.tur === "taksit" || row.tur === "taksit-kalan") ad = `${nameOf("plans", row.ref) ? `“${nameOf("plans", row.ref)}” taksit kartının` : "bir taksit kartının"} ${row.tur === "taksit" ? "devir açılışı" : "devirdeki kalanı"}`;
    else if (row.tur === "supheli" || row.tur === "supheli-karsilik") ad = `Şüpheli alacağın devir ${row.tur === "supheli" ? "açılışı" : "karşılığı"}`;
    else if (row.tur === "evrak") ad = `${nameOf("cheques", row.ref, "serial_no") ? `${nameOf("cheques", row.ref, "serial_no")} numaralı çek / senedin` : "bir çek / senedin"} devir kaydı`;
    else if (row.tur === "banka") ad = `${row.sub && row.sub !== row.ref ? row.sub : row.ref} hesabının banka / POS devir kaydı`;
    else if (row.tur === "banka-olay") ad = row.ref ? `${cari(row.ref)} banka / POS devir işlemi` : "Banka / POS devir işlemi";
    else if (row.tur === "kdv") ad = `${row.ref} hesabının KDV açılışı${monthText(row.sub) ? ` (${monthText(row.sub)})` : ""}`;
    else if (row.tur === "odeme") ad = `${row.sub && row.sub !== row.ref ? row.sub : row.ref} hesabının ödeme açılışı`;
    else {
      const [account = "", sub = ""] = row.sub.split("|");
      ad = `Açılış fişinde ${sub && sub !== account ? sub : account} hesabı${row.ref ? ` (${cari(row.ref).replace(/ carisinin$/, " carisi")})` : ""}`;
    }
    return { ...row, ad };
  });
}

// ---------- Günlük (kesme noktasında YA önceki çift YA yenilenmiş çift — §B Y-5) ----------
export const renewJournalOf = companyDataDir => path.join(companyDataDir, RENEW_JOURNAL);
export function writeRenewJournal(companyDataDir, journal) {
  const file = renewJournalOf(companyDataDir);
  writeFileSync(`${file}.yaziliyor`, JSON.stringify(journal));
  renameSync(`${file}.yaziliyor`, file);
}
export function readRenewJournal(companyDataDir) {
  const file = renewJournalOf(companyDataDir);
  if (!existsSync(file)) return null;
  try {
    return JSON.parse(readFileSync(file, "utf8"));
  } catch {
    return { bozuk: true };
  }
}
export const removeRenewJournal = companyDataDir => rmSync(renewJournalOf(companyDataDir), { force: true });

export { quote };

/**
 * AÇILIŞTA yarım Yenile (günlük var; sunucu dinlemeden, şirket örneği açılmadan). Hâl DOSYADAN okunur (canlının devir.years'ı):
 *   - YENİ çalışma → yenilenmiş çift tamamlanır (yeni arşiv / kaynak yerinde değilse taşınır, kayıt güncellenir);
 *   - ÖNCEKİ çalışma → önceki çift geri konur (yeni arşiv kaldırılmış arşivlere, önceki arşiv yerine; kayıt önceki hâlinde);
 *   - okunamadı → hiçbir şeye dokunulmaz (günlük kalır; uyarı). Dönüş: null (günlük yok) ya da { durum }.
 */
export function resolveRenewJournalSync({ registry, companyId, companyDataDir, livePath, log = null }) {
  const journal = readRenewJournal(companyDataDir);
  if (!journal) return null;
  if (journal.bozuk || !journal.yil || !journal.runId) {
    log?.warn?.("Yarıda kalan devri yenileme günlüğü okunamadı; dokunulmadı.");
    return { durum: "bilinmiyor" };
  }
  let years;
  try {
    years = readDevirYears(livePath);
  } catch {
    years = null;
  }
  if (!years) {
    log?.warn?.(`Yarıda kalan devri yenileme (${journal.yil}) değerlendirilemedi: şirketin veri dosyası okunamadı; günlük bırakıldı.`);
    return { durum: "bilinmiyor" };
  }
  const live = years.find(row => String(row.year) === String(journal.yil));
  const dir = archiveDirOf(companyDataDir, journal.yil);
  const file = archiveFileOf(companyDataDir, journal.yil);
  if (live?.runId === journal.runId) {
    if (!existsSync(file) && journal.yeniArsiv && existsSync(journal.yeniArsiv)) {
      mkdirSync(dir, { recursive: true });
      renameSync(journal.yeniArsiv, file);
    }
    const source = path.join(dir, DEVIR_SOURCE_FILE);
    if (!existsSync(source) && journal.yeniKaynak && existsSync(journal.yeniKaynak)) renameSync(journal.yeniKaynak, source);
    if (registry.archiveOf(companyId, journal.yil)?.runId !== journal.runId) registry.updateArchive(companyId, journal.yil, journal.kayit || { runId: journal.runId });
    removeRenewJournal(companyDataDir);
    log?.warn?.(`Yarıda kalan devri yenileme (${journal.yil}) açılışta tamamlandı.`);
    return { durum: "yenilendi" };
  }
  if (live?.runId === journal.oldRunId) {
    if (existsSync(file) && readArchiveFacts(file)?.mark?.runId === journal.runId) {
      const parent = path.join(companyDataDir, ARCHIVE_ROOT, ARCHIVE_TRASH_DIR, `${String(journal.at || new Date().toISOString()).replace(/[:.]/g, "-")}-yenile-yarim`);
      mkdirSync(parent, { recursive: true });
      renameSync(dir, path.join(parent, String(journal.yil)));
    }
    if (!existsSync(dir) && journal.eskiArsiv && existsSync(journal.eskiArsiv)) renameSync(journal.eskiArsiv, dir);
    // 2.5.2 D4c TUR 3: 001'de kayıt hazırlıktan SONRA (yeniden başlatmadan önce) yenilenir; hazırlık açılışta uygulanamazsa kayıt yeni çalışmayı tutar → eski kayıt AYNEN geri konur
    // (birleştirme değil değiştirme: yenilemenin eklediği alanlar — renewedFrom, sourceSha256 … — eski kayıtta yoksa kalmaz). 002+'da kayıt canlı takastan sonra yazıldığından bu dal yalnız 001'indir.
    if (journal.eskiKayit && registry.archiveOf(companyId, journal.yil)?.runId !== journal.oldRunId) {
      if (registry.archiveOf(companyId, journal.yil)) registry.removeArchive(companyId, journal.yil);
      registry.addArchive(companyId, { ...journal.eskiKayit, year: journal.yil });
    }
    removeRenewJournal(companyDataDir);
    log?.warn?.(`Devri yenileme (${journal.yil}) tamamlanmamıştı ve uygulanmadı; şirket önceki devrin hâlinde.`);
    return { durum: "onceki" };
  }
  log?.warn?.(`Yarıda kalan devri yenileme (${journal.yil}) değerlendirilemedi: çalışma dosyasındaki devir ne önceki ne yeni çalışma; günlük bırakıldı.`);
  return { durum: "bilinmiyor" };
}
