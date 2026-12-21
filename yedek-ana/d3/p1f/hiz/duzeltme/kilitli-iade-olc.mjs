// Tanı (kabul ölçümü DEĞİL): temiz-100k + Dönem Kilidi 31.12.2026 + kilit ALTINDA yazılmış N satış iadesi (taksitli faturalara, birer adet) → B 259'un dolu dalı (tutulan paylı kartlar).
// Aynı adımlar her kodda (seçim rowid sırasıyla — belirlenimci). Kullanım: node kilitli-iade-olc.mjs <kod kökü> <TAZE veri kopyası> <çıktı.json> <N>
import { writeFileSync } from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { monitorEventLoopDelay } from "node:perf_hooks";
import { createHash } from "node:crypto";

process.env.HUKUK_LICENSE_URL ||= "http://127.0.0.1:9";
const [root, dir, outFile, nText] = process.argv.slice(2);
const N = Number(nText) || 200;
const PASS = "Kapi-Olcum-2026!";
const { createApp } = await import(pathToFileURL(path.join(root, "server", "app.mjs")).href);
const { createClient } = await import(pathToFileURL(path.join(root, "test", "helpers.mjs")).href);
const loop = monitorEventLoopDelay({ resolution: 5 });
loop.enable();
const app = createApp({
  dataDir: path.join(dir, "data"), backupDir: path.join(dir, "backups"), logLevel: "silent", scheduleBackups: false,
  env: { HUKUK_ADMIN_PASSWORD: PASS, HUKUK_DATASET_AUTOSYNC: "0" }, license: { enforce: false, machineId: "0123456789abcdef0123456789abcdef" },
  startLicenseTimers: false, integrityScan: false, analysisWorker: false, now: { time: "2027-01-10T12:00:00+03:00", fixed: true }, moneyStrict: false,
});
const { port } = await app.listen(0, "127.0.0.1");
const client = createClient(`http://127.0.0.1:${port}`);
if ((await client.login("admin", PASS)).status !== 200) throw new Error("giriş");
const ZAMAN = /(^|_)(at|time|created|updated|generated|now)$|At$|Time$/i;
const sha = value => createHash("sha256").update(JSON.stringify(JSON.parse(JSON.stringify(value, (key, v) => (ZAMAN.test(key) ? undefined : v))))).digest("hex").slice(0, 16);
const body = res => (res.data && typeof res.data === "object" && res.data.ok === true ? res.data.data : res.data);
const out = { kod: root, n: N, olcum: {} };
const lock = await client.put("/api/admin/period-lock", { lockedUntil: "2026-12-31", force: true });
if (lock.status !== 200) throw new Error(`kilit ${lock.status} ${JSON.stringify(lock.data).slice(0, 200)}`);
const store = app.store;
// Taksitli, etkin, iadesiz satış faturaları (31.12.2026 ve öncesi) — rowid sırasıyla ilk N
const rows = store.all(`SELECT i.id FROM invoices i WHERE i.kind = 'sale' AND i.status = 'issued' AND i.plan_id <> '' AND i.issue_date <= '2026-12-31'
  AND NOT EXISTS (SELECT 1 FROM invoices r WHERE r.original_id = i.id) ORDER BY i.rowid LIMIT ?`, N * 2);
let yazilan = 0;
const hatalar = [];
for (const row of rows) {
  if (yazilan >= N) break;
  const detail = body(await client.get(`/api/workspace/invoices/${row.id}`));
  const line = (detail?.lines || []).find(item => Number(item.qty) >= 1);
  if (!line) continue;
  const res = await client.post("/api/workspace/invoices", { kind: "sale_return", originalId: row.id, issueDate: "2027-01-10", lines: [{ originLineId: line.id, qty: 1 }], payment: {}, force: true, cashForce: true });
  if (res.status >= 200 && res.status < 300) yazilan++;
  else if (hatalar.length < 5) hatalar.push(`${res.status} ${JSON.stringify(res.data).slice(0, 160)}`);
}
out.iade = { aday: rows.length, yazilan, hatalar };
console.log("iade", JSON.stringify(out.iade));
const inv = app.context.invoices;
if (inv.keptPlanIds) {
  const kept = [...inv.keptPlanIds()];
  let dolu = 0;
  for (const id of kept) if (inv.ownCardHeld(id)) dolu++;
  out.tutulan = { kart: kept.length, dolu };
  console.log("tutulan", JSON.stringify(out.tutulan));
}
async function olc(ad, fn, n = 3) {
  const sureler = [];
  let dongu = 0;
  let son = null;
  for (let i = 0; i < n; i++) {
    loop.reset();
    const t = performance.now();
    const res = await fn();
    sureler.push(Math.round(performance.now() - t));
    dongu = Math.max(dongu, Math.round(loop.max / 1e6));
    if (res.status < 200 || res.status >= 300) throw new Error(`${ad}: ${res.status}`);
    son = body(res);
  }
  out.olcum[ad] = { sureler, medyan: [...sureler].sort((a, b) => a - b)[Math.floor(n / 2)], dongu, sha: sha(son) };
  console.log(ad, JSON.stringify(out.olcum[ad]));
}
await olc("cariListesi", () => client.get("/api/workspace/accounts"));
await olc("waMesaj", () => client.post("/api/workspace/whatsapp/targets", { all: true, kind: "message", status: "active" }));
writeFileSync(outFile, JSON.stringify(out, null, 1));
await app.close?.();
process.exit(0);
