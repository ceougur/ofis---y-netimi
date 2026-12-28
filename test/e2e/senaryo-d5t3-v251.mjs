// 2.5.2 D5 TUR 3 — EKRAN, 2.5.1'DEN GELEN VERİ, İLK ŞİRKET (001) (kullanıcı 03.12.2026: "BİZ ŞUAN 2.5.1 SÜRÜMÜNÜ KULLANIYORUZ"; 04.12.2026: "2.5.1 son sürüm"): veri v2.5.1'in
// GERÇEK koduyla, o sürümün API'sinden İLK şirkete (001) girilir (D5_V251=<v2.5.1 kökü>: git archive v2.5.1 client server package.json); sonra AYNI klasör yeni kodla açılır (göç),
// 001 devredilir (programın kendi API'si; program yeniden başlar) ve Devri Yenile ekranı kullanıcı gibi yürünür: açılışta Yenile ucuna istek YOK, düğme 'hazir' durumundan AÇIK,
// Bitir'den sonra BEKLEME cümlesi (başarı değil; canlının açılışı değişmemiş), yeniden başlatmadan sonra aynı ekran 'Devir Yenilendi' + yenilenmiş Devir Raporu, çalışma yılında
// cari kartında düzeltilmiş açılış (EKRANDA ve veri tabanında).
// Veri (001, v2.5.1): Ege Mimarlık — Kasım faturası S-11 1.000,00 + 200,00 KDV (10.11.2026), Aralık faturası S-12 500,00 + 100,00 KDV (10.12.2026), Aralık Borç Yaz 300,00 (20.12.2026);
// Kasım ve Aralık KDV mahsubu (v2.5.1'in kendi ucu).
// Beklenen (ELLE): Ege 2.5.1'de 2.100,00 (1.200 + 600 + 300); göçten sonra 2.100,00; devirden sonra yeni yılın Ege açılışı 2.100,00; oturumda Aralık Borç Yaz 300 → 500 (cari kartından,
// klavye) → Bitir → BEKLEME anında canlının Ege açılışı HÂLÂ 2.100,00 → yeniden başlatmadan sonra 2.300,00 (fatura kalemleri 1.200,00 / 600,00 değişmez), kartta borç toplamı 2.300,00.
// DERS 59 — hangi yanlış kod bu testi geçerdi? Bitir'den hemen sonra başarı diyen kod: bekleme anında 'Devir Yenilendi' YOK + açılış 2.100 beklenir; düzeltmeyi uygulamayan
// yeniden başlatma: 2.300 (≠ 2.100); 2.5.1 göçünü bozan kod: göçten sonra 2.100 (≠); düğmeyi 001 diye kapatan eski kod: düğme AÇIK beklenir; açılışta ön denetim isteyen kod: POST yenile 0.
// Sahte saat 05.01.2027 (ders 13); lisans servisi yok (ders 30); en üstteki görünür pencere (ders 39); insan hızı + klavye (ders 12).
// Çalıştırma: D5_V251=/dev/shm/d5t3-v251 LANG=tr_TR.UTF-8 node test/e2e/senaryo-d5t3-v251.mjs   (EKRAN_DIR=<klasör>; DEPO=<kod kopyası>)
import "../fixtures/surec-saati-sabah.mjs";
import fs, { mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { chromium } from "playwright";
import { withRealDate } from "../fixtures/gercek-saat.mjs";

process.env.HUKUK_LICENSE_URL ||= "http://127.0.0.1:9";
const HERE = path.dirname(fileURLToPath(import.meta.url));
const NEW_ROOT = process.env.DEPO ? path.resolve(process.env.DEPO) : path.resolve(HERE, "..", "..");
const OLD_ROOT = process.env.D5_V251 ? path.resolve(process.env.D5_V251) : "";
if (!OLD_ROOT || !fs.existsSync(path.join(OLD_ROOT, "server", "app.mjs"))) {
  console.log("D5_V251=<v2.5.1 kökü> verilmeli (git archive v2.5.1 client server package.json).");
  process.exit(2);
}
const imp = rel => import(pathToFileURL(path.join(NEW_ROOT, rel)).href);
const oldVersion = JSON.parse(fs.readFileSync(path.join(OLD_ROOT, "package.json"), "utf8")).version;
const { takas } = await imp("test/fixtures/devir-d4b2-ortak.mjs");
const { YIL, acilislar } = await imp("test/fixtures/d4c2-yenile-ortak.mjs");
const { buildXlsx } = await imp("server/lib/xlsx-write.mjs");

const OUT = process.env.EKRAN_DIR || path.join(HERE, "artifacts", "senaryo-d5t3-v251");
fs.rmSync(OUT, { recursive: true, force: true });
fs.mkdirSync(OUT, { recursive: true });
const TZ = process.env.TZ || "";
const PASS = "Prova-Admin-2026!";
const NOW_ISO = "2027-01-05T10:00:00+03:00";
const root = mkdtempSync(path.join(process.env.TMPDIR || tmpdir(), "destekofis-d5t3-v251-"));
const startXlsx = path.join(root, "baslangic.xlsx");
writeFileSync(startXlsx, buildXlsx([{ name: "Kayıtlar", columns: ["Ad Soyad", "Telefon"], rows: [{ "Ad Soyad": "Örnek Kişi", Telefon: "0532 000 00 09" }] }], { title: "Kayıtlar" }));
const options = { dataDir: path.join(root, "data"), backupDir: path.join(root, "backups"), logLevel: "warn", scheduleBackups: false, now: { time: NOW_ISO, fixed: true }, env: { HUKUK_ADMIN_PASSWORD: PASS, HUKUK_DATASET_AUTOSYNC: "0" }, license: { enforce: false, machineId: "0123456789abcdef0123456789abcdef" }, startLicenseTimers: false };
let app = null;
let port = 0;
let restarts = 0;
let kapi = null; // yeniden başlatmayı tutan kapı (bekleme ekranını görmek için)
async function open(rootDir) {
  const { createApp } = await import(pathToFileURL(path.join(rootDir, "server/app.mjs")).href);
  app = createApp({ ...options });
  app.onRestartRequest?.(async () => {
    if (kapi) await kapi.promise;
    await app.close();
    restarts += 1;
    await open(rootDir);
  });
  ({ port } = await app.listen(port, "127.0.0.1"));
}
const ertele = () => {
  let resolve;
  const promise = new Promise(done => (resolve = done));
  return { promise, resolve };
};
const MODAL = ".hof-modal-backdrop.is-visible";
const TOP = `${MODAL}:nth-last-child(1 of ${MODAL})`;
let passed = 0;
let failed = 0;
const ok = (cond, label) => {
  if (cond) passed += 1;
  else failed += 1;
  console.log(`  ${cond ? "✓" : "✗"} ${label}`);
};
const browser = await chromium.launch({ env: { ...process.env, LANG: "tr_TR.UTF-8" } });
const context = await browser.newContext({ viewport: { width: 1366, height: 960 }, locale: "tr-TR", deviceScaleFactor: 1 });
await withRealDate(() => context.clock.setFixedTime(new Date(NOW_ISO)));
await context.addInitScript(() => {
  document.addEventListener("DOMContentLoaded", () => document.head.appendChild(Object.assign(document.createElement("style"), { textContent: "#hof-license-bar,.hof-license-notice{display:none!important}" })));
});
const page = await context.newPage();
page.setDefaultTimeout(30000);
const errors = [];
page.on("pageerror", error => errors.push(error.message));
const apiOf = target => {
  const call = async (method, url, body) => {
    for (let i = 0; ; i += 1) {
      try {
        return await target.evaluate(
          async ([method, url, body]) => {
            const res = await fetch(url, { method, headers: body ? { "content-type": "application/json" } : {}, body: body ? JSON.stringify(body) : undefined });
            const json = await res.json().catch(() => null);
            return { status: res.status, data: json && "ok" in json ? (json.data ?? json) : json };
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
const text = (target, sel) => target.$eval(sel, node => node.textContent.replace(/\s+/g, " ").trim()).catch(() => "");
const shot = (name, target = page) => target.screenshot({ path: path.join(OUT, `${name}.png`) });
const fresh = async (target, url) => {
  await target.goto("about:blank");
  await target.goto(url);
};
const alintila = (yer, value) => console.log(`CUMLE ${JSON.stringify({ tz: TZ, yer, metin: value })}`);
const veriYukle = async target => {
  await target.waitForSelector("#hof-start .hof-drop");
  await (await target.$("#hof-start .hof-drop input[type=file]")).setInputFiles(startXlsx);
  await target.waitForSelector(`${MODAL} .hof-mapping`, { timeout: 30000 });
  await Promise.all([target.waitForEvent("load", { timeout: 30000 }), target.click(`${MODAL} [data-mode="replace"]`)]);
  await target.waitForSelector("#hof-sidecard", { timeout: 60000 });
};
const egeAcilisi = () => {
  const rows = acilislar(app.config.dbPath).cari.filter(row => row.cari === "Ege Mimarlık");
  return { toplam: Math.round(rows.reduce((sum, row) => sum + (row.kind === "debt" ? row.tutar : -row.tutar), 0) * 100) / 100, kalemler: rows.filter(row => row.tur === "kalem").map(row => row.tutar).sort((a, b) => a - b) };
};
const KOD = /yenile:|devir:|bakim-kapisi|\bmaintenance\b|undefined|\bnull\b|NaN|\[object|\b(?:Error|error|failed|not found|Internal)\b/;
const ACIK_BEKLEME = `${YIL} yılının devri düzeltmelerle yeniden hazırlandı; düzeltilmiş açılışlar program yeniden başlayınca devreye girer. Program şimdi kendiliğinden yeniden başlatılıyor; hazır olunca bu ekran kendiliğinden yenilenir.`;
try {
  // ---------- 1) v2.5.1'in GERÇEK koduyla veri (001) ----------
  await open(OLD_ROOT);
  const BASE = `http://127.0.0.1:${port}`;
  const health = await (await fetch(`${BASE}/api/health`)).json();
  ok(health.data?.version === oldVersion && oldVersion === "2.5.1", `veri üreten program v${health.data?.version}`);
  await page.goto(`${BASE}/`);
  await page.fill("#hof-auth input[name=username]", "admin");
  await page.fill("#hof-auth input[name=password]", PASS);
  await Promise.all([page.waitForEvent("load"), page.click('#hof-auth button[type="submit"]')]);
  await veriYukle(page);
  const api = apiOf(page);
  const post = (label, url, body) => must(label, api.post(url, body));
  const ege = (await post("Ege", "/api/workspace/accounts", { name: "Ege Mimarlık", type: "customer" })).id;
  const fatura = (number, issueDate, price) => post(`fatura ${number}`, "/api/workspace/invoices", { kind: "sale", accountId: ege, number, issueDate, lines: [{ name: "Hizmet", qty: 1, unitPrice: price, discountRate: 0, vatRate: 20 }], payment: { rest: "open" }, force: true });
  await fatura("S-11", "2026-11-10", 1000);
  await fatura("S-12", "2026-12-10", 500);
  const borc = await post("Aralık Borç Yaz", `/api/workspace/accounts/${ege}/entries`, { kind: "debt", amount: "300", date: "2026-12-20", note: "Aralık hizmeti" });
  const borcId = borc.entry?.id || borc.entryId || borc.id;
  await post("Kasım mahsubu (2.5.1)", "/api/workspace/tax/vat-offset", { month: "2026-11" });
  await post("Aralık mahsubu (2.5.1)", "/api/workspace/tax/vat-offset", { month: "2026-12" });
  const egeEski = (await must("Ege (2.5.1)", api.get(`/api/workspace/accounts/${ege}`))).totals.balance;
  ok(egeEski === 2100, `2.5.1'de Ege 2.100 (${egeEski})`);
  await app.close();

  // ---------- 2) Aynı klasör yeni kodla (göç) + 001 devri (program yeniden başlar) ----------
  await open(NEW_ROOT);
  await page.goto(`${BASE}/`);
  await page.waitForSelector("#hof-sidecard", { timeout: 60000 });
  const egeGoc = (await must("Ege (yeni kod)", api.get(`/api/workspace/accounts/${ege}`))).totals.balance;
  ok(egeGoc === 2100, `göçten sonra Ege 2.100 (${egeGoc})`);
  await takas(api);
  for (let i = 0; restarts < 1 && i < 600; i += 1) await new Promise(resolve => setTimeout(resolve, 100));
  ok(restarts === 1, `001 devri (2.5.1 verisi): program yeniden başladı (${restarts})`);
  await must("yeniden açıldı", api.get("/api/companies"));
  ok(egeAcilisi().toplam === 2100, `devirden sonra Ege açılışı 2.100 (${JSON.stringify(egeAcilisi())})`);

  const rapor1 = await must("ilk devrin raporu", api.get(`/api/admin/devir/rapor?company=sirket-001&year=${YIL}`));

  // ---------- 3) Yıl Sonu Devri (001): durum alanı 'hazir' → Devri Yenile AÇIK; açılışta Yenile ucuna istek YOK ----------
  const istekler = [];
  const onRequest = request => {
    const url = new URL(request.url());
    if (url.pathname.startsWith("/api/")) istekler.push(`${request.method()} ${url.pathname}`);
  };
  page.on("request", onRequest);
  await fresh(page, `${BASE}/admin.html#devir`);
  await page.waitForSelector(`#adm-devir [data-devir-yenile="${YIL}"]`);
  await page.waitForTimeout(800);
  page.off("request", onRequest);
  const yenileIstek = istekler.filter(value => value.includes("/api/admin/devir/yenile"));
  console.log(`ISTEK-SAYISI ${JSON.stringify({ tz: TZ, yer: "v251-001-ilk-acilis", toplam: istekler.length, yenile: yenileIstek.length, devir: istekler.filter(value => value.includes("/api/admin/devir")) })}`);
  ok(yenileIstek.length === 0, `açılışta Yenile ucuna istek yok (${JSON.stringify(yenileIstek)})`);
  const arsivler = await must("arşivler", api.get("/api/admin/devir/archives"));
  const satir = (arsivler.archives || []).find(row => String(row.year) === String(YIL)) || {};
  ok(satir.yenile?.durum === "hazir" && satir.yenile?.mumkun === true, `sunucu: yenile.durum hazır (${JSON.stringify(satir.yenile || null)})`);
  ok(!(await page.$eval(`#adm-devir [data-devir-yenile="${YIL}"]`, node => node.disabled)) && !(await page.$("#adm-devir [data-devir-yenile-neden]")), "001 (2.5.1 verisi): Devri Yenile açık, neden kutusu yok");
  await shot("01-v251-001-durum");

  // ---------- 4) Devri Yenile (klavye) → oturum → Aralık Borç Yaz 300 → 500 (cari kartından) → Bitir ----------
  await page.click(`#adm-devir [data-devir-yenile="${YIL}"]`);
  await page.waitForSelector(`${TOP} [data-devir-yenile-form]`);
  await page.click(`${TOP} textarea[name=gerekce]`);
  await page.keyboard.type("Aralık borcu 500 olmalı", { delay: 60 });
  await page.keyboard.press("Shift+Tab");
  await page.keyboard.press("Space");
  ok(!(await page.$eval(`${TOP} [data-devir-yenile-onay]`, node => node.disabled)), "gerekçe + onay (klavye): düğme açık");
  await page.click(`${TOP} [data-devir-yenile-onay]`);
  await page.waitForSelector('#adm-devir [data-devir-yenile-durum="oturum"]', { timeout: 120000 });
  await Promise.all([page.waitForURL(/yenile=yenile-/), page.click("#adm-devir [data-devir-yenile-git]")]);
  await page.waitForSelector("#hof-archive-bar[data-renew-bar]");
  ok((await text(page, "#hof-archive-bar")).startsWith("Devir Düzeltme Oturumu"), "oturum şeridi");
  await page.evaluate(id => HOF.accounts.open(id), ege);
  await page.waitForSelector(`[data-edit-entry="${borcId}"]`);
  await page.click(`[data-edit-entry="${borcId}"]`);
  await page.waitForSelector(`${TOP} input[name=amount]`);
  await page.click(`${TOP} input[name=amount]`, { clickCount: 3 });
  await page.keyboard.type("500", { delay: 80 });
  await page.keyboard.press("Enter");
  await page.waitForFunction(() => !document.querySelector(".hof-modal-backdrop.is-visible input[name=amount]"));
  await shot("02-v251-001-oturum");
  for (let i = 0; i < 4 && (await page.$(MODAL)); i += 1) {
    await page.keyboard.press("Escape");
    await page.waitForTimeout(250);
  }
  kapi = ertele();
  await page.click("#hof-archive-bar [data-renew-finish]");
  await page.waitForSelector(`${TOP} [data-answer="yes"]`);
  await Promise.all([page.waitForURL(/admin\.html/), page.click(`${TOP} [data-answer="yes"]`)]);

  // ---------- 5) Bekleme: başarı cümlesi DEĞİL; canlının açılışı değişmemiş ----------
  await page.waitForSelector('#adm-devir [data-devir-yenile-durum="yeniden-baslatma"]', { timeout: 180000 });
  const bekleme = await text(page, "#adm-devir [data-devir-yenile-bekleme]");
  alintila("v251-001-bekleme", bekleme);
  ok(bekleme === ACIK_BEKLEME, `bekleme cümlesi (istendi): ${bekleme}`);
  const beklemeKart = await text(page, '#adm-devir [data-devir-yenile-durum="yeniden-baslatma"]');
  ok(!beklemeKart.includes("Devir Yenilendi") && !KOD.test(beklemeKart), "bekleme anında 'Devir Yenilendi' yok, iç kod yok");
  ok(egeAcilisi().toplam === 2100, `bekleme anında canlının Ege açılışı HÂLÂ 2.100 (${JSON.stringify(egeAcilisi())})`);
  await shot("03-v251-001-bekleme");
  kapi.resolve();
  kapi = null;

  // ---------- 6) Yeniden başlatmadan sonra: aynı ekran 'Devir Yenilendi' + yenilenmiş Devir Raporu; açılış 2.300 ----------
  await page.waitForSelector('#adm-devir [data-devir-yenile-durum="done"]', { timeout: 180000 });
  ok(restarts === 2, `program yenileme için yeniden başladı (${restarts})`);
  const bitti = await text(page, '#adm-devir [data-devir-yenile-durum="done"]');
  alintila("v251-001-tamam", bitti.slice(0, 400));
  ok(bitti.includes("Düzeltilmiş açılışlar program açılırken devreye girdi.") && !KOD.test(bitti), "sonuç: 'program açılırken devreye girdi', iç kod yok");
  await page.waitForSelector("#adm-devir [data-devir-kalici-rapor] [data-devir-rapor] tbody tr", { timeout: 60000 });
  const rapor2 = await must("yenilenmiş rapor", api.get(`/api/admin/devir/rapor?company=sirket-001&year=${YIL}`));
  const satirSayisi = await page.$$eval("#adm-devir [data-devir-kalici-rapor] [data-devir-rapor] tbody tr", rows => rows.length);
  ok(satirSayisi === rapor2.rapor.rows.length && satirSayisi > 0 && rapor2.yedek !== rapor1.yedek, `yenilenmiş Devir Raporu ekranda ${satirSayisi} satır = API ${rapor2.rapor.rows.length} (yedek ${rapor1.yedek} → ${rapor2.yedek})`);
  const egeRapor = await page.$$eval("#adm-devir [data-devir-kalici-rapor] [data-devir-rapor] tbody tr", rows => rows.map(row => row.textContent.replace(/\s+/g, " ").trim()).filter(value => value.includes("Ege Mimarlık")));
  console.log(`RAPOR-EGE ${JSON.stringify({ tz: TZ, satirlar: egeRapor })}`);
  await shot("04-v251-001-yenilendi");
  const sonYenile = (await must("arşivler (sonra)", api.get("/api/admin/devir/archives"))).sonYenile;
  ok(sonYenile?.ok === true && String(sonYenile?.yil) === String(YIL), `sunucu: sonYenile ok (${JSON.stringify(sonYenile)})`);
  const ac = egeAcilisi();
  ok(ac.toplam === 2300 && ac.kalemler.includes(1200) && ac.kalemler.includes(600), `veri tabanı: yeni yılın Ege açılışı 2.300, fatura kalemleri 1.200 / 600 (${JSON.stringify(ac)})`);
  await fresh(page, `${BASE}/`);
  await page.waitForSelector("#hof-sidecard", { timeout: 60000 });
  await page.evaluate(id => HOF.accounts.open(id), ege);
  await page.waitForSelector(`${TOP} .hof-plans-entries tfoot .hof-cash-out`);
  const kart = await text(page, `${TOP} .hof-plans-entries tfoot .hof-cash-out`);
  ok(kart.includes("2.300,00"), `çalışma yılında Ege kartı: borç toplamı EKRANDA ${kart}`);
  await shot("05-v251-001-kart");
  ok(errors.length === 0, `sayfa hatası yok (${errors.join(" | ").slice(0, 300)})`);
} catch (error) {
  failed += 1;
  console.log(`  ✗ beklenmeyen: ${error.stack || error.message}`);
  await shot("hata").catch(() => {});
} finally {
  kapi?.resolve();
  await browser.close();
  await app?.close().catch(() => {});
  fs.rmSync(root, { recursive: true, force: true });
}
console.log(`\nsenaryo-d5t3-v251: ${passed} denetim geçti, ${failed} başarısız`);
process.exit(failed ? 1 : 0);
