// 2.5.2 ana oturum — KİLİT PAKETİ (tur 1–3) + sürücü bakımı 7 birleşimi HIZ KABUL ÖLÇÜMÜ (ders 47, 52, 53 (a)).
// Yollar: kilit tur 3 raporu §7'nin saydıkları — takvim (soğuk / ılık; kilit değişiminden sonra bir kez soğuk), Anlık Durum, cari kartı, Cari Listesi,
// Açık Faturalar, kilit ucu (durum + kilit koyma + arka iş). Taban ↔ yeni AYNI betik, her koşuda veri TAZE kopya (ders 15).
// Kullanım: node olc-kl-252.mjs <kod kökü> <veri kopyası> [tekrar=5]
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
const counts = app.store.get("SELECT (SELECT COUNT(*) FROM invoices) AS i, (SELECT COUNT(*) FROM invoice_lines) AS l, (SELECT COUNT(*) FROM account_entries) AS e");
console.log(`veri: ${counts.i} fatura, ${counts.l} kalem, ${counts.e} cari satırı`);
const top = app.store.get("SELECT account_id AS id, COUNT(*) AS n FROM account_entries GROUP BY account_id ORDER BY n DESC, account_id LIMIT 1");
console.log(`en kalabalık cari: ${top.n} satır`);
const h = monitorEventLoopDelay({ resolution: 5 });
h.enable();
const r = v => Math.round(v * 10) / 10;
const median = list => [...list].sort((a, b) => a - b)[Math.floor(list.length / 2)];
const sizeOf = data => data?.total ?? data?.rows?.length ?? data?.items?.length ?? (Array.isArray(data) ? data.length : "-");
async function measure(label, url, { warm = repeat } = {}) {
  h.reset();
  const first = performance.now();
  const res0 = await client.get(url);
  const coldMs = performance.now() - first;
  const coldLoop = h.max / 1e6;
  if (res0.status !== 200) throw new Error(`${label}: ${res0.status} ${JSON.stringify(res0.data).slice(0, 300)}`);
  const times = [];
  let loop = 0;
  for (let i = 0; i < warm; i += 1) {
    h.reset();
    const s = performance.now();
    const res = await client.get(url);
    times.push(performance.now() - s);
    loop = Math.max(loop, h.max / 1e6);
    if (res.status !== 200) throw new Error(`${label}: ${res.status}`);
  }
  const data = res0.data?.data || res0.data;
  const warmText = warm ? ` · ılık ortanca ${r(median(times))} ms (en az ${r(Math.min(...times))}, en çok ${r(Math.max(...times))}) · olay döngüsü en çok (ılık) ${r(loop)} ms` : "";
  console.log(`  ${label}: ${res0.status} · ilk ${r(coldMs)} ms (olay döngüsü ${r(coldLoop)} ms)${warmText} · boyut ${sizeOf(data)}`);
}
const cases = [
  ["Takvim (zil)", "/api/workspace/dues"],
  ["Anlık Durum", "/api/workspace/overview"],
  ["Cari Kartı (en kalabalık)", `/api/workspace/accounts/${encodeURIComponent(top.id)}`],
  ["Cari Listesi (ilk 50)", "/api/workspace/accounts?status=all&limit=50"],
  ["Açık Faturalar", "/api/workspace/report-center/acik-faturalar"],
  ["Kilit Durumu", "/api/workspace/ledger/lock"],
];
for (const [label, url] of cases) await measure(label, url);
// Kilit değişimi: kilit koyma ucunun süresi + arka işin (iz ‖ dondurma) bitişi; sonra takvim ve Anlık Durum BİR KEZ soğuk (önbellek kilit değişince yenilenir).
const lockOf = async () => (await client.get("/api/workspace/ledger/lock")).data?.data || {};
const before = await lockOf();
const target = (before.lockedUntil || "") >= "2026-06-30" ? "2026-09-30" : "2026-06-30";
console.log(`kilit önce '${before.lockedUntil || ""}' → hedef ${target}`);
h.reset();
const s = performance.now();
const put = await client.put("/api/admin/period-lock", { lockedUntil: target });
const putMs = performance.now() - s;
console.log(`  Kilit Koy: ${put.status} · ${r(putMs)} ms · olay döngüsü en çok ${r(h.max / 1e6)} ms${put.status === 200 ? "" : ` · ${JSON.stringify(put.data).slice(0, 300)}`}`);
let state = await lockOf();
const jobStart = performance.now();
h.reset();
while (state.freeze?.active || state.freeze?.pending) {
  if (performance.now() - jobStart > 600_000) { console.log("  arka iş 600 sn içinde bitmedi"); break; }
  await new Promise(resolve => setTimeout(resolve, 500));
  state = await lockOf();
}
console.log(`  Kilit arka işi: ${r(performance.now() - jobStart)} ms sonra bitti (yoklama 500 ms) · olay döngüsü en çok ${r(h.max / 1e6)} ms · kilit '${state.lockedUntil}' · donmuş kapsam ${JSON.stringify(state.frozenThrough)}`);
await measure("Takvim (kilitten sonra)", "/api/workspace/dues");
await measure("Anlık Durum (kilitten sonra)", "/api/workspace/overview");
await measure("Cari Listesi (kilitten sonra)", "/api/workspace/accounts?status=all&limit=50", { warm: 0 });
console.log(`yük (sonda) ${load()}`);
await app.close();
