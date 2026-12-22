// 2.5.4 D1 (S-MSUX-1 = A, kullanıcı 21.12.2026, AYNEN: "Önerini uygula, 2.5.4'te düzeltilsin"): devirden önce Şüpheli Alacaklar'a alınmış fatura devirli dosyada da Açık Faturalar'da ve + Tahsilat'ın
// 'Kapatılacak Fatura' listesinde görünür. Eski davranış (2.5.2 ve 2.5.3): tümü şüpheli faturaya kalem yazılmıyor, kısmen şüphelide yalnız şüpheli dışı kısım yazılıyordu — liste boş, Y'ye bağlı tahsilat 404.
// KÂHİN (ders 5): iki dosyada AYNI adımlar — biri devredilmez (31.12 kilitlenir), öbürü programın KENDİ devriyle devredilir; beklenen sayılar ayrıca ELLE, süren kararlardan (bağlı tahsilat / iade kendi faturasına,
// bağsız ödeme en eski vadeye, şüpheli pay en eski borçtan; devirli = devirsiz — S-KD3-3 = a). X = 3.600 (01.06, vade 01.07) · Y = 2.400 (15.06, vade 01.08) · şüpheli kayıt 20.12.2026.
// DERS 59 — hangi yanlış kod bu testi geçerdi? Kalemi yazmayan: S1; yalnız şüpheli dışını yazan: S2; ayrı faturaların payını tek satırda birleştiren: S3; bağı düşüren: S5 (ikizi S6 bağsız);
//   devirden önceki bağı arşiv başvurusuna çeviren: S8; iadenin asıl fatura künyesini kaybeden: S9b; faturasız / kart payını faturaya katan: S10, S11, S15; mahsuplu payı boşta bırakan: S12;
//   kalemi borç sırasının yanlış yerine koyan: S16; kalemi ikinci devirde kaybeden: "ikinci devir"; bakiyesi yalnız şüpheli olan cariye Borç / Alacak Toplamı satırı yazan: "yazılan satırlar".
import assert from "node:assert/strict";
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { after, before, describe, it } from "node:test";
import { boot, pdfText, xlsxSheets } from "./banka-210-ortak.mjs";
import { bitir, oturum, read, yenileBaslat } from "./fixtures/d4c2-yenile-ortak.mjs";
import { previewOf } from "./fixtures/devir-d4b1-ortak.mjs";
import { waitJob } from "./fixtures/devir-d4b2-ortak.mjs";
import { liveOf } from "./fixtures/devir-d4c1-ortak.mjs";
import { acik, islemler, kurus, saat, taksit } from "./fixtures/para-254-ortak.mjs";
import { bootVersion, tagsAvailable } from "./guvenilirlik/surumler.mjs";
import { removeTestDir } from "./helpers.mjs";

process.env.HUKUK_LICENSE_URL ||= "http://127.0.0.1:9";
// Şüpheli payı faturasız (2.5.2: tek satır) ya da fatura kimliği olmadan (2.5.3: `:<n>k`) yazan yayımlanmış sürümler. 2.5.2'nin devri yenilenemez (kaynağının şeması eski) → cümle arşivi gösterir.
const ESKILER = { "v2.5.2": { yol: "Arşivi Aç" }, "v2.5.3": { yol: "Devri Yenile", yenilenir: true } };
const OCAK = "2027-01-10"; // devirden (05.01.2027) sonra
const X = { gun: "2026-06-01", tutar: 3600, vade: "2026-07-01" };
const Y = { gun: "2026-06-15", tutar: 2400, vade: "2026-08-01" };
const fatura = (ad, f, odeme = acik) => [f.gun, async (p, o) => { o[ad] = await p.fatura(o.C, f.gun, f.tutar / 100, odeme, { fiyat: 100, vade: f.vade }); }];
const UC_TAKSIT = { ...taksit(3), installments: { count: 3, firstDue: "2026-08-01", everyMonths: 1 } };
const sup = tutar => ["2026-12-20", (p, o) => p.supheli(o.C, tutar, "2026-12-20")];
const alis = gun => [gun, async (p, o) => { o.A = await p.fatura(o.C, gun, 5, acik, { fiyat: 100, kind: "purchase" }); }];
const kart = gun => [gun, (p, o) => p.kart(o.C, gun, 1000, 2, "2026-08-01")];
const tahsilat = (tutar, hedef = "", gun = OCAK) => [gun, (p, o) => p.kayit(o.C, "in", tutar, gun, hedef ? { invoiceId: o.hedef(hedef) } : {})];

// Hücreler: { ad, adimlar: [[gün, işlem]…], beklenen: { fatura: { X, Y } (Kalan), bakiye, gecikmis (şüpheli hariç), supheli } } — TL. "gecikmis" yazılmayan hücrede yalnız iki dosya karşılaştırılır.
const HUCRELER = {
  S1: { ad: "iki faturanın tamamı şüpheli", adimlar: [fatura("X", X), fatura("Y", Y), sup(6000)], beklenen: { fatura: { X: 3600, Y: 2400 }, bakiye: 6000, gecikmis: 0, supheli: 6000 } },
  S2: { ad: "Y'nin yalnız 1.400'ü şüpheli", adimlar: [fatura("X", X), fatura("Y", Y), sup(5000)], beklenen: { fatura: { X: 3600, Y: 2400 }, bakiye: 6000, gecikmis: 1000, supheli: 5000 } },
  S3: { ad: "aynı günlü, aynı vadeli iki fatura", adimlar: [fatura("X", { ...X, tutar: 500 }), fatura("Y", { ...X, tutar: 700 }), sup(1200)], beklenen: { fatura: { X: 500, Y: 700 }, bakiye: 1200, gecikmis: 0, supheli: 1200 } },
  S4: { ad: "tek fatura, iki şüpheli kayıt", adimlar: [fatura("X", { ...X, tutar: 1800 }), sup(1000), sup(800)], beklenen: { fatura: { X: 1800 }, bakiye: 1800, gecikmis: 0, supheli: 1800 } },
  S5: { ad: "devirden sonra Y'ye bağlı 1.000 tahsilat", adimlar: [fatura("X", X), fatura("Y", Y), sup(6000), tahsilat(1000, "Y")], beklenen: { fatura: { X: 3600, Y: 1400 }, bakiye: 5000, gecikmis: 0, supheli: 5000 } },
  S6: { ad: "devirden sonra bağsız 1.000 tahsilat (S5'in ikizi): en eski vadeye", adimlar: [fatura("X", X), fatura("Y", Y), sup(6000), tahsilat(1000)], beklenen: { fatura: { X: 2600, Y: 2400 }, bakiye: 5000, gecikmis: 0, supheli: 5000 } },
  S7: { ad: "kısmen şüpheli Y'ye bağlı 2.000 tahsilat", adimlar: [fatura("X", X), fatura("Y", Y), sup(5000), tahsilat(2000, "Y")], beklenen: { fatura: { X: 3600, Y: 400 }, bakiye: 4000 } },
  S8: { ad: "devirden ÖNCE (Ocak'ta) Y'ye bağlı 1.000 tahsilat", adimlar: [fatura("X", X), fatura("Y", Y), sup(6000), ["2027-01-04", (p, o) => p.kayit(o.C, "in", 1000, "2027-01-04", { invoiceId: o.Y.id })]], beklenen: { fatura: { X: 3600, Y: 1400 }, bakiye: 5000, gecikmis: 0, supheli: 5000 } },
  S9: { ad: "devirden sonra Y'ye 600 iade", adimlar: [fatura("X", X), fatura("Y", Y), sup(6000), [OCAK, (p, o) => p.iade(o.C, o.Y, OCAK, 6)]], beklenen: { fatura: { X: 3600, Y: 1800 }, bakiye: 5400, gecikmis: 0, supheli: 5400 } },
  S9b: { ad: "devirden ÖNCE (Ocak'ta) Y'ye 600 iade", adimlar: [fatura("X", X), fatura("Y", Y), sup(6000), ["2027-01-04", async (p, o) => { o.iade = await p.iade(o.C, o.Y, "2027-01-04", 6); }]], beklenen: { fatura: { X: 3600, Y: 1800 }, bakiye: 5400, gecikmis: 0, supheli: 5400 } },
  S10: { ad: "Borç Yaz 900 + fatura 400, ikisi de şüpheli: listede yalnız fatura", adimlar: [[X.gun, (p, o) => p.kayit(o.C, "debt", 900, X.gun)], fatura("X", { ...Y, tutar: 400 }), sup(1300)], beklenen: { fatura: { X: 400 }, bakiye: 1300, gecikmis: 0, supheli: 1300 } },
  S11: { ad: "taksit kartı (1.000) şüpheli: listede fatura yok", adimlar: [kart(X.gun), sup(1000)], beklenen: { fatura: {}, bakiye: 1000, gecikmis: 0, supheli: 1000, kart: "100000/0/0/100000" } },
  S12: { ad: "devirden ÖNCE (Ocak'ta) Y'ye 500 Mahsup Et", adimlar: [fatura("X", X), fatura("Y", Y), sup(6000), alis("2027-01-04"), ["2027-01-04", (p, o) => p.mahsup(o.Y.id, "invoice", o.A.id, 500, "2027-01-04")]], beklenen: { fatura: { X: 3600, Y: 1900 }, bakiye: 5500 } },
  S13: { ad: "devirden sonra Y'ye 500 Mahsup Et", adimlar: [fatura("X", X), fatura("Y", Y), sup(6000), alis(OCAK), [OCAK, (p, o) => p.mahsup(o.A.id, o.devirli ? "entry" : "invoice", o.hedef("Y"), 500, OCAK)]], beklenen: { fatura: { X: 3600, Y: 1900 }, bakiye: 5500 } },
  S14: { ad: "kısmen şüpheli Y'ye 1.200 iade", adimlar: [fatura("X", X), fatura("Y", Y), sup(5000), [OCAK, (p, o) => p.iade(o.C, o.Y, OCAK, 12)]], beklenen: { fatura: { X: 3600, Y: 1200 }, bakiye: 4800 } },
  S15: { ad: "şüpheli kart 1.000 + şüpheli fatura 400; faturaya bağlı 150", adimlar: [kart(X.gun), fatura("X", { ...Y, tutar: 400 }), sup(1400), tahsilat(150, "X")], beklenen: { fatura: { X: 250 }, bakiye: 1250, gecikmis: 0, supheli: 1250, kart: "100000/0/0/100000" } },
  S16: { ad: "aynı vadeli fatura (01.06) ve kartın ilk taksiti (15.06), ikisi şüpheli; bağsız 100 faturaya gider", adimlar: [fatura("X", { ...X, tutar: 400, vade: "2026-08-01" }), kart(Y.gun), sup(1400), tahsilat(100)], beklenen: { fatura: { X: 300 }, bakiye: 1300, gecikmis: 0, supheli: 1300, kart: "100000/0/0/100000" } },
  S17: { ad: "devirden sonra 1.000 Değersiz yazılır: en eski faturadan düşer", adimlar: [fatura("X", X), fatura("Y", Y), sup(6000), [OCAK, (p, o) => p.degersiz(o.C, 1000, OCAK)]], beklenen: { fatura: { X: 2600, Y: 2400 }, bakiye: 5000, gecikmis: 0, supheli: 5000 } },
  S18: { ad: "taksitli satış (3 × 400) şüpheli: payı taksitte durur, fatura kalemi ve rapor notu doğmaz", adimlar: [fatura("X", { ...X, tutar: 1200 }, UC_TAKSIT), sup(1200)], beklenen: { fatura: {}, bakiye: 1200, gecikmis: 0, supheli: 1200 } },
  D1: { ad: "şüpheli kayıt yok", adimlar: [fatura("X", X), fatura("Y", Y)], beklenen: { fatura: { X: 3600, Y: 2400 }, bakiye: 6000, gecikmis: 6000, supheli: 0 } },
  D2: { ad: "şüpheli kayıt yok, Y'ye bağlı 1.000", adimlar: [fatura("X", X), fatura("Y", Y), tahsilat(1000, "Y")], beklenen: { fatura: { X: 3600, Y: 1400 }, bakiye: 5000, gecikmis: 5000, supheli: 0 } },
};
const DEVIR = "2027-01-05"; // K = 31.12.2026
const OKUMA = "2027-01-20";
const DEVIR2 = "2028-01-05"; // K₂ = 31.12.2027
const OKUMA2 = "2028-01-20";

/** Programın kendi devri (ön izleme → uygula → bitiş). Dönüş: ön izlemenin planı. */
async function devret(api, company, cutoff) {
  const preview = await previewOf(api, { company, cutoff });
  assert.equal(preview.state, "done", `ön izleme ${cutoff}: ${JSON.stringify(preview.error || {}).slice(0, 400)}`);
  const started = await api.post("/api/admin/devir/uygula", { company, cutoff, option: "borc-alacak", previewId: preview.id });
  assert.equal(started.status, 200, `devir ${cutoff}: ${started.status} ${JSON.stringify(preview.result?.onDenetim?.durdurur || started.data).slice(0, 600)}`);
  const job = await waitJob(api, started.data.id);
  assert.equal(job.state, "done", `devir ${cutoff}: ${JSON.stringify(job.nedenler || job.error || job).slice(0, 900)}`);
  return preview.result.plan;
}
/** Kapatılacak Fatura satırlarının faturası kimliğin son parçasından (ikinci devirde kalem kimliği iç içedir); Açık Faturalar'ınki belge numarasından. */
const kalanlar = (o, liste, kimlik) => Object.fromEntries(liste.map(row => [["X", "Y", "A"].find(ad => o[ad] && kimlik(row, o[ad])) || `?${row.no || row.id}`, row.kalan / 100]).sort(([a], [b]) => (a < b ? -1 : 1)));

async function kos(devirli) {
  const s = saat("2026-01-02");
  const side = await boot({ now: s.now });
  try {
    const company = (await side.api.post("/api/companies", { name: "D1 Şirketi" })).data.company.id;
    const p = islemler(side.api, company);
    const O = {};
    for (const no in HUCRELER) O[no] = { C: await p.cari(`Cari ${no}`), devirli, hedef(ad) { return devirli ? `devir-2026-kalem-inv:${this[ad].id}` : this[ad].id; } };
    const isler = Object.entries(HUCRELER).flatMap(([no, h]) => h.adimlar.map(([gun, f]) => ({ gun, no, f }))).sort((a, b) => (a.gun < b.gun ? -1 : a.gun > b.gun ? 1 : 0));
    const hata = {};
    const yuru = async liste => {
      for (const { gun, no, f } of liste) {
        s.gun(gun);
        if (!hata[no]) try { await f(p, O[no]); } catch (error) { hata[no] = `${gun}: ${error.message}`.slice(0, 300); }
      }
    };
    await yuru(isler.filter(is => is.gun < DEVIR));
    s.gun(DEVIR);
    const plan = devirli ? await devret(side.api, company, "2026-12-31") : await p.kilit("2026-12-31");
    if (devirli) for (const o of Object.values(O)) for (const ad of ["X", "Y"]) if (o[ad]) o[ad].arsiv = `arsiv:2026:${o[ad].id}`;
    const dosya = () => read(liveOf(side, company), "SELECT account_id AS cari, id, note, CAST(ROUND(amount * 100) AS INTEGER) AS tutar, due_date AS vade FROM account_entries WHERE devir_run <> '' ORDER BY rowid");
    const yazilan = devirli ? dosya() : [];
    await yuru(isler.filter(is => is.gun >= DEVIR));
    const oku = async gun => {
      s.gun(gun);
      const sonuc = { hata };
      const yas = await p.rapor("alacak-yaslandirma");
      for (const no in HUCRELER) {
        if (hata[no]) continue;
        const o = O[no];
        const af = await p.acikFaturalar(o.C);
        sonuc[no] = {
          liste: kalanlar(o, af.satirlar, (row, f) => row.no === f.no), tutarlar: af.satirlar.map(row => row.kalan).sort((a, b) => a - b), sutunlar: af.satirlar.map(({ kalan, ...row }) => row), notlar: af.notlar,
          secici: kalanlar(o, await p.secici(o.C), (row, f) => row.id.split(":").at(-1) === f.id), ...(await p.oku(o.C)), yas: (yas.rows.find(row => row[0] === `Cari ${no}`) || ["yok"]).slice(1),
          bosKalem: (await p.hareketler(o.C)).filter(([, not, borc, alacak]) => /^Devir: /.test(not) && !borc && !alacak).length,
        };
      }
      const { invoices } = await p.ok("Genel Bakış", side.api.get(p.w("overview")));
      const tum = await p.rapor("cari-hareketleri", "preset=all");
      sonuc.sirket = { acikAlacak: (await p.acikFaturalar()).acikAlacak, genelBakis: [kurus(invoices.openSale), kurus(invoices.overdueSale)], h120: await p.hesap("120"), h128: await p.hesap("128"), bosHareket: tum.rows.filter(row => /^Devir: /.test(row[3]) && !row[4] && !row[5]).length };
      await p.mutabakat(`${devirli ? "devirli" : "devirsiz"} ${gun}`);
      return sonuc;
    };
    const ilk = await oku(OKUMA);
    const iade = await p.ok("iade oku", side.api.get(p.w(`invoices/${O.S9b.iade}`)));
    s.gun(DEVIR2);
    const plan2 = devirli ? await devret(side.api, company, "2027-12-31") : await p.kilit("2027-12-31");
    const yazilan2 = devirli ? dosya() : [];
    return { ilk, ikinci: await oku(OKUMA2), kunye: [iade.originalNumber, iade.originalDate], O, plan, plan2, yazilan, yazilan2 };
  } finally {
    await side.server.close();
  }
}
const yalin = r => ({ liste: r.liste, secici: r.secici, bakiye: r.bakiye, gecikmis: r.gecikmis, supheli: r.supheli, kart: r.kart, yas: r.yas });

describe("2.5.4 D1 — şüpheliye alınmış fatura devirli dosyada: devirli = devirsiz", () => {
  let devirsiz;
  let devirli;
  before(async () => {
    devirsiz = await kos(false);
    devirli = await kos(true);
  }, { timeout: 900_000 });
  for (const [no, { ad, beklenen }] of Object.entries(HUCRELER)) {
    it(`(${no}) ${ad}`, () => {
      const es = devirsiz.ilk[no];
      assert.ok(es, `devirsiz adım yapılamadı: ${devirsiz.ilk.hata[no]}`);
      assert.deepEqual([es.liste, es.secici, es.bakiye], [beklenen.fatura, beklenen.fatura, beklenen.bakiye * 100], `devirsiz ↔ elle: ${JSON.stringify(es)}`);
      if (beklenen.gecikmis !== undefined) assert.deepEqual([es.gecikmis, es.supheli], [`${beklenen.gecikmis * 100}/0`, beklenen.supheli * 100], `devirsiz ↔ elle: ${JSON.stringify(es)}`);
      if (beklenen.kart) assert.equal(es.kart, beklenen.kart, "devirsiz ↔ elle: kart");
      assert.ok(devirli.ilk[no], `devirli dosyada adım yapılamadı: ${devirli.ilk.hata[no]}`);
      assert.deepEqual(yalin(devirli.ilk[no]), yalin(es), "devirli = devirsiz");
      assert.equal(devirli.ilk[no].bosKalem, 0, "cari hareketlerinde 0,00 TL'lik kalem satırı görünmez");
      assert.deepEqual(devirli.ilk[no].notlar, [], "yeni sürümün devrinde rapor notu yok");
    });
  }
  it("(sütunlar) Fatura Tutarı, vade ve fatura tarihi asıl belgenin", () => {
    for (const no of ["S1", "S2", "S6"]) assert.deepEqual(devirli.ilk[no].sutunlar.map(({ no: _, ...row }) => row), [{ vade: "01.07.2026", gun: "01.06.2026", tutar: 360000 }, { vade: "01.08.2026", gun: "15.06.2026", tutar: 240000 }], no);
  });
  it("(künye) devirden önce yazılmış iade asıl faturanın no ve tarihini gösterir", () => {
    assert.deepEqual(devirli.kunye, [devirli.O.S9b.Y.no, Y.gun]);
  });
  it("(bütün şirket) Açık Alacak, Genel Bakış, 120 / 128 iki dosyada aynı; hareket raporunda boş satır yok", () => {
    const toplam = Object.values(HUCRELER).reduce((sum, h) => sum + Object.values(h.beklenen.fatura).reduce((a, b) => a + b, 0), 0) * 100;
    assert.equal(devirsiz.ilk.sirket.acikAlacak, toplam, "devirsiz ↔ elle");
    assert.deepEqual(devirli.ilk.sirket, devirsiz.ilk.sirket);
    assert.equal(devirli.ilk.sirket.bosHareket, 0);
  });
  it("(yazılan satırlar) devir faturaya kalem, şüpheli paya faturasını taşıyan parça yazar; bakiyesi yalnız şüpheli olan cariye toplam satırı yazılmaz", () => {
    const satirlar = no => devirli.yazilan.filter(row => row.cari === devirli.O[no].C).map(row => [row.id.replace(devirli.O[no].X?.id || "-", "X").replace(devirli.O[no].Y?.id || "-", "Y").replace(/-supheli-[^:]+:/, "-supheli:").replace(/^devir-2026-/, ""), row.tutar, row.vade]).sort((a, b) => (a[0] < b[0] ? -1 : 1));
    assert.deepEqual(satirlar("S1"), [["kalem-inv:X", 0, X.vade], ["kalem-inv:Y", 0, Y.vade], ["supheli:1i.X", 360000, X.vade], ["supheli:2i.Y", 240000, Y.vade]]);
    assert.deepEqual(satirlar("S2").filter(([id]) => !id.startsWith("cari")), [["kalem-inv:X", 0, X.vade], ["kalem-inv:Y", 100000, Y.vade], ["supheli:1i.X", 360000, X.vade], ["supheli:2i.Y", 140000, Y.vade]]);
  });
  it("(ön izleme sayıları) 0,00 TL'lik kalem açık fatura sayılmaz: devirli dosyanın sayıları eskisi gibi", () => {
    // Devredilen (şüpheli dışı) açık fatura: S2 1.000 · S7 1.000 · S14 1.000 · D1 iki · D2 iki = 7 belge, 15.000 TL.
    const { satis, satisMinor } = devirli.plan.sayilar.acikFatura;
    assert.deepEqual([satis, satisMinor], [7, 1500000]);
  });
  it("(ikinci devir) 2027 → 2028: açık tutarlar, bakiye, gecikmiş, şüpheli ve yaşlandırma yine devirsizle aynı", () => {
    for (const no in HUCRELER) {
      const [a, b] = [devirli.ikinci[no], devirsiz.ikinci[no]];
      assert.ok(a && b, `${no}: ${devirli.ikinci.hata[no] || ""}`);
      assert.deepEqual([a.tutarlar, a.secici, a.bakiye, a.gecikmis, a.supheli, a.kart, a.yas], [b.tutarlar, b.secici, b.bakiye, b.gecikmis, b.supheli, b.kart, b.yas], no);
      assert.equal(a.bosKalem, 0, `${no}: 0,00 TL'lik kalem satırı görünmez`);
    }
    assert.deepEqual(devirli.ikinci.sirket, devirsiz.ikinci.sirket);
  });
});

// Devri Yenile: eski sürümün devri bugünkü kodla tamamlanır; yeni sürümün devrinde Aralık düzeltmesi şüpheli payı başka faturaya kaydırsa da Ocak'ın fatura bağı yerinde kalır.
const cumle = (tutar, yol) => `2026'dan devreden ${tutar} şüpheli alacağın faturaları bu listede yok; bu devir eski sürümle yapıldı. Görmek için: Yönetim › Yıl Sonu Devri › ${yol}.`;
const tekSatir = text => String(text).replace(/\s+/g, " ");
/** Hücre adımlarını sırayla yürütür (tek dosya): { ad: [adım…] } → { ad: { C, X, Y… } }. */
async function yuru(p, s, isler) {
  const O = {};
  for (const no in isler) O[no] = { C: await p.cari(`Cari ${no}`), hedef(ad) { return `devir-2026-kalem-inv:${this[ad].id}`; } };
  for (const { gun, no, f } of Object.entries(isler).flatMap(([no, adimlar]) => adimlar.map(([gun, f]) => ({ gun, no, f }))).sort((a, b) => (a.gun < b.gun ? -1 : a.gun > b.gun ? 1 : 0))) {
    s.gun(gun);
    await f(p, O[no]);
  }
  return O;
}
const okunan = async (p, o) => {
  const { satirlar, notlar } = await p.acikFaturalar(o.C);
  const { bakiye, gecikmis, supheli } = await p.oku(o.C);
  return { liste: kalanlar(o, satirlar, (row, f) => row.no === f.no), secici: kalanlar(o, await p.secici(o.C), (row, f) => row.id.split(":").at(-1) === f.id), notlar, para: [bakiye, gecikmis, supheli] };
};
const beklenenHal = (fatura, para, notlar = []) => ({ liste: fatura, secici: fatura, notlar, para });
const yenile = async (api, company, duzelt = null) => {
  const is = await yenileBaslat(api, company);
  if (duzelt) await duzelt(islemler(api, company, url => oturum(url, company, is)));
  const son = await bitir(api, is);
  assert.equal(son.state, "done", `Devri Yenile: ${JSON.stringify(son.nedenler || son).slice(0, 900)}`);
};

for (const [eskiSurum, { yol, yenilenir }] of Object.entries(ESKILER)) {
  describe(`2.5.4 D1 — ${eskiSurum} ile devredilmiş dosya`, { skip: tagsAvailable([eskiSurum]) ? false : `${eskiSurum} etiketi yok (git fetch --tags)` }, () => {
    const kok = mkdtempSync(path.join(tmpdir(), "d1-eski-"));
    const dizin = { dataDir: path.join(kok, "data"), backupDir: path.join(kok, "backups") };
    after(() => removeTestDir(kok));
    it(`rapor nedenini ve yolunu söyler; ${yenilenir ? "Devri Yenile faturaları ve Ocak bağını geri getirir" : "Devri Yenile bu devri açmaz"}; yenilenmeden ikinci kez devredilen dosyada yanlış yol gösterilmez`, { timeout: 900_000 }, async () => {
      const ikiFatura = [fatura("X", X), fatura("Y", Y)];
      // N1: tamamı şüpheli · N5: Ocak'ta (devirden önce) Y'ye bağlı 1.000 · N2: Y'nin 1.400'ü şüpheli; yükseltmeden sonra eski kalemine bağlı 500.
      const N = { N1: [...ikiFatura, sup(6000)], N5: [...ikiFatura, sup(6000), ["2027-01-04", (p, o) => p.kayit(o.C, "in", 1000, "2027-01-04", { invoiceId: o.Y.id })]], N2: [...ikiFatura, sup(5000)] };
      const s = saat("2026-01-02");
      const eski = await bootVersion(eskiSurum, { ...dizin, now: s.now, env: { HUKUK_LICENSE_URL: "http://127.0.0.1:9" } });
      const dosyalar = {};
      try {
        const api = await eski.login();
        for (const ad of ["Yenilenen", "Yenilenmeyen"]) {
          s.gun("2026-01-02");
          const company = ad === "Yenilenen" ? (await api.post("/api/companies", { name: ad })).data.company.id : "sirket-001"; // en fazla iki şirket
          dosyalar[ad] = { company, O: await yuru(islemler(api, company), s, ad === "Yenilenen" ? N : { N1: N.N1 }) };
          s.gun(DEVIR);
          await devret(api, company, "2026-12-31");
        }
      } finally {
        await eski.close();
      }
      const yeni = saat("2027-01-06");
      const side = await boot({ ...dizin, now: yeni.now });
      try {
        const { company, O } = dosyalar.Yenilenen;
        const p = islemler(side.api, company);
        assert.deepEqual(await okunan(p, O.N1), beklenenHal({}, [600000, "0/0", 600000], [cumle("6.000,00 TL", yol)]), "fatura listede yok, cümle nedenini ve yolunu söyler");
        assert.deepEqual((await p.acikFaturalar()).notlar, [cumle("17.000,00 TL", yol)], "cari seçilmeden: şirketin toplamı");
        assert.deepEqual((await p.acikFaturalar(await p.cari("Şüphelisiz"))).notlar, [], "şüpheli alacağı olmayan caride cümle yok");
        const dosyaMetni = async () => {
          const [pdf, xlsx] = await Promise.all(["pdf", "xlsx"].map(tur => side.api.raw("GET", p.w(`report-center/acik-faturalar/${tur}?account=${O.N1.C}`))));
          assert.deepEqual([pdf.status, xlsx.status], [200, 200]);
          return { pdf: tekSatir(pdfText(pdf.buffer)), excel: tekSatir(Object.values(xlsxSheets(xlsx.buffer))[0].flat().join(" ")) };
        };
        const once = await dosyaMetni();
        assert.ok(once.pdf.includes(cumle("6.000,00 TL", yol)) && once.excel.includes(cumle("6.000,00 TL", yol)), `PDF ve Excel'de aynı cümle: ${JSON.stringify(once).slice(0, 600)}`);
        if (yenilenir) {
          await p.kayit(O.N2.C, "in", 500, "2027-01-06", { invoiceId: O.N2.hedef("Y") });
          await yenile(side.api, company);
          yeni.gun(OKUMA);
          assert.deepEqual(await okunan(p, O.N1), beklenenHal({ X: 3600, Y: 2400 }, [600000, "0/0", 600000]));
          assert.deepEqual(await okunan(p, O.N5), beklenenHal({ X: 3600, Y: 1400 }, [500000, "0/0", 500000]), "devirden önceki bağlı tahsilat yine Y'nin");
          assert.deepEqual(await okunan(p, O.N2), beklenenHal({ X: 3600, Y: 1900 }, [550000, "100000/0", 450000]), "eski kaleme bağlı tahsilat yerinde");
          const sonra = await dosyaMetni();
          assert.ok(!/şüpheli alacağın faturaları/.test(sonra.pdf + sonra.excel), "yenilemeden sonra cümle PDF ve Excel'de de yok");
          await p.mutabakat(`${eskiSurum}: yenilemeden sonra`);
        } else {
          // Kaynağın şeması eski: cümle Devri Yenile'yi gösterseydi yönetici bu redde varırdı. Yenileme bir gün bu devri de açarsa burası kırmızıya döner ve cümle Devri Yenile'ye çevrilir.
          const red = await side.api.post("/api/admin/devir/yenile", { company, gerekce: "Aralık düzeltmesi", uyari: true });
          assert.deepEqual([red.status, red.data.code], [409, "yenile:sema-farki"], JSON.stringify(red.data).slice(0, 400));
        }
        yeni.gun(DEVIR2);
        await devret(side.api, dosyalar.Yenilenmeyen.company, "2027-12-31");
      } finally {
        await side.server.app.close();
      }
      // 001'in devri program yeniden açılınca uygulanır.
      const ikinci = saat(DEVIR2);
      const son = await boot({ ...dizin, now: ikinci.now });
      try {
        const { company, O } = dosyalar.Yenilenmeyen;
        const p = islemler(son.api, company);
        ikinci.gun(OKUMA2);
        assert.equal((await p.ok("kilit oku", son.api.get(p.w("ledger/lock")))).devirBase, "2027-12-31", "ön koşul: ikinci devir uygulandı");
        const { para, notlar } = await okunan(p, O.N1);
        assert.deepEqual([para, notlar], [[600000, "0/0", 600000], []], "ikinci devri bugünkü sürüm yaptı: 'bu devir eski sürümle yapıldı' denmez (Devri Yenile o faturaları getiremez)");
        await p.mutabakat(`${eskiSurum}: yenilenmeden ikinci devirden sonra`);
      } finally {
        await son.server.app.close();
      }
    });
  });
}

describe("2.5.4 D1 — bugünkü sürümün devri yenilenir", () => {
  it("Aralık düzeltmesi şüpheli payı Y'ye kaydırır: Y'ye bağlı Ocak tahsilatı 'çakışma' sayılmaz, yenileme biter", { timeout: 600_000 }, async () => {
    const s = saat("2026-01-02");
    const side = await boot({ now: s.now });
    try {
      const company = (await side.api.post("/api/companies", { name: "D1 Yenile" })).data.company.id;
      const p = islemler(side.api, company);
      const ikiFatura = [fatura("X", X), fatura("Y", Y)];
      // P1: tamamı şüpheli, Y'nin 0,00 TL'lik kalemine bağlı 1.000 · P2: 2.000 şüpheli (X'te), Y'ye bağlı 1.500; X'in vadesi 01.09.2026'ya düzeltilince en eski borç Y olur, 2.000 şüpheli pay ona geçer.
      const O = await yuru(p, s, { P1: [...ikiFatura, sup(6000)], P2: [...ikiFatura, sup(2000)] });
      s.gun(DEVIR);
      await devret(side.api, company, "2026-12-31");
      s.gun(OCAK);
      await p.kayit(O.P1.C, "in", 1000, OCAK, { invoiceId: O.P1.hedef("Y") });
      await p.kayit(O.P2.C, "in", 1500, OCAK, { invoiceId: O.P2.hedef("Y") });
      const once = await okunan(p, O.P1);
      assert.deepEqual(once, beklenenHal({ X: 3600, Y: 1400 }, [500000, "0/0", 500000]));
      assert.deepEqual(await okunan(p, O.P2), beklenenHal({ X: 3600, Y: 900 }, [450000, "250000/0", 200000]), "ön koşul: pay X'te");
      await yenile(side.api, company, oturumda => oturumda.vadeDegistir(O.P2.C, O.P2.X, X.gun, X.tutar / 100, acik, "2026-09-01"));
      s.gun(OKUMA);
      assert.deepEqual(await okunan(p, O.P1), once, "düzeltilmeyen caride hiçbir sayı değişmez");
      // Elle: 2.000 şüpheli artık Y'de; bağlı 1.500 önce Y'nin şüpheli payını düşürür → 500 şüpheli kalır; bakiye 4.500'ün 4.000'i gecikmiş.
      assert.deepEqual(await okunan(p, O.P2), beklenenHal({ X: 3600, Y: 900 }, [450000, "400000/0", 50000]));
      await p.mutabakat("yenilemeden sonra");
    } finally {
      await side.server.close();
    }
  });
});
