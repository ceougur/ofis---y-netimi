// 2.5.5 EKRANDAN — taksit kartının Kalan'ı ve yeni kart sınırı (para-3 iş emri L1, L3, L4, L7, L24, L26). Bugün 05.11.2026. Kartın gösterdiği her sayı ekrandan ve veri tabanından okunur (ders 3);
// yeni kutular komşusu "İade ile Kapanan" ile hesaplanmış stilde aynıdır ve 390 / 1.366 genişlikte taşmaz (ders 57).
// DERS 59: L1 800 ↔ 900 (düşmeyen) · L3 "Alış" ↔ "Alacak Yaz" · L4 100 ve 50 ↔ 150 (tek kutu) · L7 "600,00" ↔ "300,00" (kendi hesabı) · L26 öneri 300 ↔ 200 (S118'i bozan).
// Çalıştırma: node test/e2e/senaryo-kart-kalan-255.mjs
import "../fixtures/surec-saati-sabah.mjs";
import { BUGUN, MODAL, UST, W, ortam } from "./gider-255-ortak.mjs";

const o = await ortam("senaryo-kart-kalan-255");
const { api, must, ok, esit, adim, shot } = o;
const ILK = "2027-02-01";
const kart = async (C, name) => (await must("kart", api.post(`${W}/plans`, { name, accountId: C, registeredOn: BUGUN, total: "900", mode: "auto", count: 3, firstDue: ILK }))).id;
const belge = (C, kind, tutar, no = "", gun = BUGUN) => must(`${kind} ${tutar}`, api.post(`${W}/invoices`, { kind, accountId: C, issueDate: gun, ...(no ? { number: no } : {}), lines: [{ name: "Hizmet", qty: 1, unitPrice: tutar, discountRate: 0, vatRate: 0 }], payment: { cash: [], cheques: [], endorse: [], rest: "open" }, force: true }));
const para = value => new Intl.NumberFormat("tr-TR", { style: "currency", currency: "TRY" }).format(value).replace(/\s/g, " ");
const urun = (await must("ürün", api.post(`${W}/stock`, { name: "Defter", unit: "Adet", unitPrice: "100", openingQty: "50", openingCash: false, openingDate: BUGUN }))).id;

const c7 = await o.cari("Yeniden Taksit", "customer");
// Borçlar ve tahsilat ayrı günlerde: aynı günün borcu tahsilattan önce sayılır.
await belge(c7, "sale", 900, "", "2026-10-01");
await must("Mevcut Borç kartı 600", api.post(`${W}/plans`, { name: "Birinci Kart", accountId: c7, registeredOn: "2026-10-02", total: "600", mode: "auto", count: 3, firstDue: ILK, coversBalance: true }));
await must("bağsız 600", api.post(`${W}/accounts/${c7}/entries`, { kind: "in", amount: "600", date: "2026-10-03", method: "cash" }));
await belge(c7, "sale", 600, "", "2026-10-04");
const c1 = await o.cari("Ayşe Yılmaz", "customer");
const k1 = await kart(c1, "Ayşe Yılmaz");
const c3 = await o.cari("Alışlı Kişi", "both").catch(() => o.cari("Alışlı Kişi", "customer"));
const k3 = await kart(c3, "Alışlı Kişi");
await belge(c3, "purchase", 100, "ALS-1");
const c4 = await o.cari("Hepsi Bir Arada", "customer");
const k4 = await kart(c4, "Hepsi Bir Arada");
await must("Alacak Yaz", api.post(`${W}/accounts/${c4}/entries`, { kind: "credit", amount: "100", date: BUGUN }));
await must("bağsız tahsilat", api.post(`${W}/accounts/${c4}/entries`, { kind: "in", amount: "200", date: BUGUN, method: "cash" }));
await belge(c4, "purchase", 50, "ALS-2");
await must("stoktan iade", api.post(`${W}/stock/${urun}/moves`, { kind: "in", reason: "return", qty: "1", unitPrice: "100", pay: "account", accountId: c4, date: BUGUN }));
const c5 = await o.cari("İadeli Kişi", "customer");
const taksitli = await must("taksitli fatura", api.post(`${W}/invoices`, { kind: "sale", accountId: c5, issueDate: "2026-10-05", lines: [{ name: "Hizmet", qty: 1, unitPrice: 600, discountRate: 0, vatRate: 0 }], payment: { cash: [], cheques: [], endorse: [], rest: "installments", installments: { count: 2, firstDue: ILK, everyMonths: 1 } } }));
const { planId: k5, lines: [{ id: satirNo }] } = await must("fatura", api.get(`${W}/invoices/${taksitli.id}`));
await must("tam iade", api.post(`${W}/invoices`, { kind: "sale_return", accountId: c5, originalId: taksitli.id, issueDate: "2026-10-06", lines: [{ originLineId: satirNo, name: "Hizmet", qty: 1, unitPrice: 600, discountRate: 0, vatRate: 0 }], payment: { cash: [], cheques: [], endorse: [], rest: "open" } }));
try {
  const page = await o.giris();
  const PLAN = `${MODAL} .hof-plans-kpis`;
  const ac = async id => {
    await o.kapat();
    await page.evaluate(value => void window.HOF.plans.open(value), id);
    await page.waitForSelector(PLAN);
    await page.waitForTimeout(400);
  };
  const kutular = () => page.$$eval(`${PLAN} > div`, nodes => nodes.map(node => [node.querySelector("span").innerText.split("·")[0].trim(), node.querySelector("strong").innerText.replace(/\s/g, " ").trim()]));
  const satirlar = () => page.$$eval(`${MODAL} .hof-plan-items tbody tr`, rows => rows.map(row => [...row.children].slice(3, 5).map(cell => cell.innerText.replace(/\s+/g, " ").trim())));
  const stil = () => page.$$eval(`${PLAN} > div`, nodes => nodes.map(node => {
    const oku = el => { const s = getComputedStyle(el); return [s.fontFamily, s.fontSize, s.fontWeight, s.color, s.lineHeight].join("|"); };
    const s = getComputedStyle(node);
    return { ad: Object.keys(node.dataset)[0] || "", kutu: [s.borderTopWidth, s.borderTopColor, s.borderRadius, s.padding, s.backgroundColor].join("|"), sayi: oku(node.querySelector("strong")), yazi: oku(node.querySelector("span")), boy: Math.round(node.getBoundingClientRect().height), ust: Math.round(node.getBoundingClientRect().top), tasma: node.scrollWidth > node.clientWidth + 1 };
  }));

  await adim("L1 Karttan bakıp cari kartından Alacak Yaz 100: Kalan 800, kutu yalnız o zaman görünür", async () => {
    await ac(k1);
    esit(await kutular(), [["Toplam Tutar", para(900)], ["Tahsil Edilen", para(0)], ["Kalan", para(900)], ["Geciken", para(0)]], "başta dört kutu");
    await o.form(c1, { kind: "credit" });
    await o.doldur("amount", "100");
    await o.kaydet();
    await ac(k1);
    esit(await kutular(), [["Toplam Tutar", para(900)], ["Tahsil Edilen", para(0)], ["Alacak Yaz ile Kapanan", para(100)], ["Kalan", para(800)], ["Geciken", para(0)]], "kutular");
    esit(await satirlar(), [[`Alacak Yaz ${para(100)}`, para(200)], ["", para(300)], ["", para(300)]], "taksit satırları: Ödenen, Kalan");
    await shot("L1-kart");
    await o.kart(c1);
    ok((await page.$eval(`${MODAL} .hof-plans-table tbody tr`, row => row.innerText.replace(/\s+/g, " "))).includes(para(800)), "cari kartındaki taksit satırında Kalan 800");
    await shot("L1-cari");
  });

  await adim("L3 Alışla kapanan tutar kendi adıyla", async () => {
    await ac(k3);
    esit(await kutular(), [["Toplam Tutar", para(900)], ["Tahsil Edilen", para(0)], ["Alış ile Kapanan", para(100)], ["Kalan", para(800)], ["Geciken", para(0)]], "kutular");
    esit((await satirlar())[0], [`alış ${para(100)}`, para(200)], "birinci taksit");
  });

  await adim("L26 Tahsilat formu kartın kendi hesabından önerir, nedenini yazar", async () => {
    await page.click(`${MODAL} [data-pay-item]`);
    await page.waitForSelector(`${UST} [name="amount"]`);
    await page.waitForTimeout(400);
    esit(await o.deger("amount"), "300,00", "öneri");
    ok((await o.metin(`${UST} form, ${UST} .hof-modal-text`)).length > 0 && (await o.metin(UST)).includes("kapalı görünüyor"), "taksitin kapalı görünen kısmı yazılı");
    const metin = await o.metin(UST);
    ok(metin.includes(`${para(100)} kadarı carinin alacağıyla kapalı görünüyor`), "100 TL'si carinin alacağıyla");
    await shot("L26-form");
  });

  await adim("2.5.7 A29 Kart Tahsilatı: öneri sıradaki taksitin kendi kalanı, alış ile kapalı kısım tek satırda", async () => {
    await ac(k3);
    await page.click(`${UST} [data-act="pay"]`);
    await page.waitForSelector(`${UST} [name="amount"]`);
    await page.waitForTimeout(400);
    esit([await o.deger("amount"), await o.metin(`${UST} [data-credit-note]`)], ["300,00", "Kartın 100,00 TL'si alış ile kapalı, kalan 800,00 TL."], "öneri ve bilgi satırı");
    await shot("A29-form");
  });

  await adim("2.5.7 G4 Tamamı iade edilen faturanın kartı: kart penceresi ve cari kartı 'İade Edildi'", async () => {
    await ac(k5);
    const metin = await o.metin(UST);
    ok(/İade Edildi/i.test(metin) && metin.includes("Faturanın tamamı iade edildi; bu kartta tahsil edilecek taksit yok.") && !metin.includes("Otomatik Dağıt ile toplamı"), "kart penceresi");
    await shot("G4-kart");
    await o.kart(c5);
    ok(/İade Edildi/i.test(await page.$eval(`${MODAL} .hof-plans-table tbody tr`, row => row.innerText)), "cari kartındaki satır");
    await shot("G4-cari");
  });

  await adim("L4 Yedi kutu: iade, Alacak Yaz ve alış ayrı; görünüm komşusuyla aynı, 1.366 ve 390 genişlikte taşmaz", async () => {
    await ac(k4);
    esit(await kutular(), [["Toplam Tutar", para(900)], ["Tahsil Edilen", para(200)], ["İade ile Kapanan", para(100)], ["Alacak Yaz ile Kapanan", para(100)], ["Alış ile Kapanan", para(50)], ["Kalan", para(450)], ["Geciken", para(0)]], "kutular");
    for (const [genislik, yukseklik, satir] of [[1366, 900, 1], [390, 844, 4], [820, 1000, 2]]) {
      await page.setViewportSize({ width: genislik, height: yukseklik });
      await page.waitForTimeout(400);
      const list = await stil();
      const iade = list.find(row => row.ad === "planReturned");
      for (const ad of ["planNettedNote", "planNettedBuy"]) {
        const yeni = list.find(row => row.ad === ad);
        esit([yeni.kutu, yeni.sayi, yeni.yazi], [iade.kutu, iade.sayi, iade.yazi], `${genislik}: ${ad} yazı ailesi, punto, çerçeve`);
        if (yeni.ust === iade.ust) esit(yeni.boy, iade.boy, `${genislik}: ${ad} yüksekliği`);
      }
      esit([list.some(row => row.tasma), new Set(list.map(row => row.ust)).size], [false, satir], `${genislik}: kutuda taşma yok, satır sayısı`);
      ok(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1), `${genislik}: sayfada yatay taşma yok`);
      await page.$eval(PLAN, node => node.scrollIntoView({ block: "center" }));
      await page.waitForTimeout(200);
      await shot(`L4-${genislik}`);
    }
    await page.setViewportSize({ width: 1366, height: 900 });
  });

  await adim("L7 Cari kartından mevcut borca yeni kart: 900 reddedilir (sınır 600), 600 kabul", async () => {
    await o.kart(c7);
    await page.click(`${MODAL} [data-acc-act="newPlan"], ${MODAL} [data-act="newPlan"]`);
    await page.waitForSelector(`${UST} [name="source"]`);
    await page.waitForTimeout(500);
    esit(await o.deger("source"), "balance", "Carinin Mevcut Borcu seçili");
    // 2.5.7 (D5): kutu carinin borcuyla (900) değil, taksitlendirilebilecek borçla dolar; açıklama nedenini söyler.
    esit(await o.deger("total"), "600,00", "önerilen tutar");
    ok((await o.metin(UST)).includes(`Carinin borcu ${para(900)}; ${para(300)} kısmı zaten taksit kartlarında. Bu kart en çok ${para(600)} tutarı vadelere böler`), "açıklama");
    await o.doldur("total", "900");
    await page.selectOption(`${UST} [name="items"]`, "auto");
    await o.doldur("count", "3");
    await o.tarih("firstDue", ILK);
    await page.click(`${UST} form button[type="submit"]`);
    await page.waitForFunction(sel => /taksitlendirilebilecek/.test(document.querySelector(sel)?.textContent || ""), `${MODAL} .hof-form-error`);
    esit((await o.metin(`${UST} .hof-form-error`)).split(";")[0], "Carinin taksitlendirilebilecek borcu 600,00 TL", "ret");
    await shot("L7-ret");
    await o.doldur("total", "600");
    await o.kaydet();
    esit(o.store.all("SELECT total FROM plans WHERE account_id = ? ORDER BY rowid", c7).map(row => row.total), [600, 600], "veri tabanı: iki kart");
    await o.kart(c7);
    const metin = await page.$$eval(`${MODAL} .hof-plans-table tbody tr`, rows => rows.map(row => row.innerText.replace(/\s+/g, " ")));
    ok(metin.length === 2 && metin.some(row => row.includes(para(300))) && metin.every(row => row.includes(para(600))), "kartların Kalan'ı 300 ve 600");
    esit(await o.bakiye(c7), 900, "bakiye");
    await shot("L7-iki-kart");
  });

  await adim("L24 Kapatılmış kartın borcuna yeni kart: ret yolu söyler", async () => {
    await must("Kartı Kapat", api.put(`${W}/plans/${k1}`, { status: "closed", closeRemaining: 800 }));
    await o.kart(c1);
    await page.click(`${MODAL} [data-acc-act="newPlan"], ${MODAL} [data-act="newPlan"]`);
    await page.waitForSelector(`${UST} [name="source"]`);
    await page.waitForTimeout(500);
    // 2.5.7 (D5): taksitlendirilecek borç yok: kutu boş, yol daha kaydetmeden yazılı.
    esit(await o.deger("total"), "", "önerilen tutar yok");
    ok((await o.metin(UST)).includes("yeniden taksitlendirmek için o kartı Yeniden Aç ile açıp Otomatik Dağıt ile bölün."), "yol formda");
    await o.doldur("total", "800");
    await page.selectOption(`${UST} [name="items"]`, "auto");
    await o.doldur("count", "3");
    await o.tarih("firstDue", ILK);
    await page.click(`${UST} form button[type="submit"]`);
    await page.waitForFunction(sel => /Otomatik Dağıt ile bölün/.test(document.querySelector(sel)?.textContent || ""), `${MODAL} .hof-form-error`);
    ok((await o.metin(`${UST} .hof-form-error`)).endsWith("Kapattığınız “Ayşe Yılmaz” kartında 800,00 TL duruyor; yeniden taksitlendirmek için o kartı Yeniden Aç ile açıp Otomatik Dağıt ile bölün."), "yol cümlesi");
    await shot("L24-yol");
  });
} finally {
  await o.bitir();
}
