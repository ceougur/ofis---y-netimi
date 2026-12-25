import "../fixtures/surec-saati-sabah.mjs";
import { UST, KART, W, ortam } from "./gider-255-ortak.mjs";

const o = await ortam("dk1");
const { api, must, adim, shot } = o;
const log = (...a) => console.log("   ", ...a.map(x => (typeof x === "string" ? x : JSON.stringify(x))));
const bos = { cash: [], cheques: [], endorse: [], rest: "open" };
const KUTU = `${UST} [name="vatShare"]`;
const uyu = ms => new Promise(r => setTimeout(r, ms));
const k1 = await o.cari("Karışık Bir", "customer");
await o.hareket(k1, { kind: "debt", amount: "2000", date: "2026-10-01" });
await must("fatura", api.post(`${W}/invoices`, { kind: "sale", accountId: k1, issueDate: "2026-10-03", lines: [{ name: "Hizmet", qty: 1, unitPrice: 5000, discountRate: 0, vatRate: 20 }], payment: bos, force: true }));
await must("şüpheli", api.post(`${W}/accounts/${k1}/doubtful`, { amount: "8000", date: "2026-10-10", reason: "lawsuit" }));
await o.hareket(await o.cari("Para Veren", "customer"), { kind: "in", amount: "20000", date: "2026-10-01", method: "cash" });
const page = await o.giris();
const kutu = async () => ({ isaret: await o.deger("vatShare"), kapali: await page.$eval(KUTU, n => n.disabled), tutar: await o.deger("amount"), tarih: await o.deger("date"), yazi: (await o.metin(`${UST} [data-dbt-vat]`)).slice(0, 90) });
const ac = async id => {
  await o.kart(id);
  await page.click(`${KART} [data-dbt-act="writeoff"]`);
  await page.waitForSelector(`${UST} form [name="amount"]`);
  await uyu(900);
};
const tarih = async t => {
  await page.focus(`${UST} [name="date"]`);
  await page.keyboard.type(t, { delay: 60 });
  await page.focus(`${UST} [name="note"]`);
  await uyu(1300);
};
await adim("İ1", async () => {
  const iadeli = async (ad, no) => {
    const t = await o.cari(ad, "supplier");
    const f = await must("alış", api.post(`${W}/invoices`, { kind: "purchase", number: no, accountId: t, issueDate: "2026-11-01", lines: [{ name: "Mal", qty: 1000, unitPrice: "1", vatRate: 20, expenseCode: "other" }], payment: bos, force: true }));
    await o.hareket(t, { kind: "out", amount: "1200", date: "2026-11-02", method: "cash" });
    await must("iade", api.post(`${W}/invoices`, { kind: "purchase_return", originalId: f.id, issueDate: "2026-11-03", lines: [{ originLineId: f.lines[0].id, qty: 300 }], payment: bos, force: true }));
    return t;
  };
  const say = async () => (await must("a", api.get(`${W}/accounts/expense-candidates`))).items.map(i => [i.accountName, i.amount, i.returnDue ?? null]);
  const ac2 = async () => {
    await o.kapat();
    await page.evaluate(() => void window.HOF.accounts.writeExpense());
    await uyu(1200);
  };
  const t = await iadeli("İade Tedarik", "I-1");
  const t2 = await o.cari("Başka Tedarik", "supplier");
  await o.hareket(t2, { kind: "out", amount: "450", date: "2026-11-04", method: "cash" });
  await ac2();
  await page.click(`${UST} [data-expense-all]`);
  log("Tümünü Seç toplam", await o.metin(`${UST} [data-expense-total]`));
  log("pencere:", (await o.metin(UST)).slice(0, 700));
  await shot("I1");
  log("adaylar", await say());
  await o.hareket(t, { kind: "out", amount: "500", date: "2026-11-04", method: "cash" });
  log("ayrıca 500 avans verilince", await say());
  await ac2();
  await shot("I1-iki-satir");
  await o.hareket(t, { kind: "in", amount: "360", date: "2026-11-05", method: "cash" });
  log("iade parası (360) alınınca", await say());
  const u = await iadeli("Üçüncü Tedarik", "I-2");
  await must("yeni alış 360", api.post(`${W}/invoices`, { kind: "purchase", number: "I-3", accountId: u, issueDate: "2026-11-04", lines: [{ name: "Mal", qty: 1, unitPrice: "300", vatRate: 20, expenseCode: "other" }], payment: bos, force: true }));
  await o.hareket(u, { kind: "out", amount: "700", date: "2026-11-05", method: "cash" });
  log("iade yeni alışla kapandı, sonra 700 avans", (await say()).filter(r => r[0] === "Üçüncü Tedarik"));
  await o.kapat();
});
console.log("hatalar", o.hatalar);
await o.browser.close();
process.exit(0);
