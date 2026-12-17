// ANA OTURUM — P345 AİLESİ EKRAN YÜRÜYÜŞÜ (17.12.2026; anayasa "kalite çıtası"; AKIŞ "ekran yürüyüşü"). Aynı veri iki dosyada (devirsiz ve programın kendi takaslı
// devriyle devirli; K 31.12.2026, bugün 05.01.2027 sahte saat). 2027'de iki işlem EKRANDAN değil API'den (iki dosyada aynı); okuma EKRANDAN: cari kartı, Taksit Kartı,
// Rapor Merkezi › Alacak Yaşlandırma / Taksit Kartları / Cari Listesi, zil. Ortak ilke (F-4 = A): devirli = devirsiz. Karşılaştırma ekrandaki metinle; ekran görüntüleri OUT'ta.
// Kullanım: ROOT=<kod kökü> OUT=<klasör> node yuruyus-p345.mjs
import { mkdirSync } from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";
process.env.HUKUK_LICENSE_URL = "http://127.0.0.1:9";
const ROOT = process.env.ROOT;
const OUT = process.env.OUT;
mkdirSync(OUT, { recursive: true });
const imp = rel => import(pathToFileURL(path.join(ROOT, rel)).href);
await imp("test/fixtures/surec-saati-sabah.mjs");
const { chromium } = await import(pathToFileURL(path.join(ROOT, "node_modules/playwright/index.mjs")).href);
const { boot, must } = await imp("test/banka-210-ortak.mjs");
const { K, NOW } = await imp("test/fixtures/devir-d4b1-ortak.mjs");
const { devirliKur } = await imp("test/fixtures/devir-d4a-yeni-yil.mjs");
const { installPageClock, ADMIN_PASSWORD } = await imp("test/helpers.mjs");
const { escClose } = await imp("test/e2e/esc-kapat.mjs");
const MODAL = ".hof-modal-backdrop.is-visible";
const TOP = `${MODAL}:nth-last-child(1 of ${MODAL})`;
const note = (...a) => console.log(...a);
let fark = 0;
let ayni = 0;

// ---- veri (devirsiz dosyada; devirli dosya bunun kopyası) ----
const devirsiz = await boot({ now: NOW });
const api = devirsiz.api;
const cari = async ad => ({ ad, ...(await must(ad, api.post("/api/workspace/accounts", { name: ad, type: "customer", phone: "", registeredOn: "2026-09-01" }))), t: {} });
const kart = async (c, registeredOn, total, items) => {
  const r = await must(`${c.ad} kart`, api.post("/api/workspace/plans", { accountId: c.id, name: `${c.ad} Kartı`, total: String(total), mode: "manual", registeredOn }));
  c.k = r.id || r.plan?.id;
  for (const [dueDate, amount] of items) await must(`${c.ad} taksit`, api.post(`/api/workspace/plans/${c.k}/items`, { dueDate, amount: String(amount) }));
  const p = await must("kart oku", api.get(`/api/workspace/plans/${c.k}`));
  for (const it of p.items || p.plan?.items || []) c.t[it.dueDate] = it.id;
};
const A = await cari("Yürüyüş Şüpheli Kart");
await kart(A, "2026-10-01", 2000, [["2026-11-20", 1000], ["2027-01-20", 1000]]);
const B = await cari("Yürüyüş Kısmen Ödenmiş");
await kart(B, "2026-10-01", 2000, [["2026-11-20", 1000], ["2027-01-20", 1000]]);
await must("B K bağlı 300", api.post(`/api/workspace/plans/${B.k}/entries`, { kind: "in", amount: "300", date: "2026-11-25", method: "cash", cashForce: true, itemId: B.t["2026-11-20"] }));
const C = await cari("Yürüyüş Parçasız Kart");
await kart(C, "2026-10-01", 2000, [["2026-11-20", 1000], ["2027-01-20", 1000]]);
await must("C K bağsız 500", api.post(`/api/workspace/accounts/${C.id}/entries`, { kind: "in", amount: "500", date: "2026-12-01", method: "cash", cashForce: true }));
for (const c of [A, B]) await must(`${c.ad} şüpheli`, api.post(`/api/workspace/accounts/${c.id}/doubtful`, { amount: "1000", date: "2026-12-10", reason: "lawsuit", note: "Dava" }));
const devirli = await devirliKur(devirsiz, { K, now: NOW });
await must("Dönem Kilidi K", api.put("/api/admin/period-lock", { lockedUntil: K, force: true }));
// 2027 işlemleri (iki dosyada aynı): A bağlı 1. taksit 400; B bağlı 1. taksit 500; C bağlı 2. taksit 400.
for (const side of [devirsiz, devirli]) {
  const id = async (c, due) => {
    const p = await must("kart oku", side.api.get(`/api/workspace/plans/${c.k}`));
    return (p.items || p.plan?.items || []).find(i => i.dueDate === due)?.id;
  };
  for (const [c, amount, due] of [[A, 400, "2026-11-20"], [B, 500, "2026-11-20"], [C, 400, "2027-01-20"]]) {
    await must(`${c.ad} 2027 bağlı ${amount}`, side.api.post(`/api/workspace/plans/${c.k}/entries`, { kind: "in", amount: String(amount), date: "2027-01-03", method: "cash", cashForce: true, itemId: await id(c, due) }));
  }
}

// ---- ekran ----
const browser = await chromium.launch();
const ekran = async (side, tag) => {
  const context = await browser.newContext({ viewport: { width: 1440, height: 1000 }, locale: "tr-TR", deviceScaleFactor: 1 });
  const page = await context.newPage();
  await installPageClock(page, side.server.app.config.now);
  const errors = [];
  page.on("pageerror", e => errors.push(e.message));
  await page.goto(`${side.server.base}/`);
  await page.fill("#hof-auth input[name=username]", "admin");
  await page.fill("#hof-auth input[name=password]", ADMIN_PASSWORD);
  await Promise.all([page.waitForEvent("load"), page.click('#hof-auth button[type="submit"]')]);
  await page.waitForFunction(() => Boolean(window.HOF?.plans?.open && window.HOF?.accounts?.open && window.HOF?.reportCenter?.open), null, { timeout: 60000 });
  await page.waitForTimeout(1000);
  const closeAll = async () => { for (let i = 0; i < 6 && (await page.$(MODAL)); i += 1) { await escClose(page); await page.waitForTimeout(250); } };
  await closeAll();
  const rows = sel => page.$$eval(sel, ns => ns.map(x => x.textContent.replace(/\s+/g, " ").trim()).filter(Boolean));
  const out = {};
  const shot = name => page.screenshot({ path: path.join(OUT, `${tag}-${name}.png`) }).catch(() => null);
  for (const c of [A, B, C]) {
    await closeAll();
    await page.evaluate(x => window.HOF.accounts.open(x), c.id);
    await page.waitForTimeout(1800);
    const ozet = (await page.$eval(TOP, m => m.innerText)).split(/\n+/).map(t => t.replace(/\s+/g, " ").trim()).filter(t => /Bakiye|Gecikmiş|Şüpheli|₺/.test(t)).slice(0, 14);
    out[`cari ${c.ad}`] = ozet;
    await shot(`cari-${c.ad.split(" ")[1]}`);
    await closeAll();
    await page.evaluate(x => window.HOF.plans.open(x), c.k);
    await page.waitForTimeout(1800);
    out[`kart ${c.ad}`] = (await rows(`${TOP} tr`)).filter(t => /\d{2}\.\d{2}\.\d{4}|Toplam|Ödenen|Kalan/.test(t)).slice(0, 12);
    await shot(`kart-${c.ad.split(" ")[1]}`);
  }
  for (const rid of ["alacak-yaslandirma", "taksit-kartlari", "cari-listesi"]) {
    await closeAll();
    await page.evaluate(r => window.HOF.reportCenter.open(r), rid);
    await page.waitForFunction(sel => { const m = document.querySelector(`${sel} [data-rc-main]`); return m && m.getAttribute("aria-busy") !== "true" && m.querySelector(".hof-rc-table, .hof-empty") && !/Rapor hazırlanıyor/.test(m.innerText); }, MODAL, { timeout: 30000 });
    const all = await rows(`${TOP} [data-rc-main] .hof-rc-table tr`);
    out[`rapor ${rid}`] = all.filter(t => /Yürüyüş|Toplam|TOPLAM/.test(t) || /^(Cari|Müşteri|Kart)/.test(t));
    await shot(`rapor-${rid}`);
  }
  await closeAll();
  await context.close();
  out.sayfaHatasi = errors;
  return out;
};
const ds = await ekran(devirsiz, "devirsiz");
const dl = await ekran(devirli, "devirli");
for (const key of Object.keys(ds)) {
  const a = JSON.stringify(ds[key]);
  const b = JSON.stringify(dl[key]);
  if (a === b) { ayni += 1; note(`= ${key}\n    ${(ds[key] || []).join("\n    ")}`); }
  else { fark += 1; note(`≠ ${key}\n  devirsiz:\n    ${(ds[key] || []).join("\n    ")}\n  devirli:\n    ${(dl[key] || []).join("\n    ")}`); }
}
note(`\nYÜRÜYÜŞ ÖZET: ${ayni} aynı, ${fark} farklı · sayfa hatası devirsiz ${ds.sayfaHatasi.length}, devirli ${dl.sayfaHatasi.length}`);
await browser.close();
await devirli.server.close().catch(() => {});
await devirsiz.server.close().catch(() => {});
process.exit(0);
