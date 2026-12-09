// DALGA 2 — iki yolun YENİDEN ÖLÇÜMÜ (ana oturum, 09.12.2026; KAYIT 05.12 19:10 'DALGA 2 HIZ KABUL': devir ön izlemesi yön tutarsız, Dönem Kilidi kaldır +50–100 ms tek yön).
// Program olc-d4c4b.mjs'in (docs/kanit/2026-12-05/d4c4-betik/) açılış ve ön izleme bölümünden AYNEN; yalnız iki yol, N örnek.
// Kullanım: node olc-iki.mjs <kod kökü> <veri kopyası (TAZE)> <çıktı.json> [N=11]
import { readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { monitorEventLoopDelay } from "node:perf_hooks";
import { pathToFileURL } from "node:url";

process.env.HUKUK_LICENSE_URL ||= "http://127.0.0.1:9";
const [root, dir, outFile, nText = "11"] = process.argv.slice(2);
const N = Number(nText) || 11;
const load = () => readFileSync("/proc/loadavg", "utf8").trim().split(" ").slice(0, 3).join(" ");
const out = { kod: root, n: N, yukBasta: load() };
const { createApp } = await import(pathToFileURL(path.join(root, "server", "app.mjs")).href);
const { createClient } = await import(pathToFileURL(path.join(root, "test", "helpers.mjs")).href);
// Veri tools/kapi-olcum.mjs'in ürettiği temiz-100k: yönetici parolası o aracın SABİT test parolasıdır (olc-d4c4b.mjs ile aynı; veri üretilirken yazıldı —
// 09.12 ilk koşu OLCUM_PAROLA ile 401 verdi: yeni parola yalnız boş veride kullanıcı oluştururken uygulanıyor).
const PASS = "Kapi-Olcum-2026!";
const app = createApp({
  dataDir: path.join(dir, "data"), backupDir: path.join(dir, "backups"), logLevel: "silent", scheduleBackups: false,
  env: { HUKUK_ADMIN_PASSWORD: PASS, HUKUK_DATASET_AUTOSYNC: "0" }, license: { enforce: false, machineId: "0123456789abcdef0123456789abcdef" },
  startLicenseTimers: false, integrityScan: false, analysisWorker: false, now: { time: "2027-01-10T12:00:00+03:00", fixed: true }, moneyStrict: false,
});
const { port } = await app.listen(0, "127.0.0.1");
const client = createClient(`http://127.0.0.1:${port}`);
const giris = await client.login("admin", PASS);
if (giris.status !== 200) throw new Error(`giriş ${giris.status}`);
const call = (method, url, body) => (method === "GET" ? client.get(url) : client[method.toLowerCase()](url, body));
const h = monitorEventLoopDelay({ resolution: 5 });
h.enable();
const r = v => Math.round(v * 10) / 10;
const median = list => [...list].sort((a, b) => a - b)[Math.floor(list.length / 2)];
async function once(method, url, body) {
  h.reset();
  const s = performance.now();
  const res = await call(method, url, body);
  return { status: res.status, ms: r(performance.now() - s), loop: r(h.max / 1e6), data: res.data };
}
// 1) Devir ön izlemesi (kilitsiz) × N — olc-d4c4b.mjs preview() ile aynı istek ve bekleme
const pms = [];
let ploop = 0;
const durumlar = new Set();
for (let i = 0; i < N; i += 1) {
  h.reset();
  const s = performance.now();
  const started = await call("POST", "/api/admin/devir/preview", { company: "sirket-001", cutoff: "2026-12-31", option: "borc-alacak" });
  if (started.status !== 200) throw new Error(`ön izleme ${started.status} ${JSON.stringify(started.data).slice(0, 300)}`);
  let job;
  for (;;) {
    job = (await call("GET", `/api/admin/devir/preview/${started.data.data.id}`)).data.data;
    if (job.state !== "running") break;
    await new Promise(resolve => setTimeout(resolve, 100));
  }
  pms.push(r(performance.now() - s));
  ploop = Math.max(ploop, r(h.max / 1e6));
  durumlar.add(job.state || "OKUNAMADI");
}
out.onIzleme = { ms: pms, medyan: median(pms), olayDongusuEnCokMs: ploop, durum: [...durumlar] };
// 2) Dönem Kilidi koy / kaldır × N (kaldır ölçülen yol; koy da yazılır)
const koy = [];
const kaldir = [];
const st = new Set();
let kloop = 0;
for (let i = 0; i < N; i += 1) {
  const a = await once("PUT", "/api/admin/period-lock", { lockedUntil: "2026-06-30" });
  const b = await once("PUT", "/api/admin/period-lock", { lockedUntil: "" });
  koy.push(a.ms);
  kaldir.push(b.ms);
  st.add(`${a.status}/${b.status}`);
  kloop = Math.max(kloop, b.loop);
}
out.kilitKoy = { ms: koy, medyan: median(koy) };
out.kilitKaldir = { ms: kaldir, medyan: median(kaldir), olayDongusuEnCokMs: kloop, durum: [...st] };
out.yukSonda = load();
writeFileSync(outFile, JSON.stringify(out, null, 1));
console.log(`ön izleme medyan ${out.onIzleme.medyan} · kilit kaldır medyan ${out.kilitKaldir.medyan} · durum ${out.onIzleme.durum} ${out.kilitKaldir.durum} · yük ${out.yukBasta} → ${out.yukSonda}`);
await app.close?.();
process.exit(0);
