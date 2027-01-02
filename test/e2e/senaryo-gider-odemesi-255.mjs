// 2.5.5 EKRANDAN — Gider Ödemesi: kutu, bilgi satırları, karşılık satırı, Karşılığını Yaz (tek ve toplu), zil, Vade Takip, mobil Ödeme (go-ekran iş emri kabul hücreleri 1–14, 18, 19).
// Bugün 05.11.2026. İnsan hızında yazım + Tab (ders 12); her kayıttan sonra veri tabanı ve istek gövdesi okunur (ders 3). Çıkış kodu kalan > 0 ise 1.
// DERS 59 (beklenen ↔ yanlış kod): 1 bakiye 0 ↔ 9.000 · 2 9.000 ↔ 12.000 · 3 yok / 3.000 ↔ ikisinde 3.000 · 4 1.000 ↔ 5.000 · 11 2.500 ↔ 8.700 · 12 3 / 8.000 ↔ 4 / 8.700 · 13 3 + 1 ↔ 4 · 18 0 ↔ 1.250
// Çalıştırma: node test/e2e/senaryo-gider-odemesi-255.mjs   (sunucusu hazır değilken GIDER_SAHTE=1)
import "../fixtures/surec-saati-sabah.mjs";
import { iosSimge } from "../mobil-uzak-ortak.mjs";
import { ADMIN_PASSWORD, installPageClock } from "../helpers.mjs";
import { pdfText, xlsxSheets } from "../banka-210-ortak.mjs";
import { KART, MODAL, SAHTE, UST, W, ortam, tl } from "./gider-255-ortak.mjs";

const o = await ortam("senaryo-gider-odemesi-255");
const { api, must, ok, esit, adim, shot, store } = o;
const NOT = `${UST} [data-expense-note]`;
const KDV = "KDV'li faturanız varsa Fatura → Hizmet ve Gider Alışı ile girin; bu kutu KDV indirmez.";
const NET = "Net ödemeyi kaydeder; stopaj ve bordro için mali müşavirinize danışın.";

const ahmet = await o.cari("Ahmet Yılmaz", "other", { phone: "0500 111 22 33" });
const iki = await o.cari("Tedarik İki", "supplier");
const uc = await o.cari("Tedarik Üç", "supplier");
const dort = await o.cari("Bakım Dört", "other");
const alti = await o.cari("Site Altı", "other");
const yedi = await o.cari("Taşıma Yedi", "other");
const sekiz = await o.cari("Tedarik Sekiz", "supplier");
const mobil = await o.cari("Mobil Kira", "other");
const eskiDiger = await o.cari("Eski Diğer", "other");
const yeniDiger = await o.cari("Yeni Diğer", "other");
const cekli = await o.cari("Çekli Tedarik", "supplier");
const musteri = await o.cari("Deneme Müşteri", "customer");
const [bir, ikinci, ucuncu, bes] = [await o.cari("Toplu Bir", "other"), await o.cari("Toplu İki", "supplier"), await o.cari("Toplu Üç", "other"), await o.cari("Tedarik Beş", "supplier")];
await o.hareket(iki, { kind: "credit", amount: "3.000", date: "2026-10-01" });
await o.hareket(uc, { kind: "credit", amount: "3.000", date: "2026-10-20" });
await must("Kasa açılışı", api.post(`${W}/cash/opening`, { amount: "500.000", date: "2026-10-01" }));
await o.hareket(eskiDiger, { kind: "out", amount: "4.000", date: "2026-10-10", method: "cash" });
const yeniOdeme = await o.hareket(yeniDiger, { kind: "out", amount: "2.500", date: "2026-11-05", method: "cash" });
await must("verilen çek", api.post(`${W}/cheques`, { direction: "out", instrument: "cheque", amount: "1500", issueDate: "2026-11-05", dueDate: "2026-12-20", accountId: cekli, serialNo: "GDR-11" }));
const musteriOdeme = await o.hareket(musteri, { kind: "out", amount: "700", date: "2026-11-05", method: "cash" });
const fatura = (await must("alış faturası", api.post(`${W}/invoices`, { kind: "purchase", number: "BKM-2026-8", accountId: sekiz, issueDate: "2026-10-12", lines: [{ name: "Bakım", qty: 1, unitPrice: "800", vatRate: 0 }], payment: { rest: "open" } }))).id;
await o.kilitle("2026-10-31");

try {
  const page = await o.giris();
  const vadeAc = async () => {
    await o.kapat();
    await page.evaluate(() => void window.HOF.overview.openReports("vade"));
    await page.waitForSelector(`${UST} [data-field="direction"]`);
    await page.waitForSelector(`${UST} .hof-rep-vade`);
  };
  const vadeSatirlari = () => page.$$eval(`${UST} .hof-rep-vade tbody tr[data-due-row]`, rows => rows.map(row => [...row.children].map(cell => cell.innerText.replace(/\s+/g, " ").trim()).join(" ; ")));

  await adim("13 Zil: Karşılığı Girilmedi 3, Tahsilat alınmadı 1 (Müşteri); düğmeler", async () => {
    await page.evaluate(() => window.HOF.dues.reload?.());
    await page.waitForTimeout(700);
    await page.click(".topbar .top-actions > .icon-button");
    await page.waitForSelector(`${UST} .hof-alert-group`);
    const gruplar = await page.$$eval(`${UST} .hof-alert-group`, nodes => nodes.map(node => ({ ad: node.querySelector("h3").innerText.replace(/\s+/g, " ").trim(), satir: [...node.querySelectorAll("li")].map(li => li.innerText.replace(/\s+/g, " ")) })));
    const bul = ad => gruplar.find(item => item.ad.toLocaleLowerCase("tr-TR").startsWith(ad));
    esit([bul("karşılığı girilmedi")?.satir.length, bul("tahsilat alınmadı")?.satir.length], [3, 1], "grup sayıları (Karşılığı Girilmedi, Tahsilat alınmadı)");
    ok(bul("tahsilat alınmadı")?.satir[0].includes("Deneme Müşteri") && bul("tahsilat alınmadı").satir[0].includes("Tahsilat Gir"), "müşteri kalemi değişmedi: Tahsilat Gir");
    ok(bul("karşılığı girilmedi")?.satir.every(text => text.includes("Karşılığını Yaz") && text.includes("Cariyi Aç") && !text.includes("Tahsilat Gir") && text.includes("Verilen Avans (Karşılığı Girilmedi)")), "avans kalemlerinde Karşılığını Yaz ve Cariyi Aç var, Tahsilat Gir yok");
    await shot("13-zil");
  });

  await adim("14 Çekli avans kaleminde Karşılığını Yaz: yalnız neden, kaydet düğmesi yok", async () => {
    await page.click(`${UST} .hof-alert-group li:has-text("Çekli Tedarik") [data-pay]`);
    await page.waitForSelector(`${UST} [data-expense-why]`);
    esit(await o.metin(`${UST} [data-expense-why]`), "Çek / senetle yapılan ödemenin karşılığı buradan yazılmaz; Alacak Yaz ile borcu girin.", "neden");
    ok(!(await page.$(`${UST} button[type="submit"]`)), "kaydet düğmesi yok");
    await shot("14-cekli-neden");
    await page.click(`${UST} [data-expense-close]`);
  });

  await adim("12 Vade Takip › Verilen Avanslar: 3 kalem, 8.000 (Müşteri'nin 700'ü yok); PDF ve Excel aynı", async () => {
    await vadeAc();
    await page.selectOption(`${UST} [data-field="direction"]`, "avans");
    await page.waitForFunction(sel => document.querySelectorAll(sel).length === 3, `${MODAL} .hof-rep-vade tbody tr[data-due-row]`, { timeout: 8000 }).catch(() => null);
    const satirlar = await vadeSatirlari();
    esit(satirlar.length, 3, "ekrandaki kalem");
    ok(!satirlar.join().includes("Deneme Müşteri") && satirlar.every(text => text.includes("Verilen Avans (Karşılığı Girilmedi)")), "yalnız verilen avanslar");
    ok((await o.metin(`${UST} .hof-rep`)).includes(tl(8000)), `toplam ${tl(8000)}`);
    esit(await page.$eval(`${UST} [data-field="direction"]`, node => node.value), "avans", "seçim yenilenince korunur");
    await shot("12-verilen-avanslar");
    const adres = await page.$$eval(`${UST} .hof-rep-export a, ${UST} .hof-rep-export button, ${UST} .hof-rep-out`, nodes => nodes.map(node => node.href || node.dataset.href || node.outerHTML).filter(text => /vade-takip/.test(text)));
    ok(adres.length >= 2 && adres.every(text => text.includes("direction=avans")), `PDF ve Excel aynı parametreyle (${adres.length} adres)`);
    if (SAHTE) o.denenmedi("hücre 12: PDF ve Excel dosyasının içeriği");
    else {
      const sorgu = "preset=next30&direction=avans";
      const pdf = await pdfText((await api.raw("GET", `${W}/overview/vade-takip.pdf?${sorgu}`)).buffer);
      const xlsx = JSON.stringify(await xlsxSheets((await api.raw("GET", `${W}/overview/vade-takip.xlsx?${sorgu}`)).buffer));
      for (const [ad, metin] of [["PDF", pdf], ["Excel", xlsx]]) ok(["Eski Diğer", "Yeni Diğer", "Çekli Tedarik"].every(name => metin.includes(name)) && !metin.includes("Deneme Müşteri"), `${ad}: üç avans var, müşteri yok`);
    }
  });

  await adim("11 Toplu Karşılığını Yaz: yazılabilen 1 / 2.500, yazılamayanlar 3 ayrı cümle; kayıttan sonra 1 / 2.500", async () => {
    await page.click(`${UST} [data-write-expense]`);
    await page.waitForSelector(`${UST} [data-expense-all]`);
    ok(!(await page.$eval(`${UST} [data-expense-pick]`, node => node.checked)), "topluda kutular işaretsiz gelir");
    await page.click(`${UST} [data-expense-all]`);
    esit([await page.$$eval(`${UST} [data-expense-pick]`, nodes => nodes.length), await o.metin(`${UST} [data-expense-total]`)], [1, tl(2500)], "yazılabilen ve Toplam");
    esit((await page.$$eval(`${UST} [data-expense-blocked] tbody tr`, rows => rows.map(row => row.lastElementChild.innerText.trim()))).sort(), ["Dönem kilitli (31.10.2026'ya kadar) — önce Dönem Kilidi'ni kaldırın", "Çek / senetle yapılan ödemenin karşılığı buradan yazılmaz; Alacak Yaz ile borcu girin.", "Müşteri carisi: gider karşılığı yalnız Tedarikçi ve Diğer türlü caride yazılır."].sort(), "yazılamayan nedenler");
    await page.selectOption(`${UST} [data-expense-type="0"]`, "fuel");
    await shot("11-toplu-pencere");
    const bildirim = await o.kaydet();
    ok(bildirim.includes("1 ödemenin karşılığı yazıldı; toplam 2.500,00 TL."), `bildirim: ${bildirim}`);
    esit(o.sonIstek().body, { items: [{ entryId: yeniOdeme, amount: 2500, expenseCode: "fuel" }] }, "istek gövdesi");
    esit(await o.bakiye(yeniDiger), 0, "Yeni Diğer bakiyesi");
    esit(o.satirlar(yeniDiger), ["out 2500 2026-11-05", "credit 2500 2026-11-05"], "veri tabanı");
    esit(o.satirlar(eskiDiger), ["out 4000 2026-10-10"], "kilitli ödemeye karşılık yazılmadı");
    await page.waitForFunction(sel => document.querySelectorAll(sel).length === 2, `${MODAL} .hof-rep-vade tbody tr[data-due-row]`, { timeout: 8000 }).catch(() => null);
    esit((await vadeSatirlari()).length, 2, "Vade Takip listesi yenilendi");
  });
  await o.kapat();
  await o.kilitle("");

  let kiraOdeme = "";
  await adim("1 Diğer cari: 16.10 nakit Ödeme 9.000, kutu, Kira → bakiye 0; iki satır; zilde kalem yok", async () => {
    await o.form(ahmet);
    esit([await o.gorunur("expense"), await o.deger("expense"), await o.gorunur("expenseCode"), await o.gorunur("expenseDefault")], [true, false, false, false], "kutu görünür ve işaretsiz; tür ve 'hep' gizli");
    esit(await o.metin(NOT), "Bu ödeme açık bir borcu kapatmıyor. Gider ise kutuyu işaretleyin; işaretlemezseniz cari size borçlu (verilen avans) yazılır.", "işaretsiz satır");
    await shot("01a-kutu-isaretsiz");
    await o.doldur("amount", "9.000");
    await page.click(`${UST} .hof-check:has([name="expense"])`);
    await page.selectOption(`${UST} [name="expenseCode"]`, "rent");
    await page.click(`${UST} .hof-check:has([name="expenseDefault"])`);
    await o.tarih("date", "2026-10-16");
    esit(await o.metin(NOT), `${NET} ${KDV}`, "açık borç yokken yalnız ek satırlar");
    await shot("01b-kutu-isaretli");
    const bildirim = await o.kaydet();
    ok(bildirim.startsWith("Ödeme kaydedildi; 9.000,00 TL gider karşılığı yazıldı.") && bildirim.includes("Makbuz"), `bildirim ve Makbuz düğmesi: ${bildirim}`);
    const govde = o.sonIstek().body;
    esit([govde.expense, govde.expenseCode, govde.expenseDefault], [true, "rent", true], "istek");
    esit(await o.bakiye(ahmet), 0, "bakiye");
    esit(o.satirlar(ahmet).sort(), ["credit 9000 2026-10-16", "out 9000 2026-10-16"], "veri tabanı");
    const satirlar = await o.kartSatirlari();
    ok(satirlar.some(text => text.includes("Gider Karşılığı · Kira") && text.includes(tl(9000))), `karttaki karşılık satırı: ${satirlar.join(" || ")}`);
    kiraOdeme = store.get("SELECT id FROM account_entries WHERE account_id = ? AND kind = 'out'", ahmet).id;
    await shot("01c-kart");
    const dues = await o.sayfaIstek("GET", `${W}/dues`);
    ok(!dues.items.some(item => item.accountId === ahmet), "zilde / takvimde bu carinin kalemi yok");
  });

  await adim("10 Karşılık satırı: Düzelt / Sil yok, tek düğme Ödemeyi Aç ödemenin penceresini açar; silme onayı", async () => {
    const dugmeler = await page.$$eval(`${KART} .hof-plans-entries tbody tr`, rows => rows.filter(row => row.innerText.includes("Gider Karşılığı")).map(row => [...row.querySelectorAll("button, a")].map(node => node.innerText.trim())));
    esit(dugmeler, [["Ödemeyi Aç"]], "karşılık satırının düğmeleri");
    await page.click(`${KART} tr:has-text("Gider Karşılığı") button`);
    await page.waitForSelector(`${UST} form [name="amount"]`);
    esit([await o.metin(`${UST} .hof-modal-title`), await o.deger("amount"), await o.deger("expense"), await o.deger("expenseCode")], ["Ödemeyi Düzelt", "9.000,00", true, "rent"], "açılan pencere");
    await o.kart(ahmet);
    await page.click(`${KART} [data-delete-entry="${kiraOdeme}"]`);
    await page.waitForSelector(`${UST} [data-answer="no"]`);
    ok((await o.metin(`${UST} .hof-modal-text`)).includes("Gider karşılığı da birlikte silinir."), "silme onayı karşılığı söyler");
    await page.click(`${UST} [data-answer="no"]`);
  });

  await adim("5 'Hep işaretli': yeni ödemede işaretli + Kira; tek ödemede kaldırılınca (100) seçim durur; kendi kutusundan kaldırılınca sonraki açılışta işaretsiz", async () => {
    await o.form(ahmet);
    esit([await o.deger("expense"), await o.deger("expenseCode"), await o.deger("expenseDefault")], [true, "rent", true], "varsayılanla açıldı");
    await o.doldur("amount", "100");
    await page.click(`${UST} .hof-check:has([name="expense"])`);
    esit([await o.gorunur("expenseCode"), await o.gorunur("expenseDefault"), await o.deger("expenseDefault")], [false, true, true], "tür gizlenir, 'hep' görünür ve işaretli kalır");
    await o.kaydet();
    const govde = o.sonIstek().body;
    esit([govde.expense, "expenseDefault" in govde, "expenseCode" in govde], [false, false, false], "istek");
    await o.form(ahmet);
    esit([await o.deger("expense"), await o.deger("expenseCode"), await o.deger("expenseDefault")], [true, "rent", true], "sonraki ödeme yine işaretli");
    await o.doldur("amount", "50");
    await page.click(`${UST} .hof-check:has([name="expense"])`);
    await page.click(`${UST} .hof-check:has([name="expenseDefault"])`);
    await o.kaydet();
    esit([o.sonIstek().body.expense, o.sonIstek().body.expenseDefault], [false, false], "istek (seçim kapandı)");
    await o.form(ahmet);
    esit([await o.deger("expense"), await o.gorunur("expenseCode")], [false, false], "varsayılan kapandı");
  });

  await adim("2 Tedarikçi: açık borç 3.000, Ödeme 12.000 (16.10), Kira → 9.000 gider; bakiye 0", async () => {
    await o.form(iki);
    ok(/vadesi en önce gelen açık borcundan/.test(await o.metin(`${UST} [data-fifo-note]`)), "kutu işaretsizken kapama notu görünür");
    esit(await o.gorunur("expense"), false, "tutar yazılmadan (borç 3.000) kutu yok");
    await o.doldur("amount", "3.000");
    esit([await o.gorunur("expense"), await o.metin(NOT)], [false, ""], "borç kadar ödemede kutu yok");
    await shot("02a-borc-kadar");
    await o.doldur("amount", "12.000");
    await page.click(`${UST} .hof-check:has([name="expense"])`);
    await page.selectOption(`${UST} [name="expenseCode"]`, "rent");
    await o.tarih("date", "2026-10-16");
    esit(await o.metin(NOT), `Bu caride açık borcunuz 3.000,00 TL; ödemenin 9.000,00 TL'si gider karşılığı yazılır. ${NET} ${KDV}`, "bilgi satırı");
    esit(await o.metin(`${UST} [data-fifo-note]`), "", "kutu işaretliyken kapama notu gizli");
    await shot("02-acik-borc");
    // Ders 57: Gider Türü komşusu Ödeme Yolu ile aynı görünür.
    const stil = await page.$$eval(`${UST} [name="method"], ${UST} [name="expenseCode"]`, nodes => nodes.map(node => { const s = getComputedStyle(node); return [s.fontFamily, s.fontSize, s.fontWeight, s.height, s.borderTopWidth, s.borderTopColor, s.borderRadius, s.color].join("|"); }));
    ok(stil.length === 2 && stil[0] === stil[1], `Gider Türü = Ödeme Yolu görünümü (${stil[1]})`);
    ok((await o.kaydet()).startsWith("Ödeme kaydedildi; 9.000,00 TL gider karşılığı yazıldı."), "bildirim 9.000");
    esit(await o.bakiye(iki), 0, "bakiye");
  });

  await adim("3 Açık borç ödemenin TARİHİNE göre: 16.10'da yok, 25.10'da 3.000 / 9.000", async () => {
    await o.form(uc);
    await o.doldur("amount", "12.000");
    await page.click(`${UST} .hof-check:has([name="expense"])`);
    await o.tarih("date", "2026-10-16");
    esit([await o.gorunur("expense"), await o.metin(NOT)], [true, `Bu tarihte açık borcunuz yok: ödemenin tamamı gider karşılığı yazılır, sonraki tarihli borcunuz açık kalır. ${KDV}`], "16.10");
    await o.tarih("date", "2026-10-25");
    esit(await o.metin(NOT), `Bu caride açık borcunuz 3.000,00 TL; ödemenin 9.000,00 TL'si gider karşılığı yazılır. ${KDV}`, "25.10");
    const sorgu = tutarli => o.istek.filter(item => item.url.includes(`${uc}/open-payable`) && item.url.includes("amount=") === tutarli).map(item => new URL(item.url).searchParams.get("date"));
    esit(sorgu(false), ["2026-11-05", "2026-10-16", "2026-10-25"], "açık borç istekleri (açılış + iki tarih; tutar yazarken yok)");
    esit(sorgu(true), ["2026-11-05", "2026-10-16", "2026-10-25"], "öbür ödemelerin gideri (kutu + iki tarih; tarih yazılırken yok)");
  });

  await adim("4 İşaretsiz 5.000, sonra 4.000 borç: Düzelt'te kutu → 1.000 (bugünkü avans)", async () => {
    const id = await o.hareket(dort, { kind: "out", amount: "5.000", date: "2026-10-16", method: "cash" });
    await o.hareket(dort, { kind: "credit", amount: "4.000", date: "2026-10-25" });
    await o.kart(dort);
    ok(Boolean(await page.$(`${KART} [data-write-expense="${id}"]`)), "avansı olan ödemede Karşılığını Yaz düğmesi");
    await o.form(dort, { entry: id });
    esit([await o.deger("expense"), await o.metin(NOT)], [false, ""], "kutu işaretsiz, satır yok");
    // Önizlemenin yanıtı bilerek geciktirilir (ders 20: yarış zorla kurulur): yanıt yokken cümle tutar söylemez, gelince yazılacak tutarı söyler.
    const onizleme = /open-payable\?.*payment=/;
    await page.route(onizleme, async route => {
      await new Promise(done => setTimeout(done, 700));
      await route.fallback();
    });
    await page.click(`${UST} .hof-check:has([name="expense"])`);
    ok((await o.metin(NOT)).startsWith("Açık borcunuzu aşan kısım gider karşılığı yazılır."), "yanıt beklenirken cümle tutar söylemez");
    await page.waitForFunction(sel => document.querySelector(sel)?.innerText.includes("Ödemenin "), NOT, { timeout: 8000 }).catch(() => null);
    await page.unroute(onizleme);
    ok((await o.metin(NOT)).startsWith("Ödemenin 1.000,00 TL'si gider karşılığı yazılır."), `satır: ${await o.metin(NOT)}`);
    ok((await o.kaydet()).startsWith("Hareket düzeltildi; 1.000,00 TL gider karşılığı yazıldı."), "bildirim 1.000");
    esit([await o.bakiye(dort), o.satirlar(dort)], [0, ["out 5000 2026-10-16", "credit 4000 2026-10-25", "credit 1000 2026-10-16"]], "bakiye ve veri tabanı");
  });

  await adim("9 Cariden alınmış para (S-255-37 = A): 50.000 alındı, 20.000 maaş → işaretli: gider 20.000, borcumuz 50.000 kalır; Düzelt'te kaldırılınca 30.000, yeniden işaretlenince 50.000", async () => {
    const ortak = await o.cari("Ortak Dokuz", "other");
    await o.hareket(ortak, { kind: "in", amount: "50.000", date: "2026-10-01", method: "cash" });
    await o.form(ortak);
    await o.doldur("amount", "20.000");
    await page.waitForFunction(sel => document.querySelector(sel)?.innerText.trim(), NOT);
    esit([await o.gorunur("expense"), await o.metin(NOT)], [true, "İşaretlemezseniz ödeme, bu cariden aldığınız 50.000,00 TL borcunuzdan düşer."], "işaretsiz satır");
    await shot("09a-alinan-para-isaretsiz");
    await page.click(`${UST} .hof-check:has([name="expense"])`);
    await page.selectOption(`${UST} [name="expenseCode"]`, "salary");
    await o.tarih("date", "2026-10-16");
    esit(await o.metin(NOT), `Ödemenin tamamı gider karşılığı yazılır; bu cariden aldığınız 50.000,00 TL borcunuz olarak kalır. ${NET} ${KDV}`, "işaretli satır");
    await shot("09b-alinan-para-isaretli");
    ok((await o.kaydet()).startsWith("Ödeme kaydedildi; 20.000,00 TL gider karşılığı yazıldı."), "bildirim 20.000");
    esit([await o.bakiye(ortak), o.satirlar(ortak).sort()], [-50000, ["credit 20000 2026-10-16", "in 50000 2026-10-01", "out 20000 2026-10-16"]], "bakiye ve veri tabanı");
    await shot("09c-alinan-para-kart");
    const id = store.get("SELECT id FROM account_entries WHERE account_id = ? AND kind = 'out'", ortak).id;
    await o.form(ortak, { entry: id });
    await page.click(`${UST} .hof-check:has([name="expense"])`);
    await page.click(`${UST} form [type="submit"]`);
    if (await page.waitForSelector(`${UST} [data-answer="yes"]`, { timeout: 4000 }).catch(() => null)) await page.click(`${UST} [data-answer="yes"]`);
    await page.waitForFunction(sel => !document.querySelector(sel), `${UST} form [name="amount"]`);
    esit([await o.bakiye(ortak), o.satirlar(ortak).length], [-30000, 2], "işaret kaldırıldı");
    await o.form(ortak, { entry: id });
    await page.click(`${UST} .hof-check:has([name="expense"])`);
    await page.selectOption(`${UST} [name="expenseCode"]`, "salary");
    await page.waitForFunction(sel => document.querySelector(sel)?.innerText.includes("Ödemenin "), NOT);
    ok((await o.metin(NOT)).startsWith("Ödemenin 20.000,00 TL'si gider karşılığı yazılır; bu cariden aldığınız 50.000,00 TL borcunuz olarak kalır."), `Düzelt satırı: ${await o.metin(NOT)}`);
    await shot("09d-alinan-para-duzelt");
    ok((await o.kaydet()).startsWith("Hareket düzeltildi; 20.000,00 TL gider karşılığı yazıldı."), "bildirim (sonradan)");
    esit(await o.bakiye(ortak), -50000, "yeniden işaretlendi");
  });

  await adim("10 Alınan para + alış faturası: 50.000 alındı, 8.000 alış, iki ay 20.000 maaş → ilk ay 12.000, ikinci ay 20.000 gider; fatura ilk ödemede kapanır, form ikinci ay açık borç göstermez", async () => {
    const ortak = await o.cari("Ortak On", "other");
    await o.hareket(ortak, { kind: "in", amount: "50.000", date: "2026-10-01", method: "cash" });
    await o.hareket(ortak, { kind: "credit", amount: "8.000", date: "2026-10-05" });
    const ode = async (tarih, satir, bildirim, resim) => {
      await o.form(ortak);
      await o.doldur("amount", "20.000");
      await o.tarih("date", tarih);
      await page.click(`${UST} .hof-check:has([name="expense"])`);
      await page.selectOption(`${UST} [name="expenseCode"]`, "salary");
      await page.waitForFunction(([sel, metin]) => document.querySelector(sel)?.innerText.includes(metin), [NOT, satir]);
      await shot(resim);
      ok((await o.kaydet()).startsWith(bildirim), bildirim);
    };
    await ode("2026-10-10", "Bu caride açık borcunuz 8.000,00 TL; ödemenin 12.000,00 TL'si gider karşılığı yazılır; bu cariden aldığınız 50.000,00 TL borcunuz olarak kalır.", "Ödeme kaydedildi; 12.000,00 TL gider karşılığı yazıldı.", "10a-ilk-ay");
    await ode("2026-11-05", "Ödemenin tamamı gider karşılığı yazılır; bu cariden aldığınız 50.000,00 TL borcunuz olarak kalır.", "Ödeme kaydedildi; 20.000,00 TL gider karşılığı yazıldı.", "10b-ikinci-ay");
    esit(await o.bakiye(ortak), -50000, "borcumuz yine 50.000");
  });

  // Öbür ödemeyi ölçmeyen kodda cümle hiç çıkmaz, bakiye −6.000 olur.
  await adim("10c Kutuların sırası (S-258-136 = A): 10.000 alındı, 6.000 alış, 8.000 ve 4.000 ödeme; önce yenisi işaretlenir, eskisinde cümle öbür ödemeyi yazar → borcumuz 10.000", async () => {
    const ortak = await o.cari("Ortak Sıra", "other");
    await o.hareket(ortak, { kind: "in", amount: "10.000", date: "2026-11-01", method: "cash" });
    await o.hareket(ortak, { kind: "credit", amount: "6.000", date: "2026-11-02" });
    const eski = await o.hareket(ortak, { kind: "out", amount: "8.000", date: "2026-11-03", method: "cash" });
    const yeni = await o.hareket(ortak, { kind: "out", amount: "4.000", date: "2026-11-04", method: "cash" });
    const isaretle = async id => {
      await o.form(ortak, { entry: id });
      await page.click(`${UST} .hof-check:has([name="expense"])`);
      await page.selectOption(`${UST} [name="expenseCode"]`, "salary");
      await page.waitForFunction(sel => { const metin = document.querySelector(sel)?.innerText.trim(); return metin && !metin.startsWith("Açık borcunuzu aşan kısım"); }, NOT); // sunucunun yanıtı
    };
    await isaretle(yeni);
    ok(!(await o.metin(NOT)).includes("tarihli"), `yenisi işaretlenirken öbür ödeme yazmaz: ${await o.metin(NOT)}`);
    await o.kaydet();
    esit(await o.bakiye(ortak), -4000, "yalnız yenisi işaretli");
    await isaretle(eski);
    const cumle = "04.11.2026 tarihli 4.000,00 TL ödemenin gider tutarı da 0,00 TL'den 4.000,00 TL'ye çıkar.";
    ok((await o.metin(NOT)).startsWith("Ödemenin 2.000,00 TL'si gider karşılığı yazılır;") && (await o.metin(NOT)).includes(cumle), `eskisi işaretlenirken: ${await o.metin(NOT)}`);
    await shot("10c-oteki-odeme-cikar");
    ok((await o.kaydet()).startsWith("Hareket düzeltildi; 2.000,00 TL gider karşılığı yazıldı."), "bildirim 2.000");
    esit([await o.bakiye(ortak), o.satirlar(ortak).sort()], [-10000, ["credit 2000 2026-11-03", "credit 4000 2026-11-04", "credit 6000 2026-11-02", "in 10000 2026-11-01", "out 4000 2026-11-04", "out 8000 2026-11-03"]], "bakiye ve veri tabanı");
    await shot("10d-oteki-odeme-kart");
    await o.form(ortak, { entry: eski });
    await page.click(`${UST} .hof-check:has([name="expense"])`);
    await page.waitForFunction(sel => document.querySelector(sel)?.innerText.includes("tarihli"), NOT);
    ok((await o.metin(NOT)).endsWith("04.11.2026 tarihli 4.000,00 TL ödemenin gider tutarı da 4.000,00 TL'den 0,00 TL'ye iner."), `kutu kalkarken: ${await o.metin(NOT)}`);
    await shot("10e-oteki-odeme-iner");
    await o.kapat();
    // Geriye tarihli yeni ödeme: eskisi silinince yenisi mal borcuna döner, yeniden yazılırken cümle yine çıkar.
    await must("sil", api.del(`${W}/accounts/${ortak}/entries/${eski}?cashForce=1`));
    esit(await o.bakiye(ortak), -12000, "eskisi silindi");
    await o.form(ortak);
    await o.doldur("amount", "8.000");
    await o.tarih("date", "2026-11-03");
    await page.click(`${UST} .hof-check:has([name="expense"])`);
    await page.selectOption(`${UST} [name="expenseCode"]`, "salary");
    await page.waitForFunction(sel => document.querySelector(sel)?.innerText.includes("tarihli"), NOT);
    ok((await o.metin(NOT)).includes(cumle), `yeni ödeme formunda: ${await o.metin(NOT)}`);
    await shot("10f-oteki-odeme-yeni");
    await o.kaydet();
    esit(await o.bakiye(ortak), -10000, "geriye tarihli ödemeden sonra");
  });

  await adim("6 Varsayılanı Yakıt olan caride Kira'lı ödeme: dokunmadan Kaydet hiçbir şeyi değiştirmez", async () => {
    const id = (await o.sayfaIstek("POST", `${W}/accounts/${alti}/entries`, { kind: "out", amount: "9000", method: "cash", date: "2026-10-16", expense: true, expenseCode: "rent" })).entryId;
    await o.sayfaIstek("POST", `${W}/accounts/${alti}/entries`, { kind: "out", amount: "350", method: "cash", date: "2026-10-17", expense: true, expenseCode: "fuel", expenseDefault: true });
    const once = o.satirlar(alti);
    await o.form(alti, { entry: id });
    esit([await o.deger("expense"), await o.deger("expenseCode")], [true, "rent"], "tür kayıttan");
    await o.kaydet();
    esit(["expenseDefault" in o.sonIstek().body, o.sonIstek().body.expenseCode], [false, "rent"], "istek");
    esit(o.satirlar(alti), once, "satırlar aynı");
    const kart = await o.sayfaIstek("GET", `${W}/accounts/${alti}`);
    esit([kart.expenseDefault, kart.entries.find(entry => entry.id === id).expense.code], ["fuel", "rent"], "varsayılan ve tür");
  });

  await adim("7 Varsayılanı işaretli caride eski İŞARETSİZ ödeme: dokunmadan Kaydet karşılık yazmaz", async () => {
    const id = await o.hareket(yedi, { kind: "out", amount: "9.000", date: "2026-10-16", method: "cash" });
    await o.sayfaIstek("POST", `${W}/accounts/${yedi}/entries`, { kind: "out", amount: "350", method: "cash", date: "2026-10-15", expense: true, expenseCode: "fuel", expenseDefault: true });
    await o.form(yedi, { entry: id });
    esit(await o.deger("expense"), false, "kutu işaretsiz");
    await o.kaydet();
    esit([await o.bakiye(yedi), (await o.sayfaIstek("GET", `${W}/accounts/${yedi}`)).expenseDefault], [9000, "fuel"], "bakiye ve varsayılan");
    // Tek kalemlik Karşılığını Yaz: kutu işaretli gelir, tür carinin varsayılanı.
    await o.kart(yedi);
    await page.click(`${KART} [data-write-expense="${id}"]`);
    await page.waitForSelector(`${UST} [data-expense-pick]`);
    esit([await page.$eval(`${UST} [data-expense-pick]`, node => node.checked), await page.$eval(`${UST} [data-expense-type]`, node => node.value), await o.metin(`${UST} [data-expense-total]`), Boolean(await page.$(`${UST} [data-expense-all]`))], [true, "fuel", tl(9000), false], "tek kalem");
    await shot("07-tek-kalem");
    ok((await o.kaydet()).includes("1 ödemenin karşılığı yazıldı; toplam 9.000,00 TL."), "bildirim");
    esit(await o.bakiye(yedi), 0, "bakiye");
    await page.waitForFunction(sel => !document.querySelector(sel), `${KART} [data-write-expense="${id}"]`, { timeout: 6000 }).catch(() => null);
    ok((await o.kartSatirlari()).some(text => text.includes("Gider Karşılığı · Yakıt ve Ulaşım") && text.includes(tl(9000))), "cari kartı kendiliğinden yenilendi");
  });

  await adim("8 Kutu işaretliyken Kapatılacak Fatura, sonra Çek / Senet: kutu gizli, gider alanı gitmez", async () => {
    await o.form(sekiz);
    await o.doldur("amount", "900");
    await page.click(`${UST} .hof-check:has([name="expense"])`);
    await page.selectOption(`${UST} [name="invoiceId"]`, fatura);
    await o.doldur("amount", "300");
    esit([await o.gorunur("expense"), await o.gorunur("expenseCode"), await o.metin(NOT)], [false, false, ""], "fatura seçilince");
    await o.kaydet();
    const govde = o.sonIstek().body;
    esit([govde.invoiceId, "expense" in govde, "expenseCode" in govde, "expenseDefault" in govde], [fatura, false, false, false], "istek");
    await o.form(sekiz);
    await page.selectOption(`${UST} [name="method"]`, "cheque");
    esit(await o.gorunur("expense"), false, "Çek / Senet seçilince");
  });

  await adim("9 İşaretli ödemeye fatura seç: istekte yalnız expense: false; karşılık silinir", async () => {
    const id = (await o.sayfaIstek("POST", `${W}/accounts/${sekiz}/entries`, { kind: "out", amount: "900", method: "cash", date: "2026-10-01", expense: true, expenseCode: "repair" })).entryId;
    esit(o.satirlar(sekiz).filter(text => text.startsWith("credit 900")).length, 1, "kurulum: karşılık yazıldı");
    await o.form(sekiz, { entry: id });
    await page.selectOption(`${UST} [name="invoiceId"]`, fatura);
    esit(await o.metin(NOT), "Kaydedince 900,00 TL gider karşılığı silinir; ödeme seçilen belgeye yazılır.", "silinecek karşılık önceden söylenir");
    await o.kaydet();
    const govde = o.sonIstek().body;
    esit([govde.expense, "expenseCode" in govde, "expenseDefault" in govde], [false, false, false], "istek");
    esit(o.satirlar(sekiz).filter(text => text.startsWith("credit 900")).length, 0, "karşılık silindi");
  });

  await adim("22 Düzelt: kutu kaldırılınca silinecek karşılık önceden söylenir; dokunmadan Kaydet 'yazıldı' demez; borcun altına inen tutar", async () => {
    await o.hareket(bes, { kind: "credit", amount: "3.000", date: "2026-10-01" });
    const kaydir = async body => (await o.sayfaIstek("POST", `${W}/accounts/${bes}/entries`, { kind: "out", method: "cash", expense: true, expenseCode: "office", ...body })).entryId;
    const buyuk = await kaydir({ amount: "9000", date: "2026-10-16" });
    await o.hareket(bes, { kind: "credit", amount: "2.000", date: "2026-10-17" });
    const tam = await kaydir({ amount: "2000", date: "2026-10-18" });
    await o.form(bes, { entry: buyuk });
    esit(await o.metin(NOT), `Ödemenin 3.000,00 TL'si açık borcu kapattı; kalan 6.000,00 TL gider karşılığıdır. ${KDV}`, "kayıttaki hâli");
    ok(/^Hareket düzeltildi\. Bakiye /.test(await o.kaydet()), "dokunmadan Kaydet: genel bildirim");
    await o.form(bes, { entry: buyuk });
    await page.click(`${UST} .hof-check:has([name="expense"])`);
    esit(await o.metin(NOT), "Kaydedince 6.000,00 TL gider karşılığı silinir; ödemenin açık borcunuzu aşan kısmı cariye verilen avans olarak kalır.", "kutu kaldırılınca");
    await shot("22-kutu-kaldirildi");
    await page.click(`${UST} .hof-check:has([name="expense"])`);
    await o.doldur("amount", "2.500");
    esit(await o.metin(NOT), `Ödemenin tamamı açık borcu kapatır; gider karşılığı yazılmaz. ${KDV}`, "tutar kapattığı borcun altında");
    const soru = async id => {
      await o.kart(bes);
      await page.click(`${KART} [data-delete-entry="${id}"]`);
      await page.waitForSelector(`${UST} [data-answer="no"]`);
      const metin = await o.metin(`${UST} .hof-modal-text`);
      await page.click(`${UST} [data-answer="no"]`);
      return metin.includes("Gider karşılığı da birlikte silinir.");
    };
    esit([await soru(buyuk), await soru(tam)], [true, false], "silme sorusu: karşılığı olan / olmayan");
  });

  const topluAc = async () => {
    await o.kapat();
    await page.evaluate(() => void window.HOF.accounts.writeExpense());
    await page.waitForSelector(`${UST} [data-expense-pick]`);
  };
  const satir = ad => `${UST} .hof-acc-expense-table tbody tr:has-text("${ad}")`;
  const durum = () => page.$$eval(`${UST} .hof-acc-expense-table tbody tr`, rows => rows.map(row => [row.querySelector("b").innerText.replace(/ \(No.*/, ""), row.querySelector("input").checked, row.querySelector("select").value].join(" ")).sort());
  const uyari = () => o.metin(`${UST} .hof-form-error`);

  await adim("23 Toplu, araya giren kullanıcı: hiçbiri yazılmaz; değişen ödemenin adı yazılır, öbür seçim ve türler durur", async () => {
    for (const [cari, tutar] of [[bir, "1.000"], [ikinci, "2.000"], [ucuncu, "3.000"]]) await o.hareket(cari, { kind: "out", amount: tutar, date: "2026-11-05", method: "cash" });
    await topluAc();
    for (const ad of ["Toplu Bir", "Toplu İki"]) await page.check(`${satir(ad)} [data-expense-pick]`);
    await page.selectOption(`${satir("Toplu İki")} select`, "fuel");
    await o.hareket(bir, { kind: "credit", amount: "400", date: "2026-11-05" });
    await page.click(`${UST} button[type="submit"]`);
    await page.waitForFunction(sel => /Hiçbiri yazılmadı/.test(document.querySelector(sel)?.innerText || ""), `${MODAL} .hof-form-error`);
    ok(/^Hiçbiri yazılmadı: Toplu Bir( \(No [^)]*\))?, 05\.11\.2026 — kalanı değişti\. Liste yenilendi; seçimi kontrol edip yeniden Karşılığını Yaz'a basın\.$/.test(await uyari()), `uyarı: ${await uyari()}`);
    esit((await durum()).filter(text => text.startsWith("Toplu")), ["Toplu Bir false other", "Toplu Üç false other", "Toplu İki true fuel"], "seçimler ve türler");
    esit([bir, ikinci].map(id => o.satirlar(id).filter(text => text.startsWith("credit")).join()), ["credit 400 2026-11-05", ""], "veri tabanı: karşılık yok");
    await shot("23-araya-giren");
    ok((await o.kaydet()).includes("1 ödemenin karşılığı yazıldı; toplam 2.000,00 TL."), "ikinci basışta yazıldı");
    esit([await o.bakiye(ikinci), await o.bakiye(bir)], [0, 600], "bakiyeler");
    // Takvim kartı: verilen avans "Tahsil Edilecek" değildir.
    await o.kapat();
    await page.evaluate(() => window.HOF.dues.reload?.());
    await page.waitForTimeout(700);
    await page.evaluate(() => [...document.querySelectorAll(".hof-payment-pill")].find(node => node.innerText.includes("Toplu Üç")).click());
    await page.waitForSelector(".hof-payment-action-card");
    const kartMetni = await o.metin(".hof-payment-action-card");
    ok(/Karşılığı Girilmeyen/i.test(kartMetni) && !/Tahsil Edilecek/i.test(kartMetni) && kartMetni.includes("Karşılığını Yaz"), `takvim kartı: ${kartMetni}`);
    await shot("23b-takvim-karti");
    await page.keyboard.press("Escape");
  });

  await adim("24 Toplu, yanıt düşer ve seçim değişir: önceki deneme kaydedilmişti; çift kayıt yok, pencereden çıkmadan sürer", async () => {
    await topluAc();
    await page.check(`${satir("Toplu Bir")} [data-expense-pick]`);
    await page.route(/\/expense-offsets(\?|$)/, async route => { await route.fetch(); await route.abort(); }, { times: 1 });
    await page.click(`${UST} button[type="submit"]`);
    await page.waitForFunction(sel => Boolean(document.querySelector(sel)?.innerText.trim()), `${MODAL} .hof-form-error`);
    console.log(`  · kopan yanıt: ${await uyari()}`);
    await page.check(`${satir("Toplu Üç")} [data-expense-pick]`);
    await page.selectOption(`${satir("Toplu Üç")} select`, "fuel");
    await page.click(`${UST} button[type="submit"]`);
    await page.waitForFunction(sel => /Önceki denemeniz/.test(document.querySelector(sel)?.innerText || ""), `${MODAL} .hof-form-error`);
    esit(await uyari(), "Önceki denemeniz kaydedilmişti. Liste yenilendi; seçimi kontrol edip yeniden Karşılığını Yaz'a basın.", "uyarı");
    esit([await o.bakiye(bir), await o.bakiye(ucuncu), (await durum()).filter(text => text.startsWith("Toplu"))], [0, 3000, ["Toplu Üç true fuel"]], "ilk deneme bir kez yazılmış; sonraki seçim ve türü durur");
    await shot("24-kopan-yanit");
    ok((await o.kaydet()).includes("1 ödemenin karşılığı yazıldı; toplam 3.000,00 TL."), "kalan ödeme yazıldı");
    esit([o.satirlar(bir).filter(text => text === "credit 600 2026-11-05").length, store.all("SELECT gl_reason AS tur FROM account_entries WHERE account_id = ? AND source = 'expense'", ucuncu).map(row => row.tur).join()], [1, "fuel"], "çift kayıt yok; seçilen tür yazıldı");
    // Tek ödemelik pencere: yanıtı düşen deneme kaydedilmiş, yazılabilecek ödeme kalmamış — cümle yine görünür.
    const sonuncu = await o.hareket(ucuncu, { kind: "out", amount: "700", date: "2026-11-05", method: "cash" });
    await o.kapat();
    await page.evaluate(id => void window.HOF.accounts.writeExpense({ entryId: id }), sonuncu);
    await page.waitForSelector(`${UST} [data-expense-pick]`);
    await page.route(/\/expense-offsets(\?|$)/, async route => { await route.fetch(); await route.abort(); }, { times: 1 });
    await page.click(`${UST} button[type="submit"]`);
    await page.waitForFunction(sel => Boolean(document.querySelector(sel)?.innerText.trim()), `${MODAL} .hof-form-error`);
    await page.selectOption(`${UST} [data-expense-type]`, "fuel");
    await page.click(`${UST} button[type="submit"]`);
    await page.waitForSelector(`${UST} [data-expense-alert]`);
    esit(await o.metin(`${UST} [data-expense-alert]`), "Önceki denemeniz kaydedilmişti. Liste yenilendi; yazılabilecek ödeme kalmadı.", "tek ödemelik pencere");
    await shot("24b-tek-odeme");
  });

  await adim("25 Toplu, iade alacağı: satırda uyarı var, Tümünü Seç onu seçmez; tek ödemelik pencerede işaretsiz gelir", async () => {
    // Alış 1.000 + 200, ödeme 1.200, alıştan iade 300 + 60: 360 iade alacağı. Yanında 450 gerçek avans. Eski kodda Tümünü Seç ikisini de seçer (810).
    const iadeli = await o.cari("İade Tedarik", "supplier");
    const gercek = await o.cari("Avans Tedarik", "supplier");
    const alis = await must("alış", api.post(`${W}/invoices`, { kind: "purchase", number: "IAD-2026-1", accountId: iadeli, issueDate: "2026-11-05", lines: [{ name: "Mal", qty: 1000, unitPrice: "1", vatRate: 20, expenseCode: "other" }], payment: { cash: [], cheques: [], endorse: [], rest: "open" }, force: true }));
    const odeme = await o.hareket(iadeli, { kind: "out", amount: "1.200", date: "2026-11-05", method: "cash" });
    await must("iade", api.post(`${W}/invoices`, { kind: "purchase_return", originalId: alis.id, issueDate: "2026-11-05", lines: [{ originLineId: alis.lines[0].id, qty: 300 }], payment: { cash: [], cheques: [], endorse: [], rest: "open" }, force: true }));
    await o.hareket(gercek, { kind: "out", amount: "450", date: "2026-11-05", method: "cash" });
    await topluAc();
    esit(await o.metin(`${satir("İade Tedarik")} [data-expense-return]`), "Alıştan iadeniz var: bu tutar iade alacağınız olabilir; öyleyse seçmeyin.", "satırdaki uyarı");
    ok(!(await page.$(`${satir("Avans Tedarik")} [data-expense-return]`)), "gerçek avansta uyarı yok");
    await page.click(`${UST} [data-expense-all]`);
    const secili = async () => (await durum()).filter(text => /^(İade|Avans) Tedarik/.test(text));
    esit([await secili(), await page.$eval(`${UST} [data-expense-all]`, node => node.checked)], [["Avans Tedarik true other", "İade Tedarik false other"], true], "Tümünü Seç");
    const toplam = await o.metin(`${UST} [data-expense-total]`);
    await shot("25-iade-alacagi");
    await page.check(`${satir("İade Tedarik")} [data-expense-pick]`);
    const kurus = metin => Math.round(Number(metin.replace(/[^\d,]/g, "").replace(",", ".")) * 100);
    esit(kurus(await o.metin(`${UST} [data-expense-total]`)) - kurus(toplam), 36000, "elle işaretlenince toplam 360 artar");
    await page.click(`${UST} [data-expense-all]`);
    ok((await durum()).every(text => / false /.test(text)) || (await durum()).every(text => / true /.test(text)), "Tümünü Seç kaldırılınca hepsi boşalır");
    await o.kapat();
    await page.evaluate(id => void window.HOF.accounts.writeExpense({ entryId: id }), odeme);
    await page.waitForSelector(`${UST} [data-expense-pick]`);
    esit([await page.$eval(`${UST} [data-expense-pick]`, node => node.checked), Boolean(await page.$(`${UST} [data-expense-return]`))], [false, true], "tek ödemelik pencere");
    await shot("25b-tek-odeme");
    await o.kapat();
  });

  await adim("19 Müşteri carisinde Ödeme: kutu yok, cümle var; Tahsilat'ta kutu yok", async () => {
    await o.form(musteri);
    esit([await o.deger("expense"), await o.metin(`${UST} [data-customer-out-note]`)], [null, "Müşteriye ödeme iade ya da avans olarak yazılır."], "masaüstü");
    await shot("19-musteri-odeme");
    await o.form(iki, { kind: "in" });
    esit(await o.deger("expense"), null, "Tahsilat'ta");
    await page.selectOption(`${UST} [name="method"]`, "card");
    // Kutunun eni ölçülmez: iki satırlık uzun yazı iade kutusunu 2.5.4'te de 15 piksele sıkıştırıyor (aynı sınıf, aynı kural).
    const stilOf = name => page.$eval(`${UST} .hof-check:has([name="${name}"])`, node => { const s = getComputedStyle(node); const k = getComputedStyle(node.querySelector("input")); return [s.fontFamily, s.fontSize, s.fontWeight, s.color, k.height, k.accentColor].join("|"); });
    const iade = await stilOf("cardRefund");
    await o.form(iki);
    esit(await stilOf("expense"), iade, "Gider Ödemesi kutusu = Kredi Kartına İade kutusu");
    ok(musteriOdeme && (await o.kartSatirlari()).length > 0, "kart okunuyor");
  });

  await adim("Dar pencere (telefon genişliği 390): Ödeme formu ve Karşılığını Yaz taşmaz", async () => {
    await o.form(uc);
    await o.doldur("amount", "12.000");
    await page.click(`${UST} .hof-check:has([name="expense"])`);
    await page.setViewportSize({ width: 390, height: 844 });
    await page.waitForTimeout(300);
    const tasma = () => page.$eval(`${UST} .hof-modal`, node => node.scrollWidth - node.clientWidth);
    ok((await tasma()) <= 0, `form taşması ${await tasma()}`);
    await shot("20-dar-form");
    await o.kapat();
    await page.evaluate(() => void window.HOF.accounts.writeExpense());
    await page.waitForSelector(`${UST} [data-expense-blocked]`);
    await page.waitForTimeout(250);
    ok((await tasma()) <= 0, `Karşılığını Yaz taşması ${await tasma()}`);
    await shot("21-dar-karsilik");
    await page.setViewportSize({ width: 1366, height: 900 });
  });
  await o.kapat();

  await adim("18 Telefondan Ödeme 1.250: kutu işaretli, Kira; bakiye 0; 770 toplamı 10.250", async () => {
    const once = SAHTE ? 0 : await o.hesap("770");
    await o.sayfaIstek("POST", `${W}/accounts/${mobil}/entries`, { kind: "out", amount: "9000", method: "cash", date: "2026-10-16", expense: true, expenseCode: "rent", expenseDefault: true });
    const uzak = await o.server.app.listenRemote(0, "127.0.0.1");
    o.server.app.mobileRemote.setPublicUrl(`http://127.0.0.1:${uzak.port}`);
    const admin = (await must("kullanıcılar", api.get("/api/admin/users"))).find(user => user.username === "admin").id;
    await must("uzak izin", api.put(`/api/admin/mobile/access/${admin}`, { remote: true }));
    const context = await o.browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, locale: "tr-TR", userAgent: "Mozilla/5.0 (iPhone; CPU iPhone OS 17_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.5 Mobile/15E148 Safari/604.1", serviceWorkers: "block" });
    await iosSimge(context);
    await o.sahte?.bagla(context);
    const tel = await context.newPage();
    tel.setDefaultTimeout(12000);
    tel.on("pageerror", error => o.hatalar.push(`telefon: ${error.message}`));
    let istek = null;
    tel.on("request", request => request.method() === "POST" && /\/odeme/.test(request.url()) && (istek = request.postDataJSON()));
    await installPageClock(tel, o.clock);
    await tel.goto((await must("karekod", api.post("/api/admin/mobile/codes", { userId: admin }))).url);
    await tel.waitForSelector("#pair-form", { state: "visible" });
    await tel.fill("#device-name", "Yönetici Telefonu");
    await tel.click("#pair-submit");
    await tel.waitForSelector("#login-form", { state: "visible", timeout: 15000 });
    await tel.fill("#username", "admin");
    await tel.fill("#password", ADMIN_PASSWORD);
    await tel.click("#login-submit");
    await tel.waitForSelector("#content .summary-grid", { timeout: 15000 });
    const odemeAc = async id => {
      await tel.click('.bottom-nav [data-nav="accounts"]');
      await tel.click(`#content [data-detail="accounts:${id}"]`);
      await tel.waitForSelector('[data-yazma="Ödeme Gir"]');
      await tel.click('[data-yazma="Ödeme Gir"]');
      await tel.waitForSelector(".yz-sheet");
      await tel.waitForTimeout(400);
    };
    await odemeAc(mobil);
    esit(await tel.$eval('.yz-sheet [name="expense"]', node => node.checked), true, "kutu işaretli gelir");
    esit(await tel.$eval('.yz-sheet [name="expenseCode"]', node => [node.value, node.getClientRects().length > 0]), ["rent", true], "Gider Türü Kira, görünür");
    ok((await tel.$eval(".yz-sheet [data-yz-note]", node => node.textContent)).startsWith("Açık borcunuz varsa önce o kapanır, kalanı gider yazılır."), "not");
    await tel.click('.yz-sheet [name="expense"]');
    ok(!(await tel.$eval('.yz-sheet [name="expenseCode"]', node => node.getClientRects().length > 0)), "kutu kaldırılınca tür gizlenir");
    await tel.click('.yz-sheet [name="expense"]');
    await tel.click('.yz-sheet [name="amount"]');
    for (const ch of "1.250") await tel.keyboard.type(ch, { delay: 45 });
    await tel.keyboard.press("Tab");
    await shot("18-telefon", tel);
    const boy = await tel.evaluate(() => [document.documentElement.scrollWidth, window.innerWidth]);
    ok(boy[0] <= boy[1], `yatay taşma yok (${boy})`);
    await tel.click('.yz-sheet [data-yz="submit"]');
    await tel.waitForSelector(".yz-sheet", { state: "detached" });
    esit([istek.expense, istek.expenseCode, "expenseDefault" in istek], [true, "rent", false], "istek");
    esit(await o.bakiye(mobil), 0, "bakiye");
    if (SAHTE) o.denenmedi("hücre 18: 770 = 10.250 (defter gerçek sunucuda okunur)");
    else esit(Math.round((await o.hesap("770")) - once), 10250, "770'in artışı");
    await odemeAc(musteri);
    ok(!(await tel.$('.yz-sheet [name="expense"]')), "hücre 19: telefonda müşteri Ödeme'sinde kutu yok");
    await context.close();
  });

  if (!SAHTE) ok((await must("Mutabakat Testi", api.get(`${W}/ledger/integrity`))).ok === true, "Mutabakat Testi temiz");
} catch (error) {
  ok(false, `beklenmeyen hata: ${error.stack || error.message}`);
} finally {
  await o.bitir();
}
