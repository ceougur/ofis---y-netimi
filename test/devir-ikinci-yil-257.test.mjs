// 2.5.7 P1 §2.1 — S-255-44 = A: 2026 devredildikten sonra geçen yılın faturasına 2027–2028'de bağlanan çek, tahsilat, mahsup ve iade 2027'nin devrini durdurmaz; bağ yeni kaleme taşınır, sahipsiz kalmaz,
// künyesi (arşiv yılı, belge no) belgenin KENDİ yılınındır. İkiz: aynı işler hiç devredilmemiş dosyada (31.12'lerde Dönem Kilidi). İkinci devirden sonra düzeltmesiz Devri Yenile de aynı sayıları verir.
// ESKİ KODDA KIRMIZI: 2027 devri "Fatura kapama bağı ve mahsup fişleri" / "Fatura ↔ çek/senet bağı" maddesinde durur.
// DERS 59 — hangi yanlış kod bu testi geçerdi? Yalnız bağı taşıyan (deneme-bag.diff) → künye sınaması ("Arşiv 2027 · Fatura"); boşalan bağın başvurusunu önceki devrin kalemiyle okuyan → "geç tahsilat" (mahsup kaybolur,
// 250 / 100); mahsupta karşı kalemi yalnız "entry" diye arayan → "yeni alışla mahsup".
import assert from "node:assert/strict";
import { before, describe, it } from "node:test";
import { boot } from "./banka-210-ortak.mjs";
import { liveOf } from "./fixtures/devir-d4c1-ortak.mjs";
import { bitir, yenileBaslat } from "./fixtures/d4c2-yenile-ortak.mjs";
import { devret, sorgu } from "./fixtures/ikiz-255-ortak.mjs";
import { islemler, saat } from "./fixtures/para-254-ortak.mjs";

const acikHesap = { rest: "open" };
const cekli = (tutar, seri) => ({ cash: [], cheques: [{ instrument: "cheque", amount: String(tutar), dueDate: "2028-03-01", serialNo: seri, bank: "Ziraat", drawer: "Keşideci" }], endorse: [], rest: "open" });
const satis = (tutar, odeme = acikHesap) => ["2026-12-01", async (p, o) => { o.f = await p.fatura(o.C, "2026-12-01", tutar / 100, odeme, { fiyat: 100, vade: "2027-02-10" }); }];
const hedef = async (p, o, taraf = "sale") => (await p.secici(o.C, taraf)).find(row => row.no === o.f.no).id;
const bagliTahsilat = (gun, tutar) => [gun, async (p, o) => p.kayit(o.C, "in", tutar, gun, { invoiceId: await hedef(p, o) })];
const alis = (gun, tutar) => [gun, async (p, o) => { o.a = await p.fatura(o.C, gun, 1, acikHesap, { kind: "purchase", fiyat: tutar, vade: "2028-06-01" }); }];
const mahsup = (gun, tutar) => [gun, async (p, o) => { const id = await hedef(p, o); await p.mahsup(o.a.id, String(id).startsWith("devir-") ? "entry" : "invoice", id, tutar, gun); }];
const OCAK = "2028-01-03";
// Beklenen (elle): bakiye ve açık satış / alış faturaları, TL. Dönem: 2026 işi → 05.01.2027 devir → 2027–2028 işi → 05.01.2028 devir.
const HUCRELER = {
  cekliSatis: { ad: "çekli satış (800, 500'ü çek)", adim: [satis(800, cekli(500, "C1"))], bakiye: 300, acik: ["satış 300"], kunye: true },
  cekliKapandi: { ad: "çekli satışın kalanı 2027'de bağlı tahsil edildi", adim: [satis(800, cekli(500, "C2")), bagliTahsilat("2027-05-01", 300)], bakiye: 0, acik: [], kunye: true },
  tahsilat: { ad: "2028 Ocak'ta bağlı tahsilat", adim: [satis(800), bagliTahsilat(OCAK, 300)], bakiye: 500, acik: ["satış 500"] },
  cek: { ad: "2028 Ocak'ta bağlı çek", adim: [satis(800), [OCAK, async (p, o) => p.ok("çek", p.api.post(p.w("cheques"), { direction: "in", instrument: "cheque", accountId: o.C, invoiceId: await hedef(p, o), amount: "300", issueDate: OCAK, dueDate: "2028-03-03", serialNo: "X1", bank: "Ziraat", similarOk: true }))]], bakiye: 500, acik: ["satış 500"] },
  iade: { ad: "2028 Ocak'ta iade", adim: [satis(800), [OCAK, async (p, o) => { o.i = await p.iade(o.C, o.f, OCAK, 4); }]], bakiye: 400, acik: ["satış 400"] },
  eskiMahsup: { ad: "2027 alışıyla 2028 Ocak'ta mahsup", adim: [satis(800), alis("2027-06-01", 300), mahsup(OCAK, 300)], bakiye: 500, acik: ["satış 500"] },
  yeniMahsup: { ad: "2028 alışıyla 2028 Ocak'ta mahsup", adim: [satis(800), alis("2028-01-02", 500), mahsup(OCAK, 300)], bakiye: 300, acik: ["alış 200", "satış 500"] },
  supheliIade: { ad: "şüpheli müşteriyi alacaklıya düşüren 2027 iadesi", adim: [satis(800), ["2026-12-12", (p, o) => p.supheli(o.C, 800, "2026-12-12")], bagliTahsilat("2027-04-02", 600), ["2027-05-01", (p, o) => p.iade(o.C, o.f, "2027-05-01", 4)]], bakiye: -200, acik: ["alış 200"] },
  geriOdenenIade: { ad: "iadesi 2027'de geri ödenmiş caride 2028 Ocak'ta Alacak Yaz", adim: [satis(300), satis(400), bagliTahsilat("2026-12-20", 400), ["2027-01-02", (p, o) => p.iade(o.C, o.f, "2027-01-02", 1)], ["2027-06-09", (p, o) => p.kayit(o.C, "out", 100, "2027-06-09")], [OCAK, (p, o) => p.kayit(o.C, "credit", 50, OCAK)]], bakiye: 250, acik: ["satış 250"] },
  gecTahsilat: { ad: "mahsuptan sonra geç yazılan 2027 tahsilatı", adim: [satis(400), alis("2027-11-06", 150), mahsup(OCAK, 100), ["2028-01-04", (p, o) => p.kayit(o.C, "in", 200, "2027-12-28")]], bakiye: 50, acik: ["alış 50", "satış 100"] },
  // 2.5.8 (S8): satırı 31.12'de yazılmamış küçük fatura ikinci devirden sonra da görünür; eski kodda satır kaybolur (bakiye aynı). Yanlış kod: yalnız ilk devrin işaretine bakan.
  kucukBelge: { ad: "Borç Yaz 300, alış 300, satış 50, alıştan 50 iade; 2027'de 250 tahsilat, 250 ödeme", adim: [
    ["2026-11-05", (p, o) => p.kayit(o.C, "debt", 300, "2026-11-05")],
    ["2026-11-10", async (p, o) => { o.a = await p.fatura(o.C, "2026-11-10", 6, acikHesap, { kind: "purchase", fiyat: 50, vade: "2026-12-10" }); }],
    ["2026-11-25", (p, o) => p.fatura(o.C, "2026-11-25", 1, acikHesap, { fiyat: 50, vade: "2026-12-25" })],
    ["2026-12-05", (p, o) => p.iade(o.C, o.a, "2026-12-05", 1)],
    ["2027-03-01", (p, o) => p.kayit(o.C, "in", 250, "2027-03-01")],
    ["2027-04-01", (p, o) => p.kayit(o.C, "out", 250, "2027-04-01")],
  ], bakiye: 100, acik: ["satış 50"] },
};
const kurus = tutar => Math.round(tutar * 100);

async function kos(devirli) {
  const s = saat("2026-11-01");
  const side = await boot({ now: s.now });
  try {
    const company = (await side.api.post("/api/companies", { name: "İkinci Yıl" })).data.company.id;
    const p = islemler(side.api, company);
    const O = Object.fromEntries(Object.keys(HUCRELER).map(no => [no, {}]));
    for (const [no, o] of Object.entries(O)) o.C = await p.cari(`Cari ${no}`);
    const oku = async ad => {
      const out = {};
      for (const [no, o] of Object.entries(O)) {
        const { headers, rows } = await p.rapor("acik-faturalar", `account=${o.C}`);
        const [taraf, kalan] = ["Taraf", "Kalan"].map(sutun => headers.indexOf(sutun));
        const { bakiye, gecikmis } = await p.oku(o.C);
        out[no] = { bakiye, gecikmis, acik: rows.map(row => `${/Satış\)/.test(row[taraf]) ? "satış" : "alış"} ${row[kalan].replace(/,00 TL$/, "")}`).sort() };
      }
      await p.mutabakat(ad);
      return out;
    };
    const yilSonu = async yil => {
      if (devirli) await devret(side.api, company, `${yil}-12-31`);
      else await p.kilit(`${yil}-12-31`);
    };
    const gunler = [...new Set([...Object.values(HUCRELER).flatMap(h => h.adim.map(([gun]) => gun)), "2027-01-05", "2028-01-05"])].sort();
    const r = {};
    for (const gun of gunler) {
      s.gun(gun);
      if (gun === "2028-01-05") r.once = await oku("ikinci devirden önce");
      for (const [no, h] of Object.entries(HUCRELER)) for (const [adimGunu, f] of h.adim) if (adimGunu === gun) await f(p, O[no]);
      if (!gun.endsWith("-01-05")) continue;
      await yilSonu(Number(gun.slice(0, 4)) - 1);
      if (devirli) for (const o of Object.values(O)) if (o.f) o.f.arsiv ||= `arsiv:2026:${o.f.id}`;
    }
    s.gun("2028-01-10");
    r.sonra = await oku("ikinci devirden sonra");
    if (!devirli) return r;
    const dosya = liveOf(side, company);
    r.sahipsiz = [["account_entries", "invoice_id"], ["cheque_events", "invoice_id"], ["cheques", "invoice_id"], ["invoices", "original_id"], ["invoice_offsets", "invoice_id"], ["invoice_offsets", "counter_id"]]
      .flatMap(([tablo, alan]) => sorgu(dosya, `SELECT '${tablo}.${alan}' AS bag, ${alan} AS hedef FROM ${tablo} WHERE ${alan} LIKE 'devir-%' AND ${alan} NOT IN (SELECT id FROM account_entries)`));
    const { cheques } = await p.ok("evraklar", side.api.get(p.w("cheques?limit=50")));
    r.kunye = {};
    for (const [no, h] of Object.entries(HUCRELER)) if (h.kunye) r.kunye[no] = [(await p.ok("evrak", side.api.get(p.w(`cheques/${cheques.find(row => row.accountName === `Cari ${no}`).id}`)))).invoiceArchive?.label, `Arşiv 2026 · Fatura No ${O[no].f.no}`];
    const iade = await p.ok("iade", side.api.get(p.w(`invoices/${O.iade.i}`)));
    r.iade = [[iade.originalArchiveYear, iade.originalNumber], ["2026", O.iade.f.no]];
    r.basvuru = sorgu(dosya, "SELECT DISTINCT year, doc_no AS no FROM archive_refs WHERE src_table = 'cheques'");
    s.gun("2028-01-12");
    const yenile = await bitir(side.api, await yenileBaslat(side.api, company));
    assert.equal(yenile.state, "done", `Devri Yenile: ${JSON.stringify(yenile.nedenler || yenile).slice(0, 900)}`);
    r.yenile = await oku("Devri Yenile'den sonra");
    return r;
  } finally {
    await side.server.close();
  }
}

describe("2.5.7 §2.1 — geçen yılın faturasına bağlı kayıt ikinci yılın devrini durdurmaz", () => {
  let [ikiz, devirli, hata] = [];
  before(async () => {
    ikiz = await kos(false);
    devirli = await kos(true).catch(error => { hata = error; });
  }, { timeout: 160_000 });
  for (const [no, h] of Object.entries(HUCRELER)) {
    it(`(${no}) ${h.ad}`, () => {
      assert.ifError(hata);
      for (const [ad, r] of [["ikiz", ikiz.sonra], ["devirli", devirli.sonra], ["Devri Yenile", devirli.yenile]]) assert.deepEqual({ bakiye: r[no].bakiye, acik: r[no].acik }, { bakiye: kurus(h.bakiye), acik: h.acik }, ad);
      assert.deepEqual([devirli.once[no], devirli.sonra[no]], [ikiz.once[no], ikiz.sonra[no]], "devirli = ikiz (Gecikmiş dahil)");
    });
  }
  it("(bağ) sahipsiz bağ yok", () => {
    assert.ifError(hata);
    assert.deepEqual(devirli.sahipsiz, []);
  });
  it("(künye) çek ve iade faturanın kendi arşiv yılını ve numarasını gösterir", () => {
    assert.ifError(hata);
    for (const [no, [bulunan, beklenen]] of Object.entries(devirli.kunye)) assert.equal(bulunan, beklenen, no);
    assert.deepEqual(...devirli.iade);
    // Devrin yazdığı açıklamanın biçimi ("Devir: <no> (<gün>)") değişirse numara buradan okunamaz.
    assert.deepEqual(devirli.basvuru.filter(row => row.year !== "2026" || !row.no), [], "arşiv başvuruları");
  });
});
