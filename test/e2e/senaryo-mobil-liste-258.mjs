// 2.5.8 iş 18/1 EKRANDAN — telefonda bütün cariler ve bütün stok (docs/devir/2.5.8-GOREVLER/D1-mobil.md; client/mobil/app.js). Kullanıcı (AYNEN): "mobilde cari tıklanınca
// ekrana en fazla 50 cari yükleniyor, kalan cari gelmiyor. bunu düzeltelim 2.5.8 de."; S-258-2 = A: "Stok da düzeltilsin".
// Telefon boyutu (390×844, dokunmatik, iPhone imzası), gerçek kaydırma ve dokunuş. Beklenen her adımda masaüstü API'sinden okunur (adlar, sırayla).
//   L1 Cari: açılışta 50; kaydırdıkça devamı kendiliğinden gelir; dipte 230 cari = API; sayı "50 / 230 kayıt" → "230 kayıt"; aynı sayfa iki kez istenmez.
//   L2 Stok: 60 ürün = API (kritik ürün başta); düğme "Daha Fazla Göster · 10 ürün daha".
//   L3 kaydırırken araya cari girer, yüklenen kısımdan cari çıkar: satır atlanmaz, yinelenmez.
//   L4 arama: telefonla bulunur; 50'den çok sonucun devamı kaydırınca gelir; silinince liste döner.
//   L5 geciken devam yanıtı: beklerken arama yazılır / Stok'a geçilir / şirket değişir → eski satırlar yeni ekrana yazılmaz.
//   L6 bağlantı kopar: satırlar kalır, ileti çıkar, düğme durur; bağlantı gelince düğmeyle sürer; kopan aramada Yeniden Dene.
//   L7 görünüm: düğme ve sayı tek satırda, düğme mobil düğmelerle aynı yazı ve yükseklikte, alt menünün altında kalmaz, yatay taşma yok.
//   L8 (18/3) 120. cari → kart → tahsilat → ← Listeye Dön: aynı satırlar, aynı yer, yeni bakiye = API; aramayla açılan karttan dönünce arama durur; ↻ baştan açar.
// Çıkış: "N geçti, M kaldı" (kaldıysa 1). Ekran görüntüleri EKRAN_DIR (varsayılan test/e2e/artifacts/senaryo-mobil-liste-258).
import { mkdirSync, mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright";
import { CURRENT, bootVersion } from "../guvenilirlik/surumler.mjs";
import { ADMIN_PASSWORD } from "../helpers.mjs";

const root = mkdtempSync(path.join(tmpdir(), "senaryo-mobil-liste-258-"));
const shots = process.env.EKRAN_DIR || path.join(path.dirname(fileURLToPath(import.meta.url)), "artifacts", "senaryo-mobil-liste-258");
mkdirSync(shots, { recursive: true });
const IPHONE = "Mozilla/5.0 (iPhone; CPU iPhone OS 17_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.5 Mobile/15E148 Safari/604.1";
const must = async (label, promise) => {
  const res = await promise;
  if (res.status !== 200) throw new Error(`${label}: ${res.status} ${JSON.stringify(res.data).slice(0, 300)}`);
  return res.data;
};
const no = n => String(n).padStart(3, "0");

const server = await bootVersion(CURRENT, { dataDir: path.join(root, "data"), backupDir: path.join(root, "backups"), env: { HUKUK_LICENSE_URL: "http://127.0.0.1:9" } });
const api = await server.login();

let passed = 0;
let failed = 0;
const ok = (cond, what) => {
  if (cond) passed += 1;
  else failed += 1;
  console.log(`  ${cond ? "✓" : "✗"} ${what}`);
  return Boolean(cond);
};
let page = null;
const shot = name => page?.screenshot({ path: path.join(shots, `mobil-liste-258-${name}.png`) }).catch(() => null);
const step = async (title, fn) => {
  console.log(`\n■ ${title}`);
  try {
    await fn();
  } catch (error) {
    ok(false, `adım yarıda kaldı: ${String(error?.message || error).split("\n")[0]}`);
    await shot(`hata-${title.slice(0, 2)}`);
  }
};

// ---------- Veri: programın kendi API'si (Excel'den cari yükleme ve stok kartı) ----------
await must("cariler", api.post("/api/workspace/accounts/import", { matrix: [["Cari No", "Ad Soyad / Unvan"], ...Array.from({ length: 229 }, (_, i) => [String((i + 1) * 10), `Örnek Cari ${no(i + 1)}`])], headerAt: 0, roles: { 0: "seq", 1: "name" }, type: "customer", mode: "skip" }));
await must("telefonlu cari", api.post("/api/workspace/accounts", { name: "Telefonlu Cari", type: "customer", refNo: "2300", phone: "0500 111 22 33" }));
for (let i = 1; i <= 60; i += 1) await must("ürün", api.post("/api/workspace/stock", { name: `Örnek Ürün ${no(i)}`, unit: "Adet", unitPrice: "5", openingQty: String(i), openingPay: "none", ...(i === 57 ? { minQty: "100" } : {}) }));
const second = (await must("ikinci şirket", api.post("/api/companies", { name: "Mobil İkinci Şirket" }))).company;
const cariler = async (q = "") => (await must("masaüstü cari listesi", api.get(`/api/workspace/accounts?limit=5000${q ? `&q=${encodeURIComponent(q)}` : ""}`))).accounts;
const urunler = async () => (await must("masaüstü stok listesi", api.get("/api/workspace/stock?limit=5000"))).items;
const adlari = liste => liste.map(o => o.name);

const browser = await chromium.launch();
const phone = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, userAgent: IPHONE, locale: "tr-TR" });
page = await phone.newPage();
const pageErrors = [];
page.on("pageerror", error => pageErrors.push(String(error?.message || error)));
const istekler = [];
page.on("request", request => {
  if (/\/api\/mobil\/(accounts|stock)\?/.test(request.url())) istekler.push(request.url().replace(/^.*\/mobil/, "").replace(/[?&]company=[^&]*/, ""));
});

const ekran = () => page.$$eval("#content .list-item strong", rows => rows.map(row => row.textContent.trim()));
const sayi = async () => ((await page.textContent("[data-count]")) || "").trim();
const DUGME = '#content [data-action="more"]';
const dugme = async () => ((await page.$(DUGME)) ? (await page.textContent(DUGME)).trim() : "");
const ayni = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const bekleSatir = (kosul, deger) => page.waitForFunction(([k, n]) => { const s = document.querySelectorAll("#content .list-item").length; return k === ">" ? s > n : s === n; }, [kosul, deger], { timeout: 15000 });
const tapNav = async name => {
  await page.tap(`.bottom-nav [data-nav="${name}"]`);
  await page.waitForSelector("#content .list-bar", { timeout: 15000 });
};
const dibeIn = () => page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
/** Dibe iner, yeni satırlar gelene dek bekler. */
const devam = async () => {
  const once = (await ekran()).length;
  await dibeIn();
  await bekleSatir(">", once);
};
const sonunaKadar = async () => {
  for (let i = 0; i < 40 && (await page.$(DUGME)); i += 1) {
    await dibeIn();
    await page.waitForTimeout(150);
  }
};
const ara = async metin => {
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.tap("#list-search");
  await page.fill("#list-search", "");
  for (const harf of metin) await page.keyboard.type(harf, { delay: 45 });
  await page.waitForFunction(() => document.querySelector("[data-count]").textContent !== "Aranıyor…", null, { timeout: 15000 });
};

await page.goto(`${server.base}/mobil/`);
await page.waitForSelector("#login-form", { state: "visible" });
await page.fill("#username", "admin");
await page.fill("#password", ADMIN_PASSWORD);
await page.tap("#login-submit");
await page.waitForSelector("#content .summary-grid", { timeout: 15000 });

await step("L1 Cari: kaydırdıkça devamı gelir, dipte hepsi masaüstüyle aynı", async () => {
  const hepsi = adlari(await cariler());
  ok(hepsi.length === 230, `ön koşul: 230 cari (${hepsi.length})`);
  istekler.length = 0;
  await tapNav("accounts");
  await page.waitForTimeout(400);
  ok(ayni(await ekran(), hepsi.slice(0, 50)), `açılışta ilk 50 (${(await ekran()).length})`);
  ok((await sayi()) === "50 / 230 kayıt", `sayı “${await sayi()}”`);
  ok((await dugme()) === "Daha Fazla Göster · 180 cari daha", `düğme “${await dugme()}”`);
  await devam();
  ok(ayni((await ekran()).slice(0, 100), hepsi.slice(0, 100)), "ilk kaydırmada sonraki 50, sırayla");
  await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight / 2));
  await shot("01-liste-ortasi");
  await sonunaKadar();
  ok(ayni(await ekran(), hepsi), `dipte ${(await ekran()).length} cari = masaüstü (${hepsi.length}), sırayla`);
  ok((await sayi()) === "230 kayıt" && (await dugme()) === "", `sonunda “${await sayi()}”, düğme yok`);
  ok(new Set(istekler).size === istekler.length, `aynı sayfa iki kez istenmedi (${istekler.length} istek)`);
  await dibeIn();
  await shot("02-dip");
});

await step("L2 Stok: 60 ürünün 60'ı", async () => {
  const hepsi = adlari(await urunler());
  await page.route(/offset=/, route => route.abort());
  await tapNav("stock");
  await dibeIn();
  await page.waitForSelector("#toasts .toast.error");
  ok((await sayi()) === "50 / 60 ürün" && (await dugme()) === "Daha Fazla Göster · 10 ürün daha", `“${await sayi()}”, “${await dugme()}”`);
  await shot("03-dugmeli");
  await page.unroute(/offset=/);
  await page.tap(DUGME);
  await bekleSatir("=", 60);
  ok(ayni(await ekran(), hepsi) && hepsi[0] === "Örnek Ürün 057", `60 ürün = masaüstü; kritik ürün başta (${hepsi[0]})`);
  ok((await sayi()) === "60 ürün" && (await dugme()) === "", `sonunda “${await sayi()}”`);
});

await step("L3 kaydırırken araya cari girer, yüklenen kısımdan cari çıkar", async () => {
  await tapNav("accounts");
  await bekleSatir("=", 50);
  await must("araya giren", api.post("/api/workspace/accounts", { name: "Araya Giren", type: "customer", refNo: "15" }));
  await devam();
  let hepsi = await cariler();
  let ekranda = await ekran();
  ok(hepsi[1].name === "Araya Giren" && ayni(ekranda, adlari(hepsi).slice(0, ekranda.length)), `araya giren cari yerinde (${ekranda.length} satır, sırayla)`);
  for (const o of hepsi.slice(20, 23)) await must("cari silme", api.del(`/api/workspace/accounts/${o.id}`));
  await sonunaKadar();
  hepsi = await cariler();
  ekranda = await ekran();
  ok(ayni(ekranda, adlari(hepsi)), `silinenler gitti, atlanan ve yinelenen yok (${ekranda.length} = ${hepsi.length})`);
});

await step("L4 arama: telefonla bulunur, devamı da gelir, silinince liste döner", async () => {
  await ara("0500 111");
  ok(ayni(await ekran(), ["Telefonlu Cari"]) && (await sayi()) === "1 kayıt", `telefonla: ${(await ekran()).join(", ")} · ${await sayi()}`);
  await shot("04-arama");
  await ara("örnek cari 1");
  const bulunan = adlari(await cariler("örnek cari 1"));
  ok(bulunan.length > 50 && (await sayi()) === `50 / ${bulunan.length} kayıt`, `“örnek cari 1”: ${await sayi()}`);
  await sonunaKadar();
  ok(ayni(await ekran(), bulunan), `aramanın tamamı (${(await ekran()).length} = ${bulunan.length})`);
  ok((await page.inputValue("#list-search")) === "örnek cari 1", "arama kutusu yerinde");
  await ara("");
  ok(ayni(await ekran(), adlari(await cariler()).slice(0, 50)), "arama silinince liste baştan");
});

await step("L5 geciken devam yanıtı yeni ekrana yazılmaz", async () => {
  const bekletilen = async () => {
    await tapNav("accounts");
    await bekleSatir("=", 50);
    let birak;
    const yolda = new Promise(tamam => {
      page.route(/accounts\?.*offset=/, async route => {
        const yanit = await route.fetch();
        tamam();
        await new Promise(coz => { birak = coz; });
        await route.fulfill({ response: yanit });
      }, { times: 1 });
    });
    await dibeIn();
    await yolda;
    await page.waitForTimeout(50);
    return async () => { birak(); await page.waitForTimeout(400); };
  };
  let birak = await bekletilen();
  await ara("Telefonlu");
  await birak();
  ok(ayni(await ekran(), ["Telefonlu Cari"]) && (await sayi()) === "1 kayıt", `arama sonucu değişmedi (${(await ekran()).length} satır)`);
  birak = await bekletilen();
  await tapNav("stock");
  await birak();
  ok((await ekran()).every(ad => ad.startsWith("Örnek Ürün")), "Stok ekranında yalnız ürün");
  birak = await bekletilen();
  const ilk = await page.inputValue("#company");
  await page.selectOption("#company", second.id);
  await page.waitForSelector("#content .summary-grid", { timeout: 15000 });
  await birak();
  ok((await page.$$("#content .list-item")).length === 0 && Boolean(await page.$("#content .summary-grid")), "şirket değişince eski liste gelmez");
  await tapNav("accounts");
  ok((await sayi()) === "0 kayıt" && /Kayıt bulunamadı\./.test(await page.textContent("#content")), `öbür şirketin listesi boş (${await sayi()})`);
  await page.selectOption("#company", ilk);
  await page.waitForSelector("#content .summary-grid", { timeout: 15000 });
});

await step("L6 bağlantı kopar: satırlar kalır, düğmeyle sürer; kopan aramada Yeniden Dene", async () => {
  await tapNav("accounts");
  await bekleSatir("=", 50);
  await page.waitForFunction(() => !document.querySelector("#toasts .toast"), null, { timeout: 8000 });
  await page.route(/offset=/, route => route.abort());
  istekler.length = 0;
  await dibeIn();
  await page.waitForSelector("#toasts .toast.error");
  await page.waitForTimeout(500);
  ok((await ekran()).length === 50 && /bağlantı kurulamadı/.test(await page.textContent("#toasts")), "50 satır duruyor, ileti çıktı");
  ok(istekler.length === 1, `kendi kendine yinelemiyor (${istekler.length} istek)`);
  await page.unroute(/offset=/);
  await page.tap(DUGME);
  await bekleSatir(">", 50);
  ok(ayni((await ekran()).slice(0, 100), adlari(await cariler()).slice(0, 100)), "düğmeyle kaldığı yerden sürdü");
  await page.route(/[?&]q=/, route => route.abort());
  await ara("0500 111");
  ok((await dugme()) === "Yeniden Dene" && !/Kayıt bulunamadı/.test(await page.textContent("#content")), `kopan arama: “${await dugme()}”, 'bulunamadı' denmiyor`);
  await shot("05-kopan-arama");
  await page.unroute(/[?&]q=/);
  await page.tap(DUGME);
  await bekleSatir("=", 1);
  ok(ayni(await ekran(), ["Telefonlu Cari"]), "Yeniden Dene ile bulundu");
});

await step("L7 görünüm", async () => {
  await page.route(/offset=/, route => route.abort());
  await tapNav("accounts");
  await bekleSatir("=", 50);
  await dibeIn();
  await page.waitForTimeout(300);
  const olcu = await page.evaluate(sel => {
    const oku = el => { const s = getComputedStyle(el), r = el.getBoundingClientRect(); return { yazi: s.fontFamily, punto: s.fontSize, kalin: s.fontWeight, cerceve: s.borderTopWidth, kose: s.borderTopLeftRadius, top: r.top, bottom: r.bottom, left: r.left, right: r.right, height: r.height }; };
    const kart = document.querySelector("#content .list-card").getBoundingClientRect();
    const sayi = document.querySelector("[data-count]").getBoundingClientRect();
    return { dugme: oku(document.querySelector(sel)), menu: document.querySelector(".bottom-nav").getBoundingClientRect().top, kart: { left: kart.left, right: kart.right }, sayiBoy: sayi.height, tasma: document.documentElement.scrollWidth, ekran: window.screen.width };
  }, DUGME);
  await page.unroute(/offset=/);
  ok(olcu.dugme.height >= 44 && olcu.dugme.height < 60, `düğme tek satır ve dokunulabilir (${Math.round(olcu.dugme.height)} px)`);
  ok(olcu.dugme.bottom <= olcu.menu, `düğme alt menünün altında kalmıyor (${Math.round(olcu.dugme.bottom)} ≤ ${Math.round(olcu.menu)})`);
  ok(olcu.dugme.left > olcu.kart.left && olcu.dugme.right < olcu.kart.right, "düğme kartın içinde");
  ok(olcu.sayiBoy < 30, `sayı tek satırda (${Math.round(olcu.sayiBoy)} px)`);
  ok(olcu.tasma <= olcu.ekran, `yatay taşma yok (${olcu.tasma} ≤ ${olcu.ekran})`);
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.tap("#content .list-item");
  await page.waitForSelector('[data-action="back"]');
  const geri = await page.$eval('[data-action="back"]', el => { const s = getComputedStyle(el); return { yazi: s.fontFamily, punto: s.fontSize, kalin: s.fontWeight, cerceve: s.borderTopWidth, kose: s.borderTopLeftRadius }; });
  ok(Object.keys(geri).every(ad => geri[ad] === olcu.dugme[ad]), `Listeye Dön ile aynı görünüm (${geri.punto}, ${geri.kalin}, köşe ${geri.kose})`);
});

await step("L8 karttan Listeye Dön: kaldığı yer, arama ve yeni bakiye", async () => {
  await tapNav("accounts");
  await bekleSatir("=", 50);
  while ((await ekran()).length < 120) await devam();
  const hedef = (await cariler())[119];
  const satir = `#content [data-detail="accounts:${hedef.id}"]`;
  const yer = () => page.$eval(satir, el => Math.round(el.getBoundingClientRect().top));
  await page.$eval(satir, el => el.scrollIntoView({ block: "center" }));
  await page.waitForTimeout(400);
  const once = { satir: (await ekran()).length, yer: await yer() };
  istekler.length = 0;
  await page.tap(satir);
  await page.waitForSelector('[data-yazma="Tahsilat Gir"]');
  await page.tap('[data-yazma="Tahsilat Gir"]');
  await page.waitForSelector(".yz-sheet");
  await page.waitForTimeout(500);
  await page.fill('.yz-sheet [name="amount"]', "45,50");
  await page.tap('.yz-sheet [data-yz="submit"]');
  await page.waitForFunction(() => /kaydedildi/.test(document.querySelector("#toasts").textContent), null, { timeout: 15000 });
  const beklenen = new Intl.NumberFormat("tr-TR", { style: "currency", currency: "TRY" }).format((await cariler())[119].balance);
  await page.waitForFunction(tutar => document.querySelector("[data-detail-balance]")?.textContent === tutar, beklenen, { timeout: 15000 });
  await page.tap('[data-action="back"]');
  await page.waitForSelector(satir);
  ok((await ekran()).length >= once.satir && Math.abs((await yer()) - once.yer) <= 2, `aynı yer (${once.yer} → ${await yer()} px), ${(await ekran()).length} satır`);
  ok((await page.textContent(`${satir} .list-amount`)).startsWith(beklenen), `yeni bakiye ${beklenen}: “${await page.textContent(`${satir} .list-amount`)}”`);
  ok(istekler.every(yol => yol.includes("offset=")), `liste baştan istenmedi (${istekler.join(" ") || "istek yok"})`);
  await shot("06-listeye-don");
  await ara("örnek cari 1");
  const bulunan = (await ekran()).length;
  await page.tap("#content .list-item");
  await page.waitForSelector('[data-action="back"]');
  await page.tap('[data-action="back"]');
  await page.waitForSelector("#list-search");
  ok((await page.inputValue("#list-search")) === "örnek cari 1" && (await ekran()).length >= bulunan, "arama ve sonuçları yerinde");
  await tapNav("accounts");
  await bekleSatir("=", 50);
  ok((await page.inputValue("#list-search")) === "", "alt menü baştan açar");
});

ok(pageErrors.length === 0, `sayfa hatası yok (${pageErrors.join(" | ") || "—"})`);
await browser.close();
await server.close();
rmSync(root, { recursive: true, force: true });
console.log(`\n${passed} geçti, ${failed} kaldı`);
process.exit(failed ? 1 : 0);
