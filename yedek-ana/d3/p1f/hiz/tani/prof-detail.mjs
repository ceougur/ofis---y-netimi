// Tanı (kabul ölçümü DEĞİL): WhatsApp alıcı listesinin (all: true) CPU profili — hangi işlev zamanı yiyor.
// Kullanım: node prof-wa.mjs <kod kökü> <veri kopyası> <çıktı öneki>
import { writeFileSync } from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { Session } from "node:inspector/promises";

process.env.HUKUK_LICENSE_URL ||= "http://127.0.0.1:9";
const [root, dir, outPrefix] = process.argv.slice(2);
const PASS = "Kapi-Olcum-2026!";
const { createApp } = await import(pathToFileURL(path.join(root, "server", "app.mjs")).href);
const { createClient } = await import(pathToFileURL(path.join(root, "test", "helpers.mjs")).href);
const app = createApp({
  dataDir: path.join(dir, "data"), backupDir: path.join(dir, "backups"), logLevel: "silent", scheduleBackups: false,
  env: { HUKUK_ADMIN_PASSWORD: PASS, HUKUK_DATASET_AUTOSYNC: "0" }, license: { enforce: false, machineId: "0123456789abcdef0123456789abcdef" },
  startLicenseTimers: false, integrityScan: false, analysisWorker: false, now: { time: "2027-01-10T12:00:00+03:00", fixed: true }, moneyStrict: false,
});
const { port } = await app.listen(0, "127.0.0.1");
const client = createClient(`http://127.0.0.1:${port}`);
if ((await client.login("admin", PASS)).status !== 200) throw new Error("giriş");
const store = app.store || app.context?.store; const stat = new Map(); for (const m of ["get","all","run"]) { const orig = store[m].bind(store); store[m] = (sql, ...a) => { const t = performance.now(); try { return orig(sql, ...a); } finally { const k = m + " " + String(sql).replace(/\s+/g, " ").slice(0, 230); const e = stat.get(k) || { n: 0, ms: 0 }; e.n++; e.ms += performance.now() - t; stat.set(k, e); } }; }
let s = performance.now();
const big = store.get("SELECT account_id AS id, COUNT(*) AS n FROM plans GROUP BY account_id ORDER BY n DESC LIMIT 1");
const call = () => client.get(`/api/workspace/accounts/${big.id}`);
let res = await call(); await call();
console.log("isinma", res.status, Math.round(performance.now() - s), "ms");
stat.clear();
s = performance.now();
const ts = []; for (let k = 0; k < 5; k++) { stat.clear(); const t0 = performance.now(); res = await call(); ts.push(Math.round(performance.now() - t0)); }
console.log("sureler", ts.join(","), "kart", big.n);
console.log("olcum", res.status, Math.round(performance.now() - s), "ms");
const rows = [...stat.entries()].sort((a, b) => b[1].ms - a[1].ms).slice(0, 15);
const text = rows.map(([k, e]) => `${e.ms.toFixed(0).padStart(7)} ms ${String(e.n).padStart(6)} çağrı  ${k}`).join("\n");
writeFileSync(`${outPrefix}-sql.txt`, text);
console.log(text);
await app.close?.();
process.exit(0);
