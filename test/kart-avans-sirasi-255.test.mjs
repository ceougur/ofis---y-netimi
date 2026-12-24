// 2.5.5 para-1 3.0a (iş emri P41–P46b) — karttan ÖNCE alınmış bağsız para (avans), yeni borç kartı doğduğu gün kartın kalemlerine AYNI sırayla uygulanır: vade → belge tarihi → giriş. Taksitlere
// bölünmemiş kalanın vadesi kartın kendi günüdür (S91 = A), yani sıranın başıdır. Dayanak: karar (1) = A, kural kitabı EK-2B madde 23, AYNEN: "artan kısım avanstır ve sonra doğan her borç kalemine
// doğduğu gün aynı sırayla uygulanır".
// Eski davranış: kart açılırken bekleyen avans bölünmemiş kalanı en sona bırakıyordu — "Taksitlendirilmemiş Kalan" gecikmiş görünüyor, taksitler fazla kapanıyordu. Aynı para karttan sonra gelince
// (P42b) ve devirle gelen kartta sıra zaten doğruydu.
// DERS 59 — hangi yanlış kod hangi hücrede kırmızı: bölünmemiş kalanı en sona bırakan (eski kod): P41–P46b; yalnız bölünmemiş kalanı öne alıp taksitleri ters dizen: P42 (200,150 yerine 300,50); paranın
//   geliş sırasına göre değişen: P42b; avansı yalnız tek karta uygulayan: P45, P46; şüpheli kaydı yok sayan: P41, P46b; bağlı tahsilatın şüpheli payını düşürmeyen: P46b.
import assert from "node:assert/strict";
import { before, describe, it } from "node:test";
import { MAYIS, OCAK, SUBAT, borcYaz, elleKart, fatura, faturaya, kos, ozet, supheli, tahsilat } from "./fixtures/ikiz-255-ortak.mjs";

const KART = elleKart("20.12", 600, [["10.04", 300], ["10.05", 150]]);
const P41 = [tahsilat("05.12", 250), KART, supheli("21.12", 280), tahsilat("01.02", 100)];
const P43 = [...P41, borcYaz("08.01", 320, "10.02")].sort((a, b) => a[0].localeCompare(b[0]));
// beklenen: { gün: "Gecikmiş · kart kalanları (taksit taksit)" }.
const HUCRELER = {
  // 250 → bölünmemiş 150 + 10.04'ün 100'ü; 01.02'de 100 daha 10.04'ten. 12.05'te vadesi geçen 250 (100 + 150), şüphelinin kalan 180'i düşer: 70.
  P41: { ad: "avans 250, sonra 600'lük kart (150'si bölünmemiş), 280 şüpheli, 01.02'de 100", adim: P41, beklenen: { [OCAK]: "0 · 200,150", [SUBAT]: "0 · 100,150", [MAYIS]: "70 · 100,150" }, bakiye: 250 },
  P42: { ad: "yalnız avans ve kart", adim: [tahsilat("05.12", 250), KART], beklenen: { [OCAK]: "0 · 200,150", [SUBAT]: "0 · 200,150" }, bakiye: 350 },
  P42b: { ad: "P42, para karttan sonra: aynı sayı", adim: [KART, tahsilat("21.12", 250)], beklenen: { [OCAK]: "0 · 200,150", [SUBAT]: "0 · 200,150" }, bakiye: 350 },
  P43: { ad: "P41 + 08.01'de 320 Borç Yaz (10.02)", adim: P43, beklenen: { [OCAK]: "0 · 200,150", [SUBAT]: "220 · 200,150" }, bakiye: 570 },
  P44: { ad: "P43, şüpheli kayıt yok", adim: P43.filter(row => row !== P41[2]), beklenen: { [OCAK]: "0 · 200,150", [SUBAT]: "220 · 200,150" }, bakiye: 570 },
  // 350 → ilk kartın 100'ü, artan 250 ikinci karta P42'deki gibi.
  P45: { ad: "350 avans, önce 100'lük kart, sonra P43", adim: [tahsilat("05.12", 350), elleKart("08.12", 100, [["10.02", 100]]), ...P43.slice(1)], beklenen: { [OCAK]: "0 · 0 / 200,150", [SUBAT]: "220 · 0 / 200,150" }, bakiye: 570 },
  // İlk kart 300 tam; artan 40 → ikinci kartın bölünmemiş 25'i + 10.03'ün 15'i.
  P46: {
    ad: "ilk karttan artan 40, 100'lük ikinci kart (25'i bölünmemiş)",
    adim: [elleKart("01.12", 300, [["10.02", 150], ["10.03", 75]]), tahsilat("03.12", 340), elleKart("08.12", 100, [["10.03", 50], ["10.04", 25]]), supheli("21.12", 60)],
    beklenen: { [OCAK]: "0 · 0,0 / 35,25", [SUBAT]: "0 · 0,0 / 35,25" }, bakiye: 60,
  },
  // Şüpheli 300: fatura 200 + 10.04'ün 100'ü. Faturaya bağlı 200, faturanın payını düşürür → 128 = 100, 120 = 250. 12.05'te vadesi geçen 350 − 100 = 250.
  P46b: {
    ad: "P42 + 200'lük fatura, 300 şüpheli, faturaya bağlı 200",
    adim: [tahsilat("05.12", 250), KART, fatura("21.12", 200, "10.01"), supheli("22.12", 300), faturaya("12.01", 0, 200)],
    beklenen: { [OCAK]: "0 · 200,150", [SUBAT]: "0 · 200,150", [MAYIS]: "250 · 200,150" }, bakiye: 350, supheli: 100,
  },
};

describe("2.5.5 3.0a — karttan önce alınmış para, kartın bölünmemiş kalanından başlar", () => {
  const sonuc = {};
  before(async () => {
    const okumalar = [OCAK, SUBAT, MAYIS];
    sonuc.devredilmemis = await kos({ devirli: false, hucreler: HUCRELER, okumalar });
    sonuc.devirli = await kos({ devirli: true, hucreler: HUCRELER, okumalar });
  }, { timeout: 600_000 });
  for (const dosya of ["devredilmemis", "devirli"]) {
    for (const [no, h] of Object.entries(HUCRELER)) {
      it(`(${no}) ${dosya}: ${h.ad}`, () => {
        const okunan = sonuc[dosya];
        assert.deepEqual(Object.fromEntries(Object.keys(h.beklenen).map(gun => [gun, ozet(okunan[gun][no])])), h.beklenen);
        assert.equal(okunan[MAYIS][no].bakiye / 100, h.bakiye, "bakiye");
        if (h.supheli) assert.deepEqual([okunan[MAYIS][no].supheli / 100, (okunan[MAYIS][no].bakiye - okunan[MAYIS][no].supheli) / 100], [h.supheli, h.bakiye - h.supheli], "128 / 120");
      });
    }
  }
  it("P42 = P42b: paranın karttan önce ya da sonra gelmesi sayıyı değiştirmez", () => {
    for (const dosya of Object.values(sonuc)) assert.equal(ozet(dosya[SUBAT].P42), ozet(dosya[SUBAT].P42b));
  });
});
