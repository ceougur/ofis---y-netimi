// 2.5.4 D1 tur 2 (dar kontrol dk-d1: YÜKSEK-1, ORTA-1). İki aile, ikisinde de devirli dosya = devirsiz dosya (S-KD3-3 = a):
//   A) TAMAMI şüpheliye alınmış faturaya, devir yapılmadan önce Ocak'ta bağlanmış tahsilat. D1'in ilk hâlinde devir (ve Devri Yenile) bütün şirkette "Devir Denetimi Tutmadı" diye duruyordu: 128 100,00 eksik,
//      120 100,00 fazla düşüyordu. Yayımlanmış 2.5.3 aynı veriyi devrediyordu.
//   B) Şüpheliye alınmış faturasız borcun (Borç Yaz) ileri vadesi: devir satırına vade yerine hareket gününü yazıyordu; yeni yılda borç, vadesi önce gelen faturanın önüne geçiyor, tahsilat faturayı kapatmıyordu.
// KÂHİN (ders 5): devredilmeyen ve KİLİTLENMEYEN ikiz (31.12 kilidi borç sırasını dondurur — bu testin konusu olan farkı gizler); beklenen sayılar ayrıca ELLE: bağlı tahsilat kendi faturasına, bağsız para en eski
// vadeye, şüpheli pay en eski borçtan; bağlı tahsilatın şüpheliden düşen kısmı faturanın o anki şüpheli payı (S25 / S14).
// Taban (A): X 900 (vade 28.12.2026) · Y 600 (vade 01.03.2027) · 02.12'de bağsız 500 · 20.12'de şüpheliye. 31.12'de X'in 400'ü, Y'nin 600'ü açık.
// DERS 59 — hangi yanlış kod bu testi geçerdi? Bağı her zaman bırakan (D1'in ilk hâli): A1, A2, A3, A6, A8, A9, A10, A13, A14; bağı her zaman koparan (2.5.3): "bağın biçimi" (A4, A7, A11);
//   açığı bağların toplamıyla karşılaştırıp hepsini koparan: A6 (ilk bağ kalır); kısmen şüpheliyi de koparan: A5 (128 aynı, bağ kalemde durmalı); payı hareket günüyle dizen: B1–B4; hareket gününü yitiren: B "yaşlandırma" ve ikinci devir.
import assert from "node:assert/strict";
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { before, describe, it } from "node:test";
import { boot } from "./banka-210-ortak.mjs";
import { bitir, oturum, read, yenileBaslat } from "./fixtures/d4c2-yenile-ortak.mjs";
import { previewOf } from "./fixtures/devir-d4b1-ortak.mjs";
import { waitJob } from "./fixtures/devir-d4b2-ortak.mjs";
import { liveOf } from "./fixtures/devir-d4c1-ortak.mjs";
import { acik, islemler, saat } from "./fixtures/para-254-ortak.mjs";
import { bootVersion, tagsAvailable } from "./guvenilirlik/surumler.mjs";
import { removeTestDir } from "./helpers.mjs";

process.env.HUKUK_LICENSE_URL ||= "http://127.0.0.1:9";
const DEVIR = "2027-01-05"; // K = 31.12.2026
const OKUMA = "2027-01-25";
const DEVIR2 = "2028-01-05";
const OKUMA2 = "2028-01-20";

const fatura = (ad, tutar, gun, vade, pesin = 0) => [gun, async (p, o) => { o[ad] = await p.fatura(o.C, gun, tutar / 100, { ...acik, cash: pesin ? [{ method: "cash", amount: pesin }] : [] }, { fiyat: 100, vade }); }];
const tahsilat = (tutar, gun, hedef = "", ek = {}) => [gun, (p, o) => p.kayit(o.C, "in", tutar, gun, { ...ek, ...(hedef ? { invoiceId: o.hedef(hedef, gun) } : {}) })];
const supheli = (tutar, gun = "2026-12-20") => [gun, (p, o) => p.supheli(o.C, tutar, gun)];
const borc = (tutar, gun, dueDate) => [gun, (p, o) => p.kayit(o.C, "debt", tutar, gun, { dueDate })];
const iade = (hedef, tutar, gun) => [gun, (p, o) => p.iade(o.C, { ...o[hedef], ...(o.devirli && gun >= DEVIR ? { arsiv: `arsiv:2026:${o[hedef].id}` } : {}) }, gun, tutar / 100)];
const alis = (tutar, gun) => [gun, (p, o) => p.fatura(o.C, gun, tutar / 100, acik, { fiyat: 100, kind: "purchase" })];
const cek = (tutar, gun, hedef) => [gun, (p, o) => p.ok("çek", p.api.post(p.w("cheques"), { direction: "in", instrument: "cheque", amount: String(tutar), accountId: o.C, serialNo: `CEK-${tutar}`, bankName: "Banka", issueDate: gun, receivedDate: gun, date: gun, dueDate: "2027-04-01", invoiceId: o.hedef(hedef, gun), allowDuplicate: true }))];

const X = fatura("X", 900, "2026-08-11", "2026-12-28");
const Y = fatura("Y", 600, "2026-08-26", "2027-03-01");
const taban = [X, Y, tahsilat(500, "2026-12-02")];
// Hücreler: { ad, adimlar, beklenen: { fatura: Kalan'lar, bakiye, supheli (128) } } — TL; 120 = bakiye − 128.
const HUCRELER = {
  A1: { ad: "tamamı (1.000) şüpheli; Ocak'ta X'e 500: 100'ü Y'ye kayar, 500'ün tamamı 128'den", adimlar: [...taban, supheli(1000), tahsilat(500, "2027-01-03", "X")], beklenen: { fatura: { Y: 500 }, bakiye: 500, supheli: 500 } },
  A2: { ad: "500'ü şüpheli (X'in tamamı + Y'nin 100'ü); Ocak'ta X'e 500", adimlar: [...taban, supheli(500), tahsilat(500, "2027-01-03", "X")], beklenen: { fatura: { Y: 500 }, bakiye: 500, supheli: 0 } },
  A3: { ad: "bağsız para yerine 300'lük alış faturası; 1.200 şüpheli; Ocak'ta X'e 700", adimlar: [X, Y, alis(300, "2026-10-16"), supheli(1200), tahsilat(700, "2027-01-03", "X")], beklenen: { fatura: { Y: 500 }, bakiye: 500, supheli: 500 } },
  A4: { ad: "Ocak'ta X'e 400 = 31.12 açığı: hiçbir para kaymaz", adimlar: [...taban, supheli(1000), tahsilat(400, "2027-01-03", "X")], beklenen: { fatura: { Y: 600 }, bakiye: 600, supheli: 600 } },
  A5: { ad: "X'in yalnız 200'ü şüpheli; Ocak'ta X'e 500: 200'ü 128'den, 300'ü 120'den", adimlar: [...taban, supheli(200), tahsilat(500, "2027-01-03", "X")], beklenen: { fatura: { Y: 500 }, bakiye: 500, supheli: 0 } },
  A6: { ad: "Ocak'ta X'e iki kez 300", adimlar: [...taban, supheli(1000), tahsilat(300, "2027-01-03", "X"), tahsilat(300, "2027-01-04", "X")], beklenen: { fatura: { Y: 400 }, bakiye: 400, supheli: 400 } },
  A7: { ad: "şüpheli kayıt yok; Ocak'ta X'e 500", adimlar: [...taban, tahsilat(500, "2027-01-03", "X")], beklenen: { fatura: { Y: 500 }, bakiye: 500, supheli: 0 } },
  A8: { ad: "Ocak'ta X'e 500, ardından X'e 300", adimlar: [...taban, supheli(1000), tahsilat(500, "2027-01-03", "X"), tahsilat(300, "2027-01-04", "X")], beklenen: { fatura: { Y: 200 }, bakiye: 200, supheli: 200 } },
  A9: { ad: "Ocak'ta X'e 500 ve Y'ye 100", adimlar: [...taban, supheli(1000), tahsilat(500, "2027-01-03", "X"), tahsilat(100, "2027-01-04", "Y")], beklenen: { fatura: { Y: 400 }, bakiye: 400, supheli: 400 } },
  A10: { ad: "iki şüpheli kayıt (600 + 400); Ocak'ta önce bağsız 200, sonra X'e 500", adimlar: [...taban, supheli(600), supheli(400, "2026-12-22"), tahsilat(200, "2027-01-02"), tahsilat(500, "2027-01-03", "X")], beklenen: { fatura: { Y: 300 }, bakiye: 300, supheli: 300 } },
  A11: { ad: "400'ü şüpheli (tam X); Ocak'ta X'e 300", adimlar: [...taban, supheli(400), tahsilat(300, "2027-01-03", "X")], beklenen: { fatura: { X: 100, Y: 600 }, bakiye: 700, supheli: 100 } },
  A12: { ad: "Ocak'ta X'e 200 iade ve 300 tahsilat", adimlar: [...taban, supheli(1000), iade("X", 200, "2027-01-03"), tahsilat(300, "2027-01-04", "X")], beklenen: { fatura: { Y: 500 }, bakiye: 500, supheli: 500 } },
  A13: { ad: "Ocak'ta X'e bağlı 500'lük çek", adimlar: [...taban, supheli(1000), cek(500, "2027-01-03", "X")], beklenen: { fatura: { Y: 500 }, bakiye: 500, supheli: 500 } },
  A14: { ad: "Ocak'ta X'e 500; devirden sonra Y'ye 300", adimlar: [...taban, supheli(1000), tahsilat(500, "2027-01-03", "X"), tahsilat(300, "2027-01-08", "Y")], beklenen: { fatura: { Y: 200 }, bakiye: 200, supheli: 200 } },
  // B) Fatura 500 (18.08, 300 peşin, vade 01.10.2026) · Borç Yaz 900 (08.06, vade 01.02.2027).
  B1: { ad: "tamamı (1.100) şüpheli; devirden sonra 700: önce fatura", adimlar: [fatura("X", 500, "2026-08-18", "2026-10-01", 300), borc(900, "2026-06-08", "2027-02-01"), supheli(1100), tahsilat(700, "2027-01-12")], beklenen: { fatura: {}, bakiye: 400, supheli: 400 } },
  B2: { ad: "B1 + devirden sonra faturaya 100 iade", adimlar: [fatura("X", 500, "2026-08-18", "2026-10-01", 300), borc(900, "2026-06-08", "2027-02-01"), supheli(1100), iade("X", 100, "2027-01-10"), tahsilat(700, "2027-01-12")], beklenen: { fatura: {}, bakiye: 300, supheli: 300 } },
  B3: { ad: "500'ü şüpheli; devirden sonra 300", adimlar: [fatura("X", 500, "2026-08-18", "2026-10-01", 300), borc(900, "2026-06-08", "2027-02-01"), supheli(500), tahsilat(300, "2027-01-12")], beklenen: { fatura: {}, bakiye: 800, supheli: 200 } },
  B4: { ad: "tamamı şüpheli; devirden sonra Şüpheliden Çıkar", adimlar: [fatura("X", 500, "2026-08-18", "2026-10-01", 300), borc(900, "2026-06-08", "2027-02-01"), supheli(1100), ["2027-01-12", async (p, o) => {
    const { records } = await p.ok("şüpheli kayıtlar", p.api.get(p.w(`accounts/${o.C}/doubtful`)));
    await p.ok("Şüpheliden Çıkar", p.api.post(p.w(`accounts/${o.C}/doubtful/${records[0].id}/release`), { date: "2027-01-12", reason: "ödeyecek", note: "ödeyecek" }));
  }]], beklenen: { fatura: { X: 200 }, bakiye: 1100, supheli: 0 } },
  B5: { ad: "tamamı şüpheli, yeni yılda hareket yok", adimlar: [fatura("X", 500, "2026-08-18", "2026-10-01", 300), borc(900, "2026-06-08", "2027-02-01"), supheli(1100)], beklenen: { fatura: { X: 200 }, bakiye: 1100, supheli: 1100 } },
};

/** Programın kendi devri (ön izleme → uygula → bitiş). */
async function devret(api, company, cutoff) {
  const preview = await previewOf(api, { company, cutoff });
  assert.equal(preview.state, "done", `ön izleme ${cutoff}: ${JSON.stringify(preview.error || {}).slice(0, 400)}`);
  const started = await api.post("/api/admin/devir/uygula", { company, cutoff, option: "borc-alacak", previewId: preview.id });
  assert.equal(started.status, 200, `devir ${cutoff}: ${started.status} ${JSON.stringify(preview.result?.onDenetim?.durdurur || started.data).slice(0, 600)}`);
  const job = await waitJob(api, started.data.id);
  assert.equal(job.state, "done", `devir ${cutoff}: ${JSON.stringify(job.nedenler || job.error || job).slice(0, 900)}`);
}
const yenile = async (api, company, duzelt = null) => {
  const is = await yenileBaslat(api, company);
  if (duzelt) await duzelt(islemler(api, company, url => oturum(url, company, is)));
  const son = await bitir(api, is);
  assert.equal(son.state, "done", `Devri Yenile: ${JSON.stringify(son.nedenler || son).slice(0, 900)}`);
};
/** Hücre adımları gün sırasıyla; adım yapılamazsa hücrenin hatası yazılır (öbür hücreler sürer). */
async function yuru(p, s, isler, O, hata) {
  for (const { gun, no, f } of isler) {
    s.gun(gun);
    if (!hata[no]) try { await f(p, O[no]); } catch (error) { hata[no] = `${gun}: ${error.message}`.slice(0, 300); }
  }
}
const siraliAdimlar = hucreler => Object.entries(hucreler).flatMap(([no, h]) => (h.adimlar || h).map(([gun, f]) => ({ gun, no, f }))).sort((a, b) => (a.gun < b.gun ? -1 : a.gun > b.gun ? 1 : 0));
const cariler = async (p, hucreler, devirli) => {
  const O = {};
  for (const no in hucreler) O[no] = { C: await p.cari(`Cari ${no}`), devirli, hedef(ad, gun) { return devirli && gun >= DEVIR ? `devir-2026-kalem-inv:${this[ad].id}` : this[ad].id; } };
  return O;
};
const adlandir = (o, liste, kimlik) => Object.fromEntries(liste.map(row => [["X", "Y"].find(ad => o[ad] && kimlik(row, o[ad])) || `?${row.no || row.id}`, row.kalan / 100]).sort(([a], [b]) => (a < b ? -1 : 1)));
const okunan = async (p, no, o) => {
  const { bakiye, gecikmis, supheli: s128 } = await p.oku(o.C);
  const { rows } = await p.ok("Vade Takip", p.api.get(p.w("overview/vade-takip")));
  const yas = (await p.rapor("alacak-yaslandirma")).rows.find(row => row[0] === `Cari ${no}`);
  const af = (await p.acikFaturalar(o.C)).satirlar;
  return {
    fatura: adlandir(o, af, (row, f) => row.no === f.no), secici: adlandir(o, (await p.secici(o.C)).filter(row => row.kalan), (row, f) => row.id.split(":").at(-1) === f.id), bakiye: bakiye / 100, supheli: s128 / 100, gecikmis,
    vadeler: rows.filter(row => row.party === `Cari ${no}`).map(row => `${row.date} ${row.amount} ${row.direction}`).sort(), yas: (yas || ["yok"]).slice(1),
    tutarlar: af.map(row => row.kalan).sort((a, b) => a - b),
  };
};

async function kos(devirli) {
  const s = saat("2026-01-02");
  const side = await boot({ now: s.now });
  try {
    const company = (await side.api.post("/api/companies", { name: "D1 Ocak" })).data.company.id;
    const p = islemler(side.api, company);
    const O = await cariler(p, HUCRELER, devirli);
    const isler = siraliAdimlar(HUCRELER);
    const hata = {};
    await yuru(p, s, isler.filter(is => is.gun < DEVIR), O, hata);
    s.gun(DEVIR);
    if (devirli) await devret(side.api, company, "2026-12-31");
    const baglar = devirli ? read(liveOf(side, company), "SELECT e.account_id AS cari, e.date AS gun, e.invoice_id AS bag, COALESCE((SELECT r.archive_id FROM archive_refs r WHERE r.src_table = 'account_entries' AND r.src_id = e.id AND r.field = 'invoice_id'), '') AS arsiv FROM account_entries e WHERE e.kind = 'in' AND e.date > '2026-12-31' AND e.devir_run = '' ORDER BY e.date, e.rowid") : [];
    await yuru(p, s, isler.filter(is => is.gun >= DEVIR), O, hata);
    const oku = async gun => {
      s.gun(gun);
      const sonuc = {};
      for (const no in HUCRELER) if (!hata[no]) sonuc[no] = await okunan(p, no, O[no]);
      sonuc.sirket = [await p.hesap("120"), await p.hesap("128"), (await p.acikFaturalar()).acikAlacak];
      await p.mutabakat(`${devirli ? "devirli" : "devirsiz"} ${gun}`);
      return sonuc;
    };
    const ilk = await oku(OKUMA);
    s.gun(DEVIR2);
    if (devirli) await devret(side.api, company, "2027-12-31");
    return { hata, O, baglar, ilk, ikinci: await oku(OKUMA2) };
  } finally {
    await side.server.close();
  }
}

describe("2.5.4 D1 tur 2 — şüpheli faturaya Ocak'ta bağlanmış tahsilat ve faturasız borcun ileri vadesi: devirli = devirsiz", () => {
  let devirsiz;
  let devirli;
  before(async () => {
    devirsiz = await kos(false);
    devirli = await kos(true);
  }, { timeout: 900_000 });
  for (const [no, { ad, beklenen }] of Object.entries(HUCRELER)) {
    it(`(${no}) ${ad}`, () => {
      const es = devirsiz.ilk[no];
      assert.ok(es, `devirsiz adım yapılamadı: ${devirsiz.hata[no]}`);
      assert.deepEqual({ fatura: es.fatura, bakiye: es.bakiye, supheli: es.supheli }, beklenen, "devirsiz ↔ elle");
      assert.ok(devirli.ilk[no], `devirli dosyada adım yapılamadı: ${devirli.hata[no]}`);
      assert.deepEqual(devirli.ilk[no], es, "devirli = devirsiz");
      assert.deepEqual(devirli.ilk[no].secici, beklenen.fatura, "Kapatılacak Fatura");
    });
  }
  it("(şirket) 120, 128 ve Açık Alacak elle hesapla ve iki dosyada aynı", () => {
    const topla = f => Object.values(HUCRELER).reduce((sum, { beklenen }) => sum + f(beklenen), 0) * 100;
    const elle = [topla(b => b.bakiye - b.supheli), topla(b => b.supheli), topla(b => Object.values(b.fatura).reduce((a, x) => a + x, 0))];
    assert.deepEqual([devirsiz.ilk.sirket, devirli.ilk.sirket], [elle, elle]);
  });
  it("(bağın biçimi) 31.12 açığına sığan bağ faturanın kaleminde kalır; sığmayan arşivdeki faturanın başvurusudur", () => {
    const bicim = no => devirli.baglar.filter(row => row.cari === devirli.O[no].C).map(row => {
      const { id } = devirli.O[no].X;
      return row.bag === `devir-2026-kalem-inv:${id}` && !row.arsiv ? "X kalemi" : !row.bag && row.arsiv === id ? "X arşivi" : row.bag || row.arsiv ? "öbür" : "bağsız";
    });
    assert.deepEqual(Object.fromEntries(["A1", "A2", "A3", "A4", "A5", "A6", "A7", "A8", "A10", "A11"].map(no => [no, bicim(no)])), {
      A1: ["X arşivi"], A2: ["X arşivi"], A3: ["X arşivi"], A4: ["X kalemi"], A5: ["X kalemi"], A6: ["X kalemi", "X arşivi"], A7: ["X kalemi"], A8: ["X arşivi", "X kalemi"], A10: ["bağsız", "X arşivi"], A11: ["X kalemi"],
    });
  });
  it("(yaşlandırma) faturasız borç hareket gününden (08.06.2026) yaşlanır, faturanın payı kendi vadesinden", () => {
    assert.deepEqual(devirli.ilk.B5.yas, devirsiz.ilk.B5.yas);
    assert.deepEqual(devirli.ilk.B4.vadeler.map(text => text.split(" ")[0]), ["2026-10-01", "2027-02-01"], "Vade Takip: fatura kendi vadesinde, borç kendi vadesinde");
  });
  it("(ikinci devir) 2027 → 2028: açık tutarlar, bakiye, gecikmiş, şüpheli, vadeler ve yaşlandırma yine devirsizle aynı", () => {
    for (const no in HUCRELER) {
      const [a, b] = [devirli.ikinci[no], devirsiz.ikinci[no]].map(({ tutarlar, bakiye, supheli: s128, gecikmis, vadeler, yas }) => ({ tutarlar, bakiye, s128, gecikmis, vadeler, yas }));
      assert.deepEqual(a, b, no);
    }
    assert.deepEqual(devirli.ikinci.sirket, devirsiz.ikinci.sirket);
  });
});

const satirNo = (side, company, C, gun) => read(liveOf(side, company), "SELECT id FROM account_entries WHERE account_id = ? AND date = ? AND kind = 'in' AND devir_run = ''", C, gun)[0].id;
const tahsilatDuzelt = (p, C, id, tutar, gun, ek = {}) => p.ok(`tahsilat düzelt ${gun}`, p.api.put(p.w(`accounts/${C}/entries/${id}`), { kind: "in", amount: String(tutar), date: gun, note: `in ${tutar}`, method: "cash", similarOk: true, cashForce: true, ...ek }));
const hal = async (p, no, o) => {
  const { fatura: acikFatura, bakiye, supheli: s128 } = await okunan(p, no, o);
  return { fatura: acikFatura, bakiye, supheli: s128 };
};

describe("2.5.4 D1 tur 2 — Devri Yenile", () => {
  it("bugünkü sürümün devri iki kez yenilenir: Aralık düzeltmesi bağı açığa sığdırırsa bağ kaleme döner, sığmaz ederse arşive; kullanıcının devirden sonra kurduğu bağ korunur", { timeout: 900_000 }, async () => {
    const s = saat("2026-01-02");
    const side = await boot({ now: s.now });
    try {
      const company = (await side.api.post("/api/companies", { name: "D1 Ocak Yenile" })).data.company.id;
      const p = islemler(side.api, company);
      const A1 = HUCRELER.A1.adimlar;
      const isler = { R0: A1, R1: A1, R2: [...taban, supheli(500), tahsilat(400, "2027-01-03", "X")], R3: A1 };
      const O = await cariler(p, isler, true);
      const hata = {};
      await yuru(p, s, siraliAdimlar(isler), O, hata);
      assert.deepEqual(hata, {}, "ön koşul: bütün adımlar yapıldı");
      s.gun(DEVIR);
      await devret(side.api, company, "2026-12-31");
      const bag = no => read(liveOf(side, company), "SELECT invoice_id AS bag FROM account_entries WHERE account_id = ? AND date = '2027-01-03'", O[no].C)[0].bag;
      const kalem = (no, ad) => `devir-2026-kalem-inv:${O[no][ad].id}`;
      assert.deepEqual([bag("R0"), bag("R1"), bag("R2"), bag("R3")], ["", "", kalem("R2", "X"), ""], "ön koşul: R2'nin bağı açığa sığar, öbürleri sığmaz");
      s.gun("2027-01-08");
      await tahsilatDuzelt(p, O.R3.C, satirNo(side, company, O.R3.C, "2027-01-03"), 500, "2027-01-03", { invoiceId: kalem("R3", "Y") });
      const r3 = { fatura: { X: 400, Y: 100 }, bakiye: 500, supheli: 500 };
      assert.deepEqual(await hal(p, "R3", O.R3), r3, "ön koşul: kullanıcı tahsilatı Y'ye bağladı");
      // Oturum: R1'in Aralık tahsilatı 500 → 300 (X'in açığı 600: bağ sığar); R2'ninki 500 → 700 (X'in açığı 200: 400'lük bağ sığmaz).
      await yenile(side.api, company, async oturumda => {
        await tahsilatDuzelt(oturumda, O.R1.C, satirNo(side, company, O.R1.C, "2026-12-02"), 300, "2026-12-02");
        await tahsilatDuzelt(oturumda, O.R2.C, satirNo(side, company, O.R2.C, "2026-12-02"), 700, "2026-12-02");
      });
      const beklenen = { R0: HUCRELER.A1.beklenen, R1: { fatura: { X: 100, Y: 600 }, bakiye: 700, supheli: 500 }, R2: { fatura: { Y: 400 }, bakiye: 400, supheli: 100 }, R3: r3 };
      for (const kez of ["yenilemeden sonra", "ikinci yenilemeden sonra"]) {
        if (kez.startsWith("ikinci")) await yenile(side.api, company);
        for (const no in beklenen) assert.deepEqual(await hal(p, no, O[no]), beklenen[no], `${no} ${kez}`);
        assert.deepEqual([bag("R0"), bag("R1"), bag("R2"), bag("R3")], ["", kalem("R1", "X"), "", kalem("R3", "Y")], kez);
        await p.mutabakat(kez);
      }
    } finally {
      await side.server.close();
    }
  });
  it("2.5.3 ile devredilmiş dosyada Devri Yenile biter; sayılar elle hesapla aynı", { timeout: 900_000, skip: tagsAvailable(["v2.5.3"]) ? false : "v2.5.3 etiketi yok (git fetch --tags)" }, async () => {
    const kok = mkdtempSync(path.join(tmpdir(), "d1-ocak-"));
    const dizin = { dataDir: path.join(kok, "data"), backupDir: path.join(kok, "backups") };
    try {
      const isler = Object.fromEntries(["A1", "A2", "A3", "A6", "B5"].map(no => [no, HUCRELER[no].adimlar]));
      const s = saat("2026-01-02");
      const eski = await bootVersion("v2.5.3", { ...dizin, now: s.now, env: { HUKUK_LICENSE_URL: "http://127.0.0.1:9" } });
      let company;
      let O;
      try {
        const api = await eski.login();
        company = (await api.post("/api/companies", { name: "D1 Ocak Eski" })).data.company.id;
        const p = islemler(api, company);
        O = await cariler(p, isler, true);
        const hata = {};
        await yuru(p, s, siraliAdimlar(isler), O, hata);
        assert.deepEqual(hata, {}, "ön koşul: bütün adımlar yapıldı");
        s.gun(DEVIR);
        await devret(api, company, "2026-12-31");
      } finally {
        await eski.close();
      }
      const yeni = saat("2027-01-06");
      const side = await boot({ ...dizin, now: yeni.now });
      try {
        const p = islemler(side.api, company);
        await yenile(side.api, company);
        for (const no in isler) assert.deepEqual(await hal(p, no, O[no]), HUCRELER[no].beklenen, no);
        await p.mutabakat("yenilemeden sonra");
      } finally {
        await side.server.app.close();
      }
    } finally {
      removeTestDir(kok);
    }
  });
});
