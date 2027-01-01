// 2.5.8 ET-03, ET-01 (S-258-13 = A): yıl sonu devrinden sonra şüpheli alacağı olan carinin ekrandaki toplamları, aynı işlemleri devredilmeden yaşamış ikiziyle aynıdır.
// Beklenen sayılar adımlardan ELLE hesaplandı (TL): Borç = yazılan borçların, Alacak = tahsilat + Değersiz'in toplamı; şüpheliye alma ve çıkarma ekstrede satır değildir.
//
// Nasıl bozulur? (testler bu listeden) kısmî tahsilat · Şüpheliden Çıkar, yeniden al · iki kayıt · Değersiz ile tahsilat aynı gün · iptal edilmiş fatura · Ocak'ta kalan da
// Değersiz · ikinci devir · "Sadece Bakiyeyi Aktar".
// Hangi yanlış kod geçerdi? Yalnız açık şüpheliyi düşen → COZ (çıkarılan 700 fazla kalır). 128'in borcunu düşen → ikinci devir. Yalnız kartı düzelten → Cari Listesi ve
// ekstre raporu. Yalnız raporu düzelten → kart da okunur. Düşen her tutarı Değersiz sayan → KISMI ve IKI'de tahsilat var. Geçen yılın Değersiz'ini KDV payı hesabına iki kez katan → KDV2.
import assert from "node:assert/strict";
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { DatabaseSync } from "node:sqlite";
import { after, describe, it } from "node:test";
import { boot, pdfText, xlsxSheets } from "./banka-210-ortak.mjs";
import { bitir, yenileBaslat } from "./fixtures/d4c2-yenile-ortak.mjs";
import { DEVIR_GUNU, SUBAT, alis, borcYaz, devret, elle, fatura, faturaya, g, iade, karttan, kos, odeme, once, parcaliFatura, supheli, supheliyiCoz, tahsilat, taksitliFatura } from "./fixtures/ikiz-255-ortak.mjs";
import { hucreKurus, islemler, kurus, saat } from "./fixtures/para-254-ortak.mjs";
import { bootVersion, tagsAvailable } from "./guvenilirlik/surumler.mjs";
import { removeTestDir } from "./helpers.mjs";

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

// ---------- ET-02: ana sayfadaki Fatura kutusu ve Faturalar'ın Açık Bakiye / Vadesi Geçmiş'i geçen yıldan devreden açık faturaları da sayar ----------
// Nasıl bozulur? her sekme × ödeme durumu × cari × tarih × arama × belge türü · taksitli fatura (kalem yok, kartı var) · Mevcut Borç kartına alınmış kısım · yeni yılda tahsilat ve iade · karşı yönlü
// iki belge · şüpheli · taslak · Devri Yenile · ikinci devir (kalemin yılı belgenin yılı değil) · önceki sürümlerin devrettiği dosya.
// Hangi yanlış kod geçerdi? Taksitliyi unutan → TK. Mevcut Borç kartındaki payı düşmeyen → MB. Alışı satışa katan → NET, AL. Gecikmişi yalnız geçen taksitle sayan → TK (800'ün 200'ü).
// Aramada yalnız no'ya bakan → ARA. İadeyi fatura gibi süzen → PS, PA. Karttaki payı kısmi ödeme sayan → MBY. 31.12'deki açığı sayan → K2, IAD, BA. Taslağı sayan → YENI. İadenin alacağını fatura açığı sayan → SI.
const satis = (gun, ad, tutar, ek = {}) => elle(gun, async (p, o) => {
  o.f.push(await p.ok("fatura", p.api.post(p.w("invoices"), { kind: "sale", accountId: o.C, issueDate: g(gun), lines: [{ name: ad, qty: 1, unitPrice: tutar, discountRate: 0, vatRate: 0 }], payment: { cash: [], cheques: [], endorse: [], rest: "open" }, force: true, ...ek })));
});
const pesinatli = (gun, pesin) => elle(gun, (p, o) => p.fatura(o.C, g(gun), 90, { cash: [{ amount: pesin, method: "cash" }], rest: "installments", installments: { count: 2, firstDue: g("10.01"), everyMonths: 1 } }, { fiyat: 10 }));
const pesin = (gun, kind) => elle(gun, async (p, o) => { o.f.push(await p.fatura(o.C, g(gun), 50, { cash: [{ amount: 500, method: "cash" }], rest: "none" }, { fiyat: 10, kind })); });
const borcuKarta = (gun, tutar) => elle(gun, (p, o) => p.borcKarti(o.C, g(gun), tutar, 3, g("10.01")));
// 20.01.2027'de elle beklenen "açık/vadesi geçmiş": s satış, a alış; taksitli: Açık Faturalar raporunda olmayan (Taksit Kartları'nda izlenen) kısım.
const FATURALAR = {
  K1: { adim: [fatura("01.11", 1400, "01.12")], s: "1400/1400" },
  K2: { adim: [fatura("05.11", 1000, "05.03"), once(tahsilat("10.12", 300)), tahsilat("08.01", 100)], s: "600/0" },
  K3: { adim: [fatura("05.11", 500, "05.12"), fatura("06.11", 700, "20.01"), tahsilat("08.01", 600)], s: "600/0" },
  AL: { adim: [alis("01.11", 650, "01.12")], a: "650/650" },
  AL2: { adim: [alis("01.11", 400, "05.03"), once(odeme("10.12", 150))], a: "250/0" },
  TK: { adim: [taksitliFatura("01.12", 900, 3, "10.01"), once(karttan("20.12", 0, 100))], s: "800/800", taksitli: 800 },
  TK2: { adim: [taksitliFatura("01.12", 900, 3, "10.03")], s: "900/0", taksitli: 900 },
  TKP: { adim: [pesinatli("01.12", 300)], s: "600/600", taksitli: 600 },
  TKI: { adim: [taksitliFatura("01.12", 900, 3, "10.01"), once(iade("04.01", 0, 200)), iade("08.01", 0, 100)], s: "600/0", taksitli: 600 },
  NET: { adim: [fatura("01.11", 900, "01.12"), alis("02.11", 500, "02.12")], s: "900/900", a: "500/500" },
  MB: { adim: [fatura("01.11", 900, "01.12"), once(borcuKarta("10.12", 300))], s: "600/600" },
  MBY: { adim: [fatura("01.11", 900, "05.03"), borcuKarta("08.01", 300)], s: "600/0" },
  SU: { adim: [fatura("01.11", 1000, "01.12"), once(supheli("05.12", 400))], s: "1000/1000" },
  YENI: { adim: [fatura("01.11", 300, "01.12"), fatura("07.01", 250, "10.01"), satis("07.01", "Taslak", 777, { status: "draft" })], s: "550/550" },
  IAD: { adim: [parcaliFatura("01.11", 600, "01.12"), iade("08.01", 0, 200)], s: "400/400" },
  SI: { adim: [parcaliFatura("01.11", 500, "01.12"), once(tahsilat("05.11", 500)), once(iade("10.12", 0, 200))] },
  // Peşin satışın ve peşin alışın açık iadesi: İade sekmesinde açık, ödeme durumu süzgeçlerine ve vadesi geçmişe girmez.
  PS: { adim: [pesin("01.11", "sale"), once(iade("10.12", 0, 200))], i: "200/0", borc: 200 },
  PA: { adim: [pesin("01.11", "purchase"), once(iade("10.12", 0, 200))], i: "200/0", alacak: 200 },
  BA: { adim: [fatura("01.11", 500, "01.12"), fatura("02.11", 600, "02.12"), faturaya("08.01", 1, 600)], s: "500/500" },
  ARA: { adim: [satis("01.11", "Meşe Masa", 1100, { note: "Çankaya şantiyesi", orderNo: "SIP-77" }), satis("02.11", "Dolap", 90)], s: "1190/1190" },
};
const DURUMLAR = ["", "open", "overdue", "partial", "unpaid", "paid"];
const SUZGECLER = [
  ...["", "sale", "purchase", "returns", "all", "drafts", "cancelled"].flatMap(tab => DURUMLAR.map(pay => ({ tab, pay }))),
  ...[["2027-01-01", "2027-12-31"], ["2026-11-01", "2026-11-30"], ["2026-12-01", "2026-12-31"], ["2026-11-02", ""], ["", "2026-11-01"]].flatMap(([from, to]) => ["", "open"].map(pay => ({ tab: "all", from, to, pay }))),
  ...["masa", "dolap", "SIP-77", "çankaya", "cari k", "Cari TK", "FIS2026", "yok böyle"].flatMap(q => ["", "overdue"].map(pay => ({ tab: "all", q, pay }))),
  { tab: "sale", profile: "KAGIT" }, { tab: "all", profile: "EARSIVFATURA" },
];
const tl = value => kurus(value) / 100;
/** Pencerenin göstergeleri: "Açık Bakiye/Vadesi Geçmiş" (+ açık belge adedi). */
async function gosterge(p, suzgec) {
  const d = await p.ok("Faturalar", p.api.get(p.w(`invoices?${new URLSearchParams({ ...suzgec, limit: "1" })}`)));
  const [acik, gecmis] = ["open", "overdue"].map(ad => tl(d.totals[ad] + (d.carried?.[ad] || 0)));
  return ["open", "overdue"].includes(suzgec.pay) ? `${acik}/${gecmis} ${d.total + (d.carried?.count || 0)} belge` : `${acik}/${gecmis}`;
}
async function faturaOku(p, O) {
  const suzgecler = {};
  for (const suzgec of SUZGECLER) suzgecler[JSON.stringify(suzgec)] = await gosterge(p, suzgec);
  const cariler = {};
  for (const [no, o] of Object.entries(O)) for (const tab of ["sale", "purchase", "returns", "all"]) for (const pay of DURUMLAR) cariler[`${no}|${tab}|${pay}`] = await gosterge(p, { tab, pay, account: o.C });
  return { suzgecler, cariler, rapor: Object.fromEntries((await p.rapor("acik-faturalar")).summary) };
}
/** Elle beklenen: cari cari, bütün satışların toplamı ve Açık Faturalar raporu (taksitli olanlar Taksit Kartları'ndadır). */
function elleDenetle(r, ad) {
  const ekle = (toplam, deger) => (deger || "0/0").split("/").map((n, i) => toplam[i] + Number(n));
  let [satisToplam, alisToplam, alacak, borc] = [[0, 0], [0, 0], 0, 0];
  for (const [no, h] of Object.entries(FATURALAR)) {
    assert.equal(r.cariler[`${no}|sale|`], h.s || "0/0", `${ad} ${no}: satış`);
    assert.equal(r.cariler[`${no}|purchase|`], h.a || "0/0", `${ad} ${no}: alış`);
    assert.equal(r.cariler[`${no}|returns|`], h.i || "0/0", `${ad} ${no}: iade`);
    [satisToplam, alisToplam, alacak, borc] = [ekle(satisToplam, h.s), ekle(alisToplam, h.a), alacak + (h.alacak || 0) - (h.taksitli || 0), borc + (h.borc || 0)];
  }
  const kutu = r.suzgecler[JSON.stringify({ tab: "sale", pay: "open" })];
  assert.equal(kutu.split(" ")[0], satisToplam.join("/"), `${ad}: Fatura kutusu`);
  assert.equal(r.suzgecler[JSON.stringify({ tab: "purchase", pay: "" })], alisToplam.join("/"), `${ad}: Alış sekmesi`);
  assert.equal(hucreKurus(r.rapor["Açık Alacak"]) / 100, satisToplam[0] + alacak, `${ad}: kutu − taksitliler + alıştan iadeler = Açık Faturalar raporu`);
  assert.equal(hucreKurus(r.rapor["Açık Borç"]) / 100, alisToplam[0] + borc, `${ad}: Açık Borç`);
}

describe("Devreden açık faturalar Fatura kutusunda ve Faturalar'da sayılır (ET-02)", () => {
  it("kutu = pencere = Açık Faturalar raporu; her süzgeçte devredilmemiş ikizle aynı; Devri Yenile ve ikinci devirden sonra da", { timeout: 600_000 }, async () => {
    const dizi = async devirli => {
      const out = {};
      await kos({ devirli, hucreler: FATURALAR, okumalar: [], raporlu: false, sonra: async ({ p, O, side, company, s }) => {
        s.gun("2027-01-20");
        out.ocak = await faturaOku(p, O);
        s.gun("2027-03-20");
        if (devirli) assert.equal((await bitir(side.api, await yenileBaslat(side.api, company))).state, "done", "Devri Yenile");
        out["Devri Yenile, 20 Mart"] = await faturaOku(p, O);
        s.gun("2028-01-05");
        // Kaydedilmemiş taslak yıl sonu devrini durdurur.
        await p.ok("taslağı sil", p.api.del(p.w(`invoices/${O.YENI.f[2].id}`)));
        if (devirli) await devret(side.api, company, "2027-12-31");
        else await p.kilit("2027-12-31");
        out["ikinci devir"] = await faturaOku(p, O);
      } });
      return out;
    };
    const [ikiz, devirli] = [await dizi(false), await dizi(true)];
    elleDenetle(ikiz.ocak, "ikiz");
    elleDenetle(devirli.ocak, "devirli");
    for (const an of Object.keys(ikiz)) assert.deepEqual(devirli[an], ikiz[an], `${an}: devirli = ikiz`);
    assert.equal(devirli.ocak.suzgecler[JSON.stringify({ tab: "all", q: "SIP-77", pay: "" })], "1100/1100", "arşivdeki belgenin sipariş no'su aranır");
  });

  it("Daha Fazla Göster'de sayı kaybolmaz; satırlar, Toplam ve KDV değişmez; PDF ve Excel özeti; Kapatılacak Fatura'nın yanıtında yok", { timeout: 300_000 }, async () => {
    const { ek } = await kos({ devirli: true, hucreler: { K1: FATURALAR.K1, YENI: FATURALAR.YENI, TK: FATURALAR.TK }, okumalar: [], raporlu: false, sonra: async ({ p, O, s }) => {
      s.gun("2027-01-20");
      const oku = suzgec => p.ok("Faturalar", p.api.get(p.w(`invoices?${new URLSearchParams(suzgec)}`)));
      const indir = async ad => (await p.api.raw("GET", p.w(`invoices/${ad}?tab=sale`))).buffer;
      const { totals, carried, total } = await oku({ tab: "sale", limit: "1" });
      const ikinci = await oku({ tab: "sale", limit: "1", offset: "1" });
      const secici = await oku({ tab: "all", status: "issued", pay: "open", side: "sale", account: O.K1.C });
      const { Özet: ozet } = xlsxSheets(await indir("export.xlsx"));
      return { toplam: [total, totals.payable, totals.vat, totals.open], carried, ikinci: ikinci.carried, secici: secici.carried, pdf: pdfText(await indir("liste.pdf")).replace(/\s+/g, " "), ozet: ozet?.slice(1) };
    } });
    assert.deepEqual(ek.toplam, [1, 250, 0, 250], "bu yılın belgesi");
    assert.deepEqual(ek.carried, { count: 3, open: 2500, overdue: 2500, planned: 1 }, "1.400 + 300 + 800");
    assert.deepEqual([ek.ikinci, ek.secici], [undefined, undefined]);
    assert.match(ek.pdf, /Geçen Yıldan Devreden Açık.{0,40}2\.500,00/);
    assert.deepEqual(ek.ozet, [["Açık (Listedeki Faturalar)", 250], ["Geçen Yıldan Devreden Açık", 2500], ["Açık Bakiye", 2750]]);
  });

  // BİLİNEN SINIR: faturanın 300'ünü kartın devirden ÖNCE aldığı yeni yıl dosyasında yazmaz; Ödenmedi süzgecindeki fatura Kısmi Ödendi'de sayılır (Açık Faturalar raporunun "Kısmi"si gibi). Tutar aynıdır.
  it("vadesi gelmemiş faturanın bir kısmını geçen yıl Mevcut Borç kartı almış: tutar aynı, yalnız Ödenmedi / Kısmi Ödendi ayrımı ayrı", { timeout: 300_000 }, async () => {
    const oku = async devirli => (await kos({ devirli, hucreler: { MBV: { adim: [fatura("01.11", 900, "05.03"), once(borcuKarta("10.12", 300))] } }, okumalar: [], raporlu: false, sonra: async ({ p }) => Promise.all(["", "open", "unpaid", "partial"].map(pay => gosterge(p, { tab: "sale", pay }))) })).ek;
    assert.deepEqual(await oku(false), ["600/0", "600/0 1 belge", "600/0", "0/0"], "ikiz");
    assert.deepEqual(await oku(true), ["600/0", "600/0 1 belge", "0/0", "600/0"], "devirli");
  });

  for (const surum of ["v2.5.5", "v2.5.6", "v2.5.7"]) {
    it(`${surum} koduyla devredilmiş dosya: güncellemeden hemen sonra ve Devri Yenile'den sonra aynı sayılar`, { skip: tagsAvailable([surum]) ? false : `${surum} etiketi yok`, timeout: 600_000 }, async () => {
      const kok = mkdtempSync(path.join(tmpdir(), "et02-eski-"));
      after(() => removeTestDir(kok));
      const dizin = { dataDir: path.join(kok, "data"), backupDir: path.join(kok, "backups") };
      const hucreler = Object.fromEntries(["K1", "AL", "TK", "NET", "MB", "ARA", "SU"].map(no => [no, FATURALAR[no]]));
      const O = {};
      const s = saat("2026-09-01");
      let company = "";
      const eski = await bootVersion(surum, { ...dizin, now: s.now, env: { HUKUK_LICENSE_URL: "http://127.0.0.1:9" } });
      try {
        const api = await eski.login();
        company = (await api.post("/api/companies", { name: "Eski Devir" })).data.company.id;
        const p = islemler(api, company);
        for (const no in hucreler) O[no] = { ad: `Cari ${no}`, k: [], f: [], C: await p.cari(`Cari ${no}`) };
        for (const gun of [...new Set(Object.values(hucreler).flatMap(h => h.adim.map(([adimGunu]) => adimGunu)))].sort()) {
          s.gun(gun);
          for (const [no, h] of Object.entries(hucreler)) for (const [adimGunu, f] of h.adim) if (adimGunu === gun) await f(p, O[no]);
        }
        s.gun(DEVIR_GUNU);
        await devret(api, company);
      } finally {
        await eski.close();
      }
      const yeni = saat("2027-01-20");
      const side = await boot({ ...dizin, now: yeni.now });
      try {
        const p = islemler(side.api, company);
        const oku = async ad => {
          for (const [no, h] of Object.entries(hucreler)) for (const [tab, deger] of [["sale", h.s], ["purchase", h.a]]) assert.equal(await gosterge(p, { tab, pay: "", account: O[no].C }), deger || "0/0", `${ad} ${no} ${tab}`);
          assert.equal(await gosterge(p, { tab: "sale", pay: "open" }), "5890/5890 7 belge", `${ad}: Fatura kutusu`);
          assert.equal(await gosterge(p, { tab: "sale", pay: "", q: "masa" }), "1100/1100", `${ad}: arama`);
        };
        await oku("güncelleme");
        const son = await bitir(side.api, await yenileBaslat(side.api, company));
        assert.equal(son.state, "done", JSON.stringify(son.nedenler || son).slice(0, 600));
        await oku("Devri Yenile");
      } finally {
        await side.server.close();
      }
    });
  }
});
