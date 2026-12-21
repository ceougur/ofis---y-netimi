// dk-g1d — yorum (1): tahsilat formunun sınırı (collectLeft) ve önerisi HER yoldan, sınırın kartın kendi kalanından ayrıldığı veride.
// Veri programın kendi API'siyle; saat AKAN (config.now, 2027-01-20 10:00). Okuma (GET plans/:id) ↔ liste satırı (GET plans) ↔ cari özeti ↔ zil kalemi yan yana,
// sonra ekrandan: kart penceresi '+ Tahsilat', taksit satırı ₺, cari kartı '+ Tahsilat' seçicisi, zil 'Tahsilat Gir' (HOF.plans.pay — zilin run()'ı).
// Çalıştırma (ağacın kökünden): HUKUK_LICENSE_URL=http://127.0.0.1:9 PLAYWRIGHT_BROWSERS_PATH=/root/destek-ortam/pw-1194 node docs/kanit/2026-12-21/dk-g1d/yollar-ekran.mjs
import "../../../../test/fixtures/surec-saati-sabah.mjs";
import fs from "node:fs";
import path from "node:path";
import { chromium } from "playwright";
import { boot, must } from "../../../../test/banka-210-ortak.mjs";
import { installPageClock, ADMIN_PASSWORD } from "../../../../test/helpers.mjs";

process.env.HUKUK_LICENSE_URL = "http://127.0.0.1:9";
const OUT = process.env.CIKTI || "/root/destek-ortam/dk-g1d/ekran";
fs.mkdirSync(OUT, { recursive: true });
const MODAL = ".hof-modal-backdrop.is-visible";
const TOP = `${MODAL}:nth-last-child(1 of ${MODAL})`;
const pay = { cash: [], cheques: [], endorse: [], rest: "open" };
const norm = t => String(t || "").replace(/\s+/g, " ").trim();
const ctx = await boot({ now: "2027-01-20T10:00:00" });
const api = ctx.api;
const line = (qty, price) => [{ name: "Hizmet", qty, unitPrice: price, discountRate: 0, vatRate: 0 }];
async function kur(ad, { tur, count = 1, firstDue = "2027-01-15", iade = 1, bagsiz = 0, kartTahsil = 0 }) {
  const C = (await must("cari", api.post("/api/workspace/accounts", { name: ad, type: "customer", registeredOn: "2026-10-01" }))).id;
  const kendi = tur === "kendi";
  const F = await must("fatura", api.post("/api/workspace/invoices", { kind: "sale", accountId: C, issueDate: "2026-12-01", lines: line(3, 300), payment: kendi ? { ...pay, rest: "installments", installments: { count, firstDue } } : pay, force: true, cashForce: true }));
  const lineId = (await must("fatura", api.get(`/api/workspace/invoices/${F.id}`))).lines[0].id;
  let planId = F.planId || F.plan?.id;
  if (kendi && kartTahsil) await must("kart tahsilatı", api.post(`/api/workspace/plans/${planId}/entries`, { kind: "in", amount: String(kartTahsil), method: "cash", date: "2026-12-10", cashForce: true }));
  if (!kendi) planId = ((r) => r.id ?? r.plan?.id)(await must("Mevcut Borç kartı", api.post("/api/workspace/plans", { name: `${ad} Kart`, registeredOn: "2026-12-02", total: "900,00", accountId: C, mode: "auto", count: String(count), firstDue, coversBalance: true })));
  return { ad, C, F: F.id, lineId, planId, iade, bagsiz };
}
const cs = [
  await kur("Kapsayan Tek", { tur: "kapsayan", count: 1, firstDue: "2027-01-15" }),
  await kur("Kapsayan Üç", { tur: "kapsayan", count: 3, firstDue: "2026-12-15" }),
  await kur("Kapsayan Bağsız", { tur: "kapsayan", count: 1, firstDue: "2027-01-15", bagsiz: 100 }),
  await kur("Kendi Üç Yüz", { tur: "kendi", count: 3, firstDue: "2026-12-15", kartTahsil: 300 }),
  await kur("Kendi Sıfır", { tur: "kendi", count: 3, firstDue: "2026-12-15", kartTahsil: 300, iade: 2 }),
];
await must("kilit", api.put("/api/admin/period-lock", { lockedUntil: "2026-12-31", force: true }));
for (const c of cs) if (c.bagsiz) await must("bağsız", api.post(`/api/workspace/accounts/${c.C}/entries`, { kind: "in", amount: String(c.bagsiz), date: "2027-01-05", method: "cash", cashForce: true, similarOk: true }));
for (const c of cs) await must("iade", api.post("/api/workspace/invoices", { kind: "sale_return", accountId: c.C, originalId: c.F, issueDate: "2027-01-10", lines: [{ originLineId: c.lineId, qty: c.iade }], payment: {}, force: true, cashForce: true }));

// ---------- API yan yana ----------
const T = t => (t ? { collectLeft: t.collectLeft, own: t.ownRemaining, kalan: t.remaining, kuyruk: t.queueRemaining, toplam: t.total } : null);
const liste = await must("liste", api.get("/api/workspace/plans?status=all"));
const dues = await must("zil", api.get("/api/workspace/dues"));
const out = { tz: process.env.TZ || "(sistem)", bugun: ctx.server.clock?.ms ? new Date(ctx.server.clock.ms()).toISOString() : "", kartlar: [] };
for (const c of cs) {
  const okuma = await must("okuma", api.get(`/api/workspace/plans/${c.planId}`));
  const satir = (liste.plans || []).find(p => p.id === c.planId);
  const cari = await must("cari", api.get(`/api/workspace/accounts/${c.C}`));
  const ozet = cari.plans.find(p => p.id === c.planId);
  const zil = (dues.items || []).filter(i => i.planId === c.planId).map(i => ({ id: i.itemId, tutar: i.amount, vade: i.date || i.dueDate, etiket: i.label }));
  const db = ctx.store.get("SELECT COUNT(*) AS n, COALESCE(SUM(CASE WHEN kind='in' THEN amount ELSE 0 END),0) AS tahsil FROM plan_entries WHERE plan_id = ?", c.planId);
  out.kartlar.push({ ad: c.ad, planId: c.planId, okuma: T(okuma.totals), okumaOwnNext: okuma.ownNext ? [okuma.ownNext.remaining] : null, listeSatiri: T(satir?.totals), cariOzeti: T(ozet?.totals), zil, db, bakiye: cari.totals?.balance });
}
console.log("API", JSON.stringify(out, null, 1));

// ---------- Ekran ----------
const browser = await chromium.launch();
const context = await browser.newContext({ viewport: { width: 1440, height: 1000 }, locale: "tr-TR", timezoneId: process.env.TZ || "Europe/Istanbul" });
const page = await context.newPage();
await installPageClock(page, ctx.server.app.config.now);
const errors = [];
page.on("pageerror", e => errors.push(e.message));
await page.goto(`${ctx.server.base}/`);
await page.fill("#hof-auth input[name=username]", "admin");
await page.fill("#hof-auth input[name=password]", ADMIN_PASSWORD);
await Promise.all([page.waitForEvent("load"), page.click('#hof-auth button[type="submit"]')]);
await page.waitForFunction(() => Boolean(window.HOF?.accounts?.open && window.HOF?.plans?.pay), null, { timeout: 60000 });
await page.waitForTimeout(800);
const closeAll = async () => {
  for (let i = 0; i < 6 && (await page.$(MODAL)); i += 1) {
    await page.keyboard.press("Escape");
    await page.waitForTimeout(250);
    const d = await page.$(`${TOP} button:has-text("Kaydetmeden Kapat"), ${TOP} button:has-text("Vazgeç ve Kapat")`);
    if (d) await d.click();
  }
};
let n = 0;
const readForm = async name => {
  await page.waitForSelector(`${TOP} .hof-form input[name="amount"]`, { timeout: 15000 });
  await page.waitForTimeout(300);
  const text = norm(await page.locator(TOP).textContent());
  const value = await page.inputValue(`${TOP} .hof-form input[name="amount"]`);
  n += 1;
  const file = path.join(OUT, `${String(n).padStart(2, "0")}-${name}.png`);
  await page.screenshot({ path: file });
  return { oneri: value, cumle: text.slice(Math.max(0, text.indexOf("Tahsilat Gir")), Math.max(0, text.indexOf("Tutar seçilen")) || 260).slice(0, 260), not: norm(await page.locator(`${TOP} [data-cover-note]`).first().textContent({ timeout: 300 }).catch(() => "")), goruntu: file };
};
const ekran = [];
for (const c of cs) {
  const r = { ad: c.ad };
  try {
    await closeAll();
    await page.evaluate(id => window.HOF.plans.open(id), c.planId);
    await page.waitForSelector(`${TOP} [data-act="pay"]`, { timeout: 30000 });
    await page.waitForTimeout(400);
    r.pencereGosterge = norm(await page.locator(`${TOP} .hof-plans-kpis`).first().textContent()).slice(0, 200);
    await page.click(`${TOP} [data-act="pay"]`);
    r.kartPenceresi = await readForm(`${c.ad}-kart-tahsilat`);
    await closeAll();
    await page.evaluate(id => window.HOF.plans.open(id), c.planId);
    await page.waitForSelector(`${TOP} [data-act="pay"]`, { timeout: 30000 });
    await page.waitForTimeout(300);
    const btn = await page.$(`${TOP} [data-pay-item]`);
    if (btn) {
      await btn.click();
      r.satirDugmesi = await readForm(`${c.ad}-satir-dugmesi`);
    } else r.satirDugmesi = "düğme yok";
  } catch (e) {
    r.hataKart = String(e).slice(0, 200);
  }
  try {
    await closeAll();
    await page.evaluate(id => window.HOF.accounts.open(id), c.C);
    await page.waitForSelector(`${TOP} [data-entry="in"]`, { timeout: 30000 });
    await page.waitForTimeout(400);
    await page.click(`${TOP} [data-entry="in"]`);
    await page.waitForTimeout(800);
    const choice = await page.$(`${TOP} .hof-acc-choice[data-plan="${c.planId}"]`);
    if (choice) {
      r.secici = norm(await choice.textContent());
      await choice.click();
      r.cariKarti = await readForm(`${c.ad}-cari-secici`);
    } else {
      r.secici = "kart önerilmedi";
      r.cariKarti = { metin: norm(await page.locator(TOP).textContent()).slice(0, 120) };
    }
  } catch (e) {
    r.hataCari = String(e).slice(0, 200);
  }
  try {
    await closeAll();
    const item = await page.evaluate(async planId => {
      const res = await fetch("/api/workspace/dues", { credentials: "same-origin" });
      const body = await res.json();
      return (body.data.items || []).find(i => i.planId === planId) || null;
    }, c.planId);
    if (item) {
      await page.evaluate(it => window.HOF.plans.pay(it), item);
      r.zil = { kalemTutari: item.amount, ...(await readForm(`${c.ad}-zil`)) };
    } else r.zil = "zilde kalem yok";
  } catch (e) {
    r.hataZil = String(e).slice(0, 200);
  }
  ekran.push(r);
}
console.log("EKRAN", JSON.stringify(ekran, null, 1));
console.log("pageerror", JSON.stringify(errors));
await browser.close();
await ctx.server.close();
