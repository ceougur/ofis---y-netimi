// dk-g1b (a)(1)+(b): kilit kesimi notu — senaryolar programın kendi API'siyle; kullanım: node a-kilit-notu.mjs <kök> [senaryo...]
import path from "node:path";
const ROOT = path.resolve(process.argv[2]);
const only = process.argv.slice(3);
const { boot, must } = await import(path.join(ROOT, "test/banka-210-ortak.mjs"));
const { buildChain, TODAY } = await import(path.join(ROOT, "test/fixtures/kilit3-zincir.mjs"));
const K = v => Math.round((Number(v) || 0) * 100);
const pay = { cash: [], cheques: [], endorse: [], rest: "open" };
const L = (name, price, qty = 1) => ({ name, qty, unitPrice: price, discountRate: 0, vatRate: 0 });
async function snap(api, C, F, b, planId, F2) {
  const card = await must("cari", api.get(`/api/workspace/accounts/${C}`));
  const e = card.entries.find(x => x.id === b);
  const doc = await must("fatura", api.get(`/api/workspace/invoices/${F}`));
  const plan = planId ? await must("kart", api.get(`/api/workspace/plans/${planId}`)) : null;
  const f2 = F2 ? await must("f2", api.get(`/api/workspace/invoices/${F2}`)) : null;
  return {
    cari: { lockCut: e ? K(e.lockCut) : "satır yok", rest: e && "lockCutRest" in e ? e.lockCutRest : "yok" },
    fatura: { cuts: (doc.lockCuts || []).map(c => [c.date, K(c.amount), Object.keys(c).sort().join("|")]), rest: "lockCutRest" in doc ? doc.lockCutRest : "yok", open: K(doc.open), ownOpen: K(doc.ownOpen) },
    bakiye: K(card.totals.balance), gecikmis: K(card.totals.overdueDebt), f2open: f2 ? K(f2.open) : null,
    kart: plan ? { paid: K(plan.totals.paid), rem: K(plan.totals.remaining), items: plan.items.map(i => [K(i.paid), K(i.remaining), i.state]) } : null,
  };
}
const S = {
  // Selim (kilit3-zincir) + kart bugün 600
  async selim600(api) { const c = await buildChain({ api, must }); await must("kt", api.post(`/api/workspace/plans/${c.KSK}/entries`, { kind: "in", amount: "600", method: "cash", date: TODAY, cashForce: true, similarOk: true })); return snap(api, c.SK, c.SKF, c.skb, c.KSK, c.SKF2); },
  async selim0(api) { const c = await buildChain({ api, must }); return snap(api, c.SK, c.SKF, c.skb, c.KSK, c.SKF2); },
  // kilit ileri: kart 11.01'de 600, kilit 12.01'e
  async selimKilitIleri(api) { const c = await buildChain({ api, must }); await must("kt", api.post(`/api/workspace/plans/${c.KSK}/entries`, { kind: "in", amount: "600", method: "cash", date: "2027-01-11", cashForce: true, similarOk: true })); await must("kilit2", api.put("/api/admin/period-lock", { lockedUntil: "2027-01-12", force: true })); return snap(api, c.SK, c.SKF, c.skb, c.KSK, c.SKF2); },
  // kilit geri 30.06: kesim kalkar mı
  async selimKilitGeri(api) { const c = await buildChain({ api, must }); await must("kt", api.post(`/api/workspace/plans/${c.KSK}/entries`, { kind: "in", amount: "600", method: "cash", date: TODAY, cashForce: true, similarOk: true })); await must("kilit2", api.put("/api/admin/period-lock", { lockedUntil: "2026-06-30", force: true })); return snap(api, c.SK, c.SKF, c.skb, c.KSK, c.SKF2); },
  // Selim + kart 05.01'de (kilitten sonra, bağlı tahsilattan ÖNCE) tamamen ödenmiş
  async selimKart0501(api) {
    const ids = {};
    ids.C = (await must("c", api.post("/api/workspace/accounts", { name: "Kart 0501", type: "customer", registeredOn: "2026-10-01" }))).id;
    ids.F = (await must("f", api.post("/api/workspace/invoices", { kind: "sale", accountId: ids.C, issueDate: "2026-12-01", lines: [L("Hizmet", 900)], payment: pay, force: true }))).id;
    ids.K = (await must("k", api.post("/api/workspace/plans", { name: "Kart 0501", registeredOn: "2026-12-02", total: "600", accountId: ids.C, mode: "auto", count: "3", firstDue: "2027-02-01", coversBalance: true }))).id;
    await must("b300", api.post(`/api/workspace/accounts/${ids.C}/entries`, { kind: "in", amount: "300", date: "2026-12-10", method: "cash", cashForce: true, similarOk: true }));
    await must("kilit", api.put("/api/admin/period-lock", { lockedUntil: "2026-12-31", force: true }));
    await must("kt", api.post(`/api/workspace/plans/${ids.K}/entries`, { kind: "in", amount: "600", method: "cash", date: "2027-01-05", cashForce: true, similarOk: true }));
    ids.b = (await must("bağlı", api.post(`/api/workspace/accounts/${ids.C}/entries`, { kind: "in", amount: "300", date: "2027-01-10", method: "cash", cashForce: true, similarOk: true, invoiceId: ids.F }))).entryId;
    return snap(api, ids.C, ids.F, ids.b, ids.K);
  },
  // Kendi kartlı (taksitli) fatura: F 900 = peşin 300 (fatura içinde) + 3×200 kart; kilit; 10.01 F'ye bağlı 300; sonra kart 12.01'de 600 (tam)
  async kendiKart(api, full = true) {
    const C = (await must("c", api.post("/api/workspace/accounts", { name: "Kendi Kart Kesim", type: "customer", registeredOn: "2026-10-01" }))).id;
    const F = await must("f", api.post("/api/workspace/invoices", { kind: "sale", accountId: C, issueDate: "2026-12-01", lines: [L("Hizmet", 900)], payment: { cash: [{ amount: 300, method: "cash" }], cheques: [], endorse: [], rest: "installments", installments: { count: 3, firstDue: "2027-02-01" } }, force: true, cashForce: true }));
    const planId = F.planId || F.plan?.id;
    await must("kilit", api.put("/api/admin/period-lock", { lockedUntil: "2026-12-31", force: true }));
    const b = (await must("bağlı", api.post(`/api/workspace/accounts/${C}/entries`, { kind: "in", amount: "300", date: "2027-01-10", method: "cash", cashForce: true, similarOk: true, invoiceId: F.id }))).entryId;
    const before = await snap(api, C, F.id, b, planId);
    if (full) await must("kt", api.post(`/api/workspace/plans/${planId}/entries`, { kind: "in", amount: "600", method: "cash", date: "2027-01-12", cashForce: true, similarOk: true, overpay: true }));
    return { before, after: await snap(api, C, F.id, b, planId) };
  },
  // Kendi kartlı + bağsız 300 kilitli dönemde (peşin yok): F 900 kart 3×300; 10.12 bağsız 300 → kuyrukta kartın 1. taksiti; kilit; 10.01 F'ye bağlı 300; kart 12.01 tam
  async kendiKartBagsiz(api) {
    const C = (await must("c", api.post("/api/workspace/accounts", { name: "Kendi Kart Bagsiz", type: "customer", registeredOn: "2026-10-01" }))).id;
    const F = await must("f", api.post("/api/workspace/invoices", { kind: "sale", accountId: C, issueDate: "2026-12-01", lines: [L("Hizmet", 900)], payment: { ...pay, rest: "installments", installments: { count: 3, firstDue: "2027-02-01" } }, force: true, cashForce: true }));
    const planId = F.planId || F.plan?.id;
    await must("b300", api.post(`/api/workspace/accounts/${C}/entries`, { kind: "in", amount: "300", date: "2026-12-10", method: "cash", cashForce: true, similarOk: true }));
    await must("kilit", api.put("/api/admin/period-lock", { lockedUntil: "2026-12-31", force: true }));
    const b = (await must("bağlı", api.post(`/api/workspace/accounts/${C}/entries`, { kind: "in", amount: "300", date: "2027-01-10", method: "cash", cashForce: true, similarOk: true, invoiceId: F.id }))).entryId;
    return snap(api, C, F.id, b, planId);
  },
};
for (const [name, fn] of Object.entries(S)) {
  if (only.length && !only.includes(name)) continue;
  const ctx = await boot({ now: `${TODAY}T09:00:00` });
  try {
    const r = await fn(ctx.api);
    console.log(name, JSON.stringify(r));
  } catch (e) {
    console.log(name, "HATA", String(e.message).slice(0, 400));
  } finally {
    await ctx.server.close();
  }
}
process.exit(0);
