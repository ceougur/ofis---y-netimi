// G1c sondası (ana oturum): akan saat 20.01.2027 10:00; kapsayan kart 3 × 300 (ilk vade 15.01) + kilitli iade 300 (tam) ve 150 (kısmi, fatura 6 × 150);
// kendi kartı (fatura taksitli 3 × 300 ilk vade 01.02, kart tahsilatı 300) + kilitli iade 300 → '+ Tahsilat' formunun cümlesi, önerisi, kapsama notu, satırlar, Geciken.
// kullanım: DEPO=<kök> CIKTI=<klasör> node sonda.mjs
import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";
process.env.HUKUK_LICENSE_URL = "http://127.0.0.1:9";
const ROOT = path.resolve(process.env.DEPO);
const OUT = path.resolve(process.env.CIKTI);
fs.mkdirSync(OUT, { recursive: true });
const imp = rel => import(pathToFileURL(path.join(ROOT, rel)).href);
const { chromium } = await import(pathToFileURL(path.join(ROOT, "node_modules/playwright/index.mjs")).href);
const { boot, must } = await imp("test/banka-210-ortak.mjs");
const { installPageClock, ADMIN_PASSWORD } = await imp("test/helpers.mjs");
const MODAL = ".hof-modal-backdrop.is-visible";
const TOP = `${MODAL}:nth-last-child(1 of ${MODAL})`;
const pay = { cash: [], cheques: [], endorse: [], rest: "open" };
const norm = t => String(t || "").replace(/\s+/g, " ").trim();
const ctx = await boot({ now: "2027-01-20T10:00:00" });
const api = ctx.api;
async function kur(name, tur) {
  const C = (await must("cari", api.post("/api/workspace/accounts", { name, type: "customer", registeredOn: "2026-10-01" }))).id;
  const lines = tur === "kismi" ? [{ name: "Hizmet", qty: 6, unitPrice: 150, discountRate: 0, vatRate: 0 }] : [{ name: "Hizmet", qty: 3, unitPrice: 300, discountRate: 0, vatRate: 0 }];
  const kendi = tur === "kendi";
  const F = await must("f", api.post("/api/workspace/invoices", { kind: "sale", accountId: C, issueDate: "2026-12-01", lines, payment: kendi ? { ...pay, rest: "installments", installments: { count: 3, firstDue: "2027-02-01" } } : pay, force: true, cashForce: true }));
  const lineId = (await must("f", api.get(`/api/workspace/invoices/${F.id}`))).lines[0].id;
  let planId = F.planId || F.plan?.id;
  if (kendi) await must("kt", api.post(`/api/workspace/plans/${planId}/entries`, { kind: "in", amount: "300", method: "cash", date: "2026-12-10", cashForce: true }));
  else planId = (await must("k", api.post("/api/workspace/plans", { name: `${name} Kart`, registeredOn: "2026-12-02", total: "900,00", accountId: C, mode: "auto", count: "3", firstDue: "2027-01-15", coversBalance: true }))).id;
  return { C, F: F.id, lineId, planId };
}
const kartlar = { kapsayan: await kur("Kapsayan Tam", "tam"), kismi: await kur("Kapsayan Kısmi", "kismi"), kendi: await kur("Kendi Kart", "kendi") };
await must("kilit", api.put("/api/admin/period-lock", { lockedUntil: "2026-12-31", force: true }));
for (const c of Object.values(kartlar)) await must("iade", api.post("/api/workspace/invoices", { kind: "sale_return", accountId: c.C, originalId: c.F, issueDate: "2027-01-10", lines: [{ originLineId: c.lineId, qty: 1 }], payment: {}, force: true, cashForce: true }));
const browser = await chromium.launch();
const out = {};
const context = await browser.newContext({ viewport: { width: 1440, height: 1000 }, locale: "tr-TR", timezoneId: process.env.TZ || "Europe/Istanbul" });
const page = await context.newPage();
const hatalar = [];
page.on("pageerror", e => hatalar.push(String(e)));
await installPageClock(page, ctx.server.app.config.now);
await page.goto(`${ctx.server.base}/`);
await page.fill("#hof-auth input[name=username]", "admin");
await page.fill("#hof-auth input[name=password]", ADMIN_PASSWORD);
await Promise.all([page.waitForEvent("load"), page.click('#hof-auth button[type="submit"]')]);
await page.waitForFunction(() => Boolean(window.HOF?.plans?.open), null, { timeout: 60000 });
await page.waitForTimeout(800);
for (let i = 0; i < 4 && (await page.$(MODAL)); i++) { await page.keyboard.press("Escape"); await page.waitForTimeout(300); }
for (const [key, c] of Object.entries(kartlar)) {
  await page.evaluate(id => window.HOF.plans.open(id), c.planId);
  await page.waitForSelector(`${TOP} [data-act="pay"]`, { timeout: 30000 });
  await page.waitForTimeout(500);
  const kpi = norm(await page.locator(`${TOP} .hof-plans-kpis`).first().textContent());
  const rows = await page.$$eval(`${TOP} .hof-plan-items tbody tr`, l => l.map(tr => tr.textContent.replace(/\s+/g, " ").trim()));
  await page.click(`${TOP} [data-act="pay"]`);
  await page.waitForSelector(`${TOP} .hof-form input[name="amount"]`, { timeout: 15000 });
  await page.waitForTimeout(300);
  const text = norm(await page.locator(TOP).textContent());
  out[key] = { kpi, rows, deger: await page.inputValue(`${TOP} .hof-form input[name="amount"]`), cumle: text.slice(text.indexOf("Tahsilat Gir"), text.indexOf("Tutar seçilen")), not: Boolean(await page.$(`${TOP} [data-cover-note]`)) };
  await page.screenshot({ path: path.join(OUT, `${key}-form.png`) });
  for (let i = 0; i < 4 && (await page.$(MODAL)); i++) { await page.keyboard.press("Escape"); await page.waitForTimeout(300); const d = await page.$(`${TOP} button:has-text("Kaydetmeden Kapat")`); if (d) await d.click(); }
}
out.hatalar = hatalar;
console.log(JSON.stringify(out, null, 1));
await browser.close();
await ctx.server.close();
process.exit(0);
