// dk-g1b (d): v2.5.2'nin GERÇEK koduyla API'den yazılan veri (Selim kilit kesimi + kart sonradan tam ödenir; kapsayan kart 3×300 + kilitli iade 300; kendi kartı + kart tahsilatı + kilitli iade 300)
// sonra aynı veri (kopya) başka kodla açılır. kullanım: node d-eski-veri.mjs yaz <kök> <veriKlasörü> | oku <kök> <veriKlasörü>
import fs from "node:fs";
import path from "node:path";
const [mode, rootArg, dirArg] = process.argv.slice(2);
const ROOT = path.resolve(rootArg);
const DIR = path.resolve(dirArg);
const { boot, must } = await import(path.join(ROOT, "test/banka-210-ortak.mjs"));
const K = v => Math.round((Number(v) || 0) * 100);
const pay = { cash: [], cheques: [], endorse: [], rest: "open" };
const now = "2027-01-20T10:00:00";
if (mode === "yaz") {
  fs.mkdirSync(DIR, { recursive: true });
  const { buildChain } = await import(path.join(ROOT, "test/fixtures/kilit3-zincir.mjs"));
  let ctx = await boot({ now, dataDir: path.join(DIR, "k", "data"), backupDir: path.join(DIR, "k", "backups") });
  let api = ctx.api;
  const kur = async (name, kendi) => {
    const C = (await must("c", api.post("/api/workspace/accounts", { name, type: "customer", registeredOn: "2026-10-01" }))).id;
    const F = await must("f", api.post("/api/workspace/invoices", { kind: "sale", accountId: C, issueDate: "2026-12-01", lines: [{ name: "Hizmet", qty: 3, unitPrice: 300, discountRate: 0, vatRate: 0 }], payment: kendi ? { ...pay, rest: "installments", installments: { count: 3, firstDue: "2027-02-01" } } : pay, force: true, cashForce: true }));
    const lineId = (await must("f", api.get(`/api/workspace/invoices/${F.id}`))).lines[0].id;
    let planId = F.planId || F.plan?.id;
    if (kendi) await must("kt", api.post(`/api/workspace/plans/${planId}/entries`, { kind: "in", amount: "300", method: "cash", date: "2026-12-10", cashForce: true }));
    else planId = (await must("k", api.post("/api/workspace/plans", { name: `${name} Kart`, registeredOn: "2026-12-02", total: "900,00", accountId: C, mode: "auto", count: "3", firstDue: "2027-01-15", coversBalance: true }))).id;
    return { C, F: F.id, lineId, planId };
  };
  // iki yeni cari zincirden ÖNCE (belge numarası tarih sırası); zincir kilidi 31.12'ye koyar
  const a = await kur("Eski Kapsayan", false);
  const b = await kur("Eski Kendi", true);
  await must("kilit", api.put("/api/admin/period-lock", { lockedUntil: "2026-12-31", force: true }));
  for (const c of [a, b]) await must("iade", api.post("/api/workspace/invoices", { kind: "sale_return", accountId: c.C, originalId: c.F, issueDate: "2027-01-10", lines: [{ originLineId: c.lineId, qty: 1 }], payment: {}, force: true, cashForce: true }));
  await ctx.server.close();
  ctx = await boot({ now, dataDir: path.join(DIR, "z", "data"), backupDir: path.join(DIR, "z", "backups") });
  api = ctx.api;
  const ids = await buildChain({ api, must });
  await must("kt600", api.post(`/api/workspace/plans/${ids.KSK}/entries`, { kind: "in", amount: "600", method: "cash", date: "2027-01-16", cashForce: true, similarOk: true }));
  fs.writeFileSync(path.join(DIR, "ids.json"), JSON.stringify({ ...ids, a, b }));
  await ctx.server.close();
  console.log("yazıldı", ROOT);
  process.exit(0);
}
const ids = JSON.parse(fs.readFileSync(path.join(DIR, "ids.json"), "utf8"));
let ctx = await boot({ now, dataDir: path.join(DIR, "z", "data"), backupDir: path.join(DIR, "z", "backups") });
let api = ctx.api;
const out = {};
const card = await must("cari", api.get(`/api/workspace/accounts/${ids.SK}`));
const e = card.entries.find(x => x.id === ids.skb);
const doc = await must("fatura", api.get(`/api/workspace/invoices/${ids.SKF}`));
out.selim = { lockCut: K(e?.lockCut), rest: e && "lockCutRest" in e ? e.lockCutRest : "yok", fCuts: (doc.lockCuts || []).map(c => [c.date, K(c.amount), Object.keys(c).sort().join("|")]), fRest: "lockCutRest" in doc ? doc.lockCutRest : "yok", bakiye: K(card.totals.balance) };
await ctx.server.close();
ctx = await boot({ now, dataDir: path.join(DIR, "k", "data"), backupDir: path.join(DIR, "k", "backups") });
api = ctx.api;
for (const key of ["a", "b"]) {
  const c = ids[key];
  const plan = await must("kart", api.get(`/api/workspace/plans/${c.planId}`));
  const acc = await must("cari", api.get(`/api/workspace/accounts/${c.C}`));
  const oz = acc.plans.find(p => p.id === c.planId);
  const t = plan.totals;
  const own = t.collectLeft ?? t.ownRemaining ?? t.remaining;
  const ownNext = plan.ownNext || plan.next;
  out[key] = { total: K(t.total), paid: K(t.paid), returned: K(t.returned), rem: K(t.remaining), own: K(t.ownRemaining), collectLeft: "collectLeft" in t ? K(t.collectLeft) : "yok", ozetCollect: oz && "collectLeft" in oz.totals ? K(oz.totals.collectLeft) : "yok", bakiye: K(acc.totals.balance), gecikmis: K(acc.totals.overdueDebt), items: plan.items.map(i => `${i.no}:${K(i.paid)}/${K(i.remaining)}/${K(i.ownRemaining)}/${i.state}`).join(" "), returnRows: (plan.returnRows || []).length, formSinir: K(own), sirad: ownNext ? `${ownNext.no}:${K(Math.min(ownNext.remaining, own))}` : "-" };
  const r = await api.post(`/api/workspace/plans/${c.planId}/entries`, { kind: "in", amount: String((own + 0.01).toFixed(2)).replace(".", ","), method: "cash", date: "2027-01-20", cashForce: true, similarOk: true });
  out[key].fazla = `${r.status} ${r.data?.code || ""}`;
}
console.log(JSON.stringify(out));
await ctx.server.close();
process.exit(0);
