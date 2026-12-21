// Tanı (kabul ölçümü DEĞİL): WhatsApp alıcı listesinin (all: true) CPU profili — hangi işlev zamanı yiyor.
// Kullanım: node prof-wa.mjs <kod kökü> <veri kopyası> <çıktı öneki>
import { writeFileSync } from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { Session } from "node:inspector/promises";

process.env.HUKUK_LICENSE_URL ||= "http://127.0.0.1:9";
const [root, dir, outPrefix] = process.argv.slice(2);
const PASS = "Kapi-Olcum-2026!";
const { createApp } = await import(pathToFileURL(path.join(root, "server", "app.mjs")).href);
const { createClient } = await import(pathToFileURL(path.join(root, "test", "helpers.mjs")).href);
const app = createApp({
  dataDir: path.join(dir, "data"), backupDir: path.join(dir, "backups"), logLevel: "silent", scheduleBackups: false,
  env: { HUKUK_ADMIN_PASSWORD: PASS, HUKUK_DATASET_AUTOSYNC: "0" }, license: { enforce: false, machineId: "0123456789abcdef0123456789abcdef" },
  startLicenseTimers: false, integrityScan: false, analysisWorker: false, now: { time: "2027-01-10T12:00:00+03:00", fixed: true }, moneyStrict: false,
});
const { port } = await app.listen(0, "127.0.0.1");
const client = createClient(`http://127.0.0.1:${port}`);
if ((await client.login("admin", PASS)).status !== 200) throw new Error("giriş");
// ısınma (önbellekler dolsun)
let s = performance.now();
let res = await client.post("/api/workspace/whatsapp/targets", { all: true, kind: "message", status: "active" });
console.log("isinma", res.status, Math.round(performance.now() - s), "ms");
const session = new Session();
session.connect();
await session.post("Profiler.enable");
await session.post("Profiler.setSamplingInterval", { interval: 500 });
await session.post("Profiler.start");
s = performance.now();
res = await client.post("/api/workspace/whatsapp/targets", { all: true, kind: "message", status: "active" });
const ms = Math.round(performance.now() - s);
const { profile } = await session.post("Profiler.stop");
console.log("profil", res.status, ms, "ms");
writeFileSync(`${outPrefix}.cpuprofile`, JSON.stringify(profile));
// özet: kendi süresi ve kapsayıcı süre (özyineleme tek sayılır), işlev anahtarı = ad + dosya:satır
const nodes = new Map(profile.nodes.map(n => [n.id, n]));
const parent = new Map();
for (const n of profile.nodes) for (const c of n.children || []) parent.set(c, n.id);
const key = n => `${n.callFrame.functionName || "(anon)"} ${n.callFrame.url.replace(/^.*\/(server|node_modules)\//, "$1/")}:${n.callFrame.lineNumber + 1}`;
const self = new Map();
const incl = new Map();
const deltas = profile.timeDeltas;
let total = 0;
for (let i = 0; i < profile.samples.length; i++) {
  const dt = (deltas[i + 1] ?? deltas[i] ?? 0) / 1000;
  total += dt;
  let id = profile.samples[i];
  const leaf = nodes.get(id);
  self.set(key(leaf), (self.get(key(leaf)) || 0) + dt);
  const seen = new Set();
  while (id !== undefined) {
    const k = key(nodes.get(id));
    if (!seen.has(k)) { seen.add(k); incl.set(k, (incl.get(k) || 0) + dt); }
    id = parent.get(id);
  }
}
const top = (m, n) => [...m.entries()].sort((a, b) => b[1] - a[1]).slice(0, n).map(([k, v]) => `${v.toFixed(0).padStart(7)} ms  ${(100 * v / total).toFixed(1).padStart(5)}%  ${k}`).join("\n");
const text = `toplam örnek süresi ${total.toFixed(0)} ms (istek ${ms} ms)\n\n== KENDİ SÜRESİ (ilk 30) ==\n${top(self, 30)}\n\n== KAPSAYICI SÜRE (ilk 60) ==\n${top(incl, 60)}\n`;
writeFileSync(`${outPrefix}.txt`, text);
console.log(text);
await app.close?.();
process.exit(0);
