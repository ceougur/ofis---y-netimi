// 2.5.8 S-258-57 EKRANDAN: formlarda yazılan ile kaydedilen aynı olur. Gerçek tıklama, insan hızında yazım, Tab.
//   1. Faturada hızlı yazım + Enter: açık liste önceki harflerinken de YAZILAN ürün gelir; yarım adda yeni liste açılır. Aynı satır fareyle ve Tab'la.
//   2. Yavaş ağda barkod + Enter, sonra miktar: yanıt gelince rakamlar yerinde kalır; silinen satırın ürünü başka satıra yazılmaz; Kaydet süren aramayı bekler.
//   3. 1366 × 600: öneri listesi yazılan kutuya bitişik.
//   4. Takvimde olmayan gün (31.11.2026): faturanın dört tarihi. 5. Öbür formlar: + Borç, + Tahsilat, çek, taksit, banka hesabı, POS oranı, dönem kilidi.
//   6. Dolu faturadan Hızlı Arama ile geçişte soru; Forma Dön yazılanı korur.
//   7. Çok belgede Seçilenleri PDF / Excel / ZIP: 500 belge açılır; 501'de neden yazar.
// DERS 59 (beklenen ↔ yanlış kod): 1 Kıskaç 60,00 ↔ eski listenin ilk ürünü Kısa Dolap 10.800,00 · 2 miktar 12345 ↔ odağı geri alıp son rakamları yazan 45 / 345 · 4 kayıt yok ↔ vadesiz ya da bugünün
//   tarihiyle yazan · 7 500 sayfa ↔ ilk 445'ten sonra açılmayan.
// Çalıştırma: npm run test:senaryo-form-258
import { MODAL, UST, W, ortam } from "./gider-255-ortak.mjs";

const o = await ortam("senaryo-form-258");
const { api, must, ok, esit, shot, store } = o;
const YALNIZ = (process.env.YALNIZ || "").split(",").filter(Boolean);
const adim = (title, fn) => (YALNIZ.length && !YALNIZ.includes(title.split(".")[0]) ? null : o.adim(title, fn));
const F = `${MODAL} .hof-invoices-modal`;
const satir = (index, alan) => `[data-l="${index}"][data-f="${alan}"]`;
const sayi = tablo => store.get(`SELECT COUNT(*) AS n FROM ${tablo}`).n;
const kayitlar = () => ["invoices", "account_entries", "cheques", "plans", "plan_items", "bank_accounts"].map(tablo => sayi(tablo)).join(" ");

const urun = (name, code, unitPrice, salePrice) => must(name, api.post(`${W}/stock`, { name, code, unit: "Adet", unitPrice, salePrice, vatRate: 20, openingQty: 20000 }));
await urun("Kıskaç", "KSK", 10, 50);
await urun("Kısa Dolap", "8690077", 4000, 9000);
const ayse = await o.cari("Ayşe Demir", "customer", { phone: "0500 111 22 33" });

let page;
const odak = () => page.evaluate(() => document.activeElement?.dataset?.f || document.activeElement?.name || "");
const formHatasi = () => o.metin(`${F} [data-form-error]`);
const yeniFatura = async () => {
  await o.kapat();
  await page.evaluate(() => void window.HOF.invoices.open({ account: {} }));
  await page.click(`${F} [data-act="new"]`);
  await page.click(`${F} [data-scenario="goods_sale"]`);
  await page.waitForSelector(`${F} [data-lines]`);
  await page.click(`${F} [data-acc-query]`);
  await o.yaz("Ayşe");
  await page.waitForSelector(`${F} .hof-acc-picker li[data-id]`);
  await page.dispatchEvent(`${F} .hof-acc-picker li[data-id]`, "mousedown");
  await page.waitForTimeout(300);
};
const oneri = (index, adet) => page.waitForFunction(([sel, n]) => document.querySelectorAll(sel).length === n, [`${F} [data-hits="${index}"]:not([hidden]) li[data-item]`, adet], { timeout: 5000 }).catch(() => null);
const deger = (index, alan) => page.inputValue(`${F} ${satir(index, alan)}`);
const odakBekle = (index, alan) => page.waitForFunction(sel => document.activeElement === document.querySelector(sel), `${F} ${satir(index, alan)}`, { timeout: 5000 }).catch(() => null);
const taslakKaydet = async () => {
  const once = sayi("invoices");
  await page.click(`${F} [data-act="save-draft"]`);
  await page.waitForFunction(() => !document.querySelector(".hof-invoices-modal [data-lines] [data-l]"), null, { timeout: 8000 }).catch(() => null);
  if (sayi("invoices") !== once + 1) return `kaydedilmedi: ${await formHatasi()}`;
  const doc = store.get("SELECT id, payable_total AS payable FROM invoices ORDER BY rowid DESC LIMIT 1");
  return [...store.all("SELECT code, name, qty FROM invoice_lines WHERE invoice_id = ? ORDER BY seq", doc.id).map(line => `${line.code}/${line.name}/${line.qty}`), doc.payable].join(" · ");
};
const yavas = async (desen, iş) => {
  await page.route(desen, async route => {
    await new Promise(done => setTimeout(done, 700));
    await route.continue().catch(() => null); // unroute'tan sonra bitenler
  });
  try {
    await iş();
  } finally {
    await page.unroute(desen);
  }
};
const URUNLER = url => /\/api\/workspace\/invoices\/items$/.test(url.pathname);
// Olmayan gün: kutu yazılanı gösterir, değeri boştur (başsız Chromium ay/gün/yıl sırası bekler).
const olmayanGun = async selector => {
  await page.focus(selector);
  await o.yaz("11312026");
  await page.keyboard.press("Tab");
  esit(await page.$eval(selector, node => [node.value, node.validity.badInput]), ["", true], "31.11.2026 yazıldı");
};

try {
  page = await o.giris();

  await adim("1. Hızlı yazımda ürün", async () => {
    await yeniFatura();
    await page.click(`${F} ${satir(0, "name")}`);
    await o.yaz("Kıs");
    await oneri(0, 2);
    esit(await page.$$eval(`${F} [data-hits="0"] li[data-item]`, nodes => nodes.map(node => (/Kıskaç|Kısa Dolap/.exec(node.textContent) || [""])[0])), ["Kısa Dolap", "Kıskaç"], "“Kıs” önerileri");
    await o.yaz("kaç");
    await page.keyboard.press("Enter");
    await odakBekle(0, "qty");
    esit(await Promise.all(["name", "code", "unitPrice"].map(alan => deger(0, alan))), ["Kıskaç", "KSK", "50,00"], "hızlı yazım + Enter: yazılan ürün gelir");
    esit(await odak(), "qty", "imleç Miktar'da");
    esit(await taslakKaydet(), "KSK/Kıskaç/1 · 60", "kaydedilen fatura");
    // Tam uyan ad yoksa eski listeden seçilmez; yeni liste açılır, Enter ondan seçer.
    await yeniFatura();
    await page.click(`${F} ${satir(0, "name")}`);
    await o.yaz("Kıs");
    await oneri(0, 2);
    await o.yaz("ka");
    await page.keyboard.press("Enter");
    await oneri(0, 1);
    esit([await deger(0, "name"), await deger(0, "code")], ["Kıska", ""], "yarım adda Enter eski listenin ilk ürününü yazmaz");
    await page.keyboard.press("Enter");
    await odakBekle(0, "qty");
    esit(await deger(0, "code"), "KSK", "yenilenen listede Enter gösterilen ürünü seçer");
    // Aynı ürün listeden fareyle ve tam adı yazıp Tab'la.
    await page.click(`${F} [data-act="add-line"]`);
    await o.yaz("Kısa");
    await oneri(1, 1);
    await page.click(`${F} [data-hits="1"] li[data-item]`);
    await page.waitForTimeout(300);
    await page.click(`${F} [data-act="add-line"]`);
    await o.yaz("Kıskaç");
    await page.keyboard.press("Tab");
    await page.waitForFunction(sel => document.querySelector(sel)?.value === "KSK", `${F} ${satir(2, "code")}`, { timeout: 5000 }).catch(() => null);
    esit([await deger(1, "code"), await deger(2, "code")], ["8690077", "KSK"], "fareyle seçim ve Tab");
    esit(await taslakKaydet(), "KSK/Kıskaç/1 · 8690077/Kısa Dolap/1 · KSK/Kıskaç/1 · 10920", "üç yolun kaydı");
  });

  await adim("2. Yavaş ağda barkod ve miktar", async () => {
    await yeniFatura();
    await yavas(URUNLER, async () => {
      await page.click(`${F} ${satir(0, "code")}`);
      await page.keyboard.type("8690077");
      await page.keyboard.press("Enter");
      await page.waitForTimeout(500);
      await page.click(`${F} ${satir(0, "qty")}`);
      await page.keyboard.press("Control+A");
      for (const rakam of "12345") {
        await page.keyboard.type(rakam);
        await page.waitForTimeout(110);
      }
      await page.waitForFunction(([sel, ad]) => document.querySelector(sel)?.value === ad, [`${F} ${satir(0, "name")}`, "Kısa Dolap"], { timeout: 5000 }).catch(() => null);
    });
    esit([await deger(0, "name"), await deger(0, "qty"), await odak()], ["Kısa Dolap", "12345", "qty"], "barkodun yanıtı miktar yazılırken gelir: rakamlar yerinde");
    // Okuyucu hızı: barkod + Enter, hemen Kaydet. Süren arama beklenir; adsız satır düşmez.
    await yeniFatura();
    await yavas(URUNLER, async () => {
      await page.click(`${F} ${satir(0, "code")}`);
      await page.keyboard.type("KSK");
      await page.keyboard.press("Enter");
      esit(await taslakKaydet(), "KSK/Kıskaç/1 · 60", "Kaydet süren barkod aramasını bekler");
    });
    // Yanıt gelmeden satır silinir: ürün, yerine kayan satıra yazılmaz.
    await yeniFatura();
    await page.click(`${F} [data-act="add-line"]`);
    await page.click(`${F} ${satir(1, "name")}`);
    await o.yaz("Montaj");
    await page.keyboard.press("Tab");
    await page.click(`${F} ${satir(1, "unitPrice")}`);
    await o.yaz("300");
    await yavas(URUNLER, async () => {
      await page.click(`${F} ${satir(0, "code")}`);
      await page.keyboard.type("8690077");
      await page.keyboard.press("Enter");
      await page.click(`${F} [data-act="line-remove"][data-l="0"]`);
      await page.waitForTimeout(1200);
    });
    esit([await deger(0, "name"), await taslakKaydet()], ["Montaj", "/Montaj/1 · 360"], "silinen satırın ürünü başka satıra yazılmaz");
  });

  await adim("3. Kısa ekranda öneri listesi", async () => {
    await page.setViewportSize({ width: 1366, height: 600 });
    await yeniFatura();
    for (let i = 0; i < 2; i += 1) await page.click(`${F} [data-act="add-line"]`);
    for (const index of [0, 2]) {
      await page.click(`${F} ${satir(index, "name")}`);
      await o.yaz("Kıs");
      await oneri(index, 2);
      const yer = await page.evaluate(([liste, kutu]) => {
        const a = document.querySelector(liste).getBoundingClientRect();
        const b = document.querySelector(kutu).getBoundingClientRect();
        return { bosluk: Math.round(a.top >= b.bottom ? a.top - b.bottom : b.top - a.bottom), icinde: a.top >= 0 && a.bottom <= window.innerHeight, yon: a.top >= b.bottom ? "altta" : "üstte" };
      }, [`${F} [data-hits="${index}"]`, `${F} ${satir(index, "name")}`]);
      ok(yer.bosluk >= 0 && yer.bosluk <= 4 && yer.icinde, `${index + 1}. satırın listesi kutuya bitişik ve ekranda: ${JSON.stringify(yer)}`);
      await shot(`3-kisa-ekran-${index + 1}`);
      await page.keyboard.press("Escape");
      await page.waitForTimeout(150);
    }
    await page.setViewportSize({ width: 1366, height: 900 });
  });

  await adim("4. Takvimde olmayan gün: fatura", async () => {
    const yazilan = async () => {
      await yeniFatura();
      await page.click(`${F} ${satir(0, "name")}`);
      await o.yaz("Kıskaç");
      await page.keyboard.press("Tab");
      await page.waitForFunction(sel => document.querySelector(sel)?.value === "KSK", `${F} ${satir(0, "code")}`, { timeout: 5000 });
    };
    const TARIHLER = [
      ["Tarih", '[data-f="issueDate"]', null],
      ["Vade Tarihi", '[data-payf="dueDate"]', () => null],
      ["İlk Vade", '[data-payf="installments.firstDue"]', () => page.click(`${F} [data-rest="installments"]`)],
      ["Vade", '[data-pay="cheques"][data-f="dueDate"]', () => page.click(`${F} [data-act="pay-add-cheque"]`)],
    ];
    for (const [ad, secici, hazirla] of TARIHLER) {
      await yazilan();
      if (hazirla) await page.waitForSelector(`${F} [data-payf="dueDate"]`);
      await hazirla?.();
      await page.waitForSelector(`${F} ${secici}`);
      await page.waitForTimeout(300);
      const etiket = await page.$eval(`${F} ${secici}`, node => node.closest("label").querySelector("span").firstChild.textContent.trim());
      const once = kayitlar();
      await olmayanGun(`${F} ${secici}`);
      for (const dugme of ["save-draft", "issue"]) {
        await page.click(`${F} [data-form-actions] [data-act="${dugme}"]`);
        await page.waitForTimeout(500);
        esit([await formHatasi(), await page.$eval(`${F} ${secici}`, node => node === document.activeElement).catch(() => "form kapandı"), kayitlar()], [`${etiket} geçerli bir tarih değil. Takvimden seçin.`, true, once], `${ad} (${dugme}): 31.11.2026 kaydedilmez`);
      }
      if (ad === "Vade Tarihi") await shot("4-olmayan-gun");
    }
    // Ödeme bölümü yeniden çizilince kutu boşalır: Kaydet bir kez söyler; boş vade görülerek ikinci kez basılırsa kaydedilir.
    await yazilan();
    await page.waitForSelector(`${F} [data-payf="dueDate"]`);
    const once = kayitlar();
    await olmayanGun(`${F} [data-payf="dueDate"]`);
    await page.click(`${F} [data-rest="installments"]`);
    await page.click(`${F} [data-rest="open"]`);
    await page.waitForTimeout(400);
    await page.click(`${F} [data-form-actions] [data-act="save-draft"]`);
    await page.waitForTimeout(500);
    esit([await formHatasi(), await page.$eval(`${F} [data-payf="dueDate"]`, node => node === document.activeElement).catch(() => "form kapandı"), kayitlar()], ["Vade Tarihi geçerli bir tarih değil. Takvimden seçin.", true, once], "bölüm yeniden çizilse de söylenir");
    esit(await taslakKaydet(), "KSK/Kıskaç/1 · 60", "vade boş bırakılırsa kaydedilir");
  });

  await adim("5. Takvimde olmayan gün: öbür formlar", async () => {
    const dene = async (ad, etiket, secici, kaydet = `${UST} button[type="submit"]`) => {
      const once = kayitlar();
      await olmayanGun(`${UST} ${secici}`);
      await page.click(kaydet);
      await page.waitForTimeout(500);
      const yazan = [await o.metin(`${UST} .hof-form-error`), await page.$eval(`${UST} ${secici}`, node => node === document.activeElement).catch(() => false), kayitlar()];
      esit(yazan, [`${etiket} geçerli bir tarih değil. Takvimden seçin.`, true, once], `${ad}: kaydedilmez`);
    };
    for (const [tur, ad, alan, etiket] of [["debt", "+ Borç", "dueDate", "Vade Tarihi"], ["debt", "+ Borç", "date", "Tarih"], ["in", "+ Tahsilat", "date", "Tarih"]]) {
      await o.kart(ayse);
      await page.click(`${MODAL} [data-accounts] [data-entry="${tur}"]`);
      await page.waitForSelector(`${UST} [name="amount"]`);
      await o.doldur("amount", "100");
      await dene(`${ad} ${etiket}`, etiket, `[name="${alan}"]`);
      if (alan === "dueDate") await shot("5-borc-vade");
    }
    // Düzeltilince kaydedilir; vadesiz kayıt (boş kutu) olağandır.
    await o.kart(ayse);
    await page.click(`${MODAL} [data-accounts] [data-entry="debt"]`);
    await page.waitForSelector(`${UST} [name="amount"]`);
    await o.doldur("amount", "100");
    await olmayanGun(`${UST} [name="dueDate"]`);
    await o.tarih("dueDate", "2026-11-30");
    await page.click(`${UST} button[type="submit"]`);
    await page.waitForTimeout(700);
    esit(store.get("SELECT due_date AS v FROM account_entries WHERE kind = 'debt' ORDER BY rowid DESC LIMIT 1")?.v, "2026-11-30", "düzeltilen vade");
    await o.kapat();
    await page.evaluate(() => void window.HOF.cheques.newFor({ direction: "in" }));
    await page.waitForSelector(`${UST} [name="dueDate"]`);
    await dene("Çek Vade Tarihi", "Vade Tarihi", '[name="dueDate"]');
    await o.kapat();
    await page.evaluate(id => void window.HOF.plans.openNew({ accountId: id, accountName: "Ayşe Demir" }), ayse);
    await page.waitForSelector(`${UST} [name="registeredOn"]`);
    await dene("Taksit Kartı Kayıt Tarihi", "Kayıt Tarihi", '[name="registeredOn"]');
    await o.kapat();
    await page.evaluate(() => void window.HOF.bank.openWizard());
    await page.waitForSelector(`${UST} [data-wiz-form]`);
    await o.doldur("bankName", "Deneme Bankası");
    await dene("Banka hesabının Açılış Tarihi", "Açılış Tarihi", '[name="openingDate"]', `${UST} [data-wiz-form] button[type="submit"]`);
    await o.kapat();
  });

  await adim("6. Dolu faturadan Hızlı Arama", async () => {
    await yeniFatura();
    await page.click(`${F} ${satir(0, "name")}`);
    await o.yaz("Elle Yazılan Hizmet");
    await page.keyboard.press("Tab");
    await page.keyboard.press("Control+K");
    await page.waitForTimeout(300);
    await o.yaz("satış fat");
    await page.waitForTimeout(600);
    await page.keyboard.press("Enter");
    await page.waitForTimeout(700);
    esit(await o.metin(`${UST} .hof-modal-title`), "Kaydedilmemiş Değişiklik", "geçişte soru");
    await shot("6-hizli-arama");
    await page.click(`${UST} [data-answer="no"]`, { timeout: 2000 }).catch(() => null);
    await page.waitForTimeout(300);
    esit(await page.inputValue(`${F} ${satir(0, "name")}`).catch(() => "form kapandı"), "Elle Yazılan Hizmet", "Forma Dön: yazılan duruyor");
    // Vazgeçilirse geçilir; boş formda sorulmaz.
    await page.keyboard.press("Control+K");
    await page.waitForTimeout(300);
    await o.yaz("satış fat");
    await page.waitForTimeout(600);
    await page.keyboard.press("Enter");
    await page.waitForTimeout(700);
    await page.click(`${UST} [data-answer="yes"]`, { timeout: 2000 }).catch(() => null);
    await page.waitForTimeout(700);
    ok(Boolean(await page.$(`${F} [data-tab="sale"].is-on`)), "Vazgeç: Satış listesi açılır");
    await o.kapat();
  });

  await adim("7. Çok belgede Seçilenleri PDF ve Excel", async () => {
    for (let i = sayi("invoices"); i < 501; i += 1) await must("taslak", api.post(`${W}/invoices`, { kind: "sale", status: "draft", accountId: ayse, issueDate: "2026-11-05", lines: [{ name: "Hizmet", qty: 1, unitPrice: 1, discountRate: 0, vatRate: 20 }], payment: { cash: [], cheques: [], endorse: [], rest: "open" } }));
    await o.kapat();
    await page.evaluate(() => void window.HOF.invoices.open({ tab: "drafts", account: {} }));
    await page.waitForSelector(`${F} [data-sel-all]`);
    for (let i = 0; i < 4 && (await page.$(`${F} [data-act="more"]`)); i += 1) {
      await page.click(`${F} [data-act="more"]`);
      await page.waitForTimeout(700);
    }
    await page.click(`${F} [data-sel-all]`);
    await page.waitForTimeout(300);
    const bar = () => o.metin(`${F} .hof-acc-selbar > span`);
    ok(/^501 belge seçildi/.test(await bar()), await bar());
    const pdf = `${F} .hof-acc-selbar [data-out="pdf"]`;
    esit(await page.$eval(pdf, node => node.tagName), "BUTTON", "501 belgede PDF bağlantısı yok");
    await page.click(pdf);
    await page.waitForFunction(() => [...document.querySelectorAll(".hof-toast")].some(node => /en çok 500 belge/.test(node.innerText)), null, { timeout: 5000 }).catch(() => null);
    ok(/501 belge seçili\. Tek dosyaya en çok 500 belge alınır; seçimi bölüp yeniden alın\./.test(await page.$$eval(".hof-toast", nodes => nodes.map(node => node.innerText.replace(/\s+/g, " ")).join(" | "))), "nedeni yazar");
    await shot("7-cok-belge");
    const iste = async secici => {
      const href = await page.$eval(secici, node => node.getAttribute("href"));
      const yanit = await page.request.get(new URL(href, page.url()).href);
      return { durum: yanit.status(), tur: yanit.headers()["content-type"], boy: href.length, govde: await yanit.body() };
    };
    const excel = await iste(`${F} .hof-acc-selbar [data-out="xlsx"]`);
    esit([excel.durum, /spreadsheet/.test(excel.tur)], [200, true], `501 belgenin Excel'i iner (adres ${excel.boy} harf)`);
    await page.click(`${F} tbody tr [data-sel]`);
    await page.waitForTimeout(300);
    ok(/^500 belge seçildi/.test(await bar()), await bar());
    const cikti = await iste(pdf);
    esit([cikti.durum, cikti.tur], [200, "application/pdf"], `500 belgenin PDF'i açılır (adres ${cikti.boy} harf)`);
    esit((cikti.govde.toString("latin1").match(/\/Type\s*\/Page\b/g) || []).length, 500, "PDF'te 500 sayfa");
    await o.kapat();
  });

  await o.kapat();
} finally {
  await o.bitir();
}
