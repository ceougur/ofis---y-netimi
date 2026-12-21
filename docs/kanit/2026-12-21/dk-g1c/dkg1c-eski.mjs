// dk-g1c (d) — eski sürüm verisi: v2.5.2'nin GERÇEK koduyla (API'den) yazılan veri, t253-g1b-aday ve t253-g1c-aday ile açılır; kart penceresi + '+ Tahsilat' formu.
// MODE=yaz DEPO=<v2.5.2 kopyası> DATA=<klasör> node dkg1c-eski.mjs <kimlik.json>
// MODE=oku DEPO=<kopya> DATA=<klasörün KOPYASI> node dkg1c-eski.mjs <kimlik.json> <çıktı.json>
import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";

process.env.HUKUK_LICENSE_URL = "http://127.0.0.1:9";
const ROOT = path.resolve(process.env.DEPO);
const DATA = path.resolve(process.env.DATA);
const imp = rel => import(pathToFileURL(path.join(ROOT, rel)).href);
await imp("test/fixtures/surec-saati-sabah.mjs");
const { boot } = await imp("test/banka-210-ortak.mjs");
const NOW = "2027-01-20T10:00:00";
const pay = { cash: [], cheques: [], endorse: [], rest: "open" };
const must = async (label, p) => {
  const r = await p;
  if (r.status !== 200) throw new Error(`${label}: ${r.status} ${JSON.stringify(r.data).slice(0, 400)}`);
  return r.data;
};
const IDS = process.argv[2];
if (process.env.MODE === "yaz") {
  const S = await boot({ now: NOW, dataDir: path.join(DATA, "data"), backupDir: path.join(DATA, "backups") });
  const api = S.api;
  const ids = { commit: ROOT };
  try {
    const cari = async ad => (await must("cari", api.post("/api/workspace/accounts", { name: ad, type: "customer", registeredOn: "2026-10-01" }))).id;
    // (a) kapsayan Mevcut Borç kartı 3 × 300 + kilit 31.12 + kilitten sonra iade 300
    const C1 = await cari("Eski Kapsayan");
    const F1 = await must("fatura", api.post("/api/workspace/invoices", { kind: "sale", accountId: C1, issueDate: "2026-12-01", lines: [{ name: "Hizmet", qty: 3, unitPrice: 300, discountRate: 0, vatRate: 0 }], payment: pay, force: true, cashForce: true }));
    const L1 = (await must("fatura", api.get(`/api/workspace/invoices/${F1.id}`))).lines[0].id;
    const P1 = await must("kart", api.post("/api/workspace/plans", { name: "Eski Kapsayan Kart", registeredOn: "2026-12-02", total: "900,00", accountId: C1, mode: "auto", count: "3", firstDue: "2027-01-15", coversBalance: true }));
    ids.kapsayan = P1.id ?? P1.plan?.id;
    // (b) kendi fatura kartı + faturasız stok iadesi 300 (iade / değersiz sınıfı)
    const goods = await must("mal", api.post("/api/workspace/stock", { kind: "goods", code: "MAL-ESKI", name: "Eski Malı", unit: "Adet", openingQty: "100", salePrice: "100" }));
    const C2 = await cari("Eski Stok");
    const F2 = await must("fatura", api.post("/api/workspace/invoices", { kind: "sale", accountId: C2, issueDate: "2026-12-01", lines: [{ name: "Hizmet", qty: 3, unitPrice: 300, discountRate: 0, vatRate: 0 }], payment: { ...pay, rest: "installments", installments: { count: 3, firstDue: "2027-01-05" } }, force: true, cashForce: true }));
    ids.stok = F2.planId || F2.plan?.id;
    await must("kilit", api.put("/api/admin/period-lock", { lockedUntil: "2026-12-31", force: true }));
    await must("iade", api.post("/api/workspace/invoices", { kind: "sale_return", accountId: C1, originalId: F1.id, issueDate: "2027-01-10", lines: [{ originLineId: L1, qty: 1 }], payment: {}, force: true, cashForce: true }));
    await must("stok iadesi", api.post(`/api/workspace/stock/${goods.id}/moves`, { kind: "in", qty: "1", unitPrice: "300", pay: "account", accountId: C2, date: "2027-01-12", reason: "return" }));
    const v = await must("kart", api.get(`/api/workspace/plans/${ids.kapsayan}`));
    ids.v252 = { kapsayan: { totals: v.totals, items: v.items.map(r => `${r.no}:${r.remaining}:${r.paid}:${r.state}`) } };
  } finally {
    await S.server.close();
  }
  fs.writeFileSync(IDS, JSON.stringify(ids, null, 1));
  console.log("yazıldı", IDS);
} else {
  const { chromium } = await import(pathToFileURL(path.join(ROOT, "node_modules/playwright/index.mjs")).href);
  const { installPageClock, ADMIN_PASSWORD } = await imp("test/helpers.mjs");
  const ids = JSON.parse(fs.readFileSync(IDS, "utf8"));
  const OUT = process.argv[3];
  const MODAL = ".hof-modal-backdrop.is-visible";
  const TOP = `${MODAL}:nth-last-child(1 of ${MODAL})`;
  const norm = t => String(t || "").replace(/\s+/g, " ").trim();
  const S = await boot({ now: NOW, dataDir: path.join(DATA, "data"), backupDir: path.join(DATA, "backups") });
  const browser = await chromium.launch();
  const out = { depo: ROOT, tz: process.env.TZ || "", cases: {} };
  try {
    const context = await browser.newContext({ viewport: { width: 1440, height: 1000 }, locale: "tr-TR", timezoneId: process.env.TZ || "Europe/Istanbul" });
    const page = await context.newPage();
    await installPageClock(page, S.server.app.config.now);
    page.on("pageerror", e => (out.pageErrors ||= []).push(e.message));
    await page.goto(`${S.server.base}/`);
    await page.fill("#hof-auth input[name=username]", "admin");
    await page.fill("#hof-auth input[name=password]", ADMIN_PASSWORD);
    await Promise.all([page.waitForEvent("load"), page.click('#hof-auth button[type="submit"]')]);
    await page.waitForFunction(() => Boolean(window.HOF?.plans?.open), null, { timeout: 60000 });
    await page.waitForTimeout(800);
    for (let i = 0; i < 4 && (await page.$(MODAL)); i += 1) { await page.keyboard.press("Escape"); await page.waitForTimeout(250); }
    for (const name of ["kapsayan", "stok"]) {
      const p = await must("kart", S.api.get(`/api/workspace/plans/${ids[name]}`));
      await page.evaluate(id => window.HOF.plans.open(id), ids[name]);
      await page.waitForSelector(`${TOP} [data-act="pay"]`, { timeout: 30000 });
      await page.waitForTimeout(400);
      const kpi = norm(await page.locator(`${TOP} .hof-plans-kpis`).first().textContent());
      const rows = await page.$$eval(`${TOP} .hof-plan-items tbody tr`, list => list.map(tr => tr.textContent.replace(/\s+/g, " ").trim()));
      await page.click(`${TOP} [data-act="pay"]`);
      await page.waitForSelector(`${TOP} .hof-form input[name="amount"]`, { timeout: 15000 });
      await page.waitForTimeout(300);
      const text = norm(await page.locator(TOP).textContent());
      const sentence = text.slice(text.indexOf("Tahsilat Gir"), text.indexOf("Tutar seçilen"));
      const value = await page.inputValue(`${TOP} .hof-form input[name="amount"]`);
      const note = norm(await page.locator(`${TOP} [data-cover-note]`).first().textContent({ timeout: 500 }).catch(() => ""));
      await page.screenshot({ path: OUT.replace(/\.json$/, `-${name}.png`) }).catch(() => null);
      out.cases[name] = { totals: { total: p.totals.total, paid: p.totals.paid, returned: p.totals.returned, remaining: p.totals.remaining, ownRemaining: p.totals.ownRemaining, collectLeft: p.totals.collectLeft, overdue: p.totals.overdue }, items: p.items.map(r => `${r.no}:rem${r.remaining}/own${r.ownRemaining}:paid${r.paid}:ret${r.returned}:${r.state}`), kpi, rows, sentence, value, note };
      for (let i = 0; i < 4 && (await page.$(MODAL)); i += 1) { await page.keyboard.press("Escape"); await page.waitForTimeout(250); }
    }
  } catch (e) {
    out.fatal = String(e?.stack || e).split("\n").slice(0, 4).join(" | ");
  } finally {
    await browser.close();
    await S.server.close();
    fs.writeFileSync(OUT, JSON.stringify(out, null, 1));
    console.log("yazıldı", OUT, out.fatal || "");
  }
}
