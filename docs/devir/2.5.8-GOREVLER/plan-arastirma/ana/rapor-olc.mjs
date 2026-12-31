// ET-50: 100 bin satırda Dönem Kilidi koymak / kaldırmak. Kullanım: OLCUM_PAROLA=<geçici> node kilit-olc.mjs <kod kökü> <veri kopyası>
import { readFileSync } from "node:fs"; import path from "node:path"; import { DatabaseSync } from "node:sqlite"; 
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
const L = b(await c.get("/api/workspace/report-center")); const liste = (L.groups || L.sections || []).flatMap(g => g.reports || g.items || []).concat(L.reports || []);
console.log("rapor sayısı", liste.length, liste.length ? "" : JSON.stringify(L).slice(0, 400)); const sonuc = [];
for (const r of liste) { const id = r.id || r.key; const s = []; let durum = ""; for (let k = 0; k < 2; k += 1) { const u = `/api/workspace/report-center/${id}?from=2026-01-01&to=2026-12-31`; const t0 = Date.now(); const y = await c.get(u); s.push(Date.now() - t0); durum = y.status; } sonuc.push([id, r.title || r.label || "", durum, ...s]); }
sonuc.sort((a, z) => z[3] - a[3]); for (const x of sonuc) if (x[3] >= 700 || x[2] !== 200) console.log(x[0].padEnd(30), String(x[1]).padEnd(34), x[2], (x[3] / 1000).toFixed(2), (x[4] / 1000).toFixed(2)); console.log("700 ms altında", sonuc.filter(x => x[3] < 700).length, "· yük", yuk());
process.exit(0);
