// 2.5.8 (S-258-118 = A) — taksit kartında yapılan indirim fatura durumunda da kendi taksitlerinden düşer: müşteri kalanını ödeyince sonraki faturası "Ödendi" olur, 200 TL açık kalmaz.
// İKİZ (prensip §2c): aynı müşteriye baştan 200 TL eksik satılmış, indirim hiç yapılmamış; sonraki faturaların kalanı, bakiye ve Gecikmiş Borç kuruşu kuruşuna aynı. Beklenen sayılar ELLE.
// DERS 59: indirimi fatura durumunda en eski borca yazan kod "Yeni Borç" hücresinde, ödeme sayan kod faturanın Ödenen'inde, kartın bütününden düşen kod "Kart Sürerken"de düşer.
import assert from "node:assert/strict";
import { before, describe, it } from "node:test";
import { OCAK, borcKarti, elle, karttan, kart, kos, parcaliFatura, tahsilat, taksitliFatura } from "./fixtures/ikiz-255-ortak.mjs";

const indirim = (gun, tutar) => elle(gun, async (p, o) => { o.indirim = (await p.ok("indirim", p.api.post(p.w(`plans/${o.k[0]}/discount`), { amount: String(tutar), spread: "equal" }))).entryId; });
const indirimSil = gun => elle(gun, (p, o) => p.ok("indirim sil", p.api.del(p.w(`accounts/${o.C}/entries/${o.indirim}?cashForce=1`))));
/** Kartı olmayan faturaların kalanı (sırayla), bakiye, Gecikmiş; bu yılın dosyasındaysa taksitli faturanın Ödenen / Kalan / indirimi. */
const oku = (gun, ad) => elle(gun, async (p, o) => {
  const { satirlar } = await p.acikFaturalar(o.C);
  const { totals } = await p.ok("cari", p.api.get(p.w(`accounts/${o.C}`)));
  const ilk = o.f[0] && (await p.api.get(p.w(`invoices/${o.f[0].id}`)));
  const kartli = ilk?.status === 200 && ilk.data.planId ? { odenen: ilk.data.paid, kalan: ilk.data.open, indirim: ilk.data.noted || 0, durum: ilk.data.payStateLabel } : null;
  (o.okuma ||= {})[ad] = { faturalar: o.f.slice(kartli || o.ilkKartli ? 1 : 0).map(f => (satirlar.find(s => s.no === f.no)?.kalan ?? 0) / 100), bakiye: totals.balance, gecikmis: totals.overdueDebt, kartli };
  if (kartli) o.ilkKartli = true;
});
// Üç kart türü: 1.200 (ikizde 1.000), 4 taksit, ilki 10.10.
const TUR = {
  "Taksitli Fatura": tutar => [taksitliFatura("01.10", tutar, 4, "10.10")],
  "Mevcut Borç Kartı": tutar => [parcaliFatura("01.10", tutar), borcKarti("01.10", "01.10", tutar, 4, "10.10")],
  "Yeni Borç Kartı": tutar => [kart("01.10", 4, tutar / 4, "10.10")],
};
// [indirimden önceki adımlar, indirim, sonraki adımlar, 20.12 ve 20.01'de sonraki faturanın kalanı, bakiye, gecikmiş]
const IS = {
  "Ay Ay Ödendi": [[], [indirim("05.10", 200)], [tahsilat("10.10", 250), tahsilat("10.11", 250), tahsilat("10.12", 500), parcaliFatura("15.12", 5000), tahsilat("16.12", 5000)], [0, 0, 0], [0, 0, 0]],
  "Yeni Yılda Satış": [[], [indirim("05.10", 200)], [tahsilat("10.12", 1000), parcaliFatura("12.01", 5000), tahsilat("13.01", 5000)], null, [0, 0, 0]],
  "500 Fazla Ödendi": [[], [indirim("05.10", 200)], [tahsilat("10.12", 1500), parcaliFatura("12.01", 5000)], null, [4500, 4500, 4500]],
  "Karttan Ödendi": [[], [indirim("05.10", 200)], [karttan("10.12", 0, 1000), parcaliFatura("15.12", 5000), tahsilat("16.12", 5000)], [0, 0, 0], [0, 0, 0]],
  "Kart Sürerken": [[], [indirim("05.10", 200)], [tahsilat("10.10", 250), parcaliFatura("15.10", 5000), tahsilat("16.10", 5000)], [0, 750, 500], [0, 750, 750]],
  "İndirim Sonda": [[tahsilat("10.12", 1000)], [indirim("11.12", 200)], [parcaliFatura("15.12", 5000), tahsilat("16.12", 5000)], [0, 0, 0], [0, 0, 0]],
  "İki İndirim": [[], [indirim("05.10", 120), indirim("06.10", 80)], [tahsilat("10.12", 1000), parcaliFatura("15.12", 5000), tahsilat("16.12", 5000)], [0, 0, 0], [0, 0, 0]],
};
const OKU = [oku("20.12", "aralık"), oku("20.01", "ocak")];

describe("2.5.8 — taksit indirimi sonraki faturayı açıkta bırakmaz (S-258-118 = A)", { timeout: 900_000 }, () => {
  const r = {};
  before(async () => {
    for (const devirli of [null, false, true]) {
      const hucreler = {};
      for (const [tur, kur] of Object.entries(TUR)) for (const [is, [once, ind, sonra]] of Object.entries(IS)) {
        hucreler[`${tur} · ${is}`] = { adim: [...kur(1200), ...once, ...ind, ...sonra, ...OKU] };
        hucreler[`${tur} · ${is} · ikiz`] = { adim: [...kur(1000), ...once, ...sonra, ...OKU] };
      }
      // Yanlış indirim silinince müşteri hiç indirim görmemiş gibi olur.
      hucreler["Silinen İndirim"] = { adim: [...TUR["Taksitli Fatura"](1200), indirim("05.10", 200), tahsilat("10.12", 1000), indirimSil("11.12"), parcaliFatura("15.12", 5000), tahsilat("16.12", 5000), ...OKU] };
      hucreler["Silinen İndirim · ikiz"] = { adim: [...TUR["Taksitli Fatura"](1200), tahsilat("10.12", 1000), parcaliFatura("15.12", 5000), tahsilat("16.12", 5000), ...OKU] };
      const o = {};
      await kos({ devirli: Boolean(devirli), kilit: devirli !== null, hucreler, okumalar: [OCAK], raporlu: false, sonra: async ({ p, O }) => { Object.assign(o, O); await p.mutabakat("sonunda"); } });
      r[devirli] = o;
    }
  });
  const sayi = ({ faturalar, bakiye, gecikmis }) => [faturalar.at(-1) ?? 0, bakiye, gecikmis];
  const YIL = { null: "açık yıl", false: "kilitli yıl", true: "devredilmiş yıl" };
  for (const devirli of [null, false, true]) {
    for (const tur of Object.keys(TUR)) for (const [is, [, , , aralik, ocak]] of Object.entries(IS)) it(`${tur} · ${is} — ${YIL[devirli]}`, () => {
      const [a, b] = [r[devirli][`${tur} · ${is}`].okuma, r[devirli][`${tur} · ${is} · ikiz`].okuma];
      if (aralik) assert.deepEqual(sayi(a.aralık), aralik, "20 Aralık: sonraki faturanın kalanı, bakiye, Gecikmiş");
      assert.deepEqual(sayi(a.ocak), ocak, "20 Ocak: sonraki faturanın kalanı, bakiye, Gecikmiş");
      for (const ay of ["aralık", "ocak"]) assert.deepEqual([a[ay].faturalar.slice(-1), a[ay].bakiye, a[ay].gecikmis], [b[ay].faturalar.slice(-1), b[ay].bakiye, b[ay].gecikmis], `${ay}: ikizle aynı`);
    });
    it(`silinen indirim hiç yapılmamış gibidir — ${YIL[devirli]}`, () => assert.deepEqual(r[devirli]["Silinen İndirim"].okuma, r[devirli]["Silinen İndirim · ikiz"].okuma));
  }
  it("indirim ödeme sayılmaz: taksitli faturada Ödenen müşteriden alınandır, indirim ayrı yazar (S-258-14 = A)", () => {
    const { aralık: bitti } = r.null["Taksitli Fatura · Ay Ay Ödendi"].okuma;
    assert.deepEqual(bitti.kartli, { odenen: 1000, kalan: 0, indirim: 200, durum: "Ödendi" });
    const { aralık: suren } = r.null["Taksitli Fatura · Kart Sürerken"].okuma;
    assert.deepEqual(suren.kartli, { odenen: 250, kalan: 750, indirim: 200, durum: "Vadesi Geçti" });
  });
});
