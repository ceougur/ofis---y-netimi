import { KART, MODAL, UST, W, ortam } from "./ortak.mjs";
const o = await ortam("b-hiz");
const { api, must, store, shot } = o;
const p = (...a) => console.log("   ", ...a.map(x => (typeof x === "string" ? x : JSON.stringify(x))));
const NOT = `${UST} [data-expense-note]`;
const kisa = id => store.all("SELECT kind,amount,date,source,gl_reason g,expense_open_minor a,method m,invoice_id<>'' inv FROM account_entries WHERE account_id=? ORDER BY rowid", id).map(r => `${r.kind}:${r.amount}:${r.date}/${r.m}${r.source ? "/" + r.source : ""}${r.g ? "/" + r.g : ""}${r.a >= 0 ? "/A" + r.a : ""}${r.inv ? "/fat" : ""}`);
await must("kasa", api.post(`${W}/cash/opening`, { amount: "900.000", date: "2026-10-01" }));
await must("banka", api.post(`${W}/bank/accounts`, { bankName: "Ziraat Bankası", name: "Ana TL", kind: "demand", useCheque: true, useNote: true, usePos: true, opening: { date: "2026-10-01", amount: "100.000", confirmed: true } }));
const alis = async (id, no, tutar, gun) => (await must("alış", api.post(`${W}/invoices`, { kind: "purchase", number: no, accountId: id, issueDate: gun, lines: [{ name: "Mal", qty: 1, unitPrice: String(tutar), vatRate: 0 }], payment: { rest: "open" } }))).id;
try {
  const page = await o.giris();
  const isaret = (n = "expense") => page.click(`${UST} .hof-check:has([name="${n}"])`);
  const durum = async ad => p(ad.padEnd(26), "kutu", await o.gorunur("expense"), await o.deger("expense"), "tür", await o.gorunur("expenseCode"), await o.deger("expenseCode"), "hep", await o.gorunur("expenseDefault"), await o.deger("expenseDefault"), "| not:", await o.metin(NOT), "| fifo:", (await o.metin(`${UST} [data-fifo-note]`)).slice(0, 30));
  await o.adim("B1 kutu işaretli + fatura seç + kaldır + yöntem klavyeyle hızlı", async () => {
    const id = await o.cari("Hız Tedarik", "supplier");
    const f = await alis(id, "HT-1", 3000, "2026-10-20");
    await o.form(id);
    await durum("açılış");
    await o.doldur("amount", "12.000"); await isaret(); await page.selectOption(`${UST} [name="expenseCode"]`, "rent"); await durum("işaretli");
    await page.selectOption(`${UST} [name="invoiceId"]`, f); await durum("fatura seçildi");
    await page.selectOption(`${UST} [name="invoiceId"]`, ""); await durum("fatura kaldırıldı");
    await page.focus(`${UST} [name="method"]`);
    for (let i = 0; i < 3; i += 1) { await page.keyboard.press("ArrowDown"); await page.waitForTimeout(80); await durum(`ok ${await o.deger("method")}`); }
    await page.keyboard.press("Home"); await durum(`ev ${await o.deger("method")}`);
    // tarih hızlı değişimi, sonra hemen kaydet (0,7 sn dolmadan)
    await page.focus(`${UST} [name="date"]`); await o.yaz("10162026"); await durum("tarih yazıldı, hemen");
    await page.waitForTimeout(1100); await durum("1,1 sn sonra");
    await page.focus(`${UST} [name="date"]`); await o.yaz("11012026");
    await o.page.keyboard.press("Enter"); await page.waitForTimeout(1500);
    p("Enter ile kayıt", (await o.metin(".hof-toast")), kisa(id), await o.bakiye(id));
  });
  await o.adim("B2 fatura seçili → çek / senet → nakit; açılıştan önce Tab sırası", async () => {
    const id = await o.cari("Sıra Diğer", "other");
    await alis(id, "SD-1", 500, "2026-10-20");
    await o.form(id);
    await isaret();
    await page.focus(`${UST} [name="amount"]`);
    const sira = [];
    for (let i = 0; i < 12; i += 1) { await page.keyboard.press("Tab"); sira.push(await page.evaluate(() => document.activeElement?.name || document.activeElement?.innerText?.slice(0, 20) || document.activeElement?.tagName)); }
    p("Tab sırası", sira.filter((x, i) => x !== sira[i - 1]));
    await shot("2-form");
  });
  await o.adim("B3 çift tıklama, çift Enter, yavaş yanıt", async () => {
    const id = await o.cari("Çift Tık", "other");
    await page.route("**/entries", async route => { if (route.request().method() === "POST") await new Promise(r => setTimeout(r, 900)); await route.continue(); });
    await o.form(id);
    await o.doldur("amount", "1.000"); await isaret();
    await page.dblclick(`${UST} form button[type="submit"]`); await page.keyboard.press("Enter");
    await page.waitForTimeout(2200);
    p("dblclick", kisa(id));
    await o.form(id);
    await o.doldur("amount", "2.000"); await isaret();
    await page.focus(`${UST} [name="amount"]`); await page.keyboard.press("Enter"); await page.keyboard.press("Enter"); await page.keyboard.press("Escape"); await page.waitForTimeout(150);
    p("Esc sonrası pencere", await o.metin(`${UST} .hof-modal-title`), await o.metin(`${UST} .hof-modal-text`));
    await page.waitForTimeout(2200);
    p("çift Enter + Esc", kisa(id), await o.metin(".hof-toast"));
    await page.unroute("**/entries");
  });
  await o.adim("B4 yanıt düşer (sunucu yazdı, istemci görmedi) → yeniden Kaydet; tutarı değiştirip yeniden Kaydet", async () => {
    const id = await o.cari("Düşen Yanıt", "other");
    let kez = 0;
    await page.route("**/entries", async route => { if (route.request().method() !== "POST" || kez++) return route.continue(); await route.fetch(); await route.abort("connectionreset"); });
    await o.form(id);
    await o.doldur("amount", "1.500"); await isaret();
    await page.click(`${UST} form button[type="submit"]`); await page.waitForTimeout(1500);
    p("1. hata", await o.metin(`${UST} .hof-form-error`), kisa(id));
    if (await page.$(`${UST} form button[type="submit"]`)) { p("2. bildirim", await o.kaydet().catch(e => `KAPANMADI: ${e.message.slice(0, 60)}`), kisa(id)); }
    await page.unroute("**/entries"); await o.kapat();
    // toplu pencere
    const t = await o.cari("Düşen Toplu", "other"), t2 = await o.cari("Düşen Toplu 2", "other");
    await o.hareket(t, { kind: "out", amount: "700", date: "2026-10-20", method: "cash" });
    await o.hareket(t2, { kind: "out", amount: "300", date: "2026-10-21", method: "cash" });
    kez = 0;
    await page.route("**/expense-offsets", async route => { if (kez++) return route.continue(); await route.fetch(); await route.abort("connectionreset"); });
    await page.evaluate(() => void window.HOF.accounts.writeExpense());
    await page.waitForSelector(`${UST} [data-expense-pick]`);
    await page.click(`${UST} [data-expense-pick="0"]`);
    await page.click(`${UST} button[type="submit"]`); await page.waitForTimeout(1500);
    p("toplu 1. hata", await o.metin(`${UST} .hof-form-error`), kisa(t), kisa(t2));
    // kullanıcı ikinci kalemi de seçip yeniden basar
    await page.click(`${UST} [data-expense-pick="1"]`);
    await page.click(`${UST} button[type="submit"]`); await page.waitForTimeout(1500);
    p("toplu 2.", await o.metin(".hof-toast"), "| pencere:", await o.metin(`${UST} [data-expense-pane]`), kisa(t), kisa(t2));
    await shot("4-toplu-dusen");
    await page.unroute("**/expense-offsets");
  });
  await o.adim("B5 form açıkken başka kullanıcı 4.000 borç yazar; hatalı istek; varsayılanla dokunmadan yeni", async () => {
    const id = await o.cari("Araya Giren", "other");
    await o.form(id);
    await o.doldur("amount", "10.000"); await isaret();
    p("not", await o.metin(NOT));
    await o.hareket(id, { kind: "credit", amount: "4.000", date: "2026-11-01" });
    p("bildirim", await o.kaydet(), kisa(id), await o.bakiye(id));
    // varsayılan + kart + banka
    await o.sayfaIstek("POST", `${W}/accounts/${id}/entries`, { kind: "out", amount: "350", method: "cash", date: "2026-10-17", expense: true, expenseCode: "fuel", expenseDefault: true });
    await o.form(id); await durum("varsayılanlı açılış");
    await page.selectOption(`${UST} [name="method"]`, "bank"); await page.waitForTimeout(300); await durum("havale");
    await o.doldur("amount", "123,45"); await shot("5-havale");
    p("havale bildirim", await o.kaydet(), kisa(id).slice(-2));
    await o.form(id);
    await page.selectOption(`${UST} [name="method"]`, "cheque"); await durum("çek");
    await o.doldur("amount", "640"); await o.doldur("note", "Kasım kirası"); await o.tarih("date", "2026-10-28");
    await page.click(`${UST} form button[type="submit"]`); await page.waitForTimeout(900);
    p("çek penceresi", await o.metin(`${UST} .hof-modal-title`), "tutar", await o.deger("amount"), "veriliş", await o.deger("issueDate"), "vade", await o.deger("dueDate"), "açıklama", await o.deger("note"), "| kutu:", await o.deger("expense"), "|", await o.metin(`${UST} .hof-modal-text`));
    await shot("5-cek");
    await o.kapat();
    // yalnız "hep" kutusuna dokunup Düzelt
    const e = store.get("SELECT id FROM account_entries WHERE account_id=? AND kind='out' AND amount=350", id).id;
    await o.form(id, { entry: e }); await isaret("expenseDefault"); await o.kaydet();
    p("hep kaldırıldı", store.get("SELECT expense_default d FROM accounts WHERE id=?", id));
  });
  await o.adim("B6 FIFO notu ile gider satırı çelişir mi: borç 01.11, ödeme tarihi 16.10 (işaretsiz)", async () => {
    const id = await o.cari("Sonraki Borç", "supplier");
    await o.hareket(id, { kind: "credit", amount: "3.000", date: "2026-11-01" });
    await o.form(id); await o.doldur("amount", "3.000"); await o.tarih("date", "2026-10-16");
    p("not:", await o.metin(NOT), "|| fifo:", await o.metin(`${UST} [data-fifo-note]`));
    await shot("6-iki-cumle");
    p("bildirim", await o.kaydet(), kisa(id), await o.bakiye(id));
    p("kart", await o.kartSatirlari(), "takvim kalemi", (await o.sayfaIstek("GET", `${W}/dues`)).items.filter(i => i.accountId === id).length);
  });
  p("mutabakat", (await must("m", api.get(`${W}/ledger/integrity`))).ok);
} finally { await o.bitir(); }
