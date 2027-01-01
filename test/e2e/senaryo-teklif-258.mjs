// 2.5.8 Teklif ve Sipariş EKRANDAN (plan docs/devir/2.5.8-TEKLIF-PLANI.md bölüm 2 ve 7; sözleşme docs/devir/2.5.8-DEVAM/teklif-sunucu/SOZLESME.md). Gerçek tıklama, insan hızında yazım, Tab.
//   1. Fatura penceresi › Teklifler › + Yeni Teklif: elle yazılan firmaya teklif; barkod + Enter, addan Tab, serbest satır; toplamlar; cari, stok ve para kaydı YAZILMAZ. PDF ve Excel.
//   2. Kabul: miktar düşürülür, yeni cari teklifteki bilgilerle açılır, sipariş oluşur; teklifin aslı değişmez.
//   3. Cariden teklif: kabulde cari sorulmaz.
//   4. Teklifsiz sipariş: carisiz kaydedilmez; cari seçilince Açık olur.
//   5. Aynı adlı iki kişi: ikisi de telefonuyla görünür; seçim yapılmadan sipariş açılmaz; seçilen cariye bağlanır.
//   6. Ret ve geri alma. 7. Süresi dolmuş: sorulur; Vazgeç hiçbir şey yazmaz.
//   8. İki kullanıcı aynı teklifte: biri kabul ettiyse öbürüne sipariş numarası söylenir, ikinci sipariş açılmaz; biri düzelttiyse öbürünün kaydı ezmez.
//   9. "Elde 10 · Siparişte 8 · Kalır 2": stok listesi, stok kartı, teklif ve fatura ürün önerisi; siparişi olmayan üründe yok; satış durmaz.
//  10. Kalanı Kapat / Yeniden Aç, + Tahsilat penceresinin açıklaması; Kopyala. 11. Dövizli teklif: kur isteğe bağlı, TL stok fiyatı döviz diye yazılmaz, TOPLAM para birimi başına.
//  12. 1366 × 768 ve 390 × 844 yerleşimi; komşu düğmelerle aynı görünüm (ders 57). 13. Yetkisiz ve yalnız gören kullanıcı. 14. Lisansı bitmiş ofis.
// DERS 59 (beklenen ↔ yanlış kod): 1 genel toplam 41.200 ↔ iskontoyu atlayan 41.920, bütün kalemleri %20 sayan 43.200 · 2 sipariş 17.480 ↔ teklifin tamamı 41.200, tam miktar 28.480 · 5 ikinci kişi seçilir ↔ ilk adayı alan
//   · 9 Kalır 2 ↔ taslağı ya da kapalı siparişi sayan · 11 fiyat kutusu boş ↔ 1.000 TL'yi 1.000 USD yazan.
//  15. + Yeni menüsü, Hızlı Arama, kaydedilmemiş form sorusu, WhatsApp / E-Posta metni, arşiv yılı.
//  16–21. Bağımsız incelemenin ekran bulguları (31.12.2026): 16 hızlı yazımda ürün, yavaş ağda miktar · 17 takvimde olmayan gün · 18 seçilmemiş cari, kabulde boş miktar · 19 1024 genişlik
//      · 20 silinmiş carinin teklifi (dokunmadan kaydet) · 21 Hızlı Arama'dan geçişte form sorusu.
// Çalıştırma: npm run test:senaryo-teklif-258
import { readFileSync } from "node:fs";
import { pdfText, xlsxSheets } from "../banka-210-ortak.mjs";
import { createUser, installPageClock, startTestServer } from "../helpers.mjs";
import { fark, farkSatirlari, oku } from "./dokunmadan-ortak.mjs";
import { MODAL, UST, W, ortam } from "./gider-255-ortak.mjs";

const o = await ortam("senaryo-teklif-258");
const { api, must, ok, esit, shot, store } = o;
const YALNIZ = (process.env.YALNIZ || "").split(",").filter(Boolean);
const adim = (title, fn) => (YALNIZ.length && !YALNIZ.includes(title.split(".")[0]) ? null : o.adim(title, fn));
const T = `${MODAL} .hof-offers-modal`;
const duz = value => String(value || "").replace(/\s+/g, " ").trim();
const sayi = (tablo, kosul = "1 = 1") => store.get(`SELECT COUNT(*) AS n FROM ${tablo} WHERE ${kosul}`).n;
const izler = () => ({ cari: sayi("accounts"), hareket: sayi("account_entries"), stok: sayi("stock_moves"), kasa: sayi("cash_entries"), fatura: sayi("invoices"), taksit: sayi("plans") });
const belge = async id => must("belge", api.get(`${W}/offers/${id}`));
const sonBelge = async kind => (await must("liste", api.get(`${W}/offers?kind=${kind}&sort=number`))).items.sort((a, b) => (a.number < b.number ? 1 : -1))[0];

const masa = await must("masa", api.post(`${W}/stock`, { name: "Yemek Masası", code: "8690001", unit: "Adet", unitPrice: 6000, salePrice: 10000, vatRate: 10, openingQty: 10 }));
const sandalye = await must("sandalye", api.post(`${W}/stock`, { name: "Sandalye", code: "8690002", unit: "Adet", unitPrice: 500, salePrice: 1000, vatRate: 20, openingQty: 40 }));
const ayse = await o.cari("Ayşe Demir", "customer", { phone: "0532 123 45 67", email: "ayse@ornek.test" });
const veli1 = await o.cari("Veli Kaya", "customer", { phone: "0532 111 22 33" });
const veli2 = await o.cari("Veli Kaya", "customer", { phone: "0216 111 22 33" });

let page;
const tikla = selector => page.click(`${T} ${selector}`);
const kutu = async (selector, metin) => {
  await page.click(`${T} ${selector}`);
  await page.keyboard.press("Control+A");
  await page.keyboard.press("Backspace");
  await o.yaz(metin);
};
const satir = (index, alan) => `[data-l="${index}"][data-f="${alan}"]`;
const tarihYaz = async (selector, iso) => {
  const [y, m, d] = iso.split("-");
  await page.focus(`${T} ${selector}`);
  await o.yaz(`${m}${d}${y}`);
  await page.keyboard.press("Tab");
  esit(await page.inputValue(`${T} ${selector}`), iso, `tarih kutusu ${selector}`);
};
// Tek turda okunur: önce düğümü bulup sonra metnini soran okuma, arada toplam yenilenirse kopmuş düğümü okur (boş).
const toplam = () => page.evaluate(sel => (document.querySelector(sel)?.textContent || "").replace(/\s+/g, " ").trim(), `${T} .hof-inv-totals .is-total dd`);
const toplamBekle = async metin => {
  await page.waitForFunction(([sel, text]) => (document.querySelector(sel)?.textContent || "").replace(/\s+/g, " ").includes(text), [`${T} .hof-inv-totals .is-total dd`, metin], { timeout: 8000 }).catch(() => null);
  const cikan = await toplam();
  ok(cikan.includes(metin), `Genel Toplam ${cikan} (beklenen ${metin})`);
};
const bildirimSil = () => page.evaluate(() => document.querySelectorAll(".hof-toast").forEach(node => node.remove()));
const bildirim = async desen => {
  await page.waitForFunction(text => [...document.querySelectorAll(".hof-toast")].some(node => new RegExp(text).test(node.innerText)), desen, { timeout: 12000 });
  return duz(await page.$$eval(".hof-toast", nodes => nodes.map(node => node.innerText).join(" | ")));
};
const ac = async (kind = "offer") => {
  await o.kapat();
  await page.evaluate(() => void window.HOF.invoices.open());
  await page.click(`${MODAL} .hof-invoices-modal [data-offer-tab="${kind}"]`);
  await page.waitForSelector(`${T} .hof-offer-table`);
};
const kaydet = async () => {
  await tikla('[data-act="save"]');
  await page.waitForSelector(`${T} .hof-offer-doc-lines`, { timeout: 12000 });
};
const kartAc = async id => {
  await o.kapat();
  await page.evaluate(value => void window.HOF.offers.open({ id: value }), id);
  await page.waitForSelector(`${T} .hof-offer-doc-lines`);
};
const indir = async selector => {
  const [inen] = await Promise.all([page.waitForEvent("download"), page.click(selector)]);
  return { ad: inen.suggestedFilename(), veri: readFileSync(await inen.path()) };
};
const teklifYaz = body => must("teklif", api.post(`${W}/offers`, { kind: "offer", issueDate: "2026-11-05", lines: [{ name: "Dolap", unit: "Adet", qty: 1, unitPrice: 1000, vatRate: 20 }], ...body }));
const girisYap = async (server, ad, viewport = { width: 1366, height: 768 }, parola = "Personel-2026!") => {
  const context = await o.browser.newContext({ viewport, locale: "tr-TR" });
  const other = await context.newPage();
  other.on("pageerror", error => o.hatalar.push(error.message));
  await installPageClock(other, o.clock);
  await other.goto(`${server.base}/`);
  await other.fill("#hof-auth input[name=username]", ad);
  await other.fill("#hof-auth input[name=password]", parola);
  await Promise.all([other.waitForEvent("load"), other.click('#hof-auth button[type="submit"]')]);
  await other.waitForFunction(() => Boolean(window.HOF?.user && window.HOF?.offers), null, { timeout: 30000 });
  await other.waitForTimeout(800);
  return { page: other, kapat: () => context.close() };
};

try {
  page = await o.giris();
  await page.setViewportSize({ width: 1366, height: 768 });

  await adim("1. Elle yazılan firmaya teklif", async () => {
    const once = izler();
    await page.evaluate(() => void window.HOF.invoices.open());
    await page.waitForSelector(`${MODAL} .hof-invoices-modal [data-offer-tab]`);
    esit(await page.$$eval(`${MODAL} .hof-offer-switch button`, nodes => nodes.map(node => `${node.textContent}${node.getAttribute("aria-pressed") === "true" ? "*" : ""}`)), ["Faturalar*", "Teklifler", "Siparişler"], "Fatura penceresinin üstü");
    await shot("1a-fatura-ustu");
    await page.click(`${MODAL} .hof-invoices-modal [data-offer-tab="offer"]`);
    await page.waitForSelector(`${T} .hof-offer-table`);
    ok((await o.metin(T)).includes("Henüz teklif yok."), "boş liste cümlesi");
    await shot("1b-bos-liste");
    // S-258-47 = C (kullanıcı, 31.12.2026): sol menüde de Banka'nın hemen altında; Fatura penceresinin üstündeki düğmeler yerinde kalır.
    await o.kapat();
    const menu = await page.$$eval("#hof-sidecard .hof-side-item", nodes => nodes.filter(node => node.getClientRects().length).map(node => node.querySelector(".hof-side-text").textContent.trim()));
    esit(menu.slice(menu.indexOf("Taksitler"), menu.indexOf("Taksitler") + 4), ["Taksitler", "Banka", "Teklif", "Raporlar"], "sol menü: Teklif, Banka'nın hemen altında");
    await page.click('#hof-sidecard [data-action="offers"]');
    await page.waitForSelector(`${T} .hof-offer-table`);
    esit([await o.metin(`${T} .hof-modal-title`), await page.$$eval(`${T} .hof-offer-switch button`, nodes => nodes.map(node => `${node.textContent}${node.getAttribute("aria-pressed") === "true" ? "*" : ""}`))], ["Teklif", ["Faturalar", "Teklifler*", "Siparişler"]], "sol menüden açılan pencere");
    await tikla('[data-offer-tab="invoice"]');
    await page.waitForSelector(`${MODAL} .hof-invoices-modal [data-offer-tab]`);
    await page.click(`${MODAL} .hof-invoices-modal [data-offer-tab="offer"]`);
    await page.waitForSelector(`${T} .hof-offer-table`);
    await tikla('[data-act="new"]');
    await page.waitForSelector(`${T} [data-p="name"]`);
    esit(await page.evaluate(() => document.activeElement?.dataset?.p), "name", "odak Firma / Ad Soyad'da");
    esit([await page.inputValue(`${T} [data-f="issueDate"]`), await page.inputValue(`${T} [data-f="validUntil"]`)], ["2026-11-05", "2026-11-20"], "tarihler (hazır 15 gün)");
    for (const metin of ["Yıldız Mobilya", "Selim Yıldız", "0500 111 22 33", "selim@yildiz.test", "Kadıköy", "1234567890", "Bağdat Cad. 5", "Kadıköy", "İstanbul"]) {
      await o.yaz(metin);
      await page.keyboard.press("Tab");
    }
    esit(await page.$$eval(`${T} [data-p]`, nodes => nodes.map(node => node.value)), ["Yıldız Mobilya", "Selim Yıldız", "0500 111 22 33", "selim@yildiz.test", "Kadıköy", "1234567890", "Bağdat Cad. 5", "Kadıköy", "İstanbul"], "alıcı alanları Tab sırasıyla doldu");
    // Barkod + Enter → ürün; miktar 2 × 10.000, KDV %10.
    await page.click(`${T} ${satir(0, "code")}`);
    await o.yaz("8690001");
    await page.keyboard.press("Enter");
    await page.waitForFunction(sel => document.querySelector(sel)?.value === "Yemek Masası", `${T} ${satir(0, "name")}`);
    await page.waitForFunction(() => document.activeElement?.dataset?.f === "qty");
    await page.keyboard.press("Control+A");
    await o.yaz("2");
    // Fiyatın altında Enter: yeni kalem, odak adında. Tam ad + Tab → ürün.
    await page.click(`${T} ${satir(0, "unitPrice")}`);
    esit(await page.inputValue(`${T} ${satir(0, "unitPrice")}`), "10.000,00", "stok satış fiyatı geldi");
    await page.keyboard.press("Enter");
    await page.waitForSelector(`${T} ${satir(1, "name")}`);
    await o.yaz("sandalye");
    await page.keyboard.press("Tab");
    await page.waitForFunction(sel => document.querySelector(sel)?.value === "8690002", `${T} ${satir(1, "code")}`);
    esit([await page.inputValue(`${T} ${satir(1, "name")}`), await page.inputValue(`${T} ${satir(1, "unitPrice")}`), await page.inputValue(`${T} ${satir(1, "vatRate")}`)], ["Sandalye", "1.000,00", "20"], "ad + Tab ile stok kartı bağlandı");
    await kutu(satir(1, "qty"), "6");
    await kutu(satir(1, "discountRate"), "10");
    // Serbest satır (özel ölçü), açıklamalı.
    await tikla('[data-act="add-line"]');
    await o.yaz("Özel Ölçü Mutfak Dolabı");
    await page.keyboard.press("Tab");
    await kutu(satir(2, "unitPrice"), "10.600");
    await tikla('[data-act="line-more"][data-l="2"]');
    await o.yaz("240 × 90 cm, meşe");
    // 20.000 (%10) + 5.400 (%20) + 10.600 (%20) = 36.000; KDV 2.000 + 1.080 + 2.120 = 5.200 → 41.200
    await toplamBekle("₺41.200,00");
    ok(/Serbest satır/.test(await o.metin(`${T} [data-line-note="2"]`)), "serbest satır notu");
    await page.evaluate(sel => document.querySelector(sel).scrollTo(0, 0), T);
    const gorunen = await page.$eval(`${T} ${satir(1, "name")}`, node => node.getBoundingClientRect().bottom);
    ok(gorunen <= 768, `1366 × 768'de kaydırmadan ilk iki kalem görünür (alt kenar ${Math.round(gorunen)})`);
    await shot("1c-form-1366");
    await kutu('[data-f="paymentTerms"]', "Siparişte %30, teslimde kalan");
    await kutu('[data-f="deliveryTerms"]', "20 gün, montaj dahil");
    await shot("1d-form-alt");
    await kaydet();
    const kayit = await belge((await sonBelge("offer")).id);
    esit([kayit.number, kayit.state, kayit.accountId, kayit.totals.payable, kayit.party.contact, kayit.lines.length, kayit.lines[2].itemId, kayit.lines[2].description], ["TKF2026000001", "waiting", "", 41200, "Selim Yıldız", 3, "", "240 × 90 cm, meşe"], "kayıt");
    esit(izler(), once, "cari, hareket, stok, Kasa, fatura, taksit satırı yazılmadı");
    ok(/Teklif TKF2026000001 Bekliyor/.test(await o.metin(`${T} .hof-plan-title`)), await o.metin(`${T} .hof-plan-title`));
    await shot("1e-belge");
    const pdf = await page.evaluate(async url => [...new Uint8Array(await (await fetch(url)).arrayBuffer())], await page.getAttribute(`${T} a[data-pdf]`, "href"));
    const metin = duz(pdfText(Buffer.from(pdf)));
    ok(/TKF2026000001/.test(metin) && /Yıldız Mobilya/.test(metin) && /41\.200,00/.test(metin), "PDF: numara, alıcı, toplam");
    const excel = await indir(`${T} .hof-chq-actions a[data-out="xlsx"]`);
    const hucre = Object.values(xlsxSheets(excel.veri)).flat(2);
    // İnen dosyanın adı başlıktan okunur: başsız Chromium Türkçe harfli adı UTF-8 yereli olmayan makinede "download" diye bildirir.
    const adi = await page.evaluate(async url => decodeURIComponent((await fetch(url)).headers.get("content-disposition").split("''")[1] || ""), await page.getAttribute(`${T} .hof-chq-actions a[data-out="xlsx"]`, "href"));
    ok(adi === "TKF2026000001 Yıldız Mobilya.xlsx" && hucre.includes(41200) && hucre.some(value => /Özel Ölçü Mutfak Dolabı/.test(String(value))), `Excel: ${adi}`);
  });

  await adim("2. Kabul: yeni cari, düşürülen miktar", async () => {
    const teklif = await sonBelge("offer");
    await kartAc(teklif.id);
    await tikla('[data-act="accept"]');
    await page.waitForSelector(`${UST} .hof-offer-accept`);
    await shot("2a-kabul");
    await page.click(`${UST} [data-qty="0"]`);
    await page.keyboard.press("Control+A");
    await o.yaz("1");
    await page.click(`${UST} [data-qty="2"]`);
    await page.keyboard.press("Control+A");
    await o.yaz("0");
    await bildirimSil();
    await page.click(`${UST} .hof-offer-accept button[type="submit"]`);
    const soz = await bildirim("siparişi açıldı");
    ok(/SIP2026000001 siparişi açıldı\. “Yıldız Mobilya” carisi açıldı\./.test(soz), soz);
    await page.waitForFunction(sel => /Sipariş SIP2026000001/.test(document.querySelector(sel)?.textContent || ""), `${T} .hof-plan-title`);
    const siparis = await sonBelge("order");
    const kart = await belge(siparis.id);
    // 10.000 (%10) + 5.400 (%20) = 15.400 + 1.000 + 1.080 = 17.480
    esit([kart.state, kart.totals.payable, kart.lines.map(line => `${line.name} ${line.qty}`)], ["open", 17480, ["Yemek Masası 1", "Sandalye 6"]], "sipariş");
    const cari = await must("cari", api.get(`${W}/accounts/${kart.accountId}`));
    esit([cari.name, cari.phone, cari.taxNo, cari.city, cari.totals.balance], ["Yıldız Mobilya", "0500 111 22 33", "1234567890", "İstanbul", 0], "açılan cari");
    const asil = await belge(teklif.id);
    esit([asil.state, asil.totals.payable, asil.order.number], ["accepted", 41200, "SIP2026000001"], "teklifin aslı değişmedi");
    esit(await page.$$eval(`${T} .hof-offer-doc-lines thead th`, nodes => nodes.map(node => node.textContent)), ["#", "Ürün / Hizmet", "Sipariş", "Faturalanan", "Kalan", "Birim Fiyat", "İsk.", "KDV", "Tutar"], "sipariş kolonları");
    esit(await page.$$eval(`${T} .hof-offer-doc-lines tbody tr`, rows => rows.map(row => [...row.cells].slice(2, 5).map(cell => cell.innerText.trim()).join("/"))), ["1 Adet/0/1", "6 Adet/0/6"], "Sipariş / Faturalanan / Kalan");
    await shot("2b-siparis");
    // Bağlı teklif tıklanınca açılır, siparişe geri dönülür.
    await tikla("[data-open-offer]");
    await page.waitForFunction(sel => /Kabul Edildi/.test(document.querySelector(sel)?.textContent || ""), `${T} .hof-plan-title`);
    ok(await page.isDisabled(`${T} [data-act="edit"]`), "siparişe dönmüş teklifte Düzenle kapalı");
    ok(/SIP2026000001/.test(await o.metin(`${T} .hof-inv-blocks`)), `neden yazılı: ${await o.metin(`${T} .hof-inv-blocks`)}`);
    esit(await page.$eval(`${T} .hof-chq-facts dd`, node => [node.textContent.trim(), Boolean(node.querySelector("[data-open-account]"))]), ["Yıldız Mobilya", true], "elle yazılan teklifin kartında kabulde açılan cari");
    await shot("2c-kabul-edilmis-teklif");
  });

  await adim("3. Cariden teklif ve kabul", async () => {
    await ac();
    await tikla('[data-act="new"]');
    await tikla('[data-act="party-by"][data-by="1"]');
    await page.waitForSelector(`${T} [data-acc-query]`);
    await o.yaz("Ayşe");
    await page.click(`${T} .hof-case-picker-list li[data-id="${ayse}"]`);
    await page.waitForFunction(() => document.activeElement?.dataset?.f === "name");
    await o.yaz("Yemek Masası");
    await page.keyboard.press("Tab");
    await toplamBekle("₺11.000,00");
    await shot("3a-cariden");
    await kaydet();
    const teklif = await belge((await sonBelge("offer")).id);
    esit([teklif.accountId, teklif.party.phone, teklif.totals.payable], [ayse, "0532 123 45 67", 11000], "cariye bağlı teklif");
    const cariler = sayi("accounts");
    await tikla('[data-act="accept"]');
    ok(!(await page.$(`${UST} [data-acc-query]`)), "cari sorulmaz");
    await bildirimSil();
    await page.click(`${UST} .hof-offer-accept button[type="submit"]`);
    await bildirim("siparişi açıldı");
    esit([sayi("accounts"), (await belge((await sonBelge("order")).id)).accountId], [cariler, ayse], "yeni cari açılmadı, sipariş aynı caride");
  });

  await adim("4. Teklifsiz sipariş", async () => {
    await ac("order");
    const once = sayi("trade_docs");
    await tikla('[data-act="new"]');
    await page.waitForSelector(`${T} [data-acc-query]`);
    esit([await page.$(`${T} [data-p="name"]`), await page.$(`${T} [data-f="validUntil"]`), await page.$(`${T} [data-act="party-by"]`)], [null, null, null], "elle alıcı ve geçerlilik yok");
    ok((await o.metin(`${T} .hof-offer-head`)).includes("Sipariş Tarihi"), "tarih adı Sipariş Tarihi");
    await page.click(`${T} ${satir(0, "name")}`);
    await o.yaz("Montaj");
    await kutu(satir(0, "unitPrice"), "750,50");
    await shot("4a-siparis-formu");
    await tikla('[data-act="save"]');
    await page.waitForFunction(sel => document.querySelector(sel)?.textContent.trim(), `${T} [data-form-error]`);
    const neden = await o.metin(`${T} [data-form-error]`);
    ok(/cari/i.test(neden) && sayi("trade_docs") === once, `carisiz kaydedilmedi: ${neden}`);
    esit(await page.evaluate(() => document.activeElement?.hasAttribute("data-acc-query")), true, "odak cari kutusunda");
    await shot("4b-carisiz");
    await o.yaz("Ayşe");
    await page.click(`${T} .hof-case-picker-list li[data-id="${ayse}"]`);
    await kaydet();
    const kart = await belge((await sonBelge("order")).id);
    esit([kart.state, kart.accountId, kart.source, kart.totals.payable, kart.lines[0].itemId], ["open", ayse, null, 900.6, ""], "sipariş Açık, bağlı teklifi yok");
    ok(!(await page.isDisabled(`${T} [data-act="invoice"]`)), "Faturaya Dönüştür açık (adımları senaryo-siparis-fatura-258'de)");
  });

  await adim("5. Aynı adlı iki kişi", async () => {
    const teklif = await teklifYaz({ party: { name: "Veli Kaya", phone: "0216 111 22 33" } });
    await kartAc(teklif.id);
    const once = [sayi("accounts"), sayi("trade_docs")];
    await tikla('[data-act="accept"]');
    await page.click(`${UST} .hof-offer-accept button[type="submit"]`);
    await page.waitForSelector(`${UST} [name="candidate"]`);
    const adaylar = await page.$$eval(`${UST} .hof-offer-candidate`, nodes => nodes.map(node => node.innerText.replace(/\s+/g, " ").trim()));
    ok(adaylar.length === 3 && /0216 111 22 33/.test(adaylar[0]) && /telefon aynı/.test(adaylar[0]) && /0532 111 22 33/.test(adaylar[1]) && /Yeni Cari Aç/.test(adaylar[2]) && !/bakiye/.test(adaylar.join("")), adaylar.join(" || "));
    await shot("5a-adaylar");
    await page.click(`${UST} .hof-offer-accept button[type="submit"]`);
    await page.waitForTimeout(400);
    ok(/seçin/.test(await o.metin(`${UST} [data-accept-error]`)), "seçim yapılmadan kaydedilmez");
    esit([sayi("accounts"), sayi("trade_docs")], once, "hiçbir şey yazılmadı");
    await page.click(`${UST} [name="candidate"][value="${veli2}"]`);
    await bildirimSil();
    await page.click(`${UST} .hof-offer-accept button[type="submit"]`);
    await bildirim("siparişi açıldı");
    esit([(await belge((await sonBelge("order")).id)).accountId === veli2, sayi("accounts")], [true, once[0]], "seçilen kişiye bağlandı, yeni cari yok");
    // "Yeni Cari Aç": üçüncü Veli Kaya bilerek açılır.
    const ikinci = await teklifYaz({ party: { name: "Veli Kaya", phone: "0224 111 22 33" } });
    await kartAc(ikinci.id);
    await tikla('[data-act="accept"]');
    await page.click(`${UST} .hof-offer-accept button[type="submit"]`);
    await page.click(`${UST} [name="candidate"][value="new"]`);
    await bildirimSil();
    await page.click(`${UST} .hof-offer-accept button[type="submit"]`);
    await bildirim("siparişi açıldı");
    const yeni = (await belge((await sonBelge("order")).id)).accountId;
    ok(![veli1, veli2].includes(yeni) && sayi("accounts") === once[0] + 1, "Yeni Cari Aç ayrı cari açtı");
  });

  await adim("6. Ret ve geri alma", async () => {
    const teklif = await teklifYaz({ party: { name: "Retli Müşteri" } });
    await kartAc(teklif.id);
    await tikla('[data-act="reject"]');
    await page.waitForFunction(sel => /Reddedildi/.test(document.querySelector(sel)?.textContent || ""), `${T} .hof-plan-title`);
    ok(!(await page.$(`${T} [data-act="accept"]`)), "reddedilen teklifte Kabul Edildi yok");
    await shot("6-reddedildi");
    await tikla('[data-act="reopen"]');
    await page.waitForFunction(sel => /Bekliyor/.test(document.querySelector(sel)?.textContent || ""), `${T} .hof-plan-title`);
    esit((await belge(teklif.id)).state, "waiting", "yeniden Bekliyor");
  });

  await adim("7. Süresi dolmuş teklif", async () => {
    const teklif = await teklifYaz({ accountId: ayse, issueDate: "2026-10-01", validUntil: "2026-10-16" });
    await ac();
    await tikla('[data-state="expired"]');
    await page.waitForFunction(sel => document.querySelectorAll(sel).length === 1, `${T} tr[data-offer]`);
    ok(/Süresi Doldu/.test(await o.metin(`${T} tr[data-offer]`)), await o.metin(`${T} tr[data-offer]`));
    await page.click(`${T} tr[data-offer]`);
    await page.waitForSelector(`${T} [data-act="accept"]`);
    const once = sayi("trade_docs");
    await tikla('[data-act="accept"]');
    await page.click(`${UST} .hof-offer-accept button[type="submit"]`);
    await page.waitForSelector(`${UST} [data-answer="yes"]`);
    const soru = await o.metin(`${UST} .hof-modal-text`);
    ok(/16\.10\.2026/.test(soru) && /Yine de kabul edilsin mi\?/.test(soru), soru);
    await shot("7-suresi-doldu");
    await page.click(`${UST} [data-answer="no"]`);
    await page.waitForTimeout(400);
    esit([sayi("trade_docs"), (await belge(teklif.id)).state], [once, "expired"], "Vazgeç: hiçbir şey yazılmadı");
    await page.click(`${UST} .hof-offer-accept button[type="submit"]`);
    await bildirimSil();
    await page.click(`${UST} [data-answer="yes"]`);
    await bildirim("siparişi açıldı");
    esit([sayi("trade_docs"), (await belge(teklif.id)).state], [once + 1, "accepted"], "Yine de Kabul Et: sipariş açıldı");
  });

  await adim("8. İki kullanıcı aynı teklifte", async () => {
    const teklif = await teklifYaz({ accountId: ayse });
    await createUser(o.server, api.client, { username: "muhasebeci", role: "muhasebe", password: "Personel-2026!" });
    const iki = await girisYap(o.server, "muhasebeci");
    const ikiAc = () => iki.page.evaluate(id => void window.HOF.offers.open({ id }), teklif.id);
    await kartAc(teklif.id);
    await ikiAc();
    await iki.page.waitForSelector(`${T} [data-act="accept"]`);
    // Düzenleme: ikisi de formu açar, biri kaydeder; öbürünün kaydı onun yazdığını ezmez.
    await tikla('[data-act="edit"]');
    await iki.page.click(`${T} [data-act="edit"]`);
    await iki.page.fill(`${T} [data-f="paymentTerms"]`, "Peşin");
    await iki.page.click(`${T} [data-act="save"]`);
    await iki.page.waitForSelector(`${T} .hof-offer-doc-lines`);
    await kutu('[data-f="paymentTerms"]', "Vadeli");
    await tikla('[data-act="save"]');
    await page.waitForSelector(`${T} [data-act="reload-form"]`);
    await shot("8a-surum");
    ok((await belge(teklif.id)).paymentTerms === "Peşin", `ilk kayıt duruyor; ileti: ${await o.metin(`${T} [data-form-error]`)}`);
    await tikla('[data-act="reload-form"]');
    await page.waitForSelector(`${T} [data-act="accept"]`);
    ok((await o.metin(T)).includes("Peşin"), "Güncel Hâlini Aç öbürünün kaydını gösterdi");
    // Kabul: iki pencere de açık.
    await tikla('[data-act="accept"]');
    await page.waitForSelector(`${UST} .hof-offer-accept`);
    await iki.page.click(`${T} [data-act="accept"]`);
    const once = sayi("trade_docs", "kind = 'order'");
    await iki.page.click(`${UST} .hof-offer-accept button[type="submit"]`);
    await iki.page.waitForFunction(sel => /Sipariş SIP/.test(document.querySelector(sel)?.textContent || ""), `${T} .hof-plan-title`);
    await bildirimSil();
    await page.click(`${UST} .hof-offer-accept button[type="submit"]`);
    const soz = await bildirim("SIP\\d+");
    const siparis = await sonBelge("order");
    ok(soz.includes(siparis.number), soz);
    esit(sayi("trade_docs", "kind = 'order'"), once + 1, "tek sipariş");
    await page.waitForFunction(sel => /Kabul Edildi/.test(document.querySelector(sel)?.textContent || ""), `${T} .hof-plan-title`);
    await shot("8b-ikinci-kabul");
    await iki.kapat();
  });

  await adim("9. Siparişte bilgisi", async () => {
    // Yemek Masası: elde 10; açık siparişler 1 (adım 2) + 1 (adım 3) + 6 = 8. Kapatılan siparişteki 3 sayılmaz.
    const ekle = async qty => must("sipariş", api.post(`${W}/offers`, { kind: "order", accountId: ayse, issueDate: "2026-11-05", lines: [{ itemId: masa.id, name: "Yemek Masası", unit: "Adet", qty, unitPrice: 10000, vatRate: 10 }] }));
    const eksik = 8 - store.get("SELECT COALESCE(SUM(l.qty), 0) AS n FROM trade_doc_lines l JOIN trade_docs d ON d.id = l.doc_id WHERE d.kind = 'order' AND d.status = 'open' AND d.deleted_at IS NULL AND l.item_id = ?", masa.id).n;
    await ekle(eksik);
    const kapali = await ekle(3);
    await must("kapat", api.post(`${W}/offers/${kapali.id}/close`, { updatedAt: kapali.updatedAt }));
    const bosta = await must("boşta", api.post(`${W}/stock`, { name: "Yedek Ayna", code: "8690009", unit: "Adet", unitPrice: 100, salePrice: 200, openingQty: 3 }));
    await o.kapat();
    await page.evaluate(() => void window.HOF.stock.open());
    await page.waitForSelector(`${MODAL} tr[data-item="${masa.id}"]`);
    esit(await o.metin(`${MODAL} tr[data-item="${masa.id}"] .hof-stock-ordered`), "Elde 10 · Siparişte 8 · Kalır 2", "stok listesi");
    esit(await page.$(`${MODAL} tr[data-item="${bosta.id}"] .hof-stock-ordered`), null, "siparişi olmayan üründe yazı yok");
    await shot("9a-stok-listesi");
    await page.click(`${MODAL} tr[data-item="${masa.id}"] td:nth-child(2)`);
    await page.waitForSelector(`${MODAL} [data-move="in"]`);
    esit(await o.metin(`${MODAL} .hof-stock-ordered`), "Elde 10 · Siparişte 8 · Kalır 2", "stok kartı");
    await shot("9b-stok-karti");
    await ac();
    await tikla('[data-act="new"]');
    await page.click(`${T} ${satir(0, "name")}`);
    await o.yaz("yemek");
    await page.waitForSelector(`${T} li[data-item="${masa.id}"]`);
    ok((await o.metin(`${T} li[data-item="${masa.id}"]`)).includes("Elde 10 · Siparişte 8 · Kalır 2"), await o.metin(`${T} li[data-item="${masa.id}"]`));
    await shot("9c-oneri");
    // Ok tuşu + Enter ile seçim; satırın altında aynı bilgi.
    await page.keyboard.press("ArrowDown");
    await page.keyboard.press("Enter");
    await page.waitForFunction(sel => /Siparişte 8/.test(document.querySelector(sel)?.textContent || ""), `${T} [data-line-note="0"]`);
    await o.kapat();
    await page.evaluate(() => void window.HOF.invoices.open({ scenario: "goods_sale" }));
    await page.click(`${MODAL} .hof-invoices-modal ${satir(0, "name")}`);
    await o.yaz("yemek");
    await page.waitForSelector(`${MODAL} .hof-invoices-modal li[data-item="${masa.id}"]`);
    ok((await o.metin(`${MODAL} .hof-invoices-modal li[data-item="${masa.id}"]`)).includes("Elde 10 · Siparişte 8 · Kalır 2"), "fatura formunun ürün önerisi");
    // Satış durmaz: elde 10, siparişte 8 iken 5 satılır.
    const satis = await must("satış", api.post(`${W}/invoices`, { kind: "sale", scenario: "goods_sale", accountId: ayse, issueDate: "2026-11-05", lines: [{ itemId: masa.id, name: "Yemek Masası", qty: 5, unitPrice: 10000, vatRate: 10 }], payment: { rest: "open" } }));
    ok(satis.status === "issued", "satış durmadı");
    await must("iptal", api.post(`${W}/invoices/${satis.id}/cancel`, { reason: "deneme" }));
  });

  await adim("10. Kapat / aç, tahsilat, kopyala", async () => {
    const siparis = await must("sipariş", api.post(`${W}/offers`, { kind: "order", accountId: veli1, issueDate: "2026-11-05", lines: [{ name: "Dolap", unit: "Adet", qty: 2, unitPrice: 500, vatRate: 20 }] }));
    await kartAc(siparis.id);
    await tikla('[data-act="collect"]');
    await page.waitForSelector(`${UST} form [name="amount"]`);
    esit(await o.deger("note"), `${siparis.number} siparişi için kapora`, "tahsilat açıklaması dolu");
    await shot("10a-tahsilat");
    await page.click(`${UST} form [data-cancel]`);
    await page.waitForTimeout(300);
    // S-258-72: hiç faturası olmayan siparişte düğme ve onay penceresi "Siparişi İptal Et".
    esit(await o.metin(`${T} [data-act="close"]`), "Siparişi İptal Et", "faturasız siparişte düğmenin adı");
    await tikla('[data-act="close"]');
    await page.waitForSelector(`${UST} [data-answer="yes"]`);
    esit([await o.metin(`${UST} .hof-modal-title`), await o.metin(`${UST} [data-answer="yes"]`)], ["Siparişi İptal Et", "Siparişi İptal Et"], "onay penceresi düğmenin adını taşır");
    await page.click(`${UST} [data-answer="yes"]`);
    await page.waitForFunction(sel => /İptal Edildi/.test(document.querySelector(sel)?.textContent || ""), `${T} .hof-plan-title`);
    await shot("10b-kapatildi");
    await tikla('[data-act="open"]');
    await page.waitForFunction(sel => /Açık/.test(document.querySelector(sel)?.textContent || ""), `${T} .hof-plan-title`);
    // Bir kısmı faturalanmışsa "Kalanı Kapat" kalır (bağ burada veri tabanına elle konur; ekrandan faturalama senaryo-siparis-fatura-258'de).
    const kesin = await must("fatura", api.post(`${W}/invoices`, { kind: "sale", profile: "KAGIT", accountId: veli1, issueDate: "2026-11-05", status: "issued", lines: [{ name: "Dolap", unit: "Adet", qty: 1, unitPrice: 500, vatRate: 20 }] }));
    store.run("UPDATE invoice_lines SET order_line_id = ? WHERE invoice_id = ?", siparis.lines[0].id, kesin.id);
    await kartAc(siparis.id);
    esit(await o.metin(`${T} [data-act="close"]`), "Kalanı Kapat", "kısmen faturalı siparişte düğmenin adı");
    await tikla('[data-act="close"]');
    await page.waitForSelector(`${UST} [data-answer="yes"]`);
    ok((await o.metin(`${UST} .hof-modal-title`)) === "Kalanı Kapat", "onay penceresi: Kalanı Kapat");
    await page.click(`${UST} [data-answer="no"]`);
    const once = sayi("trade_docs");
    await tikla('[data-act="copy"]');
    await page.waitForSelector(`${T} [data-act="save"]`);
    ok((await o.metin(`${T} .hof-plan-title h3`)) === "Yeni Sipariş" && sayi("trade_docs") === once, "Kopyala yeni form açar, kaydedilene kadar yazmaz");
    await kaydet();
    const kopya = await belge((await sonBelge("order")).id);
    esit([kopya.number !== siparis.number, kopya.source, kopya.totals.payable], [true, null, 1200], "kopya yeni numarayla, bağsız");
    await bildirimSil();
    await tikla('[data-act="delete"]');
    await page.click(`${UST} [data-answer="yes"]`);
    await bildirim(`${kopya.number} silindi`);
    await page.waitForSelector(`${T} .hof-offer-table`);
  });

  await adim("11. Dövizli teklif ve ayrı TOPLAM", async () => {
    await ac();
    await tikla('[data-act="new"]');
    await o.yaz("Export GmbH");
    await page.selectOption(`${T} [data-f="currency"]`, "USD");
    ok(await page.isVisible(`${T} [data-f="rate"]`), "dövizde Kur kutusu görünür");
    await page.click(`${T} ${satir(0, "code")}`);
    await o.yaz("8690002");
    await page.keyboard.press("Enter");
    await page.waitForFunction(sel => document.querySelector(sel)?.value === "Sandalye", `${T} ${satir(0, "name")}`);
    esit(await page.inputValue(`${T} ${satir(0, "unitPrice")}`), "", "TL stok fiyatı USD diye yazılmadı");
    ok(/fiyatı USD olarak yazın/.test(await o.metin(`${T} [data-line-note="0"]`)), await o.metin(`${T} [data-line-note="0"]`));
    await kutu(satir(0, "unitPrice"), "25,50");
    await toplamBekle("30,60 USD");
    await shot("11a-dovizli");
    await kaydet();
    const kayit = await belge((await sonBelge("offer")).id);
    esit([kayit.currency, kayit.rate, kayit.totals.payable], ["USD", 0, 30.6], "kur boş kaydedildi, uyarı yok");
    await tikla('[data-act="back"]');
    await page.waitForFunction(sel => document.querySelectorAll(sel).length === 2, `${T} tfoot tr`);
    const data = await must("liste", api.get(`${W}/offers?kind=offer`));
    const ayak = await page.$$eval(`${T} tfoot tr`, rows => rows.map(row => [row.dataset.total, row.cells[row.cells.length - 1].innerText.trim()]));
    esit(ayak.map(([cur]) => cur), ["TRY", "USD"], "para birimi başına ayrı TOPLAM");
    const tlToplam = data.items.filter(item => item.currency === "TRY").reduce((sum, item) => sum + Math.round(item.payable * 100), 0) / 100;
    esit(ayak[0][1], new Intl.NumberFormat("tr-TR", { style: "currency", currency: "TRY" }).format(tlToplam), "TL toplamı = satırlar");
    esit(await page.$eval(`${T} .hof-offer-table tfoot`, node => [getComputedStyle(node).position, getComputedStyle(node, "::after").backgroundColor]), ["sticky", "rgb(238, 246, 241)"], "TOPLAM satırları tek blok; arasından alttaki satır görünmez");
    await shot("11b-liste");
    await kutu('[data-filter="q"]', "Export");
    await page.keyboard.press("Enter");
    await page.waitForFunction(sel => document.querySelectorAll(sel).length === 1, `${T} tr[data-offer]`);
    esit(await page.$$eval(`${T} tfoot tr`, rows => rows.map(row => row.dataset.total)), ["USD"], "arama: toplam süzülen satırların");
    ok((await page.getAttribute(`${T} .hof-rep-export a[data-out="pdf"]`, "href")).includes("q=Export"), "PDF süzgeci listeyle aynı");
    const excel = await indir(`${T} .hof-rep-export a[data-out="xlsx"]`);
    ok(Object.values(xlsxSheets(excel.veri)).flat(2).some(value => /Export GmbH/.test(String(value))), `liste Excel'i: ${excel.ad}`);
  });

  await adim("12. Yerleşim: 390 × 844 ve komşu görünüm", async () => {
    await ac();
    const gorunum = await page.evaluate(sel => {
      const pick = node => { const s = getComputedStyle(node); return [s.fontFamily, s.fontSize, s.fontWeight, s.height, s.borderTopWidth, s.borderRadius].join("|"); };
      const one = text => document.querySelector(`${sel} ${text}`);
      return { dugme: [pick(one('[data-act="new"]')), pick(one('[data-act="settings"]'))], cikti: [pick(one('.hof-rep-export [data-out="pdf"]')), pick(one('.hof-rep-export [data-out="xlsx"]'))] };
    }, T);
    esit(gorunum.dugme[0], gorunum.dugme[1], "+ Yeni Teklif ile Teklif Ayarları aynı yazı ve boyda");
    esit(gorunum.cikti[0], gorunum.cikti[1], "PDF ile Excel aynı boyda");
    await tikla('[data-act="new"]');
    await page.selectOption(`${T} [data-f="currency"]`, "EUR");
    const kutular = await page.evaluate(sel => ["issueDate", "currency", "rate"].map(name => { const s = getComputedStyle(document.querySelector(`${sel} [data-f="${name}"]`)); return [s.fontFamily, s.fontSize, Math.round(parseFloat(s.height)), s.borderTopWidth, s.borderRadius].join("|"); }), T);
    ok(new Set(kutular).size === 1, `Kur kutusu komşusuyla aynı: ${[...new Set(kutular)].join(" ≠ ")}`);
    const hucreler = await page.evaluate(sel => ["code", "name", "qty", "unit", "unitPrice", "discountRate", "vatRate"].map(name => { const s = getComputedStyle(document.querySelector(`${sel} [data-l="0"][data-f="${name}"]`)); return [s.fontFamily, s.fontSize, s.height, s.borderTopWidth, s.borderRadius].join("|"); }), T);
    ok(new Set(hucreler).size === 1, `kalem kutuları aynı boyda: ${[...new Set(hucreler)].join(" ≠ ")}`);
    await o.kapat();
    await page.setViewportSize({ width: 390, height: 844 });
    const tasma = async ad => {
      const sonuc = await page.evaluate(sel => {
        const box = document.querySelector(sel);
        const cizgi = box.getBoundingClientRect();
        const disari = [...box.querySelectorAll("input, select, textarea, button, h3, h4, td, dd")].filter(node => node.getClientRects().length && !node.closest(".hof-rep-table table.hof-offer-table") && node.getBoundingClientRect().right > cizgi.right + 1).slice(0, 4).map(node => node.outerHTML.slice(0, 90));
        return { fazla: box.scrollWidth - box.clientWidth, sayfa: document.documentElement.scrollWidth - window.innerWidth, disari };
      }, T);
      ok(sonuc.fazla <= 1 && sonuc.sayfa <= 1 && !sonuc.disari.length, `${ad}: yana taşma yok ${JSON.stringify(sonuc)}`);
    };
    await ac();
    await page.waitForTimeout(300);
    await tasma("liste 390");
    const liste = await page.$eval(`${T} .hof-rep-table`, node => node.scrollWidth - node.clientWidth);
    ok(liste <= 1, `liste tablosu 390'da kendi içinde de taşmaz (${liste})`);
    await shot("12a-liste-390");
    await tikla('[data-act="new"]');
    await page.waitForTimeout(300);
    await tasma("form 390");
    await page.$eval(`${T} [data-lines]`, node => node.scrollIntoView({ block: "center" }));
    await shot("12b-form-390");
    await o.kapat();
    const siparis = await must("sipariş", api.post(`${W}/offers`, { kind: "order", accountId: ayse, issueDate: "2026-11-05", lines: [{ itemId: sandalye.id, name: "Sandalye", unit: "Adet", qty: 12, unitPrice: 1000, vatRate: 20 }, { name: "Özel Ölçü Mutfak Dolabı", description: "240 × 90 cm, meşe", unit: "Takım", qty: 1, unitPrice: 125000, vatRate: 20 }] }));
    await kartAc(siparis.id);
    await tasma("sipariş 390");
    await shot("12c-siparis-390");
    await page.$eval(`${T} .hof-offer-doc-lines`, node => node.scrollIntoView({ block: "center" }));
    await shot("12d-siparis-kalem-390");
    await o.kapat();
    await page.setViewportSize({ width: 1366, height: 768 });
  });

  await adim("13. Yetkisiz ve yalnız gören kullanıcı", async () => {
    const roller = {
      gormeyen: ["invoices.view", "accounts.view", "stock.view"],
      goren: ["invoices.view", "accounts.view", "offers.view"],
      carisiz: ["invoices.view", "accounts.view", "offers.view", "offers.manage"],
    };
    for (const [ad, permissions] of Object.entries(roller)) {
      const rol = await must("rol", api.post("/api/admin/roles", { name: `Rol ${ad}`, permissions }));
      await createUser(o.server, api.client, { username: ad, role: rol.key || rol.id, password: "Personel-2026!" });
    }
    const gormeyen = await girisYap(o.server, "gormeyen");
    await gormeyen.page.evaluate(() => void window.HOF.invoices.open());
    await gormeyen.page.waitForSelector(`${MODAL} .hof-inv-table`);
    esit(await gormeyen.page.$$eval("#hof-sidecard .hof-side-item", nodes => nodes.filter(node => node.getClientRects().length).map(node => node.dataset.action).filter(action => ["invoices", "offers"].includes(action))), ["invoices"], "yetkisi olmayanın sol menüsünde Teklif yok, Fatura var");
    esit([await gormeyen.page.$(`${MODAL} [data-offer-tab]`), await gormeyen.page.evaluate(() => window.HOF.palette?.creates?.().some(item => item.label === "Yeni Teklif") ?? false)], [null, false], "yetkisi olmayanda Teklifler / Siparişler ve Yeni Teklif yok");
    await gormeyen.kapat();
    const teklif = await teklifYaz({ party: { name: "Tek Kişi" } });
    const goren = await girisYap(o.server, "goren");
    await goren.page.evaluate(id => void window.HOF.offers.open({ id }), teklif.id);
    await goren.page.waitForSelector(`${T} .hof-offer-doc-lines`);
    esit(await goren.page.$$eval(`${T} [data-act]`, nodes => nodes.map(node => node.dataset.act)), ["back", "email"], "yalnız gören: yazma düğmesi yok");
    await o.shot("13a-yalniz-goren", goren.page);
    await goren.page.click(`${T} [data-act="back"]`);
    await goren.page.waitForSelector(`${T} .hof-offer-table`);
    esit(await goren.page.$(`${T} [data-act="new"]`), null, "yalnız gören: + Yeni Teklif yok");
    await goren.kapat();
    // Cari Yönetimi olmayan kişi yeni cari açamaz; var olanı seçer.
    const carisiz = await girisYap(o.server, "carisiz");
    await carisiz.page.evaluate(id => void window.HOF.offers.open({ id }), teklif.id);
    await carisiz.page.click(`${T} [data-act="accept"]`);
    const once = sayi("accounts");
    await carisiz.page.click(`${UST} .hof-offer-accept button[type="submit"]`);
    await carisiz.page.waitForFunction(sel => document.querySelector(sel)?.textContent.trim(), `${UST} [data-accept-error]`);
    const neden = duz(await carisiz.page.textContent(`${UST} [data-accept-error]`));
    ok(/Cari Yönetimi/.test(neden) && sayi("accounts") === once, neden);
    await o.shot("13b-cari-yetkisi-yok", carisiz.page);
    await carisiz.page.click(`${UST} [data-acc-query]`);
    await carisiz.page.keyboard.type("Ayşe", { delay: 45 });
    await carisiz.page.click(`${UST} .hof-case-picker-list li[data-id="${ayse}"]`);
    await carisiz.page.click(`${UST} .hof-offer-accept button[type="submit"]`);
    await carisiz.page.waitForFunction(sel => /Sipariş SIP/.test(document.querySelector(sel)?.textContent || ""), `${T} .hof-plan-title`);
    esit([(await belge((await belge(teklif.id)).order.id)).accountId, sayi("accounts")], [ayse, once], "var olan cariyi seçerek kabul etti");
    await carisiz.kapat();
  });

  await adim("14. Lisansı bitmiş ofis", async () => {
    // Aynı veriyle, lisansı etkin olmayan sunucu: teklif okunur, yazma düğmesi görünmez, sunucu da yazmaz.
    const teklif = await sonBelge("offer");
    const { mkdtempSync, cpSync } = await import("node:fs");
    const path = await import("node:path");
    const kopya = mkdtempSync(path.join(o.root, "lisans-"));
    store.db?.exec?.("PRAGMA wal_checkpoint(TRUNCATE)");
    cpSync(path.join(o.root, "data"), path.join(kopya, "data"), { recursive: true });
    const server = await startTestServer({ dataDir: path.join(kopya, "data"), backupDir: path.join(kopya, "backups"), now: o.clock, remoteNow: o.clock, env: { HUKUK_LICENSE_URL: "http://127.0.0.1:9" }, license: { enforce: true, autoTrial: false, machineId: "0123456789abcdef0123456789abcdef" } });
    try {
      const { ADMIN_PASSWORD } = await import("../helpers.mjs");
      const oturum = await girisYap(server, "admin", { width: 1366, height: 768 }, ADMIN_PASSWORD);
      esit(await oturum.page.evaluate(() => [window.HOF.can("offers.view"), window.HOF.can("offers.manage")]), [true, false], "salt okunur ofiste yetki listesi");
      await oturum.page.evaluate(id => void window.HOF.offers.open({ id }), teklif.id);
      await oturum.page.waitForSelector(`${T} .hof-offer-doc-lines`);
      esit(await oturum.page.$$eval(`${T} [data-act]`, nodes => nodes.map(node => node.dataset.act)).then(list => list.filter(act => !["back", "email", "whatsapp"].includes(act))), [], "yazma düğmesi yok");
      await o.shot("14-lisans", oturum.page);
      const red = await oturum.page.evaluate(async () => { const r = await fetch("/api/workspace/offers", { method: "POST", headers: { "content-type": "application/json", "x-requested-with": "DestekOfis" }, body: JSON.stringify({ kind: "offer", party: { name: "X" }, lines: [{ name: "Y", qty: 1, unitPrice: 1 }] }) }); return r.status; });
      ok(red >= 400, `sunucu yazmayı reddetti (${red})`);
      await oturum.kapat();
    } finally {
      await server.close();
    }
  });

  await adim("15. + Yeni, Hızlı Arama, paylaşma, kaydedilmemiş form, arşiv", async () => {
    await o.kapat();
    await page.click(".hof-new-toggle");
    const yeni = await page.$$eval(".hof-new-menu [data-new]", nodes => nodes.map(node => node.innerText.trim()));
    ok(yeni.includes("Yeni Teklif") && !yeni.some(ad => /Sipariş/.test(ad)), `+ Yeni: ${yeni.join(", ")}`);
    await page.click(`.hof-new-menu [data-new="${yeni.indexOf("Yeni Teklif")}"]`);
    await page.waitForSelector(`${T} [data-p="name"]`);
    await o.yaz("Yarım Kalan");
    await page.keyboard.press("Tab");
    await tikla('.hof-plan-back');
    await page.waitForSelector(`${UST} [data-answer="no"]`);
    await page.click(`${UST} [data-answer="no"]`);
    await page.waitForTimeout(300);
    esit(await page.inputValue(`${T} [data-p="name"]`), "Yarım Kalan", "Forma Dön: yazılan duruyor");
    await page.keyboard.press("Escape");
    await page.click(`${UST} [data-answer="yes"]`);
    await page.waitForFunction(sel => !document.querySelector(sel), MODAL);
    await page.keyboard.press("Control+K");
    await page.waitForTimeout(300);
    await o.yaz("yeni teklif");
    await page.waitForTimeout(400);
    await page.keyboard.press("Enter");
    await page.waitForSelector(`${T} [data-p="name"]`);
    ok(true, "Hızlı Arama › Yeni Teklif formu açtı");
    await o.kapat();
    // Hızlı Arama'da liste tek kalemdir (menüdeki adıyla); "Teklifler" ve "Proforma" da bulur. Yöneticinin değiştirdiği ad menüde ve pencerede aynıdır.
    esit(await page.evaluate(async () => Promise.all(["teklifler", "proforma"].map(async soz => (await window.HOF.search.query(soz)).filter(item => item.group === "Sayfa").map(item => item.label)))), [["Teklif"], ["Teklif"]], "Hızlı Arama: teklif listesi bir kez");
    await must("ad", api.put(`${W}/labels/batch`, { labels: { "side.offers": "Fiyat Teklifi" } }));
    await page.waitForFunction(() => document.querySelector('#hof-sidecard [data-action="offers"] .hof-side-text')?.textContent === "Fiyat Teklifi", null, { timeout: 8000 });
    await page.click('#hof-sidecard [data-action="offers"]');
    await page.waitForSelector(`${T} .hof-offer-table`);
    esit(await o.metin(`${T} .hof-modal-title`), "Fiyat Teklifi", "değiştirilen ad pencerede");
    await must("ad geri", api.put(`${W}/labels/batch`, { labels: { "side.offers": "" } }));
    await o.kapat();
    // Paylaşma: PDF iner, hazır metin tarihe uygun; süresi dolanda "geçerlidir" yazmaz.
    const taze = await teklifYaz({ party: { name: "Paylaşılan Firma", phone: "0500 111 22 33", email: "paylas@ornek.test" }, validUntil: "2026-11-20" });
    const eski = await teklifYaz({ party: { name: "Paylaşılan Firma", phone: "0500 111 22 33" }, issueDate: "2026-10-01", validUntil: "2026-10-16" });
    await page.evaluate(() => { window.__acilan = []; window.open = url => { window.__acilan.push(String(url)); return null; }; });
    for (const teklif of [taze, eski]) {
      await kartAc(teklif.id);
      const [inen] = await Promise.all([page.waitForEvent("download"), tikla('[data-act="whatsapp"]')]);
      ok(Boolean(await inen.path()), `${teklif.number} PDF'i indi`);
    }
    const metinler = (await page.evaluate(() => window.__acilan)).map(url => duz(decodeURIComponent(url)));
    ok(/^https:\/\/wa\.me\/905001112233\?text=/.test(metinler[0]) && metinler[0].includes(`Sayın Paylaşılan Firma, 05.11.2026 tarihli ${taze.number} numaralı teklifimiz: ₺1.200,00. 20.11.2026 tarihine kadar geçerlidir. PDF ektedir.`), metinler[0]);
    ok(!/geçerlidir/.test(metinler[1]), `süresi dolmuş: ${metinler[1]}`);
    await kartAc(eski.id);
    await bildirimSil();
    await tikla('[data-act="email"]');
    ok(/e-posta adresi yok; Düzenle ile yazın/.test(await bildirim("e-posta adresi yok")), "e-postasız alıcıda yol söylenir");
    // S-258-74: E-Posta ilk basışta bir kez sorar, seçim bu bilgisayarda kalır; teklif, sipariş ve faturada aynı yardımcı. Dışarıya bağlanılmaz, açılan adres okunur.
    const adresOku = async () => {
      const url = new URL((await page.evaluate(() => window.__acilan)).at(-1));
      return [url.origin + url.pathname, url.searchParams.get("to"), url.searchParams.get("su"), duz(url.searchParams.get("body"))];
    };
    await page.evaluate(() => { window.__acilan = []; window.localStorage.removeItem("hof-mail-app"); });
    await kartAc(taze.id);
    await shot("15-eposta-dugmesi");
    await tikla('[data-act="email"]');
    await page.waitForSelector(`${UST} [data-mail-app]`);
    esit(await page.$$eval(`${UST} [data-mail-app]`, nodes => nodes.map(node => node.textContent)), ["Bilgisayardaki E-Posta Programı", "Gmail"], "ilk basışta iki seçenek");
    await shot("15-eposta-soru");
    await page.setViewportSize({ width: 390, height: 844 });
    await shot("15-eposta-soru-390");
    await page.setViewportSize({ width: 1366, height: 768 });
    // Vazgeçen hiçbir şey indirmez, seçim yazılmaz.
    await page.keyboard.press("Escape");
    await page.waitForSelector(`${UST} [data-mail-app]`, { state: "detached" });
    esit(await page.evaluate(() => [window.__acilan.length, window.localStorage.getItem("hof-mail-app")]), [0, null], "vazgeçince seçim yazılmaz");
    await bildirimSil();
    await tikla('[data-act="email"]');
    const [inenPosta] = await Promise.all([page.waitForEvent("download"), page.click(`${UST} [data-mail-app="gmail"]`)]);
    ok(Boolean(await inenPosta.path()), "seçimden sonra PDF iner");
    const teklifAdresi = ["https://mail.google.com/mail/", "paylas@ornek.test", `Teklif ${taze.number}`];
    let adres = await adresOku();
    esit(adres.slice(0, 3), teklifAdresi, "Gmail adresi: alıcı ve konu");
    ok(adres[3].startsWith(`Sayın Paylaşılan Firma, 05.11.2026 tarihli ${taze.number} numaralı teklifimiz: ₺1.200,00.`), `Gmail iletisinin metni: ${adres[3]}`);
    ok(/Gmail iletisine ekleyip gönderin/.test(await bildirim("PDF indirildi")), "bildirim Gmail'i söyler");
    await shot("15-eposta-bildirim");
    // Hatırlanır: siparişte ve faturada sorulmadan Gmail açılır.
    const postaSiparisi = await must("sipariş", api.post(`${W}/offers`, { kind: "order", accountId: ayse, issueDate: "2026-11-05", lines: [{ name: "Raf", unit: "Adet", qty: 1, unitPrice: 100, vatRate: 20 }] }));
    const postaFaturasi = await must("fatura", api.post(`${W}/invoices`, { kind: "sale", profile: "KAGIT", accountId: ayse, issueDate: "2026-11-05", status: "issued", lines: [{ name: "Raf", unit: "Adet", qty: 1, unitPrice: 100, vatRate: 20 }] }));
    await kartAc(postaSiparisi.id);
    await Promise.all([page.waitForEvent("download"), tikla('[data-act="email"]')]);
    esit((await adresOku()).slice(1, 3), ["ayse@ornek.test", `Sipariş ${postaSiparisi.number}`], "siparişte sorulmaz, Gmail açılır");
    await o.kapat();
    await page.evaluate(id => void window.HOF.invoices.open({ id }), postaFaturasi.id);
    const F = `${MODAL} .hof-invoices-modal`;
    await page.waitForSelector(`${F} [data-act="email"]`);
    await bildirimSil();
    await Promise.all([page.waitForEvent("download"), page.click(`${F} [data-act="email"]`)]);
    adres = await adresOku();
    ok(adres[1] === "ayse@ornek.test" && adres[3].includes("05.11.2026 tarihli") && adres[3].includes("₺120,00"), `faturada da Gmail: ${adres.slice(1).join(" | ")}`);
    esit(await page.evaluate(() => window.__acilan.length), 3, "üç basış, üç ileti");
    // Bildirimdeki Değiştir yeniden sorar; PDF ikinci kez inmez.
    await bildirim("Değiştir");
    let ikinciInen = 0;
    const say = () => { ikinciInen += 1; };
    page.on("download", say);
    await page.click(".hof-toast .hof-toast-action");
    await page.waitForSelector(`${UST} [data-mail-app="program"]`);
    await bildirimSil();
    await page.click(`${UST} [data-mail-app="program"]`);
    ok(/e-posta penceresine ekleyip gönderin/.test(await bildirim("PDF indirildi")), "bildirim e-posta programını söyler");
    page.off("download", say);
    esit([ikinciInen, ...(await page.evaluate(() => [window.__acilan.length, window.localStorage.getItem("hof-mail-app")]))], [0, 3, "program"], "Değiştir: seçim program oldu, Gmail açılmadı, PDF yeniden inmedi");
    await page.evaluate(() => window.localStorage.removeItem("hof-mail-app"));
    // Arşiv yılında okuma yetkisi kalır, yazma düşer.
    esit(await page.evaluate(() => {
      const yil = window.HOF.archiveYear;
      window.HOF.archiveYear = "2025";
      const kalan = window.HOF.archivePermissions(["offers.view", "offers.manage"]);
      window.HOF.archiveYear = yil;
      return kalan;
    }), ["offers.view"], "arşiv yılı salt okunur");
  });

  const yeniForm = async firma => {
    await o.kapat();
    await page.evaluate(() => void window.HOF.offers.open({ kind: "offer", create: true }));
    await page.waitForSelector(`${T} [data-p="name"]`);
    await page.waitForTimeout(200);
    if (firma) await kutu('[data-p="name"]', firma);
  };
  const hata = () => o.metin(`${T} [data-form-error]`);
  const kayitlar = () => [sayi("trade_docs"), sayi("accounts")];
  // Olmayan gün: kutu yazılanı gösterir, değeri boştur (başsız Chromium ay/gün/yıl sırası bekler).
  const olmayanGun = async selector => {
    await page.focus(selector);
    await o.yaz("11312026");
    await page.keyboard.press("Tab");
    esit(await page.$eval(selector, node => [node.value, node.validity.badInput]), ["", true], "takvimde olmayan gün yazıldı");
  };
  const kabulAc = async id => {
    await kartAc(id);
    await tikla('[data-act="accept"]');
    await page.waitForSelector(`${UST} .hof-offer-accept`);
  };
  const kabulHatasi = async () => {
    await page.click(`${UST} .hof-offer-accept button[type="submit"]`);
    await page.waitForTimeout(500);
    return o.metin(`${UST} [data-accept-error]`);
  };

  await adim("16. Hızlı yazımda ürün, yavaş ağda miktar", async () => {
    await must("kıskaç", api.post(`${W}/stock`, { name: "Kıskaç", code: "KSK", unit: "Adet", unitPrice: 10, salePrice: 50, vatRate: 20, openingQty: 5 }));
    await must("kısa dolap", api.post(`${W}/stock`, { name: "Kısa Dolap", code: "8690077", unit: "Adet", unitPrice: 4000, salePrice: 9000, vatRate: 20, openingQty: 5 }));
    // Listede hâlâ "Kıs" sonuçları varken adın kalanı yazılıp Enter'a basılır.
    await yeniForm("Hızlı Yazan Ltd");
    await page.click(`${T} ${satir(0, "name")}`);
    // "K" listesi (üç ürün) araya girebilir: "Kıs" sonuçları iki ürün olunca sürer.
    const oneri = (index, adet) => page.waitForFunction(([sel, n]) => document.querySelectorAll(sel).length === n, [`${T} [data-hits="${index}"]:not([hidden]) li[data-item]`, adet], { timeout: 5000 }).catch(() => null);
    await o.yaz("Kıs");
    await oneri(0, 2);
    esit(await page.$$eval(`${T} [data-hits="0"] li[data-item] b`, nodes => nodes.map(node => node.textContent.trim())), ["8690077 Kısa Dolap", "KSK Kıskaç"], "“Kıs” önerileri");
    await o.yaz("kaç");
    await page.keyboard.press("Enter");
    // İmleç Miktar'a hemen geçer; ürün, sorgunun yanıtıyla gelir.
    await page.waitForFunction(sel => document.querySelector(sel)?.value === "KSK", `${T} ${satir(0, "code")}`, { timeout: 5000 }).catch(() => null);
    esit(await Promise.all(["name", "code", "unitPrice"].map(alan => page.inputValue(`${T} ${satir(0, alan)}`))), ["Kıskaç", "KSK", "50,00"], "hızlı yazım + Enter: yazılan ürün gelir");
    esit(await page.evaluate(sel => document.activeElement === document.querySelector(sel), `${T} ${satir(0, "qty")}`), true, "hızlı yazım + Enter: imleç Miktar'da");
    // Tam uyan ad yoksa eski listeden seçilmez; yeni liste açılır, Enter ondan seçer.
    await tikla('[data-act="add-line"]');
    await o.yaz("Kıs");
    await oneri(1, 2);
    await o.yaz("ka");
    await page.keyboard.press("Enter");
    await oneri(1, 1);
    esit([await page.inputValue(`${T} ${satir(1, "name")}`), await page.inputValue(`${T} ${satir(1, "code")}`)], ["Kıska", ""], "yarım adda Enter eski listenin ilk ürününü yazmaz");
    await page.keyboard.press("Enter");
    await page.waitForFunction(sel => document.activeElement === document.querySelector(sel), `${T} ${satir(1, "qty")}`, { timeout: 5000 }).catch(() => null);
    esit(await page.inputValue(`${T} ${satir(1, "code")}`), "KSK", "yenilenen listede Enter gösterilen ürünü seçer");

    // Yavaş ağ: barkod + Enter'ın yanıtı kullanıcı Miktar'ı yazarken gelir.
    await yeniForm("Yavaş Ağ Ltd");
    const items = url => /\/api\/workspace\/offers\/items$/.test(url.pathname);
    await page.route(items, async route => {
      await new Promise(done => setTimeout(done, 700));
      await route.continue().catch(() => null); // unroute'tan sonra bitenler
    });
    await page.click(`${T} ${satir(0, "code")}`);
    await page.keyboard.type("8690077");
    await page.keyboard.press("Enter");
    await page.waitForTimeout(500);
    await page.click(`${T} ${satir(0, "qty")}`);
    await page.keyboard.press("Control+A");
    for (const rakam of "12345") {
      await page.keyboard.type(rakam);
      await page.waitForTimeout(110);
    }
    await page.waitForFunction(([sel, ad]) => document.querySelector(sel)?.value === ad, [`${T} ${satir(0, "name")}`, "Kısa Dolap"], { timeout: 5000 });
    await page.unroute(items);
    esit([await page.inputValue(`${T} ${satir(0, "qty")}`), await page.evaluate(() => document.activeElement?.dataset?.f)], ["12345", "qty"], "barkodun yanıtı miktar yazılırken gelir: rakamlar yerinde");
  });

  await adim("17. Takvimde olmayan gün (31.11.2026)", async () => {
    const once = kayitlar();
    for (const [alan, ad] of [["issueDate", "Teklif Tarihi"], ["validUntil", "Geçerlilik Tarihi"], ["deliveryDate", "Teslim Tarihi"]]) {
      await yeniForm("Tarih Ltd");
      await kutu(satir(0, "name"), "Özel İş");
      await kutu(satir(0, "unitPrice"), "100");
      await olmayanGun(`${T} [data-f="${alan}"]`);
      await tikla('[data-act="save"]');
      await page.waitForTimeout(500);
      esit([await hata(), await page.evaluate(() => document.activeElement?.dataset?.f || ""), kayitlar()], [`${ad} geçerli bir tarih değil. Takvimden seçin.`, alan, once], `${ad}: 31.11.2026 kaydedilmez`);
      if (alan === "issueDate") await shot("17-olmayan-gun");
    }
    // Düzeltilince kaydedilir (geçerlilik teklif tarihinden önce olamaz: önce o).
    for (const alan of ["deliveryDate", "validUntil", "issueDate"]) await tarihYaz(`[data-f="${alan}"]`, "2026-11-30");
    await kaydet();
    const son = store.get("SELECT id, issue_date AS a, valid_until AS b, delivery_date AS c FROM trade_docs ORDER BY rowid DESC LIMIT 1");
    esit([son.a, son.b, son.c], ["2026-11-30", "2026-11-30", "2026-11-30"], "düzeltilen tarihler");
    await tikla('[data-act="edit"]');
    await page.waitForSelector(`${T} [data-f="issueDate"]`);
    await page.$eval(`${T} [data-f="issueDate"]`, node => {
      node.value = "";
      node.dispatchEvent(new Event("input", { bubbles: true }));
      node.dispatchEvent(new Event("change", { bubbles: true }));
    });
    await tikla('[data-act="save"]');
    await page.waitForTimeout(500);
    esit([await hata(), store.get("SELECT issue_date AS a FROM trade_docs WHERE id = ?", son.id).a], ["Teklif Tarihi'ni yazın.", "2026-11-30"], "boşaltılan Teklif Tarihi bugün sayılmaz");
    // Kabul penceresinin iki tarihi.
    for (const [alan, ad] of [["orderDate", "Sipariş Tarihi"], ["deliveryDate", "Teslim Tarihi"]]) {
      const teklif = await teklifYaz({ party: { name: `Tarihli Kabul ${ad}` } });
      const ilk = kayitlar();
      await kabulAc(teklif.id);
      await olmayanGun(`${UST} [name="${alan}"]`);
      esit([await kabulHatasi(), kayitlar()], [`${ad} geçerli bir tarih değil. Takvimden seçin.`, ilk], `kabulde ${ad}: 31.11.2026 geçmez`);
    }
  });

  await adim("18. Seçilmemiş cari ve boş miktar", async () => {
    const musteri = await o.cari("Kabul Müşterisi", "customer", { phone: "0500 222 33 44" });
    const satirlar = [{ name: "Dolap", unit: "Adet", qty: 3, unitPrice: 100, vatRate: 20 }, { name: "Montaj", unit: "Adet", qty: 1, unitPrice: 50, vatRate: 20 }];
    const bosalan = await teklifYaz({ accountId: musteri, lines: satirlar });
    let once = kayitlar();
    await kabulAc(bosalan.id);
    await page.click(`${UST} [data-qty="0"]`);
    await page.keyboard.press("Control+A");
    await page.keyboard.press("Backspace");
    esit([await kabulHatasi(), await page.evaluate(() => document.activeElement?.dataset?.qty), kayitlar()], ["“Dolap” için kabul edilen miktarı yazın; siparişe girmeyecekse 0 yazın.", "0", once], "boş miktar sıfır sayılmaz");
    await shot("18a-bos-miktar");
    // Elle yazılmış teklif; kutuya kayıtlı müşterinin adı yazılır, listeden seçilmez.
    const teklif = await teklifYaz({ party: { name: "Demir Ticaret" }, lines: satirlar });
    once = kayitlar();
    await kabulAc(teklif.id);
    await page.click(`${UST} [data-acc-query]`);
    await o.yaz("Kabul Müşterisi");
    await page.waitForSelector(`${UST} .hof-case-picker-list li[data-id]`);
    await page.click(`${UST} .hof-modal-title`);
    await page.waitForTimeout(300);
    esit([await kabulHatasi(), kayitlar()], ["“Kabul Müşterisi” listeden seçilmedi. Cariyi listeden seçin; yeni cari açılacaksa kutuyu boşaltın.", once], "yazılıp seçilmemiş cariyle sipariş açılmaz");
    await shot("18b-secilmemis-cari");
    await page.click(`${UST} .hof-modal-title`);
    await page.click(`${UST} [data-acc-query]`);
    await page.click(`${UST} .hof-case-picker-list li[data-id]`);
    await bildirimSil();
    await page.click(`${UST} .hof-offer-accept button[type="submit"]`);
    await bildirim("siparişi açıldı");
    esit([store.get("SELECT account_id AS cari FROM trade_docs WHERE source_id = ?", teklif.id).cari === musteri, kayitlar()], [true, [once[0] + 1, once[1]]], "seçilen cariye tek sipariş, yeni cari yok");
    // Önerilen müşteri işaretliyken kutuya başka carinin adı yazılır, listeden seçilmez.
    const baska = await o.cari("Başka Müşteri", "customer");
    const onerili = await teklifYaz({ party: { name: "Kabul Müşterisi" }, lines: satirlar });
    once = kayitlar();
    await kabulAc(onerili.id);
    await page.click(`${UST} .hof-offer-accept button[type="submit"]`);
    await page.waitForSelector(`${UST} [name="candidate"]`);
    await page.click(`${UST} [name="candidate"][value="${musteri}"]`);
    await page.click(`${UST} [data-acc-query]`);
    await o.yaz("Başka Müşteri");
    await page.waitForSelector(`${UST} .hof-case-picker-list li[data-id="${baska}"]`);
    esit([await kabulHatasi(), kayitlar()], ["“Başka Müşteri” listeden seçilmedi. Cariyi listeden seçin; yukarıdaki işaretli seçenek geçerliyse kutuyu boşaltın.", once], "işaretli müşteri varken yazılan cari yok sayılmaz");
    await shot("18c-isaretli-ve-yazili");
    await page.click(`${UST} [data-acc-query]`);
    await page.keyboard.press("Control+A");
    await page.keyboard.press("Backspace");
    await bildirimSil();
    await page.click(`${UST} .hof-offer-accept button[type="submit"]`);
    await bildirim("siparişi açıldı");
    esit([store.get("SELECT account_id AS cari FROM trade_docs WHERE source_id = ?", onerili.id).cari === musteri, kayitlar()], [true, [once[0] + 1, once[1]]], "kutu boşaltılınca işaretli müşteriye yazılır");
    // Formda Cariden Seç açıkken yazılıp seçilmemiş ad: neden ve yol söylenir.
    await yeniForm("");
    await tikla('[data-by="1"]');
    await o.yaz("Kabul Müşterisi");
    await page.waitForTimeout(400);
    await kutu(satir(0, "name"), "Özel İş");
    await kutu(satir(0, "unitPrice"), "100");
    await tikla('[data-act="save"]');
    await page.waitForTimeout(500);
    esit(await hata(), "Müşteriyi listeden seçin; cari açmadan teklif verecekseniz “Elle Yaz”a geçin.", "formda seçilmemiş cari");
  });

  await adim("19. 1024 genişlikte kalem kutuları", async () => {
    await o.kapat();
    await page.setViewportSize({ width: 1024, height: 768 });
    await yeniForm("Dar Ekran Ltd");
    await page.click(`${T} ${satir(0, "code")}`);
    await page.keyboard.type("8690001");
    await page.keyboard.press("Enter");
    await page.waitForFunction(sel => document.activeElement === document.querySelector(sel), `${T} ${satir(0, "qty")}`);
    await page.waitForTimeout(500);
    const sigan = await page.evaluate(sel => {
      const kalem = document.createElement("canvas").getContext("2d");
      return Object.fromEntries(["code", "qty", "unit", "unitPrice", "vatRate"].map(alan => {
        const node = document.querySelector(`${sel} [data-l="0"][data-f="${alan}"]`);
        const s = getComputedStyle(node);
        kalem.font = `${s.fontWeight} ${s.fontSize} ${s.fontFamily}`;
        const metin = node.tagName === "SELECT" ? node.selectedOptions[0].textContent : node.value;
        const yer = node.clientWidth - parseFloat(s.paddingLeft) - parseFloat(s.paddingRight);
        return [alan, `${metin}: ${kalem.measureText(metin).width <= yer ? "sığar" : `kesik (${Math.round(yer)} piksel)`}`];
      }));
    }, T);
    esit(sigan, { code: "8690001: sığar", qty: "1: sığar", unit: "Adet: sığar", unitPrice: "10.000,00: sığar", vatRate: "%10: sığar" }, "1024 genişlikte kalem kutuları");
    ok((await page.$eval(`${T} ${satir(0, "vatRate")}`, node => node.getBoundingClientRect().width)) >= 84, "KDV kutusu en az 84 piksel (faturadaki gibi)");
    await shot("19-form-1024");
    await o.kapat();
    await page.setViewportSize({ width: 1366, height: 768 });
  });

  await adim("20. Silinmiş carinin teklifi", async () => {
    // Süresi dolmuş teklif cariyi sildirir (plan kural 16); silinmiş carinin teklifi dokunulmadan kaydedilince hiçbir bilgi değişmez.
    const giden = await o.cari("Silinen Müşteri", "customer", { phone: "0500 333 44 55", address: "Uzun Sok. 5", district: "Konak", city: "İzmir", postalCode: "35000", country: "Türkiye" });
    const kalan = await teklifYaz({ accountId: giden, party: { contact: "Muhasebe" }, issueDate: "2026-09-01", validUntil: "2026-09-15" });
    const silme = await api.del(`${W}/accounts/${giden}`);
    esit([silme.status, silme.data?.error || ""], [200, ""], "yalnız süresi dolmuş teklifi olan cari silinir");
    if (silme.status !== 200) {
      const ret = await must("ret", api.post(`${W}/offers/${kalan.id}/reject`, { updatedAt: kalan.updatedAt }));
      await must("sil", api.del(`${W}/accounts/${giden}`));
      await must("ret geri", api.post(`${W}/offers/${kalan.id}/reopen`, { updatedAt: ret.updatedAt }));
    }
    await kartAc(kalan.id);
    const dokunma = async (ad, degistir = async () => null) => {
      const ilk = oku(store);
      await tikla('[data-act="edit"]');
      await page.waitForSelector(`${T} [data-p="name"]`);
      await page.waitForTimeout(500);
      await degistir();
      await kaydet();
      await page.waitForTimeout(300);
      return farkSatirlari(fark(ilk, oku(store))).map(metin => `${ad}: ${metin}`);
    };
    esit(await dokunma("dokunmadan"), [], "silinmiş carinin teklifi dokunmadan kaydedildi");
    await dokunma("yetkili", () => kutu('[data-p="contact"]', "Satın Alma"));
    const alici = () => {
      const row = store.get("SELECT account_id AS cari, party_json AS p FROM trade_docs WHERE id = ?", kalan.id);
      const p = JSON.parse(row.p);
      return [row.cari === giden, p.contact, p.address, p.city, p.postalCode, p.country];
    };
    esit(alici(), [true, "Satın Alma", "Uzun Sok. 5", "İzmir", "35000", "Türkiye"], "yalnız Yetkili değişti: cari bağı ve adres durur");
    await dokunma("telefon", () => kutu('[data-p="phone"]', "0500 333 44 66"));
    esit(alici(), [false, "Satın Alma", "Uzun Sok. 5", "İzmir", "35000", "Türkiye"], "alıcı elle değişti: silinmiş cariye bağ kalkar, adresin posta kodu durur");
    await dokunma("adres", () => kutu('[data-p="city"]', "Manisa"));
    esit(alici(), [false, "Satın Alma", "Uzun Sok. 5", "Manisa", "", ""], "adres değişti: ekranda görünmeyen eski posta kodu kalmaz");
  });

  await adim("21. Dolu formdan Hızlı Arama ile geçiş", async () => {
    await yeniForm("Uzun Form Ltd");
    await page.keyboard.press("Tab");
    await page.keyboard.press("Control+K");
    await page.waitForTimeout(300);
    await o.yaz("yeni teklif");
    await page.waitForTimeout(500);
    await page.keyboard.press("Enter");
    await page.waitForTimeout(700);
    const soru = await o.metin(`${UST} .hof-modal-title`);
    esit(soru, "Kaydedilmemiş Değişiklik", "Hızlı Arama'dan geçişte soru");
    await page.click(`${UST} [data-answer="no"]`, { timeout: 2000 }).catch(() => null);
    await page.waitForTimeout(300);
    esit(await page.inputValue(`${T} [data-p="name"]`), "Uzun Form Ltd", "Forma Dön: yazılan duruyor");
    await o.kapat();
  });

  await o.kapat();
} finally {
  await o.bitir();
}
