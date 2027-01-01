// 2.5.8 1-k1.92 (= ET-49) EKRANDAN — 200'den çok belge seçilince hepsi işlenir (S-258-42 = A).
//   1. 205 taslak: Daha Fazla Göster + tümünü seç + Seçilenleri Kaydet → 205 kaydedildi, kalan taslak 0, numaralar tarih sırasında, tek sonuç cümlesi.
//   2. İkinci parçada bağlantı koparsa bildirim ne kadarının silindiğini söyler, kalan 5 belge seçili kalır; yeniden silince biter.
// Tarayıcısız kısım ve bütün sınırlar: test/toplu-200-258.test.mjs.
// Çalıştırma: npm run test:senaryo-toplu-200-258
import { UST, W, ortam } from "./gider-255-ortak.mjs";

const o = await ortam("senaryo-toplu-200-258");
const { api, must, ok, esit, adim, shot } = o;
const cari = await o.cari("Işıl Çiçekçilik", "customer");
const gunOnce = n => new Date(Date.parse("2026-11-05T12:00:00+03:00") - n * 86_400_000).toISOString().slice(0, 10);
for (let i = 0; i < 205; i += 1) await must("taslak", api.post(`${W}/invoices`, { kind: "sale", status: "draft", accountId: cari, issueDate: gunOnce(1 + ((i * 37) % 60)), lines: [{ name: "Halı", qty: 1, unitPrice: 100 + i, vatRate: 20 }] }));
const satirlar = () => o.store.all("SELECT id, status, issue_date AS gun, seq FROM invoices ORDER BY seq");
const adet = () => o.page.$$eval("tr[data-inv]", rows => rows.length);
/** Sekmedeki bütün satırları açar ve hepsini seçer. */
async function hepsiniSec(sekme) {
  await o.page.click(`[data-tab="${sekme}"]`);
  await o.page.waitForSelector("tr[data-inv]", { timeout: 20000 });
  for (let once = await adet(); once < 205; once = await adet()) {
    await o.page.click('[data-act="more"]');
    await o.page.waitForFunction(n => document.querySelectorAll("tr[data-inv]").length > n, once, { timeout: 20000 });
  }
  await o.page.click("[data-sel-all]");
}
async function bildirim(desen) {
  const handle = await o.page.waitForFunction(kaynak => [...document.querySelectorAll(".hof-toast")].map(node => node.innerText.trim()).find(yazi => new RegExp(kaynak).test(yazi)), desen, { timeout: 90000 });
  return handle.jsonValue();
}

try {
  await o.giris();
  await adim("1. 205 taslak tek seferde kaydedilir", async () => {
    await o.page.click("#hof-sidecard [data-action=invoices]");
    await o.page.waitForSelector('[data-tab="drafts"]', { timeout: 20000 });
    await hepsiniSec("drafts");
    ok(/\(205\)/.test(await o.page.textContent('[data-act="bulk-issue"]')), "düğmede 205");
    await o.page.click('[data-act="bulk-issue"]');
    await o.page.click(`${UST} [data-answer="yes"]`); // listede de aynı yazılı düğme var
    await bildirim("^205 belge kaydedildi\\.");
    await shot("1-kaydedildi");
    const rows = satirlar();
    esit(rows.filter(row => row.status !== "issued").length, 0, "kalan taslak");
    esit(rows.map(row => row.gun), rows.map(row => row.gun).sort(), "numaralar tarih sırasında");
  });
  await adim("2. İkinci parçada bağlantı koparsa kalan söylenir; yeniden silince biter", async () => {
    let istek = 0;
    await o.page.route("**/api/workspace/invoices/bulk-delete*", route => {
      istek += 1;
      return istek === 2 ? route.abort() : route.continue();
    });
    await hepsiniSec("sale");
    await o.page.click('[data-act="bulk-delete"]');
    await o.page.fill(`${UST} input[name="adet"]`, "205");
    await o.page.click(`${UST} form [type="submit"]`);
    const yazi = await bildirim("işlem yarıda kaldı");
    ok(yazi.startsWith("200 belge silindi (Silinenler'den geri alınabilir); işlem yarıda kaldı, 5 belgenin sonucu alınamadı, işlenmeyenler seçili bırakıldı: "), `ne kadarının silindiği yazılır: ${yazi}`);
    await shot("2-yarida");
    esit(satirlar().length, 5, "kalan belge");
    await o.page.waitForFunction(() => /\(5\)/.test(document.querySelector('[data-act="bulk-delete"]')?.textContent || ""), null, { timeout: 20000 });
    esit(await o.page.$$eval("[data-sel]:checked", kutular => kutular.length), 5, "listede işaretli satır");
    await o.page.click('[data-act="bulk-delete"]');
    await o.page.fill(`${UST} input[name="adet"]`, "5");
    await o.page.click(`${UST} form [type="submit"]`);
    await bildirim("^5 belge silindi");
    esit(satirlar().length, 0, "hepsi silindi");
  });
} catch (error) {
  ok(false, `beklenmeyen hata: ${error.stack || error.message}`);
} finally {
  await o.bitir();
}
