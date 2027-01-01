// 2.5.8 (S-258-7 = A) — taksit indirimi yılı aşınca: eski yılın indirimi ikinci devirden, Devri Yenile'den ve Devri Geri Al'dan sonra aynı taksitlerden düşer, kendi adıyla görünür; yeni indirim üstüne
// yazılır. Devredilmemiş = devredilmiş; beklenen sayılar ELLE. DERS 59: "indirimi yalnız bu yılın dosyasında ara" adıyla ve tahsilat sınırında, "payı devirde eski taksite yığ" taksit satırlarında düşer.
import assert from "node:assert/strict";
import { before, describe, it } from "node:test";
import { geriAl } from "./fixtures/devir-d4c1-ortak.mjs";
import { bitir, yenileBaslat } from "./fixtures/d4c2-yenile-ortak.mjs";
import { DEVIR_GUNU, OCAK, borcKarti, borcYaz, devret, elle, gorunum, kart, karttan, kos, taksitliFatura } from "./fixtures/ikiz-255-ortak.mjs";

const indirim = (gun, tutar, spread = "equal") => elle(gun, (p, o) => p.ok("indirim", p.api.post(p.w(`plans/${o.k[0]}/discount`), { amount: String(tutar), spread })));
// 12.000, 6 × 2.000 (05.12.2026 … 05.05.2027); 1. taksit ödenmiş, 1.200 eşit → 5 × 1.760.
const SON = [karttan("05.12", 0, 2000), indirim("10.12", 1200)];
const H = {
  "Mevcut Borç": [borcYaz("01.11", 12000), borcKarti("05.11", "05.11", 12000, 6, "05.12"), ...SON],
  "Yeni Borç": [kart("05.11", 6, 2000, "05.12"), ...SON],
  Fatura: [taksitliFatura("05.11", 12000, 6, "05.12"), ...SON],
};
const sayi = r => [r.gecikmis, r.geciken, r.bakiye, ...r.kartlar.map(k => `${k.toplam}/${k.kalan}/${k.satirlar.join(" ")}/${k.kendi.join(" ")}`)];
const kalanlar = kart1 => kart1.satirlar.map(x => Number(x.split("→")[1]) / 100);
const kartOku = async (p, o) => { const k = await p.ok("kart", p.api.get(p.w(`plans/${o.k[0]}`))); return [k.totals.paid, k.totals.discount, k.totals.remaining, k.collectLeft, k.ownNext?.remaining]; };

describe("2.5.8 — indirimli kart iki yıl devrinden geçer (devirli = devirsiz)", { timeout: 900_000 }, () => {
  const r = {};
  before(async () => {
    const hucreler = Object.fromEntries(Object.entries(H).map(([ad, adim]) => [ad, { adim }]));
    for (const devirli of [false, true]) r[devirli] = await kos({
      devirli, hucreler, okumalar: [OCAK], raporlu: false,
      sonra: async ({ p, O, side, company, s }) => {
        const ek = { ilk: {}, son: {} };
        for (const [ad, o] of Object.entries(O)) ek.ilk[ad] = await kartOku(p, o);
        // Yeni yılda: 2. taksit ödenir, son taksitten 500 indirim daha.
        s.gun("2027-02-10");
        for (const o of Object.values(O)) {
          await p.karttan(o.C, 1760, "2027-02-10", o.k[0]);
          await p.ok("indirim", p.api.post(p.w(`plans/${o.k[0]}/discount`), { amount: "500", spread: "last" }));
        }
        ek.subat = await gorunum(p, O, { raporlu: false });
        await p.mutabakat("şubat");
        s.gun("2028-01-05");
        if (devirli) await devret(side.api, company, "2027-12-31");
        else await p.kilit("2027-12-31");
        ek.ikinci = await gorunum(p, O, { raporlu: false });
        for (const [ad, o] of Object.entries(O)) ek.son[ad] = await kartOku(p, o);
        for (const o of Object.values(O)) await p.karttan(o.C, 6540, "2028-01-05", o.k[0]);
        ek.bitti = await gorunum(p, O, { raporlu: false });
        await p.mutabakat("ikinci yıl");
        return ek;
      },
    });
  });
  for (const devirli of [false, true]) for (const ad of Object.keys(H)) it(`${ad} — ${devirli ? `${DEVIR_GUNU} ve ikinci yıl devredilmiş` : "devredilmemiş"}`, () => {
    const { ek, [OCAK]: ocak } = r[devirli];
    assert.deepEqual(kalanlar(ocak[ad].kartlar[0]), [0, 1760, 1760, 1760, 1760, 1760], "ilk devirden sonra");
    assert.deepEqual(ek.ilk[ad], [2000, 1200, 8800, 8800, 1760], "Tahsil Edilen, İndirim, Kalan, tahsilat sınırı ve önerisi");
    assert.deepEqual([kalanlar(ek.subat[ad].kartlar[0]), ek.subat[ad].gecikmis / 100], [[0, 0, 1760, 1760, 1760, 1260], 1760], "yeni yılda tahsilat ve ikinci indirim");
    assert.deepEqual([kalanlar(ek.ikinci[ad].kartlar[0]), ek.ikinci[ad].gecikmis / 100, ek.ikinci[ad].bakiye / 100], [[0, 0, 1760, 1760, 1760, 1260], 6540, 6540], "ikinci yıldan sonra");
    assert.deepEqual(ek.son[ad], [3760, 1700, 6540, 6540, 1760], "ikinci yıldan sonra kartın kutuları");
    assert.deepEqual([ek.bitti[ad].kartlar[0].kalan, ek.bitti[ad].bakiye], [0, 0], "kalan ödenince kart ve borç biter");
  });
  it("her okumada devredilmiş = devredilmemiş", () => {
    for (const ad of Object.keys(H)) for (const [a, b] of [[r.true[OCAK], r.false[OCAK]], ...["subat", "ikinci", "bitti"].map(x => [r.true.ek[x], r.false.ek[x]])]) assert.deepEqual(sayi(a[ad]), sayi(b[ad]), ad);
  });
});

describe("2.5.8 — indirimli kart: Devri Yenile ve Devri Geri Al", { timeout: 600_000 }, () => {
  it("ikisinden sonra da taksitler, Kalan ve İndirim aynı", async () => {
    const hucreler = Object.fromEntries(Object.entries(H).map(([ad, adim]) => [ad, { adim }]));
    const sonuc = await kos({
      devirli: true, hucreler, okumalar: [OCAK], raporlu: false,
      sonra: async ({ p, O, side, company }) => {
        const kutular = async () => Object.fromEntries(await Promise.all(Object.entries(O).map(async ([ad, o]) => [ad, await kartOku(p, o)])));
        const is = await bitir(side.api, await yenileBaslat(side.api, company));
        const yenilenmis = await gorunum(p, O, { raporlu: false });
        const kutu1 = await kutular();
        await p.mutabakat("Devri Yenile");
        const { job: geriIs } = await geriAl(side.api, { company, code: side.server.app.companies.get(company).code });
        return { is, yenilenmis, kutu1, geriIs, eski: await gorunum(p, O, { raporlu: false }), kutu2: await kutular() };
      },
    });
    const { is, yenilenmis, kutu1, geriIs, eski, kutu2 } = sonuc.ek;
    assert.deepEqual([is.state, geriIs.state], ["done", "done"], JSON.stringify([is.nedenler || is.error || "", geriIs.nedenler || geriIs.error || ""]));
    for (const ad of Object.keys(H)) {
      assert.deepEqual(sayi(yenilenmis[ad]), sayi(sonuc[OCAK][ad]), `Devri Yenile ${ad}`);
      assert.deepEqual(kalanlar(eski[ad].kartlar[0]), [0, 1760, 1760, 1760, 1760, 1760], `Devri Geri Al ${ad}`);
      for (const kutu of [kutu1, kutu2]) assert.deepEqual(kutu[ad], [2000, 1200, 8800, 8800, 1760], ad);
    }
  });
});
