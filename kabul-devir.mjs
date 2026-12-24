// 2.5.5 kucuk — DEVİR EKRANI: E3 (Yönetim'deki 'Şirket Bakımda' penceresi), E4b (oturumun kilit penceresi), E8 (düğme boşluğu), E16 (Vazgeç kartı), E17 (sıfır rozet). 002 şirketi, 05.01.2027.
import { createRequire } from "node:module";
import { defter, imp, must } from "./ortak.mjs";
const { chromium } = createRequire("/home/user/ofis---y-netimi/package.json")("playwright");
const BUGUN_TUTMAZ = ["E3-1", "E4-E", "E8-1", "E16-1", "E16-2", "E17-1"];
const { hucre, bitir } = defter(BUGUN_TUTMAZ);
const { ADMIN_PASSWORD, installPageClock } = await imp("test/helpers.mjs");
const { K, NOW, at, boot, takas } = await imp("test/fixtures/devir-d4b2-ortak.mjs");
const { yenileBaslat } = await imp("test/fixtures/d4c2-yenile-ortak.mjs");
const { bakimKapisiIletisi } = await imp("server/lib/devir/iletiler.mjs");
const side = await boot({ now: NOW });
const { api, server } = side;
const browser = await chromium.launch();
const MODAL = ".hof-modal-backdrop.is-visible";
const hatalar = [];
try {
  const iki = (await must("002", api.post("/api/companies", { name: "Devirli Şirket" }))).company.id;
  const id = (await must("cari", api.post(at("/api/workspace/accounts", iki), { name: "Aralık Müşterisi", type: "customer" }))).id;
  await must("borç", api.post(at(`/api/workspace/accounts/${id}/entries`, iki), { kind: "debt", amount: "700", date: "2026-12-10", note: "Hizmet" }));
  await must("kilit", api.put(at("/api/admin/period-lock", iki), { lockedUntil: K }));
  const { job: devir } = await takas(api, { company: iki });
  if (devir.state !== "done") throw new Error(`devir: ${JSON.stringify(devir.nedenler).slice(0, 300)}`);
  const job = await yenileBaslat(api, iki);
  await must("001 seçili", api.post("/api/companies/select", { id: "sirket-001" }));

  const context = await browser.newContext({ viewport: { width: 1366, height: 960 }, locale: "tr-TR" });
  const page = await context.newPage();
  page.setDefaultTimeout(12000);
  page.on("pageerror", error => hatalar.push(error.message));
  await installPageClock(page, server.clock);
  await page.goto(`${server.base}/`);
  await page.fill("#hof-auth input[name=username]", "admin");
  await page.fill("#hof-auth input[name=password]", ADMIN_PASSWORD);
  await Promise.all([page.waitForEvent("load"), page.click('#hof-auth button[type="submit"]')]);
  await page.waitForFunction(() => window.HOF?.isReady);

  // ---------- E4b: asıl kilit 31.12.2026 (devirdeki) ----------
  await page.goto(`${server.base}/?hofCompany=${iki}&hofArchive=2026&yenile=${job.id}`);
  await page.click("#hof-archive-bar [data-renew-lock]");
  await page.waitForSelector(`${MODAL} [data-renew-lock-durum]`);
  await hucre("E4-E", "oturumun Dönem Kilidi penceresi kilidi Bitir'in geri koyduğunu söyler", [true, false], async () => {
    const yazi = (await page.innerText(`${MODAL} [data-renew-lock-durum]`)).replace(/\s+/g, " ");
    return [/Bitir, kilidi yeniden 31\.12\.2026 gününe alır/.test(yazi), /düzeltmeden sonra yeniden 31\.12\.2026 gününe alın/.test(yazi)];
  });

  // ---------- E3: sayfa 002'nin Yönetim'i, sunucuda seçili şirket 001. Yanıt sunucunun KENDİ bakım cümlesi (503). ----------
  await page.goto(`${server.base}/admin.html?sirket=${iki}#system`);
  await page.waitForSelector("#adm-company:not([hidden])");
  const ileti = bakimKapisiIletisi({ label: "002 · Devirli Şirket", reason: "devir" });
  await page.route(/\/api\/admin\/office/, route => (route.request().method() === "PUT" ? route.fulfill({ status: 503, contentType: "application/json", body: JSON.stringify({ ok: false, error: ileti.metin, code: "maintenance", ileti }) }) : route.continue()));
  await page.waitForFunction(() => !document.querySelector("#adm-office-save").disabled);
  await page.click("#adm-office-save");
  await page.waitForSelector(`${MODAL} [data-devir-bakim]`);
  await hucre("E3-1", "Yönetim'de 'Nereye' tek yeni sekmede 002'nin Yıl Sonu Devri'ni açar, bu sayfa yerinde kalır", [1, "#devir", true, "system"], async () => {
    const acilan = [];
    context.on("page", p => acilan.push(p));
    await page.click(`${MODAL} [data-devir-bakim] [data-devir-git]`);
    await page.waitForTimeout(1500);
    if (!acilan.length) return [0];
    await acilan[0].waitForSelector("#adm-company:not([hidden])");
    const sonuc = [acilan.length, new URL(acilan[0].url()).hash, /002/.test(await acilan[0].innerText("#adm-company")), await page.$eval(".adm-panel:not([hidden])", node => node.dataset.panel)];
    for (const p of acilan) await p.close();
    return sonuc;
  });
  await page.unroute(/\/api\/admin\/office/);

  // ---------- E8, E16: Vazgeç'ten sonraki kart ----------
  await page.goto("about:blank");
  await page.goto(`${server.base}/admin.html?sirket=${iki}#devir`);
  await page.click("#adm-devir [data-devir-yenile-vazgec]");
  await page.click(`${MODAL} [data-answer="yes"]`);
  const KART = "#adm-devir .hof-devir-sonuc-kart";
  await page.waitForSelector(KART);
  // Kural: düğme satırı ile üstündeki öğe arasında en az 12 piksel.
  const bosluk = () => page.$eval(`${KART} > .adm-actions`, node => Math.round(node.getBoundingClientRect().top - node.previousElementSibling.getBoundingClientRect().bottom));
  await hucre("E8-1", "'Düzeltmeden Vazgeçildi' kartında düğmenin üstünde ≥ 12 piksel", "≥ 12", bosluk, n => n >= 12);
  await hucre("E16-1", "kendi Vazgeç'inden sonra 'Neden Duruyor' başlığı yok, cümle duruyor", [false, true], async () => {
    const yazi = (await page.innerText(KART)).replace(/\s+/g, " ");
    return [/Neden Duruyor/i.test(yazi), /Oturumda yapılanlar yalnız oturumun kopyasındaydı/.test(yazi)];
  });
  // E16'nın ikinci yeri: oturum şeridindeki Vazgeç'ten sonra açılan pencere (bugün orada da 'Neden Duruyor' yazar).
  await hucre("E16-2", "oturum şeridinden Vazgeç: açılan 'Düzeltmeden Vazgeçildi' penceresinde de 'Neden Duruyor' yok, cümle duruyor", ["Düzeltmeden Vazgeçildi", false, true], async () => {
    const ikinci = await yenileBaslat(api, iki);
    await page.goto(`${server.base}/?hofCompany=${iki}&hofArchive=2026&yenile=${ikinci.id}`);
    await page.click("#hof-archive-bar [data-renew-cancel]"); await page.click(`${MODAL} [data-answer="yes"]`);
    const kutu = `${MODAL} [data-devir-oturum-kapandi="kapandi"]`; await page.waitForSelector(kutu);
    const yazi = (await page.innerText(kutu)).replace(/\s+/g, " "), baslik = await page.evaluate(sec => document.querySelector(sec).closest(".hof-modal-backdrop").querySelector("h2, h3, .hof-modal-title")?.textContent.trim() || "", kutu);
    const sonuc = [baslik, /Neden Duruyor/i.test(yazi), /Oturumda yapılanlar yalnız oturumun kopyasındaydı/.test(yazi)];
    await page.goto("about:blank"); await page.goto(`${server.base}/admin.html?sirket=${iki}#devir`); await page.waitForSelector("#adm-company:not([hidden])");
    return sonuc;
  });
  // ---------- E17: ön denetimde durduran neden yokken '0' kırmızı değil ----------
  const renk = await page.evaluate(() => {
    const [bos, dolu] = [[], [{ kod: "x", baslik: "Deneme", neOldu: "Deneme", neden: "Deneme", neYapmali: ["Deneme"] }]].map(liste => {
      const kutu = Object.assign(document.createElement("div"), { className: "hof-devir", innerHTML: window.HOF.devir?.nedenlerHtml?.(liste, []) || window.HOF.devirSaf?.nedenlerHtml?.(liste, []) || "" });
      document.body.appendChild(kutu);
      const rozet = kutu.querySelector('[data-devir-nedenler="durdurur"] .hof-devir-sayi');
      const uyari = kutu.querySelector('[data-devir-nedenler="uyarir"] .hof-devir-sayi');
      const sonuc = rozet ? [rozet.textContent, getComputedStyle(rozet).backgroundColor === getComputedStyle(uyari).backgroundColor] : null;
      kutu.remove();
      return sonuc;
    });
    return { bos, dolu };
  });
  await hucre("E17-1", "'Devri Durduran Nedenler 0' rozeti kırmızı değil ('Uyarılar 0' ile aynı renk)", ["0", true], async () => renk.bos);
  await hucre("E17-2", "DEĞİŞMEZ neden varken rozet kırmızı", ["1", false], async () => renk.dolu);
  await hucre("SON", "DEĞİŞMEZ sayfa hatası yok", [], async () => hatalar);
} finally {
  await browser.close();
  await server.close();
}
process.exit(bitir());
