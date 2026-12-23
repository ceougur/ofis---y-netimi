import { kur, bolum, bitir, ozet, must, W, BANK, openAccount, dbOku, fark, farkSatirlari } from "./ortak.mjs";
const k = await kur(); const { api, store } = k;
const m = await k.urun("M", "10", 1000), n = await k.urun("N", "", 0), h = await must("hizmet", api.post(`${W}/stock`, { name: "Hizmet", unit: "Adet", kind: "service", unitPrice: "3", salePrice: "10" }));
const L = (i, q, p, v = 20, ek = {}) => ({ itemId: i.id, qty: q, unitPrice: p, vatRate: v, ...ek });
const cek = (a, no, ek = {}) => ({ instrument: "cheque", amount: a, dueDate: "2026-12-15", serialNo: no, bank: "X", drawer: "Kes AŞ", ...ek });
const hs = await openAccount(api, { bankName: "Ziraat Bankası", name: "Ana", kind: "commercial", useCheque: true, useNote: true, usePos: true, opening: { date: "2026-09-01", amount: "100.000", confirmed: true } });
const pos = (await must("pos", api.post(`${BANK}/pos`, { name: "P1", bankAccountId: hs.id, rates: [{ installments: 1, rate: "2" }] }))).pos;
const F = {};
const temiz = v => { const x = new Set(v.get("cheques").filter(r => r.deleted_at).map(r => r.id)); v.set("cheques", v.get("cheques").filter(r => !x.has(r.id))); v.set("cheque_events", v.get("cheque_events").filter(r => !x.has(r.cheque_id))); return v; };
const dene = async (ad, fn) => { try { F[ad] = (await fn()).id; } catch (e) { console.log(`KURULAMADI ${ad}:`, String(e.message).slice(0, 260)); } };
await dene("01 satış açık vadeli", () => k.satis("2026-10-01", [L(m, 3, 99.99), L(h, 1, 10)], { dueDate: "2026-11-20" }));
await dene("02 satış nakit tam", () => k.satis("2026-10-01", [L(m, 2, 50, 0)], { cash: [{ amount: 100, method: "cash" }] }));
await dene("03 satış çek+senet+nakit", () => k.satis("2026-10-02", [L(m, 10, 100, 0)], { cash: [{ amount: 100, method: "cash" }], cheques: [cek(300, "D1"), { ...cek(200, "D2"), instrument: "note" }], dueDate: "2026-11-01" }));
await dene("04 satış POS+havale", () => k.satis("2026-10-08", [L(m, 10, 100, 0)], { cash: [{ amount: 400, method: "card", posId: pos.id, posInstallments: 1, authCode: "111111", cardLast4: "4444" }, { amount: 250, method: "bank", bankAccountId: hs.id }] }));
await dene("05 satış taksitli + peşinat çeki", () => k.satis("2026-10-08", [L(m, 10, 120, 0)], { cheques: [cek(200, "D5")], rest: "installments", installments: { count: 4, firstDue: "2026-11-05", everyMonths: 1 } }));
await dene("06 satış USD iskontolu", () => k.satis("2026-10-08", [L(m, 3, 12.35, 20, { discountRate: 7.5 })], {}, { currency: "USD", rate: "41,2345", discountRate: "3" }));
await dene("07 satış KDV dahil", () => k.satis("2026-10-08", [L(m, 7, 33.33)], {}, { pricesIncludeVat: true }));
await dene("08 alış mal + çek + senet", () => k.alis("2026-10-03", [L(n, 7, 14.2857)], { cheques: [cek(40, "V1", { bank: "", bankAccountId: hs.id }), { instrument: "note", amount: 30, dueDate: "2027-01-01", serialNo: "VS", bank: "", bankAccountId: hs.id }] }));
await dene("09 alış KDV dahil havale", () => k.alis("2026-10-04", [L(n, 3, 19.99)], { cash: [{ amount: 20, method: "bank", bankAccountId: hs.id }] }, { pricesIncludeVat: true }));
await dene("10 alış ciro", async () => { const c = await must("portföy", api.post(`${W}/cheques`, { direction: "in", instrument: "cheque", amount: "80", issueDate: "2026-10-01", dueDate: "2026-11-11", accountId: k.musteri.id, serialNo: "PF" })); return k.alis("2026-10-05", [L(n, 1, 100, 0)], { endorse: [c.id] }); });
await dene("11 gider alışı stopajlı", () => must("gider", api.post(`${W}/invoices`, { scenario: "service_purchase", kind: "purchase", accountId: k.tedarikci.id, number: "GD-1", issueDate: "2026-10-05", lines: [{ name: "Kira", qty: 1, unitPrice: 1000, vatRate: 0, expenseCode: "rent" }], stoppageRate: 20, payment: { cash: [{ amount: 100, method: "cash" }], rest: "open" } })));
await dene("12 hizmet satışı", () => must("hizmet", api.post(`${W}/invoices`, { scenario: "service_sale", kind: "sale", accountId: k.musteri.id, issueDate: "2026-10-08", lines: [{ name: "Danışmanlık", qty: 1, unitPrice: 500, vatRate: 20 }], payment: { rest: "open", dueDate: "2026-12-01" } })));
await dene("13 alış USD son", () => k.alis("2026-10-06", [L(n, 9, 1.37)], {}, { currency: "USD", rate: "41,2345" }));
await dene("14 mahsuplu satış (Kapatılacak Fatura çeki)", async () => { const s = await k.satis("2026-10-08", [L(m, 5, 100, 0)], { cheques: [cek(100, "D14")] }); await must("bağlı", api.post(`${W}/cheques`, { direction: "in", instrument: "cheque", amount: "150", issueDate: "2026-10-08", dueDate: "2026-12-12", accountId: k.musteri.id, serialNo: "B14", invoiceId: s.id })); return s; });
await dene("15 satıştan iade", async () => { const s = await k.satis("2026-10-08", [L(m, 5, 100, 0)]); const l = (await k.oku(s.id)).lines[0]; return must("iade", api.post(`${W}/invoices`, { scenario: "sale_return", kind: "sale_return", originalId: s.id, accountId: k.musteri.id, issueDate: "2026-10-08", lines: [{ originLineId: l.id, qty: 2 }], payment: { cash: [{ amount: 50, method: "cash" }] } })); });
await k.fiyatYaz(m.id, "13,3333"); // satışların maliyeti bugünkü fiyattan ayrışsın
// çek kartında düzeltmeler
for (const [i, e] of k.evrak(F["03 satış çek+senet+nakit"]).entries()) await must("kart", api.put(`${W}/cheques/${e.id}`, { dueDate: `2026-12-2${i}`, note: `n${i}`, drawer: `Dz${i}` }));
const sayilar = async () => ({ cari: ["debt", "credit", "in", "out"].map(x => store.get("SELECT ROUND(SUM(amount),2) t FROM account_entries WHERE kind=?", x)?.t), kart: [k.kart(m.id), k.kart(n.id)], hesap: (await must("h", api.get(`${BANK}/accounts/${hs.id}`))).balanceMinor, musteri: JSON.stringify((({ balance, debt, credit, overdue }) => ({ balance, debt, credit, overdue }))((await api.get(`${W}/accounts/${k.musteri.id}`)).data.account || (await api.get(`${W}/accounts/${k.musteri.id}`)).data)), kasa: JSON.stringify((await api.get(`${W}/cash`)).data).match(/"balance":[^,]+/)?.[0], maliyet: store.get("SELECT ROUND(SUM(qty*unit_cost),4) t FROM invoice_lines l JOIN invoices i ON i.id=l.invoice_id WHERE i.kind='sale'").t });
const s0 = await sayilar();
for (const [ad, id] of Object.entries(F)) {
  const once = dbOku(store); const r = await k.duzenle(id); const f = farkSatirlari(fark(temiz(once), temiz(dbOku(store))));
  console.log(`${ad}: ${ozet(r)} fark ${f.length}`); f.slice(0, 12).forEach(x => console.log("     ", x.slice(0, 260)));
}
const s1 = await sayilar(); console.log("sayılar önce", JSON.stringify(s0)); console.log("sayılar sonra", JSON.stringify(s1)); console.log("mutabakat", await k.mutabik("D"));
await bitir(k.server);
