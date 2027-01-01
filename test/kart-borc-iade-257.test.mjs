// 2.5.7 P3 — vadesi yazılı borcun kartı: stoktan iade, silinen / taşınan / geri yüklenen Borç Yaz, devirden önce yazılmış yeni yıl iadesi, 2.5.6'nın fazla kestiği eski kart. Devredilmemiş dosya ile
// devredilmiş ikizi yan yana; beklenen sayılar ELLE.
//   KARARLAR: S-256-10 = A ve S151 = B (stoktan iade yalnız kartı küçültür; Kalan = kart − tahsilat), S-256-7 = A (kart, kalan borçtan büyük olduğu kadar küçülür), S206 = A (kalanı biten kart kapanır).
// DERS 59 — "hangi yanlış kod geçerdi?": iadeyi vade sırasındaki ilk taksite yazan, vadesiz borçta geçer, vadeli borçta kartı "Tamamlandı" gösterir · kartı silinen borcun payı kadar küçülten 900 → 600'de
//   geçer, 600 + 400'de düşer · silinen borcu iadeden küçülmüş kartla ölçen iadesiz hücreleri geçer, "stoktan iade 100, 300 silindi"de düşer · geri yüklemede kartı yalnız büyüten, silmenin kapattığı kartta düşer; büyümeyi carinin bakiyesiyle sınırlayan, kart
//   seçmeden para alınmışsa düşer · eski kartta payı bakiyeye bakmadan gösteren yeni dosyada geçer, eski kartta Kalan'ı 430 gösterir.
import assert from "node:assert/strict";
import { DatabaseSync } from "node:sqlite";
import { before, describe, it } from "node:test";
import { DEVIR_GUNU, OCAK, SUBAT, alis, borcKarti, elle, fatura, g, karttan, kos, tahsilat } from "./fixtures/ikiz-255-ortak.mjs";

const borc = (gun, tutar, vade) => elle(gun, async (p, o) => { (o.b ||= []).push({ date: g(gun), id: (await p.kayit(o.C, "debt", tutar, g(gun), { dueDate: g(vade) })).entryId }); });
const duzelt = (gun, sira, ek) => elle(gun, async (p, o) => {
  const hedef = ek.tasi ? await p.cari(`${o.ad} hedef`) : "";
  await p.ok("borç düzelt", p.api.put(p.w(`accounts/${o.C}/entries/${o.b[sira].id}`), { kind: ek.kind || "debt", amount: String(ek.tutar), date: o.b[sira].date, note: "Deneme", similarOk: true, ...(hedef ? { accountId: hedef, moveTo: hedef, targetAccountId: hedef } : {}) }));
});
const sil = (gun, sira) => elle(gun, (p, o) => p.ok("borç sil", p.api.del(p.w(`accounts/${o.C}/entries/${o.b[sira].id}`))));
const geriYukle = (gun, sira) => elle(gun, async (p, o) => {
  const yol = ek => p.w("x").replace(/\/api\/workspace\/x/, `/api/admin/trash${ek}`);
  const cop = (await p.ok("silinenler", p.api.get(yol("")))).find(row => row.ref === o.b[sira].id);
  await p.ok("geri yükle", p.api.post(yol("/restore"), { id: cop.id, force: true }));
});
const stokIade = (gun, tutar) => elle(gun, async (p, o) => {
  p.urun ||= (await p.ok("ürün", p.api.post(p.w("stock"), { name: "Defter", unit: "Adet", unitPrice: "20", openingQty: "1000", openingCash: false, openingDate: "2026-09-01" }))).id;
  await p.ok("stoktan iade", p.api.post(p.w(`stock/${p.urun}/moves`), { kind: "in", reason: "return", qty: String(tutar / 20), unitPrice: "20", pay: "account", accountId: o.C, date: g(gun) }));
});
const stokIadeSil = gun => elle(gun, async (p, o) => {
  const satir = (await p.ok("cari", p.api.get(p.w(`accounts/${o.C}`)))).ledger.find(row => row.origin === "stock");
  await p.ok("stoktan iade sil", p.api.del(p.w(`stock/${p.urun}/moves/${satir.sourceId}`)));
});
/** Toplamının yalnız bir kısmı taksitlere bölünmüş kart. */
const bolunmemis = (gun, toplam, vade, tutar) => elle(gun, async (p, o) => {
  const id = (await p.ok("kart", p.api.post(p.w("plans"), { name: "Elle", registeredOn: g(gun), total: String(toplam), accountId: o.C, mode: "manual", coversBalance: true }))).id;
  o.k.push(id);
  await p.ok("taksit", p.api.post(p.w(`plans/${id}/items`), { dueDate: g(vade), amount: String(tutar) }));
});
const taksitsiz = (gun, tutar) => elle(gun, async (p, o) => { o.k.push((await p.ok("kart", p.api.post(p.w("plans"), { name: "Taksitsiz", registeredOn: g(gun), total: String(tutar), accountId: o.C, mode: "manual", coversBalance: true }))).id); });
const ikinciKart = (gun, tutar) => elle(gun, async (p, o) => { o.ikinci = (await p.api.post(p.w("plans"), { name: "İkinci", registeredOn: g(gun), total: String(tutar), accountId: o.C, mode: "auto", count: 2, firstDue: g("26.10"), coversBalance: true })).status; });

// 400 borç (vadesi 30.11), 4 × 100 kart (26.10 … 26.01); stoktan iade kartı, iadenin yetişemediği taksitlerden küçültür (bugünkü kural, vadesiz borçtaki gibi);
// kart küçülmüş tutarıyla açık kalır ve Kalan = bakiye.
const dortlu = (vade, son) => [fatura("02.09", 400, vade), borcKarti("03.09", "03.09", 400, 4, "26.10"), ...son];
const uclu = son => [borc("02.11", 900, "05.11"), borcKarti("03.11", "03.11", 900, 3, "01.12"), ...son];
const ikiBorc = [borc("01.11", 300, "05.11"), borc("02.11", 600, "05.11"), borcKarti("03.11", "03.11", 900, 3, "01.12")];
const UC = ["2026-12-01 300", "2027-01-01 300", "2027-02-01 300"];
// Beklenen: [20.01 Gecikmiş, 20.02 Gecikmiş, bakiye, kartlar: [durum ("" → bakılmaz), Toplam, Tahsil Edilen, İade ile Kapanan, Kalan, [taksit: vade kalan]]]
const H = {
  "vadeli borç, stoktan iade 200": { adim: dortlu("30.11", [stokIade("06.09", 200)]), bekle: [200, 200, 200, ["overdue", 200, 0, 0, 200, ["2026-10-26 100", "2026-11-26 100"]]] },
  "vadesiz borç, stoktan iade 200": { adim: dortlu("", [stokIade("06.09", 200)]), bekle: [200, 200, 200, ["overdue", 200, 0, 0, 200, ["2026-10-26 100", "2026-11-26 100"]]] },
  "vadeli borç, stoktan iade 100": { adim: dortlu("30.11", [stokIade("06.09", 100)]), bekle: [200, 300, 300, ["overdue", 300, 0, 0, 300, ["2026-10-26 100", "2026-12-26 100", "2027-01-26 100"]]] },
  "vadeli borç, stoktan iade 300": { adim: dortlu("30.11", [stokIade("06.09", 300)]), bekle: [100, 100, 100, ["overdue", 100, 0, 0, 100, ["2026-10-26 100"]]] },
  "stoktan iade 200, sonra karttan 100": { adim: dortlu("30.11", [stokIade("06.09", 200), karttan("07.09", 0, 100)]), bekle: [100, 100, 100, ["overdue", 200, 100, 0, 100, ["2026-10-26 0", "2026-11-26 100"]]] },
  "280 borç, stoktan iade 180 + 100": { adim: [fatura("02.09", 280, "08.12"), borcKarti("02.09", "02.09", 280, 2, "05.10"), stokIade("29.09", 180), stokIade("03.10", 100)], bekle: [0, 0, 0, ["", 0, 0, 0, 0, []]] },
  "stoktan iade 200, kalan 200'e ikinci kart açılmaz": { adim: dortlu("30.11", [stokIade("06.09", 200), ikinciKart("07.09", 200)]), bekle: [200, 200, 200, ["overdue", 200, 0, 0, 200, ["2026-10-26 100", "2026-11-26 100"]]] },
  "kart seçmeden 350, 2 Ocak'ta (devirden önce) stoktan iade 100": { adim: [fatura("01.11", 1200), borcKarti("02.11", "02.11", 1200, 6, "01.12"), tahsilat("20.11", 350), stokIade("02.01", 100)],
    bekle: [50, 150, 750, ["overdue", 1100, 350, 0, 750, ["2026-12-01 0", "2027-01-01 50", "2027-02-01 100", "2027-03-01 200", "2027-04-01 200", "2027-05-01 200"]]] },
  "Borç Yaz silindi, geri yüklendi": { adim: uclu([sil("10.11", 0), geriYukle("11.11", 0)]), bekle: [600, 900, 900, ["overdue", 900, 0, 0, 900, UC]] },
  "800 + 100'den 800 silindi, geri yüklendi": { adim: [borc("01.11", 800, "05.11"), borc("02.11", 100, "05.11"), borcKarti("03.11", "03.11", 900, 3, "01.12"), sil("10.11", 0), geriYukle("11.11", 0)], bekle: [600, 900, 900, ["overdue", 900, 0, 0, 900, UC]] },
  "kart seçmeden 120 alındı, Borç Yaz silindi, geri yüklendi": { adim: uclu([tahsilat("05.11", 120), sil("10.11", 0), geriYukle("11.11", 0)]), bekle: [480, 780, 780, ["overdue", 900, 120, 0, 780, ["2026-12-01 180", "2027-01-01 300", "2027-02-01 300"]]] },
  "arada başka borç ve kartı yazıldı, silinen Borç Yaz geri yüklendi": { adim: uclu([sil("10.11", 0), borc("11.11", 300, "15.05"), borcKarti("12.11", "12.11", 300, 1, "01.03"), geriYukle("13.11", 0)]),
    bekle: [600, 900, 1200, ["overdue", 900, 0, 0, 900, UC], ["active", 300, 0, 0, 300, ["2027-03-01 300"]]] },
  "600 + 400 borca 500'lük kart, 400 silindi": { adim: [borc("05.09", 600, "23.05"), borc("06.09", 400, "13.05"), borcKarti("09.10", "09.10", 500, 5, "05.11"), sil("16.10", 1)], bekle: [300, 400, 600, ["overdue", 500, 0, 0, 500, ["2026-11-05 100", "2026-12-05 100", "2027-01-05 100", "2027-02-05 100", "2027-03-05 100"]]] },
  "600 + 400 borca 500'lük kart, 600 silindi": { adim: [borc("05.09", 600, "23.05"), borc("06.09", 400, "13.05"), borcKarti("09.10", "09.10", 500, 5, "05.11"), sil("16.10", 0)], bekle: [200, 300, 400, ["overdue", 400, 0, 0, 400, ["2026-12-05 100", "2027-01-05 100", "2027-02-05 100", "2027-03-05 100"]]] },
  // Stoktan iade kartın borcunu kapatır, borcu karttan çıkarmaz: silinen / azalan borç, iadeden önceki kartla ölçülür. 900 − 100 (iade) − 300 = 500.
  "300 + 600 borç, stoktan iade 100, 300 silindi": { adim: [...ikiBorc, stokIade("05.11", 100), sil("10.11", 0)], bekle: [200, 500, 500, ["overdue", 500, 0, 0, 500, ["2027-01-01 200", "2027-02-01 300"]]] },
  // Beklenti 2.5.8'de değişti (S-258-77): silinen iade hiç yazılmamış gibidir, 300'ün silinmesi Aralık taksitini kapatır. 2.5.7'de iadenin geri verdiği 100 Aralık'ta kalıyordu.
  "300 + 600 borç, stoktan iade 100, 300 silindi, iade silindi": { adim: [...ikiBorc, stokIade("05.11", 100), sil("10.11", 0), stokIadeSil("12.11")], bekle: [300, 600, 600, ["overdue", 600, 0, 0, 600, ["2027-01-01 300", "2027-02-01 300"]]] },
  "300 + 600 borç, stoktan iade 100, 300 başka cariye taşındı": { adim: [...ikiBorc, stokIade("05.11", 100), duzelt("10.11", 0, { tutar: 300, tasi: true })], bekle: [200, 500, 500, ["overdue", 500, 0, 0, 500, ["2027-01-01 200", "2027-02-01 300"]]] },
  "900 borç, stoktan iade 100, borç 600'e düşürüldü": { adim: uclu([stokIade("05.11", 100), duzelt("10.11", 0, { tutar: 600 })]), bekle: [200, 500, 500, ["overdue", 500, 0, 0, 500, ["2027-01-01 200", "2027-02-01 300"]]] },
  // Taksitlere bölünmemiş kısım geri yüklemede taksit olmaz: silinmeden önceki kart (Gecikmiş yalnız vadesi geçmiş 300).
  "vadesi 28.03 olan 900 borç, 300'ü bölünmüş kart: silindi, geri yüklendi": { adim: [borc("02.11", 900, "28.03"), bolunmemis("03.11", 900, "01.12", 300), sil("10.11", 0), geriYukle("11.11", 0)], bekle: [300, 300, 900, ["overdue", 900, 0, 0, 900, ["2026-12-01 300"]]] },
  "vadesi 28.03 olan 480 borç, taksitsiz kart: silindi, geri yüklendi": { adim: [borc("02.11", 480, "28.03"), taksitsiz("03.11", 480), sil("10.11", 0), geriYukle("11.11", 0)], bekle: [0, 0, 480, ["active", 480, 0, 0, 480, []]] },
  // Kart açılırken iki borcu da içine aldı; iadeden sonraki tutarı (600) borçlardan birine eşit düşse de iade kartın öbür borcunu kapatır, taksitini değil.
  "600 (09.11) + 180 (13.03) borç, kart 780, stoktan iade 180": { adim: [borc("01.09", 600, "09.11"), borc("02.09", 180, "13.03"), borcKarti("11.09", "11.09", 780, 3, "23.10"), stokIade("03.10", 180)],
    bekle: [600, 600, 600, ["overdue", 600, 0, 0, 600, ["2026-10-23 180", "2026-11-23 160", "2026-12-23 260"]]] },
  // İade ikinci (yeni) kartı küçültür ve onun borcunu kapatır; aynı 40 TL ilk kartın gecikmiş taksitini de kapatmaz. 370 + 460 = bakiye 830.
  "iki kart, stoktan iade 40": { adim: [fatura("01.11", 500, "20.01"), borcKarti("02.11", "02.11", 500, 5, "15.12"), tahsilat("20.11", 130), borc("04.12", 500, "14.04"), borcKarti("14.12", "14.12", 500, 5, "13.03"), stokIade("16.12", 40)],
    bekle: [70, 170, 830, ["overdue", 500, 130, 0, 370, ["2026-12-15 0", "2027-01-15 70", "2027-02-15 100", "2027-03-15 100", "2027-04-15 100"]], ["active", 460, 0, 0, 460, ["2027-03-13 60", "2027-04-13 100", "2027-05-13 100", "2027-06-13 100", "2027-07-13 100"]]] },
  "ödenmiş kartın borcu silindi, geri yüklendi": { adim: [borc("02.11", 100, "05.11"), borcKarti("03.11", "03.11", 100, 1, "01.12"), karttan("05.11", 0, 100), sil("10.11", 0), geriYukle("11.11", 0)], bekle: [0, 0, 0, ["done", 100, 100, 0, 0, ["2026-12-01 0"]]] },
  "Borç Yaz Alacak Yaz'a çevrildi": { adim: uclu([duzelt("10.11", 0, { tutar: 900, kind: "credit" })]), bekle: [0, 0, -900, ["closed", 0, 0, 0, 0, []]] },
  "Borç Yaz başka cariye taşındı": { adim: uclu([duzelt("10.11", 0, { tutar: 900, tasi: true })]), bekle: [0, 0, 0, ["closed", 0, 0, 0, 0, []]] },
};
// 1.000 borç, taksitsiz kart, alış 60, stoktan iade 240, karttan 210 → bakiye 490. 2.5.6 iadede kartı 300 kesmişti (240 + alışın 60'ı): kart 700 → Kalan 700 − 210 = 490, alışın payı ikinci kez düşmez.
const ESKI = { adim: [borc("02.09", 1000, "02.09"), taksitsiz("04.09", 1000), alis("11.10", 60), stokIade("02.12", 240), karttan("06.12", 0, 210)] };

describe("2.5.7 P3 — vadeli borcun kartı: iade, silme, geri yükleme, taşıma (devirli = devirsiz)", { timeout: 300_000 }, () => {
  const r = {};
  before(async () => {
    const sonra = async ({ p, O, dosya }) => {
      const oku = async id => {
        const { totals: t, items, state } = await p.ok("kart", p.api.get(p.w(`plans/${id}`)));
        return [state, ...[t.total, t.paid, t.returned, t.remaining].map(Number), items.map(item => `${item.dueDate} ${Number(item.remaining)}`)];
      };
      const kart = {};
      for (const [ad, o] of Object.entries(O)) kart[ad] = await Promise.all(o.k.map(oku));
      const db = new DatabaseSync(dosya);
      try { db.prepare("UPDATE plans SET total = 700 WHERE id = ?").run(O.eski.k[0]); } finally { db.close(); }
      return { kart, ikinci: Object.values(O).map(o => o.ikinci).filter(Boolean), eski: await oku(O.eski.k[0]) };
    };
    for (const devirli of [false, true]) r[devirli] = await kos({ devirli, hucreler: { ...H, eski: ESKI }, raporlu: false, sonra });
  });
  for (const devirli of [false, true]) {
    const yan = devirli ? `${DEVIR_GUNU} günü devredilmiş` : "devredilmemiş";
    for (const [ad, { bekle }] of Object.entries(H)) it(`${ad} — ${yan}`, () => {
      const kartlar = r[devirli].ek.kart[ad].map((k, i) => (bekle[3 + i]?.[0] === "" ? ["", ...k.slice(1)] : k));
      assert.deepEqual([r[devirli][OCAK][ad].gecikmis / 100, r[devirli][SUBAT][ad].gecikmis / 100, r[devirli][SUBAT][ad].bakiye / 100, ...kartlar], bekle);
    });
    it(`iade edilmiş kartın borcuna ikinci kart açılmaz (400) — ${yan}`, () => assert.deepEqual(r[devirli].ek.ikinci, [400]));
    it(`2.5.6'nın 300 kestiği kart: gösterilen Kalan carinin borcu (490) — ${yan}`, () => {
      assert.equal(r[devirli][SUBAT].eski.bakiye / 100, 490);
      assert.deepEqual([r[devirli].ek.eski[1], r[devirli].ek.eski[2], r[devirli].ek.eski[4]], [700, 210, 490]);
    });
  }
});
