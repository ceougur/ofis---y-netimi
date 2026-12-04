// D4a TUR 6 devirsiz eşdeğerlik + hız (TUR 5'in olc-esdeger.mjs'inden; bu turun değiştirdiği okuma yolları eklendi — KDV Özeti, stok raporları, Cari Listesi, Vade Takip,
// cari kartları, Cari Bazında / Taksit Tahsilatları): bu turun değiştirdiği okuma yollarının yanıtı (zaman alanları hariç sha256) ve süresi (ms; her yol 1 soğuk + 3 sıcak).
// Yollar: Ana Defter (tam / 2026), Mutabakat, türetme (süzgeçsiz / 40 cari / 40 evrak), Şüpheli Alacaklar raporu, şüpheli kaydı olan carilerin kartı + şüpheli listesi,
// evrak listesi + 40 evrak kartı, Banka Genel Bakış, Hesabı Atanmamış Eski Hareketler, 519 beklenen (ledger-opening). Olay döngüsü en çok (perf_hooks).
// Kullanım: OLCUM_PAROLA=… node olc-esdeger.mjs <kod kökü> <veri kopyası> <şimdi> <çıktı.json>
import { createHash } from "node:crypto";
import { writeFileSync } from "node:fs";
import path from "node:path";
import { monitorEventLoopDelay, performance } from "node:perf_hooks";
import { pathToFileURL } from "node:url";

process.env.HUKUK_LICENSE_URL ||= "http://127.0.0.1:9";
const [root, dir, nowText, out] = process.argv.slice(2);
const PASS = process.env.OLCUM_PAROLA;
const imp = rel => import(pathToFileURL(path.join(root, rel)).href);
const { createApp } = await imp("server/app.mjs");
const { createClient } = await imp("test/helpers.mjs");
const { registerLedgerRoutes } = await imp("server/routes/ledger.mjs");
const { createRouter } = await imp("server/lib/router.mjs");
const { createPeriod } = await imp("server/lib/period.mjs");
const { createClock } = await imp("server/lib/clock.mjs");
const openStart = performance.now();
const app = createApp({
  dataDir: path.join(dir, "data"), backupDir: path.join(dir, "backups"), logLevel: "silent", scheduleBackups: false,
  env: { HUKUK_ADMIN_PASSWORD: PASS, HUKUK_DATASET_AUTOSYNC: "0" }, license: { enforce: false, machineId: "0123456789abcdef0123456789abcdef" },
  startLicenseTimers: false, integrityScan: false, analysisWorker: false, now: nowText, moneyStrict: false,
});
const { port } = await app.listen(0, "127.0.0.1");
const acilisMs = Math.round(performance.now() - openStart); // açılış (göçler dahil — temiz-100k şema 45: eski kod 46–59, yeni kod 46–63)
const client = createClient(`http://127.0.0.1:${port}`);
if ((await client.login("admin", PASS)).status !== 200) throw new Error("giriş");
const TIME = new Set(["durationMs", "ms", "at", "checkedAt", "generatedAt", "elapsedMs", "startedAt", "finishedAt", "log"]);
const strip = value => (Array.isArray(value) ? value.map(strip) : value && typeof value === "object" ? Object.fromEntries(Object.entries(value).filter(([k]) => !TIME.has(k)).map(([k, v]) => [k, strip(v)])) : value);
const digest = value => {
  const text = JSON.stringify(strip(value));
  return { sha: createHash("sha256").update(text).digest("hex").slice(0, 16), bytes: text.length };
};
const result = { acilisMs, load: (await import("node:fs")).readFileSync("/proc/loadavg", "utf8").trim(), yollar: {} };
const loop = monitorEventLoopDelay({ resolution: 5 });
const timed = async (label, fn, reps = 13) => {
  const times = [];
  let last;
  loop.reset();
  loop.enable();
  for (let i = 0; i < reps; i += 1) {
    const t0 = performance.now();
    last = await fn();
    times.push(Math.round(performance.now() - t0));
  }
  loop.disable();
  result.yollar[label] = { ...last, soguk: times[0], sicakMedyan: [...times.slice(1)].sort((a, b) => a - b)[Math.floor((times.length - 1) / 2)] ?? times[0], donguEnCokMs: Math.round(loop.max / 1e6) };
};
const get = url => async () => {
  const res = await client.get(url);
  return { status: res.status, ...digest(res.data) };
};
const rc = (id, q = "") => get(`/api/workspace/report-center/${id}${q}`);
// 2.5.2 ana oturum — TUR 6–11 birleşiminde KDV Özeti (tümü) +%12 kuşkusunun dar ölçümü: üç yol, 13 tekrar (ilk soğuk), tüm süreler yazılır.
const all = {};
for (const [label, fn] of [["KDV Özeti (tümü)", rc("kdv-ozeti", "?from=2000-01-01&to=2099-12-31")], ["KDV Özeti (2026)", rc("kdv-ozeti", "?from=2026-01-01&to=2026-12-31")], ["Cari Bazında Tahsilat (2026)", rc("cari-tahsilat", "?from=2026-01-01&to=2026-12-31")]]) {
  const times = [];
  let last;
  for (let i = 0; i < 13; i += 1) {
    const t0 = performance.now();
    last = await fn();
    times.push(Math.round(performance.now() - t0));
  }
  const warm = times.slice(1).sort((a, b) => a - b);
  all[label] = { ...last, times, sicakMedyan: warm[Math.floor(warm.length / 2)], sicakEnAz: warm[0] };
}
result.yollar = all;
result.loadEnd = (await import("node:fs")).readFileSync("/proc/loadavg", "utf8").trim();
(await import("node:fs")).writeFileSync(out, JSON.stringify(result, null, 1));
await app.close?.();
process.exit(0);
