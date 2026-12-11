// D4a TUR 11 — İş 7 hız + devirsiz eşdeğerlik (TUR 10 olc10.mjs'ten). Değişen yollar: Alacak Yaşlandırma (İş 1 — reconcileReceivables), Nakit Akış Projeksiyonu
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
const READS = year => [
  ["alacakYaslandirma", "/api/workspace/report-center/alacak-yaslandirma"],
  ["nakitAkisi", `/api/workspace/overview/nakit-akisi?overdue=1&from=${year}-01-01&to=${year + 1}-12-31`],
  ["altHesapMizani", `/api/workspace/bank/sub-trial?from=${year}-01-01&to=${year}-12-31`],
  ["hesapMizani", `/api/workspace/ledger?from=${year}-01-01&to=${year}-12-31`],
  ["vadeTakip", "/api/workspace/overview/vade-takip?preset=open&sources=plan"],
];
for (const [tag, url] of READS(2026)) await measure(`devirsiz-${tag}`, url);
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
    for (const [tag, url] of READS(2027)) await measure(`devirli-${tag}`, url);
    await measure("devirli-altHesapMizani2026", "/api/workspace/bank/sub-trial?from=2026-01-01&to=2026-12-31");
    await measure("devirli-hesapMizani2026", "/api/workspace/ledger?from=2026-01-01&to=2026-12-31");
    // Alt ↔ Ana (101 / 121 / 103 / 321 ailesi) devirli dosyada iki yıl.
    out.altAna = {};
    for (const y of [2026, 2027]) {
      const sub = body(await client.get(`/api/workspace/bank/sub-trial?from=${y}-01-01&to=${y}-12-31`));
      const led = body(await client.get(`/api/workspace/ledger?from=${y}-01-01&to=${y}-12-31`));
      const roll = {};
      for (const row of sub?.rows || []) {
        const code = String(row.sub).slice(0, 3);
        roll[code] = (roll[code] || [0, 0, 0, 0]).map((v, i) => Math.round((v + Number([row.opening, row.debit, row.credit, row.balance][i] || 0)) * 100) / 100);
      }
      const main = Object.fromEntries((led?.trial?.accounts || []).filter(row => roll[String(row.code)]).map(row => [String(row.code), [row.opening, row.debit, row.credit, row.balance].map(v => Number(v) || 0)]));
      out.altAna[y] = { alt: roll, ana: main, esit: Object.keys(roll).every(code => JSON.stringify(roll[code]) === JSON.stringify(main[code] || [0, 0, 0, 0])) };
      console.log(`alt ↔ ana ${y}: ${out.altAna[y].esit ? "EŞİT" : "FARK"} · alt ${JSON.stringify(roll)} · ana ${JSON.stringify(main)}`);
    }
  }
}
out.loadEnd = load();
writeFileSync(outFile, JSON.stringify(out, null, 1));
console.log(`yük (sonda) ${load()}`);
process.exit(0);
