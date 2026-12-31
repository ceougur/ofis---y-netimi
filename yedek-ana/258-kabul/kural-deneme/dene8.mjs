import { api, W, al, must, cari } from "./program2.mjs";
const B = s => (s.ok ? "TAMAM" : `RED ${s.s} ${s.m}`.slice(0, 300));
const govde = (accountId, { tarih, toplam, taslak = false }) => ({ kind: "sale", profile: "KAGIT", accountId, issueDate: tarih, pricesIncludeVat: true, ...(taslak ? { status: "draft" } : {}), lines: [{ name: "Dolap", unit: "Adet", qty: 1, unitPrice: toplam, vatRate: 20 }], force: true, cashForce: true, stockForce: true, payment: { cash: [], cheques: [], endorse: [], rest: "open" } });
const yaz = async (a, o) => must("fatura", api.post(`${W}/invoices`, govde(a, o)));
const sil = f => al(api.del(`${W}/invoices/${f.id}?force=1&cashForce=1&stockForce=1`));
const a = await cari("Numara");
const f1 = await yaz(a, { tarih: "2026-10-05", toplam: 600 }), f2 = await yaz(a, { tarih: "2026-10-06", toplam: 600 }), f3 = await yaz(a, { tarih: "2026-10-07", toplam: 600 });
console.log(f1.number, f2.number, f3.number);
console.log("ortadaki F2 sil", B(await sil(f2))); console.log("son F3 sil", B(await sil(f3)));
const f4 = await yaz(a, { tarih: "2026-10-06", toplam: 600 }); console.log("yeni fatura", f4.number);
const t = await yaz(a, { tarih: "2026-10-06", toplam: 600, taslak: true }); console.log("taslağın numarası", JSON.stringify(t.number));
// Tahsilatı ve borcu olan faturayı iptal / iade
const tekrar = async (yol, f) => al(api.post(`${W}/invoices/${f.id}/${yol}`, {}));
await must("iptal", api.post(`${W}/invoices/${f4.id}/cancel`, { reason: "x", force: true, cashForce: true, stockForce: true }));
const f5 = await yaz(a, { tarih: "2026-10-08", toplam: 600 }); console.log("iptalden sonra yeni", f5.number);
const tr = await must("silinenler", api.get("/api/admin/trash")); const liste = tr.items || tr; console.log("silinenler", liste.length, JSON.stringify(liste[0]).slice(0, 260));
for (const oge of liste.slice(0, 2)) console.log("geri yükle", oge.title, B(await al(api.post("/api/admin/trash/restore", { type: oge.type, id: oge.id }))));
process.exit(0);
