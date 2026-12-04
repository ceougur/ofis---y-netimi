// BKT-3 hız ölçümü — ANA OTURUM (ders 53 (a); ajanın olc-bkt3.mjs'inden bağımsız yazıldı): S-BKT2-1 = A'nın değiştirdiği okuma yolları — Cari Listesi
// (Tahsilat kartı + satırları, Excel açılışı dahil) ve Grup Özeti; her biri ödeme yapanlar süzgeciyle ve süzgeçsiz. Temiz 100 bin verinin TAZE kopyası.
// Kullanım: özel ölçüm kilidi altında node olc-bkt3-ana.mjs <kod kökü> <veri kopyası> [tekrar=7]
import { readFileSync } from "node:fs";
import path from "node:path";
import { monitorEventLoopDelay } from "node:perf_hooks";
import { pathToFileURL } from "node:url";

process.env.HUKUK_LICENSE_URL ||= "http://127.0.0.1:9";
const [root, dir, repeatText = "7"] = process.argv.slice(2);
const repeat = Number(repeatText) || 7;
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
const Y = "period=range&from=2026-01-01&to=2026-12-31";
const PATHS = [
  ["Cari Listesi (Bu Yıl)", `/api/workspace/accounts?limit=5000&status=all&${Y}`],
  ["Cari Listesi (Bu Yıl + Ödeme Yapanlar)", `/api/workspace/accounts?limit=5000&status=all&${Y}&paid=1`],
  ["Grup Özeti (Bu Yıl)", `/api/workspace/accounts/group-summary?${Y}&status=all`],
  ["Grup Özeti (Bu Yıl + Ödeme Yapanlar)", `/api/workspace/accounts/group-summary?${Y}&status=all&paid=1`],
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
    shape[label] = `Tahsilat ${data?.totals?.collected?.total ?? "—"} · ${data?.totals?.collectedCount ?? "—"} cari · satır ${Array.isArray(data?.accounts) ? data.accounts.length : (Array.isArray(data?.groups) ? data.groups.length + " grup" : "?")}`;
  }
}
const median = list => [...list].sort((a, b) => a - b)[Math.floor(list.length / 2)];
for (const [label] of PATHS) console.log(`  ${label}: ortanca ${r(median(times[label]))} ms (${times[label].map(r).join(" / ")}) · olay döngüsü en çok ${r(Math.max(...loops[label]))} ms · ${shape[label]}`);
console.log(`yük (sonda) ${load()}`);
await app.close();
