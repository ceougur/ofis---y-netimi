// Birleşik tur K — hız (ders 47, 52, 53 (a); KTA-2 olc-kta2.mjs ve KTB hiz.mjs'ten uyarlandı). Değişen yollar:
//   (C) Mutabakat — kilitli şirkette tam tarama (API + integrity.run) ve açılıştan sonraki ilk kayıt yazımı (kapı yolu + süre);
//       denetim listesi (kod + ok) ayrıca yazılır — t252-s7-oncesi ile aynı olmalı;
//   (B) borç sırası — Cari Listesi, cari kartı, Açık Faturalar, Genel Bakış (kilitsiz ve kilitli).
// Her okuma 3 kez (medyan + en çok olay döngüsü); yanıt özeti (zaman alanları hariç) — kilitsizde eski = yeni olmalı.
// Kullanım: OLCUM_PAROLA=<geçici> node olc-k.mjs <kod kökü> <veri kopyası> <çıktı.json>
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
  // ISARETSIZ=1: satış iadelerinin yazım anı işareti silinir (2.5.1'in yazdığı veri gibi — S-KTA2-1 yolu); yalnız ölçüm kopyasında.
  if (process.env.ISARETSIZ === "1") {
    const db2 = new DatabaseSync(path.join(dir, "data", "destekofis.sqlite"));
    const n = db2.prepare("UPDATE invoices SET payment_json = json_remove(payment_json, '$.lockAwareReturn') WHERE kind = 'sale_return' AND payment_json LIKE '%lockAwareReturn%'").run().changes;
    db2.close();
    console.log(`işaretsiz kip: ${n} satış iadesinin işareti silindi`);
  }
}
console.log(`kod ${root} · TZ ${process.env.TZ} · yük ${load()}`);
const { createApp } = await import(pathToFileURL(path.join(root, "server", "app.mjs")).href);
const { createClient } = await import(pathToFileURL(path.join(root, "test", "helpers.mjs")).href);
const open = async () => {
  const app = createApp({
    dataDir: path.join(dir, "data"), backupDir: path.join(dir, "backups"), logLevel: "silent", scheduleBackups: false,
    env: { HUKUK_ADMIN_PASSWORD: PASS, HUKUK_DATASET_AUTOSYNC: "0" }, license: { enforce: false, machineId: "0123456789abcdef0123456789abcdef" },
    startLicenseTimers: false, integrityScan: false, analysisWorker: false, now: "2027-01-10T12:00:00+03:00", moneyStrict: false,
  });
  const { port } = await app.listen(0, "127.0.0.1");
  const client = createClient(`http://127.0.0.1:${port}`);
  if ((await client.login("admin", PASS)).status !== 200) throw new Error("giriş");
  return { app, client };
};
let { app, client } = await open();
const body = res => (res.data && typeof res.data === "object" && res.data.ok === true ? res.data.data : res.data);
const out = { load: load(), olcum: {} };
const strip = value => (Array.isArray(value) ? value.map(strip) : value && typeof value === "object" ? Object.fromEntries(Object.entries(value).filter(([key]) => !/(^at$|At$|Ms$|^ms$|duration|elapsed|checkedAt|generatedAt|took|^log$)/i.test(key)).map(([key, v]) => [key, strip(v)])) : value);
const sha = value => createHash("sha256").update(JSON.stringify(strip(value))).digest("hex").slice(0, 16);
const loop = monitorEventLoopDelay({ resolution: 5 });
loop.enable();
const median = list => list.slice().sort((a, b) => a - b)[Math.floor(list.length / 2)];
const rowsOf = data => (Array.isArray(data?.rows) ? data.rows.length : Array.isArray(data?.accounts) ? data.accounts.length : Array.isArray(data) ? data.length : null);
const measure = async (tag, url, extra = () => ({})) => {
  const ms = [], loops = [], shas = new Set();
  let status = 0, satir = null, data = null;
  for (let i = 0; i < 3; i += 1) {
    loop.reset();
    const s0 = performance.now();
    const res = await client.get(url);
    ms.push(Math.round(performance.now() - s0));
    loops.push(Math.round(loop.max / 1e6));
    data = body(res);
    status = res.status;
    satir = rowsOf(data);
    shas.add(sha(data));
  }
  out.olcum[tag] = { status, ms, medyan: median(ms), donguEnCok: Math.max(...loops), ozet: [...shas].join("|"), satir, url, ...extra(data) };
  console.log(`${tag}: ${status} · ms ${ms.join(" / ")} (medyan ${median(ms)}) · döngü en çok ${Math.max(...loops)} · özet ${[...shas].join("|")} · satır ${satir}`);
  return data;
};
const acc = app.store.get("SELECT a.id FROM accounts a WHERE a.deleted_at IS NULL AND EXISTS (SELECT 1 FROM invoices i WHERE i.account_id = a.id AND i.kind IN ('sale_return', 'purchase_return')) ORDER BY (SELECT COUNT(*) FROM account_entries e WHERE e.account_id = a.id) DESC LIMIT 1")?.id
  || app.store.get("SELECT account_id AS id FROM account_entries GROUP BY account_id ORDER BY COUNT(*) DESC LIMIT 1")?.id || "";
out.cari = acc;
out.iadeAdet = app.store.get("SELECT COUNT(*) AS n FROM invoices WHERE kind IN ('sale_return', 'purchase_return') AND status = 'issued'")?.n ?? null;
const READS = [
  ["cariListesi", "/api/workspace/accounts"],
  ["cariKarti", `/api/workspace/accounts/${acc}`],
  ["acikFaturalar", "/api/workspace/report-center/acik-faturalar"],
  ["genelBakis", "/api/workspace/overview"],
];
const checksOf = data => ({ denetim: (data?.checks || []).map(item => `${item.code}:${item.ok ? 1 : 0}`).sort(), basarisiz: (data?.failures || []).map(item => item.code).sort() });
out.isaretsiz = process.env.ISARETSIZ === "1";
for (const [tag, url] of READS) await measure(`kilitsiz-${tag}`, url);
await measure("kilitsiz-mutabakat", "/api/workspace/ledger/integrity", checksOf);
// Kilit (30.06.2026): borç sırasının kilit dalı + Mutabakat'ın kilitli yolu.
{
  const s0 = performance.now();
  const res = await client.put("/api/admin/period-lock", { lockedUntil: "2026-06-30", force: true });
  await app.context?.ledger?.snapshots?.runPending?.();
  out.olcum.kilitKoy = { status: res.status, ms: [Math.round(performance.now() - s0)] };
  console.log(`kilitKoy ${res.status} ${out.olcum.kilitKoy.ms[0]} ms`);
}
for (const [tag, url] of READS) await measure(`kilitli-${tag}`, url);
await measure("kilitli-mutabakat", "/api/workspace/ledger/integrity", checksOf);
{
  const ms = [], loops = [];
  let checks = [];
  for (let i = 0; i < 3; i += 1) {
    loop.reset();
    const s0 = performance.now();
    const result = app.context.integrity.run();
    ms.push(Math.round(performance.now() - s0));
    loops.push(Math.round(loop.max / 1e6));
    checks = result.checks.map(item => `${item.code}:${item.ok ? 1 : 0}`).sort();
  }
  out.olcum["kilitli-integrityRun"] = { ms, medyan: median(ms), donguEnCok: Math.max(...loops), denetim: checks };
  console.log(`kilitli-integrityRun: ms ${ms.join(" / ")} (medyan ${median(ms)}) · döngü en çok ${Math.max(...loops)} · denetim ${checks.length}`);
}
// Açılıştan sonraki ilk kayıt yazımı (kilitli şirket): kapat → aç → iki cari yazımı; kapının yolu ve süresi.
await app.close();
({ app, client } = await open());
for (let i = 1; i <= 2; i += 1) {
  loop.reset();
  const s0 = performance.now();
  const res = await client.post("/api/workspace/accounts", { name: `Hız Ölçüm Carisi ${i}` });
  const ms = Math.round(performance.now() - s0);
  const gate = app.context?.integrity?.stats?.()?.gate || {};
  out.olcum[`acilisSonrasiYazim${i}`] = { status: res.status, ms: [ms], donguEnCok: Math.round(loop.max / 1e6), kapiYolu: gate.path || "", kapiNeden: String(gate.reason || ""), kapiMs: Math.round(gate.ms || 0) };
  console.log(`acilisSonrasiYazim${i}: ${res.status} · ms ${ms} · döngü en çok ${out.olcum[`acilisSonrasiYazim${i}`].donguEnCok} · kapı ${gate.path || "?"} ${Math.round(gate.ms || 0)} ms ${String(gate.reason || "").slice(0, 120)}`);
}
out.loadEnd = load();
writeFileSync(outFile, JSON.stringify(out, null, 1));
console.log(`yük (sonda) ${load()}`);
await app.close();
process.exit(0);
