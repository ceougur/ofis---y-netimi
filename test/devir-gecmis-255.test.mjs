// 2.5.5 para-1 (docs/devir/2.5.5-DEVAM/para-1-girdi.md §5; S-KD3-3 = a, KULLANICI) — devredilmiş dosyada müşterinin borç sırası hiç devredilmemiş ikizininkiyle AYNIDIR.
// Beklenenler ELLE hesaplıdır (iş emrinin tablosu), her hücre iki dosyada koşar ve ikisi de o sayıya eşit olur. Biçim: Gecikmiş 20.01 / 20.02 · kart kalanları taksit taksit (TL).
// DERS 59 — hangi yanlış kod hangi hücrede kırmızı: tablonun 'Yanlış kod ne verir' sütunu `yanlis` alanındadır; eski kodda okunan sayı da odur.
import assert from "node:assert/strict";
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { after, before, describe, it } from "node:test";
import { DatabaseSync } from "node:sqlite";
import { bitir, yenileBaslat } from "./fixtures/d4c2-yenile-ortak.mjs";
import { boot } from "./banka-210-ortak.mjs";
import { liveOf } from "./fixtures/devir-d4c1-ortak.mjs";
import { islemler, kapanissiz, kartSatiriTutar, saat } from "./fixtures/para-254-ortak.mjs";
import { bootVersion, tagsAvailable } from "./guvenilirlik/surumler.mjs";
import { removeTestDir } from "./helpers.mjs";
import { __devirUygulamaTest } from "../server/routes/devir.mjs";
import {
  DEVIR_GUNU, OCAK, SON_GUN, SUBAT, alis, borcKarti, borcYaz, cek, dagit, devret, elle, fatura, faturaya, g, gorunum, iade, karsiliksiz, kart, kartiKapat, karttan, kos, once, ozet, parcaliFatura, sorgu, supheli, supheliyiCoz, tahsilat, taksitIadesi, taksite, taksitliFatura,
} from "./fixtures/ikiz-255-ortak.mjs";

const P01 = [kart("01.12", 3, 300, "01.02"), taksite("10.12", 0, 3, 300)];
// beklenen: [Gecikmiş 20.01, 20.02, kart kalanları].
const HUCRELER = {
  P01: { ad: "üçüncü taksite yazılmış tahsilat", adim: P01, beklenen: [0, 300, "300,300,0"], yanlis: "0/0 · 0,300,300" },
  P02: { ad: "P01 + 10.01 birinci taksite 300", adim: [...P01, taksite("10.01", 0, 1, 300)], beklenen: [0, 0, "0,300,0"], yanlis: "409 'Seçilen 1. taksit ödendi'" },
  P03: { ad: "taksite kısmi tahsilat, birinciye tahsilat, Taksit İadesi", adim: [kart("01.12", 3, 300, "10.01"), taksite("10.12", 0, 3, 200), taksite("08.01", 0, 1, 300), taksitIadesi("12.01", 0, 100)], beklenen: [0, 300, "0,300,200"], yanlis: "0/200 · 0,200,300" },
  P04: { ad: "bağsız tahsilat, ikinciye tahsilat, Taksit İadesi", adim: [kart("01.12", 3, 300, "10.01"), tahsilat("10.12", 300), taksite("08.01", 0, 2, 300), taksitIadesi("12.01", 0, 100)], beklenen: [0, 100, "0,100,300"], yanlis: "100/100 · 100,0,300" },
  P05: { ad: "bağsız tahsilat, kart yeni yılda ileri dağıtılır", adim: [kart("01.12", 1, 300, "10.01"), fatura("05.12", 200, "15.01"), tahsilat("20.12", 300), dagit("06.01", 0, 1, "01.03")], beklenen: [0, 0, "200"], yanlis: "200/200 · 0" },
  P06: { ad: "üç kart, ilk kart ileri dağıtılır", adim: [kart("01.11", 1, 200, "10.01"), kart("05.11", 1, 300, "01.02"), tahsilat("10.11", 350), kart("20.11", 1, 400, "15.01"), dagit("06.01", 0, 1, "01.03")], beklenen: [400, 400, "150 / 0 / 400"], yanlis: "400/550 · 0 / 150 / 400" },
  P07: { ad: "aynı günün üç borcu, şüpheli, bağsız tahsilat", adim: [fatura("01.11", 300, "15.01"), kart("01.11", 1, 300, "15.01"), kart("01.11", 1, 300, "15.01"), supheli("28.12", 350), tahsilat("12.01", 200)], beklenen: [550, 550, "300 / 300"], yanlis: "kart 100 / 300" },
  P08: { ad: "şüpheli, kart ileri dağıtılır", adim: [fatura("20.11", 200, "10.01"), kart("01.12", 1, 300, "05.01"), supheli("28.12", 170), dagit("06.01", 0, 1, "01.03")], beklenen: [30, 30, "300"], yanlis: "200/200" },
  P10: { ad: "iki kart, bağsız tahsilat, ikinci kart ileri, karttan tahsilat", adim: [kart("01.11", 1, 200, "15.12"), kart("05.11", 2, 150, "10.01"), karttan("10.12", 0, 200), fatura("20.12", 150, "12.01"), tahsilat("28.12", 100), dagit("06.01", 1, 1, "01.03"), karttan("08.01", 1, 250)], beklenen: [50, 50, "0 / 50"], yanlis: "100/100 · 0 / 0" },
  P12: { ad: "üçüncü taksite tahsilat, şüpheli konur ve yeni yılda çıkarılır", adim: [kart("01.12", 3, 300, "10.01"), taksite("10.12", 0, 3, 300), supheli("28.12", 300), supheliyiCoz("08.01")], beklenen: [300, 600, "300,300,0"], yanlis: "0/300 · 0,300,300" },
  P13: { ad: "kapanmış fatura, devirden önce yazılmış bağlı tahsilat, ikinci taksite tahsilat", adim: [fatura("10.11", 300, "10.12"), tahsilat("12.12", 300), borcYaz("15.12", 200), fatura("16.12", 300, "08.01"), kart("17.12", 3, 100, "10.01"), taksite("20.12", 0, 2, 100), once(faturaya("05.01", 1, 200)), tahsilat("09.01", 250)], beklenen: [150, 150, "100,0,100"], yanlis: "50/150 · 0,100,100" },
  P16: { ad: "taksitli fatura, ikinci taksite tahsilat, satıştan iade", adim: [taksitliFatura("01.11", 600, 2, "10.01"), taksite("10.12", 0, 2, 200), iade("12.01", 0, 300)], beklenen: [0, 100, "0,100"], yanlis: "100/100" },
  P17: { ad: "iki fatura, iki şüpheli kayıt, bağsız tahsilat (gerileme)", adim: [fatura("01.12", 300, "05.01"), supheli("10.12", 300), fatura("15.12", 200, "12.01"), supheli("28.12", 100), tahsilat("08.01", 300)], beklenen: [100, 100, ""], yanlis: "0 ya da 200" },
  P18: { ad: "kapanmış faturaya yeni yılda iade (gerileme)", adim: [parcaliFatura("10.11", 300, "10.12"), tahsilat("12.12", 300), kart("16.12", 2, 150, "10.01"), iade("06.01", 0, 100)], beklenen: [50, 200, "50,150"], yanlis: "150/300" },
  P21: { ad: "devirden önce yazılmış bağlı tahsilat, sonra iade (gerileme)", adim: [parcaliFatura("01.12", 600), once(faturaya("03.01", 0, 200)), iade("12.01", 0, 100)], beklenen: [300, 300, ""], acikFatura: ["300"], yanlis: "fazladan 'Borç (Satıştan İade)' satırı" },
  P22: { ad: "faturasız borcun yaşı (gerileme)", adim: [borcYaz("10.11", 300)], beklenen: [300, 300, ""], yas: "71", yanlis: "19 gün" },
  P30: { ad: "alınmış çek yeni yılda karşılıksız (S11: kilitli Aralık'ın kapanışı değişmez)", adim: [kart("01.12", 2, 300, "10.01"), cek("28.12", 300, "11.01"), karsiliksiz("12.01", 0)], beklenen: [300, 600, "0,300"], bakiye: 600, yanlis: "300,300 ya da 600/900" },
  P47: { ad: "Mevcut Borç kartının günü kapsadığı borçtan eski", adim: [fatura("01.12", 100, "20.01"), supheli("07.12", 60), fatura("08.12", 200, "12.01"), borcKarti("09.12", "05.12", 300, 2, "15.02"), fatura("10.12", 90, "08.01")], beklenen: [30, 180, "150,150"], yanlis: "90/180" },
  P38: { ad: "başka olay yok: geçmiş okunmaz", adim: P01, beklenen: [0, 300, "300,300,0"], yanlis: "işaret +" },
};
const dene = ([gun, f, ek]) => [gun, async (p, o) => {
  try {
    await f(p, o);
  } catch (error) {
    (o.hata ||= []).push(`${gun}: ${error.message.slice(0, 260)}`);
  }
}, ek];
const hucreler = Object.fromEntries(Object.entries(HUCRELER).map(([no, h]) => [no, { ...h, adim: h.adim.map(dene) }]));

describe("2.5.5 para-1 — borç sırası devredilmemiş ikizle aynı", () => {
  const sonuc = {};
  before(async () => {
    // Kart penceresinin satır düğmesi ve önerisi kartın KENDİ açık taksitinden (ownRemaining, ownNext).
    const pencere = async (p, o) => Promise.all(o.k.filter(Boolean).map(async id => {
      const { items, ownNext } = await p.ok("kart penceresi", p.api.get(p.w(`plans/${id}`)));
      return `${items.map(item => item.ownRemaining).join(",")} · ${ownNext?.dueDate || ""}`;
    }));
    const sonra = async ({ p, O, dosya }) => ({ O, pencere: Object.fromEntries(await Promise.all(Object.entries(O).map(async ([no, o]) => [no, await pencere(p, o)]))), gecmis: Object.fromEntries(sorgu(dosya, "SELECT account_id AS id, year, run_id AS run, substr(data, 1, 2) AS bas FROM devir_history").map(row => [row.id, row])) });
    sonuc["devredilmemiş"] = await kos({ devirli: false, hucreler, sonra });
    sonuc.devirli = await kos({ devirli: true, hucreler, sonra });
  }, { timeout: 600_000 });
  for (const dosya of ["devredilmemiş", "devirli"]) {
    for (const [no, h] of Object.entries(HUCRELER)) {
      it(`(${no}) ${dosya}: ${h.ad}`, () => {
        const r = sonuc[dosya];
        assert.deepEqual(r.ek.O[no].hata || [], [], "bütün adımlar kabul edildi");
        const [o, s] = [OCAK, SUBAT].map(gun => r[gun][no]);
        const kartlar = s.kartlar.length ? ozet({ gecikmis: 0, kartlar: s.kartlar }).slice(4) : "";
        assert.deepEqual([o.gecikmis / 100, s.gecikmis / 100, kartlar], h.beklenen, `Gecikmiş 20.01 / 20.02 · kart (yanlış kod: ${h.yanlis})`);
        if (h.bakiye) assert.equal(s.bakiye / 100, h.bakiye, "bakiye");
        assert.equal(o.liste.gecikmis, o.gecikmis, "Cari Listesi = cari kartı");
        if (h.acikFatura) assert.deepEqual(o.acikFaturalar.map(row => String(row.kalan / 100)), h.acikFatura, "Açık Faturalar'ın satırları");
        if (h.yas) assert.ok(o["alacak-yaslandirma"].some(row => row.includes(h.yas)), `Alacak Yaşlandırma'da ${h.yas} gün: ${JSON.stringify(o["alacak-yaslandirma"])}`);
      });
    }
  }
  it("kart penceresi: satırın tahsilat düğmesi ve önerilen taksit devredilmemiş dosyadaki taksitte (P01: 1. taksit; yanlış kod 2.)", () => {
    assert.deepEqual(sonuc.devirli.ek.pencere.P01, ["300,300,0 · 2027-02-01"]);
    assert.deepEqual(sonuc.devirli.ek.pencere, sonuc["devredilmemiş"].ek.pencere);
  });
  it("(P38) işaret '-': başka olayı olmayan caride geçmiş okunmaz; her carinin TEK geçmiş satırı vardır", () => {
    const { O, gecmis } = sonuc.devirli.ek;
    assert.equal(gecmis[O.P38.C]?.bas, "-1");
    assert.equal(gecmis[O.P01.C]?.bas, "-1");
    assert.deepEqual(Object.keys(HUCRELER).filter(no => !gecmis[O[no].C]), []);
    assert.equal(Object.keys(sonuc["devredilmemiş"].ek.gecmis).length, 0, "devredilmemiş dosyada geçmiş yok");
  });
});

// P23: satırı veri tabanında olmayan kalem (31.12'de kapalı, yeni yılda yeniden açılan) her listede görünür. SATIRSIZ hücreleri: 01.12 kart 300 (vade 01.03), 05.12 borç 300 (vade 15.01), 20.12 bağsız
// 300 borcu kapatır; 06.01'de kart 10.01'e alınır → para karta gider, borç yeniden açılır. Yanlış kod (satırı olmayan kalemi atlayan liste) devirlide 0 gösterir.
const YENIDEN = borc => [kart("01.12", 1, 300, "01.03"), borc, tahsilat("20.12", 300), dagit("06.01", 0, 1, "10.01")];
const LISTE_HUCRELERI = {
  P05: HUCRELER.P05, P06: HUCRELER.P06, P10: HUCRELER.P10,
  SATIRSIZF: { adim: YENIDEN(fatura("05.12", 300, "15.01")), beklenen: [300, 300, "0"] },
  SATIRSIZB: { adim: YENIDEN(borcYaz("05.12", 300, "15.01")), beklenen: [300, 300, "0"] },
};
describe("2.5.5 para-1 — (P23) bütün listeler aynı gecikmişi gösterir", () => {
  const sonuc = {};
  before(async () => {
    const sonra = async ({ p, O }) => {
      const { rows } = await p.ok("Vade Takip", p.api.get(p.w("overview/vade-takip?from=2026-01-01&to=2028-12-31")));
      const { items } = await p.ok("takvim", p.api.get(p.w("dues")));
      return Object.fromEntries(await Promise.all(Object.entries(O).map(async ([no, o]) => {
        const benim = rows.filter(item => JSON.stringify(item).includes(o.ad));
        const cari = await p.ok("cari", p.api.get(p.w(`accounts/${o.C}`)));
        return [no, {
          vade: Math.round(benim.filter(item => item.direction === "in" && item.state === "overdue").reduce((sum, item) => sum + item.amount, 0) * 100),
          takvim: Math.round(items.filter(item => JSON.stringify(item).includes(o.ad) && item.days < 0).reduce((sum, item) => sum + (Number(item.amount) || 0), 0) * 100),
          ekran: cari.ledger.filter(line => line.note.startsWith("Devir: ")).map(line => [line.note, line.debit + line.credit, line.balance]),
          kart: cari.entries.filter(entry => entry.remaining > 0).map(entry => [entry.note, entry.dueDate, entry.remaining, entry.amount, entry.editable]),
          defter: cari.ledger.at(-1).balance, secici: (await p.secici(o.C)).map(row => row.kalan),
        }];
      })));
    };
    for (const devirli of [false, true]) sonuc[devirli ? "devirli" : "devredilmemiş"] = await kos({ devirli, hucreler: LISTE_HUCRELERI, sonra });
  }, { timeout: 600_000 });
  for (const dosya of ["devredilmemiş", "devirli"]) for (const [no, h] of Object.entries(LISTE_HUCRELERI)) {
    it(`(P23 ${no}) ${dosya}`, () => {
      const [r, ek] = [sonuc[dosya][SUBAT][no], sonuc[dosya].ek[no]];
      const gecikmis = h.beklenen[1] * 100;
      assert.deepEqual([r.gecikmis, r.liste.gecikmis, ek.vade], [gecikmis, gecikmis, gecikmis], "cari kartı = Cari Listesi = Vade Takip");
      assert.equal(ek.takvim, no.startsWith("SATIRSIZ") ? 30000 : sonuc["devredilmemiş"].ek[no].takvim, "takvim (kart kalemleri cari adı taşımaz: ikiziyle karşılaştırılır)");
      assert.equal(ek.defter * 100, r.bakiye, "cari kartının son satırı = bakiye");
      const ikiz = sonuc["devredilmemiş"][SUBAT][no];
      assert.deepEqual(r["alacak-yaslandirma"], ikiz["alacak-yaslandirma"], "Alacak Yaşlandırma");
      assert.deepEqual(r.acikFaturalar.map(row => [row.no, row.vade, row.gun, row.kalan]), ikiz.acikFaturalar.map(row => [row.no, row.vade, row.gun, row.kalan]), "Açık Faturalar");
    });
  }
  it("(P23) satırı olmayan kalem cari kartında 0,00 TL satırıyla ve Kalan'ıyla görünür, düzeltilemez; Kapatılacak Fatura'da devirsizdeki gibi seçilir", () => {
    const { SATIRSIZF, SATIRSIZB } = sonuc.devirli.ek;
    const satirsiz = ek => ek.kart.filter(row => row[0].startsWith("Devir: "));
    assert.equal(satirsiz(SATIRSIZF).length, 1, JSON.stringify(SATIRSIZF.kart));
    assert.match(satirsiz(SATIRSIZF)[0][0], /^Devir: .+ \(05\.12\.2026\)$/);
    assert.deepEqual(satirsiz(SATIRSIZF)[0].slice(1), ["2027-01-15", 300, 0, false]);
    assert.deepEqual(satirsiz(SATIRSIZB), [["Devir: Borç Yaz (05.12.2026)", "2027-01-15", 300, 0, false]]);
    // Ekranın tablosu (ledger): satır oradadır, bakiyeyi değiştirmez.
    for (const ek of [SATIRSIZF, SATIRSIZB]) assert.deepEqual(ek.ekran, [[satirsiz(ek)[0][0], 0, 300]]);
    // 2.5.8 (A24): önceden [] — satırı olmayan kalem bağ hedefi değildi; kalemi artık seçildiği işlemde yazılır (test/devir-netlesmis-belge-258).
    assert.deepEqual(SATIRSIZF.secici, [30000]);
    assert.equal(sonuc["devredilmemiş"][SUBAT].SATIRSIZF.acikFaturalar.length, 1);
  });
});

describe("2.5.5 para-1 — geçmişin dosyası", () => {
  const P1 = { P01: { adim: P01 } };
  // 2.5.8 ET-07 (S-258-13 = A): önceden "Yalnız Bakiye devrinde geçmiş yazılmaz" denetleniyordu; taksit kartının kapanışı o seçenekte yanlış görünüyordu.
  it("(P26) Sadece Bakiyeyi Aktar: geçmiş yazılır; taksit kartı ve Gecikmiş öbür seçenekle ve devredilmemiş ikizle aynı", async () => {
    const alacakYaz = (gun, tutar) => elle(gun, (p, o) => p.kayit(o.C, "credit", tutar, g(gun)));
    // Taksite sayılan çek (Karttan, Çek / Senet).
    const cekTaksite = (gun, no, tutar, vade) => elle(gun, async (p, o) => {
      const { items } = await p.ok("kart", p.api.get(p.w(`plans/${o.k[0]}`)));
      o.c = [(await p.ok("çek", p.api.post(p.w("cheques"), { direction: "in", instrument: "cheque", accountId: o.C, planId: o.k[0], itemId: items[no - 1].id, amount: String(tutar), issueDate: g(gun), dueDate: g(vade), serialNo: "1", bank: "Ziraat" }))).id];
    });
    const KART = kart("02.11", 3, 200, "01.12");
    // beklenen: 20.02'de [bakiye, kartın Kalan'ı, Tahsil Edilen, taksitlerin kalanı]
    const hucreler = {
      CEK: { adim: [KART, cekTaksite("05.11", 1, 200, "08.01"), karsiliksiz("10.01", 0)], beklenen: [600, 600, 0, "200,200,200"] },
      ALACAK: { adim: [KART, alacakYaz("20.11", 200)], beklenen: [400, 400, 0, "0,200,200"] },
      ALIS: { adim: [KART, alis("20.11", 200)], beklenen: [400, 400, 0, "0,200,200"] },
      IKINCI: { adim: [KART, taksite("05.12", 0, 2, 200), tahsilat("12.01", 100)], beklenen: [300, 300, 300, "100,0,200"] },
      BAGSIZ: { adim: [KART, tahsilat("05.12", 300), tahsilat("12.01", 100)], beklenen: [200, 200, 400, "0,0,200"] },
    };
    const sonra = async ({ p, O, dosya }) => ({
      gecmis: sorgu(dosya, "SELECT COUNT(*) AS n FROM devir_history")[0].n,
      kart: Object.fromEntries(await Promise.all(Object.entries(O).map(async ([no, o]) => [no, (await p.ok("kart", p.api.get(p.w(`plans/${o.k[0]}`)))).totals]))),
    });
    const dosyalar = {};
    for (const [ad, secim] of Object.entries({ ikiz: { devirli: false }, "Borç ve Alacakları Aktar": { devirli: true }, "Sadece Bakiyeyi Aktar": { devirli: true, option: "sadece-bakiye" } })) dosyalar[ad] = await kos({ hucreler, sonra, ...secim });
    for (const [ad, r] of Object.entries(dosyalar)) {
      assert.equal(r.ek.gecmis, ad === "ikiz" ? 0 : 5, `${ad}: geçmiş satırı`);
      for (const [no, h] of Object.entries(hucreler)) {
        const okunan = r[SUBAT][no];
        const { remaining, paid } = r.ek.kart[no];
        assert.deepEqual([okunan.bakiye / 100, remaining, paid, ozet({ gecikmis: 0, kartlar: okunan.kartlar }).slice(4)], h.beklenen, `${ad} ${no}`);
        for (const gun of [OCAK, SUBAT]) assert.deepEqual([r[gun][no].gecikmis, r[gun][no]["alacak-yaslandirma"]], [dosyalar.ikiz[gun][no].gecikmis, dosyalar.ikiz[gun][no]["alacak-yaslandirma"]], `${ad} ${no} ${gun}: Gecikmiş ve Alacak Yaşlandırma = ikiz`);
      }
    }
  });
  it("(P29) Devri Yenile iki kez: sayılar aynı, cari başına TEK satır, satır yeni çalışmanın", async () => {
    const satirlar = dosya => sorgu(dosya, "SELECT account_id AS id, year, run_id AS run FROM devir_history ORDER BY account_id");
    const r = await kos({
      devirli: true, hucreler: P1, raporlu: false,
      devirdenSonra: async ({ side, company, dosya, O }) => {
        const [ilk] = satirlar(dosya);
        const gorulen = [ilk.run];
        for (let tur = 0; tur < 2; tur += 1) {
          const son = await bitir(side.api, await yenileBaslat(side.api, company));
          assert.equal(son.state, "done", JSON.stringify(son).slice(0, 600));
          const yeni = satirlar(dosya);
          assert.deepEqual(yeni.map(row => row.id), [O.P01.C]);
          assert.ok(!gorulen.includes(yeni[0].run), "run_id yeni çalışmanın");
          gorulen.push(yeni[0].run);
        }
      },
    });
    assert.deepEqual([ozet(r[OCAK].P01), ozet(r[SUBAT].P01)], ["0 · 300,300,0", "300 · 300,300,0"]);
  });
  it("(P31) devir yazımın ortasında kesilirse canlı dosyada geçmiş yok, sayılar değişmez", async () => {
    let ileti = "";
    const r = await kos({
      devirli: false, hucreler: P1, raporlu: false,
      bootIle: async ayar => {
        const { boot } = await import("./banka-210-ortak.mjs");
        return boot(ayar);
      },
      sonra: async ({ side, company, dosya, s }) => {
        s.gun("2027-02-21");
        __devirUygulamaTest.kes = "yeni-yil";
        try {
          await devret(side.api, company, SON_GUN);
        } catch (error) {
          ileti = error.message;
        } finally {
          __devirUygulamaTest.kes = "";
        }
        return sorgu(dosya, "SELECT (SELECT COUNT(*) FROM devir_history) AS gecmis, (SELECT COUNT(*) FROM plan_entries) AS odeme, (SELECT COUNT(*) FROM archive_refs) AS arsiv")[0];
      },
    });
    assert.match(ileti, /devir/, "devir tamamlanmadı");
    assert.deepEqual(r.ek, { gecmis: 0, odeme: 1, arsiv: 0 });
  });
  it("(P32) okunamayan geçmiş: sessizce eski sayıya dönülmez, cari adıyla hata", async () => {
    const yanitlar = [];
    await kos({
      devirli: true, hucreler: P1, okumalar: [OCAK], raporlu: false,
      sonra: async ({ p, O, dosya }) => {
        for (const data of ["+1{}|bozuk", "+9{}|eJyrVsoBAAIsAQE=", "bozuk"]) {
          const db = new DatabaseSync(dosya);
          db.prepare("UPDATE devir_history SET data = ?").run(data);
          db.close();
          const res = await p.api.get(p.w(`accounts/${O.P01.C}`));
          yanitlar.push([res.status, res.data.code, res.data.error]);
        }
      },
    });
    const beklenen = [500, "devir-history-unreadable", "Carinin devir geçmişi okunamadı (cari “Cari P01”). Yönetim › Yıl Sonu Devri'nden Devri Yenile'yi çalıştırın; sürerse destek ekibine yazın."];
    assert.deepEqual(yanitlar, [beklenen, beklenen, beklenen]);
  });
});

// 3.8 — S-255-7: kilidin kestiği bağlı tahsilat kuyrukta sıradaki borcu kapatır; 120 / 128 ayrımı da aynı kısmı şüpheliden düşer. Beklenen: [bakiye, 128]; 120 = bakiye − 128.
// S-255-33 = A (kullanıcı 24.12.2026): bu yalnız kilitten ÖNCE yazılmış tahsilattadır; kilitten sonra yazılan, faturanın kalanını aşan tahsilat alınmaz. Alınınca Ocak ayı da kilitlenip yapılan devir duruyordu.
describe("2.5.5 para-1 — kilidin kestiği bağlı tahsilat (S-255-7)", () => {
  const P24 = [parcaliFatura("01.10", 1000), fatura("02.10", 500), iade("05.10", 0, 400), supheli("06.10", 1100)];
  const P25 = [fatura("01.10", 500), parcaliFatura("02.10", 1000), iade("05.10", 1, 400), supheli("06.10", 500)];
  const FAZLA = { red: "doubtful-normal-exceeds" };
  // [no, ad, adımlar, { kilit, devirli }, bakiye, 128]
  const KOSULAR = [
    ["P24", "önce tahsilat, sonra kilit", [...P24, once(faturaya("05.01", 0, 800))], {}, 300, 300],
    ["P24", "önce kilit, sonra 800: 2.5.4'teki gibi alınmaz (S-255-33 = A)", [...P24, faturaya("05.01", 0, 800, FAZLA)], {}, 1100, 1100],
    ["P24", "önce kilit, sonra 600 faturaya + 200 faturasız", [...P24, faturaya("05.01", 0, 600), tahsilat("05.01", 200)], {}, 300, 300],
    ["P24", "kilitsiz", [...P24, faturaya("05.01", 0, 800)], { kilit: false }, 300, 300],
    ["P25", "300, önce tahsilat, sonra kilit", [...P25, once(faturaya("05.01", 1, 300))], {}, 800, 500],
    ["P25", "800, önce tahsilat, sonra kilit", [...P25, once(faturaya("05.01", 1, 800))], {}, 300, 300],
    ["P25", "800, devredilir, tahsilat devirden ÖNCE", [...P25, once(faturaya("05.01", 1, 800))], { devirli: true }, 300, 300],
    ["P25", "800, devredilir, tahsilat devirden SONRA: alınmaz (S-255-33 = A)", [...P25, faturaya("05.01", 1, 800, FAZLA)], { devirli: true }, 1100, 500],
  ];
  for (const [no, ad, adim, { kilit = true, devirli = false }, bakiye, supheli128] of KOSULAR) {
    it(`(${no}) ${ad}`, async () => {
      const r = await kos({ devirli, kilit, hucreler: { X: { adim } }, okumalar: [OCAK], raporlu: false });
      const x = r[OCAK].X;
      assert.deepEqual([x.bakiye / 100, x.supheli / 100, (x.bakiye - x.supheli) / 100], [bakiye, supheli128, bakiye - supheli128], "bakiye, 128, 120");
    });
  }

  it("(P24) 31 Aralık ve 31 Ocak kilitliyken 2026 devri: 800 alınmaz, 600 + 200 ile devir tamamlanır", async () => {
    let sonuc = null;
    await kos({
      devirli: false, kilit: true, raporlu: false, okumalar: ["2027-01-20"], hucreler: { X: { adim: [...P24, faturaya("06.01", 0, 800, FAZLA), faturaya("06.01", 0, 600), tahsilat("06.01", 200)] } },
      sonra: async ({ p, O, side, company, s }) => {
        s.gun("2027-02-05");
        await p.kilit("2027-01-31");
        s.gun("2027-02-10");
        await devret(side.api, company); // durursa nedeniyle hata verir
        const { totals } = await p.ok("cari", p.api.get(p.w(`accounts/${O.X.C}`)));
        const { records } = await p.ok("şüpheli", p.api.get(p.w(`accounts/${O.X.C}/doubtful`)));
        const { ok } = await p.ok("Mutabakat Testi", p.api.get(p.w("ledger/integrity")));
        sonuc = [totals.balance, records.reduce((sum, row) => sum + (row.status === "open" ? row.remainingMinor / 100 : 0), 0), ok];
      },
    });
    assert.deepEqual(sonuc, [300, 300, true]);
  });
});

// P27 / P28 — 2.5.4'ün GERÇEK koduyla devredilmiş ve Ocak'ı kilitlenmiş dosya bu kodla açılır: geçmişi yoktur, listeler o sürümdeki gibi kalır; yalnız kapatılmış kartının şüpheli payı yanlış borçta duran
// müşteri (3.0b) düzelir. Yanlış kod: sayıyı kendiliğinden değiştiren. Devri Yenile'den sonra hepsi ikizi gibidir; cari başına tek geçmiş satırı (eski çalışmanınkini bırakan kod: 2).
const ESKI = "v2.5.4";
const P49_ADIM = [fatura("01.12", 400, "10.06"), supheli("02.12", 400), kart("05.12", 1, 300, "10.01"), supheli("10.12", 150), kartiKapat("15.12", 0)];
const ESKI_DOSYA = {
  ...Object.fromEntries(["P01", "P05", "P06", "P07", "P08", "P10", "P12", "P16", "P17", "P21", "P22"].map(no => [no, HUCRELER[no]])),
  P48: { adim: [kart("01.12", 1, 100, "12.12"), supheli("02.12", 100), kart("05.12", 1, 300, "10.01"), supheli("10.12", 150), kartiKapat("15.12", 1), dagit("08.01", 0, 1, "10.06")], beklenen: [150, 150] },
  P49: { adim: P49_ADIM, beklenen: [150, 150] },
};
const iadeKaydi = (dosya, cari) => Object.values(JSON.parse(sorgu(dosya, "SELECT payment_json AS j FROM invoices WHERE account_id = ? AND kind = 'sale_return'", cari)[0].j).heldCutItems)[0].map(row => row.take);
// Taksit Kartları'nda tahsilat dışında kapananların sütunu o sürümde yoktu (S-258-14 = A): satır onlarsız karşılaştırılır, sütunlu satırın toplamı ayrıca denetlenir.
const kapanissizGorunum = g => ({ ...g, "taksit-kartlari": g["taksit-kartlari"].map(kapanissiz) });
const P49B = { P49b: { adim: [...P49_ADIM, faturaya("12.01", 0, 300)], beklenen: [150, 150] } };
describe(`2.5.5 para-1 — ${ESKI} ile devredilmiş dosya`, { skip: tagsAvailable([ESKI]) ? false : `${ESKI} etiketi yok` }, () => {
  const kokler = [];
  after(() => { for (const kok of kokler) removeTestDir(kok); });
  /** Dosyayı eski sürümle üretir (Ocak kilitlenir ve donar), bu kodla açar; ikisinde de okur. sonra: bu kodla ek iş. */
  async function eskiDosya(hucreler, { sonra = null, kilitle = true } = {}) {
    const kok = mkdtempSync(path.join(tmpdir(), "para1-eski-"));
    kokler.push(kok);
    const dizin = { dataDir: path.join(kok, "data"), backupDir: path.join(kok, "backups") };
    const O = Object.fromEntries(Object.keys(hucreler).map(no => [no, { ad: `Cari ${no}`, k: [], f: [] }]));
    const s = saat("2026-09-01");
    const oku = async (p, api) => {
      const { checks, ok } = await p.ok("Mutabakat Testi", api.get(p.w("ledger/integrity")));
      return { gorunum: await gorunum(p, O), hesap: [await p.hesap("120"), await p.hesap("128")], ok, fark: checks.filter(row => row.code === "ledger:rule-diff").map(row => [row.count, row.difference]), kirmizi: checks.filter(row => row.ok === false && row.code !== "ledger:rule-diff").map(row => row.code) };
    };
    const sonuc = {};
    let company = "";
    const eski = await bootVersion(ESKI, { ...dizin, now: s.now, env: { HUKUK_LICENSE_URL: "http://127.0.0.1:9" } });
    try {
      const api = await eski.login();
      company = (await api.post("/api/companies", { name: "Eski Devir" })).data.company.id;
      sonuc.dosya = liveOf({ server: eski }, company);
      const p = islemler(api, company);
      for (const o of Object.values(O)) o.C = await p.cari(o.ad);
      for (const gun of [...new Set([...Object.values(hucreler).flatMap(h => h.adim.map(([g]) => g)), DEVIR_GUNU])].sort()) {
        s.gun(gun);
        for (const once of [true, false]) {
          if (!once && gun === DEVIR_GUNU) {
            await devret(api, company);
            for (const o of Object.values(O)) for (const f of o.f) f.arsiv ||= `arsiv:2026:${f.id}`;
          }
          for (const [no, h] of Object.entries(hucreler)) for (const [adimGunu, f, ek] of h.adim) if (adimGunu === gun && Boolean(ek?.once) === once) await f(p, O[no]);
        }
      }
      s.gun("2027-02-02");
      if (kilitle) await p.kilit("2027-01-31");
      const donmus = () => sorgu(sonuc.dosya, "SELECT state FROM ledger_snapshot_runs ORDER BY no DESC LIMIT 1")[0]?.state === "done";
      for (let i = 0; kilitle && i < 200 && !donmus(); i += 1) await new Promise(resolve => { setTimeout(resolve, 100); });
      assert.ok(!kilitle || donmus(), "ön koşul: Ocak donmuş");
      s.gun(SUBAT);
      sonuc.once = await oku(p, api);
      sonuc.cariler = Object.fromEntries(Object.entries(O).map(([no, o]) => [no, o.C]));
    } finally {
      await eski.close();
    }
    const side = await boot({ ...dizin, now: s.now });
    try {
      const p = islemler(side.api, company);
      sonuc.simdi = await oku(p, side.api);
      sonuc.gecmis = sorgu(sonuc.dosya, "SELECT COUNT(*) AS n FROM devir_history")[0].n;
      if (sonra) sonuc.sonra = await sonra({ side, company, p, oku: () => oku(p, side.api), O });
    } finally {
      await side.server.app.close();
    }
    return sonuc;
  }
  it("(P27, P28) listeler o sürümdekiyle aynı, yalnız P48, P49 ve P16'nın kart sınırı düzelir; 120, 128 ve Mutabakat aynı, uyarı yok; Devri Yenile'den sonra hepsi ikizi gibi", { timeout: 600_000 }, async () => {
    const r = await eskiDosya(ESKI_DOSYA, { sonra: async ({ side, company, oku, O }) => {
      const once = iadeKaydi(liveOf(side, company), O.P16.C);
      const son = await bitir(side.api, await yenileBaslat(side.api, company));
      assert.equal(son.state, "done", JSON.stringify(son.nedenler || []).slice(0, 900));
      return { ...(await oku()), iadeKaydi: once };
    } });
    assert.equal(r.gecmis, 0, "geçmiş kendiliğinden yazılmaz");
    const gecikmis = (kaynak, no) => kaynak.gorunum[no].gecikmis / 100;
    assert.deepEqual([gecikmis(r.once, "P48"), gecikmis(r.once, "P49"), ozet(r.once.gorunum.P01)], [50, 0, "0 · 0,300,300"], "ön koşul: eski sürümde yanlış");
    for (const no of Object.keys(ESKI_DOSYA)) {
      const once = structuredClone(kapanissizGorunum(r.once.gorunum[no]));
      if (no === "P16") {
        // 2.5.8 ET-06 (S-258-13 = A): Ocak'ta alınan 300'lük iade, Ocak kilitlenince de kartın tahsilat sınırından düşer; eski sürüm unutuyordu (100 borçlu müşteriden 400 alınırdı).
        assert.deepEqual(once.kartlar.map(kart => kart.kendi), [[10000, 30000]], "ön koşul: eski sürümde sınır 400");
        once.kartlar[0].kendi = [0, 10000];
      }
      if (["P48", "P49"].includes(no)) assert.equal(gecikmis(r.simdi, no), 150, `${no} düzelir`);
      else assert.deepEqual(kapanissizGorunum(r.simdi.gorunum[no]), once, `${no}: ${ESKI}'teki gibi`);
      for (const row of r.simdi.gorunum[no]["taksit-kartlari"]) assert.equal(...kartSatiriTutar(row), `${no}: Toplam = Ödenen + kapanışlar + Kalan`);
      assert.equal(r.simdi.gorunum[no].bakiye, r.once.gorunum[no].bakiye, `${no}: bakiye`);
    }
    assert.deepEqual([r.simdi.hesap, r.simdi.fark, r.simdi.kirmizi], [r.once.hesap, [], []], "120, 128; Kural Değişikliği Farkı ve kırmızı yok");
    for (const [no, h] of Object.entries(ESKI_DOSYA)) assert.equal(gecikmis(r.sonra, no), h.beklenen[1], `${no}: Devri Yenile'den sonra ikizi gibi`);
    assert.equal(ozet(r.sonra.gorunum.P01), "300 · 300,300,0");
    // 3.10 (f): iadenin 'hangi taksiti kapattı' kaydı eski kodla yanlış yazılmıştı; Yenile yeniden kurar.
    assert.equal(ozet(r.sonra.gorunum.P16), "100 · 0,100");
    assert.deepEqual([r.sonra.iadeKaydi, iadeKaydi(r.dosya, r.cariler.P16)], [[100, 200], [300]], "eski kayıt iki taksite bölünmüş; doğrusu ilk taksit");
    const satirlar = sorgu(r.dosya, "SELECT account_id AS id, run_id AS run FROM devir_history");
    assert.deepEqual([new Set(satirlar.map(row => row.id)).size, new Set(satirlar.map(row => row.run)).size], [satirlar.length, 1], "cari başına tek satır, yeni çalışma");
    assert.deepEqual(Object.keys(ESKI_DOSYA).filter(no => !satirlar.some(row => row.id === r.cariler[no])), [], "her carinin geçmişi var");
  });
  it("(P27, ikinci dosya) P49b: 128 300 → 250, 120 100 → 150; kilitli Ocak'ta 50,00 TL'lik uyarı", { timeout: 600_000 }, async () => {
    const [kilitsiz, r] = [await eskiDosya(P49B, { kilitle: false }), await eskiDosya(P49B)];
    assert.deepEqual([kilitsiz.once.hesap, kilitsiz.simdi.hesap, kilitsiz.simdi.kirmizi], [[10000, 30000], [15000, 25000], []]);
    // Donmuş Ocak'ın defteri o sürümün sayısını gösterir; fark uyarı olarak yazılır.
    assert.deepEqual([r.once.fark, r.simdi.fark.map(([, fark]) => fark), r.simdi.kirmizi, r.simdi.hesap], [[], [50], [], r.once.hesap]);
    assert.equal(r.simdi.gorunum.P49b.bakiye, r.once.gorunum.P49b.bakiye);
  });
});
