import { basla, T, F, UST, W, MODAL, KART, satir, duz, banka, helpers } from "./ortak.mjs";
const x = await basla("h"); const { o, api, store, post } = x;
const son = () => store.get("SELECT id, number, account_id, party_json, valid_until FROM trade_docs ORDER BY rowid DESC LIMIT 1");
try {
const masa = await post("/stock", { name:"Masa", code:"8690001", unit:"Adet", unitPrice: 1, salePrice:10000, vatRate:10, openingQty:10 });
const ayse = await o.cari("Ayşe Demir", "customer", { phone: "0532 123 45 67", postalCode:"35000", country:"Türkiye", city:"İzmir", address:"Uzun Sok. 5" });
const page = await o.giris(); await page.setViewportSize({ width: 1366, height: 768 });
const kart = async id => { await o.kapat(); await page.evaluate(id => void window.HOF.offers.open({ id }), id); await page.waitForSelector(`${T} .hof-offer-doc-lines`); await page.waitForTimeout(200); };
// 1) carisi silinmiş, reddi geri alınmış teklif
{ const t = await post("/offers", { kind:"offer", accountId: ayse, party:{contact:"Muhasebe"}, lines:[{name:"Dolap", qty:3, unitPrice:100, vatRate:20}] });
  const r = await post(`/offers/${t.id}/reject`, { updatedAt:t.updatedAt }); console.log("cari sil", (await api.del(`${W}/accounts/${ayse}`)).status); await post(`/offers/${t.id}/reopen`, { updatedAt:r.updatedAt });
  const oku = () => JSON.stringify(store.get("SELECT account_id, party_json FROM trade_docs WHERE id=?", t.id)); console.log("1 önce ", oku());
  await kart(t.id); await page.click(`${T} [data-act="edit"]`); await page.waitForTimeout(500); await page.click(`${T} [data-act="save"]`); await page.waitForTimeout(1000); console.log("1 sonra", oku(), await o.metin(`${T} [data-form-error]`)); }
// 2) ekran = PDF = Excel (dahil, iskonto, karışık KDV, USD)
for (const [cur, dahil] of [["USD", true], ["TRY", true], ["EUR", false]]) {
  const t = await post("/offers", { kind:"offer", party:{name:"Çıktı Ltd"}, currency:cur, rate: cur==="TRY"?"":"43,15", pricesIncludeVat:dahil, discountRate:"7,5", lines:[{name:"A", qty:"3", unitPrice:"33,33", vatRate:20, discountRate:"12,5"},{name:"B", qty:"1,333", unitPrice:"99,9999", vatRate:10},{name:"C", qty:7, unitPrice:"0,07", vatRate:1},{name:"D", qty:1, unitPrice:"15,15", vatRate:0}] });
  await kart(t.id); const ekran = await page.$$eval(`${T} .hof-inv-totals div`, n => n.map(v => [v.children[0].textContent, v.children[1].textContent]));
  const satirT = await page.$$eval(`${T} .hof-offer-doc-lines tbody tr`, n => n.map(v => v.lastElementChild.textContent));
  const cek = async sel => Buffer.from(await page.evaluate(async u => [...new Uint8Array(await (await fetch(u)).arrayBuffer())], await page.getAttribute(`${T} ${sel}`, "href")));
  const pdf = duz(banka.pdfText(await cek("a[data-pdf]"))); const xl = banka.xlsxSheets(await cek(`.hof-chq-actions a[data-out="xlsx"]`));
  const say = m => m.replace(/[^\d,.-]/g,"").replace("-","");
  console.log("2", cur, dahil?"dahil":"hariç", JSON.stringify(ekran), "satır", satirT.join(" / ")); console.log("   PDF'te eksik:", ekran.concat(satirT.map(s=>["satır",s])).filter(([,v]) => !pdf.includes(say(v))).map(v=>v.join(":")).join(" ; ") || "yok");
  const hucre = Object.values(xl).flat(2); const n = m => Number(say(m).replace(/\./g,"").replace(",",".")); console.log("   Excel'de eksik:", ekran.concat(satirT.map(s=>["satır",s])).filter(([,v]) => !hucre.some(h => Math.abs(Math.abs(Number(h))-n(v))<1e-9 || String(h).includes(say(v)))).map(v=>v.join(":")).join(" ; ") || "yok"); }
// 3) iki kez barkod, 1.500 miktar, form = kayıt
await o.kapat(); await page.evaluate(() => void window.HOF.offers.open({ kind:"offer", create:true })); await page.waitForSelector(`${T} [data-p="name"]`); await page.waitForTimeout(300); await o.yaz("Barkod Ltd");
await page.click(`${T} ${satir(0,"code")}`); await page.keyboard.type("8690001"); await page.keyboard.press("Enter"); await page.waitForFunction(() => document.activeElement?.dataset?.f === "qty"); await page.keyboard.press("Control+A"); await o.yaz("1.500");
await page.click(`${T} [data-act="add-line"]`); await page.click(`${T} ${satir(1,"code")}`); await page.keyboard.type("8690001"); await page.keyboard.press("Tab"); await page.waitForTimeout(700); await page.keyboard.press("Control+A"); await o.yaz("2,5");
await page.waitForTimeout(700); const ft = await o.metin(`${T} .hof-inv-totals .is-total dd`); await page.click(`${T} [data-act="save"]`); await page.waitForSelector(`${T} .hof-offer-doc-lines`);
console.log("3 form", ft, "kart", await o.metin(`${T} .hof-chq-amount strong`), "satırlar", JSON.stringify(store.all("SELECT name, qty, item_id <> '' AS stok FROM trade_doc_lines WHERE doc_id=?", son().id)));
// 4) KDV dahil açılıp kapanır, para birimi değişip geri gelir: elle fiyat ve otomatik fiyat
await o.kapat(); await page.evaluate(() => void window.HOF.offers.open({ kind:"offer", create:true })); await page.waitForSelector(`${T} [data-p="name"]`); await page.waitForTimeout(300); await o.yaz("Kdv Ltd");
await page.click(`${T} ${satir(0,"code")}`); await page.keyboard.type("8690001"); await page.keyboard.press("Enter"); await page.waitForTimeout(600);
const fiyat = async () => [await page.inputValue(`${T} ${satir(0,"unitPrice")}`), await o.metin(`${T} .hof-inv-totals .is-total dd`)]; const adim = [];
adim.push(["ilk", await fiyat()]); await page.click(`${T} [data-f="pricesIncludeVat"]`); await page.waitForTimeout(600); adim.push(["dahil", await fiyat()]);
await page.selectOption(`${T} ${satir(0,"vatRate")}`, "20"); await page.waitForTimeout(600); adim.push(["KDV 20", await fiyat()]);
await page.selectOption(`${T} [data-f="currency"]`, "USD"); await page.waitForTimeout(600); adim.push(["USD", await fiyat()]); await page.selectOption(`${T} [data-f="currency"]`, "TRY"); await page.waitForTimeout(600); adim.push(["TRY", await fiyat()]);
await page.click(`${T} [data-f="pricesIncludeVat"]`); await page.waitForTimeout(600); adim.push(["hariç", await fiyat()]); console.log("4", JSON.stringify(adim));
// 5) yan menü
await o.kapat(); for (const [w,h] of [[1366,768],[1024,768],[1536,864],[1920,1080],[1280,600],[911,512]]) { await page.setViewportSize({ width:w, height:h }); await page.waitForTimeout(400); console.log("5 menü", w, h, JSON.stringify(await page.evaluate(() => { const n = [...document.querySelectorAll("#hof-sidecard .hof-side-item, #hof-sidecard > #hof-side-settings")].filter(v => v.getClientRects().length); const r = n.map(v => v.getBoundingClientRect()); const ort = n.filter((v,i) => i && r[i].top < r[i-1].bottom - 0.6 && r[i].left === r[i-1].left).length; return { kalem: n.length, son: Math.round(Math.max(...r.map(v=>v.bottom))), ekran: innerHeight, ustUste: ort, simge: n[0]?.querySelector(".hof-side-icon")?.offsetWidth, kesik: n.filter(v => { const t = v.querySelector(".hof-side-text"); return t && t.scrollWidth > t.clientWidth + 1; }).map(v => v.textContent.trim()) }; }))); await o.shot(`h-menu-${w}x${h}`); }
} catch (e) { console.log("DÜŞTÜ", e.stack?.slice(0,900)); await o.shot("h-hata"); }
await x.bitir();
