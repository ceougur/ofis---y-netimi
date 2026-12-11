// KİLİT TUR 4b-2 — 2.5.1 VERİSİNDE ESKİ ↔ YENİ: dört kararın örneği 2.5.1'in GERÇEK koduyla (etiket v2.5.1, ayrı kopya — test/guvenilirlik/surumler.mjs) yazılır,
// 2.5.1'de okunur; sonra AYNI veri dosyası bu ağacın koduyla (2.5.2) açılıp aynı uçlardan okunur. Yalnız API (ders 3). Saat sahte ve sabit.
// Kullanım: ROOT=<ağaç> TZ=<tz> node sonda251.mjs   (ONLY=kldk2,ks352,... ile seçim; MH_SIDE=A ile Mahsup karşı belgenin sayfasından)
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { pathToFileURL } from "node:url";
process.env.HUKUK_LICENSE_URL ||= "http://127.0.0.1:9";
const ROOT = process.env.ROOT || process.cwd();
const { CURRENT, bootVersion } = await import(pathToFileURL(path.join(ROOT, "test/guvenilirlik/surumler.mjs")).href);
const ESKI = "v2.5.1";
const pay = { cash: [], cheques: [], endorse: [], rest: "open" };
const L = (name, price) => ({ name, qty: 1, unitPrice: price, discountRate: 0, vatRate: 0 });
const kurus = v => Math.round((Number(v) || 0) * 100);
const only = (process.env.ONLY || "").split(",").filter(Boolean);
async function must(label, promise) {
  const r = await promise;
  if (r.status !== 200) throw new Error(`${label}: ${r.status} ${JSON.stringify(r.data).slice(0, 300)}`);
  return r.data;
}
async function readInv(api, id) {
  const d = await must("fatura", api.get(`/api/workspace/invoices/${id}`));
  return { acik: kurus("ownOpen" in d ? d.ownOpen : d.open), gosterilen: kurus(d.open), ...("inPlan" in d ? { kartta: kurus(d.inPlan) } : {}), durum: d.payState || d.state || "" };
}
async function readAcc(api, id) {
  const d = await must("cari", api.get(`/api/workspace/accounts/${id}`));
  return { bakiye: kurus(d.totals?.balance), gecikmis: kurus(d.totals?.overdueDebt) };
}
async function readPlan(api, id) {
  const c = await must("kart", api.get(`/api/workspace/plans/${id}`));
  return { toplam: kurus(c.total ?? c.totals?.total), odenen: kurus(c.totals?.paid), kalan: kurus(c.totals?.remaining), taksitler: (c.items || []).map(i => `${i.dueDate} ${kurus(i.amount)}/${kurus(i.paid)}`).join(" ") };
}
async function dues(api, accName) {
  const d = await must("takvim", api.get("/api/workspace/dues"));
  return (d.items || []).filter(x => !accName || String(x.title || x.label || "").includes(accName) || String(x.subtitle || "").includes(accName)).map(x => `${x.id.split("|")[0]} ${kurus(x.amount)} ${x.date || ""}`).join(" · ");
}
const lock = (api, v) => must(`kilit ${v}`, api.put("/api/admin/period-lock", { lockedUntil: v, force: true }));

const SCEN = {
  kldk2: {
    now: "2027-01-15",
    async build(api) {
      const ids = {};
      ids.SK = (await must("cari", api.post("/api/workspace/accounts", { name: "Selim İade Kilit", type: "customer", registeredOn: "2026-10-01" }))).id;
      const skf = await must("SKF", api.post("/api/workspace/invoices", { kind: "sale", accountId: ids.SK, issueDate: "2026-12-01", lines: [{ ...L("Hizmet", 300), qty: 3 }], payment: pay, force: true }));
      ids.SKF = skf.id;
      ids.KSK = (await must("kart", api.post("/api/workspace/plans", { name: "Selim İade Kilit", registeredOn: "2026-12-02", total: "600", accountId: ids.SK, mode: "auto", count: "3", firstDue: "2027-02-01", coversBalance: true }))).id;
      await must("bağsız", api.post(`/api/workspace/accounts/${ids.SK}/entries`, { kind: "in", amount: "300", date: "2026-12-10", method: "cash", cashForce: true, similarOk: true, note: "bağsız" }));
      await lock(api, "2026-12-31");
      ids.SKF2 = (await must("SKF2", api.post("/api/workspace/invoices", { kind: "sale", accountId: ids.SK, issueDate: "2027-01-05", lines: [L("Hizmet", 300)], payment: pay, force: true }))).id;
      ids.IADE = (await must("iade", api.post("/api/workspace/invoices", { kind: "sale_return", originalId: ids.SKF, issueDate: "2027-01-10", lines: [{ originLineId: skf.lines[0].id, qty: 1 }], payment: {} }))).id;
      return ids;
    },
    async read(api, ids) {
      return { SKF: await readInv(api, ids.SKF), SKF2: await readInv(api, ids.SKF2), KSK: await readPlan(api, ids.KSK), cari: await readAcc(api, ids.SK), takvim: await dues(api) };
    },
  },
  ks352: {
    now: "2027-01-15",
    async build(api) {
      const ids = {};
      ids.C = (await must("cari", api.post("/api/workspace/accounts", { name: "Kemal Taksitli İade", type: "customer", registeredOn: "2026-10-01" }))).id;
      const f = await must("F", api.post("/api/workspace/invoices", { kind: "sale", accountId: ids.C, issueDate: "2026-12-01", lines: [{ ...L("Hizmet", 300), qty: 3 }], payment: { cash: [], cheques: [], endorse: [], rest: "installments", installments: { count: 3, firstDue: "2027-02-01", everyMonths: 1 } }, force: true }));
      ids.F = f.id;
      const inv = await must("F oku", api.get(`/api/workspace/invoices/${ids.F}`));
      ids.KART = inv.planId || inv.plan?.id;
      await must("tahsilat", api.post(`/api/workspace/accounts/${ids.C}/entries`, { kind: "in", amount: "300", date: "2026-12-10", method: "cash", cashForce: true, similarOk: true, note: "tahsilat" }));
      await lock(api, "2026-12-31");
      ids.IADE = (await must("iade", api.post("/api/workspace/invoices", { kind: "sale_return", originalId: ids.F, issueDate: "2027-01-10", lines: [{ originLineId: f.lines[0].id, qty: 1 }], payment: {} }))).id;
      return ids;
    },
    async read(api, ids) {
      return { F: await readInv(api, ids.F), KART: ids.KART ? await readPlan(api, ids.KART) : "kart yok", cari: await readAcc(api, ids.C) };
    },
  },
  k31: {
    now: "2027-01-15",
    async build(api) {
      const ids = {};
      ids.MH = (await must("cari", api.post("/api/workspace/accounts", { name: "Mahir Mahsup", type: "customer", registeredOn: "2026-10-01" }))).id;
      ids.MHF1 = (await must("MHF1", api.post("/api/workspace/invoices", { kind: "sale", accountId: ids.MH, issueDate: "2026-11-01", lines: [L("Hizmet", 10000)], payment: pay, force: true }))).id;
      await must("mb", api.post(`/api/workspace/accounts/${ids.MH}/entries`, { kind: "debt", amount: "10000", date: "2026-12-05", dueDate: "2027-03-31", similarOk: true, note: "mb" }));
      ids.MHF3 = (await must("MHF3", api.post("/api/workspace/invoices", { kind: "sale", accountId: ids.MH, issueDate: "2027-01-05", lines: [L("Hizmet", 10000)], payment: pay, force: true }))).id;
      ids.MHA = (await must("MHA", api.post("/api/workspace/invoices", { kind: "purchase", accountId: ids.MH, number: "KZ-A1", issueDate: "2027-01-06", lines: [L("Gider", 10000)], payment: pay, force: true }))).id;
      const side = process.env.MH_SIDE === "A" ? ["MHA", "MHF1"] : ["MHF1", "MHA"];
      await must("mahsup", api.post(`/api/workspace/invoices/${ids[side[0]]}/offsets`, { counterType: "invoice", counterId: ids[side[1]], amount: "10000", date: "2027-01-07", note: "mhm" }));
      await must("bağsız", api.post(`/api/workspace/accounts/${ids.MH}/entries`, { kind: "in", amount: "10000", date: "2026-11-20", method: "cash", cashForce: true, similarOk: true, note: "mhp" }));
      await lock(api, "2026-12-31");
      return ids;
    },
    async read(api, ids) {
      return { MHF1: await readInv(api, ids.MHF1), MHF3: await readInv(api, ids.MHF3), MHA: await readInv(api, ids.MHA), cari: await readAcc(api, ids.MH), takvim: await dues(api) };
    },
  },
  ks356: {
    now: "2027-02-01",
    async build(api) {
      const ids = {};
      ids.C = (await must("cari", api.post("/api/workspace/accounts", { name: "Sevgi Alış Mahsup", type: "customer", registeredOn: "2026-10-01" }))).id;
      ids.S1 = (await must("S1", api.post("/api/workspace/invoices", { kind: "sale", accountId: ids.C, issueDate: "2026-12-05", lines: [L("Hizmet", 400)], payment: { ...pay, dueDate: "2026-12-20" }, dueDate: "2026-12-20", force: true }))).id;
      ids.A1 = (await must("A1", api.post("/api/workspace/invoices", { kind: "purchase", accountId: ids.C, number: "AL-1", issueDate: "2026-12-10", lines: [L("Gider", 150)], payment: pay, force: true }))).id;
      await lock(api, "2026-12-31");
      ids.S2 = (await must("S2", api.post("/api/workspace/invoices", { kind: "sale", accountId: ids.C, issueDate: "2027-01-10", lines: [L("Hizmet", 300)], payment: { ...pay, dueDate: "2027-01-30" }, dueDate: "2027-01-30", force: true }))).id;
      const side = process.env.MH_SIDE === "A" ? ["A1", "S2"] : ["S2", "A1"];
      await must("mahsup", api.post(`/api/workspace/invoices/${ids[side[0]]}/offsets`, { counterType: "invoice", counterId: ids[side[1]], amount: "150", date: "2027-01-17", note: "mhm" }));
      return ids;
    },
    async read(api, ids) {
      return { S1: await readInv(api, ids.S1), S2: await readInv(api, ids.S2), A1: await readInv(api, ids.A1), cari: await readAcc(api, ids.C), takvim: await dues(api) };
    },
  },
};

const flat = (o, p = "") => Object.entries(o).flatMap(([k, v]) => (v && typeof v === "object" ? flat(v, `${p}${k}.`) : [[`${p}${k}`, v]]));
for (const [name, sc] of Object.entries(SCEN)) {
  if (only.length && !only.includes(name)) continue;
  const root = mkdtempSync(path.join(process.env.TMPDIR || tmpdir(), "k4b2-251-"));
  const dirs = { dataDir: path.join(root, "data"), backupDir: path.join(root, "backups") };
  const now = { time: `${sc.now}T12:00:00+03:00`, fixed: true };
  try {
    const old = await bootVersion(ESKI, { ...dirs, maxCompanies: 10, now, integrityScan: false });
    let ids;
    let before;
    try {
      const api = await old.login();
      ids = await sc.build(api);
      before = await sc.read(api, ids);
    } finally {
      await old.close();
    }
    const cur = await bootVersion(CURRENT, { ...dirs, maxCompanies: 10, now, integrityScan: false });
    let after;
    try {
      const api = await cur.login();
      after = await sc.read(api, ids);
    } finally {
      await cur.close();
    }
    console.log(`=== ${name}${process.env.MH_SIDE ? ` (MH_SIDE=${process.env.MH_SIDE})` : ""} — ${old.commit || ESKI} → bu ağaç; TZ=${process.env.TZ || "yerel"}`);
    const a = new Map(flat(after));
    for (const [key, value] of flat(before)) console.log(`  ${key}: 2.5.1 ${JSON.stringify(value)} → 2.5.2 ${JSON.stringify(a.get(key))}${JSON.stringify(value) === JSON.stringify(a.get(key)) ? "" : "   ← DEĞİŞTİ"}`);
  } catch (error) {
    console.log(`HATA ${name}: ${error.stack || error.message}`);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
}
