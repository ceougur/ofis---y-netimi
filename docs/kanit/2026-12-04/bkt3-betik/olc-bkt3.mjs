// BKT-3 hız ölçümü (iş 6): Cari Listesi (Tahsilat Dönemi Bu Yıl ± 'Bu Dönemde Ödeme Yapanlar') ve Grup Özeti (± işaret) — temiz-100k kopyası.
// Kullanım: node olc-bkt3.mjs <kod kökü> <veri kopyası> <etiket> [tekrar=7]   (ölçüm kilidinin İÇİNDE çağrılır)
import { readFileSync } from "node:fs";
import path from "node:path";
import { monitorEventLoopDelay } from "node:perf_hooks";
import { pathToFileURL } from "node:url";

process.env.HUKUK_LICENSE_URL ||= "http://127.0.0.1:9";
const [root, dir, tag, repeatText = "7"] = process.argv.slice(2);
const repeat = Number(repeatText) || 7;
const load = () => readFileSync("/proc/loadavg", "utf8").trim().split(" ").slice(0, 3).join(" ");
const { createApp } = await import(pathToFileURL(path.join(root, "server", "app.mjs")).href);
const { createClient } = await import(pathToFileURL(path.join(root, "test", "helpers.mjs")).href);
const PASS = "Kapi-Olcum-2026!";
const app = createApp({
  dataDir: path.join(dir, "data"), backupDir: path.join(dir, "backups"), logLevel: "silent", scheduleBackups: false,
  env: { HUKUK_ADMIN_PASSWORD: PASS, HUKUK_DATASET_AUTOSYNC: "0" }, license: { enforce: false, machineId: "0123456789abcdef0123456789abcdef" },
  startLicenseTimers: false, integrityScan: false, analysisWorker: false, now: "2026-10-08T12:00:00+03:00", moneyStrict: false,
});
const { port } = await app.listen(0, "127.0.0.1");
const client = createClient(`http://127.0.0.1:${port}`);
if ((await client.login("admin", PASS)).status !== 200) throw new Error("giriş");
const counts = app.store.get("SELECT (SELECT COUNT(*) FROM accounts WHERE deleted_at IS NULL) AS a, (SELECT COUNT(*) FROM account_entries) AS e, (SELECT COUNT(*) FROM plan_entries) AS pe, (SELECT COUNT(*) FROM plan_entries WHERE opening = 1) AS op");
const h = monitorEventLoopDelay({ resolution: 5 });
h.enable();
const PATHS = [
  ["Liste Bu Yıl", "/api/workspace/accounts?status=active&period=range&from=2026-01-01&to=2026-12-31&limit=300&offset=0"],
  ["Liste Bu Yıl + Ödeme Yapanlar", "/api/workspace/accounts?status=active&period=range&from=2026-01-01&to=2026-12-31&paid=1&limit=300&offset=0"],
  ["Grup Özeti Bu Yıl", "/api/workspace/accounts/group-summary?status=active&period=range&from=2026-01-01&to=2026-12-31"],
  ["Grup Özeti Bu Yıl + Ödeme Yapanlar", "/api/workspace/accounts/group-summary?status=active&period=range&from=2026-01-01&to=2026-12-31&paid=1"],
];
const res = Object.fromEntries(PATHS.map(([label]) => [label, []]));
const loops = Object.fromEntries(PATHS.map(([label]) => [label, 0]));
const sums = {};
for (const [, url] of PATHS) await client.get(url); // ısınma
for (let i = 0; i < repeat; i += 1) {
  for (const [label, url] of PATHS) {
    h.reset();
    const s = performance.now();
    const r = await client.get(url);
    res[label].push(performance.now() - s);
    loops[label] = Math.max(loops[label], h.max / 1e6);
    if (r.status !== 200) throw new Error(`${label}: ${r.status}`);
    const t = (r.data?.data || r.data)?.totals;
    sums[label] = t ? `${t.collected?.total} · ${t.collectedCount} cari · ${t.count}` : "?";
  }
}
const med = arr => {
  const s = [...arr].sort((a, b) => a - b);
  return Math.round(s[Math.floor(s.length / 2)] * 10) / 10;
};
console.log(`ÖLÇÜM ${tag} · ${counts.a} cari, ${counts.e} cari satırı, ${counts.pe} kart satırı (${counts.op} açılış) · yük ${load()}`);
for (const [label] of PATHS) console.log(`  ${tag} | ${label} | ortanca ${med(res[label])} ms | en çok ${Math.round(Math.max(...res[label]))} ms | olay döngüsü en çok ${Math.round(loops[label])} ms | toplam ${sums[label]}`);
await app.close();
process.exit(0);
