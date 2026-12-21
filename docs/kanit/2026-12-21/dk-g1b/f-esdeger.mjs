// dk-g1b (b): eşdeğerlik — Selim zinciri (+kart 600 bugün) ve kapsayan / kendi kartı + kilitli iade verisinde rapor uçlarının ham JSON'u; kodlar arasında karşılaştırılır.
// kullanım: node f-esdeger.mjs <kök> <çıktı.json>
import fs from "node:fs";
import path from "node:path";
const ROOT = path.resolve(process.argv[2]);
const { boot, must } = await import(path.join(ROOT, "test/banka-210-ortak.mjs"));
const { buildChain } = await import(path.join(ROOT, "test/fixtures/kilit3-zincir.mjs"));
const pay = { cash: [], cheques: [], endorse: [], rest: "open" };
const ctx = await boot({ now: "2027-01-20T10:00:00" });
const api = ctx.api;
const kur = async (name, kendi) => {
  const C = (await must("c", api.post("/api/workspace/accounts", { name, type: "customer", registeredOn: "2026-10-01" }))).id;
  const F = await must("f", api.post("/api/workspace/invoices", { kind: "sale", accountId: C, issueDate: "2026-12-22", lines: [{ name: "Hizmet", qty: 3, unitPrice: 300, discountRate: 0, vatRate: 0 }], payment: kendi ? { ...pay, rest: "installments", installments: { count: 3, firstDue: "2027-01-15" } } : pay, force: true, cashForce: true }));
  const lineId = (await must("f", api.get(`/api/workspace/invoices/${F.id}`))).lines[0].id;
  let planId = F.planId || F.plan?.id;
  if (kendi) await must("kt", api.post(`/api/workspace/plans/${planId}/entries`, { kind: "in", amount: "300", method: "cash", date: "2026-12-23", cashForce: true }));
  else planId = (await must("k", api.post("/api/workspace/plans", { name: `${name} Kart`, registeredOn: "2026-12-23", total: "900,00", accountId: C, mode: "auto", count: "3", firstDue: "2027-01-15", coversBalance: true }))).id;
  return { C, F: F.id, lineId, planId };
};
const ids = await buildChain({ api, must });
await must("kilit kaldır", api.put("/api/admin/period-lock", { lockedUntil: "", force: true }));
const a = await kur("Eş Kapsayan", false);
const b = await kur("Eş Kendi", true);
await must("kilit", api.put("/api/admin/period-lock", { lockedUntil: "2026-12-31", force: true }));
for (const c of [a, b]) await must("iade", api.post("/api/workspace/invoices", { kind: "sale_return", accountId: c.C, originalId: c.F, issueDate: "2027-01-10", lines: [{ originLineId: c.lineId, qty: 1 }], payment: {}, force: true, cashForce: true }));
await must("kt600", api.post(`/api/workspace/plans/${ids.KSK}/entries`, { kind: "in", amount: "600", method: "cash", date: "2027-01-16", cashForce: true, similarOk: true }));
const strip = x => JSON.parse(JSON.stringify(x, (k, v) => (/^(generatedAt|at|now|requestId|tookMs|ms|elapsed)$/.test(k) ? undefined : v)));
const out = {};
const q = "from=2026-01-01&to=2027-12-31";
for (const [name, url] of [["cariListesi", "/api/workspace/accounts"], ["vadeTakip", `/api/workspace/overview/vade-takip?${q}`], ["nakitAkisi", `/api/workspace/overview/nakit-akisi?${q}`], ["mizan", `/api/workspace/overview/mizan?${q}`], ["dues", "/api/workspace/dues"], ["overview", "/api/workspace/overview"], ["ledger", `/api/workspace/ledger?${q}`], ["integrity", "/api/workspace/ledger/integrity"], ["faturalar", "/api/workspace/invoices"], ["planlar", "/api/workspace/plans"]]) {
  const r = await api.get(url);
  out[name] = { status: r.status, data: strip(r.data) };
}
for (const [key, C] of [["selim", ids.SK], ["kapsayan", a.C], ["kendi", b.C]]) {
  const r = await api.get(`/api/workspace/overview/ekstre?accountId=${C}&${q}`);
  out[`ekstre-${key}`] = { status: r.status, data: strip(r.data) };
  const card = await api.get(`/api/workspace/accounts/${C}`);
  out[`cari-${key}`] = strip(card.data);
}
for (const [key, id] of [["SKF", ids.SKF], ["SKF2", ids.SKF2], ["aF", a.F], ["bF", b.F]]) out[`fatura-${key}`] = strip((await api.get(`/api/workspace/invoices/${id}`)).data);
for (const [key, id] of [["KSK", ids.KSK], ["a", a.planId], ["b", b.planId]]) out[`kart-${key}`] = strip((await api.get(`/api/workspace/plans/${id}`)).data);
fs.writeFileSync(process.argv[3], JSON.stringify(out, null, 1));
await ctx.server.close();
console.log("tamam");
process.exit(0);
