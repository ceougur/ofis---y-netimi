// dk-p1f (f): Cari Listesi + WhatsApp alıcı listesi + cari ayrıntısı — tutulan paylı kart hücreleri; sürümler arası karşılaştırma için kimliksiz döküm. Kullanım: node f-liste.mjs <kök>
import path from "node:path";
import { pathToFileURL } from "node:url";
process.env.HUKUK_LICENSE_URL = "http://127.0.0.1:9";
const root = path.resolve(process.argv[2]);
const { startTestServer, loginAdmin } = await import(pathToFileURL(path.join(root, "test/helpers.mjs")).href);
const unwrap = r => ({ ...r, data: r.data && typeof r.data === "object" && "ok" in r.data ? (r.data.ok ? r.data.data : r.data) : r.data });
const server = await startTestServer({ now: { time: "2027-02-15T10:00:00+03:00", fixed: false } });
const raw = await loginAdmin(server);
const api = { get: async u => unwrap(await raw.get(u)), post: async (u, b) => unwrap(await raw.post(u, b)), put: async (u, b) => unwrap(await raw.put(u, b)), del: async u => unwrap(await raw.del(u)) };
const must = async (l, p) => { const r = await p; if (r.status !== 200) throw new Error(`${l}: ${r.status} ${JSON.stringify(r.data).slice(0, 300)}`); return r.data; };
const pay = { cash: [], cheques: [], endorse: [], rest: "open" };
const bekle = () => new Promise(r => setTimeout(r, 15));
const lock = async d => { await bekle(); await must("kilit", api.put("/api/admin/period-lock", { lockedUntil: d, force: true })); await bekle(); };
const C = {};
const cari = async n => (C[n] = (await must("cari", api.post("/api/workspace/accounts", { name: n, phone: "0533 222 00 0" + Object.keys(C).length % 10, type: "customer", registeredOn: "2026-10-01" }))).id);
const tak = async (n, d = "2026-12-01", qty = 3) => { const f = await must("F", api.post("/api/workspace/invoices", { kind: "sale", accountId: C[n], issueDate: d, lines: [{ name: "H", qty, unitPrice: 300, discountRate: 0, vatRate: 0 }], payment: { ...pay, rest: "installments", installments: { count: 3, firstDue: "2027-02-01" } }, force: true, cashForce: true })); return { F: f.id, P: f.planId || f.plan?.id, L: f.lines[0].id }; };
const acik = async (n, d = "2026-12-01") => { const f = await must("F", api.post("/api/workspace/invoices", { kind: "sale", accountId: C[n], issueDate: d, lines: [{ name: "H", qty: 3, unitPrice: 300, discountRate: 0, vatRate: 0 }], payment: pay, force: true, cashForce: true })); return { F: f.id, L: f.lines[0].id }; };
const iade = async (n, x, d, qty = 1) => (await must("iade", api.post("/api/workspace/invoices", { kind: "sale_return", accountId: C[n], originalId: x.F, issueDate: d, lines: [{ originLineId: x.L, qty }], payment: {}, force: true, cashForce: true }))).id;
const out = {};
try {
  const names = ["A kilitli iade", "B kilitsiz iade", "C iade iptal", "D iadesiz", "E açık hesap iade", "F iki iade", "G kart tahsilatı + kilitli iade", "H bağsız + kilitli iade", "I kapsayan kart + kilitli iade", "J iki iade biri iptal", "K kilit kalktı"];
  for (const n of names) await cari(n);
  const x = {};
  for (const n of names) x[n] = n.startsWith("E") || n.startsWith("I") ? await acik(n) : await tak(n);
  const kap = await must("kapsayan", api.post("/api/workspace/plans", { name: "I Kart", registeredOn: "2026-12-02", total: "900", accountId: C["I kapsayan kart + kilitli iade"], mode: "auto", count: "3", firstDue: "2027-02-01", coversBalance: true }));
  await must("kart t", api.post(`/api/workspace/plans/${x["G kart tahsilatı + kilitli iade"].P}/entries`, { kind: "in", amount: "300", method: "cash", date: "2026-12-10", cashForce: true }));
  await must("bağsız", api.post(`/api/workspace/accounts/${C["H bağsız + kilitli iade"]}/entries`, { kind: "in", amount: "300", date: "2026-12-10", method: "cash", cashForce: true, similarOk: true }));
  await iade("B kilitsiz iade", x["B kilitsiz iade"], "2026-12-20");
  await lock("2026-12-31");
  for (const n of ["A kilitli iade", "C iade iptal", "E açık hesap iade", "F iki iade", "G kart tahsilatı + kilitli iade", "H bağsız + kilitli iade", "I kapsayan kart + kilitli iade", "J iki iade biri iptal", "K kilit kalktı"]) await iade(n, x[n], "2027-01-10");
  await iade("F iki iade", x["F iki iade"], "2027-01-11");
  const j2 = await iade("J iki iade biri iptal", x["J iki iade biri iptal"], "2027-01-12");
  const cIade = server.app.store.get("SELECT id FROM invoices WHERE kind = 'sale_return' AND original_id = ?", x["C iade iptal"].F).id;
  await must("iptal", api.post(`/api/workspace/invoices/${cIade}/cancel`, { reason: "x" }));
  const jIade = server.app.store.get("SELECT id FROM invoices WHERE kind = 'sale_return' AND original_id = ? ORDER BY rowid LIMIT 1", x["J iki iade biri iptal"].F).id;
  await must("iptal", api.post(`/api/workspace/invoices/${jIade}/cancel`, { reason: "x" }));
  // K: kilidi kaldırıp yeniden koy (aynı gün)
  await lock(""); await lock("2026-12-31");
  const strip = v => JSON.parse(JSON.stringify(v, (k, val) => (/^(id|accountId|planId|refNo|createdAt|updatedAt|at|lastSend|number|invoiceId|entryId|seq|no)$/.test(k) ? undefined : val)));
  for (const sort of ["", "&sort=balance"]) {
    const l = await must("liste", api.get(`/api/workspace/accounts?limit=500${sort}`));
    const rows = l.items || l.rows || l.accounts || l;
    out[`liste${sort}`] = Object.fromEntries((Array.isArray(rows) ? rows : []).map(r => [r.name, strip(r)]));
  }
  for (const kind of ["statement", "reminder", "message"]) {
    const t = await must("targets", api.post("/api/workspace/whatsapp/targets", { ids: Object.values(C), kind, preset: "thisYear" }));
    out[`wa-${kind}`] = Object.fromEntries(t.recipients.map(r => [r.name, strip(r)]));
  }
  for (const [n, id] of Object.entries(C)) { const d = await must("cari", api.get(`/api/workspace/accounts/${id}`)); out[`cari ${n}`] = strip({ totals: d.totals, plans: d.plans }); }
} catch (e) { out.HATA = String(e.stack || e).slice(0, 600); }
await server.close();
console.log(JSON.stringify(out, null, 1));
