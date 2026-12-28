// 2.5.3 MS / UX son aday bulguları (D BM-253-MSUX-R) — EKRAN, kullanıcı gibi (insan hızı, klavye).
//   ORTA-3 (DEVİR NEDEN DURDU): sihirbaz Onay adımındayken başka pencerede geçen yıla kayıt girilir → Devri Başlat reddedilir; neden Ön Denetim'in üstünde KALIR (yeni ön izleme bitip sayfa
//     yeniden çizildikten sonra da), İleri ile kalkar; ikinci denemede devir tamam.
//   ORTA-2: geçen yılı yıl sonuna kadar kilitleyip devreden dosyada Devri Yenile oturumu: kilitli günün kaydı uygulanabilir adımlarla reddedilir → şeritteki Dönem Kilidi (yalnız oturumun
//     kopyası) → aynı kayıt kabul → Bitir onayında kilit hatırlatması → kilit geri konunca hatırlatma yok, hemen Bitir → yeni yılın açılışı düzeltilmiş (yarıda kalan dondurmayı
//     Bitir tamamlar — dar kontrol dk-msux BULGU 1; test/msux-oturum-kilidi-253). Etkin düzeltme fişinin reddi pencerede okunur, 'Nereye' oturumun kartını açar (BULGU 2; sunucunun cümlesi ve yürüyen yol: test/msux-oturum-kilidi-253).
//   2.5.4 yenile: Bitir onayı kilidi kendisinin geri koyacağını söyler ve koyar; 'iki yerde' durağı kartın adını yazar, oturumdaki iade geri alınınca Bitir geçer.
// DERS 59 — HANGİ YANLIŞ KOD BU TESTİ GEÇERDİ? Kartı bir kez ekleyip yeniden çizimde silen kod: kart ön izleme BİTTİKTEN 2 sn sonra da aranır. Kilidi çalışma yılında değiştiren kod: oturumdan
//   sonra yeni yılın kilidi 31.12.2026 olmalı (veri tabanı). Oturumda kilit düğmesi olup kaydı kabul etmeyen kod: Zeta'nın açılışı 1.200 (1.100 değil).
// Çalıştırma: LANG=tr_TR.UTF-8 node test/e2e/senaryo-msux-253.mjs   (EKRAN_DIR=<klasör> ekran görüntüleri; DEPO=<eski kod kopyası> eski kodla)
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
const { K, at } = await imp("test/fixtures/devir-d4b2-ortak.mjs");
const { YIL, read } = await imp("test/fixtures/d4c2-yenile-ortak.mjs");

const OUT = process.env.EKRAN_DIR || path.join(HERE, "artifacts", "senaryo-msux-253");
fs.rmSync(OUT, { recursive: true, force: true });
fs.mkdirSync(OUT, { recursive: true });
const PASS = "Prova-Admin-2026!";
const NOW_ISO = "2027-01-05T10:00:00+03:00";
const root = mkdtempSync(path.join(process.env.TMPDIR || tmpdir(), "destekofis-msux-"));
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
const text = sel => page.$eval(sel, node => node.textContent.replace(/\s+/g, " ").trim()).catch(() => "");
const style = sel =>
  page.$eval(sel, node => {
    const s = getComputedStyle(node);
    return { font: s.fontFamily, size: s.fontSize, height: Math.round(node.getBoundingClientRect().height), radius: s.borderRadius };
  });
const sameStyle = (a, b) => Boolean(a && b) && a.font === b.font && a.size === b.size && Math.abs(a.height - b.height) <= 1 && a.radius === b.radius;
const uyu = ms => new Promise(resolve => setTimeout(resolve, ms));
// Ayrı bir istemci (başka pencere): oturum çerezi olmayan kendi girişi — sihirbazın sayfasına dokunmaz.
const istemci = async () => {
  const res = await fetch(`${BASE}/api/auth/login`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ username: "admin", password: PASS }) });
  const cookie = (res.headers.getSetCookie?.() || []).map(item => item.split(";")[0]).join("; ");
  if (!res.ok || !cookie) throw new Error(`istemci girişi: ${res.status}`);
  const call = async (method, url, body) => {
    const response = await fetch(`${BASE}${url}`, { method, headers: { cookie, ...(body ? { "content-type": "application/json" } : {}) }, body: body ? JSON.stringify(body) : undefined });
    const json = await response.json().catch(() => null);
    if (!response.ok) throw new Error(`${method} ${url}: ${response.status} ${JSON.stringify(json).slice(0, 300)}`);
    return json && "ok" in json ? (json.data ?? json) : json;
  };
  return { get: url => call("GET", url), post: (url, body = {}) => call("POST", url, body), put: (url, body = {}) => call("PUT", url, body) };
};
const dirOf = company => app.companies.dirsOf(app.companies.get(company)).dataDir;
const liveOf = company => path.join(dirOf(company), "destekofis.sqlite");
const lockOf = file => read(file, "SELECT value FROM settings WHERE key = 'ledger.lockedUntil'")[0]?.value || "";
const tarihYaz = async (sel, gun) => {
  await page.click(sel);
  await page.keyboard.type(gun.split("-").reverse().join(""), { delay: 60 });
};

try {
  await page.goto(`${BASE}/`);
  await page.fill("#hof-auth input[name=username]", "admin");
  await page.fill("#hof-auth input[name=password]", PASS);
  await Promise.all([page.waitForEvent("load"), page.click('#hof-auth button[type="submit"]')]);
  await page.waitForSelector("#hof-start, #hof-sidecard", { timeout: 60000 });

  const api = await istemci();
  const co = (await api.post("/api/companies", { name: "MS UX Şirketi" })).company.id;
  await api.post("/api/companies/select", { id: co });
  const zeta = (await api.post(at("/api/workspace/accounts", co), { name: "Zeta Kırtasiye", type: "customer" })).id;
  await api.post(at(`/api/workspace/accounts/${zeta}/entries`, co), { kind: "debt", amount: "1100", date: "2026-12-10", note: "Aralık" });
  // 2.5.4 yenile (S-254-D2-1 = A): taksitli satış 1.000 = 500 (15.01) + 500 (15.02); ikinci oturumda 600 iade, yeni yılda Şubat taksiti 28.02'ye alınmış → Bitir kartın adıyla durur.
  const kartli = (await api.post(at("/api/workspace/accounts", co), { name: "Kartlı Müşteri", type: "customer" })).id;
  const satis = await api.post(at("/api/workspace/invoices", co), { kind: "sale", accountId: kartli, issueDate: "2026-12-01", lines: [{ name: "Hizmet", qty: 10, unitPrice: 100, discountRate: 0, vatRate: 0 }], payment: { cash: [], cheques: [], endorse: [], rest: "installments", installments: { count: 2, firstDue: "2027-01-15", everyMonths: 1 } }, force: true });
  const satisSatiri = (await api.get(at(`/api/workspace/invoices/${satis.id}`, co))).lines[0].id;
  await api.put(at("/api/admin/period-lock", co), { lockedUntil: K });

  // ---------- ORTA-3: sihirbaz Onay adımına, başka pencerede kayıt, Devri Başlat ----------
  await page.goto(`${BASE}/admin.html#devir`);
  await page.waitForSelector("#adm-devir [data-devir-basla]");
  await page.click("#adm-devir [data-devir-basla]");
  await page.waitForSelector('#adm-devir [data-devir-sihirbaz][data-adim="1"]');
  await page.click("#adm-devir [data-devir-ileri]");
  await page.waitForSelector('#adm-devir [data-devir-on-denetim]', { timeout: 60000 });
  for (const adim of [2, 3, 4]) {
    await page.waitForSelector(`#adm-devir [data-devir-sihirbaz][data-adim="${adim}"] [data-devir-ileri]:not([disabled])`, { timeout: 60000 });
    await page.click("#adm-devir [data-devir-ileri]");
  }
  await page.waitForSelector('#adm-devir [data-devir-sihirbaz][data-adim="5"]');
  // Başka pencere: kilit 30.11'e, geçen yıla 30.12 tarihli Alacak Yaz (B: borç) 100, kilit geri 31.12'ye.
  await api.put(at("/api/admin/period-lock", co), { lockedUntil: "2026-11-30" });
  await api.post(at(`/api/workspace/accounts/${zeta}/entries`, co), { kind: "debt", amount: "100", date: "2026-12-30", note: "Araya giren" });
  await api.put(at("/api/admin/period-lock", co), { lockedUntil: K });
  const kod = page.locator("#adm-devir [data-devir-onay-kod]");
  if (await kod.count()) {
    await kod.click({ clickCount: 3 });
    await page.keyboard.type("002", { delay: 60 });
  }
  await page.waitForSelector('#adm-devir [data-devir-sihirbaz][data-adim="5"] [data-devir-ileri]:not([disabled])');
  await page.click("#adm-devir [data-devir-ileri]");
  await page.waitForSelector("#adm-devir [data-devir-bayat]", { timeout: 30000 });
  await shot("01-bayat-hemen");
  await page.waitForFunction(() => document.querySelector("#adm-devir [data-devir-on-denetim]") && !document.querySelector("#adm-devir [data-devir-yeniden]")?.disabled, null, { timeout: 60000 });
  await uyu(2000);
  const kart = await text("#adm-devir [data-devir-bayat]");
  ok(kart.startsWith("Devir Başlatılmadı") && kart.includes("Ön İzlemeden Sonra Kayıt Girildi") && kart.includes("Neden Duruyor"), `ORTA-3: durma nedeni yeni ön izleme bitince de ekranda: ${kart.slice(0, 110)}…`);
  ok((await page.$$("#adm-devir [data-devir-bayat]")).length === 1, "neden bir kez");
  await shot("02-bayat-kaldi");
  await page.click("#adm-devir [data-devir-ileri]");
  await page.waitForSelector('#adm-devir [data-devir-sihirbaz][data-adim="3"]');
  ok(!(await page.$("#adm-devir [data-devir-bayat]")), "İleri'den sonra neden kalkar");
  for (const adim of [3, 4]) {
    await page.waitForSelector(`#adm-devir [data-devir-sihirbaz][data-adim="${adim}"] [data-devir-ileri]:not([disabled])`, { timeout: 60000 });
    await page.click("#adm-devir [data-devir-ileri]");
  }
  await page.waitForSelector('#adm-devir [data-devir-sihirbaz][data-adim="5"]');
  if (await kod.count()) {
    await kod.click({ clickCount: 3 });
    await page.keyboard.type("002", { delay: 60 });
  }
  await page.waitForSelector('#adm-devir [data-devir-sihirbaz][data-adim="5"] [data-devir-ileri]:not([disabled])');
  await page.click("#adm-devir [data-devir-ileri]");
  await page.waitForSelector("#adm-devir [data-devir-durum-don]", { timeout: 180000 });
  const acilis0 = read(liveOf(co), "SELECT SUM(amount) AS n FROM account_entries WHERE account_id = ? AND devir_run <> ''", zeta)[0]?.n;
  ok(Number(acilis0) === 1200 && lockOf(liveOf(co)) === K, `ikinci denemede devir tamam: Zeta'nın açılışı ${acilis0} (1.100 + araya giren 100), yeni yılın kilidi ${lockOf(liveOf(co))}`);
  await shot("03-devir-tamam");

  // ---------- ORTA-2: Devri Yenile oturumunda kilitli günün kaydı ----------
  const oturumAc = async () => {
    await page.goto("about:blank");
    await page.goto(`${BASE}/admin.html#devir`);
    await page.waitForSelector(`#adm-devir [data-devir-yenile="${YIL}"]`);
    await page.click(`#adm-devir [data-devir-yenile="${YIL}"]`);
    await page.waitForSelector(`${TOP} [data-devir-yenile-form]`);
    await page.click(`${TOP} textarea[name=gerekce]`);
    await page.keyboard.type("Aralık faturası eksik", { delay: 40 });
    await page.click(`${TOP} input[type=checkbox]`);
    await page.waitForSelector(`${TOP} [data-devir-yenile-onay]:not([disabled])`);
    await page.click(`${TOP} [data-devir-yenile-onay]`);
    await page.waitForSelector('#adm-devir [data-devir-yenile-durum="oturum"]', { timeout: 120000 });
    await Promise.all([page.waitForURL(/yenile=yenile-/), page.click("#adm-devir [data-devir-yenile-git]")]);
    await page.waitForSelector("#hof-archive-bar[data-renew-bar] [data-renew-lock]");
  };
  await oturumAc();
  await page.waitForFunction(() => /'(a|e|ya|ye) kadar/.test(document.querySelector("#hof-archive-bar [data-renew-until]")?.textContent || ""));
  const [kilitS, bitirS, vazgecS] = [await style("#hof-archive-bar [data-renew-lock]"), await style("#hof-archive-bar [data-renew-finish]"), await style("#hof-archive-bar [data-renew-cancel]")];
  ok(sameStyle(kilitS, bitirS) && sameStyle(kilitS, vazgecS), `ders 57: Dönem Kilidi şeritteki komşularıyla aynı (${kilitS.size} / ${kilitS.height} px)`);
  await shot("04-oturum-serit");

  const kayitGir = async tutar => {
    await page.evaluate(id => HOF.accounts.open(id), zeta);
    await page.waitForSelector('[data-entry="debt"]');
    await page.click('[data-entry="debt"]');
    await page.waitForSelector(`${TOP} input[name=amount]`);
    await page.click(`${TOP} input[name=amount]`, { clickCount: 3 });
    await page.keyboard.type(tutar, { delay: 60 });
    await tarihYaz(`${TOP} input[name=date]`, "2026-12-30");
    await page.click(`${TOP} button[type=submit]`);
  };
  await kayitGir("50");
  await page.waitForFunction(() => /Dönem Kilidi'ni seçin/.test(document.body.textContent), null, { timeout: 30000 });
  const red = await page.$$eval(".hof-toast, .hof-toast-item, [role=alert]", nodes => nodes.map(node => node.textContent.replace(/\s+/g, " ").trim()).join(" | ")).catch(() => "");
  ok(red.includes("Düzeltme oturumunun üstündeki şeritte Dönem Kilidi'ni seçin") && red.includes("29.12.2026") && !red.includes("01.01.2027"), `kilitli günün reddi uygulanabilir adımla: ${red.slice(0, 200)}…`);
  await shot("05-kilit-reddi");
  // Kullanıcı gibi: Esc → "Kaydedilmemiş Değişiklik" → Kaydetmeden Kapat; cari penceresi Esc ile kapanır, şerit açılır.
  await page.keyboard.press("Escape");
  await page.waitForSelector(`${TOP} [data-answer="yes"]`);
  await page.click(`${TOP} [data-answer="yes"]`);
  await page.waitForFunction(() => !document.querySelector(".hof-modal-backdrop.is-visible input[name=amount]"));
  await page.keyboard.press("Escape");
  await page.waitForFunction(() => !document.querySelector(".hof-modal-backdrop.is-visible"));

  await page.click("#hof-archive-bar [data-renew-lock]");
  await page.waitForSelector(`${TOP} [data-renew-lock-form] input[name=kilit]`);
  const durum = await text(`${TOP} [data-renew-lock-durum]`);
  ok(durum.startsWith("Bu oturumda 31.12.2026 ve öncesi kilitli.") && durum.includes("Düzeltme bitince Bitir, kilidi kendisi geri alır.") && durum.includes("Çalışma yılının kilidi değişmez."), `kilit penceresi: ${durum}`);
  ok(sameStyle(await style(`${TOP} [data-renew-lock-save]`), await style(`${TOP} [data-renew-lock-close]`)), "ders 57: Kilitle ve Kapat aynı görünür");
  // Etkin Kural Farkı Düzeltme Fişi'nin reddi (yanıt ZORLA — ders 20): neden pencerede kalır, 'Nereye' oturumun kartını (Vazgeç, Bitir, Devri Geri Al) açar.
  const fisReddi = {
    kod: "rule-diff-correction-active", seviye: "durdurur", baslik: "Bu Dönem Düzeltme Oturumunda Açılamaz", neOldu: "Fiş 2026-000001 numaralı Kural Farkı Düzeltme Fişi kilitli dönemin farkını düzeltiyor",
    neden: "Fişin ters kaydı düzeltme oturumunda yapılamaz", neYapmali: ["Oturumu Vazgeç ile kapatın", "Devri Geri Al ile devri geri alın"], nereye: { ekran: "Yönetim › Yıl Sonu Devri", hedef: "devir:wizard" },
  };
  await page.route(/\/api\/admin\/period-lock/, route => route.fulfill({ status: 409, contentType: "application/json", body: JSON.stringify({ ok: false, error: "Bu dönem açılamaz", code: fisReddi.kod, ileti: fisReddi }) }));
  await tarihYaz(`${TOP} [data-renew-lock-form] input[name=kilit]`, "2026-12-19");
  await page.click(`${TOP} [data-renew-lock-save]`);
  await page.waitForSelector(`${TOP} [data-renew-lock-hata]`);
  const fisKarti = await text(`${TOP} [data-renew-lock-hata]`);
  ok(["Bu Dönem Düzeltme Oturumunda Açılamaz", "Ne Oldu", "Neden Duruyor", "Ne Yapmalı", "Nereye"].every(part => fisKarti.includes(part)), `düzeltme fişinin reddi pencerede dört alanla: ${fisKarti.slice(0, 120)}…`);
  const fisStil = await page.$eval(`${TOP} [data-renew-lock-hata]`, node => ({ dd: getComputedStyle(node.querySelector("dd")).fontSize, ol: getComputedStyle(node.querySelector("ol")).listStyleType }));
  ok(fisStil.dd === "14px" && fisStil.ol === "decimal", `ders 57: ret kartının yazısı pencereyle uyumlu, adımlar numaralı (${fisStil.dd}, ${fisStil.ol})`);
  await uyu(400);
  await shot("05b-fis-reddi");
  await page.unroute(/\/api\/admin\/period-lock/);
  // 2.5.4 (devir 3.6-2): 'Nereye' yeni sekmede açılır, düzeltme oturumu yerinde kalır (önceden aynı sekmeyi Yönetim'e götürüyordu).
  const oturumAdresi = page.url();
  const [kartSekmesi] = await Promise.all([context.waitForEvent("page"), page.click(`${TOP} [data-renew-lock-hata] [data-devir-git]`)]);
  await kartSekmesi.waitForSelector('#adm-devir [data-devir-yenile-durum="oturum"] [data-devir-yenile-vazgec]', { timeout: 60000 });
  ok(page.url() === oturumAdresi && Boolean(await page.$(`${TOP} [data-renew-lock-hata]`)), "'Nereye' oturumun kartını yeni sekmede açar (Vazgeç orada); oturum penceresi yerinde");
  await kartSekmesi.close();
  await page.click(`${TOP} [data-renew-lock-close]`);
  await page.waitForFunction(() => !document.querySelector(".hof-modal-backdrop.is-visible"));
  await page.click("#hof-archive-bar [data-renew-lock]");
  await page.waitForSelector(`${TOP} [data-renew-lock-form] input[name=kilit]`);
  await tarihYaz(`${TOP} [data-renew-lock-form] input[name=kilit]`, "2026-12-29");
  await uyu(400);
  await shot("06-kilit-penceresi");
  await page.click(`${TOP} [data-renew-lock-save]`);
  await page.waitForFunction(() => !document.querySelector(".hof-modal-backdrop.is-visible [data-renew-lock-form]"));
  const oturumKilidi = await page.evaluate(() => HOF.api("/api/workspace/ledger/lock").then(view => view.lockedUntil));
  ok(oturumKilidi === "2026-12-29" && lockOf(liveOf(co)) === K, `oturumun kilidi 29.12.2026 (${oturumKilidi}); çalışma yılının kilidi ${lockOf(liveOf(co))}`);
  await kayitGir("50");
  await page.waitForFunction(() => !document.querySelector(".hof-modal-backdrop.is-visible input[name=amount]"));
  await page.waitForFunction(() => /Borç Yaz kaydedildi|kaydedildi/.test(document.body.textContent), null, { timeout: 15000 }).catch(() => null);
  const oturumBakiye = await page.evaluate(id => HOF.api(`/api/workspace/accounts/${id}`).then(data => data.totals?.balance ?? data.account?.balance), zeta);
  ok(Number(oturumBakiye) === 1250, `kilit geriye alınınca aynı kayıt kabul: oturumda Zeta ${oturumBakiye}`);
  await page.keyboard.press("Escape");
  await page.waitForFunction(() => !document.querySelector(".hof-modal-backdrop.is-visible"));

  await page.click("#hof-archive-bar [data-renew-finish]");
  await page.waitForSelector(`${TOP} [data-answer="yes"]`);
  const onay = await text(TOP);
  ok(onay.includes("Bu oturumda Dönem Kilidi 31.12.2026 gününden 29.12.2026 gününe alınmış durumda; Bitir, kilidi kendisi geri alır."), "Bitir onayı kilidi hatırlatır ve kendisinin geri koyacağını söyler");
  await uyu(400); // pencere açılışının geçişi (görüntü için)
  await shot("07-bitir-hatirlatma");
  await page.click(`${TOP} [data-answer="no"]`);
  await page.waitForFunction(() => !document.querySelector(".hof-modal-backdrop.is-visible [data-answer]"));
  await page.click("#hof-archive-bar [data-renew-lock]");
  await page.waitForSelector(`${TOP} [data-renew-lock-form] input[name=kilit]`);
  await tarihYaz(`${TOP} [data-renew-lock-form] input[name=kilit]`, "2026-12-31");
  await page.keyboard.press("Enter");
  await page.waitForFunction(() => !document.querySelector(".hof-modal-backdrop.is-visible [data-renew-lock-form]"));
  const donmus = await page.evaluate(() => HOF.api("/api/workspace/ledger/lock").then(view => [view.lockedUntil, view.frozenThrough, view.freeze?.pending ? "bekliyor" : "bitti"].join(" / ")));
  ok(donmus === `${K} / ${K} / bitti`, `kilit yeniden konunca dönemin defteri oturumda da dondu (${donmus})`);
  await page.click("#hof-archive-bar [data-renew-finish]");
  await page.waitForSelector(`${TOP} [data-answer="yes"]`);
  ok(!(await text(TOP)).includes("Dönem Kilidi"), "kilit geri konunca hatırlatma yok");
  await Promise.all([page.waitForURL(/admin\.html/), page.click(`${TOP} [data-answer="yes"]`)]);
  await page.waitForSelector('#adm-devir [data-devir-yenile-durum="done"]', { timeout: 180000 });
  const acilis1 = read(liveOf(co), "SELECT SUM(amount) AS n FROM account_entries WHERE account_id = ? AND devir_run <> ''", zeta)[0]?.n;
  ok(Number(acilis1) === 1250 && lockOf(liveOf(co)) === K, `Bitir: yeni yılın açılışı ${acilis1} (1.200 + 50), kilit ${lockOf(liveOf(co))}`);
  await shot("08-yenilendi");

  // ---------- 2.5.4 yenile: Bitir kilidi kendisi geri koyar; 'iki yerde' durağı kartın adını yazar, iade geri alınınca Bitir geçer ----------
  const plan = (await api.get(at(`/api/workspace/accounts/${kartli}`, co))).plans[0].id;
  const subat = (await api.get(at(`/api/workspace/plans/${plan}`, co))).items[1];
  await api.put(at(`/api/workspace/plans/${plan}/items/${subat.id}`, co), { dueDate: "2027-02-28", amount: "500", rowVersion: subat.rowVersion });
  await oturumAc();
  const oturumda = (url, method, body) => page.evaluate(([u, m, b]) => HOF.api(u, { method: m, body: b }), [url, method, body]);
  const kilidiAl = gun => oturumda("/api/admin/period-lock", "PUT", { lockedUntil: gun });
  await kilidiAl("2026-11-30");
  const iade = await oturumda("/api/workspace/invoices", "POST", { kind: "sale_return", accountId: kartli, originalId: satis.id, issueDate: "2026-12-20", lines: [{ originLineId: satisSatiri, name: "Hizmet", qty: 6, unitPrice: 100, discountRate: 0, vatRate: 0 }], payment: { cash: [], cheques: [], endorse: [], rest: "open" }, force: true, cashForce: true });
  const bitir = async durum => {
    await page.click("#hof-archive-bar [data-renew-finish]");
    await page.waitForSelector(`${TOP} [data-answer="yes"]`);
    ok((await text(TOP)).includes("30.11.2026 gününe alınmış durumda; Bitir, kilidi kendisi geri alır."), "Bitir onayı: kilidi Bitir geri alır");
    await Promise.all([page.waitForURL(/admin\.html/), page.click(`${TOP} [data-answer="yes"]`)]);
    await page.waitForSelector(durum, { timeout: 180000 });
  };
  await bitir("#adm-devir [data-devir-yenile-don]");
  await page.waitForFunction(() => document.querySelector("#adm-devir")?.textContent.includes("İki Yerde Değişti"), null, { timeout: 60000 });
  const durma = await text("#adm-devir");
  ok(durma.includes("“Kartlı Müşteri") && durma.includes("taksit kartı (cari “Kartlı Müşteri”) hem düzeltme oturumunda hem devirden sonra yeni yılda değiştirilmiş"), "durma iletisi kartın ve carinin adını yazar");
  ok(/geri alın .*Bitir'e yeniden basın.*Vazgeç ile kapatıp/s.test(durma), "ne yapmalı: geri al, Bitir'e bas; geri alınamıyorsa Vazgeç");
  await page.evaluate(() => [...document.querySelectorAll("#adm-devir *")].find(node => !node.children.length && node.textContent.includes("İki Yerde"))?.scrollIntoView({ block: "center" }));
  await uyu(400);
  await shot("09-iki-yerde-durdu");
  await Promise.all([page.waitForURL(/yenile=yenile-/), page.click("#adm-devir [data-devir-yenile-don]")]);
  await page.waitForSelector("#hof-archive-bar[data-renew-bar] [data-renew-lock]");
  ok((await oturumda("/api/workspace/ledger/lock", "GET")).lockedUntil === K, "duran Bitir'den sonra oturumun kilidi 31.12.2026'da");
  await kilidiAl("2026-11-30");
  await oturumda(`/api/workspace/invoices/${iade.id}/cancel`, "POST", { reason: "vazgeçildi", force: true, cashForce: true, stockForce: true });
  await bitir('#adm-devir [data-devir-yenile-durum="done"]');
  const kartSonra = (await api.get(at(`/api/workspace/plans/${plan}`, co))).items.map(item => `${item.dueDate}:${item.amount}`).join(" ");
  ok(kartSonra === "2027-01-15:500 2027-02-28:500" && lockOf(liveOf(co)) === K, `iade geri alınınca Bitir geçti; kart ${kartSonra}`);
  await shot("10-iade-geri-alindi-yenilendi");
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
console.log(`senaryo-msux-253: ${passed} denetim geçti, ${failed} başarısız`); // biçim tools/kanit.mjs'in tanıdığı özet satırı (tanınmayan özet BELİRSİZ = CI kırmızı)
process.exitCode = failed ? 1 : 0;
