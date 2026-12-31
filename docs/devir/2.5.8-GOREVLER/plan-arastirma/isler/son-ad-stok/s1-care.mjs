// bugünkü çare: Düzenle'de cari başka cariye alınıp geri alınır
import { kur, xmlAd, W } from "./ortak.mjs";
const o = await kur(); const { api, ok } = o; const LINES = [{ name: "Hizmet", qty: 1, unitPrice: 500, vatRate: 20 }];
const cari = async n => (await ok("cari", api.post(`${W}/accounts`, { name: n, type: "customer", partyKind: "person", taxNo: "11111111111", city: "Ankara", district: "Çankaya", address: "Sokak 1", force: true }))).id;
const a = await cari("Yanlış Ahmed Yılmaz"), b = await cari("Başka Kişi"); const f = await ok("f", api.post(`${W}/invoices`, { scenario: "service_sale", accountId: a, lines: LINES, payment: { rest: "open" }, force: true, eSend: "later" }));
const k = await ok("k", api.get(`${W}/accounts/${a}`)); await ok("ad", api.put(`${W}/accounts/${a}`, { ...(k.account || k), name: "Doğru Ahmet Yılmaz", firstName: "", familyName: "" }));
const du = async c => { const x = await ok("x", api.get(`${W}/invoices/${f.id}`)); const r = await api.post(`${W}/invoices/${f.id}/edit`, { scenario: x.scenario, accountId: c, issueDate: x.issueDate, lines: LINES, payment: { rest: "open" }, updatedAt: x.updatedAt, force: true, eSend: "later" }); return `${r.status} ${r.data.party?.name || JSON.stringify(r.data).slice(0, 200)}`; };
console.log("aynı caride Düzenle:", await du(a)); console.log("başka cariye:", await du(b)); console.log("geri:", await du(a)); const bak = async c => (await ok("c", api.get(`${W}/accounts/${c}`))).totals.balance; console.log("bakiye Ahmet", await bak(a), "Başka", await bak(b));
const s = await api.post(`${W}/invoices/${f.id}/send`, {}); console.log("gönder", s.status, xmlAd(o.edm.state.sent.at(-1)?.xml || ""));
const g = await api.post(`${W}/invoices/${f.id}/edit`, { scenario: "service_sale", accountId: a, lines: LINES, payment: { rest: "open" }, force: true }); console.log("gönderilmiş e-Arşiv'de Düzenle:", g.status, JSON.stringify(g.data).slice(0, 220));
await o.son(); process.exit(0);
