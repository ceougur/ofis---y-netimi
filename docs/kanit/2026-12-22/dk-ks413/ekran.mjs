// (e) EKRAN: günlük akış arayüzden — taksitli fatura → kart seçilmeden 300 tahsilat → (API) Borç Yaz 1.000 → Satıştan İade 3 adet → kart penceresi, Taksitler listesi, cari kartı,
// Vade Takip, Ödeme Hatırlatma; sonra tahsilat silinir (05.04.2027). node ekran.mjs <kod klasörü> <ad>
import fs from "node:fs"; import path from "node:path"; import { pathToFileURL } from "node:url";
import { Dunya, W, KOD, ADMIN_PASSWORD } from "./ortak.mjs";
const { chromium } = await import(pathToFileURL(path.join(KOD, "node_modules/playwright/index.mjs")).href);
const { installPageClock } = await import(pathToFileURL(path.join(KOD, "test/helpers.mjs")).href);
const OUT = path.join(path.dirname(new URL(import.meta.url).pathname), "ekran", process.argv[3]); fs.mkdirSync(OUT, { recursive: true });
const MODAL = ".hof-modal-backdrop.is-visible", TOP = `${MODAL}:nth-last-child(1 of ${MODAL})`, inv = `${MODAL} .hof-invoices-modal`;
const d = new Dunya(); await d.ac(); d.gun("2026-12-20"); d.C = (await d.must("cari", "post", W("accounts"), { name: "Ekran Müşterisi", type: "customer", phone: "0532 100 00 01" })).id;
const b = await chromium.launch(); const hatalar = []; let ctx, page, n = 0;
const ac = async () => { await ctx?.close(); ctx = await b.newContext({ viewport: { width: 1440, height: 1000 }, locale: "tr-TR", timezoneId: "Europe/Istanbul" }); page = await ctx.newPage(); page.setDefaultTimeout(15000); await installPageClock(page, { ms: () => d.now().getTime(), fixed: false }); page.on("pageerror", e => hatalar.push(e.message)); await page.goto(`${d.server.base}/`); await page.fill("#hof-auth input[name=username]", "admin"); await page.fill("#hof-auth input[name=password]", ADMIN_PASSWORD); await Promise.all([page.waitForEvent("load"), page.click('#hof-auth button[type="submit"]')]); await page.waitForFunction(() => Boolean(window.HOF?.accounts?.open && window.HOF?.plans?.open)); await page.waitForTimeout(800); await kapa(); };
const kapa = async () => { for (let i = 0; i < 6 && (await page.$(MODAL)); i++) { await page.keyboard.press("Escape"); await page.waitForTimeout(250); const x = await page.$(`${TOP} [data-answer="discard"], ${TOP} [data-answer="no"]`); if (x) await x.click(); } };
const shot = async ad => { n++; const t = (await page.$eval(TOP, x => x.innerText).catch(() => "(pencere yok)")).replace(/[ \t]+/g, " ").replace(/\n+/g, " | "); console.log(`\n## ${ad}\n${t.slice(0, 2600)}`); await page.screenshot({ path: path.join(OUT, `${String(n).padStart(2, "0")}-${ad}.png`) }); };
const evet = async () => { for (let i = 0; i < 6; i++) { await page.waitForTimeout(300); const y = await page.$(`${TOP} [data-answer="yes"]`); if (y) { console.log("   soru:", (await page.$eval(TOP, x => x.innerText)).replace(/\s+/g, " ").slice(0, 300)); await y.click(); } } };
const cari = async () => { await kapa(); await page.evaluate(i => window.HOF.accounts.open(i), d.C); await page.waitForSelector(`${TOP} [data-act="edit"]`); await page.waitForTimeout(600); };
const kart = async () => { await kapa(); await page.evaluate(i => window.HOF.plans.open(i), plan); await page.waitForTimeout(1200); };
let plan = "", fid = "";
const bak = async ek => {
  await kart(); await shot(`${ek}-kart`);
  await kapa(); await page.click("#hof-sidecard [data-action=plans]"); await page.waitForSelector(`${TOP} .hof-tabs [data-status="all"]`); await page.click(`${TOP} .hof-tabs [data-status="all"]`); await page.waitForTimeout(700); await shot(`${ek}-taksitler`);
  await cari(); await shot(`${ek}-cari`);
  if (await page.$(`${TOP} [data-act="whatsapp"]`)) await page.click(`${TOP} [data-act="whatsapp"]`); else console.log("WhatsApp düğmesi yok"); await page.waitForTimeout(700); if (await page.$(`${TOP} [data-kind="message"]`)) { await page.click(`${TOP} [data-kind="message"]`); await page.waitForTimeout(900); const se = await page.$(`${TOP} select`); if (se) await se.selectOption("reminder").catch(() => null); else await page.click(`${TOP} button:has-text("Ödeme Hatırlatma")`).catch(() => null); await page.waitForTimeout(900); console.log("\n   MESAJ:", JSON.stringify(await page.$$eval(`${TOP} textarea`, x => x.map(y => y.value)))); } await shot(`${ek}-hatirlatma`);
  await kapa(); await page.evaluate(i => window.HOF.invoices.openDoc(i), fid); await page.waitForTimeout(1200); await shot(`${ek}-fatura`);
  await kapa(); await page.evaluate(() => window.HOF.overview.openReports("vade")); await page.waitForTimeout(1500); await shot(`${ek}-vade`); await kapa();
};
try {
  await ac(); await cari(); await page.click(`${TOP} [data-act="saleInvoice"]`); await page.waitForSelector(`${inv} .hof-inv-pick`); await page.click(`${inv} [data-scenario="service_sale"]`); await page.waitForSelector(`${inv} [data-lines]`);
  await page.fill(`${inv} [data-f="issueDate"]`, "2026-12-01"); await page.click(`${inv} [data-l="0"][data-f="name"]`); await page.keyboard.type("Bakım Hizmeti"); await page.keyboard.press("Tab");
  await page.fill(`${inv} [data-l="0"][data-f="qty"]`, "3"); await page.fill(`${inv} [data-l="0"][data-f="unitPrice"]`, "300"); await page.selectOption(`${inv} [data-l="0"][data-f="vatRate"]`, "0"); await page.waitForTimeout(900);
  await page.click(`${inv} [data-rest="installments"]`); await page.waitForTimeout(400); await page.fill(`${inv} [data-payf="installments.count"]`, "3"); await page.fill(`${inv} [data-payf="installments.firstDue"]`, "2027-02-01"); await page.waitForTimeout(500); await shot("1-fatura-formu");
  await page.click(`${inv} [data-act="issue"]`); await evet(); await page.waitForSelector(`${inv} .hof-inv-pills`);
  const f = (await d.api.get(W("invoices?limit=20"))).data.invoices[0]; fid = f.id; plan = (await d.api.get(W(`invoices/${fid}`))).data.planId; console.log("fatura", f.displayNo, f.tryPayable, "kart", Boolean(plan));
  await cari(); await page.click(`${TOP} [data-entry="in"]`); await page.waitForTimeout(700); await shot("2-tahsilat-sorusu"); const dis = await page.$(`${TOP} button:has-text("Taksit Dışı")`); if (dis) { await dis.click(); await page.waitForTimeout(500); }
  await page.fill(`${TOP} form input[name="amount"]`, "300"); await page.fill(`${TOP} form input[name="date"]`, "2026-12-10"); await page.click(`${TOP} form button[type="submit"]`); await evet();
  await d.tahsil("Diğer borç", 1000, "2026-12-11", "debt"); await bak("3-iadesiz");
  await kapa(); await page.evaluate(i => window.HOF.invoices.openDoc(i), fid); await page.waitForSelector(`${inv} [data-act="return"]`); await page.waitForTimeout(500); await page.click(`${inv} [data-act="return"]`); await page.waitForSelector(`${inv} [data-l="0"][data-f="qty"]`); await page.waitForTimeout(900); await shot("4-iade-formu"); await page.click(`${inv} [data-act="issue"]`); await evet(); await page.waitForTimeout(1200); await shot("5-iade-karti");
  await bak("6-iade"); await kart(); const t = await page.$(`${TOP} [data-entry="in"], ${TOP} button:has-text("+ Tahsilat")`); console.log("kartta + Tahsilat düğmesi:", Boolean(t)); 
  d.gun("2027-04-05"); const c = (await d.api.get(W(`accounts/${d.C}`))).data; const s = c.ledger.find(l => l.kind === "in" && Number(l.amount) === 300) || c.ledger.find(l => /Tahsil/.test(l.label || l.title || "")); console.log("sil", (await d.api.del(W(`accounts/${d.C}/entries/${s?.entryId || s?.id}?cashForce=1`))).status);
  await ac(); await bak("7-silindi");
} catch (e) { console.log("HATA", String(e.stack || e).slice(0, 700)); await shot("hata"); }
console.log("\nsayfa hataları:", JSON.stringify(hatalar)); await b.close(); await d.kapat();
