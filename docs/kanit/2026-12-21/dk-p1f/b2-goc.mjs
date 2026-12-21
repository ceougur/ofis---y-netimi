// dk-p1f (b): göç 68 varyantları. v2.5.2'nin GERÇEK koduyla (ayrı worktree) yazılan dosya → <kök>'ün kodu açar; aynı işlemler <kök>'te sıfırdan (canlı).
// Kullanım: node b2-goc.mjs <kök> <v252 kökü> <hücre>
import { mkdtempSync, mkdirSync } from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";
process.env.HUKUK_LICENSE_URL = "http://127.0.0.1:9";
const [root, v252, only] = process.argv.slice(2).map((v, i) => (i < 2 ? path.resolve(v) : v));
const { ADMIN_PASSWORD, createClient } = await import(pathToFileURL(path.join(root, "test/helpers.mjs")).href);
const { apiOf } = await import(pathToFileURL(path.join(root, "test/guvenilirlik/surumler.mjs")).href);
const LICENSE = { enforce: false, machineId: "0123456789abcdef0123456789abcdef" };
const NOW = { time: process.env.DK_NOW || "2027-02-15T10:00:00+03:00", fixed: false };
async function boot(codeRoot, dirs, current) {
  const { createApp } = await import(pathToFileURL(path.join(codeRoot, "server/app.mjs")).href);
  const strict = current ? { moneyStrict: true, gateVerify: true, legacyCasePayments: true, legacyTableTransfer: true } : {};
  const app = createApp({ ...dirs, logLevel: "silent", scheduleBackups: false, env: { HUKUK_ADMIN_PASSWORD: ADMIN_PASSWORD, HUKUK_DATASET_AUTOSYNC: "0", HUKUK_LICENSE_URL: "http://127.0.0.1:9" }, license: LICENSE, startLicenseTimers: false, now: NOW, integrityScan: false, ...strict });
  const a = await app.listen(0, "127.0.0.1");
  const c = createClient(`http://127.0.0.1:${a.port}`);
  const r = await c.login("admin", ADMIN_PASSWORD);
  if (r.status !== 200) throw new Error("login " + r.status);
  return { app, api: apiOf(c), store: app.store, close: () => app.close() };
}
const kurus = v => Math.round((Number(v) || 0) * 100);
const pay = { cash: [], cheques: [], endorse: [], rest: "open" };
const bekle = () => new Promise(r => setTimeout(r, 15));
const ok = async (l, p) => { const r = await p; if (!(r.status >= 200 && r.status < 300)) throw new Error(`${l}: ${r.status} ${JSON.stringify(r.data).slice(0, 300)}`); return r.data; };
const lockTo = async (api, day) => { await bekle(); await ok("kilit", api.put("/api/admin/period-lock", { lockedUntil: day, force: true })); await bekle(); };
async function kur(api, ad, diger = 0) {
  const ids = { R: [] };
  ids.C = (await ok("cari", api.post("/api/workspace/accounts", { name: ad, type: "customer", registeredOn: "2026-09-01" }))).id;
  if (diger) ids.D = (await ok("D", api.post("/api/workspace/invoices", { kind: "sale", accountId: ids.C, issueDate: "2026-11-01", lines: [{ name: "Eski", qty: 1, unitPrice: diger, discountRate: 0, vatRate: 0 }], payment: pay, force: true, cashForce: true }))).id;
  const f = await ok("F", api.post("/api/workspace/invoices", { kind: "sale", accountId: ids.C, issueDate: "2026-12-01", lines: [{ name: "Hizmet", qty: 3, unitPrice: 300, discountRate: 0, vatRate: 0 }], payment: { ...pay, rest: "installments", installments: { count: 3, firstDue: "2027-02-01" } }, force: true, cashForce: true }));
  ids.F = f.id; ids.P = f.planId || f.plan?.id; ids.line = f.lines?.[0]?.id || (await ok("f", api.get(`/api/workspace/invoices/${ids.F}`))).lines[0].id;
  return ids;
}
const iade = async (api, ids, date) => { ids.R.push((await ok("iade", api.post("/api/workspace/invoices", { kind: "sale_return", accountId: ids.C, originalId: ids.F, issueDate: date, lines: [{ originLineId: ids.line, qty: 1 }], payment: {}, force: true, cashForce: true }))).id); };
const iptal = (api, id) => ok("iptal", api.post(`/api/workspace/invoices/${id}/cancel`, { reason: "deneme" }));
const bagsiz = (api, ids, date, amount) => ok("bağsız", api.post(`/api/workspace/accounts/${ids.C}/entries`, { kind: "in", amount: String(amount), date, method: "cash", cashForce: true, similarOk: true }));
const borc = (api, ids, date, amount) => ok("borç", api.post(`/api/workspace/accounts/${ids.C}/entries`, { kind: "debt", amount: String(amount), date, note: "Ek borç" }));
const kartT = (api, ids, date, amount) => ok("kart tahsilatı", api.post(`/api/workspace/plans/${ids.P}/entries`, { kind: "in", amount: String(amount), method: "cash", date, cashForce: true }));
async function oku(api, store, ids) {
  const plan = await ok("kart", api.get(`/api/workspace/plans/${ids.P}`));
  const items = plan.items || plan.plan?.items || [];
  const inv = await ok("fatura", api.get(`/api/workspace/invoices/${ids.F}`));
  const acc = (await ok("cari", api.get(`/api/workspace/accounts/${ids.C}`))).totals;
  const odeme = id => JSON.parse(store.get("SELECT payment_json AS j FROM invoices WHERE id = ?", id)?.j || "{}");
  return {
    toplam: kurus(store.get("SELECT total FROM plans WHERE id = ?", ids.P)?.total),
    acikTaksit: items.filter(i => kurus(i.remaining) > 0).map(i => `${i.dueDate}:${kurus(i.remaining)}`).join(" "),
    kalan: kurus((plan.totals || plan.plan?.totals || {}).remaining), f: kurus("ownOpen" in inv ? inv.ownOpen : inv.open), bakiye: kurus(acc.balance), gecikmis: kurus(acc.overdueDebt),
    kayit: ids.R.map(r => { const p = odeme(r); const l = p.heldCutItems?.[ids.P]; return Array.isArray(l) ? l.map(x => `${x.dueDate}:${kurus(x.take)}`).join(" ") : `yok${p.heldReplay ? "+aday" : ""}${p.heldLegacy ? "+legacy" : ""}`; }),
    gunluk: (() => { try { return store.all("SELECT summary FROM integrity_log WHERE action = 'repair' AND tables = 'invoices' ORDER BY rowid").map(r => r.summary); } catch { return ["okunamadı"]; } })(),
  };
}
const CELLS = {
  // V1: bağsız para iadeden SONRA (yazılış ve tarih) — iade yazıldığında karta dışarıdan para yoktu
  V1: async api => { const ids = await kur(api, "DK V1 Sonra Bagsiz"); await lockTo(api, "2026-12-31"); await iade(api, ids, "2027-01-10"); await bagsiz(api, ids, "2027-01-15", 300); return ids; },
  // V2: bağsız 05.01 (o an tek borç kart → t1), iade 10.01, SONRA elle borç 02.01 tarihli (bağsız ona kayar; güncelleme anında karta dışarıdan para yok)
  V2: async api => { const ids = await kur(api, "DK V2 Kayan Bagsiz"); await lockTo(api, "2026-12-31"); await bagsiz(api, ids, "2027-01-05", 300); await iade(api, ids, "2027-01-10"); await borc(api, ids, "2027-01-02", 300); return ids; },
  // V3: kart tahsilatı kilitten sonra 05.01 + iade 10.01 (dışarıdan para yok; olay sırası)
  V3: async api => { const ids = await kur(api, "DK V3 Kart Tahsilat"); await lockTo(api, "2026-12-31"); await kartT(api, ids, "2027-01-05", 300); await iade(api, ids, "2027-01-10"); return ids; },
  // V4: G8 + iade iptal (bağsız t1, D, iade, iptal)
  V4: async api => { const ids = await kur(api, "DK V4 Iptal"); await bagsiz(api, ids, "2026-12-10", 300); await ok("D", api.post("/api/workspace/invoices", { kind: "sale", accountId: ids.C, issueDate: "2026-12-11", lines: [{ name: "D", qty: 1, unitPrice: 1000, discountRate: 0, vatRate: 0 }], payment: pay, force: true, cashForce: true })); await lockTo(api, "2026-12-31"); await iade(api, ids, "2027-01-10"); await iade(api, ids, "2027-01-20"); await iptal(api, ids.R[0]); return ids; },
  // V5: G8 + kilit sonradan kaldırılır (kilidi kaldırılmış dosya)
  V5: async api => { const ids = await kur(api, "DK V5 Kilit Kalkti"); await bagsiz(api, ids, "2026-12-10", 300); await ok("D", api.post("/api/workspace/invoices", { kind: "sale", accountId: ids.C, issueDate: "2026-12-11", lines: [{ name: "D", qty: 1, unitPrice: 1000, discountRate: 0, vatRate: 0 }], payment: pay, force: true, cashForce: true })); await lockTo(api, "2026-12-31"); await iade(api, ids, "2027-01-10"); await lockTo(api, ""); return ids; },
  // V6: bağsız kilitten SONRA ama iadeden ÖNCE (05.01), iade 10.01
  V6: async api => { const ids = await kur(api, "DK V6 Once Bagsiz"); await lockTo(api, "2026-12-31"); await bagsiz(api, ids, "2027-01-05", 300); await iade(api, ids, "2027-01-10"); return ids; },
  // V7: V6 + ikinci iade 20.01 + ilk iade iptal
  V7: async api => { const ids = await kur(api, "DK V7 Once Bagsiz Iptal"); await lockTo(api, "2026-12-31"); await bagsiz(api, ids, "2027-01-05", 300); await iade(api, ids, "2027-01-10"); await iade(api, ids, "2027-01-20"); await iptal(api, ids.R[0]); return ids; },
  // V8: avans: kart tahsilatı 1.000 'Fazlasını Avans Yaz' öncesi yok; bunun yerine bağsız 1.200 (kartı tamamen kapatır + 300 avans) kilitten önce, iade 10.01
  V8: async api => { const ids = await kur(api, "DK V8 Fazla Bagsiz"); await bagsiz(api, ids, "2026-12-10", 1200); await lockTo(api, "2026-12-31"); await iade(api, ids, "2027-01-10"); return ids; },
  // V5b: V5 (kilit kaldırılmış) — açıldıktan SONRA bağsız tahsilat silinir (AFTER)
  V5b: async api => { const ids = await kur(api, "DK V5b Kilit Kalkti Sil"); ids.B = (await bagsiz(api, ids, "2026-12-10", 300)).id; await ok("D", api.post("/api/workspace/invoices", { kind: "sale", accountId: ids.C, issueDate: "2026-12-11", lines: [{ name: "D", qty: 1, unitPrice: 1000, discountRate: 0, vatRate: 0 }], payment: pay, force: true, cashForce: true })); await lockTo(api, "2026-12-31"); await iade(api, ids, "2027-01-10"); await lockTo(api, ""); return ids; },
};
const AFTER = { V5b: async (api, ids, store) => { const id = store.get("SELECT id FROM account_entries WHERE account_id = ? AND kind = 'in' ORDER BY rowid LIMIT 1", ids.C)?.id; await ok("bağsız sil", api.del(`/api/workspace/accounts/${ids.C}/entries/${id}?cashForce=1`)); } };
const out = {};
const base = process.env.TMPDIR || "/tmp";
for (const name of Object.keys(CELLS).filter(n => !only || only.split(",").includes(n))) {
  try {
    const d1 = mkdtempSync(path.join(base, "dkp1f-goc-")); const dirs1 = { dataDir: path.join(d1, "data"), backupDir: path.join(d1, "b") }; mkdirSync(dirs1.dataDir, { recursive: true });
    let a = await boot(v252, dirs1, false); let ids;
    try { ids = await CELLS[name](a.api); out[name] = { v252: await oku(a.api, a.store, ids) }; } finally { await a.close(); }
    a = await boot(root, dirs1, true);
    try { out[name].goc = await oku(a.api, a.store, ids); if (AFTER[name]) { await AFTER[name](a.api, ids, a.store); out[name].gocSonra = await oku(a.api, a.store, ids); } } finally { await a.close(); }
    if (AFTER[name]) { const d3 = mkdtempSync(path.join(base, "dkp1f-v252s-")); const dirs3 = { dataDir: path.join(d3, "data"), backupDir: path.join(d3, "b") }; mkdirSync(dirs3.dataDir, { recursive: true });
      const b = await boot(v252, dirs3, false); try { const i3 = await CELLS[name](b.api); await AFTER[name](b.api, i3, b.store); out[name].v252Sonra = await oku(b.api, b.store, i3); } finally { await b.close(); } }
    a = await boot(root, dirs1, true);
    try { out[name].goc2 = (await oku(a.api, a.store, ids)).gunluk.length; } finally { await a.close(); }
    const d2 = mkdtempSync(path.join(base, "dkp1f-canli-")); const dirs2 = { dataDir: path.join(d2, "data"), backupDir: path.join(d2, "b") }; mkdirSync(dirs2.dataDir, { recursive: true });
    a = await boot(root, dirs2, true);
    try { const ids2 = await CELLS[name](a.api); out[name].canli = await oku(a.api, a.store, ids2); if (AFTER[name]) { await AFTER[name](a.api, ids2, a.store); out[name].canliSonra = await oku(a.api, a.store, ids2); } } finally { await a.close(); }
  } catch (e) { out[name] = { ...(out[name] || {}), error: String(e.stack || e).slice(0, 600) }; }
}
console.log(JSON.stringify(out, null, 1));
