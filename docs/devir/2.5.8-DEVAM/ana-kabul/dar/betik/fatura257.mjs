// Faturada ve genel formlarda 2.5.7'den beri olanlar (ana oturumun kendi denemesi). AGAC=<program ağacı>
import { mkdirSync } from "node:fs";
const A = process.env.AGAC;
const { MODAL, UST, W, ortam } = await import(`${A}/test/e2e/gider-255-ortak.mjs`);
const o = await ortam("fatura257");
const { api, must, store } = o;
const F = `${MODAL} .hof-invoices-modal`;
const s = (i, a) => `[data-l="${i}"][data-f="${a}"]`;
const yaz = (...x) => console.log(...x);
const adim = async (ad, fn) => { try { await fn(); } catch (e) { yaz(ad, "DÜŞTÜ:", String(e.message).split("\n")[0]); await o.shot(`hata-${ad.slice(0, 3)}`); } };
try {
  for (const [name, code, salePrice] of [["Kıskaç", "KSK", 50], ["Kısa Dolap", "8690077", 9000]]) await must("stok", api.post(`${W}/stock`, { name, code, unit: "Adet", unitPrice: 10, salePrice, vatRate: 20, openingQty: 500 }));
  const can = await o.cari("Can Er", "customer", { phone: "0500 111 22 33" });
  const page = await o.giris();
  await page.setViewportSize({ width: 1366, height: 768 });
  const ac = async () => { await o.kapat(); await page.evaluate(() => void window.HOF.invoices.open({ scenario: "goods_sale" })); await page.waitForSelector(`${F} ${s(0, "name")}`); await page.waitForTimeout(500); };
  await adim("1 hızlı", async () => {
    for (const ara of [45, 60, 90, 120]) {
      await ac();
      await page.click(`${F} ${s(0, "name")}`);
      for (const c of "Kıs") { await page.keyboard.type(c); await page.waitForTimeout(ara); }
      await page.waitForTimeout(700);
      for (const c of "kaç") { await page.keyboard.type(c); await page.waitForTimeout(ara); }
      await page.keyboard.press("Enter");
      await page.waitForTimeout(900);
      yaz(`1) tuş arası ${ara} ms: "Kıskaç" + Enter →`, await page.inputValue(`${F} ${s(0, "name")}`), "|", await page.inputValue(`${F} ${s(0, "unitPrice")}`));
    }
  });
  await adim("2 yavaş ağ", async () => {
    const items = url => /\/invoices\/items$/.test(url.pathname);
    for (const bekle of [100, 300, 700]) {
      await ac();
      await page.route(items, async route => { await new Promise(r => setTimeout(r, bekle)); await route.continue().catch(() => null); });
      await page.click(`${F} ${s(0, "code")}`);
      await page.keyboard.type("8690077");
      await page.keyboard.press("Enter");
      await page.waitForTimeout(Math.max(0, bekle - 200));
      await page.click(`${F} ${s(0, "qty")}`);
      await page.keyboard.press("Control+A");
      for (const c of "125") { await page.keyboard.type(c); await page.waitForTimeout(110); }
      await page.waitForTimeout(1200);
      yaz(`2) yanıt ${bekle} ms: miktar 125 →`, await page.inputValue(`${F} ${s(0, "qty")}`), "|", await page.inputValue(`${F} ${s(0, "name")}`));
      await page.unroute(items);
    }
  });
  await adim("3 fatura vadesi", async () => {
    await ac();
    await page.click(`${F} [data-acc-query]`);
    await o.yaz("Can");
    await page.click(`${F} .hof-case-picker-list li[data-id]`);
    await page.waitForTimeout(300);
    await page.click(`${F} ${s(0, "name")}`);
    await o.yaz("Montaj");
    await page.click(`${F} ${s(0, "unitPrice")}`);
    await o.yaz("100");
    await page.waitForTimeout(900);
    const sel = `${F} [data-payf="dueDate"]`;
    await page.focus(sel);
    await o.yaz("11312026");
    await page.keyboard.press("Tab");
    await page.waitForTimeout(700);
    yaz("3) Vade kutusu:", JSON.stringify(await page.$eval(sel, n => [n.value, n.validity.badInput])));
    await o.shot("3-vade");
    await page.click(`${F} [data-act="issue"]`);
    await page.waitForTimeout(900);
    yaz("   kaydetme sorusu:", (await o.metin(`${UST} .hof-modal-title`)) || "yok", "| form hatası:", (await o.metin(`${F} [data-form-error]`)) || "yok");
    await page.click(`${UST} [data-answer="yes"], ${UST} .hof-actions .hof-button:not(.hof-button-ghost)`);
    await page.waitForTimeout(1500);
    yaz("   kayıt:", JSON.stringify(store.get("SELECT number, status, issue_date, due_date FROM invoices ORDER BY rowid DESC LIMIT 1") || null));
    o.clock.set?.("2026-11-06T12:00:00+03:00");
    const kart = await must("kart", api.get(`${W}/accounts/${can}`));
    yaz("   ertesi gün Gecikmiş Borç:", JSON.stringify(kart.totals.overdue ?? kart.totals.overdueDebt ?? Object.fromEntries(Object.entries(kart.totals).filter(([k]) => /due|gecik/i.test(k)))));
    o.clock.set?.("2026-11-05T12:00:00+03:00");
  });
  await adim("4 cari borç vadesi", async () => {
    await o.kart(can);
    await page.click(`${MODAL} [data-accounts] [data-entry="debt"]`);
    await page.waitForSelector(`${UST} form [name="amount"]`);
    await page.waitForTimeout(400);
    await page.click(`${UST} [name="amount"]`);
    await o.yaz("250");
    const sel = `${UST} [name="dueDate"]`;
    await page.focus(sel);
    await o.yaz("11312026");
    await page.keyboard.press("Tab");
    yaz("4) + Borç, Vade kutusu:", JSON.stringify(await page.$eval(sel, n => [n.value, n.validity.badInput])));
    await o.shot("4-borc-vade");
    await page.click(`${UST} form button[type="submit"]`);
    await page.waitForTimeout(1500);
    yaz("   hata:", (await o.metin(`${UST} .hof-form-error`)) || "yok", "| kayıt:", JSON.stringify(store.get("SELECT * FROM account_entries ORDER BY rowid DESC LIMIT 1") || null).slice(0, 420));
  });
  await adim("5 hızlı arama", async () => {
    await ac();
    await page.click(`${F} ${s(0, "name")}`);
    await o.yaz("Yarım Kalan İş");
    await page.keyboard.press("Tab");
    await page.keyboard.press("Control+K");
    await page.waitForTimeout(300);
    await o.yaz("yeni satış faturası");
    await page.waitForTimeout(600);
    await o.shot("5-arama");
    await page.keyboard.press("Enter");
    await page.waitForTimeout(1000);
    yaz("5) dolu formdan Hızlı Arama: üstteki pencere", await o.metin(`${UST} .hof-modal-title`), "| satır:", await page.inputValue(`${F} ${s(0, "name")}`).catch(() => "form yok"));
  });
} finally {
  yaz("sayfa hataları:", JSON.stringify(o.hatalar));
  await o.browser?.close();
  await o.server.close?.();
  process.exit(0);
}
