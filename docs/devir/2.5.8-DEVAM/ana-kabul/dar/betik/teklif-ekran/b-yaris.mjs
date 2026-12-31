import { basla, T, F, UST, W, MODAL, satir, duz } from "./ortak.mjs";
const x = await basla("b"); const { o, api, store, post } = x;
const YENI = process.env.AGAC.endsWith("/teklif");
try {
for (const [n,c,p] of [["Makas","MKS",50],["Masa Örtüsü","ORT",200],["Masa","8690001",10000],["Sandalye","8690002",1000]]) await post("/stock", { name:n, code:c, unit:"Adet", unitPrice: 1, salePrice:p, vatRate:20, openingQty:10 });
const ayse = await o.cari("Ayşe Demir", "customer", { phone: "0532 123 45 67" });
const page = await o.giris(); await page.setViewportSize({ width: 1366, height: 768 });
const hedefler = [["fatura", F, () => page.evaluate(() => void window.HOF.invoices.open({ scenario: "goods_sale" }))]];
if (YENI) hedefler.unshift(["teklif", T, () => page.evaluate(() => void window.HOF.offers.open({ kind: "offer", create: true }))]);
const oku = (K, i) => page.evaluate(([k, i]) => { const v = f => document.querySelector(`${k} [data-l="${i}"][data-f="${f}"]`)?.value; const row = document.querySelector(`${k} [data-l="${i}"][data-f="name"]`)?.closest("tr,[data-line]"); return { ad: v("name"), kod: v("code"), fiyat: v("unitPrice"), miktar: v("qty"), not: (row?.querySelector("small[data-line-note],[data-stock-note]")?.textContent || "").trim() }; }, [K, i]);
for (const [ad, K, ac] of hedefler) {
  let gecikme = 0;
  await page.unroute("**/items?q=*").catch(()=>0);
  await page.route("**/items?q=*", async r => { if (gecikme) await new Promise(s => setTimeout(s, gecikme)); await r.continue().catch(()=>0); });
  // 1) eski listede Enter
  await o.kapat(); await ac(); await page.waitForSelector(`${K} ${satir(0,"name")}`); await page.waitForTimeout(500);
  await page.click(`${K} ${satir(0,"name")}`);
  await o.yaz("Ma"); await page.waitForSelector(`${K} li[data-item]`); await page.waitForTimeout(300);
  console.log(ad, "liste:", await page.$$eval(`${K} li[data-item] b`, n => n.map(v => v.textContent)));
  await o.yaz("sa"); await page.keyboard.press("Enter"); await page.waitForTimeout(900);
  console.log(ad, "1) 'Masa'+Enter (hızlı) →", JSON.stringify(await oku(K, 0)));
  // 2) yavaş ağ: ilk ürün yanıtı ikinci satır yazıldıktan sonra gelir
  await o.kapat(); await ac(); await page.waitForSelector(`${K} ${satir(0,"name")}`); await page.waitForTimeout(500);
  gecikme = 1500;
  await page.click(`${K} ${satir(0,"name")}`); await o.yaz("Makas"); await page.keyboard.press("Tab");
  await page.click(`${K} ${satir(0,"unitPrice")}`); await page.keyboard.press("Enter");
  await page.waitForSelector(`${K} ${satir(1,"name")}`); await o.yaz("Sandalye");
  await page.waitForTimeout(1900); // ilk yanıt geldi, satırlar yeniden çizildi
  await page.keyboard.press("Tab"); await o.yaz("3"); await page.waitForTimeout(3800);
  console.log(ad, "2) yavaş ağ satır1 →", JSON.stringify(await oku(K, 0)), "satır2 →", JSON.stringify(await oku(K, 1)));
  await o.shot(`b2-${ad}`);
  // 3) barkod ad kutusuna okutulur
  gecikme = 0;
  await o.kapat(); await ac(); await page.waitForSelector(`${K} ${satir(0,"name")}`); await page.waitForTimeout(500);
  await page.click(`${K} ${satir(0,"name")}`); await page.keyboard.type("8690001"); await page.keyboard.press("Enter"); await page.waitForTimeout(900);
  console.log(ad, "3) ad kutusuna barkod+Enter →", JSON.stringify(await oku(K, 0)));
  await page.click(`${K} ${satir(0,"unitPrice")}`); await page.waitForTimeout(900);
  console.log(ad, "   kutudan çıkınca →", JSON.stringify(await oku(K, 0)));
  // 4) barkod hızlı, ağ yavaş: Enter'dan sonra hemen miktar yazılır
  gecikme = 1200;
  await o.kapat(); await ac(); await page.waitForSelector(`${K} ${satir(0,"code")}`); await page.waitForTimeout(500);
  await page.click(`${K} ${satir(0,"code")}`); await page.keyboard.type("8690001"); await page.keyboard.press("Enter");
  await page.click(`${K} ${satir(0,"qty")}`); await page.keyboard.press("Control+A"); await o.yaz("12"); await page.waitForTimeout(1500);
  await o.yaz("5"); await page.waitForTimeout(400);
  console.log(ad, "4) barkod+Enter, beklerken miktar 125 →", JSON.stringify(await oku(K, 0)));
  gecikme = 0;
}
} catch (e) { console.log("DÜŞTÜ", e.stack?.slice(0,900)); await o.shot("b-hata"); }
await x.bitir();
