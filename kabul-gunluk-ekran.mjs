// 2.5.5 gunluk — KABUL, EKRANDAN: G1 faturadan POS ile tahsilat, G2 iki kişi, G5 vade fatura tarihiyle yürür, G9 kart ödemesinin cümlesi. Sonuç ekrandan VE veri tabanından; sabit bekleme yok, saat sahte.
import { mkdirSync } from "node:fs";
import path from "node:path";
import { ac, defter, imp, kalem } from "./kabul-ortak.mjs";
const { chromium } = await imp("node_modules/playwright/index.mjs");
const { ADMIN_PASSWORD, installPageClock } = await imp("test/helpers.mjs");
const BUGUN_TUTMAZ = ["P1", "P2", "P3", "P5", "R1", "R2", "V2", "V5", "K1", "K4"];
const D = defter(BUGUN_TUTMAZ), { hucre, bolum } = D;
const parca = new Set((process.env.BOLUM || "").split(",").filter(Boolean)), B = (ad, fn) => (!parca.size || parca.has(ad[0]) ? bolum(ad, fn) : null);
const RESIM = path.resolve("tmp/ekran"); mkdirSync(RESIM, { recursive: true });
const MODAL = ".hof-modal-backdrop.is-visible", UST = `${MODAL}:nth-last-child(1 of ${MODAL})`, inv = `${MODAL} .hof-invoices-modal`, W = "/api/workspace", BNK = `${W}/bank`;
const browser = await chromium.launch();
const oturumAc = async x => {
  await x.ok("kurulum geç", x.api.post(`${BNK}/setup/dismiss`, {}));
  const ctx = await browser.newContext({ viewport: { width: 1360, height: 900 }, locale: "tr-TR" });
  await ctx.addInitScript(() => document.addEventListener("DOMContentLoaded", () => document.head.appendChild(Object.assign(document.createElement("style"), { textContent: "#hof-license-bar,.hof-license-notice{display:none!important}" }))));
  const p = await ctx.newPage(); p.setDefaultTimeout(9000); p.hatalar = []; p.on("pageerror", e => p.hatalar.push(e.message));
  await installPageClock(p, x.s.server.app.config.now); await p.goto(`${x.s.server.base}/`);
  await p.fill("#hof-auth input[name=username]", "admin"); await p.fill("#hof-auth input[name=password]", ADMIN_PASSWORD);
  await Promise.all([p.waitForEvent("load"), p.click('#hof-auth button[type="submit"]')]); await p.waitForSelector("#hof-sidecard", { timeout: 30000 });
  return p;
};
const yazi = (p, s) => p.locator(s).innerText().then(t => t.replace(/\s+/g, " ").trim());
const cek = (p, ad) => p.screenshot({ path: path.join(RESIM, `${ad}.png`) }).catch(() => null);
const kimlik = r => r.invoice?.id || r.id;
const kapat = async p => { for (let i = 0; i < 6 && (await p.locator(MODAL).count()); i += 1) { const n = await p.locator(MODAL).count(); await p.keyboard.press("Escape"); const h = p.locator(`${UST} [data-answer="yes"]`); if (await h.count()) await h.first().click().catch(() => null); await p.waitForFunction(([s, k]) => document.querySelectorAll(s).length < k, [MODAL, n], { timeout: 2500 }).catch(() => null); } };
const bekle = (p, sel, deger, sure = 4000) => p.waitForFunction(([s, d]) => document.querySelector(s)?.value === d, [sel, deger], { timeout: sure }).catch(() => null);

// P) G1 — iki POS; 500 TL satış faturasından '+ Tahsilat Ekle' → POS, 3 taksit %3,5 → komisyon 17,50. Tek POS'ta 300 TL, 3 taksit → 10,50 (bugün hep Tek Çekim %2,5 → 7,50).
await B("P", async tut => {
  const x = await ac("2026-12-08"); tut(x);
  const h = await x.ok("hesap", x.api.post(`${BNK}/accounts`, { bankName: "Ziraat", name: "Vadesiz", kind: "demand", currency: "TRY", opening: { date: "2026-11-02", amount: "1000", confirmed: true } })), H = (h.account || h).id;
  await x.ok("kart", x.api.post(`${BNK}/accounts`, { bankName: "Garanti", name: "İşletme Kartı", kind: "card", currency: "TRY", cardLast4: "4321", cardLimit: "60000", statementDay: "5", dueDay: "15", opening: { date: "2026-11-02", amount: "0", confirmed: true } }));
  await x.ok("POS Kullan", x.api.put(`${BNK}/accounts/${H}`, { usePos: true }));
  const pos = {};
  for (const [i, ad] of ["Ziraat POS", "Garanti POS"].entries()) { const p = await x.ok(ad, x.api.post(`${BNK}/pos`, { name: ad, bankAccountId: H, kind: "physical", providerKind: "bank", tax: "bsmv_incl", valorRule: "business", valorDays: 1, installmentPayout: "monthly", provisionDays: 0, refundCommission: "none", merchantNo: `12345678${i}`, terminalNo: `T00${i}`, validFrom: "2026-10-01", rates: [{ installments: 1, rate: "2,5" }, { installments: 3, rate: "3,5" }] })); pos[ad] = (p.pos || p).id; }
  const C = await x.cari("Pos Müşterisi"), T = await x.cari("Demir Yapı", "supplier");
  const f1 = kimlik(await x.fatura("sale", C, "2026-12-07", [kalem(500, { vatRate: 0 })])), a1 = kimlik(await x.fatura("purchase", T, "2026-12-07", [kalem(200, { vatRate: 0 })], { scenario: "expense_purchase" }));
  const p = await oturumAc(x);
  const formAc = async id => { await kapat(p); await p.evaluate(i => window.HOF.invoices.openDoc(i), id); await p.locator(`${inv} [data-act="pay"]`).click(); await p.locator(`${UST} [name="method"]`).waitFor(); await p.selectOption(`${UST} [name="method"]`, "card"); await p.locator(`${UST} [data-bank-pick], ${UST} [data-pos-pick]`).first().waitFor({ state: "attached", timeout: 3000 }).catch(() => null); };
  const posKutusu = () => p.locator(`${UST} [data-pos-pick="sale"]`);
  const satislar = async () => (await x.ok("POS İşlemleri", x.api.get(`${BNK}/pos/sales`))).sales.map(s => [s.posName || s.pos?.name || (s.posId === pos["Garanti POS"] ? "Garanti POS" : "Ziraat POS"), Number(s.installments), (s.commissionMinor ?? s.commission?.minor) / 100]);
  await formAc(f1);
  await hucre("P1", "satış faturasının formunda POS, POS Taksit Sayısı, Provizyon No ve son 4 hane kutuları", [true, 1, 1, 1, 1], async () => { await cek(p, "p1-form"); const k = posKutusu(); if (!(await k.count())) return [false, 0, 0, 0, 0]; return [await k.isVisible(), await k.locator('[name="posId"]').count(), await k.locator('[name="posInstallments"]').count(), await k.locator('[name="authCode"]').count(), await k.locator('[name="cardLast4"]').count()]; });
  await hucre("P2", "yanlış 'POS tanımlı olmadığı için' cümlesi yok", false, async () => /POS tanımlı olmadığı/.test(await yazi(p, UST)));
  // POS'u göndermeyen kod 400 "POS seçin" ile durur; taksiti göndermeyen kod komisyonu 12,50 yazar.
  await hucre("P3", "Garanti POS, 3 taksit: kayıt yazılır, komisyon 17,50, faturanın açığı kapanır", [[["Garanti POS", 3, 17.5]], 0], async () => {
    if (await posKutusu().count()) { await posKutusu().locator('[name="posId"]').selectOption(pos["Garanti POS"]); await posKutusu().locator('[name="posInstallments"]').selectOption("3"); }
    await p.locator(`${UST} .hof-form button[type="submit"], ${UST} button[type="submit"]`).first().click(); await p.waitForFunction(s => !document.querySelector(`${s} [name="method"]`) || document.querySelector(`${s} .hof-form-error:not(:empty)`), UST, { timeout: 6000 }).catch(() => null); await cek(p, "p3-kayit"); return [await satislar(), await x.bakiye(C)];
  });
  await formAc(a1);
  await hucre("P4", "alış faturasında POS kutusu yok, Kredi Kartı satırı var (DEĞİŞMEZ)", [0, true], async () => { await cek(p, "p4-alis"); return [await posKutusu().count(), /İşletme Kartı/.test(await yazi(p, UST))]; });
  await kapat(p); await x.ok("POS pasife", x.api.post(`${BNK}/pos/${pos["Garanti POS"]}/status`, { status: "passive" }));
  const once = (await satislar()).length, f2 = kimlik(await x.fatura("sale", C, "2026-12-08", [kalem(300, { vatRate: 0 })])); await formAc(f2);
  await hucre("P5", "tek etkin POS'ta taksit seçilir: 300 TL, 3 taksit → komisyon 10,50 (Tek Çekim 7,50 değil); pasif POS önerilmez", [[["Ziraat POS", 3, 10.5]], false], async () => {
    const t = await yazi(p, UST); if (await posKutusu().count()) await posKutusu().locator('[name="posInstallments"]').selectOption("3"); await cek(p, "p5-tek-pos"); await p.locator(`${UST} button[type="submit"]`).first().click(); await p.waitForFunction(s => !document.querySelector(`${s} [name="method"]`), UST, { timeout: 6000 }).catch(() => null); const s = await satislar(); return [s.length > once ? s.filter(r => r[2] === 10.5 || r[2] === 7.5) : [], /Garanti POS/.test(t)];
  });
  await hucre("P6", "sayfa hatası yok (DEĞİŞMEZ)", [], () => p.hatalar);
  await p.context().close();
});

// R) G2 — form açıkken başka kişi 500'ü 640 yapar; bu kişi not yazıp kaydeder.
await B("R", async tut => {
  const x = await ac("2026-12-08"); tut(x);
  const C = await x.cari("Ege Yapı"), id = kimlik(await x.fatura("sale", C, "2026-12-01", [kalem(500, { vatRate: 0 })])); const p = await oturumAc(x);
  const v = await x.faturaOku(id).then(d => d.invoice || d);
  await p.evaluate(i => window.HOF.invoices.openDoc(i), id); await p.locator(`${inv} [data-act="modify"]`).click(); await p.locator(`${inv} [data-lines]`).waitFor();
  x.s.server.clock.set("2026-12-08T10:05:00+03:00");
  await x.ok("öbür kişi", x.api.post(`${W}/invoices/${id}/edit`, { kind: v.kind, scenario: v.scenario, accountId: C, issueDate: v.issueDate, issueTime: v.issueTime, profile: v.profile, currency: "TRY", number: v.number, note: "", lines: v.lines.map(l => ({ name: l.name, unit: l.unit, qty: String(l.qty), unitPrice: "640", discountRate: "0", vatRate: "0" })), payment: { cash: [], cheques: [], endorse: [], rest: "open", dueDate: v.dueDate || "" }, force: true }));
  x.s.server.clock.set("2026-12-08T10:10:00+03:00");
  await p.locator(`${inv} [data-f="note"]`).click(); await p.keyboard.type("Aralık teslimi", { delay: 25 }); await p.keyboard.press("Tab");
  await p.locator(`${inv} [data-act="issue"]`).click();
  await p.waitForFunction(([s, m]) => /yeniden deneyin/i.test(document.body.innerText) || document.querySelector(`${m} [data-answer="yes"]`) || !document.querySelector(`${s} [data-lines]`), [inv, UST], { timeout: 7000 }).catch(() => null);
  const evet = p.locator(`${UST} [data-answer="yes"]`); if (await evet.count()) { await evet.first().click(); await p.waitForFunction(s => /yeniden deneyin/i.test(document.body.innerText) || !document.querySelector(`${s} [data-lines]`), inv, { timeout: 7000 }).catch(() => null); }
  await cek(p, "r-cakisma"); const t = await p.evaluate(() => document.body.innerText);
  await hucre("R1", "cümle ekranda ('değiş…', 'yeniden deneyin'); öbür kişinin 640'ı durur", [true, true, 640], async () => [/değiş/.test(t), /yeniden deneyin/i.test(t), await x.bakiye(C)]);
  await hucre("R2", "form açık kalır, yazılan not kaybolmaz", "Aralık teslimi", async () => ((await p.locator(`${inv} [data-f="note"]`).count()) ? p.locator(`${inv} [data-f="note"]`).inputValue() : "form kapandı"));
  await hucre("R3", "sayfa hatası yok (DEĞİŞMEZ)", [], () => p.hatalar);
  await p.context().close();
});

// V) G5 — carinin vade günü 12 (ikinci carininki 30). Bugün 08.12 → 20.12; tarih 10.11 olunca 22.11.
await B("V", async tut => {
  const x = await ac("2026-12-08"); tut(x);
  const cari = async (name, dueDays) => (await x.ok(name, x.api.post(`${W}/accounts`, { name, type: "customer", registeredOn: "2026-01-01", dueDays, similarOk: true, force: true }))).id;
  const A = await cari("Ayşe Deneme", "12"), Z = await cari("Zeki Deneme", "30"); const p = await oturumAc(x);
  const VADE = `${inv} [data-payf="dueDate"]`, vade = () => p.locator(VADE).inputValue();
  const cariSec = async (ad, id) => { const d = p.locator(`${inv} [data-act="clear-account"]`); if (await d.count()) await d.first().click(); await p.fill(`${inv} [data-acc-query]`, ad); await p.locator(`${inv} .hof-acc-picker li[data-id="${id}"]`).dispatchEvent("mousedown"); };
  const yeni = async () => { await kapat(p); await p.evaluate(() => window.HOF.invoices.open({ account: {} })).catch(() => null); await p.locator(`${inv} [data-act="new"]`).first().click(); await p.click(`${inv} [data-scenario="service_sale"]`); await p.waitForSelector(`${inv} [data-lines]`); };
  const satir = async () => { await p.click(`${inv} [data-l="0"][data-f="name"]`); await p.keyboard.type("Danışmanlık", { delay: 25 }); await p.click(`${inv} [data-l="0"][data-f="unitPrice"]`); await p.keyboard.press("Control+A"); await p.keyboard.type("100", { delay: 25 }); await p.keyboard.press("Tab"); };
  const tarih = async g => { await p.fill(`${inv} [data-f="issueDate"]`, g); await p.keyboard.press("Tab"); };
  await yeni(); await cariSec("Ayşe", A); await satir(); await bekle(p, VADE, "2026-12-20");
  await hucre("V1", "tutar yazılınca vade 20.12.2026 dolar (DEĞİŞMEZ)", "2026-12-20", vade);
  await tarih("2026-11-10"); await bekle(p, VADE, "2026-11-22"); await cek(p, "v2-tarih");
  await hucre("V2", "sonra fatura tarihi 10.11 yapılınca vade 22.11.2026 (bugün 20.12'de kalır)", "2026-11-22", vade);
  await p.fill(VADE, "2026-12-31"); await p.keyboard.press("Tab"); await tarih("2026-11-15"); await p.waitForFunction(s => document.querySelector(s)?.value === "2026-11-15", `${inv} [data-f="issueDate"]`); await bekle(p, VADE, "2026-11-27", 1500);
  await hucre("V3", "elle yazılan vade (31.12) tarih değişince yerinde kalır (DEĞİŞMEZ)", "2026-12-31", vade);
  await yeni(); await tarih("2026-11-10"); await cariSec("Ayşe", A); await satir(); await bekle(p, VADE, "2026-11-22");
  await hucre("V4", "önce tarih, sonra tutar: 22.11 (DEĞİŞMEZ)", "2026-11-22", vade);
  await cariSec("Zeki", Z); await bekle(p, VADE, "2026-12-10"); await cek(p, "v5-cari");
  await hucre("V5", "cari değişince (vade günü 30) vade 10.12.2026", "2026-12-10", vade);
  await hucre("V6", "sayfa hatası yok (DEĞİŞMEZ)", [], () => p.hatalar);
  await p.context().close();
});

// K) G9 — kart 24.11.2026'da açıldı; 20.11 tarihli ödeme hiçbir hesaba yazılmaz (kayıt kuralı DEĞİŞMEZ), form da öyle söyler.
await B("K", async tut => {
  const x = await ac("2026-12-08"); tut(x);
  await x.ok("kart", x.api.post(`${BNK}/accounts`, { bankName: "Garanti", name: "İşletme Kartı", kind: "card", currency: "TRY", cardLast4: "4321", cardLimit: "60000", statementDay: "5", dueDay: "15", opening: { date: "2026-11-24", amount: "0", confirmed: true } }));
  await x.ok("hesap", x.api.post(`${BNK}/accounts`, { bankName: "Ziraat", name: "Vadesiz", kind: "demand", currency: "TRY", opening: { date: "2026-11-24", amount: "1000", confirmed: true } }));
  const T = await x.cari("Demir Yapı", "supplier"); const p = await oturumAc(x);
  const formAc = async (yol, gun) => { await kapat(p); await p.evaluate(i => window.HOF.accounts.pay(i, { amount: "12,34" }), T); await p.locator(`${UST} [name="amount"]`).waitFor(); await p.fill(`${UST} [name="amount"]`, "12,34"); await p.selectOption(`${UST} [name="method"]`, yol); await p.fill(`${UST} [name="date"]`, gun); await p.keyboard.press("Tab"); };
  const oku = async re => { await p.waitForFunction(([s, k]) => new RegExp(k).test(document.querySelector(s)?.innerText || ""), [UST, re], { timeout: 4000 }).catch(() => null); return yazi(p, UST); };
  await formAc("card", "2026-11-20"); const t1 = await oku("Hesabı Atanmamış"); await cek(p, "k1-acilistan-once");
  await hucre("K1", "açılıştan önceki kart ödemesinde 'İşlemden Sonra' yok; açılış ve Hesabı Atanmamış yazıyor", [false, true, true], () => [/İşlemden Sonra/.test(t1), /açılış/i.test(t1), /Hesabı Atanmamış/.test(t1)]);
  await hucre("K2", "kaydedilince satır hesapsız kalır (DEĞİŞMEZ)", "", async () => { await p.locator(`${UST} button[type="submit"]`).first().click(); const e = p.locator(`${UST} [data-answer="yes"]`); await p.waitForFunction(s => !document.querySelector(`${s} [name="method"]`) || document.querySelector(`${s} [data-answer="yes"]`), UST, { timeout: 6000 }).catch(() => null); if (await e.count()) { await e.first().click(); await p.waitForFunction(s => !document.querySelector(`${s} [name="method"]`), UST, { timeout: 6000 }).catch(() => null); } const r = x.store.get("SELECT fin_ref AS ref FROM account_entries WHERE account_id = ? ORDER BY rowid DESC", T); if (!r) throw new Error("kayıt yazılmadı"); return r.ref || ""; });
  await formAc("card", "2026-11-25"); const t3 = await oku("İşlemden Sonra"); await cek(p, "k3-acilistan-sonra");
  await hucre("K3", "açılıştan sonraki tarihte 'İşlemden Sonra' var, 'Hesabı Atanmamış' yok (DEĞİŞMEZ)", [true, false], () => [/İşlemden Sonra/.test(t3), /Hesabı Atanmamış/.test(t3)]);
  await p.fill(`${UST} [name="date"]`, "2026-11-20"); await p.keyboard.press("Tab"); await p.selectOption(`${UST} [name="method"]`, "bank"); const t4 = await oku("Hesabı Atanmamış"); await cek(p, "k4-havale");
  await hucre("K4", "havalede de aynı; tarih değişince cümle yenilenir", [false, true], () => [/İşlemden Sonra/.test(t4), /Hesabı Atanmamış/.test(t4)]);
  await hucre("K5", "sayfa hatası yok (DEĞİŞMEZ)", [], () => p.hatalar);
  await p.context().close();
});
await browser.close();
process.exit(D.bitir());
