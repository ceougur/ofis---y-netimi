import { api, W, al, must, cari, server } from "./program.mjs";
const B = s => (s.ok ? "TAMAM" : `RED ${s.s} ${s.m}`);
const govde = (accountId, { tarih, toplam, pesin = 0, taksit = null, vade = "" }) => ({ kind: "sale", profile: "KAGIT", accountId, issueDate: tarih, pricesIncludeVat: true, lines: [{ name: "Dolap", unit: "Adet", qty: 1, unitPrice: toplam, vatRate: 20 }], force: true, cashForce: true, stockForce: true,
  payment: { cash: pesin ? [{ amount: String(pesin), method: "cash" }] : [], cheques: [], endorse: [], ...(taksit ? { rest: "installments", installments: { count: taksit[0], firstDue: taksit[1], everyMonths: 1 } } : { rest: "open", ...(vade ? { dueDate: vade } : {}) }) } });
const kart = async f => { const d = await must("fatura", api.get(`${W}/invoices/${f.id}`)); const p = d.planId || d.plan?.id || d.payment?.planId; if (!p) return "kart yok"; return (await must("kart", api.get(`${W}/plans/${p}`))).items.map(i => `${i.dueDate} ${i.amount}/${i.remaining}`).join(" | "); };
const fat = async (a, o) => must("fatura", api.post(`${W}/invoices`, govde(a, o)));
const duzenle = async (a, f, o) => { const g = await must("oku", api.get(`${W}/invoices/${f.id}`)); return al(api.post(`${W}/invoices/${f.id}/edit`, { ...govde(a, o), updatedAt: g.updatedAt })); };
const bakiye = async a => (await must("cari", api.get(`${W}/accounts/${a}`))).totals.balance;
const tah = (a, t, g) => must("tahsilat", api.post(`${W}/accounts/${a}/entries`, { kind: "in", method: "cash", amount: t, date: g }));
// 13: yalnız tarih değişen taksitli fatura; silinip geri yüklenen taksitli fatura
let a = await cari("Yalnız Tarih"); await tah(a, "5000", "2026-10-01");
let f = await fat(a, { tarih: "2026-10-05", toplam: 30000, taksit: [5, "2026-11-10"] }); console.log("ilk", await kart(f));
console.log("tarih 05.10 → 08.10", B(await duzenle(a, f, { tarih: "2026-10-08", toplam: 30000, taksit: [5, "2026-11-10"] })), await kart(f), "bakiye", await bakiye(a));
console.log("sil", B(await al(api.del(`${W}/invoices/${f.id}?force=1&cashForce=1&stockForce=1`))), "bakiye", await bakiye(a));
// Taksitsiz kesilip sonradan taksitlenen fatura
a = await cari("Sonradan Taksit"); await tah(a, "5000", "2026-10-01");
f = await fat(a, { tarih: "2026-10-05", toplam: 30000 }); console.log("taksitsiz", await kart(f), "bakiye", await bakiye(a));
console.log("sonradan 5 taksit", B(await duzenle(a, f, { tarih: "2026-10-05", toplam: 30000, taksit: [5, "2026-11-10"] })), await kart(f), "bakiye", await bakiye(a));
// Aynı gün, aynı vade: hangi borç önce
a = await cari("Aynı Gün Aynı Vade"); for (const t of ["300", "400"]) await must("borç", api.post(`${W}/accounts/${a}/entries`, { kind: "debt", amount: t, date: "2026-10-01", dueDate: "2026-11-01" })); await tah(a, "350", "2026-10-02");
console.log("aynı vade", (await must("oku", api.get(`${W}/accounts/${a}`))).entries.filter(e => e.kind === "debt").map(e => `${e.amount} kalan ${e.remaining}`).join(" | "));
a = await cari("Aynı Gün Aynı Vade Ters"); for (const t of ["400", "300"]) await must("borç", api.post(`${W}/accounts/${a}/entries`, { kind: "debt", amount: t, date: "2026-10-01", dueDate: "2026-11-01" })); await tah(a, "350", "2026-10-02");
console.log("aynı vade ters", (await must("oku", api.get(`${W}/accounts/${a}`))).entries.filter(e => e.kind === "debt").map(e => `${e.amount} kalan ${e.remaining}`).join(" | "));
// Tahsilat hangi faturaya: aynı gün aynı vade iki taksitli fatura, bekleyen 13.000
a = await cari("İki Taksitli"); await tah(a, "13000", "2026-10-01");
const f1 = await fat(a, { tarih: "2026-10-05", toplam: 12000, taksit: [3, "2026-11-10"] }), f2 = await fat(a, { tarih: "2026-10-05", toplam: 24000, taksit: [3, "2026-11-10"] });
console.log("iki taksitli", await kart(f1), " · ", await kart(f2));
process.exit(0);
