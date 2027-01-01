// 2.5.8 gorunum-ekran-2 (S-258-38 = A) EKRANDAN: yerleşim küçüklerinin gerçek tarayıcıda ölçülen parçası (odak, sıra, yer). Kalanı test/yerlesim-258.test.mjs'te, tarayıcısız.
//   1. T1-36: e-Belge işareti olmayan firmada fatura formu açılışta da hesap beklerken de "Faturayı Kaydet"; işaretli firmada "Kaydet ve Gönder" açılışta vardır.
//   2. T3-64: Tahsilat Ekle'de "Müşterinin borcu…" cümlesi tutar kutusunun altında, üstteki paragrafta yok. 1366 ve 390 genişlikte.
//   3. T1-37: Hangi Taksite'de seçilen uzun nedenin tamamı kutunun ipucunda.
//   4. T3-50 / T4-31: kayıt → satırsız Boş Sayfa → kayıt: başlık, alanlar, Belgeler, İşlem Geçmişi yukarıdan aşağı aynı sırada.
//   5. T1-52: belge boşluk tuşuyla işaretlenince odak o kutuda kalır. Tarayıcısız ÜRETİLEMEDİ, kod değişmedi; bu adım kırmızı çıkarsa kusur gerçektir.
//   6. T2-65 telefon (390 × 844): şirketi olmayan hesapta şirket kutusu yok; öbür sekmede girilen tahsilat bu sekmenin listesine gelir, açık form silinmez.
//   7. Ölçüler (T1-32, T2-62, T2-50 / T3-36, T3-51): KDV Mahsup penceresinde satırlar üst üste binmez; telefonda belge no ve Taksitler sekmeleri pencereden taşmaz; Ofis Adı'nın Kaydet'i kutuyla
//      aynı hizada biter; Mesajlar açıkken bildirim ve vade uyarısı ekranın içinde. Dar pencerede fatura formunun ve kartının kalemleri sağdan kesilmez (müşteri, 01.01.2027).
//   8. T2-62, S-258-121: Düzenle'den Vazgeç, açılan faturanın kartına döner; değişiklik yoksa soru çıkmaz.
//   9. T3-51 / T4-31: çok sayfalı tabloda alt satırdaki toplam hiçbir genişlikte kesilmez, yanındaki sayının üstüne binmez. T1-66: eklenen kayıt Sayfalar kutusundaki sayıya yansır.
// DERS 59 (beklenen ↔ yanlış kod): 1 işaretli firmada düğme var ↔ düğmeyi hesaba dek saklayan · 2 cümle bir kez ↔ iki yerde bırakan · 4 ikinci dönüş de ↔ yalnız ilkini düzelten ·
//   7 ekranın içinde VE sohbetin yazı kutusunun üstünde değil ↔ bildirimi görünmez yapan · 9 her genişlikte tam rakam ↔ yalnız 1366'yı düzelten · 6 12,34 yerinde ↔ sayfayı baştan açan.
// Çalıştırma: node --disable-warning=ExperimentalWarning test/e2e/senaryo-yerlesim-258.mjs
import { ADMIN_PASSWORD, createUser } from "../helpers.mjs";
import { MODAL, UST, W, ortam, tl } from "./gider-255-ortak.mjs";

const o = await ortam("senaryo-yerlesim-258", { sunucu: { edocEnabled: true } });
const { api, must, ok, esit, shot } = o;
const F = `${MODAL} .hof-invoices-modal`;
const KISI = "Personel-2026!";

const sahne = await must("tablo", api.post(`${W}/dataset/stage`, { kind: "excel", fileName: "Liste.xlsx", sheets: [{ name: "Liste", matrix: [["Dosya No", "Müvekkil", "Durum"], ["2026/1", "Ayşe Demir", "Açık"], ["2026/2", "Veli Er", "Açık"]] }] }));
await must("tablo onayı", api.post(`${W}/dataset/commit`, { stageId: sahne.stageId, mode: "replace", confirm: true }));
const ayse = await o.cari("Ayşe Demir", "customer");
await o.hareket(ayse, { kind: "debt", amount: "1000" });
// Mevcut borca kart; carinin seçilmeden yazılan tahsilatı 1. taksiti kapalı gösterir: listede uzun neden.
const nil = await o.cari("Nil Uz", "customer");
await must("taksitli borç", api.post(`${W}/invoices`, { kind: "sale", accountId: nil, issueDate: "2026-10-01", lines: [{ name: "Hizmet", qty: 1, unitPrice: 900, discountRate: 0, vatRate: 0 }], payment: { cash: [], cheques: [], endorse: [], rest: "open" } }));
const kart = await must("kart", api.post(`${W}/plans`, { name: "Nil Uz Kart", registeredOn: "2026-10-02", total: "900,00", accountId: nil, mode: "auto", count: "3", firstDue: "2026-12-01", coversBalance: true }));
const kartId = kart.id ?? kart.plan?.id;
await o.hareket(nil, { kind: "in", amount: "100", method: "cash", cashForce: true, similarOk: true });
const veli = await o.cari("Veli Er", "customer");
const fatura = await must("fatura", api.post(`${W}/invoices`, { kind: "sale", accountId: veli, issueDate: "2026-11-02", lines: [{ name: "Hizmet", qty: 1, unitPrice: 400, discountRate: 0, vatRate: 0 }], payment: { cash: [], cheques: [], endorse: [], rest: "open" } }));
await o.hareket(veli, { kind: "credit", amount: "100" });

let page;
/** Görünen öğelerin dikdörtgeni: [üst, alt]; görünmüyorsa null. */
const yer = (selector, p = page) => p.$eval(selector, node => (node.getClientRects().length ? [node.getBoundingClientRect().top, node.getBoundingClientRect().bottom].map(Math.round) : null)).catch(() => null);
const dugmeler = () => page.$$eval(`${F} [data-form-actions] [data-act^="issue"]`, nodes => nodes.filter(node => node.getClientRects().length).map(node => node.textContent.trim()));
const yeniFatura = async () => {
  await o.kapat();
  await page.evaluate(() => void window.HOF.invoices.open({ account: {} }));
  await page.click(`${F} [data-act="new"]`);
  await page.click(`${F} [data-scenario="goods_sale"]`);
  await page.waitForSelector(`${F} [data-lines]`);
};

try {
  page = await o.giris();

  await o.adim("1. Kaydet ve Gönder", async () => {
    await page.route("**/api/workspace/invoices/calc*", async route => {
      await new Promise(done => setTimeout(done, 1500));
      await route.continue().catch(() => null);
    });
    await yeniFatura();
    esit(await dugmeler(), ["Faturayı Kaydet"], "işareti olmayan firma, açılış");
    await page.click(`${F} [data-acc-query]`);
    await o.yaz("Ayşe");
    await page.waitForSelector(`${F} .hof-acc-picker li[data-id]`);
    await page.dispatchEvent(`${F} .hof-acc-picker li[data-id]`, "mousedown");
    await page.click(`${F} [data-l="0"][data-f="name"]`);
    await o.yaz("Hizmet");
    await page.click(`${F} [data-l="0"][data-f="unitPrice"]`);
    await o.yaz("100");
    await page.waitForTimeout(700);
    esit(await dugmeler(), ["Faturayı Kaydet"], "hesap beklenirken");
    await shot("1-isaretsiz");
    await page.unroute("**/api/workspace/invoices/calc*");
    await must("işaret", api.put(`${W}/invoices/settings`, { efatura: true, earsiv: true }));
    await yeniFatura();
    esit(await dugmeler(), ["Kaydet, Sonra Gönder", "Kaydet ve Gönder"], "işaretli firma, açılış");
    await shot("1-isaretli");
    await must("işaret geri", api.put(`${W}/invoices/settings`, { efatura: false, earsiv: false }));
    await o.kapat();
  });

  await o.adim("2. Borç cümlesinin yeri", async () => {
    const CUMLE = "Müşterinin borcu ₺300,00, ₺100,00'yi Mahsup Et ile bu faturadan düşebilirsiniz.";
    for (const [width, height] of [[1366, 768], [390, 844]]) {
      await page.setViewportSize({ width, height });
      await page.evaluate(id => void window.HOF.invoices.payDoc(id), fatura.id);
      await page.waitForSelector(`${UST} form [name="amount"]`);
      await page.waitForTimeout(400);
      const olcu = await page.$eval(`${UST} form [name="amount"]`, node => {
        const alt = node.closest(".hof-field").querySelector("small");
        return { yazi: alt?.textContent.trim() || "", altta: Boolean(alt) && alt.getBoundingClientRect().top >= node.getBoundingClientRect().bottom, sigar: Boolean(alt) && alt.scrollWidth <= alt.clientWidth + 1, kac: node.closest(".hof-modal").textContent.split("Müşterinin borcu").length - 1 };
      });
      esit(olcu, { yazi: CUMLE, altta: true, sigar: true, kac: 1 }, `${width} piksel`);
      await page.selectOption(`${UST} form [name="method"]`, "bank");
      ok(!/Müşterinin borcu/.test(await o.metin(`${UST} .hof-modal-text`)), "yol değişince üstteki paragrafa dönmez");
      await shot(`2-borc-${width}`);
      await o.kapat();
    }
    await page.setViewportSize({ width: 1366, height: 768 });
  });

  await o.adim("3. Hangi Taksite", async () => {
    await page.evaluate(async id => {
      const plan = await window.HOF.api(`/api/workspace/plans/${encodeURIComponent(id)}`);
      window.HOF.plans.collect(plan, plan.items[0]);
    }, kartId);
    const KUTU = `${UST} form select[name="itemId"]`;
    await page.waitForSelector(KUTU);
    const oku = () => page.$eval(KUTU, node => [node.title, node.selectedOptions[0].textContent.trim()]);
    const [ipucu, secili] = await oku();
    ok(/kapalı görünüyor\)$/.test(secili), `ön koşul: nedeni yazan taksit seçili (${secili})`);
    esit(ipucu, secili, "ipucu = seçilenin tamamı");
    await page.selectOption(KUTU, { index: 2 });
    const [sonra, yeni] = await oku();
    ok(sonra === yeni && sonra !== ipucu, `seçim değişince ipucu da değişir: ${sonra}`);
    await o.kapat();
  });

  await o.adim("4. Satırsız sayfadan dönüş", async () => {
    const BOLUM = [".detail-panel .detail-header", ".detail-panel .dynamic-detail-grid", "#hof-documents", "#hof-activity"];
    const sira = async () => {
      const ustler = (await Promise.all(BOLUM.map(selector => yer(selector)))).map(kutu => kutu?.[0] ?? null);
      return !ustler.includes(null) && ustler.every((ust, i) => !i || ust > ustler[i - 1]);
    };
    const kayitSec = async no => {
      await page.click(`.dynamic-table tbody tr[data-hof-key="${no}"]`);
      await page.waitForFunction(key => document.querySelector(".detail-panel")?.dataset.hofKey === key, no);
      await page.waitForTimeout(700);
    };
    await kayitSec("2026/1");
    ok(await sira(), "ön koşul: ilk açılışta başlık, alanlar, Belgeler, İşlem Geçmişi");
    await page.click(".hof-pages-open");
    await page.click("#hof-pages-box [data-add]");
    await page.click('[data-add-source="blank"]');
    await page.locator(`${UST} form input`).first().fill("Not Sayfası");
    await page.locator(`${UST} form button[type=submit]`).first().click();
    await page.waitForFunction(() => document.body.classList.contains("hof-free-mode") && !document.querySelector(".hof-modal-backdrop"));
    for (const no of ["2026/1", "2026/2"]) {
      await page.evaluate(() => void window.HOF.selectTab("Not Sayfası"));
      await page.waitForFunction(() => document.body.classList.contains("hof-free-mode") && !document.querySelector(".detail-panel .detail-header"));
      await page.evaluate(() => void window.HOF.selectTab("Liste"));
      await page.waitForSelector(`.dynamic-table tbody tr[data-hof-key="${no}"]`);
      await kayitSec(no);
      ok(await sira(), `dönüşte sıra aynı (${no})`);
    }
    await shot("4-donus");
  });

  await o.adim("5. Belge işaretlenince odak", async () => {
    await page.evaluate(async () => {
      const png = Uint8Array.from(atob("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg=="), harf => harf.charCodeAt(0));
      await window.HOF.documents.upload([1, 2].map(n => new File([png], `Foto ${n}.png`, { type: "image/png" })));
    });
    const KUTU = "#hof-documents [data-doc-pick]";
    await page.waitForFunction(selector => document.querySelectorAll(selector).length === 2, KUTU);
    await page.waitForTimeout(1200); // küçük resimler yerine gelsin
    await page.focus(KUTU);
    const odak = () => page.evaluate(selector => [...document.querySelectorAll(selector)].indexOf(document.activeElement), KUTU);
    for (const isaretli of [true, false]) {
      await page.keyboard.press("Space");
      await page.waitForTimeout(900);
      esit([await page.$eval(KUTU, node => node.checked), await odak()], [isaretli, 0], isaretli ? "işaretlenince" : "işaret kalkınca");
    }
    await page.keyboard.press("Space");
    await page.keyboard.press("Tab");
    ok((await odak()) !== 0 && (await page.evaluate(() => Boolean(document.activeElement?.closest("#hof-documents")))), "Tab listede sürer, sayfa başına dönmez");
    await shot("5-odak");
  });

  await o.adim("7. Ölçüler", async () => {
    const kutu = selector => page.$eval(selector, node => (({ left, right, top, bottom }) => ({ left: Math.round(left), right: Math.round(right), top: Math.round(top), bottom: Math.round(bottom) }))(node.getBoundingClientRect()));
    const tasan = () => page.$eval(`${UST} .hof-modal`, node => node.scrollWidth - node.clientWidth);
    for (const [width, height] of [[1366, 768], [390, 844]]) {
      await page.setViewportSize({ width, height });
      await page.evaluate(() => void window.HOF.vatOffset({ month: "2026-10" }));
      await page.waitForSelector("[data-vat-root] .hof-modal-text");
      await page.waitForTimeout(500);
      const bosluk = await page.$eval("[data-vat-root]", root => {
        const parcalar = [...root.children].filter(node => node.getClientRects().length).map(node => node.getBoundingClientRect());
        return Math.min(...parcalar.slice(1).map((r, i) => Math.round(r.top - parcalar[i].bottom)));
      });
      ok(bosluk >= 4, `${width}: KDV Mahsup penceresinde en dar aralık ${bosluk} piksel`);
      await shot(`7-kdv-${width}`);
      await o.kapat();
    }
    for (const width of [800, 641, 390, 360]) {
      await page.setViewportSize({ width, height: 844 });
      await page.evaluate(id => void window.HOF.invoices.openDoc(id), fatura.id);
      await page.waitForSelector(`${F} [data-act="modify"]`);
      // Müşteri (01.01.2027): dar pencerede fatura kartı da kesilmez — tutar pencerenin içinde, kalemler alt alta; geniş pencerede tablo.
      const [tutar, kart] = [await kutu(`${F} .hof-chq-amount strong`), await kutu(`${UST} .hof-modal`)];
      const satirlar = await page.$eval(`${F} .hof-inv-doc-lines`, node => ({ tasan: node.parentElement.scrollWidth - node.parentElement.clientWidth, tablo: Boolean(node.querySelector("thead").getClientRects().length), yazi: node.innerText }));
      ok(tutar.right <= kart.right - 10 && satirlar.tasan <= 1 && satirlar.tablo === width > 760 && /Hizmet/.test(satirlar.yazi), `${width}: kartın tutarı pencerenin içinde (${tutar.right} / ${kart.right}), kalemler ${satirlar.tablo ? "tablo" : "alt alta"}, taşan ${satirlar.tasan}`);
      await shot(`7-kart-${width}`);
      await page.click(`${F} [data-act="modify"]`);
      await page.waitForSelector(`${F} .hof-inv-nextno b`);
      const [no, pencere] = [await kutu(`${F} .hof-inv-nextno b`), await kutu(`${UST} .hof-modal`)];
      ok(no.right <= pencere.right - 10 && no.left > pencere.left && (await tasan()) <= 0, `${width}: belge no pencerenin içinde (${no.left}–${no.right}, pencere ${pencere.left}–${pencere.right})`);
      // S-258-121 = A: çok dar pencerede (640 ve altı) müşteri kutusu satırı tek başına alır, düğmeler altında; dar pencerede (760 ve altı) kalem araçlarının gri zemini yoktur. Geniş pencerede yan yana ve zeminli.
      const [musteri, yeni] = [await kutu(`${F} .hof-inv-account-row > :first-child`), await kutu(`${F} .hof-inv-account-new`)];
      const zemin = await page.$$eval(`${F} .hof-inv-line-tools, ${F} .hof-inv-line-tools span`, nodes => nodes.filter(node => getComputedStyle(node).backgroundColor !== "rgba(0, 0, 0, 0)").length);
      if (width > 640) ok(yeni.left >= musteri.right, `${width}: müşteri kutusu ile düğmeler yan yana`);
      else ok(musteri.right - musteri.left >= width - 100 && yeni.top >= musteri.bottom, `${width}: müşteri kutusu ${musteri.right - musteri.left} piksel, düğmeler altında`);
      ok(width > 760 ? zemin > 0 : zemin === 0, `${width}: kalem araçlarının gri zemini ${width > 760 ? "var" : "yok"} (${zemin})`);
      // Müşteri (01.01.2027): dar pencerede kalem tablosu sağdan kesilmez; bütün kutular tablonun içinde, başlıkları üstlerinde. Geniş pencerede tablo tablodur.
      const kalem = await page.$eval(`${F} .hof-inv-lines-scroll`, node => {
        const sag = node.getBoundingClientRect().right;
        const kutular = [...node.querySelectorAll("input, select, button, [data-line-net]")].filter(item => item.getClientRects().length);
        const miktar = getComputedStyle(node.querySelector('[data-f="qty"]').closest("td"), "::before").content;
        return { kutu: kutular.length, disarida: kutular.filter(item => item.getBoundingClientRect().right > sag).length, baslik: miktar, tablo: Boolean(node.querySelector("thead").getClientRects().length) };
      });
      if (width > 760) ok(kalem.tablo && kalem.baslik === "none", `${width}: kalemler tablo (başlık satırıyla)`);
      else ok(kalem.kutu >= 9 && kalem.disarida === 0 && kalem.baslik === '"Miktar"' && !kalem.tablo, `${width}: kalemin ${kalem.kutu} kutusu da tablonun içinde (dışarıda ${kalem.disarida})`);
      await shot(`7-belge-no-${width}`);
      await o.kapat();
    }
    for (const width of [390, 360]) {
      await page.setViewportSize({ width, height: 844 });
      await page.evaluate(() => void window.HOF.plans.open());
      await page.waitForSelector(`${UST} [data-status="all"]`);
      await page.waitForTimeout(500);
      const [tumu, pencere] = [await kutu(`${UST} [data-status="all"]`), await kutu(`${UST} .hof-modal`)];
      ok(tumu.right <= pencere.right - 10 && (await tasan()) <= 0, `${width}: Tümü düğmesi pencerenin içinde (${tumu.right} ≤ ${pencere.right})`);
      await shot(`7-taksitler-${width}`);
      await o.kapat();
    }
    const yonetim = await page.context().newPage();
    await yonetim.setViewportSize({ width: 1366, height: 768 });
    await yonetim.goto(`${o.server.base}/admin.html#system`);
    await yonetim.waitForSelector("#adm-office-save", { state: "visible" });
    await yonetim.waitForTimeout(800);
    const altlar = await yonetim.$$eval("#adm-office-name, #adm-office-save", nodes => nodes.map(node => Math.round(node.getBoundingClientRect().bottom)));
    esit(altlar[1] - altlar[0], 0, "Ofis Adı kutusu ile Kaydet aynı hizada biter");
    await yonetim.close();
    for (const width of [500, 683, 768, 1024, 1366]) {
      await page.setViewportSize({ width, height: 900 });
      await page.evaluate(() => {
        void window.HOF.chat.open();
        document.body.classList.add("hof-notice-open");
        if (!document.querySelector(".hof-notices")) document.body.appendChild(Object.assign(document.createElement("div"), { className: "hof-notices", innerHTML: '<div class="hof-notice is-visible">Deneme</div>' }));
        window.HOF.toast("Kayıt silinemedi: bu cariye bağlı açık taksit kartı var, önce kartı kapatın ya da silin.", { type: "error" });
      });
      await page.waitForTimeout(700);
      const [bildirim, uyari] = [await kutu(".hof-toasts"), await kutu(".hof-notices")];
      ok([bildirim, uyari].every(r => r.left >= 0 && r.right <= width) && bildirim.right - bildirim.left >= 280 && (width > 767 || Math.max(bildirim.bottom, uyari.bottom) <= 900 - 90), `${width}: bildirim ${bildirim.left}–${bildirim.right}, vade uyarısı ${uyari.left}–${uyari.right}, alt ${bildirim.bottom} / ${uyari.bottom}`);
      await shot(`7-mesajlar-${width}`);
      await page.evaluate(() => void window.HOF.chat.close());
    }
    await page.setViewportSize({ width: 1366, height: 768 });
  });

  await o.adim("8. Düzenle'den Vazgeç", async () => {
    await page.evaluate(id => void window.HOF.invoices.openDoc(id), fatura.id);
    await page.waitForSelector(`${F} [data-act="modify"]`);
    const baslik = await page.$eval(`${F} .hof-plan-title h3`, node => node.textContent);
    // S-258-121 = A: dokunulmamış formda soru çıkmaz, not yazılmışsa çıkar; ikisinde de belgenin kartına dönülür.
    for (const dokun of [false, true]) {
      await page.click(`${F} [data-act="modify"]`);
      await page.waitForSelector(`${F} [data-lines]`);
      await page.waitForTimeout(900); // ön hesap belge türünü doldurur
      if (dokun) await page.fill(`${F} [data-f="note"]`, "Yeni açıklama");
      await page.click(`${F} .hof-plan-back[data-act="cancel-form"]`);
      await page.waitForTimeout(400);
      const soru = await page.$(`${UST} [data-answer="yes"]`);
      esit(Boolean(soru), dokun, dokun ? "not yazılınca sorar" : "dokunulmadıysa sormaz");
      if (soru) await soru.click();
      await page.waitForSelector(`${F} [data-act="modify"]`);
      esit(await page.$eval(`${F} .hof-plan-title h3`, node => node.textContent), baslik, "aynı faturanın kartı");
    }
    await o.kapat();
  });

  await o.adim("9. Çok sayfalı tablo", async () => {
    const satirlar = Array.from({ length: 1200 }, (_, i) => [`2026/${i + 1}`, `Müvekkil ${i + 1}`, "Açık", i ? "412.500,00" : "123.456.789,45", `${String((i % 28) + 1).padStart(2, "0")}.${i % 2 ? 11 : 12}.2026`]);
    const s2 = await must("büyük tablo", api.post(`${W}/dataset/stage`, { kind: "excel", fileName: "Büyük.xlsx", sheets: [{ name: "Büyük", matrix: [["Dosya No", "Müvekkil", "Durum", "Tutar", "Duruşma Tarihi"], ...satirlar] }] }));
    await must("büyük tablo onayı", api.post(`${W}/dataset/commit`, { stageId: s2.stageId, mode: "replace", confirm: true }));
    await page.reload();
    await page.waitForSelector('.hof-home-foot [data-kpi="money"]', { timeout: 30000 });
    for (const width of [768, 1024, 1100, 1200, 1280, 1366, 1500, 1920]) {
      await page.setViewportSize({ width, height: 900 });
      await page.waitForTimeout(400);
      const olcu = await page.$eval(".hof-home-foot", foot => {
        const gorunen = [...foot.querySelectorAll(".hof-summary-value, #hof-foot-count")].filter(node => node.getClientRects().length);
        const r = gorunen.map(node => node.getBoundingClientRect());
        return { tutar: foot.querySelector('[data-kpi="money"] .hof-summary-value').textContent, kesik: gorunen.some(node => node.scrollWidth > node.clientWidth + 1), binen: r.some((a, i) => r.some((b, j) => i < j && a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom)) };
      });
      esit(olcu, { tutar: "618.044.289", kesik: false, binen: false }, `${width} piksel`);
      await shot(`9-toplam-${width}`);
    }
    await page.setViewportSize({ width: 1366, height: 768 });
    const sayi = () => page.evaluate(() => [...document.querySelectorAll("#hof-pages-box *")].map(node => node.childElementCount ? "" : node.textContent.trim()).find(yazi => /^[\d.]+ kayıt( \(|$)/.test(yazi)) || "");
    await page.click(".hof-pages-open");
    const once = await sayi();
    await page.keyboard.press("Escape");
    await page.evaluate(() => window.HOF.api("/api/workspace/records", { method: "POST", body: { sourceName: window.HOF.sourceName(), values: { "Dosya No": "2026/9001", "Müvekkil": "Yeni Kişi" }, sheet: "Büyük" } }).then(() => window.HOF.refreshData()));
    await page.waitForFunction(() => [...document.querySelectorAll("#hof-pages-box *")].some(node => /\(1 yeni\)/.test(node.textContent)), null, { timeout: 8000 }).catch(() => null);
    const sonra = await sayi();
    ok(once === "1.200 kayıt" && /^1\.201 kayıt \(1 yeni\)/.test(sonra), `Sayfalar kutusu: ${once} → ${sonra}`);
  });

  await o.adim("6. Telefon", async () => {
    const telefon = await o.browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, locale: "tr-TR" });
    const gir = async (sekme, ad, parola) => {
      await sekme.goto(`${o.server.base}/mobil/`);
      await sekme.waitForSelector("#login-form #username", { state: "visible" });
      await sekme.fill("#username", ad);
      await sekme.fill("#password", parola);
      await sekme.click("#login-submit");
      await sekme.waitForSelector("#app:not(.hidden) #content > *");
    };
    const bir = await telefon.newPage();
    await gir(bir, "admin", ADMIN_PASSWORD);
    const iki = await telefon.newPage();
    await iki.goto(`${o.server.base}/mobil/`);
    await iki.waitForSelector(".summary-grid");
    const SATIR = `[data-detail="accounts:${ayse}"]`;
    const listeAc = async sekme => {
      await sekme.click('.bottom-nav [data-nav="accounts"]');
      await sekme.waitForSelector(SATIR);
    };
    const formAc = async (sekme, ad) => {
      await sekme.click(SATIR);
      await sekme.locator("[data-yazma]", { hasText: ad }).first().click();
      await sekme.waitForSelector(".yz-sheet [name=amount]");
    };
    const kaydet = async tutar => {
      await bir.fill(".yz-sheet [name=amount]", tutar);
      if (await bir.$(".yz-sheet [name=target]")) await bir.selectOption(".yz-sheet [name=target]", { index: 1 });
      await bir.click('.yz-sheet [data-yz="submit"]');
      await bir.waitForSelector(".yz-sheet", { state: "detached" });
    };
    await listeAc(iki);
    await listeAc(bir);
    await formAc(bir, "Tahsilat Gir");
    await kaydet("250");
    await iki.waitForFunction(([selector, yazi]) => document.querySelector(selector)?.textContent.replace(/\s/g, "").includes(yazi), [SATIR, tl(750).replace(/\s/g, "")], { timeout: 6000 }).catch(() => null);
    ok((await iki.textContent(SATIR)).replace(/\s/g, "").includes(tl(750).replace(/\s/g, "")), "öbür sekmenin listesinde 750,00");
    await formAc(iki, "Ödeme Gir");
    await iki.fill(".yz-sheet [name=amount]", "12,34");
    await bir.locator("[data-yazma]", { hasText: "Tahsilat Gir" }).first().click();
    await kaydet("50");
    await iki.waitForFunction(yazi => document.querySelector("[data-detail-balance]")?.textContent.replace(/\s/g, "") === yazi, tl(700).replace(/\s/g, ""), { timeout: 6000 }).catch(() => null);
    esit([(await iki.textContent("[data-detail-balance]")).replace(/\s/g, ""), await iki.inputValue(".yz-sheet [name=amount]")], [tl(700).replace(/\s/g, ""), "12,34"], "açık kart yenilendi, yazılan tutar yerinde");
    await iki.screenshot({ path: `${process.env.EKRAN_DIR || "test/e2e/artifacts/senaryo-yerlesim-258"}/6-ikinci-sekme.png` }).catch(() => null);

    await createUser(o.server, api.client, { username: "sirketsiz", role: "personel", password: KISI });
    const { id } = (await must("kullanıcılar", api.get("/api/admin/users"))).find(user => user.username === "sirketsiz");
    await must("kutular", api.put(`/api/companies/access/${id}`, { companies: [] }));
    const bos = await (await o.browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, locale: "tr-TR" })).newPage();
    await gir(bos, "sirketsiz", KISI);
    await bos.waitForSelector("[data-no-company]");
    esit(await yer("#company", bos), null, "şirketi olmayan hesapta şirket kutusu yok");
    ok(Boolean(await yer("#company", bir)), "şirketi olan hesapta kutu duruyor");
  });
} finally {
  await o.bitir();
}
