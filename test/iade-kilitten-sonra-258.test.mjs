// 2.5.8 (S-258-76 = A) — yıl kapandıktan (Dönem Kilidi ya da yıl sonu devri) sonra yazılan iade de, kapanmamış yıldaki gibi, kendi işinin taksit kartından düşer: önce o kartın vadesi önce gelen açık taksitinden;
// kartın ödenmiş kısmına gelirse o para öbür işin vadesi önce gelen taksitine geçer. Kartın Tutar'ı kilitliyken küçülmez (S-KLDK-2 = A), kilit kalkınca küçülür (KS42-4 = A). Beklenen sayılar ELLE.
// DERS 59: iadeyi en eski borca yazan kod "ikinci işten" hücrelerinde (20 Şubat Gecikmiş 0 ya da 100), serbest kalan parayı kartında bırakan kod "ikinci karttan 300" hücrelerinde, kilit kalkınca eski paya göre kesen
// kod "kilit kalkınca" hücrelerinde düşer. Kartın bir kısmı bölünmemişse ön ödemeyi iade serbestken ölçen kod parayı taksitlere kaydırır (20 Kasım taksitinde Ödenen 50, İade 0); faturayı kapatan parayı kartın ön
// ödemesinden ayırmayan kod (2.5.7 dahil) aynı 40'ı iki kez sayar (Ödenen 120 yerine 160); kilit kalkınca kesimin bölünmemiş payını son taksitten düşen kod "190'ı bölünmemiş", iadeyi
// hem karttan kesip hem karta yazan kod "iki işin parası önceden alınmış",
// kilit kalkınca ödenmiş kartı da kesen kod "müşteri alacaklı" hücresinde düşer.
// S-258-125 = A: iki faturası bir kartta olan işte de öyle; iade karttan en çok kendi faturasının karttaki payı kadar düşer. Kartı atlayan kod (2.5.7 dahil) "ikincisinden 200"ün 20 Ocak'ında (100), paya
// bakmayan kod "birincisi 200 ödenmiş"te (kartın kalanı 250; serbest kalan 100 öbür işe geçmez), bölünmemiş kısmı da karttan düşen kod "birincisi (400) bölünmemiş"te (20 Ocak 150) düşer.
import assert from "node:assert/strict";
import { before, describe, it } from "node:test";
import { MAYIS, OCAK, SUBAT, borcYaz, elle, g, iade, karttan, kos, parcaliFatura, tahsilat } from "./fixtures/ikiz-255-ortak.mjs";

const OKUMALAR = [OCAK, "2027-02-07", SUBAT, MAYIS];
const kart = (gun, toplam, taksitler) => elle(gun, async (p, o) => {
  const { id } = await p.ok("kart", p.api.post(p.w("plans"), { name: "Elle", registeredOn: g(gun), total: String(toplam), accountId: o.C, mode: "manual", coversBalance: true }));
  o.k.push(id);
  for (const [vade, tutar] of taksitler) await p.ok("taksit", p.api.post(p.w(`plans/${id}/items`), { dueDate: g(vade), amount: String(tutar) }));
});
const iadeDuzelt = (gun, tutar) => elle(gun, (p, o) => p.ok("iade düzenle", p.api.post(p.w(`invoices/${o.i[0]}/edit`), { kind: "sale_return", accountId: o.C, originalId: o.f[1].id, issueDate: g("10.01"), lines: [{ originLineId: o.f[1].line, name: "Hizmet", qty: String(tutar / o.f[1].fiyat), unit: "Adet", price: String(o.f[1].fiyat), discountRate: "0", vatRate: "0" }], payment: { cash: [], rest: "open" }, force: true, cashForce: true, stockForce: true })));

// Birinci iş 600 (10 Şubat 300, 10 Nisan 300), ikinci iş 500 (5 Şubat 300, 7 Mart 200).
const birinci = [parcaliFatura("01.09", 600, "01.10"), kart("02.09", 600, [["10.02", 300], ["10.04", 300]])];
const ikinci = [parcaliFatura("10.09", 500, "02.10"), kart("11.09", 500, [["05.02", 300], ["07.03", 200]])];
const ikiKart = [parcaliFatura("10.09", 500, "02.10"), kart("11.09", 300, [["05.02", 300]]), kart("12.09", 200, [["07.03", 200]])];

// Beklenen: [Gecikmiş Borç (20.01, 07.02, 20.02, 12.05), ...kartın taksitlerinden kalan].
const H = {
  "100 alınmış, ikinci işten 400 iade": { adim: [...birinci, tahsilat("05.09", 100), ...ikinci, iade("10.01", 1, 400)], bekle: [[0, 0, 200, 600], [200, 300], [0, 100]] },
  "ikinci karttan 300 alınmış, 400 iade": { adim: [...birinci, ...ikinci, karttan("15.09", 1, 300), iade("10.01", 1, 400)], bekle: [[0, 0, 100, 400], [100, 300], [0, 0]] },
  "ikinci karttan 300 alınmış, malın tamamı iade": { adim: [...birinci, ...ikinci, karttan("15.09", 1, 300), iade("10.01", 1, 500)], bekle: [[0, 0, 0, 300], [0, 300], [0, 0]] },
  "ikinci işten 200 iade": { adim: [...birinci, ...ikinci, iade("10.01", 1, 200)], bekle: [[0, 100, 400, 900], [300, 300], [100, 200]] },
  "birinci işten 200 iade": { adim: [...birinci, ...ikinci, iade("10.01", 0, 200)], bekle: [[0, 300, 400, 900], [100, 300], [300, 200]] },
  "ikinci işten 200, sonra 200 daha iade": { adim: [...birinci, tahsilat("05.09", 100), ...ikinci, iade("10.01", 1, 200), iade("12.01", 1, 200)], bekle: [[0, 0, 200, 600], [200, 300], [0, 100]] },
  "ikinci iş iki karta bölünmüş, 400 iade": { adim: [...birinci, tahsilat("05.09", 100), ...ikiKart, iade("10.01", 1, 400)], bekle: [[0, 0, 200, 600], [200, 300], [0], [100]] },
  "tek iş, 200 iade": { adim: [...birinci, iade("10.01", 0, 200)], bekle: [[0, 0, 100, 400], [100, 300]] },
  "eski fatura açık (100), taksitli yeni işten 200 iade": { adim: [parcaliFatura("01.09", 100, "02.10"), parcaliFatura("10.09", 600, "01.11"), kart("11.09", 600, [["10.02", 300], ["10.04", 300]]), iade("10.01", 1, 200)], bekle: [[100, 100, 200, 500], [100, 300]] },
};
// İki fatura (250 ve 350) bir kartta, 25 Ocak; öbür iş 600 (15 Aralık 300, 6 Şubat 300).
const [ikiFatura, obur] = [[parcaliFatura("01.09", 250, "05.12"), parcaliFatura("03.09", 350, "25.01")], [parcaliFatura("05.09", 600, "15.12"), kart("09.09", 600, [["15.12", 300], ["06.02", 300]])]];
const tekKart = tutar => kart("04.09", tutar, [["25.01", tutar]]);
Object.assign(H, {
  "iki faturası bir kartta, ikincisinden 200 iade": { adim: [...ikiFatura, tekKart(600), ...obur, iade("10.01", 1, 200)], bekle: [[300, 1000, 1000, 1000], [400], [300, 300]] },
  "iki faturası bir kartta, birincisinden 100, ikincisinden 200 iade": { adim: [...ikiFatura, tekKart(600), ...obur, iade("10.01", 0, 100), iade("12.01", 1, 200)], bekle: [[300, 900, 900, 900], [300], [300, 300]] },
  // S-258-134 = A: birinci iade yıl açıkken kartı 500'e indirdi; ikinci faturanın kartta 350'lik payı durur, 300'ün tamamı bu karttan düşer (iptal hücresi yalnız yeni yılın iadesini geri alır).
  "iki faturası bir kartta, yıl içinde birincisinden 100, sonra ikincisinden 300 iade": { adim: [...ikiFatura, tekKart(600), ...obur, iade("01.10", 0, 100), elle("02.10", (p, o) => { o.i = []; }), iade("10.01", 1, 300)], bekle: [[300, 800, 800, 800], [200], [300, 300]] },
  "iki faturası bir kartta, birincisi önceden 200 ödenmiş, ondan 150 iade": { adim: [parcaliFatura("01.09", 250, "05.12"), parcaliFatura("02.09", 350, "25.01"), parcaliFatura("03.09", 600, "15.12"), kart("04.09", 600, [["15.12", 300], ["06.02", 300]]), tahsilat("05.09", 200), kart("06.09", 400, [["25.01", 400]]), iade("10.01", 0, 150)], bekle: [[200, 850, 850, 850], [200, 300], [350]] },
  "iki borcu bir kartta, birincisi (400) bölünmemiş ve ödenmiş, ondan 200 iade": { adim: [parcaliFatura("01.09", 350, "20.09"), kart("02.09", 350, [["15.12", 350]]), parcaliFatura("04.09", 400, "05.11"), borcYaz("06.09", 600), kart("06.09", 1000, [["25.01", 300], ["15.02", 300]]), tahsilat("10.09", 600), iade("10.01", 1, 200)], bekle: [[0, 250, 550, 550], [0], [250, 300]] },
});
// Öbür işin kartı 460'ı kendi ödemesiyle kapatır; cariden önceden alınmış 120 bu işe kalır. Kilitliyken beklenen satırlar: [Tutar, Ödenen, İade, Kalan].
const [ilkIs, sonIs] = [[parcaliFatura("04.09", 460, "17.10"), kart("05.09", 460, [["17.02", 460]]), tahsilat("09.09", 120)], parcaliFatura("17.09", 370, "25.10")];
const KARTTA_50_ACIK = [["04.10", 60], ["20.11", 120], ["10.12", 140]]; // 370'in 50'si bölünmemiş: faturanın vadesiyle (25 Ekim) sıraya girer
Object.assign(H, {
  "kartın ön ödemesi 120, 40 iade": { adim: [...ilkIs, sonIs, kart("18.09", 370, [["04.10", 60], ["20.11", 120], ["10.12", 190]]), karttan("19.09", 0, 460), iade("10.01", 1, 40)], bekle: [[210, 210, 210, 210], [0], [0, 20, 190]], odenen: [460, 120], satir: [[[460, 460, 0, 0]], [[60, 60, 0, 0], [120, 60, 40, 20], [190, 0, 0, 190]]] },
  "kartın ön ödemesi 120, 50'si bölünmemiş, 40 iade": { adim: [...ilkIs, sonIs, kart("18.09", 370, KARTTA_50_ACIK), karttan("19.09", 0, 460), iade("10.01", 1, 40)], bekle: [[210, 210, 210, 210], [0], [0, 70, 140]], odenen: [460, 120], satir: [[[460, 460, 0, 0]], [[60, 60, 0, 0], [120, 10, 40, 70], [140, 0, 0, 140]]] },
  "190'ı bölünmemiş, 60 alınmış, 410 iade": { adim: [parcaliFatura("01.09", 820, "10.09"), kart("02.09", 820, [["16.09", 280], ["30.10", 350]]), tahsilat("03.09", 60), iade("10.01", 0, 410)], bekle: [[350, 350, 350, 350], [0, 350]], odenen: [60], satir: [[[280, 0, 280, 0], [350, 0, 0, 350]]] },
  "iki işin parası önceden alınmış, ikinci işten 70 iade": { adim: [parcaliFatura("03.09", 790, "18.09"), kart("04.09", 790, [["22.10", 330], ["06.11", 460]]), tahsilat("09.09", 740), parcaliFatura("11.09", 610, "22.09"), kart("12.09", 610, [["12.01", 280], ["01.02", 330]]), karttan("17.09", 0, 290), iade("10.01", 1, 70)], bekle: [[0, 300, 300, 300], [0, 0], [0, 300]], odenen: [790, 240], satir: [[[330, 330, 0, 0], [460, 460, 0, 0]], [[280, 240, 40, 0], [330, 0, 30, 300]]] },
  "birinci işten 500 iadeyle müşteri alacaklı, ikinci işten 100 iade": { adim: [...birinci, tahsilat("05.09", 200), ...ikinci, tahsilat("15.09", 600), iade("10.01", 0, 500), iade("12.01", 1, 100)], bekle: [[0, 0, 0, 0], [0, 0], [0, 0]], alacakli: 300 },
  "karttan 120 alınmış, 50'si bölünmemiş, 40 iade": { adim: [sonIs, kart("18.09", 370, KARTTA_50_ACIK), karttan("19.09", 0, 120), iade("10.01", 0, 40)], bekle: [[210, 210, 210, 210], [0, 70, 140]], odenen: [120], satir: [[[60, 60, 0, 0], [120, 10, 40, 70], [140, 0, 0, 140]]] },
});
const DUZELTILEN = { "ikinci işten 100 iade, 400'e düzeltilir": { adim: [...birinci, tahsilat("05.09", 100), ...ikinci, iade("10.01", 1, 100), iadeDuzelt("12.01", 400)], bekle: H["100 alınmış, ikinci işten 400 iade"].bekle } };
const TUM = { ...H, ...DUZELTILEN };

const iadesiz = Object.fromEntries(Object.entries(H).map(([ad, { adim }]) => [`${ad} · iadesiz`, { adim: adim.filter(([gun]) => gun < "2027-01-05") }]));
const iptalli = Object.fromEntries(Object.entries(H).map(([ad, { adim }]) => [`${ad} · iptal`, { adim: [...adim, elle("22.01", async (p, o) => { for (const id of [...o.i].reverse()) await p.iptal(id); })] }]));
const kilitAdimi = (...gunler) => ({ "· kilit": { adim: gunler.map(([gun, kadar]) => elle(gun, p => p.kilit(kadar))) } });
const KIPLER = {
  "yıl kapanmamış": { devirli: false, kilit: false, hucreler: TUM },
  "yıl kilitli": { devirli: false, kilit: true, hucreler: { ...TUM, ...iadesiz, ...iptalli } },
  "yıl devredilmiş": { devirli: true, kilit: true, hucreler: { ...TUM, ...iadesiz, ...iptalli } },
  "kilit kalkar": { devirli: false, kilit: true, hucreler: { ...TUM, ...iptalli, ...kilitAdimi(["21.01", ""]) } },
  "kilit kalkar, yeniden konur": { devirli: false, kilit: true, hucreler: { ...TUM, ...iptalli, ...kilitAdimi(["21.01", ""], ["21.01", "2026-12-31"]) } },
};

describe("2.5.8 — yıl kapandıktan sonra gelen iade kendi işinin kartından düşer", { timeout: 600_000 }, () => {
  const r = {};
  before(async () => {
    const sonra = async ({ p, O }) => Object.fromEntries(await Promise.all(Object.entries(O).map(async ([ad, o]) => [ad, await Promise.all(o.k.map(async id => {
      const { totals: t, items } = await p.ok("kart", p.api.get(p.w(`plans/${id}`)));
      return { tutar: Number(t.total), alinan: Number(t.paid), iade: Number(t.returned || 0), kalan: Number(t.remaining), taksitler: items.map(item => [item.dueDate, Number(item.amount), Number(item.remaining)]), satir: items.map(item => [item.amount, item.paid, item.returned || 0, item.remaining].map(Number)) };
    }))])));
    for (const [kip, { devirli, kilit, hucreler }] of Object.entries(KIPLER)) r[kip] = await kos({ devirli, kilit, hucreler, okumalar: OKUMALAR, raporlu: false, sonra });
  });
  const oku = (kip, ad) => ({ gecikmis: OKUMALAR.map(gun => r[kip][gun][ad].gecikmis / 100), bakiye: r[kip][MAYIS][ad].bakiye / 100, kartlar: r[kip].ek[ad] });
  // Silinen taksit satırı (0 kalan) listede olmayabilir: yalnız kalanı olan taksitler karşılaştırılır.
  const acik = kartlar => kartlar.map(k => k.taksitler.map(([, , kalan]) => kalan).filter(Boolean));
  for (const [ad, { bekle: [gecikmis, ...kalanlar], alacakli = 0, odenen, satir }] of Object.entries(TUM)) {
    const toplam = kalanlar.flat().reduce((sum, tutar) => sum + tutar, 0);
    const disarida = ad.startsWith("eski fatura açık") ? 100 : 0;
    for (const kip of Object.keys(KIPLER)) it(`${ad} — ${kip}`, () => {
      const o = oku(kip, ad);
      assert.deepEqual({ gecikmis: o.gecikmis, bakiye: o.bakiye, acik: acik(o.kartlar), kalan: o.kartlar.map(k => k.kalan) }, { gecikmis, bakiye: toplam + disarida - alacakli, acik: kalanlar.map(k => k.filter(Boolean)), kalan: kalanlar.map(k => k.reduce((sum, tutar) => sum + tutar, 0)) });
      if (odenen) assert.deepEqual(o.kartlar.map(k => k.alinan), odenen, "kartların Ödenen'i");
      if (satir && ["yıl kilitli", "yıl devredilmiş"].includes(kip)) assert.deepEqual(o.kartlar.map(k => k.satir), satir, "taksit satırları");
    });
    it(`${ad} — kilit kalkınca kart hiç kilitlenmemiş gibi küçülür, yeniden konunca eski hâline döner`, () => {
      assert.deepEqual(r["kilit kalkar"].ek[ad], r["yıl kapanmamış"].ek[ad]);
      assert.deepEqual(r["kilit kalkar, yeniden konur"].ek[ad], r["yıl kilitli"].ek[ad]);
    });
  }
  for (const ad of Object.keys(H)) it(`${ad} — iade iptal edilince kartlar hiç iade yazılmamış gibi`, () => {
    for (const kip of ["yıl kilitli", "yıl devredilmiş", "kilit kalkar", "kilit kalkar, yeniden konur"]) {
      const temiz = kip === "yıl devredilmiş" ? kip : "yıl kilitli";
      assert.deepEqual(r[kip].ek[`${ad} · iptal`], r[temiz].ek[`${ad} · iadesiz`], kip);
      assert.deepEqual([SUBAT, MAYIS].map(gun => [r[kip][gun][`${ad} · iptal`].gecikmis, r[kip][gun][`${ad} · iptal`].bakiye]), [SUBAT, MAYIS].map(gun => [r[temiz][gun][`${ad} · iadesiz`].gecikmis, r[temiz][gun][`${ad} · iadesiz`].bakiye]), kip);
    }
  });
});
