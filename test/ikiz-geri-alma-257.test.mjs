// 2.5.7 E2 — İKİZ KARŞILAŞTIRMASI, kısa koşu (prensip belgesi §2 2c; kullanıcı 25.12.2026, AYNEN: "prensiplere ekleyelim bu testi de mantıklıysa?"): geri alınan işlem hiç yapılmamış gibi olur.
// Üreteç, karşılaştırılan sayılar ve karar istisnaları test/fixtures/ikiz-257.mjs'te. Uzun koşu (son aday, en az 1.000 dizi): npm run test:ikiz -- --adet 1000 --tohum <t>.
// Kısa koşuya bugünkü programda ikiziyle aynı olan yollar girer (KISA_YOLLAR). Fatura iptali ve silme (A41) P3'te, kart silip geri yükleme kendi düzeltmesiyle "acik" satırı silinerek açılır.
import "./fixtures/surec-saati-sabah.mjs";
import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { KISA_YOLLAR, YOLLAR, ikizDevir, ikizKos } from "./fixtures/ikiz-257.mjs";

process.env.HUKUK_LICENSE_URL ||= "http://127.0.0.1:9";
const farklar = rapor => rapor.ornek.map(x => `dizi ${x.no} (${x.yol}): ${x.fark.join(", ")}\n  ${x.adim.join("\n  ")}\n  geri alınan ${JSON.stringify(x.a)}\n  ikizi       ${JSON.stringify(x.b)} ${JSON.stringify(x.dosya)}`).join("\n");
const adim = (a, t, k, ek = {}) => ({ a, t, k, ...ek });

describe("ikiz karşılaştırması: geri alınan işlem hiç yapılmamış gibi", () => {
  it("rastgele diziler: bakiye, Gecikmiş Borç, kartın dört sayısı, Kasa, stok ve Ana Defter ikiziyle aynı", { timeout: 170_000 }, async t => {
    assert.ok(KISA_YOLLAR.length >= 10, KISA_YOLLAR.join());
    const rapor = await ikizKos({ tohum: 257, adet: KISA_YOLLAR.length * 3, yollar: KISA_YOLLAR });
    t.diagnostic(`${rapor.dizi} dizi: aynı ${rapor.ayni}, farklı ${rapor.fark}, karar istisnası ${rapor.istisna}, reddedilen geri alma ${rapor.ret}`);
    assert.equal(rapor.fark, 0, farklar(rapor));
    // Karşılaştırılmayan dizi yok: istisna ve ret bu yollarda beklenmez (ders 62).
    assert.deepEqual([rapor.ayni, rapor.istisna, rapor.retler], [KISA_YOLLAR.length * 3, 0, {}]);
    for (const ad of KISA_YOLLAR) assert.equal(rapor.yol[ad].ayni, 3, ad);
  });
  // S-258-77 = A: araya faturasız mal iadesi giren diziler; önceki kodda 44 dizinin dördünde iade, geri alınan kaydın yerine göre kesilmiş kalıyordu.
  it("araya mal iadesi giren rastgele diziler de ikiziyle aynı", { timeout: 120_000 }, async () => {
    const rapor = await ikizKos({ tohum: 1, adet: KISA_YOLLAR.length * 2, yollar: KISA_YOLLAR, iadeli: 0.35 });
    assert.equal(rapor.fark, 0, farklar(rapor));
    assert.deepEqual([rapor.ayni, rapor.istisna, rapor.retler], [KISA_YOLLAR.length * 2, 0, {}]);
  });
  it("elle diziler: silinen kart (ödemesiz, karttan tahsilatlı) geri yüklenir; iadenin küçülttüğü kart iade iptalinde geri büyür; faturayı içine almış kart iptalde kapanır ve istisna SAYILIR", { timeout: 60_000 }, async () => {
    const kart = adim("kart", 60000, 60, { n: 3, ilk: 45 });
    const kartSil = adim("kart-sil", 0, 20, { p: 0 });
    const uretilen = [
      { yol: "kart-sil-geri", adim: [kart, kartSil], hedef: 1, geri: 1 },
      { yol: "kart-sil-geri", adim: [kart, adim("taksit", 10000, 30, { p: 0 }), kartSil], hedef: 2, geri: 2 },
      // İade, faturasını içine almış 600'lük kartı 500'e indirir (2B-S3 = A); iade iptal edilince kart aynı taksitlerle 600'e döner.
      { yol: "iade-iptal", adim: [adim("fatura", 60000, 20), adim("borc-kart", 60000, 15, { n: 3, ilk: 12 }), adim("in", 5000, 11), adim("iade", 10000, 10, { f: 0 })], hedef: 3, geri: 3 },
      // S-257-4'ün örneği: fatura 100 ödenmiş, sonra geriye tarihli 600'lük taksitli satış; fatura iptal → kart kapanır (S206 / S210 / S211 = A), bakiye 500 ikizle aynı.
      { yol: "fatura-iptal", adim: [adim("fatura", 10000, 20), adim("in", 10000, 18), adim("kart", 60000, 64, { n: 3, ilk: 45 })], hedef: 0, geri: 2 },
    ];
    const rapor = await ikizKos({ adet: uretilen.length, uretilen });
    assert.equal(rapor.fark, 0, farklar(rapor));
    assert.deepEqual([rapor.ayni, rapor.istisna, rapor.istisnaOteki, rapor.ret], [3, 1, 0, 0]);
  });
  it("devredilmiş dosya: yeni yılda yapılıp geri alınan işlem de ikiziyle aynı", { timeout: 120_000 }, async () => {
    const { sonuc, once, dosya } = await ikizDevir({ yollar: Object.keys(YOLLAR) });
    assert.deepEqual(once, {}, "ön koşul: işlemden önce iki dosya aynı");
    assert.equal(sonuc.length, Object.keys(YOLLAR).length);
    for (const { yol, a, b } of sonuc) assert.deepEqual(a, b, yol);
    assert.deepEqual(dosya, {}, "Kasa, stok, Ana Defter");
    // Elle: kart 600 + satış 250 − tahsilat 180 − çek 40 = 630; vadesi gelmemiş son taksit 200 → Gecikmiş 430.
    assert.deepEqual([sonuc[0].b.bakiye, sonuc[0].b.gecikmis], [63000, 43000]);
  });
  it("dişi: 1 kuruş eksik geri alma ve hiç geri almama her yolda görülür", { timeout: 120_000 }, async () => {
    for (const boz of ["eksik", "hic"]) {
      const rapor = await ikizKos({ tohum: 7, adet: KISA_YOLLAR.length, yollar: KISA_YOLLAR, boz });
      assert.deepEqual([boz, rapor.fark], [boz, KISA_YOLLAR.length], JSON.stringify(rapor.yol));
    }
  });
});
