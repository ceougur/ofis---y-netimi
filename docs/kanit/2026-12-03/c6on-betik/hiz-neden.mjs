// Ç6-ÖN HIZ yan denetimi: bulgu1 ölçüm durumunda (temiz-100k + 2.5.1 fişi + kilit geri) Bilanço'nun ve Gelir Tablosu'nun Kural Değişikliği Farkı nedenini ve
// Yönetim'in planını yazar — Gelir Tablosu özetinin tabanla aynı çıkmasının nedeni (KALAN yalnız bilanço hesaplarında mı?) okunur. Kullanım: node hiz-neden.mjs <kod kökü> <veri kopyası>
import path from "node:path";
import { pathToFileURL } from "node:url";
process.env.HUKUK_LICENSE_URL ||= "http://127.0.0.1:9";
const [root, dir] = process.argv.slice(2);
const { createApp } = await import(pathToFileURL(path.join(root, "server", "app.mjs")).href);
const { createClient } = await import(pathToFileURL(path.join(root, "test", "helpers.mjs")).href);
const PASS = "Kapi-Olcum-2026!";
const app = createApp({
  dataDir: path.join(dir, "data"), backupDir: path.join(dir, "backups"), logLevel: "silent", scheduleBackups: false,
  env: { HUKUK_ADMIN_PASSWORD: PASS, HUKUK_DATASET_AUTOSYNC: "0" }, license: { enforce: false, machineId: "0123456789abcdef0123456789abcdef" },
  startLicenseTimers: false, integrityScan: false, analysisWorker: false, now: "2026-10-08T12:00:00+03:00", moneyStrict: false,
});
const { port } = await app.listen(0, "127.0.0.1");
if (app.ledger.snapshots.state().pending) await app.ledger.snapshots.runPending();
const client = createClient(`http://127.0.0.1:${port}`);
if ((await client.login("admin", PASS)).status !== 200) throw new Error("giriş");
const FS = "/api/workspace/financial-statements";
const kf = d => (d.kesinDegil || []).filter(x => /kural/.test(x.kod));
for (const [ad, url] of [["Bilanço 2026-10-08", `${FS}/balance-sheet?date=2026-10-08`], ["GT 2026", `${FS}/income-statement?from=2026-01-01&to=2026-10-08`], ["GT 2. yarı", `${FS}/income-statement?from=2026-07-01&to=2026-10-08`]]) {
  const res = await client.get(url);
  console.log(`${ad}: ${res.status} · kural nedeni ${JSON.stringify(kf(res.data.data)).slice(0, 1500)}`);
}
const plan = await client.get("/api/admin/ledger/rule-diff-correction");
console.log(`Yönetim planı: ${plan.status} ${JSON.stringify(plan.data).slice(0, 1500)}`);
await app.close?.();
process.exit(0);
