// 2.5.4 DEVİR (iş emri 3.4–3.6; kabul hücreleri 9–17) — EKRAN: Devri Geri Al'ın sonucu (tamam / hazırlandı / durdu) ve Durum satırı, sayfa yenilenince dolu gelen onay kutusu, bayat ön
// izleme kartının söylediği düğme, 'Nereye' düğmeleri (yeni sekme / düz yazı).
// Kesinti, dolu disk ve uygulanamayan hazırlık ZORLA üretilir (ders 20); veri programın kendi API'sinden; saat sahte (ders 13), devir ile geri alma arasında elle ilerletilir.
// DERS 59 — HANGİ YANLIŞ KOD BU TESTİ GEÇERDİ?
//   - 'İş bitti' ya da 'yeniden başladı'yı 'geri alındı' sayan ekran: 001'de hazırlandı (11), bozuk hazırlıkta uygulanamadı (12), kesintide yarıda kesildi (10) beklenir; üçünde de
//     'Devir geri alındı.' aranır ve YOK olmalı. Durmuş işin nedenini ezen: Diskte Yer Yok (14a). Yalnız 001'e bakan: satır 002'de var, 001'de yok (9).
//   - Ölü düğme bırakan: yöneticide yeni sekme açılır ve sayfa yerinde kalır, personelde ve kapanmış oturumda düğme yok (17).
// Çalıştırma: LANG=tr_TR.UTF-8 node test/e2e/senaryo-devir-254.mjs   (EKRAN_DIR=<klasör> ekran görüntüleri; DEPO=<eski kod kopyası> eski kodla)
import "../fixtures/surec-saati-sabah.mjs";
import fs, { mkdtempSync } from "node:fs";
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
const { K, at, takas } = await imp("test/fixtures/devir-d4b2-ortak.mjs");
const { __devirUygulamaTest: hooks } = await imp("server/routes/devir.mjs");
const { createClock } = await imp("server/lib/clock.mjs");
const { YIL, yenileBaslat } = await imp("test/fixtures/d4c2-yenile-ortak.mjs");

const OUT = process.env.EKRAN_DIR || path.join(HERE, "artifacts", "senaryo-devir-254");
fs.rmSync(OUT, { recursive: true, force: true });
fs.mkdirSync(OUT, { recursive: true });
const PASS = "Prova-Admin-2026!";
const NOW_ISO = "2027-01-05T10:00:00+03:00";
const root = mkdtempSync(path.join(process.env.TMPDIR || tmpdir(), "destekofis-devir-254-"));
const clock = createClock({ time: NOW_ISO, fixed: true });
const options = { dataDir: path.join(root, "data"), backupDir: path.join(root, "backups"), logLevel: "error", scheduleBackups: false, now: clock, env: { HUKUK_ADMIN_PASSWORD: PASS, HUKUK_DATASET_AUTOSYNC: "0" }, license: { enforce: false } };
let app = null;
let api = null;
let port = 0;
// Programı kapatır, aynı klasörlerle aynı kapıda açar. kendiliginden: servis yöneticisi var (001 hazırlığından sonra program kendiliğinden yeniden başlar); kapaliyken: dosyalara dokunma anı.
let kendiliginden = false;
let kapaliyken = null;
async function ac() {
  app = createApp({ ...options });
  if (kendiliginden) app.onRestartRequest(() => yenidenAc());
  ({ port } = await app.listen(port, "127.0.0.1"));
}
async function yenidenAc() {
  await app.close();
  await kapaliyken?.();
  kapaliyken = null;
  await ac();
  // Test istemcisinin eski sunucudan kalan açık bağlantısı burada düşer (sonraki istek yeni bağlantıyla gider).
  for (let i = 0; i < 3; i += 1) await api?.get("/api/health").catch(() => null);
}
await ac();
const BASE = `http://127.0.0.1:${port}`;
const browser = await chromium.launch({ env: { ...process.env, LANG: "tr_TR.UTF-8" } });
const context = await browser.newContext({ viewport: { width: 1366, height: 960 }, locale: "tr-TR", deviceScaleFactor: 1 });
await withRealDate(() => context.clock.setFixedTime(new Date(NOW_ISO)));
await context.addInitScript(() => {
  document.addEventListener("DOMContentLoaded", () => document.head.appendChild(Object.assign(document.createElement("style"), { textContent: "#hof-license-bar,.hof-license-notice{display:none!important}" })));
});
const MODAL = ".hof-modal-backdrop.is-visible";
const TOP = `${MODAL}:nth-last-child(1 of ${MODAL})`;
const errors = [];
const page = await context.newPage();
page.setDefaultTimeout(30000);
page.on("pageerror", error => errors.push(`pageerror ${error.message}`));
let passed = 0;
let failed = 0;
const ok = (cond, label) => {
  if (cond) passed += 1;
  else failed += 1;
  console.log(`  ${cond ? "✓" : "✗"} ${label}`);
};
const shot = name => page.screenshot({ path: path.join(OUT, `${name}.png`), fullPage: false });
const uyu = ms => new Promise(resolve => setTimeout(resolve, ms));
const istemci = async () => {
  const res = await fetch(`${BASE}/api/auth/login`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ username: "admin", password: PASS }) });
  const cookie = (res.headers.getSetCookie?.() || []).map(item => item.split(";")[0]).join("; ");
  if (!res.ok || !cookie) throw new Error(`istemci girişi: ${res.status}`);
  const call = async (method, url, body) => {
    const response = await fetch(`${BASE}${url}`, { method, headers: { cookie, ...(body ? { "content-type": "application/json" } : {}) }, body: body ? JSON.stringify(body) : undefined });
    const json = await response.json().catch(() => null);
    return { status: response.status, data: json && json.ok === true ? json.data : json, code: json?.code, error: json?.error };
  };
  return { get: url => call("GET", url), post: (url, body = {}) => call("POST", url, body), put: (url, body = {}) => call("PUT", url, body) };
};
const must = async (label, promise) => {
  const res = await promise;
  if (res.status !== 200) throw new Error(`${label}: ${res.status} ${JSON.stringify(res.data).slice(0, 400)}`);
  return res.data;
};
const ONE = "sirket-001";

const text = (sel, target = page) => target.$eval(sel, node => node.textContent.replace(/\s+/g, " ").trim()).catch(() => "");
const giris = async (target, username, password) => {
  await target.goto(`${BASE}/`);
  await target.fill("#hof-auth input[name=username]", username);
  await target.fill("#hof-auth input[name=password]", password);
  await Promise.all([target.waitForEvent("load"), target.click('#hof-auth button[type="submit"]')]);
};
/** Yıl Sonu Devri'nin Durum kutusu, seçilen şirketle. */
const durumEkrani = async company => {
  await must("şirket seç", api.post("/api/companies/select", { id: company }));
  await page.goto("about:blank");
  await page.goto(`${BASE}/admin.html#devir`);
  await page.waitForSelector("#adm-devir [data-devir-durum]", { timeout: 60000 });
};
const devret = async company => {
  clock.advance(60_000);
  const { job } = await takas(api, { company });
  if (job.state !== "done") throw new Error(`devir ${company}: ${JSON.stringify(job.nedenler).slice(0, 400)}`);
  clock.advance(60_000);
};
const geriAlFormu = async () => {
  await page.click("#adm-devir [data-devir-geri-al]");
  await page.waitForSelector(`${TOP} [data-devir-geri-al-form]`);
  await page.focus(`${TOP} [name="kod"]`);
  await page.keyboard.press("Tab");
  await page.keyboard.type("GERİ AL", { delay: 30 });
  await page.keyboard.press("Tab");
  await page.keyboard.type(PASS, { delay: 15 });
  await page.keyboard.press("Tab");
  await page.keyboard.type("Aralık faturası eksik", { delay: 15 });
  await page.waitForSelector(`${TOP} [data-devir-geri-al-onay]:not([disabled])`);
  await page.click(`${TOP} [data-devir-geri-al-onay]`);
};
const sonucBekle = async (beklenen, ad) => {
  await page.waitForSelector(`${TOP} [data-devir-geri-al-sonuc]`, { timeout: 120000 });
  const gelen = await page.getAttribute(`${TOP} [data-devir-geri-al-sonuc]`, "data-devir-geri-al-sonuc");
  const metin = await text(`${TOP} [data-devir-geri-al-sonuc]`);
  ok(gelen === beklenen && (beklenen === "tamam") === metin.includes("Devir geri alındı."), `${ad}: pencere '${gelen}': ${metin.slice(0, 170)}…`);
  return metin;
};
const dortAlan = metin => ["Ne Oldu", "Neden Duruyor", "Ne Yapmalı", "Nereye"].every(alan => metin.includes(alan));
const satirOf = async () => {
  const node = await page.$("#adm-devir [data-devir-son-geri-al-satiri]");
  return node ? { tur: await node.getAttribute("data-devir-son-geri-al-satiri"), metin: (await node.textContent()).replace(/\s+/g, " ").trim() } : null;
};

try {
  await giris(page, "admin", PASS);
  await page.waitForSelector("#hof-start, #hof-sidecard", { timeout: 60000 });
  api = await istemci();
  const iki = (await must("002", api.post("/api/companies", { name: "İkinci Şirket" }))).company.id;
  const cariler = {};
  for (const company of [ONE, iki]) {
    await must("kasa", api.post(at("/api/workspace/cash/opening", company), { amount: "5000", date: "2026-01-01" }));
    cariler[company] = (await must("cari", api.post(at("/api/workspace/accounts", company), { name: "Deniz Yapı", type: "customer" }))).id;
    await must("borç", api.post(at(`/api/workspace/accounts/${cariler[company]}/entries`, company), { kind: "debt", amount: "1000", date: "2026-12-10", note: "Aralık" }));
  }

  // ---------- 15, 16: onay kutusu ve bayat ön izleme kartı (001) ----------
  await durumEkrani(ONE);
  await page.click("#adm-devir [data-devir-basla]");
  await page.waitForSelector('#adm-devir [data-devir-sihirbaz][data-adim="1"]');
  for (const adim of [1, 2, 3, 4]) {
    await page.waitForSelector(`#adm-devir [data-devir-sihirbaz][data-adim="${adim}"] [data-devir-ileri]:not([disabled])`, { timeout: 60000 });
    await page.click("#adm-devir [data-devir-ileri]");
  }
  const ONAY = '#adm-devir [data-devir-sihirbaz][data-adim="5"]';
  await page.waitForSelector(ONAY);
  await page.reload({ waitUntil: "load" });
  await page.waitForSelector(ONAY, { timeout: 60000 });
  await uyu(500);
  ok((await page.$eval("#adm-devir [data-devir-onay-kod]", node => node.value)) === "001" && !(await page.isDisabled(`${ONAY} [data-devir-ileri]`)), "15: sayfa yenilendikten sonra kutu 001, Devri Başlat açık");
  await shot("01-onay-yenilendi");
  await page.click("#adm-devir [data-devir-onay-kod]", { clickCount: 3 });
  await page.keyboard.type("002", { delay: 60 });
  ok(await page.isDisabled(`${ONAY} [data-devir-ileri]`), "15: 002 yazınca Devri Başlat kapanır");
  await page.click("#adm-devir [data-devir-onay-kod]", { clickCount: 3 });
  await page.keyboard.type("001", { delay: 60 });
  await must("başka pencerede kayıt", api.post(at(`/api/workspace/accounts/${cariler[ONE]}/entries`, ONE), { kind: "debt", amount: "10", date: "2026-12-11", note: "Araya giren" }));
  await page.click(`${ONAY} [data-devir-ileri]`);
  await page.waitForSelector("#adm-devir [data-devir-bayat]", { timeout: 30000 });
  await page.waitForSelector("#adm-devir [data-devir-yeniden]:not([disabled])", { timeout: 60000 });
  await uyu(500);
  const bayat = await text("#adm-devir [data-devir-bayat]");
  ok(bayat.includes("Ön Denetim adımında Yeniden Denetle'ye basın") && !/Ön İzleme'yi (yeniden )?başlat/.test(bayat) && (await text("#adm-devir [data-devir-yeniden]")) === "Yeniden Denetle", `16: kartın söylediği düğme aynı ekranda: ${bayat.slice(0, 200)}…`);
  await shot("02-bayat-kart");
  // Sihirbaz bırakılır (yoksa 001'e dönünce Durum yerine kaldığı adım açılır).
  await page.evaluate(() => sessionStorage.clear());

  // ---------- 14a, 9, 13: 002 ----------
  await devret(iki);
  await durumEkrani(iki);
  ok((await satirOf()) === null, "9: geri almadan önce satır yok");
  hooks.bosBayt = 1024;
  await geriAlFormu();
  let metin = await sonucBekle("durdu", "14a: disk dolu");
  ok(metin.includes("Diskte Yer Yok") && !metin.includes("Sonucu Okunamadı"), "14a: durmuş işin kendi nedeni");
  await shot("03-disk-dolu");
  hooks.bosBayt = null;
  await page.click(`${TOP} [data-devir-geri-al-kapat]`);
  await durumEkrani(iki);
  await geriAlFormu();
  metin = await sonucBekle("tamam", "9: 002 geri alındı");
  await uyu(400);
  await shot("04-geri-alindi");
  await page.click(`${TOP} [data-devir-geri-al-kapat]`);
  await page.waitForSelector('#adm-devir [data-devir-son-geri-al-satiri="tamam"]', { timeout: 30000 });
  let satir = await satirOf();
  ok(/^2026 yılının devri 05\.01\.2027 .* tarihinde geri alındı; şirket devirden önceki hâline döndü\.$/.test(satir.metin), `9: 002'nin Durum satırı: ${satir.metin}`);
  await shot("05-durum-satiri");
  await durumEkrani(ONE);
  ok((await satirOf()) === null, "9: 001'de satır yok");
  await devret(iki);
  await durumEkrani(iki);
  ok((await satirOf()) === null, "13: yeniden devirden sonra satır görünmez");

  // ---------- 10: 002 geri alma yarıda kesilir (program kapanır), pencere açık ----------
  hooks.geriAlOl = "gunluk";
  await geriAlFormu();
  await page.waitForFunction(() => JSON.stringify(sessionStorage).includes("geri-al-"), null, { timeout: 30000 });
  const isKimligi = await page.evaluate(() => (JSON.stringify(sessionStorage).match(/geri-al-\d{4}-[0-9a-f]{8}/) || [""])[0]);
  for (let i = 0; i < 400; i += 1) {
    const job = await must("iş", api.get(`/api/admin/devir/geri-al/${isKimligi}`));
    if (job.asama === "gunluk" || job.state !== "running") break;
    await uyu(50);
  }
  hooks.geriAlOl = "";
  await yenidenAc();
  metin = await sonucBekle("durdu", "10: program kapandı");
  ok(/yarıda kes/i.test(metin) && dortAlan(metin), `10: yarıda kesildi, dört alan: ${metin.slice(0, 260)}…`);
  await shot("06-yarida-kesildi");
  await page.click(`${TOP} [data-devir-geri-al-kapat]`);
  await page.waitForSelector('#adm-devir [data-devir-son-geri-al-satiri="uygulanamadi"]', { timeout: 30000 });
  satir = await satirOf();
  ok(satir.metin.startsWith("Son Devri Geri Alma Uygulanamadı") && /yarıda kes/i.test(satir.metin) && dortAlan(satir.metin), `10: Durum kartı: ${satir.metin.slice(0, 140)}…`);
  ok((await page.$$("#adm-devir [data-devir-arsiv]")).length === 1, "10: arşiv durur");
  await page.$eval('#adm-devir [data-devir-son-geri-al-satiri]', node => node.scrollIntoView({ block: "center" }));
  await shot("07-durum-uygulanamadi");

  // ---------- 11, 17: 001, program kendiliğinden başlayamıyor ----------
  await devret(ONE);
  await yenidenAc();
  await must("personel", api.post("/api/admin/users", { username: "personel1", name: "Personel Bir", role: "personel", password: "Personel-Kisi-2026!", mustChangePassword: false }));
  await durumEkrani(ONE);
  await geriAlFormu();
  metin = await sonucBekle("hazirlandi", "11: kendiliğinden başlayamıyor");
  ok(metin.includes("Devri geri alma hazırlandı. Programı kapatıp yeniden açın; 2026 yılının devri açılışta geri alınacak.") && !metin.includes("Program Yeniden Başlatılacak"), "11: ne yapılacağı yazılı, aynı şeyi söyleyen kart yok");
  await uyu(400);
  await shot("08-hazirlandi");
  const bakimPenceresi = async target => {
    await target.evaluate(() => HOF.api("/api/workspace/cash", { method: "POST", body: { kind: "out", amount: "1", date: "2027-01-05", description: "Bekleyişte" } }).catch(() => null));
    await target.waitForSelector(`${MODAL} [data-devir-bakim]`);
  };
  const ana = await context.newPage();
  await ana.goto(`${BASE}/`);
  await ana.waitForSelector("#hof-start, #hof-sidecard", { timeout: 60000 });
  await bakimPenceresi(ana);
  const adres = ana.url();
  const [sekme] = await Promise.all([context.waitForEvent("page"), ana.click(`${MODAL} [data-devir-bakim] [data-devir-git]`)]);
  await sekme.waitForURL(/\/admin\.html/, { timeout: 30000 });
  ok(/\/admin\.html/.test(sekme.url()) && ana.url() === adres && Boolean(await ana.$(`${MODAL} [data-devir-bakim]`)), `17: yöneticide yeni sekme (${new URL(sekme.url()).pathname}${new URL(sekme.url()).hash}), sayfa yerinde`);
  await ana.screenshot({ path: path.join(OUT, "09-bakim-yonetici.png") });
  await sekme.close();
  await ana.close();
  // 2.5.5 E3: aynı pencere Yönetim'de de (sunucunun gerçek bakım yanıtıyla): TEK yeni sekme, bu sayfanın şirketiyle; sayfa yerinde.
  const yonetim = await context.newPage();
  await yonetim.goto(`${BASE}/admin.html?sirket=${ONE}#system`);
  await yonetim.waitForSelector("#adm-company:not([hidden])", { timeout: 60000 });
  await bakimPenceresi(yonetim);
  const yonetimAdresi = yonetim.url();
  const acilan = [];
  const say = item => acilan.push(item);
  context.on("page", say);
  await yonetim.click(`${MODAL} [data-devir-bakim] [data-devir-git]`);
  await uyu(2000);
  context.off("page", say);
  const hedefAdres = acilan[0] ? new URL(acilan[0].url()) : null;
  ok(acilan.length === 1 && hedefAdres.searchParams.get("sirket") === ONE && hedefAdres.hash === "#devir" && yonetim.url() === yonetimAdresi, `E3: Yönetim'de ${acilan.length} yeni sekme (${hedefAdres ? `${hedefAdres.search}${hedefAdres.hash}` : "—"}), sayfa yerinde`);
  for (const item of acilan) await item.close();
  await yonetim.close();
  const ctxP = await browser.newContext({ viewport: { width: 1366, height: 960 }, locale: "tr-TR" });
  await withRealDate(() => ctxP.clock.setFixedTime(new Date(NOW_ISO)));
  const personel = await ctxP.newPage();
  await giris(personel, "personel1", "Personel-Kisi-2026!");
  await personel.waitForFunction(() => window.HOF?.user, null, { timeout: 60000 });
  await bakimPenceresi(personel);
  ok((await personel.$$(`${MODAL} [data-devir-git]`)).length === 0 && (await text(`${MODAL} [data-devir-yer]`, personel)).length > 0, `17: personelde düz yazı: ${await text(`${MODAL} [data-devir-yer]`, personel)}`);
  await personel.screenshot({ path: path.join(OUT, "10-bakim-personel.png") });
  await ctxP.close();
  await yenidenAc();
  await durumEkrani(ONE);
  satir = await satirOf();
  ok(satir?.tur === "tamam", `11: açılıştan sonra satır: ${satir?.metin}`);

  // ---------- 12: 001 yeniden başlar ama hazırlık uygulanamaz ----------
  await devret(ONE);
  kendiliginden = true;
  await yenidenAc();
  await durumEkrani(ONE);
  const veri = path.join(root, "data");
  kapaliyken = () => {
    const marker = JSON.parse(fs.readFileSync(path.join(veri, "geri-yukleme.json"), "utf8"));
    const hazir = Object.values(marker).find(value => typeof value === "string" && /\.(sqlite|yeni|hazir|tmp)/.test(value));
    fs.writeFileSync(path.isAbsolute(hazir) ? hazir : path.join(veri, hazir), "bozuk");
  };
  await geriAlFormu();
  metin = await sonucBekle("durdu", "12: açılışta uygulanamadı");
  ok(dortAlan(metin) && /uygulan/i.test(metin), `12: neden: ${metin.slice(0, 220)}…`);
  await page.click(`${TOP} [data-devir-geri-al-kapat]`);
  await page.waitForSelector('#adm-devir [data-devir-son-geri-al-satiri="uygulanamadi"]', { timeout: 30000 });
  await shot("11-acilista-uygulanamadi");

  // ---------- 17: düzeltme oturumu (002 devirli) ----------
  const job = await yenileBaslat(api, iki);
  await page.goto(`${BASE}/?hofCompany=${iki}&hofArchive=${YIL}&yenile=${job.id}`);
  await page.waitForSelector("#hof-archive-bar[data-renew-bar] [data-renew-lock]");
  const red = { kod: "deneme", seviye: "durdurur", baslik: "Kilit Değiştirilemedi", neOldu: "Bekleyen fatura var", neden: "Fatura kaydedilmeden kilit değişmez", neYapmali: ["Faturayı kaydedin"], nereye: { ekran: "Faturalar", hedef: "invoices" } };
  await page.route(/\/api\/admin\/period-lock/, route => route.fulfill({ status: 409, contentType: "application/json", body: JSON.stringify({ ok: false, error: "Reddedildi", code: "deneme", ileti: red }) }));
  await page.click("#hof-archive-bar [data-renew-lock]");
  await page.waitForSelector(`${TOP} [data-renew-lock-form] input[name=kilit]`);
  await page.fill(`${TOP} input[name=kilit]`, "2026-12-20");
  await page.click(`${TOP} [data-renew-lock-save]`);
  await page.waitForSelector(`${TOP} [data-renew-lock-hata] [data-devir-git]`);
  const oturumAdresi = page.url();
  const [fatura] = await Promise.all([context.waitForEvent("page"), page.click(`${TOP} [data-renew-lock-hata] [data-devir-git]`)]);
  await fatura.waitForSelector("#hof-archive-bar[data-renew-bar]", { timeout: 60000 });
  await fatura.waitForSelector(".hof-modal-backdrop.is-visible", { timeout: 30000 });
  await uyu(500);
  ok(page.url() === oturumAdresi && /hofArchive=2026/.test(fatura.url()) && /yenile=yenile-/.test(fatura.url()) && /Fatura/.test(await text(".hof-modal-backdrop.is-visible .hof-modal-title", fatura)), `17: oturumda ana hedef yeni sekmede oturumun adresiyle açılır (${new URL(fatura.url()).search.slice(0, 90)})`);
  await fatura.screenshot({ path: path.join(OUT, "12-oturum-nereye.png") });
  await fatura.close();
  await must("vazgeç", api.post(`/api/admin/devir/yenile/${job.id}/vazgec`, {}));
  await page.waitForSelector(`${MODAL} [data-devir-oturum-kapandi]`, { timeout: 40000 });
  ok((await page.$$("[data-devir-git]")).length === 0 && (await text("[data-renew-lock-hata] [data-devir-yer]")) === "Faturalar", "17: kapanmış oturumda 'Nereye' düz yazı");
  await uyu(400);
  await shot("13-oturum-kapandi");
  ok(errors.length === 0, `sayfa hatası yok${errors.length ? `: ${errors.join(" | ").slice(0, 300)}` : ""}`);
} catch (error) {
  failed += 1;
  console.log(`  ✗ beklenmeyen hata: ${error?.message || error}`);
  await shot("hata").catch(() => {});
} finally {
  await browser.close().catch(() => {});
  await app.close().catch(() => {});
  fs.rmSync(root, { recursive: true, force: true });
}
console.log(`senaryo-devir-254: ${passed} denetim geçti, ${failed} başarısız`); // biçim tools/kanit.mjs'in tanıdığı özet satırı
process.exitCode = failed ? 1 : 0;
