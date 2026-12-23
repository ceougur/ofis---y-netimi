// son-mm1 (2.5.2; MM-1 + UX-13 — S-MS-1 = A): (g) Devri Yenile'nin durma iletileri — oturum açıkken devrin cümleleri ('Ön İzleme', 'devir başlatılmadı', 'devri yeniden onaylayın', tek başına
// 'Verileriniz değişmedi') YOK, neden satırında yalnız RESTART adımı Yenile'nin adımına döner, takas aşamasındaki iletiler düzeltmelerin aktarılamadığını söyler; olağan devrin iletileri
// AYNEN (taban ölçümündeki metinler — docs/kanit/2026-12-11/son-mm1-taban-*). (h) UX-13: 'Devri Durduran Nedenler' başlığındaki sayı ön denetimin özet satırını SAYMAZ (= özetin söylediği sayı).
// Sunucunun GERÇEK kurucuları çağrılır; ekranın saf kısmı kaynaktan node:vm ile yüklenir (devir-d5-saf deseni).
// DERS 59 — HANGİ YANLIŞ KOD BU TESTİ GEÇERDİ?
//   - Yenile özetinde devrin metnini kullanan kod (m4): 'Ön İzleme' / 'devir başlatılmadı' aranır — iki ayrı cümle, ikisi de reddedilir.
//   - RESTART'ı içeren her adımı (ör. 'Dondurma bitince Ön İzleme'yi…') değiştiren kod: o adım AYNEN beklenir; yalnız RESTART'ı değiştirmeyen kod: neden satırının son adımı Bitir beklenir.
//   - Başlıkta özeti sayan kod (m5): özet + 1 neden → '1' beklenir ('2' olurdu); özetsiz iki neden → '2' (her şeyi bir eksik sayan kod '1' derdi).
//   - Olağan devrin özetini de değiştiren kod: taban metinleri birebir beklenir.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { describe, it } from "node:test";
import vm from "node:vm";
import { DEVIR_YENILE_KODLARI, devirUygulamaIletisi, devirYenileIletisi, iletiDenetimi } from "../server/lib/devir/iletiler.mjs";
import * as iletiler from "../server/lib/devir/iletiler.mjs";
import * as preflight from "../server/lib/devir/preflight.mjs";

const RESTART = "Yıl Sonu Devri'ne dönüp Ön Denetim adımında Yeniden Denetle'ye basın";
const BITIR = "Düzeltme oturumunda Bitir'e yeniden basın";
const ACIK = "Canlı veriniz ve arşiv değişmedi; düzeltme oturumunuz açık, girdiğiniz düzeltmeler duruyor.";
const DEVRIN = /Ön İzleme|Yeniden Denetle|devir başlatılmadı|yedek de alınmadı|devri yeniden onaylayın/;
const tumu = item => [item.baslik, item.neOldu, item.neden, item.metin, item.guvence, ...(item.neYapmali || [])].join(" | ");
const temiz = (item, label) => assert.deepEqual(iletiDenetimi(item), [], `${label}: ${JSON.stringify(iletiDenetimi(item))}`);
const kdvNedeni = () => preflight.kdvMahsupSonrasiIletisi([{ ay: "2026-12", eskiHesaplananMinor: 20000, hesaplananMinor: 20000, eskiIndirilecekMinor: 0, indirilecekMinor: 10000, kilitli: false, sonrakiMahsuplar: [] }]);
const durma = (kod, ayrinti = {}) => {
  assert.equal(typeof iletiler.devirYenileDurmaIletileri, "function", "devirYenileDurmaIletileri yok (Yenile durma iletisi devrin iletisini kullanıyor)");
  return iletiler.devirYenileDurmaIletileri(kod, ayrinti, { adim: preflight.yenileAdimi || (step => step) });
};

describe("son-mm1 (g) — Devri Yenile durma iletileri", () => {
  it("ön denetim: özet Yenile cümleleriyle (n neden = neden satırı sayısı), neden satırında yalnız RESTART → Bitir, güvence açık oturumun", () => {
    const neden = kdvNedeni();
    assert.equal(neden.neYapmali.at(-1), `${RESTART}.`, "ön koşul: neden satırı RESTART ile biter");
    const [ozet, satir, ...fazla] = durma("on-denetim", { iletiler: [neden] });
    assert.equal(fazla.length, 0);
    assert.equal(ozet.ozet, true);
    assert.equal(ozet.kod, "on-denetim");
    assert.match(ozet.neOldu, /devri durduran 1 neden var/);
    assert.match(ozet.neden, /yeniden üretilen yılın açılış bakiyeleri yanlış kurulur/);
    assert.equal(ozet.guvence, ACIK);
    assert.equal(ozet.nereye.ekran, "Yönetim › Yıl Sonu Devri › Düzeltme Oturumuna Dön");
    assert.deepEqual(satir.neYapmali, [...neden.neYapmali.slice(0, -1), `${BITIR}.`], "yalnız son adım (RESTART) değişti");
    assert.equal(satir.kod, neden.kod);
    assert.equal(satir.baslik, neden.baslik);
    assert.equal(satir.neOldu, neden.neOldu);
    assert.equal(satir.neden, neden.neden);
    assert.equal(satir.guvence, ACIK);
    for (const item of [ozet, satir]) {
      assert.doesNotMatch(tumu(item), DEVRIN, item.kod);
      assert.notEqual(item.guvence, "Verileriniz değişmedi.");
      temiz(item, item.kod);
    }
    const iki = durma("on-denetim", { iletiler: [neden, neden] });
    assert.match(iki[0].neOldu, /devri durduran 2 neden var/);
  });

  it("RESTART seçimi tam eşitlikle; '… Ön İzleme'yi yeniden başlatın' adımları Yenile dilinde (B 244), başka biçimler AYNEN", () => {
    assert.equal(preflight.yenileAdimi(RESTART), BITIR);
    assert.equal(preflight.yenileAdimi(`${RESTART}.`), BITIR);
    // 2.5.3 P2 — B 244: '… Ön İzleme'yi yeniden başlatın' adımları da Yenile bağlamında oturumun diliyle (önceki beklenti: AYNEN — B 244 ile değişti).
    assert.equal(preflight.yenileAdimi("Dondurma bitince Ön Denetim adımında Yeniden Denetle'ye basın"), "Dondurma bitince düzeltme oturumunda Bitir'e yeniden basın");
    assert.equal(preflight.yenileAdimi("Dondurma bitince Ön İzleme'yi yeniden başlatın"), "Dondurma bitince düzeltme oturumunda Bitir'e yeniden basın");
    assert.equal(preflight.yenileAdimi("Düzeltmeden sonra Ön İzleme'yi yeniden başlatın."), "Düzeltmeden sonra düzeltme oturumunda Bitir'e yeniden basın");
    for (const step of ["Ön İzleme'yi yeniden başlatın ve devri yeniden onaylayın", "Faturalar'da belgeyi açın"]) assert.equal(preflight.yenileAdimi(step), step);
  });

  it("iş parçacığının öbür durma kodları: Yenile cümleleri, açık oturumun güvencesi, temiz", () => {
    const cases = [
      ["degismez", { adlar: ["Cari alt defteri = 120"], farklar: [] }],
      ["yenile-denetim", { farklar: [{ ad: "Faturalı Cari", beklenen: 120000, bulunan: 100000 }], adet: 1 }],
      ["disk-dolu", { gerekBayt: 3 * 1024 ** 3, bosBayt: 1024 ** 3 }],
      ["yazim-reddedildi", {}],
      ["kesinti", {}],
      ["bilinmeyen-bir-kod", {}],
    ];
    for (const [kod, ayrinti] of cases) {
      const list = durma(kod, ayrinti);
      assert.equal(list.length, 1, kod);
      const [item] = list;
      assert.doesNotMatch(tumu(item), DEVRIN, kod);
      assert.equal(item.guvence, ACIK, kod);
      assert.ok(item.neYapmali.some(step => step.startsWith(BITIR)), `${kod}: Bitir adımı`);
      temiz(item, kod);
    }
  });

  it("Yenile kataloğu: oturum açık bağlamında (RENEW_STOP + beklenmeyen) açık oturumun güvencesi; takas bağlamında 'aktarılamadı'; her bağlamda temiz; bağlamsız AYNEN", () => {
    const acik = ["k-sonrasi", "cakisma", "tasinan-kalem", "iki-yerde", "taksit-tahsilati", "iadeli-fatura", "fis-ters", "mutabakat", "sema-farki", "beklenmeyen"];
    const takas = ["kilitli-dosya", "takas-kesildi", "bekleyen-hazirlik", "beklenmeyen"];
    for (const kod of DEVIR_YENILE_KODLARI) {
      const duz = devirYenileIletisi(kod, {});
      temiz(duz, `${kod} bağlamsız`);
      const a = devirYenileIletisi(kod, { oturumAcik: true });
      temiz(a, `${kod} açık`);
      if (acik.includes(kod)) {
        assert.equal(a.guvence, ACIK, kod);
        assert.doesNotMatch(tumu(a), DEVRIN, kod);
        assert.ok(a.neYapmali.length >= 2, kod);
      } else assert.deepEqual(a, duz, `${kod}: oturum bağlamı yalnız iş parçacığı kodlarında`);
      const t = devirYenileIletisi(kod, { takas: true });
      temiz(t, `${kod} takas`);
      if (takas.includes(kod)) {
        assert.match(t.neden, /düzeltme oturumunda girdiğiniz düzeltmeler yeni yıla aktarılamadı ve oturum kapandı\.$/, kod);
        assert.ok(t.neYapmali.some(step => /düzeltmeleri yeniden girin/.test(step)), kod);
        assert.match(t.guvence, /^Canlı veriniz ve arşiv değişmedi/, kod);
      } else assert.deepEqual(t, duz, kod);
    }
  });

  it("olağan devrin iletileri DEĞİŞMEDİ (taban metinleri)", () => {
    const o = devirUygulamaIletisi("on-denetim", { adet: 1 });
    assert.equal(o.kod, "on-denetim");
    assert.equal(o.neOldu, "Ön denetimde devri durduran 1 neden var (her biri aşağıda ayrıca yazılı).");
    assert.deepEqual(o.neYapmali, ["Aşağıdaki her nedenin yapılacaklarını sırayla uygulayın.", "Yıl Sonu Devri'ne dönüp Ön Denetim adımında Yeniden Denetle'ye basın.", "Durduran neden kalmayınca devri yeniden onaylayın."]);
    assert.equal(o.guvence, "Verileriniz değişmedi.");
    assert.equal(o.ozet, undefined, "olağan özet işaretsiz (ekran kodundan tanır)");
    const neden = kdvNedeni();
    assert.equal(neden.neYapmali.at(-1), `${RESTART}.`);
    assert.equal(neden.guvence, "Verileriniz değişmedi.");
  });
});

describe("son-mm1 (h) — UX-13: başlıktaki sayı özet satırını saymaz", () => {
  const SRC = readFileSync(new URL("../client/assets/hof-devir.js", import.meta.url), "utf8");
  const start = SRC.indexOf("/* D5-SAF-BASLA */");
  const end = SRC.indexOf("/* D5-SAF-BITIS */");
  const box = { Intl, URLSearchParams };
  vm.runInNewContext(`${SRC.slice(start, end)}\nthis.D5 = D5;`, box);
  const D5 = box.D5;
  const text = html => String(html).replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim();
  const sayiOf = html => Number(/data-devir-nedenler="durdurur"[^>]*><h3>[^<]*<span class="hof-devir-sayi">(\d+)<\/span>/.exec(html)?.[1]);

  it("Yenile: özet + 1 neden → başlık 1 = özetin sayısı; özet sırasız ve en üstte", () => {
    const list = durma("on-denetim", { iletiler: [kdvNedeni()] });
    const html = D5.nedenlerHtml(list, []);
    assert.equal(sayiOf(html), 1);
    assert.match(list[0].neOldu, /durduran 1 neden/);
    assert.equal((html.match(/data-devir-neden-ozet/g) || []).length, 1);
    assert.equal((html.match(/data-sira="/g) || []).length, 1, "yalnız gerçek neden sıralı");
    assert.ok(html.indexOf("data-devir-neden-ozet") < html.indexOf('data-sira="1"'), "özet en üstte");
    assert.doesNotMatch(text(html), /Devri durduran neden yok/);
  });

  it("olağan devir (kopyada ön denetim; özet kodu 'on-denetim', işaretsiz): aynı sayım", () => {
    const list = [devirUygulamaIletisi("on-denetim", { adet: 2 }), kdvNedeni(), kdvNedeni()];
    assert.equal(sayiOf(D5.nedenlerHtml(list, [])), 2);
  });

  it("özetsiz liste: her ileti sayılır; boş liste 0", () => {
    assert.equal(sayiOf(D5.nedenlerHtml([kdvNedeni(), devirYenileIletisi("cakisma", {})], [])), 2);
    assert.equal(sayiOf(D5.nedenlerHtml([], [])), 0);
  });
});
