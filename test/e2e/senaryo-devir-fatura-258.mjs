// 2.5.8 ET-02 EKRANDAN (S-258-13 = A) — geçen yıldan devreden açık faturalar: ana sayfadaki Fatura kutusu = Faturalar penceresi = Açık Faturalar raporu (+ taksitli faturanın kartı); pencerede tek
// cümle ve iki bağlantı; süzgeçler; Daha Fazla Göster; menü rozeti; Finans Raporları yetkisi olmayan kullanıcı; dar ekran.
// Veri programın kendi API'siyle yazılır ve programın kendi devriyle devredilir; bugün 20.01.2027 (sahte saat). Beklenen sayılar ELLE:
//   Demir 1.400 (vadesi 01.12.2026) · Kaya 900'lük taksitli fatura, 100'ü alınmış → 800 (10.01 taksidi gecikmiş) · Kaya 600 (vadesi 05.03.2027) · Kum'dan alış 650 · bu yıl 210 × 10 = 2.100 (vadesi 15.02).
//   Satış: açık 4.900 = 2.100 + 1.400 + 800 + 600; vadesi geçmiş 2.200; Açık Faturalar raporu Açık Alacak 4.100 (taksitli 800 orada yoktur), Açık Borç 650.
// DERS 59 — hangi yanlış kod geçerdi? Devredeni saymayan: 2.100. Taksitliyi unutan: 4.100. Alışı katan: 5.550. Daha Fazla'da unutan: 2.100'e düşer.
// Çalıştırma: node test/e2e/senaryo-devir-fatura-258.mjs
import "../fixtures/surec-saati-sabah.mjs";
import { devret } from "../fixtures/ikiz-255-ortak.mjs";
import { createUser, installPageClock } from "../helpers.mjs";
import { UST, W, ortam } from "./gider-255-ortak.mjs";

const o = await ortam("senaryo-devir-fatura-258");
const { api, must, ok, esit, adim, shot, server } = o;
const KUTU = '#hof-pulse [data-pulse-go="invoices"]';
const CUMLE = `${UST} [data-carried]`;
const duz = text => String(text || "").replace(/\s+/g, " ").trim();
let page;
let company = "";
const kutu = (parca, hedef = page) => hedef.$eval(`${KUTU} ${parca}`, node => node.innerText).then(duz).catch(() => null);
const gosterge = (hedef = page) => hedef.$$eval(`${UST} .hof-rep-stat`, nodes => Object.fromEntries(nodes.map(node => [node.querySelector("span").textContent.trim(), node.querySelector("strong").textContent.replace(/\s+/g, "")])));
/** Süzgeç yanıtı ekrana gelene kadar; gelmezse gösterge olduğu gibi okunur (kırmızı). */
const bekle = (acik, hedef = page) => hedef.waitForFunction(([sel, value]) => [...document.querySelectorAll(`${sel} .hof-rep-stat`)].some(node => node.querySelector("span").textContent.trim() === "Açık Bakiye" && node.querySelector("strong").textContent.replace(/\s+/g, "") === value), [UST, acik], { timeout: 12000 }).then(() => true, () => false);
const pencere = async (acik, gecmis, ad) => {
  await bekle(acik);
  const g = await gosterge();
  esit([g["Açık Bakiye"], g["Vadesi Geçmiş"]], [acik, gecmis], ad);
};
const fatura = (accountId, tutar, issueDate, dueDate, more = {}) => must("fatura", api.post(`${W}/invoices`, { kind: "sale", accountId, issueDate, lines: [{ name: "Hizmet", qty: 1, unitPrice: tutar, discountRate: 0, vatRate: 0 }], payment: { cash: [], cheques: [], endorse: [], rest: "open", dueDate }, force: true, cashForce: true, ...more }));

try {
  o.clock.freeze("2026-12-10T12:00:00+03:00");
  // İkinci şirket: devri program yeniden başlamadan devreye girer.
  company = (await must("şirket", api.post("/api/companies", { name: "Devir Ofisi" }))).company.id;
  await must("şirket seç", api.post("/api/companies/select", { id: company }));
  const [demir, kaya, kum, yeni] = [await o.cari("Demir Yapı", "customer"), await o.cari("Kaya İnşaat", "customer"), await o.cari("Kum Tedarik", "supplier"), await o.cari("Yeni Müşteri", "customer")];
  await fatura(demir, 1400, "2026-11-01", "2026-12-01");
  const { id: taksitli } = await fatura(kaya, 900, "2026-12-01", "", { payment: { cash: [], cheques: [], endorse: [], rest: "installments", installments: { count: 3, firstDue: "2027-01-10", everyMonths: 1 } } });
  const { planId } = await must("fatura", api.get(`${W}/invoices/${taksitli}`));
  await must("karttan", api.post(`${W}/plans/${planId}/entries`, { kind: "in", amount: "100", method: "cash", date: "2026-12-10", cashForce: true }));
  await fatura(kaya, 600, "2026-12-05", "2027-03-05");
  await fatura(kum, 650, "2026-11-01", "2026-12-01", { kind: "purchase", number: "A-1" });
  o.clock.freeze("2027-01-05T12:00:00+03:00");
  await devret(api, company);
  o.clock.freeze("2027-01-20T12:00:00+03:00");
  for (let i = 0; i < 210; i += 1) await fatura(yeni, 10, "2027-01-15", "2027-02-15");

  page = await o.giris();

  await adim("1 Ana sayfa: Fatura kutusu devreden açık faturaları da sayar; rozetler vadesi geçmiş adedi", async () => {
    await page.waitForFunction(sel => /4\.900/.test(document.querySelector(`${sel} .hof-pulse-value`)?.textContent || ""), KUTU, { timeout: 20000 }).catch(() => null);
    esit([(await kutu(".hof-pulse-value"))?.replace(/\s+/g, ""), await kutu(".hof-pulse-sub"), await kutu(".hof-pulse-count")], ["₺4.900,00", "Açık satış faturası ₺2.200 vadesi geçmiş", "2"], "kutu");
    ok(/213 satış faturasının kalanı ₺4\.900,00; vadesi geçmiş ₺2\.200,00/.test(await page.$eval(KUTU, node => node.title)), "kutunun açıklaması 213 fatura");
    await shot("1-ana-sayfa");
  });

  await adim("2 Kutu = pencere: Açık Bakiye, Vadesi Geçmiş; satırlar ve Toplam yalnız bu yılın belgeleri; tek cümle", async () => {
    await page.click(KUTU);
    await page.waitForSelector(`${UST} .hof-rep-stat`);
    await page.click(`${UST} [role="tab"][data-tab="sale"]`);
    await pencere("₺4.900,00", "₺2.200,00", "Satış sekmesi");
    esit((await gosterge())["Toplam (KDV Dahil)"], "₺2.100,00", "Toplam (KDV Dahil) yalnız bu yıl");
    esit(await o.metin(CUMLE), "Açık Bakiye'nin ₺2.800,00 tutarı geçen yıldan devreden 3 faturanındır; bu listede yer almaz, dökümü Açık Faturalar raporunda, taksitli olanlarınki Taksit Kartları penceresindedir.", "cümle");
    await shot("2-pencere");
  });

  await adim("3 Daha Fazla Göster'de sayı kaybolmaz", async () => {
    const satir = () => page.$$eval(`${UST} tr[data-inv]`, rows => rows.length);
    const once = await satir();
    await page.click(`${UST} [data-act="more"]`);
    await page.waitForFunction(([sel, n]) => document.querySelectorAll(`${sel} tr[data-inv]`).length > n, [UST, once]).catch(() => null);
    esit([once < 210, await satir()], [true, 210], `satırlar (önce ${once})`);
    await pencere("₺4.900,00", "₺2.200,00", "ikinci sayfadan sonra");
  });

  await adim("4 Süzgeçler: Alış, Vadesi Geçmiş, tarih, arama", async () => {
    await page.click(`${UST} [role="tab"][data-tab="purchase"]`);
    await pencere("₺650,00", "₺650,00", "Alış sekmesi");
    esit(await o.metin(CUMLE), "Açık Bakiye'nin ₺650,00 tutarı geçen yıldan devreden 1 faturanındır; bu listede yer almaz, dökümü Açık Faturalar raporundadır.", "cümle (tek fatura)");
    await page.click(`${UST} [role="tab"][data-tab="sale"]`);
    await page.selectOption(`${UST} [data-filter="pay"]`, "overdue");
    await pencere("₺2.200,00", "₺2.200,00", "Vadesi Geçmiş");
    await page.selectOption(`${UST} [data-filter="pay"]`, "");
    await page.click(`${UST} [data-filter="q"]`);
    await o.yaz("kaya");
    await page.keyboard.press("Enter");
    await pencere("₺1.400,00", "₺800,00", "arama: kaya");
    await shot("4-arama");
    await page.click(`${UST} [data-filter="q"]`);
    await page.keyboard.press("Control+A");
    await o.yaz("yeni müşteri");
    await page.keyboard.press("Enter");
    await pencere("₺2.100,00", "₺0,00", "arama: yalnız bu yılın müşterisi");
    esit(await page.$(CUMLE), null, "devreden yokken cümle yok");
  });

  await adim("5 Bağlantılar: Açık Faturalar raporu (Açık Alacak 4.100 = 4.900 − taksitli 800) ve Taksit Kartları", async () => {
    await page.click(`${UST} [data-filter="q"]`);
    await page.keyboard.press("Control+A");
    await page.keyboard.press("Backspace");
    await page.keyboard.press("Enter");
    await bekle("₺4.900,00");
    await page.click(`${CUMLE} [data-act="carried-report"]`);
    await page.waitForFunction(sel => /Açık Alacak/.test(document.querySelector(`${sel} [data-rc]`)?.innerText || ""), UST, { timeout: 15000 });
    const rapor = await o.metin(`${UST} [data-rc]`);
    ok(/4\.100,00/.test(rapor) && /650,00/.test(rapor) && /Demir Yapı/.test(rapor), "rapor: Açık Alacak 4.100,00 · Açık Borç 650,00 · Demir Yapı");
    await shot("5-rapor");
    await o.kapat();
    await page.click(KUTU);
    await page.waitForSelector(CUMLE);
    await page.click(`${CUMLE} [data-act="carried-cards"]`);
    await page.waitForFunction(sel => /Kaya İnşaat/.test(document.querySelector(sel)?.innerText || ""), UST, { timeout: 15000 });
    ok(/800,00/.test(await o.metin(UST)), "Taksit Kartları: Kaya İnşaat 800,00");
    await shot("5-kartlar");
    await o.kapat();
  });

  await adim("6 Dar ekran (390×844) ve 1366×768: cümle taşmaz", async () => {
    for (const [width, height] of [[1366, 768], [390, 844]]) {
      await page.setViewportSize({ width, height });
      await page.evaluate(() => void window.HOF.invoices.open());
      await page.waitForSelector(CUMLE);
      const tasma = await page.$eval(CUMLE, node => node.scrollWidth - node.clientWidth);
      ok(tasma <= 1, `${width}×${height}: taşma ${tasma}`);
      await shot(`6-${width}`);
      await o.kapat();
    }
    await page.setViewportSize({ width: 1366, height: 900 });
  });

  await adim("7 Finans Raporları yetkisi olmayan kullanıcı: aynı sayı, rapor adı düz yazı", async () => {
    const deniz = await createUser(server, api, { username: "deniz", role: "avukat" });
    const { user } = await must("kullanıcı", deniz.get("/api/auth/me"));
    await must("şirket izni", api.put(`/api/companies/access/${user.id}`, { companies: [company] }));
    await must("şirket seç", deniz.post("/api/companies/select", { id: company }));
    const context = await o.browser.newContext({ viewport: { width: 1366, height: 900 }, locale: "tr-TR" });
    const p = await context.newPage();
    await installPageClock(p, o.clock);
    await p.goto(`${server.base}/`);
    await p.fill("#hof-auth input[name=username]", "deniz");
    await p.fill("#hof-auth input[name=password]", "Personel-2026!");
    await Promise.all([p.waitForEvent("load"), p.click('#hof-auth button[type="submit"]')]);
    await p.waitForFunction(() => Boolean(window.HOF?.invoices?.open));
    await p.evaluate(() => void window.HOF.invoices.open());
    await p.waitForSelector(CUMLE);
    esit([(await gosterge(p))["Açık Bakiye"], await p.$(`${CUMLE} [data-act="carried-report"]`), await p.$eval(`${CUMLE} [data-act="carried-cards"]`, node => node.textContent)], ["₺5.550,00", null, "Taksit Kartları"], "Tümü sekmesi: 4.900 + 650");
    await shot("7-personel", p);
    await context.close();
  });
} catch (error) {
  ok(false, `beklenmeyen hata: ${error.stack || error.message}`);
} finally {
  await o.bitir();
}
