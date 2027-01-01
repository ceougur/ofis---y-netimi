// 2.5.8 (S-258-76 = A) — yıl kapandıktan (Dönem Kilidi ya da yıl sonu devri) sonra yazılan iade de, kapanmamış yıldaki gibi, kendi işinin taksit kartından düşer: önce o kartın vadesi önce gelen açık taksitinden;
// kartın ödenmiş kısmına gelirse o para öbür işin vadesi önce gelen taksitine geçer. Kartın Tutar'ı kilitliyken küçülmez (S-KLDK-2 = A), kilit kalkınca küçülür (KS42-4 = A). Beklenen sayılar ELLE.
// DERS 59: iadeyi en eski borca yazan kod "ikinci işten" hücrelerinde (20 Şubat Gecikmiş 0 ya da 100), serbest kalan parayı kartında bırakan kod "ikinci karttan 300" hücrelerinde, kilit kalkınca eski paya göre kesen
// kod "kilit kalkınca" hücrelerinde düşer.
import assert from "node:assert/strict";
import { before, describe, it } from "node:test";
import { MAYIS, OCAK, SUBAT, elle, g, iade, karttan, kos, parcaliFatura, tahsilat } from "./fixtures/ikiz-255-ortak.mjs";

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
      return { tutar: Number(t.total), alinan: Number(t.paid), iade: Number(t.returned || 0), kalan: Number(t.remaining), taksitler: items.map(item => [item.dueDate, Number(item.amount), Number(item.remaining)]) };
    }))])));
    for (const [kip, { devirli, kilit, hucreler }] of Object.entries(KIPLER)) r[kip] = await kos({ devirli, kilit, hucreler, okumalar: OKUMALAR, raporlu: false, sonra });
  });
  const oku = (kip, ad) => ({ gecikmis: OKUMALAR.map(gun => r[kip][gun][ad].gecikmis / 100), bakiye: r[kip][MAYIS][ad].bakiye / 100, kartlar: r[kip].ek[ad] });
  // Silinen taksit satırı (0 kalan) listede olmayabilir: yalnız kalanı olan taksitler karşılaştırılır.
  const acik = kartlar => kartlar.map(k => k.taksitler.map(([, , kalan]) => kalan).filter(Boolean));
  for (const [ad, { bekle: [gecikmis, ...kalanlar] }] of Object.entries(TUM)) {
    const toplam = kalanlar.flat().reduce((sum, tutar) => sum + tutar, 0);
    const disarida = ad.startsWith("eski fatura açık") ? 100 : 0;
    for (const kip of Object.keys(KIPLER)) it(`${ad} — ${kip}`, () => {
      const o = oku(kip, ad);
      assert.deepEqual({ gecikmis: o.gecikmis, bakiye: o.bakiye, acik: acik(o.kartlar), kalan: o.kartlar.map(k => k.kalan) }, { gecikmis, bakiye: toplam + disarida, acik: kalanlar.map(k => k.filter(Boolean)), kalan: kalanlar.map(k => k.reduce((sum, tutar) => sum + tutar, 0)) });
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
