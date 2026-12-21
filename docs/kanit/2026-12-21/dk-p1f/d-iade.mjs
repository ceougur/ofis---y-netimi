// dk-p1f (d): kilitsiz kendi kartlı iade — iade belgesi açığı, fatura açığı, kart, bakiye. Kullanım: node d-iade.mjs <kök>
import path from "node:path";
import { pathToFileURL } from "node:url";
process.env.HUKUK_LICENSE_URL = "http://127.0.0.1:9";
const root = path.resolve(process.argv[2]);
const { startTestServer, loginAdmin } = await import(pathToFileURL(path.join(root, "test/helpers.mjs")).href);
const unwrap = r => ({ ...r, data: r.data && typeof r.data === "object" && "ok" in r.data ? (r.data.ok ? r.data.data : r.data) : r.data });
const server = await startTestServer({ now: { time: "2027-04-05T10:00:00+03:00", fixed: false } });
const raw = await loginAdmin(server);
const api = { get: async u => unwrap(await raw.get(u)), post: async (u, b) => unwrap(await raw.post(u, b)), put: async (u, b) => unwrap(await raw.put(u, b)) };
const must = async (l, p) => { const r = await p; if (r.status !== 200) throw new Error(`${l}: ${r.status} ${JSON.stringify(r.data).slice(0, 300)}`); return r.data; };
const pay = { cash: [], cheques: [], endorse: [], rest: "open" };
const out = {};
async function hucre(name, { tahsil, diger = 0, qty, day }) {
  const acc = await must("cari", api.post("/api/workspace/accounts", { name, type: "customer", registeredOn: "2026-09-01" }));
  if (diger) await must("D", api.post("/api/workspace/invoices", { kind: "sale", accountId: acc.id, issueDate: day, lines: [{ name: "D", qty: 1, unitPrice: diger, discountRate: 0, vatRate: 0 }], payment: pay, force: true, cashForce: true }));
  const f = await must("F", api.post("/api/workspace/invoices", { kind: "sale", accountId: acc.id, issueDate: day, lines: [{ name: "H", qty: 3, unitPrice: 300, discountRate: 0, vatRate: 0 }], payment: { ...pay, rest: "installments", installments: { count: 3, firstDue: "2027-02-01" } }, force: true, cashForce: true }));
  const P = f.planId || f.plan?.id;
  if (tahsil) await must("kart t", api.post(`/api/workspace/plans/${P}/entries`, { kind: "in", amount: String(tahsil), method: "cash", date: day, cashForce: true, overpay: true }));
  const r = await must("iade", api.post("/api/workspace/invoices", { kind: "sale_return", accountId: acc.id, originalId: f.id, issueDate: day, lines: [{ originLineId: f.lines[0].id, qty }], payment: {}, force: true, cashForce: true }));
  const inv = await must("f", api.get(`/api/workspace/invoices/${f.id}`)); const ret = await must("r", api.get(`/api/workspace/invoices/${r.id}`));
  const k = await must("kart", api.get(`/api/workspace/plans/${P}`)); const c = await must("cari", api.get(`/api/workspace/accounts/${acc.id}`));
  const list = await must("liste", api.get("/api/workspace/invoices?limit=200"));
  const row = (list.items || list.rows || list).find?.(x => x.id === r.id);
  out[name] = { iadeAcik: ret.open, iadeListeAcik: row?.open, faturaAcik: "ownOpen" in inv ? inv.ownOpen : inv.open, kart: [k.totals.total ?? k.total, k.totals.paid, k.totals.remaining], bakiye: c.totals.balance };
}
try {
  await hucre("DK d82 (900 tahsil, 1 adet iade)", { tahsil: 900, qty: 1, day: "2027-01-05" });
  await hucre("DK k40 (1000 tahsil fazla, 1 adet)", { tahsil: 1000, qty: 1, day: "2027-01-06" });
  await hucre("DK KS41-3 (300 tahsil, D 1000, tam iade)", { tahsil: 300, diger: 1000, qty: 3, day: "2027-01-07" });
} catch (e) { out.HATA = String(e.stack || e).slice(0, 500); }
await server.close();
console.log(JSON.stringify(out, null, 1));
