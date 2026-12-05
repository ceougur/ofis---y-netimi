// 2.5.2 D5 TUR 3 — Devri Yenile düğmesi DURUM ALANINDAN (sunucu archives[].yenile + kökte sonYenile) ve 001'in yeniden başlatma bekleyişi: SAF kısım (client/assets/hof-devir.js
// D5-SAF-BASLA … D5-SAF-BITIS). Tasarım: docs/devir/2.5.2-DEVAM/d5t3-tasarim.md §1–§3, §6. Kaynak metinden node:vm ile yüklenir; iletiler sunucunun GERÇEK kurucularından
// (devirYenileIletisi / devirUygulamaIletisi — elle yazılmış ileti yok).
// ÇALIŞIYOR MU: (1) düğme yalnız mumkun === true iken açık; kapalıyken görünür cümle 'Devri Yenile: <başlık>.' + dört alanlı neden (iç kod yok); (2) oturum bu şirkette sürüyorsa
//   oturuma dönüş (is); başka şirketin işi / bekleyen hazırlık / bakım / arşiv yok / kural farkı: dönüş YOK; (3) bilinmeyen durum ekranı düşürmez (kapalı + genel cümle); (4) alan yoksa
//   (eski sunucu) bakımda kapalı, değilse açık; (5) 001 Bitir'den sonra başarı cümlesi DEĞİL bekleme cümlesi, istendi'ye göre iki ayrı cümle; (6) yeniden başlatmadan sonra sonYenile
//   bu işin yeni çalışmasıysa tamam / uygulanamadı, değilse bekliyor / bilinmiyor; (7) açılış bildirimi yalnız işaret eşleşince, 7 günden eski işaret silinir;
//   (8) Yıl Sonu Devri açılışında (yukle) Devri Yenile ucuna istek YOK (D5 TUR 2'nin ön denetimi kalktı — kaynak taraması).
// DERS 59 — HANGİ YANLIŞ KOD BU TESTİ GEÇERDİ?
//   - Düğmeyi şirket koduna (001) göre kapatan eski kod: 001 'hazir' satırında açık beklenir; 002 'yeniden-baslatma-bekliyor' / 'engel' satırında kapalı beklenir (şirket kodundan bağımsız).
//   - mumkun'u truthy okuyan kod: mumkun "false" (metin) / 1 → kapalı beklenir (yalnız === true açar).
//   - 'is' alanını her durumda dönüş düğmesine çeviren kod: 'engel' + is (başka şirketin işi) → dönüş YOK beklenir.
//   - Bekleme yerine başarı cümlesi yazan kod: cümlede 'yenilendi' değil 'yeniden başlayınca devreye girer' aranır; istendi true / false cümleleri birbirinden farklı.
//   - sonYenile'yi işin yeni çalışmasıyla eşleştirmeyen kod: başka bir çalışmanın ok: true sonucu 'tamam' SAYILMAZ (bekliyor / bilinmiyor beklenir); ok: false aynı çalışmada 'uygulanamadi'.
//   - 7 gün sınırını ters uygulayan kod: 6 gün 23 saatlik işaret durur, 7 gün 1 dakikalık işaret silinir.
import "./fixtures/surec-saati-sabah.mjs";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { describe, it } from "node:test";
import vm from "node:vm";
import { devirUygulamaIletisi, devirYenileIletisi } from "../server/lib/devir/iletiler.mjs";

let SRC = "";
let YUK_HATASI = null;
try {
  SRC = readFileSync(new URL("../client/assets/hof-devir.js", import.meta.url), "utf8");
} catch (error) {
  YUK_HATASI = error;
}
function loadD5() {
  if (YUK_HATASI) return new Proxy({}, { get: () => assert.fail(`hof-devir.js yüklenemedi: ${YUK_HATASI.code || YUK_HATASI.message}`) });
  const start = SRC.indexOf("/* D5-SAF-BASLA */");
  const end = SRC.indexOf("/* D5-SAF-BITIS */");
  assert.ok(start > 0 && end > start, "hof-devir.js saf blok işaretleri bulunamadı");
  const box = { Intl, URLSearchParams, Date };
  vm.runInNewContext(`${SRC.slice(start, end)}\nthis.D5 = D5;`, box);
  return box.D5;
}
const D5 = loadD5();
const plain = value => JSON.parse(JSON.stringify(value));
const text = html => String(html).replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim();
const fn = name => {
  assert.equal(typeof D5[name], "function", `D5.${name} yok (saf blokta dışa verilmeli)`);
  return D5[name];
};
const SIRKET = "001 · Ana Şirket";
// Sunucunun durum yanıtındaki her 'mumkun: false' hâli (routes/devir.mjs renewStatusOf ile aynı kurucular).
const KAPALI = [
  ["yeniden-baslatma-bekliyor", devirYenileIletisi("yeniden-baslatma-bekliyor", { sirket: SIRKET }), "", "Program Yeniden Başlatılınca Uygulanacak"],
  ["suruyor", devirYenileIletisi("devir-suruyor", { sirket: SIRKET }), "yenile-2026-abc", ""],
  ["engel", devirYenileIletisi("devir-suruyor", { sirket: "002 · İkinci" }), "yenile-2026-baska", ""],
  ["engel", devirYenileIletisi("bekleyen-hazirlik"), "", "Bekleyen Başka Bir İşlem Var"],
  ["engel", devirUygulamaIletisi("bakimda", { sirket: SIRKET }), "", ""],
  ["engel", devirYenileIletisi("arsiv-yok", { yil: "2026" }), "", "Yenilenecek Devir Yok"],
  ["engel", devirYenileIletisi("kural-farki", { yil: "2026" }), "", ""],
];

describe("D5 TUR 3 — Devri Yenile düğmesi durum alanından", () => {
  it("mumkun === true → açık, cümle ve neden yok (şirket kodundan bağımsız)", () => {
    const d = plain(fn("yenileDugmesi")({ mumkun: true, durum: "hazir", neden: null }));
    assert.deepEqual(d, { acik: true, cumle: "", neden: null, is: "", durum: "hazir" });
    // Bakım satırı olsa da durum alanı belirleyicidir.
    assert.equal(fn("yenileDugmesi")({ mumkun: true, durum: "hazir", neden: null }, { bakim: true }).acik, true);
  });
  it("her 'mumkun: false' hâli → kapalı, 'Devri Yenile: <başlık>.' cümlesi, dört alanlı neden; dönüş yalnız 'suruyor' + is", () => {
    for (const [durum, neden, is, baslik] of KAPALI) {
      const d = plain(fn("yenileDugmesi")({ mumkun: false, durum, neden, ...(is ? { is } : {}) }));
      assert.equal(d.acik, false, durum);
      assert.equal(d.cumle, `Devri Yenile: ${neden.baslik.replace(/[.!]+$/, "")}.`, `${durum}: ${d.cumle}`);
      if (baslik) assert.equal(neden.baslik, baslik);
      assert.ok(!/[.:]{2}/.test(d.cumle) && !/undefined|null|yenile:|devir:/.test(d.cumle), d.cumle);
      assert.equal(d.is, durum === "suruyor" ? is : "", `${durum}: dönüş`);
      const kart = text(fn("iletiHtml")({ ...d.neden, seviye: d.neden.seviye === "uyarir" ? "uyarir" : "durdurur" }));
      assert.ok(kart.includes("Ne Oldu") && kart.includes("Ne Yapmalı") && kart.includes(String(neden.neOldu).slice(0, 30)), kart.slice(0, 200));
      assert.ok(!/yenile:|devir:|undefined/.test(kart), kart.slice(0, 200));
    }
  });
  it("'yeniden-baslatma-bekliyor' nedeni 'Neden Önemli' (uyarı) başlığıyla; durduran neden 'Neden Duruyor'", () => {
    const uyari = devirYenileIletisi("yeniden-baslatma-bekliyor", { sirket: SIRKET });
    assert.equal(uyari.seviye, "uyarir");
    assert.ok(text(fn("iletiHtml")(uyari)).includes("Neden Önemli"));
    assert.ok(text(fn("iletiHtml")({ ...devirYenileIletisi("bekleyen-hazirlik"), seviye: "durdurur" })).includes("Neden Duruyor"));
  });
  it("mumkun yalnız === true açar ('false' metni, 1, eksik → kapalı)", () => {
    for (const mumkun of ["false", "true", 1, undefined, null]) assert.equal(fn("yenileDugmesi")({ mumkun, durum: "hazir", neden: null }).acik, false, String(mumkun));
  });
  it("bilinmeyen durum / bozuk neden ekranı düşürmez: kapalı + genel cümle", () => {
    for (const yenile of [{ mumkun: false, durum: "yeni-bir-durum", neden: null }, { mumkun: false, durum: "x", neden: 42 }, { mumkun: false }, { mumkun: false, durum: "suruyor", neden: { baslik: "" } }]) {
      const d = plain(fn("yenileDugmesi")(yenile));
      assert.equal(d.acik, false);
      assert.equal(d.cumle, "Devri Yenile şu an yapılamaz; sayfayı yenileyip yeniden deneyin.", JSON.stringify(yenile));
      assert.equal(d.is, "");
    }
  });
  it("alan yoksa (eski sunucu): bakımda kapalı + cümle, değilse açık", () => {
    assert.equal(fn("yenileDugmesi")(undefined).acik, true);
    assert.equal(fn("yenileDugmesi")(null, { bakim: false }).acik, true);
    const d = fn("yenileDugmesi")(undefined, { bakim: true });
    assert.equal(d.acik, false);
    assert.equal(d.cumle, "Bu şirkette şu an bir devir işlemi sürüyor; bitmesini bekleyin.");
  });
});

describe("D5 TUR 3 — 001 Bitir: bekleme cümlesi (başarı değil) ve yeniden başlatmadan sonraki sonuç", () => {
  const isOf = (istendi, extra = {}) => ({ state: "done", yil: "2026", asama: "yeniden-baslatma-bekliyor", sonuc: { yenidenBaslatma: { gerekli: true, istendi } }, ...extra });
  it("istendi true / false: iki ayrı cümle, ikisi de 'yeniden başlayınca devreye girer'", () => {
    const a = plain(fn("yenileSonucu")(isOf(true)));
    const b = plain(fn("yenileSonucu")(isOf(false)));
    assert.equal(a.bekliyor, true);
    assert.equal(b.bekliyor, true);
    assert.equal(a.istendi, true);
    assert.equal(b.istendi, false);
    assert.equal(a.cumle, "2026 yılının devri düzeltmelerle yeniden hazırlandı; düzeltilmiş açılışlar program yeniden başlayınca devreye girer. Program şimdi kendiliğinden yeniden başlatılıyor; hazır olunca bu ekran kendiliğinden yenilenir.");
    assert.equal(b.cumle, "2026 yılının devri düzeltmelerle yeniden hazırlandı; düzeltilmiş açılışlar program yeniden başlayınca devreye girer. Program bu kurulumda kendiliğinden yeniden başlayamıyor: programı kapatıp yeniden açın. Yeniden açılana kadar bu şirkete kayıt girilemez.");
    assert.notEqual(a.cumle, b.cumle);
    assert.ok(!/yenilendi/.test(a.cumle + b.cumle));
  });
  it("yalnız sonuc.yenidenBaslatma.gerekli (aşama adı farklı) da bekleme; 002'nin done'ı ve süren iş bekleme DEĞİL", () => {
    assert.equal(fn("yenileSonucu")({ state: "done", yil: "2026", asama: "bitti", sonuc: { yenidenBaslatma: { gerekli: true, istendi: false } } }).bekliyor, true);
    assert.equal(fn("yenileSonucu")({ state: "done", yil: "2026", asama: "bitti", sonuc: {} }).bekliyor, false);
    assert.equal(fn("yenileSonucu")({ state: "running", asama: "yeniden-baslatma-bekliyor" }).bekliyor, false);
    assert.equal(fn("yenileSonucu")(null).bekliyor, false);
    assert.equal(fn("yenileSonucu")({ state: "done", yil: "x", asama: "yeniden-baslatma-bekliyor" }).cumle.startsWith("Devir düzeltmelerle"), true);
  });
  it("yenile001Sonucu: aynı çalışma ok → tamam; ok false → uygulanamadı (sunucunun dört alanlı iletisi); başka çalışma → bekliyor / bilinmiyor", () => {
    const ileti = devirYenileIletisi("hazirlik-uygulanmadi", { yil: "2026" });
    const s = (sonYenile, satirDurumu = "") => plain(fn("yenile001Sonucu")({ sonYenile, yeniCalisma: "run-yeni", satirDurumu }));
    assert.deepEqual(s({ ok: true, yil: "2026", an: "2027-01-05T07:00:00.000Z", calisma: "run-yeni" }), { durum: "tamam", ileti: null, an: "2027-01-05T07:00:00.000Z" });
    const u = s({ ok: false, yil: "2026", an: "a", calisma: "run-yeni", ileti });
    assert.equal(u.durum, "uygulanamadi");
    assert.equal(u.ileti.kod, "yenile:hazirlik-uygulanmadi");
    assert.equal(s({ ok: true, calisma: "run-eski" }, "yeniden-baslatma-bekliyor").durum, "bekliyor");
    assert.equal(s({ ok: true, calisma: "run-eski" }, "hazir").durum, "bilinmiyor");
    assert.equal(s(null, "yeniden-baslatma-bekliyor").durum, "bekliyor");
    assert.equal(s(undefined, "yeniden-baslatma-bekliyor").durum, "bilinmiyor");
    assert.equal(plain(fn("yenile001Sonucu")({ sonYenile: { ok: true, calisma: "" }, yeniCalisma: "" })).durum, "bilinmiyor");
  });
});

describe("D5 TUR 3 — açılış bildirimi (işaret yalnız bu tarayıcıda, eşleşince bir kez)", () => {
  const SIMDI = Date.parse("2027-01-05T07:00:00.000Z");
  const isaret = (gun = 0) => ({ calisma: "run-yeni", yil: "2026", an: new Date(SIMDI - gun * 24 * 3600 * 1000).toISOString() });
  it("işaret yok / bozuk / 7 günden eski → sil; 6 gün 23 saat → durur", () => {
    assert.equal(fn("acilisBildirimi")(null, null, SIMDI).tur, "sil");
    assert.equal(fn("acilisBildirimi")({ yil: "2026" }, null, SIMDI).tur, "sil");
    assert.equal(fn("acilisBildirimi")({ calisma: "r", an: "bozuk" }, null, SIMDI).tur, "sil");
    assert.equal(fn("acilisBildirimi")(isaret(7 + 1 / 1440), null, SIMDI).tur, "sil");
    assert.equal(fn("acilisBildirimi")(isaret(7 - 1 / 24), null, SIMDI).tur, "bekle");
  });
  it("eşleşen ok → tamam cümlesi; ok false → uygulanamadı iletisi; eşleşmeyen / okunamayan → bekle", () => {
    const ileti = devirYenileIletisi("hazirlik-uygulanmadi", { yil: "2026" });
    const t = plain(fn("acilisBildirimi")(isaret(0), { ok: true, calisma: "run-yeni", yil: "2026" }, SIMDI));
    assert.deepEqual(t, { tur: "tamam", cumle: "2026 yılının devri yenilendi; düzeltilmiş açılışlar program açılırken devreye girdi." });
    const u = plain(fn("acilisBildirimi")(isaret(0), { ok: false, calisma: "run-yeni", ileti }, SIMDI));
    assert.equal(u.tur, "uygulanamadi");
    assert.equal(u.ileti.kod, "yenile:hazirlik-uygulanmadi");
    assert.equal(fn("acilisBildirimi")(isaret(0), { ok: true, calisma: "run-eski" }, SIMDI).tur, "bekle");
    assert.equal(fn("acilisBildirimi")(isaret(0), undefined, SIMDI).tur, "bekle");
    assert.equal(fn("acilisBildirimi")(isaret(0), null, SIMDI).tur, "bekle");
  });
});

describe("D5 TUR 3 — Yıl Sonu Devri açılışında Devri Yenile ucuna istek yok (kaynak taraması)", () => {
  it("yukle() Yenile ucunu ve ön denetimi çağırmaz; ön denetim yalnız Devri Yenile penceresinde", () => {
    const lines = SRC.split(/\r?\n/);
    const start = lines.findIndex(line => /^\s*async function yukle\(\)/.test(line));
    assert.ok(start > 0, "yukle() bulunamadı");
    const end = lines.findIndex((line, index) => index > start && /^\s{2}}\s*$/.test(line));
    const body = lines.slice(start, end + 1).join("\n");
    assert.ok(!/yenileOnDenetim|\/api\/admin\/devir\/yenile/.test(body), "yukle() Devri Yenile ucuna istek gönderiyor");
    assert.ok(!/yenileRed/.test(SRC), "D5 TUR 2'nin ön denetim sonucu (yenileRed) kaldı");
    const cagri = lines.filter(line => /yenileOnDenetim\(/.test(line) && !/async function yenileOnDenetim/.test(line));
    assert.equal(cagri.length, 1, `ön denetim tek yerde (pencere): ${cagri.join(" | ")}`);
    assert.ok(cagri[0].includes("await yenileOnDenetim(year)"));
  });
});
