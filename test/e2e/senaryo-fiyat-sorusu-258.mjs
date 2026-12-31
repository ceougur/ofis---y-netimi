// 2.5.8 ET-64 EKRANDAN — eski sürümden kalan yanlış Alış Fiyatı sorusu (S-258-14 = A).
//   1. Yönetici girince pencere gelir: üç kolon, iki fiyat, seçmeden Seçilenleri Düzelt kapalı ve nedeni yazılı; × ile kapatılınca sonraki girişte yine gelir.
//   2. Seçilen ürün düzelir, seçilmeyenin fiyatı kalır; sayfa yeniden açılınca pencere gelmez.
//   3. Yönetici olmayana gelmez.
//   4. Pencere 1366 x 768 ve 390 x 844'te taşmaz; düğmeler görünür.
// Eski sürümün bıraktığı kart: alış iptalinden sonra fiyat veri tabanında geri yazılır (2.5.6 iptalde karta dokunmuyordu). Gerçek 2.5.6 verisiyle: test/yanlis-fiyat-sorusu-258.test.mjs.
// Çalıştırma: npm run test:senaryo-fiyat-sorusu-258
import { createUser } from "../helpers.mjs";
import { MODAL, W, ortam } from "./gider-255-ortak.mjs";

const o = await ortam("senaryo-fiyat-sorusu-258");
const { api, must, ok, esit, adim, shot } = o;
const PENCERE = `${MODAL} [data-price-table]`;
const toptanci = await o.cari("Işıl Toptan", "supplier");
const urunler = {};
for (const ad of ["Halı", "Kilim"]) {
  const { id } = await must("ürün", api.post(`${W}/stock`, { name: ad, unit: "Adet", unitPrice: "100", openingQty: "20" }));
  o.clock.advance(60_000); // fiyat geçmişi kartın değiştiği andan okunur: durağan saatte üç adım aynı ana düşerdi
  const alis = await must("alış", api.post(`${W}/invoices`, { kind: "purchase", accountId: toptanci, number: `A-${ad}`, issueDate: "2026-11-02", lines: [{ itemId: id, name: ad, unit: "Adet", qty: 1, unitPrice: 1000, vatRate: 0 }], payment: { rest: "open" }, force: true, similarOk: true }));
  o.clock.advance(60_000);
  await must("iptal", api.post(`${W}/invoices/${alis.id}/cancel`, { reason: "Yanlış fiyat", force: true, stockForce: true, cashForce: true }));
  o.clock.advance(60_000);
  o.store.run("UPDATE stock_items SET unit_price = 1000, updated_at = ? WHERE id = ?", o.clock().toISOString(), id);
  urunler[ad] = id;
}
const fiyat = async ad => (await must("kart", api.get(`${W}/stock/${urunler[ad]}`))).unitPrice;
const yenile = async () => {
  await o.page.goto(`${o.server.base}/`, { waitUntil: "load" });
  await o.page.waitForFunction(() => Boolean(window.HOF?.priceReview && window.HOF?.user), null, { timeout: 30000 });
};
const gelmedi = async page => {
  await page.waitForTimeout(6000);
  return (await page.$(PENCERE)) === null;
};

try {
  await o.giris();
  await adim("1. Pencere gelir; kapatılınca sonraki girişte yine gelir", async () => {
    await o.page.waitForSelector(PENCERE, { timeout: 20000 });
    esit(await o.page.$$eval(`${PENCERE} thead th`, nodes => nodes.map(node => node.textContent.trim()).filter(Boolean)), ["Ürün", "Karttaki Alış Fiyatı", "Doğru Görünen Alış Fiyatı"], "kolonlar");
    esit(await o.page.$$eval(`${PENCERE} tbody tr`, rows => rows.map(row => [...row.cells].slice(1).map(cell => cell.innerText.trim()))), [["Halı", "₺1.000,00", "₺100,00"], ["Kilim", "₺1.000,00", "₺100,00"]], "satırlar");
    esit([await o.page.isDisabled(`${MODAL} [data-price-fix]`), await o.metin(`${MODAL} [data-price-why]`)], [true, "Düzeltmek için ürün seçin."], "seçmeden kapalı ve nedeni yazılı");
    for (const [width, height] of [[1366, 768], [390, 844]]) {
      await o.page.setViewportSize({ width, height });
      await o.page.waitForTimeout(300);
      const olcu = await o.page.evaluate(secici => {
        const pencere = document.querySelector(`${secici} .hof-modal`);
        const dugmeler = [...pencere.querySelectorAll(".hof-actions button")].map(node => node.getBoundingClientRect());
        return { tasan: pencere.scrollWidth - pencere.clientWidth, dugmeler: dugmeler.map(kutu => Math.round(kutu.height)), sag: Math.max(...dugmeler.map(kutu => kutu.right)) <= innerWidth };
      }, MODAL);
      ok(olcu.tasan <= 0 && olcu.sag && olcu.dugmeler.length === 2 && olcu.dugmeler[0] === olcu.dugmeler[1], `${width} x ${height}: ${JSON.stringify(olcu)}`);
      await shot(`1-pencere-${width}x${height}`);
    }
    await o.page.setViewportSize({ width: 1366, height: 900 });
    await o.page.click(`${MODAL} .hof-modal-close`);
    esit([await fiyat("Halı"), await fiyat("Kilim")], [1000, 1000], "kapatınca fiyat değişmez");
    await yenile();
    await o.page.waitForSelector(PENCERE, { timeout: 20000 });
  });
  await adim("2. Seçilen düzelir, seçilmeyen kalır, yeniden sorulmaz", async () => {
    await o.page.check(`${PENCERE} [data-price-pick="${urunler["Halı"]}"]`);
    esit([await o.page.isDisabled(`${MODAL} [data-price-fix]`), await o.metin(`${MODAL} [data-price-why]`)], [false, "1 ürün düzeltilecek."], "seçince açılır");
    await o.page.click(`${MODAL} [data-price-fix]`);
    await o.page.waitForFunction(() => [...document.querySelectorAll(".hof-toast")].some(node => /1 ürünün Alış Fiyatı düzeltildi\. 1 ürünün fiyatı olduğu gibi kaldı\./.test(node.innerText)), null, { timeout: 15000 });
    await shot("2-duzeltildi");
    esit([await fiyat("Halı"), await fiyat("Kilim")], [100, 1000], "kartlar");
    await yenile();
    ok(await gelmedi(o.page), "yeniden sorulmaz");
  });
  await adim("3. Yönetici olmayana gelmez", async () => {
    o.store.run("DELETE FROM settings WHERE key = 'stock.priceKept'");
    await createUser(o.server, api.client, { username: "depocu", role: "personel" });
    const context = await o.browser.newContext({ viewport: { width: 1366, height: 900 }, locale: "tr-TR" });
    const page = await context.newPage();
    await page.goto(`${o.server.base}/`);
    await page.fill("#hof-auth input[name=username]", "depocu");
    await page.fill("#hof-auth input[name=password]", "Personel-2026!");
    await Promise.all([page.waitForEvent("load"), page.click('#hof-auth button[type="submit"]')]);
    await page.waitForFunction(() => Boolean(window.HOF?.user), null, { timeout: 60000 });
    ok(await gelmedi(page), "depocuya pencere gelmez");
    await context.close();
    await yenile();
    await o.page.waitForSelector(PENCERE, { timeout: 20000 });
    ok(true, "aynı anda yöneticiye gelir (sınama boş geçmedi)");
  });
} catch (error) {
  ok(false, `beklenmeyen hata: ${error.stack || error.message}`);
} finally {
  await o.bitir();
}
