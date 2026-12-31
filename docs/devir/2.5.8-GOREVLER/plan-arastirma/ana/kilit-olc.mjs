// ET-50: 100 bin satırda Dönem Kilidi koymak / kaldırmak. Kullanım: OLCUM_PAROLA=<geçici> node kilit-olc.mjs <kod kökü> <veri kopyası>
import { readFileSync } from "node:fs"; import path from "node:path"; import { DatabaseSync } from "node:sqlite"; import { monitorEventLoopDelay } from "node:perf_hooks";
process.env.HUKUK_LICENSE_URL = "http://127.0.0.1:9";
const [root, dir] = process.argv.slice(2); const PASS = process.env.OLCUM_PAROLA; if (!PASS) throw new Error("parola yok");
const yuk = () => readFileSync("/proc/loadavg", "utf8").split(" ").slice(0, 3).join(" ");
{ const { hashPassword } = await import(`${root}/server/lib/passwords.mjs`); const db = new DatabaseSync(path.join(dir, "data", "destekofis.sqlite")); const n = db.prepare("UPDATE users SET password_hash=? WHERE username='admin'").run(hashPassword(PASS)).changes; db.close(); if (n !== 1) throw new Error("admin"); }
const { createApp } = await import(`${root}/server/app.mjs`); const { createClient } = await import(`${root}/test/helpers.mjs`);
let t = Date.now();
const app = createApp({ dataDir: path.join(dir, "data"), backupDir: path.join(dir, "backups"), logLevel: "silent", scheduleBackups: false, env: { HUKUK_ADMIN_PASSWORD: PASS, HUKUK_DATASET_AUTOSYNC: "0" }, license: { enforce: false, machineId: "0123456789abcdef0123456789abcdef" }, startLicenseTimers: false, integrityScan: false, analysisWorker: true, now: "2027-01-10T12:00:00+03:00", moneyStrict: false });
const { port } = await app.listen(0, "127.0.0.1"); const c = createClient(`http://127.0.0.1:${port}`); if ((await c.login("admin", PASS)).status !== 200) throw new Error("giriş");
console.log("açılış", ((Date.now() - t) / 1000).toFixed(1), "sn · yük", yuk());
const b = r => r.data?.data ?? r.data; console.log("para satırı", app.store.get("SELECT COUNT(*) n FROM account_entries").n, "cari", app.store.get("SELECT COUNT(*) n FROM accounts").n, "fatura", app.store.get("SELECT COUNT(*) n FROM invoices").n);
const h = monitorEventLoopDelay({ resolution: 5 }); h.enable();
for (const gun of (process.env.GUNLER || "2026-11-30,2026-12-31,,2026-12-31").split(",")) { h.reset(); t = Date.now(); const r = await c.put("/api/admin/period-lock", { lockedUntil: gun }); console.log("kilit", gun || "(kaldır)", r.status, ((Date.now() - t) / 1000).toFixed(1), "sn · en uzun bekleme", (h.max / 1e9).toFixed(1), "sn · yük", yuk(), r.status === 200 ? "" : JSON.stringify(r.data).slice(0, 300)); }
process.exit(0);
