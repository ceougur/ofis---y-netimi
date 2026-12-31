import { basla, T, F, UST, W, MODAL, satir, duz } from "./ortak.mjs";
const x = await basla("c"); const { o, api, store, post } = x;
const say = (t, k="1=1") => store.get(`SELECT COUNT(*) n FROM ${t} WHERE ${k}`).n;
const KOK = u => u.pathname.endsWith("/api/workspace/offers");
try {
await post("/stock", { name:"Masa", code:"8690001", unit:"Adet", unitPrice: 1, salePrice:10000, vatRate:20, openingQty:10 });
const ayse = await o.cari("Ayşe Demir", "customer", { phone: "0532 123 45 67" });
const page = await o.giris(); await page.setViewportSize({ width: 1366, height: 768 });
const yeni = async (kind="offer") => { await o.kapat(); await page.evaluate(k => void window.HOF.offers.open({ kind: k, create: true }), kind); await page.waitForSelector(`${T} ${satir(0,"name")}`); await page.waitForTimeout(300); };
const doldur = async ad => { await page.click(`${T} [data-p="name"]`); await o.yaz(ad); await page.click(`${T} ${satir(0,"name")}`); await o.yaz("Masa"); await page.keyboard.press("Tab"); await page.waitForTimeout(500); };
// 1) yavaş ağda çift tıklama
await yeni(); await doldur("Çift Tık A.Ş.");
await page.route(KOK, async r => { if (r.request().method()==="POST") await new Promise(s=>setTimeout(s,1200)); await r.continue(); });
page.on("request", r => r.method()!=="GET" && console.log("   →", r.method(), r.url().replace(/.*workspace/,""), r.serviceWorker?.()?"sw":""));await page.dblclick(`${T} [data-act="save"]`); await page.waitForTimeout(300); await page.click(`${T} [data-act="save"]`, { force:true, timeout:500 }).catch(()=>0);
await page.waitForSelector(`${T} .hof-offer-doc-lines`);
console.log("1) çift tık: belge", say("trade_docs"));
await page.unroute(KOK);
// 2) yanıt kaybolur, kullanıcı bir şey değiştirmeden yeniden Kaydet
let dusur = true;
await page.route(KOK, async r => { if (r.request().method()==="POST" && dusur) { await r.fetch(); return r.abort("failed"); } await r.continue(); });
await yeni(); await doldur("Kopan Ağ Ltd");
await page.click(`${T} [data-act="save"]`); await page.waitForTimeout(1500);
dusur=false; console.log("başlık", await o.metin(`${T} .hof-plan-title`), "bildirim", await page.$$eval(".hof-toast", n=>n.map(v=>v.innerText).join("|"))); await o.shot("c2"); console.log("2) kopunca:", await o.metin(`${T} [data-form-error]`), "| belge", say("trade_docs"));
await page.click(`${T} [data-act="save"]`); await page.waitForTimeout(1200);
console.log("   yeniden:", await o.metin(`${T} .hof-plan-title`), await o.metin(`${T} [data-form-error]`), "| belge", say("trade_docs"));
// 3) yanıt kaybolur, kullanıcı miktarı değiştirip yeniden Kaydet
dusur = true; await yeni(); await doldur("Değişen Ltd");
await page.click(`${T} [data-act="save"]`); await page.waitForTimeout(1500);
dusur=false; await page.click(`${T} ${satir(0,"qty")}`); await page.keyboard.press("Control+A"); await o.yaz("4");
await page.click(`${T} [data-act="save"]`); await page.waitForTimeout(1200);
console.log("3) değiştirip yeniden:", await o.metin(`${T} .hof-plan-title`), "|", await o.metin(`${T} [data-form-error]`), "| belge", say("trade_docs"));
await o.shot("c3");
// 4) düzenlemede yanıt kaybolur
const d = await post("/offers", { kind:"offer", party:{name:"Düzen Ltd"}, lines:[{name:"İş", qty:1, unitPrice:100, vatRate:20}] });
dusur = true;
await page.route(u => u.pathname.endsWith(`/offers/${d.id}`), async r => { if (r.request().method()==="PUT" && dusur) { await r.fetch(); return r.abort("failed"); } await r.continue(); });
await o.kapat(); await page.evaluate(id => void window.HOF.offers.open({ id }), d.id); await page.click(`${T} [data-act="edit"]`);
await page.click(`${T} ${satir(0,"qty")}`); await page.keyboard.press("Control+A"); await o.yaz("7");
await page.click(`${T} [data-act="save"]`); await page.waitForTimeout(1500);
dusur=false; console.log("4) düzenleme koptu:", await o.metin(`${T} [data-form-error]`), "| miktar", store.get("SELECT qty FROM trade_doc_lines WHERE doc_id=?", d.id).qty);
await page.click(`${T} [data-act="save"]`); await page.waitForTimeout(1200);
console.log("   yeniden:", await o.metin(`${T} .hof-plan-title`), "|", await o.metin(`${T} [data-form-error]`));
await o.shot("c4");
// 5) kabulde yanıt kaybolur
const e = await post("/offers", { kind:"offer", party:{name:"Kabul Kopan"}, lines:[{name:"İş", qty:1, unitPrice:100, vatRate:20}] });
dusur = true;
await page.route(u => u.pathname.endsWith(`/offers/${e.id}/accept`), async r => { if (dusur) { await r.fetch(); return r.abort("failed"); } await r.continue(); });
await o.kapat(); await page.evaluate(id => void window.HOF.offers.open({ id }), e.id); await page.click(`${T} [data-act="accept"]`);
await page.waitForSelector(`${UST} .hof-offer-accept`); const c0 = [say("accounts"), say("trade_docs","kind='order'")];
await page.click(`${UST} .hof-offer-accept button[type=submit]`); await page.waitForTimeout(1500);
dusur=false; console.log("5) kabul koptu:", await o.metin(`${UST} [data-accept-error]`));
await page.dblclick(`${UST} .hof-offer-accept button[type=submit]`); await page.waitForTimeout(1500);
console.log("   yeniden:", await o.metin(`${T} .hof-plan-title`), c0, [say("accounts"), say("trade_docs","kind='order'")]);
// 6) kabul penceresinde cari yazıldı ama listeden seçilmedi
for (const [no, son] of [["6a Kaydet'e tıkla", async()=>{ await page.waitForTimeout(700); await page.click(`${UST} .hof-offer-accept button[type=submit]`); }], ["6b hızlı Enter", async()=>{ await page.keyboard.press("Enter"); }], ["6c listeyi bekle, Enter", async()=>{ await page.waitForSelector(`${UST} .hof-case-picker-list li[data-id]`); await page.keyboard.press("Enter"); }]]) {
  const f = await post("/offers", { kind:"offer", party:{name:`Demir Ticaret ${no.slice(0,2)}`}, lines:[{name:"İş", qty:1, unitPrice:100, vatRate:20}] });
  await o.kapat(); await page.evaluate(id => void window.HOF.offers.open({ id }), f.id); await page.click(`${T} [data-act="accept"]`);
  await page.click(`${UST} [data-acc-query]`); await page.waitForTimeout(400); const n = say("accounts");
  await o.yaz("Ayşe Demir"); await son(); await page.waitForTimeout(1500); await o.shot(`c${no.slice(0,2)}`);
  const s = store.get("SELECT account_id a FROM trade_docs WHERE source_id=?", f.id);
  console.log(no, "| yeni cari", say("accounts")-n, "| siparişin carisi", s ? store.get("SELECT name FROM accounts WHERE id=?", s.a).name : "sipariş yok", "| hata:", await page.$(`${UST} [data-accept-error]`) ? await o.metin(`${UST} [data-accept-error]`) : "");
}
// 7) miktar kutusu boşaltılır
const g = await post("/offers", { kind:"offer", accountId: ayse, lines:[{name:"Dolap", qty:3, unitPrice:100, vatRate:20},{name:"Montaj", qty:1, unitPrice:50, vatRate:20}] });
await o.kapat(); await page.evaluate(id => void window.HOF.offers.open({ id }), g.id); await page.click(`${T} [data-act="accept"]`);
await page.click(`${UST} [data-qty="0"]`); await page.keyboard.press("Control+A"); await page.keyboard.press("Backspace"); await page.click(`${UST} .hof-offer-accept button[type=submit]`); await page.waitForTimeout(1200);
const gs = store.get("SELECT id FROM trade_docs WHERE source_id=?", g.id);
console.log("7) boş miktar:", gs ? store.all("SELECT name, qty FROM trade_doc_lines WHERE doc_id=?", gs.id).map(v=>`${v.name} ${v.qty}`) : "sipariş yok", await page.$(`${UST} [data-accept-error]`) ? await o.metin(`${UST} [data-accept-error]`) : "");
} catch (e) { console.log("DÜŞTÜ", e.stack?.slice(0,900)); await o.shot("c-hata"); }
await x.bitir();
