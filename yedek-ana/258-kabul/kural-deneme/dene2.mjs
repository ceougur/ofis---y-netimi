import { api, W, al, must, cari } from "./program.mjs";
const B = s => (s.ok ? "TAMAM" : `RED ${s.s} ${s.m}`);
const govde = (accountId, { tarih, toplam, pesin = 0, taksit = null, vade = "" }) => ({ kind: "sale", profile: "KAGIT", accountId, issueDate: tarih, pricesIncludeVat: true, lines: [{ name: "Dolap", unit: "Adet", qty: 1, unitPrice: toplam, vatRate: 20 }], force: true, cashForce: true, stockForce: true,
  payment: { cash: pesin ? [{ amount: String(pesin), method: "cash" }] : [], cheques: [], endorse: [], ...(taksit ? { rest: "installments", installments: { count: taksit[0], firstDue: taksit[1], everyMonths: 1 } } : { rest: "open", ...(vade ? { dueDate: vade } : {}) }) } });
const kart = async f => { const d = await must("fatura", api.get(`${W}/invoices/${f.id}`)); const p = d.planId || d.plan?.id || d.payment?.planId; if (!p) return JSON.stringify(Object.keys(d)).slice(0, 400); return (await must("kart", api.get(`${W}/plans/${p}`))).items.map(i => `${i.dueDate} ${i.amount} kalan ${i.remaining}`).join(" | "); };
const bakiye = async a => { const d = await must("cari", api.get(`${W}/accounts/${a}`)); return `borç ${d.totals.balance} · ${d.entries.map(e => `${e.kind} ${e.amount}${e.cancelled || e.status === "cancelled" ? " (iptal)" : ""}`).join(", ")}`; };
// 9b, 9c: bölme ve ay sonu
let a = await cari("Bölme");
for (const [ad, toplam, taksit] of [["100/6", 100, [6, "2026-11-10"]], ["100/3", 100, [3, "2026-11-10"]], ["200/3", 200, [3, "2026-11-10"]], ["1000/7", 1000, [7, "2027-01-31"]], ["300/4 ilk 30.11", 300, [4, "2026-11-30"]]]) {
  const f = await al(api.post(`${W}/invoices`, govde(a, { tarih: "2026-10-05", toplam, taksit })));
  console.log("bölme", ad, f.ok ? await kart(f.d) : B(f));
}
// 14: peşinli fatura iptal / sil
for (const yol of ["cancel", "sil"]) {
  a = await cari(`Peşin ${yol}`);
  const f = await must("fatura", api.post(`${W}/invoices`, govde(a, { tarih: "2026-10-05", toplam: 30000, pesin: 4000 })));
  const y = yol === "sil" ? await al(api.del(`${W}/invoices/${f.id}?force=1&cashForce=1&stockForce=1`)) : await al(api.post(`${W}/invoices/${f.id}/cancel`, { reason: "vazgeçildi", force: true, cashForce: true, stockForce: true }));
  console.log("peşinli", yol, B(y), await bakiye(a));
  // 7: iptal edilmiş faturayı düzenle / sil / yeniden iptal
  if (yol === "cancel") {
    const o = await must("oku", api.get(`${W}/invoices/${f.id}`));
    console.log("  iptal edilmişi düzenle", B(await al(api.post(`${W}/invoices/${f.id}/edit`, { ...govde(a, { tarih: "2026-10-05", toplam: 20000 }), updatedAt: o.updatedAt }))));
    console.log("  iptal edilmişi yeniden iptal", B(await al(api.post(`${W}/invoices/${f.id}/cancel`, { reason: "x", force: true, cashForce: true, stockForce: true }))));
    console.log("  iptal edilmişi sil", B(await al(api.del(`${W}/invoices/${f.id}?force=1&cashForce=1&stockForce=1`))), await bakiye(a));
  }
}
// N1: ilk vade fatura gününden önce / aynı gün
a = await cari("İlk Vade");
for (const [ad, ilk] of [["önceki gün 04.10", "2026-10-04"], ["aynı gün 05.10", "2026-10-05"]]) {
  const f = await al(api.post(`${W}/invoices`, govde(a, { tarih: "2026-10-05", toplam: 30000, taksit: [5, ilk] })));
  console.log("ilk vade", ad, f.ok ? await kart(f.d) : B(f));
}
// Taslak iptal
a = await cari("Taslak");
const t = await al(api.post(`${W}/invoices`, { ...govde(a, { tarih: "2026-10-05", toplam: 500 }), status: "draft" }));
console.log("taslak", B(t), "iptal", B(await al(api.post(`${W}/invoices/${t.d.id}/cancel`, { reason: "x", force: true }))), "sil", B(await al(api.del(`${W}/invoices/${t.d.id}?force=1`))));
process.exit(0);
