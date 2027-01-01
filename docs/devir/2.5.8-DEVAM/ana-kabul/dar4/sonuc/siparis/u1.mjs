// Ekran: insan hızı + yavaş hesap; kaporalı kartın uyarısı. node u1.mjs <ağaç>
process.env.PLAYWRIGHT_BROWSERS_PATH = "/root/destek-ortam/pw-1194"; process.env.EKRAN_DIR = "/tmp/claude-0/s/464153500745/scratchpad/kabul258/dar4/siparis/ekran";
const [agac] = process.argv.slice(2);
const { MODAL, UST, W, ortam } = await import(`${agac}/test/e2e/gider-255-ortak.mjs`);
const o = await ortam("u1", { akan: true }); const { api, must, ok, esit, shot, store, adim } = o; const F = `${MODAL} .hof-invoices-modal:not(.hof-offers-modal)`;
let gecik = 1200, bozuk = 0;
const siparisli = async (ad, tutar = 30000, kap = 5000) => { const c = await o.cari(ad, "customer"); const s = await must("s", api.post(`${W}/offers`, { kind: "order", issueDate: "2026-11-02", accountId: c, lines: [{ name: "Mutfak", qty: 10, unit: "Adet", unitPrice: tutar / 10, vatRate: 0 }] })); if (kap) await must("k", api.post(`${W}/accounts/${c}/entries`, { kind: "in", amount: kap, date: "2026-11-03", method: "cash" })); return { c, s }; };
const yavas = async (page, sel, metin, ara = 450) => { await page.click(sel); await page.keyboard.press("Control+A"); for (const ch of metin) { await page.keyboard.type(ch); await page.waitForTimeout(ara); } };
const durum = (page, sel) => page.$eval(sel, n => [n.value, document.activeElement === n]).catch(() => "KUTU YOK");
try {
  const page = await o.giris();
  await page.route("**/api/workspace/invoices/calc", async r => { if (bozuk > 0) { bozuk -= 1; return r.abort(); } await new Promise(x => setTimeout(x, gecik)); return r.continue().catch(() => null); });
  const ac = async s => { await o.kapat(); await page.evaluate(id => void window.HOF.invoices.fromOrder(id), s.id); await page.waitForSelector(`${F} [data-order-banner]`); await page.waitForSelector(`${F} [data-rest="installments"]`); };
  const A = await siparisli("Elif Mutfak");
  await adim("1 taksit alanları yavaş hesapla", async () => {
    await ac(A.s); await page.click(`${F} [data-rest="installments"]`); const cnt = `${F} [data-payf="installments.count"]`;
    await yavas(page, cnt, "12"); esit(await durum(page, cnt), ["12", true], "Taksit Sayısı yazılırken"); await page.waitForTimeout(2000); esit(await durum(page, cnt), ["12", true], "hesap dönünce");
    console.log("   ", await o.metin(`${F} [data-advance]`));
    const ev = `${F} [data-payf="installments.everyMonths"]`; await yavas(page, ev, "2"); await page.waitForTimeout(1800); esit(await durum(page, ev), ["2", true], "Aralık");
    await page.click(`${F} [data-deduct]`); await page.waitForTimeout(200); await yavas(page, cnt, "10"); await page.waitForTimeout(2200); esit([await durum(page, cnt), await page.$eval(`${F} [data-deduct]`, n => n.checked)], [["10", true], false], "kutu kaldırıldı, hemen taksit yazıldı"); console.log("   ", await o.metin(`${F} [data-advance]`));
    await page.click(`${F} [data-deduct]`); await page.waitForTimeout(100); await page.click(`${F} [data-deduct]`); await page.waitForTimeout(100); await page.click(`${F} [data-deduct]`); await page.waitForTimeout(2500); esit(await page.$eval(`${F} [data-deduct]`, n => n.checked), true, "art arda üç tıklama: işaretli");
  });
  await adim("2 miktardan doğrudan taksite, sonra peşin", async () => {
    const qty = `${F} [data-l="0"][data-f="qty"]`, cnt = `${F} [data-payf="installments.count"]`; await yavas(page, qty, "8"); await yavas(page, cnt, "5"); await page.waitForTimeout(2500); esit([await durum(page, cnt), (await durum(page, qty))[0]], [["5", true], "8"], "miktar 8 → taksit 5"); console.log("   ", await o.metin(`${F} [data-rest-amount]`), "|", await o.metin(`${F} [data-advance]`), "|", await o.metin(`${F} [data-order-note="0"]`));
    const ekle = await page.$(`${F} [data-act="pay-cash"], ${F} [data-pay-add="cash"]`); console.log("    peşin düğmeleri", await page.$$eval(`${F} [data-act]`, l => l.map(n => `${n.dataset.act}:${n.textContent.trim()}`).join(" | ")));
  });
  await adim("3 hesap isteği bir kez kopar (ağ), kullanıcı taksit yazıyor", async () => {
    const cnt = `${F} [data-payf="installments.count"]`; bozuk = 1; gecik = 50; await yavas(page, cnt, "12", 700); console.log("    durum", JSON.stringify(await durum(page, cnt)), "|", await o.metin(`${F} .hof-inv-totals`)); await shot("3-kopuk"); await page.waitForTimeout(1500); console.log("    1,5 sn sonra", JSON.stringify(await durum(page, cnt)));
  });
  gecik = 50;
  await adim("4 kaporalı kartın ekranı", async () => {
    const B = await siparisli("Selma Mutfak"); await ac(B.s); await page.click(`${F} [data-rest="installments"]`); const cnt = `${F} [data-payf="installments.count"]`; await yavas(page, cnt, "5", 300); await page.waitForTimeout(900); console.log("    form:", await o.metin(`${F} [data-advance]`)); await shot("4-form");
    await page.click(`${F} [data-act="issue"]`); await (await page.waitForSelector(`${UST} [data-answer="yes"]`)).click(); await page.waitForSelector(`${F} .hof-inv-doc-lines`, { timeout: 15000 });
    const pid = store.get("SELECT plan_id AS id FROM invoices ORDER BY rowid DESC LIMIT 1").id; await o.kapat(); await page.evaluate(id => void (window.HOF.plans.openPlan || window.HOF.plans.open)(window.HOF.plans.openPlan ? id : { id }), pid); await page.waitForTimeout(2500); await shot("4-kart");
    console.log("    kart uyarısı:", JSON.stringify(await page.$$eval(`${MODAL} .hof-alert`, l => l.map(n => n.textContent.replace(/\s+/g, " ").trim()))));
  });
  console.log("sayfa hataları", o.hatalar);
} catch (e) { console.log("HATA", e.message.slice(0, 600)); } finally { await o.browser?.close(); await o.server.close(); }
