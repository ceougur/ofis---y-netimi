// dk-p1f (c): Kartı Kapat görmüş kartta tahsilat düzeltme yolları. Kullanım: node b4-kapali.mjs <kök>
import path from "node:path";
import { pathToFileURL } from "node:url";
process.env.HUKUK_LICENSE_URL = "http://127.0.0.1:9";
const root = path.resolve(process.argv[2]);
const { startTestServer, loginAdmin } = await import(pathToFileURL(path.join(root, "test/helpers.mjs")).href);
const unwrap = r => ({ ...r, data: r.data && typeof r.data === "object" && "ok" in r.data ? (r.data.ok ? r.data.data : r.data) : r.data });
const server = await startTestServer({ now: { time: "2027-04-05T10:00:00+03:00", fixed: false } });
const raw = await loginAdmin(server);
const api = { get: async u => unwrap(await raw.get(u)), post: async (u, b) => unwrap(await raw.post(u, b)), put: async (u, b) => unwrap(await raw.put(u, b)), del: async u => unwrap(await raw.del(u)) };
const store = server.app.store;
const must = async (l, p) => { const r = await p; if (r.status !== 200) throw new Error(`${l}: ${r.status} ${JSON.stringify(r.data).slice(0, 300)}`); return r.data; };
const out = [];
const snap = async (planId, accId) => {
  const k = await must("kart", api.get(`/api/workspace/plans/${planId}`));
  const c = await must("cari", api.get(`/api/workspace/accounts/${accId}`));
  return { entries: store.all("SELECT amount, kind, note FROM plan_entries WHERE plan_id = ? ORDER BY rowid", planId).map(e => `${e.kind}:${e.amount}${e.note ? ":" + e.note : ""}`).join(" "), ownPaid: k.totals.ownPaid ?? k.totals.paid, paid: k.totals.paid, remaining: k.totals.remaining, balance: c.totals.balance, audit: store.get("SELECT COUNT(*) AS n FROM audit_events")?.n, trash: store.get("SELECT COUNT(*) AS n FROM trash")?.n };
};
try {
  const acc = await must("cari", api.post("/api/workspace/accounts", { name: "DK B4", type: "customer", registeredOn: "2026-09-01" }));
  const f = await must("fatura", api.post("/api/workspace/invoices", { kind: "sale", accountId: acc.id, issueDate: "2026-12-01", lines: [{ name: "H", qty: 3, unitPrice: 300, discountRate: 0, vatRate: 0 }], payment: { cash: [], cheques: [], endorse: [], rest: "installments", installments: { count: 3, firstDue: "2027-02-01" } }, force: true, cashForce: true }));
  const P = f.planId || f.plan?.id;
  await must("t1", api.post(`/api/workspace/plans/${P}/entries`, { kind: "in", amount: "300", method: "cash", date: "2026-12-10", cashForce: true }));
  await must("t2", api.post(`/api/workspace/plans/${P}/entries`, { kind: "in", amount: "200", method: "cash", date: "2026-12-12", cashForce: true }));
  const ids = store.all("SELECT id FROM plan_entries WHERE plan_id = ? AND kind = 'in' ORDER BY rowid", P).map(r => r.id);
  await must("Kartı Kapat", api.put(`/api/workspace/plans/${P}`, { status: "closed", closeRemaining: 400 }));
  out.push(["kapalı", await snap(P, acc.id)]);
  const step = async (label, p) => { const r = await p; out.push([label, r.status, r.data?.code || "", String(r.data?.error || "").slice(0, 220), await snap(P, acc.id)]); };
  await step("büyüt 300→500", api.put(`/api/workspace/plans/${P}/entries/${ids[0]}`, { amount: "500", cashForce: true }));
  await step("büyüt 300→500 avans", api.put(`/api/workspace/plans/${P}/entries/${ids[0]}`, { amount: "500", overpay: true, cashForce: true }));
  await step("büyüt 300→300,01", api.put(`/api/workspace/plans/${P}/entries/${ids[0]}`, { amount: "300,01", cashForce: true }));
  await step("aynı tutar, not değişir", api.put(`/api/workspace/plans/${P}/entries/${ids[0]}`, { amount: "300", note: "not", cashForce: true }));
  await step("aynı tutar, tarih değişir", api.put(`/api/workspace/plans/${P}/entries/${ids[0]}`, { amount: "300", date: "2026-12-11", cashForce: true }));
  await step("küçült 300→250", api.put(`/api/workspace/plans/${P}/entries/${ids[0]}`, { amount: "250", cashForce: true }));
  await step("büyüt 250→300 (geri)", api.put(`/api/workspace/plans/${P}/entries/${ids[0]}`, { amount: "300", cashForce: true }));
  await step("sil t2", api.del(`/api/workspace/plans/${P}/entries/${ids[1]}?cashForce=1`));
  const deleted = await api.get(`/api/workspace/plans/${P}`);
  await step("yeni tahsilat", api.post(`/api/workspace/plans/${P}/entries`, { kind: "in", amount: "100", method: "cash", date: "2027-04-05", cashForce: true }));
  const tr = (await must("silinenler", api.get("/api/admin/trash"))); const item = (tr.items || tr).find?.(x => String(x.id).includes(ids[1]));
  await step("geri yükle t2", api.post("/api/admin/trash/restore", { id: item?.id }));
  await step("Yeniden Aç", api.put(`/api/workspace/plans/${P}`, { status: "active" }));
  await step("büyüt 250→500 (açık)", api.put(`/api/workspace/plans/${P}/entries/${ids[0]}`, { amount: "500", cashForce: true }));
  await step("büyüt →900 (açık, kalanı aşar)", api.put(`/api/workspace/plans/${P}/entries/${ids[0]}`, { amount: "900", cashForce: true }));
} catch (e) { out.push(["HATA", String(e.stack || e)]); }
await server.close();
for (const row of out) console.log(JSON.stringify(row));
