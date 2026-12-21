// dk-g1c dar kontrol betiği — kart penceresinin '+ Tahsilat' / 'Tahsilatı Düzelt' formundaki tanıtım cümlesi; DEPO=<kod kopyası> ile t253-g1b-aday ve t253-g1c-aday yan yana.
// AKAN saat 20.01.2027 10:00 (ders 13 / 14); lisans servisi yok (ders 30). Her durumda: API (kart toplamları + sıradaki taksitin satır alanları) + ekrandan form cümlesi, önerilen tutar, kapsama notu.
// Çalıştırma: DEPO=<kopya> TZ=<tz> node dkg1c-form.mjs <çıktı.json>
import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";

process.env.HUKUK_LICENSE_URL = "http://127.0.0.1:9";
const ROOT = path.resolve(process.env.DEPO);
const imp = rel => import(pathToFileURL(path.join(ROOT, rel)).href);
await imp("test/fixtures/surec-saati-sabah.mjs");
const { chromium } = await import(pathToFileURL(path.join(ROOT, "node_modules/playwright/index.mjs")).href);
const { boot } = await imp("test/banka-210-ortak.mjs");
const { installPageClock, ADMIN_PASSWORD } = await imp("test/helpers.mjs");
const OUTFILE = process.argv[2];
const SHOTS = OUTFILE.replace(/\.json$/, "-shots");
fs.mkdirSync(SHOTS, { recursive: true });
const MODAL = ".hof-modal-backdrop.is-visible";
const TOP = `${MODAL}:nth-last-child(1 of ${MODAL})`;
const pay = { cash: [], cheques: [], endorse: [], rest: "open" };
const norm = t => String(t || "").replace(/\s+/g, " ").trim();
const out = { depo: ROOT, tz: process.env.TZ || "", cases: {} };
const must = async (label, p) => {
  const r = await p;
  if (r.status !== 200) throw new Error(`${label}: ${r.status} ${JSON.stringify(r.data).slice(0, 400)}`);
  return r.data;
};
const browser = await chromium.launch();
let page = null;
const closeAll = async () => {
  for (let i = 0; i < 6 && (await page.$(MODAL)); i += 1) {
    await page.keyboard.press("Escape");
    await page.waitForTimeout(250);
    const discard = await page.$(`${TOP} button:has-text("Kaydetmeden Kapat"), ${TOP} button:has-text("Vazgeç ve Kapat")`);
    if (discard) await discard.click();
  }
};
async function openPage(server, width = 1440) {
  const context = await browser.newContext({ viewport: { width, height: 1000 }, locale: "tr-TR", timezoneId: process.env.TZ || "Europe/Istanbul" });
  page = await context.newPage();
  await installPageClock(page, server.app.config.now);
  page.on("pageerror", e => (out.pageErrors ||= []).push(e.message));
  await page.goto(`${server.base}/`);
  await page.fill("#hof-auth input[name=username]", "admin");
  await page.fill("#hof-auth input[name=password]", ADMIN_PASSWORD);
  await Promise.all([page.waitForEvent("load"), page.click('#hof-auth button[type="submit"]')]);
  await page.waitForFunction(() => Boolean(window.HOF?.plans?.open), null, { timeout: 60000 });
  await page.waitForTimeout(800);
  await closeAll();
  return context;
}
async function apiView(api, planId) {
  const p = await must("kart", api.get(`/api/workspace/plans/${planId}`));
  const nx = p.ownNext || p.next;
  const row = nx ? p.items.find(r => r.id === nx.id) : null;
  return {
    totals: { total: p.totals.total, paid: p.totals.paid, returned: p.totals.returned, remaining: p.totals.remaining, ownRemaining: p.totals.ownRemaining, queueRemaining: p.totals.queueRemaining, collectLeft: p.totals.collectLeft, overdue: p.totals.overdue, overdueCount: p.totals.overdueCount },
    ownNext: nx ? { id: nx.id, remaining: nx.remaining, days: nx.days } : null,
    nextRow: row ? { no: row.no, amount: row.amount, remaining: row.remaining, ownRemaining: row.ownRemaining, paid: row.paid, ownPaid: row.ownPaid, returned: row.returned, state: row.state } : null,
    items: p.items.map(r => `${r.no}:${r.dueDate}:amt${r.amount}:rem${r.remaining}/own${r.ownRemaining}:paid${r.paid}/own${r.ownPaid}:ret${r.returned}:${r.state}`),
    entries: (p.entries || []).map(e => ({ id: e.id, kind: e.kind, amount: e.amount, itemId: e.itemId || "", editable: e.editable })),
  };
}
async function formOf(planId, name, { edit = null } = {}) {
  await closeAll();
  await page.evaluate(id => window.HOF.plans.open(id), planId);
  await page.waitForSelector(`${TOP} [data-act="pay"]`, { timeout: 30000 });
  await page.waitForTimeout(400);
  const kpi = norm(await page.locator(`${TOP} .hof-plans-kpis`).first().textContent());
  const rows = await page.$$eval(`${TOP} .hof-plan-items tbody tr`, list => list.map(tr => tr.textContent.replace(/\s+/g, " ").trim()));
  if (edit) await page.click(`${TOP} [data-edit-entry="${edit}"]`);
  else await page.click(`${TOP} [data-act="pay"]`);
  await page.waitForSelector(`${TOP} .hof-form input[name="amount"]`, { timeout: 15000 });
  await page.waitForTimeout(300);
  const text = norm(await page.locator(TOP).textContent());
  const start = text.search(/Tahsilat Gir|Tahsilatı Düzelt/);
  const sentence = text.slice(start, text.indexOf("Tutar seçilen"));
  const value = await page.inputValue(`${TOP} .hof-form input[name="amount"]`);
  const note = norm(await page.locator(`${TOP} [data-cover-note]`).first().textContent({ timeout: 500 }).catch(() => ""));
  const options = await page.$$eval(`${TOP} select[name="itemId"] option`, l => l.map(o => o.textContent.trim())).catch(() => []);
  await page.screenshot({ path: path.join(SHOTS, `${name}.png`) }).catch(() => null);
  await closeAll();
  return { kpi, rows, sentence, value, note, options };
}

const servers = [];
try {
  // ---------------- Sunucu D: kilit 31.12 (sınıf durumları) ----------------
  const D = await boot({ now: "2027-01-20T10:00:00" });
  servers.push(D);
  const api = D.api;
  const goods = await must("mal", api.post("/api/workspace/stock", { kind: "goods", code: "MAL-DKG1C", name: "Dk Malı", unit: "Adet", openingQty: "1000", salePrice: "100" }));
  const cari = async ad => (await must("cari", api.post("/api/workspace/accounts", { name: ad, type: "customer", registeredOn: "2026-10-01" }))).id;
  const fatura = async (C, { six = false, kendi = true, firstDue = "2027-01-05" } = {}) => {
    const lines = six ? [{ name: "Hizmet", qty: 6, unitPrice: 150, discountRate: 0, vatRate: 0 }] : [{ name: "Hizmet", qty: 3, unitPrice: 300, discountRate: 0, vatRate: 0 }];
    const F = await must("fatura", api.post("/api/workspace/invoices", { kind: "sale", accountId: C, issueDate: "2026-12-01", lines, payment: kendi ? { ...pay, rest: "installments", installments: { count: 3, firstDue } } : pay, force: true, cashForce: true }));
    const lineId = (await must("fatura", api.get(`/api/workspace/invoices/${F.id}`))).lines[0].id;
    return { F: F.id, lineId, planId: F.planId || F.plan?.id };
  };
  const kapsayan = async (C, ad) => {
    const r = await must("Mevcut Borç kartı", api.post("/api/workspace/plans", { name: `${ad} Kart`, registeredOn: "2026-12-02", total: "900,00", accountId: C, mode: "auto", count: "3", firstDue: "2027-01-15", coversBalance: true }));
    return r.id ?? r.plan?.id;
  };
  const iade = (C, x, qty = 1, day = "2027-01-10") => must("iade", api.post("/api/workspace/invoices", { kind: "sale_return", accountId: C, originalId: x.F, issueDate: day, lines: [{ originLineId: x.lineId, qty }], payment: {}, force: true, cashForce: true }));
  const bagsiz = (C, amount, day = "2027-01-12") => must("bağsız", api.post(`/api/workspace/accounts/${C}/entries`, { kind: "in", amount: String(amount), date: day, method: "cash", cashForce: true, similarOk: true, note: "bağsız" }));
  const kartTah = (planId, amount, day, extra = {}) => must("kart tahsilatı", api.post(`/api/workspace/plans/${planId}/entries`, { kind: "in", amount: String(amount), method: "cash", date: day, cashForce: true, ...extra }));
  const stokIade = (C, amount, day = "2027-01-12") => must("faturasız stok iadesi", api.post(`/api/workspace/stock/${goods.id}/moves`, { kind: "in", qty: "1", unitPrice: String(amount), pay: "account", accountId: C, date: day, reason: "return" }));
  const degersiz = async (C, amount, day = "2027-01-12") => {
    const taken = await must("şüpheliye al", api.post(`/api/workspace/accounts/${C}/doubtful`, { amount: String(amount), date: day, reason: "lawsuit", note: "dava" }));
    await must("değersiz yaz", api.post(`/api/workspace/accounts/${C}/doubtful/${taken.id || taken.record?.id}/write-off`, { amount: String(amount), date: day, note: "kesin kayıp" }));
  };
  const c = {};
  { const C = await cari("Dk Kapsayan Tam"); const x = await fatura(C, { kendi: false }); c.tam = { C, x, planId: await kapsayan(C, "Dk Tam") }; }
  { const C = await cari("Dk Kendi Stok"); const x = await fatura(C); c.stok = { C, x, planId: x.planId }; }
  { const C = await cari("Dk Kendi Degersiz"); const x = await fatura(C); c.degersiz = { C, x, planId: x.planId }; }
  { const C = await cari("Dk Kendi Kilit"); const x = await fatura(C); c.kendiKilit = { C, x, planId: x.planId }; }
  { const C = await cari("Dk Kendi Kilit Karma"); const x = await fatura(C, { six: true }); c.kendiKilitKarma = { C, x, planId: x.planId }; }
  { const C = await cari("Dk Kendi Karma"); const x = await fatura(C, { six: true }); c.kendiKarma = { C, x, planId: x.planId }; }
  { const C = await cari("Dk Stok Karma"); const x = await fatura(C); c.stokKarma = { C, x, planId: x.planId }; }
  { const C = await cari("Dk Duzelt"); const x = await fatura(C); c.duzelt = { C, x, planId: x.planId }; }
  { const C = await cari("Dk Duzelt Kapsayan"); const x = await fatura(C, { kendi: false }); c.duzeltKapsayan = { C, x, planId: await kapsayan(C, "Dk DuzK") }; }
  { const C = await cari("Dk Hedefli"); const x = await fatura(C); c.hedefli = { C, x, planId: x.planId }; }
  { const C = await cari("Dk Kapsayan Kismi Avans"); const x = await fatura(C, { six: true, kendi: false }); c.kapsayanKismiAvans = { C, x, planId: await kapsayan(C, "Dk KKA") }; }
  { const C = await cari("Dk Kendi Kilit Stok"); const x = await fatura(C, { six: true }); c.kendiKilitStok = { C, x, planId: x.planId }; }

  // kilitsiz yazılanlar
  await iade(c.kendiKarma.C, c.kendiKarma.x, 1, "2026-12-20");
  await kartTah(c.duzelt.planId, 300, "2026-12-10");
  const hedefPlan = await must("kart", api.get(`/api/workspace/plans/${c.hedefli.planId}`));
  await kartTah(c.hedefli.planId, 300, "2026-12-10", { itemId: hedefPlan.items[2].id });
  await must("kilit", api.put("/api/admin/period-lock", { lockedUntil: "2026-12-31", force: true }));
  await iade(c.tam.C, c.tam.x);
  await iade(c.duzeltKapsayan.C, c.duzeltKapsayan.x);
  await iade(c.kendiKilit.C, c.kendiKilit.x);
  await iade(c.kendiKilitKarma.C, c.kendiKilitKarma.x);
  await iade(c.kapsayanKismiAvans.C, c.kapsayanKismiAvans.x);
  await iade(c.kendiKilitStok.C, c.kendiKilitStok.x);
  await stokIade(c.stok.C, 300);
  await degersiz(c.degersiz.C, 300);
  await bagsiz(c.kendiKilitKarma.C, 150);
  await bagsiz(c.kendiKarma.C, 150);
  await stokIade(c.stokKarma.C, 150);
  await bagsiz(c.stokKarma.C, 150);
  await bagsiz(c.duzelt.C, 300);
  await kartTah(c.duzeltKapsayan.planId, 100, "2027-01-15");
  await bagsiz(c.kapsayanKismiAvans.C, 300);
  await stokIade(c.kendiKilitStok.C, 150);

  const ctx = await openPage(D.server);
  for (const [name, x] of Object.entries(c)) {
    const rec = { api: await apiView(api, x.planId) };
    try { rec.form = await formOf(x.planId, name); } catch (e) { rec.formError = String(e.message || e).slice(0, 300); }
    if (name === "duzelt" || name === "duzeltKapsayan" || name === "hedefli") {
      const e = rec.api.entries.find(en => en.kind === "in" && en.editable);
      if (e) { try { rec.editForm = await formOf(x.planId, `${name}-duzelt`, { edit: e.id }); } catch (err) { rec.editFormError = String(err.message || err).slice(0, 300); } }
    }
    out.cases[name] = rec;
  }
  await ctx.close();
  const narrow = await openPage(D.server, 390);
  try {
    await page.evaluate(id => window.HOF.plans.open(id), c.kapsayanKismiAvans.planId);
    await page.waitForSelector(`${TOP} [data-act="pay"]`, { timeout: 30000 });
    await page.click(`${TOP} [data-act="pay"]`);
    await page.waitForSelector(`${TOP} .hof-form input[name="amount"]`, { timeout: 15000 });
    await page.waitForTimeout(300);
    out.narrow = await page.evaluate(() => ({ docScroll: document.documentElement.scrollWidth, inner: window.innerWidth }));
    await page.screenshot({ path: path.join(SHOTS, "dar-390.png") }).catch(() => null);
  } catch (e) { out.narrowError = String(e.message || e).slice(0, 300); }
  await narrow.close();

  // ---------------- Sunucu E: sınıfa giriş / çıkış — kilit kaldır / yeniden koy, iade sil ----------------
  const E = await boot({ now: "2027-01-20T10:00:00" });
  servers.push(E);
  const apiE = E.api;
  const cariE = async ad => (await must("cari", apiE.post("/api/workspace/accounts", { name: ad, type: "customer", registeredOn: "2026-10-01" }))).id;
  const kurE = async ad => {
    const C = await cariE(ad);
    const F = await must("fatura", apiE.post("/api/workspace/invoices", { kind: "sale", accountId: C, issueDate: "2026-12-01", lines: [{ name: "Hizmet", qty: 3, unitPrice: 300, discountRate: 0, vatRate: 0 }], payment: pay, force: true, cashForce: true }));
    const L = (await must("fatura", apiE.get(`/api/workspace/invoices/${F.id}`))).lines[0].id;
    const P = (await must("kart", apiE.post("/api/workspace/plans", { name: `${ad} Kart`, registeredOn: "2026-12-02", total: "900,00", accountId: C, mode: "auto", count: "3", firstDue: "2027-01-15", coversBalance: true }))).id;
    return { C, F: F.id, L, P };
  };
  const e1 = await kurE("Dk E Kilit Kalkar");
  const e2 = await kurE("Dk E Iade Silinir");
  await must("kilit", apiE.put("/api/admin/period-lock", { lockedUntil: "2026-12-31", force: true }));
  for (const e of [e1, e2]) e.R = (await must("iade", apiE.post("/api/workspace/invoices", { kind: "sale_return", accountId: e.C, originalId: e.F, issueDate: "2027-01-10", lines: [{ originLineId: e.L, qty: 1 }], payment: {}, force: true, cashForce: true }))).id;
  const ctxE = await openPage(E.server);
  out.cases.eKilitliOnce = { api: await apiView(apiE, e1.P), form: await formOf(e1.P, "e-kilitli-once") };
  const del = await apiE.del(`/api/workspace/invoices/${e2.R}`);
  out.cases.eIadeSil = { delStatus: del.status, delBody: JSON.stringify(del.data).slice(0, 300), api: await apiView(apiE, e2.P), form: await formOf(e2.P, "e-iade-silindi") };
  await must("kilit kaldır", apiE.put("/api/admin/period-lock", { lockedUntil: "", force: true }));
  out.cases.eKilitKalkti = { api: await apiView(apiE, e1.P), form: await formOf(e1.P, "e-kilit-kalkti") };
  await must("kilit yeniden", apiE.put("/api/admin/period-lock", { lockedUntil: "2026-12-31", force: true }));
  out.cases.eKilitYeniden = { api: await apiView(apiE, e1.P), form: await formOf(e1.P, "e-kilit-yeniden") };
  await ctxE.close();
} catch (error) {
  out.fatal = String(error?.stack || error).split("\n").slice(0, 5).join(" | ");
} finally {
  for (const s of servers) await s.server.close().catch(() => null);
  await browser.close();
  fs.writeFileSync(OUTFILE, JSON.stringify(out, null, 1));
  console.log(`yazıldı ${OUTFILE}${out.fatal ? ` · HATA ${out.fatal}` : ""}`);
}
