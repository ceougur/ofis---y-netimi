// satırların kökeni: tahsilat / çek
import path from "node:path"; import { pathToFileURL } from "node:url";
const A = process.env.AGAC; const al = f => import(pathToFileURL(path.join(A, f)).href);
const { boot, must } = await al("test/banka-210-ortak.mjs"); const { createAccountLines } = await al("server/lib/account-lines.mjs"); const { createObligationInput } = await al("server/lib/obligation-input.mjs");
const side = await boot({ now: () => new Date("2026-11-05T09:00:00Z") }); const api = side.api; const W = "/api/workspace";
const c = (await must("cari", api.post(`${W}/accounts`, { name: "X", type: "customer" }))).id; const f = (await must("fatura", api.post(`${W}/invoices`, { kind: "sale", accountId: c, issueDate: "2026-11-01", lines: [{ name: "a", qty: 1, unitPrice: 500, vatRate: 0 }], payment: { rest: "open" } }))).id;
await must("t", api.post(`${W}/accounts/${c}/entries`, { kind: "in", amount: "100", method: "cash", date: "2026-11-02", invoiceId: f })); await must("çek", api.post(`${W}/cheques`, { direction: "in", instrument: "cheque", amount: "150", issueDate: "2026-11-03", dueDate: "2026-12-20", accountId: c, serialNo: "A1", invoiceId: f }));
const i = createObligationInput({ store: side.store }); for (const l of i.ledgerLines({ ids: [c], plans: createAccountLines({ store: side.store }).ledgerPlansOf([c]) }).get(c)) console.log(JSON.stringify(l).slice(0, 420)); process.exit(0);
