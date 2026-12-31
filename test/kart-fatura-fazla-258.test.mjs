// 2.5.8 (ET-60; S-258-14 = A) — taksiti silinmiş ya da azaltılmış fatura kartında, kalan taksitlerin toplamını aşan para Tahsil Edilen'de bir kez sayılır: Kalan = faturanın açığı. Beklenenler ELLE.
// DERS 59: aşan parayı hiç saymayan kod ilk hücrede, Mevcut Borç kartında da saymayan kod "Mevcut Borç" hücresinde düşer.
import assert from "node:assert/strict";
import { before, describe, it } from "node:test";
import { DEVIR_GUNU, MAYIS, OCAK, borcKarti, borcYaz, elle, kart, karttan, kartiKapat, kos, supheli, tahsilat, taksitliFatura } from "./fixtures/ikiz-255-ortak.mjs";

const taksitleri = async (p, o, sira) => (await p.ok("kart", p.api.get(p.w(`plans/${o.k[sira]}`)))).items;
const sil = (gun, adet, sira = 0) => elle(gun, async (p, o) => { for (const item of (await taksitleri(p, o, sira)).slice(-adet)) await p.ok("taksit sil", p.api.del(p.w(`plans/${o.k[sira]}/items/${item.id}`))); });
const azalt = (gun, adet, tutar) => elle(gun, async (p, o) => { for (const item of (await taksitleri(p, o, 0)).slice(-adet)) await p.ok("taksit azalt", p.api.put(p.w(`plans/${o.k[0]}/items/${item.id}`), { amount: String(tutar) })); });
const F = (...son) => [taksitliFatura("05.11", 12000, 6, "20.12"), ...son];
// bekle: bakiye, sonra her kart [Toplam, Tahsil Edilen, İade ile Kapanan, Kalan]
const H = {
  "5 taksit silindi, 2.000 + 2.000": { adim: F(sil("06.11", 5), karttan("08.12", 0, 2000), karttan("09.12", 0, 2000)), bekle: [8000, [12000, 4000, 0, 8000]] },
  "4 taksit silindi, 5.000": { adim: F(sil("06.11", 4), karttan("08.12", 0, 5000)), bekle: [7000, [12000, 5000, 0, 7000]] },
  "son 4 taksit 500'e indi, 7.000": { adim: F(azalt("06.11", 4, 500), karttan("08.12", 0, 7000)), bekle: [5000, [12000, 7000, 0, 5000]] },
  "5 taksit silindi, cariden 5.000": { adim: F(sil("06.11", 5), tahsilat("08.12", 5000)), bekle: [7000, [12000, 5000, 0, 7000]] },
  "5 taksit silindi, Ocak'ta 5.000": { adim: F(sil("06.11", 5), karttan("10.01", 0, 5000)), bekle: [7000, [12000, 5000, 0, 7000]] },
  "5 taksit silindi, tamamı alındı": { adim: F(sil("06.11", 5), karttan("08.12", 0, 12000)), bekle: [0, [12000, 12000, 0, 0]] },
  "avanslı: önce 1.000, 5 taksit silindi, 4.000": { adim: [tahsilat("04.11", 1000), ...F(sil("06.11", 5), karttan("08.12", 0, 4000))], bekle: [7000, [12000, 5000, 0, 7000]] },
  "3.000'i şüpheli, 5 taksit silindi, 4.000": { adim: F(sil("06.11", 5), karttan("08.12", 0, 4000), supheli("09.12", 3000)), bekle: [8000, [12000, 4000, 0, 8000]] },
  "yanında Yeni Borç kartı": { adim: F(sil("06.11", 5), kart("07.11", 2, 600, "20.12"), karttan("08.12", 0, 4000)), bekle: [9200, [12000, 4000, 0, 8000], [1200, 0, 0, 1200]] },
  "Borçta Kalsın ile kapatıldı": { adim: F(sil("06.11", 5), karttan("08.12", 0, 4000), kartiKapat("09.12", 0)), bekle: [8000, [12000, 4000, 0, 8000]] },
  "taksit silinmeden Borçta Kalsın ile kapatıldı": { adim: F(karttan("08.12", 0, 4000), kartiKapat("09.12", 0)), bekle: [8000, [12000, 4000, 0, 8000]] },
  "Mevcut Borç kartı, 5 taksit silindi, 4.000": { adim: [borcYaz("05.11", 12000), borcKarti("05.11", "05.11", 12000, 6, "20.12"), sil("06.11", 5), karttan("08.12", 0, 4000)], bekle: [8000, [12000, 4000, 0, 8000]] },
};

describe("2.5.8 — faturanın kartında taksitlerin toplamını aşan para (devirli = devirsiz)", { timeout: 300_000 }, () => {
  const r = {};
  const sayi = t => [t.total, t.paid, t.returned || 0, t.remaining].map(Number);
  before(async () => {
    const sonra = async ({ p, O }) => {
      const liste = (await p.ok("Taksitler", p.api.get(p.w("plans?status=all&limit=200")))).plans;
      const out = {};
      for (const [ad, o] of Object.entries(O)) {
        const cari = await p.ok("cari", p.api.get(p.w(`accounts/${o.C}`)));
        out[ad] = { bakiye: Number(cari.totals.balance), pencere: [], cari: [], liste: [] };
        for (const id of o.k) {
          out[ad].pencere.push(sayi((await p.ok("kart", p.api.get(p.w(`plans/${id}`)))).totals));
          out[ad].cari.push(sayi(cari.plans.find(row => row.id === id).totals));
          out[ad].liste.push(sayi(liste.find(row => row.id === id).totals));
        }
      }
      return out;
    };
    for (const devirli of [false, true]) r[devirli] = await kos({ devirli, hucreler: H, okumalar: [OCAK, MAYIS], raporlu: false, sonra });
  });
  for (const devirli of [false, true]) for (const [ad, { bekle: [bakiye, ...kartlar] }] of Object.entries(H)) it(`${ad} — ${devirli ? `${DEVIR_GUNU} günü devredilmiş` : "devredilmemiş"}`, () => {
    assert.deepEqual(r[devirli].ek[ad], { bakiye, pencere: kartlar, cari: kartlar, liste: kartlar }, "bakiye; kart penceresi, cari kartı, Taksitler listesi [Toplam, Tahsil, İade, Kalan]");
  });
});
