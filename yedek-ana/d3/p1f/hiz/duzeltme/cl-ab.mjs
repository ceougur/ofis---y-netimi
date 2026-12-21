// Tanı (kabul ölçümü DEĞİL — kabul hiz-p1f ABBA'da): Cari Listesi (varsayılan ve Hepsi / bakiye sırası) süresi ve yanıt özeti, temiz-100k TAZE kopyasında, 4 kez (ilki soğuk).
// Kullanım: node cl-ab.mjs <kod kökü> <veri kopyası> <çıktı.json>
import { writeFileSync, readFileSync } from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { createHash } from "node:crypto";

process.env.HUKUK_LICENSE_URL ||= "http://127.0.0.1:9";
const [root, dir, outFile] = process.argv.slice(2);
const PASS = "Kapi-Olcum-2026!";
const load = () => readFileSync("/proc/loadavg", "utf8").trim().split(" ").slice(0, 3).join(" ");
const out = { kod: root, yukBasta: load(), olcum: {} };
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
const ZAMAN = /(^|_)(at|time|created|updated|generated|now)$|At$|Time$/i;
const temiz = value => JSON.parse(JSON.stringify(value, (key, v) => (ZAMAN.test(key) ? undefined : v)));
const sha = value => createHash("sha256").update(JSON.stringify(temiz(value))).digest("hex").slice(0, 16);
const body = res => (res.data && typeof res.data === "object" && res.data.ok === true ? res.data.data : res.data);
async function olc(ad, fn) {
  const sureler = [];
  let ozet = "";
  for (let i = 0; i < 4; i++) {
    const t = performance.now();
    const res = await fn();
    sureler.push(Math.round(performance.now() - t));
    if (res.status !== 200) throw new Error(`${ad}: ${res.status}`);
    const s = sha(body(res));
    if (ozet && s !== ozet) throw new Error(`${ad}: özet koşular arasında değişti`);
    ozet = s;
  }
  const sicak = [...sureler.slice(1)].sort((a, b) => a - b);
  out.olcum[ad] = { sureler, sicakMedyan: sicak[1], sha: ozet };
  console.log(ad, JSON.stringify(out.olcum[ad]));
}
await olc("cariListesi", () => client.get("/api/workspace/accounts"));
await olc("cariListesiHepsi", () => client.get("/api/workspace/accounts?status=all&sort=balance"));
out.yukSonda = load();
writeFileSync(outFile, JSON.stringify(out, null, 1));
await app.close?.();
process.exit(0);
