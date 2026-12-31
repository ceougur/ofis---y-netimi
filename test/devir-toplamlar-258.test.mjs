// 2.5.8 ET-03, ET-01 (S-258-13 = A): yıl sonu devrinden sonra şüpheli alacağı olan carinin ekrandaki toplamları, aynı işlemleri devredilmeden yaşamış ikiziyle aynıdır.
// Beklenen sayılar adımlardan ELLE hesaplandı (TL): Borç = yazılan borçların, Alacak = tahsilat + Değersiz'in toplamı; şüpheliye alma ve çıkarma ekstrede satır değildir.
//
// Nasıl bozulur? (testler bu listeden) kısmî tahsilat · Şüpheliden Çıkar, yeniden al · iki kayıt · Değersiz ile tahsilat aynı gün · iptal edilmiş fatura · Ocak'ta kalan da
// Değersiz · ikinci devir · "Sadece Bakiyeyi Aktar".
// Hangi yanlış kod geçerdi? Yalnız açık şüpheliyi düşen → COZ (çıkarılan 700 fazla kalır). 128'in borcunu düşen → ikinci devir. Yalnız kartı düzelten → Cari Listesi ve
// ekstre raporu.
import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { boot } from "./banka-210-ortak.mjs";
import { SUBAT, borcYaz, devret, elle, fatura, g, kos, supheli, supheliyiCoz, tahsilat } from "./fixtures/ikiz-255-ortak.mjs";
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
};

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

  it("Sadece Bakiyeyi Aktar: tek satır düzeni değişmez (açık 550 + şüpheli 2.500; Ocak tahsilatı 700)", async () => {
    assert.deepEqual(await yurut(true, { A5: HUCRELER.A5 }, toplamlar, "sadece-bakiye"), { A5: ucu("3050/700", 2350) });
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
      await p.mutabakat("ikinci devir");
    } finally {
      await side.server.close();
    }
  });
});
