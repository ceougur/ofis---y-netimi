// Y1 vakası: 2026 yılı aralığının notları (yalnız okuma). ROOT=<kod> node y1-not.mjs
import path from "node:path";
import { pathToFileURL } from "node:url";
const ROOT = process.env.ROOT;
const { boot, must } = await import(pathToFileURL(path.join(ROOT, "test/banka-210-ortak.mjs")).href);
const ctx = await boot({ now: "2027-02-03T12:00:00+03:00", maxCompanies: 2 });
const api = ctx.api;
const c = (await must("m", api.post("/api/workspace/accounts", { name: "Y Müşteri", type: "customer", registeredOn: "2025-01-01" }))).id;
const s = (await must("t", api.post("/api/workspace/accounts", { name: "Y Tedarikçi", type: "supplier", registeredOn: "2025-01-01" }))).id;
const sell = (d, n) => must("s", api.post("/api/workspace/invoices", { scenario: "service_sale", accountId: c, issueDate: d, lines: [{ name: "D", qty: 1, unitPrice: n, vatRate: 20 }], payment: { rest: "open" } }));
await sell("2026-10-05", 5000);
const eb = (await must("a", api.post("/api/workspace/invoices", { kind: "purchase", scenario: "expense_purchase", accountId: s, issueDate: "2026-10-10", number: "Y-1", lines: [{ name: "K", qty: 1, unitPrice: 2500, vatRate: 20, expenseCode: "office" }], payment: { rest: "open" } }))).id;
await sell("2026-11-05", 2000);
await sell("2027-01-05", 1000);
for (const m of ["2026-10", "2026-11", "2027-01"]) await api.post("/api/workspace/tax/vat-offset", { month: m });
await must("iptal", api.post(`/api/workspace/invoices/${eb}/cancel`, { reason: "Hatalı fatura", force: true }));
for (const q of ["from=2026-01-01&to=2026-12-31", "preset=thisYear"]) {
  const r = await must("rapor", api.get(`/api/workspace/report-center/kdv-ozeti?${q}`));
  console.log(q, JSON.stringify(r.summary.filter(([k]) => !/^(Hesaplanan|İndirilecek KDV \(191\)|Alıcı)/.test(k))));
}
await ctx.server.close();
