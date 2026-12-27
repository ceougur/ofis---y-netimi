// (c) alıştan iade ve (d) taksitli satış hücreleri; KOK=<kod kökü>
import path from "node:path";
const { bootGO, ACC, must } = await import(path.join(process.env.KOK, "test/gider-odemesi-255-ortak.mjs"));
const go = await bootGO(); let n = 0; const bos = { cash: [], cheques: [], endorse: [] };
const inv = b => must(b.kind, go.api.post("/api/workspace/invoices", { force: true, cashForce: true, payment: { ...bos, rest: "open" }, ...b }));
const G = d => `2026-10-${String(d).padStart(2, "0")}`; const sat = q => [{ name: "Hizmet", qty: q, unitPrice: 1000, discountRate: 0, vatRate: 0 }];
const bel = async (kind, C, d, q, pay) => { const { id } = await inv({ kind, accountId: C, issueDate: G(d), ...(kind === "purchase" ? { number: `C${++n}` } : {}), lines: sat(q), ...(pay ? { payment: { ...bos, ...pay } } : {}) }); const f = await must("f", go.api.get(`/api/workspace/invoices/${id}`)); return { id, line: (f.invoice || f).lines[0].id, plan: (f.invoice || f).planId }; };
const iade = (kind, C, f, d, q) => inv({ kind, accountId: C, originalId: f.id, issueDate: G(d), lines: [{ originLineId: f.line, qty: q }] });
const bit = async (ad, C, T, d, bek) => { const o = await must("ölçü", go.api.get(`${ACC}/${C}/open-payable?date=${G(d)}`)); const y = await go.gider(C, T, G(d)); console.log(ad, "| açık", o.open, "alınan", o.received, "| gider", y.expenseWritten?.amount ?? 0, "bakiye", await go.bakiye(C), "| beklenen", bek); };
let C = await go.cari("c1"); let f = await bel("purchase", C, 2, 10); await iade("purchase_return", C, f, 5, 10); await go.yaz(C, { kind: "in", amount: 50000, date: G(10) }); await bit("(c)", C, 20000, 20, "20000 / -50000");
C = await go.cari("c2"); f = await bel("purchase", C, 2, 10); await go.odeme(C, 10000, G(3)); await iade("purchase_return", C, f, 5, 10); await go.yaz(C, { kind: "in", amount: 50000, date: G(10) }); await bit("(c) ödenmiş alış", C, 20000, 20, "20000 / -40000");
const tak = { rest: "installments", installments: { count: 5, firstDue: "2026-12-01", everyMonths: 1 } };
C = await go.cari("d1"); const C2 = await go.cari("d2"); f = await bel("sale", C, 6, 10, tak); const f2 = await bel("sale", C2, 6, 10, tak); await go.yaz(C, { kind: "in", amount: 4000, date: G(7) }); await iade("sale_return", C, f, 8, 10); await bit("(d) cariden", C, 12000, 20, "8000 / 0");
C = C2; f = f2; await must("karttan", go.api.post(`/api/workspace/plans/${f.plan}/entries`, { kind: "in", amount: "4000", method: "cash", date: G(7), similarOk: true, cashForce: true })); await iade("sale_return", C, f, 8, 10); await bit("(d) karttan", C, 12000, 20, "8000 / 0");
C = await go.cari("e1"); f = await bel("sale", C, 8, 10, tak); await iade("sale_return", C, f, 9, 10); await bit("(e) taksitli, para alinmamis, tam iade", C, 12000, 20, "12000 / 0");
await go.mutabakat("cd"); process.exit(0);
