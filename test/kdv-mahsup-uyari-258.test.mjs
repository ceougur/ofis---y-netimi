// 2.5.8 S-258-15 (ET-K3) — KDV mahsubu yapılmış ayın KDV'sini değiştirecek fatura yazılırken, düzenlenirken ve iptal edilirken uyarı yazar; hiçbirini durdurmaz.
//
// NASIL BOZULUR: değişmeden açılan belge · KDV arttı / azaldı · yalnız tevkifat değişti · KDV'siz belge · tarih mahsuplu aydan çıktı / iki mahsuplu ay arasında · alışın KDV İndirim Dönemi ·
//   dövizli belge (TL KDV) · mahsup geri alındı · iptal günü mahsuplu ayda (ayın son günü) / sonraki ayda · alışın indirim dönemi iptal ayından sonra · uyarı kaydı durduruyor
// "Hangi yanlış kod geçerdi?": mahsuplu ayda hep yazan "değişmeden" ve KDV'siz hücrede, yalnız yeni aya bakan "aydan çıktı" hücresinde, KDV'ye bakıp tevkifatı atlayan tevkifat hücresinde düşer.
import assert from "node:assert/strict";
import { after, before, describe, it } from "node:test";
import { dosyaAc } from "./fixtures/fatura-255-ortak.mjs";
import { removeTestDir } from "./helpers.mjs";

const AY = { ekim: "Ekim 2026", eylul: "Eylül 2026" };
const cumle = (aylar, bas = "Kaydederseniz", son = "Kayıttan sonra") =>
  `${aylar.join(" ve ")} KDV mahsubu yapılmış. ${bas} ${aylar.length > 1 ? "o ayların KDV'si değişir, yapılmış mahsup fişleri" : "o ayın KDV'si değişir, yapılmış mahsup fişi"} eski tutarla kalır. ${son} Raporlar › KDV Özeti › KDV Mahsup Fişi Oluştur penceresine bakın; ay “Mahsuptan Sonra Değişti” görünüyorsa mahsubu geri alıp yeniden yapın.`;

describe("2.5.8 ET-K3 — mahsuplu ayın faturasında uyarı", () => {
  let D;
  let M;
  let T;
  let satis;
  let alis;
  let kdvsiz;
  const kdvUyarisi = warnings => warnings.filter(text => /KDV mahsubu yapılmış/.test(text));
  const govde = (issueDate, { kind = "sale", net = 1000, kdv = 20, satir = {}, ...ek } = {}) => ({
    kind, accountId: kind.startsWith("purchase") ? T : M, issueDate, ...(kind === "purchase" ? { number: "ON-1" } : {}),
    lines: [{ name: "Hizmet", qty: 1, unitPrice: net, vatRate: kdv, ...satir }], payment: { cash: [], cheques: [], endorse: [], rest: "open" }, ...ek,
  });
  const onHesap = async (issueDate, secenek = {}, existingId = "") => kdvUyarisi((await D.yaz("ön hesap", "invoices/calc", { ...govde(issueDate, secenek), ...(existingId ? { existingId } : {}) })).warnings);

  before(async () => {
    D = await dosyaAc("2026-09-10");
    M = await D.cari("Müşteri");
    T = await D.cari("Toptancı", "supplier");
    await D.fatura(M, "2026-09-10", { net: 2000, kdv: 20 });
    D.gun("2026-10-12");
    satis = await D.fatura(M, "2026-10-12", { net: 1000, kdv: 20 });
    alis = await D.fatura(T, "2026-10-12", { kind: "purchase", net: 400, kdv: 20, vatPeriod: "2026-10" });
    kdvsiz = await D.fatura(M, "2026-10-12", { net: 100, kdv: 0 });
    await D.mahsup("2026-09");
    D.gun("2026-11-05");
    await D.mahsup("2026-10");
  });
  after(async () => {
    await D.close();
    removeTestDir(D.yer.root);
  });

  it("yeni belge: mahsuplu aya KDV'li satış, alış ve dövizli belge uyarır; mahsupsuz ay ve KDV'siz belge uyarmaz", async () => {
    assert.deepEqual(await onHesap("2026-10-20"), [cumle([AY.ekim])]);
    assert.deepEqual(await onHesap("2026-10-20", { kind: "purchase" }), [cumle([AY.ekim])]);
    assert.deepEqual(await onHesap("2026-10-20", { currency: "USD", rate: 40, net: 10 }), [cumle([AY.ekim])]);
    assert.deepEqual(await onHesap("2026-11-02"), []);
    assert.deepEqual(await onHesap("2026-10-20", { kdv: 0, satir: { exemptionCode: "350" } }), []);
    assert.deepEqual(await onHesap("2026-10-20", { kind: "purchase", vatPeriod: "2026-11" }), [], "indirimi mahsupsuz Kasım'a alınan Ekim alışı");
    assert.deepEqual(await onHesap("2026-09-25", { kind: "purchase", vatPeriod: "2026-10" }), [cumle([AY.ekim])], "Eylül alışı, indirimi Ekim'de");
  });

  it("Düzenle: değişmeyen belgede uyarı yok; tutar, KDV oranı, tevkifat, ay değişince var", async () => {
    assert.deepEqual(await onHesap("2026-10-12", {}, satis), [], "değişmeden");
    assert.deepEqual(await onHesap("2026-10-13", { note: "gün ve not değişti" }, satis), [], "aynı ayda gün değişti");
    assert.deepEqual(await onHesap("2026-10-12", { net: 1500 }, satis), [cumle([AY.ekim])], "arttı");
    assert.deepEqual(await onHesap("2026-10-12", { net: 500 }, satis), [cumle([AY.ekim])], "azaldı");
    assert.deepEqual(await onHesap("2026-10-12", { kdv: 0, satir: { exemptionCode: "350" } }, satis), [cumle([AY.ekim])], "KDV kalktı");
    assert.deepEqual(await onHesap("2026-10-12", { satir: { withholdingCode: "624" } }, satis), [cumle([AY.ekim])], "yalnız tevkifat eklendi");
    assert.deepEqual(await onHesap("2026-11-03", {}, satis), [cumle([AY.ekim])], "mahsuplu aydan çıktı");
    assert.deepEqual(await onHesap("2026-09-28", {}, satis), [cumle([AY.eylul, AY.ekim])], "iki mahsuplu ay arasında");
    assert.deepEqual(await onHesap("2026-10-12", { kind: "purchase", net: 400, vatPeriod: "2026-10" }, alis), [], "alış değişmeden");
    assert.deepEqual(await onHesap("2026-10-12", { kind: "purchase", net: 400, vatPeriod: "2026-11" }, alis), [cumle([AY.ekim])], "alışın indirim dönemi");
  });

  it("uyarı durdurmaz: Ekim'e fatura ve düzeltme kaydedilir, KDV Mahsup Fişi penceresi ayı eskimiş gösterir", async () => {
    const eskiyen = async () => (await D.oku("tax/vat-offset?month=2026-10")).offsets.find(row => row.month === "2026-10" && row.status === "active");
    const once = JSON.stringify(await eskiyen());
    await D.fatura(M, "2026-10-21", { net: 300, kdv: 20 });
    await D.fiyat(satis, 1500);
    assert.notEqual(JSON.stringify(await eskiyen()), once, "mahsup listesi ayın değiştiğini gösterir");
  });

  it("İptal penceresi: iptal günü mahsuplu aydaysa aynı uyarı; sonraki aydaysa KDV'nin nereye yazılacağı; iptal durmaz, ay eskimez", async () => {
    const notu = async id => (await D.oku(`invoices/${id}`)).cancelEntryNotice;
    const DEFTER = gun => `Ana Defter'de faturanın kaydı kalır; ${gun} tarihiyle ters kayıt yazılır.`;
    assert.equal(await notu(satis), `${DEFTER("05.11.2026")} Ekim 2026 KDV mahsubu yapılmış; iptalin KDV'si Kasım 2026 ayına yazılır, yapılmış mahsup değişmez.`);
    const kasim = await D.fatura(M, "2026-11-05", { net: 700, kdv: 20 });
    assert.equal(await notu(kasim), DEFTER("05.11.2026"), "iki ay da mahsupsuz");
    assert.equal(await notu(kdvsiz), DEFTER("05.11.2026"), "KDV'siz belge");
    await D.fisGeriAl("2026-10");
    await D.mahsup("2026-10");
    const once = await D.kdv("2026-10-01", "2026-10-31");
    await D.iptal(satis);
    assert.deepEqual((await D.kdv("2026-10-01", "2026-10-31")).ozet, once.ozet, "Ekim'in KDV'si değişmedi");
    assert.equal((await D.onizle("2026-11")).h, 140 - 300, "iptalin KDV'si Kasım'da: 140 − 300");
  });

  it("mahsup ayın son gününde yapıldıysa o gün iptal edilen belgede pencere uyarır, iptal durmaz ve ay eskir; mahsup geri alınınca uyarı kalkar", async () => {
    D.gun("2026-11-30");
    const [yeni, oburu] = [await D.fatura(M, "2026-11-30", { net: 5000, kdv: 20 }), await D.fatura(M, "2026-11-30", { net: 200, kdv: 20 })];
    const aralikta = await D.fatura(T, "2026-11-30", { kind: "purchase", net: 500, kdv: 20, vatPeriod: "2026-12" });
    await D.mahsup("2026-11");
    const KASIM = "Kasım 2026";
    const notu = async () => (await D.oku(`invoices/${yeni}`)).cancelEntryNotice;
    assert.ok((await notu()).endsWith(` ${cumle([KASIM], "İptal ederseniz", "İptalden sonra")}`), await notu());
    assert.deepEqual(await onHesap("2026-11-30"), [cumle([KASIM])]);
    const kasim = async () => JSON.stringify((await D.fisler()).find(row => row.month === "2026-11" && row.status === "active"));
    const once = await kasim();
    assert.equal((await D.oku(`invoices/${aralikta}`)).cancelEntryNotice, "Ana Defter'de faturanın kaydı kalır; 30.11.2026 tarihiyle ters kayıt yazılır.", "KDV'si Aralık'ta indirilecek alış");
    await D.iptal(aralikta);
    assert.equal(await kasim(), once, "Aralık'ta indirilecek alışın iptali Kasım mahsubunu eskitmez");
    await D.iptal(oburu);
    assert.notEqual(await kasim(), once, "iptal edildi, ay eskidi");
    await D.fisGeriAl("2026-11");
    assert.deepEqual([await onHesap("2026-11-30"), /mahsub/.test(await notu())], [[], false]);
    await D.mutabakat("sonda");
  });
});
