// 2.5.5 para-1 (docs/devir/2.5.5-DEVAM/para-1-girdi.md §5; S-KD3-3 = a, KULLANICI) — devredilmiş dosyada müşterinin borç sırası hiç devredilmemiş ikizininkiyle AYNIDIR.
// Beklenenler ELLE hesaplıdır (iş emrinin tablosu), her hücre iki dosyada koşar ve ikisi de o sayıya eşit olur. Biçim: Gecikmiş 20.01 / 20.02 · kart kalanları taksit taksit (TL).
// DERS 59 — hangi yanlış kod hangi hücrede kırmızı: tablonun 'Yanlış kod ne verir' sütunu `yanlis` alanındadır; eski kodda okunan sayı da odur.
import assert from "node:assert/strict";
import { before, describe, it } from "node:test";
import {
  OCAK, SUBAT, borcYaz, dagit, fatura, faturaya, iade, kart, karttan, kos, once, ozet, parcaliFatura, sorgu, supheli, supheliyiCoz, tahsilat, taksitIadesi, taksite, taksitliFatura,
} from "./fixtures/ikiz-255-ortak.mjs";

const P01 = [kart("01.12", 3, 300, "01.02"), taksite("10.12", 0, 3, 300)];
// beklenen: [Gecikmiş 20.01, 20.02, kart kalanları].
const HUCRELER = {
  P01: { ad: "üçüncü taksite yazılmış tahsilat", adim: P01, beklenen: [0, 300, "300,300,0"], yanlis: "0/0 · 0,300,300" },
  P02: { ad: "P01 + 10.01 birinci taksite 300", adim: [...P01, taksite("10.01", 0, 1, 300)], beklenen: [0, 0, "0,300,0"], yanlis: "409 'Seçilen 1. taksit ödendi'" },
  P03: { ad: "taksite kısmi tahsilat, birinciye tahsilat, Taksit İadesi", adim: [kart("01.12", 3, 300, "10.01"), taksite("10.12", 0, 3, 200), taksite("08.01", 0, 1, 300), taksitIadesi("12.01", 0, 100)], beklenen: [0, 300, "0,300,200"], yanlis: "0/200 · 0,200,300" },
  P04: { ad: "bağsız tahsilat, ikinciye tahsilat, Taksit İadesi", adim: [kart("01.12", 3, 300, "10.01"), tahsilat("10.12", 300), taksite("08.01", 0, 2, 300), taksitIadesi("12.01", 0, 100)], beklenen: [0, 100, "0,100,300"], yanlis: "100/100 · 100,0,300" },
  P05: { ad: "bağsız tahsilat, kart yeni yılda ileri dağıtılır", adim: [kart("01.12", 1, 300, "10.01"), fatura("05.12", 200, "15.01"), tahsilat("20.12", 300), dagit("06.01", 0, 1, "01.03")], beklenen: [0, 0, "200"], yanlis: "200/200 · 0" },
  P06: { ad: "üç kart, ilk kart ileri dağıtılır", adim: [kart("01.11", 1, 200, "10.01"), kart("05.11", 1, 300, "01.02"), tahsilat("10.11", 350), kart("20.11", 1, 400, "15.01"), dagit("06.01", 0, 1, "01.03")], beklenen: [400, 400, "150 / 0 / 400"], yanlis: "400/550 · 0 / 150 / 400" },
  P07: { ad: "aynı günün üç borcu, şüpheli, bağsız tahsilat", adim: [fatura("01.11", 300, "15.01"), kart("01.11", 1, 300, "15.01"), kart("01.11", 1, 300, "15.01"), supheli("28.12", 350), tahsilat("12.01", 200)], beklenen: [550, 550, "300 / 300"], yanlis: "kart 100 / 300" },
  P08: { ad: "şüpheli, kart ileri dağıtılır", adim: [fatura("20.11", 200, "10.01"), kart("01.12", 1, 300, "05.01"), supheli("28.12", 170), dagit("06.01", 0, 1, "01.03")], beklenen: [30, 30, "300"], yanlis: "200/200" },
  P10: { ad: "iki kart, bağsız tahsilat, ikinci kart ileri, karttan tahsilat", adim: [kart("01.11", 1, 200, "15.12"), kart("05.11", 2, 150, "10.01"), karttan("10.12", 0, 200), fatura("20.12", 150, "12.01"), tahsilat("28.12", 100), dagit("06.01", 1, 1, "01.03"), karttan("08.01", 1, 250)], beklenen: [50, 50, "0 / 50"], yanlis: "100/100 · 0 / 0" },
  P12: { ad: "üçüncü taksite tahsilat, şüpheli konur ve yeni yılda çıkarılır", adim: [kart("01.12", 3, 300, "10.01"), taksite("10.12", 0, 3, 300), supheli("28.12", 300), supheliyiCoz("08.01")], beklenen: [300, 600, "300,300,0"], yanlis: "0/300 · 0,300,300" },
  P13: { ad: "kapanmış fatura, devirden önce yazılmış bağlı tahsilat, ikinci taksite tahsilat", adim: [fatura("10.11", 300, "10.12"), tahsilat("12.12", 300), borcYaz("15.12", 200), fatura("16.12", 300, "08.01"), kart("17.12", 3, 100, "10.01"), taksite("20.12", 0, 2, 100), once(faturaya("05.01", 1, 200)), tahsilat("09.01", 250)], beklenen: [150, 150, "100,0,100"], yanlis: "50/150 · 0,100,100" },
  P16: { ad: "taksitli fatura, ikinci taksite tahsilat, satıştan iade", adim: [taksitliFatura("01.11", 600, 2, "10.01"), taksite("10.12", 0, 2, 200), iade("12.01", 0, 300)], beklenen: [0, 100, "0,100"], yanlis: "100/100" },
  P17: { ad: "iki fatura, iki şüpheli kayıt, bağsız tahsilat (gerileme)", adim: [fatura("01.12", 300, "05.01"), supheli("10.12", 300), fatura("15.12", 200, "12.01"), supheli("28.12", 100), tahsilat("08.01", 300)], beklenen: [100, 100, ""], yanlis: "0 ya da 200" },
  P18: { ad: "kapanmış faturaya yeni yılda iade (gerileme)", adim: [parcaliFatura("10.11", 300, "10.12"), tahsilat("12.12", 300), kart("16.12", 2, 150, "10.01"), iade("06.01", 0, 100)], beklenen: [50, 200, "50,150"], yanlis: "150/300" },
  P21: { ad: "devirden önce yazılmış bağlı tahsilat, sonra iade (gerileme)", adim: [parcaliFatura("01.12", 600), once(faturaya("03.01", 0, 200)), iade("12.01", 0, 100)], beklenen: [300, 300, ""], acikFatura: ["300"], yanlis: "fazladan 'Borç (Satıştan İade)' satırı" },
  P22: { ad: "faturasız borcun yaşı (gerileme)", adim: [borcYaz("10.11", 300)], beklenen: [300, 300, ""], yas: "71", yanlis: "19 gün" },
  P38: { ad: "başka olay yok: geçmiş okunmaz", adim: P01, beklenen: [0, 300, "300,300,0"], yanlis: "işaret +" },
};
const dene = ([gun, f, ek]) => [gun, async (p, o) => {
  try {
    await f(p, o);
  } catch (error) {
    (o.hata ||= []).push(`${gun}: ${error.message.slice(0, 260)}`);
  }
}, ek];
const hucreler = Object.fromEntries(Object.entries(HUCRELER).map(([no, h]) => [no, { ...h, adim: h.adim.map(dene) }]));

describe("2.5.5 para-1 — borç sırası devredilmemiş ikizle aynı", () => {
  const sonuc = {};
  before(async () => {
    const sonra = async ({ O, dosya }) => ({ O, gecmis: Object.fromEntries(sorgu(dosya, "SELECT account_id AS id, year, run_id AS run, substr(data, 1, 2) AS bas FROM devir_history").map(row => [row.id, row])) });
    sonuc["devredilmemiş"] = await kos({ devirli: false, hucreler, sonra });
    sonuc.devirli = await kos({ devirli: true, hucreler, sonra });
  }, { timeout: 600_000 });
  for (const dosya of ["devredilmemiş", "devirli"]) {
    for (const [no, h] of Object.entries(HUCRELER)) {
      it(`(${no}) ${dosya}: ${h.ad}`, () => {
        const r = sonuc[dosya];
        assert.deepEqual(r.ek.O[no].hata || [], [], "bütün adımlar kabul edildi");
        const [o, s] = [OCAK, SUBAT].map(gun => r[gun][no]);
        const kartlar = s.kartlar.length ? ozet({ gecikmis: 0, kartlar: s.kartlar }).slice(4) : "";
        assert.deepEqual([o.gecikmis / 100, s.gecikmis / 100, kartlar], h.beklenen, `Gecikmiş 20.01 / 20.02 · kart (yanlış kod: ${h.yanlis})`);
        assert.equal(o.liste.gecikmis, o.gecikmis, "Cari Listesi = cari kartı");
        if (h.acikFatura) assert.deepEqual(o.acikFaturalar.map(row => String(row.kalan / 100)), h.acikFatura, "Açık Faturalar'ın satırları");
        if (h.yas) assert.ok(o["alacak-yaslandirma"].some(row => row.includes(h.yas)), `Alacak Yaşlandırma'da ${h.yas} gün: ${JSON.stringify(o["alacak-yaslandirma"])}`);
      });
    }
  }
  it("(P38) işaret '-': başka olayı olmayan caride geçmiş okunmaz; her carinin TEK geçmiş satırı vardır", () => {
    const { O, gecmis } = sonuc.devirli.ek;
    assert.equal(gecmis[O.P38.C]?.bas, "-1");
    assert.equal(gecmis[O.P01.C]?.bas, "-1");
    assert.deepEqual(Object.keys(HUCRELER).filter(no => !gecmis[O[no].C]), []);
    assert.equal(Object.keys(sonuc["devredilmemiş"].ek.gecmis).length, 0, "devredilmemiş dosyada geçmiş yok");
  });
});
