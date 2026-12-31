// Bilanço'nun KDV mahsubu olguları (2.5.5 tablo-m; kural kitabı §7.4, EK-2 soru 34). Ay tablosu ve ölçüler devrin ön denetimindekiyle AYNI işlevlerden (ikinci KDV kuralı yok):
//   lib/devir/plan-reader.mjs kdvMahsupsuzAylar · lib/devir/preflight.mjs kdvMahsupSonrasiAylar. Ayrı dosya: plan-reader lib/financial-statements.mjs'i içe aktarır (döngü olmasın).
// Kesim günü = tablo günü ile DÜN'ün küçüğü: içinde bulunulan ay bitmiş sayılmaz.
import { kdvMahsupsuzAylar } from "./devir/plan-reader.mjs";
import { kdvMahsupSonrasiAylar } from "./devir/preflight.mjs";
import { monthText, tlText } from "./devir/iletiler.mjs";

const dayBefore = day => {
  const date = new Date(`${day}T00:00:00Z`);
  date.setUTCDate(date.getUTCDate() - 1);
  return date.toISOString().slice(0, 10);
};
const monthLastDay = month => new Date(Date.UTC(Number(month.slice(0, 4)), Number(month.slice(5, 7)), 0)).toISOString().slice(0, 10);

/**
 * 2.5.8 ET-35 (S-258-15 = A): devredeni defterinkinden ayrılmış mahsup fişleri. Fişin kullandığı devreden, ay başına kadarki 190'dır (KDV Mahsup Fişi ön izlemesinin kuralı — routes/tax.mjs
 * figureTable; devrin vergi açılışı kesim gününde sayılır). Fiş kesildikten sonra 190 ancak Devri Yenile ile değişir: geçen yılın son mahsubu başka devredenle yeniden yapılmıştır.
 */
function changedCarries(store, live, K) {
  const offsets = store.all("SELECT month, carry_in_minor AS carryInMinor FROM vat_offsets WHERE status = 'active' ORDER BY month").filter(row => monthLastDay(row.month) <= K);
  if (!offsets.length) return [];
  const carries = [];
  for (const entry of live) {
    for (const line of entry.lines) if (line.account === "190") carries.push([entry.id.startsWith("voucher-open:devir-vat:") ? dayBefore(entry.date) : entry.date, (Number(line.debit) || 0) - (Number(line.credit) || 0)]);
  }
  return offsets
    .map(row => ({ month: row.month, before: Number(row.carryInMinor), now: Math.max(0, carries.reduce((sum, [date, minor]) => (date < `${row.month}-01` ? sum + minor : sum), 0)) }))
    .filter(row => row.now !== row.before);
}

/**
 * live: güncel türetmenin maddeleri (ledger.check().entries); date: tablo günü; today: bugün. Dönüş (ay sırasıyla, okunur metin):
 *   priorMonths: tablo yılından ÖNCEKİ yılların mahsubu yapılmamış ayları ("Kasım 2025") — Kesin Değil nedeni,
 *   ownMonths: tablo yılının bitmiş, mahsubu yapılmamış ayları — yalnız bilgi,
 *   changed: mahsuptan sonra KDV'si değişmiş aylar ("Mart 2026: Hesaplanan KDV 2.400,00 TL iken 2.600,00 TL") — Kesin Değil nedeni. Yalnız azalış taşıyan ay (indirilecek KDV'si fiştekinden
 *   küçük) neden değildir: azalış sonraki mahsupta düşer. Devredeni değişmiş ay da burada ("Ocak 2027: Devreden KDV 1.120,00 TL iken 1.440,00 TL").
 */
export function vatFactsOf({ store, live, date, today }) {
  const yesterday = dayBefore(today);
  const K = date < yesterday ? date : yesterday;
  const table = {};
  const missing = kdvMahsupsuzAylar({ store, live, K, tablo: table });
  const year = date.slice(0, 4);
  const changed = new Map();
  const change = (month, text) => changed.set(month, [...(changed.get(month) || []), text]);
  for (const row of kdvMahsupSonrasiAylar({ months: table.months, active: table.active, K, lock: table.lock, opening: table.opening })) {
    if (row.hesaplananMinor !== row.eskiHesaplananMinor) change(row.ay, `Hesaplanan KDV ${tlText(row.eskiHesaplananMinor)} iken ${tlText(row.hesaplananMinor)}`);
    if (row.indirilecekMinor > row.eskiIndirilecekMinor) change(row.ay, `İndirilecek KDV ${tlText(row.eskiIndirilecekMinor)} iken ${tlText(row.indirilecekMinor)}`);
  }
  for (const row of changedCarries(store, live, K)) change(row.month, `Devreden KDV ${tlText(row.before)} iken ${tlText(row.now)}`);
  return {
    priorMonths: missing.filter(row => row.ay.slice(0, 4) < year).map(row => monthText(row.ay)),
    ownMonths: missing.filter(row => row.ay.slice(0, 4) === year).map(row => monthText(row.ay)),
    changed: [...changed].sort(([a], [b]) => (a < b ? -1 : 1)).map(([month, parts]) => `${monthText(month)}: ${[parts.slice(0, -1).join(", "), parts.at(-1)].filter(Boolean).join(" ve ")}`),
  };
}
