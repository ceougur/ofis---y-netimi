// 2.5.7 P3 — taksit kartının iade / iptalden sonraki tutarı, Kalan'ı ve Gecikmiş Borç; devredilmemiş dosya ile devredilmiş ikizi yan yana, beklenen sayılar ELLE.
//   A41 (S-256-10 = A, S166 = B, S151 = B): kart, kart seçmeden alınan para ya da Alacak Yaz kadar DA küçülmez; iade yalnız kendi tutarı kadar küçültür, Tahsil Edilen değişmez.
//   2.5: taksitleri iadeyle biten kart açıldığı tutara dönmez. 1.7: iade başka bir kartı kırpmaz. A38 / A39: Alacak Yaz iki kez kesilmez, sıra sonucu değiştirmez. A22, G1: kartın içine aldığı faturaya
//   bağlı tahsilat (sonradan eklenen peşinat dahil) Kalan'dan düşer.
// DERS 59 — "hangi yanlış kod geçerdi?": iadede kartı hiç küçültmeyen A41-iptal'i geçer, A41-stok ve A39'da düşer · iadeyi Tahsil Edilen'e yazan A41-iptal'i geçer, A41-stok'ta düşer · 1.7'de iadenin
//   TAMAMINI geri ekleyen S2'yi geçer, NAKIT'te düşer (Gecikmiş 600) · Kalan'ı bakiyeye eşitleyen tek kartlıları geçer, iki kartlılarda düşer.
import assert from "node:assert/strict";
import { before, describe, it } from "node:test";
import { DEVIR_GUNU, OCAK, SUBAT, alis, borcKarti, borcYaz, cek, fatura, faturaya, g, iade, karsiliksiz, kart, karttan, kos, parcaliFatura, tahsilat, taksitliFatura } from "./fixtures/ikiz-255-ortak.mjs";

const bos = { cash: [], cheques: [], endorse: [] };
const kalem = tutar => ({ name: "Hizmet", qty: tutar / 10, unitPrice: 10, discountRate: 0, vatRate: 0 });
const alacakYaz = (gun, tutar) => [g(gun), (p, o) => p.kayit(o.C, "credit", tutar, g(gun))];
const iptal = (gun, sira) => [g(gun), (p, o) => p.iptal(o.f[sira].id)];
const stokIade = (gun, tutar) => [g(gun), async (p, o) => {
  p.urun ||= (await p.ok("ürün", p.api.post(p.w("stock"), { name: "Defter", unit: "Adet", unitPrice: "100", openingQty: "1000", openingCash: false, openingDate: "2026-09-01" }))).id;
  await p.ok("stoktan iade", p.api.post(p.w(`stock/${p.urun}/moves`), { kind: "in", reason: "return", qty: String(tutar / 100), unitPrice: "100", pay: "account", accountId: o.C, date: g(gun) }));
}];
const taksitsiz = (gun, tutar) => [g(gun), async (p, o) => { o.k.push((await p.ok("kart", p.api.post(p.w("plans"), { name: "Taksitsiz", registeredOn: g(gun), total: String(tutar), accountId: o.C, mode: "manual", coversBalance: true }))).id); }];
const faturaSil = (gun, sira) => [g(gun), (p, o) => p.ok("fatura sil", p.api.del(p.w(`invoices/${o.f[sira].id}?cashForce=1&force=1&reason=x`)))];
/** Satış: bir kısmı peşin, kalanı kendi kartında. */
const pesinTaksitli = (gun, tutar, pesin, adet, ilk) => [g(gun), async (p, o) => {
  const f = await p.fatura(o.C, g(gun), tutar / 10, { cash: [{ amount: String(pesin), method: "cash" }], rest: "installments", installments: { count: adet, firstDue: g(ilk), everyMonths: 1 } }, { fiyat: 10 });
  o.f.push(f);
  o.k.push((await p.ok("fatura", p.api.get(p.w(`invoices/${f.id}`)))).planId);
}];
/** İadenin parası nakit geri verilir. */
const nakitIade = (gun, sira, tutar) => [g(gun), (p, o) => p.ok("nakit iade", p.api.post(p.w("invoices"), { kind: "sale_return", accountId: o.C, originalId: o.f[sira].id, issueDate: g(gun), lines: [{ originLineId: o.f[sira].line, ...kalem(tutar) }], payment: { ...bos, cash: [{ amount: String(tutar), method: "cash" }], rest: "open" }, force: true, cashForce: true }))];
/** Yazılmış iadenin tutarı Düzenle ile değişir. */
const iadeDuzenle = (gun, no, sira, belgeGunu, tutar) => [g(gun), (p, o) => p.ok("iade düzenle", p.api.post(p.w(`invoices/${o.i[no]}/edit`), { kind: "sale_return", accountId: o.C, originalId: o.f[sira].id, issueDate: g(belgeGunu), lines: [{ originLineId: o.f[sira].line, ...kalem(tutar) }], payment: { ...bos, rest: "open" }, force: true, cashForce: true }))];
/** Kart açıldıktan sonra faturaya Düzenle ile peşinat eklenir. */
const pesinEkle = (gun, sira, belgeGunu, tutar, pesin, vade) => [g(gun), (p, o) => p.ok("peşinat ekle", p.api.post(p.w(`invoices/${o.f[sira].id}/edit`), { kind: "sale", accountId: o.C, issueDate: g(belgeGunu), lines: [kalem(tutar)], payment: { ...bos, cash: [{ amount: String(pesin), method: "cash" }], rest: "open", dueDate: g(vade) }, force: true, cashForce: true }))];

// A41: 1.200, 6 taksit (01.12 … 01.05); 350 kapanmış; 20.01'de iki taksitin vadesi geçmiş → 50, 20.02'de üç → 250.
const a41 = kapat => [fatura("01.11", 1200), borcKarti("02.11", "02.11", 1200, 6, "01.12"), fatura("03.11", 300, "01.05"), kapat];
const [PARA, ALACAK] = [tahsilat("20.11", 350), alacakYaz("20.11", 350)];
// 2.5: 500'lük fatura 250 + 250 iki kartta; taksitlerin vadesi mart / nisan.
const ikiKart = son => [parcaliFatura("02.11", 500, "01.05"), borcKarti("03.11", "03.11", 250, 2, "03.03"), borcKarti("10.11", "10.11", 250, 2, "10.03"), ...son];
// 1.7: 600'lük taksitli fatura, 500'lük ikinci fatura ve onun kartı.
const ikiBorc = son => [taksitliFatura("02.09", 600, 2, "01.11"), parcaliFatura("06.09", 500, "05.12"), borcKarti("13.09", "13.09", 500, 2, "12.11"), ...son];
// A39: 600 fatura + 600 kart.
const tekKart = son => [parcaliFatura("02.09", 600, "05.12"), borcKarti("03.09", "03.09", 600, 2, "01.11"), ...son];

// Beklenen: [20.01 Gecikmiş, 20.02 Gecikmiş, kartlar: [tutar, Tahsil Edilen, İade ile, Alacak Yaz ile, Alış ile, Kalan, taksitlerin kalanı]]
const H = {
  "A41 para, başka faturanın iptali": { adim: [...a41(PARA), iptal("10.12", 1)], bekle: [50, 250, [1200, 350, 0, 0, 0, 850, [0, 50, 200, 200, 200, 200]]] },
  "A41 para, başka faturanın silinmesi": { adim: [...a41(PARA), faturaSil("10.12", 1)], bekle: [50, 250, [1200, 350, 0, 0, 0, 850, [0, 50, 200, 200, 200, 200]]] },
  "A41 Alacak Yaz, başka faturanın iptali": { adim: [...a41(ALACAK), iptal("10.12", 1)], bekle: [50, 250, [1200, 0, 0, 350, 0, 850, [0, 50, 200, 200, 200, 200]]] },
  "A41 para, stoktan iade 100": { adim: [fatura("01.11", 1200), borcKarti("02.11", "02.11", 1200, 6, "01.12"), PARA, stokIade("10.12", 100)], bekle: [50, 150, [1100, 350, 0, 0, 0, 750, [0, 50, 100, 200, 200, 200]]] },
  "A41 Alacak Yaz, stoktan iade 100": { adim: [fatura("01.11", 1200), borcKarti("02.11", "02.11", 1200, 6, "01.12"), ALACAK, stokIade("10.12", 100)], bekle: [50, 150, [1100, 0, 0, 350, 0, 750, [0, 50, 100, 200, 200, 200]]] },
  "A41 karttan alınan para, başka faturanın iptali": { adim: [...a41(karttan("20.11", 0, 350)), iptal("10.12", 1)], bekle: [50, 250, [1200, 350, 0, 0, 0, 850, [0, 50, 200, 200, 200, 200]]] },
  "2.5 iade 300": { adim: ikiKart([iade("11.11", 0, 300)]), bekle: [0, 0] },
  "2.5 iade 200 + 100": { adim: ikiKart([iade("11.11", 0, 200), iade("12.11", 0, 100)]), bekle: [0, 0] },
  // S-258-100 = A (2.5.8): iade iki karttan vadesi önce gelen taksite düşer (3 Mart 125, 10 Mart 125, 3 Nisan 50) → kartlarda 75 + 125 kalır; 430'luk iade birinci kartı bitirir, ikincide 70 kalır.
  "2.5 iade 300, kalan 200 karttan": { adim: ikiKart([iade("11.11", 0, 300), karttan("20.11", 0, 75), karttan("20.11", 1, 125)]), bekle: [0, 0, [75, 75, 0, 0, 0, 0], [125, 125, 0, 0, 0, 0]] },
  "2.5 iade 430, kalan 70 karttan": { adim: ikiKart([iade("11.11", 0, 430), karttan("20.11", 1, 70)]), bekle: [0, 0, [0, 0, 0, 0, 0, 0], [70, 70, 0, 0, 0, 0]] },
  "1.7 iade 100": { adim: ikiBorc([iade("15.09", 0, 100)]), bekle: [1000, 1000, [500, 0, 0, 0, 0, 500, [200, 300]], [500, 0, 0, 0, 0, 500, [250, 250]]] },
  "1.7 Alacak Yaz 100, iade 100": { adim: ikiBorc([alacakYaz("13.09", 100), iade("15.09", 0, 100)]), bekle: [900, 900, [500, 0, 0, 100, 0, 400, [100, 300]], [500, 0, 0, 0, 0, 500, [250, 250]]] },
  "1.7 iade 100, sonra iade düzenlenip 200": { adim: ikiBorc([iade("15.09", 0, 100), iadeDuzenle("16.09", 0, 0, "15.09", 200)]), bekle: [900, 900, [400, 0, 0, 0, 0, 400, [100, 300]], [500, 0, 0, 0, 0, 500, [250, 250]]] },
  "1.7 çek 200, iade 100, çek karşılıksız": { adim: ikiBorc([cek("14.09", 200, "10.10"), iade("15.09", 0, 100), karsiliksiz("11.10", 0)]), bekle: [1000, 1000, [500, 0, 0, 0, 0, 500, [200, 300]], [500, 0, 0, 0, 0, 500, [250, 250]]] },
  "1.7 NAKIT: iadenin parası geri verildi, taksitli kart küçülmedi": { adim: [parcaliFatura("01.09", 300, "01.09"), pesinTaksitli("02.09", 1000, 400, 2, "01.11"), borcKarti("13.09", "13.09", 300, 2, "12.11"), nakitIade("15.09", 1, 200)], bekle: [900, 900, [600, 0, 0, 0, 0, 600, [300, 300]], [300, 0, 0, 0, 0, 300, [150, 150]]] },
  // Yanında Yeni Borç kartı varken iptal: bakiyenin 200'ü o kartın Kalan'ı, kapsayan karta 200 kalır (önceden 200 + 400 gösteriliyordu; bakiye 400).
  "Yeni Borç kartı 600 (400'ü alınmış) ve 500'lük Mevcut Borç kartı, 300'lük fatura iptal": { adim: [kart("02.09", 1, 600, "01.12"), tahsilat("03.09", 400), fatura("04.09", 300, "20.12"), borcYaz("05.09", 200), borcKarti("06.09", "06.09", 500, 1, "15.12"), iptal("07.09", 0)], bekle: [400, 400, [600, 400, 0, 0, 0, 200, [200]], [200, 0, 0, 0, 0, 200, [200]]] },
  "A38 önceden 200 ödenmiş taksitli, Alacak Yaz 100, iade 500": { adim: [taksitliFatura("02.09", 600, 2, "01.11"), karttan("03.09", 0, 200), parcaliFatura("06.09", 500, "05.12"), borcKarti("13.09", "13.09", 500, 2, "12.11"), alacakYaz("13.09", 100), iade("15.09", 0, 500)], bekle: [300, 300, [200, 200, 0, 0, 0, 0, [0]], [500, 100, 0, 100, 0, 300, [150, 150]]] },
  "A38 Alacak Yaz'sız": { adim: [taksitliFatura("02.09", 600, 2, "01.11"), karttan("03.09", 0, 200), parcaliFatura("06.09", 500, "05.12"), borcKarti("13.09", "13.09", 500, 2, "12.11"), iade("15.09", 0, 500)], bekle: [400, 400, [200, 200, 0, 0, 0, 0, [0]], [500, 100, 0, 0, 0, 400, [150, 250]]] },
  "A39 Alacak Yaz 100, iade 100": { adim: tekKart([alacakYaz("10.09", 100), iade("15.09", 0, 100)]), bekle: [400, 400, [500, 0, 0, 100, 0, 400, [100, 300]]] },
  "A39 iade 100, Alacak Yaz 100": { adim: tekKart([iade("10.09", 0, 100), alacakYaz("15.09", 100)]), bekle: [400, 400, [500, 0, 0, 100, 0, 400, [100, 300]]] },
  "A39 kart seçmeden 100, iade 100": { adim: tekKart([tahsilat("10.09", 100), iade("15.09", 0, 100)]), bekle: [400, 400, [500, 100, 0, 0, 0, 400, [100, 300]]] },
  "A39 karttan 100, iade 100": { adim: tekKart([karttan("10.09", 0, 100), iade("15.09", 0, 100)]), bekle: [400, 400, [500, 100, 0, 0, 0, 400, [100, 300]]] },
  "A39 Alacak Yaz 50, iade 200": { adim: tekKart([alacakYaz("10.09", 50), iade("15.09", 0, 200)]), bekle: [350, 350, [400, 0, 0, 50, 0, 350, [50, 300]]] },
  "A22 stoktan iade 100, kart 300, faturaya bağlı 100": { adim: [fatura("02.09", 400), stokIade("05.09", 100), borcKarti("06.09", "06.09", 300, 2, "01.10"), faturaya("20.09", 0, 100)], bekle: [200, 200, [300, 100, 0, 0, 0, 200]] },
  "G1 kart açıldıktan sonra faturaya 70 peşinat": { adim: [parcaliFatura("01.11", 900, "01.12"), borcKarti("02.11", "02.11", 900, 3, "01.12"), pesinEkle("10.11", 0, "01.11", 900, 70, "01.12")], bekle: [600, 830, [900, 70, 0, 0, 0, 830]] },
  "taksitsiz kart: kart seçmeden 100, iade 100": { adim: [parcaliFatura("02.09", 500), taksitsiz("03.09", 500), tahsilat("05.09", 100), iade("20.09", 0, 100)], bekle: [300, 300, [400, 100, 0, 0, 0, 300, []]] },
  "taksitsiz kart: Alacak Yaz 150, stoktan iade 100": { adim: [fatura("02.09", 300), taksitsiz("03.09", 300), alacakYaz("05.09", 150), stokIade("20.09", 100)], bekle: [50, 50, [200, 0, 0, 150, 0, 50, []]] },
  "kart iadeden önce ödenmiş: stoktan iade 200, alış 350, iade 200": { adim: [parcaliFatura("02.09", 500), stokIade("03.09", 200), borcKarti("04.09", "04.09", 210, 3, "01.12"), alis("05.09", 350), iade("20.09", 0, 200)], bekle: [0, 0, [100, 0, 0, 0, 100, 0, [0, 0]]] },
  // Kart 1.100: tutarı tek bir açık faturaya eşit olsaydı (ikinci fatura 1.000) kart onun olurdu (S-258-81 = A, 2.5.8).
  "faturanın açığını aşan iade: 2.000 faturaya 1.400 bağlı, ikinci fatura 1.000, kart 1.100, iade 1.100": { adim: [parcaliFatura("02.09", 2000), faturaya("03.09", 0, 1400), parcaliFatura("04.09", 1000), borcKarti("05.09", "05.09", 1100, 2, "10.10"), iade("20.09", 0, 1100)], bekle: [500, 500, [500, 0, 0, 0, 0, 500, [500]]] },
  "kart iadeden önce ödenmiş, faturanın tamamı iki iadeyle biter": { adim: [parcaliFatura("02.09", 500), stokIade("03.09", 200), borcKarti("04.09", "04.09", 210, 3, "01.12"), alis("05.09", 350), iade("20.09", 0, 200), iade("21.09", 0, 100)], bekle: [0, 0, [0, 0, 0, 0, 0, 0, []]] },
  "kart iadeden önce ödenmiş: kart seçmeden 400, Alacak Yaz 300, iade 200": { adim: [taksitliFatura("01.09", 300, 1, "01.03"), parcaliFatura("02.09", 500), stokIade("03.09", 200), borcKarti("04.09", "04.09", 300, 3, "01.12"), tahsilat("05.09", 400), alacakYaz("06.09", 300), iade("20.09", 1, 200)], bekle: [0, 0, [300, 300, 0, 0, 0, 0, [0]], [100, 100, 0, 0, 0, 0, [0]]] },
  "taksitsiz kart: faturanın tamamı iade": { adim: [parcaliFatura("02.09", 200), taksitsiz("03.09", 200), iade("20.09", 0, 200)], bekle: [0, 0, [0, 0, 0, 0, 0, 0, []]] },
  "taksitsiz kart: fatura 200 ve borç 100, faturanın tamamı iade": { adim: [parcaliFatura("02.09", 200), borcYaz("02.09", 100), taksitsiz("03.09", 300), iade("20.09", 0, 200)], bekle: [100, 100, [100, 0, 0, 0, 0, 100, []]] },
  "taksitsiz kart: faturanın tamamı ocakta iade": { adim: [parcaliFatura("02.09", 200), taksitsiz("03.09", 200), iade("10.01", 0, 200)], bekle: [0, 0, [0, 0, 0, 0, 0, 0, []]] },
};

describe("2.5.7 P3 — iade ve iptalden sonra taksit kartı (devirli = devirsiz)", { timeout: 300_000 }, () => {
  const r = {};
  before(async () => {
    const sonra = async ({ p, O }) => {
      const out = {};
      for (const [ad, o] of Object.entries(O)) {
        out[ad] = [];
        for (const id of o.k) {
          const { totals: t, items } = await p.ok("kart", p.api.get(p.w(`plans/${id}`)));
          out[ad].push([t.total, t.paid, t.returned, t.nettedNote, t.nettedBuy, t.remaining].map(Number).concat([items.map(item => Number(item.remaining))]));
        }
      }
      return out;
    };
    for (const devirli of [false, true]) r[devirli] = await kos({ devirli, hucreler: H, raporlu: false, sonra });
  });
  for (const devirli of [false, true]) {
    for (const [ad, { bekle }] of Object.entries(H)) {
      it(`${ad} — ${devirli ? `${DEVIR_GUNU} günü devredilmiş` : "devredilmemiş"}`, () => {
        const [ocak, subat, ...kartlar] = bekle;
        assert.deepEqual([r[devirli][OCAK][ad].gecikmis, r[devirli][SUBAT][ad].gecikmis].map(n => n / 100), [ocak, subat], "Gecikmiş Borç");
        const okunan = r[devirli].ek[ad];
        if (kartlar.length) assert.deepEqual(okunan.map((k, i) => (kartlar[i]?.length === 7 ? k : k.slice(0, 6))), kartlar);
        assert.equal(okunan.reduce((sum, k) => sum + k[5], 0), Math.max(0, r[devirli][SUBAT][ad].bakiye / 100), "kartların Kalan'ı = bakiye (alacaklı caride 0)");
      });
    }
  }
});
