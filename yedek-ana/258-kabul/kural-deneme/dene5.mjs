import { api, W, al, must, cari, server } from "./program.mjs";
const B = s => (s.ok ? "TAMAM" : `RED ${s.s} ${s.m}`.slice(0, 260));
const govde = (accountId, { tarih, toplam, pesin = 0, taksit = null, vade = "", not = "" }) => ({ kind: "sale", profile: "KAGIT", accountId, issueDate: tarih, pricesIncludeVat: true, note: not, lines: [{ name: "Dolap", unit: "Adet", qty: 1, unitPrice: toplam, vatRate: 20 }], force: true, cashForce: true, stockForce: true,
  payment: { cash: pesin ? [{ amount: String(pesin), method: "cash" }] : [], cheques: [], endorse: [], ...(taksit ? { rest: "installments", installments: { count: taksit[0], firstDue: taksit[1], everyMonths: 1 } } : { rest: "open", ...(vade ? { dueDate: vade } : {}) }) } });
const yaz = async (a, o) => must("fatura", api.post(`${W}/invoices`, govde(a, o)));
const duz = async (a, f, o) => { const g = await must("oku", api.get(`${W}/invoices/${f.id}`)); return al(api.post(`${W}/invoices/${f.id}/edit`, { ...govde(a, o), updatedAt: g.updatedAt })); };
const tah = (a, t, g) => must("tahsilat", api.post(`${W}/accounts/${a}/entries`, { kind: "in", method: "cash", amount: t, date: g }));
const durum = async f => { const d = await must("fatura", api.get(`${W}/invoices/${f.id}`)); const p = d.planId || d.plan?.id; if (p) { const it = (await must("kart", api.get(`${W}/plans/${p}`))).items; return `kart ${it.map(i => i.remaining).join("+")}`; } return `açık ${d.paymentState?.open ?? d.open ?? d.remaining ?? JSON.stringify(d.payState || d.paid || null)}`; };
const goster = async (ad, a, ...f) => { const d = await must("cari", api.get(`${W}/accounts/${a}`)); console.log(ad, "|", (await Promise.all(f.map(durum))).join("  ·  "), "| hareket", d.entries.map(e => `${e.kind}:${e.amount}→${e.remaining ?? "-"}`).join(" ")); };
for (const [ad, ek] of [["taksitsiz", {}], ["taksitli", { taksit: [3, "2026-11-10"] }]]) {
  const a = await cari(`Sıra ${ad}`); await tah(a, "13000", "2026-10-01");
  const f1 = await yaz(a, { tarih: "2026-10-05", toplam: 12000, ...ek }), f2 = await yaz(a, { tarih: "2026-10-05", toplam: 24000, ...ek });
  await goster(`${ad} ilk`, a, f1, f2);
  console.log("  F1'in yalnız notu değişti:", B(await duz(a, f1, { tarih: "2026-10-05", toplam: 12000, not: "x", ...ek })));
  await goster(`${ad} F1 düzenlendi`, a, f1, f2);
  console.log("  F1 11.000 oldu:", B(await duz(a, f1, { tarih: "2026-10-05", toplam: 11000, ...ek })));
  await goster(`${ad} F1 11.000`, a, f1, f2);
}
{ // borç kaydı düzenleme
  const a = await cari("Sıra Borç"); await tah(a, "450", "2026-09-30");
  const k = await must("b", api.post(`${W}/accounts/${a}/entries`, { kind: "debt", amount: "300", date: "2026-10-01", dueDate: "2026-12-01" })); await must("b2", api.post(`${W}/accounts/${a}/entries`, { kind: "debt", amount: "400", date: "2026-10-01", dueDate: "2026-11-01" }));
  await goster("borç ilk", a); console.log("  ilk borç 310 oldu:", B(await al(api.put(`${W}/accounts/${a}/entries/${k.entryId}`, { kind: "debt", amount: "310", date: "2026-10-01", dueDate: "2026-12-01" })))); await goster("borç düzenlendi", a);
}
process.exit(0);
