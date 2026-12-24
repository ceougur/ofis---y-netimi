// 2.5.5 S-MMI-5 = A (kullanıcı) — Değersiz Alacak'ta KDV payı (KDVK 29/4): iş emri docs/devir/2.5.5-DEVAM/fatura-2-girdi.md hücre 1–13, 16, 17–20. Sayılar iş emrinden, elle.
//
// NASIL BOZULUR: kutuya dokunmadan kaydet · karşılık yok / kısmi / tam · iki parça · kısmi tahsilat · iki oranlı belge ve iade · Borç Yaz ile karışık · iki fatura, iki şüpheli kayıt · yuvarlama ·
//   tevkifat · sil + geri yükle · faturasız alacak · taksitli satış · Serbest Meslek · mahsuptan sonra silme · 2.5.4'ün gerçek koduyla yazılmış satır · aynı adlı iki cari.
// DERS 59 — hücrenin ayırt ettiği yanlış kod: iş emri §5'in son sütunu (iletilerde de yazar).
import assert from "node:assert/strict";
import { after, describe, it } from "node:test";
import { dosyaAc, hucre, klasor } from "./fixtures/fatura-255-ortak.mjs";
import { KDV_SATIRI, degersiz } from "./fixtures/degersiz-kdv-255-ortak.mjs";
import { tagsAvailable } from "./guvenilirlik/surumler.mjs";
import { removeTestDir } from "./helpers.mjs";

const acilan = [];
const ac = async (...args) => { const D = degersiz(await dosyaAc(...args)); acilan.push(D); return D; };
after(async () => { for (const D of acilan) await D.close().catch(() => {}); for (const root of new Set(acilan.map(D => D.yer.root))) removeTestDir(root); });

const FATURA = "2026-08-03";
const SUPHELI = "2026-09-01";
const YAZIM = "2026-10-05";
/** Hücre 1–4'ün verisi: 8.400 + 1.680 fatura, tamamı şüpheli, karşılık. */
async function temel(D, { karsilik = 6000, ad = "Müşteri" } = {}) {
  D.gun(FATURA);
  const C = await D.cari(ad);
  const f = await D.fatura(C, FATURA, { net: 8400, kdv: 20 });
  D.gun(SUPHELI);
  const did = await D.supheliAl(C, 10080, SUPHELI);
  if (karsilik) await D.karsilik(C, did, karsilik, SUPHELI);
  D.gun(YAZIM);
  return { C, did, f };
}

describe("Değersiz Alacak'ta KDV payı", { concurrency: false }, () => {
  it("1: kutuya dokunmadan kayıt — defter 2.5.4'teki gibi, pay yok", async () => {
    const D = await ac("2026-08-01");
    const { C, did } = await temel(D);
    const yanit = await D.degersiz(C, did, 10080, YAZIM);
    assert.deepEqual(await D.madde(YAZIM), ["129 B 6000", "659 B 4080", "128 A 10080"], "varsayılan işaretli olsaydı: 191 B 1680");
    assert.deepEqual(D.pay(did), [[1008000, 0, ""]]);
    assert.equal((await D.oku(`accounts/${C}`)).totals.balance, 0);
    assert.equal(yanit.record.writeOffs[0].vatMinor, 0);
    assert.equal(yanit.record.writeOffs[0].lossMinor, 408000);
    assert.ok(!(await D.kdv("2026-10-01", "2026-10-31")).satirlar.some(row => row.includes("Değersiz")), "satır yoksa KDV Özeti'nde ad da yok");
    // Yalnız doğru / yanlış değeri "true" işaretlidir.
    await D.sil2(C, did, D.satir(did));
    await D.degersiz(C, did, 10080, YAZIM, { vatShare: "false" });
    assert.deepEqual(D.pay(did), [[1008000, 0, ""]]);
    await D.mutabakat("1");
  });

  it("2: kutu işaretli — 129 6.000, 191 1.680, 659 2.400 / 128 10.080; KDV Özeti ve mahsup önizlemesi", async () => {
    const D = await ac("2026-08-01");
    const { C, did, f } = await temel(D);
    const yanit = await D.degersiz(C, did, 10080, YAZIM, { vatShare: true });
    assert.deepEqual(await D.madde(YAZIM), ["129 B 6000", "659 B 2400", "191 B 1680", "128 A 10080"], "tutarın %20'si: 2016");
    assert.deepEqual(D.pay(did), [[1008000, 168000, JSON.stringify([{ fatura: f, tutar: 1008000, pay: 168000 }])]]);
    assert.equal(yanit.vatMinor, 168000);
    const { lossMinor, groundlessMinor, provisionMinor, vatMinor } = yanit.record.writeOffs[0];
    assert.deepEqual({ lossMinor, groundlessMinor, provisionMinor, vatMinor }, { lossMinor: 240000, groundlessMinor: 0, provisionMinor: 600000, vatMinor: 168000 });
    const cari = await D.oku(`accounts/${C}`);
    assert.equal(cari.totals.balance, 0, "cari bütün tutar kadar kapanır");
    const m = await D.mizan();
    assert.deepEqual([m["128"] || 0, m["129"] || 0, m["191"], m["659"], m["654"]], [0, 0, 1680, 2400, 6000]);
    const izler = D.satirlar("SELECT payload_json AS d FROM audit_events WHERE type = 'doubtful.writeoff'");
    assert.equal(JSON.parse(izler.at(-1).d).vatMinor, 168000, "işlem kaydında pay");
    assert.equal((await D.onizle("2026-10")).i, 1680);
    const kdv = await D.kdv("2026-10-01", "2026-10-31");
    assert.deepEqual(kdv.satirlar, [`Ekim 2026 · ${KDV_SATIRI} · 1680`]);
    assert.deepEqual([kdv.ozet["İndirilecek KDV (191) (İadeler Düşülmüş)"], kdv.ozet["Hesaplanan KDV (391) (İadeler Düşülmüş)"], kdv.altlar["Sonraki Döneme Devreden KDV"]], [1680, 0, 1680]);
    await D.mutabakat("2");
  });

  it("2: KDV Özeti'nin satırı — ayın belgelerinden sonra, kendi alt toplamıyla; aralık dışı gün girmez", async () => {
    const D = await ac("2026-08-01");
    const { C, did } = await temel(D);
    await D.fatura(await D.cari("Başka"), YAZIM, { net: 1000, kdv: 20 });
    await D.degersiz(C, did, 5040, YAZIM, { vatShare: true });
    D.gun("2026-10-20");
    await D.degersiz(C, did, 5040, "2026-10-20", { vatShare: true });
    D.gun("2026-11-03");
    await D.fatura(await D.cari("Kasım"), "2026-11-03", { net: 100, kdv: 20 });
    const r = await D.rapor("kdv-ozeti", "from=2026-10-01&to=2026-11-30");
    assert.deepEqual(r.rows.filter(row => row[3]).map(row => [row[0], row[1], row[2], row[3], hucre(row[4]) / 100, hucre(row[5]) / 100]), [["Ekim 2026", "Satış", "%20", "1", 1000, 200], ["Ekim 2026", KDV_SATIRI, "", "2", 0, 1680], ["Kasım 2026", "Satış", "%20", "1", 100, 20]]);
    const satir = r.rows.find(row => row[1] === KDV_SATIRI);
    assert.deepEqual([satir[2], satir[4], satir[6]], ["", "", ""], "KDV %, Matrah ve Tevkifat boş");
    const alt = r.footers.find(row => row[1] === "TOPLAM Değersiz Alacak KDV İndirimi");
    assert.deepEqual([alt[3], hucre(alt[5]) / 100, alt[4]], ["2", 1680, ""]);
    const yarim = await D.rapor("kdv-ozeti", "from=2026-10-10&to=2026-10-31");
    assert.deepEqual(yarim.rows.map(row => [row[1], hucre(row[5]) / 100]), [[KDV_SATIRI, 840]]);
    assert.ok(yarim.summary.some(([ad]) => ad === "Not"), "ay ortasında başlayan aralık notu");
    await D.mutabakat("KDV Özeti");
  });

  it("2: karşılıksız — 191 1.680, 659 8.400", async () => {
    const D = await ac("2026-08-01");
    const { C, did } = await temel(D, { karsilik: 0 });
    await D.degersiz(C, did, 10080, YAZIM, { vatShare: true });
    assert.deepEqual(await D.madde(YAZIM), ["659 B 8400", "191 B 1680", "128 A 10080"]);
    await D.mutabakat("karşılıksız");
  });

  it("3: karşılık KDV'yi de kapsıyorsa payı 644'e gelir; 659 satırı yok, eksi borç yok", async () => {
    for (const [karsilik, beklenen, gelir] of [[10080, ["129 B 10080", "191 B 1680", "128 A 10080", "644 A 1680"], 168000], [9000, ["129 B 9000", "191 B 1680", "128 A 10080", "644 A 600"], 60000], [8400, ["129 B 8400", "191 B 1680", "128 A 10080"], 0]]) {
      const D = await ac("2026-08-01");
      const { C, did } = await temel(D, { karsilik });
      const yanit = await D.degersiz(C, did, 10080, YAZIM, { vatShare: true });
      assert.deepEqual(await D.madde(YAZIM), beklenen, "düz çıkarma: 659 eksi borç");
      const row = yanit.record.writeOffs[0];
      assert.deepEqual([row.lossMinor, row.groundlessMinor], [0, gelir]);
      const m = await D.mizan();
      assert.equal(Math.round(((m["654"] || 0) + (m["659"] || 0) + (m["644"] || 0)) * 100), 840000, "654 + 659 − 644 = W − P");
      await D.mutabakat(`3 karşılık ${karsilik}`);
    }
  });

  it("4: iki parça — 4.032 ve 6.048", async () => {
    const D = await ac("2026-08-01");
    const { C, did } = await temel(D);
    await D.degersiz(C, did, 4032, "2026-10-05", { vatShare: true });
    D.gun("2026-10-06");
    await D.degersiz(C, did, 6048, "2026-10-06", { vatShare: true });
    assert.deepEqual(await D.madde("2026-10-05"), ["129 B 4032", "191 B 672", "128 A 4032", "644 A 672"], "644 yalnız tam karşılıkta: −672 borç");
    assert.deepEqual(await D.madde("2026-10-06"), ["129 B 1968", "659 B 3072", "191 B 1008", "128 A 6048"]);
    assert.equal((await D.mizan())["191"], 1680);
    await D.mutabakat("4");
  });

  it("5: 6.000'i tahsil edilmiş 12.000'lik fatura — pay 1.000", async () => {
    const D = await ac("2026-08-01");
    D.gun(FATURA);
    const C = await D.cari("Müşteri");
    await D.fatura(C, FATURA, { net: 10000, kdv: 20 });
    await D.kayit(C, "in", 6000, FATURA);
    D.gun(SUPHELI);
    const did = await D.supheliAl(C, 6000, SUPHELI);
    D.gun(YAZIM);
    await D.degersiz(C, did, 6000, YAZIM, { vatShare: true });
    assert.deepEqual(await D.madde(YAZIM), ["659 B 5000", "191 B 1000", "128 A 6000"], "kalan KDV'nin tamamını veren: 2.000");
    await D.mutabakat("5");
  });

  it("6: iki oranlı belge, %20'lik kalemi iade — kalan 5.500'de pay 500", async () => {
    const D = await ac("2026-08-01");
    D.gun(FATURA);
    const C = await D.cari("Müşteri");
    const f = await D.fatura(C, FATURA, { lines: [{ name: "Danışmanlık", qty: 1, unitPrice: 5000, discountRate: 0, vatRate: 20 }, { name: "Yayın", qty: 1, unitPrice: 5000, discountRate: 0, vatRate: 10 }] });
    const kalem = (await D.oku(`invoices/${f}`)).lines.find(line => line.vatRate === 20);
    await D.fatura(C, FATURA, { kind: "sale_return", originalId: f, lines: [{ originLineId: kalem.id, qty: 1 }] });
    assert.equal((await D.oku(`accounts/${C}`)).totals.balance, 5500);
    D.gun(SUPHELI);
    const did = await D.supheliAl(C, 5500, SUPHELI);
    D.gun(YAZIM);
    await D.degersiz(C, did, 5500, YAZIM, { vatShare: true });
    assert.equal(D.paylar(did)[0], 50000, "iadeyi düşmeyen: 717,39");
    await D.mutabakat("6");
  });

  it("7: Borç Yaz 2.000 (vadesi önce) + fatura — 5.000'in 3.000'i faturadan: pay 500", async () => {
    const D = await ac("2026-08-01");
    const { C, did } = await D.karisik();
    D.gun(YAZIM);
    await D.degersiz(C, did, 5000, YAZIM, { vatShare: true });
    assert.equal(D.paylar(did)[0], 50000, "bütün tutara orantı 625; yalnız faturaya yazan 833,33");
    await D.mutabakat("7");
  });

  /** Hücre 8, 9'un faturaları: A 10.01 5.000 + 1.000, B 10.02 5.000 + 500. */
  const ikiFatura = async D => {
    D.gun("2026-01-10");
    const C = await D.cari("Müşteri");
    await D.fatura(C, "2026-01-10", { net: 5000, kdv: 20 });
    D.gun("2026-02-10");
    await D.fatura(C, "2026-02-10", { net: 5000, kdv: 10 });
    D.gun("2026-03-02");
    return C;
  };
  it("8: iki fatura, eskiden yeniye — 1.181,82 ve 318,18", async () => {
    const D = await ac("2026-01-02");
    const C = await ikiFatura(D);
    const did = await D.supheliAl(C, 11500, "2026-03-02");
    await D.degersiz(C, did, 8000, "2026-03-02", { vatShare: true });
    await D.degersiz(C, did, 3500, "2026-03-02", { vatShare: true });
    assert.deepEqual(D.paylar(did), [118182, 31818], "ortalama 1.043,48; yeniden eskiye 916,67");
    assert.equal((await D.mizan())["191"], 1500);
    await D.mutabakat("8");
  });
  it("9: iki şüpheli kayıt — yalnız ikincisine yazılan 5.500'ün payı 500; birincisininki 1.000", async () => {
    const D = await ac("2026-01-02");
    const C = await ikiFatura(D);
    const bir = await D.supheliAl(C, 6000, "2026-03-02");
    const iki = await D.supheliAl(C, 5500, "2026-03-02");
    await D.degersiz(C, iki, 5500, "2026-03-02", { vatShare: true });
    assert.deepEqual(D.paylar(iki), [50000], "önündeki kaydı atlamayan: 916,67");
    await D.degersiz(C, bir, 6000, "2026-03-02", { vatShare: true });
    assert.deepEqual(D.paylar(bir), [100000]);
    await D.mutabakat("9");
  });

  it("10: üç parça, birikimli yuvarlama — 3,33 + 3,34 + 3,33 = 10,00; işaretsiz parça birikime girmez", async () => {
    const D = await ac("2026-08-01");
    D.gun(FATURA);
    const C = await D.cari("Müşteri");
    await D.fatura(C, FATURA, { net: 100, kdv: 10 });
    D.gun(SUPHELI);
    const did = await D.supheliAl(C, 110, SUPHELI);
    D.gun(YAZIM);
    for (const tutar of ["36.67", "36.67", "36.66"]) await D.degersiz(C, did, tutar, YAZIM, { vatShare: true });
    assert.deepEqual(D.paylar(did), [333, 334, 333], "ayrı yuvarlayan: 9,99");
    // Ortadaki satır silinip kutusuz yazılır: birikim 1. ve 3. satırdadır, 3. satırın saklı payı değişmez.
    await D.sil2(C, did, D.satirlar("SELECT id FROM account_entries WHERE source = 'doubtful' ORDER BY rowid")[1].id);
    await D.degersiz(C, did, "36.67", YAZIM);
    assert.deepEqual(D.paylar(did), [333, 333, 0]);
    await D.mutabakat("10");
  });

  it("11: tevkifatlı satış — pay yalnız beyan edilen KDV'den: 200", async () => {
    const D = await ac("2026-08-01");
    D.gun(FATURA);
    const C = await D.cari("Müşteri");
    const f = await D.fatura(C, FATURA, { scenario: "service_sale", lines: [{ name: "Temizlik", qty: 1, unitPrice: 10000, discountRate: 0, vatRate: 20, withholdingCode: "612" }] });
    assert.deepEqual(D.satirlar("SELECT try_vat AS v, try_withheld AS w, try_payable AS p FROM invoices WHERE id = ?", f).map(row => [row.v, row.w, row.p]), [[2000, 1800, 10200]]);
    D.gun(SUPHELI);
    const did = await D.supheliAl(C, 10200, SUPHELI);
    D.gun(YAZIM);
    await D.degersiz(C, did, 10200, YAZIM, { vatShare: true });
    assert.equal(D.paylar(did)[0], 20000, "tevkifatı unutan: 2.000");
    await D.mutabakat("11");
  });

  it("12: sil → Silinenler'den geri yükle — pay ve dökümü aynen döner", async () => {
    const D = await ac("2026-08-01");
    const { C, did } = await temel(D);
    await D.degersiz(C, did, 10080, YAZIM, { vatShare: true });
    const once = D.pay(did);
    const madde = await D.madde(YAZIM);
    await D.sil2(C, did, D.satir(did));
    assert.equal((await D.mizan())["191"] || 0, 0);
    await D.geriYukle();
    assert.deepEqual(D.pay(did), once, "sütunlar geri yüklemede yazılmazsa pay 0");
    assert.deepEqual(await D.madde(YAZIM), madde);
    assert.equal((await D.mizan())["191"], 1680);
    await D.mutabakat("12");
  });

  it("13: faturasız alacak — işaretli istek 400, hiçbir şey yazılmaz; kutusuz yazılır", async () => {
    const D = await ac("2026-08-01");
    D.gun(FATURA);
    const C = await D.cari("Müşteri");
    await D.kayit(C, "debt", 3000, FATURA);
    D.gun(SUPHELI);
    const did = await D.supheliAl(C, 3000, SUPHELI);
    D.gun(YAZIM);
    await D.reddedilir(C, did, 3000, YAZIM, /^Bu alacak faturadan doğmadığı için KDV payı yok\.$/);
    await D.degersiz(C, did, 3000, YAZIM);
    assert.deepEqual(await D.madde(YAZIM), ["659 B 3000", "128 A 3000"]);
    await D.mutabakat("13");
  });
  it("13: KDV'siz fatura ve payı kuruşun altında kalan tutar kendi nedenini söyler", async () => {
    const D = await ac("2026-08-01");
    D.gun(FATURA);
    const [C, E] = [await D.cari("İhracatçı"), await D.cari("Küçük")];
    await D.fatura(C, FATURA, { scenario: "service_sale", lines: [{ name: "Yurt Dışı Danışmanlık", qty: 1, unitPrice: 1000, vatRate: 0, exemptionCode: "302" }] });
    await D.fatura(E, FATURA, { net: 100, kdv: 1 });
    D.gun(SUPHELI);
    const [c, e] = [await D.supheliAl(C, 1000, SUPHELI), await D.supheliAl(E, 101, SUPHELI)];
    D.gun(YAZIM);
    await D.reddedilir(C, c, 1000, YAZIM, /^Bu alacağın faturasında KDV yok\.$/);
    await D.reddedilir(E, e, "0.40", YAZIM, /^Bu tutarın KDV payı bir kuruşun altında\.$/);
    await D.mutabakat("13b");
  });

  it("16: üç taksitli satış — pay faturanın kendi kartından bulunur: 1.000", async () => {
    const D = await ac("2026-08-01");
    D.gun(FATURA);
    const C = await D.cari("Müşteri");
    await D.taksitliFatura(C, FATURA, "2026-08-15");
    D.gun(SUPHELI);
    const did = await D.supheliAl(C, 6000, SUPHELI);
    D.gun(YAZIM);
    await D.degersiz(C, did, 6000, YAZIM, { vatShare: true });
    assert.deepEqual(D.paylar(did), [100000], "kart kalemini faturasız sayan: 0");
    await D.mutabakat("16");
  });

  it("17: Defter Türü Serbest Meslek — işaretli istek 400", async () => {
    const D = await ac("2026-08-01");
    const { C, did } = await temel(D);
    await D.defterTuru("professional");
    await D.reddedilir(C, did, 10080, YAZIM, /^Defter Türü Serbest Meslek Kazanç Defteri olduğu için değersiz alacakta KDV payı indirilmez\.$/);
    await D.mutabakat("17");
  });
  it("17b: Defter Türü seçilmemiş, alacak Serbest Meslek Makbuzu'ndan — 400", async () => {
    const D = await ac("2026-08-01");
    D.gun(FATURA);
    const C = await D.cari("Müşteri");
    await D.fatura(C, FATURA, { kind: "smm", net: 5000, kdv: 20 });
    const bakiye = (await D.oku(`accounts/${C}`)).totals.balance;
    assert.equal(bakiye, 6000);
    D.gun(SUPHELI);
    const did = await D.supheliAl(C, bakiye, SUPHELI);
    D.gun(YAZIM);
    await D.reddedilir(C, did, bakiye, YAZIM, /^Alacak Serbest Meslek Makbuzu'ndan doğduğu için değersiz alacakta KDV payı indirilmez\.$/);
    await D.mutabakat("17b");
  });

  it("form okuması: tutarın payı, kapalı kutunun nedeni ve faturasız kısmın notu (7, 13, 17)", async () => {
    const D = await ac("2026-08-01");
    const oku = async (C, did, tutar, gun = YAZIM) => { const q = await D.form(C, did, gun, tutar); return [q.vatShareMinor, q.vatShareWhy, q.vatShareNote]; };
    const { C, did } = await D.karisik();
    D.gun(YAZIM);
    const not = "Tutarın 2.000,00 TL'si faturadan doğmadığı için o kısma KDV payı hesaplanmadı.";
    assert.deepEqual(await oku(C, did, "5.000,00"), [50000, "", not]);
    assert.deepEqual(await oku(C, did, ""), [100000, "", not], "tutar yoksa önerilen 8.000");
    assert.deepEqual(await oku(C, did, "abc"), [100000, "", not], "okunamayan tutar");
    assert.deepEqual(await oku(C, did, "99999"), [100000, "", not], "sınırı aşan tutar: sınıra kadar");
    assert.deepEqual(await oku(C, did, "2000"), [0, "Bu alacak faturadan doğmadığı için KDV payı yok.", ""]);
    assert.deepEqual(await oku(C, did, "5000", "2026-12-01"), [0, "Bu tarihle değersiz yazılabilecek tutar yok.", ""], "ileri tarih");
    const { C: S, did: s } = await temel(D, { ad: "Tam" });
    assert.deepEqual(await oku(S, s, "10080"), [168000, "", ""]);
    // Makbuz + fatura karışık (Defter Türü seçilmemiş): makbuzun kısmı adıyla.
    D.gun(FATURA);
    const K = await D.cari("Makbuzlu");
    await D.fatura(K, FATURA, { kind: "smm", net: 5000, kdv: 20 });
    await D.fatura(K, "2026-08-04", { net: 1000, kdv: 20 });
    D.gun(SUPHELI);
    const k = await D.supheliAl(K, 7200, SUPHELI);
    D.gun(YAZIM);
    assert.deepEqual(await oku(K, k, "7200"), [20000, "", "Tutarın 6.000,00 TL'si Serbest Meslek Makbuzu'ndan doğduğu için o kısma KDV payı hesaplanmadı."]);
    await D.defterTuru("professional");
    assert.deepEqual(await oku(S, s, "10080"), [0, "Defter Türü Serbest Meslek Kazanç Defteri olduğu için değersiz alacakta KDV payı indirilmez.", ""]);
  });

  it("18: ayın mahsubundan sonra satır silinir — azalış sonraki mahsupta düşülür (değişmez kural)", async () => {
    const D = await ac("2026-08-01");
    const { C, did } = await temel(D);
    await D.degersiz(C, did, 10080, YAZIM, { vatShare: true });
    D.gun("2026-11-02");
    await D.mahsup("2026-08");
    const ekim = await D.mahsup("2026-10");
    assert.ok(ekim);
    assert.deepEqual((await D.fisler()).filter(row => row.month === "2026-10").map(row => [row.inMinor, row.carryOutMinor]), [[168000, 168000]], "Ekim: 191 1.680, devreden 1.680");
    await D.sil2(C, did, D.satir(did));
    D.gun("2026-12-01");
    const kasim = await D.onizle("2026-11");
    assert.equal(kasim.sonraki, 0, JSON.stringify(kasim));
    assert.equal(kasim.odenecek, 0);
    await D.mutabakat("18");
  });

  it("19: 2.5.4'ün GERÇEK koduyla yazılmış değersiz satırı — hiçbir sayı değişmez", { skip: tagsAvailable(["v2.5.4"]) ? false : "v2.5.4 etiketi yok" }, async () => {
    const yer = klasor();
    const E = await ac("2026-08-01", { surum: "v2.5.4", yer });
    const { C, did } = await temel(E);
    await E.degersiz(C, did, 10080, YAZIM, { vatShare: true });
    const [m, kdv] = [await E.mizan(), await E.kdv("2026-01-01", "2026-12-31")];
    await E.close();
    const D = await ac(YAZIM, { yer });
    assert.deepEqual(await D.madde(YAZIM), ["129 B 6000", "659 B 4080", "128 A 10080"]);
    assert.deepEqual(await D.mizan(), m);
    assert.deepEqual(await D.kdv("2026-01-01", "2026-12-31"), kdv);
    assert.deepEqual(D.pay(did), [[1008000, 0, ""]], "geriye dönük pay yazılmaz");
    await D.mutabakat("19");
  });

  it("20: aynı adlı iki cari — pay yalnız yazılanın", async () => {
    const D = await ac("2026-08-01");
    const bir = await temel(D, { karsilik: 0 });
    D.gun(FATURA);
    const iki = await temel(D, { karsilik: 0 });
    await D.degersiz(bir.C, bir.did, 10080, YAZIM, { vatShare: true });
    assert.deepEqual([D.paylar(bir.did), D.paylar(iki.did)], [[168000], []]);
    assert.equal((await D.oku(`accounts/${iki.C}`)).totals.balance, 10080);
    await D.degersiz(iki.C, iki.did, 5040, YAZIM, { vatShare: true });
    assert.deepEqual(D.paylar(iki.did), [84000], "öbür carinin payını birikime katan: 0");
    await D.mutabakat("20");
  });
});
