// 2.5.4 P1 EKİ — S-P1-IKIKEZ = A (kullanıcı 22.12.2026, AYNEN: "önerini uygula" — 900'lük kartta doğrusu 600; kilit kalkınca kart ikinci kez küçülmez).
// Eski davranış (2.5.3): kilitli dönemdeki faturanın iadesi Mevcut Borcu Taksitlendir kartından kilit kalkınca düşer; arada carinin borcunu azaltan İKİNCİ bir olay olursa (Ocak satışının iadesi / iptali, öbür
// kartın iadesi) kart bir kez o anda, bir kez de kilit kalkınca küçülüyordu: 900 → 600 → 300; iki kartta ilk kart 0'a iniyor, müşterinin ödemesi "kartta borç yok" diye reddediliyordu.
// KÂHİN (ders 5): sayılar ELLE (borç − iade − tahsilat); ayrıca aynı adımlar HİÇ KİLİTLENMEMİŞ dosyada — kilit kalkınca kartın Toplam'ı, Kalan'ı ve taksitleri onunla aynı olmalı.
// DÜZEN: fatura 900 (01.12.2026), kart 3 × 300 (01.02 / 01.03 / 01.04.2027), Dönem Kilidi 31.12.2026, 25.01.2027'de faturaya 300 iade, aynı gün ikinci olay.
// DERS 59 — hangi yanlış kod bu testi geçerdi? Kırpmayı kilit varken atlayan: T7; kilit kalkarken ikinci kesimi yutan: T4 ve IK; bekleyen payı yalnız öbür kartlarda sayan: IK (yazılan iadenin payı da gerekir);
//   kilit 30.11'e alınınca kesip 31.12'ye dönünce büyütmeyen: "yeniden" hâli; kesilmiş payı kilit kalktıktan sonra da bekliyor sayan: S.
import assert from "node:assert/strict";
import { before, describe, it } from "node:test";
import { boot } from "./banka-210-ortak.mjs";
import { acik, islemler, saat } from "./fixtures/para-254-ortak.mjs";

process.env.HUKUK_LICENSE_URL ||= "http://127.0.0.1:9";
const G = "2027-01-25";
const ocakSatisi = ["2027-01-20", async (p, o) => { o.ocak = await p.fatura(o.C, "2027-01-20", 1, acik); }];
const iade = [G, (p, o) => p.iade(o.C, o.f[0], G, 1)];
const ocakIadesi = [G, (p, o) => p.iade(o.C, o.ocak, G, 1)];
const ocakIptali = [G, (p, o) => p.iptal(o.ocak.id)];
const tahsilat = [G, (p, o) => p.kayit(o.C, "in", 300, G)];
// kalan: kart başına Kalan (TL) — kilitliyken görünen ve kilit kalktıktan sonraki; bakiye: carinin borcu.
const HUCRELER = {
  T1: { ad: "tek kart, ikinci olay yok", adimlar: [iade], kalan: [600], bakiye: 600 },
  T2: { ad: "Ocak satışı 300 ve onun iadesi", adimlar: [ocakSatisi, iade, ocakIadesi], kalan: [600], bakiye: 600 },
  T3: { ad: "Ocak satışı 300 ve iptali", adimlar: [ocakSatisi, iade, ocakIptali], kalan: [600], bakiye: 600 },
  T4: { ad: "Ocak satışı 300, kart seçilmeden tahsilat 300, Ocak satışının iadesi", adimlar: [ocakSatisi, iade, tahsilat, ocakIadesi], kalan: [300], bakiye: 300 },
  IK: { ad: "iki kart, her birinin faturasına 300 iade", ikiKart: true, adimlar: [iade, [G, (p, o) => p.iade(o.C, o.f[1], G, 1)]], kalan: [600, 600], bakiye: 1200 },
  T7: { ad: "faturaya iade YOK: Ocak satışı, tahsilat 300, satışın iptali — kart bir kez küçülür", adimlar: [ocakSatisi, tahsilat, ocakIptali], kalan: [600], bakiye: 600 },
  // Kilitliyken iadenin 300'ü en eski borca, vadesi 20.01 olan Ocak satışına gider (kartın ilk taksiti 01.02) → kart 900 görünür; kilit kalkınca iade kendi faturasınındır: kart 600, Ocak satışı 300.
  S: {
    ad: "ikinci olay kilit KALKTIKTAN sonra: tahsilat 300 ve Ocak satışının iadesi", adimlar: [ocakSatisi, iade], kilitliKalan: [900], kalan: [600], bakiye: 900,
    sonra: ["2027-02-16", async (p, o) => { await p.kayit(o.C, "in", 300, "2027-02-16"); await p.iade(o.C, o.ocak, "2027-02-16", 1); }], son: { kalan: 300, toplam: 600, bakiye: 300 }, // 2.5.7: S-256-10 = A — kart seçilmeden alınan 300 karttan ayrıca kesilmez (600 / Tahsil Edilen 300 / 300; önceden toplam 300)
  },
  Z: { ad: "kart var, iade yok (kilit gidip gelir)", adimlar: [], kalan: [900], bakiye: 900 },
};
const HALLER = { ilk: "2026-12-31", geri: "2026-11-30", yeniden: "2026-12-31", kalkmis: "" };

async function kos(kilitli) {
  const s = saat("2026-12-01");
  const side = await boot({ now: s.now });
  try {
    const company = (await side.api.post("/api/companies", { name: "P1 Şirketi" })).data.company.id;
    const p = islemler(side.api, company);
    const O = {};
    for (const [no, { ikiKart }] of Object.entries(HUCRELER)) {
      const o = (O[no] = { C: await p.cari(`Cari ${no}`), f: [], kart: [] });
      for (const ilkVade of ikiKart ? ["2027-02-01", "2027-05-01"] : ["2027-02-01"]) {
        o.f.push(await p.fatura(o.C, "2026-12-01", 3, acik));
        o.kart.push(await p.borcKarti(o.C, "2026-12-01", 900, 3, ilkVade));
      }
    }
    s.gun("2027-01-20");
    if (kilitli) await p.kilit(HALLER.ilk);
    for (const gun of ["2027-01-20", G]) {
      s.gun(gun);
      for (const [no, { adimlar }] of Object.entries(HUCRELER)) for (const [adimGunu, f] of adimlar) if (adimGunu === gun) await f(p, O[no]);
    }
    s.gun("2027-02-15");
    const oku = async () => {
      const sonuc = {};
      for (const no in HUCRELER) {
        const { bakiye, gecikmis } = await p.oku(O[no].C);
        const kartlar = [];
        for (const id of O[no].kart) kartlar.push(await p.taksitler(id));
        sonuc[no] = { bakiye, gecikmis, kalan: kartlar.map(kart => kart.kalan), kartlar };
      }
      return sonuc;
    };
    const haller = {};
    for (const [hal, gun] of Object.entries(kilitli ? HALLER : { ilk: "" })) {
      if (kilitli && hal !== "ilk") await p.kilit(gun);
      haller[hal] = await oku();
    }
    await p.mutabakat(kilitli ? "kilit kalktıktan sonra" : "hiç kilitlenmemiş");
    // Kilit kalktıktan sonra kart yaşamaya devam eder: ilk karttan 200 tahsilat kabul edilir.
    await p.karttan(O.IK.C, 200, "2027-02-10", O.IK.kart[0]);
    const [gun, olay] = HUCRELER.S.sonra;
    s.gun(gun);
    await olay(p, O.S);
    const { kalan, toplam } = await p.taksitler(O.S.kart[0]);
    return { ...haller, tahsilat: (await p.taksitler(O.IK.kart[0])).kalan, son: { kalan, toplam, bakiye: (await p.oku(O.S.C)).bakiye } };
  } finally {
    await side.server.close();
  }
}

describe("2.5.4 P1 EKİ — kilit kalkınca kart iade payını ikinci kez kaybetmez", () => {
  let kilitli;
  let kilitsiz;
  before(async () => {
    [kilitli, kilitsiz] = [await kos(true), await kos(false)];
  }, { timeout: 600_000 });
  for (const [no, h] of Object.entries(HUCRELER)) {
    it(`(${no}) ${h.ad}`, () => {
      const elle = [h.kalan.map(tl => tl * 100), h.bakiye * 100];
      const es = kilitsiz.ilk[no];
      assert.deepEqual([es.kalan, es.bakiye], elle, "hiç kilitlenmemiş dosya ↔ elle");
      for (const hal in HALLER) assert.equal(kilitli[hal][no].bakiye, elle[1], `bakiye (${hal})`);
      assert.equal(kilitli.ilk[no].kalan.reduce((a, b) => a + b, 0), (h.kilitliKalan || h.kalan).reduce((a, b) => a + b, 0) * 100, "kilitliyken görünen Kalan ↔ elle");
      assert.deepEqual(kilitli.kalkmis[no], es, "kilit kalkınca = hiç kilitlenmemiş");
      assert.deepEqual(kilitli.geri[no], es, "kilit faturanın gününden önceye alınınca = hiç kilitlenmemiş");
      assert.deepEqual(kilitli.yeniden[no], kilitli.ilk[no], "kilit geri konunca = ilk kilitli hâl");
    });
  }
  it("(S) kilit kalktıktan sonraki tahsilat ve iade kartı hiç kilitlenmemiş dosyadaki gibi küçültür", () => {
    const { kalan, toplam, bakiye } = HUCRELER.S.son;
    assert.deepEqual([kilitli.son, kilitsiz.son], Array(2).fill({ kalan: kalan * 100, toplam: toplam * 100, bakiye: bakiye * 100 }));
  });
  it("(IK) kilit kalkınca ilk karttan 200 tahsilat kabul edilir: 600 → 400", () => {
    assert.deepEqual([kilitli.tahsilat, kilitsiz.tahsilat], [40000, 40000]);
  });
});
