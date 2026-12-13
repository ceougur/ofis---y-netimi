// YANIT DÖKÜMÜ (ölçüm değil): mahsuplu okumaların yanıtları — olc-p2.mjs'in özet farkının okunması (ders 6). Kaynak: 2.5.3 P2 + P2b hız kabulü (13.12.2026, ana oturum; ders 47 / 52 / 53 (a)) — KDV mahsubu / KDV Özeti / devir ön denetimi ve planı (P2: vat-carry yürüyüşü, preflight,
// plan, plan-reader, iletiler, general-ledger, routes/tax, routes/devir; P2b: K−2, açılış artığı, kalemsiz iade bölmesi). olc-p4b.mjs'in açılış / ölçüm / devir adımları AYNEN;
// okuma listesi KDV yolları. Akış: devirsiz okumalar (mahsupsuz) → 72 ay mahsup (her biri ayrı süre) → devirsiz okumalar (mahsuplu) → ön izleme → kuru koşu → ön izleme → takas →
// yeniden açılış → devirli okumalar. Aynı betik TABAN ve YENİ ağaçta (ABBA).
// Kullanım: node olc-p2.mjs <kod kökü> <veri kopyası (TAZE temiz-100k)> <çıktı.json>
import { readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { monitorEventLoopDelay } from "node:perf_hooks";
import { createHash } from "node:crypto";

process.env.HUKUK_LICENSE_URL ||= "http://127.0.0.1:9";
const [root, dir, outFile] = process.argv.slice(2);
if (!root || !dir || !outFile) throw new Error("kullanım: node olc-p2.mjs <kod kökü> <veri kopyası> <çıktı.json>");
const PASS = "Kapi-Olcum-2026!"; // temiz-100k'yı üreten aracın SABİT test parolası (olc-k8.mjs ile aynı)
const load = () => readFileSync("/proc/loadavg", "utf8").trim().split(" ").slice(0, 3).join(" ");
const out = { kod: root, yukBasta: load(), olcum: {} };
console.log(`kod ${root} · TZ ${process.env.TZ} · yük ${load()}`);
const { createApp } = await import(pathToFileURL(path.join(root, "server", "app.mjs")).href);
const { createClient } = await import(pathToFileURL(path.join(root, "test", "helpers.mjs")).href);
const { accountMovements } = await import(pathToFileURL(path.join(root, "server", "lib", "account-movements.mjs")).href);
const loop = monitorEventLoopDelay({ resolution: 5 });
loop.enable();
const open = async () => {
  loop.reset();
  const s = performance.now();
  const app = createApp({
    dataDir: path.join(dir, "data"), backupDir: path.join(dir, "backups"), logLevel: "silent", scheduleBackups: false,
    env: { HUKUK_ADMIN_PASSWORD: PASS, HUKUK_DATASET_AUTOSYNC: "0" }, license: { enforce: false, machineId: "0123456789abcdef0123456789abcdef" },
    startLicenseTimers: false, integrityScan: false, analysisWorker: false, now: { time: "2027-01-10T12:00:00+03:00", fixed: true }, moneyStrict: false,
  });
  const { port } = await app.listen(0, "127.0.0.1");
  const client = createClient(`http://127.0.0.1:${port}`);
  if ((await client.login("admin", PASS)).status !== 200) throw new Error("giriş");
  return { app, client, ms: Math.round(performance.now() - s), loop: Math.round(loop.max / 1e6) };
};
const body = res => (res.data && typeof res.data === "object" && res.data.ok === true ? res.data.data : res.data);
const strip = value => (Array.isArray(value) ? value.map(strip) : value && typeof value === "object" ? Object.fromEntries(Object.entries(value).filter(([key]) => !/(^at$|At$|Ms$|^ms$|duration|elapsed|checkedAt|generatedAt|took|^an$|^now$)/i.test(key)).map(([key, v]) => [key, strip(v)])) : value);
const sha = value => createHash("sha256").update(typeof value === "string" ? value : JSON.stringify(strip(value))).digest("hex").slice(0, 16);
const median = list => list.slice().sort((a, b) => a - b)[Math.floor(list.length / 2)];
const rowsOf = data => (Array.isArray(data?.rows) ? data.rows.length : Array.isArray(data?.items) ? data.items.length : null);
let { app, client, ms: acilisMs, loop: acilisLoop } = await open();
out.olcum.acilisDevirsiz = { ms: [acilisMs], medyan: acilisMs, donguEnCok: acilisLoop };
console.log(`açılış (devirsiz) ${acilisMs} ms · döngü ${acilisLoop} · sürüm ${app.store.get("PRAGMA user_version").user_version}`);
const measure = async (tag, url, { binary = false } = {}) => {
  const ms = [], loops = [], shas = new Set();
  let status = 0, satir = null;
  for (let i = 0; i < 3; i += 1) {
    loop.reset();
    const s0 = performance.now();
    const res = binary ? await client.raw("GET", url) : await client.get(url);
    ms.push(Math.round(performance.now() - s0));
    loops.push(Math.round(loop.max / 1e6));
    status = res.status;
    const data = binary ? `${res.status}:${res.buffer.length} bayt` : body(res);
    satir = binary ? null : rowsOf(data);
    shas.add(binary ? data : sha(data));
  }
  out.olcum[tag] = { status, ms, ilk: ms[0], medyan: median(ms), donguEnCok: Math.max(...loops), ozet: [...shas].join("|"), satir, url };
  console.log(`${tag}: ${status} · ms ${ms.join(" / ")} (medyan ${median(ms)}) · döngü en çok ${Math.max(...loops)} · özet ${[...shas].join("|")} · satır ${satir}`);
};
const READS = [
  ["kdvOzetiTum", "/api/workspace/report-center/kdv-ozeti?preset=all"],
  ["kdvOzeti2026", "/api/workspace/report-center/kdv-ozeti?from=2026-01-01&to=2026-12-31"],
  ["vergiOdemesi", "/api/workspace/tax"],
  ["mahsupListesi", "/api/workspace/tax/vat-offset"],
  ["mahsupOnIzleme202612", "/api/workspace/tax/vat-offset?month=2026-12"],
  ["mahsupOnIzleme202701", "/api/workspace/tax/vat-offset?month=2027-01"],
  ["siraylaPlan2026", "/api/workspace/tax/vat-offset/sequential?year=2026"],
];
out.mahsup = 0;
{
  const ms = [], loops = [], codes = {};
  for (let i = 0; i < 72; i += 1) {
    const month = `${2021 + Math.floor(i / 12)}-${String((i % 12) + 1).padStart(2, "0")}`;
    loop.reset();
    const s0 = performance.now();
    const res = await client.post("/api/workspace/tax/vat-offset", { month });
    ms.push(Math.round(performance.now() - s0));
    loops.push(Math.round(loop.max / 1e6));
    codes[res.status] = (codes[res.status] || 0) + 1;
    if (res.status === 200) out.mahsup += 1;
  }
  out.olcum.mahsupYazimi = { ms, toplam: ms.reduce((a, b) => a + b, 0), medyan: median(ms), enCok: Math.max(...ms), donguEnCok: Math.max(...loops), kodlar: codes };
  console.log(`mahsup: ${out.mahsup} ay yazıldı · toplam ${out.olcum.mahsupYazimi.toplam} ms · medyan ${median(ms)} · en çok ${Math.max(...ms)} · döngü en çok ${Math.max(...loops)} · kodlar ${JSON.stringify(codes)}`);
}
const dump = {};
for (const [tag, url] of READS) dump[tag] = body(await client.get(url));
writeFileSync(outFile, JSON.stringify(strip(dump), null, 1));
console.log("döküm yazıldı", outFile);
await app.close();
process.exit(0);
