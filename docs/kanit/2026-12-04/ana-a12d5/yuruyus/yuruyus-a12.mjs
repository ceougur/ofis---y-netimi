// 2.5.2 D5 TUR 1 — EKRAN: Yıl Sonu Devri baştan sona, kullanıcı gibi (ilk şirket 001; yeniden başlatma servis yöneticisi gibi aynı süreçte yapılır — app.onRestartRequest).
// Akış: Yönetim › Yıl Sonu Devri → Başlat → Başlangıç (31.12.2026) → Ön Denetim: Aralık KDV mahsubu yapılmamış (DURDURUR; dört alan; İleri pasif ve nedeni görünür) → Nereye (yeni sekmede
//   KDV Mahsup Fişi) → mahsup → Yeniden Denetle (İleri açılır) → Seçenekler → Ön İzleme (rapor ekranda = API; Denetle kuru koşu) → Onay (kod dolu) → Devri Başlat → program yeniden başlar
//   → Devir Tamamlandı → 2026 Arşivini Aç (şerit; yalnız okuma; yazma 403 → 'Arşiv Yalnız Görüntülenir'; Çalışma Yılına Dön) → çalışma yılında 'bu dönem arşivde' notu (Geçen Ay → var,
//   tamamı arşivde; Bu Yıl → yok; Tüm Zamanlar → kısmi) → devirden sonra bir kayıt → Devri Geri Al (kod + GERİ AL + parola + gerekçe; ikinci onay 1 kayıt) → yeniden başlatma → devirsiz hâl
//   (veri özeti devir öncesiyle AYNI) → yetkisiz kullanıcı (sekme yok, uçlar 403).
// Sayılar veri tabanından / API'den (ders 3); insan hızı + klavye (ders 12: kod ve gerekçe klavyeyle, Tab ile); ders 57 (yeni düğmeler komşularıyla aynı yazı / punto / yükseklik).
// DERS 59 — HANGİ YANLIŞ KOD BU TESTİ GEÇERDİ?
//   (a) DURDURUR varken İleri'yi açan kod: Ön Denetim'de İleri disabled + neden cümlesi (1 neden) ayrı denetlenir; mahsuptan sonra aynı düğme açık.
//   (b) Nereye'yi düz metin yazan / yanlış yere götüren kod: tıklayınca açılan sekmede 'KDV Mahsup Fişi' penceresi ve Aralık 2026 seçili olmalı.
//   (c) Ön izleme raporunu kısaltan kod: ekrandaki satır sayısı = API raporunun satır sayısı.
//   (d) Kesimi K'yi hariç / K+1'i dahil sayan devir: cari bakiyesi arşivde 700,00 (1.200 − 500; Ocak'taki 300 hariç), çalışma yılında 1.000,00; kasa 50.475,00 (K günü gideri 25 DAHİL)
//       — K günündeki gider ve K+1'deki borç ikisini de ayırır.
//   (e) Notu her dönemde gösteren / hiç göstermeyen kod: üç ön ayar üç farklı sonuç (tamamı / yok / kısmi).
//   (f) Geri Al'da ikinci onayı atlayan kod: ilk gönderimde 409 + '1 kaydın kaybolmasını kabul ediyorum' kutusu; kutusuz düğme pasif.
//   (g) Geri Al'ın devir öncesine dönmediği kod: veri özeti (para / kayıt tabloları) devir öncesi özetle aynı; devirden sonra girilen kayıt yok.
// Tarihler: sunucu ve tarayıcı saati 05.01.2027 (sahte saat — ders 13; devir yalnız bitmiş yıla yapılabildiği için gün sabit); lisans servisi yok (ders 30); pencere seçicisi en üstteki
// görünür pencere (ders 39).
// Çalıştırma: LANG=tr_TR.UTF-8 node test/e2e/senaryo-d5-devir-252.mjs   (EKRAN_DIR=<klasör> ekran görüntüleri için)
import "../fixtures/surec-saati-sabah.mjs";
import fs, { mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { chromium } from "playwright";
import { pdfText, xlsxSheets } from "../banka-210-ortak.mjs";

process.env.HUKUK_LICENSE_URL ||= "http://127.0.0.1:9";
const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = process.env.DEPO ? path.resolve(process.env.DEPO) : path.resolve(HERE, "..", "..");
const imp = rel => import(pathToFileURL(path.join(ROOT, rel)).href);
const { createApp } = await imp("server/app.mjs");
const { buildXlsx } = await imp("server/lib/xlsx-write.mjs");
const { dataDigest } = await import(pathToFileURL(path.join(HERE, "..", "fixtures", "devir-d4b2-ortak.mjs")).href);

const OUT = process.env.EKRAN_DIR || path.join(HERE, "artifacts", "senaryo-d5-devir-252");
fs.rmSync(OUT, { recursive: true, force: true });
fs.mkdirSync(OUT, { recursive: true });
const PASS = "Prova-Admin-2026!";
const PASS_M = "Muhasebe-Kisi-2026!";
const NOW_ISO = "2027-01-05T10:00:00+03:00";
const NOW = { time: NOW_ISO, fixed: true };
const K = "2026-12-31";
const root = mkdtempSync(path.join(process.env.TMPDIR || tmpdir(), "destekofis-d5-devir-"));
const startXlsx = path.join(root, "baslangic.xlsx");
writeFileSync(startXlsx, buildXlsx([{ name: "Kayıtlar", columns: ["Ad Soyad", "Telefon"], rows: [{ "Ad Soyad": "Örnek Kişi", Telefon: "0532 000 00 09" }] }], { title: "Kayıtlar" }));

// Servis yöneticisi benzetimi: program yeniden başlatma isteyince uygulama kapanır, aynı klasörlerle aynı kapıda yeniden açılır.
const options = { dataDir: path.join(root, "data"), backupDir: path.join(root, "backups"), logLevel: "warn", scheduleBackups: false, now: NOW, env: { HUKUK_ADMIN_PASSWORD: PASS, HUKUK_DATASET_AUTOSYNC: "0" }, license: { enforce: false, machineId: "0123456789abcdef0123456789abcdef" }, startLicenseTimers: false };
let app = null;
let port = 0;
let restarts = 0;
async function open() {
  app = createApp({ ...options });
  app.onRestartRequest(async () => {
    restarts += 1;
    await app.close();
    // Gerçek servis yeniden başlarken program birkaç saniye kapalıdır. İkinci yeniden başlatmada (Devri Geri Al) 3 sn kapalı kalınır: ekran kapalı sunucuyu aşıp sonuca
    // ulaşmalı. (Bekleyişi atlayan mutant M8 bu düzenekle de YAŞADI — sunucu yanıtı 400 ms sonra kapanır, ekran çoğu kez kapanıştan önce yeniler; rapor 'SONRAKİ SÜRÜME'.)
    // İlkinde beklenmez — devir sürerken sayfa yenilenir (NASIL BOZULUR 7), kapalı sunucu tarayıcı hatası verirdi.
    if (restarts >= 2) await new Promise(resolve => setTimeout(resolve, 3000));
    await open();
  });
  ({ port } = await app.listen(port, "127.0.0.1"));
}
await open();
const BASE = `http://127.0.0.1:${port}`;
const livePath = () => app.config.dbPath;

const browser = await chromium.launch({ env: { ...process.env, LANG: "tr_TR.UTF-8" } });
const newContext = async () => {
  const context = await browser.newContext({ viewport: { width: 1366, height: 960 }, locale: "tr-TR", deviceScaleFactor: 1 });
  await context.clock.setFixedTime(new Date(NOW_ISO));
  await context.addInitScript(() => {
    document.addEventListener("DOMContentLoaded", () => document.head.appendChild(Object.assign(document.createElement("style"), { textContent: "#hof-license-bar,.hof-license-notice{display:none!important}" })));
  });
  return context;
};
const MODAL = ".hof-modal-backdrop.is-visible";
const TOP = `${MODAL}:nth-last-child(1 of ${MODAL})`;
const apiOn = target => (method, url, body) =>
  target.evaluate(
    async ([method, url, body]) => {
      const res = await fetch(url, { method, headers: body ? { "content-type": "application/json" } : {}, body: body ? JSON.stringify(body) : undefined });
      const json = await res.json().catch(() => null);
      return { status: res.status, code: json?.code || "", data: json && "ok" in json ? (json.data ?? json) : json };
    },
    [method, url, body],
  );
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
const typeHuman = async (page, sel, value) => {
  await page.click(sel);
  await page.keyboard.type(value, { delay: 60 });
};
const style = (page, sel) =>
  page.$eval(sel, node => {
    const s = getComputedStyle(node);
    return { font: s.fontFamily, size: s.fontSize, height: Math.round(node.getBoundingClientRect().height), weight: s.fontWeight, radius: s.borderRadius };
  });
const sameStyle = (a, b) => a.font === b.font && a.size === b.size && Math.abs(a.height - b.height) <= 1 && a.radius === b.radius;

const context = await newContext();
const page = await context.newPage();
page.setDefaultTimeout(20000);
const shot = name => page.screenshot({ path: path.join(OUT, `${name}.png`), fullPage: false });
const errors = [];
page.on("pageerror", error => errors.push(`pageerror ${error.message}`));
try {
  // ---------- Başlangıç: yönetici girişi, ilk veri (programın kendi yükleme ekranından) ----------
  await page.goto(`${BASE}/`);
  await page.fill("#hof-auth input[name=username]", "admin");
  await page.fill("#hof-auth input[name=password]", PASS);
  await Promise.all([page.waitForEvent("load"), page.click('#hof-auth button[type="submit"]')]);
  await page.waitForSelector("#hof-start .hof-drop");
  await (await page.$("#hof-start .hof-drop input[type=file]")).setInputFiles(startXlsx);
  await page.waitForSelector(`${MODAL} .hof-mapping`, { timeout: 30000 });
  await Promise.all([page.waitForEvent("load", { timeout: 30000 }), page.click(`${MODAL} [data-mode="replace"]`)]);
  await page.waitForSelector("#hof-sidecard", { timeout: 60000 });
  const api = apiOn(page);

  // Para kayıtları: programın API'si (sayfanın içinden, oturumla). K = 31.12.2026.
  const c = (await must("müşteri", api("POST", "/api/workspace/accounts", { name: "Deniz Yapı", type: "customer" }))).id;
  await must("kasa açılışı", api("POST", "/api/workspace/cash/opening", { amount: "50000", date: "2026-01-01" }));
  await must("Aralık satış faturası (KDV %20)", api("POST", "/api/workspace/invoices", { kind: "sale", accountId: c, number: "S-12", issueDate: "2026-12-10", lines: [{ name: "Hizmet", qty: 1, unitPrice: 1000, discountRate: 0, vatRate: 20 }], payment: { rest: "open" }, force: true }));
  await must("Aralık tahsilatı", api("POST", `/api/workspace/accounts/${c}/entries`, { kind: "in", amount: "500", date: "2026-12-20", note: "Aralık tahsilatı", method: "cash", cashForce: true }));
  await must("K günü gideri", api("POST", "/api/workspace/cash", { kind: "out", amount: "25", date: K, description: "K günü gideri" }));
  await must("Ocak borcu", api("POST", `/api/workspace/accounts/${c}/entries`, { kind: "debt", amount: "300", date: "2027-01-02", note: "Ocak borcu" }));
  const bal0 = (await must("cari", api("GET", `/api/workspace/accounts/${c}`))).totals.balance;
  ok(bal0 === 1000, `ön koşul: cari bakiyesi 1.000 (1.200 − 500 + 300) — ${bal0}`);

  // ---------- Yönetim › Yıl Sonu Devri: durum ----------
  await page.goto(`${BASE}/admin.html#devir`);
  await page.waitForSelector("#adm-devir [data-devir-durum]");
  ok(await page.isVisible('.adm-tabs [data-tab="devir"]'), "Yönetim'de 'Yıl Sonu Devri' sekmesi var");
  ok(/Bu şirketin henüz devri yapılmadı\./.test(await text(page, "#adm-devir [data-devir-durum]")), "durum kutusu: henüz devir yok");
  await shot("01-durum");
  // NASIL BOZULUR 3: çok uzun 'Ayrıntı' (tamListe ~4.800 harf) sayfayı yana taşırmaz — kendi kutusunda kayar (sayfanın bileşeniyle çizilir, sonra kaldırılır).
  const tasma = await page.evaluate(() => {
    const host = document.querySelector("#adm-devir");
    const box = document.createElement("div");
    box.innerHTML = window.HOF.devirSaf.nedenlerHtml([{ baslik: "Uzun Liste", neOldu: "Çok kayıt var.", neden: "Deneme.", neYapmali: ["Bakın."], tamListe: Array.from({ length: 400 }, (_, i) => `Kayıt ${i + 1} · Tutar 1.234,56 TL`).join("; ") }], []);
    host.prepend(box);
    const detail = box.querySelector(".hof-devir-ayrinti");
    const out = { page: document.documentElement.scrollWidth <= document.documentElement.clientWidth, len: detail.textContent.length, scrolls: detail.scrollHeight > detail.clientHeight, inside: detail.getBoundingClientRect().right <= host.getBoundingClientRect().right + 1 };
    box.remove();
    return out;
  });
  ok(tasma.page && tasma.inside && tasma.scrolls && tasma.len > 4000, `uzun Ayrıntı (${tasma.len} harf) sayfayı taşırmaz, kendi kutusunda kayar (${JSON.stringify(tasma)})`);
  await page.click("#adm-devir [data-devir-basla]");
  await page.waitForSelector('#adm-devir [data-devir-sihirbaz][data-adim="1"]');
  ok((await page.$eval("#adm-devir [data-devir-kesim]", node => node.value)) === K, "Başlangıç: son işlem tarihi 31.12.2026 seçili gelir");
  ok((await page.$eval("#adm-devir [data-devir-yeni-yil]", node => node.value)) === "2027", "Başlangıç: oluşturulacak çalışma yılı 2027");
  // ders 57: İleri ve Vazgeç (aynı satır) aynı yazı ailesi / punto / yükseklik
  const sIleri = await style(page, "#adm-devir [data-devir-ileri]");
  const sVazgec = await style(page, "#adm-devir [data-devir-vazgec]");
  ok(sameStyle(sIleri, sVazgec), `ders 57: İleri ↔ Vazgeç aynı görünüm (${JSON.stringify(sIleri)} / ${JSON.stringify(sVazgec)})`);
  const sKesim = await style(page, "#adm-devir [data-devir-kesim]");
  const sYeni = await style(page, "#adm-devir [data-devir-yeni-yil]");
  ok(sKesim.font === sYeni.font && sKesim.size === sYeni.size && Math.abs(sKesim.height - sYeni.height) <= 2, `ders 57: tarih seçici ↔ yıl kutusu aynı (${JSON.stringify(sKesim)} / ${JSON.stringify(sYeni)})`);
  await shot("02-baslangic");

  // ---------- Ön Denetim: DURDURUR (Aralık KDV mahsubu) ----------
  await page.click("#adm-devir [data-devir-ileri]");
  await page.waitForSelector("#adm-devir [data-devir-on-denetim]", { timeout: 60000 });
  const previewId = await page.evaluate(() => JSON.parse(sessionStorage.getItem("hof-devir-sihirbaz") || "{}").previewId || "");
  const p1 = await must("ön izleme (API)", api("GET", `/api/admin/devir/preview/${encodeURIComponent(previewId)}`));
  const stopApi = p1.result?.onDenetim?.durdurur || [];
  const stopUi = await page.$$eval('#adm-devir [data-devir-nedenler="durdurur"] [data-devir-neden]', nodes => nodes.length);
  ok(stopApi.length >= 1 && stopUi === stopApi.length, `Ön Denetim: ekrandaki durduran neden sayısı = API (${stopUi} / ${stopApi.length})`);
  const kdv = stopApi.find(item => item.nereye?.hedef === "tax:vat-offset");
  ok(Boolean(kdv), `durduran nedenlerden biri KDV mahsubu (${stopApi.map(item => item.baslik).join(", ")})`);
  const kart = '#adm-devir [data-devir-neden="durdurur"]:has([data-devir-git="tax:vat-offset"])';
  const kartText = await text(page, kart);
  ok(kartText.includes("Ne Oldu") && kartText.includes("Neden Duruyor") && kartText.includes("Ne Yapmalı") && kartText.includes("Nereye"), "neden kartı dört alanlı (Ne Oldu / Neden Duruyor / Ne Yapmalı / Nereye)");
  ok(kdv && kartText.includes(kdv.neOldu.slice(0, 40)), `kartta sunucunun cümlesi AYNEN: “${kdv?.neOldu}”`);
  ok(!kartText.includes(kdv?.kod || "§§"), "iç kod ekranda yok");
  ok(await page.isDisabled("#adm-devir [data-devir-ileri]"), "İleri pasif");
  const ileriNeden = await text(page, "#adm-devir [data-devir-ileri-neden]");
  ok(ileriNeden === `Devri durduran ${stopApi.length} neden var. Hepsini giderip Yeniden Denetle'ye basın; ondan sonra devam edebilirsiniz.`, `pasif İleri'nin nedeni görünür: “${ileriNeden}”`);
  await shot("03-on-denetim-durdurur");
  // NEDEN TABLOSU için: ekranda görünen her neden kartının metni AYNEN günlüğe (ana oturum okur).
  for (const line of await page.$$eval("#adm-devir [data-devir-neden]", nodes => nodes.map(node => node.innerText.replace(/\s*\n\s*/g, " | ").trim()))) console.log(`  [ekrandaki neden] ${line}`);
  // NASIL BOZULUR 5: DURDURUR varken formu Enter'la göndermek adımı geçirmez.
  await page.$eval("#adm-devir [data-devir-sihirbaz]", form => form.requestSubmit());
  await page.waitForTimeout(400);
  ok((await page.getAttribute("#adm-devir [data-devir-sihirbaz]", "data-adim")) === "2", "DURDURUR varken form gönderimi (Enter) adımı geçirmez");

  // Nereye → yeni sekmede KDV Mahsup Fişi → Aralık 2026 mahsubu (insan gibi).
  const [tab] = await Promise.all([context.waitForEvent("page"), page.click(`${kart} [data-devir-git="tax:vat-offset"]`)]);
  tab.setDefaultTimeout(20000);
  await tab.waitForSelector(`${TOP} [data-vat-month]`, { timeout: 30000 });
  ok((await tab.$eval(`${TOP} [data-vat-month]`, node => node.value)) === "2026-12", "Nereye: yeni sekmede KDV Mahsup Fişi, Aralık 2026 seçili");
  ok(!/devirGit/.test(tab.url()), "Nereye: adres çubuğunda yönlendirme parametresi kalmaz");
  await tab.waitForSelector(`${TOP} [data-vat-create]:not([disabled])`);
  await tab.screenshot({ path: path.join(OUT, "04-nereye-kdv-mahsup.png") });
  await tab.click(`${TOP} [data-vat-create]`);
  await tab.click(`${TOP} [data-answer="yes"]`);
  await tab.waitForFunction(() => [...document.querySelectorAll(".hof-toast")].some(node => /KDV mahsup fişi yazıldı/.test(node.textContent)), null, { timeout: 20000 });
  const offsets = await must("mahsuplar", apiOn(tab)("GET", "/api/workspace/tax/vat-offset?month=2026-12"));
  ok(JSON.stringify(offsets).includes("2026-12"), "veri tabanında Aralık 2026 mahsubu var");
  await tab.close();

  await page.click("#adm-devir [data-devir-yeniden]");
  await page.waitForFunction(() => document.querySelector('#adm-devir [data-devir-nedenler="durdurur"] .hof-devir-sayi')?.textContent.trim() === "0", null, { timeout: 60000 });
  ok(!(await page.isDisabled("#adm-devir [data-devir-ileri]")), "Yeniden Denetle → durduran neden yok, İleri açık");
  ok(!(await page.$("#adm-devir [data-devir-ileri-neden]")), "neden yazısı kalktı");
  await shot("05-on-denetim-temiz");
  // NEDEN TABLOSU için: ekranda görünen her neden kartının metni AYNEN günlüğe (ana oturum okur).
  for (const line of await page.$$eval("#adm-devir [data-devir-neden]", nodes => nodes.map(node => node.innerText.replace(/\s*\n\s*/g, " | ").trim()))) console.log(`  [ekrandaki neden] ${line}`);

  // ---------- Seçenekler (klavyeyle) → Ön İzleme ----------
  await page.click("#adm-devir [data-devir-ileri]");
  await page.waitForSelector('#adm-devir [data-devir-sihirbaz][data-adim="3"]');
  ok(await page.isChecked('#adm-devir input[name="devir-option"][value="borc-alacak"]'), "Seçenekler: Borç ve Alacakları Aktar seçili gelir");
  await page.focus('#adm-devir input[name="devir-option"][value="borc-alacak"]');
  await page.keyboard.press("Enter");
  await page.waitForSelector('#adm-devir [data-devir-sihirbaz][data-adim="4"]');
  await page.waitForSelector("#adm-devir [data-devir-rapor]", { timeout: 60000 });
  const p2Id = await page.evaluate(() => JSON.parse(sessionStorage.getItem("hof-devir-sihirbaz") || "{}").previewId || "");
  const p2 = await must("ön izleme 2 (API)", api("GET", `/api/admin/devir/preview/${encodeURIComponent(p2Id)}`));
  const rowsUi = await page.$$eval("#adm-devir [data-devir-rapor] tbody tr", nodes => nodes.length);
  const rowsApi = p2.result?.rapor?.rows?.length || 0;
  ok(rowsApi > 0 && rowsUi === rowsApi, `Ön İzleme: Devir Raporu satırları ekranda = API (${rowsUi} / ${rowsApi})`);
  ok((await page.$$eval("#adm-devir .hof-rep-export a", nodes => nodes.map(node => node.getAttribute("href")))).every(href => href.includes(p2Id)), "PDF / Excel bağlantıları bu ön izlemenin");
  const pdf = await page.evaluate(async href => (await fetch(href)).headers.get("content-type"), await page.$eval("#adm-devir .hof-rep-export a", node => node.getAttribute("href")));
  ok(/pdf/.test(pdf || ""), `PDF iner (${pdf})`);
  // Ekran = PDF = Excel: ekrandaki Devir Raporu'nun her satırının Kod'u ve Ad'ı PDF'te ve Excel'de de var (boşluklar yok sayılır — PDF uzun hücreyi satırlara böler).
  const ekranSatir = await page.$$eval("#adm-devir [data-devir-rapor] tbody tr", rows => rows.map(row => [...row.cells].map(cell => cell.innerText.replace(/\s+/g, " ").trim())));
  const hrefs = await page.$$eval("#adm-devir .hof-rep-export a", nodes => nodes.map(node => node.getAttribute("href")));
  const indir = async ext => {
    const href = hrefs.find(item => item.includes(`report.${ext}`));
    const b64 = await page.evaluate(async url => {
      const bytes = new Uint8Array(await (await fetch(url)).arrayBuffer());
      let bin = "";
      for (let i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
      return btoa(bin);
    }, href);
    return Buffer.from(b64, "base64");
  };
  const sikistir = value => String(value).replace(/\s+/g, "");
  const pdfMetin = sikistir(pdfText(await indir("pdf")));
  const excelSatir = Object.values(xlsxSheets(await indir("xlsx"))).flat();
  const excelMetin = sikistir(excelSatir.map(row => row.join("|")).join("\n"));
  const anahtarlar = ekranSatir.flatMap(cells => [cells[1], cells[2]]).filter(Boolean);
  const pdfEksik = anahtarlar.filter(item => !pdfMetin.includes(sikistir(item)));
  const excelEksik = anahtarlar.filter(item => !excelMetin.includes(sikistir(item)));
  ok(ekranSatir.length > 0 && pdfEksik.length === 0, `ekrandaki ${ekranSatir.length} satırın Kod ve Ad'ı PDF'te (eksik ${pdfEksik.length}: ${pdfEksik.slice(0, 4).join(" · ") || "—"})`);
  ok(excelEksik.length === 0, `ekrandaki ${ekranSatir.length} satırın Kod ve Ad'ı Excel'de (eksik ${excelEksik.length}: ${excelEksik.slice(0, 4).join(" · ") || "—"}; Excel ${excelSatir.length} satır)`);
  // Denetle (kuru koşu): onay → Denetim Tamam; veri değişmez.
  const digestPreDene = dataDigest(livePath());
  await page.click("#adm-devir [data-devir-dene]");
  await page.click(`${TOP} [data-answer="yes"]`);
  await page.waitForSelector("#adm-devir [data-devir-dene-sonuc]", { timeout: 120000 });
  ok(/Denetim Tamam/.test(await text(page, "#adm-devir [data-devir-dene-sonuc]")), "Denetle: 'Denetim Tamam'");
  ok(dataDigest(livePath()) === digestPreDene, "Denetle şirketin verisini değiştirmedi (veri özeti aynı)");
  await shot("06-on-izleme");

  // ---------- Onay ----------
  await page.click("#adm-devir [data-devir-ileri]");
  await page.waitForSelector('#adm-devir [data-devir-sihirbaz][data-adim="5"]');
  ok((await page.$eval("#adm-devir [data-devir-onay-kod]", node => node.value)) === "001", "Onay: kutu şirket koduyla (001) dolu gelir");
  const onayText = await text(page, "#adm-devir [data-devir-onay]");
  ok(/31\.12\.2026 ve öncesi — 2026 arşivi/.test(onayText) && /01\.01\.2027 ve sonrası — 2027 çalışma yılı/.test(onayText), "Onay: kaynak ve hedef dönem yazılı");
  // Kodu silince Devri Başlat pasif ve nedeni görünür; klavyeyle yeniden yazınca açılır (insan hızı).
  await page.fill("#adm-devir [data-devir-onay-kod]", "");
  await page.dispatchEvent("#adm-devir [data-devir-onay-kod]", "input");
  ok(await page.isDisabled("#adm-devir [data-devir-ileri]"), "kod boşken Devri Başlat pasif");
  ok(/şirket kodu \(001\)/.test(await text(page, "#adm-devir [data-devir-ileri-neden]")), "nedeni görünür");
  await typeHuman(page, "#adm-devir [data-devir-onay-kod]", "001");
  ok(!(await page.isDisabled("#adm-devir [data-devir-ileri]")), "kod yazılınca Devri Başlat açık");
  await shot("07-onay");
  const digestBefore = dataDigest(livePath());
  await page.click("#adm-devir [data-devir-ileri]");
  await page.waitForSelector("#adm-devir [data-devir-islem]", { timeout: 20000 });
  await shot("08-islem");
  // NASIL BOZULUR 7: devir sürerken sayfa yenilenir → yeni iş başlatılmaz, aynı iş izlenir (sonuç yine 'Devir Tamamlandı', tek arşiv, tek yeniden başlatma).
  await page.reload();
  await page.waitForSelector("#adm-devir [data-devir-islem], #adm-devir [data-devir-sonuc]", { timeout: 60000 });
  await page.waitForSelector('#adm-devir [data-devir-sonuc="tamam"]', { timeout: 240000 });
  ok(restarts === 1, `program bir kez yeniden başladı (${restarts})`);
  ok(/2026 yılı 31\.12\.2026 tarihinde devredildi/.test(await text(page, "#adm-devir [data-devir-sonuc]")), "Sonuç: Devir Tamamlandı");
  await shot("09-sonuc");
  const archives = await must("arşivler", api("GET", "/api/admin/devir/archives"));
  ok((archives.archives || []).some(item => String(item.year) === "2026"), "veri tabanı: 2026 arşivi kayıtlı");
  const balNew = (await must("cari (yeni yıl)", api("GET", `/api/workspace/accounts/${c}`))).totals.balance;
  const balArc = (await must("cari (arşiv)", api("GET", `/api/workspace/accounts/${c}?hofArchive=2026`))).totals.balance;
  const cashArc = (await must("kasa (arşiv)", api("GET", "/api/workspace/cash?hofArchive=2026"))).totals.balance;
  const cashNew = (await must("kasa (yeni yıl)", api("GET", "/api/workspace/cash"))).totals.balance;
  ok(balArc === 700 && balNew === 1000, `cari bakiyesi: arşiv 700 (K'ye kadar), çalışma yılı 1.000 (açılış 700 + Ocak 300) — ${balArc} / ${balNew}`);
  ok(cashArc === 50475 && cashNew === 50475, `kasa: arşiv ve çalışma yılı 50.475 (K günü gideri dahil) — ${cashArc} / ${cashNew}`);

  // ---------- 2026 Arşivini Aç ----------
  const [arsiv] = await Promise.all([context.waitForEvent("page"), page.click('#adm-devir [data-devir-sonuc] [data-devir-arsiv-ac="2026"]')]);
  arsiv.setDefaultTimeout(30000);
  arsiv.on("pageerror", error => errors.push(`arşiv pageerror ${error.message}`));
  await arsiv.waitForSelector("#hof-archive-bar", { timeout: 60000 });
  ok(new URL(arsiv.url()).searchParams.get("arsiv") === "2026", "arşiv sekmesi /?arsiv=2026");
  const bar = await text(arsiv, "#hof-archive-bar");
  ok(/2026 Arşivi — Yalnız Görüntüleme/.test(bar) && /31\.12\.2026/.test(bar), `şerit: “${bar.slice(0, 120)}”`);
  // Şerit kenar çubuğunu ve sayfanın üstünü örtmez; sayfa kaydırılınca da üstte kalır.
  await arsiv.mouse.wheel(0, 600);
  await arsiv.waitForTimeout(300);
  const yer = await arsiv.evaluate(() => {
    const bar = document.getElementById("hof-archive-bar").getBoundingClientRect();
    const side = document.querySelector(".sidebar")?.getBoundingClientRect();
    return { barTop: Math.round(bar.top), barBottom: Math.round(bar.bottom), sideTop: side ? Math.round(side.top) : null, pad: getComputedStyle(document.body).paddingTop };
  });
  ok(yer.barTop === 0 && (yer.sideTop === null || yer.sideTop >= yer.barBottom - 1) && parseInt(yer.pad, 10) >= yer.barBottom - 1, `şerit üstte sabit, kenar çubuğu ve sayfa altından başlar (${JSON.stringify(yer)})`);
  const perms = await arsiv.evaluate(() => [...document.documentElement.classList].filter(name => name.startsWith("hof-can-")));
  ok(!perms.some(name => /manage|create|collect|move|sell|write/.test(name)) && perms.includes("hof-can-accounts-view"), `arşivde yalnız okuma yetkileri (${perms.length})`);
  const refused = await arsiv.evaluate(async () => {
    try {
      await window.HOF.api("/api/workspace/cash", { method: "POST", body: { kind: "out", amount: "1", date: "2026-12-31", description: "Arşive yazma denemesi" } });
      return { status: 200 };
    } catch (error) {
      return { status: error.status, code: error.data?.code || "" };
    }
  });
  ok(refused.status === 403 && refused.code === "archive-read-only", `arşive yazma 403 (${JSON.stringify(refused)})`);
  await arsiv.waitForSelector(`${TOP} [data-archive-refusal]`);
  ok(/Arşiv Yalnız Görüntülenir/.test(await text(arsiv, TOP)), "'Arşiv Yalnız Görüntülenir' penceresi sunucunun cümlesiyle");
  await arsiv.screenshot({ path: path.join(OUT, "10-arsiv-yazma-reddi.png") });
  await arsiv.keyboard.press("Escape");
  const arcCash = await must("arşiv kasası (sayfadan)", apiOn(arsiv)("GET", "/api/workspace/cash"));
  ok(arcCash.totals.balance === 50475, `arşiv sekmesinin istekleri arşive gider (kasa ${arcCash.totals.balance})`);
  // Ekran görüntüsü kapanan pencerenin geçişi bitince (pencere DOM'dan kalkar) ve sayfa başındayken alınır.
  await arsiv.waitForFunction(() => !document.querySelector("[data-archive-refusal]"), null, { timeout: 10000 });
  await arsiv.evaluate(() => window.scrollTo(0, 0));
  await arsiv.screenshot({ path: path.join(OUT, "11-arsiv.png") });
  // Üst başlık (tarih + sayfa adı + bildirim zili) arşivde de görünür; şeridin altında kalmaz.
  const ust = await arsiv.evaluate(() => {
    const top = document.querySelector(".topbar");
    if (!top) return null;
    const box = top.getBoundingClientRect();
    const style = getComputedStyle(top);
    return { text: top.innerText.replace(/\s+/g, " ").trim().slice(0, 120), top: Math.round(box.top), height: Math.round(box.height), visibility: style.visibility, opacity: style.opacity, color: style.color, children: top.children.length, html: top.innerHTML.slice(0, 300) };
  });
  ok(Boolean(ust) && /baslangic/.test(ust.text) && ust.top >= 40, `arşivde üst başlık görünür ve şeridin altında (${JSON.stringify(ust)})`);
  await Promise.all([arsiv.waitForEvent("load"), arsiv.click("#hof-archive-bar [data-working-year]")]);
  await arsiv.waitForSelector("#hof-sidecard", { timeout: 60000 });
  ok(!(await arsiv.$("#hof-archive-bar")) && !new URL(arsiv.url()).searchParams.get("arsiv"), "Çalışma Yılına Dön: şerit yok, adres arşivsiz");
  await arsiv.waitForTimeout(800);
  await arsiv.screenshot({ path: path.join(OUT, "11b-calisma-yili.png") });

  // ---------- Çalışma yılında 'bu dönem arşivde' notu (Rapor Merkezi; tarayıcı saati 05.01.2027) ----------
  const RC = `${TOP} .hof-rc`;
  await arsiv.click('#hof-sidecard [data-action="analytics"]');
  await arsiv.waitForSelector(`${MODAL} .hof-rep .hof-rep-tabs`);
  await arsiv.click(`${MODAL} .hof-rep [data-tab="all"]`);
  await arsiv.click(`${RC} [data-report="cari-tahsilat"]`);
  const noteAfter = async preset => {
    await arsiv.click(`${RC} .hof-rc-range [data-preset="${preset}"]`);
    await arsiv.waitForTimeout(1800);
    // Notun cümlesi (düğme hariç) ve düğmenin adı ayrı okunur.
    return arsiv.$eval(`${RC} [data-devir-arsiv-not]`, node => {
      const button = node.querySelector("[data-devir-arsiv-ac]");
      const clone = node.cloneNode(true);
      clone.querySelector("[data-devir-arsiv-ac]")?.remove();
      return `${clone.textContent.replace(/\s+/g, " ").trim()}${button ? ` [${button.textContent.trim()}]` : ""}`;
    }).catch(() => "");
  };
  const nLast = await noteAfter("lastMonth");
  ok(nLast === "Bu dönemin hareketleri 2026 arşivinde: 2026 yılı 31.12.2026 tarihinde devredildi. [Arşivi Aç]", `Geçen Ay (Aralık 2026): not “${nLast}”`);
  await arsiv.screenshot({ path: path.join(OUT, "12-arsiv-notu.png") });
  const nThis = await noteAfter("thisYear");
  ok(nThis === "", `Bu Yıl (2027): not yok (“${nThis}”)`);
  const nAll = await noteAfter("all");
  ok(/31\.12\.2026 ve öncesine düşen hareketleri 2026 arşivinde/.test(nAll), `Tüm Zamanlar: kısmi not (“${nAll.slice(0, 90)}”)`);
  ok((await arsiv.$$(`${RC} [data-devir-arsiv-not]`)).length === 1, "tek not (çift eklenmez)");
  // Notun 'Arşivi Aç'ı: aynı rapor aynı dönemle ARŞİVDE açılır ve arşivin verisini gösterir (Aralık tahsilatı 500,00; çalışma yılında Geçen Ay kayıt yok — ders 59).
  await noteAfter("lastMonth");
  await Promise.all([arsiv.waitForEvent("load"), arsiv.click(`${RC} [data-devir-arsiv-not] [data-devir-arsiv-ac]`)]);
  await arsiv.waitForSelector("#hof-archive-bar", { timeout: 60000 });
  ok(new URL(arsiv.url()).searchParams.get("arsiv") === "2026", "notun Arşivi Aç'ı: /?arsiv=2026");
  await arsiv.waitForSelector(`${RC} [data-rc-result]`, { timeout: 30000 });
  await arsiv.waitForTimeout(1500);
  const arcRc = await arsiv.$eval(`${RC} [data-rc-main]`, node => node.innerText.replace(/\s+/g, " "));
  ok(/Cari Bazında Tahsilat/.test(arcRc) && /01\.12\.2026\s*[–-]\s*31\.12\.2026/.test(arcRc) && /Deniz Yapı/.test(arcRc) && /500,00/.test(arcRc), `arşivde aynı rapor aynı dönemle, arşivin verisiyle (“${arcRc.slice(0, 160)}”)`);
  ok(!(await arsiv.$(`${RC} [data-devir-arsiv-not]`)), "arşivde not yok");
  await arsiv.screenshot({ path: path.join(OUT, "12b-arsivde-rapor.png") });
  await arsiv.close();

  // ---------- ANA OTURUM EKRAN YÜRÜYÜŞÜ (TUR 12 + D5; yalnız bu kopyada) ----------
  await page.goto(`${BASE}/`);
  await page.waitForSelector("#hof-sidecard", { timeout: 60000 });
  await page.evaluate(id => window.HOF.accounts.open(id), c);
  await page.waitForTimeout(2000);
  await page.screenshot({ path: path.join(OUT, "w1-cari-detay.png") });
  const w1 = await page.evaluate(() => [...document.querySelectorAll(".hof-modal-backdrop.is-visible tr")].map(tr => tr.innerText.replace(/\s+/g, " ").slice(0, 170) + " || düzelt:" + tr.querySelectorAll("[data-edit-entry]").length + " sil:" + tr.querySelectorAll("[data-delete-entry]").length));
  console.log("W1 CARİ DETAY SATIRLARI:\n  " + w1.join("\n  "));
  await page.keyboard.press("Escape");
  const w2 = await api("PUT", `/api/workspace/accounts/${c}`, { name: "Deniz Yapı", type: "supplier" });
  console.log("W2 TÜR DEĞİŞTİR:", JSON.stringify(w2).slice(0, 600));
  await page.goto(`${BASE}/`);
  await page.waitForSelector("#hof-sidecard", { timeout: 60000 });
  await page.click('.hof-side-item[data-action="cash"]');
  await page.waitForTimeout(2000);
  await page.screenshot({ path: path.join(OUT, "w3-kasa.png") });
  console.log("W3 KASA:", (await text(page, TOP)).slice(0, 900));
  await page.keyboard.press("Escape");
  console.log("W4 KİLİT ÖNCE:", JSON.stringify(await api("GET", "/api/admin/period-lock")).slice(0, 300));
  await page.goto(`${BASE}/admin.html#companies`);
  await page.waitForSelector('#adm-companies tr[data-company]:nth-child(1) [data-c-reset]', { timeout: 30000 });
  await page.click('#adm-companies tr[data-company]:nth-child(1) [data-c-reset]');
  await page.waitForSelector(`${TOP} input[name="confirm"]`);
  await page.fill(`${TOP} input[name="password"]`, PASS);
  await page.screenshot({ path: path.join(OUT, "w4-sifirla-onay.png") });
  await page.click(`${TOP} button[type="submit"]`);
  await page.waitForTimeout(8000);
  await page.screenshot({ path: path.join(OUT, "w5-sifirla-sonuc.png") });
  console.log("W5 SIFIRLA SONUÇ:", (await text(page, "body")).slice(0, 400));
  console.log("W5 KİLİT SONRA:", JSON.stringify(await api("GET", "/api/admin/period-lock")).slice(0, 300));
  await page.goto(`${BASE}/admin.html#system`);
  await page.waitForTimeout(3000);
  await page.screenshot({ path: path.join(OUT, "w6-sistem-kilit.png"), fullPage: true });
  const w6 = await page.evaluate(() => document.body.innerText.split("\n").filter(l => /Kilit|kilit|Mutabakat|Devir/.test(l)).slice(0, 25));
  console.log("W6 SİSTEM (kilit / mutabakat satırları):\n  " + w6.join("\n  "));
  const lockBtn = await page.$$eval("button", bs => bs.filter(b => /Kilit/.test(b.textContent)).map(b => `${b.textContent.trim()} disabled=${b.disabled} title=${b.title}`));
  console.log("W6 KİLİT DÜĞMELERİ:", JSON.stringify(lockBtn));
  throw new Error("YURUYUS-SONU (bilerek; geri kalan D5 adımları yeniden koşuda koşuldu)");
  // ---------- Devirden sonra bir kayıt → Devri Geri Al ----------
  await must("devirden sonra gider", api("POST", "/api/workspace/cash", { kind: "out", amount: "10", date: "2027-01-05", description: "Devirden sonra gider" }));
  await page.click("#adm-devir [data-devir-durum-don]");
  await page.waitForSelector("#adm-devir [data-devir-durum]");
  ok((await page.$$("#adm-devir [data-devir-arsiv]")).length === 1, "durum: 2026 arşivi satırı");
  ok(await page.isDisabled("#adm-devir [data-devir-basla]"), "durum: devredilecek yıl yok → Başlat pasif");
  ok(/Devredilecek yıl yok/.test(await text(page, "#hof-devir-basla-neden")), "pasif Başlat'ın nedeni görünür");
  await page.click("#adm-devir [data-devir-geri-al]");
  await page.waitForSelector(`${TOP} [data-devir-geri-al-form]`);
  ok(/Devirden Sonra Girilen Kayıtlar/.test(await text(page, TOP)), "Geri Al: devirden sonra girilen kayıtlar bölümü");
  ok(await page.isDisabled(`${TOP} [data-devir-geri-al-onay]`), "Geri Al düğmesi boş formda pasif");
  // Şirket kodu kutusu kodla dolu gelir (Devir Onay ve Şirket Verisini Sıfırla ile aynı düzen); GERİ AL, parola ve gerekçe klavyeyle (Tab ile).
  ok((await page.$eval(`${TOP} [name="kod"]`, node => node.value)) === "001", "Geri Al: şirket kodu kutusu 001 ile dolu gelir");
  await page.focus(`${TOP} [name="kod"]`);
  await page.keyboard.press("Tab");
  await page.keyboard.type("geri al", { delay: 60 });
  await page.keyboard.press("Tab");
  await page.keyboard.type(PASS, { delay: 20 });
  await page.keyboard.press("Tab");
  await page.keyboard.type("Yanlış yıl devredildi", { delay: 30 });
  // Devirden sonra 1 kayıt girildi → ikinci onay kutusu BEKLENİR (ders 39: beklenen soru 'varsa' diye atlanmaz).
  ok(Boolean(await page.$(`${TOP} [name="ikinciOnay"]`)), "devirden sonra kayıt var → ikinci onay kutusu görünür");
  ok(/1 kaydın kaybolmasını kabul ediyorum/.test(await text(page, `${TOP} .hof-devir-ikinci`)), `ikinci onay sayısıyla: “${(await text(page, `${TOP} .hof-devir-ikinci`)).slice(0, 120)}”`);
  ok(await page.isDisabled(`${TOP} [data-devir-geri-al-onay]`), "kayıt varken ikinci onaysız Geri Al pasif");
  ok(/kaydın kaybolmasını kabul ettiğinizi işaretleyin/.test(await text(page, `${TOP} [data-devir-geri-al-neden]`)), "nedeni görünür");
  await page.check(`${TOP} [name="ikinciOnay"]`);
  ok(!(await page.isDisabled(`${TOP} [data-devir-geri-al-onay]`)), "form dolu → Geri Al açık");
  await page.screenshot({ path: path.join(OUT, "13-geri-al-form.png") });
  await page.click(`${TOP} [data-devir-geri-al-onay]`);
  await page.waitForSelector(`${TOP} [data-devir-geri-al-sonuc="tamam"]`, { timeout: 240000 });
  ok(restarts === 2, `Geri Al'da program yeniden başladı (${restarts})`);
  await page.screenshot({ path: path.join(OUT, "14-geri-al-sonuc.png") });
  ok(dataDigest(livePath()) === digestBefore, "Geri Al: şirketin verisi devir öncesiyle AYNI (veri özeti)");
  const archives2 = await must("arşivler (geri al sonrası)", api("GET", "/api/admin/devir/archives"));
  ok(!(archives2.archives || []).some(item => String(item.year) === "2026"), "2026 arşivi listeden kalktı");
  const balBack = (await must("cari (geri al sonrası)", api("GET", `/api/workspace/accounts/${c}`))).totals.balance;
  const cashBack = (await must("kasa (geri al sonrası)", api("GET", "/api/workspace/cash"))).totals.balance;
  ok(balBack === 1000 && cashBack === 50475, `devirsiz hâl: cari 1.000, kasa 50.475 (devirden sonraki 10 TL gider yok) — ${balBack} / ${cashBack}`);
  await page.keyboard.press("Escape");

  // ---------- Yetkisiz kullanıcı (Muhasebe) ----------
  await must("muhasebe kullanıcısı", api("POST", "/api/admin/users", { username: "muhasebe1", name: "Muhasebe Bir", role: "muhasebe", password: PASS_M, mustChangePassword: false }));
  const ctxM = await newContext();
  const pageM = await ctxM.newPage();
  pageM.setDefaultTimeout(20000);
  await pageM.goto(`${BASE}/`);
  await pageM.fill("#hof-auth input[name=username]", "muhasebe1");
  await pageM.fill("#hof-auth input[name=password]", PASS_M);
  await Promise.all([pageM.waitForEvent("load"), pageM.click('#hof-auth button[type="submit"]')]);
  await pageM.waitForSelector("#hof-sidecard", { timeout: 60000 });
  const apiM = apiOn(pageM);
  for (const [method, url, body] of [
    ["GET", "/api/admin/devir/archives"],
    ["POST", "/api/admin/devir/preview", { company: "sirket-001", cutoff: K, option: "borc-alacak" }],
    ["POST", "/api/admin/devir/geri-al", { company: "sirket-001", year: "2026" }],
  ]) {
    const res = await apiM(method, url, body);
    ok(res.status === 403, `yetkisiz: ${method} ${url} → ${res.status}`);
  }
  await pageM.goto(`${BASE}/admin.html#devir`);
  await pageM.waitForTimeout(2500);
  const tabM = await pageM.$('.adm-tabs [data-tab="devir"]');
  ok(!tabM || !(await tabM.isVisible()), "yetkisiz: Yıl Sonu Devri sekmesi görünmez");
  ok(!(await pageM.$("#adm-devir [data-devir-basla]")), "yetkisiz: sihirbaz çizilmez");
  await pageM.screenshot({ path: path.join(OUT, "15-yetkisiz.png") });
  await ctxM.close();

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
console.log(`\nsenaryo-d5-devir-252: ${passed} denetim geçti, ${failed} başarısız`);
process.exit(failed ? 1 : 0);
