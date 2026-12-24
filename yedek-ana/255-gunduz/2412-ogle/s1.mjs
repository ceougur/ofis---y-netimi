// S-255-20 ve S-255-22 örnekleri (programda)
import path from "node:path"; import { pathToFileURL } from "node:url";
const A = process.env.AGAC; const al = f => import(pathToFileURL(path.join(A, f)).href);
const { boot, must } = await al("test/banka-210-ortak.mjs");
let gun = "2026-12-01"; const t0 = Date.now(); const now = () => new Date(Date.parse(`${gun}T09:00:00Z`) + (Date.now() - t0)); const side = await boot({ now }); const api = side.api; const W = "/api/workspace";
const ok = (ad, p) => must(ad, p);
const kart = async id => { const k = await ok("kart", api.get(`${W}/plans/${id}`)); return k.items.map(i => `${i.dueDate.split("-").reverse().join(".").slice(0, 5)} ${i.amount}${i.note ? ` (${i.note})` : ""} kalan ${i.remaining}`).join(" · "); };
// --- 20
const c = (await ok("cari", api.post(`${W}/accounts`, { name: "Deneme Yirmi", type: "customer" }))).id;
const govde = tutar => ({ kind: "sale", accountId: c, issueDate: "2026-12-01", pricesIncludeVat: false, lines: [{ name: "Halı", qty: 1, unitPrice: String(tutar), vatRate: 0 }], payment: { cash: [], cheques: [], endorse: [], rest: "installments", installments: { count: 3, firstDue: "2026-12-12", everyMonths: 1 } }, force: true });
const f = await ok("fatura", api.post(`${W}/invoices`, govde(900))); let d = await ok("oku", api.get(`${W}/invoices/${f.id}`)); const P = d.planId; console.log("20 kesildi        ", await kart(P));
let k = await ok("kart", api.get(`${W}/plans/${P}`)); await ok("taksit", api.put(`${W}/plans/${P}/items/${k.items[1].id}`, { dueDate: "2027-01-25", note: "söz verdi" })); console.log("20 ikinci elle    ", await kart(P));
const duzelt = async tutar => { d = await ok("oku", api.get(`${W}/invoices/${f.id}`)); const line = d.lines[0]; const r = await api.post(`${W}/invoices/${f.id}/edit`, { ...govde(tutar), lines: [{ ...line, unitPrice: String(tutar) }], updatedAt: d.updatedAt, expectedUpdatedAt: d.updatedAt }); console.log(`20 ${tutar} yapıldı `, r.status, r.status === 200 ? await kart((await ok("oku", api.get(`${W}/invoices/${f.id}`))).planId) : JSON.stringify(r.data).slice(0, 300)); };
await duzelt(250); await duzelt(900);
// --- 22
const m = (await ok("cari", api.post(`${W}/accounts`, { name: "Deneme Yirmi İki", type: "customer" }))).id;
const pl = await ok("kart aç", api.post(`${W}/plans`, { registeredOn: "2026-12-01", name: "Kart", accountId: m, total: 900, count: 3, firstDue: "2026-12-12", everyMonths: 1 })); const pid = pl.id; k = await ok("kart", api.get(`${W}/plans/${pid}`));
const al2 = async (no, tutar, tarih) => { const r = await api.post(`${W}/plans/${pid}/entries`, { kind: "in", amount: String(tutar), method: "cash", date: tarih, ...(no ? { itemId: k.items[no - 1].id } : {}), similarOk: true, cashForce: true }); if (r.status !== 200) console.log("  tahsilat", no, r.status, r.error || JSON.stringify(r.data).slice(0, 200)); };
await al2(1, 300, "2026-12-01"); await al2(3, 300, "2026-12-01"); console.log("22 1. ve 3. ödendi ", await kart(pid));
const g = await api.post(`${W}/plans/${pid}/entries`, { kind: "out", amount: "300", method: "cash", date: "2026-12-01", similarOk: true, cashForce: true }); console.log("22 300 geri ödendi", g.status, g.status === 200 ? await kart(pid) : JSON.stringify(g.data || g).slice(0, 300));
process.exit(0);
