// 2.5.1 KİLİT PAKETİ TUR 2 — BM (d) ekranı (2.5.0 KARARI 28 = A, AYNEN: "kilitli (ya da devredilmiş) dönemde bağsız ödemeyle kapanmış kalem, kilitten sonraki bağla yeniden açılmaz; bağ bağsız
// ödeme gibi dağılır ve program bunu kayıtta yazar"). Kullanıcı gözüyle, gerçek tıklama ve insan hızında (ders 12): Cari kartında kilitten sonra kilitli dönemdeki faturaya bağlı girilen tahsilatın
// satırı kısa cümleyle "faturaya yazılamayan kısmı"nı söyler; satırın "Faturaya Bağlı" bağlantısıyla açılan fatura kartının "Bu Faturayı Kapatanlar" bölümü aynı tutarı söyler; açık kalemler / Gecikmiş
// Borç kararın sayısı (S-T4-1 = A: 280,00 / 1.245,40; 10.01.2027'de gecikmiş 280,00). Veri programın KENDİ API'sinden (test/fixtures/kilit-siniflar.mjs sınıf a — tohum 11 eşdeğeri). Saat sahte ve
// sabit (ders 13); lisans servisi yok (ders 30); pencere seçicisi son görünen pencere (ders 39). DEPO=<kopya> ile başka kod kopyasına karşı koşulur (eski kod: not yok → kırmızı).
// Çalıştırma: node test/e2e/senaryo-kilit2-bag-izi-251.mjs   (CI listesine eklenecek — kilit paketi tur 2 raporu)
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { chromium } from "playwright";

process.env.HUKUK_LICENSE_URL ||= "http://127.0.0.1:9";
const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = process.env.DEPO ? path.resolve(process.env.DEPO) : path.resolve(HERE, "..", "..");
const imp = rel => import(pathToFileURL(path.join(ROOT, rel)).href);
const { boot, must } = await imp("test/banka-210-ortak.mjs");
const { installPageClock, ADMIN_PASSWORD } = await imp("test/helpers.mjs");
const { buildClasses } = await imp("test/fixtures/kilit-siniflar.mjs");

const OUT = path.join(HERE, "artifacts", "senaryo-kilit2-bag-izi-251");
fs.rmSync(OUT, { recursive: true, force: true });
fs.mkdirSync(OUT, { recursive: true });
const ctx = await boot({ now: { time: "2027-01-05T10:00:00+03:00", fixed: true } });
const ids = await buildClasses({ api: ctx.api, must, clock: iso => ctx.server.clock.set(iso), lock: true });
ctx.server.clock.set("2027-01-10T12:00:00+03:00");
const BASE = ctx.server.base;
const browser = await chromium.launch();
const errors = [];
let passed = 0;
let failed = 0;
const ok = (cond, what) => {
  if (cond) passed += 1;
  else failed += 1;
  console.log(`  ${cond ? "✓" : "✗"} ${what}`);
  return Boolean(cond);
};
let page = null;
let shotNo = 0;
const shot = async name => {
  shotNo += 1;
  await page.screenshot({ path: path.join(OUT, `${String(shotNo).padStart(2, "0")}-${name}.png`), fullPage: true });
};
const step = async (title, fn) => {
  console.log(`\n■ ${title}`);
  try {
    await fn();
  } catch (error) {
    failed += 1;
    console.log(`  ✗ beklenmeyen hata: ${error.stack || error.message}`);
    await shot("hata").catch(() => null);
  }
};
const MODAL = ".hof-modal-backdrop.is-visible";
const top = () => page.locator(`${MODAL}:nth-last-child(1 of ${MODAL})`);
const human = () => page.waitForTimeout(250);
const tl = text => String(text || "").replace(/\s+/g, " ");

try {
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 }, locale: "tr-TR", timezoneId: "Europe/Istanbul" });
  await context.addInitScript(() => document.addEventListener("DOMContentLoaded", () => document.head.appendChild(Object.assign(document.createElement("style"), { textContent: "#hof-license-bar,.hof-license-notice{display:none!important}" }))));
  page = await context.newPage();
  page.setDefaultTimeout(20000);
  page.on("pageerror", error => errors.push(error.message));
  await installPageClock(page, ctx.app.config.now);
  await page.goto(`${BASE}/`);
  await page.fill("#hof-auth input[name=username]", "admin");
  await page.fill("#hof-auth input[name=password]", ADMIN_PASSWORD);
  await Promise.all([page.waitForEvent("load"), page.click('#hof-auth button[type="submit"]')]);
  await page.waitForSelector("#hof-sidecard", { timeout: 60000 });
  await page.waitForFunction(() => Boolean(window.HOF?.accounts?.open && window.HOF?.invoices?.openDoc), null, { timeout: 30000 });
  await page.evaluate(() => localStorage.setItem(`hof-notices-off:${window.HOF.user.id}`, "1"));

  await step("Cari kartı: kilitten sonra bağlı girilen tahsilatın satırı faturaya yazılamayan kısmı söyler", async () => {
    await page.evaluate(id => window.HOF.accounts.open(id), ids.a);
    await page.waitForSelector(`${MODAL} [data-lock-cut="${ids.a_b}"]`, { timeout: 30000 });
    await human();
    const note = tl(await top().locator(`[data-lock-cut="${ids.a_b}"]`).textContent());
    ok(/^Bu tahsilatın ₺128,00 tutarındaki kısmı, bağlı olduğu fatura kilitli dönemde kapandığı için vadesi en önce gelen açık borca gitti\.$/.test(note), `satırın notu: "${note}"`);
    const others = await top().locator("[data-lock-cut]").count();
    ok(others === 1, `notu yalnız kesilen tahsilat taşır (${others})`);
    const text = tl(await top().textContent());
    ok(/Gecikmiş Borç/.test(text) && text.includes("₺280,00"), "Gecikmiş Borç ₺280,00 (S-T4-1 = A)");
    await shot("cari-karti");
    await top().locator(`[data-lock-cut="${ids.a_b}"]`).scrollIntoViewIfNeeded();
    await human();
    await shot("cari-karti-hareket-satiri");
  });

  await step("Fatura kartı: Bu Faturayı Kapatanlar'da bağlı olup yazılamayan tutar", async () => {
    await page.evaluate(id => window.HOF.invoices.openDoc(id), ids.a_f1);
    await page.waitForSelector(`${MODAL} .hof-inv-closers [data-lock-cut]`, { timeout: 30000 });
    await human();
    const note = tl(await top().locator(".hof-inv-closers [data-lock-cut]").textContent());
    ok(/^06\.01\.2027 tarihli .+ ₺128,00 bu faturaya bağlıydı; fatura kilitli dönemde kapandığı için bu tutar vadesi en önce gelen açık borca gitti\.$/.test(note), `fatura kartının notu: "${note}"`);
    const closers = tl(await top().locator(".hof-inv-closers ul").textContent());
    ok(!/₺128,00/.test(closers), "kapatanlar listesinde 128,00 yok (fatura kilit anındaki kapanışıyla)");
    await shot("fatura-karti");
  });

  await step("Kesinti olmayan carinin kartında not yok (ck — bağ açık kısımdan küçük)", async () => {
    await page.keyboard.press("Escape");
    await page.keyboard.press("Escape");
    await human();
    await page.evaluate(id => window.HOF.accounts.open(id), ids.ck);
    await page.waitForSelector(`${MODAL} tr`, { timeout: 30000 });
    await page.waitForTimeout(800);
    ok((await top().locator("[data-lock-cut]").count()) === 0, "not yok");
    await shot("kesintisiz-cari");
  });
  ok(errors.length === 0, `sayfa hatası yok (${errors.join(" | ").slice(0, 300)})`);
} finally {
  await browser.close();
  await ctx.server.close();
  console.log(`\n# tests ${passed + failed}\n# pass ${passed}\n# fail ${failed}`);
  process.exitCode = failed ? 1 : 0;
}
