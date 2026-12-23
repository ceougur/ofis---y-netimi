// 2.5.5 fatura — KABUL, EKRANDAN: iptal penceresi ve kartı, geçen yıl reddi, gider türü, Değersiz formunun KDV kutusu. Sonuç ekrandan VE veri tabanından okunur; sabit bekleme yok, saat sahte.
import { mkdirSync } from "node:fs";
import path from "node:path";
import { ac, defter, imp, kalem } from "./kabul-ortak.mjs";
const { chromium } = await imp("node_modules/playwright/index.mjs");
const { ADMIN_PASSWORD, installPageClock } = await imp("test/helpers.mjs");
const BUGUN_TUTMAZ = ["A2", "A3", "A5", "B2", "B3", "C1", "C2", "D2", "D3", "D4", "E1", "E2", "F1"];
const D = defter(BUGUN_TUTMAZ), { hucre, bolum } = D;
const RESIM = path.resolve("tmp/ekran"); mkdirSync(RESIM, { recursive: true });
const MODAL = ".hof-modal-backdrop.is-visible", UST = `${MODAL}:nth-last-child(1 of ${MODAL})`;
const browser = await chromium.launch();
const oturumAc = async x => {
  await x.ok("kurulum geç", x.api.post("/api/workspace/bank/setup/dismiss", {}));
  const ctx = await browser.newContext({ viewport: { width: 1360, height: 900 }, locale: "tr-TR" });
  await ctx.addInitScript(() => document.addEventListener("DOMContentLoaded", () => document.head.appendChild(Object.assign(document.createElement("style"), { textContent: "#hof-license-bar,.hof-license-notice{display:none!important}" }))));
  const p = await ctx.newPage(); p.setDefaultTimeout(9000); p.hatalar = []; p.on("pageerror", e => p.hatalar.push(e.message));
  await installPageClock(p, x.s.server.app.config.now); await p.goto(`${x.s.server.base}/`);
  await p.fill("#hof-auth input[name=username]", "admin"); await p.fill("#hof-auth input[name=password]", ADMIN_PASSWORD);
  await Promise.all([p.waitForEvent("load"), p.click('#hof-auth button[type="submit"]')]); await p.waitForSelector("#hof-sidecard", { timeout: 30000 });
  return p;
};
const yazi = (p, s) => p.locator(s).innerText().then(t => t.replace(/\s+/g, " ").trim());
const dugme = (p, ad) => p.locator(UST).getByRole("button", { name: ad, exact: true });
const cek = (p, ad) => p.screenshot({ path: path.join(RESIM, `${ad}.png`) }).catch(() => null);
const belgeAc = async (p, id) => { await p.evaluate(i => window.HOF.invoices.openDoc(i), id); await dugme(p, "İptal Et").waitFor(); };

// A) Şubat faturası Mart'ta ekrandan iptal edilir (Şubat mahsuplu).
await bolum("A", async tut => {
  const x = await ac("2026-02-20"); tut(x);
  const C = await x.cari("Ekran Müşterisi"); const f = await x.fatura("sale", C, "2026-02-10", [kalem(5000)]); x.git("2026-03-05"); await x.mahsup("2026-02");
  const p = await oturumAc(x); await belgeAc(p, f.id);
  await hucre("A1", "kaydedilmiş belgede İptal Et açık (DEĞİŞMEZ)", true, () => dugme(p, "İptal Et").isEnabled());
  // S-255-3: KDV'si mahsup edilmiş ay → Sil kapalı ve nedeni GÖRÜNÜR yazı (ürün kararı: pasif düğmenin nedeni görünür).
  await hucre("A2", "mahsuplu ayda Sil kapalı, kartta nedeni 'İptal Et' sözüyle görünür", [false, true], async () => [await dugme(p, "Sil").isEnabled(), (await p.locator(`${UST} li`).allInnerTexts()).some(t => /Sil/.test(t) && /İptal Et/.test(t))]);
  await dugme(p, "İptal Et").click(); const alan = p.locator(`${UST} input[name="reason"]`); await alan.waitFor();
  await hucre("A3", "iptal penceresi ters kaydı ve gününü (05.03.2026) söyler", [true, true], async () => { const t = await yazi(p, UST); await cek(p, "a3-iptal-penceresi"); return [/ters kayıt/i.test(t), t.includes("05.03.2026")]; });
  await alan.click(); await p.keyboard.type("Müşteri vazgeçti", { delay: 25 }); await p.keyboard.press("Tab"); await dugme(p, "İptal Et").click();
  await p.locator(`${UST} .hof-inv-banner.is-cancelled`).waitFor();
  await hucre("A4", "kart iptal şeridini gösterir, veri tabanında 'cancelled' (DEĞİŞMEZ)", [true, "cancelled"], async () => [(await yazi(p, `${UST} .hof-inv-banner.is-cancelled`)).includes("Müşteri vazgeçti"), x.durum(f.id)]);
  await hucre("A5", "iptal edilmiş belgenin kartında Sil kapalı, nedeni ('İptal Edildi' olarak kalır) görünür yazı", [false, true], async () => { await cek(p, "a5-iptal-karti"); return [await dugme(p, "Sil").isEnabled(), /silinmez[^]*İptal Edildi/.test(await yazi(p, UST))]; });
  await hucre("A6", "sayfa hatası yok (DEĞİŞMEZ)", [], () => p.hatalar);
  await p.context().close();
});

// B) 28.12.2026 faturası, Aralık mahsuplu, 03.01.2027'de ekrandan iptal → pencere açık kalır, cümle görünür, belge durur.
await bolum("B", async tut => {
  const x = await ac("2026-12-28"); tut(x);
  const C = await x.cari("Yıl Sonu Müşterisi"); const f = await x.fatura("sale", C, "2026-12-28", [kalem(5000)]); x.git("2027-01-03"); await x.mahsup("2026-12");
  const p = await oturumAc(x); await belgeAc(p, f.id); await dugme(p, "İptal Et").click(); await p.locator(`${UST} input[name="reason"]`).waitFor(); await dugme(p, "İptal Et").click();
  // Ya hata yazısı ya iptal şeridi belirir; hangisi gelirse.
  await p.locator(`${UST} .hof-form-error:not(:empty), ${UST} .hof-inv-banner.is-cancelled`).first().waitFor();
  const t = await yazi(p, UST); await cek(p, "b-yil-reddi");
  await hucre("B1", "sayfa hatası yok (DEĞİŞMEZ)", [], () => p.hatalar);
  await hucre("B2", "ret cümlesi ekranda: Aralık, mahsubu geri al, iade faturası", [true, true, true], () => [/Aralık/.test(t), /mahsub\S*[^.]*geri al/i.test(t), /iade faturası/i.test(t)]);
  await hucre("B3", "belge kaydedilmiş kalır; 31.12: 120 6.000, 391 0", ["issued", { 120: 6000, 391: 0 }], async () => [x.durum(f.id), await x.mizan("2026-12-31", [120, 391])]);
  await p.context().close();
});

// C) Hizmet ve Gider Alışı: listede finansman türü; türe DOKUNULMADAN kaydedilen kalem 'Diğer Giderler' = 770 (770.90 DEĞİL).
await bolum("C", async tut => {
  const x = await ac("2026-02-20"); tut(x); const T = await x.cari("Ekran Tedarikçisi", "supplier"); const p = await oturumAc(x); const inv = `${MODAL} .hof-invoices-modal`;
  const yeni = async (no, ad, tutar, tur) => {
    await p.evaluate(() => window.HOF.invoices.open({ account: {} })).catch(() => null); await p.locator(`${inv} [data-act="new"]`).first().click(); await p.click(`${inv} [data-scenario="expense_purchase"]`); await p.waitForSelector(`${inv} [data-lines]`);
    await p.fill(`${inv} [data-f="number"]`, no); await p.fill(`${inv} [data-acc-query]`, "Ekran Tedarikçisi"); await p.locator(`${inv} .hof-acc-picker li[data-id="${T}"]`).dispatchEvent("mousedown");
    await p.click(`${inv} [data-l="0"][data-f="name"]`); await p.keyboard.type(ad, { delay: 25 }); await p.click(`${inv} [data-l="0"][data-f="unitPrice"]`); await p.keyboard.press("Control+A"); await p.keyboard.type(tutar, { delay: 25 }); await p.keyboard.press("Tab");
    const secim = p.locator(`${inv} select[data-l="0"][data-f="expenseCode"]`), liste = (await secim.locator("option").allInnerTexts()).map(s => s.trim()); if (tur && liste.includes(tur)) await secim.selectOption({ label: tur });
    const secili = await secim.evaluate(n => n.selectedOptions[0]?.textContent.trim()); await cek(p, `c-${no}`);
    await p.click(`${inv} [data-act="issue"]`); await p.locator(`${UST} [data-answer="yes"], ${inv} [data-act="cancel"]`).first().waitFor(); const evet = p.locator(`${UST} [data-answer="yes"]`); if (await evet.count()) await evet.click();
    await p.locator(`${inv} [data-act="cancel"]`).waitFor(); await p.keyboard.press("Escape"); await p.waitForFunction(s => !document.querySelector(s), MODAL).catch(() => null);
    return { liste, secili, hesap: x.store.get("SELECT l.gl_account AS h FROM invoice_lines l JOIN invoices i ON i.id = l.invoice_id WHERE i.number = ?", no)?.h };
  };
  const FIN = "Finansman Gideri (Faiz, Kredi, Leasing, Faktoring)"; const a = await yeni("EK-1", "Kırtasiye", "1000", null), b = await yeni("EK-2", "Leasing faizi", "2500", FIN);
  await hucre("C1", "Gider Türü listesinde finansman türü, 'Diğer Giderler'den önce", [true, true], () => [a.liste.includes(FIN), a.liste.indexOf(FIN) >= 0 && a.liste.indexOf(FIN) < a.liste.indexOf("Diğer Giderler")]);
  await hucre("C2", "ekrandan finansman seçilen kalem 780", [FIN, "780"], () => [b.secili, b.hesap]);
  await hucre("C3", "türe dokunulmayan kalem: görünen 'Diğer Giderler', hesabı 770 (DEĞİŞMEZ)", ["Diğer Giderler", "770"], () => [a.secili, a.hesap]);
  await p.context().close();
});

// D) Değersiz formu: 8.400 + 1.680, karşılık 6.000. Kutu işaretsiz gelir; işaretlenince pay 1.680,00; kaydedilince 191 1.680, 659 2.400.
// E) Yalnız Borç Yaz'lı cari: kutu pasif, nedeni görünür.
await bolum("D", async tut => {
  const KUTU = "KDV Payını İndirilecek KDV'ye Al (KDVK 29/4)"; const x = await ac("2026-02-28"); tut(x);
  const kur = async ad => { const C = await x.cari(ad); await x.fatura("sale", C, "2026-02-08", [kalem(8400)]); const d = await x.supheli(C, 10080, "2026-02-10"); await x.karsilik(C, d, 6000, "2026-02-12"); return C; };
  const N = await kur("Dokunmadan Kaydeden Ltd."), C = await kur("Kutulu Ltd."); const Y = await x.cari("Borç Yazılı Ltd."); await x.kayit(Y, "debt", 3000, "2026-02-01"); await x.supheli(Y, 3000, "2026-02-10");
  const p = await oturumAc(x);
  const formAc = async id => { for (let i = 0; i < 6 && (await p.locator(MODAL).count()); i += 1) { const n = await p.locator(MODAL).count(); await p.keyboard.press("Escape"); await p.waitForFunction(([s, k]) => document.querySelectorAll(s).length < k, [MODAL, n]).catch(() => null); } await p.evaluate(i => window.HOF.accounts.open(i), id); await p.locator(`${MODAL} [data-dbt-act="writeoff"]`).click(); await p.locator(`${UST} input[name="amount"]`).waitFor(); };
  const kaydet = async () => { await p.locator(`${UST} .hof-form button[type="submit"]`).click(); await p.locator(`${UST} [data-answer="yes"]`).click(); await p.waitForFunction(s => !document.querySelector(`${s} input[name="amount"]`), UST); };
  const kutu = () => p.locator(UST).getByLabel(KUTU);
  const defterde = async id => { const e = x.store.get("SELECT id FROM account_entries WHERE account_id = ? AND source = 'doubtful'", id); return e ? 1 : 0; };
  await formAc(N); await cek(p, "d1-form");
  await kaydet();
  await hucre("D1", "kutuya DOKUNMADAN kayıt = bugünkü defter: 129 6.000, 659 4.080, 191 0 (DEĞİŞMEZ)", [1, { 129: 6000, 191: 0, 659: 4080 }], async () => [await defterde(N), await x.gunluk("2026-02-28", ["129", "191", "659"])]);
  await formAc(C);
  await hucre("D2", "kutu var, İŞARETSİZ, açık; VUK 322 uyarısı görünür", [1, false, true, true], async () => { const n = await kutu().count(); return n ? [n, await kutu().isChecked(), await kutu().isEnabled(), /VUK 322/.test(await yazi(p, UST))] : [0]; });
  await hucre("D3", "işaretlenince pay 1.680,00 görünür", [true, true], async () => { if (!(await kutu().count())) return [false, false]; await kutu().check(); await p.waitForFunction(s => document.querySelector(s)?.innerText.includes("1.680,00"), UST); await cek(p, "d3-kutulu"); return [await kutu().isChecked(), true]; });
  await kaydet();
  // Aynı günde iki değersiz: toplam 129 12.000; 659 4.080 + 2.400 = 6.480; 191 1.680.
  await hucre("D4", "kaydedilince iki satırın toplamı: 129 12.000, 191 1.680, 659 6.480", { 129: 12000, 191: 1680, 659: 6480 }, () => x.gunluk("2026-02-28", ["129", "191", "659"]));
  await formAc(Y);
  await hucre("E1", "yalnız Borç Yaz: kutu pasif ve işaretsiz", [1, false, false], async () => { const n = await kutu().count(); return n ? [n, await kutu().isEnabled(), await kutu().isChecked()] : [0]; });
  await hucre("E2", "nedeni görünür yazı: faturadan doğmadığı", true, async () => { await cek(p, "e-borc-yaz"); return /fatura\S* doğma/.test(await yazi(p, UST)); });
  await hucre("E3", "sayfa hatası yok (DEĞİŞMEZ)", [], () => p.hatalar);
  await p.context().close();
});

// F) KDV Özeti ekranı: Mart'ta 'İptal Edilen Satış Faturası' −1.000,00.
await bolum("F", async tut => {
  const x = await ac("2026-02-20"); tut(x); const C = await x.cari("Rapor Müşterisi"); const f = await x.fatura("sale", C, "2026-02-10", [kalem(5000)]); x.git("2026-03-05"); await x.ok("iptal", x.iptal(f.id));
  const p = await oturumAc(x); await p.evaluate(() => window.HOF.reportCenter.open("kdv-ozeti", { params: { preset: "custom", from: "2026-01-01", to: "2026-03-31" } })); await p.waitForFunction(s => document.querySelector(s)?.innerText.includes("Ödenecek KDV"), UST);
  await hucre("F1", "rapor ekranında 'İptal Edilen Satış Faturası' ve −1.000,00", [true, true], async () => { const r = await p.locator(`${UST} tr`).allInnerTexts(); await cek(p, "f-kdv-ozeti"); const s = r.filter(t => t.includes("İptal Edilen Satış Faturası")); return [s.length > 0, s.some(t => /[-−]₺?1\.000,00/.test(t))]; });
  await p.context().close();
});
await browser.close();
process.exit(D.bitir());
