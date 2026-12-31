// İş 6: aynı sınıfın öbür yolları (tek dosya, cari başına bir hücre): iptal, Düzenle ile tutar düşürme, başka faturaya iade, tahsilatlı, iki oranlı, taksitli, davalık (şüpheli açık), kilitli ay, silme yolu.
import { ac, iade, bakiye, kapat } from "./ortak.mjs";
const D = await ac("2026-04-01");
const kutu = { vatShare: true };
const o = {};
const yeni = async ad => (o[ad] = { C: await D.cari(ad) });
const borc = (C, n = 5000) => D.kayit(C, "debt", n, "2026-04-01", { dueDate: "2026-12-01" });
const f1000 = (C, ek = {}) => D.fatura(C, "2026-04-01", { net: 1000, kdv: 20, qty: 10, ...ek });
for (const ad of ["iptal", "düzenle 1200→600", "başka faturaya iade", "600 tahsil + 600 değersiz, iade 600", "600 tahsil + 600 değersiz, iade 900", "hiç değersiz yok (davalık), iade 600", "kilitli ay, iade 600", "sil-iade-yeniden yaz"]) { const k = await yeni(ad); k.f = await f1000(k.C); await borc(k.C); }
o["başka faturaya iade"].f2 = await f1000(o["başka faturaya iade"].C, { vade: "2026-12-05" });
{ const k = await yeni("iki oranlı 11500, değersiz 5000, iade %20 mal 6000"); k.f = await D.fatura(k.C, "2026-04-01", { lines: [{ name: "A", qty: 50, unitPrice: 100, discountRate: 0, vatRate: 20 }, { name: "B", qty: 50, unitPrice: 100, discountRate: 0, vatRate: 10 }] }); await borc(k.C); }
{ const k = await yeni("taksitli, iade 600"); k.f = await f1000(k.C, { payment: { rest: "installments", installments: { count: 3, firstDue: "2026-05-01", everyMonths: 1 } } }); await borc(k.C); }
D.gun("2026-06-01");
for (const ad of ["600 tahsil + 600 değersiz, iade 600", "600 tahsil + 600 değersiz, iade 900"]) await D.kayit(o[ad].C, "in", 600, "2026-06-01", { invoiceId: o[ad].f });
D.gun("2026-09-01");
const W = { "600 tahsil + 600 değersiz, iade 600": 600, "600 tahsil + 600 değersiz, iade 900": 600, "iki oranlı 11500, değersiz 5000, iade %20 mal 6000": 5000 };
for (const [ad, k] of Object.entries(o)) { const n = W[ad] || 1200; k.did = await D.supheliAl(k.C, n, "2026-09-01"); if (!ad.startsWith("hiç")) { const r = await D.degersiz(k.C, k.did, n, "2026-09-01", kutu); k.pay = D.pay(k.did); } }
D.gun("2026-10-05");
const kdv0 = async () => { const r = (await D.kdv("2026-10-01", "2026-10-31")).satirlar.filter(s => / Satıştan İade | İptal/.test(s)); return r.join(" ; "); };
const de = async (ad, r) => console.log(`${ad} | ${r.status} ${r.code || ""} | bakiye ${await bakiye(D, o[ad].C)} | döküm ${JSON.stringify(o[ad].pay || "")} | Ekim KDV: ${await kdv0()}${r.error ? "\n    " + r.error.slice(0, 700) : ""}`);
let k = o.iptal; await de("iptal", await D.iptalDene(k.f));
k = o["düzenle 1200→600"]; { const b = D.bodies.get(k.f); await de("düzenle 1200→600", await D.dene(`invoices/${k.f}/edit`, { ...b, lines: [{ ...b.lines[0], unitPrice: 50 }] })); }
k = o["başka faturaya iade"]; await de("başka faturaya iade", await iade(D, k.C, k.f2, 600, "2026-10-05"));
for (const [ad, n] of [["600 tahsil + 600 değersiz, iade 600", 600], ["600 tahsil + 600 değersiz, iade 900", 900], ["hiç değersiz yok (davalık), iade 600", 600], ["iki oranlı 11500, değersiz 5000, iade %20 mal 6000", 6000], ["taksitli, iade 600", 600]]) await de(ad, await iade(D, o[ad].C, o[ad].f, n, "2026-10-05"));
// Kullanıcının bugünkü doğru yolu: satırı sil → iade → kalanı yeniden yaz
k = o["sil-iade-yeniden yaz"]; await D.sil2(k.C, k.did, D.satir(k.did)); { const r = await iade(D, k.C, k.f, 600, "2026-10-05"); await de("sil-iade-yeniden yaz", r); const form = await D.form(k.C, k.did, "2026-10-05"); console.log("   form önerisi", form.offerMinor, form.limitMinor, "pay", form.vatShareMinor, form.vatShareWhy); const s = await D.dene(`accounts/${k.C}/doubtful/${k.did}/write-off`, { amount: "600", date: "2026-10-05", vatShare: true }); console.log("   600 yeniden:", s.status, s.error || "", "pay", JSON.stringify(D.pay(k.did)), "bakiye", await bakiye(D, k.C)); }
await D.mutabakat("ara");
for (const m of ["2026-04", "2026-09"]) await D.mahsup(m);
await D.kilit("2026-09-30");
k = o["kilitli ay, iade 600"]; { const r = await D.dene(`accounts/${k.C}/doubtful/${k.did}/write-offs/${D.satir(k.did)}`, undefined, "del"); console.log("kilitli ayda satır silme:", r.status, r.code, r.error); await de("kilitli ay, iade 600", await iade(D, k.C, k.f, 600, "2026-10-05")); }
await D.mutabakat("son"); console.log("mutabakat ok");
await kapat(D);
