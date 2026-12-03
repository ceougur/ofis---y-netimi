// KİLİT TUR 4a hız (ders 47, 53 (a)): kilit ucu PUT /api/admin/period-lock + GET /api/workspace/ledger/lock — temiz-100k'nın kendi kopyası.
// Kullanım: flock -x <olcum.lock> node olc-kilit.mjs <kod kökü> <veri kopyası> [tekrar=3]
import { readFileSync } from "node:fs";
import path from "node:path";
import { monitorEventLoopDelay } from "node:perf_hooks";
import { pathToFileURL } from "node:url";

process.env.HUKUK_LICENSE_URL ||= "http://127.0.0.1:9";
const [root, dir, repeatText = "3"] = process.argv.slice(2);
const repeat = Number(repeatText) || 3;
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
const store = app.store;
const lockOf = () => store.get("SELECT value FROM settings WHERE key = 'ledger.lockedUntil'")?.value || "";
const c = store.get("SELECT (SELECT COUNT(*) FROM accounts WHERE deleted_at IS NULL) AS a, (SELECT COUNT(*) FROM account_entries) AS e, (SELECT COUNT(*) FROM ledger_vouchers) AS v, (SELECT COUNT(*) FROM ledger_vouchers WHERE type = 'rule-diff-correction') AS f");
console.log(`veri: ${c.a} cari, ${c.e} cari satırı, ${c.v} fiş (${c.f} kural farkı düzeltme) · kilit ${lockOf() || "-"}`);
const h = monitorEventLoopDelay({ resolution: 5 });
h.enable();
const r = v => Math.round(v * 10) / 10;
const timed = async (label, call) => {
  h.reset();
  const s = performance.now();
  const res = await call();
  const ms = performance.now() - s;
  console.log(`  ${label}: ${res.status}${res.status >= 400 ? ` ${res.data?.code || ""}` : ""} · ${r(ms)} ms · olay döngüsü en çok ${r(h.max / 1e6)} ms · kilit ${lockOf() || "-"}`);
  return res;
};
const settle = () => app.ledger.snapshots.runPending();
await client.get("/api/workspace/ledger/lock");
for (let i = 0; i < repeat; i += 1) {
  console.log(`tur ${i + 1} · yük ${load()}`);
  await timed("PUT ileri 2026-03-31", () => client.put("/api/admin/period-lock", { lockedUntil: "2026-03-31", force: true }));
  await settle();
  await timed("GET kilit kartı", () => client.get("/api/workspace/ledger/lock"));
  await timed("PUT geri 2026-01-31", () => client.put("/api/admin/period-lock", { lockedUntil: "2026-01-31", force: true }));
  await settle();
  await timed("GET kilit kartı", () => client.get("/api/workspace/ledger/lock"));
  await timed("PUT kaldır", () => client.put("/api/admin/period-lock", { lockedUntil: "", force: true }));
  await settle();
  await timed("GET kilit kartı (kilitsiz)", () => client.get("/api/workspace/ledger/lock"));
}
console.log(`yük (sonda) ${load()}`);
await app.close();
