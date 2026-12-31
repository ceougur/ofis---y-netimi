import { api, W, al, must, cari } from "./program2.mjs";
const B = s => (s.ok ? "TAMAM" : `RED ${s.s} ${s.m}`.slice(0, 230));
const a = await cari("İade");
const f = await must("fatura", api.post(`${W}/invoices`, { kind: "sale", profile: "KAGIT", accountId: a, issueDate: "2026-10-05", pricesIncludeVat: true, lines: [{ name: "Dolap", unit: "Adet", qty: 10, unitPrice: 120, vatRate: 20 }], force: true, payment: { rest: "open", cash: [], cheques: [], endorse: [] } }));
const g = await must("oku", api.get(`${W}/invoices/${f.id}`));
const iade = await al(api.post(`${W}/invoices`, { kind: "sale_return", profile: "KAGIT", originalId: f.id, accountId: a, issueDate: "2026-10-06", pricesIncludeVat: true, lines: g.lines.map(l => ({ originLineId: l.id, qty: 3 })), force: true, stockForce: true, cashForce: true, payment: { rest: "open", cash: [], cheques: [], endorse: [] } }));
console.log("iade", B(iade));
const o = await must("oku", api.get(`${W}/invoices/${f.id}`));
console.log("iadesi olanı düzenle", B(await al(api.post(`${W}/invoices/${f.id}/edit`, { kind: "sale", profile: "KAGIT", accountId: a, issueDate: "2026-10-05", pricesIncludeVat: true, updatedAt: o.updatedAt, lines: [{ name: "Dolap", unit: "Adet", qty: 9, unitPrice: 120, vatRate: 20 }], force: true, payment: { rest: "open", cash: [], cheques: [], endorse: [] } }))));
console.log("iptal", B(await al(api.post(`${W}/invoices/${f.id}/cancel`, { reason: "x", force: true, cashForce: true, stockForce: true }))));
console.log("sil", B(await al(api.del(`${W}/invoices/${f.id}?force=1&cashForce=1&stockForce=1`))));
if (iade.ok) { console.log("iadeyi iptal", B(await al(api.post(`${W}/invoices/${iade.d.id}/cancel`, { reason: "x", force: true, cashForce: true, stockForce: true })))); const p = await must("oku", api.get(`${W}/invoices/${f.id}`)); console.log("sonra düzenle", B(await al(api.post(`${W}/invoices/${f.id}/edit`, { kind: "sale", profile: "KAGIT", accountId: a, issueDate: "2026-10-05", pricesIncludeVat: true, updatedAt: p.updatedAt, lines: [{ name: "Dolap", unit: "Adet", qty: 9, unitPrice: 120, vatRate: 20 }], force: true, payment: { rest: "open", cash: [], cheques: [], endorse: [] } })))); console.log("sonra sil", B(await al(api.del(`${W}/invoices/${f.id}?force=1&cashForce=1&stockForce=1`)))); }
process.exit(0);
