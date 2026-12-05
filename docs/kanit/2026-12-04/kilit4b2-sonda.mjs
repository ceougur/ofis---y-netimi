// KİLİT TUR 4b-2 sondası: dört kararın örneği bugünkü kodda (ROOT ağacındaki program). Yalnız API.
// Kullanım: ROOT=<ağaç> node sonda.mjs
import path from "node:path";
import { pathToFileURL } from "node:url";
const ROOT = process.env.ROOT || process.cwd();
const { boot, must } = await import(pathToFileURL(path.join(ROOT, "test/banka-210-ortak.mjs")).href);
const pay = { cash: [], cheques: [], endorse: [], rest: "open" };
const L = (name, price) => ({ name, qty: 1, unitPrice: price, discountRate: 0, vatRate: 0 });
const kurus = v => Math.round((Number(v) || 0) * 100);
const only = (process.env.ONLY || "").split(",").filter(Boolean);

async function readInv(api, label, id) {
  const d = await must(label, api.get(`/api/workspace/invoices/${id}`));
  return { acik: kurus("ownOpen" in d ? d.ownOpen : d.open), gosterilen: kurus(d.open), ...("inPlan" in d ? { kartta: kurus(d.inPlan) } : {}), durum: d.payState || d.state || "" };
}
async function readAcc(api, id) {
  const d = await must("cari", api.get(`/api/workspace/accounts/${id}`));
  return { bakiye: kurus(d.totals?.balance), gecikmis: kurus(d.totals?.overdueDebt), kalemler: (d.entries || []).map(e => `${e.date} ${e.kindLabel || e.kind || ""} ${e.label || e.note || ""} kalan=${e.remaining ?? ""}`).slice(0, 40) };
}
async function readPlan(api, id) {
  const c = await must("kart", api.get(`/api/workspace/plans/${id}`));
  return { toplam: kurus(c.total ?? c.totals?.total), odenen: kurus(c.totals?.paid), kalan: kurus(c.totals?.remaining), taksitler: (c.items || []).map(i => `${i.dueDate} ${kurus(i.amount)} ödenen ${kurus(i.paid)}`) };
}
async function dues(api) {
  const d = await must("takvim", api.get("/api/workspace/dues"));
  return (d.items || []).map(x => `${x.id.split("|")[0]} ${x.title || x.label || ""} ${kurus(x.amount)} ${x.date || ""} ${x.state || ""}`);
}
const lock = (api, v) => must(`kilit ${v}`, api.put("/api/admin/period-lock", { lockedUntil: v, force: true }));

const SCEN = {
  async kldk2(api) { // S-KLDK-2: SKF 900, KSK 600, bağsız 300, kilit, SKF2 300, iade 300 (SKF'ye bağlı)
    const ids = {};
    ids.SK = (await must("cari", api.post("/api/workspace/accounts", { name: "Selim İade Kilit", type: "customer", registeredOn: "2026-10-01" }))).id;
    const skf = await must("SKF", api.post("/api/workspace/invoices", { kind: "sale", accountId: ids.SK, issueDate: "2026-12-01", lines: [{ ...L("Hizmet", 300), qty: 3 }], payment: pay, force: true }));
    ids.SKF = skf.id;
    ids.KSK = (await must("kart", api.post("/api/workspace/plans", { name: "Selim İade Kilit", registeredOn: "2026-12-02", total: "600", accountId: ids.SK, mode: "auto", count: "3", firstDue: "2027-02-01", coversBalance: true }))).id;
    await must("bağsız", api.post(`/api/workspace/accounts/${ids.SK}/entries`, { kind: "in", amount: "300", date: "2026-12-10", method: "cash", cashForce: true, similarOk: true, note: "bağsız" }));
    await lock(api, "2026-12-31");
    ids.SKF2 = (await must("SKF2", api.post("/api/workspace/invoices", { kind: "sale", accountId: ids.SK, issueDate: "2027-01-05", lines: [L("Hizmet", 300)], payment: pay, force: true }))).id;
    ids.IADE = (await must("iade", api.post("/api/workspace/invoices", { kind: "sale_return", originalId: ids.SKF, issueDate: "2027-01-10", lines: [{ originLineId: skf.lines[0].id, qty: 1 }], payment: {} }))).id;
    return { SKF: await readInv(api, "SKF", ids.SKF), SKF2: await readInv(api, "SKF2", ids.SKF2), IADE: await readInv(api, "IADE", ids.IADE), KSK: await readPlan(api, ids.KSK), cari: await readAcc(api, ids.SK), takvim: await dues(api) };
  },
  async ks352(api) { // S-KS35-2: taksitli fatura 900 (3 × 300), 10.12 tahsilat 300, kilit, 10.01 iade 300
    const ids = {};
    ids.C = (await must("cari", api.post("/api/workspace/accounts", { name: "Kemal Taksitli İade", type: "customer", registeredOn: "2026-10-01" }))).id;
    const f = await must("F", api.post("/api/workspace/invoices", { kind: "sale", accountId: ids.C, issueDate: "2026-12-01", lines: [{ ...L("Hizmet", 300), qty: 3 }], payment: { cash: [], cheques: [], endorse: [], rest: "installments", installments: { count: 3, firstDue: "2027-02-01", everyMonths: 1 } }, force: true }));
    ids.F = f.id;
    const inv = await must("F oku", api.get(`/api/workspace/invoices/${ids.F}`));
    ids.KART = inv.planId || inv.plan?.id;
    await must("tahsilat", api.post(`/api/workspace/accounts/${ids.C}/entries`, { kind: "in", amount: "300", date: "2026-12-10", method: "cash", cashForce: true, similarOk: true, note: "tahsilat" }));
    await lock(api, "2026-12-31");
    ids.IADE = (await must("iade", api.post("/api/workspace/invoices", { kind: "sale_return", originalId: ids.F, issueDate: "2027-01-10", lines: [{ originLineId: f.lines[0].id, qty: 1 }], payment: {} }))).id;
    return { F: await readInv(api, "F", ids.F), IADE: await readInv(api, "IADE", ids.IADE), KART: ids.KART ? await readPlan(api, ids.KART) : "kart yok", cari: await readAcc(api, ids.C), takvim: await dues(api) };
  },
  async k31(api) { // S-K3-1 (d75 MH): MHF1, mb, MHF3, MHA, Mahsup 07.01, sonra geriye tarihli bağsız 20.11, kilit 31.12
    const ids = {};
    ids.MH = (await must("cari", api.post("/api/workspace/accounts", { name: "Mahir Mahsup", type: "customer", registeredOn: "2026-10-01" }))).id;
    ids.MHF1 = (await must("MHF1", api.post("/api/workspace/invoices", { kind: "sale", accountId: ids.MH, issueDate: "2026-11-01", lines: [L("Hizmet", 10000)], payment: pay, force: true }))).id;
    ids.mb = (await must("mb", api.post(`/api/workspace/accounts/${ids.MH}/entries`, { kind: "debt", amount: "10000", date: "2026-12-05", dueDate: "2027-03-31", similarOk: true, note: "mb" }))).entryId;
    ids.MHF3 = (await must("MHF3", api.post("/api/workspace/invoices", { kind: "sale", accountId: ids.MH, issueDate: "2027-01-05", lines: [L("Hizmet", 10000)], payment: pay, force: true }))).id;
    ids.MHA = (await must("MHA", api.post("/api/workspace/invoices", { kind: "purchase", accountId: ids.MH, number: "KZ-A1", issueDate: "2027-01-06", lines: [L("Gider", 10000)], payment: pay, force: true }))).id;
    const side = process.env.MH_SIDE === "A" ? ["MHA", "MHF1"] : ["MHF1", "MHA"];
    await must("mahsup", api.post(`/api/workspace/invoices/${ids[side[0]]}/offsets`, { counterType: "invoice", counterId: ids[side[1]], amount: "10000", date: "2027-01-07", note: "mhm" }));
    await must("bağsız", api.post(`/api/workspace/accounts/${ids.MH}/entries`, { kind: "in", amount: "10000", date: "2026-11-20", method: "cash", cashForce: true, similarOk: true, note: "mhp" }));
    await lock(api, "2026-12-31");
    return { MHF1: await readInv(api, "MHF1", ids.MHF1), MHF3: await readInv(api, "MHF3", ids.MHF3), MHA: await readInv(api, "MHA", ids.MHA), cari: await readAcc(api, ids.MH), takvim: await dues(api) };
  },
  async ks356(api) { // S-KS35-6: S1 05.12 400 (vade 20.12), A1 alış 10.12 150, kilit, S2 10.01 300 (vade 30.01), 17.01 Mahsup S2 ↔ A1 150
    const ids = {};
    ids.C = (await must("cari", api.post("/api/workspace/accounts", { name: "Sevgi Alış Mahsup", type: process.env.CTYPE || "customer", registeredOn: "2026-10-01" }))).id;
    ids.S1 = (await must("S1", api.post("/api/workspace/invoices", { kind: "sale", accountId: ids.C, issueDate: "2026-12-05", lines: [L("Hizmet", 400)], payment: { ...pay, dueDate: "2026-12-20" }, dueDate: "2026-12-20", force: true }))).id;
    ids.A1 = (await must("A1", api.post("/api/workspace/invoices", { kind: "purchase", accountId: ids.C, number: "AL-1", issueDate: "2026-12-10", lines: [L("Gider", 150)], payment: pay, force: true }))).id;
    await lock(api, "2026-12-31");
    ids.S2 = (await must("S2", api.post("/api/workspace/invoices", { kind: "sale", accountId: ids.C, issueDate: "2027-01-10", lines: [L("Hizmet", 300)], payment: { ...pay, dueDate: "2027-01-30" }, dueDate: "2027-01-30", force: true }))).id;
    const side = process.env.MH_SIDE === "A" ? ["A1", "S2"] : ["S2", "A1"];
    const r = await api.post(`/api/workspace/invoices/${ids[side[0]]}/offsets`, { counterType: "invoice", counterId: ids[side[1]], amount: "150", date: "2027-01-17", note: "mhm" });
    return { mahsup: `${r.status} ${JSON.stringify(r.data).slice(0, 300)}`, S1: await readInv(api, "S1", ids.S1), S2: await readInv(api, "S2", ids.S2), A1: await readInv(api, "A1", ids.A1), cari: await readAcc(api, ids.C), takvim: await dues(api) };
  },
};
const NOW = { kldk2: "2027-01-15", ks352: "2027-01-15", k31: "2027-01-15", ks356: "2027-02-01" };
for (const [name, fn] of Object.entries(SCEN)) {
  if (only.length && !only.includes(name)) continue;
  const ctx = await boot({ now: `${NOW[name]}T09:00:00` });
  try {
    console.log(`=== ${name}`);
    console.log(JSON.stringify(await fn(ctx.api), null, 1));
  } catch (e) {
    console.log(`HATA ${name}: ${e.message}`);
  } finally {
    await ctx.server.close();
  }
}
