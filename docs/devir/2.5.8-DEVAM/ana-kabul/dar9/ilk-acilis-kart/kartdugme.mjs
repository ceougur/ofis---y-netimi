// node kartdugme.mjs <AĞAÇ>: Mevcut Borç kartındaki fatura Düzenle'de; "Kalanın Tamamını" ne yazar, kaydedilince ne kalır
import { ac, gunOf, islem, tl, yeniCari } from "./ortak.mjs";
const [kok] = process.argv.slice(2); const g = d => Math.round((Date.parse(`${d}T00:00:00Z`) - Date.UTC(2026, 8, 1)) / 864e5);
const H = {
  "eski borç ödendi, kart faturanın": [["2026-09-25", "borc", { t: 300, v: "2026-10-19" }], ["2026-10-12", "fatura", { t: 900, v: "2026-12-01" }], ["2026-10-30", "mevcutKart", { m: "serbest", t: 900, n: 3, v: "2026-12-05" }], ["2026-12-09", "tahsilat", { t: 300 }]],
  "kart yok": [["2026-09-25", "borc", { t: 300, v: "2026-10-19" }], ["2026-10-12", "fatura", { t: 900, v: "2026-12-01" }], ["2026-12-09", "tahsilat", { t: 300 }]],
  "eski borç duruyor, kart faturanın": [["2026-09-25", "borc", { t: 300, v: "2026-10-19" }], ["2026-10-12", "fatura", { t: 900, v: "2026-12-01" }], ["2026-10-30", "mevcutKart", { m: "serbest", t: 900, n: 3, v: "2026-12-05" }]],
  "taksidin 300'ü karttan ödendi": [["2026-10-12", "fatura", { t: 900, v: "2026-12-01" }], ["2026-10-30", "mevcutKart", { m: "serbest", t: 900, n: 3, v: "2026-12-05" }], ["2026-12-09", "karttan", { t: 300 }]],
  "taksidin 300'ü karttan, eski borç 300 ayrı ödendi": [["2026-09-25", "borc", { t: 300, v: "2026-10-19" }], ["2026-10-12", "fatura", { t: 900, v: "2026-12-01" }], ["2026-10-30", "mevcutKart", { m: "serbest", t: 900, n: 3, v: "2026-12-05" }], ["2026-11-05", "tahsilat", { t: 300 }], ["2026-12-09", "karttan", { t: 300 }]],
  "kart ikisinin": [["2026-09-25", "borc", { t: 300, v: "2026-10-19" }], ["2026-10-12", "fatura", { t: 900, v: "2026-12-01" }], ["2026-10-30", "mevcutKart", { m: "serbest", t: 1200, n: 3, v: "2026-12-05" }], ["2026-12-09", "tahsilat", { t: 300 }]],
};
for (const [ad, adim] of Object.entries(H)) {
  const x = await ac(kok, { gun: "2026-09-01" }); const p = islem(x.api); const W = p.w;
  const o = yeniCari(ad, await p.cari(`Cari ${ad}`), `Cari ${ad}`);
  for (const [d, op, a] of adim) { x.s.gun(d); await p.op[op](o, d, { i: 0, j: 0, ...a, ...(a.v ? { v: g(a.v) } : {}) }); }
  x.s.gun("2026-12-20"); const yaz = async e => { const z = (await p.oku([o]))[ad]; console.log(`  ${e}: bakiye ${z.bakiye} gecikmiş ${z.gecikmis} kart ${z.kart.join(" , ")} fatura Kalan ${z.fat.map(q => q.split("=")[1])}`); };
  console.log("==", ad); await yaz("önce");
  const d = await p.X(x.api.get(W(`invoices/${o.f[0].id}`)));
  const govde = pay => ({ kind: "sale", accountId: o.C, number: d.number, issueDate: d.issueDate, updatedAt: d.updatedAt, lines: d.lines.map(l => ({ name: "Hizmet", qty: l.qty, unitPrice: l.unitPrice, discountRate: 0, vatRate: 0 })), payment: { cash: [], cheques: [], endorse: [], rest: "open", dueDate: d.dueDate, ...pay }, force: true, cashForce: true });
  const c = await p.X(x.api.post(W("invoices/calc"), { ...govde({}), askCredit: true, existingId: d.id })); const du = tl(c.totals.payable - (c.offset || 0) - (c.credit || 0) - (c.owed?.amount || 0));
  console.log(`  düğme ${du}; avans ${c.credit || 0} alacak ${c.owed?.amount || 0} mahsup ${c.offset || 0}`);
  if (du > 0) { const e = await x.api.post(W(`invoices/${d.id}/edit`), govde({ cash: [{ method: "cash", amount: String(du) }] })); if (e.status !== 200) console.log("  RED", e.error?.slice(0, 300)); await yaz("kaydedilince"); }
  await x.server.close();
}
