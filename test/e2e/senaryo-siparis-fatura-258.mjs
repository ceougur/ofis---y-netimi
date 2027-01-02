// 2.5.8 Siparişten fatura EKRANDAN (docs/devir/2.5.8-TEKLIF-PLANI.md kural 3–11, bölüm 8b). Gerçek tıklama, insan hızında yazım.
//   Bir mobilyacının işi baştan sona: teklif → kabul (Kaydet ve Hemen Faturala) → kapora → yarısı faturalanır → kalanı taksitli → iade → iptal ve yeniden kesme.
//   1. Kabul penceresinden fatura formu siparişin kalanıyla dolu açılır; Vazgeç hiçbir şey yazmaz. 2. + Tahsilat: borcu olmayan müşteride uyarı yok. 3. Yarısı: 10 → 5, avans cümlesi, sipariş kartı canlı yenilenir.
//   4. Kalanı 5 taksit: "Önce Avansı Düş" işaretli gelir; kaldırılınca taksitler büyür; kaydedilen kart ekrandaki tutardır. 5. Dokunmadan kaydet: siparişe bağlı fatura ve taslak. 6. İade siparişi yeniden açmaz.
//   7. İptal edilen faturanın kopyası siparişten düşer. 8. Kalandan fazla: satırda yazar, sorulur, Vazgeç yazmaz, Yine de Kaydet geçirir. 9. Ürünü değişen satır siparişten koptuğunu yazar.
//   10. Eski borcu ve taksidi olan müşteri: kapora alırken ve faturada yazılar (S-258-56). 11. Dövizli: kur boş, siparişteki kur yanında. 12. 390 × 844. 13. Avans bütün faturayı karşılıyorsa kart açılmaz. 14. Fatura yetkisi olmayan ve banka yetkisi olmayan kişi.
// DERS 59 (beklenen ↔ yanlış kod): 4 taksit 2.000 ↔ avansı ilk taksitten düşen 3.000, kaporanın bütününü düşen 0 · 3 Kalan 5 ↔ taslağı sayan · 8 "kalan 5, siz 6" ↔ yalnız toplam miktara bakan.
// Çalıştırma: npm run test:senaryo-siparis-fatura-258
import { createUser, installPageClock } from "../helpers.mjs";
import { MODAL, UST, W, ortam } from "./gider-255-ortak.mjs";
import { fark, farkSatirlari, oku } from "./dokunmadan-ortak.mjs";

const o = await ortam("senaryo-siparis-fatura-258", { akan: true });
const { api, must, ok, esit, shot, store } = o;
const YALNIZ = (process.env.YALNIZ || "").split(",").filter(Boolean);
const adim = (title, fn) => (YALNIZ.length && !YALNIZ.includes(title.split(".")[0]) ? null : o.adim(title, fn));
const F = `${MODAL} .hof-invoices-modal:not(.hof-offers-modal)`;
const T = `${MODAL} .hof-offers-modal`;
const duz = value => String(value || "").replace(/\s+/g, " ").trim();
const sayi = tablo => store.get(`SELECT COUNT(*) AS n FROM ${tablo}`).n;
const izler = () => ["invoices", "account_entries", "stock_moves", "plans"].map(sayi);
const siparis = async id => must("sipariş", api.get(`${W}/offers/${id}`));
const kalan = async id => (await siparis(id)).lines.map(line => line.remaining);
const sonFatura = async () => must("fatura", api.get(`${W}/invoices/${store.get("SELECT id FROM invoices ORDER BY rowid DESC LIMIT 1").id}`));
const taksitler = async f => (await must("kart", api.get(`${W}/plans/${f.planId}`))).items.map(item => item.amount);

const dolap = await must("dolap", api.post(`${W}/stock`, { name: "Mutfak Dolabı", code: "8690101", unit: "Adet", unitPrice: 1000, salePrice: 2500, vatRate: 20, openingQty: 60 }));
const tezgah = await must("tezgah", api.post(`${W}/stock`, { name: "Tezgah", code: "8690102", unit: "Adet", unitPrice: 1000, salePrice: 2500, vatRate: 20, openingQty: 60 }));
const veli = await o.cari("Veli Kaya", "customer", { phone: "0532 111 22 33" });
const satirlar = (ek = {}) => [{ itemId: dolap.id, name: dolap.name, code: "8690101", unit: "Adet", qty: 10, unitPrice: 2500, vatRate: 20, ...ek }];
const siparisAc = (accountId, ek = {}) => must("sipariş", api.post(`${W}/offers`, { kind: "order", issueDate: "2026-11-02", accountId, lines: satirlar(), ...ek }));

// 10. adımın müşterisi: süren taksitli eski işi olan (numara sırası için ilk yazılır).
const ayse = await o.cari("Ayşe Demir", "customer");
await must("eski iş", api.post(`${W}/invoices`, { kind: "sale", profile: "KAGIT", accountId: ayse, issueDate: "2026-11-01", status: "issued", lines: [{ name: "Tamir", qty: 1, unit: "Adet", unitPrice: 3000, vatRate: 0 }], payment: { cash: [], rest: "installments", installments: { count: 3, firstDue: "2026-12-01", everyMonths: 1 } } }));

let page;
const kutu = async (selector, metin) => {
  await page.click(selector);
  await page.keyboard.press("Control+A");
  await page.keyboard.press("Backspace");
  await o.yaz(metin);
  await page.keyboard.press("Tab");
};
const satir = (index, alan) => `${F} [data-l="${index}"][data-f="${alan}"]`;
const icinde = (selector, metin) => page.waitForFunction(([sel, text]) => (document.querySelector(sel)?.innerText || "").replace(/\s+/g, " ").includes(text), [selector, metin], { timeout: 12000 }).then(() => true).catch(() => false);
const yazi = async (selector, metin, ne) => ok(await icinde(selector, metin), `${ne}: ${(await o.metin(selector)).slice(0, 260)}${(await o.metin(selector)).includes(metin) ? "" : ` (beklenen “${metin}”)`}`);
const siparisKarti = async id => {
  await o.kapat();
  await page.evaluate(value => void window.HOF.offers.open({ id: value }), id);
  await page.waitForSelector(`${T} .hof-offer-doc-lines`);
};
const faturaKarti = async id => {
  await o.kapat();
  await page.evaluate(value => void window.HOF.invoices.openDoc(value), id);
  await page.waitForSelector(`${F} .hof-inv-doc-lines`);
};
const donustur = async id => {
  await siparisKarti(id);
  await page.click(`${T} [data-act="invoice"]`);
  await page.waitForSelector(`${F} [data-order-banner]`);
  await page.waitForSelector(`${F} .hof-inv-totals`);
};
/** Kaydet; çıkan sorular sırayla yanıtlanır, metinleri döner. */
const kaydet = async (yanitlar = ["yes"], act = "issue") => {
  const sorular = [];
  await page.click(`${F} [data-act="${act}"]`);
  for (const yanit of yanitlar) {
    const dugme = await page.waitForSelector(`${UST} [data-answer="${yanit}"]`);
    sorular.push(duz(await page.$eval(UST, node => node.innerText)));
    await dugme.click();
    await page.waitForTimeout(250);
  }
  return sorular;
};
const kartaDus = () => page.waitForSelector(`${F} .hof-inv-doc-lines`, { timeout: 15000 });
const taksitSec = async adet => {
  await page.click(`${F} [data-rest="installments"]`);
  await kutu(`${F} [data-payf="installments.count"]`, String(adet));
};

let s1 = "";
let yarisi = "";
let kalani = "";
try {
  page = await o.giris();
  await page.setViewportSize({ width: 1366, height: 768 });

  await adim("1. Kabul penceresinden fatura", async () => {
    const teklif = await must("teklif", api.post(`${W}/offers`, { kind: "offer", issueDate: "2026-11-02", accountId: veli, note: "Montaj dahil", lines: satirlar() }));
    await siparisKarti(teklif.id);
    await page.click(`${T} [data-act="accept"]`);
    await page.waitForSelector(`${UST} .hof-offer-accept`);
    const dugme = `${UST} .hof-offer-accept [data-invoice], ${UST} .hof-offer-accept [value="invoice"]`;
    await page.waitForSelector(dugme);
    ok(await page.$eval(dugme, node => !node.disabled), "Kaydet ve Hemen Faturala açık");
    const once = izler();
    await page.click(dugme);
    await page.waitForSelector(`${F} [data-order-banner]`);
    s1 = (await must("siparişler", api.get(`${W}/offers?kind=order`))).items[0].id;
    const no = (await siparis(s1)).number;
    await yazi(`${F} [data-order-banner]`, `${no} siparişinden: siparişte kalan miktarlarla açıldı`, "başlık");
    esit([await page.inputValue(satir(0, "name")), await page.inputValue(satir(0, "qty")), await page.inputValue(satir(0, "unitPrice")), await page.inputValue(`${F} [data-f="orderNo"]`), await page.inputValue(`${F} [data-f="orderDate"]`), await page.inputValue(`${F} [data-f="note"]`)], ["Mutfak Dolabı", "10", "2.500,00", no, "2026-11-05", "Montaj dahil"], "form dolu");
    await yazi(`${F} [data-account-slot]`, "Veli Kaya", "cari sabit");
    await yazi(`${F} [data-order-note="0"]`, "Siparişte kalan 10 Adet", "satır notu");
    await shot("1-form");
    await page.click(`${F} [data-act="cancel-form"]`);
    await page.waitForTimeout(400);
    esit(izler(), once, "Vazgeç hiçbir şey yazmaz (fatura, cari, stok, kart)");
  });

  await adim("2. Kapora 20.000", async () => {
    await siparisKarti(s1);
    await page.click(`${T} [data-act="collect"]`);
    await page.waitForSelector(`${UST} [name="amount"]`);
    ok(!(await o.metin(UST)).includes("açık borcu"), "borcu olmayan müşteride uyarı yok");
    await o.doldur("amount", "20000");
    await page.click(`${UST} button[type="submit"]`);
    await page.waitForFunction(() => !document.querySelector('.hof-modal-backdrop.is-visible [name="amount"]'), null, { timeout: 12000 });
    esit(await o.bakiye(veli), -20000, "avans");
  });

  await adim("3. Yarısı faturalanır", async () => {
    // İkinci pencerede açık duran sipariş kartı fatura yazılınca kendiliğinden yenilenir.
    const context = page.context();
    const izleyen = await context.newPage();
    izleyen.on("pageerror", error => o.hatalar.push(error.message));
    await izleyen.goto(`${o.server.base}/`);
    await izleyen.waitForFunction(() => Boolean(window.HOF?.user && window.HOF?.offers), null, { timeout: 30000 });
    await izleyen.evaluate(value => void window.HOF.offers.open({ id: value }), s1);
    await izleyen.waitForSelector(`${T} .hof-offer-doc-lines`);
    await page.bringToFront();
    await donustur(s1);
    await kutu(satir(0, "qty"), "5");
    await yazi(`${F} [data-advance]`, "Bu carinin 15.000,00 TL avansı var; fatura kaydedilince kendiliğinden düşer, Peşin'e yeniden yazmayın.", "avans cümlesi");
    ok(!(await page.$(`${F} [data-deduct]`)), "taksitsiz faturada kutu yok");
    await shot("3-yarisi");
    await kaydet();
    await kartaDus();
    const f = await sonFatura();
    yarisi = f.id;
    esit([f.payableTotal, f.open, await kalan(s1), await o.bakiye(veli)], [15000, 0, [5], -5000], "15.000'lik fatura avansla kapandı, siparişte 5 kaldı");
    ok(await izleyen.waitForFunction(sel => /Kısmen Faturalandı/.test(document.querySelector(sel)?.innerText || ""), T, { timeout: 15000 }).then(() => true).catch(() => false), "açık sipariş ekranı kendiliğinden Kısmen Faturalandı oldu");
    await izleyen.close();
    const no = (await siparis(s1)).number;
    await yazi(`${F} [data-open-order]`, no, "fatura kartında sipariş bağlantısı");
    await shot("3-fatura-karti");
    await page.click(`${F} [data-open-order]`);
    await page.waitForSelector(`${T} .hof-offer-doc-lines`);
    await yazi(T, "Kısmen Faturalandı", "bağlantı sipariş kartını açar");
  });

  await adim("4. Kalanı 5 taksit, Önce Avansı Düş", async () => {
    await donustur(s1);
    esit(await page.inputValue(satir(0, "qty")), "5", "kalan 5 ile açıldı");
    await taksitSec(5);
    await yazi(`${F} [data-advance-result]`, "Önce 5.000,00 TL düşer, 10.000,00 TL taksitlere bölünür.", "kutu işaretli geldi");
    ok(await page.$eval(`${F} [data-deduct]`, node => node.checked), "Önce Avansı Düş işaretli");
    await shot("4-isaretli");
    await page.click(`${F} [data-deduct]`);
    await yazi(`${F} [data-advance-result]`, "İşaretlemezseniz 15.000,00 TL taksitlere bölünür", "işaret kaldırıldı");
    await page.click(`${F} [data-deduct]`);
    await yazi(`${F} [data-advance-result]`, "10.000,00 TL taksitlere bölünür", "yeniden işaretlendi");
    // Peşin yazılınca taksitlere bölünen kendiliğinden azalır.
    await page.click(`${F} [data-act="pay-add-cash"]`);
    await kutu(`${F} [data-pay="cash"][data-i="0"][data-f="amount"]`, "1000");
    await yazi(`${F} [data-advance-result]`, "9.000,00 TL taksitlere bölünür", "peşin 1.000");
    await page.click(`${F} [data-act="pay-remove"][data-i="0"]`);
    await yazi(`${F} [data-advance-result]`, "10.000,00 TL taksitlere bölünür", "peşin silindi");
    await kaydet();
    await kartaDus();
    const f = await sonFatura();
    kalani = f.id;
    esit([await taksitler(f), await kalan(s1), (await siparis(s1)).stateLabel, await o.bakiye(veli)], [[2000, 2000, 2000, 2000, 2000], [0], "Tamamlandı", 10000], "kart ekrandaki tutar");
    await shot("4-kart");
    // Taksit kartı: avansla ödenen kısım uyarı değil bilgi; Otomatik Dağıt onu bölmez.
    await page.evaluate(id => void window.HOF.plans.open(id), f.planId);
    await yazi(`${MODAL} [data-plan-advance]`, "avansla ödendi; taksitler kalan", "kart avansı söyler");
    const kart = await o.metin(`${MODAL} .hof-plans-modal`);
    ok(/Kartın \S*5\.000,00\S*.* kısmı avansla ödendi; taksitler kalan .*10\.000,00/.test(kart) && !/Taksitlerin toplamı/.test(kart), `yanlış uyarı yok: ${kart.slice(0, 400)}`);
    await shot("4-taksit-karti");
    await page.click(`${MODAL} [data-act="distribute"]`);
    await yazi(`${UST} .hof-modal-text`, "düşülür; kalan", "Otomatik Dağıt avansı düşer");
    await shot("4-otomatik-dagit");
    await o.kapat();
  });

  await adim("5. Dokunmadan kaydet: siparişe bağlı fatura ve taslak", async () => {
    for (const [id, ne] of [[kalani, "taksitli fatura"], [yarisi, "avansla kapanan fatura"]]) {
      await faturaKarti(id);
      const once = oku(store);
      await page.click(`${F} [data-act="modify"]`);
      await page.waitForSelector(`${F} [data-order-banner]`);
      await page.waitForSelector(`${F} .hof-inv-totals`);
      await page.waitForTimeout(500);
      await kaydet();
      await kartaDus();
      esit(farkSatirlari(fark(once, oku(store))), [], `${ne}: hiçbir bilgi değişmedi`);
    }
    const siparis5 = await siparisAc(veli);
    await donustur(siparis5.id);
    await kutu(satir(0, "qty"), "3");
    await taksitSec(3);
    await page.waitForTimeout(700);
    await page.click(`${F} [data-act="save-draft"]`);
    await kartaDus();
    const taslak = await sonFatura();
    esit([taslak.status, taslak.lines[0].orderLineId, (await siparis(siparis5.id)).lines[0].draft], ["draft", siparis5.lines[0].id, 3], "taslak siparişe bağlı, Taslakta 3");
    const once = oku(store);
    await page.click(`${F} [data-act="edit"]`);
    await page.waitForSelector(`${F} [data-order-banner]`);
    await page.waitForSelector(`${F} .hof-inv-totals`);
    await yazi(`${F} [data-order-note="0"]`, "Siparişte kalan 10 Adet", "taslak kendini taslakta saymaz");
    await page.click(`${F} [data-act="save-draft"]`);
    await kartaDus();
    esit(farkSatirlari(fark(once, oku(store))), [], "taslak: hiçbir bilgi değişmedi");
  });

  await adim("6. İade siparişi yeniden açmaz", async () => {
    await faturaKarti(yarisi);
    await page.click(`${F} [data-act="return"]`);
    await page.waitForSelector(satir(0, "qty"));
    await kutu(satir(0, "qty"), "1");
    await page.waitForSelector(`${F} .hof-inv-totals`);
    await kaydet();
    await kartaDus();
    const f = await sonFatura();
    esit([f.kind, f.payableTotal, await kalan(s1), (await siparis(s1)).stateLabel], ["sale_return", 3000, [0], "Tamamlandı"], "3.000 iade, sipariş Tamamlandı kaldı");
  });

  await adim("7. İptal edilen faturanın kopyası", async () => {
    await must("iptal", api.post(`${W}/invoices/${kalani}/cancel`, { reason: "Adres yanlış" }));
    esit(await kalan(s1), [5], "iptal kalanı açtı");
    await faturaKarti(kalani);
    await page.click(`${F} [data-act="copy"]`);
    await page.waitForSelector(`${F} [data-order-banner]`);
    await yazi(`${F} [data-order-banner]`, `${(await siparis(s1)).number} siparişinden`, "kopya siparişten geldiğini yazar");
    await page.waitForSelector(`${F} .hof-inv-totals`);
    await kaydet();
    await kartaDus();
    esit([await kalan(s1), (await sonFatura()).lines[0].orderLineId], [[0], (await siparis(s1)).lines[0].id], "yeniden kesilen fatura siparişten düştü");
    // Yaşayan faturanın kopyası siparişe bağlanmaz.
    await page.click(`${F} [data-act="copy"]`);
    await page.waitForSelector(satir(0, "qty"));
    ok(!(await page.$(`${F} [data-order-banner]`)), "yaşayan faturanın kopyası siparişten değil");
    await o.kapat();
  });

  await adim("8. Kalandan fazla", async () => {
    const s = await siparisAc(veli, { lines: satirlar({ qty: 5 }) });
    await donustur(s.id);
    await kutu(satir(0, "qty"), "6");
    await yazi(`${F} [data-order-note="0"]`, "Siparişte kalan 5 Adet; siz 6 yazdınız. Kaydederken sorulur.", "satırda yazar");
    const once = izler();
    let sorular = await kaydet(["yes", "no"]);
    ok(/Siparişten Fazla/.test(sorular[1]) && sorular[1].includes("siparişte kalan 5 Adet, siz 6 yazdınız"), `soru: ${sorular[1]}`);
    esit(izler(), once, "Vazgeç yazmadı");
    await shot("8-soru-sonrasi");
    sorular = await kaydet(["yes", "yes"]);
    await kartaDus();
    esit([await kalan(s.id), (await siparis(s.id)).lines[0].over], [[0], 1], "Yine de Kaydet geçirdi, 1 fazla");
    await siparisKarti(s.id);
    await yazi(T, "siparişten 1 Adet fazla faturalandı", "sipariş kartı yazar");
  });

  await adim("9. Ürünü değişen satır", async () => {
    const s = await siparisAc(veli);
    await donustur(s.id);
    await page.click(satir(0, "code"));
    await page.keyboard.press("Control+A");
    await o.yaz("8690102");
    await page.keyboard.press("Enter");
    await page.waitForFunction(([sel, ad]) => document.querySelector(sel)?.value === ad, [satir(0, "name"), "Tezgah"], { timeout: 12000 });
    await yazi(`${F} [data-order-note="0"]`, "Ürünü değiştiği için bu satır siparişten koptu; siparişin kalanından düşmez.", "satır yazar");
    await shot("9-kopan");
    await o.kapat();
    ok(tezgah.id, "ürün");
  });

  await adim("10. Eski borcu ve taksidi olan müşteri (S-258-56)", async () => {
    const s = await siparisAc(ayse);
    await siparisKarti(s.id);
    await page.click(`${T} [data-act="collect"]`);
    await yazi(`${UST} [data-deposit-warn]`, "Bu müşterinin 3.000,00 TL açık borcu ve taksidi var. Alacağınız para önce onlara sayılır, artanı avans olarak bekler.", "seçim penceresi");
    await page.click(`${UST} [data-plain]`);
    await page.waitForSelector(`${UST} [name="amount"]`);
    await yazi(UST, "Alacağınız para önce onlara sayılır, artanı avans olarak bekler.", "tahsilat penceresi");
    await page.waitForTimeout(700);
    await shot("10-tahsilat");
    await o.tarih("date", "2026-11-04");
    await o.doldur("amount", "5000");
    await page.click(`${UST} button[type="submit"]`);
    await page.waitForFunction(() => !document.querySelector('.hof-modal-backdrop.is-visible [name="amount"]'), null, { timeout: 12000 });
    await donustur(s.id);
    await taksitSec(5);
    await yazi(`${F} [data-advance]`, "Alınan 5.000,00 TL'nin 3.000,00 TL'si eski borçlara sayıldı, bu faturadan 2.000,00 TL düşer. Peşin'e yeniden yazmayın.", "fatura formu");
    await yazi(`${F} [data-advance-result]`, "28.000,00 TL taksitlere bölünür", "28.000 bölünür");
    await shot("10-form");
    await o.kapat();
    await must("önceki borç", api.post(`${W}/accounts/${ayse}/entries`, { kind: "debt", amount: 2500, date: "2026-10-20", dueDate: "2026-10-20" }));
    await donustur(s.id);
    await taksitSec(5);
    await yazi(`${F} [data-advance]`, "Kaporanın bu faturadan düşmesini isterseniz tahsilatı silip faturanın taksit kartından yeniden yazın.", "hiç düşmüyorsa yolu yazar");
    ok(!(await page.$(`${F} [data-deduct]`)), "düşecek avans yoksa kutu yok");
    await o.kapat();
  });

  await adim("11. Dövizli sipariş", async () => {
    const s = await siparisAc(veli, { currency: "USD", rate: 40 });
    await siparisKarti(s.id);
    await page.click(`${T} [data-act="invoice"]`);
    await page.waitForSelector(`${F} [data-order-banner]`);
    esit([await page.inputValue(`${F} [data-f="rate"]`), await o.metin(`${F} [data-order-rate]`)], ["", "Siparişteki kur: 40,00"], "kur boş, siparişteki yanında");
    await shot("11-doviz");
    await o.kapat();
  });

  await adim("12. Telefon genişliği", async () => {
    const cari = await o.cari("Mobil Müşteri", "customer");
    await o.hareket(cari, { kind: "in", amount: 5000, date: "2026-11-03", method: "cash" });
    const s = await siparisAc(cari);
    await page.setViewportSize({ width: 390, height: 844 });
    await donustur(s.id);
    await taksitSec(5);
    await yazi(`${F} [data-advance-result]`, "25.000,00 TL taksitlere bölünür", "390 genişlikte kutu");
    await page.$eval(`${F} [data-advance]`, node => node.scrollIntoView({ block: "center" }));
    await shot("12-telefon-kutu");
    ok(await page.$eval(`${F} [data-advance]`, node => node.getBoundingClientRect().right <= window.innerWidth + 1), "kutu ekranın içinde");
    await page.$eval(`${F} [data-order-banner]`, node => node.scrollIntoView({ block: "start" }));
    await shot("12-telefon-form");
    await o.kapat();
    await page.setViewportSize({ width: 1366, height: 768 });
  });

  await adim("13. Avans bütün faturayı karşılıyor", async () => {
    const cari = await o.cari("Peşin Müşteri", "customer");
    await o.hareket(cari, { kind: "in", amount: 30000, date: "2026-11-03", method: "cash" });
    const s = await siparisAc(cari);
    await donustur(s.id);
    await taksitSec(5);
    await yazi(`${F} [data-advance-result]`, "Avans faturanın tamamını karşılıyor; taksit kartı açılmaz.", "nedeni yazar");
    await kaydet();
    await kartaDus();
    const f = await sonFatura();
    esit([f.planId || "", f.open, await o.bakiye(cari)], ["", 0, 0], "kart yok, borç 0");
  });

  await adim("14. Yetkisi olmayan kişi", async () => {
    const roller = {
      // Teklif yazar, fatura yazamaz: düğmeler kapalı, nedeni yazılı.
      faturasiz: ["invoices.view", "accounts.view", "offers.view", "offers.manage"],
      // Banka yetkisi olmayan satışçı: siparişten taksitli fatura keser, kapora düşer.
      bankasiz: ["invoices.view", "invoices.manage", "accounts.view", "plans.view", "plans.manage", "stock.view", "stock.manage", "offers.view", "offers.manage"],
    };
    for (const [ad, permissions] of Object.entries(roller)) {
      const rol = await must("rol", api.post("/api/admin/roles", { name: `Rol ${ad}`, permissions }));
      await createUser(o.server, api.client, { username: ad, role: rol.key || rol.id, password: "Personel-2026!" });
    }
    const cari = await o.cari("Yetki Müşterisi", "customer");
    await o.hareket(cari, { kind: "in", amount: 5000, date: "2026-11-03", method: "cash" });
    const s = await siparisAc(cari);
    const teklif = await must("teklif", api.post(`${W}/offers`, { kind: "offer", issueDate: "2026-11-05", accountId: cari, lines: satirlar() }));
    const context = await o.browser.newContext({ viewport: { width: 1366, height: 768 } });
    const sayfa = await context.newPage();
    sayfa.on("pageerror", error => o.hatalar.push(error.message));
    await installPageClock(sayfa, o.clock);
    await sayfa.goto(`${o.server.base}/`);
    await sayfa.fill("#hof-auth input[name=username]", "faturasiz");
    await sayfa.fill("#hof-auth input[name=password]", "Personel-2026!");
    await Promise.all([sayfa.waitForEvent("load"), sayfa.click('#hof-auth button[type="submit"]')]);
    await sayfa.waitForFunction(() => Boolean(window.HOF?.user && window.HOF?.offers), null, { timeout: 30000 });
    await sayfa.waitForTimeout(800);
    await sayfa.evaluate(id => void window.HOF.offers.open({ id }), s.id);
    await sayfa.waitForSelector(`${T} [data-act="invoice"]`);
    ok(await sayfa.isDisabled(`${T} [data-act="invoice"]`), "Faturaya Dönüştür kapalı");
    const neden = duz(await sayfa.textContent(T));
    ok(neden.includes("Faturaya Dönüştür: fatura kaydetme yetkiniz yok; yöneticinizden isteyin."), "nedeni yazar");
    await shot("14-yetkisiz", sayfa);
    await sayfa.evaluate(id => void window.HOF.offers.open({ id }), teklif.id);
    await sayfa.click(`${T} [data-act="accept"]`);
    await sayfa.waitForSelector(`${UST} .hof-offer-accept [data-invoice]`);
    ok(await sayfa.isDisabled(`${UST} .hof-offer-accept [data-invoice]`) && duz(await sayfa.textContent(UST)).includes("Kaydet ve Hemen Faturala: fatura kaydetme yetkiniz yok"), "kabul penceresinde de kapalı ve nedeni yazılı");
    await context.close();
    const satisci = o.server.client();
    await must("giriş", satisci.login("bankasiz", "Personel-2026!"));
    const { data: f } = await must("bankasız fatura", satisci.post(`${W}/invoices`, { kind: "sale", scenario: "goods_sale", profile: "KAGIT", accountId: cari, issueDate: "2026-11-05", status: "issued", lines: satirlar({ orderLineId: s.lines[0].id }), payment: { cash: [], cheques: [], endorse: [], rest: "installments", installments: { count: 5, firstDue: "2026-12-05", everyMonths: 1 } } }));
    esit([await taksitler(f), await kalan(s.id)], [[5000, 5000, 5000, 5000, 5000], [0]], "banka yetkisi olmayan satışçının faturası: 5 × 5.000");
  });

  const sormaz = async (soz, ad) => {
    await page.click(`${F} [data-act="pay-rest"]`);
    ok(await icinde("body", soz), ad);
    ok(!(await page.isVisible(`${F} [data-pay-choose]`)), "yol sorusu kapalı");
  };

  await adim("15. Kalanın Tamamını Tahsil Et avansı yeniden istemez (S-258-92)", async () => {
    const yol = async (soru, method = "cash") => {
      await page.click(`${F} [data-act="pay-rest"]`);
      await yazi(`${F} [data-pay-choose]`, soru, "soru");
      await page.click(`${F} [data-act="pay-rest-method"][data-method="${method}"]`);
      await page.waitForFunction(sel => document.querySelector(sel)?.value, `${F} [data-pay="cash"][data-i="0"][data-f="amount"]`, { timeout: 8000 });
      return page.inputValue(`${F} [data-pay="cash"][data-i="0"][data-f="amount"]`);
    };
    const yeni = async (cari, scenario, fiyat) => {
      await o.kapat();
      await page.evaluate(([account, kind]) => void window.HOF.invoices.open({ account, scenario: kind }), [await must("cari", api.get(`${W}/accounts/${cari}`)), scenario]);
      await page.waitForSelector(`${F} ${satirAdi}`);
      await kutu(`${F} ${satirAdi}`, "Montaj");
      await kutu(satir(0, "unitPrice"), String(fiyat));
      await page.waitForFunction(sel => !document.querySelector(sel)?.disabled, `${F} [data-act="pay-rest"]`, { timeout: 8000 });
    };
    const satirAdi = '[data-l="0"][data-f="name"]';
    const a = await o.cari("Kaporalı Müşteri", "customer");
    await o.hareket(a, { kind: "in", amount: 5000, date: "2026-11-03", method: "cash" });
    const s = await siparisAc(a);
    await donustur(s.id);
    esit(await yol("Kalan ₺25.000,00 (5.000,00 TL avans düşüldü) hangi yolla tahsil edilsin?"), "25000", "siparişten gelen faturada Nakit satırı 25.000");
    await yazi(`${F} [data-advance]`, "Bu carinin 5.000,00 TL avansı var; fatura kaydedilince kendiliğinden düşer, Peşin'e yeniden yazmayın.", "avans cümlesi durur");
    await shot("15-kalan-avans");
    await sormaz("Kalan tutar yok: 5.000,00 TL avans düşüldü.", "ikinci basış yazmaz, nedenini söyler");
    await kaydet();
    await kartaDus();
    esit(await o.bakiye(a), 0, "müşterinin borcu 0");

    const b = await o.cari("Avanslı Müşteri", "customer");
    await o.hareket(b, { kind: "in", amount: 500, date: "2026-11-03", method: "cash" });
    await yeni(b, "service_sale", 1000);
    const toplam = tutar => tutar.replace(/\./g, "").replace(",", ".");
    const kdvli = Number(toplam((await o.metin(`${F} [data-rest-amount]`)).replace("₺", "")));
    ok(!(await page.$(`${F} [data-advance]`)), "siparişsiz formda düğmeye basılmadan avans yazısı yok");
    esit(Number(toplam(await yol("(500,00 TL avans düşüldü)", "cash"))), kdvli - 500, `siparişsiz faturada da avans düşer (toplam ${kdvli})`);
    await yazi(`${F} [data-advance]`, "Bu carinin 500,00 TL avansı var; fatura kaydedilince kendiliğinden düşer", "nedeni yazar");
    await shot("15-siparissiz");
    await kaydet();
    await kartaDus();
    esit(await o.bakiye(b), 0, "borcu 0");

    const c = await o.cari("Avanslı Tedarikçi", "supplier");
    await o.hareket(c, { kind: "out", amount: 500, date: "2026-11-03", method: "cash" });
    await yeni(c, "expense_purchase", 1000);
    const alis = Number(toplam((await o.metin(`${F} [data-rest-amount]`)).replace("₺", "")));
    esit(Number(toplam(await yol("hangi yolla ödensin?", "cash"))), alis - 500, "alışta tedarikçiye verilen avans düşer");
    await yazi(`${F} [data-advance]`, "Bu cariye verilmiş 500,00 TL avans var; fatura kaydedilince kendiliğinden düşer, yeniden ödemeyin.", "alışta nedeni yazar");
    await shot("15-alis");
    await o.kapat();
  });

  await adim("16. Kalanın Tamamını Tahsil Et müşterinin alacağını da yeniden istemez (S-258-111)", async () => {
    const sayi = tutar => Number(tutar.replace("₺", "").replace(/\./g, "").replace(",", "."));
    const ac = async (cari, scenario, fiyat) => {
      await o.kapat();
      await page.evaluate(([account, kind]) => void window.HOF.invoices.open({ account, scenario: kind }), [await must("cari", api.get(`${W}/accounts/${cari}`)), scenario]);
      await page.waitForSelector(`${F} [data-l="0"][data-f="name"]`);
      await kutu(`${F} [data-l="0"][data-f="name"]`, "Montaj");
      await kutu(satir(0, "unitPrice"), String(fiyat));
      await page.waitForFunction(sel => !document.querySelector(sel)?.disabled, `${F} [data-act="pay-rest"]`, { timeout: 8000 });
      return sayi(await o.metin(`${F} [data-rest-amount]`));
    };
    const bas = async (soru, method = "cash") => {
      await page.click(`${F} [data-act="pay-rest"]`);
      await yazi(`${F} [data-pay-choose]`, soru, "soru");
      await page.click(`${F} [data-act="pay-rest-method"][data-method="${method}"]`);
    };
    const tutarKutusu = `${F} [data-pay="cash"][data-i="0"][data-f="amount"]`;
    const a = await o.cari("Alacaklı Müşteri", "customer", { openingBalance: "5000", openingSide: "credit", openingDate: "2026-01-02" });
    const toplam = await ac(a, "service_sale", 25000);
    ok(!(await page.$(`${F} [data-owed]`)), "düğmeye basılmadan alacak yazısı yok");
    await bas("(5.000,00 TL alacağı düşüldü; faturayı kapatmak için Mahsup Et) hangi yolla tahsil edilsin?");
    await page.waitForFunction(sel => document.querySelector(sel)?.value, tutarKutusu, { timeout: 8000 });
    esit(sayi(await page.inputValue(tutarKutusu)), toplam - 5000, `alacak düşer (toplam ${toplam})`);
    await yazi(`${F} [data-owed]`, "5.000,00 TL alacağı düşüldü; faturayı kapatmak için Mahsup Et.", "yazı kalanın altında durur");
    await page.$eval(`${F} [data-owed]`, node => node.scrollIntoView({ block: "center" }));
    await shot("16-alacak");
    await sormaz("Kalan tutar yok: 5.000,00 TL alacağı düşüldü; faturayı kapatmak için Mahsup Et.", "ikinci basış yazmaz, nedenini söyler");
    await kaydet();
    await kartaDus();
    esit(await o.bakiye(a), 0, "müşterinin borcu 0");

    const b = await o.cari("Alacağı Büyük Müşteri", "customer");
    await o.hareket(b, { kind: "credit", amount: 90000, date: "2026-11-03" });
    const hepsi = await ac(b, "service_sale", 1000);
    await sormaz(`Kalan tutar yok: ${hepsi.toLocaleString("tr-TR", { minimumFractionDigits: 2 })} TL alacağı düşüldü; faturayı kapatmak için Mahsup Et.`, "alacak bütün tutarı karşılarsa yol sorulmaz");
    ok(!(await page.$(tutarKutusu)), "ödeme satırı yok");

    const c = await o.cari("Borçlu Tedarikçi", "supplier");
    await o.hareket(c, { kind: "debt", amount: 500, date: "2026-11-03" });
    const alis = await ac(c, "expense_purchase", 1000);
    await bas("(500,00 TL borcu düşüldü; faturayı kapatmak için Mahsup Et) hangi yolla ödensin?");
    await page.waitForFunction(sel => document.querySelector(sel)?.value, tutarKutusu, { timeout: 8000 });
    esit(sayi(await page.inputValue(tutarKutusu)), alis - 500, "alışta tedarikçinin borcu düşer");
    await shot("16-alis");

    await o.hareket(a, { kind: "credit", amount: 500, date: "2026-11-03" });
    await ac(a, "service_sale", 1000);
    await page.click(`${F} [data-rest="installments"]`);
    await bas("(500,00 TL alacağı düşüldü) hangi yolla tahsil edilsin?");
    await o.kapat();
  });

  await adim("17. Borcunu bugün ödeyip aynı gün mal alan müşteri (S-258-124); alışla Mahsup Et yapılmış fatura Düzenle'de (S-258-132)", async () => {
    const sayi = tutar => Number(tutar.replace("₺", "").replace(/\./g, "").replace(",", "."));
    const tutarKutusu = `${F} [data-pay="cash"][data-i="0"][data-f="amount"]`;
    const nakit = async soru => {
      await page.waitForFunction(sel => !document.querySelector(sel)?.disabled, `${F} [data-act="pay-rest"]`, { timeout: 8000 });
      await page.click(`${F} [data-act="pay-rest"]`);
      await yazi(`${F} [data-pay-choose]`, soru, "soru");
      await page.click(`${F} [data-act="pay-rest-method"][data-method="cash"]`);
      await page.waitForFunction(sel => document.querySelector(sel)?.value, tutarKutusu, { timeout: 8000 });
      return sayi(await page.inputValue(tutarKutusu));
    };
    const a = await o.cari("Bugün Ödeyen", "customer");
    await o.hareket(a, { kind: "debt", amount: 3000, date: "2026-10-25", dueDate: "2026-11-25" });
    await o.hareket(a, { kind: "in", amount: 3000, date: "2026-11-05", method: "cash" });
    await o.kapat();
    await page.evaluate(account => void window.HOF.invoices.open({ account, scenario: "service_sale" }), await must("cari", api.get(`${W}/accounts/${a}`)));
    await page.waitForSelector(`${F} [data-l="0"][data-f="name"]`);
    await kutu(`${F} [data-l="0"][data-f="name"]`, "Montaj");
    await kutu(satir(0, "unitPrice"), "1000");
    await page.waitForFunction(sel => !document.querySelector(sel)?.disabled, `${F} [data-act="pay-rest"]`, { timeout: 8000 });
    const toplam = sayi(await o.metin(`${F} [data-rest-amount]`));
    esit(await nakit("hangi yolla tahsil edilsin?"), toplam, `borcunu kapatan para avans sayılmaz (toplam ${toplam})`);
    ok(!(await page.$(`${F} [data-advance]`)), "avans yazısı yok");
    await shot("17-bugun-odeyen");
    await kaydet();
    await kartaDus();
    esit(await o.bakiye(a), 0, "borcu 0");

    const b = await o.cari("Alıp Satan", "customer");
    const belge = (kind, qty) => must(kind, api.post(`${W}/invoices`, { kind, profile: "KAGIT", ...(kind === "purchase" ? { number: "ALS-132" } : {}), accountId: b, issueDate: "2026-11-05", status: "issued", lines: [{ name: "Mobilya", qty, unit: "Adet", unitPrice: 1000, vatRate: 0 }], payment: { cash: [], cheques: [], endorse: [], rest: "open", dueDate: "2026-12-04" }, force: true }));
    const satis = await belge("sale", 30);
    const alis = await belge("purchase", 4);
    await must("Mahsup Et", api.post(`${W}/invoices/${satis.id}/offsets`, { counterType: "invoice", counterId: alis.id, amount: 4000, date: "2026-11-05" }));
    await faturaKarti(satis.id);
    await page.click(`${F} [data-act="modify"]`);
    await page.waitForSelector(satir(0, "unitPrice"));
    esit(await nakit("hangi yolla tahsil edilsin?"), 26000, "Düzenle'de mahsup edilen 4.000 yeniden istenmez");
    await shot("17-mahsuplu-duzenle");
    await o.kapat();
  });

  // Ekran, formda duran peşini ve vadeyi de sorar: sormasaydı 1. örnekte 200'lük peşin yok sayılır, müşterinin eski borcuna giden 300'ün 200'ü bu faturaya yazılırdı (500); 2. örnekte boşalan yer görülmezdi (200).
  await adim("18. Taksitlere bölünmüş peşinli faturada Kalanın Tamamını: peşin satırı dururken ve silinince (S-258-145); vadesi ileride olan fatura (S-258-92)", async () => {
    const sayi = tutar => Number(tutar.replace("₺", "").replace(/\./g, "").replace(",", "."));
    const hazirla = async (ad, odenen) => {
      const c = await o.cari(ad, "customer");
      const f = await must("peşinli fatura", api.post(`${W}/invoices`, { kind: "sale", profile: "KAGIT", accountId: c, issueDate: "2026-11-05", status: "issued", lines: [{ name: "Mobilya", qty: 1, unit: "Adet", unitPrice: 900, vatRate: 0 }], payment: { cash: [{ amount: 200, method: "cash", lineKey: "p" }], cheques: [], endorse: [], rest: "open", dueDate: "2026-11-05" }, cashForce: true, force: true }));
      await must("taksitler", api.post(`${W}/plans`, { name: "Taksit", registeredOn: "2026-11-05", total: "700", accountId: c, coversBalance: true, mode: "auto", count: "3", firstDue: "2026-12-01" }));
      if (odenen === 300) await o.hareket(c, { kind: "debt", amount: 300, date: "2026-10-25", dueDate: "2026-11-20" });
      await o.hareket(c, { kind: "in", amount: odenen, date: "2026-11-05", method: "cash" });
      await faturaKarti(f.id);
      await page.click(`${F} [data-act="modify"]`);
      await page.waitForSelector(satir(0, "unitPrice"));
      await page.waitForFunction(sel => !document.querySelector(sel)?.disabled, `${F} [data-act="pay-rest"]`, { timeout: 8000 });
      return c;
    };
    const nakit = async (sira, soru) => {
      await page.click(`${F} [data-act="pay-rest"]`);
      await yazi(`${F} [data-pay-choose]`, soru, "soru");
      await page.click(`${F} [data-act="pay-rest-method"][data-method="cash"]`);
      const yer = `${F} [data-pay="cash"][data-i="${sira}"][data-f="amount"]`;
      await page.waitForFunction(sel => document.querySelector(sel)?.value, yer, { timeout: 8000 });
      return sayi(await page.inputValue(yer));
    };
    await hazirla("Peşinli Taksitli", 300);
    esit(await nakit(1, "Kalan ₺700,00 hangi yolla tahsil edilsin?"), 700, "300'ü eski borcunu kapattı: 200 peşinin yanına 700 yazılır");
    await shot("18-pesinli-taksitli");
    await o.kapat();

    const b = await hazirla("Peşini Silinen", 800);
    await sormaz("Kalan tutar yok: 700,00 TL avans düşüldü.", "200 peşin, 800 ödeme: istenecek para yok");
    await page.click(`${F} [data-act="pay-remove"][data-pay="cash"][data-i="0"]`);
    await page.waitForSelector(`${F} [data-pay="cash"][data-i="0"]`, { state: "detached" });
    esit(await nakit(0, "Kalan ₺100,00 (800,00 TL avans düşüldü) hangi yolla tahsil edilsin?"), 100, "peşin satırı silinince yalnız 100 istenir");
    await shot("18-pesin-silinince");
    await kaydet();
    await kartaDus();
    esit(await o.bakiye(b), 0, "borcu 0");

    // Taksitsiz fatura, vadesi eski borçtan sonra: vade sorulmasaydı 300 bu faturaya yazılırdı (600).
    const c = await o.cari("İleri Vadeli", "customer");
    const f = await must("ileri vadeli fatura", api.post(`${W}/invoices`, { kind: "sale", profile: "KAGIT", accountId: c, issueDate: "2026-11-05", status: "issued", lines: [{ name: "Mobilya", qty: 1, unit: "Adet", unitPrice: 900, vatRate: 0 }], payment: { cash: [], cheques: [], endorse: [], rest: "open", dueDate: "2026-12-25" }, force: true }));
    await o.hareket(c, { kind: "debt", amount: 300, date: "2026-10-25", dueDate: "2026-11-20" });
    await o.hareket(c, { kind: "in", amount: 300, date: "2026-11-05", method: "cash" });
    await faturaKarti(f.id);
    await page.click(`${F} [data-act="modify"]`);
    await page.waitForSelector(satir(0, "unitPrice"));
    await page.waitForFunction(sel => !document.querySelector(sel)?.disabled, `${F} [data-act="pay-rest"]`, { timeout: 8000 });
    esit(await nakit(0, "Kalan ₺900,00 hangi yolla tahsil edilsin?"), 900, "300'ü eski borcunu kapattı: ileri vadeli faturada 900 yazılır");
    await o.kapat();
  });

  const denge = await must("Mutabakat Testi", api.get(`${W}/ledger/integrity`));
  esit(denge.ok, true, "Mutabakat Testi");
  esit(o.hatalar, [], "sayfa hatası yok");
} finally {
  await o.bitir();
}
