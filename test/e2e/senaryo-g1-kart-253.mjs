// 2.5.3 G1 EKRANDAN — kart görünümü (görünüm / ileti; para, bakiye, kart sayıları DEĞİŞMEZ):
//   madde 1 (B 212 (3) (a), BM-KALEM-KALAN): cari kartı Hareketler'de ayrı 'POS İadesi' kaleminin satırının altında 'Kalan ₺100,00', kapanınca 'Kapandı' — vadeli Borç Yaz satırının notuyla
//     AYNI görünüm (ders 57: hesaplanmış stil — yazı ailesi, punto, renk, kalınlık). Veri: kâhin d94 / k41-07'nin verisi (F2 500 20.09; 05.10 F2'ye bağlı POS 500; kilit 31.10; 05.11 POS iadesi 100)
//     + aynı cariye vadeli Borç Yaz 50 (06.11, vade 15.12). Beklenen (kodu görmeden, girdi §8–§9): Kalan 100,00; sonra bağsız tahsilat 150 → POS kalemi 'Kapandı', Borç Yaz 'Vade 15.12.2026 · Kapandı'.
//   madde 2 (B 212 (3) (b)): Satıştan İade formunda asıl fatura seçilmeden boş satırda 'null' ve 'En çok' yazmaz; F2 seçilince 'En çok 1 Adet' AYNEN.
//   madde 7 (B 179): kilit3-zincir verisinde (kâhin d75) Selim'in bağlı tahsilatının notu "…bağlı olduğu faturanın kart dışı kısmı kilitli dönemde kapandığı için…" (cari kartı ve fatura penceresi);
//     faturanın tamamı kapanmış Tülin'de cümle AYNEN ("…bağlı olduğu fatura kilitli dönemde…").
// Saat sahte ve sabit (ders 13, 22); lisans servisi yok (ders 30); en üstteki pencere (ders 39). DEPO=<kopya> ile başka kod kopyasına karşı koşulur (taban t253-g1-taban: Kalan notu yok,
// 'En çok null Adet', Selim'de 'bağlı olduğu fatura' → kırmızı). Görüntüler test/e2e/artifacts/senaryo-g1-kart-253/ (CIKTI=<klasör> ile değişir).
// Çalıştırma: node test/e2e/senaryo-g1-kart-253.mjs   (CI listesine eklenecek — G1 raporu)
import "../fixtures/surec-saati-sabah.mjs";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { chromium } from "playwright";

process.env.HUKUK_LICENSE_URL = "http://127.0.0.1:9";
const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = process.env.DEPO ? path.resolve(process.env.DEPO) : path.resolve(HERE, "..", "..");
const imp = rel => import(pathToFileURL(path.join(ROOT, rel)).href);
const { boot, must } = await imp("test/banka-210-ortak.mjs");
const P = await imp("test/banka-220-pos-ortak.mjs");
const { installPageClock, ADMIN_PASSWORD } = await imp("test/helpers.mjs");
const { buildChain, TODAY } = await imp("test/fixtures/kilit3-zincir.mjs");

const OUT = process.env.CIKTI ? path.resolve(process.env.CIKTI) : path.join(HERE, "artifacts", "senaryo-g1-kart-253");
fs.rmSync(OUT, { recursive: true, force: true });
fs.mkdirSync(OUT, { recursive: true });
const MODAL = ".hof-modal-backdrop.is-visible";
const TOP = `${MODAL}:nth-last-child(1 of ${MODAL})`;
const INV = ".hof-invoices-modal";
const pay = { cash: [], cheques: [], endorse: [], rest: "open" };
const L = (name, price) => ({ name, qty: 1, unitPrice: price, discountRate: 0, vatRate: 0 });
const browser = await chromium.launch();
const errors = [];
let passed = 0;
let failed = 0;
const ok = (cond, what) => {
  if (cond) passed += 1;
  else failed += 1;
  console.log(`  ${cond ? "✓" : "✗"} ${what}`);
  return Boolean(cond);
};
let page = null;
let n = 0;
const shot = async name => {
  n += 1;
  await page.screenshot({ path: path.join(OUT, `${String(n).padStart(2, "0")}-${name}.png`), fullPage: false }).catch(() => null);
};
const norm = text => String(text || "").replace(/\s+/g, " ").trim();
const step = async (title, fn) => {
  console.log(`\n■ ${title}`);
  try {
    await fn();
  } catch (error) {
    failed += 1;
    console.log(`  ✗ beklenmeyen hata: ${String(error?.stack || error).split("\n").slice(0, 3).join(" ")}`);
    await shot("hata");
  }
};
const closeAll = async () => {
  for (let i = 0; i < 6 && (await page.$(MODAL)); i += 1) {
    await page.keyboard.press("Escape");
    await page.waitForTimeout(300);
    const discard = await page.$(`${TOP} button:has-text("Kaydetmeden Kapat"), ${TOP} button:has-text("Vazgeç ve Kapat")`);
    if (discard) await discard.click();
  }
};
const styleOf = sel =>
  page.$eval(sel, node => {
    const s = getComputedStyle(node);
    return { family: s.fontFamily, size: s.fontSize, weight: s.fontWeight, color: s.color, display: s.display };
  });
async function openPage(server) {
  const context = await browser.newContext({ viewport: { width: 1440, height: 1000 }, locale: "tr-TR", timezoneId: process.env.TZ || "Europe/Istanbul" });
  page = await context.newPage();
  await installPageClock(page, server.app.config.now);
  page.on("pageerror", error => errors.push(`pageerror ${error.message}`));
  await page.goto(`${server.base}/`);
  await page.fill("#hof-auth input[name=username]", "admin");
  await page.fill("#hof-auth input[name=password]", ADMIN_PASSWORD);
  await Promise.all([page.waitForEvent("load"), page.click('#hof-auth button[type="submit"]')]);
  await page.waitForFunction(() => Boolean(window.HOF?.accounts?.open && window.HOF?.invoices?.openDoc), null, { timeout: 60000 });
  await page.waitForTimeout(800);
  await closeAll();
  return context;
}
async function openAccount(id, selector) {
  await closeAll();
  await page.evaluate(accountId => window.HOF.accounts.open(accountId), id);
  await page.waitForSelector(`${TOP} ${selector}`, { timeout: 30000 });
  await page.waitForTimeout(400);
}

let ctxA = null;
let ctxB = null;
try {
  console.log(`TZ ${process.env.TZ || "(sistem)"} · kod ${ROOT}`);
  // ---------- Sunucu A: ayrı POS İadesi kalemi (madde 1) ve iade formu (madde 2) ----------
  ctxA = await boot({ now: { time: "2026-10-05T10:00:00+03:00", fixed: true } });
  const apiA = ctxA.api;
  const clock = iso => ctxA.server.clock.set(iso);
  const acc = await P.openAcceptanceAccounts(apiA);
  const pos = await P.openPos(apiA, P.ziraatPos(acc.ziraat.id));
  const party = (await must("cari", apiA.post("/api/workspace/accounts", { name: "Ekin Kilit Değişen", type: "customer" }))).id;
  const f2 = await must("F2", apiA.post("/api/workspace/invoices", { kind: "sale", accountId: party, issueDate: "2026-09-20", lines: [L("Hizmet F2", 500)], payment: pay, force: true }));
  await must("POS tahsilatı", apiA.post(`/api/workspace/accounts/${party}/entries`, { kind: "in", method: "card", amount: "500", date: "2026-10-05", posId: pos.id, note: "POS", invoiceId: f2.id }));
  clock("2026-10-31T12:00:00+03:00");
  await must("kilit", apiA.put("/api/admin/period-lock", { lockedUntil: "2026-10-31", force: true }));
  clock("2026-11-05T10:00:00+03:00");
  const sale = ctxA.store.get("SELECT id FROM pos_sales WHERE kind = 'sale'");
  await must("POS iadesi", apiA.post(`${P.BANK}/pos/sales/${sale.id}/refund`, { amount: "100", date: "2026-11-05", note: "POS İadesi" }));
  clock("2026-11-06T10:00:00+03:00");
  const debt = await must("vadeli Borç Yaz", apiA.post(`/api/workspace/accounts/${party}/entries`, { kind: "debt", amount: "50", date: "2026-11-06", dueDate: "2026-12-15", note: "Vadeli borç" }));
  clock("2026-11-10T10:00:00+03:00");
  const refundId = ctxA.store.get("SELECT id FROM account_entries WHERE account_id = ? AND kind = 'out'", party).id;
  const debtId = debt.entryId;
  const contextA = await openPage(ctxA.server);

  await step("Madde 1 — cari kartı Hareketler: POS İadesi satırının altında 'Kalan ₺100,00'; vadeli Borç Yaz notuyla aynı görünüm", async () => {
    await openAccount(party, `[data-entry-due="${debtId}"]`);
    const posNote = await page.$(`${TOP} [data-entry-due="${refundId}"]`);
    const posText = posNote ? norm(await posNote.textContent()) : "(not yok)";
    ok(posText === "Kalan ₺100,00", `POS İadesi satırının notu: "${posText}" (beklenen "Kalan ₺100,00")`);
    const debtText = norm(await page.locator(`${TOP} [data-entry-due="${debtId}"]`).textContent());
    ok(debtText === "Vade 15.12.2026 · Kalan ₺50,00", `vadeli Borç Yaz notu AYNEN: "${debtText}"`);
    if (posNote) {
      const a = await styleOf(`${TOP} [data-entry-due="${refundId}"]`);
      const b = await styleOf(`${TOP} [data-entry-due="${debtId}"]`);
      ok(JSON.stringify(a) === JSON.stringify(b), `görünüm (ders 57): POS ${JSON.stringify(a)} ↔ Borç Yaz ${JSON.stringify(b)}`);
    }
    const card = await must("cari kartı", apiA.get(`/api/workspace/accounts/${party}`));
    ok(P.kurus(card.totals.balance) === 15000 && P.kurus(card.totals.overdueDebt) === 10000, `bakiye 150, gecikmiş 100 (${card.totals.balance} · ${card.totals.overdueDebt})`);
    await page.locator(`${TOP} [data-entry-due="${debtId}"]`).scrollIntoViewIfNeeded();
    await shot("cari-karti-pos-iadesi-kalan-100");
  });

  await step("Madde 2 — Satıştan İade formu: asıl fatura seçilmeden 'null' / 'En çok' yok; F2 seçilince 'En çok 1 Adet'", async () => {
    await closeAll();
    await page.evaluate(() => window.HOF.invoices.open({ scenario: "sale_return" }));
    await page.waitForSelector(`${INV} [data-return-q]`, { timeout: 30000 });
    await page.waitForTimeout(700);
    const blank = norm(await page.$eval(`${INV}`, node => node.innerText));
    ok(!/null/.test(blank), `boş formda 'null' yazmıyor (${(blank.match(/.{0,40}null.{0,20}/) || ["—"])[0]})`);
    ok(!/En çok/.test(blank), "boş formda 'En çok' parçası yok (sınır bilinmiyor)");
    ok(/0 yazılırsa iade edilmez/.test(blank), "boş satırın açıklaması '0 yazılırsa iade edilmez' duruyor");
    await shot("iade-formu-bos-satir");
    await page.focus(`${INV} [data-return-q]`);
    await page.keyboard.type("Ekin", { delay: 80 });
    await page.waitForSelector(`${INV} li[data-original]`, { timeout: 10000 });
    await page.waitForTimeout(500);
    await page.click(`${INV} li[data-original]`);
    await page.waitForSelector(`${INV} [data-l="0"][data-f="qty"]`, { timeout: 10000 });
    await page.waitForTimeout(700);
    const chosen = norm(await page.$eval(`${INV}`, node => node.innerText));
    ok(/En çok 1 Adet · 0 yazılırsa iade edilmez/.test(chosen), `asıl fatura seçilince 'En çok 1 Adet' AYNEN (${(chosen.match(/.{0,30}En çok.{0,40}/) || ["—"])[0]})`);
    await shot("iade-formu-asil-fatura-secildi");
    await closeAll();
  });

  await step("Madde 1 — bağsız tahsilat 150 sonrası: POS İadesi 'Kapandı', Borç Yaz 'Vade 15.12.2026 · Kapandı'", async () => {
    await must("bağsız tahsilat", apiA.post(`/api/workspace/accounts/${party}/entries`, { kind: "in", amount: "150", date: "2026-11-10", note: "Havale" }));
    await openAccount(party, `[data-entry-due="${debtId}"]`);
    const posText = norm(await page.locator(`${TOP} [data-entry-due="${refundId}"]`).textContent().catch(() => "(not yok)"));
    ok(posText === "Kapandı", `POS İadesi satırının notu: "${posText}"`);
    const debtText = norm(await page.locator(`${TOP} [data-entry-due="${debtId}"]`).textContent());
    ok(debtText === "Vade 15.12.2026 · Kapandı", `Borç Yaz notu: "${debtText}"`);
    const card = await must("cari kartı", apiA.get(`/api/workspace/accounts/${party}`));
    ok(P.kurus(card.totals.balance) === 0 && P.kurus(card.totals.overdueDebt) === 0, `bakiye 0, gecikmiş 0 (${card.totals.balance})`);
    await page.locator(`${TOP} [data-entry-due="${refundId}"]`).scrollIntoViewIfNeeded().catch(() => null);
    await shot("cari-karti-pos-iadesi-kapandi");
  });
  await contextA.close();

  // ---------- Sunucu B: kilit3-zincir (madde 7) ----------
  ctxB = await boot({ now: `${TODAY}T09:00:00` });
  const ids = await buildChain({ api: ctxB.api, must });
  await openPage(ctxB.server);
  await step("Madde 7 — Selim (G3): cari kartında not 'faturanın kart dışı kısmı'; fatura penceresinde aynı", async () => {
    await openAccount(ids.SK, `[data-lock-cut="${ids.skb}"]`);
    const note = norm(await page.locator(`${TOP} [data-lock-cut="${ids.skb}"]`).textContent());
    ok(note === "Bu tahsilatın ₺300,00 tutarındaki kısmı, bağlı olduğu faturanın kart dışı kısmı kilitli dönemde kapandığı için vadesi en önce gelen açık borca gitti.", `Selim cari kartı: "${note}"`);
    await page.locator(`${TOP} [data-lock-cut="${ids.skb}"]`).scrollIntoViewIfNeeded();
    await shot("selim-cari-karti-kart-disi");
    await closeAll();
    await page.evaluate(id => window.HOF.invoices.openDoc(id), ids.SKF);
    await page.waitForSelector(`${TOP} [data-lock-cut]`, { timeout: 30000 });
    await page.waitForTimeout(400);
    const doc = norm(await page.locator(`${TOP} [data-lock-cut]`).first().textContent());
    ok(/^10\.01\.2027 tarihli Tahsilat ₺300,00 bu faturaya bağlıydı; faturanın kart dışı kısmı kilitli dönemde kapandığı için bu tutar vadesi en önce gelen açık borca gitti\.$/.test(doc), `SKF fatura penceresi: "${doc}"`);
    await page.locator(`${TOP} [data-lock-cut]`).first().scrollIntoViewIfNeeded();
    await shot("selim-fatura-penceresi-kart-disi");
  });
  await step("Madde 7 — Tülin (faturanın tamamı kapanmış): cümle AYNEN", async () => {
    await openAccount(ids.T, `[data-lock-cut="${ids.tt}"]`);
    const note = norm(await page.locator(`${TOP} [data-lock-cut="${ids.tt}"]`).textContent());
    ok(note === "Bu tahsilatın ₺128,00 tutarındaki kısmı, bağlı olduğu fatura kilitli dönemde kapandığı için vadesi en önce gelen açık borca gitti.", `Tülin cari kartı: "${note}"`);
    await shot("tulin-cari-karti-aynen");
    await closeAll();
    await page.evaluate(id => window.HOF.invoices.openDoc(id), ids.TF);
    await page.waitForSelector(`${TOP} [data-lock-cut]`, { timeout: 30000 });
    const doc = norm(await page.locator(`${TOP} [data-lock-cut]`).first().textContent());
    ok(/; fatura kilitli dönemde kapandığı için bu tutar vadesi en önce gelen açık borca gitti\.$/.test(doc), `TF fatura penceresi AYNEN: "${doc}"`);
  });
} catch (error) {
  failed += 1;
  console.log(`✗ kurulum hatası: ${String(error?.stack || error).split("\n").slice(0, 4).join(" ")}`);
} finally {
  await browser.close().catch(() => null);
  await ctxA?.server.close().catch(() => null);
  await ctxB?.server.close().catch(() => null);
}
ok(errors.length === 0, `sayfa hatası yok (${errors.slice(0, 3).join(" | ")})`);
console.log(`\nSONUÇ: ${passed} geçti, ${failed} kaldı (görüntüler ${OUT})`);
process.exit(failed ? 1 : 0);
