// Bir carinin kartları ve borç kalemleri. Kullanım: node tek-cari.mjs <kök> <veri> <cari kimliği>
import path from "node:path"; import { pathToFileURL } from "node:url";
process.env.HUKUK_LICENSE_URL ||= "http://127.0.0.1:9";
const [root, dir, id] = process.argv.slice(2), PASS = "Kapi-Olcum-2026!";
const { createApp } = await import(pathToFileURL(path.join(root, "server", "app.mjs")).href), { createClient } = await import(pathToFileURL(path.join(root, "test", "helpers.mjs")).href);
const app = createApp({ dataDir: path.join(dir, "data"), backupDir: path.join(dir, "backups"), logLevel: "silent", scheduleBackups: false, env: { HUKUK_ADMIN_PASSWORD: PASS, HUKUK_DATASET_AUTOSYNC: "0" }, license: { enforce: false, machineId: "0123456789abcdef0123456789abcdef" }, startLicenseTimers: false, integrityScan: false, analysisWorker: false, now: { time: "2027-01-10T12:00:00+03:00", fixed: true } });
const { port } = await app.listen(0, "127.0.0.1"), client = createClient(`http://127.0.0.1:${port}`);
if ((await client.login("admin", PASS)).status !== 200) throw new Error("giriş");
const d = (await client.get(`/api/workspace/accounts/${id}`)).data.data;
console.log("totals", JSON.stringify(d.totals)); 
for (const p of d.plans || []) console.log("kart", p.id, p.name, p.state || p.status, p.registeredOn, "toplam", p.total, "gösterilen", JSON.stringify(p.view || null).slice(0, 160), "kendi", JSON.stringify(p.totals).slice(0, 220));
console.log("satır", (d.entries || []).length, (d.entries || []).slice(0, 60).map(e => `${e.date} ${e.kind} ${e.amount} ${e.source || ""} ${String(e.note || "").slice(0, 60)}`).join("\n"));
await app.close(); process.exit(0);
