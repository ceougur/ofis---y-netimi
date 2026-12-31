import { basla, T, F, UST, W, MODAL, satir, duz } from "./ortak.mjs";
const x = await basla("g"); const { o, api, store, post } = x;
try {
const masa = await post("/stock", { name:"Yemek Masası", code:"8690001000123", unit:"Adet", unitPrice: 1, salePrice:10000, vatRate:10, openingQty:10 });
const page = await o.giris();
const olc = K => page.evaluate(([k]) => { const s = document.querySelector(`${k} [data-l="0"][data-f="vatRate"]`); const c = getComputedStyle(s); const g = document.createElement("canvas").getContext("2d"); g.font = c.font; const metin = s.selectedOptions[0].textContent; const box = s.closest(".hof-rep-table"); return { metin, yaziGenisligi: Math.round(g.measureText(metin).width), icAlan: Math.round(s.clientWidth - parseFloat(c.paddingLeft) - parseFloat(c.paddingRight)), kutu: s.offsetWidth, dolgu: c.padding, tabloKayma: box ? box.scrollWidth - box.clientWidth : null }; }, [K]);
for (const w of [1366, 1280, 1152, 1100, 1024, 900, 800]) {
  await page.setViewportSize({ width: w, height: 768 });
  for (const [ad, K, ac] of [["teklif", T, () => page.evaluate(() => void window.HOF.offers.open({ kind: "offer", create: true }))], ["fatura", F, () => page.evaluate(() => void window.HOF.invoices.open({ scenario: "goods_sale" }))]]) {
    await o.kapat(); await ac(); await page.waitForSelector(`${K} ${satir(0,"code")}`); await page.waitForTimeout(400);
    await page.click(`${K} ${satir(0,"code")}`); await page.keyboard.type("8690001000123"); await page.keyboard.press("Enter"); await page.waitForTimeout(700);
    console.log(w, ad, JSON.stringify(await olc(K)));
    if (w === 1024) { const h = await page.$(`${K} ${satir(0,"vatRate")}`); const b = await h.boundingBox(); await page.screenshot({ path: `${process.env.EKRAN_DIR}/g-${ad}-${w}.png`, clip: { x: Math.max(0,b.x-420), y: b.y-40, width: 640, height: 110 } }); }
  }
}
} catch (e) { console.log("DÜŞTÜ", e.stack?.slice(0,900)); await o.shot("g-hata"); }
await x.bitir();
