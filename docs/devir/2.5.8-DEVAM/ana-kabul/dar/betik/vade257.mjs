// Vadesi boş gönderilen fatura ve borç: ertesi gün ne görünür? (API; 2.5.7 kodu)
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
const A = process.env.AGAC;
const { createClock } = await import(`${A}/server/lib/clock.mjs`);
const { apiOf } = await import(`${A}/test/banka-210-ortak.mjs`);
const { loginAdmin, startTestServer } = await import(`${A}/test/helpers.mjs`);
const root = mkdtempSync(path.join(tmpdir(), "vade-"));
const clock = createClock({ time: "2026-11-05T12:00:00+03:00", fixed: true });
const server = await startTestServer({ dataDir: path.join(root, "d"), backupDir: path.join(root, "b"), now: clock, remoteNow: clock, env: { HUKUK_LICENSE_URL: "http://127.0.0.1:9" } });
const api = apiOf(await loginAdmin(server));
const W = "/api/workspace";
const al = async (ad, p) => { const r = await p; if (r.status !== 200) throw new Error(`${ad} ${r.status} ${JSON.stringify(r.data).slice(0, 300)}`); return r.data; };
const kur = async (ad, dueDate) => {
  const { id } = await al("cari", api.post(`${W}/accounts`, { name: ad, type: "customer", registeredOn: "2026-09-01" }));
  const f = await al("fatura", api.post(`${W}/invoices`, { kind: "sale", accountId: id, issueDate: "2026-11-05", lines: [{ name: "Montaj", qty: 1, unitPrice: 100, vatRate: 20 }], payment: { rest: "open", dueDate }, issue: true }));
  return { id, f };
};
const bos = await kur("Vadesi Boş Giden", "");
const dogru = await kur("Vadesi 30 Kasım", "2026-11-30");
const borc = (await al("cari", api.post(`${W}/accounts`, { name: "Elle Borç", type: "customer", registeredOn: "2026-09-01" }))).id;
await al("borç", api.post(`${W}/accounts/${borc}/entries`, { kind: "debt", amount: "250", date: "2026-11-05", note: "", dueDate: "" }));
for (const gun of ["2026-11-05", "2026-11-06", "2026-11-20"]) {
  clock.set(`${gun}T12:00:00+03:00`);
  const bak = async id => { const k = await al("kart", api.get(`${W}/accounts/${id}`)); return JSON.stringify(Object.fromEntries(Object.entries(k.totals).filter(([key]) => /balance|due|late/i.test(key)))); };
  console.log(gun, "| boş vade:", await bak(bos.id), "| 30.11:", await bak(dogru.id), "| elle borç:", await bak(borc));
  const v = await al("vade", api.get(`${W}/dues`)).catch(e => String(e.message));
  console.log("   Vade Takip:", JSON.stringify((v.items || v.rows || []).map(r => [r.accountName || r.name || r.title, r.date || r.dueDate, r.amount || r.open, r.status || r.state])).slice(0, 500) || Object.keys(v));
}
console.log(JSON.stringify(server.app.store.all("SELECT number, issue_date, due_date FROM invoices")), JSON.stringify(server.app.store.all("SELECT kind, amount, due_date FROM account_entries WHERE account_id = ?", borc)));
await server.close();
process.exit(0);
