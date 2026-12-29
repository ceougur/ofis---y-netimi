// 2.5.2 D5 TUR 1 — EKRAN: DEVİRSİZ dosyada 'bu dönem arşivde' notunun dokunduğu ekranlar ESKİSİYLE AYNI (BM-D4A9-5: devirsiz dosyada DOM değişmez).
// Aynı veri (programın API'si) iki kodda kurulur; Rapor Merkezi (Cari Tahsilat: Geçen Ay / Bu Yıl / Tüm Zamanlar), Cari kartı ve Genel Bakış › Cari Mizanı açılır; ana alanların HTML'i
// (kimlikler ve süreye bağlı sayılar ayıklanarak) dosyaya yazılır. Ana oturum iki çıktıyı karşılaştırır:
//   DEPO=<eski kök> D5_DOM_OUT=/…/eski.json node test/e2e/senaryo-d5-devirsiz-dom-252.mjs
//   D5_DOM_OUT=/…/yeni.json node test/e2e/senaryo-d5-devirsiz-dom-252.mjs   →   cmp eski.json yeni.json
// Bu betik kendi içinde de denetler: devirsiz dosyada not ([data-devir-arsiv-not]) hiçbir ekranda yok ve arşiv şeridi yok.
// DERS 59 — hangi yanlış kod bu testi geçerdi? Devirsiz dosyada da boş bir not kabı / sarmalayıcı ekleyen kod: HTML karşılaştırması (eski ↔ yeni) ayırt eder; yalnız 'not yok'
// denetimi ayırt etmezdi. Tarihler: sunucu ve tarayıcı saati 05.01.2027 (Geçen Ay = Aralık 2026 — devirli dosyada not çıkacak dönem).
import "../fixtures/surec-saati-sabah.mjs";
import fs, { mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { chromium } from "playwright";
import { withRealDate } from "../fixtures/gercek-saat.mjs";

process.env.HUKUK_LICENSE_URL ||= "http://127.0.0.1:9";
const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = process.env.DEPO ? path.resolve(process.env.DEPO) : path.resolve(HERE, "..", "..");
const imp = rel => import(pathToFileURL(path.join(ROOT, rel)).href);
const { createApp } = await imp("server/app.mjs");
const { buildXlsx } = await imp("server/lib/xlsx-write.mjs");
const OUT_FILE = process.env.D5_DOM_OUT || "";
// Ekran görüntüleri (önce / sonra gözle karşılaştırma): EKRAN_DIR (yoksa test/e2e/artifacts/senaryo-d5-devirsiz-dom-252).
const SHOTS = process.env.EKRAN_DIR || path.join(HERE, "artifacts", "senaryo-d5-devirsiz-dom-252");
fs.mkdirSync(SHOTS, { recursive: true });
const PASS = "Prova-Admin-2026!";
const NOW_ISO = "2027-01-05T10:00:00+03:00";
const root = mkdtempSync(path.join(process.env.TMPDIR || tmpdir(), "destekofis-d5-dom-"));
const startXlsx = path.join(root, "baslangic.xlsx");
writeFileSync(startXlsx, buildXlsx([{ name: "Kayıtlar", columns: ["Ad Soyad", "Telefon"], rows: [{ "Ad Soyad": "Örnek Kişi", Telefon: "0532 000 00 09" }] }], { title: "Kayıtlar" }));
const app = createApp({ dataDir: path.join(root, "data"), backupDir: path.join(root, "backups"), logLevel: "warn", scheduleBackups: false, now: { time: NOW_ISO, fixed: true }, env: { HUKUK_ADMIN_PASSWORD: PASS, HUKUK_DATASET_AUTOSYNC: "0" }, license: { enforce: false, machineId: "0123456789abcdef0123456789abcdef" }, startLicenseTimers: false });
const { port } = await app.listen(0, "127.0.0.1");
const BASE = `http://127.0.0.1:${port}`;
const browser = await chromium.launch({ env: { ...process.env, LANG: "tr_TR.UTF-8" } });
const context = await browser.newContext({ viewport: { width: 1366, height: 960 }, locale: "tr-TR", deviceScaleFactor: 1 });
await withRealDate(() => context.clock.setFixedTime(new Date(NOW_ISO)));
await context.addInitScript(() => {
  document.addEventListener("DOMContentLoaded", () => document.head.appendChild(Object.assign(document.createElement("style"), { textContent: "#hof-license-bar,.hof-license-notice{display:none!important}" })));
});
const MODAL = ".hof-modal-backdrop.is-visible";
const TOP = `${MODAL}:nth-last-child(1 of ${MODAL})`;
const RC = `${TOP} .hof-rc`;
let passed = 0;
let failed = 0;
const ok = (cond, label) => {
  if (cond) passed += 1;
  else failed += 1;
  console.log(`  ${cond ? "✓" : "✗"} ${label}`);
};
// Kimlikler (rastgele), saat / süre yazıları ve "x sn önce" gibi göreli metinler ayıklanır; kalan HTML iki kodda bayt bayt karşılaştırılır.
const normal = html =>
  String(html || "")
    .replace(/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/gi, "<kimlik>")
    .replace(/\b[a-z]+-[0-9a-f]{10,}\b/gi, "<kimlik>")
    .replace(/\b\d{1,2}:\d{2}(:\d{2})?\b/g, "<saat>")
    .replace(/\s+/g, " ")
    .trim();
const page = await context.newPage();
page.setDefaultTimeout(20000);
const snaps = {};
try {
  await page.goto(`${BASE}/`);
  await page.fill("#hof-auth input[name=username]", "admin");
  await page.fill("#hof-auth input[name=password]", PASS);
  await Promise.all([page.waitForEvent("load"), page.click('#hof-auth button[type="submit"]')]);
  await page.waitForSelector("#hof-start .hof-drop");
  await (await page.$("#hof-start .hof-drop input[type=file]")).setInputFiles(startXlsx);
  await page.waitForSelector(`${MODAL} .hof-mapping`, { timeout: 30000 });
  await Promise.all([page.waitForEvent("load", { timeout: 30000 }), page.click(`${MODAL} [data-mode="replace"]`)]);
  await page.waitForSelector("#hof-sidecard", { timeout: 60000 });
  const api = (method, url, body) =>
    page.evaluate(
      async ([method, url, body]) => {
        const res = await fetch(url, { method, headers: body ? { "content-type": "application/json" } : {}, body: body ? JSON.stringify(body) : undefined });
        const json = await res.json().catch(() => null);
        if (res.status !== 200) throw new Error(`${url}: ${res.status} ${JSON.stringify(json).slice(0, 200)}`);
        return json?.data ?? json;
      },
      [method, url, body],
    );
  const c = (await api("POST", "/api/workspace/accounts", { name: "Deniz Yapı", type: "customer" })).id;
  await api("POST", "/api/workspace/cash/opening", { amount: "50000", date: "2026-01-01" });
  await api("POST", `/api/workspace/accounts/${c}/entries`, { kind: "debt", amount: "1200", date: "2026-12-10", note: "Aralık satışı" });
  await api("POST", `/api/workspace/accounts/${c}/entries`, { kind: "in", amount: "500", date: "2026-12-20", note: "Aralık tahsilatı", method: "cash", cashForce: true });
  await api("POST", `/api/workspace/accounts/${c}/entries`, { kind: "debt", amount: "300", date: "2027-01-02", note: "Ocak borcu" });
  await page.reload();
  await page.waitForSelector("#hof-sidecard", { timeout: 60000 });

  // Rapor Merkezi — Cari Tahsilat, üç ön ayar
  await page.click('#hof-sidecard [data-action="analytics"]');
  await page.waitForSelector(`${MODAL} .hof-rep .hof-rep-tabs`);
  await page.click(`${MODAL} .hof-rep [data-tab="all"]`);
  await page.click(`${RC} [data-report="cari-tahsilat"]`);
  await page.waitForSelector(`${RC} [data-rc-result]`);
  for (const preset of ["lastMonth", "thisYear", "all"]) {
    await page.click(`${RC} .hof-rc-range [data-preset="${preset}"]`);
    await page.waitForTimeout(1800);
    snaps[`rapor-merkezi:${preset}`] = normal(await page.$eval(`${RC} [data-rc-main]`, node => node.innerHTML));
    await page.screenshot({ path: path.join(SHOTS, `0${["lastMonth", "thisYear", "all"].indexOf(preset) + 1}-rapor-merkezi-${preset}.png`) });
    ok(!(await page.$(`${RC} [data-devir-arsiv-not]`)), `Rapor Merkezi ${preset}: devirsiz dosyada not yok`);
  }
  // Genel Bakış › Cari Mizanı
  await page.click(`${MODAL} .hof-rep [data-tab="mizan"]`);
  await page.waitForSelector(`${MODAL} .hof-rep .hof-rep-table`);
  await page.waitForTimeout(1200);
  snaps["genel-bakis:mizan"] = normal(await page.$eval(`${MODAL} .hof-rep`, node => node.innerHTML));
  await page.screenshot({ path: path.join(SHOTS, "04-genel-bakis-mizan.png") });
  ok(!(await page.$(`${MODAL} [data-devir-arsiv-not]`)), "Cari Mizanı: devirsiz dosyada not yok");
  await page.keyboard.press("Escape");
  await page.waitForTimeout(500);
  // Cari kartı
  await page.evaluate(id => window.HOF.accounts.open(id), c);
  await page.waitForSelector(`${TOP} .hof-plans-entries`);
  await page.waitForTimeout(1200);
  snaps["cari-karti"] = normal(await page.$eval(`${TOP} .hof-plans-entries`, node => node.parentElement.innerHTML));
  await page.screenshot({ path: path.join(SHOTS, "05-cari-karti.png") });
  ok(!(await page.$(`${TOP} [data-devir-arsiv-not]`)), "Cari kartı: devirsiz dosyada not yok");
  ok(!(await page.$("#hof-archive-bar")), "arşiv şeridi yok");
  if (OUT_FILE) writeFileSync(OUT_FILE, `${JSON.stringify(snaps, null, 2)}\n`);
  ok(Object.keys(snaps).length === 5, `5 ekran kaydedildi (${Object.keys(snaps).join(", ")})`);
} catch (error) {
  failed += 1;
  console.log(`  ✗ beklenmeyen: ${error.stack || error.message}`);
} finally {
  await browser.close();
  await app.close().catch(() => {});
  fs.rmSync(root, { recursive: true, force: true });
}
console.log(`\nsenaryo-d5-devirsiz-dom-252: ${passed} denetim geçti, ${failed} başarısız`);
process.exit(failed ? 1 : 0);
