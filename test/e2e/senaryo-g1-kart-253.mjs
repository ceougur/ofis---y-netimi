// 2.5.3 G1 EKRANDAN — kart görünümü (görünüm / ileti; para, bakiye, kart sayıları DEĞİŞMEZ):
//   madde 1 (B 212 (3) (a), BM-KALEM-KALAN): cari kartı Hareketler'de ayrı 'POS İadesi' kaleminin satırının altında 'Kalan ₺100,00', kapanınca 'Kapandı' — vadeli Borç Yaz satırının notuyla
//     AYNI görünüm (ders 57: hesaplanmış stil — yazı ailesi, punto, renk, kalınlık). Veri: kâhin d94 / k41-07'nin verisi (F2 500 20.09; 05.10 F2'ye bağlı POS 500; kilit 31.10; 05.11 POS iadesi 100)
//     + aynı cariye vadeli Borç Yaz 50 (06.11, vade 15.12). Beklenen (kodu görmeden, girdi §8–§9): Kalan 100,00; sonra bağsız tahsilat 150 → POS kalemi 'Kapandı', Borç Yaz 'Vade 15.12.2026 · Kapandı'.
//   madde 2 (B 212 (3) (b)): Satıştan İade formunda asıl fatura seçilmeden boş satırda 'null' ve 'En çok' yazmaz; F2 seçilince 'En çok 1 Adet' AYNEN.
//   madde 7 (B 179): kilit3-zincir verisinde (kâhin d75) Selim'in bağlı tahsilatının notu "…bağlı olduğu faturanın kart dışı kısmı kilitli dönemde kapandığı için…" (cari kartı ve fatura penceresi);
//     faturanın tamamı kapanmış Tülin'de cümle AYNEN ("…bağlı olduğu fatura kilitli dönemde…").
//   madde 5 (B 262): cari kartının '+ Tahsilat' seçicisi karta yazılabilir kalanı sunucunun tahsilat sınırıyla aynı hesaptan okur — sınırı 0 olan kart önerilmez (taban: önerilir,
//     sunucu 'Bu kart ödendi' diye reddeder), sınırı 300 olan önerilir.
//   madde 4 (B 203, S-K4B3-1 = C): aynı veride (iade 300) kart penceresinde taksit 2 'İade ile Kapandı', Hareketler'de iade satırı, Tahsil Edilen 300 (yalnız para), iade ile kapanan 300, Kalan 300.
//   G1b (ana oturum; dk-g1 B2 / D1, açık nokta (a)): kart penceresinde 'İade ile Kapanan' AYRI gösterge (karar 203; Tahsil Edilen kutusunda alt yazı yok) — komşu kutuyla aynı görünüm,
//     aynı satırda (ders 57); Hareketler sayacı ve 'Tümü' çipi iade satırını sayar (2 = 1 tahsilat + 1 iade satırı; Tahsilat 1, Ödeme / İade 0); kapsayan Mevcut Borç kartı 900 (tek taksit)
//     + kilitli iade 300 → '+ Tahsilat' formu 'Kalan ₺600,00 · sıradaki 1. taksit ₺600,00', önerilen 600,00 (sunucunun sınırı — G1'de 900,00 önerip 409 alıyordu), 'carinin avansı'
//     notu yok; 600,01 sunucuda 409. Taban / G1 kodunda bu adımlar kırmızı (alt yazı, sayaç 1, öneri 900,00).
//   G1c (ana oturum; dk-g1b B-1, S-G1-FREN = A — AKAN saat 20.01.2027 10:00, sunucu D): kilitten ÖNCE açılmış kapsayan Mevcut Borç kartı 900 (3 × 300; 15.01 / 15.02 / 15.03.2027),
//     kilit 31.12, 10.01 iade (1 adet). Beklenen (kararlardan, kodu görmeden): 2B-S3 = A — iade EN ERKEN vadeli açık taksiti (1., vadesi bugüne göre 5 gün geçmiş) kapatır; KS41-2 = B /
//     KS42-1 = A — sınır görünen Kalan; 2.5.0 Ç5-B DÜŞÜK-4 — satırda kapalı görünen taksit için '+ Tahsilat' formunun cümlesi 'gecikti' demez, kapalı görünen kısmı ve nedenini satırdan
//     söyler; S118 = B — önerilen tutar ve sıradaki taksit kartın kendi hesabından. (tam) iade 300 → 'Kalan ₺600,00 · sıradaki 1. taksit ₺300,00 (iade / değersiz ile kapalı görünüyor)';
//     (kısmi, fatura 6 × 150) iade 150 → 'Kalan ₺750,00 · … (₺150,00 kadarı iade / değersiz ile kapalı görünüyor)', satır 'Kısmen · Gecikti', Geciken 150; (karma) kısmi + 12.01 bağsız
//     tahsilat 150 → '… (iade / değersiz ve carinin avansıyla kapalı görünüyor)', Kalan 600; (kendi) faturanın kendi kartı + kart tahsilatı 300 + iade 300 → '… sıradaki 3. taksit ₺300,00
//     (71 gün kaldı)' (kapalı görünmeyen taksitte cümle değişmez); (avans) kendi kartı + 12.01 bağsız tahsilat 300 → 'Kartın kendi tahsilatlarına göre kalanı ₺900,00 · … (carinin avansıyla
//     kapalı görünüyor)' + kapsama notu (DÜŞÜK-4 AYNEN). G1b kodunda tam / kısmi / karma '(5 gün gecikti)' → kırmızı.
//     DERS 59 — hangi yanlış kod bu adımı geçerdi? Kapsama farkına bağlı eski dal (G1b) → üç kapsayan durumda 'gecikti' (kırmızı); nedeni kart düzeyindeki kapsama farkından okuyan →
//     karmada (kapsayan kartta kapsama farkı 0) 'iade / değersiz ile' (kırmızı); farkın tamamını iadeye yazan → karmada avans eksik (kırmızı); kısmi tutar yerine taksit tutarını yazan →
//     '₺300,00 kadarı' (kırmızı); iade gördüğü her kartta 'kapalı görünüyor' diyen → kendi kartında '71 gün kaldı' yerine (kırmızı). Ayırt edemediği: kendi kartında KISMİ iade + aynı
//     taksitte avans (nedenin payı) — DENENMEYEN.
// Saat sahte ve sabit (ders 13, 22); lisans servisi yok (ders 30); en üstteki pencere (ders 39). DEPO=<kopya> ile başka kod kopyasına karşı koşulur (taban t253-g1-taban: Kalan notu yok,
// 'En çok null Adet', Selim'de 'bağlı olduğu fatura' → kırmızı). Görüntüler test/e2e/artifacts/senaryo-g1-kart-253/ (CIKTI=<klasör> ile değişir).
// Çalıştırma: node test/e2e/senaryo-g1-kart-253.mjs   (CI listesine eklenecek — G1 raporu)
import "../fixtures/surec-saati-sabah.mjs";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { chromium } from "playwright";
import { withRealDate } from "../fixtures/gercek-saat.mjs";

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
let ctxC = null;
let ctxD = null;
let ctxE = null;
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
  await closeAll();

  // ---------- Sunucu C: Tahsilat seçicisi (madde 5, B 262) ----------
  // Veri (programın API'si): kendi kartlı fatura 01.12.2026 900 (3 × 300; 01.02 / 01.03 / 01.04.2027) · 10.12 kart tahsilatı 300 · kilit 31.12 · 10.01.2027 iade — K8 sınırı (kartın kendi
  // kalanı tutulan iade payıyla): iade 600 → 0 (kart seçicide önerilmez; '+ Tahsilat' doğrudan taksit dışı formu açar — sunucu karta 'Bu kart ödendi' diye reddeder); iade 300 → 300 (seçici kartı önerir).
  ctxC = await boot({ now: { time: "2027-01-20T10:00:00+03:00", fixed: true } });
  const kur = async (ad, qty) => {
    const C = await must("cari", ctxC.api.post("/api/workspace/accounts", { name: ad, type: "customer", registeredOn: "2026-10-01" }));
    const F = await must("fatura", ctxC.api.post("/api/workspace/invoices", { kind: "sale", accountId: C.id, issueDate: "2026-12-01", lines: [{ name: "Hizmet", qty: 3, unitPrice: 300, discountRate: 0, vatRate: 0 }], payment: { ...pay, rest: "installments", installments: { count: 3, firstDue: "2027-02-01" } }, force: true, cashForce: true }));
    const planId = F.planId || F.plan?.id;
    const lineId = (await must("fatura", ctxC.api.get(`/api/workspace/invoices/${F.id}`))).lines[0].id;
    await must("kart tahsilatı", ctxC.api.post(`/api/workspace/plans/${planId}/entries`, { kind: "in", amount: "300", method: "cash", date: "2026-12-10", cashForce: true }));
    return { id: C.id, F: F.id, lineId, planId };
  };
  const c0 = await kur("Sınır Sıfır", 2);
  const c3 = await kur("Sınır Üç Yüz", 1);
  // G1b (a): kapsayan Mevcut Borç kartı (tek taksit 900) — kilitten ÖNCE açılır; iade (1 adet = 300) kilitten sonra → sunucunun sınırı görünen Kalan 600 (KS41-2 = B / KS42-1 = A).
  const c4 = await (async () => {
    const C = await must("cari", ctxC.api.post("/api/workspace/accounts", { name: "Sınır Kapsayan", type: "customer", registeredOn: "2026-10-01" }));
    const F = await must("fatura", ctxC.api.post("/api/workspace/invoices", { kind: "sale", accountId: C.id, issueDate: "2026-12-01", lines: [{ name: "Hizmet", qty: 3, unitPrice: 300, discountRate: 0, vatRate: 0 }], payment: pay, force: true, cashForce: true }));
    const lineId = (await must("fatura", ctxC.api.get(`/api/workspace/invoices/${F.id}`))).lines[0].id;
    const r = await must("Mevcut Borç kartı", ctxC.api.post("/api/workspace/plans", { name: "Kart M", registeredOn: "2026-12-02", total: "900,00", accountId: C.id, mode: "auto", count: "1", firstDue: "2027-02-01", coversBalance: true }));
    return { id: C.id, F: F.id, lineId, planId: r.id ?? r.plan?.id };
  })();
  await must("kilit", ctxC.api.put("/api/admin/period-lock", { lockedUntil: "2026-12-31", force: true }));
  for (const [c, qty] of [[c0, 2], [c3, 1], [c4, 1]]) await must("iade", ctxC.api.post("/api/workspace/invoices", { kind: "sale_return", accountId: c.id, originalId: c.F, issueDate: "2027-01-10", lines: [{ originLineId: c.lineId, qty }], payment: {}, force: true, cashForce: true }));
  const contextC = await openPage(ctxC.server);
  await step("Madde 5 — sınırı 0 olan kart Tahsilat seçicisinde önerilmez; sınırı 300 olan önerilir", async () => {
    await openAccount(c0.id, '[data-entry="in"]');
    await page.click(`${TOP} [data-entry="in"]`);
    await page.waitForTimeout(800);
    const text0 = norm(await page.locator(TOP).textContent());
    ok(!/Bu carinin açık taksit kartı var/.test(text0) && (await page.$(`${TOP} .hof-form input[name="amount"]`)) !== null, `iade 600 (sınır 0): seçici yok, taksit dışı tahsilat formu açıldı ("${text0.slice(0, 90)}")`);
    await shot("tahsilat-sinir-0-dogrudan-form");
    await closeAll();
    await openAccount(c3.id, '[data-entry="in"]');
    await page.click(`${TOP} [data-entry="in"]`);
    await page.waitForSelector(`${TOP} [data-plan]`, { timeout: 15000 }).catch(() => null);
    const text3 = norm(await page.locator(TOP).textContent());
    ok(/Bu carinin açık taksit kartı var/.test(text3) && /Taksite Yaz/.test(text3), `iade 300 (sınır 300): seçici kartı önerir ("${text3.slice(0, 120)}")`);
    await shot("tahsilat-sinir-300-secici");
  });
  await step("Madde 4 — kart penceresi: taksit 2 'İade ile Kapandı', Hareketler'de iade satırı, Tahsil Edilen yalnız para, İade ile Kapanan ayrı", async () => {
    await closeAll();
    await page.evaluate(id => window.HOF.plans.open(id), c3.planId);
    await page.waitForSelector(`${TOP} .hof-plan-items tbody tr`, { timeout: 30000 });
    await page.waitForTimeout(500);
    const rows = await page.$$eval(`${TOP} .hof-plan-items tbody tr`, list => list.map(tr => tr.textContent.replace(/\s+/g, " ").trim()));
    ok(/İade ile Kapandı/.test(rows[1] || "") && !/İade ile Kapandı/.test(rows[0] || "") && !/İade ile Kapandı/.test(rows[2] || ""), `taksit 2 'İade ile Kapandı', 1 ve 3 değil (${rows.join(" | ").slice(0, 260)})`);
    const kpi = norm(await page.locator(`${TOP} .hof-plans-kpis`).first().textContent());
    ok(/₺300,00\s*Tahsil Edilen · %33\s*₺300,00\s*İade ile Kapanan · iade \/ değersiz, tahsilat sayılmaz\s*₺300,00\s*Kalan/.test(kpi) && !/değersiz ile kapanan/.test(kpi), `göstergeler (G1b B2 — ayrı 'İade ile Kapanan'): Tahsil Edilen 300 · İade ile Kapanan 300 · Kalan 300 ("${kpi.slice(0, 240)}")`);
    const kutu = sel =>
      page.$eval(sel, node => {
        const s = getComputedStyle(node);
        const r = node.getBoundingClientRect();
        const strong = getComputedStyle(node.querySelector("strong"));
        const span = getComputedStyle(node.querySelector("span"));
        return { border: s.border, radius: s.borderRadius, padding: s.padding, background: s.backgroundColor, top: Math.round(r.top), height: Math.round(r.height), strong: [strong.fontFamily, strong.fontSize, strong.fontWeight].join(" "), span: [span.fontFamily, span.fontSize, span.fontWeight, span.color].join(" ") };
      });
    const iadeKutu = await kutu(`${TOP} .hof-plans-kpis [data-plan-returned]`).catch(() => "(kutu yok)");
    const tahsilKutu = await kutu(`${TOP} .hof-plans-kpis > div:nth-child(2)`);
    ok(JSON.stringify(iadeKutu) === JSON.stringify(tahsilKutu), `'İade ile Kapanan' kutusu komşusu Tahsil Edilen ile aynı görünüm ve aynı satırda (ders 57): ${JSON.stringify(iadeKutu)} / ${JSON.stringify(tahsilKutu)}`);
    const cip = async id => norm(await page.locator(`${TOP} [data-entry-filter="${id}"] b`).first().textContent().catch(() => "?"));
    const sayac = norm(await page.locator(`${TOP} .hof-plan-section h4:has-text("Hareketler") span`).first().textContent().catch(() => "?"));
    const [tumu, tahsilat, odeme] = [await cip("all"), await cip("in"), await cip("out")];
    ok(sayac === "2" && tumu === "2" && tahsilat === "1" && odeme === "0", `Hareketler sayacı ve 'Tümü' çipi iade satırını sayar (G1b D1): sayaç ${sayac}, Tümü ${tumu}, Tahsilat ${tahsilat}, Ödeme / İade ${odeme}`);
    const ret = norm(await page.locator(`${TOP} [data-return-row]`).first().textContent().catch(() => "(satır yok)"));
    ok(/^10\.01\.2027\s*İade ile Kapandı · 2\. taksit IAD\d+\s*İade ile kapanan ₺300,00 · tahsilat değildir, Kasa’ya girmez$/.test(ret), `Hareketler'de iade satırı: "${ret}"`);
    const entryCell = await styleOf(`${TOP} .hof-plans-entries tbody tr[data-entry] td:nth-child(2) b`);
    const retCell = await styleOf(`${TOP} .hof-plans-entries tbody tr[data-return-row] td:nth-child(2) b`);
    ok(JSON.stringify(entryCell) === JSON.stringify(retCell), `iade satırı tahsilat satırıyla aynı görünüm (ders 57): ${JSON.stringify(retCell)} / ${JSON.stringify(entryCell)}`);
    const paidBadge = await styleOf(`${TOP} .hof-plan-items tbody tr:nth-child(1) .hof-plan-badge`);
    const retBadge = await styleOf(`${TOP} .hof-plan-items tbody tr:nth-child(2) .hof-plan-badge`);
    ok(JSON.stringify(paidBadge) === JSON.stringify(retBadge), `'İade ile Kapandı' rozeti 'Ödendi' rozetiyle aynı görünüm: ${JSON.stringify(retBadge)}`);
    await page.locator(`${TOP} [data-return-row]`).first().scrollIntoViewIfNeeded().catch(() => null);
    await shot("kart-penceresi-iade-ile-kapandi");
  });
  await step("G1b (a) — kapsayan Mevcut Borç kartı + kilitli iade 300: '+ Tahsilat' formu sunucunun sınırını önerir (Kalan ₺600,00, önerilen 600,00; 'carinin avansı' notu yok)", async () => {
    await closeAll();
    await page.evaluate(id => window.HOF.plans.open(id), c4.planId);
    await page.waitForSelector(`${TOP} [data-act="pay"]`, { timeout: 30000 });
    await page.waitForTimeout(400);
    await page.click(`${TOP} [data-act="pay"]`);
    await page.waitForSelector(`${TOP} .hof-form input[name="amount"]`, { timeout: 15000 });
    await page.waitForTimeout(300);
    const value = await page.inputValue(`${TOP} .hof-form input[name="amount"]`);
    const text = norm(await page.locator(TOP).textContent());
    ok(value === "600,00", `önerilen tutar sunucunun sınırı 600,00 (G1'de 900,00): "${value}"`);
    ok(/Kalan ₺600,00 · sıradaki 1\. taksit ₺600,00/.test(text) && !/Kartın kendi tahsilatlarına göre kalanı/.test(text), `form 'Kalan ₺600,00 · sıradaki 1. taksit ₺600,00' ("${text.slice(0, 220)}")`);
    ok((await page.$(`${TOP} [data-cover-note]`)) === null && !/Carinin avansı/.test(text), "iade 'carinin avansı' diye yazılmaz (kapsama notu yok)");
    await shot("kapsayan-kart-tahsilat-formu-sinir-600");
    const fazla = await ctxC.api.post(`/api/workspace/plans/${c4.planId}/entries`, { kind: "in", amount: "600,01", method: "cash", date: "2027-01-20", cashForce: true, similarOk: true });
    ok(fazla.status === 409, `600,01 sunucuda reddedilir (sınır aynen): ${fazla.status}`);
  });
  await contextC.close();

  // ---------- Sunucu D: AKAN saat — '+ Tahsilat' formunun cümlesi satırın gerçek durumundan (G1c; dk-g1b B-1, S-G1-FREN = A) ----------
  ctxD = await boot({ now: "2027-01-20T10:00:00" });
  const apiD = ctxD.api;
  const kurD = async (ad, tur) => {
    const C = (await must("cari", apiD.post("/api/workspace/accounts", { name: ad, type: "customer", registeredOn: "2026-10-01" }))).id;
    const kendi = tur === "kendi" || tur === "avans";
    const lines = tur === "kismi" || tur === "karma" ? [{ name: "Hizmet", qty: 6, unitPrice: 150, discountRate: 0, vatRate: 0 }] : [{ name: "Hizmet", qty: 3, unitPrice: 300, discountRate: 0, vatRate: 0 }];
    const F = await must("fatura", apiD.post("/api/workspace/invoices", { kind: "sale", accountId: C, issueDate: "2026-12-01", lines, payment: kendi ? { ...pay, rest: "installments", installments: { count: 3, firstDue: "2027-02-01" } } : pay, force: true, cashForce: true }));
    const lineId = (await must("fatura", apiD.get(`/api/workspace/invoices/${F.id}`))).lines[0].id;
    let planId = F.planId || F.plan?.id;
    if (tur === "kendi") await must("kart tahsilatı", apiD.post(`/api/workspace/plans/${planId}/entries`, { kind: "in", amount: "300", method: "cash", date: "2026-12-10", cashForce: true }));
    if (!kendi) {
      const r = await must("Mevcut Borç kartı", apiD.post("/api/workspace/plans", { name: `${ad} Kart`, registeredOn: "2026-12-02", total: "900,00", accountId: C, mode: "auto", count: "3", firstDue: "2027-01-15", coversBalance: true }));
      planId = r.id ?? r.plan?.id;
    }
    return { C, F: F.id, lineId, planId };
  };
  const d = { tam: await kurD("Akan Kapsayan Tam", "tam"), kismi: await kurD("Akan Kapsayan Kısmi", "kismi"), karma: await kurD("Akan Kapsayan Karma", "karma"), kendi: await kurD("Akan Kendi Kart", "kendi"), avans: await kurD("Akan Kendi Avans", "avans") };
  await must("kilit", apiD.put("/api/admin/period-lock", { lockedUntil: "2026-12-31", force: true }));
  for (const c of [d.tam, d.kismi, d.karma, d.kendi]) await must("iade", apiD.post("/api/workspace/invoices", { kind: "sale_return", accountId: c.C, originalId: c.F, issueDate: "2027-01-10", lines: [{ originLineId: c.lineId, qty: 1 }], payment: {}, force: true, cashForce: true }));
  await must("bağsız tahsilat (karma)", apiD.post(`/api/workspace/accounts/${d.karma.C}/entries`, { kind: "in", amount: "150", date: "2027-01-12", method: "cash", cashForce: true, similarOk: true, note: "bağsız" }));
  await must("bağsız tahsilat (avans)", apiD.post(`/api/workspace/accounts/${d.avans.C}/entries`, { kind: "in", amount: "300", date: "2027-01-12", method: "cash", cashForce: true, similarOk: true, note: "bağsız" }));
  const contextD = await openPage(ctxD.server);
  const formOf = async planId => {
    await closeAll();
    await page.evaluate(id => window.HOF.plans.open(id), planId);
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
    return { kpi, rows, sentence, value, note };
  };
  await step("G1c (tam) — akan saat; kapsayan kart + kilitli iade 300: taksit 1 (vadesi 5 gün geçmiş) satırda iadeyle kapalı → form 'gecikti' demez, 'iade / değersiz ile kapalı görünüyor' der", async () => {
    const f = await formOf(d.tam.planId);
    const row = f.rows[0] || "";
    ok(/^1\.\s*15\.01\.2027/.test(row) && /iade \/ değersiz ₺300,00\s*₺0,00/.test(row) && !/gecikti/i.test(row), `taksit 1 satırda iadeyle kapalı, gecikti yazmaz (2B-S3 = A): "${row}"`);
    ok(/₺600,00\s*Kalan/.test(f.kpi) && /₺0,00\s*Geciken · 0 taksit/.test(f.kpi), `göstergeler: Kalan 600 (KS41-2 = B), Geciken 0 ("${f.kpi}")`);
    ok(/Kalan ₺600,00 · sıradaki 1\. taksit ₺300,00 \(iade \/ değersiz ile kapalı görünüyor\)/.test(f.sentence) && !/gecikti/.test(f.sentence), `form cümlesi satırla çelişmez (DÜŞÜK-4): "${f.sentence}"`);
    ok(f.value === "300,00" && f.note === "", `önerilen 300,00 (S118 = B; sınırı aşmaz), kapsama notu yok: "${f.value}" / "${f.note}"`);
    await shot("akan-kapsayan-tam-form");
  });
  await step("G1c (kısmi) — kapsayan kart + kilitli iade 150 (taksit 1'in yarısı): form kapalı görünen KISMI yazar; satır 'Kısmen · Gecikti', Geciken 150", async () => {
    const f = await formOf(d.kismi.planId);
    const row = f.rows[0] || "";
    ok(/5 gün gecikti/.test(row) && /iade \/ değersiz ₺150,00\s*₺150,00\s*Kısmen · Gecikti/.test(row), `taksit 1: iade 150, kalan 150, kısmen ve gecikmiş: "${row}"`);
    ok(/₺750,00\s*Kalan/.test(f.kpi) && /₺150,00\s*Geciken · 1 taksit/.test(f.kpi), `göstergeler: Kalan 750, Geciken 150 ("${f.kpi}")`);
    ok(/Kalan ₺750,00 · sıradaki 1\. taksit ₺300,00 \(₺150,00 kadarı iade \/ değersiz ile kapalı görünüyor\)/.test(f.sentence), `form cümlesi: "${f.sentence}"`);
    ok(f.value === "300,00" && f.note === "", `önerilen 300,00, kapsama notu yok: "${f.value}" / "${f.note}"`);
    await shot("akan-kapsayan-kismi-form");
  });
  await step("G1c (karma) — kısmi + 12.01 bağsız tahsilat 150: taksit 1 iade 150 + avans 150 ile kapalı → form nedeni satırdan, İKİSİNİ birden yazar", async () => {
    const f = await formOf(d.karma.planId);
    const row = f.rows[0] || "";
    ok(/₺150,00\s*iade \/ değersiz ₺150,00\s*₺0,00/.test(row) && !/gecikti/i.test(row), `taksit 1: ödenen 150 (avans), iade 150, kalan 0: "${row}"`);
    ok(/₺150,00\s*Tahsil Edilen/.test(f.kpi) && /₺150,00\s*İade ile Kapanan/.test(f.kpi) && /₺600,00\s*Kalan/.test(f.kpi) && /₺0,00\s*Geciken · 0 taksit/.test(f.kpi), `göstergeler: Tahsil Edilen 150, İade ile Kapanan 150, Kalan 600, Geciken 0 ("${f.kpi}")`);
    ok(/Kalan ₺600,00 · sıradaki 1\. taksit ₺300,00 \(iade \/ değersiz ve carinin avansıyla kapalı görünüyor\)/.test(f.sentence), `form cümlesi: "${f.sentence}"`);
    await shot("akan-kapsayan-karma-form");
  });
  await step("G1c (kendi / avans) — kapalı görünmeyen taksitte cümle değişmez; yalnız avansla kapalıda DÜŞÜK-4 cümlesi ve kapsama notu AYNEN", async () => {
    const k = await formOf(d.kendi.planId);
    ok(/Kalan ₺300,00 · sıradaki 3\. taksit ₺300,00 \(71 gün kaldı\)/.test(k.sentence) && !/kapalı görünüyor/.test(k.sentence), `kendi kartı (iade 2. taksiti kapattı; 3. açık): "${k.sentence}"`);
    const a = await formOf(d.avans.planId);
    ok(/Kartın kendi tahsilatlarına göre kalanı ₺900,00 · sıradaki 1\. taksit ₺300,00 \(carinin avansıyla kapalı görünüyor\)/.test(a.sentence), `avans (iadesiz): "${a.sentence}"`);
    ok(a.note === "Carinin avansı bu kartın 300,00 TL'sini kapatıyor.", `kapsama notu AYNEN: "${a.note}"`);
    await shot("akan-kendi-avans-form");
  });
  await contextD.close();

  // ---------- Sunucu E: 2.5.4 d4 — sınır tek alandan (dört yol), "Hangi Taksite" listesinde neden, not yalnız avans ----------
  // Kart 900 (3 × 300; 01.02 / 01.03 / 01.04.2027), kilit 31.12.2026. Ek borç 500 (vade 01.06) kartın bakiyeye göre küçülmesini önler. Beklenen sayılar ELLE:
  //   E1 stok iadesi 300 + avans 100 → not 100,00 · E2 yalnız stok iadesi → not yok · E3 yalnız alış 300 → not yok, neden "carinin alacağıyla" · E7 kilitli iade 150 → yalnız 1. taksitte neden
  //   E10 / E11 kayıttaki Taksit Planı (kendi kartı, kilitli iade 300 1. taksiti kapattı) → ₺ yalnız 2. ve 3.'de, form 2. taksit · E12–E16 tek taksitli 900 (25.01), iade 300 → 600,00.
  ctxE = await boot({ now: "2027-01-20T10:00:00" });
  const apiE = ctxE.api;
  const staged = await must("tablo yükle", apiE.post("/api/workspace/dataset/stage", { kind: "excel", fileName: "d4.xlsx", sheets: [{ name: "Aktif", matrix: [["Dosya No", "Borçlu", "Telefon", "Tutar"], ["2026/1", "Derya İadeli", "0532 999 99 91", "900"], ["2026/2", "Tuna Tek", "0532 999 99 92", "900"]] }] }));
  await must("tablo onayla", apiE.post("/api/workspace/dataset/commit", { stageId: staged.stageId, mode: "replace" }));
  const satirlar = (await must("tablo satırları", apiE.get(`/api/trpc/sheets.getRows?input=${encodeURIComponent(JSON.stringify({ json: {} }))}`))).result.data.json.rows;
  const anahtar = no => satirlar.find(row => row["Dosya No"] === no).__hofKey;
  const urun = (await must("stok", apiE.post("/api/workspace/stock", { kind: "goods", code: "D4", name: "Ürün", unit: "Adet", salePrice: "300", openingQty: "100" }))).id;
  const kurE = async (ad, { kendi = false, ek = false, qty = 3, price = 300, count = 3, firstDue = "2027-02-01", kayit = "" } = {}) => {
    const C = (await must("cari", apiE.post("/api/workspace/accounts", { name: ad, type: "customer", registeredOn: "2026-10-01" }))).id;
    const F = await must("fatura", apiE.post("/api/workspace/invoices", { kind: "sale", accountId: C, issueDate: "2026-12-01", lines: [{ name: "Hizmet", qty, unitPrice: price, discountRate: 0, vatRate: 0 }], payment: kendi ? { ...pay, rest: "installments", installments: { count, firstDue } } : pay, force: true, cashForce: true }));
    let planId = F.planId || F.plan?.id;
    if (!kendi) {
      const r = await must("Mevcut Borç kartı", apiE.post("/api/workspace/plans", { name: `${ad} Kart`, registeredOn: "2026-12-02", total: "900,00", accountId: C, mode: "auto", count: String(count), firstDue, coversBalance: true }));
      planId = r.id ?? r.plan?.id;
    }
    if (ek) await must("ek borç", apiE.post(`/api/workspace/accounts/${C}/entries`, { kind: "debt", amount: "500", date: "2026-12-20", dueDate: "2027-06-01", note: "ek" }));
    if (kayit) await must("kayda bağla", apiE.put(`/api/workspace/plans/${planId}`, { caseKey: anahtar(kayit), caseTitle: kayit }));
    const lineId = (await must("fatura", apiE.get(`/api/workspace/invoices/${F.id}`))).lines[0].id;
    return { C, F: F.id, lineId, planId };
  };
  const e = {
    e1: await kurE("Stok İadesi ve Avans", { ek: true }), e2: await kurE("Yalnız Stok İadesi", { ek: true }), e3: await kurE("Yalnız Alış", { ek: true }), e7: await kurE("Kısmi İade", { qty: 6, price: 150 }),
    kayit: await kurE("Derya İadeli", { kendi: true, kayit: "2026/1" }), tek: await kurE("Tuna Tek", { count: 1, firstDue: "2027-01-25", kayit: "2026/2" }),
  };
  await must("kilit", apiE.put("/api/admin/period-lock", { lockedUntil: "2026-12-31", force: true }));
  for (const c of [e.e1, e.e2]) await must("stok iadesi", apiE.post(`/api/workspace/stock/${urun}/moves`, { kind: "in", qty: "1", unitPrice: "300", pay: "account", accountId: c.C, date: "2027-01-10", reason: "return" }));
  await must("kart seçilmeden 100", apiE.post(`/api/workspace/accounts/${e.e1.C}/entries`, { kind: "in", amount: "100", date: "2027-01-12", method: "cash", cashForce: true, similarOk: true }));
  await must("alış", apiE.post("/api/workspace/invoices", { kind: "purchase", number: "D4-ALIS-1", accountId: e.e3.C, issueDate: "2027-01-11", lines: [{ name: "Mal", qty: 1, unitPrice: 300, discountRate: 0, vatRate: 0 }], payment: pay, force: true, cashForce: true }));
  for (const c of [e.e7, e.kayit, e.tek]) await must("iade", apiE.post("/api/workspace/invoices", { kind: "sale_return", accountId: c.C, originalId: c.F, issueDate: "2027-01-10", lines: [{ originLineId: c.lineId, qty: 1 }], payment: {}, force: true, cashForce: true }));
  const contextE = await openPage(ctxE.server);
  // Süreç saati kaydırıldığından (surec-saati-sabah) akan sayfa saati sunucunun gününden ileri gidebilir; formun Tarih'i bugünü okur → sayfa sunucunun anına sabitlenir.
  const sayfaAni = ctxE.server.clock.ms(); // süreç saatiyle okunur, sayfaya gerçek Date ile yazılır
  await withRealDate(() => page.clock.setFixedTime(sayfaAni));
  const secenekler = () => page.$$eval(`${TOP} .hof-form select[name="itemId"] option`, list => list.slice(1).map(option => option.textContent.replace(/\s+/g, " ").trim()));
  const acikForm = async () => {
    await page.waitForSelector(`${TOP} .hof-form select[name="itemId"]`, { timeout: 15000 });
    await page.waitForTimeout(300);
    return { value: await page.inputValue(`${TOP} .hof-form input[name="amount"]`), text: norm(await page.locator(TOP).textContent()), list: await secenekler(), note: norm(await page.locator(`${TOP} [data-cover-note]`).first().textContent({ timeout: 500 }).catch(() => "")) };
  };
  const kayitSec = async no => {
    await closeAll();
    await page.evaluate(key => window.HOF.revealRecord(key), anahtar(no));
    await page.waitForFunction(key => window.HOF.selectedCase()?.key === key && document.querySelectorAll("#hof-case-plan:not([hidden]) tbody tr").length > 0, anahtar(no), { timeout: 15000 });
    await page.waitForTimeout(500);
  };
  await step("d4 E1–E3 — avans notu yalnız avansı söyler; listede nedeni yazar (iade / avans / alacak)", async () => {
    await formOf(e.e1.planId);
    const a = await acikForm();
    ok(a.note === "Carinin avansı bu kartın 100,00 TL'sini kapatıyor.", `E1 stok iadesi 300 + avans 100: "${a.note}"`);
    ok(/1\. taksit .* kalan ₺300,00 \(iade \/ değersiz ile kapalı görünüyor\)$/.test(a.list[0]) && /2\. taksit .* kalan ₺300,00 \(₺100,00 kadarı carinin avansıyla kapalı görünüyor\)$/.test(a.list[1]) && /kalan ₺300,00$/.test(a.list[2]), `E1 liste: ${a.list.join(" | ")}`);
    const select = page.locator(`${TOP} .hof-form select[name="itemId"]`);
    await select.selectOption({ index: 1 });
    ok((await select.inputValue()) !== "", "iadeyle kapalı görünen taksit yine seçilebilir");
    await select.scrollIntoViewIfNeeded();
    await shot("d4-e1-not-100-liste-neden");
    await formOf(e.e2.planId);
    const b = await acikForm();
    ok(b.note === "" && !/avans/i.test(b.text.slice(0, b.text.indexOf("Tutar seçilen"))), `E2 yalnız stok iadesi: avans yazmaz ("${b.note}")`);
    await shot("d4-e2-yalniz-iade");
    await formOf(e.e3.planId);
    const c = await acikForm();
    ok(c.note === "" && /1\. taksit ₺300,00 \(carinin alacağıyla kapalı görünüyor\)/.test(c.text), `E3 yalnız alış: not yok, neden alacak ("${c.text.slice(c.text.indexOf("Kartın"), c.text.indexOf("Tutar seçilen"))}")`);
    await shot("d4-e3-yalniz-alis");
  });
  await step("d4 E7 — kısmi iade: neden yalnız iadenin kapattığı 1. taksitin yanında", async () => {
    await formOf(e.e7.planId);
    const f = await acikForm();
    ok(JSON.stringify(f.list) === JSON.stringify(["1. taksit · 01.02.2027 · kalan ₺300,00 (₺150,00 kadarı iade / değersiz ile kapalı görünüyor)", "2. taksit · 01.03.2027 · kalan ₺300,00", "3. taksit · 01.04.2027 · kalan ₺300,00"]), `liste: ${f.list.join(" | ")}`);
    await page.locator(`${TOP} .hof-form select[name="itemId"]`).selectOption({ index: 1 });
    await shot("d4-e7-liste");
  });
  await step("d4 E10 / E11 — kayıt sayfasındaki Taksit Planı: ₺ yalnız 2. ve 3. taksitte; form 2. taksiti önerir", async () => {
    await kayitSec("2026/1");
    const rows = await page.$$eval("#hof-case-plan tbody tr", list => list.map(tr => Boolean(tr.querySelector("[data-case-collect]"))));
    ok(JSON.stringify(rows) === "[false,true,true]", `₺ düğmesi satırlarda: ${JSON.stringify(rows)}`);
    await page.locator("#hof-case-plan").scrollIntoViewIfNeeded();
    await shot("d4-e11-kayit-taksit-plani");
    await page.locator("#hof-case-plan [data-case-collect]").first().click();
    const f = await acikForm();
    ok(f.value === "300,00" && /Kalan ₺600,00 · sıradaki 2\. taksit ₺300,00/.test(f.text) && f.list.length === 2 && f.list[0].startsWith("2. taksit"), `kayıttan form: ${f.value} · ${f.list.join(" | ")}`);
    await shot("d4-e10-kayittan-form");
  });
  await step("d4 E12–E16 — tek taksitli 900, iade 300: kart penceresi, kayıt, cari kartı ve zilden önerilen 600,00; 600,01 yazılmaz, 600,00 yazılır", async () => {
    await formOf(e.tek.planId);
    ok((await acikForm()).value === "600,00", "E12 kart penceresi: 600,00");
    await kayitSec("2026/2");
    await page.locator("#hof-case-plan [data-case-collect]").first().click();
    ok((await acikForm()).value === "600,00", "E13 kayıttaki Taksit Planı ₺: 600,00");
    await openAccount(e.tek.C, '[data-entry="in"]');
    await page.click(`${TOP} [data-entry="in"]`);
    await page.click(`${TOP} [data-plan="${e.tek.planId}"]`);
    ok((await acikForm()).value === "600,00", "E14 cari kartı → + Tahsilat → Taksite Yaz: 600,00");
    await closeAll();
    await page.evaluate(ids => window.HOF.plans.pay({ planId: ids.plan, itemId: ids.item, amount: 900 }), { plan: e.tek.planId, item: ctxE.store.get("SELECT id FROM plan_items WHERE plan_id = ?", e.tek.planId).id });
    ok((await acikForm()).value === "600,00", "E15 zil / Vade Takip'in yolu (tutar 900 ile gelir): 600,00");
    // İnsan gibi: 600,01 elle yazılır → soru çıkar, Vazgeç → yazılmaz; 600,00 yazılır → kart biter.
    const tahsil = () => ctxE.store.get("SELECT COALESCE(SUM(amount), 0) AS n FROM plan_entries WHERE plan_id = ?", e.tek.planId).n;
    await page.locator(`${TOP} .hof-form input[name="amount"]`).click({ clickCount: 3 });
    await page.keyboard.type("600,01", { delay: 60 });
    await page.keyboard.press("Tab");
    await shot("d4-e15-zilden-form");
    await page.click(`${TOP} .hof-form button[type="submit"]`);
    await page.waitForSelector(`${TOP} button:has-text("Fazlasını Avans Yaz")`, { timeout: 15000 });
    await shot("d4-e16-kalani-asan-tutar-sorusu");
    await page.click(`${TOP} button:has-text("Vazgeç")`);
    await page.waitForTimeout(600);
    ok(Number(tahsil()) === 0, `E16 600,01 yazılmadı (kart tahsilatı ${tahsil()})`);
    await page.locator(`${TOP} .hof-form input[name="amount"]`).click({ clickCount: 3 });
    await page.keyboard.type("600,00", { delay: 60 });
    await page.keyboard.press("Tab");
    await page.click(`${TOP} .hof-form button[type="submit"]`);
    await page.waitForFunction(() => /Tahsilat kaydedildi\. Kalan ₺0,00/.test(document.body.innerText), null, { timeout: 15000 });
    const son = await must("kart", apiE.get(`/api/workspace/plans/${e.tek.planId}`));
    ok(P.kurus(son.totals.paid) === 60000 && P.kurus(son.totals.remaining) === 0 && son.state === "done", `600 yazıldı: Tahsil Edilen ${son.totals.paid}, Kalan ${son.totals.remaining}, ${son.state}`);
    await shot("d4-e16-600-yazildi");
  });
  await contextE.close();
} catch (error) {
  failed += 1;
  console.log(`✗ kurulum hatası: ${String(error?.stack || error).split("\n").slice(0, 4).join(" ")}`);
} finally {
  await browser.close().catch(() => null);
  await ctxA?.server.close().catch(() => null);
  await ctxB?.server.close().catch(() => null);
  await ctxC?.server.close().catch(() => null);
  await ctxD?.server.close().catch(() => null);
  await ctxE?.server.close().catch(() => null);
}
ok(errors.length === 0, `sayfa hatası yok (${errors.slice(0, 3).join(" | ")})`);
console.log(`\nSONUÇ: ${passed} geçti, ${failed} kaldı (görüntüler ${OUT})`);
process.exit(failed ? 1 : 0);
