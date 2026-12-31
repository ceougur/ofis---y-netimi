// İş 6 tablosu, TEK dosya: hücre başına iki cari (gerçek sıra: değersiz → iade; ikiz: iade → kalan değersiz). İnen KDV: iadelerin KDV'si + satırların payı (saklı alanlar), toplamı KDV Özeti ile karşılaştırılır.
import { ac, iade, bakiye, kapat } from "./ortak.mjs";
const H = [["tam", 0, 1200, 1, 600], ["tam", 0, 1200, 1, 1200], ["tam", 300, 1200, 1, 600], ["tam", 600, 1200, 1, 600], ["tam", 5000, 1200, 1, 600], ["tam", 5000, 1200, 1, 1200],
  ["yarı", 0, 600, 1, 600], ["yarı", 5000, 600, 1, 300], ["yarı", 5000, 600, 1, 600], ["960", 5000, 960, 1, 600], ["yarı", 5000, 600, 1, 1200], ["KUTUSUZ tam", 5000, 1200, 0, 600]];
const D = await ac("2026-04-01");
const R = [];
for (const [ad, baska, deg, kutu, iad] of H) for (const ikiz of [0, 1]) { const C = await D.cari(`C${R.length}`); const f = await D.fatura(C, "2026-04-01", { net: 1000, kdv: 20, qty: 10 }); if (baska) await D.kayit(C, "debt", baska, "2026-04-01", { dueDate: "2026-12-01" }); R.push({ ad, baska, deg, kutu, iad, ikiz, C, f, r: null }); }
D.gun("2026-08-01"); for (const x of R) if (x.ikiz) x.r = await iade(D, x.C, x.f, x.iad, "2026-08-01");
D.gun("2026-09-01"); for (const x of R) { const n = x.ikiz ? Math.min(x.deg, 1200 - x.iad) : x.deg; if (n > 0) { const did = await D.supheliAl(x.C, n, "2026-09-01"); await D.degersiz(x.C, did, n, "2026-09-01", x.kutu ? { vatShare: true } : {}); } }
D.gun("2026-10-05"); for (const x of R) if (!x.ikiz) x.r = await iade(D, x.C, x.f, x.iad, "2026-10-05");
let top = 0;
for (const x of R) {
  x.b = await bakiye(D, x.C);
  x.iadeKdv = Number(D.satirlar("SELECT COALESCE(SUM(try_vat),0) AS n FROM invoices WHERE account_id = ? AND kind = 'sale_return' AND status = 'issued'", x.C)[0].n);
  const w = D.satirlar("SELECT COALESCE(SUM(vat_minor),0)/100.0 AS p, COALESCE(SUM(amount),0) AS t FROM account_entries WHERE account_id = ? AND source = 'doubtful'", x.C)[0]; x.pay = Number(w.p); x.gider = Number(w.t) - x.pay; top += x.iadeKdv + x.pay;
}
for (let i = 0; i < R.length; i += 2) { const [a, b] = [R[i], R[i + 1]]; const s = x => `bakiye ${x.b} · inen KDV ${x.iadeKdv + x.pay} (iade ${x.iadeKdv} + pay ${x.pay}) · değersiz gideri ${x.gider}`; console.log(`${a.ad} değersiz ${a.deg}, başka borç ${a.baska}, iade ${a.iad}: ${a.r.status} ${a.r.code || ""} | ${s(a)} || İKİZ ${b.r.status}: ${s(b)}`); }
const k = (await D.kdv("2026-01-01", "2026-12-31")).satirlar.filter(s => /Satıştan İade|Değersiz/.test(s)); console.log("KDV Özeti:", k.join(" ; "), "| saklı toplam", top, "| mizan 659", (await D.mizan())["659"]);
await D.mutabakat("son"); console.log("mutabakat ok"); await kapat(D);
