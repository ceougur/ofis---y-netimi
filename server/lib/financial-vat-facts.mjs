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

/**
 * live: güncel türetmenin maddeleri (ledger.check().entries); date: tablo günü; today: bugün. Dönüş (ay sırasıyla, okunur metin):
 *   priorMonths: tablo yılından ÖNCEKİ yılların mahsubu yapılmamış ayları ("Kasım 2025") — Kesin Değil nedeni,
 *   ownMonths: tablo yılının bitmiş, mahsubu yapılmamış ayları — yalnız bilgi,
 *   changed: mahsuptan sonra KDV'si değişmiş aylar ("Mart 2026: Hesaplanan KDV 2.400,00 TL iken 2.600,00 TL") — Kesin Değil nedeni. Yalnız azalış taşıyan ay (indirilecek KDV'si fiştekinden
 *   küçük) neden değildir: azalış sonraki mahsupta düşer.
 */
export function vatFactsOf({ store, live, date, today }) {
  const yesterday = dayBefore(today);
  const K = date < yesterday ? date : yesterday;
  const table = {};
  const missing = kdvMahsupsuzAylar({ store, live, K, tablo: table });
  const year = date.slice(0, 4);
  const changed = [];
  for (const row of kdvMahsupSonrasiAylar({ months: table.months, active: table.active, K, lock: table.lock, opening: table.opening })) {
    const parts = [];
    if (row.hesaplananMinor !== row.eskiHesaplananMinor) parts.push(`Hesaplanan KDV ${tlText(row.eskiHesaplananMinor)} iken ${tlText(row.hesaplananMinor)}`);
    if (row.indirilecekMinor > row.eskiIndirilecekMinor) parts.push(`İndirilecek KDV ${tlText(row.eskiIndirilecekMinor)} iken ${tlText(row.indirilecekMinor)}`);
    if (parts.length) changed.push(`${monthText(row.ay)}: ${parts.join(" ve ")}`);
  }
  return {
    priorMonths: missing.filter(row => row.ay.slice(0, 4) < year).map(row => monthText(row.ay)),
    ownMonths: missing.filter(row => row.ay.slice(0, 4) === year).map(row => monthText(row.ay)),
    changed,
  };
}
