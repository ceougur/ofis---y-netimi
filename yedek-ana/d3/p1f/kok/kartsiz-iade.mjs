// Ana oturum yeniden üretimi: 2.5.2'de (gerçek kod) kilit varken yazılmış, taksit kartı OLMAYAN faturanın iadesi → <kök> açınca Mutabakat Günlüğü cümlesi.
// Kullanım: node kartsiz-iade.mjs <kök> <v252 kökü> <geçici klasör>
import { mkdirSync } from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";
process.env.HUKUK_LICENSE_URL = "http://127.0.0.1:9";
const [root, v252, tmp] = process.argv.slice(2).map(v => path.resolve(v));
const { ADMIN_PASSWORD, createClient } = await import(pathToFileURL(path.join(root, "test/helpers.mjs")).href);
const { apiOf } = await import(pathToFileURL(path.join(root, "test/guvenilirlik/surumler.mjs")).href);
const LICENSE = { enforce: false, machineId: "0123456789abcdef0123456789abcdef" };
const NOW = { time: process.env.DK_NOW || "2027-02-15T10:00:00+03:00", fixed: false };
async function boot(codeRoot, dirs, current) {
  const { createApp } = await import(pathToFileURL(path.join(codeRoot, "server/app.mjs")).href + "?" + codeRoot);
  const strict = current ? { moneyStrict: true, gateVerify: true, legacyCasePayments: true, legacyTableTransfer: true } : {};
  const app = createApp({ ...dirs, logLevel: "silent", scheduleBackups: false, env: { HUKUK_ADMIN_PASSWORD: ADMIN_PASSWORD, HUKUK_DATASET_AUTOSYNC: "0", HUKUK_LICENSE_URL: "http://127.0.0.1:9" }, license: LICENSE, startLicenseTimers: false, now: NOW, integrityScan: false, ...strict });
  const a = await app.listen(0, "127.0.0.1");
  const c = createClient(`http://127.0.0.1:${a.port}`);
  const r = await c.login("admin", ADMIN_PASSWORD);
  if (r.status !== 200) throw new Error("login " + r.status);
  return { app, api: apiOf(c), store: app.store, close: () => app.close() };
}
const pay = { cash: [], cheques: [], endorse: [], rest: "open" };
const bekle = () => new Promise(r => setTimeout(r, 15));
const ok = async (l, p) => { const r = await p; if (!(r.status >= 200 && r.status < 300)) throw new Error(`${l}: ${r.status} ${JSON.stringify(r.data).slice(0, 300)}`); return r.data; };
const lockTo = async (api, day) => { await bekle(); await ok("kilit", api.put("/api/admin/period-lock", { lockedUntil: day, force: true })); await bekle(); };
const dirs = { dataDir: path.join(tmp, "data"), backupDir: path.join(tmp, "b") };
mkdirSync(dirs.dataDir, { recursive: true });
const out = {};
let a = await boot(v252, dirs, false);
const ids = {};
try {
  ids.C = (await ok("cari", a.api.post("/api/workspace/accounts", { name: "Kartsiz Iade Deneme", type: "customer", registeredOn: "2026-09-01" }))).id;
  const f = await ok("F", a.api.post("/api/workspace/invoices", { kind: "sale", accountId: ids.C, issueDate: "2026-12-01", lines: [{ name: "Hizmet", qty: 3, unitPrice: 300, discountRate: 0, vatRate: 0 }], payment: pay, force: true, cashForce: true }));
  ids.F = f.id; ids.line = f.lines?.[0]?.id || (await ok("f", a.api.get(`/api/workspace/invoices/${ids.F}`))).lines[0].id;
  await lockTo(a.api, "2026-12-31");
  ids.R = (await ok("iade", a.api.post("/api/workspace/invoices", { kind: "sale_return", accountId: ids.C, originalId: ids.F, issueDate: "2027-01-10", lines: [{ originLineId: ids.line, qty: 1 }], payment: {}, force: true, cashForce: true }))).id;
  const row = a.store.get("SELECT plan_id AS p, payment_json AS j FROM invoices WHERE id = ?", ids.F);
  out.v252 = { faturaKarti: row.p || "(yok)", iadeOdeme: JSON.parse(a.store.get("SELECT payment_json AS j FROM invoices WHERE id = ?", ids.R).j), bakiye: (await ok("c", a.api.get(`/api/workspace/accounts/${ids.C}`))).totals?.balance };
} finally { await a.close(); }
a = await boot(root, dirs, true);
try {
  out.acilis = {
    iadeOdeme: JSON.parse(a.store.get("SELECT payment_json AS j FROM invoices WHERE id = ?", ids.R).j),
    gunluk: (() => { try { return a.store.all("SELECT action, tables, summary FROM integrity_log ORDER BY rowid").filter(r => /iade/i.test(r.summary || "")).map(r => `${r.action}/${r.tables}: ${r.summary}`); } catch (e) { return ["okunamadı: " + e.message]; } })(),
    bakiye: (await ok("c", a.api.get(`/api/workspace/accounts/${ids.C}`))).totals?.balance,
  };
} finally { await a.close(); }
console.log(JSON.stringify(out, null, 1));
