// 2.5.2 D4c TUR 2 — 100 bin satırlık devirli veride Devri Yenile kabulü + değişen yolların hızı (eski ↔ yeni; ders 47, 52, 53). Test DEĞİL; ölçüm betiği (olc12.mjs'ten).
// Veri: ana-kabul/temiz-100k kopyası; 001'in 100 bin satırlık dosyası 002'nin yerine konur (002 — Yenile bu turda yalnız 002+; 001'de reddedilir). Devir programın kendi yoluyla
// (KDV mahsubu 72 ay → ön izleme → takas). Okumalar 3 kez (medyan + olay döngüsü en çok). Yeni kodda ayrıca: Yenile (düzeltmesiz) → açılış özetleri ÖNCEKİYLE AYNI (fark 0) +
// Mutabakat; Yenile (oturumda 31.12 kasa girişi 10,00) → yalnız kasa açılışı +10,00, gerisi aynı + Mutabakat.
// Kullanım: OLCUM_PAROLA=<geçici> node olc-d4c2.mjs <kod kökü> <veri kopyası> <çıktı.json> <eski|yeni>
import { copyFileSync, existsSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { monitorEventLoopDelay } from "node:perf_hooks";
import { DatabaseSync } from "node:sqlite";
import { createHash } from "node:crypto";

process.env.HUKUK_LICENSE_URL ||= "http://127.0.0.1:9";
const [root, dir, outFile, which] = process.argv.slice(2);
const PASS = process.env.OLCUM_PAROLA;
if (!PASS) throw new Error("OLCUM_PAROLA yok");
const load = () => readFileSync("/proc/loadavg", "utf8").trim().split(" ").slice(0, 3).join(" ");
const DATA = path.join(dir, "data");
const D2 = path.join(DATA, "sirketler", "002");
// 001'in 100 bin satırlık dosyası 002'ye (WAL dahil, uygulama kapalıyken).
for (const suffix of ["", "-wal", "-shm"]) rmSync(path.join(D2, `destekofis.sqlite${suffix}`), { force: true });
{
  const src = new DatabaseSync(path.join(DATA, "destekofis.sqlite"));
  src.exec("PRAGMA wal_checkpoint(TRUNCATE)");
  src.close();
}
copyFileSync(path.join(DATA, "destekofis.sqlite"), path.join(D2, "destekofis.sqlite"));
{
  const { hashPassword } = await import(pathToFileURL(path.join(root, "server", "lib", "passwords.mjs")).href);
  const db = new DatabaseSync(path.join(DATA, "destekofis.sqlite"));
  const changed = db.prepare("UPDATE users SET password_hash = ? WHERE username = 'admin'").run(hashPassword(PASS)).changes;
  db.close();
  if (changed !== 1) throw new Error(`admin satırı ${changed}`);
}
console.log(`kod ${root} (${which}) · TZ ${process.env.TZ} · yük ${load()}`);
const { createApp } = await import(pathToFileURL(path.join(root, "server", "app.mjs")).href);
const { createClient } = await import(pathToFileURL(path.join(root, "test", "helpers.mjs")).href);
const open = async () => {
  const app = createApp({
    dataDir: DATA, backupDir: path.join(dir, "backups"), logLevel: "silent", scheduleBackups: false,
    env: { HUKUK_ADMIN_PASSWORD: PASS, HUKUK_DATASET_AUTOSYNC: "0" }, license: { enforce: false, machineId: "0123456789abcdef0123456789abcdef" },
    startLicenseTimers: false, integrityScan: false, analysisWorker: false, now: "2027-01-10T12:00:00+03:00", moneyStrict: false,
  });
  const { port } = await app.listen(0, "127.0.0.1");
  const client = createClient(`http://127.0.0.1:${port}`);
  if ((await client.login("admin", PASS)).status !== 200) throw new Error("giriş");
  return { app, client };
};
let { app, client } = await open();
const company = app.companies.list().find(item => item.code === "002").id;
const q = url => `${url}${url.includes("?") ? "&" : "?"}hofCompany=${company}`;
const body = res => (res.data && typeof res.data === "object" && res.data.ok === true ? res.data.data : res.data);
const K = "2026-12-31";
const YIL = "2026";
const live = () => path.join(D2, "destekofis.sqlite");
const ro = (sql, ...args) => {
  const db = new DatabaseSync(live(), { readOnly: true });
  try {
    return db.prepare(sql).all(...args).map(row => ({ ...row }));
  } finally {
    db.close();
  }
};
await client.get(q("/api/workspace/cash"));
const drafts = ro("SELECT id FROM invoices WHERE status = 'draft' AND issue_date <= ?", K).map(row => row.id);
let failed = 0;
for (const id of drafts) if ((await client.del(q(`/api/workspace/invoices/${id}`))).status !== 200) failed += 1;
console.log(`taslak silme: ${drafts.length} taslak, ${failed} başarısız (hazırlık)`);
const poll = async (url, limitMs, done = item => item?.state && item.state !== "running") => {
  const deadline = Date.now() + limitMs;
  let last;
  while (Date.now() < deadline) {
    last = body(await client.get(url));
    if (done(last)) return last;
    await new Promise(res => setTimeout(res, 300));
  }
  return { ...last, state: "zaman-asimi" };
};
const start = async (url, payload) => body(await client.post(url, payload));
const base = { company, cutoff: K, option: "borc-alacak" };
const out = { which, load: load(), drafts: drafts.length, failed, olcum: {} };
const strip = value => (Array.isArray(value) ? value.map(strip) : value && typeof value === "object" ? Object.fromEntries(Object.entries(value).filter(([key]) => !/(^at$|At$|Ms$|^ms$|duration|elapsed|checkedAt|generatedAt|took)/i.test(key)).map(([key, v]) => [key, strip(v)])) : value);
const sha = value => createHash("sha256").update(JSON.stringify(strip(value))).digest("hex").slice(0, 16);
const loop = monitorEventLoopDelay({ resolution: 5 });
loop.enable();
const TEKRAR = Number(process.env.OLCUM_TEKRAR) || 3;
const YALNIZ_OKUMA = process.env.OLCUM_YALNIZ_OKUMA === "1";
const median = list => list.slice().sort((a, b) => a - b)[Math.floor(list.length / 2)];
const measure = async (tag, url) => {
  const ms = [], loops = [], shas = new Set();
  let status = 0;
  for (let i = 0; i < TEKRAR; i += 1) {
    loop.reset();
    const s0 = performance.now();
    const res = await client.get(url);
    ms.push(Math.round(performance.now() - s0));
    loops.push(Math.round(loop.max / 1e6));
    status = res.status;
    shas.add(sha(body(res)));
    out.boy ??= {};
    out.boy[tag] = Buffer.byteLength(JSON.stringify(res.data ?? ""));
  }
  out.olcum[tag] = { status, ms, medyan: median(ms), donguEnCok: Math.max(...loops), ozet: [...shas].join("|"), url };
  console.log(`${tag}: ${status} · ${Math.round((out.boy?.[tag] || 0) / 1024)} KB · ms ${ms.join(" / ")} (medyan ${median(ms)}) · döngü en çok ${Math.max(...loops)} · özet ${[...shas].join("|")}`);
};
// Devir (programın kendi yolu).
out.mahsup = 0;
for (let i = 0; i < 72; i += 1) {
  const month = `${2021 + Math.floor(i / 12)}-${String((i % 12) + 1).padStart(2, "0")}`;
  if ((await client.post(q("/api/workspace/tax/vat-offset"), { month })).status === 200) out.mahsup += 1;
}
console.log(`mahsup: ${out.mahsup} ay yazıldı`);
let s = performance.now();
const st = await start("/api/admin/devir/preview", base);
const p = st?.id ? { ...(await poll(`/api/admin/devir/preview/${st.id}`, 900_000)), id: st.id } : { state: `başlamadı ${JSON.stringify(st).slice(0, 400)}` };
out.onIzlemeMs = Math.round(performance.now() - s);
out.onIzlemeDurdurur = (p?.result?.onDenetim?.durdurur || []).map(item => item.kod);
console.log(`ön izleme ${p.state} ${out.onIzlemeMs} ms · DURDURUR ${JSON.stringify(out.onIzlemeDurdurur)}`);
s = performance.now();
const tst = await start("/api/admin/devir/uygula", { ...base, previewId: p.id });
const job = tst?.id ? await poll(`/api/admin/devir/uygula/${tst.id}`, 1_800_000) : { state: `başlamadı ${JSON.stringify(tst).slice(0, 400)}` };
out.takasMs = Math.round(performance.now() - s);
out.takasState = job.state;
console.log(`takas ${job.state} ${out.takasMs} ms ${job.state === "done" ? "" : JSON.stringify(job.nedenler || job).slice(0, 800)}`);
if (job.state !== "done") {
  writeFileSync(outFile, JSON.stringify(out, null, 1));
  process.exit(1);
}
// Değişen okuma yolları (devirli 002).
const bigCustomer = ro("SELECT account_id AS id FROM account_entries WHERE id LIKE 'devir-____-kalem-inv:%' AND kind = 'debt' GROUP BY account_id ORDER BY COUNT(*) DESC LIMIT 1")[0]?.id || "";
const depositCheque = ro("SELECT cheque_id AS id FROM cheque_collections WHERE status = 'pending' ORDER BY given_date LIMIT 1")[0]?.id || ro("SELECT id FROM cheques ORDER BY issue_date DESC LIMIT 1")[0]?.id || "";
const bigAccount = ro("SELECT account_id AS id FROM account_entries GROUP BY account_id ORDER BY COUNT(*) DESC LIMIT 1")[0]?.id || "";
out.secilen = { bigCustomer, depositCheque, bigAccount, kalem: ro("SELECT COUNT(*) AS n FROM account_entries WHERE id LIKE 'devir-____-kalem-inv:%' AND account_id = ?", bigCustomer)[0].n };
console.log(`seçilen: ${JSON.stringify(out.secilen)}`);
await measure("cekKarti", q(`/api/workspace/cheques/${depositCheque}`));
await measure("cekListesi", q("/api/workspace/cheques?limit=200"));
await measure("secici", q(`/api/workspace/invoices?tab=all&status=issued&pay=open&side=sale&account=${bigCustomer}&limit=200`));
await measure("faturaListesi", q("/api/workspace/invoices?tab=all&limit=200"));
await measure("arsivCariDetay", `${q(`/api/workspace/accounts/${bigAccount}`)}&hofArchive=${YIL}`);
await measure("arsivFaturaListesi", `${q("/api/workspace/invoices?tab=all&limit=200")}&hofArchive=${YIL}`);
await measure("arsivGenelBakis", `${q("/api/workspace/overview")}&hofArchive=${YIL}`);
await measure("geriAlOnBilgi", `/api/admin/devir/geri-al/on-bilgi?company=${company}`);
await measure("devirYedekleri", "/api/admin/devir/backups");
if (which === "yeni") {
  await measure("arsivBilgi", "/api/admin/devir/arsiv-bilgi");
  await measure("devirRaporu", `/api/admin/devir/rapor?company=${company}`);
}
// Açılış özeti (karşılaştırma; çalışma kimliği hariç).
const ozet = () => ({
  cari: ro("SELECT kind, COUNT(*) AS n, ROUND(SUM(amount), 2) AS s, CASE WHEN id LIKE 'devir-____-kalem-%' THEN 'kalem' ELSE 'net' END AS tur FROM account_entries WHERE devir_run <> '' GROUP BY kind, tur ORDER BY kind, tur"),
  kasa: ro("SELECT COUNT(*) AS n, ROUND(SUM(amount), 2) AS s FROM cash_entries WHERE devir_run <> ''"),
  stok: ro("SELECT COUNT(*) AS n, ROUND(SUM(qty), 4) AS q, ROUND(SUM(amount), 2) AS s FROM stock_moves WHERE devir_run <> ''"),
  kdv: ro("SELECT account, COUNT(*) AS n, SUM(minor) AS s FROM vat_openings WHERE devir_run <> '' GROUP BY account ORDER BY account"),
  fis: ro("SELECT l.account, SUM(l.debit_minor) AS b, SUM(l.credit_minor) AS a FROM ledger_voucher_lines l JOIN ledger_vouchers v ON v.id = l.voucher_id WHERE v.source LIKE 'devir:%' GROUP BY l.account ORDER BY l.account"),
  bagli: ro("SELECT COUNT(*) AS n FROM account_entries WHERE invoice_id LIKE 'devir-____-kalem-%' AND devir_run = ''")[0].n,
  calismalar: ro("SELECT devir_run AS run, COUNT(*) AS n FROM account_entries WHERE devir_run <> '' GROUP BY devir_run ORDER BY devir_run").map(row => row.n),
});
const mutabakat = async () => {
  const s1 = performance.now();
  const mut = body(await client.get(q("/api/workspace/ledger/integrity")));
  const checks = Array.isArray(mut?.checks) ? mut.checks : [];
  return { ms: Math.round(performance.now() - s1), toplam: checks.length, yesil: checks.filter(check => check.ok !== false).length, kirmizi: checks.filter(check => check.ok === false).map(check => check.code) };
};
const farklar = (a, b) => Object.keys(a).filter(key => JSON.stringify(a[key]) !== JSON.stringify(b[key]));
if (which === "yeni" && !YALNIZ_OKUMA) {
  out.devirOzet = ozet();
  out.devirMutabakat = await mutabakat();
  console.log(`devir Mutabakat ${out.devirMutabakat.yesil} / ${out.devirMutabakat.toplam} ${out.devirMutabakat.kirmizi.join(",")}`);
  const yenile = async (tag, duzelt) => {
    loop.reset();
    let t0 = performance.now();
    const started = await client.post("/api/admin/devir/yenile", { company, gerekce: "Ölçüm düzeltmesi", uyari: true });
    const jobId = body(started)?.id;
    const oturum = jobId ? await poll(`/api/admin/devir/yenile/${jobId}`, 900_000, item => item?.state && item.state !== "running") : null;
    const r = { baslatMs: Math.round(performance.now() - t0), baslatDongu: Math.round(loop.max / 1e6), durum: oturum?.state || `başlamadı ${started.status} ${JSON.stringify(started.data).slice(0, 400)}` };
    if (oturum?.state !== "oturum") return r;
    const sess = url => `${q(url)}&hofArchive=${YIL}&yenile=${jobId}`;
    t0 = performance.now();
    const acc = await client.get(sess("/api/workspace/accounts?limit=50"));
    r.oturumIlkOkumaMs = Math.round(performance.now() - t0);
    r.oturumIlkOkuma = acc.status;
    if (duzelt) {
      const res = await client.post(sess("/api/workspace/cash"), { kind: "in", amount: "10", date: "2026-12-31", description: "Ölçüm düzeltmesi", cashForce: true });
      r.duzeltme = res.status;
    }
    loop.reset();
    t0 = performance.now();
    await client.post(`/api/admin/devir/yenile/${jobId}/bitir`, {});
    const done = await poll(`/api/admin/devir/yenile/${jobId}`, 1_800_000);
    r.bitirMs = Math.round(performance.now() - t0);
    r.bitirDongu = Math.round(loop.max / 1e6);
    r.sonuc = done.state;
    r.nedenler = (done.nedenler || []).map(item => `${item.kod}: ${String(item.metin).slice(0, 300)}`);
    console.log(`${tag}: başlat ${r.baslatMs} ms (döngü ${r.baslatDongu}) · oturum ilk okuma ${r.oturumIlkOkumaMs} ms · Bitir ${r.bitirMs} ms (döngü ${r.bitirDongu}) · ${r.sonuc} ${r.nedenler.join(" | ")}`);
    return r;
  };
  out.yenile1 = await yenile("yenile-duzeltmesiz", false);
  out.yenile1Ozet = ozet();
  out.yenile1Fark = farklar(out.devirOzet, out.yenile1Ozet);
  out.yenile1Mutabakat = await mutabakat();
  console.log(`Yenile 1 açılış farkı: ${JSON.stringify(out.yenile1Fark)} · Mutabakat ${out.yenile1Mutabakat.yesil} / ${out.yenile1Mutabakat.toplam} ${out.yenile1Mutabakat.kirmizi.join(",")}`);
  out.yenile2 = await yenile("yenile-kasa-10", true);
  out.yenile2Ozet = ozet();
  out.yenile2Fark = farklar(out.yenile1Ozet, out.yenile2Ozet);
  out.yenile2KasaFark = Math.round(((out.yenile2Ozet.kasa[0]?.s || 0) - (out.yenile1Ozet.kasa[0]?.s || 0)) * 100) / 100;
  out.yenile2Mutabakat = await mutabakat();
  console.log(`Yenile 2 açılış farkı: ${JSON.stringify(out.yenile2Fark)} · kasa farkı ${out.yenile2KasaFark} · Mutabakat ${out.yenile2Mutabakat.yesil} / ${out.yenile2Mutabakat.toplam} ${out.yenile2Mutabakat.kirmizi.join(",")}`);
  await app.close();
  ({ app, client } = await open());
  out.yenidenAcilisMutabakat = await mutabakat();
  console.log(`yeniden açılış Mutabakat ${out.yenidenAcilisMutabakat.yesil} / ${out.yenidenAcilisMutabakat.toplam}`);
}
// Geri Al (kancasız; yeni kodda Yenile'den sonra, eski kodda takastan hemen sonra): ilk devrin öncesine döner.
  if (process.env.OLCUM_GERI_AL === "1") {
    let t0 = performance.now();
    const info = body(await client.get(`/api/admin/devir/geri-al/on-bilgi?company=${company}`));
    const onBilgiMs = Math.round(performance.now() - t0);
    loop.reset();
    t0 = performance.now();
    const started = await client.post("/api/admin/devir/geri-al", { company, confirm: "002", onay: "GERİ AL", password: PASS, gerekce: "Ölçüm: Yenile'den sonra geri alma", kayitSayisi: info?.sonrakiKayit?.toplam ?? 0 });
    const id = body(started)?.id;
    const done = id ? await poll(`/api/admin/devir/geri-al/${id}`, 1_800_000) : null;
    out.geriAl = { onBilgiMs, nedenler: (info?.nedenler || []).map(item => item.kod), yedek: info?.yedek?.ad || info?.yedek?.name || info?.yedek?.baslik || "", ms: Math.round(performance.now() - t0), dongu: Math.round(loop.max / 1e6), durum: done?.state || `başlamadı ${started.status} ${JSON.stringify(started.data).slice(0, 400)}` };
    out.geriAlOzet = ozet();
    out.geriAlMutabakat = await mutabakat();
    console.log(`Geri Al: ön bilgi ${onBilgiMs} ms · ${out.geriAl.ms} ms (döngü ${out.geriAl.dongu}) · ${out.geriAl.durum} · yedek ${out.geriAl.yedek} · devir satırı ${JSON.stringify(out.geriAlOzet.calismalar)} · Mutabakat ${out.geriAlMutabakat.yesil} / ${out.geriAlMutabakat.toplam} ${out.geriAlMutabakat.kirmizi.join(",")}`);
  }
out.loadEnd = load();
writeFileSync(outFile, JSON.stringify(out, null, 1));
console.log(`yük (sonda) ${load()}`);
await app.close();
process.exit(0);
