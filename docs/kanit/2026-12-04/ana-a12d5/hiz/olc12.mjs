// D4a TUR 12 — İş 7 hız (olc11'den üretildi: uret-olc12.py) + devirsiz eşdeğerlik (TUR 10 olc10.mjs'ten). Değişen yollar: Alacak Yaşlandırma (İş 1 — reconcileReceivables), Nakit Akış Projeksiyonu
// (aynı işlev, skip ile), Alt Hesap Mizanı (İş 4 — chequeSubTrial); karşılaştırma için Hesap Planı Mizanı ve Vade Takip. Her okuma 3 kez (medyan + en çok olay döngüsü);
// yanıt özeti (sha, zaman alanları hariç) eski = yeni bayt bayt. Sonra devirli dosya programın kendi yoluyla: KDV mahsubu (72 ay sırayla) → ön izleme → kuru koşu →
// ön izleme → takaslı devir (kancasız) → yeniden aç → yeni yıl: Mutabakat + aynı okumalar (2027 ve 2026 aralığı).
// Giriş: ölçüm kopyasında admin parolası ortam değişkeniyle verilen GEÇİCİ parolayla değiştirilir (yalnız /dev/shm kopyasında; dosyaya yazılmaz).
// Kullanım: OLCUM_PAROLA=<geçici> node olc11.mjs <kod kökü> <veri kopyası> <çıktı.json>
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
const K = "2026-12-31";
const drafts = app.store.all("SELECT id FROM invoices WHERE status = 'draft' AND issue_date <= ?", K).map(row => row.id);
let failed = 0;
for (const id of drafts) if ((await client.del(`/api/workspace/invoices/${id}`)).status !== 200) failed += 1;
console.log(`taslak silme: ${drafts.length} taslak, ${failed} başarısız (hazırlık)`);
const poll = async (url, limitMs) => {
  const deadline = Date.now() + limitMs;
  let last;
  while (Date.now() < deadline) {
    last = body(await client.get(url));
    if (last?.state && last.state !== "running") return last;
    await new Promise(res => setTimeout(res, 300));
  }
  return { ...last, state: "zaman-asimi" };
};
const start = async (url, payload) => body(await client.post(url, payload));
const base = { company: "sirket-001", cutoff: K, option: "borc-alacak" };
const out = { load: load(), drafts: drafts.length, failed, olcum: {} };
const strip = value => (Array.isArray(value) ? value.map(strip) : value && typeof value === "object" ? Object.fromEntries(Object.entries(value).filter(([key]) => !/(^at$|At$|Ms$|^ms$|duration|elapsed|checkedAt|generatedAt|took)/i.test(key)).map(([key, v]) => [key, strip(v)])) : value);
const sha = value => createHash("sha256").update(JSON.stringify(strip(value))).digest("hex").slice(0, 16);
const loop = monitorEventLoopDelay({ resolution: 5 });
loop.enable();
const median = list => list.slice().sort((a, b) => a - b)[Math.floor(list.length / 2)];
const rowsOf = data => (Array.isArray(data?.rows) ? data.rows.length : Array.isArray(data?.trial?.accounts) ? data.trial.accounts.length : null);
// Her okuma 3 kez: süre listesi, medyan, en çok olay döngüsü; yanıt özeti üç koşuda aynı olmalı.
const measure = async (tag, url) => {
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
  out.olcum[tag] = { status, ms, medyan: median(ms), donguEnCok: Math.max(...loops), ozet: [...shas].join("|"), satir, url };
  console.log(`${tag}: ${status} · ms ${ms.join(" / ")} (medyan ${median(ms)}) · döngü en çok ${Math.max(...loops)} · özet ${[...shas].join("|")} · satır ${satir}`);
  return data;
};
const bigAccount = () => app.store.get("SELECT account_id AS id FROM account_entries GROUP BY account_id ORDER BY COUNT(*) DESC LIMIT 1")?.id || "";
const anyCheque = () => app.store.get("SELECT id FROM cheques ORDER BY issue_date DESC LIMIT 1")?.id || "";
const READS = () => [
  ["genelBakis", "/api/workspace/overview"],
  ["cariDetay", `/api/workspace/accounts/${bigAccount()}`],
  ["evrakKarti", `/api/workspace/cheques/${anyCheque()}`],
];
const typeChange = async tag => {
  const row = app.store.get("SELECT a.id, a.name, a.type FROM accounts a WHERE a.deleted_at IS NULL AND NOT EXISTS (SELECT 1 FROM doubtful_receivables d WHERE d.account_id = a.id) AND EXISTS (SELECT 1 FROM account_entries e WHERE e.account_id = a.id AND (e.date <= ? OR e.devir_run <> '')) ORDER BY a.id LIMIT 1", K);
  if (!row) return;
  loop.reset();
  const s0 = performance.now();
  const res = await client.put(`/api/workspace/accounts/${row.id}`, { name: row.name, type: row.type === "customer" ? "supplier" : "customer" });
  out.olcum[tag] = { status: res.status, ms: [Math.round(performance.now() - s0)], donguEnCok: Math.round(loop.max / 1e6), kod: res.data?.code || "" };
  console.log(`${tag}: ${res.status} ${res.data?.code || ""} · ms ${out.olcum[tag].ms[0]} · döngü en çok ${out.olcum[tag].donguEnCok}`);
};
const resetRun = async tag => {
  const s0 = performance.now();
  loop.reset();
  const res = await client.post("/api/companies/sirket-001/reset", { mode: "movements", confirm: "001", password: PASS });
  out.olcum[tag] = { status: res.status, ms: [Math.round(performance.now() - s0)], donguEnCok: Math.round(loop.max / 1e6), kilit: app.store.setting("ledger.lockedUntil", ""), vat: app.store.get("SELECT COUNT(*) AS n FROM vat_openings").n };
  console.log(`${tag}: ${res.status} · ms ${out.olcum[tag].ms[0]} · döngü en çok ${out.olcum[tag].donguEnCok} · kilit ${out.olcum[tag].kilit} · vat ${out.olcum[tag].vat} · ${res.status === 200 ? "" : JSON.stringify(res.data).slice(0, 1500)}`);
};
for (const [tag, url] of READS()) await measure(`devirsiz-${tag}`, url);
if (process.env.OLC_KIP === "sifirla-devirsiz") {
  await typeChange("devirsiz-cariTuru");
  await resetRun("devirsiz-sifirla");
  writeFileSync(outFile, JSON.stringify(out, null, 1));
  process.exit(0);
}
// Devirli dosya (programın kendi yolu).
out.mahsup = [];
for (let i = 0; i < 72; i += 1) {
  const month = `${2021 + Math.floor(i / 12)}-${String((i % 12) + 1).padStart(2, "0")}`;
  const res = await client.post("/api/workspace/tax/vat-offset", { month });
  out.mahsup.push({ month, status: res.status });
}
console.log(`mahsup: ${out.mahsup.filter(row => row.status === 200).length} ay yazıldı`);
const previewRun = async tag => {
  const s = performance.now();
  const st = await start("/api/admin/devir/preview", base);
  const p = st?.id ? { ...(await poll(`/api/admin/devir/preview/${st.id}`, 900_000)), id: st.id } : { state: `başlamadı ${JSON.stringify(st)}` };
  out[`${tag}Ms`] = Math.round(performance.now() - s);
  out[`${tag}State`] = p.state;
  out[`${tag}Durdurur`] = (p?.result?.onDenetim?.durdurur || []).map(item => ({ kod: item.kod, baslik: item.baslik, neOldu: String(item.neOldu).slice(0, 400) }));
  console.log(`${tag} ${p.state} ${out[`${tag}Ms`]} ms · DURDURUR ${JSON.stringify(out[`${tag}Durdurur`].map(item => item.kod))}`);
  return p;
};
const p2 = await previewRun("onIzleme2");
if (p2.state === "done" && !out.onIzleme2Durdurur.length) {
  let s = performance.now();
  const dst = await start("/api/admin/devir/uygula-dene", { ...base, previewId: p2.id });
  const dry = dst?.id ? await poll(`/api/admin/devir/uygula-dene/${dst.id}`, 1_800_000) : { state: `başlamadı ${JSON.stringify(dst)}` };
  out.dryMs = Math.round(performance.now() - s);
  out.dryState = dry.state;
  out.dryKirmizi = (dry?.sonuc?.degismezler || []).filter(row => !row.ok).map(row => row.kod);
  console.log(`kuru koşu ${dry.state} ${out.dryMs} ms · kırmızı değişmez ${out.dryKirmizi.join(", ") || "YOK"}`);
  const p3 = await previewRun("onIzleme3");
  s = performance.now();
  const tst = await start("/api/admin/devir/uygula", { ...base, previewId: p3.id });
  const job = tst?.id ? await poll(`/api/admin/devir/uygula/${tst.id}`, 1_800_000) : { state: `başlamadı ${JSON.stringify(tst)}` };
  out.takasMs = Math.round(performance.now() - s);
  out.takasState = job.state;
  out.takasNedenler = job.nedenler || job.error || null;
  console.log(`takas ${job.state} ${out.takasMs} ms · ${JSON.stringify(job.nedenler || job.error || "").slice(0, 1000)}`);
  if (job.state === "done") {
    await app.close();
    ({ app, client } = await open());
    const s1 = performance.now();
    const mut = body(await client.get("/api/workspace/ledger/integrity"));
    out.yeniYilMutabakatMs = Math.round(performance.now() - s1);
    const checks = Array.isArray(mut?.checks) ? mut.checks : [];
    out.yeniYilMutabakat = { toplam: checks.length, yesil: checks.filter(check => check.ok !== false).length, kirmizi: checks.filter(check => check.ok === false).map(check => check.code) };
    console.log(`yeni yıl Mutabakat ${out.yeniYilMutabakatMs} ms: ${out.yeniYilMutabakat.yesil} / ${out.yeniYilMutabakat.toplam}`);
    for (const [tag, url] of READS()) await measure(`devirli-${tag}`, url);
    await typeChange("devirli-cariTuru");
    await resetRun("devirli-sifirla");
  }
}
out.loadEnd = load();
writeFileSync(outFile, JSON.stringify(out, null, 1));
console.log(`yük (sonda) ${load()}`);
process.exit(0);
