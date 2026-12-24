import path from "node:path";
const KOK = process.env.KOK; const { bootGO, ACC } = await import(path.join(KOK, "test/gider-odemesi-255-ortak.mjs")); const go = await bootGO(); const { api } = go;
const must = async (l, p) => { const r = await p; if (!(r.status >= 200 && r.status < 300)) throw new Error(`${l}: ${r.status} ${r.error || JSON.stringify(r.data)}`); return r.data; };
const bos = { cash: [], cheques: [], endorse: [], rest: "open" }; const G = ["2026-07-10", "2026-08-10", "2026-09-10"], P = [7000, 2000, 12000];
const acik = (id, g = "2026-10-01") => must("a", api.get(`${ACC}/${id}/open-payable?date=${g}`)).then(r => [r.open, r.received]);
for (const yol of ["bas", "sirali", "ters"]) { const id = await go.cari(`c8i ${yol}`); await go.alis(id, 5000, "2026-06-01"); await go.yaz(id, { kind: "in", amount: 2000, date: "2026-06-06" }); await go.alis(id, 8000, "2026-06-11");
  const { id: f } = await must("s", api.post("/api/workspace/invoices", { kind: "sale", accountId: id, issueDate: "2026-06-16", lines: [{ name: "H", qty: 9, unitPrice: 1000, discountRate: 0, vatRate: 0 }], payment: bos, force: true })); const k = await must("f", api.get(`/api/workspace/invoices/${f}`));
  await must("i", api.post("/api/workspace/invoices", { kind: "sale_return", accountId: id, originalId: f, issueDate: "2026-06-21", lines: [{ originLineId: (k.invoice || k).lines[0].id, qty: 5 }], payment: bos, force: true }));
  console.log(yol, "önce", await go.bakiye(id), JSON.stringify(await acik(id))); const e = []; for (const [i, t] of P.entries()) e.push((yol === "bas" ? await go.gider(id, t, G[i]) : await go.odeme(id, t, G[i])).entryId);
  if (yol !== "bas") for (const i of yol === "ters" ? [2, 1, 0] : [0, 1, 2]) { const w = (await go.duzelt(id, e[i], { expense: true, expenseCode: "rent" })).expenseWritten; console.log("   işaret", P[i], JSON.stringify(w), "bakiye", await go.bakiye(id), JSON.stringify(await acik(id))); }
  console.log("   gider", JSON.stringify(e.map(x => go.tutar(x))), "bakiye", await go.bakiye(id), JSON.stringify(await acik(id)), "vade", JSON.stringify(await go.vade(id)).slice(0, 200)); }
await go.server.close(); process.exit(0);
