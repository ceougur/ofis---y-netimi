/**
 * ÖDENECEK VERGİNİN (360) TÜRLERİ. 360'ın alt hesabı açılmaz (MM3); tür satırın kaynağından okunur: KDV Mahsup Fişi ve tevkifat → KDV, alış belgesindeki stopaj → Muhtasar ve Stopaj, Vergi
 * Ödemesi → ödemede seçilen tür. İki okuyucu: Vergi Ödemesi penceresi (routes/tax.mjs) ve yıl sonu devrinin planı (lib/devir/plan-reader.mjs). Devir geçen yılın bakiyesini türüyle açar;
 * pencere devredilmiş dosyada devredilmemiş dosyadaki sayıları gösterir (S-KD3-3 = a). Bütün tutarlar kuruş, alacak (ödenecek) artı.
 */
import { TAX_TYPES } from "./bank/voucher.mjs";
import { taxOf } from "./general-ledger.mjs";

const TYPE_OF_LABEL = new Map(Object.entries(TAX_TYPES).map(([key, label]) => [label, key]));
/** Banka fişinin 360 satırındaki "Ödenen Vergi · <tür>" açıklaması → tür. */
export const taxTypeOfMemo = memo => TYPE_OF_LABEL.get(String(memo || "").replace(/^Ödenen Vergi · /, "")) || "other";

// Devrin 360 açılışı tür başına bir satırdır (vat_openings; tür kimliğin sonunda). 2.5.4 ve öncesinin devri tek ve türsüz satır yazdı: türü bilinmez (unsplit).
const SUFFIX = Object.freeze({ kdv: "kdv", muhtasar: "muhtasar", other: "diger" });
const TYPE_OF_SUFFIX = new Map(Object.entries(SUFFIX).map(([type, suffix]) => [suffix, type]));
export const taxOpeningId = (year, type) => `devir-${year}-vergi-360-${SUFFIX[type]}`;

const hasTable = (store, name) => Boolean(store.get("SELECT 1 AS found FROM sqlite_master WHERE type = 'table' AND name = ?", name));

/** Dosyadaki devir açılışının türleri; unsplit: türü yazılmamış açılış. */
export function openingTaxShares(store) {
  const out = { kdv: 0, muhtasar: 0, other: 0, unsplit: 0 };
  if (!hasTable(store, "vat_openings")) return out;
  for (const row of store.all("SELECT id, minor FROM vat_openings WHERE account = '360'")) {
    out[TYPE_OF_SUFFIX.get(String(row.id).split("-vergi-360-")[1]) || "unsplit"] -= Number(row.minor) || 0;
  }
  return out;
}

/** Türü yazılmamış açılışı dağıtır: önce ödenmiş stopajın açığını kapatır, kalanı KDV'dedir. Dönüş: { kdv, muhtasar, left (KDV'ye konan, stopaj için de kullanılabilen pay) }. */
export function spreadUnsplit({ kdv, muhtasar, unsplit }) {
  const cover = Math.min(Math.max(0, unsplit), Math.max(0, -muhtasar));
  return { kdv: kdv + unsplit - cover, muhtasar: muhtasar + cover, left: Math.max(0, unsplit - cover) };
}

/** Defter maddelerinin 360 bakiyesi, türüyle. Toplamı maddelerin 360 netidir; türü okunamayan tutar KDV'dedir. */
export function taxSharesOfEntries(store, entries) {
  const nets = [];
  for (const entry of entries) {
    let minor = 0;
    for (const line of entry.lines || []) if (String(line.account) === "360") minor += (Number(line.credit) || 0) - (Number(line.debit) || 0);
    if (minor) nets.push([String(entry.id), minor]);
  }
  const refsOf = (...prefixes) => JSON.stringify(nets.flatMap(([id]) => prefixes.filter(prefix => id.startsWith(prefix)).map(prefix => id.slice(prefix.length))));
  const lookup = (table, sql, refs, value) => new Map(refs !== "[]" && hasTable(store, table) ? store.all(sql, refs).map(row => [String(row.id), value(row)]) : []);
  // Alış belgesinin 360 satırı tevkifat (KDV) ile stopajın toplamıdır: stopajın payı belgeden.
  const stoppage = lookup("invoices", "SELECT id, CAST(ROUND(try_stoppage * 100) AS INTEGER) AS minor FROM invoices WHERE id IN (SELECT value FROM json_each(?))", refsOf("invoice:", "invoice-cancel:"), row => Math.abs(Number(row.minor) || 0));
  const bank = lookup("bank_lines", "SELECT event_id AS id, MAX(memo) AS memo FROM bank_lines WHERE gl = '360' AND event_id IN (SELECT value FROM json_each(?)) GROUP BY event_id", refsOf("bank:"), row => taxTypeOfMemo(row.memo));
  const cash = lookup("cash_entries", "SELECT id, tax_json AS taxJson FROM cash_entries WHERE id IN (SELECT value FROM json_each(?))", refsOf("cash:"), row => taxOf(row)?.type);
  const out = { kdv: 0, muhtasar: 0, other: 0 };
  for (const [id, minor] of nets) {
    const ref = id.slice(id.indexOf(":") + 1);
    if (id.startsWith("invoice:") || id.startsWith("invoice-cancel:")) {
      const share = Math.sign(minor) * Math.min(Math.abs(minor), stoppage.get(ref) || 0);
      out.muhtasar += share;
      out.kdv += minor - share;
    } else if (id.startsWith("bank:")) out[bank.get(ref) || "other"] += minor;
    else if (id.startsWith("cash:")) out[Object.hasOwn(TAX_TYPES, cash.get(ref) || "") ? cash.get(ref) : "other"] += minor;
    else if (!id.startsWith("voucher-open:devir-vat:")) out.kdv += minor;
  }
  const opening = openingTaxShares(store);
  const spread = spreadUnsplit({ kdv: out.kdv + opening.kdv, muhtasar: out.muhtasar + opening.muhtasar, unsplit: opening.unsplit });
  return { kdv: spread.kdv, muhtasar: spread.muhtasar, other: out.other + opening.other };
}
