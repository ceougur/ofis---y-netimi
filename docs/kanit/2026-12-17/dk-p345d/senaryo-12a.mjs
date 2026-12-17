// dk-p345d senaryo-12a — 2.5.2'nin GERÇEK koduyla (git worktree v2.5.2) devredilmiş dosya üretir: eksiz şüpheli satırı. Çıktı: devirli veri klasörünün yolu + cari kimlikleri.
//   ROOT=<v2.5.2 kopyası> TZ=<tz> TMPDIR=... HUKUK_LICENSE_URL=http://127.0.0.1:9 node senaryo-12a.mjs > ids.json
import path from "node:path";
import { pathToFileURL } from "node:url";
const ROOT = process.env.ROOT;
const imp = rel => import(pathToFileURL(path.join(ROOT, rel)).href);
await imp("test/fixtures/surec-saati-sabah.mjs");
const { boot, must } = await imp("test/banka-210-ortak.mjs");
const { K, NOW } = await imp("test/fixtures/devir-d4b1-ortak.mjs");
const { devirliKur } = await imp("test/fixtures/devir-d4a-yeni-yil.mjs");
const open = { cash: [], cheques: [], endorse: [], rest: "open" };
const cari = async (api, name) => (await must(name, api.post("/api/workspace/accounts", { name, type: "customer", registeredOn: "2026-01-01" }))).id;
const kart = async (api, label, accountId, registeredOn, total, items) => {
  const r = await must(label, api.post("/api/workspace/plans", { accountId, name: label, total: String(total), mode: "manual", registeredOn }));
  const id = r.id || r.plan?.id;
  for (const [dueDate, amount] of items) await must(`${label} taksit`, api.post(`/api/workspace/plans/${id}/items`, { dueDate, amount: String(amount) }));
  return id;
};
const src = await boot({ now: NOW });
const api = src.api;
await must("kasa", api.post("/api/workspace/cash/opening", { amount: "20000", date: "2026-01-01" }));
const ids = { E1: await cari(api, "E1 Kart Supheli"), E2: await cari(api, "E2 Kart Fatura"), E3: await cari(api, "E3 Bagli Iade") };
ids.E1kart = await kart(api, "E1 kart", ids.E1, "2026-10-01", 2000, [["2026-11-20", 1000], ["2027-01-20", 1000]]);
ids.E2kart = await kart(api, "E2 kart", ids.E2, "2026-09-01", 2000, [["2026-11-20", 1000], ["2027-01-20", 1000]]);
ids.E3kart = await kart(api, "E3 kart", ids.E3, "2026-10-01", 2000, [["2026-11-20", 1000], ["2027-01-20", 1000]]);
await must("E2 satış", api.post("/api/workspace/invoices", { payment: { ...open, dueDate: "2026-11-20" }, force: true, cashForce: true, kind: "sale", accountId: ids.E2, issueDate: "2026-10-01", lines: [{ name: "Hizmet", qty: 1, unitPrice: 1000, discountRate: 0, vatRate: 0 }] }));
for (const [k, t] of [["E1", 1000], ["E2", 1500], ["E3", 1000]]) await must(`${k} şüpheli`, api.post(`/api/workspace/accounts/${ids[k]}/doubtful`, { amount: String(t), date: "2026-12-10", reason: "lawsuit", note: "Dava" }));
const devirli = await devirliKur(src, { K, now: NOW });
const satir = devirli.store.all("SELECT account_id, id, amount, due_date FROM account_entries WHERE id LIKE 'devir-%-supheli-%' ORDER BY id").map(r => [Object.entries(ids).find(([, v]) => v === r.account_id)?.[0], r.id.replace(/supheli-[^:]+/, "supheli-*"), r.amount, r.due_date]);
const { dataDir, backupDir } = devirli.server;
await devirli.server.app.close();
await src.server.app.close().catch(() => {});
console.log(JSON.stringify({ root: ROOT, dataDir, backupDir, ids, satir }, null, 1));
process.exit(0);
