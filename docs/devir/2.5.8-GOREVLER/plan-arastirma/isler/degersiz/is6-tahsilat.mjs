// İş 6: faturanın bir kısmı ÖDENMİŞ, kalanı değersiz; iade 600 / 300. İkiz: iade önce, kalan varsa değersiz.  + tam değersizden sonra bağsız tahsilat.
import { ac, iade, bakiye, kapat } from "./ortak.mjs";
const D = await ac("2026-04-01"); const R = [];
for (const [ad, od, baska, iad, son] of [["600 ödendi + 600 değersiz", 600, 0, 600, 0], ["600 ödendi + 600 değersiz", 600, 5000, 600, 0], ["600 ödendi + 600 değersiz", 600, 5000, 300, 0], ["tam değersiz, sonra bağsız tahsilat 2000", 0, 5000, 600, 2000]]) for (const ikiz of [0, 1]) { const C = await D.cari(`T${R.length}`); const f = await D.fatura(C, "2026-04-01", { net: 1000, kdv: 20, qty: 10 }); if (baska) await D.kayit(C, "debt", baska, "2026-04-01", { dueDate: "2026-12-01" }); R.push({ ad, od, baska, iad, son, ikiz, C, f }); }
D.gun("2026-06-01"); for (const x of R) if (x.od) await D.kayit(x.C, "in", x.od, "2026-06-01", { invoiceId: x.f });
D.gun("2026-08-01"); for (const x of R) if (x.ikiz) x.r = await iade(D, x.C, x.f, x.iad, "2026-08-01");
D.gun("2026-09-01"); for (const x of R) { const n = 1200 - x.od - (x.ikiz ? x.iad : 0); if (n > 0) { const did = await D.supheliAl(x.C, n, "2026-09-01"); await D.degersiz(x.C, did, n, "2026-09-01", { vatShare: true }); } }
D.gun("2026-09-20"); for (const x of R) if (x.son) await D.kayit(x.C, "in", x.son, "2026-09-20");
D.gun("2026-10-05"); for (const x of R) if (!x.ikiz) x.r = await iade(D, x.C, x.f, x.iad, "2026-10-05");
for (const x of R) { const q = D.satirlar("SELECT (SELECT COALESCE(SUM(try_vat),0) FROM invoices WHERE account_id = ?1 AND kind = 'sale_return') AS i, (SELECT COALESCE(SUM(vat_minor),0)/100.0 FROM account_entries WHERE account_id = ?1 AND source = 'doubtful') AS p", x.C)[0]; console.log(`${x.ikiz ? "   İKİZ" : `${x.ad}, başka borç ${x.baska}, iade ${x.iad}`}: ${x.r.status} ${x.r.code || ""} bakiye ${await bakiye(D, x.C)} inen KDV ${q.i + q.p} (iade ${q.i} + pay ${q.p})`); }
await D.mutabakat("son"); await kapat(D);
