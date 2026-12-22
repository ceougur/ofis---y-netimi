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
import { DEVIR_TABLE_CLASSES, POS_CARRY_SALES_SQL } from "./plan-reader.mjs";
import { removeDevirVouchers } from "../ledger-vouchers.mjs";
import { nextDayOf, writeOpenings } from "./apply.mjs";
import { ARCHIVE_ROOT, archiveDirOf, archiveFileOf, readArchiveFacts, readDevirYears } from "./archives.mjs";
import { ARCHIVE_TRASH_DIR } from "./swap.mjs";
import { invoiceItemKey, invoiceShareKey } from "./doubtful-piece.mjs";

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
const DIFF_SKIP = new Set(["audit_events", "integrity_log", "request_keys", "ledger_snapshots", "ledger_snapshot_runs", "ledger_valuation_cards", "edoc_usage", "edoc_usage_meta", "edoc_usage_defter", "backup_meta", "trash", "deleted_records", "source_snapshots", "stock_price_history", "settings", "chat_conversations", "chat_members", "chat_messages", "message_sends", "wa_batches", "wa_jobs", "wa_job_pdfs"]);
// A sınıfının yeni yılda HER ZAMAN duran tabloları (budanmaz): D gibi birleştirilir, devrin işaret sütunları karşılaştırmaya girmez.
const NEVER_PRUNED = new Set(["plans", "plan_items"]);
// Devrin yeni yıl dosyasında değiştirdiği sütunlar (karşılaştırmada sayılmaz; geri dönüş ayrıca).
const DEVIR_TOUCHED = Object.freeze({ bank_accounts: ["opening_date"], plans: ["devir_run", "devir_open_minor"], doubtful_receivables: ["devir_run", "devir_open_minor", "devir_provision_minor"], cheque_collections: ["given_date", "event_id"] });

/**
 * Oturumun kaynağa göre farkı (iki dosya salt okunur; birinci bağlantıya taban ATTACH). Dönüş: { sema: [tablo], kSonrasi: [{ tablo, adet }], tablolar: { tablo: { sinif, eklenen, degisen, silinen,
 * kOncesi: [anahtar] } }, ayarlar: [anahtar] }. Anahtar `id` (yoksa birincil anahtar, o da yoksa rowid).
 */
export function sessionDiff({ sessionStore, K }) {
  const out = { sema: [], kSonrasi: [], tablolar: {}, ayarlar: [] };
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
    const list = cols.map(col => `"${col}"`).join(", ");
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
      if (spec?.date && !NEVER_PRUNED.has(table)) {
        const late = (a && String(inMain.get(k) || "") > K) || (b && String(inBase.get(k) || "") > K);
        if (late) {
          row.kSonrasiAdet += 1;
          continue;
        }
      }
      if (a && !b) row.eklenen.push(k);
      else if (!a && b) row.silinen.push(k);
      else row.degisen.push(k);
    }
    if (row.kSonrasiAdet) out.kSonrasi.push({ tablo: table, adet: row.kSonrasiAdet });
    out.tablolar[table] = row;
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
    const live = cols.includes("deleted_at") ? " AND COALESCE(deleted_at, '') = ''" : "";
    for (const field of fields) {
      for (const row of store.all(`SELECT ${keyExprOf(store, name)} AS id, ${ident(field)} AS kalem, ${dateCol} AS tarih, ${amountCol} AS tutar, ${kindCol} AS tur FROM ${ident(name)} WHERE ${field} LIKE ?${own}${live}`, KALEM)) {
        const acc = out.get(row.kalem) || { minor: 0, satirlar: [] };
        const minor = Math.abs(minorOf(row.tutar));
        acc.minor += minor;
        acc.satirlar.push({ tablo: name, satir: row.id, alan: field, tarih: row.tarih || "", minor, tur: row.tur || "" });
        out.set(row.kalem, acc);
      }
    }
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
    const before = oldItems.get(kalem) || null;
    const after = newItems.get(kalem) || null;
    const base = { kalem, cari: before?.cari || after?.cari || "", eskiMinor: before?.minor ?? null, yeniMinor: after?.minor ?? null, bagliMinor: bond.minor, satirlar: bond.satirlar.slice(0, 20) };
    const uncorrected = unchangedItems.get(kalem)?.minor ?? (before ? 0 : Infinity);
    const lowered = (after?.minor ?? 0) < Math.min(before?.minor ?? Infinity, uncorrected);
    if (!after) {
      if (lowered) out.push({ ...base, neden: "kalem-yok" });
    } else if (before && before.cari !== after.cari) out.push({ ...base, neden: "cari-degisti" });
    else if (bond.minor > after.minor && lowered) out.push({ ...base, neden: "tutar-dustu" });
  }
  return out.sort((a, b) => (a.kalem < b.kalem ? -1 : a.kalem > b.kalem ? 1 : 0));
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

const bondKeyOf = ({ tablo, satir, alan }) => `${tablo}|${satir}|${alan}`;

/**
 * Canlı yeni yılın KOPYASINDA Yenile (dış işlemin içinde; bağlantıya taban `b`, düzeltilmiş kaynak `s`, yeni planın yeni yıl çıktısı `n` ATTACH edilmiş).
 * services: devir-worker.mjs servicesFor(store, time, { bank: true }) — floorRows düzeltilmiş kaynaktan. Dönüş: { sonuc } ya da hata (devirNeden "yenile-*", ayrinti).
 */
export function renewNewYear(store, services, { K, diff, oldRunId, runId, oldPlan, newPlan, user, at }) {
  const stop = (kod, ayrinti) => Object.assign(new Error(kod), { devirNeden: kod, ayrinti });
  const next = nextDayOf(K);
  const out = { silinen: {}, geriDonen: {}, birlestirilen: {}, korunanBag: [], yeniYildaKalan: [], ayarlar: diff.ayarlar || [] };
  // 0. Ön koşullar: önceki devrin satırları bu dosyada (devir.years aynı çalışma).
  // 1. Açık evrak / şüpheli / POS: yeni planın yeni yıla taşıdığı küme yeni yıl dosyasındakiyle AYNI olmalı (oturumda bunlar değiştiyse yerinde birleştirme yapılamaz — DURUR).
  const moved = [];
  const setOf = rows => new Set(rows);
  const sameSet = (a, b) => a.size === b.size && [...a].every(item => b.has(item));
  if (has(store, "cheques")) {
    const want = setOf((newPlan.newYear?.evraklar || []).map(row => row.evrak));
    const now = setOf(store.all("SELECT id FROM main.cheques WHERE issue_date <= ?", K).map(row => row.id));
    if (!sameSet(want, now)) moved.push({ tur: "evrak", yeni: want.size, simdiki: now.size });
  }
  if (has(store, "doubtful_receivables")) {
    const want = setOf((newPlan.newYear?.supheli || []).map(row => row.kayit));
    const now = setOf(store.all("SELECT id FROM main.doubtful_receivables WHERE date <= ?", K).map(row => row.id));
    if (!sameSet(want, now)) moved.push({ tur: "supheli", yeni: want.size, simdiki: now.size });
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
    if (present) moved.push({ tur: "tablo", tablo: table, adet: present });
  }
  if (moved.length) throw stop("yenile-tasinan-kalem", { kalemler: moved });
  // 2. Çakışma (S-YEN-1 = A): kalem bağları.
  const bonds = bondsOfNewYear(store);
  const carried = like => store.all("SELECT id, account_id AS cari, amount FROM main.account_entries WHERE devir_run = ? AND id LIKE ?", oldRunId, like).map(row => ({ ...row, minor: Math.abs(minorOf(row.amount)) }));
  const oldItems = addInvoiceShares(new Map(carried(KALEM).map(row => [row.id, { cari: row.cari, minor: row.minor }])), carried("devir-____-supheli-%").map(row => [row.id, row.minor]));
  const newPlanItems = planItemsOf(newPlan);
  const oldPlanItems = planItemsOf(oldPlan);
  // İş 7: çakışma satırına cari adı ve belge no (yeni planın kalemi; kalem kalmadıysa önceki planınki; ad yoksa yeni yıl dosyasındaki cari kartı).
  const accountName = id => (id && has(store, "accounts") ? store.get("SELECT name FROM main.accounts WHERE id = ?", id)?.name || "" : "");
  const conflicts = renewConflicts({ bonds, oldItems, newItems: newPlanItems, unchangedItems: oldPlanItems }).map(row => {
    const item = newPlanItems.get(row.kalem) || oldPlanItems.get(row.kalem) || {};
    return { ...row, cariAd: item.ad || accountName(row.cari), belgeNo: item.belgeNo || "" };
  });
  if (conflicts.length) throw stop("yenile-cakisma", { cakisma: conflicts });
  // Önceki devrin açılış fişi kullanıcı tarafından ters kaydedildiyse DURUR (fiş silinmeden önce sayılır).
  // 3. Sabit (D) ve hiç budanmayan (A: kart) kayıtların düzeltmesi: eklenen → yeni yıla eklenir; değişen → yeni yıldaki satır kaynaktaki (taban) gibiyse düzeltilir, değilse DURUR (iki yerde
  //    değişti); silinen → yeni yılda KALIR (listede).
  const clash = [];
  for (const [table, row] of Object.entries(diff.tablolar)) {
    if (!(row.sinif === "D" || NEVER_PRUNED.has(table)) || !has(store, table)) continue;
    const cols = columnsOf(store, table);
    if (!cols.includes("id")) {
      if (row.eklenen.length || row.degisen.length) clash.push({ tablo: table, adet: row.eklenen.length + row.degisen.length, neden: "anahtarsiz" });
      continue;
    }
    const skip = new Set(DEVIR_TOUCHED[table] || []);
    const compare = cols.filter(col => !skip.has(col));
    const list = cols.map(col => `"${col}"`).join(", ");
    const t = ident(table);
    let added = 0;
    for (const key of row.eklenen) {
      const exists = store.get(`SELECT 1 AS found FROM main.${t} WHERE id = ?`, key);
      if (exists) {
        clash.push({ tablo: table, satir: key, neden: "iki-yerde-eklendi" });
        continue;
      }
      added += Number(store.run(`INSERT INTO main.${t} (${list}) SELECT ${list} FROM s.${t} WHERE id = ?`, key).changes) || 0;
    }
    let updated = 0;
    for (const key of row.degisen) {
      const exists = store.get(`SELECT 1 AS found FROM main.${t} WHERE id = ?`, key);
      if (!exists) {
        out.yeniYildaKalan.push({ tablo: table, satir: key, neden: "yeni-yilda-silinmis" });
        continue;
      }
      if (!sameRow(store, table, key, compare)) {
        clash.push({ tablo: table, satir: key, neden: "iki-yerde-degisti" });
        continue;
      }
      const set = compare.filter(col => col !== "id").map(col => `"${col}" = (SELECT "${col}" FROM s.${t} WHERE id = ?1)`).join(", ");
      if (set) updated += Number(store.run(`UPDATE main.${t} SET ${set} WHERE id = ?1`, key).changes) || 0;
    }
    for (const key of row.silinen) out.yeniYildaKalan.push({ tablo: table, satir: key, neden: "kaynakta-silindi" });
    if (added || updated) out.birlestirilen[table] = { eklenen: added, degisen: updated };
  }
  if (clash.length) throw stop("yenile-iki-yerde", { kayitlar: clash.slice(0, 40), adet: clash.length });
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
  const writtenBy = link => (link.tablo === "plans" ? "" : ["inv", "line"].map(kind => `devir-${K.slice(0, 4)}-kalem-${kind}:${link.eskiHedef}`).find(id => oldItems.has(id)) || "");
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
  for (const [kalem, bond] of bonds) {
    if (newPlanItems.has(kalem)) continue;
    const eskiHedef = kalem.replace(/^devir-\d{4}-kalem-(inv|line):/, "");
    const arsiv = { yil: K.slice(0, 4), ...documentOf(eskiHedef) };
    for (const { tablo, satir, alan, tarih } of bond.satirlar) if (!bound.has(bondKeyOf({ tablo, satir, alan }))) links.push({ tablo, satir, alan, tarih, eskiHedef, yeniHedef: "", tur: "arsiv-basvurusu", arsiv, kullanici: true });
  }
  out.korunanBag = out.korunanBag.filter(row => !links.some(link => bondKeyOf(link) === bondKeyOf(row)));
  const plan = { ...newPlan, newYear: { ...newPlan.newYear, baglar: links } };
  // 6. Yeni açılışlar devrin KENDİ yazımıyla (yeni çalışma kimliği). Kilit: yeni yılın bugünkü kilidi.
  const liveLock = services.period.lockedUntil() || "";
  const yazim = writeOpenings(store, services, { K, plan, runId, user, at, liveLock });
  // KDV Özeti detayı (budamada yazılır; yeni yıl dosyasında ≤K fatura yok) yeni planın yeni yıl çıktısından.
  if (has(store, "vat_invoice_openings")) {
    const cols = columnsOf(store, "vat_invoice_openings").map(col => `"${col}"`).join(", ");
    out.birlestirilen.vat_invoice_openings = { eklenen: Number(store.run(`INSERT INTO main.vat_invoice_openings (${cols}) SELECT ${cols} FROM n.vat_invoice_openings WHERE devir_run = ?`, runId).changes) || 0 };
  }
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
