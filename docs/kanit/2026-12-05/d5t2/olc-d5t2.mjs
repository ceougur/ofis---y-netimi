// D5 TUR 2 hız ölçümü (İş 11): bu turun ekranlarının YENİ çağırdığı / ARTIK çağırmadığı uçların süresi, temiz-100k verisinin KOPYASINDA (devirsiz).
// Sunucu kodu bu turda değişmedi → fark istek SAYISINDADIR; burada her ucun tek istek süresi ölçülür (ekran başına ek süre = ek istek sayısı × süre).
// Kullanım: flock -x -n <olcum.lock> node olc-d5t2.mjs <kod kökü> <veri kopyası> [tekrar=5]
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
const store = app.store;
const acc = store.get("SELECT i.account_id AS id, COUNT(*) AS n FROM invoices i WHERE i.account_id <> '' GROUP BY i.account_id ORDER BY n DESC LIMIT 1");
const counts = store.get("SELECT (SELECT COUNT(*) FROM accounts) AS a, (SELECT COUNT(*) FROM account_entries) AS e, (SELECT COUNT(*) FROM invoices) AS i");
console.log(`veri: ${counts.a} cari, ${counts.e} cari satırı, ${counts.i} fatura; seçici carisi ${acc?.id} (${acc?.n} fatura)`);
const h = monitorEventLoopDelay({ resolution: 5 });
h.enable();
const r = v => Math.round(v * 10) / 10;
const sonuc = {};
const timed = async (label, call) => {
  h.reset();
  const s = performance.now();
  const res = await call();
  const ms = performance.now() - s;
  (sonuc[label] ||= []).push(ms);
  console.log(`  ${label}: ${res.status} · ${r(ms)} ms · olay döngüsü en çok ${r(h.max / 1e6)} ms`);
};
const UCLAR = [
  ["kilit okuma (Sıfırla: önce + sonra, +2)", () => client.get("/api/workspace/ledger/lock?hofCompany=sirket-001")],
  ["arsiv-bilgi (yönetici olmayan arşiv şeridi / seçici, +1)", () => client.get("/api/admin/devir/arsiv-bilgi")],
  ["archives (Cari Tahsilat penceresi artık çağırmıyor, −1)", () => client.get("/api/admin/devir/archives")],
  ["kalıcı rapor (sonuç / Devir Raporu, +1; devirsiz 404)", () => client.get("/api/admin/devir/rapor?company=sirket-001&year=2025")],
  ["açık faturalar (seçici; devirKalemleri alanı sunucuda vardı)", () => client.get(`/api/workspace/invoices?tab=all&status=issued&pay=open&side=sale&account=${encodeURIComponent(acc?.id || "")}&limit=200`)],
];
for (const [label, call] of UCLAR) await call();
for (let i = 0; i < repeat; i += 1) {
  console.log(`tur ${i + 1} · yük ${load()}`);
  for (const [label, call] of UCLAR) await timed(label, call);
}
console.log("ORTANCA (ms):");
for (const [label, list] of Object.entries(sonuc)) {
  const s = [...list].sort((a, b) => a - b);
  console.log(`  ${label}: ${r(s[Math.floor(s.length / 2)])} (en çok ${r(s.at(-1))})`);
}
console.log(`yük (sonda) ${load()}`);
await app.close();
