import { basla, T, F, UST, W, MODAL, satir, duz } from "./ortak.mjs";
const YENI = process.env.AGAC.endsWith("/teklif");
const x = await basla("e"); const { o, api, store, post } = x;
try {
const ayse = await o.cari("Ayşe Demir", "customer", { phone: "0532 123 45 67" });
const page = await o.giris(); await page.setViewportSize({ width: 1366, height: 768 });
const yaz = async (sel, m) => { await page.focus(sel); await o.yaz(m); for (let i=0;i<3;i++) await page.keyboard.press("Tab"); await page.waitForTimeout(800); };
if (YENI) {
  const s = await post("/offers", { kind:"offer", accountId: ayse, issueDate:"2026-09-01", validUntil:"2026-09-15", lines:[{name:"Dolap", qty:3, unitPrice:100, vatRate:20}] });
  const r = await api.del(`${W}/accounts/${ayse}`); console.log("süresi dolmuş teklif (durum", s.state, "geçerlilik", s.validUntil, ") cari silme →", r.status, r.data?.error || JSON.stringify(r.data).slice(0,300));
  await post(`/offers/${s.id}/reject`, { updatedAt: s.updatedAt }); 
  for (const [alan, m] of [["issueDate","11312026"],["deliveryDate","11312026"]]) {
    await o.kapat(); await page.evaluate(() => void window.HOF.offers.open({ kind: "offer", create: true })); await page.waitForSelector(`${T} ${satir(0,"name")}`); await page.waitForTimeout(300);
    await page.click(`${T} [data-p="name"]`); await o.yaz("Tarih Ltd"); await page.click(`${T} ${satir(0,"name")}`); await o.yaz("Dolap"); await page.click(`${T} ${satir(0,"unitPrice")}`); await o.yaz("100");
    await page.focus(`${T} [data-f="${alan}"]`); 
    await yaz(`${T} [data-f="${alan}"]`, m); await page.click(`${T} [data-act="save"]`); await page.waitForTimeout(1200);
    console.log(alan, "= 31.11.2026 yazıldı → hata:", await o.metin(`${T} [data-form-error]`), "| kayıt:", JSON.stringify(store.get("SELECT number, issue_date, valid_until, delivery_date FROM trade_docs ORDER BY rowid DESC LIMIT 1")));
  }
  // düzenleme: 20.11 → 31.11
  const d = await post("/offers", { kind:"offer", party:{name:"Düzen Ltd"}, issueDate:"2026-11-01", validUntil:"2026-11-20", lines:[{name:"İş", qty:1, unitPrice:100, vatRate:20}] });
  await o.kapat(); await page.evaluate(id => void window.HOF.offers.open({ id }), d.id); await page.click(`${T} [data-act="edit"]`); await page.waitForTimeout(500);
  await yaz(`${T} [data-f="issueDate"]`, "11312026"); await page.click(`${T} [data-act="save"]`); await page.waitForTimeout(1200);
  console.log("düzenlemede Teklif Tarihi 01.11 → 31.11 yazıldı → hata:", await o.metin(`${T} [data-form-error]`), JSON.stringify(store.get("SELECT issue_date, valid_until FROM trade_docs WHERE id=?", d.id)));
}
// fatura
await post("/accounts", { name:"Can Er", type:"customer", registeredOn:"2026-09-01" });
for (const alan of ["issueDate", "dueDate"]) {
  await o.kapat(); await page.evaluate(() => void window.HOF.invoices.open({ scenario: "goods_sale" })); await page.waitForSelector(`${F} ${satir(0,"name")}`); await page.waitForTimeout(500);
  await page.click(`${F} [data-acc-query]`); await o.yaz("Can"); await page.click(`${F} .hof-case-picker-list li[data-id]`); await page.waitForTimeout(300);
  await page.click(`${F} ${satir(0,"name")}`); await o.yaz("Dolap"); await page.click(`${F} ${satir(0,"unitPrice")}`); await o.yaz("100"); await page.waitForTimeout(700);
  const sel = alan === "issueDate" ? `${F} [data-f="issueDate"]` : `${F} [data-payf="dueDate"]`;
  if (!(await page.$(sel))) { console.log("fatura", alan, "kutusu görünmüyor:", await page.$$eval(`${F} [data-payf]`, n=>n.map(v=>v.dataset.payf))); continue; }
  await yaz(sel, "11312026"); console.log("fatura kutu", await page.$eval(sel, n=>[n.value, n.validity.badInput]));
  await o.shot(`e-fatura-${alan}${YENI?"":"-eski"}`);
  await page.click(`${F} .hof-actions [data-act="issue"], ${F} [data-act="save-issue"], ${F} [data-act="issue"]`).catch(async()=>console.log(await page.$$eval(`${F} [data-act]`, n=>n.map(v=>v.dataset.act)))); await page.waitForTimeout(1500);
  await o.shot(`e-fatura2-${alan}${YENI?"":"-eski"}`);
  console.log("fatura", alan, "= 31.11 → hata:", await page.$(`${F} [data-form-error]`) ? await o.metin(`${F} [data-form-error]`) : "", "| son:", JSON.stringify(store.get("SELECT number, status, issue_date, due_date FROM invoices ORDER BY rowid DESC LIMIT 1")||null));
}
} catch (e) { console.log("DÜŞTÜ", e.stack?.slice(0,900)); await o.shot("e-hata"); }
await x.bitir();
