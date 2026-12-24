// 2.5.5 — Gider Ödemesi'nin karşılık satırı ile ödemesi borç sırasında birbirini kapatır (S-PG-1 = A, tasarım BM-PG-1): çift, kuyruğun girdisi kurulurken satırlardan çıkarılır; cari
// defteri ve ekstre çifti gösterir. Karşılık: account_entries source 'expense', source_id = ödemenin kimliği, gl_reason = gider türü. Saf modül: yalnız invoice-math.mjs'i içe aktarır.
import { EXPENSES } from "./invoice-math.mjs";

// S-PG-1: faturadaki liste + Maaş ve Personel; Demirbaş, Banka Masrafları, POS Komisyonları yok. Sıra ekranda görünen sıradır (docs/devir/2.5.5-DEVAM/go-sozlesme.md §2). EXPENSES DEĞİŞMEZ.
const ORDER = ["rent", "utilities", "telecom", "office", "fuel", "repair", "advisory", "food", "insurance", "software", "cleaning", "salary", "marketing", "freight", "finance", "other"];
const OWN = { salary: { label: "Maaş ve Personel", account: "770" } };
export const EXPENSE_CHOICES = Object.freeze(ORDER.map(code => Object.freeze({ code, ...(OWN[code] || EXPENSES[code]) })));
const BY_CODE = new Map(EXPENSE_CHOICES.map(item => [item.code, item]));
export const isExpenseCode = code => BY_CODE.has(code);
/** Gider türünün görünen adı; tanınmayan / boş kod Diğer Giderler. */
export const expenseLabel = code => (BY_CODE.get(code) || BY_CODE.get("other")).label;
/** Karşılığın gider hesabı: türün ana hesabı (Kira 770, Reklam 760); Diğer Giderler ve tanınmayan kod 770.90. */
export const expenseGl = code => {
  const item = BY_CODE.get(code);
  return !item || item.code === "other" ? { account: "770", sub: "770.90" } : { account: item.account, sub: "" };
};

const cents = value => Math.round((Number(value) || 0) * 100);
/**
 * Carinin defter satırları, gider karşılıkları olmadan: karşılık satırı çıkar, ödemesinin borcu o tutar kadar azalır (0 kalırsa ödeme de çıkar). Karşılık yoksa AYNI dizi döner; girdi
 * değişmez (azalan satır kopyadır). Ödemesi dizide bulunmayan karşılık olduğu gibi kalır.
 */
export function withoutExpensePairs(lines) {
  if (!Array.isArray(lines) || !lines.some(line => line.origin === "expense")) return lines;
  const payments = new Set(lines.filter(line => line.origin === "account" && line.kind === "out").map(line => line.id));
  const paired = new Map();
  for (const line of lines) if (line.origin === "expense" && payments.has(line.sourceId)) paired.set(line.sourceId, (paired.get(line.sourceId) || 0) + cents(line.credit));
  if (!paired.size) return lines;
  const out = [];
  for (const line of lines) {
    if (line.origin === "expense" && paired.has(line.sourceId)) continue;
    if (!paired.has(line.id)) {
      out.push(line);
      continue;
    }
    const left = cents(line.debit) - paired.get(line.id);
    // Karşılık ödemesini aşamaz (yazan yol sağlar); aşan (bozuk) veride fark kaybolmaz: eksi borç alacaktır.
    if (left > 0) out.push({ ...line, debit: left / 100 });
    else if (left < 0) out.push({ ...line, debit: 0, credit: -left / 100 });
  }
  return out;
}
