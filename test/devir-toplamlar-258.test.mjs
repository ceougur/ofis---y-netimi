// 2.5.8 ET-03, ET-01 (S-258-13 = A): yıl sonu devrinden sonra şüpheli alacağı olan carinin ekrandaki toplamları, aynı işlemleri devredilmeden yaşamış ikiziyle aynıdır.
// Beklenen sayılar adımlardan ELLE hesaplandı (TL): Borç = yazılan borçların, Alacak = tahsilat + Değersiz'in toplamı; şüpheliye alma ve çıkarma ekstrede satır değildir.
//
// Nasıl bozulur? (testler bu listeden) kısmî tahsilat · Şüpheliden Çıkar, yeniden al · iki kayıt · Değersiz ile tahsilat aynı gün · iptal edilmiş fatura · Ocak'ta kalan da
// Değersiz · ikinci devir · "Sadece Bakiyeyi Aktar".
// Hangi yanlış kod geçerdi? Yalnız açık şüpheliyi düşen → COZ (çıkarılan 700 fazla kalır). 128'in borcunu düşen → ikinci devir. Yalnız kartı düzelten → Cari Listesi ve
// ekstre raporu. Yalnız raporu düzelten → kart da okunur. Düşen her tutarı Değersiz sayan → KISMI ve IKI'de tahsilat var. Geçen yılın Değersiz'ini KDV payı hesabına iki kez katan → KDV2.
import assert from "node:assert/strict";
import { DatabaseSync } from "node:sqlite";
import { describe, it } from "node:test";
import { boot } from "./banka-210-ortak.mjs";
import { SUBAT, borcYaz, devret, elle, fatura, g, kos, once, supheli, supheliyiCoz, tahsilat } from "./fixtures/ikiz-255-ortak.mjs";
import { hucreKurus, islemler, kurus, saat } from "./fixtures/para-254-ortak.mjs";

/** Değersiz Alacak Yaz: kalanı olan ilk şüpheli kayda. */
const degersiz = (gun, tutar) => elle(gun, async (p, o) => {
  const { records } = await p.ok("şüpheli kayıtlar", p.api.get(p.w(`accounts/${o.C}/doubtful`)));
  await p.ok("değersiz", p.api.post(p.w(`accounts/${o.C}/doubtful/${records.find(row => row.remainingMinor > 0).id}/write-off`), { amount: String(tutar), date: g(gun) }));
});
const iptal = (gun, sira) => elle(gun, (p, o) => p.iptal(o.f[sira].id));

const HUCRELER = {
  A5: { adim: [borcYaz("01.11", 3600), tahsilat("02.11", 50), supheli("10.11", 3000), degersiz("11.11", 500), tahsilat("28.01", 700)], toplam: "3600/1250" },
  KISMI: { adim: [borcYaz("01.11", 6000), supheli("05.11", 3000), tahsilat("10.11", 800), degersiz("12.11", 500)], toplam: "6000/1300" },
  COZ: { adim: [borcYaz("01.11", 2000), supheli("05.11", 700), supheliyiCoz("08.11"), supheli("09.11", 900)], toplam: "2000/0" },
  IKI: { adim: [borcYaz("01.11", 5000), supheli("05.11", 1000), supheli("06.11", 2000), tahsilat("10.11", 1300), degersiz("12.11", 400), tahsilat("28.01", 100)], toplam: "5000/1800" },
  GUN: { adim: [borcYaz("01.11", 4000), supheli("10.11", 2000), tahsilat("11.11", 500), degersiz("11.11", 300)], toplam: "4000/800" },
  IPTAL: { adim: [borcYaz("01.11", 2000), fatura("02.11", 800), iptal("03.11", 0), supheli("05.11", 1500), tahsilat("10.11", 200)], toplam: "2000/200" },
  // S-258-60 = A: kalan borcun TAMAMI şüphelide. Ödemesi olmayan HEPSI ile borcu biten BITEN'e toplam satırı yazılmaz (EK-1 M12).
  TAMAMI: { adim: [borcYaz("01.11", 1000), tahsilat("02.11", 200), supheli("05.11", 800)], toplam: "1000/200" },
  TAMFAT: { adim: [fatura("03.11", 1000), tahsilat("04.11", 200), supheli("05.11", 800), tahsilat("28.01", 100)], toplam: "1000/300" },
  TAMDEG: { adim: [borcYaz("01.11", 1000), supheli("05.11", 1000), degersiz("10.11", 400)], toplam: "1000/400" },
  HEPSI: { adim: [borcYaz("01.11", 800), supheli("05.11", 800)], toplam: "800/0" },
};
/** Yeni yılın açılışında carinin satırları: `açıklama borç/alacak`. */
const satirlar = async (p, C) => (await p.ok("cari", p.api.get(p.w(`accounts/${C}`)))).ledger.filter(row => row.date === "2027-01-01").map(row => `${row.note} ${row.debit || 0}/${row.credit || 0}`);

const ikili = (borc, alacak) => `${kurus(borc) / 100}/${kurus(alacak) / 100}`;
/** Bir carinin Borç / Alacak toplamı üç yerde: cari kartı, Cari Listesi, Cari Ekstresi'nin TOPLAM satırı. */
const toplamlar = async (p, C) => {
  const { totals } = await p.ok("cari", p.api.get(p.w(`accounts/${C}`)));
  const satir = (await p.ok("Cari Listesi", p.api.get(p.w("accounts?limit=500")))).accounts.find(row => row.id === C);
  const { footer, headers } = await p.rapor("cari-ekstre", `account=${C}&from=2026-01-01&to=2028-12-31`);
  const hucre = ad => hucreKurus(footer[headers.indexOf(ad)]) / 100;
  return { kart: ikili(totals.debit, totals.credit), liste: ikili(satir.debit, satir.credit), ekstre: ikili(hucre("Borç"), hucre("Alacak")), bakiye: kurus(totals.balance) / 100 };
};
const herCari = okuma => async ({ p, O }) => {
  const out = {};
  for (const [no, o] of Object.entries(O)) out[no] = await okuma(p, o.C);
  return out;
};
const yurut = async (devirli, hucreler, okuma, option) => (await kos({ devirli, hucreler, option, okumalar: [SUBAT], raporlu: false, sonra: herCari(okuma) })).ek;
const ucu = (toplam, bakiye) => ({ kart: toplam, liste: toplam, ekstre: toplam, bakiye });

describe("Devirden sonra Borç / Alacak toplamı = devredilmemiş ikiz (ET-03)", () => {
  it("cari kartı, Cari Listesi, Cari Ekstresi: yalnız gerçek hareketler", async () => {
    const beklenen = Object.fromEntries(Object.entries(HUCRELER).map(([no, h]) => [no, ucu(h.toplam, h.toplam.split("/").reduce((a, b) => a - b))]));
    assert.deepEqual(await yurut(false, HUCRELER, toplamlar), beklenen, "devredilmemiş ikiz");
    assert.deepEqual(await yurut(true, HUCRELER, toplamlar), beklenen, "devirli");
  });

  it("kalanı bütünüyle şüphelide olan carinin açılış satırları; ödemesi olmayana ve borcu bitene toplam satırı yazılmaz", async () => {
    const BITEN = { adim: [borcYaz("01.11", 500), tahsilat("02.11", 500)] };
    assert.deepEqual(await yurut(true, { TAMAMI: HUCRELER.TAMAMI, TAMDEG: HUCRELER.TAMDEG, HEPSI: HUCRELER.HEPSI, BITEN }, satirlar), {
      TAMAMI: ["Devir — Borç Toplamı 200/0", "Devir — Alacak Toplamı 0/200", "Devir: Şüpheli Alacak (Kayıt 05.11.2026) 800/0"],
      TAMDEG: ["Devir — Borç Toplamı 400/0", "Devir — Alacak Toplamı 0/400", "Devir: Şüpheli Alacak (Kayıt 05.11.2026) 600/0"],
      HEPSI: ["Devir: Şüpheli Alacak (Kayıt 05.11.2026) 800/0"],
      BITEN: [],
    });
  });

  it("Sadece Bakiyeyi Aktar: tek satır düzeni değişmez (açık 550 + şüpheli 2.500; Ocak tahsilatı 700; tamamı şüphelide 800)", async () => {
    assert.deepEqual(await yurut(true, { A5: HUCRELER.A5, TAMAMI: HUCRELER.TAMAMI }, toplamlar, "sadece-bakiye"), { A5: ucu("3050/700", 2350), TAMAMI: ucu("800/0", 800) });
  });

  it("ikinci devir: şüphelili cari = şüphelisiz ikizi (3.050 açılış; 700 tahsilat + 200 Değersiz)", async () => {
    const s = saat("2026-11-01");
    const side = await boot({ now: s.now });
    try {
      const company = (await side.api.post("/api/companies", { name: "Deneme" })).data.company.id;
      const p = islemler(side.api, company);
      const [supheliCari, ikiz] = [await p.cari("Şüphelili"), await p.cari("Şüphelisiz")];
      for (const C of [supheliCari, ikiz]) {
        await p.kayit(C, "debt", 3600, "2026-11-01");
        await p.kayit(C, "in", 50, "2026-11-01");
      }
      s.gun("2026-11-10");
      await p.supheli(supheliCari, 3000, "2026-11-10");
      await p.degersiz(supheliCari, 500, "2026-11-10");
      await p.kayit(ikiz, "credit", 500, "2026-11-10");
      s.gun("2027-01-05");
      await devret(side.api, company);
      for (const C of [supheliCari, ikiz]) assert.deepEqual(await toplamlar(p, C), ucu("3600/550", 3050), "birinci devir");
      s.gun("2027-06-01");
      for (const C of [supheliCari, ikiz]) await p.kayit(C, "in", 700, "2027-06-01");
      await p.degersiz(supheliCari, 200, "2027-06-01");
      await p.kayit(ikiz, "credit", 200, "2027-06-01");
      s.gun("2028-01-05");
      await devret(side.api, company, "2027-12-31");
      for (const [ad, C] of [["şüphelisiz ikiz", ikiz], ["şüphelili", supheliCari]]) assert.deepEqual(await toplamlar(p, C), ucu("3050/900", 2150), `ikinci devir ${ad}`);
      assert.deepEqual((await supheliOku(p, supheliCari)).satirlar, ["3000: 700 / 700 / 0 / 1600 Şüpheli Alacakta"], "iki yılın Değersiz'i (500 + 200)");
      await p.mutabakat("ikinci devir");
    } finally {
      await side.server.close();
    }
  });
});

// ---------- ET-01: geçen yılın Değersiz'i Tahsil Edilen'e sayılmaz ----------
/** KDV'li açık satış faturası (matrah, oran). */
const kdvli = (gun, matrah, oran) => elle(gun, async (p, o) => {
  o.f.push({ id: (await p.ok("fatura", p.api.post(p.w("invoices"), { kind: "sale", accountId: o.C, issueDate: g(gun), lines: [{ name: "Hizmet", qty: 1, unitPrice: matrah, discountRate: 0, vatRate: oran }], payment: { cash: [], cheques: [], endorse: [], rest: "open" }, force: true }))).id });
});
/** Devir, geçen yılın KDV Mahsup fişini ister (dosyada bir kez; ikizde de yazılır). */
const kdvMahsup = once(elle("05.01", p => p.ok("KDV Mahsup", p.api.post(p.w("tax/vat-offset"), { month: "2026-11" }))));
const SUPHELI_HUCRELER = {
  A5: { ...HUCRELER.A5, supheli: ["3000: 700 / 500 / 0 / 1800 Şüpheli Alacakta"] },
  KISMI: { ...HUCRELER.KISMI, supheli: ["3000: 800 / 500 / 0 / 1700 Şüpheli Alacakta"] },
  // Geçen yıl kapanan kayıt (1.000) yeni yıl dosyasına taşınmaz, arşivdedir.
  IKI: { ...HUCRELER.IKI, arsivde: 1, supheli: ["1000: 1000 / 0 / 0 / 0 Tahsil Edildi", "2000: 400 / 400 / 0 / 1200 Şüpheli Alacakta"] },
  GUN: { ...HUCRELER.GUN, supheli: ["2000: 500 / 300 / 0 / 1200 Şüpheli Alacakta"] },
  TAMAM: { adim: [borcYaz("01.11", 1000), supheli("05.11", 1000), degersiz("10.11", 400), degersiz("15.01", 600)], supheli: ["1000: 0 / 1000 / 0 / 0 Değersiz Yazıldı"] },
  // 2.500 + 500 KDV; 3.000'in 1.000'i geçen yıl silindi: 600'ün payı 100.
  KDV: { adim: [kdvli("01.11", 2500, 20), supheli("05.11", 3000), degersiz("10.11", 1000), kdvMahsup], supheli: ["3000: 0 / 1000 / 0 / 2000 Şüpheli Alacakta"], pay: { 600: 100, 2000: 333.33 } },
  // İki kayıt: 900 KDV'siz 1.000'den; 800'ün 100'ü KDV'siz, 700'ü KDV'li (1.200) faturadan. Birincinin 100 Değersiz'i iki kez eklenirse ikincinin borcu kayar (100'ün payı 0 yerine 16,67).
  KDV3: { adim: [kdvli("01.11", 1000, 0), kdvli("02.11", 1000, 20), supheli("05.11", 900), supheli("06.11", 800), degersiz("10.11", 100)], supheli: ["900: 0 / 100 / 0 / 800 Şüpheli Alacakta", "800: 0 / 0 / 0 / 800 Şüpheli Alacakta"], pay: { 100: 0, 600: 83.33 } },
  // 1.000 + 200 KDV'li ve 1.000 KDV'siz fatura; 300 tahsil (KDV'liden), 500 Değersiz (KDV'liden 500, kalan 400) → 600'ün 400'ü KDV'liden (66,67), 200'ü KDV'sizden.
  KDV2: { adim: [kdvli("01.11", 1000, 20), kdvli("02.11", 1000, 0), supheli("05.11", 2200), tahsilat("06.11", 300), degersiz("10.11", 500)], supheli: ["2200: 300 / 500 / 0 / 1400 Şüpheli Alacakta"], pay: { 600: 66.67, 100: 16.67 } },
};
const supheliOku = async (p, C) => {
  const { records, summary } = await p.ok("şüpheli kayıtlar", p.api.get(p.w(`accounts/${C}/doubtful`)));
  const out = { satirlar: records.filter(row => row.remainingMinor || row.collectedMinor || row.writtenOffMinor || row.releasedMinor).map(row => `${row.amountMinor / 100}: ${row.collectedMinor / 100} / ${row.writtenOffMinor / 100} / ${row.releasedMinor / 100} / ${row.remainingMinor / 100} ${row.statusLabel}`), ozet: [summary.collectedMinor / 100, summary.writtenOffMinor / 100, summary.openMinor / 100], pay: {} };
  const acik = records.findLast(row => row.remainingMinor > 0);
  for (const tutar of [100, 600, 2000]) if (acik) out.pay[tutar] = (await p.ok("KDV payı", p.api.get(p.w(`accounts/${C}/doubtful/${acik.id}/write-off?date=2027-02-20&amount=${tutar}`)))).vatShareMinor / 100;
  return out;
};
const raporOku = async ({ p }) => {
  const { headers, footer } = await p.rapor("supheli-alacaklar", "from=2026-01-01&to=2027-12-31&doubtfulStatus=all");
  return ["Tahsil Edilen", "Değersiz", "Kalan"].map(ad => hucreKurus(footer[headers.indexOf(ad)]) / 100);
};
const supheliYurut = async (devirli, hucreler, option) => (await kos({ devirli, hucreler, option, okumalar: [SUBAT], raporlu: false, sonra: async x => ({ cari: await herCari(supheliOku)(x), rapor: await raporOku(x) }) })).ek;

describe("Geçen yılın Değersiz'i devirden sonra da Değersiz (ET-01)", () => {
  it("cari kartı, Şüpheli Alacaklar raporu, KDV payı = devredilmemiş ikiz", async () => {
    const [ikiz, devirli] = [await supheliYurut(false, SUPHELI_HUCRELER), await supheliYurut(true, SUPHELI_HUCRELER)];
    for (const [ad, r] of Object.entries({ ikiz, devirli })) {
      for (const [no, h] of Object.entries(SUPHELI_HUCRELER)) {
        assert.deepEqual(r.cari[no].satirlar, h.supheli.slice(ad === "devirli" ? h.arsivde || 0 : 0), `${ad} ${no}`);
        for (const [tutar, pay] of Object.entries(h.pay || {})) assert.equal(r.cari[no].pay[tutar], pay, `${ad} ${no}: ${tutar} TL'nin KDV payı`);
      }
      assert.deepEqual(r.rapor, [ad === "devirli" ? 2700 : 3700, 4300, 10900], `${ad}: raporun TOPLAM satırı`);
    }
    for (const [no, h] of Object.entries(SUPHELI_HUCRELER)) if (!h.arsivde) assert.deepEqual(devirli.cari[no], ikiz.cari[no], `${no}: devirli = ikiz`);
  });

  it("Sadece Bakiyeyi Aktar: aynı; geçmişi olmayan dosyada (2.5.5–2.5.7'nin o seçeneği) düşen tutarın hepsi Tahsil Edilen'de kalır", async () => {
    const r = await kos({ devirli: true, hucreler: { A5: SUPHELI_HUCRELER.A5 }, option: "sadece-bakiye", okumalar: [SUBAT], raporlu: false, sonra: async x => {
      const yeni = (await herCari(supheliOku)(x)).A5.satirlar;
      const db = new DatabaseSync(x.dosya);
      db.exec("DELETE FROM devir_history");
      db.close();
      return { yeni, gecmissiz: (await herCari(supheliOku)(x)).A5.satirlar };
    } });
    assert.deepEqual(r.ek, { yeni: SUPHELI_HUCRELER.A5.supheli, gecmissiz: ["3000: 1200 / 0 / 0 / 1800 Şüpheli Alacakta"] });
  });
});
