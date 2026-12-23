// GÜNLÜK İŞ YÜRÜYÜŞÜ (ana oturum; 2.5.4 son adayı): sıfırdan, tek akışta, hepsi EKRANDAN ve görünen adlarla (düğme / alan adı); sayılar aşağıda ELLE hesaplanmıştır (ders 5).
// Kullanım: DEPO=<ağaç> EKRAN_DIR=<klasör> [DUR=<adım no>] node gunluk-254.mjs     (tarayıcı: PLAYWRIGHT_BROWSERS_PATH)
//
// BEKLENEN (elle; KDV % 20):
//   01.12  Deniz Yapı    satış faturası 3 × 250 + KDV = 900, 3 taksit × 300 (01.02, 01.03, 01.04)   → kart A 900
//          Ada Market    satış faturası 1.000 + KDV = 1.200, açık hesap, vade 15.12
//          Bora Elektrik satış faturası 500 + KDV = 600, açık hesap, vade 10.12
//   05.12  Deniz 600 nakit (kart seçmeden) · Ada 400 nakit (Kapatılacak Fatura)                     → kasa 1.000
//   20.12  Deniz         satış faturası 2 × 250 + KDV = 600, 2 taksit × 300 (15.01, 15.02)          → kart B 600; bakiyeler 900 / 800 / 600 = 2.300
//          Ada 800 Şüpheli Alacağa Al; Bora'nın gecikmişi 600 (WhatsApp metninde 600)
//   05.01  Yıl Sonu Devri (ekrandan); bakiyeler, kasa ve gecikmişler aynı
//   20.01  Deniz gecikmiş 300 (kart B'nin 15.01'i; 600 yalnız o gün var olan kart A'yı kapatır), Ada gecikmiş 0 (şüpheli), Bora 600
//          Ada 200 nakit (Kapatılacak Fatura: geçen yılın faturası) → bakiye ve şüpheli 600 · Deniz 300 nakit (Taksit Dışı) → gecikmiş 0, bakiye 600 → kasa 1.500
//   22.01  Devri Yenile: Bora'nın aralık tahsilatı unutulmuş (28.12, 100 nakit) → Bora 500, kasa 1.600; bakiyeler 600 / 600 / 500 = 1.700
//   Sağlama: faturalar 900 + 1.200 + 600 + 600 = 3.300; tahsilat 600 + 400 + 200 + 300 + 100 = 1.600; kalan 1.700. Aralık hesaplanan KDV 150 + 200 + 100 + 100 = 550.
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
const saat = akan("2026-12-01");
const kok = mkdtempSync(path.join(process.env.TMPDIR || tmpdir(), "gunluk-254-"));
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
  await gun("2026-12-01");
  await adim(1, "boş program: giriş, başlangıç ekranı", async () => {
    await giris();
    await uyu(1200);
    await shot("bos-program");
    console.log("   ", (await metin("body")).slice(0, 500));
  });
  await adim(2, "Excel dosyası başlangıç kutusundan yüklenir", async () => {
    const dosya = path.join(kok, "portfoy.xlsx");
    fs.writeFileSync(dosya, buildXlsx([{ name: "Portföy", columns: ["Emlak Tipi", "Müşteri", "Telefon", "Fiyat", "Açıklama"], rows: [
      { "Emlak Tipi": "Satılık Daire", "Müşteri": "Ada Market", Telefon: "0500 111 22 33", Fiyat: 4750000, "Açıklama": "Randevu 09:00" },
      { "Emlak Tipi": "Kiralık Dükkân", "Müşteri": "Bora Elektrik", Telefon: "0500 222 33 44", Fiyat: 32000, "Açıklama": "Köşe başı" }] }], { title: "Portföy" }));
    await (await page.$("#hof-start .hof-drop input[type=file]")).setInputFiles(dosya);
    await page.waitForSelector(`${MODAL} .hof-mapping`);
    await shot("esleme");
    await Promise.all([page.waitForEvent("load"), page.click(`${MODAL} [data-mode="replace"]`)]);
    await page.waitForSelector("#hof-sidecard", { timeout: 60000 });
    // İlk yüklemede program veriyi tanıtır; kullanıcı 'Genel ile Devam Et' der.
    await page.waitForFunction(() => /Veriniz hazır/.test(document.body.innerText), null, { timeout: 60000 });
    await uyu(700);
    await shot("veriniz-hazir");
    await ust().getByRole("button", { name: "Genel ile Devam Et", exact: true }).click();
    await page.waitForFunction(sel => !document.querySelector(sel), MODAL, { timeout: 20000 });
    await uyu(1800);
    await shot("ana-ekran");
    const kart = await page.$$eval("#hof-summary .hof-summary-card", l => l.map(n => n.innerText.replace(/\s+/g, " ").trim()));
    ok(kart.length <= 2, `tablonun üstündeki kart sayısı en çok 2: ${kart.join(" || ")}`);
    const menuAd = await page.$$eval("#hof-sidecard [data-action]", l => l.filter(n => n.offsetParent).map(n => n.innerText.replace(/\s+/g, " ").replace(/^[^A-Za-zÇĞİÖŞÜçğıöşü]+/, "").trim()).filter(Boolean));
    ok(menuAd.includes("Görevler") && !menuAd.some(x => /Görev Ata/.test(x)), `sol menü: ${menuAd.join(" | ")}`);
    const bas = await page.$$eval(".dynamic-table thead th", l => l.map(n => n.innerText.replace(/\s+/g, " ").trim()).filter(Boolean));
    console.log("    sütunlar:", bas.join(" | "));
  });
  await adim(3, "Yeni Kayıt: Kayıt Adı kutusu, kart başlığı", async () => {
    await page.click("#hof-toolbar-new");
    await page.waitForSelector(`${TOP} .hof-record-grid`);
    const alanlar = await page.$$eval(`${TOP} .hof-record-grid .hof-field > span`, l => l.map(n => n.textContent.replace(/\s*\*\s*$/, "").trim()));
    ok(alanlar[0] === "Kayıt Adı", `ilk alan Kayıt Adı: ${alanlar.join(" | ")}`);
    const alan = ad => page.locator(`${TOP} .hof-record-grid .hof-field`, { hasText: ad }).locator("input, textarea").first();
    for (const [ad, deger] of [["Kayıt Adı", "Sahil Yolu 3+1"], ["Emlak Tipi", "Satılık Daire"], ["Müşteri", "Deniz Yapı"], ["Telefon", "0500 333 44 55"], ["Fiyat", "2500000"]]) { await alan(ad).click(); await page.keyboard.type(deger, { delay: 25 }); }
    await shot("yeni-kayit-formu");
    await page.click(`${TOP} button[type="submit"]`);
    await page.waitForFunction(() => [...document.querySelectorAll(".dynamic-table tbody tr")].some(r => r.textContent.includes("Deniz Yapı")));
    await uyu(1200);
    await kapat();
    // Müşteri hücresinin yazısına tıklanır (satırın solunda × Kaydı Sil, hücrenin sağında ✎ Değeri Düzenle belirir).
    await page.locator(".dynamic-table tbody tr", { hasText: "Deniz Yapı" }).first().locator("td").nth(1).click({ position: { x: 45, y: 18 } });
    await uyu(1500);
    await shot("kayit-karti");
    console.log("    kart:", (await metin("body")).slice(-900));
  });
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
  await adim(4, "üç cari + Yeni Cari ile, ekrandan", async () => {
    for (const [ad, tel] of [["Deniz Yapı", "0500 333 44 55"], ["Ada Market", "0500 111 22 33"], ["Bora Elektrik", "0500 222 33 44"]]) {
      await menu("accounts", '[data-act="new"]');
      await page.click(`${TOP} [data-act="new"]`);
      await page.waitForSelector(formda("name"));
      await yaz(formda("name"), ad);
      await uyu(700);
      if (ad === "Deniz Yapı") { await shot("yeni-cari-formu"); console.log("    form:", (await metin(TOP)).slice(0, 700)); }
      await yaz(formda("phone"), tel);
      await gonder();
      await page.waitForFunction(sel => !document.querySelector(`${sel} .hof-form [name="openingBalance"]`), TOP);
      console.log("    kayıttan sonra:", (await metin(TOP)).slice(0, 220));
    }
    const b = await bakiyeler();
    ok(Object.keys(b).length === 3, `listede üç cari: ${Object.values(b).join(" || ").slice(0, 400)}`);
    await shot("cari-listesi");
  });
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
  await adim(5, "01.12: üç satış faturası (biri taksitli)", async () => {
    const f1 = await faturaKes("Deniz Yapı", { qty: 3, fiyat: 250, taksit: [3, "2027-02-01"] });
    ok(/900,00/.test(f1), `Deniz faturası 900: ${f1.slice(0, 300)}`);
    await shot("fatura-kesildi");
    ok(/1\.200,00/.test(await faturaKes("Ada Market", { qty: 1, fiyat: 1000, vade: "2026-12-15" })), "Ada faturası 1.200");
    ok(/600,00/.test(await faturaKes("Bora Elektrik", { qty: 1, fiyat: 500, vade: "2026-12-10" })), "Bora faturası 600");
    const b = await bakiyeler();
    ok(/900,00/.test(b["Deniz Yapı"]) && /1\.200,00/.test(b["Ada Market"]) && /600,00/.test(b["Bora Elektrik"]), `bakiyeler: ${Object.values(b).join(" || ").slice(0, 500)}`);
  });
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
  await adim(6, "05.12: iki tahsilat, kasa", async () => {
    await gun("2026-12-05"); await giris(); await uyu(1500); await kapat();
    const c1 = await tahsilat("Deniz Yapı", 600, { resim: "tahsilat" });
    ok(/300,00/.test(c1), `Deniz bakiye 300: ${c1.slice(0, 420)}`);
    await shot("cari-karti-deniz");
    const c2 = await tahsilat("Ada Market", 400, { fatura: /./ });
    ok(/800,00/.test(c2), `Ada bakiye 800: ${c2.slice(0, 300)}`);
    const k = await kasa();
    ok(/1\.000,00/.test(k), `kasa 1.000: ${k.slice(0, 420)}`);
    await shot("kasa");
  });
  const rapor = async id => {
    await kapat();
    await page.click('#hof-sidecard [data-action="analytics"]');
    await page.waitForSelector(`${TOP} .hof-rep-tab[data-tab="all"]`);
    await page.click(`${TOP} .hof-rep-tab[data-tab="all"]`);
    await page.waitForSelector(`${TOP} [data-rc-list] [data-report="${id}"]`);
    await page.click(`${TOP} [data-rc-list] [data-report="${id}"]`);
    await page.waitForFunction(sel => /TOPLAM|Toplam|yok|bulunamadı/i.test(document.querySelector(`${sel} [data-rc-main]`)?.innerText || ""), TOP, { timeout: 20000 });
    await uyu(900);
    return metin(`${TOP} [data-rc-main]`);
  };
  // Cari Listesi raporunun "Gecikmiş Borç" sütunu, cari kartındaki sayıyla aynı olmalı (D BM-254-GECIKMIS-TEK-AD). Beklenen sayılar elle hesaplandı.
  const gecikmisDenet = (r, beklenen, toplam) => {
    const satir = ad => { const m = new RegExp(`${ad} [^₺]*(?:₺\\S+ )+(?:Borçlu|Alacaklı|Kapalı)(?: ₺([\\d.,]+))?`).exec(r); return m ? m[1] || "" : "SATIR YOK"; };
    const okunan = Object.keys(beklenen).map(ad => `${ad}: ${satir(ad) || "yok"}`).join(" · ");
    ok(Object.entries(beklenen).every(([ad, n]) => satir(ad) === n) && new RegExp(`Gecikmiş Borç ₺${toplam.replace(/\./g, "\\.")}`).test(r) && !/Geciken/i.test(r), `raporun Gecikmiş Borç'u cari kartıyla aynı (toplam ${toplam}): ${okunan}`);
  };
  await adim(7, "20.12: ikinci taksitli fatura, Şüpheli Alacağa Al, WhatsApp metni, Taksitler", async () => {
    await gun("2026-12-20"); await giris(); await uyu(1500); await kapat();
    ok(/600,00/.test(await faturaKes("Deniz Yapı", { qty: 2, fiyat: 250, taksit: [2, "2027-01-15"] })), "Deniz ikinci faturası 600");
    const a = await cariAc("Ada Market");
    ok(/800,00/.test(a) && /Gecikmiş/.test(a), `Ada 800 gecikmiş: ${a.slice(0, 260)}`);
    await page.click(`${TOP} [data-act="doubtfulTake"]`);
    await page.waitForSelector(formda("reason"));
    ok(/800/.test(await page.inputValue(formda("amount"))), `önerilen tutar ${await page.inputValue(formda("amount"))}`);
    await doldur({ note: "2026/77 dava dosyası" });
    await shot("supheli-formu");
    await gonder(); await uyu(900);
    const a2 = await metin(TOP);
    ok(/Şüpheli/.test(a2), `Ada şüpheli: ${a2.slice(0, 420)}`);
    await shot("cari-karti-ada-supheli");
    // Bora: elle WhatsApp metni (WhatsApp Web ile Gönder): gecikmiş 600.
    await menu("accounts", "tr[data-account]");
    await page.locator(`${TOP} tr[data-account]`, { hasText: "Bora Elektrik" }).locator('input[type="checkbox"]').first().check();
    await page.click(`${TOP} [data-act="waMessage"]`);
    await page.waitForSelector(`${TOP} [data-wa]`); await uyu(1500);
    if (await page.$(`${TOP} [data-wa-path="manual"]`)) { await page.click(`${TOP} [data-wa-path="manual"]`).catch(() => {}); await uyu(600); }
    await page.waitForSelector(`${TOP} [data-template]`);
    await page.selectOption(`${TOP} [data-template]`, { label: "Gecikmiş Borç" }); await uyu(900);
    const w = await metin(TOP);
    ok(/600,00/.test(w) && /vadesi geçmiş/.test(w), `WhatsApp metni: ${(await metin(`${TOP} .hof-wa-bubble`)) || w.slice(0, 400)}`);
    await shot("whatsapp-metni");
    await menu("plans", "[data-plan]");
    console.log("    Taksitler:", (await metin(TOP)).slice(0, 700));
    await shot("taksitler");
  });
  await adim(8, "20.12: görev, raporlar", async () => {
    await menu("tasks", "[data-new]");
    await page.click(`${TOP} [data-new]`);
    await page.waitForSelector(`${TOP} input[name="title"]`);
    await yaz(`${TOP} input[name="title"]`, "Ada Market dava evrakı");
    await shot("gorev-ata");
    await page.click(`${TOP} button[type="submit"]`); await uyu(1200);
    ok(/Ada Market dava evrakı/.test(await metin(TOP)), "görev listede");
    await shot("gorevler");
    const r = await rapor("cari-listesi");
    ok(/2\.300,00/.test(r), `Cari Listesi ve Bakiyeler toplamı 2.300: ${r.slice(-420)}`);
    gecikmisDenet(r, { "Deniz Yapı": "", "Ada Market": "", "Bora Elektrik": "600,00" }, "600,00"); // Ada'nın 800'ü şüpheli, Deniz'in taksitleri gelecek yıl
    await shot("rapor-cari-listesi");
    const f = await rapor("acik-faturalar");
    console.log("    Açık Faturalar:", f.slice(0, 900));
    await shot("rapor-acik-faturalar");
    const n = await rapor("mizan").catch(e => `mizan açılmadı: ${e.message.split("\n")[0]}`);
    console.log("    Mizan:", n.slice(0, 900));
    await shot("rapor-mizan");
  });
  const yonetim = async (ek = "") => { await page.goto("about:blank"); await page.goto(`${BASE}/admin.html${ek}`); await page.waitForSelector("#adm-period-status", { state: "attached", timeout: 60000 }); if (!ek) await page.click('.adm-tabs [data-tab="system"]'); await uyu(2500); };
  await adim(9, "20.12: Dönem Kilidi (30.11.2026), Mutabakat Testi", async () => {
    await yonetim();
    await page.evaluate(() => document.querySelector("#adm-period")?.scrollIntoView({ block: "center" }));
    await page.fill("#adm-period-date", "2026-11-30");
    await page.click("#adm-period-save"); await uyu(900);
    for (let i = 0; i < 3 && (await page.$(`${TOP} [data-answer="yes"]`)); i += 1) { console.log("    soru:", (await metin(TOP)).slice(0, 300)); await shot("kilit-sorusu"); await page.click(`${TOP} [data-answer="yes"]`); await uyu(900); }
    await page.waitForFunction(() => /30\.11\.2026 ve öncesi kilitli/.test(document.querySelector("#adm-period-status")?.textContent || ""), null, { timeout: 60000 });
    await uyu(1500);
    const m = await metin("#adm-period");
    ok(/30\.11\.2026 ve öncesi kilitli/.test(m), `kilit: ${m.slice(0, 700)}`);
    await shot("donem-kilidi");
  });
  const DEV = "#adm-devir";
  await adim(10, "05.01.2027: Yıl Sonu Devri, sihirbazın bütün adımları ekrandan", async () => {
    await gun("2027-01-05"); await giris(); await uyu(1200); await kapat();
    await yonetim("#devir");
    await page.waitForSelector(`${DEV} [data-devir-basla]`);
    await shot("devir-durum");
    await page.click(`${DEV} [data-devir-basla]`);
    for (const a of [1, 2, 3, 4]) {
      if (a === 2) {
        // Aralık'ın KDV mahsubu yapılmadı: devir durmalı, nedenini ve yolunu Türkçe yazmalı; bağlantıdan mahsup, sonra Yeniden Denetle.
        const kart = `${DEV} [data-devir-neden="durdurur"]`;
        await page.waitForSelector(`${kart} [data-devir-git="tax:vat-offset"]`, { timeout: 90000 }); await uyu(700);
        const nedenler = await page.$$eval(kart, l => l.map(n => n.innerText.replace(/\s+/g, " ").trim()));
        ok(nedenler.length === 1 && /KDV Mahsubu Yapılmamış Ay Var/.test(nedenler[0]) && /Hesaplanan KDV 550,00 TL/.test(nedenler[0]), `durduran neden 1, KDV 550,00: ${nedenler.join(" || ")}`);
        console.log("    uyarılar:", (await page.$$eval(`${DEV} [data-devir-neden]:not([data-devir-neden="durdurur"])`, l => l.map(n => n.innerText.replace(/\s+/g, " ").trim()))).join(" || "));
        ok(await page.isDisabled(`${DEV} [data-devir-ileri]`), `İleri kapalı, nedeni: ${await metin(`${DEV} [data-devir-ileri-neden]`)}`);
        await shot("devir-durdu-kdv", true);
        const [sekme] = await Promise.all([page.context().waitForEvent("page"), page.click(`${kart} [data-devir-git="tax:vat-offset"]`)]);
        await sekme.waitForSelector(`${TOP} [data-vat-create]:not([disabled])`, { timeout: 60000 }); await uyu(900);
        console.log("    KDV Mahsup Fişi:", (await sekme.$eval("[data-vat-root]", n => n.innerText.replace(/\s+/g, " ").trim())).slice(0, 900));
        await sekme.screenshot({ path: `${process.env.EKRAN_DIR}/kdv-mahsup-fisi.png` });
        await sekme.click(`${TOP} [data-vat-create]`);
        await sekme.waitForSelector(`${TOP} [data-answer="yes"]`);
        console.log("    soru:", (await sekme.$eval(TOP, n => n.innerText.replace(/\s+/g, " ").trim())).slice(0, 500));
        await sekme.click(`${TOP} [data-answer="yes"]`);
        await sekme.waitForFunction(() => [...document.querySelectorAll(".hof-toast")].some(n => /KDV mahsup fişi yazıldı/.test(n.textContent)), null, { timeout: 30000 }); await uyu(900);
        await sekme.screenshot({ path: `${process.env.EKRAN_DIR}/kdv-mahsup-yazildi.png` });
        await sekme.close();
        await page.click(`${DEV} [data-devir-yeniden]`);
      }
      await page.waitForSelector(`${DEV} [data-devir-sihirbaz][data-adim="${a}"] [data-devir-ileri]:not([disabled])`, { timeout: 90000 });
      await uyu(700);
      console.log(`    adım ${a}:`, (await metin(`${DEV} [data-devir-sihirbaz]`)).slice(0, a === 2 || a === 4 ? 1500 : 400));
      await page.evaluate(() => document.querySelector("#adm-devir")?.scrollIntoView({ block: "start" }));
      await shot(`devir-adim-${a}`, a === 4);
      await page.click(`${DEV} [data-devir-ileri]`);
    }
    await page.waitForSelector(`${DEV} [data-devir-sihirbaz][data-adim="5"]`); await uyu(700);
    ok((await page.inputValue(`${DEV} [data-devir-onay-kod]`)) === "001", "onay kutusu şirket koduyla dolu");
    await shot("devir-onay");
    await page.click(`${DEV} [data-devir-sihirbaz][data-adim="5"] [data-devir-ileri]`);
    await page.waitForSelector(`${DEV} [data-devir-sonuc]`, { timeout: 240000 }); await uyu(900);
    const r = await metin(`${DEV} [data-devir-sonuc]`);
    ok(/2026 yılı 31\.12\.2026 tarihinde devredildi/.test(r), `sonuç: ${r.slice(0, 500)}`);
    ok(yenidenAcilis === 1, `program bir kez yeniden açıldı (${yenidenAcilis})`);
    await shot("devir-sonuc");
  });
  await adim(11, "20.01.2027: devirden sonra günlük iş", async () => {
    await gun("2027-01-20"); await giris(); await uyu(1800); await kapat();
    await shot("ana-ekran-ocak");
    const b = await bakiyeler();
    ok(/900,00/.test(b["Deniz Yapı"]) && /800,00/.test(b["Ada Market"]) && /600,00/.test(b["Bora Elektrik"]), `devirden sonra bakiyeler: ${Object.values(b).join(" || ").slice(0, 500)}`);
    const c = await cariAc("Deniz Yapı");
    ok(/300,00 Gecikmiş/.test(c), `Deniz gecikmiş 300: ${c.slice(0, 420)}`);
    await shot("cari-karti-deniz-ocak");
    const a = await cariAc("Ada Market");
    ok(!/[1-9][\d.]*,\d\d Gecikmiş/.test(a), `Ada gecikmiş yok (şüpheli): ${a.slice(0, 420)}`);
    await shot("cari-karti-ada-ocak");
    const f = await rapor("acik-faturalar");
    ok(/Ada Market/.test(f) && /800,00/.test(f), `Açık Faturalar'da Ada'nın geçen yılki faturası: ${f.slice(0, 900)}`);
    await shot("rapor-acik-faturalar-ocak");
    const a2 = await tahsilat("Ada Market", 200, { fatura: /./, resim: "ocak-ada" });
    ok(/600,00/.test(a2), `Ada bakiye 600: ${a2.slice(0, 420)}`);
    await shot("cari-karti-ada-tahsilattan-sonra");
    const d2 = await tahsilat("Deniz Yapı", 300, { resim: "ocak-deniz" });
    ok(/600,00/.test(d2) && !/[1-9][\d.]*,\d\d Gecikmiş/.test(d2), `Deniz bakiye 600, gecikmiş yok: ${d2.slice(0, 420)}`);
    await shot("cari-karti-deniz-tahsilattan-sonra");
    const k = await kasa();
    ok(/1\.500,00/.test(k), `kasa 1.500: ${k.slice(0, 420)}`);
    await shot("kasa-ocak");
    await menu("plans", "[data-plan]");
    console.log("    Taksitler:", (await metin(TOP)).slice(0, 700));
    await shot("taksitler-ocak");
    const r = await rapor("cari-listesi");
    ok(/1\.800,00/.test(r), `Cari Listesi toplamı 1.800 (600 + 600 + 600): ${r.slice(-420)}`);
    gecikmisDenet(r, { "Deniz Yapı": "", "Ada Market": "", "Bora Elektrik": "600,00" }, "600,00"); // Deniz'in vadesi geçen 300'ü az önce ödendi
    await shot("rapor-cari-listesi-ocak");
  });
  await adim(12, "22.01.2027: Devri Yenile — unutulmuş aralık tahsilatı", async () => {
    await gun("2027-01-22"); await giris(); await uyu(1200); await kapat();
    await yonetim("#devir");
    await page.waitForSelector(`${DEV} [data-devir-yenile="2026"]`);
    await shot("devir-durum-ocak");
    await page.click(`${DEV} [data-devir-yenile="2026"]`);
    await page.waitForSelector(`${TOP} [data-devir-yenile-form]`);
    await yaz(`${TOP} textarea[name=gerekce]`, "Bora Elektrik'in 28.12 tahsilatı yazılmamış");
    await page.click(`${TOP} input[type=checkbox]`);
    await shot("yenile-formu");
    await page.waitForSelector(`${TOP} [data-devir-yenile-onay]:not([disabled])`);
    await page.click(`${TOP} [data-devir-yenile-onay]`);
    await page.waitForSelector(`${DEV} [data-devir-yenile-durum="oturum"]`, { timeout: 120000 }); await uyu(700);
    await shot("yenile-oturum-acildi");
    await Promise.all([page.waitForURL(/yenile=yenile-/), page.click(`${DEV} [data-devir-yenile-git]`)]);
    await page.waitForSelector("#hof-archive-bar[data-renew-bar]"); await uyu(1500);
    await shot("yenile-oturum-ekrani");
    // Oturumda 31.12 kilitli gelir: kilidi oturum çubuğundan geri al, tahsilatı 28.12 tarihiyle yaz.
    console.log("    çubuk:", await metin("#hof-archive-bar"));
    await page.click("#hof-archive-bar [data-renew-lock]"); await uyu(1200);
    console.log("    kilit penceresi:", (await metin(TOP)).slice(0, 700));
    await shot("yenile-kilit-penceresi");
    await page.fill(`${TOP} [data-renew-lock-form] input[name="kilit"]`, "2026-12-27");
    await page.click(`${TOP} [data-renew-lock-save]`);
    // Başarıda pencere kendisi kapanır ve bildirim çıkar; yeniden açılınca yeni gün yazar.
    await page.waitForFunction(() => /27\.12\.2026 ve öncesi kilitlendi/.test(document.body.textContent || ""), null, { timeout: 60000 });
    await uyu(700);
    ok(!(await page.$(`${TOP} [data-renew-lock-form]`)), "kilit penceresi kendisi kapandı, bildirim: 27.12.2026 ve öncesi kilitlendi");
    await shot("yenile-kilit-geri-alindi");
    await page.click("#hof-archive-bar [data-renew-lock]"); await uyu(1200);
    const kd = await metin(`${TOP} [data-renew-lock-durum]`);
    ok(/27\.12\.2026 ve öncesi kilitli/.test(kd), `yeniden açılan pencere: ${kd}`);
    await kapat();
    // Oturumun içindeki cari kartından + Tahsilat, tarih 28.12.2026.
    await cariAc("Bora Elektrik");
    await page.click(`${TOP} [data-entry="in"]`);
    await page.waitForSelector(formda("amount")); await uyu(500);
    await yaz(formda("amount"), 100);
    await page.fill(formda("date"), "2026-12-28");
    await shot("yenile-tahsilat-formu");
    await gonder(); await uyu(1200);
    const c = await metin(TOP);
    ok(/500,00/.test(c), `oturumda Bora bakiye 500: ${c.slice(0, 420)}`);
    await shot("yenile-tahsilat-yazildi");
    await kapat();
    await page.click("#hof-archive-bar [data-renew-finish]");
    await page.waitForSelector(`${TOP} [data-answer="yes"]`);
    console.log("    Bitir sorusu:", (await metin(TOP)).slice(0, 700));
    await shot("yenile-bitir-sorusu");
    await Promise.all([page.waitForURL(/admin\.html/), page.click(`${TOP} [data-answer="yes"]`)]);
    await page.waitForSelector(`${DEV} [data-devir-yenile-durum="done"], ${DEV} [data-devir-yenile-don], ${DEV} [data-devir-yenilendi]`, { timeout: 240000 }); await uyu(1500);
    const r = await metin(DEV);
    ok(!(await page.$(`${DEV} [data-devir-yenile-don]`)), `Bitir geçti: ${r.slice(0, 700)}`);
    await shot("yenile-sonuc");
  });
  await adim(13, "Devri Yenile'den sonra: bakiyeler, kasa, Mutabakat Testi, Devir Raporu", async () => {
    await uyu(3000); await giris(); await uyu(1800); await kapat();
    const b = await bakiyeler();
    ok(/600,00/.test(b["Deniz Yapı"]) && /600,00/.test(b["Ada Market"]) && /500,00/.test(b["Bora Elektrik"]), `bakiyeler 600 / 600 / 500: ${Object.values(b).join(" || ").slice(0, 500)}`);
    const k = await kasa();
    ok(/1\.600,00/.test(k), `kasa 1.600: ${k.slice(0, 420)}`);
    await shot("kasa-yenilemeden-sonra");
    const r = await rapor("cari-listesi");
    ok(/1\.700,00/.test(r), `Cari Listesi toplamı 1.700: ${r.slice(-300)}`);
    gecikmisDenet(r, { "Deniz Yapı": "", "Ada Market": "", "Bora Elektrik": "500,00" }, "500,00"); // Bora'nın unutulmuş 100 TL'si yenilemede girdi
    await shot("rapor-cari-listesi-son");
    const a = await cariAc("Ada Market");
    ok(/600,00/.test(a) && !/[1-9][\d.]*,\d\d Gecikmiş/.test(a), `Ada'nın 200 TL'lik bağı ve şüphelisi duruyor: ${a.slice(0, 600)}`);
    await shot("cari-karti-ada-son");
    await yonetim();
    await page.waitForFunction(() => (document.querySelector("#adm-integrity-status")?.textContent || "").trim().length > 5, null, { timeout: 60000 }).catch(() => {});
    await uyu(2500);
    const m = await metin("#adm-integrity-status");
    ok(/tutarlı|sorun yok|uyumlu|farksız/i.test(m), `Mutabakat Testi: ${m.slice(0, 500)}`);
    await page.evaluate(() => document.querySelector("#adm-integrity-status")?.scrollIntoView({ block: "center" }));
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
console.log(`gunluk-254: ${gecti} denetim geçti, ${kaldi} başarısız`);
process.exit(kaldi ? 1 : 0);
