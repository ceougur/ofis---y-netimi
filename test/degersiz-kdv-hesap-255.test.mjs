// 2.5.5 S-MMI-5 = A — Değersiz Alacak'ta KDV payının saf hesabı (server/lib/bank/doubtful-vat.mjs). Beklenen sayılar iş emrinin kabul hücrelerinden (elle), programdan değil.
//
// NASIL BOZULUR (ders 59): yeniden eskiye giden · yazılmış satırı kendi faturasından değil sıradan düşen (silinip yeniden yazılan satırda pay 0) · payı ayrı ayrı yuvarlayan (9,99) · bütün tutara oran uygulayan · son parçada kalan KDV'nin
//   tamamını veren (2.000) · büyük tutarda kayan noktayla yuvarlayan · iade sonrası önceki payı K'yi aşan faturaya eksi pay yazan.
import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { priorShares, vatShareMinor, writeOffPieces } from "../server/lib/bank/doubtful-vat.mjs";

const parca = (invoice, tl) => ({ invoice, minor: tl * 100 });
const satir = (tl, ...detail) => ({ minor: tl * 100, detail: detail.map(([fatura, tutar]) => ({ fatura, tutar: tutar * 100 })) });

describe("Değersiz tutarın düştüğü borçlar", () => {
  const pieces = [parca("A", 6000), parca("", 2000), parca("B", 5500)];
  const yaz = (written, tl) => {
    const { taken, outsideMinor } = writeOffPieces({ pieces, written, minor: tl * 100 });
    return [...taken.map(({ index, minor }) => `${pieces[index].invoice || "faturasız"} ${minor / 100}`), ...(outsideMinor ? [`dışarıda ${outsideMinor / 100}`] : [])];
  };
  it("sırayla, borcun ortasında bölünerek; hiçbir borca düşmeyen kısım dışarıda", () => {
    assert.deepEqual(yaz([], 7000), ["A 6000", "faturasız 1000"]);
    assert.deepEqual(yaz([], 14000), ["A 6000", "faturasız 2000", "B 5500", "dışarıda 500"]);
  });
  it("yazılmış satır kendi faturasından düşer: ilk satır silinince yerine yine A gelir", () => {
    assert.deepEqual(yaz([satir(6000, ["A", 6000])], 3000), ["faturasız 2000", "B 1000"]);
    assert.deepEqual(yaz([satir(5500, ["B", 5500])], 7000), ["A 6000", "faturasız 1000"], "sıradan düşen: A 500, faturasız 2000, B 4500");
  });
  it("satırın faturasız kısmı faturasız borçtan, kutusu işaretsiz satır sırayla düşer", () => {
    assert.deepEqual(yaz([satir(3000, ["B", 1000])], 13500), ["A 6000", "B 4500", "dışarıda 3000"]);
    assert.deepEqual(yaz([satir(6500), satir(5500, ["B", 5500])], 2000), ["faturasız 1500", "dışarıda 500"], "yazım sırası sonucu değiştirmez");
    assert.deepEqual(yaz([satir(5500, ["B", 5500]), satir(6500)], 2000), ["faturasız 1500", "dışarıda 500"]);
  });
  it("faturası sonradan tahsil edilmiş satırın tutarı sıradaki borçtan düşer (kalan toplam değişmez)", () => {
    assert.deepEqual(yaz([satir(6000, ["C", 6000])], 7500), ["faturasız 2000", "B 5500"]);
  });
});

describe("Faturanın payı", () => {
  const art = (vat, total, tutarlar) => {
    const prior = { tutar: 0, pay: 0 };
    return tutarlar.map(tutar => {
      const pay = vatShareMinor({ minor: tutar, vat, total, prior });
      prior.tutar += tutar;
      prior.pay += pay;
      return pay;
    });
  };
  it("birikimli yuvarlama: 36,67 + 36,67 + 36,66 → 3,33 + 3,34 + 3,33 = 10,00", () => assert.deepEqual(art(1000, 11000, [3667, 3667, 3666]), [333, 334, 333]));
  it("kısmen tahsil edilmiş fatura: 12.000'in 6.000'i → 1.000 (kalan KDV'nin tamamı değil)", () => assert.deepEqual(art(200000, 1200000, [600000]), [100000]));
  it("yarım kuruş yukarı; bir kuruşun altı 0", () => {
    assert.equal(vatShareMinor({ minor: 1, vat: 1, total: 2 }), 1);
    assert.equal(vatShareMinor({ minor: 1, vat: 1, total: 6 }), 0);
  });
  it("KDV'siz, toplamı sıfır ya da payı tükenmiş faturada 0 (eksiye inmez)", () => {
    assert.equal(vatShareMinor({ minor: 100, vat: 0, total: 1000 }), 0);
    assert.equal(vatShareMinor({ minor: 100, vat: 100, total: 0 }), 0);
    assert.equal(vatShareMinor({ minor: 100, vat: 100, total: 1000, prior: { tutar: 1500, pay: 150 } }), 0);
  });
  it("çok büyük tutarda kuruşu kuruşuna (kayan nokta yok)", () => assert.equal(vatShareMinor({ minor: 999999999999, vat: 166666666667, total: 1000000000001 }), 166666666667));
  it("saklı dökümler fatura başına toplanır; dökümsüz satır sayılmaz", () => {
    const sum = priorShares([[{ fatura: "a", tutar: 100, pay: 10 }, { fatura: "b", tutar: 5, pay: 0 }], [], [{ fatura: "a", tutar: 50, pay: 5 }]]);
    assert.deepEqual([...sum], [["a", { tutar: 150, pay: 15 }], ["b", { tutar: 5, pay: 0 }]]);
  });
});
