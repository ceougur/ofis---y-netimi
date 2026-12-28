// 2.5.7 P3 (A32) — Mevcut Borç kartının taksitlere BÖLÜNMEMİŞ kısmı da kapanınca Kalan'dan düşer. Devredilmemiş dosya ile devredilmiş ikizi yan yana; beklenen sayılar ELLE.
//   KARARLAR: S129 = A (Tahsil Edilen / Kalan tek kuyruktan), S-254-KART-KALAN = B ve S-255-9 = A (Alacak Yaz ve alış kendi adıyla), S151 = B (iade tahsilat sayılmaz), S-256-10 = A (iade kartı küçültür),
//   S118 = B (tahsilat formunun sınırı kartın kendi hesabından).
//   Aynı para karttan da alınsa, carinin kartından da alınsa, bölünmemiş kısım sonradan Otomatik Dağıt ile de bölünse kartın Kalan'ı aynıdır.
// DERS 59 — "hangi yanlış kod geçerdi?": yalnız karttan alınanı sayan "karttan 350"yi geçer, "kart seçmeden 350"de düşer · Kalan'ı bakiyeye eşitleyen tek borçluları geçer, "borç 1.200, kart 900"de düşer ·
//   her kapanışı Tahsil Edilen'e yazan para hücrelerini geçer, Alacak Yaz / alışta düşer · kartı küçültmüş iadeyi bir daha düşen "stoktan iade 100"de düşer.
import assert from "node:assert/strict";
import { before, describe, it } from "node:test";
import { DEVIR_GUNU, SUBAT, alis, borcYaz, dagit, elle, fatura, g, iade, kartiKapat, karttan, kos, parcaliFatura, supheli, tahsilat } from "./fixtures/ikiz-255-ortak.mjs";

const alacakYaz = (gun, tutar) => elle(gun, (p, o) => p.kayit(o.C, "credit", tutar, g(gun)));
const iptal = (gun, sira) => elle(gun, (p, o) => p.iptal(o.f[sira].id));
const stokIade = (gun, tutar) => elle(gun, async (p, o) => {
  p.urun ||= (await p.ok("ürün", p.api.post(p.w("stock"), { name: "Defter", unit: "Adet", unitPrice: "20", openingQty: "1000", openingCash: false, openingDate: "2026-09-01" }))).id;
  await p.ok("stoktan iade", p.api.post(p.w(`stock/${p.urun}/moves`), { kind: "in", reason: "return", qty: String(tutar / 20), unitPrice: "20", pay: "account", accountId: o.C, date: g(gun) }));
});
const bolunmemis = (gun, toplam, taksitler) => elle(gun, async (p, o) => {
  const id = (await p.ok("kart", p.api.post(p.w("plans"), { name: "Elle", registeredOn: g(gun), total: String(toplam), accountId: o.C, mode: "manual", coversBalance: true }))).id;
  o.k.push(id);
  for (const [vade, tutar] of taksitler) await p.ok("taksit", p.api.post(p.w(`plans/${id}/items`), { dueDate: g(vade), amount: String(tutar) }));
});

// Borç 900 (vadesi 01.05), kart 900: 01.12 ve 01.01'de 300'er, 300'ü bölünmemiş. Kapanan para önce vadesi gelen taksitlere, artanı borcun bölünmemiş kısmına gider.
const kart = son => [parcaliFatura("01.11", 900, "01.05"), bolunmemis("02.11", 900, [["01.12", 300], ["01.01", 300]]), ...son];
const taksitsiz = son => [parcaliFatura("01.11", 500, "01.05"), bolunmemis("02.11", 500, []), ...son];
// Beklenen: [20.02 Gecikmiş, bakiye, [durum, Toplam, Tahsil Edilen, İade ile, Alacak Yaz ile, Alış ile, Kalan, [taksitlerin kalanı]]]
const H = {
  "kart seçmeden 350": { adim: kart([tahsilat("10.11", 350)]), bekle: [250, 550, ["overdue", 900, 350, 0, 0, 0, 550, [0, 250]]] },
  "karttan 350": { adim: kart([karttan("10.11", 0, 350)]), bekle: [250, 550, ["overdue", 900, 350, 0, 0, 0, 550, [0, 250]]] },
  "karttan 200, kart seçmeden 150": { adim: kart([karttan("10.11", 0, 200), tahsilat("11.11", 150)]), bekle: [250, 550, ["overdue", 900, 350, 0, 0, 0, 550, [0, 250]]] },
  "kart seçmeden 700": { adim: kart([tahsilat("10.11", 700)]), bekle: [0, 200, ["active", 900, 700, 0, 0, 0, 200, [0, 0]]] },
  "karttan 700": { adim: kart([karttan("10.11", 0, 700)]), bekle: [0, 200, ["active", 900, 700, 0, 0, 0, 200, [0, 0]]] },
  "kart seçmeden 900 (tamamı)": { adim: kart([tahsilat("10.11", 900)]), bekle: [0, 0, ["done", 900, 900, 0, 0, 0, 0, [0, 0]]] },
  "karttan 900 (tamamı)": { adim: kart([karttan("10.11", 0, 900)]), bekle: [0, 0, ["done", 900, 900, 0, 0, 0, 0, [0, 0]]] },
  "kart seçmeden 1.000 (fazla)": { adim: kart([tahsilat("10.11", 1000)]), bekle: [0, -100, ["done", 900, 900, 0, 0, 0, 0, [0, 0]]] },
  "Alacak Yaz 700": { adim: kart([alacakYaz("10.11", 700)]), bekle: [0, 200, ["active", 900, 0, 0, 700, 0, 200, [0, 0]]] },
  "alış 700": { adim: kart([alis("10.11", 700)]), bekle: [0, 200, ["active", 900, 0, 0, 0, 700, 200, [0, 0]]] },
  "faturadan iade 100, sonra 650": { adim: kart([iade("10.11", 0, 100), tahsilat("11.11", 650)]), bekle: [0, 150, ["active", 800, 650, 0, 0, 0, 150, [0, 0]]] },
  "stoktan iade 100, sonra 650": { adim: kart([stokIade("10.11", 100), tahsilat("11.11", 650)]), bekle: [0, 150, ["active", 800, 650, 0, 0, 0, 150, [0, 0]]] },
  "350 alındı, sonra Otomatik Dağıt (3 taksit)": { adim: kart([tahsilat("10.11", 350), dagit("11.11", 0, 3, "01.12")]), bekle: [550, 550, ["overdue", 900, 350, 0, 0, 0, 550, [0, 250, 300]]] },
  "başka fatura kesildi, 700 alındı, o fatura iptal edildi": { adim: kart([fatura("03.11", 300, "30.12"), tahsilat("10.11", 700), iptal("20.11", 1)]), bekle: [0, 200, ["active", 900, 700, 0, 0, 0, 200, [0, 0]]] },
  "350 alındı, 200 şüpheliye alındı (Kalan aynı)": { adim: kart([tahsilat("10.11", 350), supheli("20.11", 200)]), bekle: [50, 550, ["overdue", 900, 350, 0, 0, 0, 550, [0, 250]]] },
  "borç 1.200, kart 900, 350 alındı": { adim: [parcaliFatura("01.11", 1200, "01.05"), bolunmemis("02.11", 900, [["01.12", 300], ["01.01", 300]]), tahsilat("10.11", 350)], bekle: [250, 850, null] },
  // Kart 590, bölünmüş kısmı (180) borçlardan birine eşit, borçların toplamı 840: 430 kapanınca bakiye 410 → Kalan 410'u aşmaz (önceden 590).
  "borçlar 180 + 660, kart 590'ın 180'i bölünmüş": { adim: [borcYaz("01.09", 180), parcaliFatura("02.09", 660), bolunmemis("11.09", 590, [["24.09", 90], ["31.10", 90]]), alis("25.09", 30), alacakYaz("05.10", 140), tahsilat("11.10", 260)], bekle: [410, 410, null] },
  "iki borç, biri bölünmüş kısma eşit": { adim: [borcYaz("01.09", 180), borcYaz("02.09", 240, "16.10"), bolunmemis("11.09", 420, [["17.10", 90], ["23.11", 90]]), tahsilat("20.09", 10), tahsilat("03.10", 50), alacakYaz("15.10", 30)], bekle: [330, 330, ["overdue", 420, 60, 0, 30, 0, 330, null]] },
  "taksitsiz kart, kart seçmeden 300": { adim: taksitsiz([tahsilat("10.11", 300)]), bekle: [0, 200, ["active", 500, 300, 0, 0, 0, 200, []]] },
  "taksitsiz kart, karttan 300": { adim: taksitsiz([karttan("10.11", 0, 300)]), bekle: [0, 200, ["active", 500, 300, 0, 0, 0, 200, []]] },
  "taksitsiz kart, kart seçmeden 500": { adim: taksitsiz([tahsilat("10.11", 500)]), bekle: [0, 0, ["done", 500, 500, 0, 0, 0, 0, []]] },
  "taksitsiz kart, hiç para alınmadı": { adim: taksitsiz([]), bekle: [0, 500, ["active", 500, 0, 0, 0, 0, 500, []]] },
  "700 alındı, sonra Kartı Kapat": { adim: kart([tahsilat("10.11", 700), kartiKapat("11.11", 0)]), bekle: [0, 200, ["closed", 900, 700, 0, 0, 0, 200, [0, 0]]] },
};

describe("2.5.7 P3 (A32) — bölünmemiş kısım da Kalan'dan düşer (devirli = devirsiz)", { timeout: 300_000 }, () => {
  const r = {};
  before(async () => {
    const sonra = async ({ p, O }) => {
      const out = {};
      for (const [ad, o] of Object.entries(O)) {
        const { totals: t, items, state, collectLeft } = await p.ok("kart", p.api.get(p.w(`plans/${o.k[0]}`)));
        out[ad] = { sayi: [state, ...[t.total, t.paid, t.returned, t.nettedNote, t.nettedBuy, t.remaining].map(Number), items.map(item => Number(item.remaining))], sinir: Number(collectLeft ?? t.ownRemaining) };
      }
      return out;
    };
    for (const devirli of [false, true]) r[devirli] = await kos({ devirli, hucreler: H, raporlu: false, sonra });
  });
  for (const devirli of [false, true]) {
    const yan = devirli ? `${DEVIR_GUNU} günü devredilmiş` : "devredilmemiş";
    for (const [ad, { bekle: [gecikmis, bakiye, beklenen] }] of Object.entries(H)) it(`${ad} — ${yan}`, () => {
      const { sayi } = r[devirli].ek[ad];
      assert.deepEqual([r[devirli][SUBAT][ad].gecikmis / 100, r[devirli][SUBAT][ad].bakiye / 100], [gecikmis, bakiye], "Gecikmiş Borç, bakiye");
      if (beklenen) assert.deepEqual(beklenen[7] ? sayi : sayi.slice(0, 7), beklenen[7] ? beklenen : beklenen.slice(0, 7));
      else assert.ok(sayi[6] <= bakiye && Math.abs(sayi.slice(2, 7).reduce((sum, n) => sum + n, 0) - sayi[1]) < 0.005, `kapananlar + Kalan = kart, Kalan bakiyeyi aşmaz: ${sayi}`);
      if (beklenen) assert.equal(sayi[6], Math.max(0, bakiye), "kart carinin bütün borcunu taşıyor: Kalan = bakiye");
    });
    it(`S118 = B: tahsilat formunun sınırı kartın kendi hesabında kalır — ${yan}`, () => {
      assert.deepEqual(["kart seçmeden 350", "karttan 350", "taksitsiz kart, kart seçmeden 500"].map(ad => r[devirli].ek[ad].sinir), [900, 550, 500]);
    });
  }
});
