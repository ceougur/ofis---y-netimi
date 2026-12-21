// Tanı: Cari Listesi yanıtını (varsayılan + Hepsi) dosyaya döker ve listenin SQL sürelerini toplar (kabul ölçümü DEĞİL).
// Kullanım: node cl-dump.mjs <kod kökü> <veri kopyası> <çıktı öneki>
import { writeFileSync } from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";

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
const body = res => (res.data && typeof res.data === "object" && res.data.ok === true ? res.data.data : res.data);
const store = app.store || app.context?.store;
const stat = new Map();
for (const m of ["get", "all", "run"]) {
  const orig = store[m].bind(store);
  store[m] = (sql, ...a) => {
    const t = performance.now();
    try { return orig(sql, ...a); } finally {
      const k = m + " " + String(sql).replace(/\s+/g, " ").slice(0, 200);
      const e = stat.get(k) || { n: 0, ms: 0 };
      e.n++; e.ms += performance.now() - t; stat.set(k, e);
    }
  };
}
const a = body(await client.get("/api/workspace/accounts"));
const b = body(await client.get("/api/workspace/accounts?status=all&sort=balance"));
stat.clear();
let t = performance.now();
for (let i = 0; i < 3; i++) await client.get("/api/workspace/accounts");
const sure = Math.round((performance.now() - t) / 3);
const rows = [...stat.entries()].sort((x, y) => y[1].ms - x[1].ms).slice(0, 25);
const text = `ortalama ${sure} ms (3 sıcak çağrı; SQL toplamları 3 çağrının)\n` + rows.map(([k, e]) => `${(e.ms / 3).toFixed(1).padStart(8)} ms/çağrı ${String(Math.round(e.n / 3)).padStart(6)} sorgu/çağrı  ${k}`).join("\n");
writeFileSync(`${outPrefix}-sql.txt`, text);
writeFileSync(`${outPrefix}-yanit.json`, JSON.stringify({ varsayilan: a, hepsi: b }));
console.log(text.split("\n").slice(0, 12).join("\n"));
await app.close?.();
process.exit(0);
