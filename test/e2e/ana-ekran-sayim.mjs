// ANA EKRAN VE MODÜL SAYIMI (2.5.6; docs/devir/ana-ekran-tasarim/GECIS-PLANI.md §5 madde 1 ve 9). Bir program kopyasını uydurma verilerle açar ve
//   (1) ana ekranın HER DURUMDAKİ bütün denetimlerini ve bilgilerini,
//   (2) her modülün, sekmenin, raporun başlığını, düğmelerini, dolu / boş oluşunu ve sayfa hatasını,
//   (3) her tıklamanın gönderdiği istekleri JSON'a yazar. İkinci kip iki JSON'u karşılaştırır.
// Kullanım:
//   node test/e2e/ana-ekran-sayim.mjs [--program=<klasör>] [--veri=<klasör>] [--durum=<ad,ad|önek*>] [--parca=1/3] [--cikti=<dosya.json>] [--ekle] [--ekran=<klasör>] [--liste]
//   node test/e2e/ana-ekran-sayim.mjs --karsilastir <eski.json> <yeni.json> [--istisna=<dosya.json>]
//   --veri verilmezse uydurma ofisler geçici klasörde üretilir ve silinir; verilirse orada saklanır (ikinci koşu yeniden üretmez). Her koşu verinin KOPYASINDA çalışır.
//   --ekle: çıktı dosyası varsa bu koşunun durumları ona eklenir (koşu parçalara bölünebilir).
// Seçiciler düzenden bağımsızdır (kimlik; ayrıntı ana-ekran-sayim-sayfa.mjs). Yeni düzende bir denetim menünün / sekmenin içindeyse, onu açan düğme role=tab, aria-haspopup ya da
// aria-expanded taşımalıdır; araç açıp içine bakar. Veri yazan istekler tıklama sırasında sunucuya GİTMEZ (tutulur, adresi yazılır); veri değişmez.
import { cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

process.env.TZ = "Europe/Istanbul";
process.env.HUKUK_LICENSE_URL = "http://127.0.0.1:9";
const HERE = path.dirname(fileURLToPath(import.meta.url));
const DEPO = path.resolve(HERE, "..", "..");
const secenek = Object.fromEntries(process.argv.slice(2).filter(a => a.startsWith("--")).map(a => { const [k, ...v] = a.slice(2).split("="); return [k, v.length ? v.join("=") : true]; }));
const konum = process.argv.slice(2).filter(a => !a.startsWith("--"));

if (secenek.karsilastir) {
  const { karsilastir } = await import("./ana-ekran-sayim-karsilastir.mjs");
  const dosyalar = [secenek.karsilastir === true ? null : secenek.karsilastir, ...konum].filter(Boolean);
  if (dosyalar.length !== 2) { console.error("İki dosya gerekli: --karsilastir <eski.json> <yeni.json>"); process.exit(2); }
  process.exit(karsilastir(dosyalar[0], dosyalar[1], { istisna: secenek.istisna || path.join(HERE, "veri", "ana-ekran-istisnalar.json"), kisa: Boolean(secenek.kisa) }));
}

const { sayfaKitapligi } = await import("./ana-ekran-sayim-sayfa.mjs");
const { AN, KISI_PAROLASI, PAROLA, anOf, ofisKur, programAc } = await import("./ana-ekran-sayim-veri.mjs");
const R = path.resolve(typeof secenek.program === "string" ? secenek.program : DEPO);
const surum = JSON.parse(readFileSync(path.join(R, "package.json"), "utf8")).version;

// ---------- Durumlar ----------
const ROL_ADI = { yonetici: "admin", avukat: "avukat", muhasebe: "muhasebe", personel: "personel" };
/** ad → { ofis, rol, hazirla(sayfa), tur: "ana" | "tik" | "modul" } */
const DURUMLAR = {
  "ana:genel:secili-dolu": { ofis: "genel", hazirla: s => kayitSec(s, "2026/101") },
  "ana:genel:secili-supheli": { ofis: "genel", hazirla: s => kayitSec(s, "2026/103") },
  "ana:genel:secili-degil": { ofis: "genel", hazirla: s => ara(s, "eşleşmeyen-aranan-söz") },
  "ana:genel:alt-tablolu": { ofis: "genel", hazirla: s => sekmeSec(s, "Şantiye") },
  "ana:genel:genis-tablo": { ofis: "genel", hazirla: s => sekmeSec(s, "Geniş Liste") },
  "ana:genel:ikinci-sayfa": { ofis: "genel", hazirla: s => sayfaSec(s, "servis-rehberi") },
  "ana:genel:bos-sayfa": { ofis: "genel", hazirla: s => sekmeSec(s, "Not Defteri") },
  "ana:genel:bildirimler": { ofis: "genel", bildirimli: true },
  "ana:genel:avukat": { ofis: "genel", rol: "avukat", hazirla: s => kayitSec(s, "2026/101") },
  "ana:genel:muhasebe": { ofis: "genel", rol: "muhasebe", hazirla: s => kayitSec(s, "2026/101") },
  "ana:genel:personel": { ofis: "genel", rol: "personel", hazirla: s => kayitSec(s, "2026/101") },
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
for (const ad of ["ana:genel:secili-dolu", "ana:genel:personel", "ana:genel:bos-sayfa", "ana:genel:alt-tablolu", "ana:icra:yonetici", "ana:bos:yonetici", "ana:excelsiz:yonetici", "ana:sheets:yonetici", "ana:devir:arsiv"]) DURUMLAR[ad.replace("ana:", "tik:")] = { ...DURUMLAR[ad], tur: "tik" };
const MODUL_OBEKLERI = { gunluk: ["tasks", "messages", "accounts", "cash", "stock"], evrak: ["invoices", "cheques", "plans"], banka: ["bank"], rapor: ["analytics", "reports", "guide"], ayar: ["ayarlar", "kutular", "yeni", "kullanici", "liens"], yonetim: ["yonetim"] };
for (const rol of ["yonetici", "muhasebe", "personel"]) for (const [obek, kalemler] of Object.entries(MODUL_OBEKLERI)) DURUMLAR[`modul:${rol}:${obek}`] = { ofis: "genel", rol, tur: "modul", kalemler };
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
const ara = (s, soz) => s.locator(".search-field input").fill(soz);
async function sekmeSec(s, ad) {
  await s.locator(".category-tab", { hasText: ad }).filter({ visible: true }).first().click();
  await s.waitForFunction(a => [...document.querySelectorAll(".category-tab.active")].some(n => n.textContent.includes(a)), ad, { timeout: 8000 });
}
async function sayfaSec(s, ad) {
  const dugme = s.locator(".hof-page-pick", { hasText: ad }).first();
  if (!(await dugme.isVisible())) await s.locator("[aria-controls*=pages],[data-pages-menu]").filter({ visible: true }).first().click();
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
  await s.addInitScript(sayfaKitapligi);
  await s.clock.install({ time: Date.parse(an) });
  await s.clock.setFixedTime(Date.parse(an));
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
    iz.acik -= 1; iz.son = Date.now();
    if (!/\/api\//.test(q.url()) || (iz.tut && YONTEM_YAZAN.has(q.method()))) return;
    const y = await q.response().catch(() => null);
    iz.istekler.push({ satir: `${q.method()} ${adresSade(q.url())}`, kod: y ? y.status() : "kesildi" });
  };
  s.on("requestfinished", bitti);
  s.on("requestfailed", bitti);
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
    await s.dur(400);
    await bekle(400);
    await s.dur(300);
  };
  /** Zamana bağlı parçalar (sağ alttaki bildirimler, lisans şeridi) kendi durumunda sayılır; öbür durumlarda saydamdır: tıklamayı örtmez, yazısı okunur. */
  s.sakin = () => s.addStyleTag({ content: "#hof-notices,#hof-toasts,.hof-toast,#hof-license-bar{opacity:0!important;pointer-events:none!important}#hof-notices *,#hof-toasts *,#hof-license-bar *{pointer-events:none!important}" });
  const tazele = s.tazele;
  if (!bildirimli) s.tazele = async () => { await tazele(); await s.sakin(); };
  await s.tazele();
  return s;
}

// ---------- Ana ekran sayımı ----------
const say = (s, kapsam = null) => s.evaluate(k => {
  const kok = k ? document.querySelector(k) : document.body;
  return { denetimler: window.__sayim.denetimler(kok).map(({ n, ...x }) => x), yazilar: window.__sayim.yazilar(kok), bilgiler: window.__sayim.bilgiler() };
}, kapsam);
const anahtarOf = x => `${x.kimlik}|${x.ad}|${x.erisim}|${x.kez}`;
/** n. denetimi (aynı kimlik + ad + erişim + kez) işaretler ve seçicisini verir. */
async function isaretle(s, x) {
  const var_ = await s.evaluate(k => {
    document.querySelectorAll("[data-sayim]").forEach(n => n.removeAttribute("data-sayim"));
    const bul = window.__sayim.denetimler(document.body).find(d => `${d.kimlik}|${d.ad}|${d.erisim}|${d.kez}` === k);
    bul?.n.setAttribute("data-sayim", "1");
    return Boolean(bul);
  }, anahtarOf(x));
  return var_ ? s.locator("[data-sayim]").first() : null;
}
const imza = s => s.evaluate(() => JSON.stringify([window.HOF?.activeTab?.(), document.querySelector(".detail-panel")?.dataset.hofKey, location.href, window.__sayim.denetimler(document.body).filter(d => d.gorunur === "açık").map(d => d.kimlik + d.ad + d.etkin).join("\n")]));
async function kapatHepsi(s) {
  for (let i = 0; i < 4 && (await s.evaluate(() => window.__sayim.pencereler().length)); i += 1) {
    await s.keyboard.press("Escape");
    await bekle(260);
    // Kaydedilmemiş değişiklik sorusu çıkarsa kaydetmeden çıkılır.
    const vazgec = s.locator(".hof-modal-backdrop button", { hasText: /^(Kaydetmeden Kapat|Kaydetmeden Çık|Vazgeç|Kapat)$/ }).filter({ visible: true }).last();
    if (i >= 1 && (await vazgec.count())) await vazgec.click({ timeout: 1000 }).catch(() => {});
  }
}

async function anaSay(s, ekranAdi, { bildirimli } = {}) {
  await s.mouse.move(2, 2);
  if (secenek.ekran) { mkdirSync(secenek.ekran, { recursive: true }); await s.screenshot({ path: path.join(secenek.ekran, `${ekranAdi.replace(/:/g, "-")}.png`) }); }
  const ilk = await say(s);
  const hepsi = new Map(ilk.denetimler.map(x => [anahtarOf(x), { ...x, nerede: x.gorunur === "açık" ? "ekranda" : x.gorunur }]));
  const yazilar = new Set(ilk.yazilar);
  const bilgi = new Map(ilk.bilgiler.map(b => [JSON.stringify(b), b]));
  const ortulu = new Set(await s.evaluate(() => { const y = [scrollX, scrollY]; const o = window.__sayim.denetimler(document.body).filter(d => d.gorunur === "açık" && d.etkin && window.__sayim.ortulu(d.n)).map(d => `${d.kimlik}|${d.ad}|${d.erisim}|${d.kez}`); scrollTo(...y); return o; }));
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
  if (bildirimli) {
    // Bildirimler sırayla çıkar: 15 sn boyunca görülen her bildirim toplanır; hiçbiri bir düğmenin üstünü örtmemeli (örtülü olanlar "ortulu" ile yazılır).
    for (let i = 0; i < 15; i += 1) { await bekle(1000); const y = await say(s); ekle({ denetimler: y.denetimler, yazilar: [], bilgiler: y.bilgiler.filter(b => b.tur === "bildirim") }, "bildirimde"); }
    return bitir();
  }
  // Açılır parçalar: menü düğmeleri, seçili olmayan ekran sekmeleri, "Neden?" satırları. Veriyi değiştiren sekme / sayfa düğmeleri açıcı sayılmaz.
  const temel = await imza(s);
  const acicilar = await s.evaluate(() => window.__sayim.denetimler(document.body).filter(d => d.gorunur !== "kapalı" && d.etkin && !d.satirda && !d.n.closest(".hof-modal-backdrop,.category-bar,#hof-search") && (d.n.matches("summary,[aria-haspopup=menu],[aria-haspopup=true],[aria-expanded=false]:not([aria-haspopup=listbox])") || (d.n.matches("[role=tab][aria-selected=false]") && !d.n.matches(".hof-page-pick,.category-tab")))).map(({ n, ...x }) => x));
  for (const a of acicilar) {
    const yer = await isaretle(s, a);
    if (!yer) continue;
    s.iz.tut = true;
    await yer.click({ timeout: 2500 }).catch(() => {});
    await s.dur(200, 3000);
    await bekle(150);
    ekle(await say(s), `açılır: ${a.kimlik}`);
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

// ---------- Tıklamalar ----------
const sonucOku = s => s.evaluate(() => {
  const p = window.__sayim.ustPencere();
  return { pencere: p ? window.__sayim.pencere(p) : null, bildirim: [...document.querySelectorAll(".hof-toast,[data-sonner-toast]")].map(n => window.__sayim.duz(n.innerText)).filter(Boolean) };
});
const istekOzeti = list => [...new Set(list.map(i => `${i.satir} → ${i.kod}`))].sort();
async function acilanlar(s) {
  const out = [];
  for (const p of s.iz.acilan.splice(0)) {
    if (p.kutu) out.push(`tarayıcı sorusu: ${p.kutu}`);
    else if (p.dosya) out.push(`dosya: ${p.dosya}`);
    else { await p.waitForLoadState("domcontentloaded", { timeout: 3000 }).catch(() => {}); const u = p.url(); out.push(`yeni sekme: ${/^https?:\/\/127/.test(u) ? adresSade(u) : u.split("?")[0]}`); await p.close().catch(() => {}); }
  }
  return out;
}
/** Aynı sınıftan, kendi kimliği olmayan çok sayıda denetimden (kart kalemi, ödeme hapı) ilk ikisi tıklanır. */
const ORNEK_SINIR = 2;
const CIKIS = /action=logout/;
async function tikSay(s, ad, hazirla) {
  const ilk = await say(s);
  const sayac = new Map();
  let adaylar = ilk.denetimler.filter(x => x.gorunur !== "kapalı" && x.etkin && !/^input|^textarea|^select|^th/.test(x.tur) && !CIKIS.test(x.kimlik));
  adaylar = adaylar.filter(x => { const k = x.satirda ? x.kimlik.replace(/=[^ \]]+/g, "") : x.kimlik; const n = (sayac.get(k) || 0) + 1; sayac.set(k, n); return n <= ORNEK_SINIR; });
  adaylar = adaylar.filter((_, i) => i % parcaSay === parcaNo - 1);
  const temel = await imza(s);
  const out = [];
  for (const x of adaylar) {
    const yer = await isaretle(s, x);
    const kayit = { kimlik: x.kimlik, ad: x.ad, erisim: x.erisim, kez: x.kez };
    if (!yer) { out.push({ ...kayit, sonuc: ["denetim bulunamadı"], istekler: [] }); continue; }
    s.iz.istekler.length = 0; s.iz.hatalar.length = 0; s.iz.acilan.length = 0; s.iz.tut = true;
    const once = await imza(s);
    const hata = await yer.click({ timeout: 2500 }).then(() => null, e => (/intercepts pointer events/.test(e.message) ? "başka öğe üstünü örtüyor" : "tıklanamadı"));
    await bekle(120);
    await s.dur(250, 6000);
    await bekle(120);
    const { pencere, bildirim } = await sonucOku(s).catch(() => ({ pencere: null, bildirim: [] }));
    const sonuc = [hata && `HATA ${hata}`, pencere && `pencere: ${pencere.baslik}`, pencere?.ust && `üst yazı: ${pencere.ust}`, ...bildirim.map(b => `bildirim: ${b}`), ...(await acilanlar(s)), ...s.iz.hatalar].filter(Boolean);
    const simdi = await imza(s).catch(() => "");
    if (!pencere && simdi !== once) {
      const farkli = await s.evaluate(() => [location.pathname + location.search, window.HOF?.activeTab?.() || "", document.querySelector(".detail-panel")?.dataset.hofKey || "", document.querySelector(".hof-page.is-current b")?.textContent || ""]).catch(() => []);
      sonuc.push(`ekran değişti: ${farkli.join(" · ")}`);
    }
    out.push({ ...kayit, sonuc: sonuc.length ? sonuc : ["görünür değişiklik yok"], istekler: istekOzeti(s.iz.istekler) });
    await kapatHepsi(s).catch(() => {});
    if ((await imza(s).catch(() => "")) !== temel) { await s.keyboard.press("Escape").catch(() => {}); await bekle(100); }
    if ((await imza(s).catch(() => "")) !== temel) { await s.evaluate(() => localStorage.clear()).catch(() => {}); await s.tazele(); if (hazirla) { await hazirla(s); await s.dur(); await bekle(500); } }
  }
  return { tiklamalar: out };
}

// ---------- Koşu ----------
const gecici = mkdtempSync(path.join(process.env.TMPDIR || tmpdir(), "ana-ekran-sayim-"));
const veriKok = typeof secenek.veri === "string" ? path.resolve(secenek.veri) : path.join(gecici, "veri");
mkdirSync(veriKok, { recursive: true });
const cikti = typeof secenek.cikti === "string" ? path.resolve(secenek.cikti) : "";
const sonuc = secenek.ekle && cikti && existsSync(cikti) ? JSON.parse(readFileSync(cikti, "utf8")) : { bicim: 1, surum, durumlar: {} };
const kaydet = () => cikti && (mkdirSync(path.dirname(cikti), { recursive: true }), writeFileSync(cikti, bicimle(sonuc)));
/** Okunur ve makul boy: her dizi öğesi bir satır. */
function bicimle(v) {
  const yaz = (x, g) => (Array.isArray(x) ? (x.length ? `[\n${x.map(y => `${g} ${JSON.stringify(y)}`).join(",\n")}\n${g}]` : "[]") : x && typeof x === "object" && g.length < 4 ? `{\n${Object.entries(x).map(([k, y]) => `${g} ${JSON.stringify(k)}: ${yaz(y, `${g} `)}`).join(",\n")}\n${g}}` : JSON.stringify(x));
  return `${yaz(v, "")}\n`;
}

const { chromium } = createRequire(pathToFileURL(path.join(existsSync(path.join(R, "node_modules")) ? R : DEPO, "package.json")).href)("playwright");
const tarayici = await chromium.launch({ args: ["--lang=tr-TR"], env: { ...process.env, LANG: "tr_TR.UTF-8", LANGUAGE: "tr", LC_ALL: "tr_TR.UTF-8" } });
let dusen = 0;
const { modulSay } = await import("./ana-ekran-sayim-modul.mjs");
try {
  let yan = null;
  let acikOfis = "";
  secilen = secilen.sort((a, b) => Object.keys(DURUMLAR).findIndex(k => DURUMLAR[k].ofis === DURUMLAR[a].ofis) - Object.keys(DURUMLAR).findIndex(k => DURUMLAR[k].ofis === DURUMLAR[b].ofis));
  for (const ad of secilen) {
    const d = DURUMLAR[ad];
    const bas = Date.now();
    if (acikOfis !== d.ofis) {
      await yan?.kapat();
      const kaynak = await ofisKur(R, veriKok, d.ofis);
      const kopya = path.join(gecici, "kosu", d.ofis);
      cpSync(kaynak, kopya, { recursive: true });
      yan = await programAc(R, kopya, { an: anOf(d.ofis) });
      acikOfis = d.ofis;
    }
    let s = null;
    try {
      s = await sayfaAc(tarayici, yan, { rol: d.rol, adres: d.adres, an: anOf(d.ofis), bildirimli: d.bildirimli });
      if (d.hazirla && d.tur !== "modul") { await d.hazirla(s); await s.dur(); await bekle(600); await s.dur(); }
      const acilisHatasi = [...s.iz.hatalar];
      const olcum = d.tur === "modul" ? await modulSay(s, d.kalemler, { kapatHepsi, istekOzeti, acilanlar, bekle, isaretle, say, taban: yan.taban }) : d.tur === "tik" ? await tikSay(s, ad, d.hazirla) : await anaSay(s, ad, d);
      const eski = parcaSay > 1 && d.tur === "tik" ? sonuc.durumlar[ad]?.tiklamalar || [] : [];
      if (olcum.tiklamalar) olcum.tiklamalar = [...eski.filter(e => !olcum.tiklamalar.some(y => anahtarOf(y) === anahtarOf(e))), ...olcum.tiklamalar].sort((a, b) => anahtarOf(a).localeCompare(anahtarOf(b), "tr"));
      sonuc.durumlar[ad] = { ...olcum, hatalar: [...new Set([...acilisHatasi, ...s.iz.hatalar])] };
      const n = olcum.denetimler ? `${olcum.denetimler.length} denetim, ${olcum.bilgiler.length} bilgi` : olcum.tiklamalar ? `${olcum.tiklamalar.length} tıklama` : `${olcum.ekranlar.length} ekran`;
      console.log(`✓ ${ad}: ${n}${sonuc.durumlar[ad].hatalar.length ? `, ${sonuc.durumlar[ad].hatalar.length} hata` : ""} (${((Date.now() - bas) / 1000).toFixed(1)} sn)`);
    } catch (e) {
      dusen += 1;
      sonuc.durumlar[ad] = { sayilamadi: String(e.message).split("\n")[0].slice(0, 300) };
      if (s && secenek.ekran) await s.screenshot({ path: path.join(secenek.ekran, `HATA-${ad.replace(/:/g, "-")}.png`) }).catch(() => {});
      console.log(`✗ ${ad}: SAYILAMADI — ${e.message.slice(0, 600)}`);
    } finally {
      await s?.context().close().catch(() => {});
    }
    kaydet();
  }
  await yan?.kapat();
} finally {
  await tarayici.close();
  rmSync(gecici, { recursive: true, force: true });
}
console.log(`Sürüm ${surum}: ${secilen.length} durum, sayılamayan ${dusen}${cikti ? ` → ${cikti}` : ""}`);
process.exit(dusen ? 1 : 0);
