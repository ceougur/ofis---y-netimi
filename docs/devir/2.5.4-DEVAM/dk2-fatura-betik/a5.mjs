import { kur, bolum, bitir, ozet, must, W } from "./ortak.mjs";
const k = await kur(); const { api, store } = k; const mal = await k.urun("Mal", "10", 1000);
const yeni = await must("cari", api.post(`${W}/accounts`, { name: "Yeni Müşteri", type: "customer" }));
const d = await k.satis("2026-10-05", [{ itemId: mal.id, qty: 1, unitPrice: 1000, vatRate: 0 }], { cheques: [{ instrument: "cheque", amount: 400, dueDate: "2026-12-15", serialNo: "A5", bank: "X", drawer: "" }] });
const g = k.govde(await k.oku(d.id)); console.log(JSON.stringify(g.payment.cheques));
console.log(ozet(await api.post(`${W}/invoices/${d.id}/edit`, { ...g, accountId: yeni.id })), k.kisa(d.id), store.get("SELECT party_json p, account_id=? y FROM invoices WHERE id=?", yeni.id, d.id));
await bitir(k.server);
