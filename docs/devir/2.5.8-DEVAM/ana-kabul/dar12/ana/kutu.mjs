// Müşteri kutusunun listesi neden açılmadı? node kutu.mjs <ağaç> <tur> <yavaşlatma> <saat: sahte|gercek>
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
const [A, TUR = "40", YAVAS = "1", SAAT = "sahte"] = process.argv.slice(2);
const { createApp } = await import(`${A}/server/app.mjs`);
const { createClient, installPageClock } = await import(`${A}/test/helpers.mjs`);
const { chromium } = await import(`${A}/node_modules/playwright/index.mjs`);
const { escClose } = await import(`${A}/test/e2e/esc-kapat.mjs`);
const PASS = "Prova-Admin-2026!", NOW = "2026-10-08T12:00:00+03:00";
const root = mkdtempSync(path.join(tmpdir(), "kutu-"));
const app = createApp({ dataDir: path.join(root, "data"), backupDir: path.join(root, "backups"), logLevel: "warn", scheduleBackups: false, now: NOW, maxCompanies: 2, env: { HUKUK_ADMIN_PASSWORD: PASS, HUKUK_DATASET_AUTOSYNC: "0" }, license: { enforce: false, mode: "off" } });
const { port } = await app.listen(0, "127.0.0.1");
const BASE = `http://127.0.0.1:${port}`;
const browser = await chromium.launch();
const api = createClient(BASE);
await api.login("admin", PASS);
const un = r => (r.data && typeof r.data === "object" && "ok" in r.data ? r.data.data : r.data);
const a = un(await api.post("/api/workspace/accounts", { name: "Tedarikçi A", type: "supplier", registeredOn: "2026-09-01" }));
const context = await browser.newContext({ viewport: { width: 1440, height: 1000 }, locale: "tr-TR" });
const page = await context.newPage();
await page.route("**/*", r => (r.request().url().startsWith(BASE) ? r.continue() : r.abort()));
const clock = app.clock || { ms: () => Date.parse(NOW), isFixed: () => false };
if (SAAT === "sahte") await installPageClock(page, clock);
await page.goto(BASE, { waitUntil: "domcontentloaded" });
await page.evaluate(async p => { await fetch("/api/auth/login", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ username: "admin", password: p }) }); }, PASS).catch(() => null);
if (await page.$('input[type="password"]')) { await page.fill('input[name="username"], input[autocomplete="username"]', "admin").catch(() => null); await page.fill('input[type="password"]', PASS); await page.keyboard.press("Enter"); }
else await page.reload({ waitUntil: "domcontentloaded" });
await page.waitForSelector("#hof-sidecard [data-action=invoices]", { timeout: 30000 });
await page.waitForTimeout(2500);
const cdp = await context.newCDPSession(page);
await cdp.send("Emulation.setCPUThrottlingRate", { rate: Number(YAVAS) });
const istek = [];
page.on("request", r => r.url().includes("/accounts/search") && istek.push(["istek", Date.now(), decodeURIComponent(r.url().split("?")[1]).slice(0, 40)]));
page.on("response", r => r.url().includes("/accounts/search") && istek.push(["yanıt", Date.now(), r.status()]));
await page.evaluate(() => {
  window.__iz = [];
  for (const ad of ["focusin", "focusout", "input"]) document.addEventListener(ad, e => window.__iz.push([ad, Math.round(performance.now()), e.target.dataset?.f || (e.target.matches?.("[data-acc-query]") ? "CARİ" : e.target.className || e.target.tagName)]), true);
  new MutationObserver(ms => { for (const m of ms) { const l = m.target.closest?.(".hof-case-picker-list"); if (l) window.__iz.push(["liste", Math.round(performance.now()), `${l.hidden ? "kapalı" : "açık"} ${l.children.length}`]); } }).observe(document.body, { subtree: true, childList: true, attributes: true, attributeFilter: ["hidden"] });
});
const modal = ".hof-modal-backdrop.is-visible", inv = `${modal} .hof-invoices-modal`;
let iyi = 0, kotu = 0;
for (let t = 1; t <= Number(TUR); t += 1) {
  istek.length = 0; await page.evaluate(() => { window.__iz.length = 0; });
  await page.click("#hof-sidecard [data-action=invoices]");
  await page.waitForSelector(`${inv} [data-act="new"]`, { timeout: 30000 });
  await page.click(`${inv} [data-act="new"]`);
  await page.click(`${inv} [data-scenario="expense_purchase"]`);
  await page.waitForSelector(`${inv} [data-lines]`, { timeout: 30000 });
  await page.fill(`${inv} [data-f="number"]`, `AL-${t}`);
  const t0 = Date.now();
  await page.fill(`${inv} [data-acc-query]`, a.name);
  const v = await page.waitForSelector(`${inv} .hof-acc-picker li[data-id="${a.id}"]`, { timeout: 8000 }).then(() => true, () => false);
  if (v) { iyi += 1; if (process.env.IZ) console.log(t, Date.now() - t0); }
  else { kotu += 1; console.log(`TUR ${t} AÇILMADI`, JSON.stringify(istek.map(x => [x[0], x[1] - t0, x[2]])), JSON.stringify(await page.evaluate(() => window.__iz))); }
  for (let i = 0; i < 8 && (await page.$(modal)); i += 1) { await escClose(page); await page.waitForTimeout(300); const l = await page.$(`${modal}:last-of-type [data-answer="yes"]`); if (l) await l.click().catch(() => null); }
}
console.log(`açıldı ${iyi} · açılmadı ${kotu} · yavaşlatma ${YAVAS} · saat ${SAAT}`);
await browser.close(); await app.close?.();
process.exit(0);
