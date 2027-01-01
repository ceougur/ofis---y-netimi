// 2.5.8 S-258-92 = A: faturada "Kalanın Tamamını Tahsil Et / Öde" carinin avansını yeniden istemez — ön hesap (calc, askCredit) avansı söyler. Beklenen sayılar elle yazıldı.
// "NASIL BOZULUR?": 1) eski borca giden kapora da düşülür (2.000 borç, 5.000 kapora → 3.000 avans); 2) Düzenle'de faturanın kendi peşini avans sanılır; 3) tedarikçide yön ters okunur; 4) borcu olan müşteride
// tutar azalır; 5) fatura tarihinden sonra yazılmış para unutulur, müşteri alacaklı kalır; 6) erken ödenen taksit avans sanılır, yeni satış eksik tahsil edilir; 7) düğmeye basılmadan yanıt değişir;
// 8) hem müşteri hem tedarikçi olan caride karşı yönün borcu avans sanılır: müşterinin taksitli borcu varken ondan alınan malın parası eksik ödenir ya da hiç yazılmaz (bağımsız kontrol, dar5).
// DERS 59 — HANGİ YANLIŞ KOD GEÇERDİ? Carinin net bakiyesini okuyan: 8'de 0 / 300 / 0 / 600 (beklenen hep 1.000), süren kartlı kaporada 30.000 (beklenen 25.000). Alınan paranın bütününü düşen: 1'de 5.000. Bakiyeyi olduğu gibi okuyan: Düzenle'de 0 (beklenen 5.000). Yalnız faturaya ulaşan parayı ölçen: 5'te 0 (beklenen 5.000).
import assert from "node:assert/strict";
import { afterEach, beforeEach, describe, it } from "node:test";
import { W, bekle, kur } from "./fixtures/teklif-258.mjs";

let k;
let sira = 0;
beforeEach(async () => {
  k = await kur({ time: "2026-11-05T09:00:00" });
});
afterEach(async () => {
  const { ok, checks } = bekle(await k.admin.get(`${W}/ledger/integrity`));
  await k.server.close();
  assert.equal(ok, true, JSON.stringify((checks || []).filter(row => !row.ok)).slice(0, 800));
});
const cari = async (type = "customer") => (await k.cari(`Avans ${(sira += 1)} Ltd`, { type })).id;
const kayit = async (id, kind, amount, date, ek = {}) => bekle(await k.admin.post(`${W}/accounts/${id}/entries`, { kind, amount, date, ...(["in", "out"].includes(kind) ? { method: "cash" } : { dueDate: date }), cashForce: true, similarOk: true, ...ek }));
const bakiye = async id => bekle(await k.admin.get(`${W}/accounts/${id}`)).totals.balance;
const govde = (id, toplam, { kind = "sale", issueDate = "2026-11-05", pesin = 0, rest = "open" } = {}) => ({
  kind, ...(kind === "smm" ? { scenario: "smm" } : { profile: "KAGIT" }), accountId: id, issueDate, status: "issued", ...(kind === "purchase" ? { number: `A-${(sira += 1)}` } : {}),
  lines: [{ name: "Mutfak", qty: 1, unit: "Adet", unitPrice: toplam, vatRate: 0 }], payment: { cash: pesin ? [{ amount: pesin, method: "cash", lineKey: "p" }] : [], cheques: [], endorse: [], rest },
});
const avans = async (body, existingId = "") => bekle(await k.admin.post(`${W}/invoices/calc`, { ...body, askCredit: true, existingId })).credit || 0;
/** Ekranın yaptığı: kalan − avans peşin yazılır, fatura kaydedilir; cari sıfır kalır. */
const tamaminiAl = async (id, toplam, ek = {}) => {
  const pesin = toplam - (await avans(govde(id, toplam, ek)));
  bekle(await k.admin.post(`${W}/invoices`, { ...govde(id, toplam, { ...ek, pesin }), cashForce: true }));
  return [pesin, await bakiye(id)];
};

describe("2.5.8 S-258-92 — Kalanın Tamamını Tahsil Et / Öde carinin avansını yeniden istemez", () => {
  it("5.000 kapora, 30.000 fatura: 25.000 tahsil edilir, borç 0", async () => {
    const id = await cari();
    await kayit(id, "in", 5000, "2026-11-03");
    assert.deepEqual(await tamaminiAl(id, 30000), [25000, 0]);
  });
  it("kaporanın 2.000'i eski borca gitmişse 27.000 tahsil edilir", async () => {
    const id = await cari();
    await kayit(id, "debt", 2000, "2026-10-01");
    await kayit(id, "in", 5000, "2026-11-03");
    assert.deepEqual(await tamaminiAl(id, 30000), [27000, 0]);
  });
  it("fatura tarihi kaporadan önceyse de 25.000", async () => {
    const id = await cari();
    await kayit(id, "in", 5000, "2026-11-04");
    assert.deepEqual(await tamaminiAl(id, 30000, { issueDate: "2026-11-02" }), [25000, 0]);
  });
  it("erken ödenen taksit avans değildir: yeni satışın tamamı tahsil edilir", async () => {
    const id = await cari();
    await kayit(id, "debt", 600, "2026-10-01", { dueDate: "2027-02-01" });
    await kayit(id, "in", 600, "2026-11-03");
    assert.deepEqual(await tamaminiAl(id, 1000), [1000, 0]);
  });
  it("borcu olan müşteride fatura tutarı değişmez; eski borç durur", async () => {
    const id = await cari();
    await kayit(id, "debt", 700, "2026-10-01");
    assert.deepEqual(await tamaminiAl(id, 1000), [1000, 700]);
  });
  it("tedarikçiye verilen avans: 25.000 ödenir; müşteri gibi okunmaz", async () => {
    const id = await cari("supplier");
    await kayit(id, "out", 5000, "2026-11-03");
    assert.deepEqual(await tamaminiAl(id, 30000, { kind: "purchase" }), [25000, 0]);
    const borclu = await cari("supplier");
    await kayit(borclu, "credit", 700, "2026-10-01");
    assert.deepEqual(await tamaminiAl(borclu, 1000, { kind: "purchase" }), [1000, -700]);
  });
  // Satış ile alış birbirini kendiliğinden kapatmaz (2.0.17; yalnız Mahsup Et): karşı yönün borcu avans değildir. Düğmenin yazdığı tutarla belge bütünüyle kapanır, öbür yönün borcu yerinde kalır.
  describe("hem müşteri hem tedarikçi olan caride", () => {
    const belge = async (id, kind) => bekle(await k.admin.get(`${W}/invoices?account=${id}&limit=50`)).invoices.filter(row => row.kind === kind).map(row => [row.payState, row.open]);
    const yeniAlis = { kind: "purchase" };
    it("müşterinin taksitli 12.000 borcu varken ondan 1.000 alış: 1.000 ödenir", async () => {
      const id = await cari("both");
      bekle(await k.admin.post(`${W}/invoices`, { ...govde(id, 12000, { rest: "installments" }), payment: { cash: [], cheques: [], endorse: [], rest: "installments", installments: { count: 12, firstDue: "2026-12-01", everyMonths: 1 } } }));
      assert.deepEqual(await tamaminiAl(id, 1000, yeniAlis), [1000, 12000]);
      assert.deepEqual(await belge(id, "purchase"), [["paid", 0]]);
    });
    it("Borç Yaz ile 5.000 borcu varken ondan 1.000 alış: 1.000 ödenir", async () => {
      const id = await cari("both");
      await kayit(id, "debt", 5000, "2026-10-20", { dueDate: "2027-01-20" });
      assert.deepEqual(await tamaminiAl(id, 1000, yeniAlis), [1000, 5000]);
      assert.deepEqual(await belge(id, "purchase"), [["paid", 0]]);
    });
    it("400 açık faturası varken ondan 1.000 alış: 1.000 ödenir", async () => {
      const id = await cari("both");
      bekle(await k.admin.post(`${W}/invoices`, govde(id, 400, { issueDate: "2026-10-20" })));
      assert.deepEqual(await tamaminiAl(id, 1000, yeniAlis), [1000, 400]);
    });
    it("cariye 700 alış borcumuz varken ona 1.000 satış: 1.000 tahsil edilir", async () => {
      const id = await cari("both");
      bekle(await k.admin.post(`${W}/invoices`, govde(id, 700, { kind: "purchase", issueDate: "2026-10-20" })));
      assert.deepEqual(await tamaminiAl(id, 1000), [1000, -700]);
      assert.deepEqual(await belge(id, "sale"), [["paid", 0]]);
    });
    it("iki yönde de avans: her belge kendi yönünün avansını düşer", async () => {
      const id = await cari("both");
      await kayit(id, "in", 300, "2026-11-03");
      assert.equal(await avans(govde(id, 1000)), 300);
      assert.equal(await avans(govde(id, 1000, yeniAlis)), 0);
    });
  });
  it("süren taksit kartı olan müşteri kaporayı fatura günü verdi: 25.000 tahsil edilir, fatura kapanır, kartın borcu durur", async () => {
    const id = await cari();
    bekle(await k.admin.post(`${W}/invoices`, { ...govde(id, 5000, { issueDate: "2026-10-20" }), payment: { cash: [], cheques: [], endorse: [], rest: "installments", installments: { count: 5, firstDue: "2026-12-01", everyMonths: 1 } } }));
    await kayit(id, "in", 5000, "2026-11-05");
    assert.deepEqual(await tamaminiAl(id, 30000), [25000, 5000]);
  });
  it("serbest meslek makbuzunda da düşer", async () => {
    const id = await cari();
    await kayit(id, "in", 300, "2026-11-03");
    const { totals, credit } = bekle(await k.admin.post(`${W}/invoices/calc`, { ...govde(id, 1000, { kind: "smm" }), askCredit: true }));
    assert.deepEqual([totals.payable > 300, credit], [true, 300]);
  });
  it("Düzenle: faturanın kendi peşini avans sayılmaz", async () => {
    const id = await cari();
    await kayit(id, "in", 5000, "2026-11-03");
    const f = bekle(await k.admin.post(`${W}/invoices`, govde(id, 30000, { pesin: 25000 })));
    assert.equal(await avans(govde(id, 30000, { pesin: 25000 }), f.id), 5000);
    assert.equal(await bakiye(id), 0);
  });
  it("düğmeye basılmadan ön hesabın yanıtı aynıdır", async () => {
    const id = await cari();
    await kayit(id, "in", 5000, "2026-11-03");
    const yanit = bekle(await k.admin.post(`${W}/invoices/calc`, govde(id, 30000)));
    assert.deepEqual([Object.hasOwn(yanit, "credit"), Object.hasOwn(yanit, "advance")], [false, false]);
  });
});
