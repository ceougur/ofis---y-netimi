// Tanı (kabul ölçümü DEĞİL): Dönem Kilidi konmuş temiz-100k'da (kilit altında yazılmış iadelerin payı kartlarda TUTULUR — B 259'un dolu dalı) Cari Listesi ve WhatsApp alıcı
// listesi süresi; düzeltmeli kodda tutulan paylı kart sayısı. Kullanım: node kilitli-olc.mjs <kod kökü> <TAZE veri kopyası> <çıktı.json> <kilit günü>
import { writeFileSync } from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { monitorEventLoopDelay } from "node:perf_hooks";
import { createHash } from "node:crypto";

process.env.HUKUK_LICENSE_URL ||= "http://127.0.0.1:9";
const [root, dir, outFile, lockDay] = process.argv.slice(2);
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
const out = { kod: root, kilit: lockDay, olcum: {} };
let s = performance.now();
const lock = await client.put("/api/admin/period-lock", { lockedUntil: lockDay, force: true });
out.kilitKoy = { status: lock.status, ms: Math.round(performance.now() - s), ileti: lock.status === 200 ? "" : JSON.stringify(lock.data).slice(0, 300) };
console.log("kilit", JSON.stringify(out.kilitKoy));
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
