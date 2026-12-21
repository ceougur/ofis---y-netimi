// K-1 yeniden üretimi (ana oturum, ders 16): kendi taksitli fatura kartında faturasız stok iadesi / değersiz alacak taksiti kapatınca
// '+ Tahsilat' formundaki sıradaki-taksit cümlesi ve kapsama notu. Kontrol durumu: gerçek avans (bağsız tahsilat).
// Çalıştırma: DEPO=<kod kopyası> TZ=<tz> node k1-not.mjs <çıktı.json>
import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";

process.env.HUKUK_LICENSE_URL = "http://127.0.0.1:9";
const ROOT = path.resolve(process.env.DEPO);
const load = rel => import(pathToFileURL(path.join(ROOT, rel)).href);
await load("test/fixtures/surec-saati-sabah.mjs");
const { chromium } = await load("node_modules/playwright/index.mjs");
const { boot } = await load("test/banka-210-ortak.mjs");
const { installPageClock, ADMIN_PASSWORD } = await load("test/helpers.mjs");

const OUT = process.argv[2];
const SHOTS = OUT.replace(/\.json$/, "-ekran");
fs.mkdirSync(SHOTS, { recursive: true });
const MODAL = ".hof-modal-backdrop.is-visible";
const TOP = `${MODAL}:nth-last-child(1 of ${MODAL})`;
const result = { depo: ROOT, tz: process.env.TZ || "", durumlar: {}, sayfaHatalari: [] };
const ok = async (label, promise) => {
  const res = await promise;
  if (res.status !== 200) throw new Error(`${label}: ${res.status} ${JSON.stringify(res.data).slice(0, 300)}`);
  return res.data;
};
const sp = s => String(s || "").replace(/\s+/g, " ").trim();

const S = await boot({ now: "2027-01-20T10:00:00" });
const api = S.api;
const browser = await chromium.launch();
try {
  const mal = await ok("stok kartı", api.post("/api/workspace/stock", { kind: "goods", code: "K1-MAL", name: "K1 Malı", unit: "Adet", openingQty: "500", salePrice: "100" }));
  const kur = async ad => {
    const C = (await ok("cari", api.post("/api/workspace/accounts", { name: ad, type: "customer", registeredOn: "2026-10-01" }))).id;
    const F = await ok("fatura", api.post("/api/workspace/invoices", {
      kind: "sale", accountId: C, issueDate: "2026-12-01",
      lines: [{ name: "Hizmet", qty: 3, unitPrice: 300, discountRate: 0, vatRate: 0 }],
      payment: { cash: [], cheques: [], endorse: [], rest: "installments", installments: { count: 3, firstDue: "2027-01-05" } },
      force: true, cashForce: true,
    }));
    return { C, plan: F.planId || F.plan?.id };
  };
  const stokIade = (C, tutar) => ok("faturasız stok iadesi", api.post(`/api/workspace/stock/${mal.id}/moves`, { kind: "in", qty: "1", unitPrice: String(tutar), pay: "account", accountId: C, date: "2027-01-12", reason: "return" }));
  const degersiz = async (C, tutar) => {
    const s = await ok("şüpheliye al", api.post(`/api/workspace/accounts/${C}/doubtful`, { amount: String(tutar), date: "2027-01-12", reason: "lawsuit", note: "dava" }));
    await ok("değersiz yaz", api.post(`/api/workspace/accounts/${C}/doubtful/${s.id || s.record?.id}/write-off`, { amount: String(tutar), date: "2027-01-12", note: "kesin kayıp" }));
  };
  const avans = (C, tutar) => ok("bağsız tahsilat", api.post(`/api/workspace/accounts/${C}/entries`, { kind: "in", amount: String(tutar), date: "2027-01-12", method: "cash", cashForce: true, similarOk: true, note: "avans" }));

  const d = {};
  d.stok = await kur("K1 Stok İadesi");
  d.degersiz = await kur("K1 Değersiz");
  d.avans = await kur("K1 Gerçek Avans");
  d.stokKilit = await kur("K1 Stok Kilitli");
  await stokIade(d.stok.C, 300);
  await degersiz(d.degersiz.C, 300);
  await avans(d.avans.C, 300);

  const context = await browser.newContext({ viewport: { width: 1440, height: 1000 }, locale: "tr-TR", timezoneId: process.env.TZ || "Europe/Istanbul" });
  const page = await context.newPage();
  page.on("pageerror", e => result.sayfaHatalari.push(e.message));
  await installPageClock(page, S.server.app.config.now);
  await page.goto(`${S.server.base}/`);
  await page.fill("#hof-auth input[name=username]", "admin");
  await page.fill("#hof-auth input[name=password]", ADMIN_PASSWORD);
  await Promise.all([page.waitForEvent("load"), page.click('#hof-auth button[type="submit"]')]);
  await page.waitForFunction(() => Boolean(window.HOF?.plans?.open), null, { timeout: 60000 });
  const kapat = async () => {
    for (let i = 0; i < 6 && (await page.$(MODAL)); i += 1) {
      await page.keyboard.press("Escape");
      await page.waitForTimeout(250);
      const vazgec = await page.$(`${TOP} button:has-text("Kaydetmeden Kapat"), ${TOP} button:has-text("Vazgeç ve Kapat")`);
      if (vazgec) await vazgec.click();
    }
  };
  const oku = async (ad, planId) => {
    const p = await ok("kart", api.get(`/api/workspace/plans/${planId}`));
    await kapat();
    await page.evaluate(id => window.HOF.plans.open(id), planId);
    await page.waitForSelector(`${TOP} [data-act="pay"]`, { timeout: 30000 });
    const kpi = sp(await page.locator(`${TOP} .hof-plans-kpis`).first().textContent());
    await page.click(`${TOP} [data-act="pay"]`);
    await page.waitForSelector(`${TOP} .hof-form input[name="amount"]`, { timeout: 15000 });
    await page.waitForTimeout(300);
    const metin = sp(await page.locator(TOP).textContent());
    const cumle = (metin.match(/Kalan [^·]{1,40}· sıradaki [^()]*\([^)]*\)/) || [""])[0];
    const not = sp(await page.locator(`${TOP} [data-cover-note]`).first().textContent({ timeout: 500 }).catch(() => ""));
    const tutar = await page.inputValue(`${TOP} .hof-form input[name="amount"]`);
    await page.screenshot({ path: path.join(SHOTS, `${ad}.png`) });
    await kapat();
    const t = p.totals;
    result.durumlar[ad] = {
      toplamlar: { total: t.total, paid: t.paid, returned: t.returned, remaining: t.remaining, ownRemaining: t.ownRemaining, queueRemaining: t.queueRemaining, collectLeft: t.collectLeft },
      kpi, cumle, not, tutar,
    };
  };
  await oku("stok", d.stok.plan);
  await oku("degersiz", d.degersiz.plan);
  await oku("avans", d.avans.plan);
  await ok("kilit", api.put("/api/admin/period-lock", { lockedUntil: "2026-12-31", force: true }));
  await stokIade(d.stokKilit.C, 300);
  await oku("stokKilit", d.stokKilit.plan);
  await context.close();
} catch (e) {
  result.hata = String(e?.stack || e).split("\n").slice(0, 4).join(" | ");
} finally {
  await browser.close();
  await S.server.close().catch(() => null);
  fs.writeFileSync(OUT, JSON.stringify(result, null, 1));
  console.log(`yazıldı ${OUT}${result.hata ? ` · HATA ${result.hata}` : ""}`);
}
