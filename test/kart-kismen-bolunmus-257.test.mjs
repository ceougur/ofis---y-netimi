// 2.5.7 ana tur 7 — kısmen bölünmüş (tutarının bir kısmı taksitlere ayrılmış) kart: borç silinir / azalır, fatura düzeltilir / iade / iptal edilir, para gelir. Devredilmemiş dosya ile devredilmiş ikizi; beklenen sayılar ELLE.
//   KARARLAR: S129 = A (tek kuyruk), S-256-10 = A (iade kartı küçültür). Azalan borç, kartta yalnız KENDİ taksit payını keser; artanı bölünmemiş kısımdan düşer. (İki kartın da bölünmemiş kısmı kapanınca: S-257-8, burada değil.)
// DERS 59 — "hangi yanlış kod geçerdi?": taksiti her zaman ilk kesen "A silinir"i geçer, "B silinir" ve "B iade"de düşer · bölünmemiş kısmı her zaman ilk kesen "B silinir"i geçer, "A silinir"de düşer ·
//   iadeyi yalnız bakiyeden düşen "stoktan iade, sonra taksitli satış"ta düşer (bakiye 240, kart 340 kalır).
import assert from "node:assert/strict";
import { before, describe, it } from "node:test";
import { DEVIR_GUNU, OCAK, SUBAT, borcYaz, elle, fatura, g, iade, karttan, kos, parcaliFatura, tahsilat } from "./fixtures/ikiz-255-ortak.mjs";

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

// A 600 (vadesi 01.05) + B 400 (vadesi 01.06), kart 1.000: yalnız 500'ü bölünmüş (01.12). Taksit en eski borcun, A'nındır; A'nın 100'ü ile B'nin 400'ü bölünmemiştir.
const iki = son => [borc("01.11", 600, "01.05"), borc("02.11", 400, "01.06"), elleKart("03.11", 1000, [["01.12", 500]]), ...son];
const ikiFatura = son => [parcaliFatura("01.11", 600, "01.05"), parcaliFatura("02.11", 400, "01.06"), elleKart("03.11", 1000, [["01.12", 500]]), ...son];
// Beklenen: [20.01 Gecikmiş, 20.02 Gecikmiş, bakiye, ...kart [Toplam, Tahsil Edilen, Kalan, [taksitlerin kalanı]]]
const H = {
  "iki borç, hiç işlem yok": { adim: iki([]), bekle: [500, 500, 1000, [1000, 0, 1000, [500]]] },
  "B silinir (payı bölünmemiş)": { adim: iki([borcSil("10.11", 1)]), bekle: [500, 500, 600, [600, 0, 600, [500]]] },
  "A silinir (payı 500 taksit + 100 bölünmemiş)": { adim: iki([borcSil("10.11", 0)]), bekle: [0, 0, 400, [400, 0, 400, []]] },
  "B'nin faturasından 100 iade": { adim: ikiFatura([iade("10.11", 1, 100)]), bekle: [500, 500, 900, [900, 0, 900, [500]]] },
  "B'nin faturasının tamamı iade": { adim: ikiFatura([iade("10.11", 1, 400)]), bekle: [500, 500, 600, [600, 0, 600, [500]]] },
  "iki kart, 200 tahsilat": { adim: [borcYaz("01.11", 600, "01.05"), elleKart("02.11", 600, [["01.12", 300]]), borcYaz("03.11", 600, "01.06"), elleKart("04.11", 600, [["01.01", 300]]), tahsilat("10.11", 200)],
    bekle: [400, 400, 1000, [600, 200, 400, [100]], [600, 0, 600, [300]]] },
  // İade 100 → müşteri 100 alacaklı; yeni 340'lık kart 100'ü kapanmış açılır: 240 = bakiye. (4 taksit 85'er: ilki kapanır, ikincisinden 15.)
  "stoktan iade 100, sonra 340 taksitli satış": { adim: [stokIade("01.11", 100), elleKart("05.11", 340, [["01.12", 85], ["01.01", 85], ["01.03", 85], ["01.04", 85]], { coversBalance: false })], bekle: [70, 70, 240, [340, null, 240, [0, 70, 85, 85]]] },
  // Kartın faturası iptal edildi, karttan alınan 570 öbür borcu (890) kapatır: 320; 250 daha → 70. İptal edilen kartta Kalan kalmaz.
  "kart 740 (518 bölünmüş), 570 alındı, faturası iptal, 250 alındı": { adim: [fatura("13.09", 740, "13.09"), elleKart("16.09", 740, [["25.10", 518]]), karttan("20.09", 0, 570), borcYaz("23.09", 890, "21.10"), iptal("01.10", 0), tahsilat("04.10", 250)], bekle: [70, 70, 70, [null, null, 0, null]] },
};

describe("2.5.7 — kısmen bölünmüş kart (devirli = devirsiz)", { timeout: 300_000 }, () => {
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
    for (const devirli of [false, true]) r[devirli] = await kos({ devirli, hucreler: H, raporlu: false, sonra });
  });
  for (const devirli of [false, true]) for (const [ad, { bekle: [ocak, subat, bakiye, ...kartlar] }] of Object.entries(H)) it(`${ad} — ${devirli ? `${DEVIR_GUNU} günü devredilmiş` : "devredilmemiş"}`, () => {
    const { [OCAK]: o, [SUBAT]: s } = r[devirli];
    assert.deepEqual([o[ad].gecikmis / 100, s[ad].gecikmis / 100, s[ad].bakiye / 100], [ocak, subat, bakiye], "20.01 ve 20.02 Gecikmiş Borç, bakiye");
    // null = o alan bu satırda denetlenmez (iptal edilmiş kartın Toplam'ı gibi)
    assert.deepEqual(r[devirli].ek[ad].map((kart, i) => kart.map((deger, j) => (kartlar[i][j] === null ? null : deger))), kartlar);
  });
});
