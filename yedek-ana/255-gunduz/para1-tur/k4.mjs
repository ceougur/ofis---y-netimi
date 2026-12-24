import path from "node:path"; import { pathToFileURL } from "node:url"; import { DatabaseSync } from "node:sqlite";
const A = process.env.AGAC; const al = f => import(pathToFileURL(path.join(A, f)).href);
const ik = await al("test/fixtures/ikiz-255-ortak.mjs"); const H = await al("server/lib/devir/history.mjs");
const { iade, tahsilat, taksitliFatura, kos, devret } = ik;
await kos({ devirli: true, hucreler: { D1: { adim: [taksitliFatura("17.11", 600, 3, "10.01"), tahsilat("18.12", 600), iade("17.03", 0, 50)] } }, raporlu: false, okumalar: ["2027-03-20"], sonra: async ({ p, O, side, dosya, company, s }) => {
  s.gun("2028-01-05"); await devret(side.api, company, "2027-12-31"); s.gun("2028-01-20");
  const db = new DatabaseSync(dosya, { readOnly: true }); const store = { inTransaction: false, all: (q, ...a) => db.prepare(q).all(...a), get: (q, ...a) => db.prepare(q).get(...a) };
  const h = H.readHistory(store, O.D1.C); console.log(JSON.stringify(h.invoices.map(x => ({ id: x.id.slice(-6), kind: x.kind, o: x.originalId.slice(-20), plan: x.planId.slice(-6), st: x.status })), null, 1)); console.log(h.lines.map(l => [l.id.slice(-8), l.origin, l.kind, l.date, l.debit, l.credit, (l.sourceId || "").slice(-6), l.planId?.slice(-6)].join(" ")).join("\n"));
  db.close(); return null; } });
process.exit(0);
