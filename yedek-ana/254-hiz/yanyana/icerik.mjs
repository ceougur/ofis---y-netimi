// Aynı devirli 100 binlik dosyada bir sürümün gecikmiş listeleri, cari kartları ve Nakit Akışı → JSON. Kullanım: node icerik.mjs <kök> <veri> <çıktı.json>
import path from "node:path"; import { pathToFileURL } from "node:url"; import { writeFileSync } from "node:fs";
process.env.HUKUK_LICENSE_URL ||= "http://127.0.0.1:9";
const [root, dir, cikti] = process.argv.slice(2), PASS = "Kapi-Olcum-2026!";
const { createApp } = await import(pathToFileURL(path.join(root, "server", "app.mjs")).href), { createClient } = await import(pathToFileURL(path.join(root, "test", "helpers.mjs")).href);
const app = createApp({ dataDir: path.join(dir, "data"), backupDir: path.join(dir, "backups"), logLevel: "silent", scheduleBackups: false, env: { HUKUK_ADMIN_PASSWORD: PASS, HUKUK_DATASET_AUTOSYNC: "0" }, license: { enforce: false, machineId: "0123456789abcdef0123456789abcdef" }, startLicenseTimers: false, integrityScan: false, analysisWorker: false, now: { time: "2027-01-10T12:00:00+03:00", fixed: true } });
const { port } = await app.listen(0, "127.0.0.1"), client = createClient(`http://127.0.0.1:${port}`);
if ((await client.login("admin", PASS)).status !== 200) throw new Error("giriş");
const W = "/api/workspace", al = async (ad, url) => { const r = await client.get(url); if (r.status !== 200) throw new Error(`${ad} ${r.status} ${JSON.stringify(r.data).slice(0, 200)}`); return r.data; };
const D = {};
D.mizan = await al("mizan", `${W}/overview/mizan?preset=all&side=overdue`);
D.nakit = await al("nakit", `${W}/overview/nakit-akisi?preset=next30&overdue=1`);
D.cariler = await al("cariler", `${W}/accounts?limit=100000`);
D.liste = await al("liste", `${W}/report-center/cari-listesi?side=overdue`);
D.anlik = await al("anlık", `${W}/overview`);
writeFileSync(cikti, JSON.stringify(D)); await app.close();
console.log(path.basename(root), Object.entries(D).map(([k, v]) => `${k}: ${Object.keys(v).slice(0, 14).join(",")}`).join("\n")); process.exit(0);
