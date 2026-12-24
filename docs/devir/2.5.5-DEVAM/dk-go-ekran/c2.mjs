import { KART, MODAL, UST, W, ortam } from "./ortak.mjs";
const o = await ortam("c2"); const { api, must, store, shot } = o;
const p = (...a) => console.log("   ", ...a.map(x => (typeof x === "string" ? x : JSON.stringify(x))));
const kisa = id => store.all("SELECT kind,amount,source FROM account_entries WHERE account_id=? ORDER BY rowid", id).map(r => `${r.kind}:${r.amount}${r.source ? "/" + r.source : ""}`);
await must("kasa", api.post(`${W}/cash/opening`, { amount: "900.000", date: "2026-10-01" }));
const av = await o.cari("Avans Diğer", "other"), bug = await o.cari("Bugün Avans", "supplier"), mus = await o.cari("Borçlu Müşteri", "customer"), ted = await o.cari("Alacaklı Tedarik", "supplier");
await o.hareket(av, { kind: "out", amount: "4.000", date: "2026-10-28", method: "cash", note: "kasım kirası" }); await o.hareket(bug, { kind: "out", amount: "1.250", date: "2026-11-05", method: "cash" });
await o.hareket(mus, { kind: "debt", amount: "600", date: "2026-10-20" }); await o.hareket(ted, { kind: "credit", amount: "900", date: "2026-10-22" });
const YOL = /\/entries(\?|$)/, TOP = /\/expense-offsets(\?|$)/;
try {
  const page = await o.giris(); const satir = () => page.$$eval(`${UST} .hof-rep-vade tbody tr[data-due-row]`, r => r.map(x => x.innerText.replace(/\s+/g, " ")));
  await o.adim("C1 aynı kalem", async () => {
    await page.evaluate(() => window.HOF.overview.reload()); await page.waitForTimeout(900); p("anlık", (await page.evaluate(() => document.querySelector("#hof-pulse, .hof-pulse")?.innerText || "")).replace(/\s+/g, " ").slice(0, 600));
    await page.evaluate(() => [...document.querySelectorAll(".hof-payment-pill")].find(n => n.innerText.includes("Avans Diğer")).click()); await page.waitForTimeout(500); p("takvim kartı", await o.metin(".hof-payment-action-card"), "| aria:", await page.$eval(".hof-payment-action-card", n => n.getAttribute("aria-label"))); await shot("1-takvim");
    await page.evaluate(() => document.querySelector('.hof-payment-action-card [data-act="go"]').click()); await page.waitForTimeout(900); p("Cariyi Aç →", await o.metin(`${UST} .hof-plan-title`)); await o.kapat();
    await page.click(".topbar .top-actions > .icon-button"); await page.waitForSelector(`${UST} .hof-alert-group`); p("zil", await page.$$eval(`${UST} .hof-alert-group`, g => g.map(x => x.innerText.replace(/\s+/g, " ")))); await shot("1-zil");
    await page.click(`${UST} li:has-text("Avans Diğer") [data-pay]`); await page.waitForSelector(`${UST} [data-expense-pick]`); await page.waitForTimeout(400); await shot("1-tek"); p("tek", await o.kaydet()); await page.waitForTimeout(1500);
    p("zil penceresi hâlâ açık mı, içeriği", await page.$$eval(`${MODAL} .hof-alert-group`, g => g.map(x => x.innerText.replace(/\s+/g, " ")))); await shot("1-sonra"); await o.kapat();
    await page.evaluate(() => void window.HOF.overview.openReports("vade")); await page.waitForSelector(`${UST} .hof-rep-vade`); p("vade", await satir());
    await page.selectOption(`${UST} [data-field="direction"]`, "in"); await page.waitForTimeout(900); p("Yalnız Tahsil Edilecek", await satir());
    await page.selectOption(`${UST} [data-field="direction"]`, "avans"); await page.waitForTimeout(900); p("avans", await satir()); await page.fill(`${UST} [data-q]`, "yokböyle"); await page.waitForTimeout(1200); p("arama boş", await satir(), "düğme", Boolean(await page.$(`${UST} [data-write-expense]`))); await shot("1-bos");
    await page.fill(`${UST} [data-q]`, ""); await page.waitForTimeout(1200); await page.click(`${UST} .hof-rep-vade tbody tr[data-due-row]`); await page.waitForTimeout(1000); p("satır →", await o.metin(`${UST} .hof-plan-title`)); await o.kapat();
  });
  await o.adim("C2 yavaş yanıtta çift tıklama, Enter, Esc", async () => {
    const id = await o.cari("Yavaş", "other"); await page.route(YOL, async r => { if (r.request().method() === "POST") await new Promise(x => setTimeout(x, 1200)); await r.continue(); });
    await o.form(id); await o.doldur("amount", "1.000"); await page.click(`${UST} .hof-check:has([name="expense"])`); await page.dblclick(`${UST} form button[type="submit"]`); await page.focus(`${UST} [name="amount"]`); await page.keyboard.press("Enter"); await page.keyboard.press("Enter"); await page.waitForTimeout(3000); p("çift", kisa(id), "istek", o.istek.filter(i => i.method === "POST" && i.url.includes(id)).length); await page.unroute(YOL); await o.kapat();
  });
  await o.adim("C3 yanıt uzun süre düşer → tutar değiştir → yeniden Kaydet; toplu", async () => {
    const id = await o.cari("Kopuk", "other"); let kes = true, yaz = 0;
    await page.route(YOL, async r => { if (r.request().method() !== "POST" || !kes) return r.continue(); if (!yaz++) await r.fetch(); await r.abort("connectionreset"); });
    await o.form(id); await o.doldur("amount", "1.500"); await page.click(`${UST} .hof-check:has([name="expense"])`); await page.click(`${UST} form button[type="submit"]`); await page.waitForTimeout(7000); p("hata:", await o.metin(`${UST} .hof-form-error`), "deneme", yaz, kisa(id)); kes = false;
    await page.evaluate(() => document.querySelectorAll(".hof-toast").forEach(n => n.remove())); await page.click(`${UST} form button[type="submit"]`); await page.waitForTimeout(1800); p("aynı tutarla:", await o.metin(`${UST} .hof-form-error`), "| bildirim:", await o.metin(".hof-toast"), kisa(id)); await page.unroute(YOL); await o.kapat();
    const t = await o.cari("Kopuk Bir", "other"), t2 = await o.cari("Kopuk İki", "other"); await o.hareket(t, { kind: "out", amount: "700", date: "2026-10-20", method: "cash" }); await o.hareket(t2, { kind: "out", amount: "300", date: "2026-10-21", method: "cash" });
    kes = true; yaz = 0; await page.route(TOP, async r => { if (!kes) return r.continue(); if (!yaz++) await r.fetch(); await r.abort("connectionreset"); });
    await page.evaluate(() => void window.HOF.accounts.writeExpense()); await page.waitForSelector(`${UST} [data-expense-pick]`); await page.click(`${UST} tr:has-text("Kopuk Bir") [data-expense-pick]`); await page.click(`${UST} button[type="submit"]`); await page.waitForTimeout(7000); p("toplu hata:", await o.metin(`${UST} .hof-form-error`), yaz, kisa(t), kisa(t2)); kes = false;
    await page.evaluate(() => document.querySelectorAll(".hof-toast").forEach(n => n.remove())); await page.click(`${UST} tr:has-text("Kopuk İki") [data-expense-pick]`); await page.click(`${UST} button[type="submit"]`); await page.waitForTimeout(2000); p("ikinciyi de seçip:", "bildirim", await o.metin(".hof-toast"), "| hata", await o.metin(`${UST} .hof-form-error`), kisa(t), kisa(t2)); await shot("3-toplu"); await page.unroute(TOP); await o.kapat();
  });
  await o.adim("C4 'hep işaretli' caride tek seferlik kutusuz ödeme ve başka tür", async () => {
    const id = await o.cari("Dükkân Sahibi", "other"); const v = () => store.get("SELECT expense_default d FROM accounts WHERE id=?", id).d;
    await o.form(id); await o.doldur("amount", "9.000"); await page.click(`${UST} .hof-check:has([name="expense"])`); await page.selectOption(`${UST} [name="expenseCode"]`, "rent"); await page.click(`${UST} .hof-check:has([name="expenseDefault"])`); await o.kaydet(); p("varsayılan", v());
    await o.form(id); await o.doldur("amount", "150"); await page.selectOption(`${UST} [name="expenseCode"]`, "repair"); p("form", await o.metin(`${UST} [data-expense-note]`)); p(await o.kaydet(), "varsayılan", v());
    await o.form(id); await o.doldur("amount", "5.000"); await page.click(`${UST} .hof-check:has([name="expense"])`); p("form", await o.metin(`${UST} [data-expense-note]`)); p(await o.kaydet(), "varsayılan", v());
  });
} finally { await o.bitir(); }
