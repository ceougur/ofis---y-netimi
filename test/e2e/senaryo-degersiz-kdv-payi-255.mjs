// 2.5.5 EKRANDAN — Değersiz Alacak Yaz'da "KDV Payını İndirilecek KDV'ye Al (KDVK 29/4)" kutusu (fatura-2 iş emri hücre 1, 2, 7, 13, 17, 17c). Bugün 05.11.2026.
// Her kayıttan sonra istek gövdesi ve veri tabanı okunur (ders 3); insan hızında yazım (ders 12); masaüstü ve telefon genişliği, komşusuyla aynı yazı (ders 57). Kalan > 0 ise çıkış 1.
// DERS 59 (beklenen ↔ yanlış kod): 1 pay 0 ↔ 1.680 (varsayılan işaretli) · 2 1.680 ↔ 2.016 (tutarın %20'si) · 7 500 + not ↔ 625 / 833,33 · 17c işaretsiz ↔ işareti geri koyan · geç yanıt: 5.000'in payı ↔ 2.000'in nedeni
// Çalıştırma: node test/e2e/senaryo-degersiz-kdv-payi-255.mjs
import "../fixtures/surec-saati-sabah.mjs";
import { UST, KART, W, ortam } from "./gider-255-ortak.mjs";

const o = await ortam("senaryo-degersiz-kdv-payi-255");
const { api, must, ok, esit, adim, shot, store } = o;
const KUTU = `${UST} [name="vatShare"]`;
const UYARI = "Yalnız kazai hüküm ya da kanaat verici vesikayla değersiz hâle gelen alacakta (VUK 322).";
const NOT = "Tutarın 2.000,00 TL'si faturadan doğmadığı için o kısma KDV payı hesaplanmadı.";
const FATURASIZ = "Bu alacak faturadan doğmadığı için KDV payı yok.";
const duz = text => String(text || "").replace(/\u00a0/g, " ");

const faturali = async (ad, net, gun = "2026-10-03") => {
  const id = await o.cari(ad, "customer");
  await must("fatura", api.post(`${W}/invoices`, { kind: "sale", accountId: id, issueDate: gun, lines: [{ name: "Hizmet", qty: 1, unitPrice: net, discountRate: 0, vatRate: 20 }], payment: { cash: [], cheques: [], endorse: [], rest: "open" }, force: true }));
  return id;
};
const supheli = async (id, amount, karsilik = 0) => {
  const did = (await must("şüpheli", api.post(`${W}/accounts/${id}/doubtful`, { amount: String(amount), date: "2026-10-10", reason: "lawsuit" }))).record.id;
  if (karsilik) await must("karşılık", api.post(`${W}/accounts/${id}/doubtful/${did}/provision`, { amount: String(karsilik), date: "2026-10-10" }));
  return did;
};
const bir = await faturali("Kutusuz Müşteri", 8400);
await supheli(bir, 10080, 6000);
const iki = await faturali("Kutulu Müşteri", 8400);
await supheli(iki, 10080, 6000);
const karisik = await o.cari("Karışık Müşteri", "customer");
await o.hareket(karisik, { kind: "debt", amount: "2000", date: "2026-10-01" });
await must("fatura", api.post(`${W}/invoices`, { kind: "sale", accountId: karisik, issueDate: "2026-10-03", lines: [{ name: "Hizmet", qty: 1, unitPrice: 5000, discountRate: 0, vatRate: 20 }], payment: { cash: [], cheques: [], endorse: [], rest: "open" }, force: true }));
await supheli(karisik, 8000);
const borclu = await o.cari("Faturasız Müşteri", "customer");
await o.hareket(borclu, { kind: "debt", amount: "3000", date: "2026-10-01" });
await supheli(borclu, 3000);

const pay = id => store.all("SELECT amount AS tutar, vat_minor AS pay FROM account_entries WHERE account_id = ? AND source = 'doubtful' ORDER BY rowid", id).map(row => [row.tutar, row.pay]);
const okundu = async () => {
  await o.page.waitForTimeout(400);
  await o.page.waitForFunction(sel => document.querySelector(`${sel} [data-dbt-wo-hint]`)?.getAttribute("aria-busy") !== "true", UST, { timeout: 8000 });
};
const ac = async id => {
  await o.kart(id);
  await o.page.click(`${KART} [data-dbt-act="writeoff"]`);
  await o.page.waitForSelector(`${UST} form [name="amount"]`);
  await okundu();
};
const kutu = async () => ({ isaret: await o.deger("vatShare"), kapali: await o.page.$eval(KUTU, node => node.disabled), yazi: duz(await o.metin(`${UST} [data-dbt-vat]`)) });
/** Kaydet → onay penceresi; dönüş onayın metni. */
const onaya = async () => {
  await o.page.click(`${UST} form button[type="submit"]`);
  await o.page.waitForSelector(`${UST} [data-answer="yes"]`);
  await o.page.waitForTimeout(300);
  return duz(await o.metin(`${UST} .hof-modal-text`));
};
const onayla = async () => {
  await o.page.evaluate(() => document.querySelectorAll(".hof-toast").forEach(node => node.remove()));
  await o.page.click(`${UST} [data-answer="yes"]`);
  await o.page.waitForSelector(".hof-toast", { timeout: 12000 });
  await o.page.waitForTimeout(600);
  return duz((await o.page.$$eval(".hof-toast", nodes => nodes.map(node => node.innerText.replace(/\s+/g, " ").trim()))).join(" | "));
};

try {
  const page = await o.giris();

  // Tarih kutusunda ilk Tab takvim düğmesine gider (odak aynı kutuda); kullanıcı gibi başka alana geçilir.
  const tarihtenCik = async () => {
    await page.focus(`${UST} [name="note"]`);
    await page.waitForTimeout(300);
    await okundu();
  };

  await adim("1 Kutuya dokunmadan Kaydet: pay yazılmaz, defter bugünkü gibi", async () => {
    await ac(bir);
    esit(await kutu(), { isaret: false, kapali: false, yazi: "KDV payı: 1.680,00 TL" }, "kutu işaretsiz ve açık");
    esit(await page.$$eval(`${UST} form :is(.hof-field, .hof-check-field)`, nodes => nodes.map(node => node.querySelector("[name]").name)), ["amount", "date", "vatShare", "note"], "kutu Tarih ile Açıklama arasında");
    esit(duz(await o.metin(`${UST} .hof-check-field`)), `KDV Payını İndirilecek KDV'ye Al (KDVK 29/4) KDV payı: 1.680,00 TL ${UYARI}`, "kutunun adı, payı ve uyarısı");
    ok(duz(await o.metin(`${UST} .hof-modal-text`)).endsWith("Kutu işaretlenirse KDV payı 191'e, kalanı gidere yazılır; karşılık fazlası 644'e gelir."), "giriş cümlesi");
    const stil = await page.$eval(UST, dialog => {
      const oku = node => { const s = getComputedStyle(node); return { aile: s.fontFamily, punto: s.fontSize, kalinlik: s.fontWeight }; };
      const uyarilar = [...dialog.querySelectorAll(".hof-check-field small")].map(oku);
      return { etiket: oku(dialog.querySelector(".hof-check span")), komsu: oku(dialog.querySelector(".hof-field span")), uyarilar };
    });
    esit([stil.etiket.aile, stil.uyarilar[0].aile], [stil.komsu.aile, stil.komsu.aile], "komşu alanla aynı yazı ailesi");
    ok(Math.abs(parseFloat(stil.etiket.punto) - parseFloat(stil.komsu.punto)) <= 1, `etiket puntosu ${stil.etiket.punto} ↔ komşu ${stil.komsu.punto}`);
    esit(stil.uyarilar[0], stil.uyarilar[1], "pay satırı ile uyarı aynı biçimde");
    await shot("1-form");
    ok(!/KDV payı/.test(await onaya()), "onayda KDV payı yok");
    ok(!/KDV payı/.test(await onayla()), "bildirimde KDV payı yok");
    esit([pay(bir), o.sonIstek().body.vatShare, await o.bakiye(bir)], [[[10080, 0]], false, 0], "veri tabanı, istek, bakiye");
    esit(await o.hesap("191"), 0, "191");
    esit(await o.hesap("659"), 4080, "659");
  });

  await adim("2 Kutu işaretli: onay, bildirim ve kayıt satırında KDV payı 1.680; 191 1.680, 659 +2.400", async () => {
    await ac(iki);
    await page.click(KUTU);
    esit((await kutu()).isaret, true, "işaretlendi");
    const onay = await onaya();
    ok(onay.includes("KDV payı 1.680,00 TL"), `onay: ${onay.slice(0, 140)}`);
    await shot("2-onay");
    const bildirim = await onayla();
    ok(bildirim.includes("Değersiz alacak yazıldı: ₺10.080,00 · KDV payı 1.680,00 TL"), `bildirim: ${bildirim}`);
    esit([pay(iki), o.sonIstek().body.vatShare, await o.bakiye(iki)], [[[10080, 168000]], true, 0], "veri tabanı, istek, bakiye");
    esit([await o.hesap("191"), await o.hesap("659"), await o.hesap("128"), await o.hesap("129")], [1680, 6480, 11000, 0], "191, 659 (4.080 + 2.400), 128 (öbür iki cari), 129");
    // Kart kayıttan sonra yeniden okunur: Değersiz satırı çizilmeden okunursa liste boştur (yüklü makinede görüldü); yazısı ayrıca denetlenir.
    await page.waitForFunction(sel => [...document.querySelectorAll(sel)].some(node => /^Değersiz /.test(node.textContent.trim())), `${KART} .hof-acc-doubtful-sub`, { timeout: 15000 });
    const satirlar = duz((await page.$$eval(`${KART} .hof-acc-doubtful-sub`, nodes => nodes.map(node => node.innerText.replace(/\s+/g, " ").trim()))).join(" | "));
    ok(satirlar.includes("₺10.080,00 · KDV payı 1.680,00 TL"), `kayıt satırı: ${satirlar}`);
    await shot("2-kart");
    const rapor = await must("KDV Özeti", api.get(`${W}/report-center/kdv-ozeti?from=2026-11-01&to=2026-11-30`));
    esit(rapor.rows.map(row => [row[0], row[1], row[2], row[3], row[4], duz(row[5])]), [["Kasım 2026", "Değersiz Alacak KDV İndirimi (KDVK 29/4)", "", "1", "", "1.680,00 TL"]], "KDV Özeti");
    await o.kapat();
    await page.evaluate(() => window.HOF.reportCenter.open("kdv-ozeti", { params: { preset: "custom", from: "2026-11-01", to: "2026-11-30" } }));
    await page.waitForFunction(() => /Değersiz Alacak KDV İndirimi/.test(document.body.innerText), null, { timeout: 15000 });
    await page.waitForTimeout(600);
    await shot("2-kdv-ozeti");
  });

  await adim("7 ve 17c Karışık alacak: not; 5.000 → 2.000 → 5.000'de işaret geri gelmez; geç gelen yanıt yenisini ezmez", async () => {
    await ac(karisik);
    await o.doldur("amount", "5.000");
    await okundu();
    esit(await kutu(), { isaret: false, kapali: false, yazi: `KDV payı: 500,00 TL · ${NOT}` }, "5.000: 3.000'in payı ve not");
    await page.click(KUTU);
    await shot("7-not");
    await o.doldur("amount", "2.000");
    await okundu();
    esit(await kutu(), { isaret: false, kapali: true, yazi: FATURASIZ }, "2.000: işaret kalkar, kutu kapanır");
    // Tutar yüzünden kalkan işaret, tarih oynatılınca da geri gelmez (S-255-40 = A yalnız yanlış tarih içindir).
    await o.tarih("date", "2026-10-09");
    await tarihtenCik();
    await o.tarih("date", "2026-11-05");
    await tarihtenCik();
    await o.doldur("amount", "5.000");
    await okundu();
    esit(await kutu(), { isaret: false, kapali: false, yazi: `KDV payı: 500,00 TL · ${NOT}` }, "yeniden 5.000: açık ama işaretsiz");
    // İnsan hızı: "5000" tuş tuş yazılırken "5", "50", "500" faturasız kısma düşer; işaret durur. Alandan çıkınca payı olmayan tutar işareti kaldırır (yanlış kod: 320 ms'de işaret sessizce kalkar).
    await page.click(KUTU);
    await page.click(`${UST} [name="amount"]`);
    await page.keyboard.press("Control+A");
    await page.keyboard.type("5000", { delay: 420 });
    await okundu();
    esit(await kutu(), { isaret: true, kapali: false, yazi: `KDV payı: 500,00 TL · ${NOT}` }, "tuş tuş 5000: işaret durur");
    await page.keyboard.press("Control+A");
    await page.keyboard.type("1500", { delay: 420 });
    await okundu();
    esit((await kutu()).isaret, true, "1500, alan hâlâ yazılıyor");
    await page.keyboard.press("Tab");
    await okundu();
    esit(await kutu(), { isaret: false, kapali: true, yazi: FATURASIZ }, "alandan çıkınca işaret kalkar, kutu kapanır");
    await o.doldur("amount", "5.000");
    await okundu();
    await page.click(KUTU);
    await o.doldur("amount", "6.000");
    await okundu();
    esit(await kutu(), { isaret: true, kapali: false, yazi: `KDV payı: 666,67 TL · ${NOT}` }, "pay artı kaldıkça işaret korunur");
    // Geç yanıt: 2.000'in okuması bekletilir, ardından 5.000 yazılır.
    let bekleyen = 0;
    await page.route(/write-off\?.*amount=2\.000(&|$)/, async route => {
      bekleyen += 1;
      await new Promise(resolve => setTimeout(resolve, 2500));
      await route.continue().catch(() => null);
    });
    await o.doldur("amount", "2.000");
    await page.waitForTimeout(500);
    await o.doldur("amount", "5.000");
    await page.waitForTimeout(3200);
    esit([bekleyen, await kutu()], [1, { isaret: true, kapali: false, yazi: `KDV payı: 500,00 TL · ${NOT}` }], "2.000'in geç yanıtı yok sayılır");
    await page.unroute(/write-off\?.*amount=2\.000(&|$)/);
    // Tarih değişince de aynı okumadan: 10.10 öncesi kapalı. Karar alandan çıkınca verilir (S-255-36 = A).
    await o.tarih("date", "2026-10-09");
    await tarihtenCik();
    esit([(await kutu()).isaret, (await kutu()).kapali], [false, true], "şüpheli kaydından önceki tarih: kapalı");
    await o.tarih("date", "2026-11-05");
    await okundu();
    esit(await kutu(), { isaret: true, kapali: false, yazi: `KDV payı: 500,00 TL · ${NOT}` }, "tarih düzelince işaret geri gelir (S-255-40 = A)");
    await onaya();
    await onayla();
    esit(pay(karisik), [[5000, 50000]], "veri tabanı");
  });

  await adim("7b Tutar yazılır yazılmaz Kaydet: onaydaki pay yazılan tutarındır", async () => {
    await ac(karisik);
    await page.click(KUTU);
    await page.click(`${UST} [name="amount"]`);
    await page.keyboard.press("Control+A");
    await page.keyboard.type("1200");
    await page.keyboard.press("Enter");
    await page.waitForSelector(`${UST} [data-answer="yes"]`);
    ok(duz(await o.metin(`${UST} .hof-modal-text`)).includes("KDV payı 200,00 TL"), "onay 1.200'ün payını gösterir (önerilen 3.000'inki 500)");
    await page.click(`${UST} [data-answer="no"]`);
    await page.waitForTimeout(400);
    esit(pay(karisik).length, 1, "Vazgeç yazmaz");
  });

  await adim("13 Faturasız alacak: kutu kapalı, nedeni yazılı; kayıt kutusuz geçer (telefon genişliği)", async () => {
    await page.setViewportSize({ width: 390, height: 844 });
    await ac(borclu);
    esit(await kutu(), { isaret: false, kapali: true, yazi: FATURASIZ }, "kapalı ve nedenli");
    await page.$eval(`${UST} .hof-check-field`, node => node.scrollIntoView({ block: "center" }));
    const tasma = await page.$eval(`${UST} .hof-check-field`, node => { const r = node.getBoundingClientRect(); return [r.left >= 0, r.right <= innerWidth, node.scrollWidth <= node.clientWidth + 1]; });
    esit(tasma, [true, true, true], "telefonda taşma yok");
    await shot("13-telefon");
    await onaya();
    await onayla();
    esit(pay(borclu), [[3000, 0]], "veri tabanı");
    await ac(karisik);
    await page.$eval(`${UST} .hof-check-field`, node => node.scrollIntoView({ block: "center" }));
    await shot("7-telefon");
    await page.setViewportSize({ width: 1366, height: 900 });
  });

  await adim("17 Defter Türü Serbest Meslek: kutu kapalı, nedeni yazılı", async () => {
    await must("Defter Türü", api.put(`${W}/invoices/settings`, { bookType: "professional" }));
    await ac(karisik);
    esit(await kutu(), { isaret: false, kapali: true, yazi: "Defter Türü Serbest Meslek Kazanç Defteri olduğu için değersiz alacakta KDV payı indirilmez." }, "kapalı ve nedenli");
    await shot("17-serbest-meslek");
  });

  await adim("18 Tarih elle yazılır: ara tarihler sorulmaz, işaret durur", async () => {
    // Yanlış kod: "10/20/2026" tuş tuş yazılırken 0002, 0020, 0202 yılları sorulur, pay 0 döner ve kullanıcının işareti sessizce kalkar.
    await must("defter türü", api.put(`${W}/invoices/settings`, { bookType: "balance" }));
    await ac(karisik); // kalan 3.000, hepsi faturadan
    await page.click(KUTU);
    const gunler = [];
    const izle = istek => { const gun = /write-off\?.*date=([^&]*)/.exec(istek.url())?.[1]; if (gun) gunler.push(gun); };
    page.on("request", izle);
    await page.focus(`${UST} [name="date"]`);
    await page.keyboard.type("10202026", { delay: 180 });
    await page.keyboard.press("Tab");
    await page.waitForTimeout(1000);
    await okundu();
    page.off("request", izle);
    esit([await o.deger("date"), [...new Set(gunler)]], ["2026-10-20", ["2026-10-20"]], "yalnız yazılan tarih soruldu");
    esit(await kutu(), { isaret: true, kapali: false, yazi: "KDV payı: 500,00 TL" }, "işaret durur");
    await shot("18-tarih");
    await o.kapat();
  });

  await adim("18b Tarih yavaş yazılır (tuş arası 0,9 sn): işaret durur; payı olmayan günde alandan çıkınca kalkar", async () => {
    // Yanlış kod: 10.02 gibi ara günler sorulur, o günün payı 0 olduğu için kullanıcının işareti sessizce kalkar ve pay yazılmaz.
    await ac(karisik);
    await page.click(KUTU);
    await page.focus(`${UST} [name="date"]`);
    await page.keyboard.type("10202026", { delay: 900 });
    await page.waitForTimeout(900);
    await okundu();
    esit([await o.deger("date"), await kutu()], ["2026-10-20", { isaret: true, kapali: false, yazi: "KDV payı: 500,00 TL" }], "yavaş yazımda işaret durur");
    await page.keyboard.press("Tab");
    await page.waitForTimeout(300);
    await okundu();
    esit(await kutu(), { isaret: true, kapali: false, yazi: "KDV payı: 500,00 TL" }, "alandan çıkınca da");
    await page.focus(`${UST} [name="date"]`);
    await page.keyboard.type("09012026", { delay: 60 });
    await page.waitForTimeout(900);
    await okundu();
    esit(await kutu(), { isaret: true, kapali: false, yazi: "Bu tarihle değersiz yazılabilecek tutar yok." }, "imleç tarihteyken neden yazılı, işaret durur");
    await tarihtenCik();
    esit(await kutu(), { isaret: false, kapali: true, yazi: "Bu tarihle değersiz yazılabilecek tutar yok." }, "payı olmayan günde işaret kalkar");
    await o.kapat();
  });

  await adim("18c Yanlış tarih düzeltilince işaret geri gelir (S-255-40 = A); kullanıcının kaldırdığı ve tutar yüzünden kalkan gelmez", async () => {
    // Yanlış kod: işareti hiç geri koymayan (1.) · kullanıcının kaldırdığını da geri koyan (2.) · tutar yüzünden kalkanı da geri koyan (17c).
    const tarih = async tuslar => {
      await page.focus(`${UST} [name="date"]`);
      await page.keyboard.type(tuslar, { delay: 60 });
      await tarihtenCik();
    };
    const YOK = "Bu tarihle değersiz yazılabilecek tutar yok.";
    const PAY = "KDV payı: 500,00 TL";
    await ac(karisik);
    await tarih("10202026");
    await page.click(KUTU);
    await tarih("09012026");
    esit(await kutu(), { isaret: false, kapali: true, yazi: YOK }, "1. yanlış gün: işaret kalkar, kutu kapanır");
    await tarih("10202026");
    esit(await kutu(), { isaret: true, kapali: false, yazi: PAY }, "1. tarih düzelince işaret geri gelir");
    await shot("18c-geri-geldi");
    await page.click(KUTU);
    await tarih("09012026");
    await tarih("10202026");
    esit(await kutu(), { isaret: false, kapali: false, yazi: PAY }, "2. kullanıcının kaldırdığı işaret geri gelmez");
    // 3. (dk-inceleme-1 D-1) tutar elle yazılmışken tarih düzeltilir düzeltilmez Kaydet: onay payı yazar (beklemeyen kod: pay'sız onay, KDV 0). Elle yazılmayan tutarı yanlış gün
    // boşaltır, form zaten "Tutar" ister; hücre o yolu değil, kaydın gerçekten yazılabildiği yolu dener. 2.400 × 20 / 120 = 400,00 (öneri 3.000'in payı 500,00 değil).
    await o.doldur("amount", "2.400");
    await tarihtenCik();
    await page.click(KUTU);
    esit(await kutu(), { isaret: true, kapali: false, yazi: "KDV payı: 400,00 TL" }, "3. elle yazılan tutarın payı");
    await tarih("09012026");
    esit(await kutu(), { isaret: false, kapali: true, yazi: YOK }, "3. yanlış gün: işaret kalkar");
    await page.focus(`${UST} [name="date"]`);
    await page.keyboard.type("10202026", { delay: 20 });
    await page.click(`${UST} button[type="submit"]`);
    await page.waitForSelector(`${UST} [data-answer="no"]`);
    const onay = await o.metin(`${UST} .hof-modal-text`);
    ok(duz(onay).includes("KDV payı 400,00 TL"), `3. acele Kaydet: ${duz(onay).slice(0, 160)}`);
    await page.click(`${UST} [data-answer="no"]`);
    await o.kapat();
  });

  await adim("18d Tarih düzeltilirken bağlantı kopar: işaret kalkar, onay nedenini yazar (2.5.7 A17)", async () => {
    const oku = url => url.pathname.endsWith("/write-off") && url.searchParams.has("date");
    await ac(karisik);
    await o.doldur("amount", "2.400");
    await tarihtenCik();
    await page.click(KUTU);
    await page.route(oku, route => (route.request().method() === "GET" ? route.abort() : route.continue()));
    await page.focus(`${UST} [name="date"]`);
    await page.keyboard.type("10202026", { delay: 60 });
    await tarihtenCik();
    esit(await kutu(), { isaret: false, kapali: true, yazi: "KDV payı okunamadı." }, "okunamayan pay: işaret kalkar");
    const onay = await onaya();
    ok(onay.includes("İşaretlediğiniz KDV payı yazılmayacak: KDV payı okunamadı."), `onay nedeni yazar: ${onay.slice(0, 260)}`);
    await shot("18d-onay-nedeni");
    await page.click(`${UST} [data-answer="no"]`);
    await page.unroute(oku);
    await o.kapat();
  });

  await adim("Mutabakat Testi", async () => {
    const sonuc = await must("mutabakat", api.get(`${W}/ledger/integrity`));
    esit([sonuc.ok, sonuc.checks.length > 10], [true, true], "yeşil");
  });
} catch (error) {
  ok(false, `beklenmeyen hata: ${error.stack || error.message}`);
} finally {
  await o.bitir();
}
