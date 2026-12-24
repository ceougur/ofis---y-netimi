// 2.5.5 gunluk — KABUL, EKRANDAN (2. bölüm): G1 formdaki borç cümlesi, G5 vade (cari değişimi, İlk Vade, ayardaki Vade Günü), G9 (yetkisiz kullanıcı, bağlı ödeme, elle seçili kart), G10 (kuruş altı fiyat, taslaktaki ödeme, vadesiz çek). Beklenenler karar metninden ELLE; sonuç ekrandan VE veri tabanından.
import { ac, defter, imp, kalem } from "./kabul-ortak.mjs";
import { bekle, BNK, browser, cek, inv, kapat, kimlik, kullanici, oku, oturumAc, para, UST, W, yazi } from "./ekran-ortak.mjs";
const { pdfText, xlsxRows } = await imp("test/fixtures/rapor-dosya-oku.mjs");
const BUGUN_TUTMAZ = ["A1", "A2", "A3", "A4", "V7", "V8", "V9", "V11", "K6", "K7", "K9", "K10", "F1", "F2", "F3", "F4", "F6", "F8"];
const D = defter(BUGUN_TUTMAZ), { hucre, bolum } = D;
const parca = new Set((process.env.BOLUM || "").split(",").filter(Boolean)), B = (ad, fn) => (!parca.size || parca.has(ad[0]) ? bolum(ad, fn) : null);
const CUMLE = `Müşterinin borcu ${para("300,00")}, ${para("100,00")}['’]yi Mahsup Et ile bu faturadan düşebilirsiniz`;

// A) G1-6…8 — 400 TL fatura, 100 TL Alacak Yaz.
await B("A", async tut => {
  const x = await ac("2026-12-08"); tut(x);
  for (const [i, ad] of ["Vadesiz", "Yedek"].entries()) await x.ok("hesap", x.api.post(`${BNK}/accounts`, { bankName: i ? "Garanti" : "Ziraat", name: ad, kind: "demand", currency: "TRY", opening: { date: "2026-11-02", amount: "1000", confirmed: true } }));
  const S = async (C, t) => kimlik(await x.fatura("sale", C, "2026-12-01", [kalem(t, { vatRate: 0 })]));
  const a = await x.cari("Alacaklı Yazılan"), fa = await S(a, 400); await x.kayit(a, "credit", 100, "2026-12-02");
  const b = await x.cari("İki Faturalı"), fb = await S(b, 400); await S(b, 250); await x.kayit(b, "credit", 100, "2026-12-02");
  const c = await x.cari("Fazla Alacaklı"), fc = await S(c, 400); await x.kayit(c, "credit", 500, "2026-12-02");
  const e = await x.cari("Serbest Tahsilat"), fe = await S(e, 400); await x.kayit(e, "in", 100, "2026-12-02");
  const p = await oturumAc(x), kutu = () => p.locator(`${UST} [name="amount"]`).inputValue();
  const formAc = async id => { await kapat(p); await p.evaluate(i => window.HOF.invoices.openDoc(i), id); await p.locator(`${inv} [data-act="pay"]`).click(); await p.locator(`${UST} [name="method"]`).waitFor(); };
  await formAc(fa); const t1 = await oku(p, CUMLE, 3000); await cek(p, "a1-borc-cumlesi");
  await hucre("A1", "kutu 400, altında 'Müşterinin borcu 300 TL, 100 TL'yi Mahsup Et ile …' (kutuyu 300 yapan kod kırmızı)", ["400", true], async () => [(await kutu()).replace(/,00$/, ""), new RegExp(CUMLE).test(t1)]);
  await p.selectOption(`${UST} [name="method"]`, "bank"); const t2 = await oku(p, `${CUMLE}|hesabına`, 2500); await cek(p, "a2-havale");
  await hucre("A2", "yol Havale / EFT yapılınca cümle durur", true, () => new RegExp(CUMLE).test(t2));
  await p.selectOption(`${UST} [name="method"]`, "card"); const t2b = await oku(p, CUMLE, 2500); await p.selectOption(`${UST} [name="method"]`, "cash"); const t2c = await oku(p, CUMLE, 2500);
  await hucre("A3", "POS'ta ve yeniden Nakit'te de cümle BİR kez yazar", [1, 1], () => [t2b, t2c].map(t => (t.match(/Müşterinin borcu/g) || []).length));
  await formAc(fc); const t3 = await oku(p, "borcu yok", 2500); await cek(p, "a4-borcu-yok");
  await hucre("A4", "500 Alacak Yaz: 'borcu yok, 400,00 TL'yi Mahsup Et' (toplamı sınırlamayan kod 500 yazar)", [true, false], () => [new RegExp(`borcu yok, ${para("400,00")}['’]yi Mahsup Et`).test(t3), /500,00/.test(t3)]);
  await formAc(fb); const t4 = await yazi(p, UST), k4 = await kutu(); await formAc(fe); const t5 = await yazi(p, UST), k5 = await kutu();
  await hucre("A5", "iki faturalı (borç 550) ve serbest tahsilatlı müşteride cümle yok; kutular 400 ve 300 (DEĞİŞMEZ)", ["400", false, "300", false], () => [k4.replace(/,00$/, ""), /Müşterinin borcu/.test(t4), k5.replace(/,00$/, ""), /Müşterinin borcu/.test(t5)]);
  await hucre("A6", "sayfa hatası yok (DEĞİŞMEZ)", [], () => p.hatalar);
  await p.context().close();
});

// V) G5-3, G5-5, G5-7. Bugün 08.12.2026, KDV yok.
await B("V", async tut => {
  const x = await ac("2026-12-08"); tut(x);
  const cari = async (name, dueDays) => (await x.ok(name, x.api.post(`${W}/accounts`, { name, type: "customer", registeredOn: "2026-01-01", ...(dueDays ? { dueDays } : {}), similarOk: true, force: true }))).id;
  const A = await cari("Ayşe Deneme", "12"), Z = await cari("Zeki Deneme", "30"), G = await cari("Günsüz Deneme"); const p = await oturumAc(x);
  const VADE = `${inv} [data-payf="dueDate"]`, ILK = `${inv} [data-payf="installments.firstDue"]`, vade = () => p.locator(VADE).inputValue(), ilk = () => p.locator(ILK).inputValue();
  const cariSec = async (ad, id) => { const d = p.locator(`${inv} [data-act="clear-account"]`); if (await d.count()) await d.first().click(); await p.fill(`${inv} [data-acc-query]`, ad); await p.locator(`${inv} .hof-acc-picker li[data-id="${id}"]`).dispatchEvent("mousedown"); };
  const yeni = async () => { await kapat(p); await p.evaluate(() => window.HOF.invoices.open({ account: {} })).catch(() => null); await p.locator(`${inv} [data-act="new"]`).first().click(); await p.click(`${inv} [data-scenario="service_sale"]`); await p.waitForSelector(`${inv} [data-lines]`); };
  const satir = async () => { await p.click(`${inv} [data-l="0"][data-f="name"]`); await p.keyboard.type("Danışmanlık", { delay: 25 }); await p.click(`${inv} [data-l="0"][data-f="unitPrice"]`); await p.keyboard.press("Control+A"); await p.keyboard.type("100", { delay: 25 }); await p.keyboard.press("Tab"); };
  const tarih = async g => { await p.fill(`${inv} [data-f="issueDate"]`, g); await p.keyboard.press("Tab"); await bekle(p, `${inv} [data-f="issueDate"]`, g); };
  // Yazılan tarihten sonra hesap (calc) bir kez daha döner; sonuç durana kadar en çok 1,5 sn beklenir.
  const durul = () => p.waitForTimeout(1500);
  await yeni(); await tarih("2026-11-10"); await cariSec("Ayşe", A); await satir(); await bekle(p, VADE, "2026-11-22"); const v1 = await vade();
  await cariSec("Zeki", Z); await bekle(p, VADE, "2026-12-10"); const v2 = await vade(); await cariSec("Günsüz", G); await bekle(p, VADE, "", 2500); const v3 = await vade(); await cek(p, "v7-cari-degisimi");
  await hucre("V7", "tarih 10.11; vade günü 12 → 30 → yok: 22.11, 10.12, boş (ilk carininki kalan kod 22.11 × 3)", ["2026-11-22", "2026-12-10", ""], () => [v1, v2, v3]);
  await yeni(); await cariSec("Günsüz", G); await satir(); await p.locator(`${inv} [data-rest="installments"]`).check(); await p.locator(ILK).waitFor(); const i1 = await ilk(); await tarih("2026-11-10"); await bekle(p, ILK, "2026-12-10"); const i2 = await ilk(); await cek(p, "v8-ilk-vade");
  await hucre("V8", "Taksitlendir: 08.12'de İlk Vade 08.01.2027; fatura tarihi 10.11 yapılınca 10.12.2026", ["2027-01-08", "2026-12-10"], () => [i1, i2]);
  await p.fill(ILK, "2027-01-25"); await p.keyboard.press("Tab"); await tarih("2026-11-15"); await durul();
  await hucre("V10", "elle yazılan İlk Vade (25.01.2027) tarih değişince yerinde kalır (DEĞİŞMEZ)", "2027-01-25", ilk);
  await x.ok("ayar", x.api.put(`${W}/invoices/settings`, { defaults: { dueDays: 15 } })); await p.reload(); await p.waitForSelector("#hof-sidecard", { timeout: 30000 });
  await yeni(); await cariSec("Günsüz", G); await satir(); await bekle(p, VADE, "2026-12-23"); const s1 = await vade(); await tarih("2026-11-10"); await bekle(p, VADE, "2026-11-25"); const s2 = await vade(); await cek(p, "v9-ayar-gunu");
  await hucre("V9", "ayarda Vade Günü 15, cari günsüz: 23.12, tarih 10.11 olunca 25.11 (yalnız cariye bakan kod boş)", ["2026-12-23", "2026-11-25"], () => [s1, s2]);
  // Kaydedilen değer ekrandakiyle aynı: Kaydet sonrası veri tabanından.
  await hucre("V11", "kaydedilince veri tabanında vade 25.11.2026", "2026-11-25", async () => { await p.locator(`${inv} [data-act="issue"]`).click(); const e = p.locator(`${UST} [data-answer="yes"]`); await e.first().waitFor({ timeout: 6000 }).catch(() => null); if (await e.count()) await e.first().click(); await p.waitForFunction(s => !document.querySelector(`${s} [data-lines]`), inv, { timeout: 7000 }).catch(() => null); const r = x.store.get("SELECT due_date AS d FROM invoices WHERE account_id = ? AND status = 'issued' ORDER BY rowid DESC", G); if (!r) throw new Error("fatura kaydedilmedi"); return r.d; });
  await hucre("V12", "sayfa hatası yok (DEĞİŞMEZ)", [], () => p.hatalar);
  await p.context().close();
});

// K) G9-6, G9-7, G9-4 — kart ve hesap 24.11.2026'da açıldı.
await B("K", async tut => {
  const x = await ac("2026-12-08"); tut(x);
  const kart = (bankName, son) => x.ok("kart", x.api.post(`${BNK}/accounts`, { bankName, name: "İşletme Kartı", kind: "card", currency: "TRY", cardLast4: son, cardLimit: "60000", statementDay: "5", dueDay: "15", opening: { date: "2026-11-24", amount: "0", confirmed: true } })).then(r => (r.account || r).id);
  const K1 = await kart("Garanti", "4321"); await x.ok("hesap", x.api.post(`${BNK}/accounts`, { bankName: "Ziraat", name: "Vadesiz", kind: "demand", currency: "TRY", opening: { date: "2026-11-24", amount: "1000", confirmed: true } }));
  const T = await x.cari("Demir Yapı", "supplier"); await x.ok("bağlı ödeme", x.api.post(`${W}/accounts/${T}/entries`, { kind: "out", amount: "50", method: "card", bankAccountId: K1, date: "2026-11-25", cashForce: true, similarOk: true }));
  await kullanici(x, "yetkisiz1", ["accounts.view", "accounts.collect", "accounts.manage", "payments.create"]);
  const formAc = async (p, yol, gun) => { await kapat(p); await p.evaluate(i => window.HOF.accounts.pay(i, { amount: "12,34" }), T); await p.locator(`${UST} [name="amount"]`).waitFor(); await p.selectOption(`${UST} [name="method"]`, yol); await p.fill(`${UST} [name="date"]`, gun); await p.keyboard.press("Tab"); };
  const y = await oturumAc(x, "yetkisiz1"); await formAc(y, "card", "2026-11-20"); const t1 = await oku(y, "Hesabı Atanmamış"); await cek(y, "k6-yetkisiz");
  await hucre("K6", "Banka ve Kasa Görüntüleme yetkisi olmayan kullanıcı da cümleyi görür; bakiye sızmaz", [true, true, false], () => [/açılış tarihi 24\.11\.2026/.test(t1), /Hesabı Atanmamış/.test(t1), /Bakiye/.test(t1)]);
  await y.fill(`${UST} [name="date"]`, "2026-11-24"); await y.keyboard.press("Tab"); await y.waitForFunction(s => !/Hesabı Atanmamış/.test(document.querySelector(s)?.innerText || ""), UST, { timeout: 2500 }).catch(() => null); const t2 = await yazi(y, UST); await y.fill(`${UST} [name="date"]`, "2026-11-23"); await y.keyboard.press("Tab"); const t3 = await oku(y, "Hesabı Atanmamış", 2500);
  await hucre("K7", "tarih 24.11 (açılış günü) → cümle yok, 23.11 → cümle var (<= kullanan kod açılış gününde de yazar)", [false, true], () => [/Hesabı Atanmamış/.test(t2), /Hesabı Atanmamış/.test(t3)]);
  await hucre("K8", "sayfa hatası yok (DEĞİŞMEZ)", [], () => y.hatalar); await y.context().close();
  const p = await oturumAc(x); const E = x.store.get("SELECT id FROM account_entries WHERE account_id = ? AND kind = 'out' ORDER BY rowid DESC", T).id;
  await p.evaluate(i => window.HOF.accounts.open(i), T); await p.locator(`${UST} [data-edit-entry="${E}"]`).first().click(); await p.locator(`${UST} [name="date"]`).waitFor(); await p.fill(`${UST} [name="date"]`, "2026-11-20"); await p.keyboard.press("Tab"); const t4 = await oku(p, "tarihi düzeltin", 3000); await cek(p, "k9-bagli-odeme");
  await p.locator(`${UST} button[type="submit"]`).first().click(); await p.waitForFunction(s => /açılış/i.test(document.querySelector(`${s} [data-form-error]`)?.innerText || "") || !document.querySelector(`${s} [name="date"]`), UST, { timeout: 6000 }).catch(() => null); const tarihi = x.store.get("SELECT date AS d FROM account_entries WHERE id = ?", E).d;
  await hucre("K9", "karta bağlı ödemeyi Düzelt, tarih 20.11: 'tarihi düzeltin' yazar, 'görünür' demez; kaydedilmez (tarih 25.11 kalır)", [true, false, "2026-11-25"], () => [/tarihi düzeltin/.test(t4), /Eski Hareketler['’]de görünür/.test(t4), tarihi]);
  await kapat(p); await kart("Akbank", "8765"); await formAc(p, "card", "2026-11-20"); await p.locator(`${UST} [data-bank-pick="card"] select`).waitFor(); await p.selectOption(`${UST} [data-bank-pick="card"] select`, K1); const t5 = await oku(p, "seçin", 3000); await cek(p, "k10-iki-kart");
  await hucre("K10", "iki kart, biri elle seçili: 'listeden “Hesapsız (Açılıştan Önce)” seçin' yazar", true, () => /listeden .?Hesapsız \(Açılıştan Önce\).? seçin/.test(t5));
  await hucre("K11", "sayfa hatası yok (DEĞİŞMEZ)", [], () => p.hatalar);
  await p.context().close();
});

// F) G10-2 kuruş altı birim fiyat (1.000 × 0,0745 = 74,50), G10-3 taslağın ödemesi, G10-5 vadesiz çek.
await B("F", async tut => {
  const x = await ac("2026-12-08"); tut(x);
  const u = await x.ok("ürün", x.api.post(`${W}/stock`, { kind: "product", code: "PUL-1", name: "Etiket Pulu", unit: "Adet", unitPrice: "0,0745", salePrice: "0,0745", openingQty: "5000", openingDate: "2026-11-02" })), U = (u.item || u).id;
  const C = await x.cari("Etiket Müşterisi"), f = kimlik(await x.fatura("sale", C, "2026-12-07", [{ itemId: U, name: "Etiket Pulu", unit: "Adet", qty: "1000", unitPrice: "0,0745", discountRate: "0", vatRate: "0" }])); const p = await oturumAc(x);
  await p.evaluate(i => window.HOF.invoices.openDoc(i), f); await p.locator(`${inv} .hof-inv-doc-lines`).waitFor(); const t1 = await yazi(p, `${inv} .hof-inv-doc-lines`); await cek(p, "f1-fatura-karti");
  await hucre("F1", "fatura kartında birim fiyat 0,0745, tutar 74,50", [true, true], () => [/0,0745/.test(t1), /74,50/.test(t1)]);
  await kapat(p); await p.evaluate(() => window.HOF.stock.open()); await p.locator(`${UST} tr[data-item="${U}"]`).waitFor(); const t2 = await yazi(p, `${UST} tr[data-item="${U}"]`); await cek(p, "f2-stok-listesi"); await p.locator(`${UST} tr[data-item="${U}"]`).click(); await p.locator(`${UST} [data-move="in"]`).waitFor(); const t3 = await yazi(p, UST); await cek(p, "f2-stok-karti");
  await hucre("F2", "stok listesinde ve stok kartında 0,0745 (bugün 0,07)", [true, true], () => [/0,0745/.test(t2), /0,0745/.test(t3)]);
  const indir = async yol => { const r = await p.request.get(`${x.s.server.base}${yol}`); if (r.status() !== 200) throw new Error(`${yol}: ${r.status()}`); return r.body(); };
  await hucre("F3", "stok kartı PDF'inde 0,0745", true, async () => /0,0745/.test(pdfText(await indir(`${W}/stock/${U}/hareketler.pdf`))));
  await hucre("F4", "stok Excel'inde birim fiyat 0,0745 (sayı ya da yazı)", true, async () => xlsxRows(await indir(`${W}/stock/export.xlsx`)).some(r => r.some(h => (typeof h === "number" ? Math.abs(h - 0.0745) < 1e-9 : /0,0745/.test(String(h))))));
  await kapat(p); const taslak = pay => x.ok("taslak", x.api.post(`${W}/invoices`, { status: "draft", kind: "sale", accountId: C, issueDate: "2026-12-08", currency: "TRY", lines: [kalem(1200, { vatRate: 0 })], payment: pay })).then(kimlik);
  const d1 = await taslak({ cash: [{ amount: "500", method: "cash" }], cheques: [{ instrument: "note", amount: "700", dueDate: "2027-01-10", serialNo: "SN-1", bank: "", drawer: "" }], endorse: [], rest: "open" }), d2 = await taslak({ cash: [], cheques: [], endorse: [], rest: "open" });
  const kartYazi = async id => { await kapat(p); await p.evaluate(i => window.HOF.invoices.openDoc(i), id); await p.locator(`${inv} .hof-inv-pay`).waitFor(); return yazi(p, `${inv} .hof-inv-pay`); }; const t4 = await kartYazi(d1); await cek(p, "f6-taslak"); const t5 = await kartYazi(d2);
  await hucre("F6", "taslak kartı girilen ödemeyi yazar: Nakit 500, 1 senet 700, vade 10.01.2027; 'Peşin ödeme yok' demez", [true, true, true, false], () => [/Nakit[^·]*500,00/.test(t4), /1 senet[^·]*700,00/i.test(t4), /10\.01\.2027/.test(t4), /Peşin ödeme yok/.test(t4)]);
  await hucre("F7", "boş taslakta 'Peşin ödeme yok.' (DEĞİŞMEZ)", true, () => /Peşin ödeme yok/.test(t5));
  await kapat(p); await p.evaluate(() => window.HOF.invoices.open({ account: {} })).catch(() => null); await p.locator(`${inv} [data-act="new"]`).first().click(); await p.click(`${inv} [data-scenario="service_sale"]`); await p.waitForSelector(`${inv} [data-lines]`);
  await p.fill(`${inv} [data-acc-query]`, "Etiket"); await p.locator(`${inv} .hof-acc-picker li[data-id="${C}"]`).dispatchEvent("mousedown"); await p.click(`${inv} [data-l="0"][data-f="name"]`); await p.keyboard.type("Danışmanlık", { delay: 25 }); await p.click(`${inv} [data-l="0"][data-f="unitPrice"]`); await p.keyboard.press("Control+A"); await p.keyboard.type("400", { delay: 25 }); await p.keyboard.press("Tab");
  await p.locator(`${inv} [data-act="pay-add-cheque"]`).click(); await p.locator(`${inv} [data-pay="cheques"][data-i="0"][data-f="amount"]`).click(); await p.keyboard.type("400", { delay: 25 }); await p.keyboard.press("Tab"); const once = x.store.get("SELECT COUNT(*) AS n FROM invoices").n;
  await p.locator(`${inv} [data-act="issue"]`).click(); await p.waitForFunction(([m, i]) => document.querySelector(`${m} [data-answer="yes"]`) || /vade/i.test(document.querySelector(`${i} [data-form-error]`)?.innerText || ""), [UST, inv], { timeout: 7000 }).catch(() => null); await cek(p, "f8-vadesiz-cek");
  await hucre("F8", "vadesiz çekte Kaydet: onay sorulmadan '1. evrakın (çek) vadesi yazılmadı', odak vade kutusunda, kayıt yok", [0, true, "dueDate", 0], async () => [await p.locator(`${UST} [data-answer="yes"]`).count(), /1\. evrakın \(çek\) vadesi yazılmadı/.test(await p.evaluate(() => document.body.innerText)), await p.evaluate(() => document.activeElement?.dataset?.f || ""), x.store.get("SELECT COUNT(*) AS n FROM invoices").n - once]);
  await hucre("F9", "aynı form taslak olarak kaydedilir (DEĞİŞMEZ)", 1, async () => { const h = p.locator(`${UST} [data-answer="no"], ${UST} [data-answer="cancel"]`); if (await h.count()) await h.first().click(); await p.locator(`${inv} [data-act="save-draft"]`).click(); await p.waitForFunction(s => !document.querySelector(`${s} [data-lines]`), inv, { timeout: 7000 }).catch(() => null); return x.store.get("SELECT COUNT(*) AS n FROM invoices").n - once; });
  await hucre("F10", "sayfa hatası yok (DEĞİŞMEZ)", [], () => p.hatalar);
  await p.context().close();
});
await browser.close();
process.exit(D.bitir());
