// Birleşik tur K — işaretsiz (2.5.1 verisi gibi) satış iadeli 100 bin veride kilitli Cari Listesi / Açık Faturalar / Genel Bakış yanıtının kendisi (taban ↔ sen farkını satır satır görmek için).
// Kullanım: OLCUM_PAROLA=<geçici> node fark-cari.mjs <kod kökü> <veri kopyası> <çıktı.json>
import { writeFileSync } from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { DatabaseSync } from "node:sqlite";

process.env.HUKUK_LICENSE_URL ||= "http://127.0.0.1:9";
const [root, dir, outFile] = process.argv.slice(2);
const PASS = process.env.OLCUM_PAROLA;
{
  const { hashPassword } = await import(pathToFileURL(path.join(root, "server", "lib", "passwords.mjs")).href);
  const db = new DatabaseSync(path.join(dir, "data", "destekofis.sqlite"));
  db.prepare("UPDATE users SET password_hash = ? WHERE username = 'admin'").run(hashPassword(PASS));
  const n = db.prepare("UPDATE invoices SET payment_json = json_remove(payment_json, '$.lockAwareReturn') WHERE kind = 'sale_return' AND payment_json LIKE '%lockAwareReturn%'").run().changes;
  db.close();
  console.log(`işaret silindi: ${n}`);
}
const { createApp } = await import(pathToFileURL(path.join(root, "server", "app.mjs")).href);
const { createClient } = await import(pathToFileURL(path.join(root, "test", "helpers.mjs")).href);
const app = createApp({
  dataDir: path.join(dir, "data"), backupDir: path.join(dir, "backups"), logLevel: "silent", scheduleBackups: false,
  env: { HUKUK_ADMIN_PASSWORD: PASS, HUKUK_DATASET_AUTOSYNC: "0" }, license: { enforce: false, machineId: "0123456789abcdef0123456789abcdef" },
  startLicenseTimers: false, integrityScan: false, analysisWorker: false, now: "2027-01-10T12:00:00+03:00", moneyStrict: false,
});
const { port } = await app.listen(0, "127.0.0.1");
const client = createClient(`http://127.0.0.1:${port}`);
if ((await client.login("admin", PASS)).status !== 200) throw new Error("giriş");
const body = res => (res.data && typeof res.data === "object" && res.data.ok === true ? res.data.data : res.data);
const out = {};
out.kilitGecmisi = app.store.all("SELECT key, substr(value, 1, 400) AS value FROM settings WHERE key LIKE '%lock%' OR key LIKE '%kilit%'");
await client.put("/api/admin/period-lock", { lockedUntil: "2026-06-30", force: true });
await app.context?.ledger?.snapshots?.runPending?.();
out.cariListesi = body(await client.get("/api/workspace/accounts"));
out.acikFaturalar = body(await client.get("/api/workspace/report-center/acik-faturalar"));
out.genelBakis = body(await client.get("/api/workspace/overview"));
writeFileSync(outFile, JSON.stringify(out));
console.log("yazıldı", outFile);
await app.close();
process.exit(0);
