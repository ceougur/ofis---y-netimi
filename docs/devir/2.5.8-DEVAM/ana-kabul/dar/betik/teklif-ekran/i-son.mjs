import { basla, T, F, UST, W, MODAL, satir, duz, helpers } from "./ortak.mjs";
const x = await basla("i"); const { o, api, store, post } = x;
const say = (t, k="1=1") => store.get(`SELECT COUNT(*) n FROM ${t} WHERE ${k}`).n;
try {
for (const [n,c,p] of [["Makas","MKS",50],["Masa","8690001",10000]]) await post("/stock", { name:n, code:c, unit:"Adet", unitPrice: 1, salePrice:p, vatRate:20, openingQty:10 });
const ayse = await o.cari("Ayşe Demir", "customer", { phone: "0532 123 45 67" });
const page = await o.giris(); await page.setViewportSize({ width: 1366, height: 768 });
// 1) olağan hız: harf başına 130 ms; "Ma" dan sonra 0,5 sn duraksama; kayda kadar
await page.evaluate(() => void window.HOF.offers.open({ kind:"offer", create:true })); await page.waitForSelector(`${T} [data-p="name"]`); await page.waitForTimeout(300); await o.yaz("Yıldız Mobilya");
await page.click(`${T} ${satir(0,"name")}`); await page.keyboard.type("Ma", { delay:130 }); await page.waitForTimeout(500); await page.keyboard.type("sa", { delay:130 }); await page.keyboard.press("Enter"); await page.waitForTimeout(600);
await page.keyboard.press("Control+A"); await page.keyboard.type("4", { delay:130 }); await page.click(`${T} [data-act="save"]`); await page.waitForSelector(`${T} .hof-offer-doc-lines`);
console.log("1 kaydedilen:", JSON.stringify(store.all("SELECT name, code, qty, unit_price FROM trade_doc_lines"))); await o.shot("i1");
// 2) barkod, 300 ms ağ, miktar
let gec = 300; await page.route(u => /\/items$/.test(u.pathname), async r => { await new Promise(s=>setTimeout(s,gec)); await r.continue(); });
for (const g of [100, 300, 600]) { gec = g; await o.kapat(); await page.evaluate(() => void window.HOF.offers.open({ kind:"offer", create:true })); await page.waitForSelector(`${T} ${satir(0,"code")}`); await page.waitForTimeout(300);
 await page.click(`${T} ${satir(0,"code")}`); await page.keyboard.type("8690001"); await page.keyboard.press("Enter"); await page.click(`${T} ${satir(0,"qty")}`); await page.keyboard.press("Control+A"); await page.keyboard.type("125", { delay:130 }); await page.waitForTimeout(1200); console.log("2 gecikme", g, "miktar", await page.inputValue(`${T} ${satir(0,"qty")}`)); }
// 3) çek formunda yazılıp seçilmeyen cari (mevcut davranış)
await o.kapat(); await page.evaluate(() => void window.HOF.offers.open({ kind:"order", create:true })); await page.waitForSelector(`${T} [data-acc-query]`); await page.waitForTimeout(300); await page.click(`${T} [data-acc-query]`); await o.yaz("Ayşe Demir"); await page.click(`${T} ${satir(0,"name")}`); await o.yaz("Dolap"); await page.click(`${T} ${satir(0,"unitPrice")}`); await o.yaz("100"); await page.click(`${T} [data-act="save"]`); await page.waitForTimeout(900); console.log("3 yeni siparişte seçilmeyen cari:", await o.metin(`${T} [data-form-error]`));
// 4) Carileri Görme yetkisi olmayan kişi siparişi dokunmadan kaydeder
const s = await post("/offers", { kind:"order", accountId: ayse, party:{contact:"Depo"}, lines:[{name:"Dolap", qty:3, unitPrice:100, vatRate:20}] });
const rol = await o.must("rol", api.post("/api/admin/roles", { name:"Teklifçi", permissions:["offers.view","offers.manage"] })); await helpers.createUser(o.server, api.client, { username:"teklifci", role: rol.key || rol.id, password:"Personel-2026!" });
const ctx = await o.browser.newContext({ viewport:{width:1366,height:768}, locale:"tr-TR" }); const p2 = await ctx.newPage(); p2.on("pageerror", e=>o.hatalar.push("p2 "+e.message)); await helpers.installPageClock(p2, o.clock); await p2.goto(`${o.server.base}/`); await p2.fill("#hof-auth input[name=username]","teklifci"); await p2.fill("#hof-auth input[name=password]","Personel-2026!"); await Promise.all([p2.waitForEvent("load"), p2.click('#hof-auth button[type="submit"]')]); await p2.waitForFunction(() => Boolean(window.HOF?.user && window.HOF?.offers)); await p2.waitForTimeout(900);
await p2.evaluate(id => void window.HOF.offers.open({ id }), s.id); await p2.click(`${T} [data-act="edit"]`); await p2.waitForTimeout(700); await p2.screenshot({ path:`${process.env.EKRAN_DIR}/i4.png` });
const once = JSON.stringify(store.get("SELECT * FROM trade_docs WHERE id=?", s.id)); await p2.click(`${T} [data-act="save"]`); await p2.waitForTimeout(1000); console.log("4 aynı mı:", once === JSON.stringify(store.get("SELECT * FROM trade_docs WHERE id=?", s.id)), "| hata:", await p2.$(`${T} [data-form-error]`) ? await p2.textContent(`${T} [data-form-error]`) : "");
// 5) iki pencere: p2 formdayken yönetici siparişi siler; p2 kaydeder
await p2.click(`${T} [data-act="edit"]`); await p2.waitForTimeout(400); await p2.fill(`${T} [data-f="note"]`, "benim notum"); const g = await o.must("kart", api.get(`${W}/offers/${s.id}`)); console.log("5 sil", (await api.del(`${W}/offers/${s.id}?updatedAt=${encodeURIComponent(g.updatedAt)}`)).status); await p2.waitForTimeout(900); console.log("  form duruyor:", await p2.inputValue(`${T} [data-f="note"]`)); await p2.click(`${T} [data-act="save"]`); await p2.waitForTimeout(900); console.log("  hata:", await p2.textContent(`${T} [data-form-error]`));
// 6) canlı: p2 liste açık, yönetici yeni sipariş yazar
await p2.evaluate(() => void window.HOF.offers.open({ kind:"order", fresh:true })); await p2.waitForSelector(`${T} .hof-offer-table`); const n0 = await p2.$$eval(`${T} tr[data-offer]`, n=>n.length); await post("/offers", { kind:"order", accountId: ayse, lines:[{name:"Canlı", qty:1, unitPrice:100, vatRate:20}] }); await p2.waitForTimeout(2500); console.log("6 canlı liste", n0, "→", await p2.$$eval(`${T} tr[data-offer]`, n=>n.length));
} catch (e) { console.log("DÜŞTÜ", e.stack?.slice(0,900)); await o.shot("i-hata"); }
await x.bitir();
