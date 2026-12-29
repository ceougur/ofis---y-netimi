// 2.5.2 D5 TUR 2 — EKRAN: Devri Yenile baştan sona, kullanıcı gibi (tasarım docs/devir/2.5.2-DEVAM/d5t2-tasarim.md).
// Akış: 001 devri (program yeniden başlar) ve 002 devri (programın kendi API'siyle; veri test/fixtures/d4c2-yenile-ortak.mjs + Kasım borcu + Aralık'ta tahsile verilen çek) →
//   Yönetim › Yıl Sonu Devri (002): Devir Raporu (kalıcı; ekran = API = Excel) → Devri Yenile (uyarı, gerekçe klavyeyle, onay kutusu Tab + Boşluk) → oturum → Düzeltme Oturumuna Git (şerit;
//   '+ Sayfa' yok) → Aralık borcu 700 → 900 cari kartından (klavye), öbür düzeltmeler oturumun kendi istekleriyle → oturumda izinsiz yazma (sunucunun cümlesi) → Bitir (şeritten) → Devir
//   Yenilendi + kalıcı rapor (önceki rapor saklı) → yeni yılın açılışı 900 (veri tabanı) ve Ocak tahsilatının bağı korunmuş → sayfa yenile (durum: Yenilendi) → Arşivi Aç başka pencerede
//   seçim 001'e döndükten sonra (sonda: arşiv 002'nin; seçim değişmez; şerit 'Devir Yenilendi') → çalışma yılı: çek kartında arşiv künyesi, Kapatılacak Fatura'da devir kalemi (300 tahsilat
//   ikinci kaleme), KDV Özeti'nde arşiv notu → ikinci Yenile + Vazgeç (veri ve arşiv bayt bayt aynı) → beyan dönemi geçince ikinci onay → 001: Devri Yenile pasif + sunucunun
//   cümlesi → yetkisiz kullanıcı (Devri Yenile uçları 403; arşiv şeridi arsiv-bilgi'den kesim ve yenilenme) → Şirket Verisini Sıfırla (F: devirli dosyada kilit cümlesi).
// Sayılar veri tabanından / API'den (ders 3); insan hızı + klavye (ders 12); ders 57 (yeni düğmeler komşularıyla aynı yazı / punto / yükseklik); sahte saat (ders 13); lisans servisi yok (ders 30);
// en üstteki görünür pencere (ders 39).
// DERS 59 — HANGİ YANLIŞ KOD BU TESTİ GEÇERDİ?
//   (a) Oturum isteklerini canlıya gönderen kod: canlı dosyanın borcu 700 KALMALI (oturumda 900), arşiv özeti oturum boyunca aynı; Bitir'den sonra yeni yılın açılışı 900 (700 değil).
//   (b) Seçicide devir kalemini göstermeyen / otomatik kapamaya bırakan kod: iki devir kalemi var (Aralık faturası kalan 700 — Kasım borcu ve 100'ü çekle kapandı, 400 Ocak'ta; oturumda
//       kesilen fatura 600, vadesi sonra). 300 seçilen İKİNCİ kaleme gider (600 → 300, ilki 700 kalır); otomatik (vadesi en önce gelen) ilkini kapatırdı (700 → 400, ikincisi 600).
//       Cari bakiyesi (1.000) iki yolda aynıdır — ayırt eden kalemlerin kalanı ve veri tabanındaki bağdır.
//   (c) Arşivi Aç'ta şirketi seçimden alan kod: seçim 001'deyken açılan pencere 002'nin arşivini göstermeli (Düzeltilecek Cari bakiyesi 900); seçim 001'de KALMALI.
//   (d) Vazgeç'ten sonra canlıya / arşive dokunan kod: iki özet bayt bayt aynı.
//   (e) Sıfırla'da eski 'kaldırıldı' cümlesi: devirli dosyada kilit 31.03.2027 iken sıfırlama 31.12.2026'ya indirir → 'indirildi' cümlesi; 'kaldırıldı' YOK.
//   (f) 001'de düğmeyi durum alanından değil eski kuralla kapatan kod: D4c TUR 3 001'de Devri Yenile'yi açtı (yenile.durum 'hazir') → düğme AÇIK, neden kutusu YOK
//       (D5 TUR 3, BİLEREK DEĞİŞTİ; önceki beklenti: disabled + 'İlk şirketin (001) devri yenilenmek istendi').
// Çalıştırma: LANG=tr_TR.UTF-8 node test/e2e/senaryo-d5t2-yenile.mjs   (EKRAN_DIR=<klasör> ekran görüntüleri; DEPO=<eski kod kopyası> eski kodla)
import "../fixtures/surec-saati-sabah.mjs";
import fs, { mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { chromium } from "playwright";
import { sayfaKutusunuAc } from "./ana-ekran-yardimci.mjs";
import { withRealDate } from "../fixtures/gercek-saat.mjs";

process.env.HUKUK_LICENSE_URL ||= "http://127.0.0.1:9";
const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = process.env.DEPO ? path.resolve(process.env.DEPO) : path.resolve(HERE, "..", "..");
const imp = rel => import(pathToFileURL(path.join(ROOT, rel)).href);
const { createApp } = await imp("server/app.mjs");
const { K, at, basicScenario, takas, dataDigest, fileSha } = await imp("test/fixtures/devir-d4b2-ortak.mjs");
const { YIL, read, yenileVerisi, acilislar, bag } = await imp("test/fixtures/d4c2-yenile-ortak.mjs");
const { xlsxSheets } = await imp("test/banka-210-ortak.mjs");
const { archiveFileOf } = await imp("server/lib/devir/archives.mjs");

const OUT = process.env.EKRAN_DIR || path.join(HERE, "artifacts", "senaryo-d5t2-yenile");
fs.rmSync(OUT, { recursive: true, force: true });
fs.mkdirSync(OUT, { recursive: true });
const PASS = "Prova-Admin-2026!";
const PASS_M = "Muhasebe-Kisi-2026!";
const NOW_ISO = "2027-01-05T10:00:00+03:00";
const root = mkdtempSync(path.join(process.env.TMPDIR || tmpdir(), "destekofis-d5t2-"));
// İlk veri sayfası (programın başlangıç ekranından Excel) — sayfa şeridi ('+ Sayfa') ancak veri sayfası olunca görünür; oturum / arşivde yokluğu buna göre anlamlıdır.
const { buildXlsx } = await imp("server/lib/xlsx-write.mjs");
const startXlsx = path.join(root, "baslangic.xlsx");
writeFileSync(startXlsx, buildXlsx([{ name: "Kayıtlar", columns: ["Ad Soyad", "Telefon"], rows: [{ "Ad Soyad": "Örnek Kişi", Telefon: "0532 000 00 09" }] }], { title: "Kayıtlar" }));
const options = { dataDir: path.join(root, "data"), backupDir: path.join(root, "backups"), logLevel: "warn", scheduleBackups: false, now: { time: NOW_ISO, fixed: true }, env: { HUKUK_ADMIN_PASSWORD: PASS, HUKUK_DATASET_AUTOSYNC: "0" }, license: { enforce: false, machineId: "0123456789abcdef0123456789abcdef" }, startLicenseTimers: false };
let app = null;
let port = 0;
let restarts = 0;
async function open() {
  app = createApp({ ...options });
  app.onRestartRequest(async () => {
    await app.close();
    restarts += 1;
    await open();
  });
  ({ port } = await app.listen(port, "127.0.0.1"));
}
await open();
const BASE = `http://127.0.0.1:${port}`;

const browser = await chromium.launch({ env: { ...process.env, LANG: "tr_TR.UTF-8" } });
const newContext = async () => {
  const context = await browser.newContext({ viewport: { width: 1366, height: 960 }, locale: "tr-TR", deviceScaleFactor: 1 });
  await withRealDate(() => context.clock.setFixedTime(new Date(NOW_ISO)));
  await context.addInitScript(() => {
    document.addEventListener("DOMContentLoaded", () => document.head.appendChild(Object.assign(document.createElement("style"), { textContent: "#hof-license-bar,.hof-license-notice{display:none!important}" })));
  });
  return context;
};
const MODAL = ".hof-modal-backdrop.is-visible";
const TOP = `${MODAL}:nth-last-child(1 of ${MODAL})`;
// Sayfanın oturumuyla API (program yeniden başlarken ağ hatası: yarım sn arayla yeniden denenir).
const apiOf = target => {
  const call = async (method, url, body) => {
    for (let i = 0; ; i += 1) {
      try {
        return await target.evaluate(
          async ([method, url, body]) => {
            const res = await fetch(url, { method, headers: body ? { "content-type": "application/json" } : {}, body: body ? JSON.stringify(body) : undefined });
            const json = await res.json().catch(() => null);
            return { status: res.status, code: json?.code || "", data: json && "ok" in json ? (json.data ?? json) : json };
          },
          [method, url, body],
        );
      } catch (error) {
        if (i > 60) throw error;
        await new Promise(resolve => setTimeout(resolve, 500));
      }
    }
  };
  return { get: url => call("GET", url), post: (url, body = {}) => call("POST", url, body), put: (url, body = {}) => call("PUT", url, body) };
};
const must = async (label, promise) => {
  const res = await promise;
  if (res.status !== 200) throw new Error(`${label}: ${res.status} ${JSON.stringify(res.data).slice(0, 400)}`);
  return res.data;
};
let passed = 0;
let failed = 0;
const ok = (cond, label) => {
  if (cond) passed += 1;
  else failed += 1;
  console.log(`  ${cond ? "✓" : "✗"} ${label}`);
};
const text = (page, sel) => page.$eval(sel, node => node.textContent.replace(/\s+/g, " ").trim()).catch(() => "");
// 2.5.3 P3a / DZ1: yedek adı ekranda okunur metin ("… — Devri Yenile Öncesi Yedek (2026)"), ham dosya adı title'da (BM-253-CI1176).
const title = (page, sel) => page.$eval(sel, node => node.getAttribute("title") || "").catch(() => "");
const typeHuman = async (page, sel, value) => {
  await page.click(sel);
  await page.keyboard.type(value, { delay: 60 });
};
const style = (page, sel) =>
  page.$eval(sel, node => {
    const s = getComputedStyle(node);
    return { font: s.fontFamily, size: s.fontSize, height: Math.round(node.getBoundingClientRect().height), radius: s.borderRadius };
  });
const sameStyle = (a, b) => Boolean(a && b) && a.font === b.font && a.size === b.size && Math.abs(a.height - b.height) <= 1 && a.radius === b.radius;
const login = async (page, user, pass) => {
  await page.goto(`${BASE}/`);
  await page.fill("#hof-auth input[name=username]", user);
  await page.fill("#hof-auth input[name=password]", pass);
  await Promise.all([page.waitForEvent("load"), page.click('#hof-auth button[type="submit"]')]);
  await page.waitForSelector("#hof-sidecard", { timeout: 60000 });
};
const dirOf = company => app.companies.dirsOf(app.companies.get(company)).dataDir;
const veriYukle = async target => {
  await target.waitForSelector("#hof-start .hof-drop");
  await (await target.$("#hof-start .hof-drop input[type=file]")).setInputFiles(startXlsx);
  await target.waitForSelector(`${MODAL} .hof-mapping`, { timeout: 30000 });
  await Promise.all([target.waitForEvent("load", { timeout: 30000 }), target.click(`${MODAL} [data-mode="replace"]`)]);
  await target.waitForSelector("#hof-sidecard", { timeout: 60000 });
};
const liveOf = company => path.join(dirOf(company), "destekofis.sqlite");
const archiveOf = company => archiveFileOf(dirOf(company), YIL);
const errors = [];
// Aynı adrese yalnız # farkıyla gitmek sayfayı yeniden yüklemez (şirket seçimi okunmaz) → önce boş sayfa.
const fresh = async (target, url) => {
  await target.goto("about:blank");
  await target.goto(url);
};

const context = await newContext();
const page = await context.newPage();
page.setDefaultTimeout(30000);
page.on("pageerror", error => errors.push(`pageerror ${error.message}`));
const shot = (name, target = page) => target.screenshot({ path: path.join(OUT, `${name}.png`), fullPage: false });
try {
  await login(page, "admin", PASS);
  await veriYukle(page);
  const api = apiOf(page);

  // ---------- Veri: 001 devri (yeniden başlatma) ve 002 devri — programın kendi API'si ----------
  await basicScenario(api);
  await takas(api);
  // 001 devri: program yeniden başlar (servis yöneticisi benzetimi); yeni yıl dosyası açılışta devreye girer.
  for (let i = 0; restarts < 1 && i < 600; i += 1) await new Promise(resolve => setTimeout(resolve, 100));
  ok(restarts === 1, `001 devri: program yeniden başladı (${restarts})`);
  await must("yeniden açıldı", api.get("/api/companies"));
  const after001 = await must("arşivler", api.get("/api/admin/devir/archives"));
  ok(after001.archives.some(item => item.companyId === "sirket-001" && String(item.year) === YIL), "001 devri yapıldı (arşiv kayıtlı)");
  const created = (await must("002", api.post("/api/companies", { name: "Yenile Şirketi" }))).company;
  const co = created.id;
  const label002 = created.label;
  await must("seçim 002 (veri sayfası için)", api.post("/api/companies/select", { id: co }));
  await fresh(page, `${BASE}/`);
  await veriYukle(page);
  ok((await page.$$("#hof-pages .hof-pages-add")).length === 1, "002 çalışma yılında '+ Sayfa' var (karşılaştırmanın dişi)");
  const ids = await yenileVerisi(api, co);
  const post = (label, url, body) => must(label, api.post(at(url, co), body));
  await post("Kasım borcu (eski kalem)", `/api/workspace/accounts/${ids.c3}/entries`, { kind: "debt", amount: "200", date: "2026-11-01", note: "Kasım hizmeti" });
  await api.post(at("/api/workspace/bank/setup/dismiss", co), {});
  const bank = (await post("banka", "/api/workspace/bank/accounts", { bankName: "Ziraat Bankası", name: "Tahsil Hesabı", kind: "demand", currency: "TRY", useCheque: true, useNote: true, opening: { date: "2026-01-01", amount: "0", confirmed: true } })).id;
  const cheque = (await post("alınan çek", "/api/workspace/cheques", { direction: "in", instrument: "cheque", accountId: ids.c3, amount: "300", issueDate: "2026-11-10", dueDate: "2027-01-25", serialNo: "GRD-1", bank: "Ziraat" })).id;
  await post("Aralık'ta bankaya tahsile", `/api/workspace/cheques/${cheque}/actions`, { action: "bank-deposit", date: "2026-12-10", bankAccountId: bank, method: "cash", cashForce: true });
  const done = await takas(api, { company: co });
  ok(done.job.state === "done", `002 devri tamam (${done.job.state})`);
  const userRes = await must("muhasebe kullanıcısı", api.post("/api/admin/users", { username: "muhasebe1", name: "Muhasebe Bir", role: "muhasebe", password: PASS_M, mustChangePassword: false }));
  const userId = userRes.user?.id || userRes.id;
  await must("muhasebeye 001 + 002", api.put(`/api/companies/access/${userId}`, { companies: ["sirket-001", co] }));

  // ---------- Yönetim › Yıl Sonu Devri (002) ----------
  await must("seçim 002", api.post("/api/companies/select", { id: co }));
  await fresh(page, `${BASE}/admin.html#devir`);
  await page.waitForSelector(`#adm-devir [data-devir-yenile="${YIL}"]`);
  ok(!(await page.$eval(`#adm-devir [data-devir-yenile="${YIL}"]`, node => node.disabled)), "002: Devri Yenile açık");
  ok(sameStyle(await style(page, `#adm-devir [data-devir-yenile="${YIL}"]`), await style(page, `#adm-devir [data-devir-dogrula="${YIL}"]`)), "ders 57: Devri Yenile komşusu Doğrula ile aynı görünür");
  ok(sameStyle(await style(page, `#adm-devir [data-devir-rapor="${YIL}"]`), await style(page, `#adm-devir [data-devir-dogrula="${YIL}"]`)), "ders 57: Devir Raporu komşusu Doğrula ile aynı görünür");
  await shot("01-durum-002");
  await page.click(`#adm-devir [data-devir-rapor="${YIL}"]`);
  await page.waitForSelector("#adm-devir [data-devir-kalici-rapor] [data-devir-rapor] tbody tr");
  const rapor1 = await must("kalıcı rapor", api.get(`/api/admin/devir/rapor?company=${co}&year=${YIL}`));
  const ekranSatir = await page.$$eval("#adm-devir [data-devir-kalici-rapor] [data-devir-rapor] tbody tr", rows => rows.length);
  ok(ekranSatir === rapor1.rapor.rows.length && ekranSatir > 0, `kalıcı Devir Raporu: ekran ${ekranSatir} satır = API ${rapor1.rapor.rows.length}`);
  const xlsxHref = await page.$eval("#adm-devir [data-devir-kalici-rapor] a[download]", node => node.href);
  const xlsx = await page.evaluate(async url => Array.from(new Uint8Array(await (await fetch(url)).arrayBuffer())), xlsxHref);
  const sheets = xlsxSheets(Buffer.from(xlsx));
  const xlsxRows = Object.values(sheets)[0] || [];
  ok(xlsxRows.some(row => row.includes("TOPLAM") || row.some?.(cell => String(cell).includes("TOPLAM"))) || xlsxRows.length >= ekranSatir, `Excel: ${xlsxRows.length} satır (ekran ${ekranSatir})`);
  const pdfStatus = await page.evaluate(async url => (await fetch(url)).status, `${BASE}/api/admin/devir/rapor.pdf?company=${co}&year=${YIL}`);
  ok(pdfStatus === 200, `PDF ${pdfStatus}`);
  await shot("02-kalici-rapor");
  await page.click("#adm-devir [data-devir-durum-don]");
  await page.waitForSelector(`#adm-devir [data-devir-yenile="${YIL}"]`);

  // ---------- Devri Yenile penceresi (klavye) ----------
  const liveBefore = dataDigest(liveOf(co));
  const archiveBefore = fileSha(archiveOf(co));
  await page.click(`#adm-devir [data-devir-yenile="${YIL}"]`);
  await page.waitForSelector(`${TOP} [data-devir-yenile-form]`);
  const uyari = await text(page, `${TOP} [data-devir-yenile-uyari]`);
  ok(uyari.includes("beyannamesi verildiyse") && uyari.includes("Mali müşavirinizle görüşün"), `uyarı sunucunun metniyle: ${uyari.slice(0, 80)}…`);
  ok(await page.$eval(`${TOP} [data-devir-yenile-onay]`, node => node.disabled), "gerekçesiz düğme pasif");
  ok((await text(page, `${TOP} [data-devir-yenile-form-neden]`)) === "Gerekçe en az 3 harf olmalı.", "pasif düğmenin nedeni görünür");
  await typeHuman(page, `${TOP} textarea[name=gerekce]`, "Aralık borcu 900 olmalı");
  ok((await text(page, `${TOP} [data-devir-yenile-form-neden]`)).includes("onay kutusunu"), "uyarı onaysız: neden değişti");
  await page.keyboard.press("Shift+Tab");
  await page.keyboard.press("Space");
  ok(!(await page.$eval(`${TOP} [data-devir-yenile-onay]`, node => node.disabled)), "gerekçe + onay: düğme açık");
  await shot("03-yenile-pencere");
  await page.click(`${TOP} [data-devir-yenile-onay]`);
  await page.waitForSelector('#adm-devir [data-devir-yenile-durum="oturum"]', { timeout: 120000 });
  const son = await text(page, "#adm-devir [data-devir-yenile-son]");
  ok(/\d{2}\.\d{2}\.\d{4} \d{2}:\d{2}'(a|e|ya|ye) kadar/.test(son), `oturumun son anı: ${son}`);
  await shot("04-oturum-acik");

  // ---------- Oturum sayfası ----------
  await Promise.all([page.waitForURL(/yenile=yenile-/), page.click("#adm-devir [data-devir-yenile-git]")]);
  await page.waitForSelector("#hof-archive-bar[data-renew-bar]");
  await page.waitForFunction(() => /'(a|e|ya|ye) kadar/.test(document.querySelector("#hof-archive-bar [data-renew-until]")?.textContent || ""));
  const serit = await text(page, "#hof-archive-bar");
  ok(serit.startsWith("Devir Düzeltme Oturumu") && serit.includes(`${YIL} Arşivi`) && serit.includes("Bitir") && serit.includes("Vazgeç"), `şerit: ${serit}`);
  await page.waitForFunction(label => document.querySelector("#hof-archive-bar [data-archive-company]")?.textContent.includes(label), label002);
  ok(sameStyle(await style(page, "#hof-archive-bar [data-renew-finish]"), await style(page, "#hof-archive-bar [data-renew-cancel]")), "ders 57: Bitir ve Vazgeç aynı görünür");
  await sayfaKutusunuAc(page, { timeout: 30000 }); // 2.5.6 K2: sayfa listesi açılır kutuda; '+ Sayfa' kutu açıkken aranır
  await page.waitForSelector("#hof-pages .hof-pages-list");
  ok((await page.$$(".hof-pages-add")).length === 0, "oturumda sayfa şeridi var, '+ Sayfa' yok");
  await shot("05-oturum-serit");
  const papi = { post: (url, body = {}) => page.evaluate(([url, body]) => HOF.api(url, { method: "POST", body }).then(() => 200, error => error.status || -1), [url, body]) };
  ok((await papi.post(`/api/workspace/tax/vat-offset/${ids.mahsup}/reverse`)) === 200, "oturumda Aralık mahsubu geri alındı (oturumun kendi isteği)");
  await page.evaluate(id => HOF.accounts.open(id), ids.c2);
  await page.waitForSelector(`[data-edit-entry="${ids.debt}"]`);
  await page.click(`[data-edit-entry="${ids.debt}"]`);
  await page.waitForSelector(`${TOP} input[name=amount]`);
  await page.click(`${TOP} input[name=amount]`, { clickCount: 3 });
  await page.keyboard.type("900", { delay: 80 });
  await page.keyboard.press("Enter");
  await page.waitForFunction(id => !document.querySelector(`.hof-modal-backdrop.is-visible input[name=amount]`), ids.debt);
  const sessionDebt = await page.evaluate(([c, d]) => HOF.api(`/api/workspace/accounts/${c}`).then(data => (data.entries || data.account?.entries || []).find(row => row.id === d)?.amount), [ids.c2, ids.debt]);
  ok(Number(sessionDebt) === 900, `oturumda borç 900 (${sessionDebt})`);
  const liveDebt = read(liveOf(co), "SELECT amount FROM account_entries WHERE account_id = ? AND devir_run <> ''", ids.c2).map(row => row.amount);
  ok(JSON.stringify(liveDebt) === "[700]", `canlının açılışı oturumda 700 kalır (${JSON.stringify(liveDebt)})`);
  ok((await papi.post("/api/workspace/invoices", { kind: "sale", accountId: ids.c3, issueDate: "2026-12-20", lines: [{ name: "Ek Hizmet", qty: 1, unitPrice: 500, discountRate: 0, vatRate: 20 }], payment: { cash: [], cheques: [], endorse: [], rest: "open", dueDate: "2027-02-20" }, force: true })) === 200, "oturumda yeni Aralık faturası");
  ok((await papi.post(`/api/workspace/stock/${ids.u}/moves`, { pay: "none", note: "Aralık çıkışı", kind: "out", qty: "1", date: "2026-12-15" })) === 200, "oturumda Aralık stok çıkışı");
  ok((await papi.post("/api/workspace/tax/vat-offset", { month: "2026-12" })) === 200, "oturumda Aralık mahsubu yeniden");
  await page.keyboard.press("Escape");
  ok((await papi.post("/api/workspace/notes", { text: "x" })) === 403, "oturumda izinsiz yazma 403");
  await page.waitForSelector(`${TOP} [data-renew-refusal]`);
  const red = await text(page, `${TOP} [data-renew-refusal]`);
  ok(red.length > 10 && !/devir-renew|read-only/i.test(red), `izinsiz yazmanın cümlesi Türkçe: ${red.slice(0, 90)}`);
  await shot("06-oturum-izinsiz");
  await page.keyboard.press("Escape");
  ok(dataDigest(liveOf(co)) === liveBefore && fileSha(archiveOf(co)) === archiveBefore, "oturum boyunca canlı ve arşiv aynı");

  // ---------- Bitir (şeritten) ----------
  await page.click("#hof-archive-bar [data-renew-finish]");
  await page.waitForSelector(`${TOP} [data-answer="yes"]`);
  await Promise.all([page.waitForURL(/admin\.html/), page.click(`${TOP} [data-answer="yes"]`)]);
  await page.waitForSelector('#adm-devir [data-devir-yenile-durum="done"]', { timeout: 180000 });
  await page.waitForSelector("#adm-devir [data-devir-kalici-rapor] [data-devir-rapor] tbody tr");
  ok((await text(page, "#adm-devir [data-devir-onceki-rapor]")).startsWith("1 rapor"), "önceki rapor saklı (1)");
  const rapor2 = await must("yenilenmiş rapor", api.get(`/api/admin/devir/rapor?company=${co}&year=${YIL}`));
  ok((await page.$$eval("#adm-devir [data-devir-kalici-rapor] [data-devir-rapor] tbody tr", rows => rows.length)) === rapor2.rapor.rows.length, "yenilenmiş rapor ekranda = API");
  // Eski raporu gösteren kod (önbellek / önceki rapor): yedek adı ve önceki rapor sayısı yenilenmişinkinden farklı olurdu.
  const ekranYedek = await title(page, "#adm-devir [data-devir-kalici-rapor] [data-devir-yedek-adi]");
  const ekranYedekMetni = await text(page, "#adm-devir [data-devir-kalici-rapor] [data-devir-yedek-adi]");
  ok(Boolean(rapor2.yedek) && rapor2.yedek !== rapor1.yedek && ekranYedek === rapor2.yedek && ekranYedekMetni.includes("Devri Yenile Öncesi Yedek"), `ekrandaki yedek yenilemenin yedeği (${ekranYedekMetni} / ${ekranYedek}; ilk devrin ${rapor1.yedek})`);
  await shot("07-yenilendi");
  const ac = acilislar(liveOf(co));
  const c2Open = ac.cari.filter(row => row.cari === "Düzeltilecek Cari").map(row => row.tutar);
  ok(JSON.stringify(c2Open) === "[900]", `yeni yılın açılışı 900 (${JSON.stringify(c2Open)})`);
  ok(bag(liveOf(co), ids.pay).bagli === true, "Ocak tahsilatı devir kalemine bağlı kaldı");
  await page.reload();
  await page.waitForSelector("#adm-devir [data-devir-yenilendi]");
  ok((await text(page, "#adm-devir [data-devir-yenilendi]")).startsWith("Yenilendi"), "sayfa yenilenince durum: Yenilendi");
  // Sayfa yenilendikten sonra Devir Raporu kaybolmaz (kalıcı uçtan; D5 TUR 1'in bulgusu).
  await page.click(`#adm-devir [data-devir-rapor="${YIL}"]`);
  await page.waitForSelector("#adm-devir [data-devir-kalici-rapor] [data-devir-rapor] tbody tr");
  ok((await page.$$eval("#adm-devir [data-devir-kalici-rapor] [data-devir-rapor] tbody tr", rows => rows.length)) === rapor2.rapor.rows.length && (await title(page, "#adm-devir [data-devir-kalici-rapor] [data-devir-yedek-adi]")) === rapor2.yedek, "sayfa yenilenince Devir Raporu yerinde (yenilenmiş rapor)");
  await page.click("#adm-devir [data-devir-durum-don]");
  await page.waitForSelector(`#adm-devir [data-devir-arsiv-ac="${YIL}"]`);

  // ---------- Arşivi Aç (sonda: seçim başka pencerede 001'e döndü) ----------
  const other = await context.newPage();
  await other.goto(`${BASE}/`);
  await must("seçim 001 (öbür pencere)", apiOf(other).post("/api/companies/select", { id: "sirket-001" }));
  const [popup] = await Promise.all([context.waitForEvent("page"), page.click(`#adm-devir [data-devir-arsiv-ac="${YIL}"]`)]);
  await popup.waitForSelector("#hof-archive-bar [data-archive-renewed]:not([hidden])", { timeout: 30000 });
  ok(popup.url().includes(`sirket=${co}`), `arşiv adresi şirketi taşır (${popup.url()})`);
  ok((await text(popup, "#hof-archive-bar [data-archive-company]")) === label002, `şeritte 002 (${await text(popup, "#hof-archive-bar [data-archive-company]")})`);
  const arsivCari = await popup.evaluate(id => HOF.api(`/api/workspace/accounts/${id}`).then(data => data.totals?.balance), ids.c2);
  ok(Number(arsivCari) === 900, `arşiv 002'nin ve yenilenmiş (Düzeltilecek Cari ${arsivCari})`);
  await sayfaKutusunuAc(popup, { timeout: 30000 }); // 2.5.6 K2: sayfa listesi açılır kutuda; '+ Sayfa' kutu açıkken aranır
  await popup.waitForSelector("#hof-pages .hof-pages-list");
  ok((await popup.$$(".hof-pages-add")).length === 0, "arşivde sayfa şeridi var, '+ Sayfa' yok");
  const secim = (await must("şirketler", apiOf(other).get("/api/companies"))).current;
  ok(secim === "sirket-001", `Arşivi Aç seçimi değiştirmedi (${secim})`);
  await shot("08-arsiv-serit", popup);
  await popup.close();

  // ---------- Çalışma yılı (002): çek künyesi, seçicide devir kalemi, KDV notu ----------
  await must("seçim 002", apiOf(other).post("/api/companies/select", { id: co }));
  await other.goto(`${BASE}/`);
  await other.waitForSelector("#hof-sidecard", { timeout: 60000 });
  await other.evaluate(id => HOF.cheques.open({ id }), cheque);
  await other.waitForSelector("[data-chq-collection-archive]");
  ok((await text(other, "[data-chq-collection-archive]")).startsWith(`Arşiv ${YIL} · `), `çek künyesi: ${await text(other, "[data-chq-collection-archive]")}`);
  await shot("09-cek-kunye", other);
  await other.keyboard.press("Escape");
  await other.evaluate(id => HOF.accounts.open(id), ids.c3);
  await other.waitForSelector('[data-entry="in"]');
  await other.click('[data-entry="in"]');
  await other.waitForSelector(`${TOP} select[name=invoiceId]`);
  const secenekler = await other.$$eval(`${TOP} select[name=invoiceId] option`, list => list.map(node => ({ value: node.value, label: node.textContent.trim() })));
  const kalemler = secenekler.filter(item => item.value.startsWith(`devir-${YIL}-kalem-inv:`));
  const kalem = kalemler.find(item => item.label.includes("Kalan ₺600,00"));
  ok(kalemler.length === 2 && kalemler.every(item => item.label.startsWith(`Arşiv ${YIL} · `)) && kalemler.some(item => item.label.includes("Kalan ₺700,00")) && Boolean(kalem), `seçicide iki devir kalemi: ${kalemler.map(item => item.label).join(" | ")}`);
  await other.selectOption(`${TOP} select[name=invoiceId]`, kalem?.value || "");
  await other.click(`${TOP} input[name=amount]`, { clickCount: 3 });
  await other.keyboard.type("300", { delay: 80 });
  await shot("10-secici", other);
  await other.click(`${TOP} button[type=submit]`);
  await other.waitForFunction(() => !document.querySelector(".hof-modal-backdrop.is-visible select[name=invoiceId]"), null, { timeout: 30000 });
  const listeKalem = (await must("açık faturalar", apiOf(other).get(at(`/api/workspace/invoices?tab=all&status=issued&pay=open&side=sale&account=${ids.c3}&limit=200`, co)))).devirKalemleri || [];
  ok(Number(listeKalem.find(item => item.id === kalem?.value)?.remaining) === 300 && listeKalem.some(item => item.id !== kalem?.value && Number(item.remaining) === 700), `seçilen (ikinci) kalem 600 → 300, ilk kalem 700 kalır (liste ${JSON.stringify(listeKalem.map(item => item.remaining))})`);
  const bagli = read(liveOf(co), "SELECT ROUND(amount, 2) AS tutar FROM account_entries WHERE account_id = ? AND kind = 'in' AND invoice_id = ? AND devir_run = ''", ids.c3, kalem?.value || "");
  ok(bagli.length === 1 && bagli[0].tutar === 300, `veri tabanı: seçilen kaleme yalnız bu 300 bağlı (${JSON.stringify(bagli)})`);
  const c3Bakiye = (await must("Faturalı Cari", apiOf(other).get(at(`/api/workspace/accounts/${ids.c3}`, co)))).totals?.balance;
  ok(Number(c3Bakiye) === 1000, `Faturalı Cari bakiyesi 200 + 1.200 + 600 − 300 (çek) − 400 (Ocak) − 300 = 1.000 (${c3Bakiye})`);
  // Açık pencereler (cari kartı) kapatılır: notu yalnız Rapor Merkezi'nin içinde ararız (cari kartının kendi notu sayılmasın).
  for (let i = 0; i < 4 && (await other.$(MODAL)); i += 1) {
    await other.keyboard.press("Escape");
    await other.waitForTimeout(300);
  }
  const RCN = `${TOP} .hof-rc [data-devir-arsiv-not]`;
  await other.evaluate(() => HOF.reportCenter.open("kdv-ozeti", { params: { preset: "lastMonth", from: "2026-12-01", to: "2026-12-31" } }));
  await other.waitForSelector(RCN, { timeout: 30000 });
  ok((await text(other, RCN)).startsWith(`Bu dönemin hareketleri ${YIL} arşivinde`), `KDV Özeti Geçen Ay (Aralık 2026): 'bu dönem arşivde' notu, tamamı biçimi (${(await text(other, RCN)).slice(0, 80)})`);
  await shot("11-kdv-not", other);
  // Arşivde olmayan dönem (Bu Ay = Ocak 2027): not YOK (notu koşulsuz gösteren kod burada düşer).
  await other.click(`${TOP} .hof-rc-range [data-preset="thisMonth"]`);
  await other.waitForFunction(sel => !document.querySelector(sel), RCN, { timeout: 15000 }).catch(() => {});
  await other.waitForTimeout(1500);
  const buAy = await other.evaluate(sel => ({ not: document.querySelector(sel)?.textContent.replace(/\s+/g, " ").trim() || "", secili: [...document.querySelectorAll(".hof-rc-range [data-preset].is-on")].map(node => node.dataset.preset), from: document.querySelector('.hof-rc-range [data-param="from"]')?.value, to: document.querySelector('.hof-rc-range [data-param="to"]')?.value }), RCN);
  await shot("11b-kdv-bu-ay", other);
  ok((await other.$$(RCN)).length === 0, `KDV Özeti Bu Ay (Ocak 2027): arşiv notu yok (${JSON.stringify(buAy)})`);

  // ---------- İkinci Yenile + Vazgeç (veri ve arşiv aynı) ----------
  await fresh(page, `${BASE}/admin.html#devir`);
  await page.waitForSelector(`#adm-devir [data-devir-yenile="${YIL}"]`);
  const live2 = dataDigest(liveOf(co));
  const arch2 = fileSha(archiveOf(co));
  await page.click(`#adm-devir [data-devir-yenile="${YIL}"]`);
  await page.waitForSelector(`${TOP} [data-devir-yenile-form]`);
  await typeHuman(page, `${TOP} textarea[name=gerekce]`, "Deneme");
  await page.check(`${TOP} input[name=uyari]`);
  await page.click(`${TOP} [data-devir-yenile-onay]`);
  await page.waitForSelector('#adm-devir [data-devir-yenile-durum="oturum"]', { timeout: 120000 });
  await page.click("#adm-devir [data-devir-yenile-vazgec]");
  await page.click(`${TOP} [data-answer="yes"]`);
  await page.waitForSelector('#adm-devir [data-devir-yenile-durum="stopped"]', { timeout: 60000 });
  const vazgec = await text(page, '#adm-devir [data-devir-yenile-durum="stopped"]');
  ok(vazgec.startsWith("Düzeltmeden Vazgeçildi") && vazgec.includes("Şirketin verisi değişmedi"), `Vazgeç sonucu: ${vazgec.slice(0, 120)}`);
  ok(dataDigest(liveOf(co)) === live2 && fileSha(archiveOf(co)) === arch2, "Vazgeç: canlı ve arşiv bayt bayt aynı");
  await shot("12-vazgec");

  // ---------- Beyan dönemi geçince ikinci onay ----------
  app.config.now.set("2027-05-05T10:00:00+03:00");
  await page.click("#adm-devir [data-devir-durum-don]");
  await page.waitForSelector(`#adm-devir [data-devir-yenile="${YIL}"]`);
  await page.click(`#adm-devir [data-devir-yenile="${YIL}"]`);
  await page.waitForSelector(`${TOP} [data-devir-yenile-form]`);
  await typeHuman(page, `${TOP} textarea[name=gerekce]`, "Beyan sonrası");
  await page.check(`${TOP} input[name=uyari]`);
  await page.click(`${TOP} [data-devir-yenile-onay]`);
  await page.waitForSelector(`${TOP} input[name=ikinciOnay]`);
  ok((await text(page, `${TOP} [data-devir-yenile-ikinci-metin]`)).includes("30.04.2027"), "ikinci onay: sunucunun cümlesi (30.04.2027)");
  ok((await text(page, `${TOP} [data-devir-yenile-form-neden]`)).includes("ikinci onay"), "ikinci onaysız düğme pasif + neden");
  await shot("13-ikinci-onay");
  await page.check(`${TOP} input[name=ikinciOnay]`);
  await page.click(`${TOP} [data-devir-yenile-onay]`);
  await page.waitForSelector('#adm-devir [data-devir-yenile-durum="oturum"]', { timeout: 120000 });
  await page.click("#adm-devir [data-devir-yenile-vazgec]");
  await page.click(`${TOP} [data-answer="yes"]`);
  await page.waitForSelector('#adm-devir [data-devir-yenile-durum="stopped"]', { timeout: 60000 });
  app.config.now.set(NOW_ISO);

  // ---------- Çakışma: oturumda bağlı tutarın altına inen kalem → DURUR, liste ekranda (DEVİR NEDEN DURDU) ----------
  await page.click("#adm-devir [data-devir-durum-don]");
  await page.waitForSelector(`#adm-devir [data-devir-yenile="${YIL}"]`);
  const live3 = dataDigest(liveOf(co));
  const arch3 = fileSha(archiveOf(co));
  await page.click(`#adm-devir [data-devir-yenile="${YIL}"]`);
  await page.waitForSelector(`${TOP} [data-devir-yenile-form]`);
  await typeHuman(page, `${TOP} textarea[name=gerekce]`, "Unutulan tahsilat");
  await page.check(`${TOP} input[name=uyari]`);
  await page.click(`${TOP} [data-devir-yenile-onay]`);
  await page.waitForSelector('#adm-devir [data-devir-yenile-durum="oturum"]', { timeout: 120000 });
  await Promise.all([page.waitForURL(/yenile=yenile-/), page.click("#adm-devir [data-devir-yenile-git]")]);
  await page.waitForSelector("#hof-archive-bar[data-renew-bar]");
  const isId = new URL(page.url()).searchParams.get("yenile");
  ok((await papi.post(`/api/workspace/accounts/${ids.c3}/entries`, { kind: "in", amount: "900", date: "2026-12-20", note: "Unutulan Aralık tahsilatı", method: "cash", cashForce: true, invoiceId: ids.inv })) === 200, "oturumda unutulan Aralık tahsilatı 900 (faturaya)");
  await page.click("#hof-archive-bar [data-renew-finish]");
  await page.waitForSelector(`${TOP} [data-answer="yes"]`);
  await Promise.all([page.waitForURL(/admin\.html/), page.click(`${TOP} [data-answer="yes"]`)]);
  // son-mm1 (S-MS-1 = A): takas başlamadan duran Bitir oturumu AÇIK bırakır ("Devri Yenileme Durdu" kartı); nedenler ve çakışma listesi aynı kartta.
  await page.waitForSelector('#adm-devir [data-devir-yenile-durum="durdu"]', { timeout: 180000 });
  ok((await page.evaluate(() => window.HOF.companyId)) === co, "Bitir Yönetim'i düzeltilen şirketle açtı (2.5.7 D1)");
  const isDurdu = await must("durmuş iş", api.get(`/api/admin/devir/yenile/${isId}`));
  const tl = minor => (minor / 100).toLocaleString("tr-TR", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  const satirlar = await page.$$eval("#adm-devir [data-devir-cakisma-listesi] tbody tr", rows => rows.map(row => row.textContent.replace(/\s+/g, " ").trim()));
  const c0 = (isDurdu.cakisma || [])[0] || {};
  ok(satirlar.length === (isDurdu.cakisma || []).length && satirlar.length >= 1 && satirlar[0].includes("Tahsilat") && satirlar[0].includes(tl(c0.bagliMinor)) && satirlar[0].includes(c0.yeniMinor == null ? "Kalmadı" : tl(c0.yeniMinor)), `çakışma listesi ekranda = iş (${JSON.stringify(satirlar)}; bağlı ${c0.bagliMinor}, yeni ${c0.yeniMinor})`);
  ok(/Ne Oldu/.test(await text(page, '#adm-devir [data-devir-yenile-durum="durdu"]')) && !/yenile:|cakisma/.test(await text(page, '#adm-devir [data-devir-yenile-durum="durdu"]')), "çakışma nedeni dört alanla, iç kod yok");
  ok(isDurdu.state === "oturum", `çakışma: oturum açık kalır (${isDurdu.state})`);
  ok(dataDigest(liveOf(co)) === live3 && fileSha(archiveOf(co)) === arch3, "çakışma: canlı ve arşiv bayt bayt aynı");
  await shot("13b-cakisma");
  // Açık kalan oturum Vazgeç ile kapatılır (sonraki adımlar tek kilidi bekler).
  await page.click("#adm-devir [data-devir-yenile-vazgec]");
  await page.click(`${TOP} [data-answer="yes"]`);
  await page.waitForSelector('#adm-devir [data-devir-yenile-durum="stopped"]', { timeout: 60000 });
  ok(dataDigest(liveOf(co)) === live3 && fileSha(archiveOf(co)) === arch3, "çakışmadan sonra Vazgeç: canlı ve arşiv bayt bayt aynı");

  // ---------- 001: Devri Yenile açık (D4c TUR 3 + D5 TUR 3: düğme arşiv satırının yenile alanından; 001 'hazir') ----------
  await must("seçim 001", api.post("/api/companies/select", { id: "sirket-001" }));
  await fresh(page, `${BASE}/admin.html#devir`);
  await page.waitForSelector(`#adm-devir [data-devir-yenile="${YIL}"]`);
  const arsiv001 = await must("001 arşiv durumu", api.get("/api/admin/devir/archives"));
  const satir001 = (arsiv001.archives || []).find(row => String(row.year) === String(YIL)) || {};
  ok(satir001.yenile?.durum === "hazir" && satir001.yenile?.mumkun === true, `001: sunucu yenile.durum hazır (${JSON.stringify(satir001.yenile || null)})`);
  ok(await page.$eval(`#adm-devir [data-devir-yenile="${YIL}"]`, node => !node.disabled), "001: Devri Yenile açık");
  ok(!(await page.$("#adm-devir [data-devir-yenile-neden]")), "001: neden kutusu yok");
  await shot("14-001");

  // ---------- Yetkisiz kullanıcı ----------
  const ctxM = await newContext();
  const pageM = await ctxM.newPage();
  pageM.setDefaultTimeout(30000);
  await login(pageM, "muhasebe1", PASS_M);
  const apiM = apiOf(pageM);
  ok((await apiM.post("/api/admin/devir/yenile", { company: co, uyari: false })).status === 403, "yetkisiz: POST /api/admin/devir/yenile → 403");
  // 2.5.3 P3a (F-8 (b) = A, "Muhasebe rolü Devir Raporu'nu okur"): muhasebe raporu OKUR (yalnız okuma; yenileme yine 403).
  const raporM = await apiM.get(`/api/admin/devir/rapor?company=${co}&year=${YIL}`);
  ok(raporM.status === 200 && raporM.data?.yedek === rapor2.yedek, `muhasebe: GET /api/admin/devir/rapor → 200, yenilenmiş rapor (${raporM.status})`);
  await pageM.goto(`${BASE}/?arsiv=${YIL}&sirket=${co}`);
  await pageM.waitForSelector("#hof-archive-bar [data-archive-renewed]:not([hidden])", { timeout: 30000 });
  ok((await text(pageM, "#hof-archive-bar [data-archive-cutoff]")) === "Son İşlem Tarihi 31.12.2026", "yetkisiz: şeritte kesim (arsiv-bilgi)");
  await pageM.screenshot({ path: path.join(OUT, "15-yetkisiz-arsiv.png") });
  await fresh(pageM, `${BASE}/admin.html#devir`);
  await pageM.waitForTimeout(2500);
  const sekmeM = await pageM.$('.adm-tabs [data-tab="devir"]');
  ok((!sekmeM || !(await sekmeM.isVisible())) && !(await pageM.$("#adm-devir [data-devir-yenile]")), "yetkisiz: Yıl Sonu Devri sekmesi ve Devri Yenile düğmesi yok");
  await ctxM.close();

  // ---------- F: Şirket Verisini Sıfırla (devirli; kilit 04.01.2027 → devir tabanı) ----------
  await must("kilit 04.01.2027", api.put(at("/api/admin/period-lock", co), { lockedUntil: "2027-01-04" }));
  ok((await must("kilit", api.get(at("/api/workspace/ledger/lock", co)))).lockedUntil === "2027-01-04", "kilit 04.01.2027");
  await fresh(page, `${BASE}/admin.html#companies`);
  await page.waitForSelector(`#adm-companies tr[data-company="${co}"] [data-c-reset]`);
  await page.click(`#adm-companies tr[data-company="${co}"] [data-c-reset]`);
  await page.waitForSelector(`${TOP} input[name=confirm]`);
  ok((await text(page, TOP)).includes("Dönem kilidi devir tabanına (31.12.2026) iner"), "F: giriş metni devir tabanını söyler");
  await page.fill(`${TOP} input[name=confirm]`, label002.split(" · ")[0]);
  await page.fill(`${TOP} input[name=password]`, PASS);
  await page.click(`${TOP} button[type=submit]`);
  await page.waitForFunction(() => [...document.querySelectorAll(".hof-toast")].some(node => /sıfırlandı/.test(node.textContent)), null, { timeout: 60000 });
  const toast = await page.$$eval(".hof-toast", list => list.map(node => node.textContent.replace(/\s+/g, " ").trim()).find(value => /sıfırlandı/.test(value)) || "");
  ok(toast.includes("Dönem kilidi 31.12.2026'ya (devir tabanı) indirildi.") && !toast.includes("kaldırıldı"), `F: ileti kilidin son hâli (${toast.slice(0, 200)})`);
  await shot("16-sifirla");

  // ---------- Yenile'den sonra Devri Geri Al (002): ilk devirden önceki yedeğe döner — yenilemedeki düzeltme (900) de geri alınır ----------
  await must("seçim 002 (Geri Al)", api.post("/api/companies/select", { id: co }));
  await fresh(page, `${BASE}/admin.html#devir`);
  await page.waitForSelector("#adm-devir [data-devir-geri-al]");
  await page.click("#adm-devir [data-devir-geri-al]");
  await page.waitForSelector(`${TOP} [data-devir-geri-al-form]`);
  const yedekBaslik = await text(page, `${TOP} [data-devir-yedek-baslik]`);
  const yedekBaslikAd = await title(page, `${TOP} [data-devir-yedek-baslik]`);
  const onBilgi002 = await must("geri al ön bilgi", api.get(`/api/admin/devir/geri-al/on-bilgi?company=${encodeURIComponent(co)}`));
  // 2.5.3 DZ1 (M3): metin okunur ad + yedeği alan kişi ("… — Devir Öncesi Yedek (2026) · <kişi>"); ham ad title'da.
  const alan = String(onBilgi002.yedek?.alan || "").trim();
  ok(yedekBaslik.includes(`Devir Öncesi Yedek (${YIL})`) && (!alan || yedekBaslik.endsWith(`· ${alan}`)) && yedekBaslikAd === onBilgi002.yedek?.ad && onBilgi002.yedek?.ad === rapor1.yedek, `Geri Al: dönülecek yedek ilk devrin yedeği, okunur adıyla (${yedekBaslik}; ${yedekBaslikAd})`);
  const yenilendiCumle = await text(page, `${TOP} [data-devir-geri-al-yenilendi]`);
  ok(yenilendiCumle.includes("tarihinde yenilendi") && yenilendiCumle.includes("ilk devirden önceki yedeğe döner"), `Geri Al: yenilendiği söylenir (${yenilendiCumle.slice(0, 160)})`);
  await shot("17-geri-al-yenilenmis");
  ok((await page.$eval(`${TOP} [name="kod"]`, node => node.value)) === "002", "Geri Al: kod kutusu 002 ile dolu");
  await page.focus(`${TOP} [name="kod"]`);
  await page.keyboard.press("Tab");
  await page.keyboard.type("geri al", { delay: 60 });
  await page.keyboard.press("Tab");
  await page.keyboard.type(PASS, { delay: 20 });
  await page.keyboard.press("Tab");
  await page.keyboard.type("Yenilemeden sonra geri al", { delay: 30 });
  // Sıfırlama devirden sonra kayıt sildi → ikinci onay BEKLENİR (ders 39).
  ok(Boolean(await page.$(`${TOP} [name="ikinciOnay"]`)), "Geri Al: devirden sonra değişen kayıt → ikinci onay kutusu");
  await page.check(`${TOP} [name="ikinciOnay"]`);
  await page.click(`${TOP} [data-devir-geri-al-onay]`);
  await page.waitForSelector(`${TOP} [data-devir-geri-al-sonuc="tamam"]`, { timeout: 240000 });
  await shot("18-geri-al-sonuc");
  const arsivler = await must("arşivler (geri al sonrası)", api.get("/api/admin/devir/archives"));
  ok(!(arsivler.archives || []).some(item => item.companyId === co), "Geri Al: 002'nin 2026 arşivi listeden kalktı (001'inki durur)");
  ok((arsivler.archives || []).some(item => item.companyId === "sirket-001"), "Geri Al: 001'in arşivi yerinde");
  const borc = read(liveOf(co), "SELECT ROUND(amount, 2) AS tutar FROM account_entries WHERE id = ?", ids.debt).map(row => row.tutar);
  ok(JSON.stringify(borc) === "[700]", `Geri Al: Aralık borcu ilk devirden önceki hâliyle 700 (yenilemedeki 900 geri alındı) (${JSON.stringify(borc)})`);

  ok(errors.length === 0, `sayfa hatası yok (${errors.join(" | ").slice(0, 300)})`);
} catch (error) {
  failed += 1;
  console.log(`  ✗ beklenmeyen: ${error.stack || error.message}`);
  await shot("hata").catch(() => {});
} finally {
  await browser.close();
  await app.close().catch(() => {});
  fs.rmSync(root, { recursive: true, force: true });
}
console.log(`\nsenaryo-d5t2-yenile: ${passed} denetim geçti, ${failed} başarısız`);
process.exit(failed ? 1 : 0);
