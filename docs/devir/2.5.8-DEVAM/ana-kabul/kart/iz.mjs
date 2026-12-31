// node iz.mjs <ağaç> <K|T> <dizi>   dizi: "fatura:560:84;kart:0:58=50,80=60;..." — her adımda bakiye, gecikmiş ve kartlar yazılır (kâhin: açık kartların Kalan toplamı = max(0,bakiye))
const [agac, kim, dizi] = process.argv.slice(2);
const { boot } = await import(`${agac}/test/banka-210-ortak.mjs`);
const { islemler, saat } = await import(`${agac}/test/fixtures/para-254-ortak.mjs`);
const { createLogger } = await import(`${agac}/server/lib/logger.mjs`);
const s = saat("2026-09-01"); const side = await boot({ log: createLogger("silent"), now: s.now });
const company = (await side.api.post("/api/companies", { name: "Deneme" })).data.company.id;
const p = islemler(side.api, company); const { api, w, ok } = p;
const gun = n => new Date(Date.UTC(2026, 8, 1) + n * 86400000).toISOString().slice(0, 10);
const urun = (await ok("ürün", api.post(w("stock"), { name: "Defter", unit: "Adet", unitPrice: "10", openingQty: "100000", openingCash: false, openingDate: "2026-09-01" }))).id;
const C = await p.cari("Deneme"); const B = []; const K = []; const H = []; const M = [];
const goster = async ad => { const c = await ok("c", api.get(w(`accounts/${C}`))); let top = 0; const ks = []; for (const k of K) { const x = await ok("k", api.get(w(`plans/${k.id}`))); const t = x.totals; if (x.status === "active") top += Number(t.remaining); ks.push(`${x.status === "active" ? "" : "×"}${t.total}/${t.remaining}[${x.items.map(i => `${i.dueDate.slice(5)}:${Number(i.amount)}${i.cut ? `-${i.cut}` : ""}`).join(" ")}]`); }
  const bak = Number(c.totals.balance); console.log(`${ad.padEnd(34)} bakiye ${String(bak).padStart(6)} gecikmiş ${String(c.totals.overdueDebt).padStart(5)} kart ${String(top).padStart(6)} ${Math.abs(top - Math.max(0, bak)) > 0.005 ? "≠≠" : "  "} ${ks.join("  ")}`); };
for (const [i, adim] of dizi.split(";").entries()) {
  const [g, a, x, y, z] = adim.trim().split(":"); s.gun(gun(Number(g))); const d = gun(Number(g));
  const entry = async (kind, t, ek = {}) => { const r = await api.post(w(`accounts/${C}/entries`), { kind, amount: String(t), date: d, note: kind, method: "cash", similarOk: true, cashForce: true, ...ek }); if (r.status !== 200) console.log("RED", kind, r.status, r.data?.error); return r.data; };
  if (a === "borc") { const r = await entry("debt", x, { dueDate: gun(Number(y)) }); B.push({ id: r.entryId, tur: "borc", t: Number(x), v: Number(y) }); }
  else if (a === "fatura") B.push({ ...(await p.fatura(C, d, Number(x) / 10, { rest: "open" }, { fiyat: 10, vade: gun(Number(y)) })), tur: "fatura", t: Number(x), v: Number(y) });
  else if (a === "kart") { const b = B.at(-1); const tak = (x || "").split(",").filter(Boolean).map(q => q.split("=").map(Number)); const r = await api.post(w("plans"), { name: `K${K.length + 1}`, registeredOn: d, total: String(b.t), accountId: C, mode: "manual", coversBalance: true }); if (r.status !== 200) { console.log("KART RED", r.status, r.data?.error); continue; } K.push({ id: r.data.id });
    const kalan = b.t - tak.reduce((q, [, t]) => q + t, 0); for (const [v, t] of kim === "T" && kalan > 0 ? [...tak, [b.v, kalan]] : tak) { const r2 = await api.post(w(`plans/${r.data.id}/items`), { dueDate: gun(v), amount: String(t) }); if (r2.status !== 200) console.log("TAKSİT RED", r2.status, r2.data?.error); } }
  else if (a === "in") H.push((await entry("in", x)).entryId);
  else if (a === "alacak") await entry("credit", x);
  else if (a === "karttan") { const r = await api.post(w(`plans/${K[Number(y) - 1].id}/entries`), { kind: "in", amount: String(x), method: "cash", date: d, similarOk: true, cashForce: true }); if (r.status !== 200) console.log("RED karttan", r.status, r.data?.error); }
  else if (a === "stokiade") { const r = await api.post(w(`stock/${urun}/moves`), { kind: "in", reason: "return", qty: String(Number(x) / 10), unitPrice: "10", pay: "account", accountId: C, date: d }); if (r.status !== 200) console.log("RED", r.status, r.data?.error); M.push(r.data.moveId); }
  else if (a === "stoksil") { const r = await api.del(w(`stock/${urun}/moves/${M[Number(x) - 1]}?cashForce=1&force=1`)); if (r.status !== 200) console.log("RED", r.status, r.data?.error); }
  else if (a === "borcsil") { const r = await api.del(w(`accounts/${C}/entries/${B[Number(x) - 1].id}?cashForce=1`)); if (r.status !== 200) console.log("RED", r.status, r.data?.error); }
  else if (a === "insil") { const r = await api.del(w(`accounts/${C}/entries/${H[Number(x) - 1]}?cashForce=1`)); if (r.status !== 200) console.log("RED", r.status, r.data?.error); }
  else if (a === "alis") await ok("alis", api.post(w("invoices"), { kind: "purchase", accountId: C, issueDate: d, number: `A-${i}`, lines: [{ name: "H", qty: Number(x) / 10, unitPrice: 10, discountRate: 0, vatRate: 0 }], payment: { cash: [], cheques: [], rest: "open" } }));
  else if (a === "iade") { const f = B[Number(x) - 1]; const r = await api.post(w("invoices"), { kind: "sale_return", accountId: C, originalId: f.id, issueDate: d, lines: [{ originLineId: f.line, name: "Hizmet", qty: Number(y) / 10 }], payment: { cash: [], cheques: [], rest: "open" } }); if (r.status !== 200) console.log("RED iade", r.status, r.data?.error); }
  else throw new Error(a);
  if (a !== "borc" && a !== "fatura") await goster(adim.trim());
}
for (const g of (process.env.SON || "110,150,205").split(",")) { s.gun(gun(Number(g))); await goster(`gün ${g}`); }
side.server.close(); process.exit(0);
