// 2.5.2 ana oturum — D4a2345 HM ek: devirsiz 100 bin veride Mutabakat (/api/workspace/ledger/integrity) yanıt GÖVDESİ (zaman alanları çıkarılmış), eski ↔ yeni farkının nedeni için.
// olc-mutabakat-hiz.mjs (d4a4/betik) ile aynı açılış; ölçüm değil, tek istek. Kullanım: OLCUM_PAROLA=… node olc-mutabakat-govde.mjs <kod kökü> <veri kopyası> <şimdi> <çıktı.json>
import { writeFileSync } from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";
process.env.HUKUK_LICENSE_URL ||= "http://127.0.0.1:9";
const [root, dir, nowText, out] = process.argv.slice(2);
const PASS = process.env.OLCUM_PAROLA;
const imp = rel => import(pathToFileURL(path.join(root, rel)).href);
const { createApp } = await imp("server/app.mjs");
const { createClient } = await imp("test/helpers.mjs");
const app = createApp({
  dataDir: path.join(dir, "data"), backupDir: path.join(dir, "backups"), logLevel: "silent", scheduleBackups: false,
  env: { HUKUK_ADMIN_PASSWORD: PASS, HUKUK_DATASET_AUTOSYNC: "0" }, license: { enforce: false, machineId: "0123456789abcdef0123456789abcdef" },
  startLicenseTimers: false, integrityScan: false, analysisWorker: false, now: nowText, moneyStrict: false,
});
const { port } = await app.listen(0, "127.0.0.1");
const client = createClient(`http://127.0.0.1:${port}`);
if ((await client.login("admin", PASS)).status !== 200) throw new Error("giriş");
const TIME = new Set(["durationMs", "ms", "at", "checkedAt", "generatedAt", "elapsedMs", "startedAt", "finishedAt", "log"]);
const strip = value => (Array.isArray(value) ? value.map(strip) : value && typeof value === "object" ? Object.fromEntries(Object.entries(value).filter(([k]) => !TIME.has(k)).map(([k, v]) => [k, strip(v)])) : value);
const res = await client.get("/api/workspace/ledger/integrity");
writeFileSync(out, JSON.stringify({ status: res.status, body: strip(res.data) }, null, 1));
console.log(`durum ${res.status} · ${out}`);
await app.close();
