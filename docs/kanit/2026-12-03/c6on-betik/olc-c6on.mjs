// Ç6-ÖN adım 9 HIZ (ders 47, 52, 53 (a); değişen yol): hazırlanmış durumun TAZE kopyasında (hiz-hazirla.mjs), tek süreç: Gelir Tablosu ve Bilanço. olc5.mjs (Ç6-HESAP tur 5) düzeni:
// her istek ilk (ısınma) ayrı + N tekrar (en iyi / ortanca / en kötü), olay döngüsü en çok, yanıtın sha256'sı (taban ↔ yeni aynı mı — eşdeğerlik), önbellek her istekten önce bozulur.
// Kullanım: node olc-c6on.mjs <kod kökü> <veri kopyası> <durum: kilitsiz|kilitli|fis|bulgu1> [tekrar=5]
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import path from "node:path";
import { monitorEventLoopDelay } from "node:perf_hooks";
import { pathToFileURL } from "node:url";

process.env.HUKUK_LICENSE_URL ||= "http://127.0.0.1:9";
const [root, dir, kip, repeatText = "5"] = process.argv.slice(2);
const repeat = Number(repeatText) || 5;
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
const r = v => Math.round(v * 10) / 10;
{
  const st = app.ledger.snapshots.state();
  if (st.pending) await app.ledger.snapshots.runPending();
  const s2 = app.ledger.snapshots.state();
  console.log(`kod ${root} · durum ${kip} · kilit ${s2.lock || "(yok)"} · kapsam ${s2.coverage || "(yok)"} · yük (başta) ${load()} · TZ ${process.env.TZ || "(yerel)"}`);
}
const client = createClient(`http://127.0.0.1:${port}`);
if ((await client.login("admin", PASS)).status !== 200) throw new Error("giriş");
const h = monitorEventLoopDelay({ resolution: 5 });
h.enable();
app.store.db.exec("CREATE TEMP TABLE IF NOT EXISTS c6on_olcum (n INTEGER)");
const bust = () => app.store.db.exec("INSERT INTO c6on_olcum VALUES (1)");
const sha = value => createHash("sha256").update(JSON.stringify(value)).digest("hex").slice(0, 16);
const FS = "/api/workspace/financial-statements";
const measure = async (label, url) => {
  const ms = [];
  const loop = [];
  let hash = "";
  let sample = "";
  for (let i = 0; i < repeat + 1; i += 1) {
    bust();
    h.reset();
    const s = performance.now();
    const res = await client.get(url);
    ms.push(performance.now() - s);
    loop.push(h.max / 1e6);
    if (res.status !== 200) throw new Error(`${label} ${res.status} ${JSON.stringify(res.data).slice(0, 300)}`);
    const one = sha(res.data);
    if (!hash) {
      hash = one;
      const d = res.data.data;
      sample = JSON.stringify({ kesinDegil: d.kesinDegil.map(x => x.kod), bilgi: d.bilgi?.map(x => x.kod) || null, dnk: d.subtotals?.donemNetKari ?? d.hesaplanmis?.donemNetKari?.tutarMinor ?? null });
    } else if (one !== hash) throw new Error(`${label}: tekrarda yanıt değişti`);
  }
  const rest = ms.slice(1).sort((a, b) => a - b);
  console.log(`  ${kip} ${label}: ilk ${r(ms[0])} · en iyi ${r(rest[0])} · ortanca ${r(rest[Math.floor(rest.length / 2)])} · en kötü ${r(rest.at(-1))} ms · olay döngüsü en çok ${r(Math.max(...loop.slice(1)))} ms (n=${rest.length}) · özet ${hash} · ${sample}`);
};
const okumalar = [
  ["Bilanço 2026-10-08", `${FS}/balance-sheet?date=2026-10-08`],
  ["GT yıl 2026", `${FS}/income-statement?from=2026-01-01&to=2026-10-08`],
  ["GT ikinci yarı 2026", `${FS}/income-statement?from=2026-07-01&to=2026-10-08`],
];
if (kip !== "kilitsiz") okumalar.push(["GT ilk yarı 2026", `${FS}/income-statement?from=2026-01-01&to=2026-06-30`]);
for (const [label, url] of okumalar) await measure(label, url);
console.log(`  bellek (rss) ${Math.round(process.memoryUsage().rss / 1048576)} MB · yük (sonda) ${load()}`);
await app.close?.();
process.exit(0);
