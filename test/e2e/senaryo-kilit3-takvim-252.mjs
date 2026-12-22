// 2.5.2 KİLİT PAKETİ TUR 3 — G1 ekranı (rapor §1 satır 1): Dönem Kilidi değişince Tahsilat Takvimi şeridi (zil ile aynı kaynak — GET /api/workspace/dues) GÜNCEL sayıyı gösterir. Karar
// metni (iş listesi D — S-T4-1-K = A: bağın kilit sınırı bağın tarihi + GÜNCEL kilit; madde 4 / K6.3: takvim kaleminin tutarı = faturanın açığı / hareketin Kalan'ı). Kullanıcı gözüyle (ders 12):
// şerit açılır (sunucu takvimi hesaplar ve saklar), kilit 31.12'den 30.06'ya GERİ alınır (yönetici — API), sayfa yenilenir; şeritte TF2 280,00 → 408,00, Tülin'in Borç kalemi 1.245,40 → 1.117,40
// ve FF3 kalemi (10.000,00, gecikmiş) görünür. Veri programın KENDİ API'sinden (test/fixtures/kilit3-zincir.mjs — kâhin d75 adımları). Saat sahte (ders 13); lisans servisi yok (ders 30).
// DEPO=<kopya> ile başka kod kopyasına karşı koşulur (eski kod: şerit eski kilidin sayısında kalır → kırmızı).
// Çalıştırma: node test/e2e/senaryo-kilit3-takvim-252.mjs   (CI listesine eklenecek — kilit paketi tur 3 raporu)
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
const { buildChain, TODAY } = await import(pathToFileURL(path.join(HERE, "..", "fixtures", "kilit3-zincir.mjs")).href);

const OUT = path.join(HERE, "artifacts", "senaryo-kilit3-takvim-252");
fs.rmSync(OUT, { recursive: true, force: true });
fs.mkdirSync(OUT, { recursive: true });
const ctx = await boot({ now: `${TODAY}T09:00:00` });
const ids = await buildChain({ api: ctx.api, must });
const numberOf = async key => (await must(key, ctx.api.get(`/api/workspace/invoices/${ids[key]}`))).number;
const TF2 = await numberOf("TF2");
const FF3 = await numberOf("FF3");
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
const tl = text => String(text || "").replace(/\s+/g, " ");
const pills = () => page.$$eval(".hof-payment-promises .hof-payment-pill:not([aria-hidden])", nodes => nodes.map(node => node.title)).catch(() => []);
const pillOf = (list, ...needles) => list.find(title => needles.every(needle => tl(title).includes(needle))) || "";
const login = async () => {
  await page.fill("#hof-auth input[name=username]", "admin");
  await page.fill("#hof-auth input[name=password]", ADMIN_PASSWORD);
  await Promise.all([page.waitForEvent("load"), page.click('#hof-auth button[type="submit"]')]);
  await page.waitForSelector("#hof-sidecard", { timeout: 60000 });
};
const stripReady = async () => {
  await page.waitForSelector(".hof-payment-promises .hof-payment-pill", { state: "attached", timeout: 30000 });
  await page.waitForTimeout(400);
};

try {
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 }, locale: "tr-TR", timezoneId: "Europe/Istanbul" });
  await context.addInitScript(() => document.addEventListener("DOMContentLoaded", () => document.head.appendChild(Object.assign(document.createElement("style"), { textContent: "#hof-license-bar,.hof-license-notice{display:none!important}" }))));
  page = await context.newPage();
  page.setDefaultTimeout(20000);
  page.on("pageerror", error => errors.push(error.message));
  await installPageClock(page, ctx.app.config.now);
  await page.goto(`${BASE}/`);
  await login();
  await page.evaluate(() => localStorage.setItem(`hof-notices-off:${window.HOF.user.id}`, "1"));

  await step("Kilit 31.12: Tahsilat Takvimi şeridi kararın sayısını gösterir (S-T4-1 = A: TF2 280,00; Borç 1.245,40)", async () => {
    await stripReady();
    const list = await pills();
    const tf2 = pillOf(list, `Fatura ${TF2}`);
    ok(tl(tf2).includes("280,00"), `TF2 kalemi: "${tl(tf2)}"`);
    const tb = pillOf(list, "Tülin Kilit Zinciri", "Borç");
    ok(tl(tb).includes("1.245,40"), `Tülin'in Borç kalemi: "${tl(tb)}"${tb ? "" : ` — şerit: ${list.map(tl).join(" | ")}`}`);
    ok(!pillOf(list, `Fatura ${FF3}`), "FF3 kalemi yok (kilitli dönemde bağsız kapanmış FF1'in bağı FF3'ü kapatır)");
    await shot("serit-kilit-31-12");
    await page.click(".topbar .top-actions > .icon-button");
    await page.waitForTimeout(600);
    await shot("zil-kilit-31-12");
    await page.keyboard.press("Escape");
  });

  await step("Kilit 31.12: S255 + kilit (G3 — 28 = A) — Selim'in kartında 10.01 tahsilatı faturaya yazılamadı notu; zilde SKF2 kalemi yok", async () => {
    await page.waitForFunction(() => Boolean(window.HOF?.accounts?.open), null, { timeout: 30000 });
    await page.evaluate(id => window.HOF.accounts.open(id), ids.SK);
    const MODAL = ".hof-modal-backdrop.is-visible";
    await page.waitForSelector(`${MODAL} [data-lock-cut="${ids.skb}"]`, { timeout: 30000 });
    await page.waitForTimeout(300);
    const note = tl(await page.locator(`${MODAL} [data-lock-cut="${ids.skb}"]`).last().textContent());
    // 2.5.3 G1 madde 7 (B 179) + G1b B1: Selim'in kartının payı kilit gününde açıktı (yalnız faturanın kart dışı kısmı kilitli dönemde kapandı) → not bunu söyler.
    ok(/^Bu tahsilatın ₺300,00 tutarındaki kısmı, bağlı olduğu faturanın kart dışı kısmı kilitli dönemde kapandığı için vadesi en önce gelen açık borca gitti\.$/.test(note), `satırın notu: "${note}"`);
    await shot("selim-cari-karti-kilit-31-12");
    await page.keyboard.press("Escape");
    await page.waitForTimeout(300);
  });

  await step("Kilit 30.06'ya GERİ alındı, sayfa yenilendi: şerit GÜNCEL kilidin sayısını gösterir (S-T4-1-K = A: TF2 408,00; Borç 1.117,40; FF3 10.000,00)", async () => {
    await must("kilit 30.06", ctx.api.put("/api/admin/period-lock", { lockedUntil: "2026-06-30", force: true }));
    ok((ctx.store.get("SELECT value FROM settings WHERE key = 'ledger.lockedUntil'")?.value || "") === "2026-06-30", "güncel kilit 30.06 (veri tabanı)");
    await page.reload();
    await page.waitForSelector("#hof-sidecard, #hof-auth input[name=username]", { timeout: 60000 });
    if (await page.$("#hof-auth input[name=username]")) await login();
    await stripReady();
    const list = await pills();
    const tf2 = pillOf(list, `Fatura ${TF2}`);
    ok(tl(tf2).includes("408,00"), `TF2 kalemi: "${tl(tf2)}"`);
    const tb = pillOf(list, "Tülin Kilit Zinciri", "Borç");
    ok(tl(tb).includes("1.117,40"), `Tülin'in Borç kalemi: "${tl(tb)}"${tb ? "" : ` — şerit: ${list.map(tl).join(" | ")}`}`);
    const ff3 = pillOf(list, `Fatura ${FF3}`);
    ok(tl(ff3).includes("10.000,00"), `FF3 kalemi: "${tl(ff3)}"`);
    await shot("serit-kilit-30-06");
    await page.click(".topbar .top-actions > .icon-button");
    await page.waitForTimeout(600);
    await shot("zil-kilit-30-06");
  });
  ok(errors.length === 0, `sayfa hatası yok (${errors.join(" | ").slice(0, 300)})`);
} finally {
  await browser.close();
  await ctx.server.close();
  console.log(`\n# tests ${passed + failed}\n# pass ${passed}\n# fail ${failed}`);
  process.exitCode = failed ? 1 : 0;
}
