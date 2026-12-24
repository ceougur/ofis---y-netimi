// KDV payı kutusu işaretliyken tarih farklı hızlarda yazılır: işaret hangi hızda kalkar? node kutu-hiz.mjs <ağaç> <etiket>
import path from "node:path"; import { pathToFileURL } from "node:url";
const T = process.argv[2]; process.env.EKRAN_DIR = `/root/destek-ortam/ana-yk/ek-tmp/ekran-hiz-${process.argv[3]}`; const im = f => import(pathToFileURL(path.join(T, f)).href);
await im("test/fixtures/surec-saati-sabah.mjs"); const { UST, KART, W, ortam } = await im("test/e2e/gider-255-ortak.mjs");
const o = await ortam(`hiz-${process.argv[3]}`); const { api, must } = o; const KUTU = `${UST} [name="vatShare"]`;
const kur = async ad => { const id = await o.cari(ad, "customer"); await must("f", api.post(`${W}/invoices`, { kind: "sale", accountId: id, issueDate: "2026-10-03", lines: [{ name: "H", qty: 1, unitPrice: 5000, discountRate: 0, vatRate: 20 }], payment: { cash: [], cheques: [], endorse: [], rest: "open" }, force: true })); await must("ş", api.post(`${W}/accounts/${id}/doubtful`, { amount: "6000", date: "2026-10-10", reason: "lawsuit" })); return id; };
const HIZ = [180, 600, 680, 750, 800, 1000, 2000]; const C = await kur("Müşteri Hız"); const page = await o.giris();
await page.evaluate(() => { const b = Date.now(), t = performance.now(); Date.now = () => b + Math.round(performance.now() - t); });
const dur = () => page.waitForFunction(s => document.querySelector(`${s} [data-dbt-wo-hint]`)?.getAttribute("aria-busy") !== "true", UST, { timeout: 12000 });
for (const h of HIZ) {
  await o.kart(C); await page.click(`${KART} [data-dbt-act="writeoff"]`); await page.waitForSelector(`${UST} form [name="amount"]`); await page.waitForTimeout(300); await dur(); await page.click(KUTU);
  await page.focus(`${UST} [name="date"]`); await page.keyboard.type("1020", { delay: h }); await page.waitForTimeout(900); await page.keyboard.press("Tab"); await page.waitForTimeout(500); await dur();
  console.log(`tuşlar arası ${(h / 1000).toFixed(2)} sn → tarih ${await o.deger("date")} · işaret ${(await page.$eval(KUTU, n => n.checked)) ? "DURUYOR" : "KALKTI"}`);
  for (let i = 0; i < 3; i += 1) await o.kapat().catch(() => null);
}
process.exit(0);
