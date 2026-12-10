// 7. ADIM (t252-s7-d) — HIZ KABUL + DEVİRSİZ EŞDEĞERLİK (ana oturum, 10.12.2026; ders 47 / 52 / 53 (a)).
// 7. adımın farkının dokunduğu okuma yolları (server/lib: account-lines, account-movements, accounts, bank/*, devir/*, case-collections, integrity,
// ledger-opening, obligation-queue, profile, receivable-aging, stock-valuation; server/routes: accounts, invoices, ledger, overview, report-center,
// reports, stock, tax, workspace), temiz 100 bin satırlık DEVİRSİZ veride (/root/destek-ortam/temiz-100k, şirket 001), verilen kod kökünün KENDİ
// modülleriyle. Her yolun İLK yanıt gövdesi dosyaya yazılır (eski ↔ yeni eşdeğerlik; devirsiz dosyada sayılar birebir olmalı — dar kontrol (a)).
// Program olc-d4c4b.mjs'ten (docs/kanit/2026-12-05/d4c4-betik/) aynı açılış / ölçüm düzeniyle; yollar 7. adıma göre.
// Kullanım: node olc-s7d.mjs <kod kökü> <veri kopyası (TAZE)> <çıktı.json> <gövde klasörü> [tekrar=5]
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { createHash } from "node:crypto";
import path from "node:path";
import { monitorEventLoopDelay } from "node:perf_hooks";
import { pathToFileURL } from "node:url";

process.env.HUKUK_LICENSE_URL ||= "http://127.0.0.1:9";
const [root, dir, outFile, bodyDir, repeatText = "5"] = process.argv.slice(2);
if (!root || !dir || !outFile || !bodyDir) throw new Error("kullanım: node olc-s7d.mjs <kod kökü> <veri kopyası> <çıktı.json> <gövde klasörü> [tekrar]");
const repeat = Number(repeatText) || 5;
mkdirSync(bodyDir, { recursive: true });
const load = () => readFileSync("/proc/loadavg", "utf8").trim().split(" ").slice(0, 3).join(" ");
const out = { kod: root, yukBasta: load(), tekrar: repeat };
const { createApp } = await import(pathToFileURL(path.join(root, "server", "app.mjs")).href);
const { createClient } = await import(pathToFileURL(path.join(root, "test", "helpers.mjs")).href);
// temiz-100k tools/kapi-olcum.mjs ile üretildi; yönetici parolası o aracın SABİT test parolası (olc-d4c4b.mjs ile aynı).
const PASS = "Kapi-Olcum-2026!";
const app = createApp({
  dataDir: path.join(dir, "data"), backupDir: path.join(dir, "backups"), logLevel: "silent", scheduleBackups: false,
  env: { HUKUK_ADMIN_PASSWORD: PASS, HUKUK_DATASET_AUTOSYNC: "0" }, license: { enforce: false, machineId: "0123456789abcdef0123456789abcdef" },
  startLicenseTimers: false, integrityScan: false, analysisWorker: false, now: { time: "2027-01-10T12:00:00+03:00", fixed: true }, moneyStrict: false,
});
const { port } = await app.listen(0, "127.0.0.1");
const client = createClient(`http://127.0.0.1:${port}`);
if ((await client.login("admin", PASS)).status !== 200) throw new Error("giriş");
const call = (method, url, body) => (method === "GET" ? client.get(url) : client[method.toLowerCase()](url, body));
const h = monitorEventLoopDelay({ resolution: 5 });
h.enable();
const r = v => Math.round(v * 10) / 10;
const median = list => [...list].sort((a, b) => a - b)[Math.floor(list.length / 2)];
const govde = (key, data) => {
  const text = JSON.stringify(data ?? null);
  writeFileSync(path.join(bodyDir, `${key}.json`), text);
  return { bayt: Buffer.byteLength(text), sha: createHash("sha256").update(text).digest("hex").slice(0, 16) };
};
async function once(method, url, body) {
  h.reset();
  const s = performance.now();
  const res = await call(method, url, body);
  return { status: res.status, ms: r(performance.now() - s), loop: r(h.max / 1e6), data: res.data };
}
async function reads(key, url, n = repeat) {
  const ilk = await once("GET", url);
  const g = govde(key, ilk.data);
  const ms = [];
  let loop = 0;
  for (let i = 0; i < n; i += 1) {
    const o = await once("GET", url);
    ms.push(o.ms);
    loop = Math.max(loop, o.loop);
  }
  out[key] = { status: ilk.status, ilkMs: ilk.ms, ms, medyan: median(ms), olayDongusuEnCokMs: loop, ...g };
}
async function preview(key) {
  const ms = [];
  let loop = 0;
  let state = "";
  let son = null;
  for (let i = 0; i < 2; i += 1) {
    h.reset();
    const s = performance.now();
    const started = await call("POST", "/api/admin/devir/preview", { company: "sirket-001", cutoff: "2026-12-31", option: "borc-alacak" });
    if (started.status !== 200) throw new Error(`ön izleme ${started.status} ${JSON.stringify(started.data).slice(0, 300)}`);
    let job;
    for (;;) {
      job = (await call("GET", `/api/admin/devir/preview/${started.data.data.id}`)).data.data;
      if (job.state !== "running") break;
      await new Promise(resolve => setTimeout(resolve, 100));
    }
    ms.push(r(performance.now() - s));
    loop = Math.max(loop, r(h.max / 1e6));
    state = job.state;
    son = job;
  }
  const { id, ...esas } = son || {};
  out[key] = { ms, medyan: median(ms), olayDongusuEnCokMs: loop, durum: state || "OKUNAMADI", ...govde(key, esas) };
}
const big = app.store.get("SELECT account_id AS id FROM account_entries GROUP BY account_id ORDER BY COUNT(*) DESC LIMIT 1")?.id || "";
out.buyukCari = big;
const Y = "from=2026-01-01&to=2026-12-31";
const YOLLAR = [
  ["genelBakis", "/api/workspace/overview"],
  ["kasa", "/api/workspace/cash"],
  ["bankaOzet", "/api/workspace/bank/summary"],
  ["posListe", "/api/workspace/bank/pos"],
  ["posSatislar", `/api/workspace/bank/pos/sales?${Y}`],
  ["cariListe", "/api/workspace/accounts?status=all&limit=5000"],
  ["cariKart", `/api/workspace/accounts/${big}`],
  ["cariEkstre", `/api/workspace/report-center/cari-ekstre?account=${big}&${Y}`],
  ["cariMizan", `/api/workspace/overview/mizan?${Y}&idle=1&limit=5000`],
  ["acikFaturalar", "/api/workspace/invoices?tab=all&pay=open&limit=200"],
  ["faturalar", "/api/workspace/invoices?tab=all&limit=200"],
  ["alacakYaslandirma", "/api/workspace/report-center/alacak-yaslandirma"],
  ["vadeTakip", "/api/workspace/overview/vade-takip?preset=open&sources=plan"],
  ["gecikenTaksitler", "/api/workspace/report-center/geciken-taksitler"],
  ["cariTahsilat", `/api/workspace/report-center/cari-tahsilat?${Y}`],
  ["taksitTahsilatlari", `/api/workspace/report-center/taksit-tahsilatlari?${Y}`],
  ["nakitAkisi", "/api/workspace/overview/nakit-akisi"],
  ["anaDefter", `/api/workspace/ledger?${Y}`],
  ["kdvMahsup", "/api/workspace/tax/vat-offset?month=2026-09"],
  ["stok", "/api/workspace/stock"],
  ["stokDegerleme", "/api/workspace/financial-statements/stock-valuation?date=2026-12-31"],
  ["profil", "/api/workspace/profile"],
];
for (const [key, url] of YOLLAR) await reads(key, url);
await reads("kdvOzeti", `/api/workspace/report-center/kdv-ozeti?${Y}`, 3);
await reads("mutabakatKilitsiz", "/api/workspace/ledger/integrity", 3);
await preview("onIzlemeKilitsiz");
const lock = await once("PUT", "/api/admin/period-lock", { lockedUntil: "2026-06-30" });
out.kilitKoy = { status: lock.status, ms: lock.ms, olayDongusuEnCokMs: lock.loop };
await reads("mutabakatKilitli", "/api/workspace/ledger/integrity", 3);
for (const [key, url] of [
  ["cariKartKilitli", `/api/workspace/accounts/${big}`],
  ["cariEkstreKilitli", `/api/workspace/report-center/cari-ekstre?account=${big}&${Y}`],
  ["acikFaturalarKilitli", "/api/workspace/invoices?tab=all&pay=open&limit=200"],
  ["alacakYaslandirmaKilitli", "/api/workspace/report-center/alacak-yaslandirma"],
  ["anaDefterKilitli", `/api/workspace/ledger?${Y}`],
]) await reads(key, url);
await preview("onIzlemeKilitli");
const unlock = await once("PUT", "/api/admin/period-lock", { lockedUntil: "" });
out.kilitKaldir = { status: unlock.status, ms: unlock.ms, olayDongusuEnCokMs: unlock.loop };
out.yukSonda = load();
out.gecerli = Number(out.yukBasta.split(" ")[0]) <= 2 ? "evet" : "HAYIR (1 dk yük > 2)";
writeFileSync(outFile, JSON.stringify(out, null, 1));
console.log(`bitti · geçerli ${out.gecerli} · yük başta ${out.yukBasta} · sonda ${out.yukSonda}`);
await app.close();
process.exit(0);
