// 2.5.3 P1f hız kabulü — B1'in değiştirdiği yol: WhatsApp alıcı listesi (POST /api/workspace/whatsapp/targets, all: true — temiz-100k ana şirket 1.484 cari, her cari için
// accounts.waFacts) ve cari ayrıntısı (en çok kartlı cari). Her okuma 3 kez (süre listesi, medyan, ilk = soğuk, olay döngüsü en çok) + yanıt özeti (alıcı sayısı, gecikmiş toplamı,
// zaman alanları hariç sha). Aynı betik TABAN ve YENİ ağaçta koşar (ABBA). olc-p345.mjs'in açılışı AYNEN (temiz-100k'yı üreten aracın SABİT test parolası).
// Kullanım: node olc-wa.mjs <kod kökü> <veri kopyası (TAZE temiz-100k)> <çıktı.json>
import { writeFileSync, readFileSync } from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { monitorEventLoopDelay } from "node:perf_hooks";
import { createHash } from "node:crypto";

process.env.HUKUK_LICENSE_URL ||= "http://127.0.0.1:9";
const [root, dir, outFile] = process.argv.slice(2);
if (!root || !dir || !outFile) throw new Error("kullanım: node olc-wa.mjs <kod kökü> <veri kopyası> <çıktı.json>");
const PASS = "Kapi-Olcum-2026!";
const load = () => readFileSync("/proc/loadavg", "utf8").trim().split(" ").slice(0, 3).join(" ");
const out = { kod: root, yukBasta: load(), olcum: {} };
console.log(`kod ${root} · TZ ${process.env.TZ} · yük ${load()}`);
const { createApp } = await import(pathToFileURL(path.join(root, "server", "app.mjs")).href);
const { createClient } = await import(pathToFileURL(path.join(root, "test", "helpers.mjs")).href);
const loop = monitorEventLoopDelay({ resolution: 5 });
loop.enable();
loop.reset();
const s0 = performance.now();
const app = createApp({
  dataDir: path.join(dir, "data"), backupDir: path.join(dir, "backups"), logLevel: "silent", scheduleBackups: false,
  env: { HUKUK_ADMIN_PASSWORD: PASS, HUKUK_DATASET_AUTOSYNC: "0" }, license: { enforce: false, machineId: "0123456789abcdef0123456789abcdef" },
  startLicenseTimers: false, integrityScan: false, analysisWorker: false, now: { time: "2027-01-10T12:00:00+03:00", fixed: true }, moneyStrict: false,
});
const { port } = await app.listen(0, "127.0.0.1");
const client = createClient(`http://127.0.0.1:${port}`);
if ((await client.login("admin", PASS)).status !== 200) throw new Error("giriş");
out.olcum.acilis = { ms: Math.round(performance.now() - s0), loop: Math.round(loop.max / 1e6) };
const body = res => (res.data && typeof res.data === "object" && res.data.ok === true ? res.data.data : res.data);
const ZAMAN = /(^|_)(at|time|created|updated|generated|now)$|At$|Time$/i;
const temiz = value => JSON.parse(JSON.stringify(value, (key, v) => (ZAMAN.test(key) ? undefined : v)));
const sha = value => createHash("sha256").update(JSON.stringify(temiz(value))).digest("hex").slice(0, 16);
async function olc(ad, fn, ozet) {
  const sureler = [];
  let son = null;
  let dongu = 0;
  for (let i = 0; i < 3; i++) {
    loop.reset();
    const s = performance.now();
    const res = await fn();
    sureler.push(Math.round(performance.now() - s));
    dongu = Math.max(dongu, Math.round(loop.max / 1e6));
    if (res.status < 200 || res.status >= 300) throw new Error(`${ad}: ${res.status} ${JSON.stringify(res.data).slice(0, 300)}`);
    son = body(res);
  }
  const sirali = [...sureler].sort((a, b) => a - b);
  out.olcum[ad] = { sureler, medyan: sirali[1], soguk: sureler[0], dongu, sha: sha(son), ...(ozet ? ozet(son) : {}) };
  console.log(ad, JSON.stringify(out.olcum[ad]));
}
await olc("waHedefMesaj", () => client.post("/api/workspace/whatsapp/targets", { all: true, kind: "message", status: "active" }), data => {
  const list = data.recipients || data.targets || data.items || [];
  const gec = list.reduce((sum, item) => sum + Math.round(Number(item.overdue ?? item.overdueAmount ?? item.facts?.overdue ?? 0) * 100), 0);
  return { alici: list.length, uygun: list.filter(item => item.eligible !== false && !item.skip).length, gecikmisKurus: gec, alanlar: Object.keys(list[0] || {}).slice(0, 20) };
});
await olc("waHedefEkstre", () => client.post("/api/workspace/whatsapp/targets", { all: true, kind: "statement", status: "active" }), data => ({ alici: (data.recipients || data.targets || data.items || []).length }));
const store = app.store || app.context?.store;
const buyuk = store?.get ? store.get("SELECT account_id AS id, COUNT(*) AS n FROM plans GROUP BY account_id ORDER BY n DESC LIMIT 1") : null;
if (buyuk?.id) await olc("cariAyrinti", () => client.get(`/api/workspace/accounts/${buyuk.id}`), data => ({ kart: buyuk.n, gecikmis: data?.totals?.overdueDebt, wa: data?.whatsapp || data?.waFacts ? true : undefined }));
else out.olcum.cariAyrinti = { atlandi: "store okunamadı" };
out.yukSonda = load();
writeFileSync(outFile, JSON.stringify(out, null, 2));
await app.close?.();
console.log("tamam", outFile);
process.exit(0);
