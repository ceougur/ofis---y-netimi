// ANA EKRAN VE MODÜL SAYIMI (2.5.6; docs/devir/ana-ekran-tasarim/GECIS-PLANI.md §5 madde 1 ve 9). Bir program kopyasını uydurma verilerle açar ve
//   (1) ana ekranın HER DURUMDAKİ bütün denetimlerini ve bilgilerini,
//   (2) her modülün, sekmenin, raporun başlığını, düğmelerini, dolu / boş oluşunu ve sayfa hatasını,
//   (3) her tıklamanın gönderdiği istekleri JSON'a yazar. İkinci kip iki JSON'u karşılaştırır.
// Kullanım:
//   node test/e2e/ana-ekran-sayim.mjs [--program=<klasör>] [--veri=<klasör>] [--durum=<ad,ad|önek*>] [--parca=1/3] [--cikti=<dosya.json>] [--ekle] [--ekran=<klasör>] [--liste]
//   node test/e2e/ana-ekran-sayim.mjs --karsilastir <eski.json> <yeni.json> [--durum=<ad|önek*>] [--istisna=<dosya.json>] [--kisa]      (çıkış: 0 aynı, 1 eksik ya da farklı var, 2 kullanım hatası)
//   node test/e2e/ana-ekran-sayim.mjs --birlestir=<a.json,b.json,…> --cikti=<dosya.json>      (ayrı süreçlerde koşulan parçalar)
//   node test/e2e/ana-ekran-sayim.mjs --dok=<dosya.json> [--durum=<ad|önek*>]      (sayımın okunur listesi)
//   --ayrinti: her tıklama ekrana yazılır. --ekran=<klasör>: durumların ekran görüntüsü.
//   --kalem=<düzenli ifade>: tıklama durumlarında yalnız kimliği uyan denetimler (deneme için).
//   --parca=1/3: tıklama durumlarında (tik:*) denetimlerin üçte biri; dosyaya --ekle ile ya da --birlestir ile toplanır.
//   --veri verilmezse uydurma ofisler geçici klasörde üretilir ve silinir; verilirse orada saklanır (ikinci koşu yeniden üretmez). Her koşu verinin KOPYASINDA çalışır.
//   --ekle: çıktı dosyası varsa bu koşunun durumları ona eklenir (koşu parçalara bölünebilir).
// Seçiciler düzenden bağımsızdır (kimlik; ayrıntı ana-ekran-sayim-sayfa.mjs). Yeni düzende bir denetim menünün / sekmenin içindeyse, onu açan düğme role=tab, aria-haspopup ya da
// aria-expanded taşımalıdır; araç açıp içine bakar. Veri yazan istekler tıklama sırasında sunucuya GİTMEZ (tutulur, adresi yazılır); veri değişmez.
import { cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync } from "node:fs";
import { createRequire } from "node:module";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { withRealDate } from "../fixtures/gercek-saat.mjs";

process.env.TZ = "Europe/Istanbul";
process.env.HUKUK_LICENSE_URL = "http://127.0.0.1:9";
// Bilgisayarın vekil sunucu ayarı Yönetim › Sistem'in yazısına geçer; sayım onsuz koşar.
for (const k of Object.keys(process.env)) if (/^(https?|all|no)_proxy$/i.test(k)) delete process.env[k];
const { dokum, okuDosya, yazDosya } = await import("./ana-ekran-sayim-dosya.mjs");
const HERE = path.dirname(fileURLToPath(import.meta.url));
const DEPO = path.resolve(HERE, "..", "..");
const secenek = Object.fromEntries(process.argv.slice(2).filter(a => a.startsWith("--")).map(a => { const [k, ...v] = a.slice(2).split("="); return [k, v.length ? v.join("=") : true]; }));
const konum = process.argv.slice(2).filter(a => !a.startsWith("--"));

const anahtarOf = x => `${x.kimlik}|${x.ad}|${x.erisim}|${x.kez}`;
const tikBirlestir = (eski, yeni) => ({
  tiklamalar: [...eski.tiklamalar.filter(e => !yeni.tiklamalar.some(y => anahtarOf(y) === anahtarOf(e))), ...yeni.tiklamalar].sort((a, b) => anahtarOf(a).localeCompare(anahtarOf(b), "tr")),
  hatalar: [...new Set([...eski.hatalar, ...yeni.hatalar])],
});
if (secenek.karsilastir) {
  const { karsilastir } = await import("./ana-ekran-sayim-karsilastir.mjs");
  const dosyalar = [secenek.karsilastir === true ? null : secenek.karsilastir, ...konum].filter(Boolean);
  if (dosyalar.length !== 2) { console.error("İki dosya gerekli: --karsilastir <eski.json> <yeni.json>"); process.exit(2); }
  process.exit(karsilastir(dosyalar[0], dosyalar[1], { istisna: secenek.istisna || path.join(HERE, "veri", "ana-ekran-istisnalar.json"), kisa: Boolean(secenek.kisa), durum: typeof secenek.durum === "string" ? secenek.durum : "" }));
}

if (typeof secenek.dok === "string") {
  const d = typeof secenek.durum === "string" ? secenek.durum.split(",") : ["*"];
  console.log(dokum(okuDosya(secenek.dok), ad => d.some(x => (x.endsWith("*") ? ad.startsWith(x.slice(0, -1)) : ad === x))).join("\n"));
  process.exit(0);
}
/** Parçalı koşuların dosyaları tek dosyada: aynı durumun tıklamaları birleşir. */
if (typeof secenek.birlestir === "string") {
  const hepsi = [...secenek.birlestir.split(","), ...konum].filter(Boolean).map(y => okuDosya(y));
  if (new Set(hepsi.map(h => h.surum)).size > 1) { console.error("Dosyalar ayrı sürümlerden."); process.exit(2); }
  const durumlar = {};
  for (const [ad, d] of hepsi.flatMap(h => Object.entries(h.durumlar))) durumlar[ad] = d.tiklamalar && durumlar[ad]?.tiklamalar ? tikBirlestir(durumlar[ad], d) : d;
  yazDosya(String(secenek.cikti), { surum: hepsi[0].surum, durumlar: Object.fromEntries(Object.entries(durumlar).sort(([x], [y]) => x.localeCompare(y))) });
  console.log(`${hepsi.length} dosya, ${Object.keys(durumlar).length} durum → ${secenek.cikti}`);
  process.exit(0);
}

const { sayfaKitapligi } = await import("./ana-ekran-sayim-sayfa.mjs");
const { AN, KISI_PAROLASI, PAROLA, anOf, ofisKur, programAc } = await import("./ana-ekran-sayim-veri.mjs");
const R = path.resolve(typeof secenek.program === "string" ? secenek.program : DEPO);
const surum = JSON.parse(readFileSync(path.join(R, "package.json"), "utf8")).version;

// ---------- Durumlar ----------
const ROL_ADI = { yonetici: "admin", avukat: "avukat", muhasebe: "muhasebe", personel: "personel" };
/** ad → { ofis, rol, hazirla(sayfa), tur: "ana" | "tik" | "modul" } */
const DURUMLAR = {
  "ana:genel:secili-dolu": { ofis: "genel", hazirla: s => siparisKaydi(s) },
  "ana:genel:secili-supheli": { ofis: "genel", hazirla: s => kayitSec(s, "2026/103") },
  "ana:genel:arama-sonucsuz": { ofis: "genel", hazirla: s => ara(s, "eşleşmeyen-aranan-söz") },
  "ana:genel:alt-tablolu": { ofis: "genel", hazirla: s => siparisSekmesi(s, "Şantiye") },
  "ana:genel:genis-tablo": { ofis: "genel", hazirla: s => siparisSekmesi(s, "Geniş Liste") },
  "ana:genel:ikinci-sayfa": { ofis: "genel", hazirla: s => sayfaSec(s, "servis-rehberi") },
  "ana:genel:bos-sayfa": { ofis: "genel", hazirla: s => siparisSekmesi(s, "Not Defteri") },
  "ana:genel:bildirimler": { ofis: "genel", bildirimli: true },
  "ana:genel:avukat": { ofis: "genel", rol: "avukat", hazirla: s => siparisKaydi(s) },
  "ana:genel:muhasebe": { ofis: "genel", rol: "muhasebe", hazirla: s => siparisKaydi(s) },
  "ana:genel:personel": { ofis: "genel", rol: "personel", hazirla: s => siparisKaydi(s) },
  "ana:icra:yonetici": { ofis: "icra", hazirla: s => kayitSec(s, "2026/501") },
  "ana:icra:suzgec": { ofis: "icra", hazirla: s => s.locator(".filter-button").click() },
  "ana:icra:personel": { ofis: "icra", rol: "personel", hazirla: s => kayitSec(s, "2026/501") },
  "ana:icra:ikinci-sirket": { ofis: "icra", hazirla: s => sirketSec(s, "002") },
  "ana:bos:yonetici": { ofis: "bos" },
  "ana:bos:personel": { ofis: "bos", rol: "personel" },
  "ana:excelsiz:yonetici": { ofis: "excelsiz" },
  "ana:excelsiz:muhasebe": { ofis: "excelsiz", rol: "muhasebe" },
  "ana:excelsiz:personel": { ofis: "excelsiz", rol: "personel" },
  "ana:sheets:yonetici": { ofis: "sheets", hazirla: s => kayitSec(s, "S-1") },
  "ana:sheets:silinmis-satir": { ofis: "sheets", hazirla: s => kayitSec(s, "S-4") },
  "ana:devir:calisma-yili": { ofis: "devir" },
  "ana:devir:arsiv": { ofis: "devir", adres: "/?arsiv=2026" },
  "ana:devir:arsiv-personel": { ofis: "devir", rol: "personel", adres: "/?arsiv=2026" },
};
for (const ad of ["ana:genel:secili-dolu", "ana:genel:muhasebe", "ana:genel:personel", "ana:genel:bos-sayfa", "ana:genel:alt-tablolu", "ana:icra:yonetici", "ana:icra:suzgec", "ana:bos:yonetici", "ana:excelsiz:yonetici", "ana:sheets:yonetici", "ana:devir:arsiv"]) DURUMLAR[ad.replace("ana:", "tik:")] = { ...DURUMLAR[ad], tur: "tik" };
// Zamanla çıkan parçaların düğmeleri: lisans şeridi ve sağ alttaki ilk bildirim.
DURUMLAR["tik:bos:lisans-seridi"] = { ofis: "bos", tur: "tik", bildirimli: true, yalniz: "#hof-license-bar", hazirla: s => s.locator("#hof-license-bar button").waitFor() };
DURUMLAR["tik:genel:bildirim"] = { ofis: "genel", tur: "tik", bildirimli: true, yalniz: "#hof-notices", hazirla: s => s.locator("#hof-notices button").first().waitFor({ timeout: 20000 }) };
const MODUL_OBEKLERI = { gunluk: ["tasks", "messages", "accounts", "cash", "stock"], evrak: ["invoices", "cheques", "plans"], banka: ["bank"], rapor: ["analytics", "reports", "guide"], ayar: ["ayarlar", "kutular", "yeni", "kullanici", "liens"], yonetim: ["yonetim"] };
for (const rol of ["yonetici", "muhasebe", "personel"]) for (const [obek, kalemler] of Object.entries(MODUL_OBEKLERI)) DURUMLAR[`modul:${rol}:${obek}`] = { ofis: "genel", rol, tur: "modul", kalemler, hazirla: s => siparisKaydi(s) };
DURUMLAR["modul:icra:haciz"] = { ofis: "icra", tur: "modul", kalemler: ["liens"] };

const istenen = typeof secenek.durum === "string" ? secenek.durum.split(",").map(s => s.trim()).filter(Boolean) : ["*"];
const uyar = (ad, d) => (d.endsWith("*") ? ad.startsWith(d.slice(0, -1)) : ad === d);
let secilen = Object.keys(DURUMLAR).filter(ad => istenen.some(d => uyar(ad, d)));
if (secenek.liste) { console.log(secilen.join("\n")); process.exit(0); }
const [parcaNo, parcaSay] = typeof secenek.parca === "string" ? secenek.parca.split("/").map(Number) : [1, 1];
if (!secilen.length) { console.error(`Durum yok: ${istenen.join(", ")} (adlar için --liste)`); process.exit(2); }

// ---------- Ekranı hazırlama ----------
const bekle = ms => new Promise(r => setTimeout(r, ms));
const kacis = s => s.replace(/["\\]/g, "\\$&");
async function kayitSec(s, anahtar) {
  await s.locator(`.dynamic-table tbody tr[data-hof-key="${kacis(anahtar)}"] td`).nth(1).click();
  await s.waitForFunction(k => document.querySelector(".detail-panel")?.dataset.hofKey === k, anahtar, { timeout: 8000 });
}
/** Yönetici olmayan kişi ilk sayfayla açar; önce dolu sayfa seçilir. */
const siparisKaydi = async s => { await sayfaSec(s, "siparis-takip"); await kayitSec(s, "2026/101"); };
const siparisSekmesi = async (s, ad) => { await sayfaSec(s, "siparis-takip"); await sekmeSec(s, ad); };
const ara = (s, soz) => s.locator(".search-field input").fill(soz);
async function sekmeSec(s, ad) {
  await s.locator(".category-tab", { hasText: ad }).filter({ visible: true }).first().click();
  await s.waitForFunction(a => [...document.querySelectorAll(".category-tab.active")].some(n => n.textContent.includes(a)), ad, { timeout: 8000 });
}
async function sayfaSec(s, ad) {
  if (await s.evaluate(a => [...document.querySelectorAll(".hof-page.is-current")].some(n => n.textContent.includes(a)), ad)) return;
  const dugme = s.locator(".hof-page-pick", { hasText: ad }).first();
  if (!(await dugme.isVisible())) {
    // Yeni düzende sayfa seçici kapalı bir listeyse: düğmeyi içeren kabı açan düğme aranır.
    const acicilar = s.locator("[aria-haspopup=menu],[aria-haspopup=true],[aria-haspopup=listbox],[aria-expanded=false]").filter({ visible: true });
    for (let i = 0; i < (await acicilar.count()) && !(await dugme.isVisible()); i += 1) { await acicilar.nth(i).click({ timeout: 1500 }).catch(() => {}); await bekle(150); if (!(await dugme.isVisible())) await s.keyboard.press("Escape"); }
  }
  await dugme.click();
  await s.waitForFunction(a => [...document.querySelectorAll(".hof-page.is-current,.hof-page-pick[aria-selected=true]")].some(n => n.textContent.includes(a)), ad, { timeout: 15000 });
  await bekle(800);
}
async function sirketSec(s, kod) {
  await s.locator("#hof-company [data-toggle]").click();
  await Promise.all([s.waitForEvent("load", { timeout: 20000 }), s.locator("#hof-company [data-pick]", { hasText: kod }).click()]);
}

const YONTEM_YAZAN = new Set(["POST", "PUT", "PATCH", "DELETE"]);
const KIMLIKLI = /[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/g;
const adresSade = u => { const x = new URL(u); return decodeURIComponent(x.pathname + x.search).replace(KIMLIKLI, "<kimlik>").replace(/\b(oturum|serbest|ofis)-[0-9a-f]{8,}\b/g, "$1-<kimlik>").replace(/([?&](?:t|_|v|since|ts)=)\d+/g, "$1#"); };

/** Oturum açık, durulmuş bir sayfa. */
async function sayfaAc(tarayici, yan, { rol = "yonetici", adres = "/", an = AN, bildirimli = false } = {}) {
  const baglam = await tarayici.newContext({ viewport: { width: 1920, height: 1080 }, locale: "tr-TR", timezoneId: "Europe/Istanbul", reducedMotion: "reduce", serviceWorkers: "block" });
  const giris = await baglam.request.post(`${yan.taban}/api/auth/login`, { data: { username: ROL_ADI[rol], password: rol === "yonetici" ? PAROLA : KISI_PAROLASI }, headers: { origin: yan.taban } });
  if (giris.status() !== 200) throw new Error(`${rol} girişi ${giris.status()}`);
  const s = await baglam.newPage();
  s.setDefaultTimeout(10000);
  await s.addInitScript(sayfaKitapligi);
  await withRealDate(() => s.clock.install({ time: Date.parse(an) }));
  await withRealDate(() => s.clock.setFixedTime(Date.parse(an)));
  const iz = { istekler: [], acik: 0, son: Date.now(), hatalar: [], tut: false, acilan: [] };
  await baglam.route(u => !String(u).startsWith(yan.taban), r => { iz.istekler.push({ satir: `DIŞ ${r.request().method()} ${new URL(r.request().url()).origin}${new URL(r.request().url()).pathname}`, kod: "gitmedi" }); return r.abort(); });
  await baglam.route(`${yan.taban}/api/**`, r => {
    const q = r.request();
    if (!iz.tut || !YONTEM_YAZAN.has(q.method())) return r.continue();
    iz.istekler.push({ satir: `${q.method()} ${adresSade(q.url())}`, kod: "tutuldu" });
    return r.fulfill({ status: 423, contentType: "application/json", body: JSON.stringify({ ok: false, error: "Sayım: yazma isteği tutuldu.", code: "sayim" }) });
  });
  s.on("request", q => { if (q.url().startsWith(yan.taban) && !/\/events/.test(q.url())) { iz.acik += 1; iz.son = Date.now(); } });
  const bitti = async q => {
    if (!q.url().startsWith(yan.taban) || /\/events/.test(q.url())) return;
    iz.acik = Math.max(0, iz.acik - 1); iz.son = Date.now();
    if (!/\/api\//.test(q.url()) || (iz.tut && YONTEM_YAZAN.has(q.method()))) return;
    const y = await q.response().catch(() => null);
    iz.istekler.push({ satir: `${q.method()} ${adresSade(q.url())}`, kod: y ? y.status() : "kesildi" });
  };
  s.on("requestfinished", bitti);
  s.on("requestfailed", bitti);
  // Sayfa yeniden yüklenince yarım kalan isteklerin bitişi bildirilmeyebilir: sayaç sıfırlanır.
  s.on("framenavigated", f => { if (f === s.mainFrame()) iz.acik = 0; });
  s.on("pageerror", e => iz.hatalar.push(`sayfa hatası: ${e.message.slice(0, 200)}`));
  s.on("console", m => m.type() === "error" && !/Failed to load resource|net::ERR/.test(m.text()) && iz.hatalar.push(`konsol: ${m.text().slice(0, 200)}`));
  baglam.on("page", p => { if (p !== s) iz.acilan.push(p); });
  s.on("dialog", d => { iz.acilan.push({ kutu: d.message() }); d.dismiss().catch(() => {}); });
  s.on("download", d => { iz.acilan.push({ dosya: d.suggestedFilename() }); d.cancel().catch(() => {}); });
  s.iz = iz;
  s.dur = async (sessiz = 300, enCok = 8000) => { const bas = Date.now(); while (Date.now() - bas < enCok) { if (iz.acik <= 0 && Date.now() - iz.son > sessiz) return true; await bekle(40); } return false; };
  s.tazele = async () => {
    iz.tut = false;
    await s.goto(yan.taban + adres);
    await s.waitForFunction(() => window.HOF?.isReady !== false && window.HOF?.accounts?.open && document.querySelector(".hof-side-item"), null, { timeout: 20000 });
    await s.dur(300);
    if (!bildirimli) await s.bosalt(16000);
    await s.dur(300);
  };
  /** Zamana bağlı parçalar (sağ alttaki bildirimler, lisans şeridi) kendi durumunda sayılır; öbür durumlarda saydamdır: tıklamayı örtmez, yazısı okunur. */
  // Uzun aralıklı arka plan yoklamaları (60 sn eşitleme, 2 dk rozet, 20 sn kurtarma hatırlatması) rastgele bir tıklamaya denk gelmesin: kurulmaz.
  await s.addInitScript(() => {
    const [aralik, bekleme] = [window.setInterval, window.setTimeout];
    window.setInterval = (fn, ms, ...a) => (ms >= 30000 ? 0 : aralik(fn, ms, ...a));
    window.setTimeout = (fn, ms, ...a) => (ms >= 20000 ? 0 : bekleme(fn, ms, ...a));
  });
  /** Bekleyen gecikmeli işler (açılış hatırlatmaları, pencere kapanınca yenileme) sahte saatte öne alınıp bitirilir. */
  s.bosalt = async (ms = 4000) => { for (let i = 0; i < 2; i += 1) { await s.clock.runFor(ms / 2); await s.dur(120, 6000); } };
  if (!bildirimli) {
    await s.addInitScript(() => { window.__sayimSakin = true; });
    await s.addInitScript(() => document.addEventListener("DOMContentLoaded", () => document.head.appendChild(Object.assign(document.createElement("style"), { textContent: "#hof-notices,#hof-toasts,.hof-toast,#hof-license-bar{opacity:0!important;pointer-events:none!important}#hof-notices *,#hof-toasts *,#hof-license-bar *{pointer-events:none!important}" }))));
  }
  await s.tazele();
  return s;
}

// ---------- Ana ekran sayımı ----------
const say = (s, kapsam = null) => s.evaluate(k => {
  const kok = k ? document.querySelector(k) : document.body;
  return { denetimler: window.__sayim.denetimler(kok).map(({ n, ...x }) => x), yazilar: window.__sayim.yazilar(kok), bilgiler: window.__sayim.bilgiler() };
}, kapsam);
/** n. denetimi (aynı kimlik + ad + erişim + kez) işaretler ve seçicisini verir. */
async function isaretle(s, x) {
  const var_ = await s.evaluate(k => {
    document.querySelectorAll("[data-sayim]").forEach(n => n.removeAttribute("data-sayim"));
    const hepsi = window.__sayim.denetimler(document.body);
    const ad = d => `${d.kimlik}|${d.ad}|${d.erisim}|${d.kez}`;
    // Rozet sayısı bu arada değişmişse (bildirim okundu) aynı denetim sayısız adıyla bulunur.
    const sayisiz = t => t.replace(/:? *\d+/g, "");
    const bul = hepsi.find(d => ad(d) === k) || hepsi.find(d => d.gorunur !== "kapalı" && sayisiz(ad(d)) === sayisiz(k)) || hepsi.find(d => d.gorunur !== "kapalı" && d.erisim && sayisiz(`${d.kimlik}|${d.erisim}`) === sayisiz(`${k.split("|")[0]}|${k.split("|")[2]}`));
    bul?.n.setAttribute("data-sayim", "1");
    return Boolean(bul);
  }, anahtarOf(x));
  return var_ ? s.locator("[data-sayim]").first() : null;
}
const imza = s => s.evaluate(() => JSON.stringify([window.HOF?.activeTab?.(), document.querySelector(".detail-panel")?.dataset.hofKey, location.href, window.__sayim.denetimler(document.body).filter(d => d.gorunur === "açık" && !d.n.matches(".hof-float")).map(d => d.kimlik + d.ad + d.etkin + ["aria-expanded", "aria-pressed", "aria-selected", "aria-current"].map(k => d.n.getAttribute(k) || "").join("/") + (d.n.checked || "")).join("\n")]));
async function kapatHepsi(s) {
  if (await s.evaluate(() => window.__sayim.sohbet().length)) { await s.locator('#hof-chat [data-act="close"]').click({ timeout: 1500 }).catch(() => {}); await bekle(200); }
  for (let i = 0; i < 4 && (await s.evaluate(() => window.__sayim.pencereler().length)); i += 1) {
    await s.keyboard.press("Escape");
    await bekle(260);
    // Kaydedilmemiş değişiklik sorusu çıkarsa kaydetmeden çıkılır.
    const vazgec = s.locator(".hof-modal-backdrop button", { hasText: /^(Kaydetmeden Kapat|Kaydetmeden Çık|Vazgeç|Kapat)$/ }).filter({ visible: true }).last();
    if (i >= 1 && (await vazgec.count())) await vazgec.click({ timeout: 1000 }).catch(() => {});
  }
}

const ortuluOku = s => s.evaluate(() => { const y = [scrollX, scrollY]; const o = window.__sayim.denetimler(document.body).filter(d => d.gorunur === "açık" && d.etkin && window.__sayim.ortulu(d.n)).map(d => `${d.kimlik}|${d.ad}|${d.erisim}|${d.kez}`); scrollTo(...y); return o; });

/** Bildirimler sırayla çıkar ve söner: her saniye okunur, görülen her bildirim toplanır; bildirimin örttüğü denetim "ortulu" yazılır. Son bildirim (kritik stok,
 *  rozetiyle birlikte gelir) görülmeden bitmez. Sayfanın geri kalanı son okumadan alınır; düz yazılar öteki durumlarda sayıldığı için burada tutulmaz. */
async function bildirimSay(s) {
  const okumalar = [], ortulu = new Set();
  for (let i = 0, rozet = 0; i < 60 && (i < 15 || rozet < 4); i += 1) {
    await bekle(1000);
    const o = await say(s);
    okumalar.push(o);
    if (o.bilgiler.some(b => b.tur === "rozet" && b.ad === "stock")) rozet += 1;
    for (const k of await ortuluOku(s)) ortulu.add(k);
  }
  const son = okumalar.at(-1), sade = x => `${x.kimlik}|${x.ad.replace(/\d+/g, "").trim()}`;
  const varOlan = new Set(son.denetimler.map(sade));
  const hepsi = new Map(son.denetimler.filter(x => x.gorunur !== "kapalı").map(x => [anahtarOf(x), { ...x, nerede: x.gorunur === "açık" ? "ekranda" : x.gorunur }]));
  const bilgi = new Map(son.bilgiler.map(b => [JSON.stringify(b), b]));
  for (const o of okumalar) {
    for (const x of o.denetimler) if (x.gorunur !== "kapalı" && !varOlan.has(sade(x))) hepsi.set(anahtarOf(x), { ...x, nerede: "bildirimde" });
    for (const b of o.bilgiler) if (b.tur === "bildirim") bilgi.set(JSON.stringify(b), b);
  }
  const denetimler = [...hepsi.values()].map(({ gorunur, ...x }) => ({ ...x, ...(ortulu.has(anahtarOf(x)) ? { ortulu: true } : {}) }));
  return { denetimler: denetimler.sort((a, b) => anahtarOf(a).localeCompare(anahtarOf(b), "tr")), bilgiler: [...bilgi.values()].sort((a, b) => `${a.tur}|${a.ad}|${a.deger}`.localeCompare(`${b.tur}|${b.ad}|${b.deger}`, "tr")), yazilar: [] };
}

async function anaSay(s, ekranAdi, { bildirimli } = {}) {
  await s.mouse.move(2, 2);
  if (secenek.ekran) { mkdirSync(secenek.ekran, { recursive: true }); await s.screenshot({ path: path.join(secenek.ekran, `${ekranAdi.replace(/:/g, "-")}.png`) }); }
  if (bildirimli) return bildirimSay(s);
  const ilk = await say(s);
  const hepsi = new Map(ilk.denetimler.map(x => [anahtarOf(x), { ...x, nerede: x.gorunur === "açık" ? "ekranda" : x.gorunur }]));
  const yazilar = new Set(ilk.yazilar);
  const bilgi = new Map(ilk.bilgiler.map(b => [JSON.stringify(b), b]));
  const ortulu = new Set(await ortuluOku(s));
  const bitir = () => {
    const denetimler = [...hepsi.values()].filter(x => x.nerede !== "kapalı").map(({ gorunur, ...x }) => ({ ...x, ...(ortulu.has(anahtarOf(x)) ? { ortulu: true } : {}) }));
    return { denetimler: denetimler.sort((a, b) => anahtarOf(a).localeCompare(anahtarOf(b), "tr")), bilgiler: [...bilgi.values()].sort((a, b) => `${a.tur}|${a.ad}|${a.deger}`.localeCompare(`${b.tur}|${b.ad}|${b.deger}`, "tr")), yazilar: [...yazilar].sort() };
  };
  const ekle = (yeni, nerede) => {
    for (const x of yeni.denetimler) {
      const k = anahtarOf(x);
      const eski = hepsi.get(k);
      if (x.gorunur === "kapalı" ? !eski : !eski || eski.nerede === "kapalı") hepsi.set(k, { ...x, nerede: x.gorunur === "kapalı" ? "kapalı" : nerede });
    }
    yeni.yazilar.forEach(t => yazilar.add(t));
    yeni.bilgiler.forEach(b => bilgi.set(JSON.stringify(b), b));
  };
  // Açılır parçalar: menü düğmeleri, seçili olmayan ekran sekmeleri, "Neden?" satırları. Veriyi değiştiren sekme / sayfa düğmeleri açıcı sayılmaz.
  const temel = await imza(s);
  const acicilar = await s.evaluate(() => window.__sayim.denetimler(document.body).filter(d => d.gorunur !== "kapalı" && d.etkin && !d.satirda && !d.n.closest(".hof-modal-backdrop,.category-bar,#hof-search") && (d.n.matches("summary,[aria-haspopup=menu],[aria-haspopup=true],[aria-expanded=false]:not([aria-haspopup=listbox])") || (d.n.matches("[role=tab][aria-selected=false]") && !d.n.matches(".hof-page-pick,.category-tab")))).map(({ n, ...x }) => x));
  const bilinen = new Set(acicilar.map(anahtarOf));
  const seciliSekme = await s.evaluate(() => document.querySelector("[data-home-tab][aria-selected=true]")?.dataset.homeTab || "");
  for (const a of acicilar) {
    // Sağdaki sekmelerden biri açıldıysa önce baştaki sekmeye dönülür; yoksa o sekmenin içindeki açılır satırlar (ör. "Neden?") görünmez kalır.
    if (seciliSekme && !(await s.locator(`[data-home-tab="${seciliSekme}"][aria-selected=true]`).count())) { await s.locator(`[data-home-tab="${seciliSekme}"]`).click({ timeout: 1500 }).catch(() => {}); await bekle(150); }
    const yer = await isaretle(s, a);
    if (!yer) { console.log(`  AÇILAMADI ${a.kimlik}`); continue; }
    s.iz.tut = true;
    await yer.click({ timeout: 2500 }).catch(() => {});
    await s.dur(200, 3000);
    await bekle(150);
    ekle(await say(s), `açılır: ${a.kimlik}`);
    // Açılan kutunun içindeki menü düğmeleri (ör. sayfa kutusundaki "+ Sayfa") de açılır.
    const icteki = (await s.evaluate(() => window.__sayim.denetimler(document.body).filter(d => d.gorunur !== "kapalı" && d.etkin && !d.satirda && !d.n.closest(".hof-modal-backdrop,#hof-search") && d.n.matches("[aria-haspopup=menu][aria-expanded=false]")).map(({ n, ...x }) => x))).filter(x => !bilinen.has(anahtarOf(x)));
    for (const x of icteki) {
      bilinen.add(anahtarOf(x));
      const ic = await isaretle(s, x);
      if (!ic) continue;
      await ic.click({ timeout: 2000 }).catch(() => {});
      await bekle(200);
      ekle(await say(s), `açılır: ${a.kimlik} › ${x.kimlik}`);
    }
    const tekrar = await isaretle(s, a);
    if ((await imza(s)) !== temel) { await s.keyboard.press("Escape"); await bekle(120); }
    if ((await imza(s)) !== temel && tekrar) { await tekrar.click({ timeout: 1500 }).catch(() => {}); await bekle(150); }
    await kapatHepsi(s);
    if ((await imza(s)) !== temel) { await s.mouse.click(1, 1); await bekle(120); }
  }
  // Üstüne gelince / sağ tıkla çıkanlar: tablo hücresi, kolon başlığı, kart satırı, belge ve işlem satırı.
  for (const [secici, ad, dugme] of [[".dynamic-table tbody tr td:nth-child(2)", "hücrenin üstüne gelince"], [".dynamic-table thead th:nth-child(3)", "kolon başlığının üstüne gelince"], [".dynamic-table thead th:nth-child(3)", "kolon başlığına sağ tık", "right"], ["#hof-documents [data-doc],#hof-documents li,#hof-documents figure", "belgenin üstüne gelince"], ["#hof-activity article,#hof-activity li", "işlem satırının üstüne gelince"], ["table[class*=free] tbody tr td:nth-child(2)", "boş sayfa hücresinin üstüne gelince"], ["table[class*=free] tbody tr td:nth-child(2)", "boş sayfa hücresine sağ tık", "right"], ["table[class*=free] thead th:nth-child(3)", "boş sayfa kolonunun üstüne gelince"]]) {
    const yer = s.locator(secici).filter({ visible: true }).first();
    if (!(await yer.count())) continue;
    s.iz.tut = true;
    await yer.hover({ timeout: 2000 }).catch(() => {});
    if (dugme) await yer.click({ button: dugme, timeout: 2000 }).catch(() => {});
    await bekle(350);
    ekle(await say(s), ad);
    if (dugme) { await s.keyboard.press("Escape"); await bekle(150); }
    await s.mouse.move(2, 2);
  }
  return bitir();
}

// ---------- Tıklama yardımcıları (ana-ekran-sayim-tik.mjs, ana-ekran-sayim-modul.mjs) ----------
// Zamanlayıcıyla ya da önbelleğe göre gelen istekler: yalnız kendi düğmesinde sayılır, başka tıklamaya yazılmaz. (Başlarken'in pencere kapanınca yenilenmesi; WhatsApp süre
// uyarısı; Yönetim'in mobil bağlantı yoklaması; belge önizlemesinin resmi — tarayıcı resmi bellekte tutuyorsa istek çıkmaz, pencerenin açıldığı ayrıca yazılır.)
const GECIKMELI = [
  { istek: /^GET \/api\/workspace\/getting-started\b/, sahip: /getting|gs-/i },
  { istek: /\/whatsapp\/connection\/expiry-notice\b/, sahip: /whatsapp/i },
  { istek: /^GET \/api\/admin\/mobile\/tunnel\b/, sahip: /mobil/i },
  { istek: /^GET \/api\/workspace\/documents\/[^/]+\/file\b/, sahip: /^(?!\[doc-view)/ },
];
const istekOzeti = (list, sahip = "") => [...new Set(list.filter(i => !GECIKMELI.some(g => g.istek.test(i.satir) && !g.sahip.test(sahip))).map(i => `${i.satir} → ${i.kod}`))].sort();
async function acilanlar(s) {
  const out = [];
  for (const p of s.iz.acilan.splice(0)) {
    if (p.kutu) out.push(`tarayıcı sorusu: ${p.kutu}`);
    else if (p.dosya) out.push(`dosya: ${p.dosya}`);
    else { await p.waitForLoadState("domcontentloaded", { timeout: 3000 }).catch(() => {}); const u = p.url(); out.push(`yeni sekme: ${/^https?:\/\/127/.test(u) ? adresSade(u) : u.split("?")[0]}`); await p.close().catch(() => {}); }
  }
  return out;
}
// ---------- Koşu ----------
const gecici = mkdtempSync(path.join(process.env.TMPDIR || tmpdir(), "ana-ekran-sayim-"));
const veriKok = typeof secenek.veri === "string" ? path.resolve(secenek.veri) : path.join(gecici, "veri");
mkdirSync(veriKok, { recursive: true });
const cikti = typeof secenek.cikti === "string" ? path.resolve(secenek.cikti) : "";
const sonuc = secenek.ekle && cikti && existsSync(cikti) ? okuDosya(cikti) : { surum, durumlar: {} };
const kaydet = () => cikti && yazDosya(cikti, sonuc);

const { chromium } = createRequire(pathToFileURL(path.join(existsSync(path.join(R, "node_modules")) ? R : DEPO, "package.json")).href)("playwright");
// Tarayıcı dışarı çıkamaz (vekil yok, yalnız yerel adres çözülür): WhatsApp bağlantısı açılmayı dener, adresi yazılır, istek gitmez.
const tarayici = await chromium.launch({ args: ["--lang=tr-TR", "--disable-component-update", "--no-proxy-server", "--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE 127.0.0.1"], env: { ...process.env, LANG: "tr_TR.UTF-8", LANGUAGE: "tr", LC_ALL: "tr_TR.UTF-8" } });
let dusen = 0;
const { modulSay } = await import("./ana-ekran-sayim-modul.mjs");
const { tikSay } = await import("./ana-ekran-sayim-tik.mjs");
try {
  secilen = secilen.sort((a, b) => Object.keys(DURUMLAR).findIndex(k => DURUMLAR[k].ofis === DURUMLAR[a].ofis) - Object.keys(DURUMLAR).findIndex(k => DURUMLAR[k].ofis === DURUMLAR[b].ofis));
  for (const ad of secilen) {
    const d = DURUMLAR[ad];
    const bas = Date.now();
    let s = null;
    let yan = null;
    // Her durum kendi veri kopyasında: bir durumun seçtiği sayfa / şirket sonrakine geçmez.
    const kopya = path.join(gecici, "kosu", ad.replace(/:/g, "-"));
    try {
      cpSync(await ofisKur(R, veriKok, d.ofis), kopya, { recursive: true });
      yan = await programAc(R, kopya, { an: anOf(d.ofis) });
      s = await sayfaAc(tarayici, yan, { rol: d.rol, adres: d.adres, an: anOf(d.ofis), bildirimli: d.bildirimli });
      if (d.hazirla) { await d.hazirla(s); await s.dur(); await bekle(600); await s.dur(); }
      const acilisHatasi = [...s.iz.hatalar];
      const olcum = d.tur === "modul" ? await modulSay(s, d.kalemler, { kapatHepsi, istekOzeti, acilanlar, bekle, isaretle, say, taban: yan.taban }) : d.tur === "tik" ? await tikSay(s, typeof secenek.kalem === "string" ? { ...d, kalem: secenek.kalem } : d, { say, imza, isaretle, kapatHepsi, acilanlar, istekOzeti, bekle, anahtarOf, parca: [parcaNo, parcaSay], ayrinti: Boolean(secenek.ayrinti) }) : await anaSay(s, ad, d);
      const yeni = { ...olcum, hatalar: [...new Set([...acilisHatasi, ...s.iz.hatalar])] };
      const onceki = sonuc.durumlar[ad];
      sonuc.durumlar[ad] = parcaSay > 1 && onceki?.tiklamalar && yeni.tiklamalar ? tikBirlestir(onceki, yeni) : yeni;
      const n = olcum.denetimler ? `${olcum.denetimler.length} denetim, ${olcum.bilgiler.length} bilgi` : olcum.tiklamalar ? `${olcum.tiklamalar.length} tıklama` : `${olcum.ekranlar.length} ekran`;
      console.log(`✓ ${ad}: ${n}${sonuc.durumlar[ad].hatalar.length ? `, ${sonuc.durumlar[ad].hatalar.length} hata` : ""} (${((Date.now() - bas) / 1000).toFixed(1)} sn)`);
    } catch (e) {
      dusen += 1;
      sonuc.durumlar[ad] = { sayilamadi: String(e.message).split("\n")[0].slice(0, 300) };
      if (s && secenek.ekran) await s.screenshot({ path: path.join(secenek.ekran, `HATA-${ad.replace(/:/g, "-")}.png`) }).catch(() => {});
      console.log(`✗ ${ad}: SAYILAMADI — ${e.message.slice(0, 600)}`);
    } finally {
      await s?.context().close().catch(() => {});
      await yan?.kapat().catch(() => {});
      rmSync(kopya, { recursive: true, force: true });
    }
    kaydet();
  }
} finally {
  await tarayici.close();
  rmSync(gecici, { recursive: true, force: true });
}
console.log(`Sürüm ${surum}: ${secilen.length} durum, sayılamayan ${dusen}${cikti ? ` → ${cikti}` : ""}`);
process.exit(dusen ? 1 : 0);
