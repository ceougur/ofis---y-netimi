// 2.5.7 K1 EKRANDAN — Silmenin kaydı ve "faturam nerede" sorusu (kullanıcı, 26.12.2026).
//   1. Toplu fatura silme penceresi (S-257-1 = A): belgeler tek tek; adet kutusu boş, sayı tutmadan Sil kapalı ve nedeni yazılı; tutunca silinir.
//   2. Yönetim › Değişiklik Geçmişi: Silmeler süzgecinde tek satır, "Belgeleri Göster" ile üç belge; kapanır.
//   3. Numarayla arama: "Aranan Kayıt" cümlesi kim / ne zaman / nereden / kaç belgeyle birlikte; silinmemiş belgeye "silindi" denmez.
//   4. Hata Kaydı: reddedilen silme nedeniyle görünür. Destek Dosyası: pencere cümlesi ve inen dosya (ad ve telefon yok).
//   5. Yetki: yönetici olmayan, geçmişi gören kullanıcıda Destek Dosyası ve Hata Kaydı görünmez.
//   6. Pencere açıkken seçili taslak kaydedilirse hiçbir belge silinmez; pencere güncel listeyle yeniden açılır ve adet sorar.
// DERS 59 (beklenen ↔ yanlış kod): 1 "2" yazınca kapalı ↔ yalnız boşluğa bakan · 2 satır 1 ↔ belge başına satır · 3 "3 belgeyle birlikte" ↔ seçilen sayı (4) · 5 gizli ↔ yalnız sunucuda 403.
// Çalıştırma: npm run test:senaryo-gecmis-257
import { readFileSync } from "node:fs";
import { unzipSync } from "../fixtures/xlsx-oku.mjs";
import { createUser } from "../helpers.mjs";
import { MODAL, W, ortam } from "./gider-255-ortak.mjs";

const o = await ortam("senaryo-gecmis-257");
const { api, must, ok, esit, adim, shot } = o;
const INV = `${MODAL} .hof-invoices-modal`;
const duz = text => String(text || "").replace(/\s+/g, " ").trim();
const C = await o.cari("Işıl Çiçekçilik", "customer", { phone: "0500 111 22 33" });
const fatura = tutar => must("fatura", api.post(`${W}/invoices`, { kind: "sale", accountId: C, issueDate: "2026-11-02", lines: [{ name: "Hizmet", qty: 1, unitPrice: tutar, vatRate: 0 }], payment: { rest: "open" }, force: true, similarOk: true }));
const docs = [await fatura(101), await fatura(102), await fatura(103), await fatura(104)];
const { lines: [{ id: satir }] } = await must("oku", api.get(`${W}/invoices/${docs[3].id}`));
await must("iade", api.post(`${W}/invoices`, { kind: "sale_return", accountId: C, issueDate: "2026-11-03", originalId: docs[3].id, lines: [{ originLineId: satir, name: "Hizmet", qty: 1, unitPrice: 104, vatRate: 0 }], payment: { rest: "open" }, force: true }));
const kalan = await fatura(500);

const gecmis = async page => {
  await page.goto(`${o.server.base}/admin.html#audit`, { waitUntil: "load" });
  await page.click('.adm-tabs [data-tab="audit"]');
  await page.waitForFunction(() => !/Yükleniyor/.test(document.querySelector("#adm-audit")?.textContent || "Yükleniyor"), null, { timeout: 30000 });
};
const satirlar = () => o.page.$$eval("#adm-audit > tr", rows => rows.map(row => row.innerText.replace(/\s+/g, " ").trim()));
const ara = async metin => {
  await o.page.click("#adm-audit-q");
  await o.page.keyboard.press("Control+A");
  await o.page.keyboard.press("Backspace");
  const yanit = o.page.waitForResponse(res => res.url().includes("/audit/where") && res.url().includes(encodeURIComponent(metin)), { timeout: 15000 });
  await o.yaz(metin);
  await yanit;
  await o.page.waitForFunction(() => !document.querySelector("#adm-audit-where").hidden, null, { timeout: 15000 });
};

try {
  await o.giris();
  await adim("1. Toplu silme penceresi: liste, adet, neden", async () => {
    await o.page.evaluate(() => void window.HOF.invoices.open());
    await o.page.click(`${INV} [data-tab="all"]`);
    for (const doc of docs) await o.page.check(`${INV} input[data-sel="${doc.id}"]`);
    await o.page.click(`${INV} [data-act="bulk-delete"]`);
    await o.page.waitForSelector(`${MODAL} input[name="adet"]`);
    const liste = await o.page.$$eval(`${MODAL} .hof-bulk-list li`, nodes => nodes.map(node => node.innerText.replace(/\s+/g, " ").trim()));
    esit(liste.length, 4, "listelenen belge");
    ok(docs.every(doc => liste.some(item => item.includes(doc.number) && item.includes("Işıl Çiçekçilik"))), `numara ve cari yazılı: ${liste[0]}`);
    const dugme = `${MODAL} form button[type="submit"]`;
    const neden = () => o.metin(`${MODAL} [data-bulk-reason]`);
    esit([await o.page.inputValue(`${MODAL} input[name="adet"]`), await o.page.isDisabled(dugme)], ["", true], "kutu boş, Sil kapalı");
    esit(await neden(), "Kaydedilmiş belge siliniyor. Silmek için seçili belge sayısını yazın.", "neden");
    await o.page.click(`${MODAL} input[name="adet"]`);
    await o.yaz("2");
    ok((await o.page.isDisabled(dugme)) && /4 belge seçili/.test(await neden()), `yanlış sayıda kapalı: ${await neden()}`);
    await shot("1-toplu-silme-kapali");
    await o.page.keyboard.press("Backspace");
    await o.yaz("4");
    esit([await o.page.isDisabled(dugme), await neden()], [false, ""], "doğru sayıda açık");
    await o.page.fill(`${MODAL} input[name="reason"]`, "Deneme kayıtları");
    await o.page.click(dugme);
    await o.page.waitForFunction(() => [...document.querySelectorAll(".hof-toast")].some(node => /3 belge silindi/.test(node.innerText)), null, { timeout: 15000 });
    await shot("1-toplu-silme-bitti");
  });
  await adim("2. Değişiklik Geçmişi: tek satır, açılınca belgeler", async () => {
    await gecmis(o.page);
    await o.page.selectOption("#adm-audit-type", "silmeler");
    await o.page.waitForFunction(() => document.querySelectorAll("#adm-audit [data-batch]").length === 1, null, { timeout: 15000 });
    const rows = await satirlar();
    esit(rows.length, 1, "Silmeler süzgecinde satır");
    ok(/Faturaları birlikte sildi/.test(rows[0]) && /3 belge birlikte silindi · 4 belge seçilmişti · Neden: Deneme kayıtları/.test(rows[0]), rows[0]);
    await o.page.click("#adm-audit [data-batch]");
    await o.page.waitForSelector("#adm-audit .adm-batch li");
    const belgeler = await o.page.$$eval("#adm-audit .adm-batch li", nodes => nodes.map(node => node.innerText));
    ok(belgeler.length === 3 && docs.slice(0, 3).every(doc => belgeler.some(item => item.includes(doc.number) && item.includes("Işıl Çiçekçilik"))), `belgeler: ${belgeler[0]}`);
    await shot("2-silmeler");
    await o.page.click("#adm-audit [data-batch]");
    esit(await o.page.$$eval("#adm-audit .adm-batch", nodes => nodes.length), 0, "liste kapandı");
  });
  await adim("3. Kaydım nerede: numarayla arama", async () => {
    await o.page.click("#adm-audit-all");
    await ara(docs[0].number);
    const cumle = await o.metin("#adm-audit-where");
    ok(cumle.includes(`${docs[0].number} (Işıl Çiçekçilik, ₺101,00) 05.11.2026`) && /tarafından sunucu bilgisayarından, 3 belgeyle birlikte silindi\./.test(cumle), cumle);
    await shot("3-aranan-kayit");
    await ara(kalan.number);
    const duran = await o.metin("#adm-audit-where");
    ok(/silinmedi; 02\.11\.2026 tarihiyle kayıtlı\./.test(duran) && !/silindi\./.test(duran), duran);
    await o.page.click("#adm-audit-all");
    await o.page.waitForFunction(() => document.querySelector("#adm-audit-where").hidden, null, { timeout: 15000 });
    esit(await o.page.$$eval(".adm-audit-filters input", nodes => nodes.map(node => node.value)), ["", "", ""], "Bütün Geçmiş süzgeçleri temizledi");
  });
  await adim("4. Hata Kaydı ve Destek Dosyası", async () => {
    await o.page.click("#adm-errors-box > summary");
    await o.page.waitForFunction(() => /Reddedilen Silme/.test(document.querySelector("#adm-errors").textContent), null, { timeout: 15000 });
    ok(/Reddedilen Silme · Faturalar/.test(await o.metin("#adm-errors")) && /iade faturası var/.test(await o.metin("#adm-errors")), await o.metin("#adm-errors"));
    await o.page.click("#adm-support-file");
    await o.page.waitForSelector(`${MODAL} [data-answer="yes"]`);
    const pencere = duz(await o.page.textContent(MODAL));
    ok(/müşteri adı, telefon, adres, vergi \/ kimlik no, IBAN, not ve açıklama girmez/.test(pencere) && /hiçbir yere göndermez/.test(pencere), "pencere neyin girmediğini yazıyor");
    await shot("4-destek-dosyasi");
    const [inen] = await Promise.all([o.page.waitForEvent("download"), o.page.click(`${MODAL} [data-answer="yes"]`)]);
    ok(/^DestekOfis-Destek-Dosyasi .*\.xlsx$/.test(inen.suggestedFilename()), inen.suggestedFilename());
    const metin = unzipSync(readFileSync(await inen.path()));
    ok(metin.includes("Hata Kaydı") && metin.includes(docs[0].number) && !/Işıl|Çiçekçilik|0500 111 22 33/.test(metin), "dosyada belge numarası var, ad ve telefon yok");
  });
  await adim("5. Yönetici olmayan kullanıcı", async () => {
    await createUser(o.server, api.client, { username: "uzman", role: "avukat", password: "Personel-2026!" });
    const context = await o.browser.newContext({ viewport: { width: 1366, height: 900 }, locale: "tr-TR" });
    const page = await context.newPage();
    await page.goto(`${o.server.base}/`);
    await page.fill("#hof-auth input[name=username]", "uzman");
    await page.fill("#hof-auth input[name=password]", "Personel-2026!");
    await Promise.all([page.waitForEvent("load"), page.click('#hof-auth button[type="submit"]')]);
    await page.waitForFunction(() => Boolean(window.HOF?.user), null, { timeout: 30000 });
    await gecmis(page);
    esit([await page.isVisible("#adm-audit"), await page.isVisible("#adm-support-file"), await page.isVisible("#adm-errors-box")], [true, false, false], "geçmiş görünür; Destek Dosyası ve Hata Kaydı görünmez");
    await o.shot("5-yetkisiz", page);
    await context.close();
  });
  await adim("6. Pencere açıkken seçili taslak kaydedilir", async () => {
    const taslak = tutar => must("taslak", api.post(`${W}/invoices`, { kind: "sale", status: "draft", accountId: C, issueDate: "2026-11-02", lines: [{ name: "Hizmet", qty: 1, unitPrice: tutar, vatRate: 0 }], payment: { rest: "open" }, force: true, similarOk: true }));
    const iki = [await taslak(601), await taslak(602)];
    await o.page.goto(`${o.server.base}/`, { waitUntil: "load" });
    await o.page.waitForFunction(() => Boolean(window.HOF?.user), null, { timeout: 30000 });
    await o.page.evaluate(() => void window.HOF.invoices.open());
    await o.page.click(`${INV} [data-tab="all"]`);
    for (const doc of iki) await o.page.check(`${INV} input[data-sel="${doc.id}"]`);
    await o.page.click(`${INV} [data-act="bulk-delete"]`);
    const dugme = `${MODAL} form button[type="submit"]`;
    await o.page.waitForSelector(`${MODAL} .hof-bulk-list li`);
    esit((await o.page.$$(`${MODAL} input[name="adet"]`)).length, 0, "yalnız taslakta adet sorulmaz");
    await must("kaydet", api.post(`${W}/invoices/bulk-issue`, { ids: [iki[0].id], force: true }));
    await o.page.click(dugme);
    await o.page.waitForSelector(`${MODAL} input[name="adet"]`, { timeout: 15000 });
    const giris = duz(await o.page.textContent(`${MODAL} .hof-modal-text`));
    ok(/hiçbir belge silinmedi\. 1 kaydedilmiş, 1 taslak/.test(giris), giris.slice(0, 120));
    esit(await o.page.isDisabled(dugme), true, "adet yazılmadan Sil kapalı");
    await shot("6-yeniden-sorar");
    await o.page.click(`${MODAL} input[name="adet"]`);
    await o.yaz("2");
    await o.page.click(dugme);
    await o.page.waitForFunction(() => [...document.querySelectorAll(".hof-toast")].some(node => /2 belge silindi/.test(node.innerText)), null, { timeout: 15000 });
  });
} catch (error) {
  ok(false, `beklenmeyen hata: ${error.stack || error.message}`);
} finally {
  await o.bitir();
}
