// İş 6 (S5): her satır AYRI dosyada (KDV Özeti ve mizan yalnız o carinin). İkiz: iade önce girilir, sonra kalan kadar Değersiz yazılır.
import { ac, iade, bakiye, agac } from "./ortak.mjs";
const { removeTestDir } = await import(`${agac}/test/helpers.mjs`);
// [ad, başka borç, değersiz, kutu, iade]
const H = [
  ["tam değersiz, başka borç 0, iade 600", 0, 1200, true, 600],
  ["tam değersiz, başka borç 0, iade 1200", 0, 1200, true, 1200],
  ["tam değersiz, başka borç 300, iade 600", 300, 1200, true, 600],
  ["tam değersiz, başka borç 600, iade 600", 600, 1200, true, 600],
  ["tam değersiz, başka borç 5000, iade 600", 5000, 1200, true, 600],
  ["tam değersiz, başka borç 5000, iade 1200", 5000, 1200, true, 1200],
  ["yarı değersiz 600, başka borç 0, iade 600", 0, 600, true, 600],
  ["yarı değersiz 600, başka borç 5000, iade 300", 5000, 600, true, 300],
  ["yarı değersiz 600, başka borç 5000, iade 600", 5000, 600, true, 600],
  ["değersiz 960, başka borç 5000, iade 600", 5000, 960, true, 600],
  ["yarı değersiz 600, başka borç 5000, iade 1200", 5000, 600, true, 1200],
  ["KUTUSUZ tam değersiz, başka borç 5000, iade 600", 5000, 1200, false, 600],
];
const kosu = async (h, ikiz) => {
  const [ad, baska, deg, kutu, iad] = h;
  const D = await ac("2026-04-01");
  try {
    const C = await D.cari("Deneme");
    const f = await D.fatura(C, "2026-04-01", { net: 1000, kdv: 20, qty: 10 });
    if (baska) await D.kayit(C, "debt", baska, "2026-04-01", { dueDate: "2026-12-01" });
    let r = { status: "-" };
    if (ikiz) { D.gun("2026-08-01"); r = await iade(D, C, f, iad, "2026-08-01"); }
    const kalan = ikiz ? Math.min(deg, 1200 - iad) : deg;
    D.gun("2026-09-01");
    if (kalan > 0) { const did = await D.supheliAl(C, kalan, "2026-09-01"); await D.degersiz(C, did, kalan, "2026-09-01", kutu ? { vatShare: true } : {}); }
    D.gun("2026-10-05");
    if (!ikiz) r = await iade(D, C, f, iad, "2026-10-05");
    const m = await D.mizan();
    const k = await D.kdv("2026-01-01", "2026-12-31");
    const toplam = k.satirlar.map(s => { const [, t, n] = s.split(" · "); return [t, Number(n)]; });
    const ind = toplam.filter(([t]) => t !== "Satış Faturası" && t !== "Satış").reduce((s, [, n]) => s + n, 0);
    let mut = "ok"; try { await D.mutabakat(ad); } catch (e) { mut = "KIRMIZI"; }
    return { status: r.status, code: r.code || "", error: r.error || "", bakiye: await bakiye(D, C), kdvInen: ind, satirlar: k.satirlar, gider: (m["659"] || 0), h610: m["610"] ?? m["610.01"] ?? "", mut, mizan: m };
  } finally { await D.close(); removeTestDir(D.yer.root); }
};
for (const h of H) {
  const a = await kosu(h, false), b = await kosu(h, true);
  console.log(`${h[0]} | iade yanıtı ${a.status} ${a.code} | bakiye ${a.bakiye} | inen KDV ${a.kdvInen} | 659 ${a.gider} | mut ${a.mut} || İKİZ (iade önce ${b.status}): bakiye ${b.bakiye} | inen KDV ${b.kdvInen} | 659 ${b.gider}`);
  if (process.argv[3]) console.log("   ", JSON.stringify(a.satirlar), JSON.stringify(a.mizan), "\n    ikiz", JSON.stringify(b.satirlar), JSON.stringify(b.mizan), "\n   ", a.error);
}
process.exit(0);
