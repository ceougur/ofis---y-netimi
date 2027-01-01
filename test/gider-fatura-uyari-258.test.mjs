// 2.5.8 S-258-15 (ET-11) — Gider Ödemesi yazılmış giderin faturası girilirken fatura formu uyarır; kaydı durdurmaz. Gider iki kez yazılmasın diye ne yapılacağını söyler, yazılan yol yürür.
//
// NASIL BOZULUR: ödeme KDV'li / KDV'siz tutarla yazılmış · başka tutar · 45 günden uzak · başka cari · silinmiş ödeme · Gider Ödemesi işaretsiz ödeme · iki ödeme (en yenisi) · dövizli fatura (TL tutar) ·
//   mal alışı · satış faturası · ödemenin bir kısmı eski borcu kapatmış (gidere yazılan tutar bakılır) · uyarı kaydı durduruyor
// "Hangi yanlış kod geçerdi?": cariye bakmayan "başka cari", işarete bakmayan "işaretsiz ödeme", ödemenin tamamına bakan "eski borç" hücresinde düşer.
import assert from "node:assert/strict";
import { after, before, describe, it } from "node:test";
import { dosyaAc } from "./fixtures/fatura-255-ortak.mjs";
import { removeTestDir } from "./helpers.mjs";

const uyari = (gun, tutar) => `Bu cariye ${gun} tarihinde ${tutar} TL Gider Ödemesi yazılmış. Bu fatura aynı giderinse gider iki kez yazılır: o ödemeyi düzeltip Gider Ödemesi kutusunun işaretini kaldırın.`;

describe("2.5.8 ET-11 — gideri ödenmiş fatura", () => {
  let D;
  let elektrik;
  let kira;
  const satir = (net, ek = {}) => ({ lines: [{ name: "Tüketim", qty: 1, unitPrice: net, vatRate: 20, expenseCode: "utilities", ...ek }] });
  const onHesap = async (accountId, issueDate, net, { satirEk, ...ek } = {}) =>
    (await D.yaz("ön hesap", "invoices/calc", { kind: "purchase", number: "ON-1", accountId, issueDate, ...satir(net, satirEk), payment: { cash: [], cheques: [], endorse: [], rest: "open" }, ...ek })).warnings.filter(text => /Gider Ödemesi/.test(text));
  const giderOde = (C, tutar, gun, ek = {}) => D.kayit(C, "out", tutar, gun, { expense: true, expenseCode: "utilities", ...ek });
  const gider = async C => (await D.oku(`accounts/${C}`)).totals.balance;

  before(async () => {
    D = await dosyaAc("2026-11-02");
    elektrik = await D.cari("Elektrik A.Ş.", "supplier");
    kira = await D.cari("Ev Sahibi", "supplier");
    await giderOde(elektrik, 1200, "2026-11-02");
    await giderOde(kira, 10000, "2026-11-02", { expenseCode: "rent" });
    D.gun("2027-01-10");
  });
  after(async () => {
    await D.close();
    removeTestDir(D.yer.root);
  });

  it("ödemenin tutarı faturanın KDV'li ya da KDV'siz tutarıysa ve 45 gün içindeyse uyarır", async () => {
    const beklenen = [uyari("02.11.2026", "1.200,00")];
    assert.deepEqual(await onHesap(elektrik, "2026-11-05", 1000), beklenen, "KDV'li 1.200");
    assert.deepEqual(await onHesap(elektrik, "2026-11-05", 1200), beklenen, "KDV'siz 1.200");
    assert.deepEqual(await onHesap(elektrik, "2026-12-17", 1000), beklenen, "45. gün");
    assert.deepEqual(await onHesap(elektrik, "2026-10-25", 1000), beklenen, "fatura ödemeden önceki tarihli");
    assert.deepEqual(await onHesap(elektrik, "2026-11-05", 25, { currency: "USD", rate: 40 }), beklenen, "25 USD × 40 + KDV");
  });

  it("başka tutar, 46. gün, başka cari, mal alışı ve satışta uyarı yok", async () => {
    assert.deepEqual(await onHesap(elektrik, "2026-12-05", 1340), []);
    assert.deepEqual(await onHesap(elektrik, "2026-12-18", 1000), []);
    assert.deepEqual(await onHesap(kira, "2026-11-05", 1000), []);
    const mal = await D.urun("Kablo");
    assert.deepEqual(await onHesap(elektrik, "2026-11-05", 1000, { satirEk: { itemId: mal, expenseCode: "" } }), []);
    assert.deepEqual(await onHesap(elektrik, "2026-11-05", 1000, { kind: "sale", satirEk: { expenseCode: "" } }), []);
  });

  it("işaretsiz ve silinmiş ödeme uyarmaz; iki ödemenin yenisi yazar; eski borcu kapatan kısım sayılmaz", async () => {
    const C = await D.cari("Su İdaresi", "supplier");
    await D.kayit(C, "out", 600, "2027-01-05", { expense: false });
    assert.deepEqual(await onHesap(C, "2027-01-08", 500), [], "avans olarak yazılmış ödeme");
    const iki = await D.cari("İnternet", "supplier");
    await giderOde(iki, 600, "2027-01-04");
    const yeni = await giderOde(iki, 600, "2027-01-06");
    assert.deepEqual(await onHesap(iki, "2027-01-08", 500), [uyari("06.01.2027", "600,00")]);
    await D.yaz("ödemeyi sil", `accounts/${iki}/entries/${yeni.entryId}?cashForce=1`, undefined, "del");
    assert.deepEqual(await onHesap(iki, "2027-01-08", 500), [uyari("04.01.2027", "600,00")]);
    const borclu = await D.cari("Doğalgaz", "supplier");
    await D.fatura(borclu, "2027-01-03", { kind: "purchase", net: 500, kdv: 0 });
    await giderOde(borclu, 1200, "2027-01-07");
    assert.deepEqual([await onHesap(borclu, "2027-01-08", 1000), await onHesap(borclu, "2027-01-08", 700)], [[], [uyari("07.01.2027", "700,00")]], "500 faturaya, 700 gidere");
  });

  it("uyarı durdurmaz; yazılan yol (kutunun işaretini kaldırmak) gideri bire indirir, bakiye 0", async () => {
    const f = await D.fatura(elektrik, "2026-11-05", { kind: "purchase", ...satir(1000) });
    assert.ok(f, "fatura kaydedildi");
    assert.equal(await gider(elektrik), -1200);
    const odeme = (await D.oku(`accounts/${elektrik}`)).ledger.find(line => line.debit === 1200);
    await D.yaz("kutu kalkar", `accounts/${elektrik}/entries/${odeme.id}`, { kind: "out", amount: "1200", date: "2026-11-02", method: "cash", expense: false, similarOk: true, cashForce: true }, "put");
    assert.equal(await gider(elektrik), 0);
    assert.deepEqual(await onHesap(elektrik, "2026-11-05", 1000), []);
    await D.mutabakat("sonda");
  });
});
