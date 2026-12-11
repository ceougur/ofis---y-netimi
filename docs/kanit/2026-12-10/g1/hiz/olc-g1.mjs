// G1 hız (ders 47 / 53) — KTA-POS'un olc-ktapos.mjs'inden (docs/kanit/2026-12-10/ktapos-hiz/) sadeleştirildi. Değişen okuma yolları (görev metni HIZ): Cari Listesi, cari kartı (en çok
// satırlı cari), Cari Ekstre (aynı cari, 2026), Cari Mizanı (2026), plan kartı (en çok satırlı kart), Alacak Yaşlandırma, Mutabakat tam tarama. Her okuma OLC_TEKRAR (3) kez: süreler,
// medyan, en çok olay döngüsü; yanıt özeti (zaman alanları hariç) — eski ↔ yeni bayt bayt karşılaştırılır (hiz-ozet.py).
// Giriş: ölçüm kopyasında admin parolası ortam değişkeniyle verilen GEÇİCİ parolayla değiştirilir (yalnız ölçüm kopyasında; dosyaya yazılmaz).
// Kullanım: OLCUM_PAROLA=<geçici> node olc-g1.mjs <kod kökü> <veri kopyası> <çıktı.json>
import { readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { monitorEventLoopDelay } from "node:perf_hooks";
import { DatabaseSync } from "node:sqlite";
import { createHash } from "node:crypto";

process.env.HUKUK_LICENSE_URL ||= "http://127.0.0.1:9";
const [root, dir, outFile] = process.argv.slice(2);
const PASS = process.env.OLCUM_PAROLA;
if (!PASS) throw new Error("OLCUM_PAROLA yok");
const load = () => readFileSync("/proc/loadavg", "utf8").trim().split(" ").slice(0, 3).join(" ");
{
  const { hashPassword } = await import(pathToFileURL(path.join(root, "server", "lib", "passwords.mjs")).href);
  const db = new DatabaseSync(path.join(dir, "data", "destekofis.sqlite"));
  const changed = db.prepare("UPDATE users SET password_hash = ? WHERE username = 'admin'").run(hashPassword(PASS)).changes;
  db.close();
  if (changed !== 1) throw new Error(`admin satırı ${changed}`);
}
console.log(`kod ${root} · TZ ${process.env.TZ} · yük ${load()}`);
const { createApp } = await import(pathToFileURL(path.join(root, "server", "app.mjs")).href);
const { createClient } = await import(pathToFileURL(path.join(root, "test", "helpers.mjs")).href);
const app = createApp({
  dataDir: path.join(dir, "data"), backupDir: path.join(dir, "backups"), logLevel: "silent", scheduleBackups: false,
  env: { HUKUK_ADMIN_PASSWORD: PASS, HUKUK_DATASET_AUTOSYNC: "0" }, license: { enforce: false, machineId: "0123456789abcdef0123456789abcdef" },
  startLicenseTimers: false, integrityScan: false, analysisWorker: false, now: "2026-12-20T12:00:00+03:00", moneyStrict: false,
});
const { port } = await app.listen(0, "127.0.0.1");
const client = createClient(`http://127.0.0.1:${port}`);
if ((await client.login("admin", PASS)).status !== 200) throw new Error("giriş");
const body = res => (res.data && typeof res.data === "object" && res.data.ok === true ? res.data.data : res.data);
const out = { load: load(), olcum: {} };
const strip = value => (Array.isArray(value) ? value.map(strip) : value && typeof value === "object" ? Object.fromEntries(Object.entries(value).filter(([key]) => !/(^at$|At$|Ms$|^ms$|duration|elapsed|checkedAt|generatedAt|took)/i.test(key)).map(([key, v]) => [key, strip(v)])) : value);
const sha = value => createHash("sha256").update(JSON.stringify(strip(value))).digest("hex").slice(0, 16);
const loop = monitorEventLoopDelay({ resolution: 5 });
loop.enable();
const median = list => list.slice().sort((a, b) => a - b)[Math.floor(list.length / 2)];
const rowsOf = data => (Array.isArray(data?.rows) ? data.rows.length : Array.isArray(data?.accounts) ? data.accounts.length : null);
const measure = async (tag, url) => {
  const ms = [], loops = [], shas = new Set();
  let status = 0, satir = null;
  for (let i = 0; i < Number(process.env.OLC_TEKRAR || 3); i += 1) {
    loop.reset();
    const s0 = performance.now();
    const res = await client.get(url);
    ms.push(Math.round(performance.now() - s0));
    loops.push(Math.round(loop.max / 1e6));
    const data = body(res);
    status = res.status;
    satir = rowsOf(data);
    shas.add(sha(data));
  }
  out.olcum[tag] = { status, ms, medyan: median(ms), donguEnCok: Math.max(...loops), ozet: [...shas].join("|"), satir, url };
  console.log(`${tag}: ${status} · ms ${ms.join(" / ")} (medyan ${median(ms)}) · döngü en çok ${Math.max(...loops)} · özet ${[...shas].join("|")} · satır ${satir}`);
};
const acc = app.store.get("SELECT account_id AS id FROM account_entries GROUP BY account_id ORDER BY COUNT(*) DESC LIMIT 1")?.id || "";
const plan = app.store.get("SELECT plan_id AS id FROM plan_entries GROUP BY plan_id ORDER BY COUNT(*) DESC LIMIT 1")?.id || "";
out.veri = { cari: acc, kart: plan, yuklenenKart: app.store.get("SELECT COUNT(*) AS n FROM plans WHERE COALESCE(import_id, '') <> ''").n, eskiKuralBolge: app.store.get("SELECT COUNT(*) AS n FROM ledger_snapshot_runs WHERE rule_version <> '' AND rule_version <> '2.5.0-defter'").n };
console.log(`veri: ${JSON.stringify(out.veri)}`);
for (const [tag, url] of [
  ["cariListesi", "/api/workspace/accounts"],
  ["cariKarti", `/api/workspace/accounts/${acc}`],
  ["cariEkstre", `/api/workspace/report-center/cari-ekstre?from=2026-01-01&to=2026-12-31&account=${acc}`],
  ["cariMizani", "/api/workspace/report-center/mizan?from=2026-01-01&to=2026-12-31"],
  ["planKarti", `/api/workspace/plans/${plan}`],
  ["alacakYaslandirma", "/api/workspace/report-center/alacak-yaslandirma"],
  ["mutabakatTam", "/api/workspace/ledger/integrity?full=1"],
]) await measure(tag, url);
out.loadSon = load();
writeFileSync(outFile, JSON.stringify(out, null, 1));
await app.close?.();
process.exit(0);
