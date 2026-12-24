// 2.5.5 S-MMI-5 = A — Değersiz Alacak'ta KDV payının saf hesabı (server/lib/bank/doubtful-vat.mjs). Beklenen sayılar iş emrinin kabul hücrelerinden (elle), programdan değil.
//
// NASIL BOZULUR (ders 59): vade yerine yeniden eskiye giden · önündeki şüpheli kaydı atlamayan · payı ayrı ayrı yuvarlayan (9,99) · bütün tutara oran uygulayan · son parçada kalan KDV'nin
//   tamamını veren (2.000) · büyük tutarda kayan noktayla yuvarlayan · iade sonrası önceki payı K'yi aşan faturaya eksi pay yazan.
import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { priorShares, vatShareMinor, writeOffPieces } from "../server/lib/bank/doubtful-vat.mjs";

const kalem = (key, vade, doubtful, ek = {}) => ({ key, side: "receivable", vade, doubtful, ...ek });
const yaz = ({ pieces, outsideMinor }) => [...pieces.map(({ item, minor }) => `${item.key} ${minor / 100}`), ...(outsideMinor ? [`dışarıda ${outsideMinor / 100}`] : [])];

describe("Değersiz tutarın düştüğü kalemler", () => {
  const items = [kalem("B", "2026-02-10", 5500), kalem("borç", "2026-03-01", 900, { side: "payable" }), kalem("A", "2026-01-10", 6000), kalem("boş", "2026-01-01", 0)];
  const records = [{ id: "bir", remainingMinor: 600000 }, { id: "iki", remainingMinor: 550000 }];
  it("vadesi önce gelen önce; borç yönlü ve şüphelisi olmayan kalem sayılmaz", () => {
    assert.deepEqual(yaz(writeOffPieces({ items, records: [{ id: "tek", remainingMinor: 1150000 }], recordId: "tek", minor: 800000 })), ["A 6000", "B 2000"]);
  });
  it("önündeki kaydın kalanı atlanır", () => {
    assert.deepEqual(yaz(writeOffPieces({ items, records, recordId: "iki", minor: 550000 })), ["B 5500"], "atlamayan: A 5500");
    assert.deepEqual(yaz(writeOffPieces({ items, records, recordId: "bir", minor: 550000 })), ["A 5500"]);
    assert.deepEqual(yaz(writeOffPieces({ items, records: [{ id: "bir", remainingMinor: 400000 }, { id: "iki", remainingMinor: 750000 }], recordId: "iki", minor: 300000 })), ["A 2000", "B 1000"], "kalemin ortasından başlar");
  });
  it("eşit vadede borç sırasının kendi sırası; kaleme düşmeyen kısım dışarıda", () => {
    const es = [kalem("ilk", "2026-01-10", 100), kalem("son", "2026-01-10", 100)];
    assert.deepEqual(yaz(writeOffPieces({ items: es, records: [], recordId: "x", minor: 25000 })), ["ilk 100", "son 100", "dışarıda 50"]);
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
  it("saklı dökümler fatura başına toplanır; boş ve bozuk metin sayılmaz", () => {
    const sum = priorShares(['[{"fatura":"a","tutar":100,"pay":10},{"fatura":"b","tutar":5,"pay":0}]', "", "bozuk", '[{"fatura":"a","tutar":50,"pay":5}]']);
    assert.deepEqual([...sum], [["a", { tutar: 150, pay: 15 }], ["b", { tutar: 5, pay: 0 }]]);
  });
});
