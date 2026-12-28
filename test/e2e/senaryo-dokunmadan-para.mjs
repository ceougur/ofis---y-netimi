// DOKUNMADAN KAYDET — 'para' payı (kullanıcı kararı 23.12.2026; docs/BAGIMSIZ-DOGRULAMA-PRENSIBI.md §2 2b): Cari, Taksitler, Çek / Senet, Banka, POS, Stok, Kasa, Maliyet Hesap Kartı ve İşlem Geçmişi'nin
// düzenleme pencereleri DOLU kayıtla açılır (her alan programın varsayılanından ve öbür alanlardan farklı; bugünün günü 08.10.2026 hiçbir alanda yok), hiçbir şeye dokunulmadan Kaydet'e basılır.
// Her adım İKİ TUR (ilk kayıtta yerine gelen varsayılan ikincide görünür). Bir turda:
//   1) veri tabanının ve programın bütün liste / kart yanıtlarının (bakiye, gecikmiş, kasa, stok, kart kalanı, banka bakiyesi) önceki hâli okunur;
//   2) pencere gerçek tıklamayla açılır; her kutunun KAYITTAKİ değeri gösterdiği denetlenir ('kutu'), beklenen değeri yazılmamış görünür kutular çıktıya "bakılmayan kutu" diye yazılır;
//   3) Kaydet; sorulmaması gereken soru, hata iletisi, kapanmayan pencere KIRMIZI;
//   4) veri tabanı farkı (dokunmadan-ortak.mjs: bütün tablolar, bütün sütunlar) boş, yanıtlar aynı.
// 'Düzelt' (banka fişi) ve 'Açılışı Düzelt' bilerek ters kayıt + yeni kayıt yazar: onlarda satır farkı yerine yeni işlemin form değerleri, fiş satırları, günü ve bütün bakiyeler karşılaştırılır.
// Veri programın kendi API'sinden kurulur; sunucu ve sayfa aynı sahte saatte (ders 13); lisans servisi ölü adres (ders 30); pencere seçicisi en üstteki görünür pencere (ders 39).
// Kartlar programın kendi açma işleviyle (HOF.accounts.open … — listedeki satır tıklamasının çağırdığı işlev) açılır; düzenleme penceresi ve Kaydet gerçek tıklama.
// Çalıştırma: node test/e2e/senaryo-dokunmadan-para.mjs   (YALNIZ=<adım>[,<adım>] yalnız o adımlar; TEK=1 tek tur; DEPO=<klasör> başka sürümün koduyla). Çıkış: "N geçti, M kaldı" (kaldıysa 1).
import fs, { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { chromium } from "playwright";
import { bireBir, fark, farkSatirlari, oku } from "./dokunmadan-ortak.mjs";

process.env.HUKUK_LICENSE_URL ||= "http://127.0.0.1:9";
const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = process.env.DEPO ? path.resolve(process.env.DEPO) : path.resolve(HERE, "..", "..");
const imp = rel => import(pathToFileURL(path.join(ROOT, rel)).href);
const { installPageClock, ADMIN_PASSWORD } = await imp("test/helpers.mjs");
const { CURRENT, bootVersion } = await imp("test/guvenilirlik/surumler.mjs");
const YALNIZ = new Set(String(process.env.YALNIZ || "").split(",").map(item => item.trim()).filter(Boolean));
const TUR = process.env.TEK ? 1 : 2;
const OUT = process.env.EKRAN_DIR || path.join(HERE, "artifacts", "senaryo-dokunmadan-para");
fs.rmSync(OUT, { recursive: true, force: true });
fs.mkdirSync(OUT, { recursive: true });
const basladi = Date.now();

const root = mkdtempSync(path.join(tmpdir(), "destekofis-dokunmadan-para-"));
// Üretimdeki gibi: kayıt tahsilatı ve Tablodan Aktar kapalı (ders 14).
const server = await bootVersion(CURRENT, { dataDir: path.join(root, "data"), backupDir: path.join(root, "backups"), now: { time: "2026-10-08T12:00:00+03:00", fixed: true }, legacyCasePayments: false, legacyTableTransfer: false });
const { app, base: BASE } = server;
const store = app.store;
const browser = await chromium.launch();
const errors = [];
let passed = 0;
let failed = 0;
const kirmizi = [];
let simdi = "";
const ok = (cond, what) => {
  if (cond) passed += 1;
  else (failed += 1), kirmizi.push(`${simdi}: ${what}`);
  console.log(`  ${cond ? "✓" : "✗"} ${what}`);
  return Boolean(cond);
};
const must = async (label, promise) => {
  const res = await promise;
  if (res.status !== 200) throw new Error(`${label}: ${res.status} ${JSON.stringify(res.data).slice(0, 400)}`);
  return res.data;
};
const W = "/api/workspace";
const B = `${W}/bank`;
const api = await server.login();
let dakika = 0;
// Her kurulum yazımı ayrı dakikada (yazım sırası belli olsun); gün değişmez.
const tik = () => {
  dakika += 1;
  app.config.now.set(new Date(Date.parse("2026-10-08T06:00:00+03:00") + dakika * 20_000).toISOString());
};
const yaz = async (label, url, body) => (tik(), must(label, api.post(url, body)));
const MODAL = ".hof-modal-backdrop.is-visible";
const UST = `${MODAL}:nth-last-child(1 of ${MODAL})`;

// ---------- Tarayıcı ----------
let page = null;
let bekleyen = 0;
let yazimlar = [];
const kullaniciSayfasi = async (username, password) => {
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 1000 }, locale: "tr-TR" });
  const next = await ctx.newPage();
  next.setDefaultTimeout(15000);
  next.on("pageerror", error => errors.push(`${username}: ${error.message}`));
  const izlenen = request => /\/api\//.test(request.url()) && !/\/api\/(events|live)\b|stream/.test(request.url());
  next.on("request", request => izlenen(request) && (bekleyen += 1));
  next.on("requestfailed", request => izlenen(request) && (bekleyen -= 1));
  next.on("requestfinished", async request => {
    if (!izlenen(request)) return;
    bekleyen -= 1;
    if (request.method() === "GET" || /client-state|heartbeat|presence|preview|onizle|expiry-notice/.test(request.url())) return;
    const response = await request.response().catch(() => null);
    const govde = await response?.text().catch(() => "");
    yazimlar.push({ yol: `${request.method()} ${new URL(request.url()).pathname}`, durum: response?.status() || 0, ileti: response?.status() === 200 ? "" : String(govde).slice(0, 240), govde: request.postData() || "" });
  });
  await installPageClock(next, app.config.now);
  await next.goto(`${BASE}/`);
  await next.fill("#hof-auth input[name=username]", username);
  await next.fill("#hof-auth input[name=password]", password);
  await Promise.all([next.waitForEvent("load"), next.click('#hof-auth button[type="submit"]')]);
  await next.waitForSelector("#hof-sidecard", { timeout: 60000 });
  bekleyen = 0;
  return next;
};
const bekle = ms => page.waitForTimeout(ms);
// Bekleyen istek kalmayana ve ekran oturana kadar (seçiciler, POS satırı, taksit kartı seçenekleri arkadan gelir).
const otur = async () => {
  for (let i = 0, sakin = 0; i < 80 && sakin < 4; i += 1) {
    await bekle(70);
    sakin = bekleyen <= 0 ? sakin + 1 : 0;
  }
  bekleyen = Math.max(0, bekleyen);
};
let shotNo = 0;
const shot = async name => {
  shotNo += 1;
  await page.screenshot({ path: path.join(OUT, `${String(shotNo).padStart(2, "0")}-${name}.png`) }).catch(() => null);
};
const metin = sel => page.$eval(sel, node => node.innerText.replace(/\s+/g, " ").trim()).catch(() => "");
const kapat = async () => {
  for (let i = 0; i < 8 && (await page.$(MODAL)); i += 1) {
    const evet = await page.$(`${UST} [data-answer="yes"]`);
    if (evet && /Kaydedilmemiş Değişiklik/.test(await metin(UST))) await evet.click().catch(() => null);
    else await page.keyboard.press("Escape");
    await bekle(180);
  }
};

// ---------- Karşılaştırma ----------
const SAYAC = new Set(["updatedAt", "updatedBy", "updatedByName", "version", "rev", "serverTime", "generatedAt", "at"]);
const yaprak = (value, yol = "", out = new Map()) => {
  if (Array.isArray(value)) value.forEach((item, index) => yaprak(item, `${yol}[${item?.id || index}]`, out));
  else if (value && typeof value === "object") for (const [key, item] of Object.entries(value)) SAYAC.has(key) || yaprak(item, `${yol}.${key}`, out);
  else out.set(yol, value);
  return out;
};
const GORUNUM = [`${W}/accounts?status=all&limit=500`, `${W}/plans?status=all&limit=500`, `${W}/stock?limit=500`, `${W}/cash?from=2026-01-01&to=2026-12-31`, `${W}/cheques?direction=in&status=all&limit=200`, `${W}/cheques?direction=out&status=all&limit=200`, `${B}/accounts?status=all`, `${B}/pos`, `${B}/pos/calendar?month=2026-10`, `${B}/sub-trial`];
/** Programın gösterdiği sayılar: liste yanıtları + bakılan kayıtların kartları (bakiye, gecikmiş, kapama, stok, kart kalanı). */
async function gorunum(kartlar = []) {
  const out = new Map();
  for (const url of [...GORUNUM, ...kartlar]) {
    const res = await api.get(url);
    if (res.status !== 200) out.set(`${url} durum`, res.status);
    else yaprak(res.data, url.replace(/^\/api\/workspace\//, "").replace(/\?.*$/, ""), out);
  }
  return out;
}
const gorunumFarki = (once, sonra) => {
  const out = [];
  for (const key of new Set([...once.keys(), ...sonra.keys()])) if (once.get(key) !== sonra.get(key)) out.push(`${key}: ${JSON.stringify(once.get(key))} → ${JSON.stringify(sonra.get(key))}`);
  return out;
};
// Kritik stok uyarısı her kullanıcıya günde bir kez gösterilir; gösterildiği gün settings'e `stock.alertNotified.<kullanıcı>` diye yazılır. Pencereyle ilgisi yok: arka planda, herhangi bir
// adımın ortasında yazılabilir. Yalnız bu anahtar karşılaştırma dışıdır; settings'in öbür satırları (Banka Ayarları dahil) denetlenir.
const veriOku = () => {
  const veri = oku(store);
  veri.set("settings", (veri.get("settings") || []).filter(row => !String(row.key).startsWith("stock.alertNotified.")));
  return veri;
};
const sayi = value => {
  let raw = String(value ?? "").replace(/[₺\s]/g, "");
  if (raw.includes(",")) raw = raw.replace(/\./g, "").replace(",", ".");
  else if (/^\d{1,3}(\.\d{3})+$/.test(raw)) raw = raw.replace(/\./g, "");
  return raw === "" ? NaN : Number(raw);
};
const kutulariOku = sel =>
  page.$$eval(`${sel} [name], ${sel} [data-set]`, nodes =>
    nodes.map(node => {
      const box = node.closest(".hof-field, .hof-check, .hof-bank-set-item") || node;
      return { ad: node.name || node.dataset.set, deger: node.type === "checkbox" ? node.checked : node.value ?? "", gorunur: node.type !== "hidden" && box.getClientRects().length > 0, etiket: (box.querySelector("span, label")?.textContent || "").trim().slice(0, 40), pasif: node.disabled };
    }),
  );
const uyar = (kutu, beklenen) => (typeof beklenen === "number" ? sayi(kutu.deger) === beklenen : typeof beklenen === "boolean" ? kutu.deger === beklenen : beklenen instanceof RegExp ? beklenen.test(String(kutu.deger)) : String(kutu.deger).replace(/\r\n/g, "\n") === String(beklenen));

/**
 * Bir düzenleme penceresi: ac() pencereyi tıklayarak açar; kutu = { ad: kayıttaki değer }; kartlar = sayıları ayrıca okunacak uçlar; kaydet = Kaydet düğmesi; sorular = beklenen onay başlıkları;
 * izin = dokunmadan-ortak izinleri; karsilastir({ once, sonra }) verilirse satır farkı yerine o çalışır (Düzelt / Açılışı Düzelt).
 * bilinen = [1. kayıt, 2. kayıt]: bu sürümde düzeltilmeyen, 2.5.5 listesinde duran davranış — { neden, kutu, db, sayi, islem: [desen] (bire bir), ret: desen (kaydedilmiyor) }. Düzelince adım kırmızı
 * olur ve işaret silinir.
 */
async function pencere(ad, { ac, kutu = {}, kartlar = [], kaydet = 'button[type="submit"]', form = `${UST} form`, sorular = [], izin = {}, karsilastir = null, dokun = null, kapanir = true, tur = TUR, bilinen = [] } = {}) {
  for (let no = 1; no <= tur; no += 1) {
    const on = `${ad} (${no}. kayıt)`;
    const bil = bilinen[no - 1] || null;
    const nedeni = bil ? `BİLİNEN, 2.5.5'te düzelir (${bil.neden})` : "";
    await kapat();
    const beklenen = typeof kutu === "function" ? await kutu() : kutu;
    const once = veriOku();
    const gorOnce = await gorunum(typeof kartlar === "function" ? kartlar() : kartlar);
    yazimlar = [];
    await ac();
    await page.waitForSelector(`${form} ${kaydet}`, { state: "visible" });
    await otur();
    const kutular = await kutulariOku(form);
    if (no === 1) await shot(simdi);
    const yanlis = [];
    for (const [isim, deger] of Object.entries(beklenen)) {
      const bulunan = kutular.filter(item => item.ad === isim);
      if (!bulunan.length) yanlis.push(`${isim}: kutu yok (kayıtta ${JSON.stringify(deger)})`);
      else if (!bulunan.some(item => uyar(item, deger))) yanlis.push(`${isim}: kutuda ${JSON.stringify(bulunan[0].deger)}, kayıtta ${deger instanceof RegExp ? deger : JSON.stringify(deger)}`);
    }
    ok(bireBir(yanlis, bil?.kutu), `${on}: ${bil?.kutu ? `${nedeni}: yalnız ${bil.kutu.length} kutu farklı` : `kutular kayıttaki değeri gösteriyor (${Object.keys(beklenen).length} kutu)`}${yanlis.length ? ` — ${yanlis.join("; ")}` : ""}`);
    const bakilmayan = kutular.filter(item => item.gorunur && !item.pasif && !(item.ad in beklenen)).map(item => `${item.ad}=${JSON.stringify(item.deger)}`);
    if (no === 1 && bakilmayan.length) console.log(`    [bakılmayan kutu] ${bakilmayan.join(", ")}`);
    if (dokun) await dokun();
    await page.click(`${form} ${kaydet}`);
    const sorulan = [];
    let hata = "";
    for (let i = 0; i < 100; i += 1) {
      await bekle(100);
      const evet = await page.$(`${UST} [data-answer="yes"]`);
      if (evet) {
        const baslik = await metin(`${UST} .hof-modal-title`);
        sorulan.push(`${baslik}: ${(await metin(`${UST} .hof-modal-text`)).slice(0, 220)}`);
        await evet.click().catch(() => null);
        await bekle(200);
        continue;
      }
      hata = await metin(`${form} .hof-form-error`);
      if (hata || (yazimlar.length && bekleyen <= 0 && (!kapanir || !(await page.$(`${form} ${kaydet}`))))) break;
      if (kapanir && i > 8 && bekleyen <= 0 && !(await page.$(`${form} ${kaydet}`))) break;
    }
    await otur();
    const beklenmeyen = sorulan.filter(item => !sorular.some(title => item.startsWith(title)));
    if (sorulan.length) console.log(`    [soru] ${sorulan.join(" | ")}`);
    ok(!beklenmeyen.length, `${on}: kaydederken soru çıkmadı${beklenmeyen.length ? ` — ${beklenmeyen.join(" | ")}` : ""}`);
    const red = yazimlar.filter(item => item.durum !== 200);
    if (bil?.ret) ok(bil.ret.test(hata), `${on}: ${nedeni}: kaydedilmiyor — formda: ${hata || "hata yok"}`);
    else ok(!hata && yazimlar.length > 0 && !red.length, `${on}: kaydedildi (${yazimlar.map(item => `${item.yol.replace(/[a-z]+-[0-9a-f-]{20,}/g, "…")} ${item.durum}`).join(", ") || "istek gitmedi"})${hata ? ` — formda: ${hata}` : ""}${red.length ? ` — ${red.map(item => item.ileti).join(" | ")}` : ""}`);
    const sonra = veriOku();
    const gorSonra = await gorunum(typeof kartlar === "function" ? kartlar() : kartlar);
    if (karsilastir) await karsilastir({ once, sonra, gorOnce, gorSonra, on, bil, nedeni });
    else {
      const satirlar = farkSatirlari(fark(once, sonra, { izin }));
      if (!ok(bireBir(satirlar, bil?.db), `${on}: ${bil?.db ? `${nedeni}: veri tabanında yalnız ${bil.db.length} fark` : "veri tabanında hiçbir bilgi değişmedi"}${satirlar.length ? ` — ${satirlar.slice(0, 12).join(" ; ")}` : ""}`)) console.log(`    [gönderilen] ${yazimlar.map(item => item.govde).join(" | ").slice(0, 900)}`);
      const sayilar = gorunumFarki(gorOnce, gorSonra);
      const sayiTamam = typeof bil?.sayi === "function" ? bil.sayi(sayilar) : bireBir(sayilar, bil?.sayi);
      ok(sayiTamam, `${on}: ${bil?.sayi ? `${nedeni}: ekranda yalnız bu ${sayilar.length} fark` : "ekrandaki sayılar aynı"}${sayilar.length ? ` — ${sayilar.slice(0, 10).join(" ; ")}` : ""}`);
    }
  }
  await kapat();
}
const adim = async (ad, baslik, fn) => {
  if (YALNIZ.size && !YALNIZ.has(ad)) return;
  simdi = ad;
  console.log(`\n■ ${ad} — ${baslik}`);
  try {
    await fn();
  } catch (error) {
    failed += 1;
    kirmizi.push(`${ad}: beklenmeyen hata: ${error.message.slice(0, 300)}`);
    console.log(`  ✗ beklenmeyen hata: ${error.stack || error.message}`);
    await shot(`hata-${ad}`);
  }
};

// ---------- Kurulum yardımcıları (programın API'si) ----------
const cari = async (name, more = {}) => (await yaz(`cari ${name}`, `${W}/accounts`, { name, type: "customer", registeredOn: "2026-07-21", country: "Türkiye", ...more })).id;
const hareket = async (accountId, body) => (await yaz("cari hareketi", `${W}/accounts/${accountId}/entries`, body)).entryId;
const kartAc = async (accountId, body) => (await yaz("taksit kartı", `${W}/plans`, { accountId, registeredOn: "2026-08-04", mode: "auto", count: 3, firstDue: "2026-08-27", ...body })).id;
const kartTahsil = async (planId, body) => {
  const once = new Set(store.all("SELECT id FROM plan_entries WHERE plan_id = ?", planId).map(row => row.id));
  await yaz("taksit hareketi", `${W}/plans/${planId}/entries`, body);
  return store.all("SELECT id FROM plan_entries WHERE plan_id = ?", planId).find(row => !once.has(row.id)).id;
};
const satis = async (accountId, issueDate, qty, payment, more = {}) => (await yaz("satış faturası", `${W}/invoices`, { scenario: "goods_sale", accountId, issueDate, lines: [{ name: "Mal", qty, unitPrice: 250, vatRate: 20 }], payment, ...more })).id;
const kalemler = id => store.all("SELECT id, seq, due_date AS vade, amount AS tutar, note FROM plan_items WHERE plan_id = ? ORDER BY due_date, seq", id);
const satirOku = (table, id) => ({ ...store.get(`SELECT * FROM ${table} WHERE id = ?`, id) });
const cariKarti = id => `${W}/accounts/${id}`;
const taksitKarti = id => `${W}/plans/${id}`;
// ---------- Kart açma (programın kendi açma işlevi) + düzenleme düğmesine gerçek tıklama ----------
const CARI = `${MODAL} .hof-accounts-modal`;
const cariAc = async id => {
  await page.evaluate(value => void window.HOF.accounts.open(value), id);
  await page.waitForSelector(`${MODAL} [data-accounts] .hof-plan-title`, { timeout: 15000 });
  await otur();
};
const cariDuzenle = id => async () => {
  await cariAc(id);
  await page.click(`${MODAL} [data-accounts] [data-act="edit"]`);
};
const hareketDuzelt = (accountId, entryId) => async () => {
  await cariAc(accountId);
  await page.click(`${MODAL} [data-accounts] [data-edit-entry="${entryId}"]`);
};
const taksitAc = async id => {
  await page.evaluate(value => void window.HOF.plans.open(value), id);
  await page.waitForSelector(`${MODAL} [data-plans] .hof-plan-title`, { timeout: 15000 });
  await otur();
};
const taksitTikla = (planId, secici) => async () => {
  await taksitAc(planId);
  await page.click(`${MODAL} [data-plans] ${secici}`);
};
const cekDuzenle = id => async () => {
  await page.evaluate(value => void window.HOF.cheques.open({ id: value }), id);
  await page.waitForSelector(`${MODAL} [data-cheques] [data-act="edit"]`);
  await otur();
  await page.click(`${MODAL} [data-cheques] [data-act="edit"]`);
};
const cekEylemi = (id, eylem) => async () => {
  await page.evaluate(value => void window.HOF.cheques.open({ id: value }), id);
  await page.waitForSelector(`${MODAL} [data-cheques] [data-action="${eylem}"]`);
  await otur();
  await page.click(`${MODAL} [data-cheques] [data-action="${eylem}"]`);
};
const BANKA = `${MODAL} .hof-bank-modal`;
const bankaHesabi = (id, secici) => async () => {
  await page.evaluate(value => void window.HOF.bank.openAccount(value), id);
  await page.waitForSelector(`${BANKA} ${secici}`);
  await otur();
  await page.click(`${BANKA} ${secici}`);
};
const bankaIslemi = (id, act) => async () => {
  await page.evaluate(value => void window.HOF.bank.openEvent(value), id);
  await page.waitForSelector(`${BANKA} [data-act="${act}"]`);
  await otur();
  await page.click(`${BANKA} [data-act="${act}"]`);
};
const stokTikla = (itemId, secici) => async () => {
  await page.evaluate(value => void window.HOF.stock.open(value), itemId);
  await page.waitForSelector(`${MODAL} [data-stock] .hof-plan-title`);
  await otur();
  await page.click(`${MODAL} [data-stock] ${secici}`);
};
const kasaTikla = secici => async () => {
  await page.click("#hof-sidecard [data-action=cash]");
  await page.waitForSelector(`${MODAL} [data-kpis]`);
  await otur();
  await page.click(`${MODAL} [data-period="year"]`).catch(() => null);
  await otur();
  await page.click(`${MODAL} ${secici}`);
};

try {
  // ---------- Ortak kurulum ----------
  await must("kurulum sihirbazı", api.post(`${B}/setup/dismiss`, {}));
  const isaret = { useCard: true, useCheque: true, useNote: true, usePos: true };
  const hesap = (label, body) => yaz(label, `${B}/accounts`, body);
  const ziraat = await hesap("Ziraat", { bankName: "Ziraat Bankası", name: "Ana TL", kind: "demand", code: "ZIR-TL", ...isaret, opening: { date: "2026-07-13", amount: "91.000", confirmed: true } });
  const garanti = await hesap("Garanti", { bankName: "Garanti BBVA", name: "Ticari TL", kind: "commercial", code: "GAR-TL", iban: "TR330006100519786457841326", branchName: "Meram Şubesi", branchCode: "0417", accountNo: "6299001", description: "Tahsilat hesabı", negativePolicy: "block", showOnInvoice: true, ...isaret, useNote: false, opening: { date: "2026-07-14", amount: "72.345,67", confirmed: true } });
  const kmh = await hesap("KMH", { bankName: "Akbank", name: "KMH Hesabı", kind: "demand", code: "AKB-KMH", creditLimit: "55.500", useCard: false, useCheque: false, useNote: true, usePos: false, description: "Eksi açılışlı", opening: { date: "2026-07-15", amount: "-4.321,09", confirmed: true } });
  const vadeli = await hesap("vadeli", { bankName: "Halkbank", name: "Vadeli Mevduat", kind: "time", code: "HLK-VD", branchName: "Selçuklu", description: "32 gün", opening: { date: "2026-07-16", amount: "15.000", confirmed: true } });
  const kredi = await hesap("kredi", { bankName: "Garanti BBVA", name: "İşletme Kredisi", kind: "loan", code: "GAR-KR", creditLimit: "250.000", description: "36 ay", opening: { date: "2026-07-17", amount: "0", confirmed: true } });
  const pasifHesap = await hesap("pasif olacak", { bankName: "Vakıfbank", name: "Eski Hesap", kind: "demand", code: "VAK-ESKI", ...isaret, opening: { date: "2026-07-18", amount: "9.000", confirmed: true } });
  const kartTanimla = (label, body) => yaz(label, `${B}/accounts`, { kind: "card", ...body });
  const kart1 = await kartTanimla("kart 1", { parentId: ziraat.id, name: "World", cardLast4: "1234", creditLimit: "40.000", statementDay: 7, dueDay: 17, opening: { date: "2026-07-19", amount: "0", confirmed: true } });
  const kart2 = await kartTanimla("kart 2", { parentId: garanti.id, name: "Bonus", cardLast4: "5678", creditLimit: "61.500", statementDay: 23, dueDay: 4, code: "GAR-BONUS", negativePolicy: "off", description: "Ortak kart", opening: { date: "2026-07-20", amount: "2.750,40", confirmed: true } });
  const saglayici = await cari("Ödeme Kuruluşu A.Ş.", { type: "supplier" });
  const posAc = async (label, body) => (await yaz(label, `${B}/pos`, body)).pos;
  const pos1 = await posAc("POS 1", { name: "Ziraat Fiziki POS", bankAccountId: ziraat.id, kind: "physical", providerKind: "bank", tax: "bsmv_incl", valorRule: "business", valorDays: 1, validFrom: "2026-07-22", rates: [{ installments: 1, rate: "1,5" }, { installments: 6, rate: "4" }] });
  const pos2 = await posAc("POS 2", { name: "Sanal POS", bankAccountId: garanti.id, kind: "virtual", merchantNo: "UY-778", terminalNo: "T-19", providerKind: "payment_institution", tax: "vat_excl", providerAccountId: saglayici, valorRule: "calendar", valorDays: 11, installmentPayout: "single", blockDays: 13, provisionDays: 2, refundCommission: "proportional", settleMode: "manual", fixedFee: "1,25", description: "Site ödemeleri", validFrom: "2026-07-23", rates: [{ installments: 1, rate: "2,35" }, { installments: 3, rate: "5,75", valorDays: 19 }] });
  const posEski = await posAc("pasif olacak POS", { name: "Eski POS", bankAccountId: ziraat.id, kind: "mobile", providerKind: "bank", tax: "bsmv_excl", valorRule: "calendar", valorDays: 40, validFrom: "2026-07-24", rates: [{ installments: 1, rate: "2" }, { installments: 3, rate: "3" }] });
  await yaz("kasa girişi", `${W}/cash`, { kind: "in", amount: "60.000", date: "2026-07-25", description: "Ortak koydu" });
  await yaz("üst grup", `${W}/plans/groups`, { name: "Kent Sitesi" });
  const gruplar = async () => JSON.stringify(await must("gruplar", api.get(`${W}/plans/groups`)));
  const grup = store.get("SELECT id FROM plan_groups WHERE name = 'Kent Sitesi'").id;
  await yaz("alt grup", `${W}/plans/groups`, { name: "B Blok", parentId: grup });
  const altGrup = store.get("SELECT id FROM plan_groups WHERE name = 'B Blok'").id;
  void gruplar;
  await must("kayıt", api.post(`${W}/records`, { values: { "DOSYA NO": "2026/417", BORÇLU: "Kayıtlı Kişi", ALACAKLI: "Deneme Ltd.", TELEFON: "0533 417 00 17" }, caseKey: "2026/417" }));
  await must("ikinci kayıt", api.post(`${W}/records`, { values: { "DOSYA NO": "2026/418", BORÇLU: "Öbür Kişi", ALACAKLI: "Deneme Ltd.", TELEFON: "0533 418 00 18" }, caseKey: "2026/418" }));
  await must("üçüncü kayıt", api.post(`${W}/records`, { values: { "DOSYA NO": "2026/419", BORÇLU: "Yetki Kişisi", ALACAKLI: "Deneme Ltd.", TELEFON: "0533 419 00 19" }, caseKey: "2026/419" }));
  const kayitKaynagi = (await must("kayıtlar", api.get(`${W}/records`)));
  void kayitKaynagi;

  page = await kullaniciSayfasi("admin", ADMIN_PASSWORD);

  const posEskiEtkin = () => store.get("SELECT status AS s FROM pos_terminals WHERE id = ?", posEski.id).s !== "active";
  // Adımlar tek başına da koşar (YALNIZ): hesap / POS yalnız istenen durumda değilse çevrilir.
  const durumaGetir = async (tablo, uc, id, status) => {
    if (store.get(`SELECT status AS s FROM ${tablo} WHERE id = ?`, id).s !== status) await must(`${uc} ${status}`, api.post(`${B}/${uc}/${id}/status`, { status }));
  };
  const hesapDurumu = (id, status) => durumaGetir("bank_accounts", "accounts", id, status);
  const posDurumu = (id, status) => durumaGetir("pos_terminals", "pos", id, status);
  // ==================== CARİ ====================
  await adim("cari-karti", "Cariyi Düzenle: her alanı dolu müşteri (iki telefon, vergi, IBAN, Vade Günü, ek alan, grup, kayıt bağı, açılışın vadesi)", async () => {
    const id = await cari("Dolu Müşteri Ltd. Şti.", {
      registeredOn: "2026-08-03", phone: "0532 111 22 33 / 0212 444 55 66", email: "muhasebe@dolu.example", address: "Atatürk Cad. No 7\nKat 2 Daire 5", groupId: grup, subgroupId: altGrup, note: "Ayın 20'sinden sonra arayın", fields: [{ label: "Plaka", value: "42 ABC 07" }, { label: "Yetkili", value: "Selin Hanım" }],
      partyKind: "company", taxNo: "4840847211", taxOffice: "Meram", district: "Meram", city: "Konya", postalCode: "42090", country: "Almanya", mersisNo: "0484084721100011", tradeRegistry: "55431", website: "https://dolu.example", iban: "TR330006100519786457841326", dueDays: 45,
      caseKey: "2026/417", caseTitle: "Kayıtlı Kişi", waOptOut: true, openingBalance: "1.234,56", openingSide: "debt", openingDueDate: "2026-09-11", openingExpectedDate: "2026-09-25",
    });
    const row = satirOku("accounts", id);
    await pencere("Cariyi Düzenle", { ac: cariDuzenle(id), kartlar: [cariKarti(id)], kutu: { name: "Dolu Müşteri Ltd. Şti.", type: "customer", refNo: row.ref_no, registeredOn: "2026-08-03", phone: "0532 111 22 33 / 0212 444 55 66", email: "muhasebe@dolu.example", address: "Atatürk Cad. No 7\nKat 2 Daire 5", groupId: grup, subgroupId: altGrup, note: "Ayın 20'sinden sonra arayın", partyKind: "company", taxNo: "4840847211", taxOffice: "Meram", district: "Meram", city: "Konya", postalCode: "42090", country: "Almanya", mersisNo: "0484084721100011", tradeRegistry: "55431", website: "https://dolu.example", iban: /^TR33\s?0006\s?1005\s?1978\s?6457\s?8413\s?26$/, dueDays: 45, caseKey: "2026/417", openingDueDate: "2026-09-11", openingExpectedDate: "2026-09-25", waOptOut: true } });
  });
  await adim("cari-karti-pasif", "Cariyi Düzenle: pasif tedarikçi (T.C. no, gerçek kişi, grupsuz) — pasif kalır; Tür Diğer olan cari", async () => {
    const id = await cari("Pasif Tedarikçi", { type: "supplier", registeredOn: "2026-08-05", phone: "0533 200 30 40", partyKind: "person", taxNo: "10000000146", taxOffice: "Selçuk", firstName: "Hasan", familyName: "Pasif", city: "Ankara", dueDays: 12, refNo: "T-0099" });
    await must("pasife al", api.put(cariKarti(id), { status: "passive" }));
    await pencere("Cariyi Düzenle (pasif)", { ac: cariDuzenle(id), kartlar: [cariKarti(id)], kutu: { name: "Pasif Tedarikçi", type: "supplier", refNo: "T-0099", registeredOn: "2026-08-05", phone: "0533 200 30 40", partyKind: "person", taxNo: "10000000146", taxOffice: "Selçuk", firstName: "Hasan", familyName: "Pasif", city: "Ankara", country: "Türkiye", dueDays: 12, waOptOut: false } });
    const diger = await cari("Diğer Türden Cari", { type: "other", registeredOn: "2026-08-06", openingBalance: "777", openingSide: "credit", openingDueDate: "2026-08-19" });
    await pencere("Cariyi Düzenle (Diğer, alacaklı açılış)", { ac: cariDuzenle(diger), kartlar: [cariKarti(diger)], kutu: { type: "other", registeredOn: "2026-08-06", openingDueDate: "2026-08-19", openingExpectedDate: "" }, tur: 1 });
  });
  await adim("cari-karti-ulke", "Cariyi Düzenle: Ülke'si boş cari (Excel'den, karttan ya da API'den açılan) — pencere boş alanı doldurmaz", async () => {
    const id = await cari("Ülkesi Boş Cari", { country: "", registeredOn: "2026-08-02", phone: "0535 200 30 41" });
    await pencere("Cariyi Düzenle (Ülke boş)", { ac: cariDuzenle(id), kartlar: [cariKarti(id)], kutu: { name: "Ülkesi Boş Cari", country: "", registeredOn: "2026-08-02" }, tur: 1, bilinen: [{ neden: "boş Ülke kutusu Türkiye diye açılıyor", kutu: [/^country: kutuda "Türkiye", kayıtta ""$/], db: [/^accounts\.country: "" → "Türkiye"$/], sayi: [/\.country: "" → "Türkiye"$/] }] });
  });
  await adim("hareket-borc-alacak", "Borç Yaz / Alacak Yaz / açılış satırının Düzelt'i: vade ve beklenen ödeme tarihi", async () => {
    const id = await cari("Borçlu Müşteri", { openingBalance: "640", openingSide: "debt", openingDueDate: "2026-08-21", openingExpectedDate: "2026-08-28" });
    const borc = await hareket(id, { kind: "debt", amount: "1.350,45", date: "2026-08-11", dueDate: "2026-11-24", expectedDate: "2026-12-02", note: "Eylül aidatı" });
    const alacak = await hareket(id, { kind: "credit", amount: "215,30", date: "2026-08-13", dueDate: "2026-10-29", expectedDate: "2026-11-05", note: "Fiyat farkı" });
    const acilis = store.get("SELECT id, date FROM account_entries WHERE account_id = ? AND is_opening = 1", id);
    const kartlar = [cariKarti(id)];
    await pencere("Borç Yaz düzelt", { ac: hareketDuzelt(id, borc), kartlar, kutu: { amount: 1350.45, kind: "debt", date: "2026-08-11", dueDate: "2026-11-24", expectedDate: "2026-12-02", note: "Eylül aidatı" } });
    await pencere("Alacak Yaz düzelt", { ac: hareketDuzelt(id, alacak), kartlar, kutu: { amount: 215.3, kind: "credit", date: "2026-08-13", dueDate: "2026-10-29", expectedDate: "2026-11-05", note: "Fiyat farkı" } });
    await pencere("Açılış satırı düzelt", { ac: hareketDuzelt(id, acilis.id), kartlar, kutu: { amount: 640, kind: "debt", date: acilis.date, dueDate: "2026-08-21", expectedDate: "2026-08-28" } });
  });
  await adim("hareket-tahsilat", "Tahsilat düzelt: nakit + kapanmış faturaya bağlı, havale (varsayılan olmayan hesap), hesabı pasif olmuş havale, hesapsız eski havale", async () => {
    const id = await cari("Tahsilat Müşterisi");
    const f1 = await satis(id, "2026-08-07", 2, { rest: "open", dueDate: "2026-08-31" });
    const f2 = await satis(id, "2026-08-08", 3, { rest: "open", dueDate: "2026-11-17" });
    void f1;
    const nakit = await hareket(id, { kind: "in", amount: "900", date: "2026-08-14", method: "cash", invoiceId: f2, note: "Elden, seçili fatura" });
    const havale = await hareket(id, { kind: "in", amount: "111,25", date: "2026-08-17", method: "bank", bankAccountId: garanti.id, note: "Garanti'ye geldi" });
    const eski = await hareket(id, { kind: "in", amount: "42,50", date: "2026-08-18", method: "bank", bankAccountId: pasifHesap.id, note: "Vakıfbank'a geldi" });
    const oncesi = await hareket(id, { kind: "in", amount: "33,10", date: "2026-07-09", method: "bank", bankAccountId: "none", note: "Açılıştan önce" });
    const kartlar = [cariKarti(id)];
    await pencere("Tahsilat (nakit, bağlı fatura)", { ac: hareketDuzelt(id, nakit), kartlar, kutu: { amount: 900, method: "cash", date: "2026-08-14", invoiceId: f2, note: "Elden, seçili fatura" } });
    await pencere("Tahsilat (havale)", { ac: hareketDuzelt(id, havale), kartlar, kutu: { amount: 111.25, method: "bank", bankAccountId: garanti.id, date: "2026-08-17", invoiceId: "", note: "Garanti'ye geldi" } });
    await must("Vakıfbank pasif", api.post(`${B}/accounts/${pasifHesap.id}/status`, { status: "passive" }));
    await pencere("Tahsilat (pasif hesaba havale)", { ac: hareketDuzelt(id, eski), kartlar, kutu: { amount: 42.5, method: "bank", bankAccountId: pasifHesap.id, date: "2026-08-18", note: "Vakıfbank'a geldi" } });
    await pencere("Tahsilat (hesapsız havale)", { ac: hareketDuzelt(id, oncesi), kartlar, kutu: { amount: 33.1, method: "bank", bankAccountId: "", date: "2026-07-09", note: "Açılıştan önce" } });
  });
  await adim("hareket-tahsilat-pos", "Tahsilat düzelt: POS (varsayılan olmayan POS, 3 taksit, provizyon, son 4 hane) ve POS'u sonradan pasife alınmış satış", async () => {
    const id = await cari("POS Müşterisi");
    await hareket(id, { kind: "debt", amount: "5.000", date: "2026-08-10", note: "Veresiye" });
    const satir = await hareket(id, { kind: "in", amount: "870,15", date: "2026-08-20", method: "card", posId: pos2.id, posInstallments: 3, authCode: "PRV771", cardLast4: "9043", note: "Üç çekim" });
    const altili = await hareket(id, { kind: "in", amount: "610", date: "2026-10-06", method: "card", posId: pos1.id, posInstallments: 6, authCode: "PRV772", cardLast4: "9044", note: "Altı çekim" });
    const eskiSatir = await hareket(id, { kind: "in", amount: "395,60", date: "2026-10-05", method: "card", posId: posEski.id, posInstallments: 3, authCode: "ESK118", cardLast4: "7712", note: "Eski POS'tan" });
    const kartlar = [cariKarti(id)];
    await pencere("Tahsilat (POS, 3 taksit)", { ac: hareketDuzelt(id, satir), kartlar, kutu: { amount: 870.15, method: "card", posId: pos2.id, posInstallments: "3", authCode: "PRV771", cardLast4: "9043", date: "2026-08-20", note: "Üç çekim" } });
    await pencere("Tahsilat (POS, 6 taksit)", { ac: hareketDuzelt(id, altili), kartlar, kutu: { amount: 610, method: "card", posId: pos1.id, posInstallments: "6", authCode: "PRV772", cardLast4: "9044", date: "2026-10-06" } });
    await must("POS 1 kuralı sonradan değişti", api.put(`${B}/pos/${pos1.id}`, { valorDays: 9, installmentPayout: "single" }));
    await must("POS 1 yeni oran", api.post(`${B}/pos/${pos1.id}/rates`, { validFrom: "2026-10-07", rates: [{ installments: 6, rate: "9" }] }));
    await pencere("Tahsilat (POS'un kuralı ve oranı satıştan sonra değişmiş)", { ac: hareketDuzelt(id, altili), kartlar, kutu: { posId: pos1.id, posInstallments: "6", authCode: "PRV772", cardLast4: "9044" }, tur: 1 });
    await must("Eski POS pasif", api.post(`${B}/pos/${posEski.id}/status`, { status: "passive" }));
    await pencere("Tahsilat (pasif POS, etkin iki POS var)", { ac: hareketDuzelt(id, eskiSatir), kartlar, kutu: { amount: 395.6, method: "card", posId: posEski.id, posInstallments: "3", authCode: "ESK118", cardLast4: "7712", date: "2026-10-05" } });
  });
  await adim("hareket-pasif-pos-tek", "Tahsilat düzelt: satışın POS'u pasif, geriye TEK etkin POS kalmış", async () => {
    const id = await cari("Pasif POS Müşterisi");
    await hareket(id, { kind: "debt", amount: "2.000", date: "2026-08-10", note: "Veresiye" });
    if (posEskiEtkin()) await must("Eski POS etkin", api.post(`${B}/pos/${posEski.id}/status`, { status: "active" }));
    const satir = await hareket(id, { kind: "in", amount: "480,20", date: "2026-10-02", method: "card", posId: posEski.id, posInstallments: 3, authCode: "ESK119", cardLast4: "6601", note: "Eski POS'tan, ay başı" });
    await must("Eski POS pasif", api.post(`${B}/pos/${posEski.id}/status`, { status: "passive" }));
    await must("POS 2 pasif", api.post(`${B}/pos/${pos2.id}/status`, { status: "passive" }));
    try {
      await pencere("Tahsilat (pasif POS, etkin tek POS var)", { ac: hareketDuzelt(id, satir), kartlar: [cariKarti(id)], kutu: { amount: 480.2, method: "card", posInstallments: "3", authCode: "ESK119", cardLast4: "6601", date: "2026-10-02" } });
    } finally {
      await must("POS 2 etkin", api.post(`${B}/pos/${pos2.id}/status`, { status: "active" }));
    }
  });
  await adim("hareket-odeme", "Ödeme düzelt: kredi kartı (ikinci kart), havale; Kredi Kartına İade; iade geri ödemesi; şüpheli müşteride 'Normal Cari Hesaba İşle'", async () => {
    const id = await cari("Ödeme Tedarikçisi", { type: "supplier" });
    await hareket(id, { kind: "credit", amount: "4.000", date: "2026-08-10", note: "Mal alındı" });
    const kartla = await hareket(id, { kind: "out", amount: "520,70", date: "2026-08-22", method: "card", bankAccountId: kart2.id, note: "Bonus ile" });
    const havale = await hareket(id, { kind: "out", amount: "305,05", date: "2026-08-23", method: "bank", bankAccountId: garanti.id, note: "EFT" });
    const iade = await hareket(id, { kind: "in", amount: "61,80", date: "2026-08-24", method: "card", cardRefund: true, bankAccountId: kart2.id, note: "Karta geri verdi" });
    const kartlar = [cariKarti(id)];
    await pencere("Ödeme (kredi kartı)", { ac: hareketDuzelt(id, kartla), kartlar, kutu: { amount: 520.7, method: "card", cardAccountId: kart2.id, date: "2026-08-22", note: "Bonus ile" } });
    await pencere("Ödeme (havale)", { ac: hareketDuzelt(id, havale), kartlar, kutu: { amount: 305.05, method: "bank", bankAccountId: garanti.id, date: "2026-08-23", note: "EFT" } });
    await pencere("Kredi Kartına İade", { ac: hareketDuzelt(id, iade), kartlar, kutu: { amount: 61.8, method: "card", cardRefund: true, cardAccountId: kart2.id, date: "2026-08-24" } });
    // İade geri ödemesi: satıştan iade faturasının bedeli müşteriye ödendi (refund_of).
    const musteri = await cari("İade Müşterisi");
    const fatura = await satis(musteri, "2026-08-09", 4, { rest: "open" });
    const satirId = (await must("fatura", api.get(`${W}/invoices/${fatura}`))).lines[0].id;
    await hareket(musteri, { kind: "in", amount: "1.200", date: "2026-08-12", method: "cash", invoiceId: fatura, note: "Peşin kapandı" });
    const iadeFaturasi = (await yaz("satıştan iade", `${W}/invoices`, { kind: "sale_return", accountId: musteri, originalId: fatura, issueDate: "2026-08-25", lines: [{ originLineId: satirId, qty: 1 }], payment: { cash: [] }, force: true })).id;
    const geri = await hareket(musteri, { kind: "out", amount: "300", date: "2026-08-26", method: "cash", refundOf: iadeFaturasi, note: "İade bedeli" });
    ok(satirOku("account_entries", geri).refund_of === iadeFaturasi, "kurulum: ödeme iadeye bağlı");
    await pencere("Ödeme (İade Geri Ödemesi)", { ac: hareketDuzelt(musteri, geri), kartlar: [cariKarti(musteri)], kutu: { amount: 300, method: "cash", date: "2026-08-26", invoiceId: iadeFaturasi, note: "İade bedeli" } });
  });
  // 2.5.5: kutu ve tür KAYITTAN gelir, carinin varsayılanından (Yakıt ve Ulaşım, 'hep işaretli') değil; varsayılan da değişmez.
  await adim("gider-odemesi", "Ödeme düzelt: Gider Ödemesi (Kira) ve eski işaretsiz ödeme — carinin varsayılanı Yakıt ve Ulaşım", async () => {
    const id = await cari("Gider Carisi", { type: "other" });
    const eski = await hareket(id, { kind: "out", amount: "480,60", date: "2026-08-20", method: "cash", note: "Karşılığı girilmemiş" });
    const kira = await hareket(id, { kind: "out", amount: "9.000", date: "2026-08-21", method: "bank", bankAccountId: garanti.id, note: "Ağustos kirası", expense: true, expenseCode: "rent" });
    await hareket(id, { kind: "out", amount: "350", date: "2026-08-22", method: "cash", expense: true, expenseCode: "fuel", expenseDefault: true });
    const kart = await must("kart", api.get(cariKarti(id)));
    ok(kart.expenseDefault === "fuel" && kart.entries.find(entry => entry.id === kira)?.expense?.code === "rent", "kurulum: varsayılan Yakıt ve Ulaşım, ödeme Kira");
    await pencere("Ödeme (Gider Ödemesi, Kira)", { ac: hareketDuzelt(id, kira), kartlar: [cariKarti(id)], kutu: { amount: 9000, method: "bank", bankAccountId: garanti.id, date: "2026-08-21", note: "Ağustos kirası", expense: true, expenseCode: "rent", expenseDefault: true } });
    await pencere("Ödeme (işaretsiz)", { ac: hareketDuzelt(id, eski), kartlar: [cariKarti(id)], kutu: { amount: 480.6, method: "cash", date: "2026-08-20", note: "Karşılığı girilmemiş", expense: false } });
  });
  await adim("alacak-nedeni", "Alacak Yaz düzelt: Neden İndirim / İskonto (müşteri)", async () => {
    const id = await cari("İskontolu Müşteri");
    await hareket(id, { kind: "debt", amount: "2.000", date: "2026-08-14", note: "Satış" });
    const iskonto = await hareket(id, { kind: "credit", amount: "175,25", date: "2026-08-15", note: "Yıl sonu iskontosu", reason: "discount" });
    await pencere("Alacak Yaz (İndirim / İskonto)", { ac: hareketDuzelt(id, iskonto), kartlar: [cariKarti(id)], kutu: { amount: 175.25, kind: "credit", reason: "discount", date: "2026-08-15", note: "Yıl sonu iskontosu" } });
  });
  await adim("hareket-pos-iadesi", "Ödeme düzelt: POS İadesi — Asıl POS İşlemi elle eski satışa bağlanmış (aynı cari, aynı POS, iki satış)", async () => {
    const id = await cari("POS İadesi Müşterisi");
    await hareket(id, { kind: "debt", amount: "2.000", date: "2026-08-05", note: "Veresiye" });
    const sat = async (amount, date, kod) => {
      const entry = await hareket(id, { kind: "in", amount, date, method: "card", posId: pos2.id, posInstallments: 3, authCode: kod, cardLast4: "1212" });
      return store.get("SELECT id FROM pos_sales WHERE event_id = ?", satirOku("account_entries", entry).event_id).id;
    };
    const eskiSatis = await sat("410", "2026-08-16", "ESKI1");
    const yeniSatis = await sat("420", "2026-08-26", "YENI1");
    const kartIstiyor = { neden: "POS İadesi satırı kredi kartı ödemesi gibi açılıyor; silip yeniden girilir", kutu: [/^posId: kutu yok/, /^posRefundOf: kutu yok/], ret: /^"Kredi Kartı" alanı boş bırakılamaz\.$/ };
    for (const [ad, satis_, tutar] of [["eski satış", eskiSatis, "115"], ["yeni satış", yeniSatis, "125"]]) {
      const iade = await hareket(id, { kind: "out", amount: tutar, date: "2026-08-29", method: "card", posId: pos2.id, posRefundOf: satis_, note: "Karta iade" });
      const kayitli = store.get("SELECT * FROM pos_sales WHERE event_id = ?", satirOku("account_entries", iade).event_id);
      ok(Object.values(kayitli).includes(satis_), `kurulum: iade ${ad} kaydına bağlı`);
      await pencere(`Ödeme (POS İadesi, ${ad})`, { ac: hareketDuzelt(id, iade), kartlar: [cariKarti(id)], kutu: { amount: Number(tutar), method: "card", date: "2026-08-29", posId: pos2.id, posRefundOf: satis_, note: "Karta iade" }, bilinen: [kartIstiyor, kartIstiyor] });
      // Pencerenin zorunlu tuttuğu Kredi Kartı kutusunda bir kart seçilip kaydedilirse de satır POS iadesi olarak kalmalı.
      if (await (async () => (await hareketDuzelt(id, iade)(), await otur(), Boolean(await page.$(`${UST} form [name="cardAccountId"]`))))())
        await pencere(`Ödeme (POS İadesi, ${ad}; zorunlu Kredi Kartı kutusunda kart seçilir)`, { ac: hareketDuzelt(id, iade), kartlar: [cariKarti(id)], tur: 1, dokun: () => page.selectOption(`${UST} form [name="cardAccountId"]`, kart2.id), bilinen: [{ neden: kartIstiyor.neden, ret: /POS tahsilatı ve POS iadesi banka hesabına bağlanmaz/ }] });
    }
  });
  await adim("hareket-supheli", "Şüpheli carisi: normal hesaba işlenen tahsilat, şüpheliden düşen tahsilat; şüpheli kapandıktan sonra da aynı", async () => {
    const id = await cari("Şüpheli Müşteri");
    await hareket(id, { kind: "debt", amount: "3.000", date: "2026-08-10", note: "Veresiye" });
    await yaz("şüpheliye al", `${W}/accounts/${id}/doubtful`, { amount: "800", date: "2026-08-15", reason: "lawsuit", note: "Dava açıldı" });
    const normal = await hareket(id, { kind: "in", amount: "410", date: "2026-08-27", method: "cash", doubtfulSkip: true, note: "Normal hesaba" });
    const supheli = await hareket(id, { kind: "in", amount: "250", date: "2026-08-28", method: "cash", note: "Şüpheliden" });
    ok(satirOku("account_entries", normal).doubtful_skip === 1, "kurulum: Normal Cari Hesaba İşle kayıtlı");
    const kartlar = [cariKarti(id), `${W}/accounts/${id}/doubtful`];
    await pencere("Tahsilat (Normal Cari Hesaba İşle)", { ac: hareketDuzelt(id, normal), kartlar, kutu: { amount: 410, doubtfulSkip: true, date: "2026-08-27", note: "Normal hesaba" } });
    await pencere("Tahsilat (şüpheliden düşen)", { ac: hareketDuzelt(id, supheli), kartlar, kutu: { amount: 250, doubtfulSkip: false, date: "2026-08-28" } });
    await hareket(id, { kind: "in", amount: "550", date: "2026-09-01", method: "cash", note: "Şüpheliyi kapattı" });
    await pencere("Tahsilat (şüpheli kapandıktan sonra Normal satırı)", { ac: hareketDuzelt(id, normal), kartlar, kutu: { amount: 410, date: "2026-08-27", note: "Normal hesaba" } });
  });

  // ==================== TAKSİTLER ====================
  await adim("taksit-karti", "Kartı Düzenle: kısmen ödenmiş (adı, telefonu, Kayıt Tarihi carininkinden farklı), fatura kartı, Mevcut Borç kartı, kapalı kart", async () => {
    const id = await cari("Taksit Carisi", { phone: "0536 100 10 10", registeredOn: "2026-08-01" });
    const kart = await kartAc(id, { name: "Öğrenci Velisi Kartı", refNo: "K-77", registeredOn: "2026-08-06", phone: "0537 200 20 20", total: "1.234,56", groupId: grup, subgroupId: altGrup, note: "9. sınıf", caseKey: "2026/418", caseTitle: "Öbür Kişi" });
    await kartTahsil(kart, { kind: "in", amount: "500", date: "2026-08-29", method: "cash", note: "İlk ödeme" });
    const kartlar = [cariKarti(id), taksitKarti(kart)];
    const dolu = { name: "Öğrenci Velisi Kartı", refNo: "K-77", registeredOn: "2026-08-06", phone: "0537 200 20 20", total: 1234.56, groupId: grup, subgroupId: altGrup, note: "9. sınıf", accountId: id, caseKey: "2026/418" };
    await pencere("Kartı Düzenle (kısmen ödenmiş)", { ac: taksitTikla(kart, '[data-act="edit"]'), kartlar, kutu: dolu });
    await yaz("Borç Yaz", `${W}/accounts/${id}/entries`, { kind: "debt", amount: "900", date: "2026-08-12", note: "Veresiye" });
    const kapali = await kartAc(id, { name: "Kapalı Kart", refNo: "K-78", registeredOn: "2026-08-14", total: "900", coversBalance: true, firstDue: "2026-09-14", note: "Kapandı", phone: "0538 300 30 30" });
    await kartTahsil(kapali, { kind: "in", amount: "300", date: "2026-08-30", method: "cash" });
    const kalan = (await must("kart", api.get(taksitKarti(kapali)))).totals.remaining;
    await must("Kartı Kapat", api.put(taksitKarti(kapali), { status: "closed", closeRemaining: kalan }));
    await pencere("Kartı Düzenle (kapalı kart)", { ac: taksitTikla(kapali, '[data-act="edit"]'), kartlar: [cariKarti(id), taksitKarti(kapali)], kutu: { name: "Kapalı Kart", refNo: "K-78", registeredOn: "2026-08-14", phone: "0538 300 30 30", total: 900, groupId: "", note: "Kapandı" } });
    const f = await cari("Faturadan Taksitli");
    const fatura = await satis(f, "2026-08-11", 5, { rest: "installments", installments: { count: 3, firstDue: "2026-09-21" } });
    const faturaKarti = store.get("SELECT plan_id AS p FROM invoices WHERE id = ?", fatura).p;
    await must("fatura kartının adı", api.put(taksitKarti(faturaKarti), { name: "Fatura Kartı Adı", note: "Faturadan", phone: "0539 400 40 40", groupId: grup }));
    await pencere("Kartı Düzenle (fatura kartı)", { ac: taksitTikla(faturaKarti, '[data-act="edit"]'), kartlar: [cariKarti(f), taksitKarti(faturaKarti), `${W}/invoices/${fatura}`], kutu: { name: "Fatura Kartı Adı", note: "Faturadan", phone: "0539 400 40 40", total: 1500, groupId: grup, subgroupId: "", registeredOn: satirOku("plans", faturaKarti).registered_on } });
  });
  await adim("taksit-satiri", "Taksiti düzelt: vade, tutar, açıklama (kısmen ödenmiş ve ödenmemiş satır)", async () => {
    const id = await cari("Satır Carisi");
    const kart = await kartAc(id, { name: "Satır Kartı", total: "1.000", firstDue: "2026-08-18" });
    const satirlar = kalemler(kart);
    await must("taksit 2", api.put(`${taksitKarti(kart)}/items/${satirlar[1].id}`, { dueDate: "2026-09-09", amount: "333,33", note: "Servis farkı" }));
    await kartTahsil(kart, { kind: "in", amount: "400", date: "2026-08-31", method: "cash" });
    const kartlar = [cariKarti(id), taksitKarti(kart)];
    await pencere("Taksiti düzelt (2.)", { ac: taksitTikla(kart, `[data-edit-item="${satirlar[1].id}"]`), kartlar, kutu: { dueDate: "2026-09-09", amount: 333.33, note: "Servis farkı" } });
    await pencere("Taksiti düzelt (son; kuruş farkı)", { ac: taksitTikla(kart, `[data-edit-item="${satirlar[2].id}"]`), kartlar, kutu: { dueDate: satirlar[2].vade, amount: satirlar[2].tutar, note: "" } });
    // Kapatılmış kartta (Borçta Kalsın) liste kapanış gününü gösterir; pencere taksitin KENDİ vadesiyle açılır, yoksa dokunmadan kaydetmek vadeyi kapanış gününe çeker.
    const kapaliCari = await cari("Kapalı Satır Carisi");
    const kapali = await kartAc(kapaliCari, { name: "Kapalı Satır Kartı", total: "900", firstDue: "2026-09-18" });
    const kapaliSatir = kalemler(kapali);
    const kalan = (await must("kart", api.get(taksitKarti(kapali)))).totals.remaining;
    await must("Kartı Kapat", api.put(taksitKarti(kapali), { status: "closed", closeRemaining: kalan }));
    await pencere("Taksiti düzelt (kapalı kart)", { ac: taksitTikla(kapali, `[data-edit-item="${kapaliSatir[2].id}"]`), kartlar: [cariKarti(kapaliCari), taksitKarti(kapali)], kutu: { dueDate: kapaliSatir[2].vade, amount: kapaliSatir[2].tutar, note: "" } });
  });
  await adim("taksit-tahsilat", "Karttan Tahsilatı / Ödemeyi Düzelt: seçili taksit, havale, POS 3 taksit, nakit iade, POS iadesi", async () => {
    const id = await cari("Kart Tahsilat Carisi");
    const kart = await kartAc(id, { name: "Tahsilat Kartı", total: "3.000", firstDue: "2026-08-19" });
    const satirlar = kalemler(kart);
    const secili = await kartTahsil(kart, { kind: "in", amount: "210,40", date: "2026-08-21", method: "bank", bankAccountId: garanti.id, itemId: satirlar[2].id, note: "Son taksite" });
    const otomatik = await kartTahsil(kart, { kind: "in", amount: "1.000", date: "2026-08-24", method: "cash", itemId: satirlar[0].id, note: "İlk taksit kapandı" });
    const pos = await kartTahsil(kart, { kind: "in", amount: "615", date: "2026-08-25", method: "card", posId: pos2.id, posInstallments: 3, authCode: "KRT55", cardLast4: "3108", note: "Kartla" });
    const iade = await kartTahsil(kart, { kind: "out", amount: "75,25", date: "2026-08-27", method: "cash", note: "Fazla alınan" });
    const posIade = await kartTahsil(kart, { kind: "out", amount: "115", date: "2026-08-28", method: "card", posId: pos2.id, note: "Karta iade" });
    const kartlar = [cariKarti(id), taksitKarti(kart)];
    const ac = entry => taksitTikla(kart, `[data-edit-entry="${entry}"]`);
    await pencere("Tahsilatı Düzelt (havale, seçili taksit)", { ac: ac(secili), kartlar, kutu: { amount: 210.4, date: "2026-08-21", method: "bank", bankAccountId: garanti.id, itemId: satirlar[2].id, note: "Son taksite" } });
    await pencere("Tahsilatı Düzelt (nakit, kapanmış taksit)", { ac: ac(otomatik), kartlar, kutu: { amount: 1000, date: "2026-08-24", method: "cash", itemId: satirlar[0].id, note: "İlk taksit kapandı" } });
    await pencere("Tahsilatı Düzelt (POS)", { ac: ac(pos), kartlar, kutu: { amount: 615, date: "2026-08-25", method: "card", posId: pos2.id, posInstallments: "3", authCode: "KRT55", cardLast4: "3108", itemId: "", note: "Kartla" } });
    await pencere("Ödemeyi Düzelt (nakit iade)", { ac: ac(iade), kartlar, kutu: { amount: 75.25, date: "2026-08-27", method: "cash", note: "Fazla alınan" } });
    await pencere("Ödemeyi Düzelt (POS iadesi)", { ac: ac(posIade), kartlar, kutu: { amount: 115, date: "2026-08-28", method: "card", posId: pos2.id, note: "Karta iade" } });
  });
  await adim("taksit-pasif-hesap", "Karttan Tahsilatı Düzelt: havalenin hesabı ve satışın POS'u sonradan pasife alınmış", async () => {
    const id = await cari("Kart Pasif Hesap Carisi");
    const kart = await kartAc(id, { name: "Pasif Hesap Kartı", total: "3.000", firstDue: "2026-08-19" });
    await hesapDurumu(pasifHesap.id, "active");
    await posDurumu(posEski.id, "active");
    const havale = await kartTahsil(kart, { kind: "in", amount: "210,45", date: "2026-08-21", method: "bank", bankAccountId: pasifHesap.id, note: "Eski hesaba" });
    const pos = await kartTahsil(kart, { kind: "in", amount: "616,60", date: "2026-10-03", method: "card", posId: posEski.id, posInstallments: 3, authCode: "KRT56", cardLast4: "3109", note: "Eski POS'tan" });
    await hesapDurumu(pasifHesap.id, "passive");
    await posDurumu(posEski.id, "passive");
    const kartlar = [cariKarti(id), taksitKarti(kart)];
    const ac = entry => taksitTikla(kart, `[data-edit-entry="${entry}"]`);
    await pencere("Tahsilatı Düzelt (pasif hesaba havale)", { ac: ac(havale), kartlar, kutu: { amount: 210.45, date: "2026-08-21", method: "bank", bankAccountId: pasifHesap.id, note: "Eski hesaba" } });
    await pencere("Tahsilatı Düzelt (pasif POS)", { ac: ac(pos), kartlar, kutu: { amount: 616.6, date: "2026-10-03", method: "card", posId: posEski.id, posInstallments: "3", authCode: "KRT56", cardLast4: "3109", note: "Eski POS'tan" } });
  });
  await adim("kart-grubu", "Grubun Adı / Alt Grubun Adı", async () => {
    const ac = id => async () => {
      await page.click("#hof-sidecard [data-action=plans]");
      await page.waitForSelector(`${MODAL} [data-plans] [data-act="groups"]`);
      await otur();
      await page.click(`${MODAL} [data-plans] [data-act="groups"]`);
      await page.waitForSelector(`${UST} [data-rename="${id}"]`);
      await page.click(`${UST} [data-rename="${id}"]`);
    };
    await pencere("Grubun Adı", { ac: ac(grup), kutu: { name: "Kent Sitesi" } });
    await pencere("Alt Grubun Adı", { ac: ac(altGrup), kutu: { name: "B Blok" } });
  });

  // ==================== ÇEK / SENET ====================
  await adim("cek-alinan", "Alınan çek / senet Düzenle: portföyde (faturaya bağlı; taksite sayılmış), carisiz, ciro edilmiş, tahsile verilmiş, tahsil edilmiş, karşılıksız", async () => {
    const id = await cari("Çek Müşterisi");
    const tedarikci = await cari("Çek Tedarikçisi", { type: "supplier" });
    await satis(id, "2026-08-12", 1, { rest: "open" });
    const f = await satis(id, "2026-08-13", 2, { rest: "open", dueDate: "2026-11-12" });
    const kart = await kartAc(id, { name: "Çekli Kart", total: "2.400", firstDue: "2026-09-19" });
    const digerKart = await kartAc(id, { name: "Öbür Kart", total: "700", firstDue: "2026-09-22" });
    void digerKart;
    const cek = body => yaz("çek", `${W}/cheques`, { direction: "in", instrument: "cheque", ...body });
    const govde = { bank: "Ziraat Bankası Meram", drawer: "Mehmet Keşideci", note: "Ciro edilebilir" };
    const bagli = await cek({ ...govde, accountId: id, amount: "600,50", issueDate: "2026-08-20", dueDate: "2026-11-20", serialNo: "A-101", invoiceId: f });
    const taksitli = await cek({ ...govde, instrument: "note", accountId: id, planId: kart, amount: "810,25", issueDate: "2026-08-21", dueDate: "2026-11-23", serialNo: "S-102" });
    const carisiz = await cek({ ...govde, drawer: "Carisiz Keşideci", amount: "145,75", issueDate: "2026-08-22", dueDate: "2026-12-04", serialNo: "A-103" });
    const ciro = await cek({ ...govde, accountId: id, amount: "300", issueDate: "2026-08-23", dueDate: "2026-12-07", serialNo: "A-104" });
    await yaz("ciro et", `${W}/cheques/${ciro.id}/actions`, { action: "endorse", date: "2026-09-03", accountId: tedarikci, note: "Ciro edildi" });
    const tahsilde = await cek({ ...govde, accountId: id, amount: "410", issueDate: "2026-08-24", dueDate: "2026-11-27", serialNo: "A-105" });
    await yaz("bankaya tahsile ver", `${W}/cheques/${tahsilde.id}/actions`, { action: "bank-deposit", date: "2026-09-04", bankAccountId: garanti.id, note: "Bordro 5" });
    const tahsil = await cek({ ...govde, accountId: id, amount: "425", issueDate: "2026-08-25", dueDate: "2026-09-08", serialNo: "A-106" });
    await yaz("tahsil et", `${W}/cheques/${tahsil.id}/actions`, { action: "collect", date: "2026-09-10", method: "bank", bankAccountId: garanti.id });
    const karsiliksiz = await cek({ ...govde, accountId: id, amount: "535", issueDate: "2026-08-26", dueDate: "2026-09-16", serialNo: "A-107" });
    await yaz("karşılıksız", `${W}/cheques/${karsiliksiz.id}/actions`, { action: "bounce", date: "2026-09-17", note: "Karşılıksız çıktı" });
    const ortak = { bank: "Ziraat Bankası Meram", note: "Ciro edilebilir" };
    const kartlar = c => [cariKarti(id), cariKarti(tedarikci), taksitKarti(kart), `${W}/cheques/${c.id}`];
    await pencere("Çek Düzenle (faturaya bağlı)", { ac: cekDuzenle(bagli.id), kartlar: kartlar(bagli), kutu: { ...ortak, instrument: "cheque", amount: 600.5, dueDate: "2026-11-20", issueDate: "2026-08-20", serialNo: "A-101", drawer: "Mehmet Keşideci", accountId: id, planId: "", invoiceId: f } });
    await pencere("Senet Düzenle (taksite sayılmış)", { ac: cekDuzenle(taksitli.id), kartlar: kartlar(taksitli), kutu: { ...ortak, instrument: "note", amount: 810.25, dueDate: "2026-11-23", issueDate: "2026-08-21", serialNo: "S-102", accountId: id, planId: kart } });
    await pencere("Çek Düzenle (carisiz)", { ac: cekDuzenle(carisiz.id), kartlar: kartlar(carisiz), kutu: { ...ortak, amount: 145.75, dueDate: "2026-12-04", issueDate: "2026-08-22", serialNo: "A-103", drawer: "Carisiz Keşideci", accountId: "" } });
    await pencere("Çek Düzenle (ciro edilmiş)", { ac: cekDuzenle(ciro.id), kartlar: kartlar(ciro), kutu: { ...ortak, dueDate: "2026-12-07", serialNo: "A-104" } });
    await pencere("Çek Düzenle (tahsile verilmiş)", { ac: cekDuzenle(tahsilde.id), kartlar: kartlar(tahsilde), kutu: { ...ortak, serialNo: "A-105" } });
    await pencere("Çek Düzenle (tahsil edilmiş)", { ac: cekDuzenle(tahsil.id), kartlar: kartlar(tahsil), kutu: { ...ortak, dueDate: "2026-09-08", serialNo: "A-106" } });
    await pencere("Çek Düzenle (karşılıksız)", { ac: cekDuzenle(karsiliksiz.id), kartlar: kartlar(karsiliksiz), kutu: { ...ortak, dueDate: "2026-09-16", serialNo: "A-107" } });
    // Evrakın sayıldığı kart kapanınca kart, formun "Taksite Say" listesinden (yalnız etkin kartlar) düşer.
    const kalan = (await must("kart", api.get(taksitKarti(kart)))).totals.remaining;
    await must("Kartı Kapat", api.put(taksitKarti(kart), { status: "closed", closeRemaining: kalan }));
    const kapaliKart = { neden: "kapanmış kart Taksite Say listesinde yok; kayıt değişmiyor", kutu: [/^planId: kutuda "", kayıtta "plan-/] };
    await pencere("Senet Düzenle (sayıldığı taksit kartı kapalı)", { ac: cekDuzenle(taksitli.id), kartlar: kartlar(taksitli), kutu: { ...ortak, amount: 810.25, dueDate: "2026-11-23", issueDate: "2026-08-21", serialNo: "S-102", accountId: id, planId: kart }, bilinen: [kapaliKart, kapaliKart] });
  });
  await adim("cek-verilen", "Verilen çek / senet Düzenle: Çek Hesabı (ikinci hesap), Ödeme Hesabı önerisi, ödenmiş çek, hesabı pasif / işareti kalkmış çek, faturaya bağlı", async () => {
    const id = await cari("Verilen Çek Tedarikçisi", { type: "supplier" });
    const alis = (await yaz("alış faturası", `${W}/invoices`, { scenario: "goods_purchase", accountId: id, number: "AL-55", issueDate: "2026-08-14", lines: [{ name: "Mal", qty: 1, unitPrice: 2000, vatRate: 20 }], payment: { cash: [], cheques: [], endorse: [], rest: "open", dueDate: "2026-11-18" }, force: true })).id;
    const cek = body => yaz("verilen çek", `${W}/cheques`, { direction: "out", instrument: "cheque", accountId: id, note: "Kendi çekimiz", ...body });
    const cekHesapli = await cek({ amount: "950,60", issueDate: "2026-08-18", dueDate: "2026-11-26", serialNo: "V-201", bankAccountId: garanti.id, invoiceId: alis, drawer: "Lehtar Ltd." });
    const senet = await cek({ instrument: "note", amount: "360,40", issueDate: "2026-08-19", dueDate: "2026-12-09", serialNo: "V-202", bankAccountId: kmh.id, bank: "Akbank Senet" });
    const onerisiz = await cek({ instrument: "note", amount: "118,15", issueDate: "2026-08-20", dueDate: "2026-12-11", serialNo: "V-204" });
    const odenmis = await cek({ amount: "275", issueDate: "2026-08-21", dueDate: "2026-09-09", serialNo: "V-203", bankAccountId: garanti.id });
    await yaz("öde", `${W}/cheques/${odenmis.id}/actions`, { action: "pay", date: "2026-09-11", method: "bank", bankAccountId: ziraat.id });
    const kapanan = await hesap("kapanacak çek hesabı", { bankName: "Denizbank", name: "Kapanacak Çek Hesabı", kind: "demand", code: "DNZ-CEK", useCard: false, useCheque: true, useNote: false, usePos: false, opening: { date: "2026-07-21", amount: "0", confirmed: true } });
    const kapananCek = await cek({ amount: "187,35", issueDate: "2026-08-22", dueDate: "2026-12-14", serialNo: "V-205", bankAccountId: kapanan.id });
    const kartlar = c => [cariKarti(id), `${W}/cheques/${c.id}`, `${W}/invoices/${alis}`];
    await pencere("Verilen Çek Düzenle", { ac: cekDuzenle(cekHesapli.id), kartlar: kartlar(cekHesapli), kutu: { instrument: "cheque", amount: 950.6, dueDate: "2026-11-26", issueDate: "2026-08-18", serialNo: "V-201", bankAccountId: garanti.id, accountId: id, invoiceId: alis, drawer: "Lehtar Ltd.", note: "Kendi çekimiz" } });
    await pencere("Verilen Senet Düzenle", { ac: cekDuzenle(senet.id), kartlar: kartlar(senet), kutu: { instrument: "note", amount: 360.4, dueDate: "2026-12-09", issueDate: "2026-08-19", serialNo: "V-202", bankAccountId: kmh.id, bank: satirOku("cheques", senet.id).bank, note: "Kendi çekimiz" } });
    await pencere("Verilen Senet Düzenle (ödeme hesabı önerilmemiş)", { ac: cekDuzenle(onerisiz.id), kartlar: kartlar(onerisiz), kutu: { instrument: "note", amount: 118.15, dueDate: "2026-12-11", serialNo: "V-204", bankAccountId: "" } });
    await pencere("Verilen Çek Düzenle (ödenmiş)", { ac: cekDuzenle(odenmis.id), kartlar: kartlar(odenmis), kutu: { dueDate: "2026-09-09", serialNo: "V-203", bankAccountId: garanti.id, note: "Kendi çekimiz" } });
    await must("KMH pasif", api.post(`${B}/accounts/${kmh.id}/status`, { status: "passive" }));
    try {
      await pencere("Verilen Senet Düzenle (önerilen hesap pasif)", { ac: cekDuzenle(senet.id), kartlar: kartlar(senet), kutu: { instrument: "note", amount: 360.4, dueDate: "2026-12-09", bankAccountId: kmh.id } });
      await must("çek hesabı pasif", api.post(`${B}/accounts/${kapanan.id}/status`, { status: "passive" }));
      await pencere("Verilen Çek Düzenle (Çek Hesabı pasif)", { ac: cekDuzenle(kapananCek.id), kartlar: kartlar(kapananCek), kutu: { instrument: "cheque", amount: 187.35, dueDate: "2026-12-14", bankAccountId: kapanan.id } });
      // Ödeme yeni kayıttır: pasif hesap listede olmaz, etkin hesap seçili gelir ve ödeme yazılır.
      for (const [ne, evrak] of [["çek", kapananCek], ["senet", senet]]) {
        await cekEylemi(evrak.id, "pay")();
        await page.waitForSelector(`${UST} form [name="bankAccountId"]`);
        await otur();
        const secenekler = await page.$$eval(`${UST} form [name="bankAccountId"] option`, list => list.map(node => `${node.selected ? "» " : ""}${node.textContent.trim()}`));
        ok(!secenekler.some(item => /Pasif/.test(item)) && secenekler.some(item => /^» (Ziraat|Garanti)/.test(item)), `Ödeme Yap (${ne}): pasif hesap listede yok, etkin hesap seçili (${secenekler.join(" | ")})`);
        await shot(`odeme-pasif-${ne}`);
        await page.click(`${UST} form button[type="submit"]`);
        await otur();
        ok(satirOku("cheques", evrak.id).status === "paid", `Ödeme Yap (${ne}): dokunmadan kaydedilince ödendi — ${(await metin(`${UST} form .hof-form-error`)) || "hata yok"}`);
        await kapat();
      }
    } finally {
      await must("KMH etkin", api.post(`${B}/accounts/${kmh.id}/status`, { status: "active" }));
    }
  });

  // ==================== STOK ====================
  await adim("stok-karti", "Ürünü Düzenle: ürün (kod, birim, kategori, kritik seviye, iki fiyat, KDV) ve hizmet", async () => {
    const urun = await yaz("ürün", `${W}/stock`, { kind: "product", code: "FK-A4", name: "Fotokopi Kâğıdı", unit: "Kg", category: "Kırtasiye", minQty: "7,125", unitPrice: "12,34", salePrice: "19,95", vatRate: 10, note: "Raf 3" });
    const hizmet = await yaz("hizmet", `${W}/stock`, { kind: "service", code: "SRV-1", name: "Servis Ücreti", unit: "Saat", category: "Hizmet", salePrice: "350,75", vatRate: 0, note: "Yerinde" });
    const kartlar = [`${W}/stock/${urun.id}`, `${W}/stock/${hizmet.id}`];
    await pencere("Ürünü Düzenle", { ac: stokTikla(urun.id, '[data-act="edit"]'), kartlar, kutu: { kind: "product", code: "FK-A4", name: "Fotokopi Kâğıdı", unit: satirOku("stock_items", urun.id).unit, category: "Kırtasiye", minQty: 7.125, unitPrice: 12.34, salePrice: 19.95, vatRate: "10", note: "Raf 3" } });
    await pencere("Hizmeti Düzenle", { ac: stokTikla(hizmet.id, '[data-act="edit"]'), kartlar, kutu: { kind: "service", code: "SRV-1", name: "Servis Ücreti", unit: satirOku("stock_items", hizmet.id).unit, category: "Hizmet", unitPrice: "", salePrice: 350.75, vatRate: "0", note: "Yerinde" } });
  });
  await adim("stok-hareketi", "Girişi / Çıkışı / İadeyi Düzelt: havale, kredi kartı, açık hesap, POS satışı, müşteri iadesi, tedarikçiye iade, açılış stoku", async () => {
    const musteri = await cari("Stok Müşterisi");
    const tedarikci = await cari("Stok Tedarikçisi", { type: "supplier" });
    const urun = await yaz("ürün", `${W}/stock`, { kind: "product", code: "MY-5W", name: "Motor Yağı", unit: "Lt", unitPrice: "80", salePrice: "130", openingQty: "6", openingDate: "2026-08-02" });
    const once = () => new Set(store.all("SELECT id FROM stock_moves WHERE item_id = ?", urun.id).map(row => row.id));
    const acilis = [...once()][0];
    const hareketi = async body => {
      const eski = once();
      await yaz("stok hareketi", `${W}/stock/${urun.id}/moves`, body);
      return [...once()].find(value => !eski.has(value));
    };
    const havale = await hareketi({ kind: "in", qty: "4,5", unitPrice: "81,35", date: "2026-08-11", note: "Toplu alım", pay: "cash", method: "bank", bankAccountId: garanti.id });
    const kartla = await hareketi({ kind: "in", qty: "3", unitPrice: "82,10", date: "2026-08-12", note: "Kartla alım", pay: "cash", method: "card", bankAccountId: kart2.id });
    const veresiyeAlis = await hareketi({ kind: "in", qty: "11", unitPrice: "79,90", date: "2026-08-13", note: "Veresiye alım", pay: "account", accountId: tedarikci });
    const veresiye = await hareketi({ kind: "out", qty: "2", unitPrice: "128,40", date: "2026-08-17", note: "Fiş 0124", pay: "account", accountId: musteri });
    const posSatis = await hareketi({ kind: "out", qty: "1,25", unitPrice: "131", date: "2026-08-18", note: "Kartla satış", pay: "cash", method: "card", posId: pos2.id, posInstallments: 3, authCode: "STK9", cardLast4: "4821" });
    const iade = await hareketi({ kind: "in", reason: "return", qty: "1", unitPrice: "128,40", date: "2026-08-20", note: "Yanlış ürün", pay: "account", accountId: musteri });
    const preturn = await hareketi({ kind: "out", reason: "preturn", qty: "2", unitPrice: "79,90", date: "2026-08-21", note: "Kusurlu", pay: "account", accountId: tedarikci });
    const sade = await hareketi({ kind: "out", qty: "0,375", unitPrice: "", date: "2026-08-22", note: "Ofis tüketimi", pay: "none" });
    const kartlar = [`${W}/stock/${urun.id}`, cariKarti(musteri), cariKarti(tedarikci)];
    const ac = id => stokTikla(urun.id, `[data-edit-move="${id}"]`);
    await pencere("Girişi Düzelt (açılış stoku)", { ac: ac(acilis), kartlar, kutu: { qty: 6, unitPrice: 80, pay: "none", date: "2026-08-02" } });
    await pencere("Girişi Düzelt (havale)", { ac: ac(havale), kartlar, kutu: { qty: 4.5, unitPrice: 81.35, pay: "bank", bankAccountId: garanti.id, date: "2026-08-11", note: "Toplu alım" } });
    await pencere("Girişi Düzelt (kredi kartı)", { ac: ac(kartla), kartlar, kutu: { qty: 3, unitPrice: 82.1, pay: "card", cardAccountId: kart2.id, date: "2026-08-12", note: "Kartla alım" } });
    await pencere("Girişi Düzelt (açık hesap)", { ac: ac(veresiyeAlis), kartlar, kutu: { qty: 11, unitPrice: 79.9, pay: "account", accountId: tedarikci, date: "2026-08-13", note: "Veresiye alım" } });
    await pencere("Çıkışı Düzelt (veresiye)", { ac: ac(veresiye), kartlar, kutu: { qty: 2, unitPrice: 128.4, pay: "account", accountId: musteri, date: "2026-08-17", note: "Fiş 0124" } });
    await pencere("Çıkışı Düzelt (POS)", { ac: ac(posSatis), kartlar, kutu: { qty: 1.25, unitPrice: 131, pay: "card", posId: pos2.id, posInstallments: "3", authCode: "STK9", cardLast4: "4821", date: "2026-08-18", note: "Kartla satış" } });
    await pencere("İadeyi Düzelt (müşteri, açık hesap)", { ac: ac(iade), kartlar, kutu: { qty: 1, unitPrice: 128.4, pay: "account", accountId: musteri, date: "2026-08-20", note: "Yanlış ürün" } });
    await pencere("İadeyi Düzelt (tedarikçiye)", { ac: ac(preturn), kartlar, kutu: { qty: 2, unitPrice: 79.9, pay: "account", accountId: tedarikci, date: "2026-08-21", note: "Kusurlu" } });
    await pencere("Çıkışı Düzelt (yalnız miktar, fiyatsız)", { ac: ac(sade), kartlar, kutu: { qty: 0.375, unitPrice: "", pay: "none", date: "2026-08-22", note: "Ofis tüketimi" } });
  });
  await adim("stok-pasif-hesap", "Girişi / Çıkışı Düzelt: ödemenin hesabı, kredi kartı ve satışın POS'u sonradan pasife alınmış", async () => {
    const urun = await yaz("ürün", `${W}/stock`, { kind: "product", code: "PH-1", name: "Pasif Hesaplı Mal", unit: "Adet", unitPrice: "40", salePrice: "75" });
    const hareketi = async body => {
      const eski = new Set(store.all("SELECT id FROM stock_moves WHERE item_id = ?", urun.id).map(row => row.id));
      await yaz("stok hareketi", `${W}/stock/${urun.id}/moves`, body);
      return store.all("SELECT id FROM stock_moves WHERE item_id = ?", urun.id).map(row => row.id).find(value => !eski.has(value));
    };
    await hesapDurumu(pasifHesap.id, "active");
    await posDurumu(posEski.id, "active");
    const eskiKart = await kartTanimla("kapanacak kart", { parentId: garanti.id, name: "Kapanan Kart", cardLast4: "9912", creditLimit: "20.000", statementDay: 9, dueDay: 19, opening: { date: "2026-07-21", amount: "0", confirmed: true } });
    const havale = await hareketi({ kind: "in", qty: "7", unitPrice: "41,15", date: "2026-08-11", note: "Eski hesaptan", pay: "cash", method: "bank", bankAccountId: pasifHesap.id });
    const kartla = await hareketi({ kind: "in", qty: "5", unitPrice: "42,20", date: "2026-08-12", note: "Eski kartla", pay: "cash", method: "card", bankAccountId: eskiKart.id });
    const posSatis = await hareketi({ kind: "out", qty: "2", unitPrice: "76,35", date: "2026-10-04", note: "Eski POS'tan", pay: "cash", method: "card", posId: posEski.id, posInstallments: 3, authCode: "STK8", cardLast4: "4822" });
    await hesapDurumu(pasifHesap.id, "passive");
    await posDurumu(posEski.id, "passive");
    await hesapDurumu(eskiKart.id, "passive");
    const kartlar = [`${W}/stock/${urun.id}`];
    const ac = id => stokTikla(urun.id, `[data-edit-move="${id}"]`);
    await pencere("Girişi Düzelt (pasif hesaptan havale)", { ac: ac(havale), kartlar, kutu: { qty: 7, unitPrice: 41.15, pay: "bank", bankAccountId: pasifHesap.id, date: "2026-08-11", note: "Eski hesaptan" } });
    await pencere("Girişi Düzelt (pasif kredi kartı)", { ac: ac(kartla), kartlar, kutu: { qty: 5, unitPrice: 42.2, pay: "card", cardAccountId: eskiKart.id, date: "2026-08-12", note: "Eski kartla" } });
    await pencere("Çıkışı Düzelt (pasif POS)", { ac: ac(posSatis), kartlar, kutu: { qty: 2, unitPrice: 76.35, pay: "card", posId: posEski.id, posInstallments: "3", authCode: "STK8", cardLast4: "4822", date: "2026-10-04", note: "Eski POS'tan" } });
  });
  await adim("stok-kurus-alti", "Birim fiyatı kuruşun altında (4 hane; vida, akaryakıt): Ürünü Düzenle ve veresiye / peşin hareketin Düzelt'i — fiyat, tutar ve cari bakiyesi aynı", async () => {
    const musteri = await cari("Kuruş Altı Müşterisi");
    const tedarikci = await cari("Kuruş Altı Tedarikçisi", { type: "supplier" });
    const urun = await yaz("ürün", `${W}/stock`, { kind: "product", code: "VD-3", name: "Vida", unit: "Adet", unitPrice: "0,0375", salePrice: "0,0745", minQty: "500" });
    const hareketi = async body => {
      const eski = new Set(store.all("SELECT id FROM stock_moves WHERE item_id = ?", urun.id).map(row => row.id));
      await yaz("stok hareketi", `${W}/stock/${urun.id}/moves`, body);
      return store.all("SELECT id FROM stock_moves WHERE item_id = ?", urun.id).map(row => row.id).find(value => !eski.has(value));
    };
    const alis = await hareketi({ kind: "in", qty: "4.000", unitPrice: "0,0375", date: "2026-08-11", note: "Koli", pay: "account", accountId: tedarikci });
    const pesin = await hareketi({ kind: "out", qty: "1.000", unitPrice: "0,0725", date: "2026-08-12", note: "Peşin", pay: "cash", method: "cash" });
    const satis_ = await hareketi({ kind: "out", qty: "2.000", unitPrice: "0,0745", date: "2026-08-13", note: "Veresiye", pay: "account", accountId: musteri });
    const kartlar = [`${W}/stock/${urun.id}`, cariKarti(musteri), cariKarti(tedarikci)];
    await pencere("Ürünü Düzenle (kuruş altı fiyat)", { ac: stokTikla(urun.id, '[data-act="edit"]'), kartlar, kutu: { unitPrice: 0.0375, salePrice: 0.0745, minQty: 500 } });
    // KDV Dahil alış faturası ürünün Alış Fiyatı'nı KDV'siz 4 haneyle yazar (100 / 1,20 = 83,3333): günlük işte en sık yol.
    const faturali = await yaz("ürün", `${W}/stock`, { kind: "product", code: "KD-1", name: "KDV Dahil Alınan Ürün", unit: "Adet", salePrice: "140" });
    await yaz("alış faturası", `${W}/invoices`, { scenario: "goods_purchase", accountId: tedarikci, number: "KD-900", issueDate: "2026-08-14", pricesIncludeVat: true, lines: [{ itemId: faturali.id, name: "KDV Dahil Alınan Ürün", qty: 30, unitPrice: 100, vatRate: 20 }], payment: { cash: [], cheques: [], endorse: [], rest: "open" }, force: true });
    const alisFiyati = satirOku("stock_items", faturali.id).unit_price;
    ok(alisFiyati === 83.3333, `kurulum: faturanın yazdığı Alış Fiyatı 83,3333 (${alisFiyati})`);
    await pencere("Ürünü Düzenle (Alış Fiyatı KDV Dahil faturadan)", { ac: stokTikla(faturali.id, '[data-act="edit"]'), kartlar: [`${W}/stock/${faturali.id}`], kutu: { unitPrice: alisFiyati, salePrice: 140 } });
    await pencere("Çıkışı Düzelt (kuruş altı, veresiye)", { ac: stokTikla(urun.id, `[data-edit-move="${satis_}"]`), kartlar, kutu: { qty: 2000, unitPrice: 0.0745 } });
    await pencere("Girişi Düzelt (kuruş altı, açık hesap)", { ac: stokTikla(urun.id, `[data-edit-move="${alis}"]`), kartlar, kutu: { qty: 4000, unitPrice: 0.0375 } });
    await pencere("Çıkışı Düzelt (kuruş altı, peşin)", { ac: stokTikla(urun.id, `[data-edit-move="${pesin}"]`), kartlar, kutu: { qty: 1000, unitPrice: 0.0725 } });
  });
  await adim("stok-iade-kart", "İadeyi Düzelt: müşteri iadesi Mevcut Borç kartının taksitlerini kesmişken (kart kalanı ve taksitler aynı kalır)", async () => {
    const urun = await yaz("ürün", `${W}/stock`, { kind: "product", code: "IAD-1", name: "Halı", unit: "Adet", unitPrice: "200", salePrice: "300", openingQty: "9", openingDate: "2026-08-02" });
    const hareketi = async body => {
      const eski = new Set(store.all("SELECT id FROM stock_moves WHERE item_id = ?", urun.id).map(row => row.id));
      await yaz("stok hareketi", `${W}/stock/${urun.id}/moves`, body);
      return store.all("SELECT id FROM stock_moves WHERE item_id = ?", urun.id).map(row => row.id).find(value => !eski.has(value));
    };
    const taksitler = id => kalemler(id).map(item => `${item.vade} ${item.tutar}`).join(" · ");
    // 2.5.5 G7 (S-255-11 = A): miktar, fiyat, tarih ve müşteri aynıysa taksitlere dokunulmaz.
    for (const [ad, arada] of [["iadeden sonra tahsilat yok", 0], ["iadeden sonra 150 tahsilat", 150]]) {
      const musteri = await cari(`İadeli Kart Müşterisi (${arada})`);
      await hareketi({ kind: "out", qty: "3", unitPrice: "300", date: "2026-08-15", note: "Veresiye", pay: "account", accountId: musteri });
      const kart = await kartAc(musteri, { name: "Halı Kartı", total: "900", coversBalance: true, registeredOn: "2026-08-16", firstDue: "2026-09-16" });
      const iade = await hareketi({ kind: "in", reason: "return", qty: "1", unitPrice: "300", date: "2026-08-29", note: "Bir halı geri geldi", pay: "account", accountId: musteri });
      if (arada) await kartTahsil(kart, { kind: "in", amount: String(arada), date: "2026-09-18", method: "cash", note: "İadeden sonra" });
      console.log(`    [taksitler, önce] ${taksitler(kart)}`);
      await pencere(`İadeyi Düzelt (kart kesilmiş, ${ad})`, { ac: stokTikla(urun.id, `[data-edit-move="${iade}"]`), kartlar: [`${W}/stock/${urun.id}`, cariKarti(musteri), taksitKarti(kart)], kutu: { qty: 1, unitPrice: 300, pay: "account", accountId: musteri, date: "2026-08-29", note: "Bir halı geri geldi" } });
      console.log(`    [taksitler, sonra] ${taksitler(kart)}`);
    }
  });

  // ==================== KASA, İŞLEM GEÇMİŞİ ====================
  await adim("kasa-hareketi", "Kasa: Ödemeyi / Tahsilatı Düzelt, Transferi Düzelt (varsayılan olmayan banka), Kasa Açılış Bakiyesini Düzelt", async () => {
    const kimlik = where => store.get(`SELECT id FROM cash_entries WHERE ${where}`).id;
    await yaz("kasa çıkışı", `${W}/cash`, { kind: "out", amount: "412,35", date: "2026-08-28", description: "Elektrik Faturası" });
    await yaz("kasa girişi", `${W}/cash`, { kind: "in", amount: "95,45", date: "2026-08-29", description: "Hurda satışı" });
    await yaz("kasadan bankaya", `${W}/cash/transfer`, { direction: "to-bank", amount: "1.111,11", date: "2026-08-30", description: "Günlük hasılat", bankAccountId: garanti.id });
    await yaz("kasa açılışı", `${W}/cash/opening`, { amount: "2.345,60", date: "2026-07-11" });
    const cikis = kimlik("description = 'Elektrik Faturası'");
    const giris = kimlik("description = 'Hurda satışı'");
    const transfer = kimlik("description = 'Günlük hasılat' AND method = 'cash'");
    const acilis = kimlik("is_opening = 1");
    await pencere("Ödemeyi Düzelt", { ac: kasaTikla(`[data-edit="${cikis}"]`), kutu: { amount: 412.35, date: "2026-08-28", description: "Elektrik Faturası" } });
    await pencere("Tahsilatı Düzelt", { ac: kasaTikla(`[data-edit="${giris}"]`), kutu: { amount: 95.45, date: "2026-08-29", description: "Hurda satışı" } });
    await pencere("Transferi Düzelt", { ac: kasaTikla(`[data-edit="${transfer}"]`), kutu: { amount: 1111.11, date: "2026-08-30", description: "Günlük hasılat" } });
    await pencere("Kasa Açılış Bakiyesini Düzelt", { ac: kasaTikla(`[data-edit="${acilis}"]`), kutu: { amount: 2345.6, date: "2026-07-11" } });
  });
  await adim("islem-gecmisi", "İşlem Geçmişi: Not, Telefon, Haciz Düzelt", async () => {
    const url = `${W}/cases/${encodeURIComponent("2026/417")}`;
    await yaz("not", `${url}/notes`, { note: "Görüşüldü;\n15'inde arayacak" });
    await yaz("telefon", `${url}/phones`, { phone: "0533 444 55 66", label: "İş" });
    await yaz("haciz", `${url}/liens`, { title: "Taşınmaz Haczi", placedAt: "2026-08-07" });
    await page.reload();
    await page.waitForSelector(".dynamic-table tbody tr", { timeout: 30000 });
    bekleyen = 0;
    await otur();
    const ac = tur => async () => {
      if (!(await page.$(`#hof-activity li[data-type="${tur}"] [data-edit]`))) {
        await page.locator(".dynamic-table tbody tr", { hasText: "2026/417" }).first().locator("td").first().click({ position: { x: 12, y: 10 } });
        await page.waitForSelector(`#hof-activity li[data-type="${tur}"] [data-edit]`);
      }
      await otur();
      await page.click(`#hof-activity li[data-type="${tur}"] [data-edit]`);
    };
    await pencere("Not Düzelt", { ac: ac("note"), kutu: { note: "Görüşüldü;\n15'inde arayacak" } });
    await pencere("Telefon Düzelt", { ac: ac("phone"), kutu: { phone: satirOku("phones", store.get("SELECT id FROM phones").id).phone, label: "İş" } });
    await pencere("Haciz Düzelt", { ac: ac("lien"), kutu: { title: "Taşınmaz Haczi", placedAt: "2026-08-07" } });
  });

  // ==================== BANKA ====================
  const bankaAc = async (secenek, secici) => {
    await page.evaluate(value => void window.HOF.bank.open(value), secenek);
    await page.waitForSelector(`${BANKA} ${secici}`);
    await otur();
  };
  // 'Düzelt' (2.5.7, D19): hiçbir şey değişmeden kaydedilince ters kayıt ve yeni kayıt yazılmaz. Yalnız açıklama değişince eski fiş ters kaydedilip yenisi yazılır: yeni işlem formda ve
  // defterde açıklaması dışında eskisinin aynısı olmalı; bütün hesap ve cari bakiyeleri aynı kalmalı.
  const ayrinti = async id => (await must("işlem", api.get(`${B}/events/${id}`)));
  const islemOzeti = async id => {
    const kart = await ayrinti(id);
    const e = satirOku("fin_events", id);
    const satirlar = store.all("SELECT * FROM bank_lines WHERE event_id = ?", id).map(({ id: _i, event_id: _e, ...rest }) => JSON.stringify(rest)).sort();
    const fatura = e.invoice_id ? satirOku("invoices", e.invoice_id) : null;
    for (const ad of ["id", "seq", "ettn", "issue_time", "created_at", "updated_at", "issued_at", "payment_json"]) if (fatura) delete fatura[ad];
    return { form: kart.form, satirlar, fatura, tur: e.type, gun: e.date, valor: e.value_date, kanal: e.channel, hesap: e.bank_ref, karsi: e.counter_ref, cari: e.party_id, tutar: e.amount_minor, aciklama: e.description, referans: e.reference, durum: e.status, karsiAd: e.counter_name, karsiIban: e.counter_iban };
  };
  const bakiyeler = async () => ({
    banka: (await must("hesaplar", api.get(`${B}/accounts?status=all`))).accounts.map(a => [a.name, a.balanceMinor]),
    cari: store.all("SELECT id FROM accounts ORDER BY id").map(row => row.id).length,
    mizan: (await must("mizan", api.get(`${B}/sub-trial`))),
  });
  const mizanYalin = value => JSON.stringify(value, (key, item) => (/debit|credit|borc|alacak|count|generatedAt|at$/i.test(key) ? undefined : item));
  const duzelt = async (ad, id, kutu) => {
    const ozet = await islemOzeti(id);
    const once_ = await bakiyeler();
    const sonuncu = () => store.get("SELECT id FROM fin_events WHERE type = ? AND status = 'active' AND reversal_of = '' ORDER BY seq DESC LIMIT 1", ozet.tur)?.id;
    const sayilarAyni = async (on, gorOnce, gorSonra) => {
      const cariFark = gorunumFarki(gorOnce, gorSonra).filter(item => /^(accounts|plans|stock|cash|cheques)\./.test(item));
      ok(!cariFark.length, `${on}: cari, taksit, stok, kasa ve çek sayıları aynı${cariFark.length ? ` — ${cariFark.slice(0, 8).join(" ; ")}` : ""}`);
      const son = await bakiyeler();
      ok(JSON.stringify(once_.banka) === JSON.stringify(son.banka) && mizanYalin(once_.mizan) === mizanYalin(son.mizan), `${on}: hesap bakiyeleri aynı${JSON.stringify(once_.banka) === JSON.stringify(son.banka) ? "" : ` — ${JSON.stringify(once_.banka)} → ${JSON.stringify(son.banka)}`}`);
    };
    await pencere(ad, {
      ac: (...args) => bankaIslemi(id, "ev-correct")(...args), kutu,
      karsilastir: async ({ once, sonra, on, gorOnce, gorSonra }) => {
        const satirlar = farkSatirlari(fark(once, sonra, {}));
        ok(!satirlar.length && store.get("SELECT status FROM fin_events WHERE id = ?", id).status === "active", `${on}: değişiklik yok, ters kayıt ve yeni kayıt yazılmadı${satirlar.length ? ` — ${satirlar.slice(0, 10).join(" ; ")}` : ""}`);
        await sayilarAyni(on, gorOnce, gorSonra);
      },
    });
    await pencere(`${ad}, yalnız açıklama değişince`, {
      ac: (...args) => bankaIslemi(id, "ev-correct")(...args), kutu, tur: 1, dokun: () => page.fill(`${UST} form [name="description"]`, "Yeni açıklama"),
      karsilastir: async ({ on, gorOnce, gorSonra }) => {
        const yeniId = sonuncu();
        if (!ok(yeniId && yeniId !== id && store.get("SELECT status FROM fin_events WHERE id = ?", id).status !== "active", `${on}: eskisi ters kaydedildi, düzeltilmiş yeni işlem yazıldı`)) return;
        const farklar = gorunumFarki(yaprak(ozet), yaprak(await islemOzeti(yeniId)));
        const baska = farklar.filter(item => !/^\.(form\.description|aciklama|fatura\.note): "Dekont açıklaması" → "Yeni açıklama"$/.test(item));
        ok(farklar.length > baska.length && !baska.length, `${on}: yeni işlem açıklaması dışında eskisinin aynısı (form, fiş satırları, gün, valör, fatura)${baska.length ? ` — ${baska.slice(0, 10).join(" ; ")}` : ""}`);
        await sayilarAyni(on, gorOnce, gorSonra);
      },
    });
  };
  const fis = async body => (await yaz("banka fişi", `${B}/vouchers`, body)).id;
  await adim("banka-hesabi", "Hesabı Düzenle: ticari (IBAN, şube, denetim, işaretler), KMH'li vadesiz, vadeli, kredi, kredi kartı; pasif hesap", async () => {
    const satir = id => satirOku("bank_accounts", id);
    const duzenle = id => bankaHesabi(id, '[data-act="edit"]');
    await pencere("Hesabı Düzenle (ticari)", { ac: duzenle(garanti.id), kutu: { bankName: "Garanti BBVA", name: "Ticari TL", code: "GAR-TL", iban: /TR33/, branchName: "Meram Şubesi", branchCode: "0417", accountNo: "6299001", description: "Tahsilat hesabı", negativePolicy: "block", showOnInvoice: true, useCard: true, useCheque: true, useNote: false, usePos: true, balanceConfirmed: Boolean(satir(garanti.id).balance_confirmed ?? true) } });
    await pencere("Hesabı Düzenle (KMH, eksi açılış)", { ac: duzenle(kmh.id), kutu: { bankName: "Akbank", name: "KMH Hesabı", code: "AKB-KMH", creditLimit: 55500, description: "Eksi açılışlı", useCard: false, useCheque: false, useNote: true, usePos: false } });
    await pencere("Hesabı Düzenle (vadeli)", { ac: duzenle(vadeli.id), kutu: { bankName: "Halkbank", name: "Vadeli Mevduat", code: "HLK-VD", branchName: "Selçuklu", description: "32 gün" } });
    await pencere("Hesabı Düzenle (kredi)", { ac: duzenle(kredi.id), kutu: { bankName: "Garanti BBVA", name: "İşletme Kredisi", code: "GAR-KR", creditLimit: 250000, description: "36 ay" } });
    await pencere("Kredi Kartını Düzenle", { ac: duzenle(kart2.id), kutu: { name: "Bonus", cardLast4: "5678", creditLimit: 61500, statementDay: "23", dueDay: "4", code: "GAR-BONUS", negativePolicy: "off", description: "Ortak kart" } });
    await pencere("Kredi Kartını Düzenle (öbür kart)", { ac: duzenle(kart1.id), kutu: { name: "World", cardLast4: "1234", creditLimit: 40000, statementDay: "7", dueDay: "17" } });
  });
  await adim("banka-acilis", "Açılışı Düzelt: artı, KMH'de eksi, kredi kartı borcu — tutar, işaret, gün ve Bakiye Doğrulandı aynı", async () => {
    for (const [ad, id, tutar, gun] of [["ticari", garanti.id, 72345.67, "2026-07-14"], ["KMH, eksi", kmh.id, -4321.09, "2026-07-15"], ["kredi kartı", kart2.id, 2750.4, "2026-07-20"]]) {
      const acilis = async () => {
        const kart = await must("hesap", api.get(`${B}/accounts/${id}`));
        const a = kart.account || kart;
        return JSON.stringify([a.opening?.amountMinor, a.opening?.date, a.openingDate, a.balanceConfirmed, a.balanceMinor]);
      };
      const once = await acilis();
      const mizan = mizanYalin((await bakiyeler()).mizan);
      console.log(`    [açılış ${ad}] ${once}`);
      await pencere(`Açılışı Düzelt (${ad})`, {
        ac: bankaHesabi(id, '[data-act="opening"]'), kutu: { openingDate: gun, openingAmount: tutar, confirmed: true },
        karsilastir: async ({ on }) => {
          const sonra = await acilis();
          ok(sonra === once, `${on}: açılış tutarı, günü, Bakiye Doğrulandı ve bakiye aynı${sonra === once ? "" : ` — ${once} → ${sonra}`}`);
          ok(mizanYalin((await bakiyeler()).mizan) === mizan, `${on}: banka alt hesapları aynı`);
        },
      });
    }
  });
  await adim("banka-duzelt", "İşlemi Düzelt: masraf (BSMV, KDV'li faturalı, vergisiz), faiz, diğer gelir / gider, kart borcu, kredi, ücretli ve valörlü transfer; Açıklamayı Düzelt", async () => {
    const ek = { description: "Dekont açıklaması", reference: "DKN-41" };
    const bsmv = await fis({ type: "fee", accountId: garanti.id, amount: "52,75", date: "2026-08-19", feeType: "swift", tax: "bsmv_incl", taxRate: "4", ...ek });
    const kdvli = await fis({ type: "fee", accountId: garanti.id, amount: "118,80", date: "2026-08-20", feeType: "hesap-isletim", tax: "vat_incl", taxRate: "10", partyId: saglayici, invoiceNo: "MSR-88", ...ek });
    const vergisiz = await fis({ type: "fee", accountId: garanti.id, amount: "17,30", date: "2026-08-21", feeType: "pos-komisyonu", tax: "none", ...ek });
    const faizGelir = await fis({ type: "interest_in", accountId: vadeli.id, amount: "333,33", date: "2026-08-22", stoppageRate: "17,5", ...ek });
    const faizGider = await fis({ type: "interest_out", accountId: kmh.id, amount: "41,27", date: "2026-08-23", taxAmount: "6,19", ...ek });
    const gelir = await fis({ type: "other_in", accountId: garanti.id, amount: "205,05", date: "2026-08-24", gl: "646", ...ek });
    const gider = await fis({ type: "other_out", accountId: garanti.id, amount: "71,60", date: "2026-08-25", gl: "653", ...ek });
    const kartBorcu = await fis({ type: "card_payment", accountId: ziraat.id, cardAccountId: kart2.id, amount: "640,10", date: "2026-08-26", ...ek });
    const krediAl = await fis({ type: "loan_draw", accountId: garanti.id, loanAccountId: kredi.id, amount: "12.500", date: "2026-08-27", ...ek });
    const krediOde = await fis({ type: "loan_repay", accountId: garanti.id, loanAccountId: kredi.id, amount: "1.300,50", interestAmount: "88,45", date: "2026-08-28", ...ek });
    const transfer = (await yaz("transfer", `${B}/transfers`, { accountId: garanti.id, toAccountId: vadeli.id, amount: "2.020,20", date: "2026-08-28", valueDate: "2026-08-31", channel: "eft", feeAmount: "12,60", feeTax: "bsmv_incl", feeType: "fast", feeRate: "5", ...ek })).id;
    await duzelt("İşlemi Düzelt (masraf, BSMV %4)", bsmv, { accountId: garanti.id, date: "2026-08-19", feeType: "swift", taxRate: 4, amount: 52.75, ...ek });
    await duzelt("İşlemi Düzelt (masraf, KDV'li faturalı)", kdvli, { accountId: garanti.id, date: "2026-08-20", feeType: "hesap-isletim", tax: "vat_incl", taxRate: 10, amount: 118.8, invoiceNo: "MSR-88", ...ek });
    await duzelt("İşlemi Düzelt (masraf, vergisiz)", vergisiz, { accountId: garanti.id, date: "2026-08-21", feeType: "pos-komisyonu", tax: "none", amount: 17.3, ...ek });
    await duzelt("İşlemi Düzelt (faiz geliri, stopaj)", faizGelir, { accountId: vadeli.id, date: "2026-08-22", amount: 333.33, ...ek });
    await duzelt("İşlemi Düzelt (faiz gideri, BSMV)", faizGider, { accountId: kmh.id, date: "2026-08-23", amount: 41.27, taxAmount: 6.19, ...ek });
    await duzelt("İşlemi Düzelt (diğer gelir)", gelir, { accountId: garanti.id, date: "2026-08-24", amount: 205.05, gl: "646", ...ek });
    await duzelt("İşlemi Düzelt (diğer gider)", gider, { accountId: garanti.id, date: "2026-08-25", amount: 71.6, gl: "653", ...ek });
    await duzelt("İşlemi Düzelt (kart borcu, kartın bankası olmayan hesaptan)", kartBorcu, { accountId: ziraat.id, cardAccountId: kart2.id, date: "2026-08-26", amount: 640.1, ...ek });
    await duzelt("İşlemi Düzelt (kredi geri ödemesi)", krediOde, { accountId: garanti.id, loanAccountId: kredi.id, date: "2026-08-28", amount: 1300.5, interestAmount: 88.45, ...ek });
    await duzelt("İşlemi Düzelt (transfer: ücret, valör, kanal)", transfer, { accountId: garanti.id, toAccountId: vadeli.id, date: "2026-08-28", valueDate: "2026-08-31", channel: "eft", amount: 2020.2, feeAmount: 12.6, feeType: "fast", ...ek });
    await pencere("Açıklamayı Düzelt", { ac: bankaIslemi(krediAl, "ev-info"), kutu: ek });
    // Masraf türü Banka Ayarları'ndan kaldırılınca da eski masrafın türü ve hesabı korunmalı.
    const ozel = await must("ayarlar", api.get(`${B}/settings`));
    const turler = ozel.values.fee.types;
    await must("masraf türü ekle", api.put(`${B}/settings`, { values: { fee: { types: [...turler, { key: "", name: "Kiralık Kasa", gl: "653" }] } } }));
    const anahtar = (await must("ayarlar", api.get(`${B}/settings`))).values.fee.types.find(item => item.name === "Kiralık Kasa").key;
    const kasaMasrafi = await fis({ type: "fee", accountId: garanti.id, amount: "63,15", date: "2026-08-29", feeType: anahtar, tax: "bsmv_incl", taxRate: "5", ...ek });
    await must("masraf türünü kaldır", api.put(`${B}/settings`, { values: { fee: { types: turler } } }));
    await duzelt("İşlemi Düzelt (masraf türü ayarlardan kaldırılmış)", kasaMasrafi, { accountId: garanti.id, date: "2026-08-29", feeType: "kayittaki-tur", amount: 63.15, ...ek });
  });
  await adim("pos-karti", "POS'u Düzenle (her alanı standarttan farklı; komisyon vergisi sağlayıcının standardı değil) ve Komisyon Oranları", async () => {
    const ac = (id, act) => async () => {
      await bankaAc({ tab: "pos" }, '[data-pos-sub="terminals"]');
      await page.click(`${BANKA} [data-pos-sub="terminals"]`);
      await page.waitForSelector(`${BANKA} [data-pos-act="${act}"][data-pos="${id}"]`);
      await page.click(`${BANKA} [data-pos-act="${act}"][data-pos="${id}"]`);
    };
    await pencere("POS'u Düzenle (sanal, ödeme kuruluşu)", { ac: ac(pos2.id, "edit"), kutu: { name: "Sanal POS", bankAccountId: garanti.id, kind: "virtual", merchantNo: "UY-778", terminalNo: "T-19", providerKind: "payment_institution", tax: "vat_excl", valorRule: "calendar", valorDays: "11", installmentPayout: "single", blockDays: "13", provisionDays: "2", refundCommission: "proportional", settleMode: "manual", fixedFee: 1.25, description: /^Site/, providerAccountId: saglayici } });
    await pencere("POS'u Düzenle (mobil, BSMV Hariç)", { ac: ac(posEski.id, "edit"), kutu: { name: "Eski POS", bankAccountId: ziraat.id, kind: "mobile", providerKind: "bank", tax: "bsmv_excl", valorRule: "calendar", valorDays: "40", merchantNo: "", terminalNo: "" } });
    const oranlar = async () => JSON.stringify((await must("pos", api.get(`${B}/pos/${pos2.id}`))).rates.map(({ installments, rate, valorDays }) => ({ installments, rate, valorDays })));
    const once = await oranlar();
    await pencere("Komisyon Oranları (dokunmadan)", {
      // Tek tur: aynı güne ikinci oran kaydı bilerek reddedilir (pos-rate-exists: "oran kaydı yerinde değiştirilmez, yeni bir tarih seçin").
      ac: ac(pos2.id, "rates"), tur: 1, karsilastir: async ({ on }) => {
        const sonra = await oranlar();
        ok(once === sonra, `${on}: geçerli oranlar ve valör günleri aynı${once === sonra ? "" : ` — ${once} → ${sonra}`}`);
      },
    });
  });
  await adim("banka-ayarlari", "Banka Ayarları: her ayar standarttan farklı; dokunmadan kaydedince aynı; varsayılan hesabı / POS'u pasif olmuş ayarda da", async () => {
    const ayarHesabi = await hesap("ayar hesabı", { bankName: "Şekerbank", name: "Ayar Hesabı", kind: "demand", code: "SKR-AYAR", ...isaret, opening: { date: "2026-07-22", amount: "0", confirmed: true } });
    const ayarPosu = await posAc("ayar POS'u", { name: "Ayar POS'u", bankAccountId: ayarHesabi.id, kind: "physical", providerKind: "bank", tax: "bsmv_incl", valorRule: "business", valorDays: 3, validFrom: "2026-07-26", rates: [{ installments: 1, rate: "1,75" }] });
    const ayar = await must("ayarlar", api.get(`${B}/settings`));
    const values = {};
    for (const bolum of ayar.sections) {
      if (bolum.available === false) continue;
      for (const kalem of bolum.items) {
        if (kalem.available === false || kalem.type === "fixed") continue;
        const now = ayar.values[bolum.id]?.[kalem.key];
        let next = now;
        if (kalem.type === "select") next = kalem.options.map(([id]) => id).find(id => id !== now) ?? now;
        else if (kalem.type === "bool") next = !now;
        else if (kalem.type === "number") next = Math.min(kalem.max, Number(now || 0) + 2);
        else if (kalem.type === "account") next = ayarHesabi.id;
        else if (kalem.type === "pos") next = ayarPosu.id;
        else if (kalem.type === "gl") next = kalem.allowed.find(code => code !== now) ?? now;
        else if (kalem.type === "text") next = "ABC";
        else if (kalem.type === "feeTypes") next = [...now, { key: "", name: "Kiralık Kasa", gl: "653" }];
        (values[bolum.id] ||= {})[kalem.key] = next;
      }
    }
    try {
      const yeniAyar = await must("ayarları değiştir", api.put(`${B}/settings`, { values }));
      const kutu = {};
      for (const [bolum, kalemler_] of Object.entries(values)) for (const key of Object.keys(kalemler_)) if (["string", "number", "boolean"].includes(typeof yeniAyar.values[bolum][key])) kutu[`${bolum}.${key}`] = String(yeniAyar.values[bolum][key]);
      console.log(`    [ayarlar] ${Object.entries(kutu).map(([key, value]) => `${key}=${value}`).join(", ")}`);
      const ac = async () => {
        await bankaAc({ tab: "settings" }, '[data-settings] [data-act="save-settings"]');
        if ((await page.getAttribute(`${BANKA} [data-act="advanced"]`, "aria-expanded")) !== "true") await page.click(`${BANKA} [data-act="advanced"]`);
      };
      const ortak = { ac, form: `${BANKA} [data-settings]`, kaydet: '[data-act="save-settings"]', kapanir: false };
      await pencere("Banka Ayarları (hepsi standarttan farklı)", { ...ortak, kutu });
      await must("Varsayılan POS pasif", api.post(`${B}/pos/${ayarPosu.id}/status`, { status: "passive" }));
      await must("Varsayılan hesap pasif", api.post(`${B}/accounts/${ayarHesabi.id}/status`, { status: "passive" }));
      await pencere("Banka Ayarları (varsayılan hesap ve POS pasif)", { ...ortak, kutu });
    } finally {
      await must("ayarları sıfırla", api.post(`${B}/settings/reset`, {}));
    }
  });

  // ==================== MALİYET ====================
  await adim("maliyet-karti", "Maliyet Hesap Kartı: dolu kart (adı değişmiş kart, miktar, fiyat, küsurlu sayı) dokunmadan kaydedilir", async () => {
    await must("sektör", api.post(`${W}/insight/sector`, { sectorId: "dusakabin", source: "manual" }));
    const KART = "cam/100x100-oval-kabin";
    const kart = (await must("maliyet", api.get("/api/maliyet"))).kartlar[KART];
    const satirlar = kart.satirlar.map(({ id, ad, birim }, index) => ({ id, ad: index ? ad : "Özel Profil", birim, miktar: index % 2 ? 2.375 + index : null, fiyat: index % 3 ? 11.05 + index : null }));
    await must("maliyet kaydı", api.put("/api/maliyet", { kartlar: [{ kod: KART, rev: kart.rev, ad: "Oval Kabin Özel", satirlar }] }));
    await page.reload();
    await page.waitForSelector("#hof-sidecard", { timeout: 60000 });
    await page.waitForFunction(() => Boolean(window.HOF?.stock?.open));
    bekleyen = 0;
    await otur();
    await pencere("Maliyet Hesap Kartı", {
      ac: async () => {
        await page.evaluate(() => void window.HOF.stock.open());
        await page.waitForSelector(`${MODAL} .hof-stock-modal [data-act="maliyet"]`);
        await otur();
        await page.click(`${MODAL} .hof-stock-modal [data-act="maliyet"]`);
      },
      form: `${UST} [data-maliyet]`, kaydet: "[data-kaydet]", kapanir: false,
    });
  });

  // ==================== YETKİSİ AZ KULLANICI ====================
  await adim("yetki", "Aynı pencereler, alanlardan bazısını görmeyen kullanıcıyla: fatura / banka / çek / taksit yetkisi olmayan muhasebe, yalnız kendi tahsilatını girebilen personel, avukat", async () => {
    const PAROLA = "Yetkisi-Az-2026!";
    const kullanici = async (username, role, remove = [], add = []) => {
      await must(username, api.post("/api/admin/users", { username, name: username, role, password: PAROLA, mustChangePassword: false, grants: { add, remove } }));
      return kullaniciSayfasi(username, PAROLA);
    };
    const asil = page;
    const id = await cari("Yetki Müşterisi", { registeredOn: "2026-08-02", phone: "0535 717 27 37", taxNo: "4840847211", partyKind: "company", taxOffice: "Meram", dueDays: 21, groupId: grup, subgroupId: altGrup, iban: "TR330006100519786457841326", note: "Risk notu", caseKey: "2026/419", caseTitle: "Yetki Kişisi" });
    await satis(id, "2026-08-14", 1, { rest: "open" });
    const f = await satis(id, "2026-08-14", 2, { rest: "open", dueDate: "2026-11-12" });
    const bagli = await hareket(id, { kind: "in", amount: "250", date: "2026-08-18", method: "bank", bankAccountId: garanti.id, invoiceId: f, note: "Faturaya" });
    const posla = await hareket(id, { kind: "in", amount: "91,20", date: "2026-08-19", method: "card", posId: pos2.id, posInstallments: 3, authCode: "YTK1", cardLast4: "9090", note: "Kartla" });
    const kart = await kartAc(id, { name: "Yetki Kartı", refNo: "Y-1", total: "1.500", firstDue: "2026-09-24", groupId: grup, subgroupId: altGrup, phone: "0535 818 28 38", caseKey: "2026/419", caseTitle: "Yetki Kişisi" });
    const satirlar = kalemler(kart);
    const taksitli = await kartTahsil(kart, { kind: "in", amount: "120", date: "2026-08-26", method: "bank", bankAccountId: garanti.id, itemId: satirlar[1].id, note: "Taksite" });
    const cek = await yaz("çek", `${W}/cheques`, { direction: "in", instrument: "cheque", accountId: id, amount: "333", issueDate: "2026-08-20", dueDate: "2026-11-30", serialNo: "Y-301", bank: "Ziraat", drawer: "Keşideci", invoiceId: f, note: "Not" });
    const cekKartli = await yaz("çek", `${W}/cheques`, { direction: "in", instrument: "note", accountId: id, planId: kart, amount: "144", issueDate: "2026-08-21", dueDate: "2026-11-29", serialNo: "Y-302", bank: "Ziraat", drawer: "Keşideci", note: "Not" });
    const urun = await yaz("ürün", `${W}/stock`, { kind: "product", code: "YTK-1", name: "Yetki Ürünü", unit: "Adet", minQty: "3", unitPrice: "40", salePrice: "65", openingQty: "9", openingDate: "2026-08-03", category: "Deneme", vatRate: 10 });
    const eskiler = new Set(store.all("SELECT id FROM stock_moves WHERE item_id = ?", urun.id).map(row => row.id));
    await yaz("çıkış", `${W}/stock/${urun.id}/moves`, { kind: "out", qty: "2", unitPrice: "65", date: "2026-08-22", note: "Veresiye", pay: "account", accountId: id });
    const cikis = store.all("SELECT id FROM stock_moves WHERE item_id = ?", urun.id).map(row => row.id).find(value => !eskiler.has(value));
    const kdvli = await fis({ type: "fee", accountId: garanti.id, amount: "236,40", date: "2026-08-27", feeType: "hesap-isletim", tax: "vat_incl", taxRate: "10", partyId: saglayici, invoiceNo: "MSR-99", description: "Yıllık ücret", reference: "R-9" });
    const kartlar = [cariKarti(id), taksitKarti(kart), `${W}/invoices/${f}`];
    const cekPenceresi = (kim, more = {}) => pencere(`Çek Düzenle — ${kim}`, { ac: cekDuzenle(cek.id), kartlar, tur: 1, kutu: { amount: 333, serialNo: "Y-301", note: "Not", accountId: id, ...more } });
    try {
      page = await kullanici("faturasiz", "muhasebe", ["invoices.view", "invoices.manage"]);
      await pencere("Tahsilat (faturaya bağlı) — Fatura yetkisi yok", { ac: hareketDuzelt(id, bagli), kartlar, tur: 1, kutu: { amount: 250, date: "2026-08-18", method: "bank", bankAccountId: garanti.id, note: "Faturaya" } });
      await cekPenceresi("Fatura yetkisi yok");
      await pencere("Cariyi Düzenle — Fatura yetkisi yok", { ac: cariDuzenle(id), kartlar, tur: 1, kutu: { name: "Yetki Müşterisi", taxNo: "4840847211", dueDays: "21", note: "Risk notu", groupId: grup, subgroupId: altGrup } });
      // Faturalı masrafın Düzelt'i bu kullanıcıya kapalı ve nedeni yazılı: kayıt sessizce KDV'siz masrafa dönemez.
      await page.evaluate(value => void window.HOF.bank.openEvent(value), kdvli);
      await page.waitForSelector(`${BANKA} [data-act="ev-correct"]`);
      ok(await page.$eval(`${BANKA} [data-act="ev-correct"]`, node => node.disabled && /Fatura Yönetimi/.test(node.title)), "İşlemi Düzelt (KDV'li masraf) — Fatura yetkisi yok: Düzelt kapalı, nedeni yazılı");
      await kapat();
      await page.context().close();
      page = await kullanici("bankasiz", "muhasebe", ["bank.view", "bank.move", "bank.transfer", "bank.cancel", "bank.reports", "bank.accounts", "bank.pos", "bank.commission"]);
      await pencere("Tahsilat (havale) — Banka yetkisi yok", { ac: hareketDuzelt(id, bagli), kartlar, tur: 1, kutu: { amount: 250, method: "bank", bankAccountId: garanti.id, invoiceId: f, note: "Faturaya" } });
      await pencere("Tahsilat (POS) — Banka yetkisi yok", { ac: hareketDuzelt(id, posla), kartlar, tur: 1, kutu: { amount: 91.2, method: "card", posId: pos2.id, posInstallments: "3", authCode: "YTK1", cardLast4: "9090" } });
      await pencere("Karttan Tahsilat (havale) — Banka yetkisi yok", { ac: taksitTikla(kart, `[data-edit-entry="${taksitli}"]`), kartlar, tur: 1, kutu: { amount: 120, method: "bank", bankAccountId: garanti.id, itemId: satirlar[1].id } });
      await cekPenceresi("Banka yetkisi yok", { invoiceId: f });
      await page.context().close();
      page = await kullanici("carisiz", "muhasebe", ["accounts.view", "accounts.manage", "accounts.collect"]);
      await pencere("Çıkışı Düzelt (veresiye) — Cari yetkisi yok", { ac: stokTikla(urun.id, `[data-edit-move="${cikis}"]`), kartlar, tur: 1, kutu: { qty: 2, unitPrice: 65, date: "2026-08-22", note: "Veresiye" } });
      await pencere("Çek Düzenle — Cari yetkisi yok", { ac: cekDuzenle(cek.id), kartlar, tur: 1, kutu: { amount: 333, serialNo: "Y-301", note: "Not" } });
      await pencere("Kartı Düzenle — Cari yetkisi yok", { ac: taksitTikla(kart, '[data-act="edit"]'), kartlar, tur: 1, kutu: { name: "Yetki Kartı", refNo: "Y-1", total: 1500, groupId: grup, subgroupId: altGrup, phone: "0535 818 28 38" } });
      await page.context().close();
      page = await kullanici("taksitsiz", "muhasebe", ["plans.view", "plans.manage", "plans.collect"]);
      await pencere("Senet Düzenle (taksite sayılmış) — Taksit yetkisi yok", { ac: cekDuzenle(cekKartli.id), kartlar, tur: 1, kutu: { amount: 144, serialNo: "Y-302", note: "Not" } });
      const listeden = async () => {
        await page.click("#hof-sidecard [data-action=accounts]");
        await page.waitForSelector(`${MODAL} [data-accounts] [data-account="${id}"], ${MODAL} [data-accounts] [data-open="${id}"]`);
        await otur();
        await page.locator(`${MODAL} [data-accounts] [data-account="${id}"], ${MODAL} [data-accounts] [data-open="${id}"]`).first().click();
        await page.waitForSelector(`${MODAL} [data-accounts] [data-act="edit"]`);
        await otur();
        await page.click(`${MODAL} [data-accounts] [data-act="edit"]`);
      };
      await pencere("Cariyi Düzenle (Cari listesinden açılmış) — Taksit yetkisi yok", { ac: listeden, kartlar, tur: 1, kutu: { name: "Yetki Müşterisi", groupId: grup, subgroupId: altGrup, dueDays: "21" } });
      await page.reload();
      await page.waitForSelector("#hof-sidecard", { timeout: 60000 });
      bekleyen = 0;
      await otur();
      // Arama, zil, kayıt paneli, Vade Takip ve fatura kartı doğrudan açar (HOF.accounts.open): liste hiç yüklenmemiştir.
      await pencere("Cariyi Düzenle (doğrudan açılmış) — Taksit yetkisi yok", { ac: cariDuzenle(id), kartlar, tur: 1, kutu: { name: "Yetki Müşterisi", groupId: grup, subgroupId: altGrup, dueDays: "21" } });
      await page.context().close();
      page = await kullanici("avukat1", "avukat");
      await pencere("Tahsilat (havale) — Avukat", { ac: hareketDuzelt(id, bagli), kartlar, tur: 1, kutu: { amount: 250, method: "bank", bankAccountId: garanti.id, invoiceId: f } });
      await pencere("Ürünü Düzenle — Avukat", { ac: stokTikla(urun.id, '[data-act="edit"]'), kartlar, tur: 1, kutu: { code: "YTK-1", minQty: 3, unitPrice: 40, salePrice: 65, vatRate: "10", category: "Deneme" } });
      await page.context().close();
      page = await kullanici("personel1", "personel");
      const personelApi = await server.login("personel1", PAROLA);
      const kendi = (await must("personelin tahsilatı", personelApi.post(`${W}/accounts/${id}/entries`, { kind: "in", amount: "44,40", date: "2026-08-30", method: "bank", bankAccountId: garanti.id, invoiceId: f, note: "Personel aldı" }))).entryId;
      const kendiPos = (await must("personelin POS tahsilatı", personelApi.post(`${W}/accounts/${id}/entries`, { kind: "in", amount: "55,50", date: "2026-08-30", method: "card", posId: pos2.id, posInstallments: 3, authCode: "PRS1", cardLast4: "7070", note: "Personel çekti" }))).entryId;
      await pencere("Tahsilat (havale, faturaya bağlı) — Personel, kendi tahsilatı", { ac: hareketDuzelt(id, kendi), kartlar, tur: 1, kutu: { amount: 44.4, date: "2026-08-30", method: "bank", bankAccountId: garanti.id, note: "Personel aldı" } });
      await pencere("Tahsilat (POS) — Personel, kendi tahsilatı", { ac: hareketDuzelt(id, kendiPos), kartlar, tur: 1, kutu: { amount: 55.5, method: "card", posId: pos2.id, posInstallments: "3", authCode: "PRS1", cardLast4: "7070", note: "Personel çekti" } });
      await page.context().close();
      page = await kullanici("satissiz", "muhasebe", ["stock.sell"]);
      const dugme = await page.evaluate(() => window.HOF.can("stock.sell"));
      ok(!dugme, "kurulum: satışı olmayan kullanıcıda stock.sell yok");
      await pencere("Çıkışı Düzelt (veresiye) — Stok satışı yetkisi yok", { ac: stokTikla(urun.id, `[data-edit-move="${cikis}"]`), kartlar, tur: 1, kutu: { qty: 2, unitPrice: 65, pay: "account", accountId: id, date: "2026-08-22" } });
    } finally {
      if (page !== asil) await page.context().close().catch(() => null);
      page = asil;
    }
  });

  simdi = "son";
  const integrity = await must("Mutabakat Testi", api.get(`${W}/ledger/integrity`));
  ok(integrity.ok === true, `Mutabakat Testi temiz${integrity.ok ? "" : `: ${JSON.stringify(integrity.failures || integrity.checks?.filter(c => !c.ok)).slice(0, 300)}`}`);
} catch (error) {
  failed += 1;
  kirmizi.push(`${simdi || "kurulum"}: ${error.message.slice(0, 300)}`);
  console.log(`✗ beklenmeyen hata: ${error.stack || error.message}`);
} finally {
  ok(errors.length === 0, `sayfa hatası yok${errors.length ? `: ${errors.slice(0, 5).join(" | ")}` : ""}`);
  if (kirmizi.length) console.log(`\nKIRMIZI:\n${kirmizi.map(item => `  - ${item}`).join("\n")}`);
  console.log(`\n${failed ? "✗" : "✓"} senaryo-dokunmadan-para: ${passed} geçti, ${failed} kaldı (${Math.round((Date.now() - basladi) / 1000)} sn)`);
  await browser.close();
  await server.close();
  rmSync(root, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 });
  process.exitCode = failed ? 1 : 0;
}
