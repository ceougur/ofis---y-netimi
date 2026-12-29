// ekran-tek-kart.mjs <kod kopyası> — tek-kart örneği gerçek ekranda; kutular okunur, görüntü EKRAN_DIR klasörüne yazılır (kayıtlar kendi günlerinde girilir).
const agac = process.argv[2];
const { ortam, W, KART } = await import(`${agac}/test/e2e/gider-255-ortak.mjs`);
const o = await ortam("tekkart");
o.clock.set("2026-08-01T10:00:00+03:00");
const urun = (await o.must("ürün", o.api.post(`${W}/stock`, { name: "Halı", unit: "Adet", salePrice: "10" }))).id;
await o.must("stok", o.api.post(`${W}/stock/${urun}/moves`, { kind: "in", qty: "100000", unitPrice: "1", pay: "none", date: "2026-08-01" }));
const gunu = (g, saat = "10:00:00") => o.clock.set(`${g}T${saat}+03:00`);
gunu("2026-08-20");
const A = await o.cari("Ayşe Deneme", "customer", { registeredOn: "2026-08-01" }), B = await o.cari("Burak Deneme", "customer", { registeredOn: "2026-08-01" });
for (const c of [A, B]) { o.clock.advance(60000); await o.must("taksitli satış", o.api.post(`${W}/stock/${urun}/moves`, { kind: "out", qty: "120", unitPrice: "10", pay: "account", accountId: c, date: "2026-08-20", force: true, installments: { count: 6, firstDue: "2026-09-10" } })); }
gunu("2026-10-01");
for (const c of [A, B]) await o.hareket(c, { kind: "in", amount: "350", method: "cash", date: "2026-10-01" });
gunu("2026-10-15");
const f = await o.must("fatura", o.api.post(`${W}/invoices`, { kind: "sale", accountId: B, issueDate: "2026-10-15", dueDate: "2026-12-15", lines: [{ itemId: urun, name: "", qty: 30, unitPrice: 10, discountRate: 0, vatRate: 0, withholdingCode: "" }], payment: { cash: [], cheques: [], endorse: [], rest: "open", dueDate: "2026-12-15" }, force: true }));
gunu("2026-11-05", "12:00:00");
const page = await o.giris();
const ac = async (id, ad) => {
  await page.evaluate(x => window.HOF.accounts.open(x), id);
  await page.waitForSelector(KART); await page.waitForTimeout(900);
  const kutular = await page.$$eval(`${KART} .hof-kpis > div`, list => list.map(n => n.innerText.replace(/\s+/g, " ").trim()));
  console.log(ad.padEnd(38), kutular.join(" | "));
  await o.shot(ad.replace(/[^a-z0-9]+/gi, "-").slice(0, 30));
  await o.kapat();
};
await ac(A, "A iadeden once");
o.clock.advance(60000);
await o.must("stok iadesi", o.api.post(`${W}/stock/${urun}/moves`, { kind: "in", reason: "return", qty: "10", unitPrice: "10", pay: "account", accountId: A, date: "2026-11-05", force: true }));
await ac(A, "A 100 iadeden sonra");
await ac(B, "B iptalden once");
o.clock.advance(60000);
await o.must("iptal", o.api.post(`${W}/invoices/${f.id || f.invoice.id}/cancel`, { reason: "yanlış", force: true }));
await ac(B, "B 300 fatura iptalinden sonra");
await o.browser.close(); await o.server.close?.(); process.exit(0);
