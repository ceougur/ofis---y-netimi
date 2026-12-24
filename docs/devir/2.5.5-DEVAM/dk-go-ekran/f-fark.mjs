// F: dokunulmayan formların metni ve davranışı (KOK=ağaç) — iki ağaçta aynı betik, çıktı diff'lenir.
const KOK = process.env.KOK;
await import(`${KOK}/test/fixtures/surec-saati-sabah.mjs`);
const { KART, MODAL, UST, W, ortam } = await import(`${KOK}/test/e2e/gider-255-ortak.mjs`);
const o = await ortam("f-fark"); const { api, must, store } = o;
const p = (...a) => console.log("F>", ...a.map(x => (typeof x === "string" ? x : JSON.stringify(x))));
const sade = s => s.replace(/(entry|inv|account|plan)[a-z]*-[0-9a-f-]{30,}/g, "ID");
await must("kasa", api.post(`${W}/cash/opening`, { amount: "900.000", date: "2026-10-01" }));
await must("banka", api.post(`${W}/bank/accounts`, { bankName: "Ziraat Bankası", name: "Ana TL", kind: "demand", useCheque: true, useNote: true, usePos: true, opening: { date: "2026-10-01", amount: "100.000", confirmed: true } }));
const t = await o.cari("Tedarik", "supplier"), m = await o.cari("Müşteri", "customer"), d = await o.cari("Diğer", "other");
await o.hareket(m, { kind: "debt", amount: "5.000", date: "2026-10-05" }); await o.hareket(d, { kind: "debt", amount: "100", date: "2026-10-05" });
const f = (await must("alış", api.post(`${W}/invoices`, { kind: "purchase", number: "F-1", accountId: t, issueDate: "2026-10-10", lines: [{ name: "Mal", qty: 1, unitPrice: "3000", vatRate: 0 }], payment: { rest: "open" } }))).id;
const mi = await o.hareket(m, { kind: "in", amount: "200", date: "2026-10-06", method: "cash" }), ti = await o.hareket(t, { kind: "out", amount: "500", date: "2026-10-12", method: "cash" }), tb = await o.hareket(t, { kind: "debt", amount: "40", date: "2026-10-13" });
const mp = await o.cari("Taksitli", "customer"); const plan = (await must("plan", api.post(`${W}/plans`, { name: "Taksitli", accountId: mp, registeredOn: "2026-10-01", total: "900", mode: "auto", count: 3, firstDue: "2026-12-01" }))).id;
const page = await o.giris();
const oku = async ad => p(ad, sade(await page.$eval(`${UST} .hof-modal`, n => n.innerText.replace(/\s+/g, " "))), await page.$$eval(`${UST} form [name]`, n => n.map(x => `${x.name}=${x.type === "checkbox" ? x.checked : /^(inv|entry|account)/.test(x.value) ? "ID" : x.value}`)));
try {
  for (const [ad, id, k] of [["Tahsilat müşteri", m, "in"], ["Tahsilat tedarikçi", t, "in"], ["Tahsilat diğer", d, "in"], ["Borç Yaz müşteri", m, "debt"], ["Borç Yaz tedarikçi", t, "debt"], ["Alacak Yaz tedarikçi", t, "credit"], ["Alacak Yaz müşteri", m, "credit"], ["Ödeme müşteri", m, "out"], ["Ödeme tedarikçi", t, "out"]]) { await o.form(id, { kind: k }); await oku(ad); }
  await o.form(m, { entry: mi }); await oku("Düzelt tahsilat"); await o.form(t, { entry: tb }); await oku("Düzelt borç"); await o.form(t, { entry: ti }); await oku("Düzelt ödeme");
  for (const [kind, yol] of [["in", "cash"], ["in", "bank"]]) { await o.form(m, { kind }); await o.doldur("amount", "123,40"); await page.selectOption(`${UST} [name="method"]`, yol); await page.waitForTimeout(300); p("kaydet", kind, yol, await o.kaydet(), Object.keys(o.sonIstek().body).sort()); }
  await o.form(m, { kind: "debt" }); await o.doldur("amount", "55"); p("kaydet borç", await o.kaydet(), Object.keys(o.sonIstek().body).sort());
  // faturadan ödeme
  await o.kapat(); await page.evaluate(id => void window.HOF.invoices.open(id), f).catch(e => p("fatura aç", e.message)); await page.waitForTimeout(1500);
  const dug = await page.$$eval(`${UST} button`, n => n.map(x => x.innerText.trim()).filter(Boolean)); p("fatura düğmeleri", dug);
  const od = await page.$(`${UST} button:has-text("Ödeme Yap")`); if (od) { await od.click(); await page.waitForSelector(`${UST} form [name="amount"]`); await page.waitForTimeout(400); await oku("Faturadan ödeme"); }
  await o.kapat(); await page.evaluate(id => void window.HOF.plans.open(id), plan); await page.waitForTimeout(1500); const td = await page.$(`${UST} button:has-text("Tahsilat")`); if (td) { await td.click(); await page.waitForTimeout(900); await oku("Taksit tahsilatı"); }
  await o.kapat(); await page.setViewportSize({ width: 390, height: 844 }); await o.kart(t); p("390 kart taşması", await page.$eval(`${UST} .hof-modal`, n => n.scrollWidth - n.clientWidth));
} catch (e) { p("HATA", e.message.slice(0, 300)); } finally { await o.bitir(); }
