import { basla, T, F, UST, W, MODAL, satir, duz } from "./ortak.mjs";
const YENI = process.env.AGAC.endsWith("/teklif");
const x = await basla("j"); const { o, api, store, post } = x;
try {
for (const [n,c,p] of [["Makas","MKS",50],["Masa","8690001",10000]]) await post("/stock", { name:n, code:c, unit:"Adet", unitPrice: 1, salePrice:p, vatRate:20, openingQty:10 });
const page = await o.giris(); await page.setViewportSize({ width: 1366, height: 768 });
const hed = [["fatura", F, () => page.evaluate(() => void window.HOF.invoices.open({ scenario: "goods_sale" }))]]; if (YENI) hed.unshift(["teklif", T, () => page.evaluate(() => void window.HOF.offers.open({ kind: "offer", create: true }))]);
let gec = 0; await page.route(u => /\/items$/.test(u.pathname), async r => { if (gec) await new Promise(s=>setTimeout(s,gec)); await r.continue(); });
const tus = async (m, ara) => { for (const c of m) { await page.keyboard.press(c); await page.waitForTimeout(ara); } };
for (const [ad, K, ac] of hed) {
  for (const ara of [60, 90, 120, 150, 180]) { gec = 0; await o.kapat(); await ac(); await page.waitForSelector(`${K} ${satir(0,"name")}`); await page.waitForTimeout(400); await page.click(`${K} ${satir(0,"name")}`); await tus("Ma", ara); await page.waitForTimeout(600); await tus("sa", ara); const t0 = Date.now(); await page.keyboard.press("Enter"); await page.waitForTimeout(700); console.log(ad, "tuş arası", ara, "→", await page.inputValue(`${K} ${satir(0,"name")}`), await page.inputValue(`${K} ${satir(0,"unitPrice")}`)); }
  for (const g of [700, 1000]) { gec = g; await o.kapat(); await ac(); await page.waitForSelector(`${K} ${satir(0,"code")}`); await page.waitForTimeout(400); await page.click(`${K} ${satir(0,"code")}`); await page.keyboard.type("8690001"); await page.keyboard.press("Enter"); await page.waitForTimeout(500); await page.click(`${K} ${satir(0,"qty")}`); await page.keyboard.press("Control+A"); await tus("125", 130); await page.waitForTimeout(1500); console.log(ad, "ağ", g, "ms, 0,5 sn sonra miktar 125 →", await page.inputValue(`${K} ${satir(0,"qty")}`)); }
}
} catch (e) { console.log("DÜŞTÜ", e.stack?.slice(0,900)); await o.shot("j-hata"); }
await x.bitir();
