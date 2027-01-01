// 2.5.8 S-258-57 EKRANDAN: formlarda yazılan ile kaydedilen aynı olur. Gerçek tıklama, insan hızında yazım, Tab.
//   1. Faturada hızlı yazım + Enter: açık liste önceki harflerinken de YAZILAN ürün gelir; yarım adda yeni liste açılır. Aynı satır fareyle ve Tab'la.
//   2. Yavaş ağda barkod + Enter, sonra miktar: yanıt gelince rakamlar yerinde kalır; silinen satırın ürünü başka satıra yazılmaz; Kaydet süren aramayı bekler.
//   3. 1366 × 600: öneri listesi yazılan kutuya bitişik.
//   4. Takvimde olmayan gün (31.11.2026): faturanın dört tarihi. 5. Öbür formlar: + Borç, + Tahsilat, çek, taksit, banka hesabı, POS oranı, dönem kilidi.
//   6. Dolu faturadan Hızlı Arama ile geçişte soru; Forma Dön yazılanı korur.
//   7. Çok belgede Seçilenleri PDF / Excel / ZIP: 500 belge açılır; 501'de neden yazar.
//   10. Kayıttan açılan belge (taslak, Düzenle, teklif): ürünün adı ya da kodu değiştirilip Tab'a basılınca yeni ürün bağlanır, fiyatı gelir; elle yazılmış fiyat kalır.
//   11. Taksit Sayısı, İlk Vade ve Aralık insan hızında (450 ms) yazılırken dönen hesap odağı ve rakamları yutmaz; avansı olan müşteride de.
//   12. KDV oranı (S-258-83), faturada ve teklifte: %1'lik üründen oranı boş ürüne geçince formun %20'si gelir; yeni kalem önceki ürünün %1'ini almaz; elle seçilen oran kalır.
//   8. Kalemler (S-258-67), faturada ve teklifte: silinen kaleme yazılan sayı alttaki kalemin kutusunda görünmez; aynı satırda ürün değişince yeni ürünün fiyatı gelir, elle yazılan kalır; adı boş kalem atılmaz.
// DERS 59 (beklenen ↔ yanlış kod): 1 Kıskaç 60,00 ↔ eski listenin ilk ürünü Kısa Dolap 10.800,00 · 2 miktar 12345 ↔ odağı geri alıp son rakamları yazan 45 / 345 · 4 kayıt yok ↔ vadesiz ya da bugünün
//   tarihiyle yazan · 7 500 sayfa ↔ ilk 445'ten sonra açılmayan · 8 miktar 1 ↔ 5 · fiyat 9.000,00 ↔ önceki ürünün 50,00'si · 75 ↔ elle yazılanı ezen · iki kalem ↔ 1.000'lik adsız kalemi atan ·
//   10 stok 19999 ↔ ürünü bağlamayıp satırı stoksuz kaydeden (20000) · 9.000,00 ↔ kayıttaki 50,00'yi bırakan · 75,00 ↔ kayıttan gelen her fiyatı değiştiren ·
//   12 %20 ↔ önceki ürünün %1'ini bırakan · %10 ↔ elle seçileni ezen · taslakta %20 ↔ kayıttan gelen her oranı elle seçilmiş sayan.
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
const yeniFatura = async (ad = "Ayşe") => {
  await o.kapat();
  await page.evaluate(() => void window.HOF.invoices.open({ account: {} }));
  await page.click(`${F} [data-act="new"]`);
  await page.click(`${F} [data-scenario="goods_sale"]`);
  await page.waitForSelector(`${F} [data-lines]`);
  await page.click(`${F} [data-acc-query]`);
  await o.yaz(ad);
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
    // İmleç Miktar'a hemen geçer; ürün, sorgunun yanıtıyla gelir.
    await page.waitForFunction(sel => document.querySelector(sel)?.value === "KSK", `${F} ${satir(0, "code")}`, { timeout: 5000 }).catch(() => null);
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
    // Yanıt gelmeden Birim Fiyat'a geçildi: gelen fiyat o kutuda da görünür.
    await yeniFatura();
    await yavas(URUNLER, async () => {
      await page.click(`${F} ${satir(0, "code")}`);
      await page.keyboard.type("8690077");
      await page.keyboard.press("Enter");
      await page.click(`${F} ${satir(0, "unitPrice")}`);
      await page.waitForFunction(([sel, ad]) => document.querySelector(sel)?.value === ad, [`${F} ${satir(0, "name")}`, "Kısa Dolap"], { timeout: 5000 }).catch(() => null);
    });
    esit([await deger(0, "unitPrice"), await odak()], ["9.000,00", "unitPrice"], "beklenen fiyat, içinde durulan kutuda görünür");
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

  await adim("9. Enter'dan sonra hemen miktar", async () => {
    // Miktar'a TIKLAMADAN 125 yazılır: kutuda duran 1'in önüne (1251) ya da Kod / Ad kutusuna (8690077125, Kıskaç3) gitmez. [ad, seçim, ağ]
    const secimler = {
      "barkod + Enter, 1 sn sonra": async () => {
        await page.click(`${F} ${satir(0, "code")}`);
        await page.keyboard.type("8690077");
        await page.keyboard.press("Enter");
        await page.waitForTimeout(1000);
      },
      "listeden fareyle": async () => {
        await page.click(`${F} ${satir(0, "name")}`);
        await o.yaz("Kısa");
        await oneri(0, 1);
        await page.click(`${F} [data-hits="0"] li[data-item]`);
        await page.waitForTimeout(400);
      },
      "kod + Tab": async () => {
        await page.click(`${F} ${satir(0, "code")}`);
        await page.keyboard.type("8690077");
        await page.keyboard.press("Tab");
        await page.waitForTimeout(700);
      },
    };
    for (const [ad, sec] of Object.entries(secimler)) {
      await yeniFatura();
      await sec();
      await o.yaz("125");
      esit([await deger(0, "name"), await deger(0, "code"), await deger(0, "qty")], ["Kısa Dolap", "8690077", "125"], ad);
      esit(await taslakKaydet(), "8690077/Kısa Dolap/125 · 1350000", `${ad}: kayıt`);
    }
    await yeniFatura();
    await yavas(URUNLER, async () => {
      await page.click(`${F} ${satir(0, "code")}`);
      await page.keyboard.type("8690077");
      await page.keyboard.press("Enter");
      await page.waitForTimeout(250);
      await o.yaz("125");
      await page.waitForFunction(([sel, ad]) => document.querySelector(sel)?.value === ad, [`${F} ${satir(0, "name")}`, "Kısa Dolap"], { timeout: 5000 }).catch(() => null);
    });
    esit([await deger(0, "code"), await deger(0, "qty")], ["8690077", "125"], "yavaş ağda barkod + Enter + 125");
    esit(await taslakKaydet(), "8690077/Kısa Dolap/125 · 1350000", "yavaş ağda barkodun kaydı");
    // Ad + Enter + 3: açık liste önceki harflerin (Kıs), sonra hiç açılmamış liste (ad bir solukta yazıldı).
    for (const [ad, yaz] of [["açık eski liste", async () => { await o.yaz("Kıs"); await oneri(0, 2); await page.keyboard.type("kaç"); }], ["liste hiç açılmadan", () => page.keyboard.type("Kıskaç")]]) {
      await yeniFatura();
      await page.click(`${F} ${satir(0, "name")}`);
      await yaz();
      await page.keyboard.press("Enter");
      await page.keyboard.type("3");
      await page.waitForFunction(sel => document.querySelector(sel)?.value === "KSK", `${F} ${satir(0, "code")}`, { timeout: 5000 }).catch(() => null);
      esit([await deger(0, "name"), await deger(0, "qty"), await taslakKaydet()], ["Kıskaç", "3", "KSK/Kıskaç/3 · 180"], ad);
    }
    // Olmayan barkod: imleç yazılan kutuya döner, liste nedenini söyler.
    await yeniFatura();
    await page.click(`${F} ${satir(0, "code")}`);
    await page.keyboard.type("000999");
    await page.keyboard.press("Enter");
    await page.waitForSelector(`${F} [data-hits="0"]:not([hidden]) li.is-empty`, { timeout: 5000 }).catch(() => null);
    esit([await odak(), await o.metin(`${F} [data-hits="0"]:not([hidden]) li.is-empty`), await deger(0, "qty")], ["code", "Bu Stok Kodu ile ürün yok.", "1"], "olmayan barkod");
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
    // Kutu sonradan geçerli tarihle dolarsa ya da satırı silinirse ilk Kaydet kaydeder.
    await yazilan();
    await page.waitForSelector(`${F} [data-payf="dueDate"]`);
    await olmayanGun(`${F} [data-payf="dueDate"]`);
    await page.click(`${F} [data-rest="installments"]`);
    await page.click(`${F} [data-rest="open"]`);
    await page.waitForTimeout(300);
    const [bugun] = await page.$eval(`${F} [data-f="issueDate"]`, node => [node.value]);
    await page.fill(`${F} [data-payf="dueDate"]`, bugun);
    esit(await taslakKaydet(), "KSK/Kıskaç/1 · 60", "yerine geçerli vade yazılınca");
    await yazilan();
    await page.click(`${F} [data-act="pay-add-cheque"]`);
    await page.waitForSelector(`${F} [data-pay="cheques"][data-f="dueDate"]`);
    await olmayanGun(`${F} [data-pay="cheques"][data-f="dueDate"]`);
    await page.click(`${F} [data-pay="cheques"][data-act="pay-remove"]`);
    await page.waitForTimeout(300);
    esit(await taslakKaydet(), "KSK/Kıskaç/1 · 60", "tarihi yanlış çek satırı silinince");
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
    await dene("Taksit Kartı Borç Tarihi", "Borç Tarihi", '[name="registeredOn"]');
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

  const doldur = async (govde, index, alan, metin) => {
    await page.click(`${govde} ${satir(index, alan)}`);
    await page.keyboard.press("Control+A");
    await page.keyboard.press("Backspace");
    await o.yaz(metin);
    await page.keyboard.press("Tab");
  };
  const kod = async (govde, index, metin, ad) => {
    await doldur(govde, index, "code", metin);
    await page.waitForFunction(([sel, beklenen]) => document.querySelector(sel)?.value === beklenen, [`${govde} ${satir(index, "name")}`, ad], { timeout: 5000 }).catch(() => null);
  };
  /** Ortak kalem denemeleri; govde: form penceresi, hata: iletinin seçicisi, kaydet: düğme, kayit: () => son belgenin "ad/miktar/fiyat" satırları, sayac: belge adedi. */
  const kalemler = async ({ govde, hata, kaydet, kayit, sayac }) => {
    const oku = (index, alan) => page.inputValue(`${govde} ${satir(index, alan)}`);
    const ekle = async () => {
      await page.click(`${govde} [data-act="add-line"]`);
      await page.waitForTimeout(150);
    };
    await doldur(govde, 0, "name", "Nakliye");
    await doldur(govde, 0, "unitPrice", "200");
    await ekle();
    await doldur(govde, 1, "name", "Montaj");
    await doldur(govde, 1, "unitPrice", "300");
    await ekle(); // kalemler yeniden çizildi: iki miktar kutusunun kayıtlı değeri de 1
    await page.click(`${govde} ${satir(0, "qty")}`);
    await page.keyboard.press("Control+A");
    await o.yaz("5"); // kutudan çıkmadan ×
    await page.click(`${govde} [data-act="line-remove"][data-l="0"]`);
    await page.waitForTimeout(700);
    esit([await oku(0, "name"), await oku(0, "qty")], ["Montaj", "1"], "silinen kaleme yazılan 5, Montaj'ın kutusunda görünmez");
    ok(/360,00/.test(await o.metin(`${govde} .hof-inv-totals .is-total`)), `Genel Toplam ${await o.metin(`${govde} .hof-inv-totals .is-total`)}`);

    await kod(govde, 1, "KSK", "Kıskaç");
    const ilk = await oku(1, "unitPrice");
    await kod(govde, 1, "8690077", "Kısa Dolap");
    esit([ilk, await oku(1, "unitPrice")], ["50,00", "9.000,00"], "aynı satırda ürün değişince yeni ürünün fiyatı gelir");
    // Ad kutusuna başka ürünün adı yazılıp Tab'la çıkılır: kod, fiyat ve stok bağı da onun olur (önceki ürünün kodu engel değil).
    await doldur(govde, 1, "name", "Kıskaç");
    await page.waitForFunction(sel => document.querySelector(sel)?.value === "KSK", `${govde} ${satir(1, "code")}`, { timeout: 5000 }).catch(() => null);
    esit([await oku(1, "name"), await oku(1, "code"), await oku(1, "unitPrice")], ["Kıskaç", "KSK", "50,00"], "ürün adla değişince");
    await kod(govde, 1, "8690077", "Kısa Dolap");
    await doldur(govde, 1, "unitPrice", "75");
    await kod(govde, 1, "KSK", "Kıskaç");
    esit([await oku(1, "name"), await oku(1, "unitPrice")], ["Kıskaç", "75"], "elle yazılan fiyat ürün değişince kalır");

    await ekle();
    await doldur(govde, 2, "qty", "2");
    await doldur(govde, 2, "unitPrice", "500");
    const once = sayac();
    await page.click(`${govde} [data-act="${kaydet}"]`);
    await page.waitForFunction(sel => document.querySelector(sel)?.textContent.trim(), hata, { timeout: 5000 }).catch(() => null);
    esit(await o.metin(hata), "3. kalemin adı boş; ürün ya da hizmet adını yazın veya satırı silin.", "adı boş 2 × 500 kalem");
    esit([sayac() - once, await page.evaluate(() => [document.activeElement?.dataset.l, document.activeElement?.dataset.f].join("/"))], [0, "2/name"], "kaydedilmez, imleç adı boş kalemde");
    await o.yaz("Kurulum");
    await page.keyboard.press("Tab");
    await ekle(); // boş bırakılan son satır sayılmaz
    await page.click(`${govde} [data-act="${kaydet}"]`);
    for (let i = 0; i < 40 && sayac() === once; i += 1) await page.waitForTimeout(150);
    esit([sayac() - once, kayit()], [1, "Montaj/1/300 · Kıskaç/1/75 · Kurulum/2/500"], "kaydedilen kalemler");
  };
  await adim("8. Kalem silme, ürün değişimi, adı boş kalem", async () => {
    await yeniFatura();
    // Fiyat ipucundan yazılan fiyat da ürünündür; KDV Dahil belgede yeni ürününki KDV'li gelir.
    await kod(F, 0, "KSK", "Kıskaç");
    await page.click(`${F} [data-hint="0"] [data-apply-price]`).catch(() => null);
    await kod(F, 0, "8690077", "Kısa Dolap");
    esit(await deger(0, "unitPrice"), "9.000,00", "ipucundan yazılan fiyat sonraki üründe kalmaz");
    await yeniFatura();
    await page.check(`${F} [data-f="pricesIncludeVat"]`);
    await kod(F, 0, "KSK", "Kıskaç");
    const dahil = await deger(0, "unitPrice");
    await kod(F, 0, "8690077", "Kısa Dolap");
    esit([dahil, await deger(0, "unitPrice")], ["60,00", "10.800,00"], "KDV Dahil belgede");

    const satirlari = (tablo, belge) => store.all(`SELECT name, qty, unit_price AS fiyat FROM ${tablo} WHERE ${belge} = (SELECT id FROM ${tablo === "invoice_lines" ? "invoices" : "trade_docs"} ORDER BY rowid DESC LIMIT 1) ORDER BY seq`).map(row => `${row.name}/${row.qty}/${row.fiyat}`).join(" · ");
    await yeniFatura();
    await kalemler({ govde: F, hata: `${F} [data-form-error]`, kaydet: "save-draft", sayac: () => sayi("invoices"), kayit: () => satirlari("invoice_lines", "invoice_id") });
    await shot("8-fatura");

    await o.kapat();
    await page.evaluate(() => void window.HOF.invoices.open());
    await page.click(`${F} [data-offer-tab="offer"]`);
    await page.waitForSelector(`${MODAL} .hof-offer-table`);
    await page.click(`${MODAL} [data-act="new"]`);
    await page.waitForSelector(`${MODAL} [data-lines]`);
    await page.click(`${MODAL} [data-act="party-by"][data-by="0"]`).catch(() => null);
    await page.fill(`${MODAL} [data-p="name"]`, "Örnek Müşteri");
    await kalemler({ govde: MODAL, hata: `${MODAL} [data-form-error]`, kaydet: "save", sayac: () => sayi("trade_docs"), kayit: () => satirlari("trade_doc_lines", "doc_id") });
    await shot("8-teklif");
  });

  await adim("10. Kayıttan açılan belgede ürün değişimi", async () => {
    const urunler = Object.fromEntries(store.all("SELECT code, id FROM stock_items").map(row => [row.code, row.id]));
    const stok = kod => store.get("SELECT COALESCE(SUM(CASE kind WHEN 'in' THEN qty ELSE -qty END), 0) AS n FROM stock_moves WHERE item_id = ?", urunler[kod]).n;
    const kiskac = unitPrice => ({ itemId: urunler.KSK, code: "KSK", name: "Kıskaç", unit: "Adet", qty: 1, unitPrice, vatRate: 20 });
    const fatura = (status, unitPrice) => must("fatura", api.post(`${W}/invoices`, { kind: "sale", scenario: "goods_sale", accountId: ayse, issueDate: "2026-11-05", status, lines: [kiskac(unitPrice)], payment: { cash: [], cheques: [], endorse: [], rest: "open" } }));
    const satirlari = (tablo, belge, id) => store.all(`SELECT code, name, unit_price AS fiyat, item_id AS urun FROM ${tablo} WHERE ${belge} = ?`, id).map(row => `${row.code}/${row.name}/${row.fiyat}/${Object.keys(urunler).find(kod => urunler[kod] === row.urun) || "bağsız"}`);
    const degistir = async (govde, alan, metin) => {
      await page.click(`${govde} ${satir(0, alan)}`);
      await page.keyboard.press("Control+A");
      await o.yaz(metin);
      await page.keyboard.press("Tab");
      await page.waitForTimeout(900);
    };
    const ac = async (id, act) => {
      await o.kapat();
      await page.evaluate(belge => void window.HOF.invoices.openDoc(belge), id);
      await page.click(`${UST} [data-act="${act}"]`);
      await page.waitForSelector(`${F} ${satir(0, "name")}`);
    };
    const taslak = await fatura("draft", 50);
    await ac(taslak.id, "edit");
    await degistir(F, "name", "Kısa Dolap");
    await page.click(`${F} [data-act="save-draft"]`);
    await page.waitForTimeout(1200);
    esit(satirlari("invoice_lines", "invoice_id", taslak.id), ["8690077/Kısa Dolap/9000/8690077"], "taslak: ad + Tab");

    const once = [stok("KSK"), stok("8690077")];
    const kesik = await fatura("issued", 50);
    esit([stok("KSK"), stok("8690077")], [once[0] - 1, once[1]], "fatura kaydedilince");
    await ac(kesik.id, "modify");
    await degistir(F, "code", "8690077");
    esit(await deger(0, "unitPrice"), "9.000,00", "Düzenle: kod + Tab, yeni ürünün fiyatı");
    await page.click(`${F} [data-act="issue"]`);
    await page.click(`${UST} [data-answer="yes"]`);
    await page.waitForTimeout(1500);
    esit([satirlari("invoice_lines", "invoice_id", kesik.id), stok("KSK"), stok("8690077")], [["8690077/Kısa Dolap/9000/8690077"], once[0], once[1] - 1], "Düzenle: stok yeni üründen düşer, eskisine döner");

    const elle = await fatura("draft", 75);
    await ac(elle.id, "edit");
    await degistir(F, "name", "Kısa Dolap");
    esit([await deger(0, "code"), await deger(0, "unitPrice")], ["8690077", "75,00"], "elle yazılmış fiyat kalır");

    const teklif = await must("teklif", api.post(`${W}/offers`, { kind: "offer", accountId: ayse, lines: [kiskac(50)] }));
    await o.kapat();
    await page.evaluate(id => void window.HOF.offers.open({ id }), teklif.id);
    await page.click(`${MODAL} [data-act="edit"]`);
    await degistir(MODAL, "name", "Kısa Dolap");
    await page.click(`${MODAL} [data-act="save"]`);
    await page.waitForTimeout(1500);
    esit(satirlari("trade_doc_lines", "doc_id", teklif.id), ["8690077/Kısa Dolap/9000/8690077"], "teklif: ad + Tab");
  });

  await adim("11. Taksit alanları insan hızında yazılır", async () => {
    const avansli = await o.cari("Zeynep Avanslı", "customer");
    await o.hareket(avansli, { kind: "in", amount: 20, date: "2026-11-03", method: "cash" });
    const alan = ad => `${F} [data-payf="${ad}"]`;
    // Her rakamdan sonra program taksitleri yeniden hesaplar; yanıt kullanıcı yazarken döner.
    const yavasYaz = async (ad, tuslar) => {
      await page.click(alan(ad));
      for (const tus of tuslar) {
        await page.keyboard.press(tus);
        await page.waitForTimeout(450);
      }
      return page.evaluate(sel => { const node = document.querySelector(sel); return [node?.value, node === document.activeElement]; }, alan(ad));
    };
    for (const [kim, avans] of [["Ayşe", false], ["Zeynep", true]]) {
      await yeniFatura(kim);
      await page.click(`${F} ${satir(0, "name")}`);
      await o.yaz("Kıskaç");
      await page.keyboard.press("Tab");
      await page.click(`${F} [data-rest="installments"]`);
      esit(await yavasYaz("installments.count", ["Control+A", ..."12"]), ["12", true], `${kim}: Taksit Sayısı 12`);
      esit(await yavasYaz("installments.count", ["Control+A", "Delete", ..."10"]), ["10", true], `${kim}: silip yeniden, Taksit Sayısı 10`);
      esit(await yavasYaz("installments.firstDue", [..."12252026"]), ["2026-12-25", true], `${kim}: İlk Vade 25.12.2026`);
      esit(await yavasYaz("installments.everyMonths", ["Control+A", "Delete", "2"]), ["2", true], `${kim}: Aralık 2 ay`);
      if (avans) {
        await page.click(`${F} [data-deduct]`);
        await page.waitForTimeout(700);
        esit(await page.evaluate(sel => { const node = document.querySelector(sel); return [node?.checked, node === document.activeElement, document.querySelector(`${sel.split(" [data-deduct]")[0]} [data-advance-result]`)?.textContent]; }, `${F} [data-deduct]`), [true, true, "Önce 20,00 TL düşer, 40,00 TL taksitlere bölünür."], "Önce Avansı Düş işaretlenince imleç kutuda");
      }
      const once = store.get("SELECT COALESCE(MAX(rowid), 0) AS n FROM plans").n;
      await page.click(`${F} [data-act="issue"]`);
      await page.click(`${UST} [data-answer="yes"]`);
      await page.waitForTimeout(1500);
      const kart = store.get("SELECT id, total FROM plans WHERE rowid > ?", once);
      const taksitler = store.all("SELECT due_date AS gun, amount AS tutar FROM plan_items WHERE plan_id = ? ORDER BY due_date", kart?.id || "");
      // Kart faturanın tamamıdır (60); işaretliyken düşen 20 taksitlere girmez.
      esit([kart?.total, taksitler.length, taksitler[0]?.gun, taksitler[1]?.gun, taksitler[0]?.tutar], [60, 10, "2026-12-25", "2027-02-25", avans ? 4 : 6], `${kim}: kaydedilen kart ve taksitler`);
    }
  });

  await adim("12. Ürün değişince KDV oranı", async () => {
    for (const [name, code, vatRate] of [["Ekmek", "EKM", 1], ["Deterjan", "DTR", ""], ["Bez", "BEZ", ""]]) await must(name, api.post(`${W}/stock`, { name, code, unit: "Adet", unitPrice: 100, salePrice: 200, vatRate, openingQty: 100 }));
    const ekmek = store.get("SELECT id FROM stock_items WHERE code = 'EKM'").id;
    const dene = async (govde, ad, { kartOncelikli, kayit }) => {
      const oran = index => page.inputValue(`${govde} ${satir(index, "vatRate")}`);
      const sec = (index, kutu, ...rest) => kod(govde, index, kutu, ...rest);
      await sec(0, "EKM", "Ekmek");
      const ilk = await oran(0);
      await sec(0, "DTR", "Deterjan");
      esit([ilk, await oran(0)], ["1", "20"], `${ad}: Ekmek → Deterjan`);
      await page.waitForTimeout(700);
      ok(/240,00/.test(await o.metin(`${govde} .hof-inv-totals .is-total`)), `${ad}: Genel Toplam ${await o.metin(`${govde} .hof-inv-totals .is-total`)}`);
      await sec(0, "EKM", "Ekmek");
      await page.click(`${govde} [data-act="add-line"]`);
      await page.waitForTimeout(150);
      const yeni = await oran(1);
      await sec(1, "DTR", "Deterjan");
      esit([await oran(0), yeni, await oran(1)], ["1", "20", "20"], `${ad}: Ekmek'ten sonraki kalem, boşken ve Deterjan seçilince`);
      await page.selectOption(`${govde} ${satir(1, "vatRate")}`, "10");
      await page.click(`${govde} [data-act="add-line"]`);
      await page.waitForTimeout(150);
      esit(await oran(2), "10", `${ad}: elle seçilen oran yeni kalemde sürer`);
      await sec(1, "BEZ", "Bez");
      const elle = await oran(1);
      await sec(1, "EKM", "Ekmek");
      const kart = await oran(1);
      await sec(1, "DTR", "Deterjan");
      esit([elle, kart, await oran(1)], ["10", "1", "20"], `${ad}: elle seçilen oran kalır; kartın oranı gelince elle seçilen biter`);
      await shot(`12-${ad}`);
      await page.selectOption(`${govde} [data-f="allVat"]`, "10");
      await sec(1, "EKM", "Ekmek");
      const hepsi = await oran(1);
      await sec(1, "BEZ", "Bez");
      esit([hepsi, await oran(1)], [kartOncelikli ? "1" : "10", "10"], `${ad}: Tüm Kalemlere KDV %10`);
      // Kayıttan açılan belge: kartın oranıyla kaydedilmiş satırda yeni ürününki gelir, elle seçilmiş %10 kalır.
      for (const [vatRate, beklenen] of [[1, "20"], [10, "10"]]) {
        await kayit({ itemId: ekmek, code: "EKM", name: "Ekmek", unit: "Adet", qty: 1, unitPrice: 200, vatRate });
        await sec(0, "DTR", "Deterjan");
        esit(await oran(0), beklenen, `${ad}: %${vatRate} ile kaydedilmiş Ekmek → Deterjan`);
      }
    };
    await yeniFatura();
    await dene(F, "fatura", {
      kartOncelikli: true,
      kayit: async line => {
        const { id } = await must("taslak", api.post(`${W}/invoices`, { kind: "sale", scenario: "goods_sale", accountId: ayse, issueDate: "2026-11-05", status: "draft", lines: [line], payment: { cash: [], cheques: [], endorse: [], rest: "open" } }));
        await o.kapat();
        await page.evaluate(belge => void window.HOF.invoices.openDoc(belge), id);
        await page.click(`${UST} [data-act="edit"]`);
        await page.waitForSelector(`${F} ${satir(0, "name")}`);
      },
    });
    await o.kapat();
    await page.evaluate(() => void window.HOF.invoices.open());
    await page.click(`${F} [data-offer-tab="offer"]`);
    await page.waitForSelector(`${MODAL} .hof-offer-table`);
    await page.click(`${MODAL} [data-act="new"]`);
    await page.waitForSelector(`${MODAL} [data-lines]`);
    await dene(MODAL, "teklif", {
      kartOncelikli: false,
      kayit: async line => {
        const { id } = await must("teklif", api.post(`${W}/offers`, { kind: "offer", accountId: ayse, lines: [line] }));
        await o.kapat();
        await page.evaluate(belge => void window.HOF.offers.open({ id: belge }), id);
        await page.click(`${MODAL} [data-act="edit"]`);
        await page.waitForSelector(`${MODAL} ${satir(0, "name")}`);
      },
    });
  });

  await o.kapat();
} finally {
  await o.bitir();
}
