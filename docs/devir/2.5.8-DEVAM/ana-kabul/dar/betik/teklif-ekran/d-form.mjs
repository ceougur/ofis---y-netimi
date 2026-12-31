import { basla, T, F, UST, W, MODAL, satir, duz } from "./ortak.mjs";
const x = await basla("d"); const { o, api, store, post } = x;
const say = (t, k="1=1") => store.get(`SELECT COUNT(*) n FROM ${t} WHERE ${k}`).n;
try {
await post("/stock", { name:"Masa", code:"8690001", unit:"Adet", unitPrice: 1, salePrice:10000, vatRate:20, openingQty:10 });
const ayse = await o.cari("Ayşe Demir", "customer", { phone: "0532 123 45 67", postalCode:"35000", country:"Türkiye", city:"İzmir", address:"Uzun Sok. 5" });
const page = await o.giris(); await page.setViewportSize({ width: 1366, height: 768 });
const yeni = async () => { await o.kapat(); await page.evaluate(() => void window.HOF.offers.open({ kind: "offer", create: true })); await page.waitForSelector(`${T} ${satir(0,"name")}`); await page.waitForTimeout(300); };
const ara = async (q, etiket) => { await page.keyboard.press("Control+K"); await page.waitForTimeout(150); await o.yaz(q); await page.waitForTimeout(900);
  const b = await page.$$eval("#hof-search-panel .hof-search-item", (n, e) => { const i = n.findIndex(v => v.querySelector(".hof-search-label").textContent.trim() === e); return [i, n.map(v => v.innerText.replace(/\s+/g," "))]; }, etiket); if (b[0] < 0) return console.log("bulunamadı", b[1]); await o.shot(`d1-panel-${etiket}`); for (let i=0;i<b[0];i++) await page.keyboard.press("ArrowDown"); await page.keyboard.press("Enter"); await page.waitForTimeout(1000); };
for (const [q, e] of [["Yeni Tek","Yeni Teklif"],["Sipariş","Siparişler"],["Teklif","Teklif"]]) {
  await yeni(); await page.click(`${T} [data-p="name"]`); await o.yaz("Uzun Form Ltd"); await page.click(`${T} ${satir(0,"name")}`); await o.yaz("Dolap"); 
  await ara(q, e); await o.shot(`d1-${e}`);
  console.log(`1) dolu teklif formu, Ctrl+K › ${e} → soru:`, Boolean(await page.$(`${UST} [data-answer]`)), "| formdaki ad:", await page.$(`${T} [data-p="name"]`) ? await page.inputValue(`${T} [data-p="name"]`) : "form yok");
}
// fatura karşılaştırması
await o.kapat(); await page.evaluate(() => void window.HOF.invoices.open({ scenario: "goods_sale" })); await page.waitForSelector(`${F} ${satir(0,"name")}`); await page.waitForTimeout(400);
await page.click(`${F} ${satir(0,"name")}`); await o.yaz("Dolap"); await ara("Yeni Sat", "Yeni Satış Faturası");
console.log("   fatura formu, Ctrl+K › Yeni Satış Faturası → soru:", Boolean(await page.$(`${UST} [data-answer]`)), "| satır adı:", await page.$(`${F} ${satir(0,"name")}`) ? await page.inputValue(`${F} ${satir(0,"name")}`) : "form yok");
// 2) geçersiz / yarım tarih
await yeni(); await page.click(`${T} [data-p="name"]`); await o.yaz("Tarih Ltd"); await page.click(`${T} ${satir(0,"name")}`); await o.yaz("Dolap"); await page.click(`${T} ${satir(0,"unitPrice")}`); await o.yaz("100");
const tarih = async (f, m) => { await page.focus(`${T} [data-f="${f}"]`); await page.keyboard.press("Control+A"); await o.yaz(m); await page.keyboard.press("Tab"); await page.keyboard.press("Tab"); await page.keyboard.press("Tab"); };
await tarih("validUntil", "11312026"); await o.shot("d2");
console.log("2) Geçerlilik 31.11.2026 yazıldı; kutu değeri:", await page.$eval(`${T} [data-f="validUntil"]`, n => [n.value, n.validity.badInput]));
await page.click(`${T} [data-act="save"]`); await page.waitForTimeout(1200);
console.log("   kayıt:", await o.metin(`${T} [data-form-error]`), JSON.stringify(store.get("SELECT issue_date, valid_until FROM trade_docs ORDER BY rowid DESC LIMIT 1")||null), await page.$(`${T} .hof-chq-facts`)? await o.metin(`${T} .hof-chq-facts`):""); await o.shot("d2-kart");
// 3) carisi silinen, süresi dolmuş teklif dokunmadan kaydedilir
const t = await post("/offers", { kind:"offer", accountId: ayse, issueDate:"2026-09-01", validUntil:"2026-09-15", lines:[{name:"Dolap", qty:3, unitPrice:100, vatRate:20}] });
const s = await api.del(`${W}/accounts/${ayse}`); console.log("3) cari sil", s.status, JSON.stringify(s.data).slice(0,120));
const oku = () => store.get("SELECT account_id, party_json FROM trade_docs WHERE id=?", t.id); console.log("   önce", JSON.stringify(oku()));
await o.kapat(); await page.evaluate(id => void window.HOF.offers.open({ id }), t.id); await page.click(`${T} [data-act="edit"]`); await page.waitForTimeout(600); await o.shot("d3");
await page.click(`${T} [data-act="save"]`); await page.waitForTimeout(1200); console.log("   sonra", JSON.stringify(oku()), await o.metin(`${T} [data-form-error]`));
// 4) Kaydedilmemiş soru: Vazgeç, Esc, ×, Geri
await yeni(); await page.click(`${T} [data-p="name"]`); await o.yaz("Soru Ltd");
for (const [ad, is] of [["Vazgeç", () => page.click(`${T} .hof-actions [data-act="cancel-form"]`)], ["Esc", () => page.keyboard.press("Escape")], ["×", () => page.click(`${T} .hof-modal-close`)], ["Geri", () => page.goBack().catch(()=>0)]]) { await is(); await page.waitForTimeout(500); const soru = await page.$(`${UST} [data-answer="no"]`); console.log("4)", ad, "→ soru", Boolean(soru)); if (soru) await soru.click(); await page.waitForTimeout(300); }
console.log("   form duruyor:", await page.inputValue(`${T} [data-p="name"]`));
} catch (e) { console.log("DÜŞTÜ", e.stack?.slice(0,900)); await o.shot("d-hata"); }
await x.bitir();
