// D4a TUR 11 — İş 7 ek (ders 53 (a)): devirsiz 100 bin dosyada Nakit Akış Projeksiyonu ve Alacak Yaşlandırma (reconcileReceivables'ı çağıran iki yol) — verilen kodla,
// her yol 1 ısınma + 6 ölçüm. Veri kopyası salt okunur kullanılır (yalnız ölçüm parolası yazılır). Kullanım: OLCUM_PAROLA=<geçici> node nakit-hiz.mjs <kod kökü> <veri kopyası>
import path from "node:path";
import { readFileSync } from "node:fs";
import { pathToFileURL } from "node:url";
import { DatabaseSync } from "node:sqlite";
import { createHash } from "node:crypto";
process.env.HUKUK_LICENSE_URL ||= "http://127.0.0.1:9";
const [root, dir] = process.argv.slice(2);
const PASS = process.env.OLCUM_PAROLA;
const load = () => readFileSync("/proc/loadavg", "utf8").trim().split(" ").slice(0, 3).join(" ");
{
  const { hashPassword } = await import(pathToFileURL(path.join(root, "server", "lib", "passwords.mjs")).href);
  const db = new DatabaseSync(path.join(dir, "data", "destekofis.sqlite"));
  db.prepare("UPDATE users SET password_hash = ? WHERE username = 'admin'").run(hashPassword(PASS));
  db.close();
}
const { createApp } = await import(pathToFileURL(path.join(root, "server", "app.mjs")).href);
const { createClient } = await import(pathToFileURL(path.join(root, "test", "helpers.mjs")).href);
const app = createApp({
  dataDir: path.join(dir, "data"), backupDir: path.join(dir, "backups"), logLevel: "silent", scheduleBackups: false,
  env: { HUKUK_ADMIN_PASSWORD: PASS, HUKUK_DATASET_AUTOSYNC: "0" }, license: { enforce: false, machineId: "0123456789abcdef0123456789abcdef" },
  startLicenseTimers: false, integrityScan: false, analysisWorker: false, now: "2026-12-20T12:00:00+03:00", moneyStrict: false,
});
const { port } = await app.listen(0, "127.0.0.1");
const client = createClient(`http://127.0.0.1:${port}`);
if ((await client.login("admin", PASS)).status !== 200) throw new Error("giriş");
const urls = {
  nakitAkisi: "/api/workspace/overview/nakit-akisi?overdue=1&from=2026-01-01&to=2027-12-31",
  alacakYaslandirma: "/api/workspace/report-center/alacak-yaslandirma",
};
console.log(`kod ${root} · TZ ${process.env.TZ} · yük ${load()} · devir satırı yoklaması planı: ${app.store.all("EXPLAIN QUERY PLAN SELECT 1 AS found FROM account_entries WHERE devir_run <> '' LIMIT 1").map(row => row.detail).join(" / ")}`);
for (const [ad, url] of Object.entries(urls)) {
  const ms = [];
  let digest = "";
  for (let i = 0; i < 7; i += 1) {
    const s = performance.now();
    const res = await client.get(url);
    const t = Math.round(performance.now() - s);
    if (res.status !== 200) throw new Error(`${ad} ${res.status}`);
    if (i > 0) ms.push(t);
    digest = createHash("sha256").update(JSON.stringify(res.data)).digest("hex").slice(0, 16);
  }
  const sorted = [...ms].sort((a, b) => a - b);
  console.log(`${ad}: ms ${ms.join(" / ")} · medyan ${(sorted[2] + sorted[3]) / 2} · en az ${sorted[0]} · özet ${digest}`);
}
console.log(`yük (sonda) ${load()}`);
await app.close();
process.exit(0);
