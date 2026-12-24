// Devredilmiş 100 binlik dosyanın açılışı ve borç sırasını okuyan raporlar; verilen ağacın koduyla. Kullanım: node tek-acilis.mjs <kök> <veri klasörü>
import path from "node:path"; import { pathToFileURL } from "node:url"; import { createHash } from "node:crypto"; import { readFileSync } from "node:fs";
process.env.HUKUK_LICENSE_URL ||= "http://127.0.0.1:9";
const [root, dir] = process.argv.slice(2), PASS = "Kapi-Olcum-2026!";
const calin = () => Number(readFileSync("/proc/stat", "utf8").split("\n")[0].split(/\s+/)[8]) * 10;
const kal = () => { const s = performance.now(); let h = Buffer.alloc(1 << 16, 7); for (let i = 0; i < 2500; i += 1) h = Buffer.concat([createHash("sha256").update(h).digest(), h.subarray(32)]); let t = 0; for (let i = 0; i < 6e7; i += 1) t = (t * 31 + i) % 1000003; return Math.round(performance.now() - s) + (t < 0 ? 1 : 0); };
const kal1 = kal();
const { createApp } = await import(pathToFileURL(path.join(root, "server", "app.mjs")).href), { createClient } = await import(pathToFileURL(path.join(root, "test", "helpers.mjs")).href);
const c0 = calin(), u0 = process.cpuUsage(), s0 = performance.now();
const app = createApp({ dataDir: path.join(dir, "data"), backupDir: path.join(dir, "backups"), logLevel: "silent", scheduleBackups: false, env: { HUKUK_ADMIN_PASSWORD: PASS, HUKUK_DATASET_AUTOSYNC: "0" }, license: { enforce: false, machineId: "0123456789abcdef0123456789abcdef" }, startLicenseTimers: false, integrityScan: false, analysisWorker: false, now: { time: "2027-01-10T12:00:00+03:00", fixed: true }, moneyStrict: false });
const { port } = await app.listen(0, "127.0.0.1"), client = createClient(`http://127.0.0.1:${port}`);
if ((await client.login("admin", PASS)).status !== 200) throw new Error("giriş");
const acilis = Math.round(performance.now() - s0), u = process.cpuUsage(u0), c1 = calin(), okuma = {};
for (const [ad, url] of [["mizanGecikmis", "/api/workspace/overview/mizan?preset=all&side=overdue"], ["raporMizanGecikmis", "/api/workspace/report-center/mizan?preset=all&side=overdue"], ["cariListesiGecikmis", "/api/workspace/report-center/cari-listesi?side=overdue"], ["yaslandirma", "/api/workspace/report-center/alacak-yaslandirma"], ["nakitAkisi", "/api/workspace/overview/nakit-akisi?preset=next30&overdue=1"]]) {
  const l = []; let r; for (let i = 0; i < 3; i += 1) { const s = performance.now(); r = await client.get(url); l.push(Math.round(performance.now() - s)); }
  okuma[ad] = { durum: r.status, ms: l, ozet: createHash("sha256").update(JSON.stringify(r.data).replace(/"(at|\w+At|\w*[mM]s)":("[^"]*"|\d+(\.\d+)?)/g, "")).digest("hex").slice(0, 10) };
}
const kal2 = kal(); await app.close();
console.log(JSON.stringify({ kok: path.basename(root), acilis, islemci: Math.round((u.user + u.system) / 1000), calinan: c1 - c0, kal1, kal2, okuma })); process.exit(0);
