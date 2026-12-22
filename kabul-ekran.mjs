// OM-1 / OM-2 / OM-3 ekranda: gerçek admin.html + admin.js, taklit /api/operator, sahte saat, tarayıcı saat dilimi UTC (E30: öbür dilimler).
import { createRequire } from "node:module";
import { duzen, ist, kod, makine } from "./ortak-kabul.mjs";
import { ac } from "./taklit-uc.mjs";
import { BUGUN, kurulumlar, lisanslar, olaylar } from "./veri.mjs";
const { chromium } = createRequire("/home/user/ofis---y-netimi/package.json")("playwright");
const BUGUN_TUTMAZ = ["E1", "E2", "E3", "E4", "E5", "E6", "E7", "E8", "E9", "E10", "E11", "E12", "E13", "E14", "E15", "E16", "E17", "E18", "E19", "E20", "E21", "E22", "E23", "E24", "E25", "E26", "E27", "E28", "E29", "E30"];
const { hucre, bitir } = duzen(BUGUN_TUTMAZ);
const { s, adres, kapat } = await ac();
const tarayici = await chromium.launch();
const sorunlar = [];
const kur = (simdi = BUGUN) => Object.assign(s, { simdi, kurulumlar: kurulumlar(), lisanslar: lisanslar(), olaylar: olaylar(), istekler: [] });
async function sayfaAc(sekme, tz = "UTC", ek = {}) {
  const c = await tarayici.newContext({ timezoneId: tz, locale: "tr-TR", viewport: { width: 1280, height: 900 }, ...ek });
  const p = await c.newPage();
  p.setDefaultTimeout(6000);
  p.on("pageerror", e => sorunlar.push(e.message));
  p.on("console", i => { if (i.type() === "error" && /script|module/i.test(i.text()) && !/inline style/i.test(i.text())) sorunlar.push(i.text()); });
  await p.clock.setFixedTime(new Date(s.simdi));
  await p.goto(`${adres}/admin#${sekme}`);
  await hazir(p, sekme);
  return p;
}
const BASLIK = { ozet: "Özet", kullananlar: "Kullananlar", hareketler: "Hareketler", lisanslar: "Lisanslar" };
const hazir = (p, sekme) => p.locator("#content h1", { hasText: BASLIK[sekme] }).waitFor();
const git = async (p, sekme) => { await p.locator(".tabs a", { hasText: BASLIK[sekme] }).click(); await hazir(p, sekme); };
const sade = t => t.replace(/\s+/g, " ").trim();
const cip = async (p, ad) => { const t = sade(await p.locator(".chip", { hasText: ad }).first().innerText()); return Number(t.match(/(\d[\d.]*)$/)?.[1].replace(/\./g, "")); };
const cipSec = (p, ad) => p.locator(".chip", { hasText: ad }).first().click();
const ofisler = p => p.locator("#installList > .rows > button.row").evaluateAll(l => l.map(b => b.dataset.machine.slice(-2)));
const satirlar = l => l.evaluateAll(d => d.map(e => ({ baslik: e.querySelector("b")?.textContent.trim(), yazi: e.innerText.replace(/\s+/g, " ").trim(), saat: e.querySelector("time")?.textContent.trim().slice(0, 10) })));
const hareketler = p => satirlar(p.locator("#eventList > .ev"));
const kez = y => y.match(/\d[\d.]* kez · (?:ilk \d\d\.\d\d\.\d{4}|2 aydan uzun süredir) · son \d\d\.\d\d\.\d{4}/)?.[0] || "tek";
const DURDUR = "Taşınan lisansın eski bilgisayarı durduruldu";
const durdurulan = l => l.filter(r => r.baslik === DURDUR).map(r => [r.saat, kez(r.yazi)]);
const kutu = async (p, ad) => { const b = p.locator("button.stat").filter({ has: p.locator("small", { hasText: new RegExp(`^${ad}$`) }) }); return [Number(await b.locator("strong").innerText()), (await b.locator("span").innerText()).trim()]; };
const bolum = (p, baslik) => p.locator("#content section.card").filter({ has: p.locator("h2", { hasText: baslik }) });
const pencere = p => p.locator("#modal");
const gecmis = async p => { await p.waitForFunction(() => { const k = document.querySelector("#modal [data-history]"); return k && !k.textContent.includes("Yükleniyor"); }); return satirlar(p.locator("#modal [data-history] > .ev")); };
const lisansKarti = async (p, ad) => { await p.locator("#licenseList button.row, #licenseList .row", { hasText: ad }).first().click(); return gecmis(p); };
const kapatPencere = async p => { await p.locator("#modalClose").click(); await pencere(p).waitFor({ state: "hidden" }); };
const ESKI = /^Gizlenen \d+ eski deneme · Göster$/;
const eskiSatir = p => p.locator("#content summary").filter({ hasText: ESKI });
const zorunlu = async (l, ad) => { if (!(await l.count())) throw Object.assign(new Error(ad), { yok: true }); return l; };
const yoksa = async is => { try { return await is(); } catch (e) { if (e.yok) return `${e.message} yok (özellik yok)`; throw e; } };

try {
  // ---------- Hareketler ----------
  kur();
  let p = await sayfaAc("hareketler");
  let l = await hareketler(p);
  await hucre("E1", "OM-1 Hareketler: tekrar eden uyarı tek satır, ilk günün tarihinde", [["09.02.2027", "tek"], ["01.02.2027", "10 kez · ilk 01.02.2027 · son 10.02.2027"], ["15.12.2026", "tek"], ["13.12.2026", "60 kez · ilk 13.12.2026 · son 10.02.2027"], ["11.12.2026", "10 kez · 2 aydan uzun süredir · son 20.12.2026"]], () => durdurulan(l));
  await hucre("E2", "OM-3: 500+ kaydın altındaki 2 ay − 1 günlük hareket listede (son satırlardan)", ["Lisans bilgileri düzenlendi", "11.12.2026"], () => { const r = l.find(x => x.baslik === "Lisans bilgileri düzenlendi"); return r ? [r.baslik, r.saat] : "listede yok"; });
  await hucre("E3", "OM-3: 2 aydan eski hareket yok", [0, 543], () => [l.filter(r => ["Lisans oluşturuldu", "Lisans engellendi", "Mobil cihaz sınırı değiştirildi: 3 → 5", "Lisans bilgisayardan ayrıldı (taşıma)"].includes(r.baslik)).length, l.length]);
  await hucre("E4", "süzgeç sayısı = görünen satır (beş süzgeç)", [[543, 543], [2, 2], [8, 8], [537, 537], [5, 5]], async () => { const o = []; for (const ad of ["Tümü", "Deneme", "Lisans", "Operatör", "Uyarılar"]) { await cipSec(p, ad); o.push([await cip(p, ad), await p.locator("#eventList > .ev").count()]); } return o; });
  await cipSec(p, "Uyarılar");
  await hucre("E5", "'Günleri Göster' tıklanınca 60 gün tek tek açılır, yeniden tıklanınca kapanır", [0, 60, 0], () => yoksa(async () => { const e = p.locator("#eventList > .ev", { hasText: "60 kez" }); const d = await zorunlu(e.locator("summary", { hasText: /^Günleri Göster$/ }), "'Günleri Göster'"); const gor = () => e.locator(".ev-day").evaluateAll(x => x.filter(i => i.checkVisibility()).length); const o = [await gor()]; await d.click(); o.push(await gor()); await d.click(); o.push(await gor()); return o; }));
  await hucre("E6", "'Günleri Göster' dokunma yüksekliği en az 32 px", true, () => yoksa(async () => (await (await zorunlu(p.locator("#eventList summary").first(), "'Günleri Göster'")).boundingBox()).height >= 32));
  // ---------- Geçmiş ----------
  await git(p, "lisanslar");
  await hucre("E7", "OM-3: 60 uyarının altındaki lisans işlemleri 'Geçmiş'te (2 aydan eski olanlar da)", [`${DURDUR}`, "Lisans bilgisayardan ayrıldı (taşıma)", "Lisans anahtarı programda etkinleştirildi", "Lisans oluşturuldu"].sort(), async () => (await lisansKarti(p, "Birinci Örnek Büro")).map(r => r.baslik).sort());
  await hucre("E8", "'Geçmiş' penceresinde klavye: Sekme ile ulaşılır, Enter ile 60 gün açılır", ["Günleri Göster", 60], async () => {
    await p.locator("#modal .action-grid button").last().focus();
    for (let i = 0; i < 12; i++) { await p.keyboard.press("Tab"); if (await p.evaluate(() => document.activeElement?.tagName === "SUMMARY")) break; }
    if (!(await p.evaluate(() => document.activeElement?.tagName === "SUMMARY"))) return "Sekme tuşu açılır satıra ulaşmıyor";
    const ad = await p.evaluate(() => document.activeElement.textContent.trim()); await p.keyboard.press("Enter");
    return [ad, await p.locator("#modal .ev-day").evaluateAll(x => x.filter(i => i.checkVisibility()).length)];
  });
  await kapatPencere(p);
  await hucre("E9", "'Geçmiş'te 2 ay sınırı yok: gerçek ilk tarih ve bütün kayıtlar", [["01.12.2026", "20 kez · ilk 01.12.2026 · son 20.12.2026"]], async () => { const g = await lisansKarti(p, "Yedinci Örnek Büro"); await kapatPencere(p); return durdurulan(g); });
  await hucre("D10", "DEĞİŞMEZ: lisans bitişini değiştiren iki işlem ayrı satır, tarihleriyle", ["Lisans bitişi değiştirildi: 31.12.2027", "Lisans bitişi değiştirildi: 30.06.2027"], async () => { const g = await lisansKarti(p, "Üçüncü Örnek Büro"); await kapatPencere(p); return g.filter(r => r.baslik.startsWith("Lisans bitişi")).map(r => r.baslik); });
  await hucre("D11", "DEĞİŞMEZ: az kayıtlı lisansın 'Geçmiş'i aynı", ["Lisans bilgileri düzenlendi", "Mobil cihaz sınırı değiştirildi: 3 → 5", "Lisans engellendi"], async () => { const g = await lisansKarti(p, "İkinci Örnek Büro"); await kapatPencere(p); return g.map(r => r.baslik); });
  // ---------- Özet ----------
  await git(p, "ozet");
  l = await satirlar(bolum(p, "Son hareketler").locator(".timeline > .ev"));
  await hucre("E10", "OM-1 Özet: 12 satır; dün yeniden başlayan üstte, süren uyarı ilk gününde", [["Taşınan", "09.02.2027"], ["Deneme bitişi", "07.02.2027"], ["Ücretsiz", "05.02.2027"], ["Taşınan", "01.02.2027"], ...Array.from({ length: 8 }, (_, i) => ["Ofis", `${22 - i}.01.2027`])], () => l.map(r => [r.baslik.startsWith("Deneme bitişi") ? "Deneme bitişi" : r.baslik.split(" ")[0], r.saat]));
  await hucre("E11", "OM-2 Özet 'Programı kullanan' = 14, son 7 günde 4", [14, "son 7 günde bağlanan: 4"], () => kutu(p, "Programı kullanan"));
  await hucre("E12", "OM-2 Özet 'Denemesi biten' = 8", 8, async () => (await kutu(p, "Denemesi biten"))[0]);
  const aranan = () => bolum(p, "Aranması gerekenler").locator(".attn b").allInnerTexts();
  await hucre("E13", "OM-2 aranması gerekenler: iletişimsiz deneme satır değil", ["Ardıç Büro", "Meşe Örnek Ltd", "Çınar Örnek Ltd"], aranan);
  await hucre("E14", "OM-2 altta tek satır: 2 deneme sayılır", true, async () => (await bolum(p, "Aranması gerekenler").innerText()).includes("Telefonu ve e-postası yazılmamış 2 deneme daha var."));
  await hucre("D12", "DEĞİŞMEZ: lisansı biten / bitecek telefonsuz müşteri aranacaklarda", [true, true], async () => { const a = await aranan(); return [a.includes("Çınar Örnek Ltd"), a.includes("Meşe Örnek Ltd")]; });
  await hucre("D13", "DEĞİŞMEZ: öbür Özet kutuları", [[2, "1 tanesi 7 gün içinde bitiyor"], [2, "lisansı biten: 1"], [1, "program salt okunur çalışıyor"], [0, "anahtarı verildi, henüz girilmedi"]], async () => [await kutu(p, "Denemede"), await kutu(p, "Lisanslı"), await kutu(p, "Engelli"), await kutu(p, "Kullanılmamış lisans")]);
  await hucre("E15", "OM-2 kutuya tıklayınca açılan liste = kutudaki sayı", [8, 8, 8], async () => { const n = (await kutu(p, "Denemesi biten"))[0]; await p.locator("button.stat", { hasText: "Denemesi biten" }).click(); await hazir(p, "kullananlar"); return [n, await cip(p, "Denemesi biten"), (await ofisler(p)).length]; });

  // ---------- Kullananlar ----------
  await hucre("E16", "'Denemesi biten': bilgisi boş ve 2 ayı dolanlar yok; öbürleri duruyor", ["04", "05", "06", "07", "08", "09", "12", "13"], () => ofisler(p));
  await cipSec(p, "Tümü");
  await hucre("E17", "'Tümü': 14 satır, sekme sayısı 14, gizlenen üçü yok", [14, 14, 0], async () => { const o = await ofisler(p); return [await cip(p, "Tümü"), o.length, o.filter(x => ["01", "02", "03"].includes(x)).length]; });
  await hucre("E18", "listenin altında 'Gizlenen 3 eski deneme · Göster'; açılınca üçü görünür, sekme sayısı değişmez", [["01", "02", "03"], 14], () => yoksa(async () => { const e = await zorunlu(eskiSatir(p), "'Gizlenen … · Göster'"); await e.click(); const a = await e.locator("xpath=..").locator("button.row").evaluateAll(x => x.filter(i => i.checkVisibility()).map(b => b.dataset.machine.slice(-2)).sort()); return [a, await cip(p, "Tümü")]; }));
  await hucre("E19", "gizlenen satırdan ofis kartı açılır", kod(makine(1)), () => yoksa(async () => { await zorunlu(eskiSatir(p), "'Gizlenen … · Göster'"); await p.locator(`#content details button.row[data-machine="${makine(1)}"]`).click(); await gecmis(p); const t = await pencere(p).locator(".kv .mono").first().innerText(); await kapatPencere(p); return t; }));
  await hucre("E20", "gizleme satırı yalnız iki sekmede", [1, 0, 1, 0, 0], async () => { const o = []; for (const ad of ["Tümü", "Denemede", "Denemesi biten", "Lisanslı", "Engelli"]) { await cipSec(p, ad); o.push(await eskiSatir(p).count()); } return o; });
  await hucre("D14", "DEĞİŞMEZ: Denemede, Lisanslı, Engelli / süresi biten sekmeleri", [["10", "11"], ["14", "17"], ["15", "16"]], async () => { const o = []; for (const ad of ["Denemede", "Lisanslı", "Engelli"]) { await cipSec(p, ad); o.push(await ofisler(p)); } return o; });
  const ara = p.locator("#installSearch");
  await hucre("E21", "kurulum koduyla arama gizli ofisi beş sekmenin hepsinde bulur", Array(5).fill(["01"]), async () => { await ara.fill(kod(makine(1))); const o = []; for (const ad of ["Tümü", "Denemede", "Denemesi biten", "Lisanslı", "Engelli"]) { await cipSec(p, ad); o.push(await ofisler(p)); } await ara.fill(""); return o; });
  await hucre("D15", "DEĞİŞMEZ: kurulum kodunun parçasıyla arama 'Tümü'nde gizli ofisi bulur", ["01"], async () => { await cipSec(p, "Tümü"); await ara.fill(kod(makine(1)).slice(-9)); const o = await ofisler(p); await ara.fill(""); return o; });
  await hucre("D16", "DEĞİŞMEZ: adla arama seçili sekmenin içinde kalır", [["17"], [], "Aramaya uyan kayıt yok."], async () => { await cipSec(p, "Lisanslı"); await ara.fill("zeytin"); const o = [await ofisler(p)]; await cipSec(p, "Denemede"); o.push(await ofisler(p), (await p.locator("#installList .empty").innerText()).trim()); await ara.fill(""); return o; });
  await hucre("E22", "arama yazılıyken gizleme satırı görünmez, silinince geri gelir", [1, 0, 1], async () => { await cipSec(p, "Tümü"); const o = [await eskiSatir(p).count()]; await ara.fill("örnek"); o.push(await eskiSatir(p).count()); await ara.fill(""); o.push(await eskiSatir(p).count()); return o; });
  await hucre("E23", "gizli ofise operatör telefon yazınca listeye döner", [["02", true, 15], "0500 000 00 02"], async () => {
    await ara.fill(kod(makine(2))); await p.locator(`button.row[data-machine="${makine(2)}"]`).click(); await gecmis(p);
    await pencere(p).getByRole("button", { name: "Bilgileri düzenle" }).click(); await pencere(p).getByLabel("Telefon").fill("0500 000 00 02"); await pencere(p).getByRole("button", { name: "Kaydet" }).click();
    await pencere(p).locator(".eyebrow", { hasText: "Kullanan ofis" }).waitFor(); await gecmis(p); await kapatPencere(p);
    const a = p.locator("#installSearch"); await a.fill(""); await cipSec(p, "Tümü"); const o = await ofisler(p);
    return [["02", o.includes("02"), o.length], s.kurulumlar.find(i => i.machine === makine(2)).phone];
  });
  await p.context().close();

  // ---------- Hepsi gizli · 31 Aralık ----------
  kur(Date.parse(ist("2027-02-28"))); s.kurulumlar = [kurulumlar()[0]]; s.kurulumlar[0].trial.expiresAt = ist("2026-12-31", "23:59"); s.olaylar = [];
  p = await sayfaAc("kullananlar");
  await hucre("E24", "bitiş 31 Aralık → 28 Şubat'ta listeden kalkar", [0, 0, 1], async () => [await cip(p, "Tümü"), (await ofisler(p)).length, await eskiSatir(p).count()]);
  await hucre("E25", "hepsi gizliyken boş liste cümlesi aramadan söz etmez", "Bu sekmede kayıt yok.", async () => { const b = p.locator("#installList .empty"); return (await b.count()) ? (await b.innerText()).trim() : "boş liste cümlesi yok"; });
  await p.context().close();
  s.simdi = Date.parse(ist("2027-02-27"));
  p = await sayfaAc("kullananlar");
  await hucre("D17", "DEĞİŞMEZ: 27 Şubat'ta hâlâ görünür", [1, ["01"], 0], async () => [await cip(p, "Tümü"), await ofisler(p), await eskiSatir(p).count()]);
  await p.context().close();

  // ---------- 1.000 kayıt sınırı ----------
  kur();
  s.olaylar = Array.from({ length: 1005 }, (_, i) => ({ id: i, at: new Date(Date.parse(ist("2027-02-05")) - i * 60_000).toISOString(), type: "license.updated", actor: "operator", machine: null, licenseId: "LIS-1", ip: "", detail: {} }));
  p = await sayfaAc("hareketler");
  await hucre("E26", "1.000 kayıt 2 ayı doldurmuyorsa yazılır", [1000, true], async () => [await p.locator("#eventList > .ev").count(), (await p.locator("#content").innerText()).includes("Son 1.000 kayıt gösteriliyor; daha eski hareketler bu listede yok.")]);
  await git(p, "lisanslar");
  await hucre("E27", "'Geçmiş' 1.000 kayda dayanınca yazılır", [1000, true], async () => { const g = await lisansKarti(p, "Birinci Örnek Büro"); return [g.length, (await p.locator("#modal [data-history]").innerText()).includes("Son 1.000 kayıt gösteriliyor.")]; });
  await p.context().close();
  kur();
  p = await sayfaAc("hareketler");
  await hucre("D18", "DEĞİŞMEZ: sınır dolmadıysa 'son 1.000 kayıt' yazmaz", false, async () => /1\.000 kayıt/.test(await p.locator("#content").innerText()));
  await hucre("D19", "DEĞİŞMEZ: hareketteki ofis adı ofis kartını açar", "Kaya Ofis", async () => { await cipSec(p, "Deneme"); await p.locator("#eventList .ev", { hasText: "Ücretsiz deneme" }).locator("button.who").click(); await gecmis(p); const t = await p.locator("#modalTitle").innerText(); await kapatPencere(p); return t; });
  await p.context().close();

  // ---------- Telefon ekranı ----------
  p = await sayfaAc("hareketler", "UTC", { viewport: { width: 390, height: 800 } });
  await hucre("E28", "telefon genişliğinde 'Günleri Göster' görünür, sayfa yana taşmaz", [true, true], () => yoksa(async () => { await cipSec(p, "Uyarılar"); const e = await zorunlu(p.locator("#eventList summary").first(), "'Günleri Göster'"); await e.click(); return [await e.isVisible(), await p.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)]; }));
  await p.context().close();

  // ---------- İletişimsiz denemelerden başka aranacak yok ----------
  kur(); s.kurulumlar = s.kurulumlar.filter(i => [makine(10), makine(12)].includes(i.machine));
  p = await sayfaAc("ozet");
  await hucre("E29", "yalnız iletişimsiz deneme varsa: satır yok, sayı satırı var", [0, true], async () => { const b = bolum(p, "Aranması gerekenler"); return [await b.locator(".attn").count(), (await b.innerText()).includes("Telefonu ve e-postası yazılmamış 2 deneme daha var.")]; });
  await p.context().close();

  // ---------- Saat dilimi ----------
  kur();
  await hucre("E30", "tarayıcı saat dilimi New York / Auckland / İstanbul iken aynı sonuç", Array(3).fill([14, true, false, 543]), async () => {
    const o = [];
    for (const tz of ["America/New_York", "Pacific/Auckland", "Europe/Istanbul"]) { const q = await sayfaAc("kullananlar", tz); const m = await ofisler(q); await git(q, "hareketler"); o.push([m.length, m.includes("04"), m.includes("02"), await q.locator("#eventList > .ev").count()]); await q.context().close(); }
    return o;
  });
  await hucre("D20", "DEĞİŞMEZ: sayfa hatası ve engellenen betik yok", [], () => sorunlar);
} finally {
  await tarayici.close(); kapat();
}
process.exit(bitir());
