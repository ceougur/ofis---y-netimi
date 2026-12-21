// dk-g1b ekran: kapsayan Mevcut Borç kartı 3×300 + kilitli iade 300 (a: form) ve kendi kartı (kart tahsilatı 300 + kilitli iade 300) gösterge satırı, geniş / dar ekran.
// kullanım: DEPO=<kök> CIKTI=<klasör> node c-ekran.mjs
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
const ctx = await boot({ now: process.env.AKAN ? "2027-01-20T10:00:00" : { time: "2027-01-20T10:00:00+03:00", fixed: true } });
const api = ctx.api;
async function kur(name, kendi, count) {
  const C = (await must("cari", api.post("/api/workspace/accounts", { name, type: "customer", registeredOn: "2026-10-01" }))).id;
  const F = await must("f", api.post("/api/workspace/invoices", { kind: "sale", accountId: C, issueDate: "2026-12-01", lines: [{ name: "Hizmet", qty: 3, unitPrice: 300, discountRate: 0, vatRate: 0 }], payment: kendi ? { ...pay, rest: "installments", installments: { count, firstDue: "2027-02-01" } } : pay, force: true, cashForce: true }));
  const lineId = (await must("f", api.get(`/api/workspace/invoices/${F.id}`))).lines[0].id;
  let planId = F.planId || F.plan?.id;
  if (kendi) await must("kt", api.post(`/api/workspace/plans/${planId}/entries`, { kind: "in", amount: "300", method: "cash", date: "2026-12-10", cashForce: true }));
  else planId = (await must("k", api.post("/api/workspace/plans", { name: `${name} Kart`, registeredOn: "2026-12-02", total: "900,00", accountId: C, mode: "auto", count: String(count), firstDue: process.env.ILKVADE || "2027-02-01", coversBalance: true }))).id;
  return { C, F: F.id, lineId, planId };
}
const a = await kur("Kapsayan Üç Taksit", false, 3);
const b = await kur("Kendi Kart İade", true, 3);
await must("kilit", api.put("/api/admin/period-lock", { lockedUntil: "2026-12-31", force: true }));
for (const c of [a, b]) await must("iade", api.post("/api/workspace/invoices", { kind: "sale_return", accountId: c.C, originalId: c.F, issueDate: "2027-01-10", lines: [{ originLineId: c.lineId, qty: 1 }], payment: {}, force: true, cashForce: true }));
const browser = await chromium.launch();
const out = {};
for (const [vw, w] of [["genis", 1440], ["dar", 600]]) {
  const context = await browser.newContext({ viewport: { width: w, height: 1000 }, locale: "tr-TR", timezoneId: process.env.TZ || "Europe/Istanbul" });
  const page = await context.newPage();
  await installPageClock(page, ctx.server.app.config.now);
  await page.goto(`${ctx.server.base}/`);
  await page.fill("#hof-auth input[name=username]", "admin");
  await page.fill("#hof-auth input[name=password]", ADMIN_PASSWORD);
  await Promise.all([page.waitForEvent("load"), page.click('#hof-auth button[type="submit"]')]);
  await page.waitForFunction(() => Boolean(window.HOF?.plans?.open), null, { timeout: 60000 });
  await page.waitForTimeout(800);
  for (let i = 0; i < 4 && (await page.$(MODAL)); i++) { await page.keyboard.press("Escape"); await page.waitForTimeout(300); }
  for (const [key, c] of [["kendi", b], ["kapsayan", a]]) {
    await page.evaluate(id => window.HOF.plans.open(id), c.planId);
    await page.waitForSelector(`${TOP} .hof-plans-kpis`, { timeout: 30000 });
    await page.waitForTimeout(500);
    const kpi = await page.$$eval(`${TOP} .hof-plans-kpis > div`, list => list.map(d => { const r = d.getBoundingClientRect(); const s = getComputedStyle(d); return { t: d.textContent.replace(/\s+/g, " ").trim(), x: Math.round(r.left), y: Math.round(r.top), w: Math.round(r.width), h: Math.round(r.height), border: s.border, radius: s.borderRadius, pad: s.padding, bg: s.backgroundColor, scrollW: d.scrollWidth, clientW: d.clientWidth }; }));
    const rows = await page.$$eval(`${TOP} .hof-plan-items tbody tr`, l => l.map(tr => tr.textContent.replace(/\s+/g, " ").trim()));
    const hare = norm(await page.locator(`${TOP} .hof-plan-section:has(h4:has-text("Hareketler"))`).first().textContent().catch(() => "?"));
    const docW = await page.evaluate(() => [document.documentElement.scrollWidth, document.documentElement.clientWidth]);
    await page.screenshot({ path: path.join(OUT, `${vw}-${key}-kart.png`) });
    out[`${vw}-${key}`] = { kpi, rows, hare, docW };
    if (vw === "genis" && key === "kapsayan") {
      await page.click(`${TOP} [data-act="pay"]`);
      await page.waitForSelector(`${TOP} .hof-form input[name="amount"]`, { timeout: 15000 });
      await page.waitForTimeout(300);
      out.form = { value: await page.inputValue(`${TOP} .hof-form input[name="amount"]`), intro: norm(await page.locator(`${TOP} .hof-modal-intro, ${TOP} p`).first().textContent().catch(() => "")), text: norm(await page.locator(TOP).textContent()).slice(0, 700), options: await page.$$eval(`${TOP} select[name="itemId"] option`, l => l.map(o => o.textContent)), cover: Boolean(await page.$(`${TOP} [data-cover-note]`)) };
      await page.screenshot({ path: path.join(OUT, `genis-kapsayan-form.png`) });
      await page.keyboard.press("Escape"); await page.waitForTimeout(300);
      const d = await page.$(`${TOP} button:has-text("Kaydetmeden Kapat"), ${TOP} button:has-text("Vazgeç ve Kapat")`); if (d) await d.click();
    }
    for (let i = 0; i < 4 && (await page.$(MODAL)); i++) { await page.keyboard.press("Escape"); await page.waitForTimeout(300); const d = await page.$(`${TOP} button:has-text("Kaydetmeden Kapat")`); if (d) await d.click(); }
  }
  await context.close();
}
console.log(JSON.stringify(out, null, 1));
await browser.close();
await ctx.server.close();
process.exit(0);
