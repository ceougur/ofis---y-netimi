// 2.5.5 fatura-1 EKRANDAN — iptalde ters kayıt, Sil'in görünür nedeni, yıl denetiminin cümlesi, Finansman Gideri (docs/devir/2.5.5-DEVAM/fatura-1-girdi.md §3). Gerçek tıklama + klavye + insan hızı
// (ders 12); sahte saat (sunucu ve sayfa birlikte — ders 13); lisans servisi yok (ders 30); kayıttan sonra veri tabanı okunur; pencere seçicisi en üstteki görünür pencere (ders 39).
//   A) Hizmet ve Gider Alışı: ilk kalemin türüne DOKUNULMAZ (listede "Diğer Giderler" seçili) → 770; ikinci kalemde "Finansman Gideri (…)" seçilir → 780.
//   B) Mahsup edilmiş Şubat faturası: kartta "Sil kapalı: …"; İptal Et penceresinde ters kaydın günü; iptalden sonra kartta "Sil kapalı: … (ters kayıt 05.03.2026) …"; veri tabanı ve 28.02 mizanı.
//   C) Rapor Merkezi: KDV Özeti (Mart eksi satırı), Yevmiye Defteri (iki madde), Stopaj ve Tevkifat Özeti.
//   D) Telefon genişliği (390): kart ve iptal penceresi taşmaz.
//   E) 03.01.2027: Aralık mahsubu yapılmışken İptal Et → pencerede nedeni ve ne yapılacağı okunur, hiçbir şey yazılmaz.
// Çıkış: "N geçti, M kaldı".
import { mkdirSync, mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { chromium } from "playwright";

const ROOT = process.env.DEPO ? path.resolve(process.env.DEPO) : path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "..");
const imp = rel => import(pathToFileURL(path.join(ROOT, rel)).href);
const { startTestServer, loginAdmin, installPageClock, moveClock, ADMIN_PASSWORD } = await imp("test/helpers.mjs");
const root = mkdtempSync(path.join(tmpdir(), "destekofis-fatura-iptal-"));
const EKRAN = process.env.EKRAN_DIR || root;
mkdirSync(EKRAN, { recursive: true });
const server = await startTestServer({ now: { time: "2026-02-10T09:00:00", fixed: true }, env: { HUKUK_LICENSE_URL: "http://127.0.0.1:9" } });
const { app, clock, base } = server;
const api = await loginAdmin(server);
const W = "/api/workspace";
const must = async (label, promise) => {
  const res = await promise;
  if (res.status !== 200) throw new Error(`${label}: ${res.status} ${JSON.stringify(res.data).slice(0, 300)}`);
  return res.data?.ok === true ? res.data.data : res.data;
};
const db = (sql, ...args) => app.store.all(sql, ...args);

let passed = 0;
let failed = 0;
const ok = (cond, what) => {
  if (cond) passed += 1;
  else failed += 1;
  console.log(`  ${cond ? "✓" : "✗"} ${what}`);
  return Boolean(cond);
};

// ---------- Veri (API; ekranda sınanan adımlar aşağıda) ----------
await must("kurulum geç", api.post(`${W}/bank/setup/dismiss`, {}));
const cari = async (name, type) => (await must(name, api.post(`${W}/accounts`, { name, type, registeredOn: "2026-01-01" }))).id;
const musteri = await cari("Ayşe Kaya", "customer");
const satici = await cari("Toptancı Kırtasiye", "supplier");
const fatura = async (body) => { clock.advance({ minutes: 1 }); return (await must("fatura", api.post(`${W}/invoices`, { payment: { cash: [], cheques: [], endorse: [], rest: "open" }, force: true, ...body }))).id; };
const kalem = (unitPrice, ek = {}) => [{ name: "Danışmanlık", qty: 1, unitPrice, discountRate: 0, vatRate: 20, ...ek }];
const satis = await fatura({ kind: "sale", accountId: musteri, issueDate: "2026-02-10", lines: kalem(5000) });
clock.set("2026-02-12T09:00:00");
const tevkifatli = await fatura({ kind: "purchase", scenario: "expense_purchase", accountId: satici, number: "TDR-1", issueDate: "2026-02-12", lines: kalem(5000, { name: "Temizlik", withholdingCode: "612", expenseCode: "cleaning" }) });
clock.set("2026-03-01T09:00:00");
await must("Şubat mahsubu", api.post(`${W}/tax/vat-offset`, { month: "2026-02" }));
clock.set("2026-03-05T09:00:00");

const browser = await chromium.launch();
const context = await browser.newContext({ viewport: { width: 1366, height: 900 }, locale: "tr-TR" });
await context.addInitScript(() => document.addEventListener("DOMContentLoaded", () => document.head.appendChild(Object.assign(document.createElement("style"), { textContent: "#hof-license-bar,.hof-license-notice{display:none!important}" }))));
const page = await context.newPage();
page.setDefaultTimeout(15000);
const errors = [];
page.on("pageerror", error => errors.push(error.message));
const MODAL = ".hof-modal-backdrop.is-visible";
const inv = `${MODAL} .hof-invoices-modal`;
const top = `${MODAL}:nth-last-child(1 of ${MODAL})`;
const textOf = selector => page.$eval(selector, node => node.textContent.replace(/\s+/g, " ").trim()).catch(() => "");
const shot = (ad, tam = false) => page.screenshot({ path: path.join(EKRAN, `${ad}.png`), fullPage: tam });
// Ders 34: test her soruyu kendisi yanıtlar ve nedenini yazar.
const answer = async (yes, why) => {
  await page.waitForSelector(`${top} [data-answer="yes"]`);
  console.log(`    [soru] "${await textOf(`${top} .hof-modal-title, ${top} h2`)}" → ${yes ? "Evet" : "Vazgeç"} (${why})`);
  await page.click(`${top} [data-answer="${yes ? "yes" : "no"}"]`);
};
const closeAll = async () => {
  for (let index = 0; index < 6 && (await page.$(MODAL)); index += 1) {
    await page.keyboard.press("Escape");
    await page.waitForTimeout(300);
    if (await page.$(`${top} [data-answer="yes"]`)) await answer(true, "adım bitti; açık form kapatılıyor (meşru soru)");
  }
};
const kartAc = async id => {
  await closeAll();
  await page.evaluate(key => window.HOF.invoices.open({ id: key }), id);
  await page.waitForSelector(`${inv} [data-act="delete"]`);
  await page.waitForTimeout(300);
};
const raporAc = async id => {
  await closeAll();
  await page.click('#hof-sidecard [data-action="analytics"]');
  await page.waitForSelector(`${MODAL} .hof-rep-tab[data-tab="all"]`);
  await page.click(`${MODAL} .hof-rep-tab[data-tab="all"]`);
  await page.waitForSelector(`${MODAL} [data-rc-list] [data-report="${id}"]`);
  await page.click(`${MODAL} [data-rc-list] [data-report="${id}"]`);
  await page.waitForTimeout(400);
  await page.waitForFunction(sel => {
    const main = document.querySelector(`${sel} [data-rc-main]`);
    return main && main.getAttribute("aria-busy") !== "true" && main.querySelector(".hof-rc-table, .hof-empty") && !/Rapor hazırlanıyor/.test(main.innerText);
  }, MODAL);
  return page.$$eval(`${MODAL} [data-rc-main] .hof-rc-table tbody tr`, rows => rows.map(row => [...row.querySelectorAll("td")].map(td => td.textContent.trim())));
};
const tasma = () => page.evaluate(sel => { const node = document.querySelector(sel); return node ? node.scrollWidth - node.clientWidth : -1; }, top);

try {
  await installPageClock(page, clock);
  await page.goto(`${base}/`);
  await page.fill("#hof-auth input[name=username]", "admin");
  await page.fill("#hof-auth input[name=password]", ADMIN_PASSWORD);
  await Promise.all([page.waitForEvent("load"), page.click('#hof-auth button[type="submit"]')]);
  await page.waitForSelector("#hof-sidecard", { timeout: 60000 });
  await page.waitForFunction(() => window.HOF?.invoices?.open);

  console.log("A) Gider alışı: dokunulmamış tür 770, Finansman Gideri 780");
  await page.evaluate(() => window.HOF.invoices.open({ account: {} }));
  await page.waitForSelector(`${inv} [data-act="new"]`);
  await page.click(`${inv} [data-act="new"]`);
  await page.click(`${inv} [data-scenario="expense_purchase"]`);
  await page.waitForSelector(`${inv} [data-lines]`);
  await page.click(`${inv} [data-acc-query]`);
  await page.keyboard.type("Toptancı", { delay: 70 });
  await page.waitForSelector(`${inv} .hof-acc-picker li[data-id]`);
  await page.dispatchEvent(`${inv} .hof-acc-picker li[data-id]`, "mousedown");
  await page.waitForTimeout(300);
  await page.click(`${inv} input[data-f="number"]`);
  await page.keyboard.type("BNK-77", { delay: 70 });
  const kalemYaz = async (no, ad, fiyat) => {
    await page.click(`${inv} [data-l="${no}"][data-f="name"]`);
    await page.keyboard.type(ad, { delay: 50 });
    await page.keyboard.press("Tab");
    await page.click(`${inv} [data-l="${no}"][data-f="unitPrice"]`, { clickCount: 3 });
    await page.keyboard.type(fiyat, { delay: 70 });
    await page.keyboard.press("Tab");
    await page.waitForTimeout(500);
  };
  await kalemYaz(0, "Kırtasiye", "1000");
  await page.click(`${inv} [data-act="add-line"]`);
  await page.waitForSelector(`${inv} [data-l="1"][data-f="name"]`);
  await kalemYaz(1, "Kredi faizi", "2500");
  const TUR = no => `${inv} select[data-l="${no}"][data-f="expenseCode"]`;
  const gorunen = no => page.$eval(TUR(no), node => node.selectedOptions[0].textContent.trim());
  ok((await gorunen(0)) === "Diğer Giderler", `dokunulmamış tür ekranda 'Diğer Giderler' (${await gorunen(0)})`);
  const secenekler = await page.$$eval(`${TUR(1)} option`, nodes => nodes.map(node => node.textContent.trim()));
  ok(secenekler.at(-2) === "Finansman Gideri (Faiz, Kredi, Leasing, Faktoring)" && secenekler.at(-1) === "Diğer Giderler" && !secenekler.includes("Sınıflandırılmamış"), `listede Finansman Gideri, Diğer Giderler'den hemen önce (${secenekler.slice(-3).join(" · ")})`);
  await page.selectOption(TUR(1), "finance");
  await page.waitForTimeout(600);
  // Ders 57: seçici satırındaki komşusuyla aynı görünür.
  const stil = sel => page.$eval(sel, node => { const s = getComputedStyle(node); return [s.fontFamily, s.fontSize, node.getBoundingClientRect().height].join("|"); });
  ok((await stil(TUR(1))) === (await stil(`${inv} select[data-l="1"][data-f="vatRate"]`)), "gider türü seçicisi KDV seçicisiyle aynı yazı ve yükseklikte");
  await shot("a-gider-turu");
  await page.click(`${inv} [data-act="issue"]`);
  if (await page.waitForSelector(`${top} [data-answer="yes"]`, { timeout: 4000 }).then(() => true).catch(() => false)) await answer(true, "kayıt onayı — beklenen soru");
  await page.waitForFunction(() => !document.querySelector(".hof-modal [data-lines]"));
  const satirlar = db("SELECT l.name, l.expense_code AS kod, l.gl_account AS hesap FROM invoice_lines l JOIN invoices i ON i.id = l.invoice_id WHERE i.number = 'BNK-77' ORDER BY l.seq").map(row => `${row.name}:${row.kod}:${row.hesap}`);
  ok(JSON.stringify(satirlar) === JSON.stringify(["Kırtasiye:other:770", "Kredi faizi:finance:780"]), `veri tabanı: ${satirlar.join(" · ")}`);

  console.log("B) Mahsup edilmiş Şubat faturası: Sil kapalı, İptal Et, ters kayıt günü");
  const mizan28 = async () => JSON.stringify((await must("mizan", api.get(`${W}/ledger?to=2026-02-28`))).trial.accounts.map(row => [row.code, row.balance]));
  const once = await mizan28();
  await kartAc(satis);
  const neden1 = await textOf(`${inv} .hof-inv-blocks`);
  ok(neden1.includes("Sil kapalı: Bu belge Şubat 2026 KDV'sine girdi ve o ayın KDV mahsubu yapıldı; silinmez. İptal Et'i kullanın:"), `kartta neden yazıyor: ${neden1}`);
  await shot("b1-sil-kapali");
  await page.click(`${inv} [data-act="cancel"]`);
  await page.waitForSelector(`${top} [name="reason"]`);
  const giris = await textOf(top);
  ok(giris.includes("Ana Defter'de faturanın kaydı kalır; 05.03.2026 tarihiyle ters kayıt yazılır."), `İptal Et penceresinde ters kaydın günü: ${giris.slice(0, 420)}`);
  await shot("b2-iptal-penceresi");
  await page.keyboard.type("Müşteri vazgeçti", { delay: 50 });
  await page.click(`${top} button[type="submit"]`);
  await page.waitForFunction(sel => /ters kayıt 05\.03\.2026/.test(document.querySelector(sel)?.textContent || ""), `${inv} .hof-inv-blocks`);
  const neden2 = await textOf(`${inv} .hof-inv-blocks`);
  ok(neden2 === "Sil kapalı: Bu belgenin iptali Ana Defter'e yazıldı (ters kayıt 05.03.2026); belge silinmez, “İptal Edildi” olarak kalır. Faturalar › İptal Edilenler sekmesinde durur.", `iptal belgesinde YALNIZ Sil'in nedeni: ${neden2}`);
  ok(await page.$eval(`${inv} [data-act="delete"]`, node => node.disabled), "Sil düğmesi pasif");
  await page.waitForTimeout(500);
  await shot("b3-iptal-edildi");
  const [satir] = db("SELECT status, cancel_date AS gun FROM invoices WHERE id = ?", satis);
  ok(satir.status === "cancelled" && satir.gun === "2026-03-05", `veri tabanı: ${satir.status}, iptal günü ${satir.gun}`);
  ok((await mizan28()) === once, "28.02 mizanı iptalden önceki gibi");
  // Tevkifatlı alış da ekrandan iptal edilir.
  await kartAc(tevkifatli);
  await page.click(`${inv} [data-act="cancel"]`);
  await page.waitForSelector(`${top} [name="reason"]`);
  await page.click(`${top} button[type="submit"]`);
  await page.waitForFunction(sel => /ters kayıt 05\.03\.2026/.test(document.querySelector(sel)?.textContent || ""), `${inv} .hof-inv-blocks`);

  console.log("C) Raporlar: KDV Özeti, Yevmiye Defteri, Stopaj ve Tevkifat Özeti");
  const kdv = await raporAc("kdv-ozeti");
  const kisa = kdv.map(row => `${row[0]}|${row[1]}|${row[5]}`);
  for (const beklenen of ["Şubat 2026|Satış|₺1.000,00", "Mart 2026|İptal Edilen Satış Faturası|-₺1.000,00", "Mart 2026|İptal Edilen Alış Faturası|-₺1.000,00"]) ok(kisa.includes(beklenen), `KDV Özeti: ${beklenen}`);
  console.log(`    ${kisa.join("\n    ")}`);
  await shot("c1-kdv-ozeti");
  const yevmiye = await raporAc("yevmiye");
  const maddeler = [...new Set(yevmiye.map(row => `${row[0]} ${row[1]}`))];
  ok(maddeler.includes("10.02.2026 Satış faturası") && maddeler.includes("05.03.2026 Fatura İptali"), `Yevmiye: ${maddeler.join(" · ")}`);
  ok(yevmiye.some(row => /^İptal — .+ \(10\.02\.2026\)$/.test(row[2])), "açıklama: İptal — <belge no> (10.02.2026)");
  await shot("c2-yevmiye");
  const stopaj = await raporAc("stopaj-tevkifat");
  ok(stopaj.some(row => row[1] === "TDR-1" && row[8] === "₺900,00") && stopaj.some(row => row[0] === "05.03.2026" && row[1] === "TDR-1 (İptal)" && row[8] === "-₺900,00"), `Stopaj ve Tevkifat: ${stopaj.map(row => `${row[0]} ${row[1]} ${row[8]}`).join(" · ")}`);
  await shot("c3-stopaj");

  console.log("D) Telefon genişliği");
  clock.advance({ minutes: 1 });
  const ikinci = await fatura({ kind: "sale", accountId: musteri, issueDate: "2026-03-05", lines: kalem(100) });
  await closeAll();
  await page.setViewportSize({ width: 390, height: 844 });
  await kartAc(satis);
  await page.$eval(`${inv} .hof-inv-blocks`, node => node.scrollIntoView({ block: "center" }));
  ok((await tasma()) <= 1, `iptal belgesinin kartı yatay taşmaz (${await tasma()} px)`);
  await shot("d1-telefon-kart");
  await kartAc(ikinci);
  await page.click(`${inv} [data-act="cancel"]`);
  await page.waitForSelector(`${top} [name="reason"]`);
  ok((await tasma()) <= 1 && /05\.03\.2026 tarihiyle ters kayıt yazılır/.test(await textOf(top)), `iptal penceresi taşmaz ve günü yazar (${await tasma()} px)`);
  await page.waitForTimeout(500);
  await shot("d2-telefon-iptal");
  await closeAll();
  await page.setViewportSize({ width: 1366, height: 900 });

  console.log("D2) Kart gece yarısını geçerse pencere o günü yazar");
  await moveClock(clock, page, "2026-03-05T23:50:00");
  await kartAc(ikinci);
  await moveClock(clock, page, "2026-03-06T08:30:00");
  await page.click(`${inv} [data-act="cancel"]`);
  await page.waitForSelector(`${top} [name="reason"]`);
  ok(/06\.03\.2026 tarihiyle ters kayıt yazılır/.test(await textOf(top)), "dün açılmış kartta İptal Et: pencere bugünün gününü yazar");
  await page.click(`${top} button[type="submit"]`);
  await page.waitForFunction(sel => /İptal Edildi/.test(document.querySelector(sel)?.textContent || ""), inv);
  ok(db("SELECT cancel_date AS d FROM invoices WHERE id = ?", ikinci)[0].d === "2026-03-06", "yazılan gün penceredeki gündür");
  await closeAll();

  console.log("D3) Çift tık tek pencere açar; belge bu arada silinmişse nedeni yazılır");
  clock.advance({ minutes: 1 });
  const ucuncu = await fatura({ kind: "sale", accountId: musteri, issueDate: "2026-03-06", lines: kalem(50) });
  await kartAc(ucuncu);
  await page.dblclick(`${inv} [data-act="cancel"]`);
  await page.waitForSelector(`${top} [name="reason"]`);
  await page.waitForTimeout(700);
  ok((await page.$$(`${MODAL} [name="reason"]`)).length === 1, "çift tıkta bir İptal Et penceresi açılır");
  await page.click(`${top} button[type="submit"]`);
  await page.waitForFunction(sel => /İptal Edildi/.test(document.querySelector(sel)?.textContent || ""), inv);
  await page.waitForTimeout(500); // kapanan pencere sayfadan 160 ms sonra çıkar
  ok(!(await page.$('.hof-modal-backdrop [name="reason"]')), "iptalden sonra altta ikinci pencere kalmaz");
  clock.advance({ minutes: 1 });
  const dorduncu = await fatura({ kind: "sale", accountId: musteri, issueDate: "2026-03-06", lines: kalem(60) });
  await kartAc(dorduncu);
  const silinmis = url => url.pathname.endsWith(`/invoices/${dorduncu}`); // adresin sonunda şirket ve sayfa bilgisi var
  await page.route(silinmis, route => route.fulfill({ status: 404, contentType: "application/json", body: JSON.stringify({ ok: false, error: "Fatura bulunamadı." }) }));
  await page.click(`${inv} [data-act="cancel"]`);
  await page.waitForFunction(() => /Fatura bulunamadı/.test([...document.querySelectorAll(".hof-toast")].map(node => node.textContent).join(" ")));
  ok(await page.$eval(`${inv} [data-act="cancel"]`, node => !node.disabled), "silinmiş belgede İptal Et nedeni söyler, düğme kilitli kalmaz");
  await page.unroute(silinmis);
  await closeAll();

  console.log("E) Geçen yılın faturası, Aralık mahsubu yapılmış");
  await moveClock(clock, page, "2026-12-28T09:00:00");
  const aralik = await fatura({ kind: "sale", accountId: musteri, issueDate: "2026-12-28", lines: kalem(5000) });
  await moveClock(clock, page, "2027-01-03T09:00:00");
  await must("Aralık mahsubu", api.post(`${W}/tax/vat-offset`, { month: "2026-12" }));
  await kartAc(aralik);
  await page.click(`${inv} [data-act="cancel"]`);
  await page.waitForSelector(`${top} [name="reason"]`);
  ok(/31\.12\.2026 tarihiyle ters kayıt yazılır/.test(await textOf(top)), "pencere ters kaydın gününü 31.12.2026 söyler");
  await page.click(`${top} button[type="submit"]`);
  await page.waitForFunction(sel => /hiçbir kayıt değişmedi/.test(document.querySelector(sel)?.textContent || "") || /hiçbir kayıt değişmedi/.test(document.querySelector(".hof-toast-stack, .hof-toasts, .hof-toast")?.textContent || ""), top);
  const ret = `${await textOf(top)} ${await textOf(".hof-toast")}`;
  ok(/28\.12\.2026 tarihli.*Aralık 2026 KDV mahsubu yapılmış.*Ne yapmalı:.*mahsubunu geri alın, faturayı iptal edin, mahsubu yeniden yapın; ya da bu yıl iade faturası kesin\./.test(ret), "neden ve ne yapılacağı okunur");
  await shot("e-yil-kapali");
  ok(db("SELECT status FROM invoices WHERE id = ?", aralik)[0].status === "issued", "fatura iptal edilmedi");
} catch (error) {
  failed += 1;
  console.log(`✗ beklenmeyen hata: ${error.stack || error.message}`);
  await shot("hata", true).catch(() => null);
} finally {
  ok(errors.length === 0, `sayfa hatası yok${errors.length ? `: ${errors.slice(0, 5).join(" | ")}` : ""}`);
  console.log(`\n${failed ? "✗" : "✓"} senaryo-fatura-iptal-255: ${passed} geçti, ${failed} kaldı`);
  await browser.close();
  await server.close();
  rmSync(root, { recursive: true, force: true });
  process.exitCode = failed ? 1 : 0;
}
