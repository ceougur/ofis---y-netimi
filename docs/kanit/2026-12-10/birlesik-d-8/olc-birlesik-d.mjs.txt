// Birleşik D (8) hız — KTA-POS2'nin olc-ktapos2.mjs'inden READS listesi değiştirilerek (uyarla-hiz.py); gerisi AYNEN.
// KTA-POS2 hız — KTA-POS'un olc-ktapos.mjs'inden (docs/kanit/2026-12-10/ktapos-hiz/) uyarlandı (uyarla.py): okumalar rolü süzen stok / kayıt okuyucuları; OLC_POS kayıt tahsilatı + stok satışı; Devri Yenile; açılış (göç) süresi.
// KTA-POS hız (ders 47 / 53) — KTA-X'in olc-kta-x.mjs'inden (docs/kanit/2026-12-09/kta-x-hiz/) uyarlandı. EK: devirsiz okumalara Banka › POS, Cari Bazında Tahsilat, Kasa Hareketleri
// (eski ↔ yeni yanıt özeti bayt bayt); Devir Raporu (ön izlemenin PDF / Excel'i, takastan sonra kalıcı rapor); OLC_POS=<n>: her türden bekleyen POS (cari tahsilatı, fatura peşini,
// kısmi aktarımlı üç taksitli tahsilat, taksit kartı tahsilatı) — yalnız yeni kodda devir 'done' beklenir.
// (eski başlık:) KTA-X hız (ders 47 / 53) — KTA-HAZIR'ın olc-kta.mjs'inden uyarlandı (o ajanın klasörü OKUNDU, kopyası bu klasörde). Değişen okuma yolları: Cari Listesi, cari kartı,
// Alacak Yaşlandırma, Mutabakat, Ana Defter, Alt Hesap Mizanı + devir ön izleme / kuru koşu / takas. OLC_POS=<n>: devirden önce programın API'siyle POS'lu banka hesabı + POS
// tanımı + 30.12'de n POS tahsilatı (valör K'den sonra — K'de bankaya geçmemiş) eklenir (yalnız yeni kodda devir 'done' beklenir; tabanda 'pos-bekleyen' DURDURUR).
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
const openStart = performance.now();
let { app, client } = await open();
console.log(`açılış (göç dahil) ${Math.round(performance.now() - openStart)} ms · sürüm ${app.store.get("PRAGMA user_version").user_version}`);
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
  for (let i = 0; i < Number(process.env.OLC_TEKRAR || 3); i += 1) {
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
const bigItem = () => app.store.get("SELECT item_id AS id FROM stock_moves GROUP BY item_id ORDER BY COUNT(*) DESC LIMIT 1")?.id || "";
const bigCase = () => app.store.get("SELECT case_key AS k FROM payments GROUP BY case_key ORDER BY COUNT(*) DESC LIMIT 1")?.k || "";
const R = "from=2026-01-01&to=2027-12-31";
const READS = () => [
  // Birleşik D (8) — değişen / dokunulan okuyucular: Rapor Merkezi Açık Faturalar (devir iade kolu returns: true), Alacak Yaşlandırma (şüpheli devir satırının vadesi), Genel Bakış
  // nakit akışı (açık kalem / yaşlandırma okuyucusu), Genel Bakış, Cari Listesi, Mutabakat (karşılaştırma için).
  ["acikFaturalar", "/api/workspace/report-center/acik-faturalar"],
  ["alacakYaslandirma", "/api/workspace/report-center/alacak-yaslandirma"],
  ["nakitAkisi", "/api/workspace/overview/nakit-akisi?preset=next30&overdue=1"],
  ["genelBakis", "/api/workspace/overview"],
  ["cariListesi", "/api/workspace/accounts"],
  ["mutabakat", "/api/workspace/ledger/integrity"],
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
  out.olcum[tag] = { status: res.status, ms: [Math.round(performance.now() - s0)], donguEnCok: Math.round(loop.max / 1e6), kilit: app.store.setting("ledger.lockedUntil", ""), vat: app.store.get("SELECT COUNT(*) AS n FROM vat_openings").n, ...Object.fromEntries(["payment_openings", "vat_invoice_openings"].map(t => [t, app.store.get("SELECT 1 AS f FROM sqlite_master WHERE type = 'table' AND name = ?", t) ? app.store.get(`SELECT COUNT(*) AS n FROM ${t}`).n : null])) };
  console.log(`${tag}: ${res.status} · ms ${out.olcum[tag].ms[0]} · döngü en çok ${out.olcum[tag].donguEnCok} · kilit ${out.olcum[tag].kilit} · vat ${out.olcum[tag].vat} · göç60 ${out.olcum[tag].payment_openings} · göç63 ${out.olcum[tag].vat_invoice_openings} · ${res.status === 200 ? "" : JSON.stringify(res.data).slice(0, 1500)}`);
};
for (const [tag, url] of READS()) await measure(`devirsiz-${tag}`, url);
// D4a TUR 14 hız ayrıştırması: OLC_KIP=yalniz-ay → yalnız devirsiz okumalar (OLC_TEKRAR kez; gürültüden ayırmak için), devirsiz çık.
if (process.env.OLC_KIP === "yalniz-ay") {
  writeFileSync(outFile, JSON.stringify(out, null, 1));
  process.exit(0);
}
if (process.env.OLC_KIP === "sifirla-devirsiz") {
  await typeChange("devirsiz-cariTuru");
  await resetRun("devirsiz-sifirla");
  writeFileSync(outFile, JSON.stringify(out, null, 1));
  process.exit(0);
}
// KTA-POS: OLC_POS — K'de bankaya geçmemiş her türden POS tahsilatı (programın API'si). Saat: 15.10 taksitli satışlar, 20.11 / 20.12 aktarım (kısmi), 30.12 cari tahsilatı / fatura
// peşini / taksit kartı tahsilatı; sonra saat 10.01.2027.
if (Number(process.env.OLC_POS || 0) > 0) {
  // KTA-POS2: OLC_POS=<n> — K'de bankaya geçmemiş KAYIT TAHSİLATI ve STOK SATIŞI POS'u (programın API'si): 15.10 üç taksitli (20.11 / 20.12 aktarımıyla KISMİ) ve 30.12 tek çekim.
  const n = Number(process.env.OLC_POS);
  const at = iso => app.config.now.set(iso);
  const acc = body(await client.post("/api/workspace/bank/accounts", { bankName: "Ziraat Bankası", name: "Ölçüm POS Hesabı", kind: "demand", currency: "TRY", usePos: true, opening: { date: "2026-01-01", amount: "0", confirmed: true } }));
  const posRes = await client.post("/api/workspace/bank/pos", { name: "Ölçüm POS", bankAccountId: acc?.id, kind: "physical", providerKind: "bank", tax: "bsmv_incl", valorRule: "business", valorDays: 2, installmentPayout: "monthly", provisionDays: 0, refundCommission: "proportional", validFrom: "2026-01-01", rates: [{ installments: 1, rate: "2,5" }, { installments: 3, rate: "3,5" }] });
  const posId = app.store.get("SELECT id FROM pos_terminals WHERE name = 'Ölçüm POS'")?.id;
  const cases = app.store.all("SELECT case_key AS k, MAX(case_title) AS t FROM payments GROUP BY case_key ORDER BY case_key LIMIT ?", n).map(row => ({ ...row }));
  const stockList = body(await client.get("/api/workspace/stock?limit=5000"));
  const items = (stockList?.items || []).filter(item => item.kind !== "service" && Number(item.qty) >= 10).slice(0, n).map(item => item.id);
  const tally = {};
  const note = (kind, res) => {
    const t = (tally[kind] ||= { ok: 0, red: 0, ilk: "" });
    if (res.status === 200) t.ok += 1;
    else {
      t.red += 1;
      t.ilk ||= `${res.status} ${JSON.stringify(res.data).slice(0, 200)}`;
    }
  };
  const kayit = (i, date, inst) => client.post(`/api/workspace/cases/${encodeURIComponent(cases[i % cases.length].k)}/payments`, { amount: String(300 + i), date, method: "card", posId, posInstallments: inst, note: "POS", caseTitle: cases[i % cases.length].t || "Kayıt" });
  const stok = (i, date, inst) => client.post(`/api/workspace/stock/${items[i % items.length]}/moves`, { kind: "out", qty: "1", unitPrice: String(200 + i), pay: "cash", method: "card", posId, posInstallments: inst, date, note: "POS satış" });
  at("2026-10-15T10:00:00+03:00");
  for (let i = 0; i < n; i += 1) note("kayitKismi", await kayit(i, "2026-10-15", 3));
  for (let i = 0; i < n; i += 1) note("stokKismi", await stok(i, "2026-10-15", 3));
  for (const day of ["2026-11-20", "2026-12-20"]) {
    at(`${day}T23:00:00+03:00`);
    note("aktarim", await client.post("/api/workspace/bank/settle", { posId }));
  }
  at("2026-12-30T10:00:00+03:00");
  for (let i = 0; i < n; i += 1) note("kayit", await kayit(i, "2026-12-30", 1));
  for (let i = 0; i < n; i += 1) note("stok", await stok(i, "2026-12-30", 1));
  at("2027-01-10T12:00:00+03:00");
  out.pos = { hesap: Boolean(acc?.id), posStatus: posRes.status, kayitSayisi: cases.length, urunSayisi: items.length, tally, bekleyen: app.store.get("SELECT COUNT(*) AS n FROM pos_sales s WHERE s.date <= ? AND EXISTS (SELECT 1 FROM pos_items i WHERE i.sale_id = s.id AND (i.status = 'pending' OR i.settled_on > ?))", K, K).n, kismi: app.store.get("SELECT COUNT(*) AS n FROM pos_sales s WHERE s.date <= ? AND EXISTS (SELECT 1 FROM pos_items i WHERE i.sale_id = s.id AND i.status = 'settled' AND i.settled_on <= ?) AND EXISTS (SELECT 1 FROM pos_items i WHERE i.sale_id = s.id AND i.status = 'pending')", K, K).n };
  console.log(`POS ekleme: ${JSON.stringify(out.pos)}`);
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
  for (const [tag, url] of [["devirRaporuPdf", `/api/admin/devir/preview/${p3.id}/report.pdf`], ["devirRaporuXlsx", `/api/admin/devir/preview/${p3.id}/report.xlsx`]]) {
    loop.reset();
    const s0 = performance.now();
    const res = await client.get(url);
    out.olcum[tag] = { status: res.status, ms: [Math.round(performance.now() - s0)], donguEnCok: Math.round(loop.max / 1e6) };
    console.log(`${tag}: ${res.status} · ms ${out.olcum[tag].ms[0]} · döngü en çok ${out.olcum[tag].donguEnCok}`);
  }
  out.bekleyenPosSatir = (p3?.result?.rapor?.rows || []).filter(row => row[0] === "Bekleyen POS").length;
  console.log(`Devir Raporu 'Bekleyen POS' satırı: ${out.bekleyenPosSatir}`);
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
    await measure("devirli-kaliciDevirRaporu", "/api/admin/devir/rapor?company=sirket-001&year=2026");
    const colOf = (t, c) => app.store.all(`PRAGMA table_info(${t})`).some(row => row.name === c);
    out.posIz = { payments: colOf("payments", "devir_role") ? app.store.get("SELECT COUNT(*) AS n FROM payments WHERE devir_role = 'pos'").n : null, stock_moves: colOf("stock_moves", "devir_role") ? app.store.get("SELECT COUNT(*) AS n FROM stock_moves WHERE devir_role = 'pos'").n : null, account_entries: app.store.get("SELECT COUNT(*) AS n FROM account_entries WHERE devir_role = 'pos'").n };
    console.log(`yeni yılda POS izi: ${JSON.stringify(out.posIz)}`);
    // Devri Yenile (rolü bilen silme yolu) — takastan sonra aynı K ile.
    {
      const s2 = performance.now();
      const rn = await start(process.env.OLC_YENILE_URL || "/api/admin/devir/yenile", { company: "sirket-001", uyari: true, gerekce: "Hız ölçümü için yenileme denemesi", ikinciOnay: true });
      let rj = rn?.id ? (rn.state === "oturum" ? rn : await poll(`${process.env.OLC_YENILE_URL || "/api/admin/devir/yenile"}/${rn.id}`, 1_800_000)) : { state: `başlamadı ${JSON.stringify(rn).slice(0, 300)}` };
      // 001'de yenileme oturumludur: başlat → 'oturum' (düzeltme penceresi) → Bitir (düzeltmesiz) → 'done'. Süre ikisinin toplamı; ayrıca oturum açılışı.
      out.yenileOturumMs = Math.round(performance.now() - s2);
      if (rj.state === "oturum") {
        const bt = await start(`/api/admin/devir/yenile/${rn.id}/bitir`, {});
        rj = bt?.state && bt.state !== "running" && bt.state !== "oturum" ? bt : null;
        for (const deadline = Date.now() + 1_800_000; !rj && Date.now() < deadline; ) {
          const cur = body(await client.get(`/api/admin/devir/yenile/${rn.id}`));
          if (cur?.state && cur.state !== "running" && cur.state !== "oturum") rj = cur;
          else await new Promise(res => setTimeout(res, 300));
        }
        rj ||= { state: "zaman-asimi" };
      }
      out.yenileMs = Math.round(performance.now() - s2);
      out.yenileState = rj.state;
      console.log(`Devri Yenile ${rj.state} ${out.yenileMs} ms · ${JSON.stringify(rj.nedenler || rj.error || "").slice(0, 600)}`);
      if (rj.state === "done") {
        await app.close();
        const s3 = performance.now();
        ({ app, client } = await open());
        out.yenileAcilisMs = Math.round(performance.now() - s3);
        const colOf2 = (t, c) => app.store.all(`PRAGMA table_info(${t})`).some(row => row.name === c);
        out.yenileIz = { payments: colOf2("payments", "devir_role") ? app.store.get("SELECT COUNT(*) AS n FROM payments WHERE devir_role = 'pos'").n : null, stock_moves: colOf2("stock_moves", "devir_role") ? app.store.get("SELECT COUNT(*) AS n FROM stock_moves WHERE devir_role = 'pos'").n : null };
        const s4 = performance.now();
        const mut2 = body(await client.get("/api/workspace/ledger/integrity"));
        out.yenileMutabakat = { ms: Math.round(performance.now() - s4), kirmizi: (mut2?.checks || []).filter(check => check.ok === false).map(check => check.code) };
        console.log(`Devri Yenile sonrası açılış ${out.yenileAcilisMs} ms · iz ${JSON.stringify(out.yenileIz)} · Mutabakat ${JSON.stringify(out.yenileMutabakat)}`);
      }
    }
    console.log(`yeni yılda POS izi satırı: ${out.posIz}`);
  }
}
out.loadEnd = load();
writeFileSync(outFile, JSON.stringify(out, null, 1));
console.log(`yük (sonda) ${load()}`);
process.exit(0);
