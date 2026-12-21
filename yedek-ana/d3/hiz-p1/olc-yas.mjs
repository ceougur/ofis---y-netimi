// 2.5.3 P345 ailesi hız kabulü (17.12.2026; olc-p4b.mjs + Alacak Yaşlandırma + takvim okumaları) — önceki başlık: 2.5.3 Dalga 0 hız kabulü (12.12.2026, ana oturum) — P4b ve P3a'nın DEĞİŞEN okuma yolları (ders 47 / 52 / 53 (a)); 2.5.2'nin olc-birlesik-d.mjs'inin devir yolu (programın kendi
// API'si: taslak silme → KDV mahsubu 72 ay → ön izleme → kuru koşu → ön izleme → Devir Raporu → takaslı devir) AYNEN, okuma listesi bu paketlere göre.
// Değişen yollar: P4b — Açık Faturalar (devir kaleminin özgün tutarı: arşiv yılı başına bir salt okunur açılış), Stok Hareket Özeti (SQL), Stok Değerleme okuma ucu + onu okuyan
// Gelir Tablosu / Bilanço (değerleme girdisi), cari kartı (yeni yılda hareketi olmayan caride arşiv yılı başına salt okunur hareket sayımı — Sil düğmesinin nedeni);
// P3a — Nakit Akış (devir kaleminin etiketi), ön izlemenin Devir Raporu (tablo adları; PDF / Excel), kalıcı Devir Raporu (yetki; PDF / Excel). Karşılaştırma için değişmeyen Cari Listesi.
// Her okuma 3 kez (süre listesi, medyan, ilk = soğuk, olay döngüsü en çok); yanıt özeti (zaman alanları hariç sha) — taban ↔ yeni farkı ÖNCEDEN YAZILAN beklenenle karşılaştırılır
// (hiz-d3.sh başlığı). Aynı betik TABAN ve YENİ ağaçta koşar (ABBA).
// Kullanım: node olc-p345.mjs <kod kökü> <veri kopyası (TAZE temiz-100k)> <çıktı.json>
import { readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { monitorEventLoopDelay } from "node:perf_hooks";
import { createHash } from "node:crypto";

process.env.HUKUK_LICENSE_URL ||= "http://127.0.0.1:9";
const [root, dir, outFile] = process.argv.slice(2);
if (!root || !dir || !outFile) throw new Error("kullanım: node olc-p345.mjs <kod kökü> <veri kopyası> <çıktı.json>");
const PASS = "Kapi-Olcum-2026!"; // temiz-100k'yı üreten aracın SABİT test parolası (olc-k8.mjs ile aynı)
const load = () => readFileSync("/proc/loadavg", "utf8").trim().split(" ").slice(0, 3).join(" ");
const out = { kod: root, yukBasta: load(), olcum: {} };
console.log(`kod ${root} · TZ ${process.env.TZ} · yük ${load()}`);
const { createApp } = await import(pathToFileURL(path.join(root, "server", "app.mjs")).href);
const { createClient } = await import(pathToFileURL(path.join(root, "test", "helpers.mjs")).href);
const { accountMovements } = await import(pathToFileURL(path.join(root, "server", "lib", "account-movements.mjs")).href);
const loop = monitorEventLoopDelay({ resolution: 5 });
loop.enable();
const open = async () => {
  loop.reset();
  const s = performance.now();
  const app = createApp({
    dataDir: path.join(dir, "data"), backupDir: path.join(dir, "backups"), logLevel: "silent", scheduleBackups: false,
    env: { HUKUK_ADMIN_PASSWORD: PASS, HUKUK_DATASET_AUTOSYNC: "0" }, license: { enforce: false, machineId: "0123456789abcdef0123456789abcdef" },
    startLicenseTimers: false, integrityScan: false, analysisWorker: false, now: { time: "2027-01-10T12:00:00+03:00", fixed: true }, moneyStrict: false,
  });
  const { port } = await app.listen(0, "127.0.0.1");
  const client = createClient(`http://127.0.0.1:${port}`);
  if ((await client.login("admin", PASS)).status !== 200) throw new Error("giriş");
  return { app, client, ms: Math.round(performance.now() - s), loop: Math.round(loop.max / 1e6) };
};
const body = res => (res.data && typeof res.data === "object" && res.data.ok === true ? res.data.data : res.data);
const strip = value => (Array.isArray(value) ? value.map(strip) : value && typeof value === "object" ? Object.fromEntries(Object.entries(value).filter(([key]) => !/(^at$|At$|Ms$|^ms$|duration|elapsed|checkedAt|generatedAt|took|^an$|^now$)/i.test(key)).map(([key, v]) => [key, strip(v)])) : value);
const sha = value => createHash("sha256").update(typeof value === "string" ? value : JSON.stringify(strip(value))).digest("hex").slice(0, 16);
const median = list => list.slice().sort((a, b) => a - b)[Math.floor(list.length / 2)];
const rowsOf = data => (Array.isArray(data?.rows) ? data.rows.length : Array.isArray(data?.items) ? data.items.length : null);
let { app, client, ms: acilisMs, loop: acilisLoop } = await open();
out.olcum.acilisDevirsiz = { ms: [acilisMs], medyan: acilisMs, donguEnCok: acilisLoop };
console.log(`açılış (devirsiz) ${acilisMs} ms · döngü ${acilisLoop} · sürüm ${app.store.get("PRAGMA user_version").user_version}`);
const measure = async (tag, url, { binary = false } = {}) => {
  const ms = [], loops = [], shas = new Set();
  let status = 0, satir = null;
  for (let i = 0; i < 3; i += 1) {
    loop.reset();
    const s0 = performance.now();
    const res = binary ? await client.raw("GET", url) : await client.get(url);
    ms.push(Math.round(performance.now() - s0));
    loops.push(Math.round(loop.max / 1e6));
    status = res.status;
    const data = binary ? `${res.status}:${res.buffer.length} bayt` : body(res);
    satir = binary ? null : rowsOf(data);
    shas.add(binary ? data : sha(data));
  }
  out.olcum[tag] = { status, ms, ilk: ms[0], medyan: median(ms), donguEnCok: Math.max(...loops), ozet: [...shas].join("|"), satir, url };
  console.log(`${tag}: ${status} · ms ${ms.join(" / ")} (medyan ${median(ms)}) · döngü en çok ${Math.max(...loops)} · özet ${[...shas].join("|")} · satır ${satir}`);
};
// Ölçülecek cariler: en çok hareketli cari (değişmeyen yol) + yeni yılda HİÇ hareketi olmayan ilk 3 cari (P4b — B 209 arşiv sayımı yolu; devirsizde arşiv yok). Seçim ölçüm DIŞINDA,
// programın kendi hareket tanımıyla (lib/account-movements.mjs) — her iki kodda aynı işlev (t253-taban'da da var).
const pickAccounts = () => {
  const big = app.store.get("SELECT account_id AS id FROM account_entries GROUP BY account_id ORDER BY COUNT(*) DESC LIMIT 1")?.id || "";
  const zero = [];
  // Ön süzgeç (ölçüm dışı): cari hareketi satırı olmayan cariler; son karar programın hareket tanımıyla.
  for (const row of app.store.all("SELECT a.id FROM accounts a WHERE a.deleted_at IS NULL AND NOT EXISTS (SELECT 1 FROM account_entries e WHERE e.account_id = a.id) ORDER BY a.id LIMIT 200")) {
    if (accountMovements(app.store, row.id).total === 0) zero.push(row.id);
    if (zero.length === 3) break;
  }
  return { big, zero };
};
// YAŞ: yalnız Alacak Yaşlandırma (devirsiz), 15 tekrar (17.12.2026; ABBA'da devirsiz-alacakYaslandirma bütçeyi tek sırada aştı — yeniden ölçüm).
{
  const ms = [], loops = [], shas = new Set();
  for (let i = 0; i < 15; i += 1) {
    loop.reset();
    const s0 = performance.now();
    const res = await client.get("/api/workspace/report-center/alacak-yaslandirma");
    ms.push(Math.round(performance.now() - s0)); loops.push(Math.round(loop.max / 1e6)); shas.add(sha(body(res)));
  }
  out.olcum.yas = { ms, medyan: median(ms), donguEnCok: Math.max(...loops), ozet: [...shas].join("|") };
  console.log(`yaş ${JSON.stringify(ms)} medyan ${median(ms)}`);
}
writeFileSync(outFile, JSON.stringify(out, null, 2));
await app.close?.();
console.log("bitti");
process.exit(0);
