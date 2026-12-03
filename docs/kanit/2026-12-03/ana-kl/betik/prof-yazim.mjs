// 2.5.2 ana oturum — kilit birleşimi hız kabulü: cari YAZIM yolunun (Borç Yaz, cari nakit tahsilatı) CPU profili, taban ↔ yeni AYNI betik.
// Amaç: kabul.sh'de görülen +~30 ms'nin hangi işlevde olduğunu bulmak (ölçüm değil — çözümleme; ders 52 gereği paylaşılan kilitle koşar, süre kabul kanıtı sayılmaz).
// Kullanım: node prof-yazim.mjs <kod kökü> <veri kopyası> <çıktı .txt> [tekrar=8]
import { writeFileSync } from "node:fs";
import path from "node:path";
import { Session } from "node:inspector/promises";
import { pathToFileURL } from "node:url";

process.env.HUKUK_LICENSE_URL ||= "http://127.0.0.1:9";
const [root, dir, out, repeatText = "8"] = process.argv.slice(2);
const repeat = Number(repeatText) || 8;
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
const store = app.store;
const busiest = store.get("SELECT account_id AS id, COUNT(*) AS n FROM account_entries GROUP BY account_id ORDER BY n DESC LIMIT 1");
const other = (store.get("SELECT id FROM accounts WHERE deleted_at IS NULL AND type = 'customer' ORDER BY rowid LIMIT 1 OFFSET 10") || store.get("SELECT id FROM accounts WHERE deleted_at IS NULL AND type = 'customer' ORDER BY rowid LIMIT 1")).id;
const debt = i => client.post(`/api/workspace/accounts/${other}/entries`, { kind: "debt", amount: "1", date: "2026-10-08", note: `prof ${i}` });
const cash = i => client.post(`/api/workspace/accounts/${busiest.id}/entries`, { kind: "in", amount: "1", date: "2026-10-08", method: "cash", note: `prof ${i}`, cashForce: true });
for (let i = 0; i < 2; i += 1) { await debt(`isınma ${i}`); await cash(`isınma ${i}`); }
const session = new Session();
session.connect();
await session.post("Profiler.enable");
await session.post("Profiler.setSamplingInterval", { interval: 100 });
await session.post("Profiler.start");
const times = { debt: [], cash: [] };
for (let i = 0; i < repeat; i += 1) {
  let s = performance.now();
  const a = await debt(i);
  times.debt.push(performance.now() - s);
  s = performance.now();
  const b = await cash(i);
  times.cash.push(performance.now() - s);
  if (a.status !== 200 || b.status !== 200) throw new Error(`yazım ${a.status} / ${b.status}`);
}
const { profile } = await session.post("Profiler.stop");
session.disconnect();
await app.close();
// Öz süre (self) işlev başına: örnek sayısı × örnekler arası süre.
const byId = new Map(profile.nodes.map(node => [node.id, node]));
const self = new Map();
const deltas = profile.timeDeltas;
for (let i = 0; i < profile.samples.length; i += 1) {
  const node = byId.get(profile.samples[i]);
  const f = node.callFrame;
  const key = `${f.functionName || "(anonim)"} · ${(f.url || "").replace(/^file:\/\/.*?\/(server|test|node_modules)\//, "$1/")}:${f.lineNumber + 1}`;
  self.set(key, (self.get(key) || 0) + (deltas[i] || 0) / 1000);
}
// Kapsayıcı (total) süre: her örnekte yığındaki her işleve bir kez.
const parent = new Map();
for (const node of profile.nodes) for (const child of node.children || []) parent.set(child, node.id);
const total = new Map();
for (let i = 0; i < profile.samples.length; i += 1) {
  const seen = new Set();
  let id = profile.samples[i];
  while (id !== undefined) {
    const f = byId.get(id).callFrame;
    const key = `${f.functionName || "(anonim)"} · ${(f.url || "").replace(/^file:\/\/.*?\/(server|test|node_modules)\//, "$1/")}:${f.lineNumber + 1}`;
    if (!seen.has(key)) { seen.add(key); total.set(key, (total.get(key) || 0) + (deltas[i] || 0) / 1000); }
    id = parent.get(id);
  }
}
const r = v => Math.round(v * 10) / 10;
const median = list => [...list].sort((a, b) => a - b)[Math.floor(list.length / 2)];
const lines = [];
lines.push(`kod ${root} · tekrar ${repeat} · Borç Yaz ortanca ${r(median(times.debt))} ms (${times.debt.map(r).join(", ")}) · nakit tahsilat ortanca ${r(median(times.cash))} ms (${times.cash.map(r).join(", ")})`);
lines.push("ÖZ SÜRE (ms, en büyük 30):");
for (const [k, v] of [...self].sort((a, b) => b[1] - a[1]).slice(0, 30)) lines.push(`  ${r(v)}\t${k}`);
lines.push("KAPSAYICI SÜRE (ms, server/ altındaki en büyük 45):");
for (const [k, v] of [...total].filter(([k]) => k.includes("server/")).sort((a, b) => b[1] - a[1]).slice(0, 45)) lines.push(`  ${r(v)}\t${k}`);
writeFileSync(out, lines.join("\n") + "\n");
console.log(lines.slice(0, 3).join("\n"));
