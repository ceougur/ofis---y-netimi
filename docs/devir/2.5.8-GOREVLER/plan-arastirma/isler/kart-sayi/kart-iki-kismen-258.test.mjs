// 2.5.8 (S-257-8 = A) — iki kartı da kısmen bölünmüş müşteri: para, Alacak Yaz, iade ve borç silme kartların Kalan'ına ve Gecikmiş Borç'a işler. Devredilmemiş dosya ile devredilmiş ikizi; beklenen sayılar ELLE.
// DERS 59: yalnız gösterimi düzelten kod Mayıs Gecikmiş'inde, yalnız kapsam ölçüsünü düzelten kod iki faturalı hücrede düşer.
import assert from "node:assert/strict";
import { before, describe, it } from "node:test";
import { DEVIR_GUNU, MAYIS, OCAK, SUBAT, borcYaz, elle, fatura, g, iade, karttan, kos, parcaliFatura, tahsilat } from "./fixtures/ikiz-255-ortak.mjs";

const iptal = (gun, sira) => elle(gun, (p, o) => p.iptal(o.f[sira].id));
const elleKart = (gun, toplam, taksitler, ek = {}) => elle(gun, async (p, o) => {
  const id = (await p.ok("kart", p.api.post(p.w("plans"), { name: "Elle", registeredOn: g(gun), total: String(toplam), accountId: o.C, mode: "manual", coversBalance: true, ...ek }))).id;
  o.k.push(id);
  for (const [vade, tutar] of taksitler) await p.ok("taksit", p.api.post(p.w(`plans/${id}/items`), { dueDate: g(vade), amount: String(tutar) }));
});
const borc = (gun, tutar, vade) => elle(gun, async (p, o) => { (o.b ||= []).push({ id: (await p.kayit(o.C, "debt", tutar, g(gun), { dueDate: g(vade) })).entryId }); });
const borcSil = (gun, sira) => elle(gun, (p, o) => p.ok("borç sil", p.api.del(p.w(`accounts/${o.C}/entries/${o.b[sira].id}`))));
const stokIade = (gun, tutar) => elle(gun, async (p, o) => {
  p.urun ||= (await p.ok("ürün", p.api.post(p.w("stock"), { name: "Defter", unit: "Adet", unitPrice: "20", openingQty: "1000", openingCash: false, openingDate: "2026-09-01" }))).id;
  await p.ok("stoktan iade", p.api.post(p.w(`stock/${p.urun}/moves`), { kind: "in", reason: "return", qty: String(tutar / 20), unitPrice: "20", pay: "account", accountId: o.C, date: g(gun) }));
});

const ayir = (a, b, yaz = borc) => [yaz("01.11", 600, "01.05"), elleKart("02.11", 600, a), yaz("03.11", 600, "01.06"), elleKart("04.11", 600, b)];
const AB = son => [...ayir([["01.12", 300]], [["01.01", 300]]), ...son];
const ABf = son => [...ayir([["01.12", 300]], [["01.01", 300]], parcaliFatura), ...son];
const alacakYaz = (gun, tutar) => elle(gun, (p, o) => p.kayit(o.C, "credit", tutar, g(gun)));
// Beklenen: [20.01 Gecikmiş, 20.02 Gecikmiş, bakiye, ...kart [Toplam, Tahsil Edilen, Kalan, [taksitlerin kalanı]]] — ELLE.
const H = {
  "iki kart kısmen, 700": { mayis: 200, adim: AB([tahsilat("10.11", 700)]), bekle: [0, 0, 500, [600, 400, 200, [0]], [600, 300, 300, [0]]] },
  "iki kart kısmen, 1.000": { mayis: 0, adim: AB([tahsilat("10.11", 1000)]), bekle: [0, 0, 200, [600, 600, 0, [0]], [600, 400, 200, [0]]] },
  "iki kart kısmen, 1.200 (tamamı)": { mayis: 0, adim: AB([tahsilat("10.11", 1200)]), bekle: [0, 0, 0, [600, 600, 0, [0]], [600, 600, 0, [0]]] },
  "iki kart kısmen, 300 + 400": { mayis: 200, adim: AB([tahsilat("10.11", 300), tahsilat("11.11", 400)]), bekle: [0, 0, 500, [600, 400, 200, [0]], [600, 300, 300, [0]]] },
  "iki kart kısmen, Alacak Yaz 700": { mayis: 200, adim: AB([alacakYaz("10.11", 700)]), bekle: [0, 0, 500, [600, 0, 200, [0]], [600, 0, 300, [0]]] },
  "iki fatura, iki kart kısmen, 700": { mayis: 200, adim: ABf([tahsilat("10.11", 700)]), bekle: [0, 0, 500, [600, 400, 200, [0]], [600, 300, 300, [0]]] },
  "iki kart kısmen, 700, stoktan iade 200": { mayis: 200, adim: AB([tahsilat("10.11", 700), stokIade("11.11", 200)]), bekle: [0, 0, 300, [600, 400, 200, [0]], [400, 300, 100, [0]]] },
  "iki kart kısmen, 400, ikinci borç silinir": { mayis: 200, adim: AB([tahsilat("10.11", 400), borcSil("11.11", 1)]), bekle: [0, 0, 200, [600, 400, 200, [0]], [null, null, 0, null]] },
  "iki kart kısmen, Ocak'ta 700": { mayis: 200, adim: AB([tahsilat("10.01", 700)]), bekle: [0, 0, 500, [600, 400, 200, [0]], [600, 300, 300, [0]]] },
};

describe("2.5.8 — iki kartı da kısmen bölünmüş müşteri (devirli = devirsiz)", { timeout: 300_000 }, () => {
  const r = {};
  before(async () => {
    const sonra = async ({ p, O }) => {
      const out = {};
      for (const [ad, o] of Object.entries(O)) out[ad] = await Promise.all(o.k.map(async id => {
        const { totals: t, items } = await p.ok("kart", p.api.get(p.w(`plans/${id}`)));
        return [Number(t.total), Number(t.paid), Number(t.remaining), items.map(item => Number(item.remaining))];
      }));
      return out;
    };
    for (const devirli of [false, true]) r[devirli] = await kos({ devirli, hucreler: H, okumalar: [OCAK, SUBAT, MAYIS], raporlu: false, sonra });
  });
  for (const devirli of [false, true]) for (const [ad, { mayis, bekle: [ocak, subat, bakiye, ...kartlar] }] of Object.entries(H)) it(`${ad} — ${devirli ? `${DEVIR_GUNU} günü devredilmiş` : "devredilmemiş"}`, () => {
    const { [OCAK]: o, [SUBAT]: s, [MAYIS]: m } = r[devirli];
    assert.deepEqual([o[ad].gecikmis / 100, s[ad].gecikmis / 100, m[ad].gecikmis / 100, m[ad].bakiye / 100], [ocak, subat, mayis, bakiye], "20.01, 20.02, 12.05 Gecikmiş Borç, bakiye");
    // null = o alan bu satırda denetlenmez (iptal edilmiş kartın Toplam'ı gibi)
    assert.deepEqual(r[devirli].ek[ad].map((kart, i) => kart.map((deger, j) => (kartlar[i][j] === null ? null : deger))), kartlar);
  });
});
