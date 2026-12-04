// BKT-2 hız ölçümü (ders 53 (a)): S-GRT-1'in değiştirdiği okuma yolları — Grup Özeti (Tahsilat sütunu), Grup Bazında Tahsilat ve Gecikme, Cari Bazında Tahsilat
// (tanımı değişmedi; çapraz karşılaştırma için). Temiz 100 bin satırlık verinin TAZE kopyası; önce / sonra aynı kopya düzeniyle.
// Kullanım: flock -x <olcum.lock> node olc-bkt2.mjs <kod kökü> <veri kopyası> [tekrar=5]
import { readFileSync } from "node:fs";
import path from "node:path";
import { monitorEventLoopDelay } from "node:perf_hooks";
import { pathToFileURL } from "node:url";

process.env.HUKUK_LICENSE_URL ||= "http://127.0.0.1:9";
const [root, dir, repeatText = "5"] = process.argv.slice(2);
const repeat = Number(repeatText) || 5;
const load = () => readFileSync("/proc/loadavg", "utf8").trim().split(" ").slice(0, 3).join(" ");
console.log(`kod ${root} · veri ${dir} · yük (başta) ${load()}`);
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
const counts = app.store.get("SELECT (SELECT COUNT(*) FROM accounts WHERE deleted_at IS NULL) AS a, (SELECT COUNT(*) FROM account_entries) AS e, (SELECT COUNT(*) FROM plan_entries) AS pe, (SELECT COUNT(*) FROM plan_groups) AS g");
console.log(`veri: ${counts.a} cari, ${counts.e} cari satırı, ${counts.pe} taksit hareketi, ${counts.g} grup`);
const h = monitorEventLoopDelay({ resolution: 5 });
h.enable();
const r = v => Math.round(v * 10) / 10;
const PATHS = [
  ["Grup Özeti (Bu Yıl)", "/api/workspace/accounts/group-summary?period=range&from=2026-01-01&to=2026-12-31&status=all"],
  ["Grup Özeti (Bugün)", "/api/workspace/accounts/group-summary?period=today&status=all"],
  ["Grup Bazında Tahsilat ve Gecikme (Bu Yıl)", "/api/workspace/report-center/grup-tahsilat-gecikme?from=2026-01-01&to=2026-12-31"],
  ["Cari Bazında Tahsilat (Bu Yıl)", "/api/workspace/report-center/cari-tahsilat?from=2026-01-01&to=2026-12-31"],
];
const times = Object.fromEntries(PATHS.map(([label]) => [label, []]));
const loops = Object.fromEntries(PATHS.map(([label]) => [label, []]));
const shape = {};
for (const [, url] of PATHS) await client.get(url); // ısınma
for (let i = 0; i < repeat; i += 1) {
  for (const [label, url] of PATHS) {
    h.reset();
    const s = performance.now();
    const res = await client.get(url);
    const ms = performance.now() - s;
    if (res.status !== 200) throw new Error(`${label}: ${res.status}`);
    times[label].push(ms);
    loops[label].push(h.max / 1e6);
    const data = res.data?.data ?? res.data;
    shape[label] = data?.totals ? `TOPLAM Tahsilat ${data.totals.collected?.total ?? "—"}` : `${data?.total ?? "?"} satır · TOPLAM ${JSON.stringify((data?.footer || data?.footers?.[0] || []).filter(Boolean).slice(0, 4))}`;
  }
}
const median = list => [...list].sort((a, b) => a - b)[Math.floor(list.length / 2)];
for (const [label] of PATHS) console.log(`  ${label}: ortanca ${r(median(times[label]))} ms (${times[label].map(r).join(" / ")}) · olay döngüsü en çok ${r(Math.max(...loops[label]))} ms · ${shape[label]}`);
console.log(`yük (sonda) ${load()}`);
await app.close();
