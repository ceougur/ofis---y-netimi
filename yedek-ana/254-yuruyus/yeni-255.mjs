// 2.5.5'İN YENİLİKLERİ, EKRANDAN TEK AKIŞ (ana oturum; son aday). Sayılar ELLE hesaplanmıştır (ders 5, 59, 63):
//   01.10 satış 30.000 + KDV 6.000 · 02.10 36.000 tahsil · kira 8.000 üç ay ÜÇ AYRI YOLLA (05.10 kutu baştan, 05.11 sonradan Düzelt, 05.12 Karşılığını Yaz) → üçü de aynı çift, bakiye 0
//   10.11 satış 5.000 + 1.000, 10.12 İPTAL (ters kayıt 10.12) · 15.11 gider alışı 3.000 + 600, ödendi
//   → Kasa 36.000 − 24.000 − 3.600 = 8.400 · gider 27.000 · kâr 3.000 · Bilanço 8.400 + 600 = 6.000 + 3.000 = 9.000
//   05.01.2027 devir (KDV mahsubu: Ekim 6.000 öd., Kasım 1.000 − 600 = 400 öd., Aralık −1.000 → devreden 1.000), Ocak kirası 8.000 kutulu → Kasa 400
//   → 2027 gideri 8.000 · Bilanço 400 + 1.000 = 360 6.400 + geçen yıl kârı 3.000 − 8.000 = 1.400
// Kullanım: DEPO=<ağaç> EKRAN_DIR=<klasör> [DUR=<adım no>] node yeni-255.mjs
import fs, { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { createRequire } from "node:module";
import { pathToFileURL } from "node:url";
process.env.HUKUK_LICENSE_URL ||= "http://127.0.0.1:9";
const ROOT = path.resolve(process.env.DEPO);
const { chromium } = createRequire(path.join(ROOT, "package.json"))("playwright");
const imp = rel => import(pathToFileURL(path.join(ROOT, rel)).href);
const { createApp } = await imp("server/app.mjs");
const { buildXlsx } = await imp("server/lib/xlsx-write.mjs");
const { saat: akan } = await imp("test/fixtures/para-254-ortak.mjs");
const OUT = path.resolve(process.env.EKRAN_DIR);
fs.mkdirSync(OUT, { recursive: true });
const DUR = Number(process.env.DUR || 99);
const PASS = "Prova-Admin-2026!";
const saat = akan("2026-10-01");
const kok = mkdtempSync(path.join(process.env.TMPDIR || tmpdir(), "yeni-255-"));
const ac = () => createApp({ dataDir: path.join(kok, "data"), backupDir: path.join(kok, "backups"), logLevel: "warn", scheduleBackups: false, now: saat.now, env: { HUKUK_ADMIN_PASSWORD: PASS, HUKUK_DATASET_AUTOSYNC: "0" }, license: { enforce: false, machineId: "0".repeat(64) } });
// Servis yöneticisi benzetimi: program yeniden başlatma isteyince kapanır, 3 sn sonra aynı klasörlerle aynı kapıda açılır.
let app = null;
let kapi = 0;
let yenidenAcilis = 0;
const programiAc = async () => {
  app = ac();
  app.onRestartRequest(async () => { yenidenAcilis += 1; await app.close(); await new Promise(r => setTimeout(r, 3000)); await programiAc(); });
  ({ port: kapi } = await app.listen(kapi, "127.0.0.1"));
};
await programiAc();
const BASE = `http://127.0.0.1:${kapi}`;
const MODAL = ".hof-modal-backdrop.is-visible";
const TOP = `${MODAL}:nth-last-child(1 of ${MODAL})`;
const browser = await chromium.launch({ env: { ...process.env, LANG: "tr_TR.UTF-8" } });
const context = await browser.newContext({ viewport: { width: 1366, height: 900 }, locale: "tr-TR", deviceScaleFactor: 1 });
await context.addInitScript(() => document.addEventListener("DOMContentLoaded", () => document.head.appendChild(Object.assign(document.createElement("style"), { textContent: "#hof-license-bar,.hof-license-notice{display:none!important}" }))));
const page = await context.newPage();
page.setDefaultTimeout(15000);
const hatalar = [];
page.on("pageerror", e => hatalar.push(e.message));
let gecti = 0;
let kaldi = 0;
let no = 0;
const ok = (c, l) => { if (c) gecti += 1; else kaldi += 1; console.log(`  ${c ? "✓" : "✗"} ${l}`); return Boolean(c); };
const uyu = ms => new Promise(r => setTimeout(r, ms));
const shot = async (ad, tam = false) => { no += 1; await uyu(400); await page.screenshot({ path: path.join(OUT, `${String(no).padStart(2, "0")}-${ad}.png`), fullPage: tam }); };
const duz = s => String(s || "").replace(/\s+/g, " ").trim();
const metin = async sel => duz(await page.$eval(sel, n => n.innerText).catch(() => ""));
const gun = async g => { saat.gun(g); await context.clock.setFixedTime(saat.now()); };
const ust = () => page.locator(TOP);
const kapat = async () => {
  for (let i = 0; i < 6 && (await page.$(MODAL)); i += 1) { await page.keyboard.press("Escape"); await uyu(350); }
  if (await page.$(MODAL)) throw new Error(`pencere kapanmadı: ${(await metin(TOP)).slice(0, 200)}`);
};
const menu = async (eylem, bekle) => { await kapat(); await page.click(`#hof-sidecard [data-action="${eylem}"]`); await page.waitForSelector(`${TOP} ${bekle}`); await uyu(700); };
const yaz = async (sel, deger) => { await page.click(sel, { clickCount: 3 }); await page.keyboard.type(String(deger), { delay: 35 }); };
const giris = async () => {
  await page.goto(`${BASE}/`);
  await page.waitForSelector("#hof-auth input[name=username], #hof-sidecard, #hof-start");
  if (await page.$("#hof-auth input[name=username]")) {
    await page.fill("#hof-auth input[name=username]", "admin");
    await page.fill("#hof-auth input[name=password]", PASS);
    await Promise.all([page.waitForEvent("load"), page.click('#hof-auth button[type="submit"]')]);
  }
  await page.waitForSelector("#hof-start, #hof-sidecard", { timeout: 60000 });
};
const adim = async (n, ad, is) => {
  if (n > DUR) return;
  console.log(`\n■ ${n} ${ad}`);
  await is();
};
try {
  // ---------- cari, fatura, tahsilat ----------
  const formda = ad => `${TOP} .hof-form [name="${ad}"]`;
  const doldur = async degerler => {
    for (const [ad, deger] of Object.entries(degerler)) {
      const tur = await page.$eval(formda(ad), n => (n.tagName === "SELECT" ? "select" : n.type));
      if (tur === "select") await page.selectOption(formda(ad), deger);
      else if (tur === "date") await page.fill(formda(ad), deger);
      else await yaz(formda(ad), deger);
    }
  };
  const gonder = async () => { await page.click(`${TOP} .hof-form ~ * button[type="submit"], ${TOP} button[type="submit"]`); await uyu(900); };
  const bakiyeler = async () => {
    await menu("accounts", "tr[data-account]");
    return Object.fromEntries(await page.$$eval(`${TOP} tr[data-account]`, l => l.map(n => { const t = n.innerText.replace(/\s+/g, " ").trim(); return [(/(Deniz Yapı|Ada Market|Bora Elektrik)/.exec(t) || [t])[1] || t, t]; })));
  };
  const cariAc = async ad => {
    await menu("accounts", "tr[data-account]");
    await page.locator(`${TOP} tr[data-account]`, { hasText: ad }).first().click();
    await page.waitForFunction(([sel, a]) => (document.querySelector(sel)?.innerText || "").includes(a) && document.querySelector(`${sel} [data-entry="in"]`), [TOP, ad]);
    await uyu(900);
    return metin(TOP);
  };
  const faturaKes = async (kim, { qty, fiyat, taksit = null, vade = null, ad = "Danışmanlık Hizmeti" }) => {
    await menu("invoices", '[data-act="new"]');
    await page.click(`${TOP} [data-act="new"]`);
    await page.waitForSelector(`${TOP} [data-scenario="service_sale"]`);
    await page.click(`${TOP} [data-scenario="service_sale"]`);
    await page.waitForSelector(`${TOP} [data-lines]`);
    await page.click(`${TOP} [data-acc-query]`);
    await page.keyboard.type(kim, { delay: 40 });
    await page.waitForSelector(`${TOP} .hof-acc-picker li[data-id]`);
    await page.dispatchEvent(`${TOP} .hof-acc-picker li[data-id]`, "mousedown");
    await uyu(400);
    for (const [f, deger] of [["name", ad], ["qty", qty], ["unitPrice", fiyat]]) await yaz(`${TOP} [data-l="0"][data-f="${f}"]`, deger);
    await page.keyboard.press("Tab");
    await uyu(900);
    if (taksit) {
      await page.check(`${TOP} [data-rest="installments"]`);
      await page.waitForSelector(`${TOP} [data-payf="installments.count"]`);
      await yaz(`${TOP} [data-payf="installments.count"]`, taksit[0]);
      await page.fill(`${TOP} [data-payf="installments.firstDue"]`, taksit[1]);
    } else await page.fill(`${TOP} [data-payf="dueDate"]`, vade);
    await uyu(700);
    await shot(`fatura-${kim.split(" ")[0].toLowerCase()}`);
    await page.click(`${TOP} [data-act="issue"]`);
    await page.waitForSelector(`${TOP} [data-answer="yes"]`);
    console.log("    soru:", (await metin(TOP)).slice(0, 260));
    await page.click(`${TOP} [data-answer="yes"]`);
    await page.waitForSelector(`${TOP} .hof-inv-pills`, { timeout: 20000 });
    await uyu(900);
    return metin(TOP);
  };
  const tahsilat = async (kim, tutar, { fatura = null, resim = null } = {}) => {
    await cariAc(kim);
    await page.click(`${TOP} [data-entry="in"]`);
    await page.waitForSelector(`${TOP} [data-plain], ${formda("amount")}`);
    if (await page.$(`${TOP} [data-plain]`)) {
      const soru = await metin(TOP);
      console.log("    kart sorusu:", soru.slice(0, 300));
      if (resim) await shot(`${resim}-hangi-kart`);
      await page.click(`${TOP} [data-plain]`);
      await page.waitForSelector(formda("amount"));
    }
    await uyu(400);
    await yaz(formda("amount"), tutar);
    if (fatura) {
      const secenek = await page.$$eval(`${formda("invoiceId")} option`, l => l.map(n => ({ v: n.value, t: n.textContent.trim() })));
      console.log("    Kapatılacak Fatura:", secenek.map(x => x.t).join(" | "));
      const s = secenek.find(x => x.v && fatura.test(x.t));
      ok(Boolean(s), `Kapatılacak Fatura listesinde: ${s?.t}`);
      if (s) await page.selectOption(formda("invoiceId"), s.v);
    }
    if (resim) await shot(`${resim}-formu`);
    await page.keyboard.press("Tab");
    await gonder();
    for (let i = 0; i < 3 && (await page.$(`${TOP} [data-answer]`)); i += 1) { console.log("    soru:", (await metin(TOP)).slice(0, 260)); await page.click(`${TOP} [data-answer="yes"]`); await uyu(800); }
    await uyu(700);
    return metin(TOP);
  };
  const kasa = async () => {
    await menu("cash", ".hof-cash-table, [data-add]");
    await uyu(500);
    return metin(TOP);
  };
  const yonetim = async (ek = "") => { await page.goto("about:blank"); await page.goto(`${BASE}/admin.html${ek}`); await page.waitForSelector("#adm-period-status", { state: "attached", timeout: 60000 }); if (!ek) await page.click('.adm-tabs [data-tab="system"]'); await uyu(2500); };
  // ---------- 2.5.5 adımları ----------
  const yeniCari = async (ad, tur, tel) => {
    await menu("accounts", '[data-act="new"]');
    await page.click(`${TOP} [data-act="new"]`);
    await page.waitForSelector(formda("name"));
    await yaz(formda("name"), ad);
    await page.selectOption(formda("type"), tur);
    await yaz(formda("phone"), tel);
    await gonder();
    await page.waitForFunction(sel => !document.querySelector(`${sel} .hof-form [name="openingBalance"]`), TOP);
    await uyu(500);
  };
  const evetler = async () => { for (let i = 0; i < 3 && (await page.$(`${TOP} [data-answer="yes"]`)); i += 1) { console.log("    soru:", (await metin(TOP)).slice(0, 400)); await page.click(`${TOP} [data-answer="yes"]`); await uyu(900); } };
  const KUTU = `${TOP} .hof-check:has([name="expense"])`;
  const NOT = `${TOP} [data-expense-note]`;
  const odeme = async (kim, tutar, { gider = null, fatura = false, resim = null } = {}) => {
    await cariAc(kim);
    await page.click(`${TOP} [data-entry="out"]`);
    await page.waitForSelector(formda("amount"));
    await uyu(500);
    await yaz(formda("amount"), tutar);
    await page.keyboard.press("Tab");
    await uyu(900);
    if (gider) {
      console.log("    kutusuz cümle:", await metin(NOT));
      await page.click(KUTU);
      await page.selectOption(formda("expenseCode"), gider);
      await uyu(900);
    }
    console.log("    cümle:", await metin(NOT));
    if (fatura) {
      const s = await page.$$eval(`${formda("invoiceId")} option`, l => l.map(n => ({ v: n.value, t: n.textContent.trim() })));
      console.log("    Kapatılacak Fatura:", s.map(x => x.t).join(" | "));
      await page.selectOption(formda("invoiceId"), s.find(x => x.v).v);
      await uyu(500);
    }
    if (resim) await shot(resim);
    await gonder(); await evetler(); await uyu(700);
    return metin(TOP);
  };
  const vt = (sql, ...p) => app.store.all(sql, ...p);
  const satirlar = ad => vt("SELECT e.kind, e.amount, e.date FROM account_entries e JOIN accounts a ON a.id = e.account_id WHERE a.name = ? ORDER BY e.date, e.rowid", ad).map(r => `${r.kind} ${r.amount} ${r.date}`);
  const esit = (a, b, ad) => ok(JSON.stringify(a) === JSON.stringify(b), `${ad}: ${JSON.stringify(a)}${JSON.stringify(a) === JSON.stringify(b) ? "" : ` (beklenen ${JSON.stringify(b)})`}`);
  const kisiBakiye = async ad => { await menu("accounts", "tr[data-account]"); return duz(await page.locator(`${TOP} tr[data-account]`, { hasText: ad }).first().innerText()); };

  await adim(1, "01.10: başlangıç, üç cari", async () => {
    await gun("2026-10-01"); await giris(); await uyu(1200);
    const dosya = path.join(kok, "portfoy.xlsx");
    fs.writeFileSync(dosya, buildXlsx([{ name: "Portföy", columns: ["Emlak Tipi", "Müşteri", "Telefon"], rows: [{ "Emlak Tipi": "Satılık Daire", "Müşteri": "Ada Market", Telefon: "0500 111 22 33" }] }], { title: "Portföy" }));
    await (await page.$("#hof-start .hof-drop input[type=file]")).setInputFiles(dosya);
    await page.waitForSelector(`${MODAL} .hof-mapping`);
    await Promise.all([page.waitForEvent("load"), page.click(`${MODAL} [data-mode="replace"]`)]);
    await page.waitForSelector("#hof-sidecard", { timeout: 60000 });
    await page.waitForFunction(() => /Veriniz hazır/.test(document.body.innerText), null, { timeout: 60000 });
    await uyu(700);
    await ust().getByRole("button", { name: "Genel ile Devam Et", exact: true }).click();
    await page.waitForFunction(sel => !document.querySelector(sel), MODAL, { timeout: 20000 });
    await uyu(1500);
    await yeniCari("Ada Market", "customer", "0500 111 22 33");
    await yeniCari("Kaya Emlak", "other", "0532 123 45 67");
    await yeniCari("Toptan Gıda", "supplier", "0532 111 22 33");
    esit(vt("SELECT name, type FROM accounts ORDER BY name").map(r => `${r.name} ${r.type}`), ["Ada Market customer", "Kaya Emlak other", "Toptan Gıda supplier"], "üç cari");
  });
  await adim(2, "01.10 satış 36.000, 02.10 tahsilat, 05.10 kira — kutu BAŞTAN işaretli", async () => {
    ok(/36\.000,00/.test(await faturaKes("Ada Market", { qty: 1, fiyat: 30000, vade: "2026-10-15" })), "satış faturası 36.000");
    await gun("2026-10-02"); await giris(); await uyu(1200); await kapat();
    await tahsilat("Ada Market", 36000, { fatura: /./ });
    await gun("2026-10-05"); await giris(); await uyu(1200); await kapat();
    const k = await odeme("Kaya Emlak", 8000, { gider: "rent", resim: "kira-ekim-kutulu" });
    console.log("    kart:", k.slice(0, 700));
    await shot("kaya-karti-ekim");
    esit(satirlar("Kaya Emlak").sort(), ["credit 8000 2026-10-05", "out 8000 2026-10-05"], "Ekim kirası: ödeme + karşılığı");
  });
  await adim(3, "05.11 kira kutusuz, sonra Düzelt ile işaretlenir; 10.11 ikinci satış; 15.11 gider alışı ve ödemesi", async () => {
    await gun("2026-11-05"); await giris(); await uyu(1200); await kapat();
    const k = await odeme("Kaya Emlak", 8000, { resim: "kira-kasim-kutusuz" });
    console.log("    kutusuz kart:", k.slice(0, 500));
    ok(/8\.000,00/.test(await kisiBakiye("Kaya Emlak")), `kutusuz ödemeden sonra Kaya bize borçlu: ${await kisiBakiye("Kaya Emlak")}`);
    await cariAc("Kaya Emlak");
    const id = vt("SELECT e.id FROM account_entries e JOIN accounts a ON a.id = e.account_id WHERE a.name = 'Kaya Emlak' AND e.kind = 'out' AND e.date = '2026-11-05'")[0].id;
    await page.click(`${TOP} [data-edit-entry="${id}"][title="Düzelt"]`);
    await page.waitForSelector(formda("amount")); await uyu(700);
    await page.click(KUTU);
    await page.selectOption(formda("expenseCode"), "rent"); await uyu(1000);
    console.log("    düzeltme cümlesi:", await metin(NOT));
    await shot("kira-kasim-duzelt");
    await gonder(); await evetler(); await uyu(700);
    esit(satirlar("Kaya Emlak").slice(2), ["out 8000 2026-11-05", "credit 8000 2026-11-05"], "Kasım kirası sonradan işaretlenince Ekim'inkiyle aynı çift");
    await gun("2026-11-10"); await giris(); await uyu(1200); await kapat();
    ok(/6\.000,00/.test(await faturaKes("Ada Market", { qty: 1, fiyat: 5000, vade: "2026-12-10", ad: "Bakım Hizmeti" })), "ikinci satış 6.000");
    await gun("2026-11-15"); await giris(); await uyu(1200); await kapat();
    await menu("invoices", '[data-act="new"]');
    await page.click(`${TOP} [data-act="new"]`);
    await page.click(`${TOP} [data-scenario="expense_purchase"]`);
    await page.waitForSelector(`${TOP} [data-lines]`);
    await page.click(`${TOP} [data-acc-query]`);
    await page.keyboard.type("Toptan", { delay: 50 });
    await page.waitForSelector(`${TOP} .hof-acc-picker li[data-id]`);
    await page.dispatchEvent(`${TOP} .hof-acc-picker li[data-id]`, "mousedown"); await uyu(400);
    await yaz(`${TOP} input[data-f="number"]`, "TG-101");
    for (const [f, deger] of [["name", "Kırtasiye"], ["qty", 1], ["unitPrice", 3000]]) await yaz(`${TOP} [data-l="0"][data-f="${f}"]`, deger);
    await page.keyboard.press("Tab"); await uyu(900);
    await shot("gider-alisi");
    await page.click(`${TOP} [data-act="issue"]`); await uyu(1200); await evetler(); await uyu(900);
    await odeme("Toptan Gıda", 3600, { fatura: true, resim: "toptan-odeme" });
    esit(satirlar("Toptan Gıda").filter(x => x.startsWith("out")), ["out 3600 2026-11-15"], "Toptan Gıda ödemesi (kutusuz, faturaya)");
    ok(/0,00|Kapalı/.test(await kisiBakiye("Toptan Gıda")), `Toptan Gıda kapandı: ${await kisiBakiye("Toptan Gıda")}`);
  });
  await adim(4, "05.12 kira kutusuz, Karşılığını Yaz ile; 10.12 ikinci satış İPTAL", async () => {
    await gun("2026-12-05"); await giris(); await uyu(1200); await kapat();
    await odeme("Kaya Emlak", 8000);
    const id = vt("SELECT e.id FROM account_entries e JOIN accounts a ON a.id = e.account_id WHERE a.name = 'Kaya Emlak' AND e.kind = 'out' AND e.date = '2026-12-05'")[0].id;
    await cariAc("Kaya Emlak");
    await page.click(`${TOP} [data-write-expense="${id}"]`); await uyu(1200);
    console.log("    Karşılığını Yaz:", (await metin(TOP)).slice(0, 700));
    if (await page.$(`${TOP} [data-expense-type="0"]`)) await page.selectOption(`${TOP} [data-expense-type="0"]`, "rent");
    else if (await page.$(formda("expenseCode"))) await page.selectOption(formda("expenseCode"), "rent");
    await uyu(500); await shot("karsiligini-yaz");
    await page.click(`${TOP} form button[type="submit"], ${TOP} button[type="submit"]`); await uyu(1200); await evetler();
    esit(satirlar("Kaya Emlak").slice(4), ["out 8000 2026-12-05", "credit 8000 2026-12-05"], "Aralık kirası Karşılığını Yaz ile de aynı çift");
    const b = await kisiBakiye("Kaya Emlak");
    ok(/₺24\.000,00 ₺24\.000,00 ₺0,00/.test(b), `Kaya bakiyesi 0 (24.000 / 24.000 / 0): ${b}`);
    await shot("cari-listesi-aralik");
    await cariAc("Kaya Emlak");
    console.log("    kart hareketleri:\n      " + (await page.$$eval(`${TOP} .hof-plans-entries tbody tr`, l => l.map(n => [...n.children].map(c => c.innerText.replace(/\s+/g, " ").trim()).join(" ; ")))).join("\n      "));
    await page.evaluate(s => document.querySelector(`${s} .hof-plans-entries`)?.scrollIntoView({ block: "center" }), TOP); await shot("kaya-karti-uc-ay");
    await gun("2026-12-10"); await giris(); await uyu(1200); await kapat();
    await menu("invoices", '[data-act="new"]');
    await page.locator(`${TOP} tbody tr`, { hasText: "6.000,00" }).filter({ hasNotText: "36.000,00" }).first().click();
    await page.waitForSelector(`${TOP} [data-act="cancel"]`); await uyu(600);
    await page.click(`${TOP} [data-act="cancel"]`);
    await page.waitForSelector(formda("reason")).catch(() => page.waitForSelector(`${TOP} [name="reason"]`)); await uyu(600);
    console.log("    İptal Et:", (await metin(TOP)).slice(0, 700));
    await shot("fatura-iptal-penceresi");
    await yaz(`${TOP} [name="reason"]`, "Müşteri vazgeçti");
    await page.click(`${TOP} button[type="submit"]`); await uyu(1500); await evetler(); await uyu(700);
    console.log("    iptal sonrası kart:", (await metin(TOP)).slice(0, 700));
    await shot("fatura-iptal-edildi");
    esit(vt("SELECT status, cancel_date AS gun FROM invoices WHERE kind = 'sale' ORDER BY rowid").map(r => `${r.status} ${r.gun || "-"}`).slice(-1), ["cancelled 2026-12-10"], "iptal günü");
    const a = await kisiBakiye("Ada Market");
    ok(/₺36\.000,00 ₺36\.000,00 ₺0,00/.test(a), `Ada'nın borcu yok (36.000 / 36.000 / 0): ${a}`);
    ok(/8\.400,00/.test(await kasa()), "Kasa 8.400 (36.000 − 3 × 8.000 − 3.600)");
    await shot("kasa-aralik");
  });
  const mali = async (id, resim) => {
    await kapat();
    await page.click('#hof-sidecard [data-action="analytics"]');
    await page.waitForSelector(`${TOP} .hof-rep-tab[data-tab="all"]`);
    await page.click(`${TOP} .hof-rep-tab[data-tab="all"]`);
    await page.waitForSelector(`${TOP} [data-rc-list] [data-report="${id}"]`);
    await page.click(`${TOP} [data-rc-list] [data-report="${id}"]`);
    await uyu(2500);
    if (/Defter Türü/.test(await metin(TOP)) && !(await page.$(`${TOP} [data-rc-main]`))) {
      console.log("    Defter Türü sorusu:", (await metin(TOP)).slice(0, 500));
      await shot("defter-turu-sorusu");
      const s = await page.$(`${TOP} select`); if (s) await s.selectOption("balance");
      await page.click(`${TOP} button[type="submit"]`); await uyu(2500);
    }
    await shot(resim, true);
    const m = await metin(`${TOP} [data-rc-main]`);
    console.log(`    ${id}:`, m.slice(0, 2600));
    return m;
  };
  await adim(5, "10.12: Gelir Tablosu, Bilanço, Büyük Defter, KDV Özeti (elle hesap)", async () => {
    const g = await mali("gelir-tablosu", "gelir-tablosu-2026");
    ok(/30\.000,00/.test(g) && /27\.000,00/.test(g), "Gelir Tablosu: net satış 30.000, gider 27.000 (3 × 8.000 + 3.000)");
    ok(/(Dönem|Net)[^₺]*(Kâr|Kar)[^₺]*₺3\.000,00/i.test(g), "dönem kârı 3.000");
    const b = await mali("bilanco", "bilanco-2026");
    ok(/8\.400,00/.test(b) && /Aktif[^₺]*₺9\.000,00/i.test(b) && /Pasif[^₺]*₺9\.000,00/i.test(b), "Bilanço: Kasa 8.400, Aktif = Pasif = 9.000 (Kasa 8.400 + 191 600 = 391 6.000 + kâr 3.000)");
    await mali("kdv-ozeti", "kdv-ozeti-2026");
    await mali("buyuk-defter", "buyuk-defter-2026");
  });
  const DEV = "#adm-devir";
  await adim(6, "05.01.2027: Yıl Sonu Devri (üç ayın KDV mahsubu sihirbazın bağlantısından)", async () => {
    await gun("2027-01-05"); await giris(); await uyu(1200); await kapat();
    await yonetim("#devir");
    await page.click(`${DEV} [data-devir-basla]`);
    for (const a of [1, 2, 3, 4]) {
      if (a === 2) {
        const kart = `${DEV} [data-devir-neden="durdurur"]`;
        await page.waitForSelector(`${kart} [data-devir-git="tax:vat-offset"]`, { timeout: 90000 }); await uyu(700);
        console.log("    durduran:", (await page.$$eval(kart, l => l.map(n => n.innerText.replace(/\s+/g, " ").trim()))).join(" || "));
        await shot("devir-durdu-kdv", true);
        const [sekme] = await Promise.all([page.context().waitForEvent("page"), page.click(`${kart} [data-devir-git="tax:vat-offset"]`)]);
        await sekme.waitForSelector(`${TOP} [data-vat-month]`, { timeout: 60000 }); await uyu(1500);
        for (const ay of ["2026-10", "2026-11", "2026-12"]) {
          await sekme.selectOption(`${TOP} [data-vat-month]`, ay); await uyu(1500);
          console.log(`    KDV ${ay}:`, (await sekme.$eval("[data-vat-root]", n => n.innerText.replace(/\s+/g, " ").trim())).slice(0, 700));
          await sekme.click(`${TOP} [data-vat-create]`);
          await sekme.waitForSelector(`${TOP} [data-answer="yes"]`);
          console.log("    soru:", (await sekme.$eval(TOP, n => n.innerText.replace(/\s+/g, " ").trim())).slice(0, 400));
          await sekme.click(`${TOP} [data-answer="yes"]`); await uyu(2500);
        }
        await sekme.screenshot({ path: `${process.env.EKRAN_DIR}/kdv-mahsup-uc-ay.png` });
        await sekme.close();
        await page.click(`${DEV} [data-devir-yeniden]`);
      }
      await page.waitForSelector(`${DEV} [data-devir-sihirbaz][data-adim="${a}"] [data-devir-ileri]:not([disabled])`, { timeout: 90000 }); await uyu(700);
      console.log(`    adım ${a}:`, (await metin(`${DEV} [data-devir-sihirbaz]`)).slice(0, 1200));
      await page.evaluate(() => document.querySelector("#adm-devir")?.scrollIntoView({ block: "start" }));
      await shot(`devir-adim-${a}`, a === 4);
      await page.click(`${DEV} [data-devir-ileri]`);
    }
    await page.waitForSelector(`${DEV} [data-devir-sihirbaz][data-adim="5"]`); await uyu(700);
    await page.click(`${DEV} [data-devir-sihirbaz][data-adim="5"] [data-devir-ileri]`);
    await page.waitForSelector(`${DEV} [data-devir-sonuc]`, { timeout: 240000 }); await uyu(900);
    const r = await metin(`${DEV} [data-devir-sonuc]`);
    ok(/2026 yılı 31\.12\.2026 tarihinde devredildi/.test(r), `sonuç: ${r.slice(0, 500)}`);
    await shot("devir-sonuc");
  });
  await adim(7, "05.01.2027: Ocak kirası kutulu, yeni yılın Gelir Tablosu ve Bilançosu, Mutabakat Testi", async () => {
    await giris(); await uyu(1500); await kapat();
    ok(/8\.400,00/.test(await kasa()), "yeni yıl Kasa 8.400 ile açıldı");
    await odeme("Kaya Emlak", 8000, { gider: "rent", resim: "kira-ocak-kutulu" });
    esit(satirlar("Kaya Emlak").filter(x => x.endsWith("2027-01-05")).sort(), ["credit 8000 2027-01-05", "out 8000 2027-01-05"], "Ocak kirası devirden sonra da aynı çift");
    const b0 = await kisiBakiye("Kaya Emlak");
    ok(/₺8\.000,00 ₺8\.000,00 ₺0,00/.test(b0), `Kaya bakiyesi 0 (8.000 / 8.000 / 0): ${b0}`);
    ok(/₺400,00/.test(await kasa()), "Kasa 400");
    const g = await mali("gelir-tablosu", "gelir-tablosu-2027");
    ok(/Net Satışlar ₺0,00 Dönem Net Kârı \(Zararı\) -₺8\.000,00/.test(g) && /Net Satışlar ₺30\.000,00 ₺0,00/.test(g) && /Faaliyet Giderleri \(−\) ₺27\.000,00 ₺8\.000,00/.test(g), "2027 Gelir Tablosu: bu yıl satış 0, gider 8.000; önceki dönem sütununda 30.000 ve 27.000");
    const b = await mali("bilanco", "bilanco-2027");
    ok(/Aktif[^₺]*₺1\.400,00/i.test(b) && /Pasif[^₺]*₺1\.400,00/i.test(b) && /3\.000,00/.test(b), "Bilanço: Aktif = Pasif = 1.400 (Kasa 400 + devreden KDV 1.000 = 360 6.400 + geçen yıl kârı 3.000 − 8.000)");
    await yonetim();
    await page.waitForFunction(() => (document.querySelector("#adm-integrity-status")?.textContent || "").trim().length > 5, null, { timeout: 60000 }).catch(() => {});
    await uyu(2500);
    const m = await metin("#adm-integrity-status");
    ok(/tutarlı|sorun yok|uyumlu|farksız/i.test(m), `Mutabakat Testi: ${m.slice(0, 500)}`);
    await shot("mutabakat-testi");
  });
} catch (e) {
  kaldi += 1;
  console.log("  ✗ beklenmeyen hata:", (e?.stack || String(e)).slice(0, 900));
  await shot("hata").catch(() => {});
  console.log("    ekranda:", (await metin(TOP)).slice(0, 700));
} finally {
  if (hatalar.length) { kaldi += 1; console.log("  ✗ sayfa hatası:", hatalar.join(" | ").slice(0, 500)); }
  await browser.close().catch(() => {});
  await app.close().catch(() => {});
  fs.rmSync(kok, { recursive: true, force: true });
}
console.log(`yeni-255: ${gecti} denetim geçti, ${kaldi} başarısız`);
process.exit(kaldi ? 1 : 0);
