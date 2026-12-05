// D4c TUR 4 (sürdürme) — İş 6 ekran kanıtı: KDV Mahsup Fişi penceresinde 'önceki yıl mahsupsuz' cümlesi (yalnız devirli + Kasım 2025 mahsupsuz)
// ve Aralık 2026 (devredilmiş yıl) seçiliyken düğmenin pasif nedeni. Veri programın KENDİ API'siyle (test/devir-d4c4-kdv.test.mjs'in world'ü AYNEN).
// Kullanım: TZ=<tz> TMPDIR=/dev/shm/d4c4-tmp HUKUK_LICENSE_URL=http://127.0.0.1:9 PLAYWRIGHT_BROWSERS_PATH=... node ekran-kdv.mjs <kök> <çıktı klasörü>
import path from "node:path";
import { mkdirSync, writeFileSync } from "node:fs";
import { pathToFileURL } from "node:url";

const ROOT = path.resolve(process.argv[2]);
const OUT = path.resolve(process.argv[3]);
mkdirSync(OUT, { recursive: true });
const imp = rel => import(pathToFileURL(path.join(ROOT, rel)).href);
await imp("test/fixtures/surec-saati-sabah.mjs");
const { boot, must } = await imp("test/banka-210-ortak.mjs");
const { K, NOW } = await imp("test/fixtures/devir-d4b1-ortak.mjs");
const { devirliKur } = await imp("test/fixtures/devir-d4a-yeni-yil.mjs");
const { ADMIN_PASSWORD, installPageClock } = await imp("test/helpers.mjs");
const { chromium } = await import(pathToFileURL("/home/user/ofis---y-netimi/node_modules/playwright/index.mjs").href);

async function world(api) {
  const c = (await must("müşteri", api.post("/api/workspace/accounts", { name: "KDV Müşterisi", type: "customer" }))).id;
  const s = (await must("tedarikçi", api.post("/api/workspace/accounts", { name: "KDV Tedarikçisi", type: "supplier" }))).id;
  const inv = (kind, accountId, number, issueDate, price) =>
    must(`${kind} ${number}`, api.post("/api/workspace/invoices", { kind, accountId, number, issueDate, lines: [{ name: "Hizmet", qty: 1, unitPrice: price, discountRate: 0, vatRate: 20 }], payment: { cash: [], cheques: [], endorse: [], rest: "open" }, force: true }));
  await inv("sale", c, "S-2511", "2025-11-10", 1000);
  await inv("sale", c, "S-2612", "2026-12-05", 2000);
  await inv("purchase", s, "A-2612", "2026-12-20", 4000);
  await must("Aralık mahsup", api.post("/api/workspace/tax/vat-offset", { month: "2026-12" }));
}

const MODAL = ".hof-modal-backdrop.is-visible";
const sonuc = {};
const side = await boot({ now: NOW });
await world(side.api);
const devirli = await devirliKur(side, { K, now: NOW });
const browser = await chromium.launch();
try {
  for (const [ad, srv] of [["devirsiz", side.server], ["devirli", devirli.server]]) {
    const ctx = await browser.newContext({ viewport: { width: 1440, height: 1000 }, locale: "tr-TR", timezoneId: process.env.TZ || "Europe/Istanbul" });
    const page = await ctx.newPage();
    const hatalar = [];
    page.on("pageerror", e => hatalar.push(String(e)));
    await installPageClock(page, srv.app.config.now);
    await page.goto(`${srv.base}/`);
    await page.fill("#hof-auth input[name=username]", "admin");
    await page.fill("#hof-auth input[name=password]", ADMIN_PASSWORD);
    await Promise.all([page.waitForEvent("load"), page.click('#hof-auth button[type="submit"]')]);
    await page.waitForSelector("#hof-sidecard", { timeout: 60000 });
    // Raporlar → Tüm Raporlar → KDV Özeti → KDV Mahsup Fişi Oluştur (kullanıcının yolu)
    await page.click('#hof-sidecard [data-action="analytics"]');
    await page.waitForSelector(`${MODAL} .hof-rep-tab[data-tab="all"]`);
    await page.click(`${MODAL} .hof-rep-tab[data-tab="all"]`);
    await page.waitForSelector(`${MODAL} [data-rc-list] [data-report="kdv-ozeti"]`);
    await page.click(`${MODAL} [data-rc-list] [data-report="kdv-ozeti"]`);
    await page.waitForSelector(`${MODAL} [data-rc-action="vat-offset"]`, { timeout: 20000 });
    await page.click(`${MODAL} [data-rc-action="vat-offset"]`);
    await page.waitForSelector("[data-vat-root] [data-vat-month]");
    await page.waitForFunction(() => !/Hazırlanıyor/.test(document.querySelector("[data-vat-root]")?.textContent || ""));
    // Aralık 2026'yı seç (devirli dosyada devredilmiş yıl; devirsizde zaten mahsup edildi)
    await page.selectOption("[data-vat-root] [data-vat-month]", "2026-12");
    await page.waitForTimeout(800);
    await page.waitForFunction(() => !/Hazırlanıyor/.test(document.querySelector("[data-vat-root]")?.textContent || ""));
    const old = await page.$eval("[data-vat-root]", r => r.querySelector("[data-vat-old]")?.textContent.trim() || "");
    const uyarilar = await page.$$eval("[data-vat-root] .hof-tax-warn, [data-vat-root] .hof-modal-error, [data-vat-root] .hof-form-error", els => els.map(e => e.textContent.trim()));
    const dugmeler = await page.$$eval("[data-vat-root] button, .hof-modal-backdrop.is-visible .hof-modal-foot button", els => els.map(b => ({ yazi: b.textContent.trim(), pasif: b.disabled })));
    await page.screenshot({ path: path.join(OUT, `kdv-mahsup-${ad}-aralik.png`) });
    // Kasım 2026 (yeni yıl öncesi değil; devirli dosyada da devredilmiş yıl) — ikinci okuma yok; Ocak 2027 yok (bugün 05.01.2027, ay bitmedi)
    sonuc[ad] = { cumle: old, uyarilar, dugmeler, sayfaHatasi: hatalar };
    await ctx.close();
  }
} finally {
  await browser.close();
  await devirli.server.close().catch(() => {});
  await side.server.close().catch(() => {});
}
writeFileSync(path.join(OUT, "sonuc.json"), JSON.stringify(sonuc, null, 2));
console.log(JSON.stringify(sonuc, null, 2));
const ok = !sonuc.devirsiz.cumle && /Kasım 2025/.test(sonuc.devirli.cumle) && !sonuc.devirli.sayfaHatasi.length && !sonuc.devirsiz.sayfaHatasi.length;
console.log(ok ? "EKRAN-KDV: GEÇTİ (cümle yalnız devirli dosyada)" : "EKRAN-KDV: BAŞARISIZ");
process.exit(ok ? 0 : 1);
