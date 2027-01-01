// 2.5.8 S-258-57 (12, 13) = A; S-KD3-3 = a (devirli = devirsiz) — geçen yılın kayıtları yeni yılın Mahsup Et penceresinde ve fatura kartında.
//   12  Devrin adsız satırı ("Borç Yaz · 200") aday değildir: Aralık'ta satıcıya geri verilen malın ya da fazla ödenen paranın kalanı; devredilmemiş dosyada da aday değildir.
//   ET-57 (S-258-14 = A)  Geçen yıl parayla kapanmış Borç / Alacak Yaz ile mahsupta kilitli yıla sığmayan kısım, ikinci yıl devrinden sonra da Vade Takip, Zil ve Nakit Akışı'ndadır.
//   13  Mahsubun fatura kartındaki adı geçen yılın belgesinin adıdır ("Mahsup · Alış A-12"), "Alacak Yaz 01.01.2027 (Devir: A-12 …)" değil.
// "NASIL BOZULUR?": Borç Yaz'ın bir kısmı şüphelide (devir onu iki satıra ayırır: aynı borç iki kez seçilir, 3.600 borca 6.600 mahsup) · tamamı şüphelide · belge 31.12'de başka belgeyle netleşmiş (satırı yok) ·
//   mahsup devirden önce, Ocak'ta yazılmış · geçen yılın satışı, bu yılın alışıyla.
// DERS 59 — HANGİ YANLIŞ KOD GEÇERDİ? Yalnız iade belgesini ayıklayan kod FAZLA hücresinde, devrin bütün cari satırlarını ayıklayan kod BORÇ YAZ'da, adı yalnız devir satırından okuyan kod NET ve NETAY'da kırılır.
import assert from "node:assert/strict";
import { describe, test } from "node:test";
import { alis, borcYaz, devret, elle, fatura, g, iade, kos, odeme, once, supheli, tahsilat } from "./fixtures/ikiz-255-ortak.mjs";

const alacakYaz = (gun, tutar) => elle(gun, (p, o) => p.kayit(o.C, "credit", tutar, g(gun)));
const parcaliAlis = (gun, tutar) => elle(gun, async (p, o) => { o.f.push(await p.fatura(o.C, g(gun), tutar / 10, { rest: "open" }, { kind: "purchase", fiyat: 10 })); });
const adaylar = async (p, o) => {
  const { invoices, entries } = await p.ok("Mahsup Et", p.api.get(p.w(`invoices/${o.f.at(-1).id}/offsets`)));
  return [...invoices.map(row => ({ tip: "invoice", id: row.id, ad: `${row.kindLabel} ${row.displayNo}`, kalan: row.open })), ...entries.map(row => ({ tip: "entry", id: row.id, ad: row.label.endsWith("Yaz") ? `${row.label} ${row.date}` : row.label, kalan: row.left }))];
};
/** Son belge, listesindeki tek adayla mahsup edilir. */
const mahsup = (gun, tutar) => elle(gun, async (p, o) => {
  const [aday] = await adaylar(p, o);
  await p.mahsup(o.f.at(-1).id, aday.tip, aday.id, tutar, g(gun));
});
const [YENI_ALIS, YENI_SATIS] = [alis("08.01", 9000), fatura("08.01", 9000)];
// adaylar: Ocak belgesinin listesi — [ad, kalan]; belge adında numara yerine "#".
const ADAY = {
  IADE: { adim: [parcaliAlis("05.12", 500), odeme("06.12", 500), iade("10.12", 0, 200), YENI_ALIS], adaylar: [] },
  FAZLA: { adim: [alis("05.12", 500), odeme("06.12", 700), YENI_ALIS], adaylar: [] },
  BORC: { adim: [borcYaz("05.12", 300), YENI_ALIS], adaylar: [["Borç Yaz 2026-12-05", 300]] },
  BORCSUPHELI: { adim: [borcYaz("01.11", 3600), tahsilat("02.11", 50), supheli("10.11", 3000), YENI_ALIS], adaylar: [["Borç Yaz 2026-11-01", 3600]] },
  BORCTAMAMI: { adim: [borcYaz("01.11", 3600), supheli("10.11", 3600), YENI_ALIS], adaylar: [["Borç Yaz 2026-11-01", 3600]] },
  SATIS: { adim: [fatura("01.11", 3600, "15.11"), supheli("10.11", 3000), YENI_ALIS], adaylar: [["Satış Faturası #", 3600]] },
  ALACAK: { adim: [alacakYaz("05.12", 300), YENI_SATIS], adaylar: [["Alacak Yaz 2026-12-05", 300]] },
  ALIS: { adim: [alis("05.12", 500), YENI_SATIS], adaylar: [["Alış Faturası #", 500]] },
};
// ad: Ocak faturasının kartındaki mahsup satırı; devredilmemiş dosyada elle yazılan satırın açıklaması da görünür.
const AD = {
  ALIS: { adim: [alis("10.12", 500, "20.12"), fatura("08.01", 900, "20.01"), mahsup("09.01", 300)], ad: "Mahsup · Alış #" },
  SATIS: { adim: [fatura("10.12", 500, "20.12"), alis("08.01", 900, "20.01"), mahsup("09.01", 300)], ad: "Mahsup · Satış #" },
  ALACAK: { adim: [alacakYaz("10.12", 500), fatura("08.01", 900, "20.01"), mahsup("09.01", 300)], ad: "Mahsup · Alacak Yaz 10.12.2026" },
  NET: { adim: [alis("10.12", 500, "20.12"), fatura("11.12", 500, "21.12"), once(fatura("05.01", 900, "20.01")), once(mahsup("05.01", 300))], ad: "Mahsup · Alış #" },
  NETAY: { adim: [alacakYaz("10.12", 500), fatura("11.12", 500, "21.12"), once(fatura("05.01", 900, "20.01")), once(mahsup("05.01", 300))], ad: "Mahsup · Alacak Yaz 10.12.2026" },
};
// satirlar: iki devirden sonra vadesi geçmiş kalemler — yeni belgeden kalan 200 ve mahsup günüyle kesilen 200.
const KESILEN = {
  BORC: { adim: [borcYaz("01.12", 500), tahsilat("25.12", 500), alis("09.02", 400, "13.02"), mahsup("14.02", 200)], yon: "out", bakiye: -400 },
  ALACAK: { adim: [alacakYaz("01.12", 500), odeme("25.12", 500), fatura("09.02", 400, "13.02"), mahsup("14.02", 200)], yon: "in", bakiye: 400 },
};
const numarasiz = (ad, o) => o.f.reduce((metin, f) => (f.no ? metin.replace(f.no, "#") : metin), ad);
/** Belge numaraları devirden önce okunur (geçen yılın faturası sonra arşivdedir). */
const noOku = elle("30.12", async (p, o) => { for (const f of o.f) f.no = (await p.ok("fatura", p.api.get(p.w(`invoices/${f.id}`)))).number; });
const oku = (devirli, hucreler, sonra) => kos({ devirli, okumalar: ["2027-01-20"], raporlu: false, sonra, hucreler: Object.fromEntries(Object.entries(hucreler).map(([no, h]) => [no, { adim: [...h.adim, noOku] }])) });

describe("Mahsup Et'te geçen yılın kayıtları", { concurrency: false }, () => {
  test("aday listesi devredilmemiş dosyadakiyle aynı: iade belgesi ve fazla ödeme çıkmaz, şüphelideki Borç Yaz bir kez çıkar", { timeout: 300_000 }, async () => {
    for (const devirli of [false, true]) {
      const { ek } = await oku(devirli, ADAY, async ({ p, O }) => {
        const out = {};
        for (const [no, o] of Object.entries(O)) out[no] = (await adaylar(p, o)).map(({ ad, kalan }) => [numarasiz(ad, o), kalan]);
        return out;
      });
      for (const [no, { adaylar: beklenen }] of Object.entries(ADAY)) assert.deepEqual(ek[no], beklenen, `${devirli ? "devirli" : "devredilmemiş"} ${no}`);
    }
  });
  test("fatura kartında mahsubun adı geçen yılın belgesidir", { timeout: 300_000 }, async () => {
    for (const devirli of [false, true]) {
      const { ek } = await oku(devirli, AD, async ({ p, O }) => {
        const out = {};
        for (const [no, o] of Object.entries(O)) out[no] = (await p.ok("fatura", p.api.get(p.w(`invoices/${o.f.at(-1).id}`)))).closers.map(row => [numarasiz(row.label, o).replace(/ \(credit 500\)$/, ""), row.amount]);
        return out;
      });
      for (const [no, { ad }] of Object.entries(AD)) assert.deepEqual(ek[no], [[ad, 300]], `${devirli ? "devirli" : "devredilmemiş"} ${no}`);
    }
  });
  test("kilitli yıla sığmayan kısım ikinci devirden sonra da vade listelerinde", { timeout: 300_000 }, async () => {
    for (const devirli of [false, true]) {
      const { ek } = await kos({ devirli, hucreler: KESILEN, okumalar: ["2027-02-20"], raporlu: false, sonra: async ({ p, O, side, company, s }) => {
        s.gun("2028-01-05");
        if (devirli) await devret(side.api, company, "2027-12-31");
        else await p.kilit("2027-12-31");
        const aralik = "from=2026-01-01&to=2029-12-31";
        const nakit = await p.ok("Nakit Akışı", p.api.get(p.w(`overview/nakit-akisi?${aralik}`)));
        const ekranlar = {
          "Vade Takip": (await p.ok("Vade Takip", p.api.get(p.w(`overview/vade-takip?${aralik}`)))).rows,
          Zil: (await p.ok("Zil", p.api.get(p.w("dues")))).items,
          "Nakit Akışı": [...nakit.overdue, ...nakit.rows],
        };
        const out = {};
        for (const [no, o] of Object.entries(O)) out[no] = {
          bakiye: (await p.oku(o.C)).bakiye / 100,
          ...Object.fromEntries(Object.entries(ekranlar).map(([ad, rows]) => [ad, rows.filter(row => (row.party || row.person) === o.ad).map(row => [row.date || row.dueDate, row.direction, row.amount]).sort()])),
        };
        return out;
      } });
      for (const [no, { yon, bakiye }] of Object.entries(KESILEN)) {
        const satirlar = [["2027-02-13", yon, 200], ["2027-02-14", yon, 200]];
        assert.deepEqual(ek[no], { bakiye, "Vade Takip": satirlar, Zil: satirlar, "Nakit Akışı": satirlar }, `${devirli ? "devirli" : "devredilmemiş"} ${no}`);
      }
    }
  });
});
