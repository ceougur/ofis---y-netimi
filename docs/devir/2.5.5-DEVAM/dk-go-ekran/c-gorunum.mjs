import { KART, MODAL, UST, W, ortam, createClient, createUser, ADMIN_PASSWORD, installPageClock } from "./ortak.mjs";
const o = await ortam("c-gorunum");
const { api, must, store, shot } = o;
const p = (...a) => console.log("   ", ...a.map(x => (typeof x === "string" ? x : JSON.stringify(x))));
const kisa = id => store.all("SELECT kind,amount,date,source,gl_reason g,expense_open_minor a FROM account_entries WHERE account_id=? ORDER BY rowid", id).map(r => `${r.kind}:${r.amount}:${r.date}${r.source ? "/" + r.source : ""}${r.g ? "/" + r.g : ""}${r.a >= 0 ? "/A" + r.a : ""}`);
await must("kasa", api.post(`${W}/cash/opening`, { amount: "900.000", date: "2026-10-01" }));
const av = await o.cari("Avans Diğer", "other", { phone: "0532 111 22 33" });
const avE = await o.hareket(av, { kind: "out", amount: "4.000", date: "2026-10-28", method: "cash", note: "kasım kirası" });
const bug = await o.cari("Bugün Avans", "supplier");
await o.hareket(bug, { kind: "out", amount: "1.250", date: "2026-11-05", method: "cash" });
const mus = await o.cari("Borçlu Müşteri", "customer");
await o.hareket(mus, { kind: "debt", amount: "600", date: "2026-10-20" });
const ted = await o.cari("Alacaklı Tedarik", "supplier");
await o.hareket(ted, { kind: "credit", amount: "900", date: "2026-10-22" });
const { cookie } = {};
try {
  const page = await o.giris();
  await o.adim("C1 aynı kalem: zil, takvim, Vade Takip, Anlık Durum", async () => {
    await page.evaluate(() => window.HOF.dues.reload?.()); await page.waitForTimeout(900);
    p("takvim pilleri", await page.$$eval(".hof-payment-pill", n => n.map(x => x.innerText.replace(/\s+/g, " "))));
    p("anlık", (await o.metin("#hof-pulse")).slice(0, 700));
    await shot("1-ana");
    const pil = await page.$(".hof-payment-pill:has-text('Avans Diğer')");
    if (pil) { await pil.click(); await page.waitForTimeout(400); p("takvim kartı", await o.metin(".hof-payment-action-card")); p("aria", await page.$eval(".hof-payment-action-card", n => n.getAttribute("aria-label"))); await shot("1-takvim-karti"); 
      await page.click('.hof-payment-action-card [data-act="go"]'); await page.waitForTimeout(900); p("git →", await o.metin(`${UST} .hof-plan-title`)); await o.kapat(); }
    await page.click(".topbar .top-actions > .icon-button"); await page.waitForSelector(`${UST} .hof-alert-group`);
    p("zil", await page.$$eval(`${UST} .hof-alert-group`, g => g.map(x => x.innerText.replace(/\s+/g, " "))));
    await shot("1-zil");
    await page.click(`${UST} li:has-text("Avans Diğer") [data-pay]`); await page.waitForSelector(`${UST} [data-expense-pick]`);
    await shot("1-zil-tek");
    const adet = await page.$$eval(MODAL, n => n.length);
    p("zil üstünde pencere sayısı", adet, await o.kaydet());
    await page.waitForTimeout(1200);
    p("zil yenilendi mi", await page.$$eval(`${MODAL} .hof-alert-group`, g => g.map(x => x.innerText.replace(/\s+/g, " "))), "pil", await page.$$eval(".hof-payment-pill", n => n.map(x => x.innerText.replace(/\s+/g, " "))));
    await shot("1-zil-sonra");
    await o.kapat();
    await page.evaluate(() => void window.HOF.overview.openReports("vade")); await page.waitForSelector(`${UST} .hof-rep-vade`);
    p("vade", await page.$$eval(`${UST} .hof-rep-vade tbody tr[data-due-row]`, r => r.map(x => x.innerText.replace(/\s+/g, " "))));
    await page.fill(`${UST} [data-q]`, "Avans"); await page.waitForTimeout(900);
    await page.selectOption(`${UST} [data-field="direction"]`, "in"); await page.waitForTimeout(900);
    p("Yalnız Tahsil Edilecek'te avans", await page.$$eval(`${UST} .hof-rep-vade tbody tr[data-due-row]`, r => r.map(x => x.innerText.replace(/\s+/g, " "))));
    await page.selectOption(`${UST} [data-field="direction"]`, "avans"); await page.waitForTimeout(900);
    await page.click(`${UST} .hof-rep-vade tbody tr[data-due-row]`); await page.waitForTimeout(1000);
    p("satır tıklanınca", await o.metin(`${UST} .hof-plan-title`));
  });
  await o.adim("C2 silme-geri yükle alan alan", async () => {
    const id = await o.cari("Geri Dönen", "other");
    const e = (await o.sayfaIstek("POST", `${W}/accounts/${id}/entries`, { kind: "out", amount: "900", method: "cash", date: "2026-10-16", expense: true, expenseCode: "rent", note: "x" })).entryId;
    const al = () => Object.fromEntries(store.all("SELECT * FROM account_entries WHERE account_id=?", id).map(r => [r.id, { ...r }]));
    const a = al(); await must("sil", api.del(`${W}/accounts/${id}/entries/${e}`));
    const c = await must("çöp", api.get("/api/admin/trash")); await must("geri", api.post("/api/admin/trash/restore", { id: (c.items || c)[0].id }));
    const b = al(); for (const k of new Set([...Object.keys(a), ...Object.keys(b)])) for (const f of Object.keys(a[k] || b[k])) if (a[k]?.[f] !== b[k]?.[f]) p("fark", k === e ? "ödeme" : "karşılık", f, a[k]?.[f], "→", b[k]?.[f]);
  });
  await o.adim("C3 bağlantı uzun süre yok: Kaydet hata, tutar değiştir, yeniden Kaydet", async () => {
    const id = await o.cari("Uzun Kopuk", "other"); let kes = true, yaz = 0;
    await page.route("**/entries", async r => { if (r.request().method() !== "POST" || !kes) return r.continue(); if (!yaz++) await r.fetch(); await r.abort("connectionreset"); });
    await o.form(id); await o.doldur("amount", "1.500"); await page.click(`${UST} .hof-check:has([name="expense"])`);
    await page.click(`${UST} form button[type="submit"]`); await page.waitForTimeout(6000);
    p("hata", await o.metin(`${UST} .hof-form-error`), "istek", yaz, kisa(id)); kes = false;
    await o.doldur("amount", "1.600"); await page.click(`${UST} form button[type="submit"]`); await page.waitForTimeout(1500);
    p("1.600 ile yeniden", await o.metin(`${UST} .hof-form-error`), "| bildirim", await o.metin(".hof-toast"), kisa(id)); await shot("3-kopuk");
    await page.unroute("**/entries"); await o.kapat();
    const t = await o.cari("Kopuk Toplu", "other"), t2 = await o.cari("Kopuk Toplu 2", "other");
    await o.hareket(t, { kind: "out", amount: "700", date: "2026-10-20", method: "cash" }); await o.hareket(t2, { kind: "out", amount: "300", date: "2026-10-21", method: "cash" });
    kes = true; yaz = 0;
    await page.route("**/expense-offsets", async r => { if (!kes) return r.continue(); if (!yaz++) await r.fetch(); await r.abort("connectionreset"); });
    await page.evaluate(() => void window.HOF.accounts.writeExpense()); await page.waitForSelector(`${UST} [data-expense-pick]`);
    await page.click(`${UST} tr:has-text("Kopuk Toplu") [data-expense-pick]`); await page.click(`${UST} button[type="submit"]`); await page.waitForTimeout(6000);
    p("toplu hata", await o.metin(`${UST} .hof-form-error`), yaz, kisa(t), kisa(t2)); kes = false;
    await page.click(`${UST} tr:has-text("Kopuk Toplu 2") [data-expense-pick]`); await page.click(`${UST} button[type="submit"]`); await page.waitForTimeout(1800);
    p("ikinciyi de seçip yeniden", "bildirim", await o.metin(".hof-toast"), "| pencere", await o.metin(`${UST} [data-expense-pane]`), kisa(t), kisa(t2)); await shot("3-kopuk-toplu");
    await page.unroute("**/expense-offsets"); await o.kapat();
  });
  await o.adim("C4 görünüm 1440 / 1366 / 390", async () => {
    const uz = await o.cari("Ünlü Uzun Adlı Yapı Malzemeleri Sanayi ve Dış Ticaret Limited Şirketi", "supplier");
    await o.hareket(uz, { kind: "credit", amount: "3.000", date: "2026-10-01" });
    await o.sayfaIstek("POST", `${W}/accounts/${uz}/entries`, { kind: "out", amount: "12000", method: "cash", date: "2026-10-16", expense: true, expenseCode: "utilities", note: "elektrik ekim dönemi" });
    await o.hareket(uz, { kind: "out", amount: "123.456,78", date: "2026-10-20", method: "cash", note: "uzun açıklama: şantiye elektriği ve su aboneliği depozitosu" });
    for (const [w, h] of [[1440, 900], [1366, 768], [390, 844]]) {
      await page.setViewportSize({ width: w, height: h });
      const tas = () => page.evaluate(s => [...document.querySelectorAll(`${s} .hof-modal, ${s} .hof-modal *`)].filter(n => n.scrollWidth - n.clientWidth > 1 && getComputedStyle(n).overflowX !== "visible" && n.clientWidth).map(n => `${n.tagName}.${String(n.className).slice(0, 40)} +${n.scrollWidth - n.clientWidth}`).slice(0, 6), UST);
      await o.kart(uz); p(w, "kart taşma", await tas()); await shot(`4-kart-${w}`);
      const st = await page.$$eval(`${KART} .hof-plans-entries tbody tr button, ${KART} .hof-plans-entries tbody tr a`, n => [...new Set(n.map(x => { const s = getComputedStyle(x), b = x.getBoundingClientRect(); return `${x.innerText.trim()}|${s.fontFamily.slice(0, 12)}|${s.fontSize}|${s.fontWeight}|h${Math.round(b.height)}|${s.color}`; }))]); p("düğmeler", st);
      await o.form(uz); await page.click(`${UST} .hof-check:has([name="expense"])`); await o.doldur("amount", "200.000"); p(w, "form taşma", await tas()); await shot(`4-form-${w}`);
      await page.evaluate(s => document.querySelector(`${s} [data-expense-note]`)?.scrollIntoView({ block: "center" }), UST); await shot(`4-form-alt-${w}`);
      await o.kapat(); await page.evaluate(() => void window.HOF.accounts.writeExpense()); await page.waitForSelector(`${UST} [data-expense-pick]`); await page.waitForTimeout(400); p(w, "toplu taşma", await tas()); await shot(`4-toplu-${w}`);
      await o.kapat(); await page.evaluate(() => void window.HOF.overview.openReports("vade")); await page.waitForSelector(`${UST} .hof-rep-vade`); await page.waitForTimeout(400); p(w, "vade taşma", await tas()); await shot(`4-vade-${w}`);
      await o.kapat();
    }
    await page.setViewportSize({ width: 1366, height: 900 });
  });
  await o.adim("C5 personel (accounts.manage yok)", async () => {
    const admin = createClient(o.server.base); await admin.login("admin", ADMIN_PASSWORD);
    await createUser(o.server, admin, { username: "personel1" });
    const ctx = await o.browser.newContext({ viewport: { width: 1366, height: 900 }, locale: "tr-TR" }); const s = await ctx.newPage(); s.setDefaultTimeout(12000);
    await installPageClock(s, o.clock); await s.goto(`${o.server.base}/`); await s.fill("#hof-auth input[name=username]", "personel1"); await s.fill("#hof-auth input[name=password]", "Personel-2026!");
    await Promise.all([s.waitForEvent("load"), s.click('#hof-auth button[type="submit"]')]); await s.waitForSelector("#hof-sidecard", { timeout: 60000 }); await s.waitForTimeout(1500);
    await s.evaluate(v => void window.HOF.accounts?.open(v), bug); await s.waitForTimeout(1500);
    p("personel kart düğmeleri", await s.$$eval(`${KART} button, ${KART} a`, n => n.map(x => x.innerText.trim()).filter(Boolean))); await shot("5-personel", s);
    p("pil", await s.$$eval(".hof-payment-pill", n => n.map(x => x.innerText.replace(/\s+/g, " "))));
    await ctx.close();
  });
} finally { await o.bitir(); }
