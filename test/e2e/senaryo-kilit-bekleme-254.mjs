// 2.5.4 DEVİR (iş emri 3.7; kabul hücreleri 18–24) — Dönem Kilidi beklemesi EKRANDAN: Yönetim › Sistem kartı ve devir düzeltme oturumunun penceresi.
// Büyük dosyada kilit bir dakikayı bulur: bekleme yazısı ezilmez, ikinci istek gitmez, yanıtı gelmeyen istek "olmadı" sayılmaz (sonuç kilidin kendisinden okunur), ret yazılan günü silmez.
// Yanıtlar ZORLA geciktirilir / koparılır (ders 20); beklenen gün her adımda veri tabanından okunur (ders 3). Saat sahte ve sabit (ders 13).
// DERS 59 — HANGİ YANLIŞ KOD BU TESTİ GEÇERDİ?
//   - Yazıyı sekme dönüşünde / yoklamada ezen kod: istek sürerken sekme değişir, dondurma yoklaması 4 sn beklenir (18, 19). Kopmayı 'olmadı' ya da 'oldu' sayan kod: yazılmış / 4 sn sonra
//     yazılan / hiç yazılmayan / okunamayan dört hâl ayrı sonuç verir (21). 30 sn sınırını bırakan kod: yanıt 33 sn sonra (22). Durumu pencerede tutan kod: pencere kapatılıp açılır (24).
// Çalıştırma: LANG=tr_TR.UTF-8 node test/e2e/senaryo-kilit-bekleme-254.mjs   (EKRAN_DIR=<klasör> ekran görüntüleri; DEPO=<eski kod kopyası> eski kodla)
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
const { YIL, read, yenileBaslat } = await imp("test/fixtures/d4c2-yenile-ortak.mjs");

const OUT = process.env.EKRAN_DIR || path.join(HERE, "artifacts", "senaryo-kilit-bekleme-254");
fs.rmSync(OUT, { recursive: true, force: true });
fs.mkdirSync(OUT, { recursive: true });
const PASS = "Prova-Admin-2026!";
const NOW_ISO = "2027-01-05T10:00:00+03:00";
const root = mkdtempSync(path.join(process.env.TMPDIR || tmpdir(), "destekofis-kilit-bekleme-"));
const app = createApp({ dataDir: path.join(root, "data"), backupDir: path.join(root, "backups"), logLevel: "error", scheduleBackups: false, now: { time: NOW_ISO, fixed: true }, env: { HUKUK_ADMIN_PASSWORD: PASS, HUKUK_DATASET_AUTOSYNC: "0" }, license: { enforce: false } });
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
const liveOf = company => path.join(app.companies.dirsOf(app.companies.get(company)).dataDir, "destekofis.sqlite");
const lockOf = company => read(liveOf(company), "SELECT value FROM settings WHERE key = 'ledger.lockedUntil'")[0]?.value || "";
const ONE = "sirket-001";

// ---------- Kilit isteklerinin denetimi ----------
const PUT_URL = /\/api\/admin\/period-lock/;
const LOCK_URL = /\/api\/workspace\/ledger\/lock/;
const sayac = { put: 0, lock: 0 };
page.on("request", request => {
  if (PUT_URL.test(request.url()) && request.method() === "PUT") sayac.put += 1;
  if (LOCK_URL.test(request.url())) sayac.lock += 1;
});
const kart = () =>
  page.evaluate(() => {
    const q = sel => document.querySelector(sel);
    const gorunur = sel => {
      const node = q(sel);
      return node && !node.hidden ? node.textContent.replace(/\s+/g, " ").trim() : "";
    };
    return {
      durum: gorunur("#adm-period-status"), gun: q("#adm-period-date").value, kapali: [q("#adm-period-save").disabled, q("#adm-period-clear").disabled, q("#adm-period-date").disabled].join(),
      kaldirGizli: q("#adm-period-clear").hidden, ret: gorunur("#adm-period-refused"), belirsiz: gorunur("#adm-period-belirsiz"),
    };
  });
const HEPSI_KAPALI = "true,true,true";
const HEPSI_ACIK = "false,false,false";
const UYGULANIYOR = "Kilit uygulanıyor… Büyük dosyada bir dakikayı bulabilir; bu sırada program geç yanıt verebilir. Pencereyi kapatsanız da işlem sürer.";
const KALDIRILIYOR = UYGULANIYOR.replace("Kilit uygulanıyor", "Kilit kaldırılıyor");
const BELIRSIZ = "Sunucudan yanıt alınamadı; istediğiniz değişiklik uygulanmamış ya da hâlâ sürüyor olabilir. Bir iki dakika sonra sayfayı yenileyip kilit gününü kontrol edin.";
const durumBekle = (metin, timeout = 30000) => page.waitForFunction(value => document.querySelector("#adm-period-status")?.textContent === value, metin, { timeout });
const kilitli = gun => `${gun.split("-").reverse().join(".")} ve öncesi kilitli.`;
const YOK = "Kilitli dönem yok; tüm geçmiş tarihlere hareket girilebilir.";
/** Sunucuda kilidi kurar, kartı temiz okutur. */
const baslangic = async gun => {
  await must("başlangıç kilidi", api.put("/api/admin/period-lock", { lockedUntil: gun }));
  await page.reload({ waitUntil: "load" });
  await page.click('.adm-tabs [data-tab="system"]');
  await durumBekle(gun ? kilitli(gun) : YOK);
  await page.waitForFunction(() => (document.querySelector("#adm-integrity-status")?.textContent || "").startsWith("Mutabakat"));
};
/** Kilitle: tarih alanına yazılır, düğmeye basılır. */
const kilitle = async gun => {
  await page.fill("#adm-period-date", gun);
  await page.click("#adm-period-save");
};
let api;

try {
  await page.goto(`${BASE}/`);
  await page.fill("#hof-auth input[name=username]", "admin");
  await page.fill("#hof-auth input[name=password]", PASS);
  await Promise.all([page.waitForEvent("load"), page.click('#hof-auth button[type="submit"]')]);
  await page.waitForSelector("#hof-start, #hof-sidecard", { timeout: 60000 });
  api = await istemci();
  await must("kasa", api.post("/api/workspace/cash/opening", { amount: "5000", date: "2026-01-01" }));
  await must("gider", api.post("/api/workspace/cash", { kind: "out", amount: "25", date: "2026-10-05", description: "Ekim gideri" }));
  await page.goto(`${BASE}/admin.html#system`);

  // ---------- 18: istek sürerken ----------
  await baslangic("2026-06-30");
  let birak;
  const kapi = new Promise(resolve => (birak = resolve));
  await page.route(PUT_URL, async route => {
    await kapi;
    await route.continue();
  });
  sayac.put = 0;
  await kilitle("2026-08-31");
  await uyu(300);
  let k = await kart();
  ok(k.durum === UYGULANIYOR && k.kapali === HEPSI_KAPALI, `18: istek sürerken yazı ve üç denetim kapalı: ${k.durum.slice(0, 60)}… (${k.kapali})`);
  await shot("01-kilit-uygulaniyor");
  await page.click('.adm-tabs [data-tab="backups"]');
  await uyu(300);
  await page.click('.adm-tabs [data-tab="system"]');
  await page.evaluate(() => document.dispatchEvent(new CustomEvent("hof:rule-diff-changed")));
  await page.keyboard.press("Enter");
  await page.evaluate(() => document.querySelector("#adm-period").requestSubmit());
  await uyu(1500);
  k = await kart();
  ok(k.durum === UYGULANIYOR && k.kapali === HEPSI_KAPALI && sayac.put === 1, `18: sekme dönüşü, kural farkı bildirimi, Enter ve yeniden gönderme yazıyı değiştirmez; ${sayac.put} istek`);
  birak();
  await durumBekle(kilitli("2026-08-31"));
  k = await kart();
  ok(k.kapali === HEPSI_ACIK && k.gun === "2026-08-31" && lockOf(ONE) === "2026-08-31", `18: bitince yeni gün ve denetimler açık (${k.gun}, dosyada ${lockOf(ONE)})`);
  await page.unroute(PUT_URL);

  // ---------- 19: dondurma sürerken Kilidi Kaldır ----------
  const gercek = await must("kilit görünümü", api.get("/api/workspace/ledger/lock"));
  await page.route(LOCK_URL, route => route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ ok: true, data: { ...gercek, freeze: { pending: { no: 7 }, active: true, phase: "yazım", done: 500, run: 7 } } }) }));
  await page.click('.adm-tabs [data-tab="backups"]');
  await page.click('.adm-tabs [data-tab="system"]');
  await page.waitForFunction(() => /donduruluyor/.test(document.querySelector("#adm-period-status")?.textContent || ""));
  let birak2;
  const kapi2 = new Promise(resolve => (birak2 = resolve));
  await page.route(PUT_URL, async route => {
    await kapi2;
    await route.continue();
  });
  await page.click("#adm-period-clear");
  await page.waitForSelector(`${TOP} [data-answer="yes"]`);
  await page.click(`${TOP} [data-answer="yes"]`);
  await uyu(4000);
  k = await kart();
  ok(k.durum === KALDIRILIYOR && k.kapali === HEPSI_KAPALI, `19: dondurma yoklaması 'Kilit kaldırılıyor…' yazısını ezmez: ${k.durum.slice(0, 60)}…`);
  await page.unroute(LOCK_URL);
  birak2();
  await durumBekle(YOK);
  k = await kart();
  ok(k.kaldirGizli && k.gun === "" && lockOf(ONE) === "", "19: kilit kalktı");
  await page.unroute(PUT_URL);

  // ---------- 20: ret ----------
  await baslangic("2026-06-30");
  sayac.lock = 0;
  await kilitle("2027-05-01");
  await page.waitForFunction(() => /Gelecekteki bir dönem kilitlenemez/.test(document.body.textContent));
  await uyu(500);
  k = await kart();
  ok(k.durum === kilitli("2026-06-30") && k.gun === "2027-05-01" && k.kapali === HEPSI_ACIK && sayac.lock === 0 && lockOf(ONE) === "2026-06-30", `20: gelecek tarih reddi: eski gün yazar, yazılan gün korunur (${k.gun}), ek istek ${sayac.lock}`);
  const ret = async (ad, status, body) => {
    await page.route(PUT_URL, route => route.fulfill({ status, contentType: "application/json", body: JSON.stringify({ ok: false, ...body }) }));
    sayac.lock = 0;
    await kilitle("2026-05-31");
    await uyu(1200);
    const okunan = await kart();
    ok(okunan.durum === kilitli("2026-06-30") && okunan.gun === "2026-05-31" && okunan.kapali === HEPSI_ACIK && sayac.lock === 0 && !okunan.belirsiz, `20: ${ad}: eski gün, yazılan gün korunur, ek istek ${sayac.lock}`);
    await page.unroute(PUT_URL);
    return okunan;
  };
  k = await ret("Kural Farkı fişi reddi", 409, { code: "rule-diff-correction-active", error: "Fiş 2026-000001 ters kaydedilmeden bu gün açılamaz." });
  ok(k.ret.includes("Kilit 31.05.2026 gününe alınamadı") && k.ret.includes("ters kaydedilmeden"), `20: neden kartta kalır: ${k.ret}`);
  await shot("02-ret");
  await ret("POS ön adımı (nedenli 503)", 503, { code: "maintenance", error: "POS kalemleri hazır değil.", ileti: { baslik: "POS", neOldu: "POS kalemleri hazır değil" } });

  // ---------- 21: yanıt kopar ----------
  const kopar = async (yaz, sonra) => {
    await baslangic("2026-06-30");
    await page.route(PUT_URL, async route => {
      if (yaz) await route.fetch();
      await sonra(route);
    });
    await kilitle("2026-08-31");
  };
  await kopar(true, route => route.abort("connectionreset"));
  await durumBekle(kilitli("2026-08-31"));
  k = await kart();
  ok(k.kapali === HEPSI_ACIK && !k.belirsiz && k.gun === "2026-08-31", "21: yazılmış, yanıt koptu → yeni gün");
  await page.unroute(PUT_URL);
  await kopar(true, route => route.fulfill({ status: 500, contentType: "application/json", body: JSON.stringify({ ok: false, error: "Sunucu işlemi tamamlayamadı." }) }));
  await durumBekle(kilitli("2026-08-31"));
  ok(!(await kart()).belirsiz, "21: kodsuz 500, yazılmış → yeni gün");
  await page.unroute(PUT_URL);
  await kopar(true, route => route.fulfill({ status: 503, contentType: "application/json", body: JSON.stringify({ ok: false, code: "MAINTENANCE", error: "Güncelleniyor" }) }));
  await durumBekle(kilitli("2026-08-31"));
  ok(!(await kart()).belirsiz, "21: güncelleme kapısının 503'ü, yazılmış → yeni gün");
  await page.unroute(PUT_URL);
  await kopar(false, route => route.abort("connectionreset"));
  await uyu(1000);
  k = await kart();
  ok(k.durum === UYGULANIYOR && k.kapali === HEPSI_KAPALI, "21: belirsizken bekleme yazısı ve kapalı denetimler sürer");
  await uyu(3000);
  await must("4 sn sonra yazılır", api.put("/api/admin/period-lock", { lockedUntil: "2026-08-31" }));
  await durumBekle(kilitli("2026-08-31"));
  ok(!(await kart()).belirsiz, "21: 4 sn sonra yazıldı → yeni gün");
  await page.unroute(PUT_URL);
  sayac.lock = 0;
  await kopar(false, route => route.abort("connectionreset"));
  await page.waitForSelector("#adm-period-belirsiz:not([hidden])", { timeout: 25000 });
  k = await kart();
  ok(k.durum === kilitli("2026-06-30") && k.gun === "2026-06-30" && k.belirsiz === BELIRSIZ && k.kapali === HEPSI_ACIK, `21: hiç yazılmadı → eski gün + kalıcı yazı: ${k.belirsiz.slice(0, 80)}…`);
  await shot("03-belirsiz");
  await page.unroute(PUT_URL);
  await kilitle("2026-07-31");
  await durumBekle(kilitli("2026-07-31"));
  ok(!(await kart()).belirsiz, "21: yeni istekte belirsiz yazısı silinir");
  // Okuma kesintisi düğmeden ÖNCE kurulur: program ilk okumayı istek düşer düşmez yapar (sonucuOku). Tıklamadan sonra kurulan kesinti ilk okumayı kaçırabiliyordu (23.12.2026: 16 / 17).
  await baslangic("2026-06-30");
  await page.route(LOCK_URL, route => route.abort("connectionreset"));
  await page.route(PUT_URL, route => route.abort("connectionreset"));
  await kilitle("2026-08-31");
  await page.waitForFunction(() => /Kilit durumu okunamadı/.test(document.querySelector("#adm-period-status")?.textContent || ""), null, { timeout: 25000 });
  k = await kart();
  ok(k.durum === "Kilit durumu okunamadı; bağlantıyı denetleyip sayfayı yenileyin." && k.gun === "" && k.kapali === HEPSI_KAPALI, `21: okunamadı → eski gün yazılmaz, üç denetim kapalı (${k.kapali})`);
  await shot("04-okunamadi");
  await page.unroute(LOCK_URL);
  await page.unroute(PUT_URL);
  await page.click('.adm-tabs [data-tab="backups"]');
  await page.click('.adm-tabs [data-tab="system"]');
  await durumBekle(kilitli("2026-06-30"));
  k = await kart();
  ok(k.kapali === HEPSI_ACIK && k.gun === "2026-06-30", "21: başarılı okumada kart açılır");

  // ---------- 22: yanıt 33 sn sonra ----------
  await baslangic("2026-06-30");
  await page.route(PUT_URL, async route => {
    await uyu(33000);
    await route.continue();
  });
  await kilitle("2026-08-31");
  await uyu(31500);
  k = await kart();
  ok(k.durum === UYGULANIYOR && k.kapali === HEPSI_KAPALI && !(await page.$(".hof-toast-error")), "22: 31,5. saniyede bekleme sürer, hata yok");
  await durumBekle(kilitli("2026-08-31"));
  ok(lockOf(ONE) === "2026-08-31", "22: 33 sn sonra yeni gün");
  await page.unroute(PUT_URL);

  // ---------- 23: Mutabakat Testi bekletilir ----------
  await baslangic("2026-06-30");
  let birak3;
  const kapi3 = new Promise(resolve => (birak3 = resolve));
  await page.route(/\/api\/workspace\/ledger\/integrity/, async route => {
    await kapi3;
    await route.continue();
  });
  await kilitle("2026-08-31");
  await durumBekle(kilitli("2026-08-31"));
  await uyu(300);
  ok((await kart()).kapali === HEPSI_ACIK, "23: Mutabakat Testi sürerken kilit denetimleri açık");
  await Promise.all([page.waitForResponse(/\/api\/workspace\/ledger\/integrity/), birak3()]);
  await uyu(200);
  await page.unroute(/\/api\/workspace\/ledger\/integrity/);

  // ---------- 24: düzeltme oturumunun penceresi ----------
  const co = (await must("002", api.post("/api/companies", { name: "Kilit Oturumu" }))).company.id;
  const cari = (await must("cari", api.post(at("/api/workspace/accounts", co), { name: "Oturum Cari", type: "customer" }))).id;
  await must("borç", api.post(at(`/api/workspace/accounts/${cari}/entries`, co), { kind: "debt", amount: "1100", date: "2026-12-10", note: "Aralık" }));
  await must("kilit", api.put(at("/api/admin/period-lock", co), { lockedUntil: K }));
  const { job: devir } = await takas(api, { company: co });
  if (devir.state !== "done") throw new Error(`devir: ${JSON.stringify(devir.nedenler).slice(0, 400)}`);
  const job = await yenileBaslat(api, co);
  await page.goto(`${BASE}/?hofCompany=${co}&hofArchive=${YIL}&yenile=${job.id}`);
  await page.waitForSelector("#hof-archive-bar[data-renew-bar] [data-renew-lock]");
  const pencere = async () => {
    await page.click("#hof-archive-bar [data-renew-lock]");
    await page.waitForSelector(`${TOP} [data-renew-lock-form] input[name=kilit]`);
  };
  const oku = () =>
    page.$eval(`${TOP} [data-devir-oturum-kilidi]`, node => ({
      surer: node.querySelector("[data-renew-lock-surer]")?.textContent || "", tarih: node.querySelector("input[name=kilit]")?.disabled, kilitle: node.querySelector("[data-renew-lock-save]")?.disabled,
      kapat: node.querySelector("[data-renew-lock-close]")?.disabled, metin: node.textContent.replace(/\s+/g, " ").trim(), gun: node.querySelector("input[name=kilit]")?.value,
    }));
  const oturumKilidi = async () => (await must("oturum kilidi", api.get(`${at("/api/workspace/ledger/lock", co)}&hofArchive=${YIL}&yenile=${job.id}`))).lockedUntil;
  let birak4;
  const kapi4 = new Promise(resolve => (birak4 = resolve));
  await page.route(PUT_URL, async route => {
    await kapi4;
    await route.continue();
  });
  sayac.put = 0;
  await pencere();
  await page.fill(`${TOP} input[name=kilit]`, "2026-12-29");
  await page.click(`${TOP} [data-renew-lock-save]`);
  await page.waitForSelector(`${TOP} [data-renew-lock-surer]`);
  let p = await oku();
  ok(p.surer === UYGULANIYOR && p.tarih && p.kilitle && p.kapat === false, `24: oturum penceresinde bekleme yazısı, tarih ve Kilitle kapalı, Kapat açık`);
  await uyu(300);
  await shot("05-oturum-bekleme");
  await page.click(`${TOP} [data-renew-lock-close]`);
  await page.waitForFunction(() => !document.querySelector(".hof-modal-backdrop.is-visible"));
  await pencere();
  p = await oku();
  ok(p.surer === UYGULANIYOR && p.tarih && p.kilitle && sayac.put === 1, `24: kapatılıp açılınca yazı yine var, ${sayac.put} istek`);
  await page.waitForSelector(`${TOP} [data-renew-lock-surer]`);
  await uyu(300);
  birak4();
  await page.waitForFunction(() => !document.querySelector(".hof-modal-backdrop.is-visible [data-devir-oturum-kilidi]"));
  await page.waitForFunction(() => /Bu oturumda 29\.12\.2026 ve öncesi kilitlendi/.test(document.body.textContent));
  ok((await oturumKilidi()) === "2026-12-29" && lockOf(co) === K, `24: bitince bildirim, açık pencere kapanır; oturum ${await oturumKilidi()}, çalışma yılı ${lockOf(co)}`);
  await page.unroute(PUT_URL);
  // Pencere kapalıyken gelen ret bildirimle.
  await page.route(PUT_URL, async route => {
    await uyu(1500);
    await route.fulfill({ status: 409, contentType: "application/json", body: JSON.stringify({ ok: false, code: "deneme", error: "Bu gün açılamaz." }) });
  });
  await pencere();
  await page.fill(`${TOP} input[name=kilit]`, "2026-12-20");
  await page.click(`${TOP} [data-renew-lock-save]`);
  await page.click(`${TOP} [data-renew-lock-close]`);
  await page.waitForFunction(() => /Bu oturumda Dönem Kilidi değiştirilemedi: Bu gün açılamaz\./.test(document.body.textContent));
  ok(true, "24: pencere kapalıyken ret bildirimle söylenir");
  await page.unroute(PUT_URL);
  // Yanıt kopar, yazılmamış: eski gün + yazı; okunamaz: kapalı.
  await page.route(PUT_URL, route => route.abort("connectionreset"));
  await pencere();
  await page.fill(`${TOP} input[name=kilit]`, "2026-12-20");
  await page.click(`${TOP} [data-renew-lock-save]`);
  await page.waitForSelector(`${TOP} [data-renew-lock-belirsiz]`, { timeout: 25000 });
  p = await oku();
  ok(p.metin.includes("Bu oturumda 29.12.2026 ve öncesi kilitli.") && p.metin.includes(BELIRSIZ) && p.gun === "2026-12-29" && !p.tarih && !p.kilitle, "24: oturumda belirsiz sonuç: eski gün + yazı, denetimler açık");
  await shot("06-oturum-belirsiz");
  await page.route(LOCK_URL, route => route.abort("connectionreset"));
  await page.fill(`${TOP} input[name=kilit]`, "2026-12-20");
  await page.click(`${TOP} [data-renew-lock-save]`);
  await page.waitForFunction(() => /Kilit durumu okunamadı/.test(document.querySelector(".hof-modal-backdrop.is-visible [data-renew-lock-durum]")?.textContent || ""), null, { timeout: 25000 });
  p = await oku();
  ok(p.gun === "" && p.tarih && p.kilitle && !/ve öncesi kilitli/.test(p.metin), "24: oturumda okunamadı: eski gün yazılmaz, denetimler kapalı");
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
console.log(`senaryo-kilit-bekleme-254: ${passed} denetim geçti, ${failed} başarısız`); // biçim tools/kanit.mjs'in tanıdığı özet satırı
process.exitCode = failed ? 1 : 0;
