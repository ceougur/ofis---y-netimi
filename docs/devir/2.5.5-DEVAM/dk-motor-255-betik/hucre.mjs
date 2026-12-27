import "./fixtures/surec-saati-sabah.mjs";
import { loginAdmin, startTestServer } from "./helpers.mjs";
import { addDays, coverCuts, coverSettled, motorNow } from "./mutabakat/motor.mjs";
const s = await startTestServer({ bankPickLegacy: true, now: motorNow() });
const api = await loginAdmin(s);
const ok = async (ad, p) => { const r = await p; if (r.status !== 200) throw new Error(ad + " " + r.status + JSON.stringify(r.data).slice(0, 300)); return r.data.data ?? r.data; };
const gun = k => addDays(new Date(motorNow()).toISOString().slice(0, 10), -k);
const W = "/api/workspace";
let n = 0;
const item = (await ok("ürün", api.post(W + "/stock", { name: "Ürün", unit: "Adet", salePrice: "10" }))).id;
await ok("stok", api.post(`${W}/stock/${item}/moves`, { kind: "in", qty: "100000", unitPrice: "1", pay: "none", date: gun(100) }));
const cari = async () => (await ok("cari", api.post(W + "/accounts", { name: `Müşteri ${++n}`, type: "customer", registeredOn: gun(100) }))).id;
const satis = (c, tl, k, t) => ok("satış", api.post(`${W}/stock/${item}/moves`, { kind: "out", qty: String(tl / 10), unitPrice: "10", pay: "account", accountId: c, date: gun(k), force: true, ...(t ? { installments: t } : {}) }));
const satir = (c, kind, tl, k) => ok(kind, api.post(`${W}/accounts/${c}/entries`, { kind, amount: String(tl), method: "cash", date: gun(k) }));
const iade = (c, tl, k) => ok("iade", api.post(`${W}/stock/${item}/moves`, { kind: "in", reason: "return", qty: String(tl / 10), unitPrice: "10", pay: "account", accountId: c, date: gun(k) }));
const oku = async c => { const d = await ok("kart", api.get(`${W}/accounts/${c}`)); return { bakiye: d.totals.balance, kart: d.plans.map(p => ({ id: p.id, t: p.totals.total, p: p.totals.paid, k: p.totals.remaining, own: p.totals.ownPaid, s: p.status, c: p.createdAt })).sort((a, b) => a.t < b.t ? 1 : -1) }; };
const yaz = (ad, x) => console.log(ad, JSON.stringify(x));
const kisa = o => ({ bakiye: o.bakiye, kart: o.kart.map(k => `${k.t}/${k.p}/${k.s}`) });
let onceki = { 128: 0, 129: 0, 644: 0, 654: 0 };
const mizan = async () => { const l = await ok("ledger", api.get(W + "/ledger")); const g = Object.fromEntries([128, 129, 644, 654].map(k => [k, Number(l.trial.accounts.find(a => a.code === String(k))?.balance || 0)])); const f = Object.fromEntries(Object.keys(g).map(k => [k, Math.round((g[k] - onceki[k]) * 100) / 100])); return { g, f, denk: l.trial.balanced }; };
for (const [ad, tah] of [["H1", 800], ["H2", 2000]]) {
  try {
  const c = await cari(); await satis(c, 3000, 50);
  const al = async t => (await ok("al", api.post(`${W}/accounts/${c}/doubtful`, { amount: String(t), date: gun(40), reason: "other" }))).record.id;
  const A = await al(1000), B = await al(2000);
  const kars = () => ok("karşılık", api.post(`${W}/accounts/${c}/doubtful/${B}/provision`, { amount: "1900", date: gun(35) }));
  // H2: 1.900 ancak tahsilattan önce girilebilir (kalan 1.000'i aşar) → tahsilat geriye tarihli yazılır.
  if (tah === 2000) { await kars(); await satir(c, "in", tah, 36); } else { await satir(c, "in", tah, 36); await kars(); }
  yaz(ad + " önce", (await mizan()).f);
  const r = await api.request?.("DELETE", `${W}/accounts/${c}/doubtful/${A}`) ?? await (api.delete || api.del)(`${W}/accounts/${c}/doubtful/${A}`);
  const m = await mizan(); yaz(ad + " sonra " + r.status, [m.f, m.denk]);
  onceki = m.g;
  } catch (e) { yaz(ad + " HATA", e.message); onceki = (await mizan()).g; }
}
{ const c = await cari(); await satis(c, 640, 80); await satis(c, 1360, 78, { count: 2, firstDue: gun(60) }); await satis(c, 240, 73, { count: 4, firstDue: gun(68) }); await satir(c, "in", "911.70", 65); yaz("H3 önce", kisa(await oku(c))); await iade(c, 400, 61); yaz("H3 sonra", kisa(await oku(c))); }
{ const c = await cari(); await satis(c, 1000, 80, { count: 2, firstDue: gun(60) }); await satir(c, "in", 400, 65); await iade(c, 300, 61); yaz("H4", kisa(await oku(c))); }
// M3: iki açık kart, fatura iptali
const fatura = async (c, tl, k) => (await ok("fatura", api.post(W + "/invoices", { kind: "sale", accountId: c, issueDate: gun(k), lines: [{ itemId: item, name: "", qty: tl / 10, unitPrice: 10, discountRate: 0, vatRate: 0, withholdingCode: "" }], payment: { cash: [], cheques: [], endorse: [], rest: "open" }, force: true })));
for (const [ad, alacak, tahsilat] of [["M3a", 400, 0], ["M3b", 400, 300], ["M3c", 900, 0]]) {
  const c = await cari();
  await satis(c, 1000, 80, { count: 2, firstDue: gun(60) }); await satis(c, 500, 78, { count: 2, firstDue: gun(55) });
  const f = await fatura(c, 1000, 70);
  await satir(c, "credit", alacak, 65); if (tahsilat) await satir(c, "in", tahsilat, 64);
  const once = await oku(c);
  await ok("iptal", api.post(`${W}/invoices/${f.id || f.invoice?.id}/cancel`, { reason: "x", force: true, cashForce: true }));
  const son = await oku(c);
  const sirali = [...once.kart].sort((a, b) => a.c < b.c ? -1 : 1);
  const cards = sirali.map((k, i) => [k.id, { total: Math.round(k.t * 100), paid: Math.round((k.own || 0) * 100), order: i }]);
  const shown = new Map(son.kart.map(k => [k.id, Math.round(k.p * 100)]));
  const cuts = coverCuts(cards, shown, Math.round(son.bakiye * 100));
  const rows = [...cuts].map(([p, cut]) => { const id = cards.find(x => x[1] === p)[0]; return { cut, back: Math.round(son.kart.find(k => k.id === id).t * 100) - (p.total - cut) }; });
  yaz(ad, { once: kisa(once), son: kisa(son), rows, birebir: rows.every(r => !r.back), kabul: coverSettled(rows) });
}
await s.close(); process.exit(0);
