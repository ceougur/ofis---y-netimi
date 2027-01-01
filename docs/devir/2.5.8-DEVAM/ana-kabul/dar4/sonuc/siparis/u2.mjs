// Ekran: kaporalı kartın uyarısı ve "Kalanın Tamamını Tahsil Et". node u2.mjs <ağaç>
process.env.PLAYWRIGHT_BROWSERS_PATH = "/root/destek-ortam/pw-1194"; process.env.EKRAN_DIR = "/tmp/claude-0/s/464153500745/scratchpad/kabul258/dar4/siparis/ekran";
const [agac] = process.argv.slice(2);
const { MODAL, UST, W, ortam } = await import(`${agac}/test/e2e/gider-255-ortak.mjs`);
const o = await ortam("u2", { akan: true }); const { api, must, shot, store, adim } = o; const F = `${MODAL} .hof-invoices-modal:not(.hof-offers-modal)`;
const siparisli = async ad => { const c = await o.cari(ad, "customer"); const s = await must("s", api.post(`${W}/offers`, { kind: "order", issueDate: "2026-11-02", accountId: c, lines: [{ name: "Mutfak", qty: 10, unit: "Adet", unitPrice: 3000, vatRate: 0 }] })); await must("k", api.post(`${W}/accounts/${c}/entries`, { kind: "in", amount: 5000, date: "2026-11-03", method: "cash" })); return { c, s }; };
try {
  const page = await o.giris();
  const ac = async s => { await o.kapat(); await page.evaluate(id => void window.HOF.invoices.fromOrder(id), s.id); await page.waitForSelector(`${F} [data-order-banner]`); await page.waitForSelector(`${F} [data-rest="installments"]`); await page.waitForTimeout(600); };
  const kaydet = async () => { await page.click(`${F} [data-act="issue"]`); await (await page.waitForSelector(`${UST} [data-answer="yes"]`)).click(); await page.waitForSelector(`${F} .hof-inv-doc-lines`, { timeout: 15000 }); };
  await adim("1 Kalanın Tamamını Tahsil Et", async () => {
    const A = await siparisli("Ahmet Mutfak"); await ac(A.s); console.log("  form:", await o.metin(`${F} [data-advance]`), "| Kalan", await o.metin(`${F} [data-rest-amount]`));
    await page.click(`${F} [data-act="pay-rest"]`); console.log("  soru:", await o.metin(`${F} [data-pay-choose]`)); await page.click(`${F} [data-act="pay-rest-method"][data-method="cash"]`); await page.waitForTimeout(900);
    console.log("  Nakit satırı:", await page.$eval(`${F} [data-pay="cash"][data-f="amount"]`, n => n.value), "| avans yazısı:", JSON.stringify(await o.metin(`${F} [data-advance]`))); await shot("1-kalan"); await kaydet();
    console.log("  müşterinin bakiyesi", await o.bakiye(A.c), JSON.stringify(o.satirlar(A.c)));
  });
  await adim("2 kaporalı kart", async () => {
    const B = await siparisli("Selma Mutfak"); await ac(B.s); await page.click(`${F} [data-rest="installments"]`); await page.fill(`${F} [data-payf="installments.count"]`, "5"); await page.waitForTimeout(900); await kaydet();
    const pid = store.get("SELECT plan_id AS id FROM invoices ORDER BY rowid DESC LIMIT 1").id; await o.kapat(); await page.evaluate(id => void window.HOF.plans.open(id), pid); await page.waitForTimeout(2500); await shot("2-kart");
    console.log("  kart uyarısı:", JSON.stringify(await page.$$eval(".hof-alert", l => l.filter(n => n.getClientRects().length).map(n => n.textContent.replace(/\s+/g, " ").trim())))); });
  console.log("sayfa hataları", o.hatalar);
} catch (e) { console.log("HATA", e.message.slice(0, 600)); } finally { await o.browser?.close(); await o.server.close(); }
