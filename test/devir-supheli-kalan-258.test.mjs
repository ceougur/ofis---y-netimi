// 2.5.8 S-258-57 (4) = A: devir, şüpheliye alınmış borcu iki satıra ayırır (kalem + kaydın payı). Cari kartında satırın altında yazan Kalan, borcun bütünü değil o satırın kendi payıdır.
// "NASIL BOZULUR?": 1) kalem borcun tamamını yazar (550'lik satırda "Kalan 2.850"), pay ödendiği hâlde tutarını; 2) iki kayıt aynı borçtadır; 3) aynı günlü iki borç tek paydadır; 4) kayıt şüpheliden
// çıkarılınca borç normale döner; 5) yeni yılda aynı borca ikinci kayıt alınır; 6) tahsilat başka faturaya bağlanır; 7) pay taksitindir, kalemi kartın içindedir; 8) yıl ikinci kez devredilir.
// DERS 59 — HANGİ YANLIŞ KOD GEÇERDİ? Kalemden yalnız şüpheliyi düşen kod ÇIKAR (2.850) ve YENI (250) hücrelerinde, payları yazılış sırasıyla kapatan kod BAGLI'da (300 / 1.500), payı kayda bakmadan bölen kod
// IKIKAYIT'ta ayrılır. Toplam ayrıca bakiyeye ve devredilmemiş ikize eşitlenir.
import assert from "node:assert/strict";
import { describe, test } from "node:test";
import { SUBAT, borcYaz, devret, fatura, faturaya, g, kart, kos, supheli, supheliyiCoz, tahsilat } from "./fixtures/ikiz-255-ortak.mjs";
import { kurus } from "./fixtures/para-254-ortak.mjs";

const UC = [borcYaz("01.11", 3600), tahsilat("02.11", 50)];
// satirlar: kartta görünen vadeli satırlar [tutar, Kalan]; devredilmemiş dosyada borcun kalanı tektir.
const HUCRE = {
  KISMI: { adim: [...UC, supheli("10.11", 3000), tahsilat("28.01", 700)], satirlar: [[550, 550], [3000, 2300]], bakiye: 2850 },
  FATURA: { adim: [fatura("01.11", 3600, "15.11"), tahsilat("02.11", 50), supheli("10.11", 3000), tahsilat("28.01", 700)], satirlar: [[550, 550], [3000, 2300]], bakiye: 2850 },
  TAMAMI: { adim: [...UC, supheli("10.11", 3550), tahsilat("28.01", 700)], satirlar: [[3550, 2850]], bakiye: 2850 },
  FATTAM: { adim: [fatura("01.11", 3600, "15.11"), tahsilat("02.11", 50), supheli("10.11", 3550), tahsilat("28.01", 700)], satirlar: [[3550, 2850]], bakiye: 2850 },
  // Ödeme önce ilk kaydı kapatır: 1.200 = 1.000 + 200.
  IKIKAYIT: { adim: [...UC, supheli("10.11", 1000), supheli("20.11", 1500), tahsilat("28.01", 1200)], satirlar: [[1050, 1050], [1000, 0], [1500, 1300]], bakiye: 2350 },
  IKITAM: { adim: [...UC, supheli("10.11", 1000), supheli("20.11", 2550), tahsilat("28.01", 1200)], satirlar: [[1000, 0], [2550, 2350]], bakiye: 2350 },
  // Aynı gün iki borç, tek pay: pay iki borcu birden taşır; ayrıca 0,00 TL'lik satır çıkmaz.
  AYNIGUN: { adim: [borcYaz("01.11", 1000), borcYaz("01.11", 2000), supheli("10.11", 3000), tahsilat("28.01", 700)], satirlar: [[3000, 2300]], bakiye: 2300 },
  AYNIGUN2: { adim: [borcYaz("01.11", 1000), borcYaz("01.11", 2000), supheli("10.11", 2500), tahsilat("28.01", 1200)], satirlar: [[500, 500], [2500, 1300]], bakiye: 1800 },
  // 700 ikinci faturaya bağlı: birinci fatura olduğu gibi durur.
  BAGLI: { adim: [fatura("01.11", 1000, "15.11"), fatura("05.11", 2000, "20.11"), supheli("10.11", 2500), faturaya("28.01", 1, 700)], satirlar: [[500, 500], [1000, 1000], [1500, 800]], bakiye: 2300 },
  // Şüpheliden çıkarılan 2.300 normal borçtur; iki satırın toplamı yine borcun kalanı.
  CIKAR: { adim: [...UC, supheli("10.11", 3000), tahsilat("20.01", 700), supheliyiCoz("28.01")], satirlar: [[550, 550], [3000, 2300]], bakiye: 2850 },
  // Yeni yılda 550'nin 300'ü de şüpheliye alındı: şüpheliye almak satırın kalanını değiştirmez.
  YENI: { adim: [...UC, supheli("10.11", 3000), supheli("20.01", 300), tahsilat("28.01", 700)], satirlar: [[550, 550], [3000, 2300]], bakiye: 2850 },
};
const oku = async ({ p, O }) => {
  const out = {};
  for (const [no, o] of Object.entries(O)) {
    const cari = await p.ok("cari", p.api.get(p.w(`accounts/${o.C}`)));
    const satir = new Map(cari.entries.map(entry => [entry.id, entry]));
    // Ekranın satır altına yazdığı (client/assets/hof-accounts.js dueNote): vadesi olan cari satırı.
    out[no] = { satirlar: cari.ledger.map(line => satir.get(line.id)).filter(entry => entry?.dueDate).map(entry => [entry.amount, entry.remaining]), bakiye: kurus(cari.totals.balance), gecikmis: kurus(cari.totals.overdueDebt), kart: cari.plans.map(plan => plan.totals.remaining) };
  }
  return out;
};
const toplam = satirlar => satirlar.reduce((sum, [, kalan]) => sum + kurus(kalan), 0);

describe("devirden sonra şüphelili carinin satırlarındaki Kalan", { concurrency: false }, () => {
  test("her satır kendi payını yazar; toplamları bakiye, gecikmiş devredilmemiş ikizle aynı", { timeout: 300_000 }, async () => {
    const devirli = (await kos({ devirli: true, hucreler: HUCRE, okumalar: [SUBAT], raporlu: false, sonra: oku })).ek;
    const ikiz = (await kos({ devirli: false, hucreler: HUCRE, okumalar: [SUBAT], raporlu: false, sonra: oku })).ek;
    for (const [no, { satirlar, bakiye }] of Object.entries(HUCRE)) {
      assert.deepEqual(devirli[no].satirlar, satirlar, no);
      assert.deepEqual([toplam(devirli[no].satirlar), devirli[no].bakiye], [bakiye * 100, bakiye * 100], `${no}: satırların toplamı bakiye`);
      assert.deepEqual([devirli[no].bakiye, devirli[no].gecikmis], [ikiz[no].bakiye, ikiz[no].gecikmis], `${no}: ikiz`);
    }
  });
  test("taksitin payı: süren kayıt tuttuğunu, şüpheliden çıkarılan taksitte duranı yazar; kartın kalanı değişmez", { timeout: 300_000 }, async () => {
    const KART = [kart("01.11", 2, 300, "15.11"), tahsilat("02.11", 100), supheli("10.12", 350)];
    const { ek } = await kos({ devirli: true, hucreler: { SURER: { adim: [...KART, tahsilat("28.01", 60)] }, CIKTI: { adim: [...KART, supheliyiCoz("20.01"), tahsilat("28.01", 60)] } }, okumalar: [SUBAT], raporlu: false, sonra: oku });
    for (const no of ["SURER", "CIKTI"]) assert.deepEqual([ek[no].satirlar, ek[no].kart, ek[no].bakiye], [[[200, 140], [150, 150]], [440], 44_000], no);
  });
  test("ikinci devirden sonra da aynı kural", { timeout: 300_000 }, async () => {
    const { ek } = await kos({
      devirli: true, hucreler: { KISMI: HUCRE.KISMI, IKIKAYIT: HUCRE.IKIKAYIT }, okumalar: [SUBAT], raporlu: false,
      sonra: async ({ p, O, side, company, s }) => {
        s.gun("2028-01-05");
        await devret(side.api, company, "2027-12-31");
        const once = await oku({ p, O });
        s.gun("2028-01-20");
        for (const o of Object.values(O)) await p.kayit(o.C, "in", 100, "2028-01-20");
        return { once, sonra: await oku({ p, O }) };
      },
    });
    assert.deepEqual([ek.once.KISMI.satirlar, ek.sonra.KISMI.satirlar], [[[550, 550], [2300, 2300]], [[550, 550], [2300, 2200]]]);
    assert.deepEqual([ek.once.IKIKAYIT.satirlar, ek.sonra.IKIKAYIT.satirlar], [[[1050, 1050], [1300, 1300]], [[1050, 1050], [1300, 1200]]]);
  });
});
