// Kısa kullanım kılavuzunun iki görüntüsü: Gider Ödemesi formu (k41) ve Gelir Tablosu (k42). Sıfırdan kurulan geçici sunucu, uydurma örnek veri, sahte saat (ekran-cek.mjs ile aynı gün).
// Kullanım: node docs/kilavuz/ekran-gider-rapor.mjs [çıktı klasörü]   (sonra pdf-uret.mjs + pdf-denetle.mjs)
import { createRequire } from "node:module";
import { mkdtempSync, mkdirSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
const HERE = path.dirname(fileURLToPath(import.meta.url));
const R = path.resolve(HERE, "..", "..");
process.env.HUKUK_LICENSE_URL ||= "http://127.0.0.1:9";
const { chromium } = createRequire(`${R}/`)("playwright");
const { createApp } = await import(`${R}/server/app.mjs`);
const { installPageClock } = await import(`${R}/test/helpers.mjs`);
const OUT = process.argv[2] || path.join(HERE, "ekran");
mkdirSync(OUT, { recursive: true });
const root = mkdtempSync(path.join(tmpdir(), "kilavuz255-"));
const PASS = "Kilavuz-Admin-2026";
const app = createApp({ dataDir: path.join(root, "data"), backupDir: path.join(root, "b"), logLevel: "warn", scheduleBackups: false, now: "2026-10-08T12:00:00+03:00", env: { HUKUK_ADMIN_PASSWORD: PASS, HUKUK_DATASET_AUTOSYNC: "0" }, license: { enforce: false, machineId: "7f3a91c24be0d8567f3a91c24be0d856" } });
const { port } = await app.listen(0, "127.0.0.1");
const browser = await chromium.launch({ args: ["--lang=tr-TR"], env: { ...process.env, LANG: "tr_TR.UTF-8", LANGUAGE: "tr", LC_ALL: "tr_TR.UTF-8" } });
let code = 0;
try {
  const ctx = await browser.newContext({ viewport: { width: 1360, height: 980 }, locale: "tr-TR", timezoneId: "Europe/Istanbul", deviceScaleFactor: 1.5 });
  await ctx.addInitScript(() => { const st = document.createElement("style"); st.textContent = "#hof-license-bar,.hof-license-notice{display:none!important}"; document.addEventListener("DOMContentLoaded", () => document.head.appendChild(st)); });
  const page = await ctx.newPage();
  await installPageClock(page, app.config.now);
  await page.goto(`http://127.0.0.1:${port}/`);
  await page.fill("#hof-auth input[name=username]", "admin");
  await page.fill("#hof-auth input[name=password]", PASS);
  await Promise.all([page.waitForEvent("load"), page.click('#hof-auth button[type="submit"]')]);
  await page.waitForFunction(() => window.HOF?.accounts?.open);
  const W = "/api/workspace";
  const api = async (url, body, method = "POST") => {
    const res = await page.evaluate(async ([url, body, method]) => { const r = await fetch(url, { method, headers: { "content-type": "application/json" }, body: JSON.stringify(body) }); return { status: r.status, json: await r.json() }; }, [url, body, method]);
    if (res.status !== 200) throw new Error(`${method} ${url}: ${res.status} ${JSON.stringify(res.json).slice(0, 200)}`);
    return res.json.data ?? res.json;
  };
  const cari = async (name, type) => (await api(`${W}/accounts`, { name, type, registeredOn: "2026-01-02" })).id;
  const hareket = (id, kind, amount, date, ek = {}) => api(`${W}/accounts/${id}/entries`, { kind, amount: String(amount), date, method: "cash", similarOk: true, cashForce: true, ...ek });
  await api(`${W}/invoices/settings`, { bookType: "balance" }, "PUT");
  const [musteri, toptanci, evSahibi, calisan] = [await cari("Yıldız Koleji", "customer"), await cari("Deniz Yapı Malzemeleri", "supplier"), await cari("Ahmet Yılmaz (Ev Sahibi)", "other"), await cari("Kerem Yıldız", "other")];
  const masa = (await api(`${W}/stock`, { name: "Çalışma Masası", unit: "Adet", unitPrice: "2400", salePrice: "5200", openingQty: "10", openingDate: "2026-01-05" })).id;
  const kalem = (name, qty, unitPrice, ek = {}) => ({ name, qty, unitPrice, discountRate: 0, vatRate: 20, ...ek });
  for (const [no, gun, adet] of [["DY-104", "2026-03-04", 30], ["DY-187", "2026-06-10", 25]]) await api(`${W}/invoices`, { scenario: "goods_purchase", accountId: toptanci, number: no, issueDate: gun, pricesIncludeVat: false, lines: [kalem("Çalışma Masası", adet, 2400, { itemId: masa })], payment: { rest: "open" } });
  await api(`${W}/invoices`, { scenario: "expense_purchase", accountId: toptanci, number: "DY-201", issueDate: "2026-07-02", pricesIncludeVat: false, lines: [kalem("Reklam Broşürü", 1, 6500, { expenseCode: "marketing" })], payment: { rest: "open" } });
  for (const [gun, adet] of [["2026-03-20", 18], ["2026-05-14", 14], ["2026-09-08", 20]]) await api(`${W}/invoices`, { scenario: "goods_sale", accountId: musteri, issueDate: gun, lines: [kalem("Çalışma Masası", adet, 5200, { itemId: masa })], payment: { rest: "open" } });
  await hareket(musteri, "credit", 3500, "2026-09-15", { reason: "discount", note: "Dönem sonu iskontosu" });
  for (const ay of ["06", "07", "08", "09"]) {
    await hareket(evSahibi, "out", 9000, `2026-${ay}-05`, { expense: true, expenseCode: "rent", expenseDefault: true, note: "Dükkân kirası" });
    await hareket(calisan, "out", 22000, `2026-${ay}-28`, { expense: true, expenseCode: "salary", expenseDefault: true, note: "Maaş" });
  }
  const ust = ".hof-modal-backdrop.is-visible";
  const kutu = async sel => page.$$eval(sel, list => { const r = list.at(-1).getBoundingClientRect(); return { x: Math.max(0, r.x - 6), y: Math.max(0, r.y - 6), width: r.width + 12, height: r.height + 12 }; });
  const cek = async (ad, sel) => { await page.waitForTimeout(700); await page.evaluate(() => document.querySelectorAll(".hof-toast").forEach(node => node.remove())); await page.screenshot({ path: path.join(OUT, `${ad}.jpg`), type: "jpeg", quality: 84, clip: await kutu(sel) }); console.log("✓", ad); };

  // k41: ev sahibine kira — kutu ve Gider Türü hazır gelir.
  await page.evaluate(id => window.HOF.accounts.pay(id), evSahibi);
  await page.waitForSelector(`${ust} [name="expense"]`, { state: "attached" });
  await page.fill(`${ust} [name="amount"]`, "9.000");
  await page.fill(`${ust} [name="note"]`, "Ekim kirası").catch(() => null);
  await cek("k41-gider-odemesi", `${ust} .hof-modal`);
  await page.evaluate(() => document.querySelectorAll(".hof-modal-backdrop").forEach(node => node.remove()));

  // k42: Raporlar → Tüm Raporlar → Mali Tablolar → Gelir Tablosu.
  await page.reload();
  await page.waitForFunction(() => window.HOF?.accounts?.open);
  await page.evaluate(() => window.HOF.reportCenter.open("gelir-tablosu"));
  await page.waitForFunction(sel => document.querySelector(`${sel} [data-report="gelir-tablosu"]`)?.classList.contains("is-on") && document.querySelector(`${sel} [data-rc-main]`)?.getAttribute("aria-busy") === "false", ust, { timeout: 20000 });
  await cek("k42-gelir-tablosu", `${ust} .hof-modal`);
} catch (error) {
  console.error("✗", error.message);
  code = 1;
} finally {
  await browser.close();
  await app.close();
  rmSync(root, { recursive: true, force: true });
}
process.exit(code);
