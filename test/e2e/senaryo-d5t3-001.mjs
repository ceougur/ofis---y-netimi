// 2.5.2 D5 TUR 3 — EKRAN: İLK ŞİRKETİN (001) DEVRİ YENİLE'Sİ baştan sona, kullanıcı gibi (tasarım docs/devir/2.5.2-DEVAM/d5t3-tasarim.md §1–§3, §6).
// Akış: 001 devri (program yeniden başlar) → Yönetim › Yıl Sonu Devri (001): Devri Yenile AÇIK (durum alanı 'hazir'; açılışta Yenile ucuna istek YOK — istek günlüğü) →
//   (A) Devri Yenile penceresi (gerekçe klavyeyle, onay kutusu Shift+Tab + Boşluk) → oturum açık; Yıl Sonu Devri yeniden açılınca düğme PASİF + 'Devri Yenile: <neden>.' + dört alanlı neden +
//       Oturuma Dön → oturum sayfası: Aralık borcu 700 → 900 cari kartından (klavye) → Bitir → 'Devir Yenilemesi Hazırlandı' + istendi = true cümlesi (BAŞARI cümlesi DEĞİL; canlı hâlâ 700) →
//       bu sırada 001'e yazma 503 'Program Yeniden Başlatılmayı Bekliyor' (dört alan, Türkçe) → program yeniden başlar → aynı ekran kendiliğinden 'Devir Yenilendi' + 'program açılırken
//       devreye girdi' + yenilenmiş Devir Raporu → çalışma yılında cari kartında açılış 900 (EKRANDA ve veri tabanında).
//   (B) program KENDİLİĞİNDEN yeniden başlayamıyor (istendi = false): 900 → 1.100 → bekleme cümlesi 'kapatıp yeniden açın'; Durum'da düğme pasif + 'Program Yeniden Başlatılınca
//       Uygulanacak'; program elle kapatılıp açılınca ANA SAYFADA bir kez 'yenilendi' bildirimi (tek arşiv isteği; ikinci açılışta istek YOK); açılış 1.100.
//   (C) hazırlık uygulanamaz (bozuk hazırlık dosyası — ön koşul betikle, ders 20): 1.100 → 1.300 → açılışta ANA SAYFADA 'Devri Yenileme Program Açılırken Uygulanamadı' (dört alan);
//       Yıl Sonu Devri'nde sonuç ekranı + Durum'da kalıcı 'Son Devri Yenileme Uygulanamadı' kartı; açılış 1.100 KALIR (ekran + veri tabanı); düğme yeniden açık.
//   Yetkisiz kullanıcı: açılış işareti olsa da arşiv isteği yok, Yıl Sonu Devri yok, uç 403.
// Sayılar veri tabanından (ders 3); insan hızı + klavye (ders 12); ders 57 (Oturuma Dön komşusuyla); sahte saat (ders 13); lisans servisi yok (ders 30); en üstteki pencere (ders 39).
// DERS 59 — HANGİ YANLIŞ KOD BU TESTİ GEÇERDİ?
//   - Bitir'den hemen sonra başarı cümlesi yazan kod: bekleme anında ekranda 'Devir Yenilendi' YOK ve canlının açılışı 700 (düzeltme yeniden başlatmadan önce uygulanmaz) — ikisi birlikte.
//   - Düğmeyi şirket koduna göre kapatan (D5 TUR 2) kod: 001 'hazir' iken düğme AÇIK beklenir; açılışta POST yenile sayılır (0 beklenir).
//   - sonYenile'yi işin çalışmasıyla eşleştirmeyen kod: (C)'de önceki (B) yenilemenin ok: true'su var; eşleştirmeyen kod 'yenilendi' derdi — 'uygulanamadı' ve açılış 1.100 (≠ 1.300) beklenir.
//   - Uygulanamayan hazırlığı kısmen uygulayan kod: açılış 1.300 ya da 700 olurdu (1.100 beklenir; 700 / 900 / 1.100 / 1.300 her adımda ayrı).
//   - Açılış bildirimini işaretsiz de soran kod: ikinci ana sayfa açılışında arşiv isteği 0 beklenir; yetkisiz kullanıcıda işaret varken de 0.
// Çalıştırma: LANG=tr_TR.UTF-8 node test/e2e/senaryo-d5t3-001.mjs   (EKRAN_DIR=<klasör> ekran görüntüleri; DEPO=<eski kod kopyası> eski kodla)
import "../fixtures/surec-saati-sabah.mjs";
import fs, { mkdtempSync, readFileSync, writeFileSync } from "node:fs";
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
const { takas } = await imp("test/fixtures/devir-d4b2-ortak.mjs");
const { YIL, read, yenileVerisi, acilislar } = await imp("test/fixtures/d4c2-yenile-ortak.mjs");
const { buildXlsx } = await imp("server/lib/xlsx-write.mjs");

const OUT = process.env.EKRAN_DIR || path.join(HERE, "artifacts", "senaryo-d5t3-001");
fs.rmSync(OUT, { recursive: true, force: true });
fs.mkdirSync(OUT, { recursive: true });
const TZ = process.env.TZ || "";
const PASS = "Prova-Admin-2026!";
const PASS_M = "Muhasebe-Kisi-2026!";
const NOW_ISO = "2027-01-05T10:00:00+03:00";
const R = "sirket-001";
const root = mkdtempSync(path.join(process.env.TMPDIR || tmpdir(), "destekofis-d5t3-001-"));
const startXlsx = path.join(root, "baslangic.xlsx");
writeFileSync(startXlsx, buildXlsx([{ name: "Kayıtlar", columns: ["Ad Soyad", "Telefon"], rows: [{ "Ad Soyad": "Örnek Kişi", Telefon: "0532 000 00 09" }] }], { title: "Kayıtlar" }));
const options = { dataDir: path.join(root, "data"), backupDir: path.join(root, "backups"), logLevel: "warn", scheduleBackups: false, now: { time: NOW_ISO, fixed: true }, env: { HUKUK_ADMIN_PASSWORD: PASS, HUKUK_DATASET_AUTOSYNC: "0" }, license: { enforce: false, machineId: "0123456789abcdef0123456789abcdef" }, startLicenseTimers: false };
let app = null;
let port = 0;
let restarts = 0;
let kendiliginden = true; // false: program kendiliğinden yeniden başlayamıyor (istendi = false)
let kapi = null; // yeniden başlatmayı tutan kapı (bekleme ekranını görmek için)
// Sunucu saati sabit ama HER açılışta 1 dk ileri (ders 14): sabit saatte art arda iki Yenile aynı çöp klasörü adını (an damgası) üretir ve ikincisi takasta durur — gerçek kurulumda
// saat akar (bulgu raporda: 'Devir Dosyası Kullanımda' yanlış neden). Tarayıcının saati NOW_ISO'da sabit; 'bugün' değişmez.
async function open() {
  app = createApp({ ...options, now: { time: new Date(Date.parse(NOW_ISO) + restarts * 60_000).toISOString(), fixed: true } });
  if (kendiliginden)
    app.onRestartRequest(async () => {
      if (kapi) await kapi.promise;
      await app.close();
      restarts += 1;
      await open();
    });
  ({ port } = await app.listen(port, "127.0.0.1"));
}
async function elleYenidenBaslat(whileClosed = null) {
  await app.close();
  if (whileClosed) await whileClosed();
  restarts += 1;
  await open();
}
const ertele = () => {
  let resolve;
  const promise = new Promise(done => (resolve = done));
  return { promise, resolve };
};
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
// Ekranda görünen her cümle: iç kod / İngilizce / 'undefined' / boş alan YOK.
const KOD = /yenile:|devir:|bakim-kapisi|\bmaintenance\b|undefined|\bnull\b|NaN|\[object|\b(?:Error|error|failed|not found|Internal)\b/;
const temiz = value => Boolean(String(value || "").trim()) && !KOD.test(String(value));
const CUMLELER = [];
const alintila = (yer, value) => {
  CUMLELER.push({ yer, metin: value });
  console.log(`CUMLE ${JSON.stringify({ tz: TZ, yer, metin: value })}`);
};
const login = async (page, user, pass) => {
  await page.goto(`${BASE}/`);
  await page.fill("#hof-auth input[name=username]", user);
  await page.fill("#hof-auth input[name=password]", pass);
  await Promise.all([page.waitForEvent("load"), page.click('#hof-auth button[type="submit"]')]);
  await page.waitForSelector("#hof-sidecard", { timeout: 60000 });
};
const veriYukle = async target => {
  await target.waitForSelector("#hof-start .hof-drop");
  await (await target.$("#hof-start .hof-drop input[type=file]")).setInputFiles(startXlsx);
  await target.waitForSelector(`${MODAL} .hof-mapping`, { timeout: 30000 });
  await Promise.all([target.waitForEvent("load", { timeout: 30000 }), target.click(`${MODAL} [data-mode="replace"]`)]);
  await target.waitForSelector("#hof-sidecard", { timeout: 60000 });
};
const fresh = async (target, url) => {
  await target.goto("about:blank");
  await target.goto(url);
};
const live = () => app.config.dbPath;
const acilis = () => acilislar(live()).cari.filter(row => row.cari === "Düzeltilecek Cari").map(row => row.tutar);
const errors = [];
const context = await newContext();
const page = await context.newPage();
page.setDefaultTimeout(30000);
page.on("pageerror", error => errors.push(`pageerror ${error.message}`));
const shot = (name, target = page) => target.screenshot({ path: path.join(OUT, `${name}.png`), fullPage: false });
// Bir sayfa açılışının API istekleri (İş 9: istek sayısı; açılışta Yenile ucuna istek yok).
async function istekleriSay(target, run) {
  const list = [];
  const onRequest = request => {
    const url = new URL(request.url());
    if (url.pathname.startsWith("/api/")) list.push(`${request.method()} ${url.pathname}`);
  };
  target.on("request", onRequest);
  const started = Date.now();
  try {
    await run();
  } finally {
    target.off("request", onRequest);
  }
  return { list, sureMs: Date.now() - started };
}
const papi = target => ({
  post: (url, body = {}) => target.evaluate(([url, body]) => HOF.api(url, { method: "POST", body }).then(data => ({ status: 200, data }), error => ({ status: error.status || -1, message: error.message, code: error.data?.code || "" })), [url, body]),
  put: (url, body = {}) => target.evaluate(([url, body]) => HOF.api(url, { method: "PUT", body }).then(data => ({ status: 200, data }), error => ({ status: error.status || -1, message: error.message })), [url, body]),
});
// Yıl Sonu Devri'nde Devri Yenile penceresi → oturum açık (klavye).
async function yenileAc(gerekce) {
  await page.click(`#adm-devir [data-devir-yenile="${YIL}"]`);
  await page.waitForSelector(`${TOP} [data-devir-yenile-form]`);
  await typeHuman(page, `${TOP} textarea[name=gerekce]`, gerekce);
  await page.keyboard.press("Shift+Tab");
  await page.keyboard.press("Space");
  await page.click(`${TOP} [data-devir-yenile-onay]`);
  await page.waitForSelector('#adm-devir [data-devir-yenile-durum="oturum"]', { timeout: 120000 });
}
// Oturum sayfasında mahsup geri → borç → mahsup yeniden; Bitir (şeritten).
async function oturumdaDuzeltVeBitir(ids, tutar, { kartla = false } = {}) {
  await Promise.all([page.waitForURL(/yenile=yenile-/), page.click("#adm-devir [data-devir-yenile-git]")]);
  await page.waitForSelector("#hof-archive-bar[data-renew-bar]");
  const p = papi(page);
  const rev = await p.post(`/api/workspace/tax/vat-offset/${ids.mahsup}/reverse`);
  ok(rev.status === 200, `oturumda Aralık mahsubu geri alındı (${rev.status} ${rev.message || ""})`);
  if (kartla) {
    await page.evaluate(id => HOF.accounts.open(id), ids.c2);
    await page.waitForSelector(`[data-edit-entry="${ids.debt}"]`);
    await page.click(`[data-edit-entry="${ids.debt}"]`);
    await page.waitForSelector(`${TOP} input[name=amount]`);
    await page.click(`${TOP} input[name=amount]`, { clickCount: 3 });
    await page.keyboard.type(String(tutar), { delay: 80 });
    await page.keyboard.press("Enter");
    await page.waitForFunction(() => !document.querySelector(".hof-modal-backdrop.is-visible input[name=amount]"));
    for (let i = 0; i < 4 && (await page.$(MODAL)); i += 1) {
      await page.keyboard.press("Escape");
      await page.waitForTimeout(250);
    }
  } else {
    const put = await p.put(`/api/workspace/accounts/${ids.c2}/entries/${ids.debt}`, { kind: "debt", amount: String(tutar), date: "2026-12-10", note: "Aralık hizmeti" });
    ok(put.status === 200, `oturumda borç ${tutar} (${put.status} ${put.message || ""})`);
  }
  const redo = await p.post("/api/workspace/tax/vat-offset", { month: "2026-12" });
  ok(redo.status === 200, `oturumda Aralık mahsubu yeniden (${redo.status} ${redo.message || ""})`);
  ids.mahsup = redo.data?.offset?.id || ids.mahsup;
  await page.click("#hof-archive-bar [data-renew-finish]");
  await page.waitForSelector(`${TOP} [data-answer="yes"]`);
  await Promise.all([page.waitForURL(/admin\.html/), page.click(`${TOP} [data-answer="yes"]`)]);
}
// Çalışma yılında cari kartı: Düzeltilecek Cari'nin borç toplamı EKRANDA.
async function karttaAcilis(target, ids) {
  await fresh(target, `${BASE}/`);
  await target.waitForSelector("#hof-sidecard", { timeout: 60000 });
  await target.evaluate(id => HOF.accounts.open(id), ids.c2);
  await target.waitForSelector(`${TOP} .hof-plans-entries tfoot .hof-cash-out`);
  const value = await text(target, `${TOP} .hof-plans-entries tfoot .hof-cash-out`);
  for (let i = 0; i < 4 && (await target.$(MODAL)); i += 1) {
    await target.keyboard.press("Escape");
    await target.waitForTimeout(250);
  }
  return value;
}
const isaretOf = target => target.evaluate(() => localStorage.getItem("hof-devir-001-yenile"));
const KAPALI_BEKLEME = `${YIL} yılının devri düzeltmelerle yeniden hazırlandı; düzeltilmiş açılışlar program yeniden başlayınca devreye girer. Program bu kurulumda kendiliğinden yeniden başlayamıyor: programı kapatıp yeniden açın. Yeniden açılana kadar bu şirkete kayıt girilemez.`;
const ACIK_BEKLEME = `${YIL} yılının devri düzeltmelerle yeniden hazırlandı; düzeltilmiş açılışlar program yeniden başlayınca devreye girer. Program şimdi kendiliğinden yeniden başlatılıyor; hazır olunca bu ekran kendiliğinden yenilenir.`;

try {
  await login(page, "admin", PASS);
  await veriYukle(page);
  const api = apiOf(page);

  // ---------- Veri: 001'de Aralık borcu 700, KDV'li fatura, Aralık mahsubu, Ocak tahsilatı (programın API'si) → 001 devri (yeniden başlar) ----------
  const ids = await yenileVerisi(api, R);
  await takas(api);
  for (let i = 0; restarts < 1 && i < 600; i += 1) await new Promise(resolve => setTimeout(resolve, 100));
  ok(restarts === 1, `001 devri: program yeniden başladı (${restarts})`);
  await must("yeniden açıldı", api.get("/api/companies"));
  ok(JSON.stringify(acilis()) === "[700]", `devirden sonra açılış 700 (${JSON.stringify(acilis())})`);
  const userRes = await must("muhasebe kullanıcısı", api.post("/api/admin/users", { username: "muhasebe1", name: "Muhasebe Bir", role: "muhasebe", password: PASS_M, mustChangePassword: false }));
  const userId = userRes.user?.id || userRes.id;
  await must("muhasebeye 001", api.put(`/api/companies/access/${userId}`, { companies: [R] }));

  // ---------- Yıl Sonu Devri (001): 'hazir' → düğme AÇIK; açılışta Yenile ucuna istek YOK ----------
  const acilis1 = await istekleriSay(page, async () => {
    await fresh(page, `${BASE}/admin.html#devir`);
    await page.waitForSelector(`#adm-devir [data-devir-yenile="${YIL}"]`);
    await page.waitForTimeout(1200);
  });
  const yenileIstegi = acilis1.list.filter(item => item.includes("/api/admin/devir/yenile")).length;
  console.log(`ISTEK-SAYISI ${JSON.stringify({ tz: TZ, yer: "yil-sonu-devri-001-hazir", toplam: acilis1.list.length, yenile: yenileIstegi, devir: acilis1.list.filter(item => item.includes("/api/admin/devir") || item.includes("/api/admin/maintenance")), sureMs: acilis1.sureMs })}`);
  ok(yenileIstegi === 0, `açılışta Devri Yenile ucuna istek yok (${yenileIstegi}; ${acilis1.list.filter(item => item.includes("/devir")).join(", ")})`);
  const durum1 = (await must("arşivler", api.get("/api/admin/devir/archives"))).archives.find(item => item.companyId === R && String(item.year) === YIL);
  ok(durum1?.yenile?.mumkun === true && durum1.yenile.durum === "hazir", `sunucu: 001 hazır (${JSON.stringify(durum1?.yenile)})`);
  ok(!(await page.$eval(`#adm-devir [data-devir-yenile="${YIL}"]`, node => node.disabled)), "001: Devri Yenile AÇIK (şirket koduna bakılmaz)");
  ok(!(await page.$("#adm-devir [data-devir-yenile-neden]")), "001 hazır: neden yazısı yok");
  ok(sameStyle(await style(page, `#adm-devir [data-devir-yenile="${YIL}"]`), await style(page, `#adm-devir [data-devir-dogrula="${YIL}"]`)), "ders 57: Devri Yenile komşusu Doğrula ile aynı");
  await shot("01-001-hazir");

  // ---------- (A) oturum açık → Yıl Sonu Devri yeniden açılınca düğme pasif + neden + Oturuma Dön ----------
  await yenileAc("Aralık borcu 900 olmalı");
  await shot("02-oturum-acik");
  const acilis2 = await istekleriSay(page, async () => {
    await fresh(page, `${BASE}/admin.html#devir`);
    await page.waitForSelector('#adm-devir [data-devir-yenile-durum="oturum"]');
    await page.click("#adm-devir [data-devir-durum-don]");
    await page.waitForSelector("#adm-devir [data-devir-yenile-neden]");
  });
  ok(acilis2.list.filter(item => item.includes("/api/admin/devir/yenile") && item.startsWith("POST")).length === 0, "oturum açıkken açılışta da POST yenile yok");
  const durum2 = (await must("arşivler", api.get("/api/admin/devir/archives"))).archives.find(item => item.companyId === R && String(item.year) === YIL);
  ok(durum2?.yenile?.durum === "suruyor" && Boolean(durum2.yenile.is), `sunucu: suruyor + is (${JSON.stringify({ durum: durum2?.yenile?.durum, is: durum2?.yenile?.is })})`);
  ok(await page.$eval(`#adm-devir [data-devir-yenile="${YIL}"]`, node => node.disabled), "oturum açık: Devri Yenile PASİF");
  const neden2 = await text(page, "#adm-devir [data-devir-yenile-neden]");
  alintila("oturum-acik-neden", neden2);
  ok(neden2 === `Devri Yenile: ${String(durum2.yenile.neden.baslik).replace(/[.!]+$/, "")}.` && temiz(neden2), `neden cümlesi sunucunun başlığıyla: ${neden2}`);
  const kart2 = await text(page, "#adm-devir [data-devir-yenile-neden-kutu] [data-devir-neden]");
  alintila("oturum-acik-kart", kart2);
  ok(kart2.includes("Ne Oldu") && kart2.includes("Ne Yapmalı") && kart2.includes("Nereye") && temiz(kart2), `dört alanlı neden: ${kart2.slice(0, 160)}`);
  ok((await page.$eval("#adm-devir [data-devir-yenile-izle]", node => node.dataset.devirYenileIzle)) === durum2.yenile.is, "Oturuma Dön bu işe döner");
  ok((await page.$$("#adm-devir [data-devir-yenile-izle]")).length === 1, "tek dönüş düğmesi (bakım satırındaki 'Oturumu Göster' yinelenmez)");
  ok(sameStyle(await style(page, "#adm-devir [data-devir-yenile-izle]"), await style(page, `#adm-devir [data-devir-rapor="${YIL}"]`)), "ders 57: Oturuma Dön komşu düğmelerle aynı");
  await shot("03-oturum-acik-pasif");
  await page.click("#adm-devir [data-devir-yenile-izle]");
  await page.waitForSelector('#adm-devir [data-devir-yenile-durum="oturum"]');
  ok(true, "Oturuma Dön → oturum ekranı");

  // ---------- (A) oturum: borç 700 → 900 (kartla, klavye) → Bitir; yeniden başlatma KAPIDA tutulur ----------
  kapi = ertele();
  await oturumdaDuzeltVeBitir(ids, 900, { kartla: true });
  await page.waitForSelector('#adm-devir [data-devir-yenile-durum="yeniden-baslatma"]', { timeout: 180000 });
  const bekle1 = await text(page, "#adm-devir [data-devir-yenile-bekleme]");
  alintila("bitir-001-istendi", bekle1);
  ok(bekle1 === ACIK_BEKLEME, `istendi = true bekleme cümlesi: ${bekle1}`);
  ok(!(await text(page, "#adm-devir")).includes("Devir Yenilendi"), "bekleme anında başarı cümlesi YOK");
  ok(JSON.stringify(acilis()) === "[700]", `yeniden başlatmadan önce canlının açılışı 700 (${JSON.stringify(acilis())})`);
  const uyari1 = await text(page, '#adm-devir [data-devir-yenile-durum="yeniden-baslatma"] [data-devir-neden]');
  alintila("bitir-001-uyari", uyari1);
  ok(uyari1.startsWith("Program Yeniden Başlatılacak") && uyari1.includes("birkaç saniye içinde kendiliğinden") && temiz(uyari1), `uyarı (istendi'ye göre): ${uyari1.slice(0, 160)}`);
  ok(Boolean(await isaretOf(page)), "açılış işareti bu tarayıcıda yazıldı");
  await shot("04-bekleme-istendi");
  // 001'e yazma yeniden başlatmaya kadar 503 (dört alan, Türkçe); hiçbir kayıt yazılmaz.
  const other = await context.newPage();
  other.setDefaultTimeout(30000);
  other.on("pageerror", error => errors.push(`other ${error.message}`));
  await other.goto(`${BASE}/`);
  await other.waitForSelector("#hof-sidecard", { timeout: 60000 });
  const cariSayisi = () => acilislar(live()).cari.length;
  const once503 = cariSayisi();
  const yazma = await papi(other).post("/api/workspace/accounts", { name: "Bekleme Sırasında Cari", type: "customer" });
  ok(yazma.status === 503, `bekleme sırasında 001'e yazma 503 (${yazma.status})`);
  alintila("bekleme-503-ileti", yazma.message);
  ok(temiz(yazma.message) && /yeniden başla/i.test(yazma.message), `503 iletisi Türkçe ve ne yapmalı: ${yazma.message}`);
  await other.waitForSelector(`${TOP} [data-devir-bakim]`);
  const bakimBaslik = await text(other, `${TOP} .hof-modal-title, ${TOP} h2`);
  const bakimGovde = await text(other, `${TOP} [data-devir-bakim]`);
  alintila("bekleme-503-pencere", `${bakimBaslik} | ${bakimGovde}`);
  ok(bakimBaslik.includes("Program Yeniden Başlatılmayı Bekliyor") && bakimGovde.includes("Ne Yapmalı") && temiz(bakimGovde), `bakım penceresi: ${bakimBaslik} | ${bakimGovde.slice(0, 140)}`);
  ok(cariSayisi() === once503 && Number(read(live(), "SELECT COUNT(*) AS n FROM accounts WHERE name = 'Bekleme Sırasında Cari'")[0].n) === 0, "503: kayıt yazılmadı (veri tabanı)");
  await shot("05-bekleme-503", other);
  await other.close();
  // Kapı açılır: program yeniden başlar; aynı ekran kendiliğinden sonuca geçer.
  kapi.resolve();
  kapi = null;
  await page.waitForSelector('#adm-devir [data-devir-yenile-durum="done"]', { timeout: 180000 });
  const sonuc1 = await text(page, '#adm-devir [data-devir-yenile-durum="done"] .hof-devir-iyi');
  alintila("yenilendi-001", sonuc1);
  ok(sonuc1.includes("Düzeltilmiş açılışlar program açılırken devreye girdi.") && temiz(sonuc1), `sonuç: ${sonuc1}`);
  // Sonuç kartının KENDİ metni (altındaki kalıcı Devir Raporu hariç — raporun uyarıları raporun içeriğidir).
  const kartKendi = await page.$eval('#adm-devir [data-devir-yenile-durum="done"]', node => {
    const copy = node.cloneNode(true);
    copy.querySelector("[data-devir-kalici-rapor-yeri]")?.remove();
    return copy.textContent.replace(/\s+/g, " ").trim();
  });
  ok(!kartKendi.includes("Program Yeniden Başlatılacak"), `yeniden başlatmadan sonra sonuç kartında 'yeniden başlatılacak' uyarısı yok (${kartKendi.slice(0, 200)})`);
  const raporUyari = await page.$$eval("#adm-devir [data-devir-kalici-rapor] [data-devir-neden] h4", list => list.map(node => node.textContent.trim()));
  console.log(`RAPOR-UYARILARI ${JSON.stringify({ tz: TZ, raporUyari })}`);
  await page.waitForSelector("#adm-devir [data-devir-kalici-rapor] [data-devir-rapor] tbody tr");
  const rapor = await must("yenilenmiş rapor", api.get(`/api/admin/devir/rapor?company=${R}&year=${YIL}`));
  ok((await page.$$eval("#adm-devir [data-devir-kalici-rapor] [data-devir-rapor] tbody tr", rows => rows.length)) === rapor.rapor.rows.length && (await page.$eval("#adm-devir [data-devir-kalici-rapor] [data-devir-yedek-adi]", el => el.getAttribute("title"))) === rapor.yedek, `yenilenmiş Devir Raporu ekranda (yedek ${rapor.yedek})`);
  ok((await text(page, "#adm-devir [data-devir-onceki-rapor]")).startsWith("1 rapor"), "önceki rapor saklı (1)");
  ok(!(await isaretOf(page)), "sonuç görüldü: açılış işareti silindi");
  ok(restarts === 2, `program bir kez daha yeniden başladı (${restarts})`);
  await shot("06-yenilendi-001");
  ok(JSON.stringify(acilis()) === "[900]", `veri tabanı: yeni yılın açılışı 900 (${JSON.stringify(acilis())})`);
  const ekran900 = await karttaAcilis(page, ids);
  ok(ekran900.includes("900,00"), `EKRAN: cari kartında açılış 900 (${ekran900})`);
  await shot("07-kart-900");

  // ---------- (B) program kendiliğinden yeniden başlayamıyor (istendi = false): 900 → 1.100 ----------
  kendiliginden = false;
  app.onRestartRequest(null);
  await fresh(page, `${BASE}/admin.html#devir`);
  await page.waitForSelector(`#adm-devir [data-devir-yenile="${YIL}"]:not([disabled])`);
  await yenileAc("İkinci düzeltme");
  await oturumdaDuzeltVeBitir(ids, 1100);
  await page.waitForSelector('#adm-devir [data-devir-yenile-durum="yeniden-baslatma"]', { timeout: 180000 });
  const bekle2 = await text(page, "#adm-devir [data-devir-yenile-bekleme]");
  alintila("bitir-001-istenmedi", bekle2);
  ok(bekle2 === KAPALI_BEKLEME, `istendi = false bekleme cümlesi: ${bekle2}`);
  ok(!(await page.$('#adm-devir [data-devir-yenile-durum="yeniden-baslatma"] [aria-busy="true"]')), "istendi = false: 'yeniden başlatılıyor' satırı yok");
  const uyari2 = await text(page, '#adm-devir [data-devir-yenile-durum="yeniden-baslatma"] [data-devir-neden]');
  alintila("bitir-001-istenmedi-uyari", uyari2);
  ok(uyari2.includes("Programı kapatıp yeniden açın") && temiz(uyari2), `uyarı: ${uyari2.slice(0, 160)}`);
  await shot("08-bekleme-istenmedi");
  await page.click("#adm-devir [data-devir-durum-don]").catch(() => {});
  await fresh(page, `${BASE}/admin.html#devir`);
  // Süren işe bağlanılır (sekmede saklı iş): bekleme ekranı yeniden; Duruma Dön → düğme pasif + 'Program Yeniden Başlatılınca Uygulanacak'.
  await page.waitForSelector('#adm-devir [data-devir-yenile-durum="yeniden-baslatma"]', { timeout: 60000 });
  await page.click("#adm-devir [data-devir-durum-don]").catch(() => {});
  await page.waitForSelector(`#adm-devir [data-devir-yenile="${YIL}"]`);
  ok(await page.$eval(`#adm-devir [data-devir-yenile="${YIL}"]`, node => node.disabled), "yeniden başlatma bekliyor: Devri Yenile PASİF");
  const neden3 = await text(page, "#adm-devir [data-devir-yenile-neden]");
  alintila("yeniden-baslatma-bekliyor-neden", neden3);
  ok(neden3 === "Devri Yenile: Program Yeniden Başlatılınca Uygulanacak.", `neden: ${neden3}`);
  const kart3 = await text(page, "#adm-devir [data-devir-yenile-neden-kutu] [data-devir-neden]");
  alintila("yeniden-baslatma-bekliyor-kart", kart3);
  ok(kart3.includes("Neden Önemli") && kart3.includes("Programı yeniden başlatın") && temiz(kart3), `kart: ${kart3.slice(0, 160)}`);
  ok(!(await page.$("#adm-devir [data-devir-yenile-izle]")), "yeniden başlatma bekliyor: oturuma dönüş / Oturumu Göster yok (oturum kapandı)");
  const bakimSatiri = await text(page, "#adm-devir [data-devir-bakim-satiri]");
  alintila("yeniden-baslatma-bekliyor-bakim-satiri", bakimSatiri);
  ok(bakimSatiri.startsWith("Devir yenilemesi hazırlandı; program yeniden başlatılmayı bekliyor") && temiz(bakimSatiri), `bakım satırı: ${bakimSatiri}`);
  await shot("09-bekliyor-pasif");
  ok(JSON.stringify(acilis()) === "[900]", `elle yeniden başlatmadan önce açılış 900 (${JSON.stringify(acilis())})`);
  await elleYenidenBaslat();
  app.onRestartRequest(null);
  // Ana sayfa: işaret var → BİR arşiv durumu isteği, 'yenilendi' bildirimi; işaret silinir.
  const ana1 = await istekleriSay(page, async () => {
    await fresh(page, `${BASE}/`);
    await page.waitForSelector("#hof-sidecard", { timeout: 60000 });
    await page.waitForFunction(() => [...document.querySelectorAll(".hof-toast")].some(node => /yenilendi/.test(node.textContent)), null, { timeout: 30000 });
  });
  const toast = await page.$$eval(".hof-toast", list => list.map(node => node.textContent.replace(/\s+/g, " ").trim()).find(value => /yenilendi/.test(value)) || "");
  alintila("acilis-bildirimi-tamam", toast);
  ok(toast.includes(`${YIL} yılının devri yenilendi; düzeltilmiş açılışlar program açılırken devreye girdi.`) && temiz(toast), `açılış bildirimi: ${toast}`);
  const arsivIstegi1 = ana1.list.filter(item => item === "GET /api/admin/devir/archives").length;
  console.log(`ISTEK-SAYISI ${JSON.stringify({ tz: TZ, yer: "ana-sayfa-isaretli", toplam: ana1.list.length, arsiv: arsivIstegi1, sureMs: ana1.sureMs })}`);
  ok(arsivIstegi1 === 1, `işaretli açılışta tek arşiv durumu isteği — şirket seçicinin isteği paylaşılır (${arsivIstegi1})`);
  ok(!(await isaretOf(page)), "bildirim bir kez: işaret silindi");
  await shot("10-acilis-bildirimi");
  const ana2 = await istekleriSay(page, async () => {
    await fresh(page, `${BASE}/`);
    await page.waitForSelector("#hof-sidecard", { timeout: 60000 });
    await page.waitForTimeout(1500);
  });
  const arsivIstegi2 = ana2.list.filter(item => item.startsWith("GET /api/admin/devir/archives")).length;
  console.log(`ISTEK-SAYISI ${JSON.stringify({ tz: TZ, yer: "ana-sayfa-isaretsiz", toplam: ana2.list.length, arsiv: arsivIstegi2, sureMs: ana2.sureMs })}`);
  // Toplam istek sayısı ölçüm süresine bağlı (ikinci ölçüm 1,5 sn daha bekler; arka plan yoklamaları) — karşılaştırılan yalnız arşiv durumu isteği.
  ok(arsivIstegi2 === arsivIstegi1, `işaret ek istek açmaz: işaretsiz açılışta da arşiv isteği ${arsivIstegi2} (şirket seçicinin) = işaretli ${arsivIstegi1}`);
  ok(JSON.stringify(acilis()) === "[1100]", `veri tabanı: açılış 1.100 (${JSON.stringify(acilis())})`);
  const ekran1100 = await karttaAcilis(page, ids);
  ok(ekran1100.includes("1.100,00"), `EKRAN: cari kartında açılış 1.100 (${ekran1100})`);

  // ---------- (C) hazırlık açılışta uygulanamaz: 1.100 → 1.300 denenir, 1.100 KALIR ----------
  await fresh(page, `${BASE}/admin.html#devir`);
  // (B)'nin işi sekmede saklı: yeniden başlatmadan sonra iş bellekte yok → sonuç arşiv durumundan ('yenilendi').
  await page.waitForSelector('#adm-devir [data-devir-yenile-durum="done"]', { timeout: 60000 });
  ok((await text(page, '#adm-devir [data-devir-yenile-durum="done"] .hof-devir-iyi')).includes("program açılırken devreye girdi"), "(B) sayfa yeniden açılınca sonuç arşiv durumundan: yenilendi");
  await page.click("#adm-devir [data-devir-durum-don]");
  await page.waitForSelector(`#adm-devir [data-devir-yenile="${YIL}"]:not([disabled])`);
  ok(!(await page.$("#adm-devir [data-devir-son-yenile]")), "başarılı yenilemede ek kart yok");
  await yenileAc("Üçüncü düzeltme");
  await oturumdaDuzeltVeBitir(ids, 1300);
  await page.waitForSelector('#adm-devir [data-devir-yenile-durum="yeniden-baslatma"]', { timeout: 180000 });
  ok(Boolean(await isaretOf(page)), "(C) açılış işareti yazıldı");
  const marker = path.join(app.companies.dirsOf(app.companies.get(R)).dataDir, "geri-yukleme.json");
  await elleYenidenBaslat(async () => {
    // Ön koşul betikle (ders 20): hazırlanan yeni yıl dosyası okunamaz hâle getirilir.
    const { source } = JSON.parse(readFileSync(marker, "utf8"));
    writeFileSync(source, "bozuk");
  });
  app.onRestartRequest(null);
  ok(app.stagedRestore?.ok === false, `hazırlık açılışta uygulanamadı (${app.stagedRestore?.ok})`);
  await fresh(page, `${BASE}/`);
  await page.waitForSelector("#hof-sidecard", { timeout: 60000 });
  await page.waitForSelector(`${TOP} [data-devir-acilis-bildirimi="uygulanamadi"]`, { timeout: 30000 });
  const hataBaslik = await text(page, `${TOP} .hof-modal-title, ${TOP} h2`);
  const hataGovde = await text(page, `${TOP} [data-devir-acilis-bildirimi]`);
  alintila("acilis-bildirimi-uygulanamadi", `${hataBaslik} | ${hataGovde}`);
  ok(hataBaslik.includes("Devri Yenileme Program Açılırken Uygulanamadı") && hataGovde.includes("Ne Oldu") && hataGovde.includes("Ne Yapmalı") && hataGovde.includes("Nereye") && temiz(hataGovde), `açılışta uygulanamadı penceresi: ${hataBaslik} | ${hataGovde.slice(0, 200)}`);
  ok(!(await isaretOf(page)), "(C) bildirim bir kez: işaret silindi");
  await shot("11-acilis-uygulanamadi");
  await page.keyboard.press("Escape");
  ok(JSON.stringify(acilis()) === "[1100]", `veri tabanı: açılış 1.100 KALDI (1.300 değil) (${JSON.stringify(acilis())})`);
  await fresh(page, `${BASE}/admin.html#devir`);
  await page.waitForSelector('#adm-devir [data-devir-yenile-durum="uygulanamadi"]', { timeout: 60000 });
  const sonuc3 = await text(page, '#adm-devir [data-devir-yenile-durum="uygulanamadi"]');
  alintila("sonuc-uygulanamadi", sonuc3);
  ok(sonuc3.startsWith("Devri Yenileme Uygulanamadı") && sonuc3.includes("Ne Oldu") && sonuc3.includes("Neden Duruyor") && temiz(sonuc3), `Yıl Sonu Devri sonucu: ${sonuc3.slice(0, 200)}`);
  await shot("12-sonuc-uygulanamadi");
  await page.click("#adm-devir [data-devir-durum-don]");
  await page.waitForSelector('#adm-devir [data-devir-son-yenile="uygulanamadi"]');
  const kalici = await text(page, '#adm-devir [data-devir-son-yenile="uygulanamadi"]');
  alintila("durum-son-yenile-karti", kalici);
  ok(kalici.startsWith("Son Devri Yenileme Uygulanamadı") && kalici.includes("yenilemeden önceki hâlinde") && temiz(kalici), `kalıcı kart: ${kalici.slice(0, 200)}`);
  ok(!(await page.$eval(`#adm-devir [data-devir-yenile="${YIL}"]`, node => node.disabled)), "uygulanamadıktan sonra Devri Yenile yeniden açık");
  await shot("13-durum-kalici-kart");
  const ekran1100b = await karttaAcilis(page, ids);
  ok(ekran1100b.includes("1.100,00") && !ekran1100b.includes("1.300"), `EKRAN: cari kartında açılış 1.100 kaldı (${ekran1100b})`);

  // ---------- Yetkisiz kullanıcı ----------
  const ctxM = await newContext();
  const pageM = await ctxM.newPage();
  pageM.setDefaultTimeout(30000);
  await login(pageM, "muhasebe1", PASS_M);
  await pageM.evaluate(() => localStorage.setItem("hof-devir-001-yenile", JSON.stringify({ calisma: "deneme", yil: "2026", an: new Date().toISOString() })));
  const anaM = await istekleriSay(pageM, async () => {
    await fresh(pageM, `${BASE}/`);
    await pageM.waitForSelector("#hof-sidecard", { timeout: 60000 });
    await pageM.waitForTimeout(1500);
  });
  // Yönetici olmayan kullanıcıda şirket seçici salt okunur arsiv-bilgi ucunu ister (D5 TUR 2; işaretten bağımsız) — yönetici arşiv durumu ucu (archives) İSTENMEZ.
  ok(anaM.list.filter(item => item.includes("/api/admin/devir/archives")).length === 0, `yetkisiz: işaret olsa da yönetici arşiv durumu isteği yok (${anaM.list.filter(item => item.includes("/devir")).join(", ")})`);
  ok((await apiOf(pageM).get("/api/admin/devir/archives")).status === 403, "yetkisiz: arşiv durumu 403");
  await fresh(pageM, `${BASE}/admin.html#devir`);
  await pageM.waitForTimeout(2500);
  const sekmeM = await pageM.$('.adm-tabs [data-tab="devir"]');
  ok((!sekmeM || !(await sekmeM.isVisible())) && !(await pageM.$("#adm-devir [data-devir-yenile]")), "yetkisiz: Yıl Sonu Devri ve Devri Yenile yok");
  await ctxM.close();

  ok(CUMLELER.every(item => temiz(item.metin)), `ekrandaki ${CUMLELER.length} cümlede iç kod / İngilizce / boş yok`);
  ok(errors.length === 0, `sayfa hatası yok (${errors.join(" | ").slice(0, 300)})`);
} catch (error) {
  failed += 1;
  console.log(`  ✗ beklenmeyen: ${error.stack || error.message}`);
  await shot("hata").catch(() => {});
} finally {
  if (kapi) kapi.resolve();
  await browser.close();
  await app.close().catch(() => {});
  fs.rmSync(root, { recursive: true, force: true });
}
console.log(`\nsenaryo-d5t3-001: ${passed} denetim geçti, ${failed} başarısız`);
process.exit(failed ? 1 : 0);

