// 2.5.6 EKRANDAN — ana ekranın sekiz kutusu: kutudaki sayı = tıklanınca açılan penceredeki sayı; koşullu satırlar; istek düzeni; küçültme; takvim şeridi; yetki.
// Bugün 05.11.2026 (sahte saat). Beklenen sayılar ELLE yazıldı; pencerenin sayısı ayrıca ekrandan okunup kutuyla karşılaştırılır. Kalan > 0 ise çıkış 1.
// DERS 59 (beklenen ↔ yanlış kod): Fatura 8.250 ↔ 4.650 (taksitli fatura sayılmazsa: overview.invoices.openSale) ↔ 16.027 (iptal sayılırsa) ↔ 8.750 (iade düşülmezse) ↔ 13.805 (alış sayılırsa) ·
//   Taksitler 2.400 ↔ 1.600 (taksitlendirilmemiş kalan sayılmazsa) ↔ 8.800 (gecikmiş yerine kalan) · Çek 3 ↔ 2 (bankadaki sayılmazsa) ↔ 4 (tahsil edilen sayılırsa)
// Çalıştırma: node test/e2e/senaryo-kutular-256.mjs
import "../fixtures/surec-saati-sabah.mjs";
import { createUser, installPageClock } from "../helpers.mjs";
import { UST, W, ortam } from "./gider-255-ortak.mjs";

const o = await ortam("senaryo-kutular-256");
const { api, must, ok, esit, adim, shot, server } = o;
const SIRA = ["cash", "bank", "receivable", "payable", "invoices", "cheques", "plans", "stock"];
const kutu = id => `#hof-pulse [data-pulse-go="${id}"]`;
const duz = text => String(text || "").replace(/\s+/g, " ").trim();
let page;
let istekler = [];
const say = parca => istekler.filter(url => url.includes(parca)).length;
const ACIK = "/api/workspace/invoices?tab=sale&pay=open&limit=1";
const deger = id => page.$eval(`${kutu(id)} .hof-pulse-value`, node => node.textContent.replace(/\s+/g, "")).catch(() => null);
const alt = id => page.$eval(`${kutu(id)} .hof-pulse-sub`, node => node.innerText).then(duz).catch(() => null);
const rozet = id => page.$eval(`${kutu(id)} .hof-pulse-count`, node => node.textContent).catch(() => "");
const bekle = (id, beklenen, ms = 20000) =>
  page.waitForFunction(([sel, value]) => document.querySelector(`${sel} .hof-pulse-value`)?.textContent.replace(/\s+/g, "") === value, [kutu(id), beklenen], { timeout: ms }).then(() => true, () => false);
// Penceredeki gösterge: adı verilen kutunun sayısı (Fatura ve Çek: .hof-rep-stat; Taksitler ve Stok: .hof-kpis).
const gosterge = ad =>
  page.$$eval(`${UST} .hof-rep-stat, ${UST} .hof-kpis > div`, (nodes, name) => {
    const node = nodes.find(item => item.querySelector("span")?.textContent.trim().startsWith(name));
    return node ? { sayi: node.querySelector("strong").textContent.replace(/\s+/g, ""), not: `${node.querySelector("span").textContent} ${node.querySelector("small")?.textContent || ""}`.replace(/\s+/g, " ").trim() } : null;
  }, ad);
const penceredeBekle = (ad, ms = 15000) =>
  page.waitForFunction(([sel, name]) => [...document.querySelectorAll(`${sel} .hof-rep-stat, ${sel} .hof-kpis > div`)].some(node => node.querySelector("span")?.textContent.trim().startsWith(name)), [UST, ad], { timeout: ms });
const tikla = async (id, ad) => {
  await page.click(kutu(id));
  await penceredeBekle(ad);
  await page.waitForTimeout(400);
};
const menuden = async (eylem, ad) => {
  await page.click(`#hof-sidecard [data-action="${eylem}"]`);
  await penceredeBekle(ad);
  await page.waitForTimeout(400);
};
const fatura = (accountId, tutar, issueDate, payment, more = {}) => must("fatura", api.post(`${W}/invoices`, { scenario: "service_sale", accountId, issueDate, lines: [{ name: "Montaj", qty: 1, unitPrice: tutar, vatRate: 0 }], payment, force: true, ...more }));

try {
  page = await o.giris();
  page.on("request", request => request.method() === "GET" && request.url().includes("/api/") && istekler.push(request.url().replace(server.base, "")));
  const yanit403 = [];
  page.on("response", response => response.status() === 403 && yanit403.push(response.url()));

  await adim("1 Boş ofis: sekiz kutu çizimdeki sırada; sayı yokken 0 ve açık cümle, banka tanımsızken '—'", async () => {
    await page.waitForSelector(kutu("stock"));
    esit(await page.$$eval("#hof-pulse .hof-pulse-tile", nodes => nodes.map(node => node.dataset.pulseGo)), SIRA, "sıra");
    ok(await bekle("invoices", "₺0,00"), `Fatura ₺0,00 (${await deger("invoices")})`);
    esit([await deger("cheques"), await deger("plans"), await deger("bank")], ["0Adet", "₺0,00", "—"], "Çek / Senet, Taksitler, Gerçek Banka");
    esit([await alt("bank"), await alt("invoices"), await alt("cheques"), await alt("plans"), await alt("stock")], ["Banka Hesabı Tanımlanmadı", "Açık satış faturası yok", "Açık evrak yok", "Geciken taksit yok Bugün taksit yok", "Stok kartı yok"], "alt yazılar");
    esit(await page.$(".hof-payment-promises"), null, "pil yokken takvim satırı yok");
    esit(await page.$eval(".hof-home-strip", node => node.getBoundingClientRect().height), 0, "takvim kabı yer kaplamaz");
    await shot("1-bos");
  });

  const c = {};
  await adim("2 Veri (başka oturumdan): kutular sayfa yenilenmeden dolar", async () => {
    await must("kasa açılışı", api.post(`${W}/cash`, { kind: "in", amount: 9000, date: "2026-11-01", description: "Açılış" }));
    for (const ad of ["Kısmi Ödeyen", "Vadesi Gelmemiş", "Geçmiş Taksitli", "Bugün Taksitli", "İadeli", "İptalli", "Kartlı", "Taksitsiz Kartlı", "Şüpheli"]) c[ad] = await o.cari(ad, "customer");
    c.Tedarikçi = await o.cari("Tedarikçi", "supplier");
    // Banka hesabı tanımlanmadan girilen havale: "Hesabı Atanmamış Eski Hareketler".
    const atanmamis = await api.post(`${W}/accounts/${c.Şüpheli}/entries`, { kind: "in", amount: "125", date: "2026-10-02", method: "bank", bankForce: true });
    c.atanmamis = atanmamis.status === 200;
    const hesap = async (name, amount) => (await must("banka", api.post(`${W}/bank/accounts`, { bankName: "Ziraat Bankası", name, kind: "demand", useCheque: true, useNote: true, opening: { date: "2026-10-01", amount, confirmed: true } }))).id;
    c.banka1 = await hesap("Ana TL", "20.000");
    c.banka2 = await hesap("Yedek TL", "1.000");
    await must("transfer", api.post(`${W}/bank/transfers`, { accountId: c.banka1, toAccountId: c.banka2, amount: "2.000", date: "2026-11-05", feeAmount: "0" }));
    // Faturalar tarih sırasıyla kesilir (numara ve tarih sırası uyuşmalı).
    await fatura(c["Kısmi Ödeyen"], 1100, "2026-10-01", { rest: "open", dueDate: "2026-10-20" });
    await o.hareket(c["Kısmi Ödeyen"], { kind: "in", amount: "250", date: "2026-11-05", method: "cash" });
    await fatura(c["Geçmiş Taksitli"], 3000, "2026-10-01", { rest: "installments", installments: { count: 3, firstDue: "2026-10-10", everyMonths: 1 } });
    const iadeli = await must("iade edilecek", api.post(`${W}/invoices`, { scenario: "service_sale", accountId: c.İadeli, issueDate: "2026-10-05", lines: [{ name: "Raf", qty: 4, unitPrice: 500, vatRate: 0 }], payment: { rest: "open", dueDate: "2026-12-05" }, force: true }));
    await must("iade", api.post(`${W}/invoices`, { kind: "sale_return", originalId: iadeli.id, accountId: c.İadeli, issueDate: "2026-10-08", lines: [{ originLineId: iadeli.lines[0].id, qty: 1 }], payment: { rest: "open" }, force: true }));
    const iptal = await fatura(c.İptalli, 7777, "2026-10-06", { rest: "open", dueDate: "2026-10-16" });
    await must("iptal", api.post(`${W}/invoices/${iptal.id}/cancel`, { reason: "vazgeçildi", force: true }));
    await fatura(c["Vadesi Gelmemiş"], 2300, "2026-10-15", { rest: "open", dueDate: "2026-12-01" });
    await fatura(c["Bugün Taksitli"], 600, "2026-11-01", { rest: "installments", installments: { count: 2, firstDue: "2026-11-05", everyMonths: 1 } });
    await must("alış", api.post(`${W}/invoices`, { scenario: "goods_purchase", accountId: c.Tedarikçi, number: "T-1", issueDate: "2026-10-06", lines: [{ name: "Nakliye", qty: 1, unitPrice: 5555, vatRate: 0 }], payment: { rest: "open", dueDate: "2026-12-20" }, force: true }));
    await must("kart", api.post(`${W}/plans`, { name: "Kartlı", accountId: c.Kartlı, registeredOn: "2026-09-10", total: "900", mode: "auto", count: 3, firstDue: "2026-09-15" }));
    await must("taksitsiz kart", api.post(`${W}/plans`, { name: "Taksitsiz Kartlı", accountId: c["Taksitsiz Kartlı"], registeredOn: "2026-10-16", total: "800" }));
    const cek = (direction, amount, dueDate, accountId, serialNo) => must("çek", api.post(`${W}/cheques`, { direction, instrument: "cheque", amount, issueDate: "2026-10-07", dueDate, accountId, serialNo }));
    await cek("in", "410", "2026-11-10", c.İptalli, "KT-1");
    const bankada = await cek("in", "530", "2026-11-20", c.İptalli, "KT-2");
    await must("tahsile ver", api.post(`${W}/cheques/${bankada.id}/actions`, { action: "bank-deposit", date: "2026-11-02", bankAccountId: c.banka1 }));
    const alinan = await cek("in", "640", "2026-11-03", c.İptalli, "KT-3");
    await must("tahsil et", api.post(`${W}/cheques/${alinan.id}/actions`, { action: "collect", date: "2026-11-03", method: "cash" }));
    for (const [name, openingQty, minQty] of [["Menteşe", 3, 5], ["Kulp", 0, 5], ["Ray", 40, 5]]) await must("ürün", api.post(`${W}/stock`, { name, unit: "Adet", unitPrice: "10", salePrice: "20", minQty: String(minQty), openingQty: String(openingQty), openingPay: "none" }));
    ok(await bekle("invoices", "₺8.250,00", 40000), `Fatura ₺8.250,00: 850 + 2.300 + 3.000 + 600 + 1.500 (${await deger("invoices")})`);
    ok(await bekle("plans", "₺2.400,00"), `Taksitler ₺2.400,00: 1.000 + 600 + 800 (${await deger("plans")})`);
    ok(await bekle("cheques", "2Adet"), `Çek / Senet 2 Adet (${await deger("cheques")})`);
    ok(await bekle("stock", "1ürün"), `Kritik Stok 1 ürün (${await deger("stock")})`);
  });

  await adim("3 Koşullu satırlar tek tek veriyle ortaya çıkar", async () => {
    esit(await alt("cheques"), "Eldeki 1 · Verilen 0 · Bankada 1 İlk vade Salı", "bankadaki evrak ayrı yazılır; vadesi geçen yokken ilk vade günü");
    await must("verilen çek", api.post(`${W}/cheques`, { direction: "out", instrument: "cheque", amount: "1720", issueDate: "2026-10-01", dueDate: "2026-10-28", accountId: c.Tedarikçi, serialNo: "KT-4", bankAccountId: c.banka1 }));
    await must("şüpheli borç", api.post(`${W}/accounts/${c.Şüpheli}/entries`, { kind: "debt", amount: "1.000", date: "2026-10-01" }));
    await must("şüpheliye al", api.post(`${W}/accounts/${c.Şüpheli}/doubtful`, { amount: "600", date: "2026-10-05", reason: "lawsuit" }));
    ok(await bekle("cheques", "3Adet"), "verilen çek sayıya girdi");
    await page.waitForFunction(sel => /Şüpheli/.test(document.querySelector(sel)?.textContent || ""), kutu("receivable"), { timeout: 15000 }).catch(() => null);
    esit(await alt("cheques"), "Eldeki 1 · Verilen 1 · Bankada 1 1 evrakın vadesi geçti", "vadesi geçen evrak");
    ok(/^Bugün \+₺250 · −₺0$/.test(await alt("cash")), `Nakit Kasa: ${await alt("cash")}`);
    ok(/Transfer \+₺2\.000 · −₺2\.000/.test(await alt("bank")), `Gerçek Banka: ${await alt("bank")}`);
    if (c.atanmamis) ok(/Hesabı Atanmamış Eski Hareketler ₺125/.test(await alt("bank")), "hesabı atanmamış eski hareket");
    else console.log("  – hesabı atanmamış hareket bu sürümde API'den üretilemedi (tek başına ekran denetiminde okundu)");
    ok(/Şüpheli Alacak ₺600/.test(await alt("receivable")) && /gecikmiş borç/.test(await alt("receivable")), `Toplam Alacak: ${await alt("receivable")}`);
    ok(/₺1\.720 çek vadesi geçmiş ya da 7 gün içinde/.test(await alt("payable")), `Toplam Borç: ${await alt("payable")}`);
    ok(/1 tükendi/.test(await alt("stock")), `Kritik Stok: ${await alt("stock")}`);
    esit(await alt("invoices"), "Açık satış faturası ₺3.850 vadesi geçmiş", "Fatura (ilk taksiti geçen fatura bütünüyle, pencereyle aynı)");
    esit(await alt("plans"), "Geciken · 3 kartta 3 taksit + taksitlendirilmemiş kalan ₺800 Bugün 1 taksit", "Taksitler");
    esit([await rozet("invoices"), await rozet("cheques"), await rozet("plans")], ["2", "1", "3"], "rozetler");
    for (const [id, menu] of [["invoices", "invoices"], ["cheques", "cheques"], ["plans", "plans"], ["stock", "stock"]]) esit(await rozet(id), await page.$eval(`[data-badge="${menu}"]`, node => node.textContent), `${id}: kutunun rozeti = menüdeki rozet`);
    await shot("3-dolu");
  });

  const esitlik = async not => {
    await tikla("invoices", "Açık Bakiye");
    esit([(await gosterge("Açık Bakiye")).sayi, (await gosterge("Vadesi Geçmiş")).sayi], [await deger("invoices"), "₺3.850,00"], `${not}: Fatura kutusu = penceredeki Açık Bakiye`);
    await o.kapat();
    await tikla("plans", "Geciken");
    const geciken = await gosterge("Geciken");
    esit(geciken.sayi, await deger("plans"), `${not}: Taksitler kutusu = penceredeki Geciken`);
    ok(/3 taksit \+ taksitlendirilmemiş kalan ₺800,00/.test(geciken.not), `${not}: ${geciken.not}`);
    await o.kapat();
    await tikla("cheques", "Portföyde");
    const evrak = await page.$eval(`${UST} .hof-rep-note`, node => node.textContent.match(/^\s*([\d.]+) evrak/)?.[1]);
    esit([`${evrak}Adet`, (await gosterge("Portföyde")).not.match(/(\d+) evrak/)[1], (await gosterge("Bankada")).not.match(/(\d+) evrak/)[1], (await gosterge("Ödenecek")).not.match(/(\d+) evrak/)[1]], [await deger("cheques"), "1", "1", "1"], `${not}: Çek / Senet kutusu = penceredeki evrak sayıları`);
    await o.kapat();
    await tikla("stock", "Kritik Seviyede");
    esit(`${(await gosterge("Kritik Seviyede")).sayi}ürün`, await deger("stock"), `${not}: Kritik Stok kutusu = penceredeki Kritik Seviyede`);
    await o.kapat();
  };
  await adim("4 Kutu = pencere (taksitli, ilk taksiti geçmiş, bankadaki çek, taksitlendirilmemiş kalan, iade, iptal)", () => esitlik("ilk açılış"));

  await adim("5 Süzgeç bırakılıp kapatılınca: menü süzgeci hatırlar, kutu temiz açar", async () => {
    await menuden("invoices", "Açık Bakiye");
    await page.click(`${UST} [data-tab="purchase"]`);
    await page.waitForTimeout(500);
    await page.click(`${UST} [data-preset="month"]`);
    await page.selectOption(`${UST} [data-filter="pay"]`, "overdue");
    await page.waitForTimeout(700);
    await o.kapat();
    await menuden("plans", "Geciken");
    await page.click(`${UST} [data-status="done"]`);
    await page.fill(`${UST} [data-filter="q"]`, "Kartlı");
    await page.waitForTimeout(800);
    await o.kapat();
    await menuden("cheques", "Portföyde");
    await page.selectOption(`${UST} [data-filter="status"]`, "collected");
    await page.waitForTimeout(500);
    await o.kapat();
    await menuden("stock", "Kritik Seviyede");
    await page.fill(`${UST} [data-filter="q"]`, "Ray");
    await page.waitForTimeout(800);
    esit((await gosterge("Kritik Seviyede")).sayi, "0", "stok penceresi süzülü (ön koşul)");
    await o.kapat();
    await menuden("invoices", "Açık Bakiye");
    esit([await page.$eval(`${UST} [data-filter="pay"]`, node => node.value), (await gosterge("Açık Bakiye")).sayi === (await deger("invoices"))], ["overdue", false], "menüden açılışta son süzgeç durur (sayı kutudan farklı)");
    await o.kapat();
    await esitlik("süzgeç bırakıldıktan sonra");
    await page.click(kutu("payable"));
    await penceredeBekle("Ödenecek");
    await o.kapat();
    await tikla("cheques", "Portföyde");
    esit(await page.$eval(`${UST} .hof-rep-note`, node => node.textContent.match(/^\s*([\d.]+) evrak/)?.[1]), "3", "Toplam Borç'tan (Verilen) sonra Çek / Senet kutusu bütün evrakı gösterir");
    await o.kapat();
  });

  await adim("6 İstek düzeni: açılışta tek ek istek, kutular ve rozetlerden sonra; pencere açıkken istek yok, kapanınca bir kez", async () => {
    istekler = [];
    const sira = [];
    const dinle = response => /workspace\/overview(\?|$)|pay=overdue|pay=open/.test(response.url()) && sira.push(response.url().match(/overview|overdue|open/)[0]);
    const istendi = request => request.url().includes(ACIK) && sira.push("open-istek");
    page.on("response", dinle);
    page.on("request", istendi);
    await page.reload();
    ok(await bekle("invoices", "₺8.250,00"), "sayı geldi");
    await page.waitForTimeout(1500);
    page.off("response", dinle);
    page.off("request", istendi);
    esit([say(ACIK), say("pay=overdue"), say("cheques?"), say("plans?")], [1, 1, 1, 1], "açılışta her liste isteği bir kez");
    ok(sira.indexOf("open-istek") > sira.indexOf("overview") && sira.indexOf("open-istek") > sira.indexOf("overdue"), `ek istek kutulardan ve rozetlerden sonra (${sira.join(" → ")})`);
    await page.click('#hof-sidecard [data-action="accounts"]');
    await page.waitForSelector(`${UST} tr[data-account]`);
    await page.waitForTimeout(3500);
    istekler = [];
    await o.hareket(c["Vadesi Gelmemiş"], { kind: "in", amount: "300", date: "2026-11-05", method: "cash" });
    await page.waitForTimeout(4500);
    esit(say(ACIK), 0, "üstte pencere varken ek istek yok");
    await o.kapat();
    ok(await bekle("invoices", "₺7.950,00"), `pencere kapanınca kutu yenilendi (${await deger("invoices")})`);
    esit(say(ACIK), 1, "bir kez");
  });

  await adim("7 Yanıt gelmezse 0 değil '—'; sonraki yenilemede düzelir", async () => {
    const kir = url => url.href.includes(ACIK);
    await page.route(kir, route => route.abort("failed"));
    await page.reload();
    ok(await bekle("invoices", "—"), `Fatura '—' (${await deger("invoices")})`);
    esit([await alt("invoices"), await deger("plans")], ["Bilgi alınamadı", "₺2.400,00"], "alt yazı; öbür kutular etkilenmez");
    await page.unroute(kir);
    ok(await bekle("invoices", "₺7.950,00", 30000), "kendiliğinden yeniden denendi");
  });

  await adim("8 Kutuları Küçült: tek satır özet, tercih hatırlanır, küçükken ek istek yok; klavyeyle gezilir", async () => {
    const dugme = '.hof-home-top-collapse [data-pulse="toggle"]';
    esit(duz(await page.innerText(dugme)), "Kutuları Küçült", "düğmenin adı");
    esit([await page.$$eval(".hof-pulse-time", nodes => nodes.length), /canlı/i.test(await page.innerText(".hof-home-top"))], [0, false], "bağlantı varken 'canlı' yazısı ve duran saat yok (kullanıcı, 01.01.2027)");
    const once = await page.$eval("#hof-pulse", node => node.getBoundingClientRect().height);
    await page.click(dugme);
    const sonra = await page.$eval("#hof-pulse", node => node.getBoundingClientRect().height);
    ok(sonra <= 40 && once >= 95, `yükseklik ${Math.round(once)} → ${Math.round(sonra)}`);
    ok(/Kasa ₺.*Alacak ₺.*Borç ₺.*Kritik Stok 1/.test(duz(await page.innerText("#hof-pulse .hof-pulse-mini"))), "özet satırı");
    esit(duz(await page.innerText(dugme)), "Kutuları Göster", "düğmenin adı değişti");
    esit(await page.evaluate(() => localStorage.getItem(`hof.pulse.collapsed.${window.HOF.user.id}`)), "1", "aynı ayar anahtarı");
    esit(await page.$$eval("#hof-pulse .hof-pulse-tile", nodes => nodes.filter(node => node.getClientRects().length).length), 0, "küçükken kutular Tab sırasında değil");
    istekler = [];
    await page.reload();
    await page.waitForSelector("#hof-pulse.is-collapsed .hof-pulse-mini");
    await page.waitForTimeout(3000);
    esit(say(ACIK), 0, "küçükken ek istek yok");
    ok(await page.isVisible('.hof-home-top-report [data-pulse="report"]'), "Rapor Al küçükken de yerinde");
    await shot("8-kucuk");
    await page.focus(dugme);
    await page.keyboard.press("Enter");
    ok(await bekle("invoices", "₺7.950,00"), "büyütülünce sayı gelir");
    await page.focus(kutu("plans"));
    await page.keyboard.press("Enter");
    await penceredeBekle("Geciken");
    ok(true, "Enter kutunun penceresini açar");
    await o.kapat();
    await page.click('.hof-home-top-report [data-pulse="report"]');
    ok(await page.waitForSelector(`${UST} .hof-rep, ${UST} .hof-modal-report`, { timeout: 8000 }).then(() => true, () => false) || Boolean(await page.$(UST)), "Rapor Al penceresini açar");
    await o.kapat();
  });

  await adim("9 Bağlantı kopunca 'bağlantı bekleniyor' görünür, dönünce kalkar", async () => {
    await page.evaluate(() => window.HOF.emit("live:disconnected"));
    esit(duz(await page.innerText(".hof-pulse-time")), "bağlantı bekleniyor", "kopuk");
    await page.evaluate(() => window.HOF.emit("live:hello", { resumed: true }));
    esit(await page.$$eval(".hof-pulse-time", nodes => nodes.length), 0, "geri geldi");
  });

  await adim("10 Boylar: hiçbir tutar kesilmez, kutu taşmaz, yazı karşıtlığı en az 4,5:1; takvim tek satır", async () => {
    for (const [width, height] of [[1920, 1080], [1536, 864], [1366, 768], [1280, 600], [1093, 614], [768, 1024], [390, 844]]) {
      await page.setViewportSize({ width, height });
      await page.waitForTimeout(250);
      const kusur = await page.evaluate(() => {
        const out = [];
        const rgb = text => text.match(/[\d.]+/g).map(Number);
        const isik = c => c.slice(0, 3).map(v => v / 255).map(v => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)).reduce((s, v, i) => s + v * [0.2126, 0.7152, 0.0722][i], 0);
        for (const tile of document.querySelectorAll("#hof-pulse .hof-pulse-tile")) {
          const ad = tile.dataset.pulseGo;
          const box = tile.getBoundingClientRect();
          for (const node of tile.querySelectorAll(".hof-pulse-label > span, .hof-pulse-value, .hof-pulse-sub")) {
            const r = node.getBoundingClientRect();
            if (node.scrollWidth > node.clientWidth + 1) out.push(`${ad} kesik: ${node.textContent}`);
            if (r.bottom > box.bottom + 1 || r.right > box.right + 1) out.push(`${ad} taşma: ${node.textContent}`);
          }
          // Büyük simge yazının arkasından geçebilir: zemin onun beyazıyla karışmış sayılır (en kötü hâl).
          const iz = Number(getComputedStyle(tile.querySelector(".hof-pulse-mark")).opacity);
          const zemin = rgb(getComputedStyle(tile).backgroundColor).slice(0, 3).map(v => v + (255 - v) * iz);
          const oran = 1.05 / (isik(zemin) + 0.05);
          if (oran < 4.5) out.push(`${ad} karşıtlık ${oran.toFixed(2)}`);
        }
        return out;
      });
      esit(kusur, [], `${width}×${height} kutular`);
      if (width > 720) {
        const h = await page.$eval(".hof-payment-promises", node => node.getBoundingClientRect().height);
        ok(h <= 37, `${width}: takvim tek satır (${Math.round(h)} px)`);
      }
    }
    await page.setViewportSize({ width: 1366, height: 900 });
  });

  await adim("11 Takvim: sayılar ve metin aynen; pil tıklanınca kart; ← → ile gezilir", async () => {
    const baslik = duz(await page.innerText(".hof-payment-promises-heading"));
    ok(/^Tahsilat Takvimi \d+ gecikmiş · \d+ bugün\/bu ay · \d+ yaklaşan$/.test(baslik), baslik);
    const adlar = await page.$$eval(".hof-payment-pill:not([aria-hidden])", nodes => nodes.map(node => node.title));
    await page.focus(".hof-payment-pill:not([aria-hidden])");
    await page.keyboard.press("ArrowRight");
    esit(await page.evaluate(() => document.activeElement.title), adlar[1], "→ sonraki pil");
    await page.keyboard.press("Enter");
    ok(await page.waitForSelector(".hof-payment-action-card", { timeout: 4000 }).then(() => true, () => false), "Enter kartı açar");
    await page.waitForTimeout(200);
    await page.keyboard.press("Escape");
    esit(await page.$(".hof-payment-action-card"), null, "Esc kapatır");
  });

  await adim("12 Personel: kutu, küçültme ve Rapor Al yok; takvim durur; ağında 403 yok", async () => {
    await createUser(server, api.client, { username: "leyla", role: "personel", password: "Personel-2026!" });
    const context = await o.browser.newContext({ viewport: { width: 1366, height: 900 }, locale: "tr-TR" });
    const p = await context.newPage();
    const kod403 = [];
    const urls = [];
    p.on("response", response => {
      if (response.url().includes("/api/")) urls.push(response.url());
      if (response.status() === 403) kod403.push(response.url());
    });
    await installPageClock(p, o.clock);
    await p.goto(`${server.base}/`);
    await p.fill("#hof-auth input[name=username]", "leyla");
    await p.fill("#hof-auth input[name=password]", "Personel-2026!");
    await Promise.all([p.waitForEvent("load"), p.click('#hof-auth button[type="submit"]')]);
    await p.waitForSelector(".hof-payment-promises", { timeout: 20000 });
    await p.waitForTimeout(2500);
    esit(await p.$$eval('#hof-pulse, [data-pulse="toggle"], [data-pulse="report"], .hof-pulse-time', nodes => nodes.length), 0, "kutu ve düğmeleri yok");
    esit(await p.evaluate(() => document.querySelector(".welcome-row").getClientRects().length), 0, "kutuların satırı yer kaplamaz");
    esit([kod403, urls.filter(url => /overview|invoices|cheques/.test(url)).length], [[], 0], "yetkisiz istek yok");
    await shot("12-personel", p);
    await context.close();
  });
  await adim("13 İleri tarihli hareket (eski sürümden kalmış gibi): Nakit Kasa satırı söyler, tutara katmaz", async () => {
    // Bugün girilemez; saat dört gün ileri alınıp yazılır, geri alınır. Sonrasında başka yazım yok (mutabakat kapısı ileri tarihli satırı reddeder).
    const once = await deger("cash");
    o.clock.freeze("2026-11-09T12:00:00+03:00");
    await must("ileri tarihli kasa", api.post(`${W}/cash`, { kind: "in", amount: 70, date: "2026-11-09", description: "İleri" }));
    o.clock.freeze("2026-11-05T12:00:00+03:00");
    await page.reload();
    await page.waitForSelector(kutu("cash"));
    esit([await deger("cash"), /1 ileri tarihli hareket hariç/.test(await alt("cash"))], [once, true], `Nakit Kasa: ${await alt("cash")}`);
  });
  esit(yanit403, [], "yöneticinin ağında 403 yok");
} catch (error) {
  ok(false, `beklenmeyen hata: ${error.stack || error.message}`);
} finally {
  await o.bitir();
}
