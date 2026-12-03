// 2.5.2 ana oturum — kilit birleşimi hız kabulü: cari YAZIM yolu (Borç Yaz + cari nakit tahsilatı) TEMİZ ölçüm, profilsiz.
// prof-yazim.mjs ile aynı istekler; 2 ısınma turu, sonra <tekrar> tur; her yazımda toplam süre + olay döngüsü en çok.
// Kullanım: node olc-yazim3.mjs <kod kökü> <veri kopyası> [tekrar=12]   (özel kilit altında koşar — olc-yazim3.sh)
import { readFileSync } from "node:fs";
import path from "node:path";
import { monitorEventLoopDelay } from "node:perf_hooks";
import { pathToFileURL } from "node:url";

process.env.HUKUK_LICENSE_URL ||= "http://127.0.0.1:9";
const [root, dir, repeatText = "12"] = process.argv.slice(2);
const repeat = Number(repeatText) || 12;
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
const store = app.store;
const busiest = store.get("SELECT account_id AS id, COUNT(*) AS n FROM account_entries GROUP BY account_id ORDER BY n DESC LIMIT 1");
const other = (store.get("SELECT id FROM accounts WHERE deleted_at IS NULL AND type = 'customer' ORDER BY rowid LIMIT 1 OFFSET 10") || store.get("SELECT id FROM accounts WHERE deleted_at IS NULL AND type = 'customer' ORDER BY rowid LIMIT 1")).id;
const debt = i => client.post(`/api/workspace/accounts/${other}/entries`, { kind: "debt", amount: "1", date: "2026-10-08", note: `olc3 ${i}` });
const cash = i => client.post(`/api/workspace/accounts/${busiest.id}/entries`, { kind: "in", amount: "1", date: "2026-10-08", method: "cash", note: `olc3 ${i}`, cashForce: true });
const h = monitorEventLoopDelay({ resolution: 5 });
h.enable();
const times = { debt: [], cash: [] };
const loops = { debt: [], cash: [] };
async function one(kind, call, keep) {
  h.reset();
  const s = performance.now();
  const res = await call();
  const ms = performance.now() - s;
  if (res.status !== 200) throw new Error(`${kind} ${res.status} ${JSON.stringify(res.data).slice(0, 200)}`);
  if (keep) { times[kind].push(ms); loops[kind].push(h.max / 1e6); }
}
for (let i = 0; i < 2; i += 1) { await one("debt", () => debt(`ısınma ${i}`), false); await one("cash", () => cash(`ısınma ${i}`), false); }
for (let i = 0; i < repeat; i += 1) { await one("debt", () => debt(i), true); await one("cash", () => cash(i), true); }
h.disable();
await app.close();
const r = v => Math.round(v * 10) / 10;
const sorted = list => [...list].sort((a, b) => a - b);
const q = (list, p) => sorted(list)[Math.min(list.length - 1, Math.floor(p * list.length))];
for (const kind of ["debt", "cash"]) {
  const t = times[kind];
  console.log(`${kind === "debt" ? "Borç Yaz" : "nakit tahsilat"}: ortanca ${r(q(t, 0.5))} ms · en az ${r(sorted(t)[0])} · p90 ${r(q(t, 0.9))} · en çok ${r(sorted(t).at(-1))} · olay döngüsü en çok ${r(Math.max(...loops[kind]))} ms · tek tek: ${t.map(r).join(", ")}`);
}
console.log(`kod ${root} · tekrar ${repeat} (+2 ısınma) · yük (sonda) ${load()}`);
