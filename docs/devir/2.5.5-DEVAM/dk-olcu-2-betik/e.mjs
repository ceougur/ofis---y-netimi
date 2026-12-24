// Kapanmış çift + SONRA alınan para + kutulu ödeme (hepsinde beklenen: açık 0, alınan 5.000, gider 3.000, bakiye −5.000)
import path from "node:path";
const KOK = process.env.KOK; const { bootGO, ACC } = await import(path.join(KOK, "test/gider-odemesi-255-ortak.mjs"));
const go = await bootGO(); const { api } = go;
const must = async (l, p) => { const r = await p; if (!(r.status >= 200 && r.status < 300)) throw new Error(`${l}: ${r.status} ${r.error || JSON.stringify(r.data)}`); return r.data; };
const bos = { cash: [], cheques: [], endorse: [], rest: "open" };
const satis = async (id, qty, gun) => { const { id: f } = await must("satış", api.post("/api/workspace/invoices", { kind: "sale", accountId: id, issueDate: gun, lines: [{ name: "Hizmet", qty, unitPrice: 1000, discountRate: 0, vatRate: 0 }], payment: bos, force: true })); const k = await must("f", api.get(`/api/workspace/invoices/${f}`)); return { id: f, line: (k.invoice || k).lines[0].id }; };
const iade = (id, f, qty, gun) => must("iade", api.post("/api/workspace/invoices", { kind: "sale_return", accountId: id, originalId: f.id, issueDate: gun, lines: [{ originLineId: f.line, qty }], payment: bos, force: true }));
const V = {
  "satış 3 + tam iade 3, sonra 5 alındı": [["s", 3], ["i", 3], ["in", 5000]],
  "satış 3 + tam iade 3, sonra çek 5": [["s", 3], ["i", 3], ["cek", 5000]],
  "satış 3 + kısmi iade 1, sonra 7 alındı": [["s", 3], ["i", 1], ["in", 7000]],
  "5 alındı, sonra satış 3 + tam iade 3": [["in", 5000], ["s", 3], ["i", 3]],
  "borç yaz 3 + alacak yaz 3, sonra 5 alındı": [["b", 3000], ["a", 3000], ["in", 5000]],
  "satış 3 + alış 3, sonra 5 alındı": [["s", 3], ["al", 3000], ["in", 5000]],
  "satış 3 + alacak yaz 3, sonra 5 alındı": [["s", 3], ["a", 3000], ["in", 5000]],
  "alacak yaz 3 + borç yaz 3, sonra 5 alındı": [["a", 3000], ["b", 3000], ["in", 5000]],
  "satış 3 + tam iade 3, 5 alındı aynı gün": [["s", 3], ["i", 3], ["in", 5000, "="]],
};
const hucre = Object.entries(V).flatMap(([ad, ops]) => ["bas", "son", "bas12", "ikinci"].map(yol => ({ ad, ops, yol }))); const son = {};
for (const h of hucre) h.id = await go.cari(`${h.ad} ${h.yol}`);
for (let i = 0; i < 3; i++) for (const h of hucre) { const [t, n, es] = h.ops[i]; const gun = `2026-09-${String((es ? i - 1 : i) * 5 + 1).padStart(2, "0")}`;
  if (t === "s") h.f = await satis(h.id, n, gun); else if (t === "i") await iade(h.id, h.f, n, gun); else if (t === "in") await go.yaz(h.id, { kind: "in", amount: n, date: gun }); else if (t === "cek") await must("çek", api.post("/api/workspace/cheques", { direction: "in", instrument: "cheque", serialNo: h.id.slice(-9), bank: "Akbank", amount: String(n), issueDate: gun, dueDate: "2026-12-30", accountId: h.id })); else if (t === "al") await go.alis(h.id, n, gun); else await go[t === "b" ? "borc" : "alacak"](h.id, n, gun); }
for (const h of hucre) { const o = await must("o", api.get(`${ACC}/${h.id}/open-payable?date=2026-10-10`)); const b0 = await go.bakiye(h.id); const P = h.yol === "bas12" ? 12000 : 3000; let w;
  if (h.yol === "son") { const e = (await go.odeme(h.id, P, "2026-10-10")).entryId; const on = await must("on", api.get(`${ACC}/${h.id}/open-payable?date=2026-10-10&payment=${e}&amount=${P}`)); w = (await go.duzelt(h.id, e, { expense: true, expenseCode: "rent" })).expenseWritten; h.on = [on.expense, on.received]; } else w = (await go.gider(h.id, P, "2026-10-10")).expenseWritten;
  let w2 = ""; if (h.yol === "ikinci") w2 = (await go.gider(h.id, P, "2026-10-20")).expenseWritten;
  console.log(h.ad.padEnd(44), h.yol.padEnd(6), `önce ${b0} açık ${o.open} alınan ${o.received} | ödeme ${P} → gider ${w.amount}${w2 ? ` + ${w2.amount}` : ""} bakiye ${await go.bakiye(h.id)}`, h.on ? `cümle ${h.on}` : ""); }
const r = await must("m", api.get("/api/workspace/ledger/integrity")); console.log("mutabakat", r.ok); await go.server.close(); process.exit(0);
