// 2.5.8 S-258-92 = A: faturada "Kalanın Tamamını Tahsil Et / Öde" carinin avansını yeniden istemez — ön hesap (calc, askCredit) avansı söyler. Beklenen sayılar elle yazıldı.
// "NASIL BOZULUR?": 1) eski borca giden kapora da düşülür (2.000 borç, 5.000 kapora → 3.000 avans); 2) Düzenle'de faturanın kendi peşini avans sanılır; 3) tedarikçide yön ters okunur; 4) borcu olan müşteride
// tutar azalır; 5) fatura tarihinden sonra yazılmış para unutulur, müşteri alacaklı kalır; 6) erken ödenen taksit avans sanılır, yeni satış eksik tahsil edilir (bugün ödenmişse de; S-258-124); 7) düğmeye basılmadan yanıt değişir;
// 8) hem müşteri hem tedarikçi olan caride karşı yönün borcu avans sanılır: müşterinin taksitli borcu varken ondan alınan malın parası eksik ödenir ya da hiç yazılmaz (bağımsız kontrol, dar5).
// DERS 59 — HANGİ YANLIŞ KOD GEÇERDİ? Carinin net bakiyesini okuyan: 8'de 0 / 300 / 0 / 600 (beklenen hep 1.000), Düzenle'de faturaya bağlı tahsilatta 500 (beklenen 1.000). Alınan paranın bütününü düşen: 1'de 5.000. Bakiyeyi olduğu gibi okuyan: Düzenle'de 0 (beklenen 5.000). Yalnız faturaya ulaşan parayı ölçen: 5'te 0 (beklenen 5.000).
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
  const pesin = Math.max(0, toplam - (await avans(govde(id, toplam, ek))));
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
  // S-258-124: para yazıldığı anda açık duran borcundur. Bugün ödenen borç, bir gün önce ödenmiş gibi okunur; belgeye ondan artanı kalır.
  describe("borcunu bugün ödeyen müşteri", () => {
    const BUGUN = "2026-11-05";
    const sonraki = () => k.server.clock.advance({ minutes: 5 });
    const borclu = async (type = "customer", kind = "debt") => {
      const id = await cari(type);
      await kayit(id, kind, 3000, "2026-10-20", { dueDate: "2026-11-25" });
      return id;
    };
    const taksitli = (id, toplam, count, firstDue) =>
      k.admin.post(`${W}/invoices`, { ...govde(id, toplam, { issueDate: "2026-10-20" }), payment: { cash: [], cheques: [], endorse: [], rest: "installments", installments: { count, firstDue, everyMonths: 1 } } }).then(bekle);
    it("25 Kasım vadeli 3.000'i bugün ödedi, 1.000'lik mal aldı: 1.000 tahsil edilir", async () => {
      const id = await borclu();
      await kayit(id, "in", 3000, BUGUN);
      assert.deepEqual(await tamaminiAl(id, 1000), [1000, 0]);
    });
    it("12 taksidin birini bugün ödedi, 800'lük mal aldı: 800 tahsil edilir, 11.000 borç durur", async () => {
      const id = await cari();
      await taksitli(id, 12000, 12, "2026-11-10");
      await kayit(id, "in", 1000, BUGUN);
      assert.deepEqual(await tamaminiAl(id, 800), [800, 11000]);
    });
    it("3.000 borcuna 3.500 verdi: yalnız artan 500 düşer", async () => {
      const id = await borclu();
      await kayit(id, "in", 3500, BUGUN);
      assert.deepEqual(await tamaminiAl(id, 1000), [500, 0]);
    });
    it("fatura tarihi ödemeden önceyse de borca giden para düşmez", async () => {
      const id = await borclu();
      await kayit(id, "in", 3000, "2026-11-04");
      assert.deepEqual(await tamaminiAl(id, 1000, { issueDate: "2026-11-02" }), [1000, 0]);
    });
    it("tedarikçide de: 3.000 borcumuzu bugün ödedik, 1.000'lik mal aldık: 1.000 ödenir", async () => {
      const id = await borclu("supplier", "credit");
      await kayit(id, "out", 3000, BUGUN);
      assert.deepEqual(await tamaminiAl(id, 1000, { kind: "purchase" }), [1000, 0]);
    });
    it("süren taksit kartı varken bugün verilen 5.000 dün verilmiş gibidir: düğme 30.000 yazar; 25.000 alındıysa fatura kapanır, kartın borcu durur", async () => {
      for (const gun of ["2026-11-04", BUGUN]) {
        const id = await cari();
        await taksitli(id, 5000, 5, "2026-12-01");
        await kayit(id, "in", 5000, gun);
        assert.equal(await avans(govde(id, 30000)), 0, gun);
      }
      const id = await cari();
      await taksitli(id, 5000, 5, "2026-12-01");
      await kayit(id, "in", 5000, BUGUN);
      const f = bekle(await k.admin.post(`${W}/invoices`, { ...govde(id, 30000, { pesin: 25000 }), cashForce: true }));
      assert.deepEqual([bekle(await k.admin.get(`${W}/invoices/${f.id}`)).open, await bakiye(id)], [0, 5000]);
    });
    it("Düzenle: faturadan önce borcuna verdiği para avans değildir; faturadan sonra verdiği düşer", async () => {
      const id = await borclu();
      await kayit(id, "in", 3000, BUGUN);
      sonraki();
      const f = bekle(await k.admin.post(`${W}/invoices`, govde(id, 1000)));
      assert.equal(await avans(govde(id, 1000), f.id), 0);
      sonraki();
      await kayit(id, "in", 400, BUGUN);
      assert.equal(await avans(govde(id, 1000), f.id), 400);
    });
    // Sekizinci bağımsız kontrol: fatura ölçüden çıkınca onun kartı eski borcu kendine sayıyor, onu kapatan 300 avans görünüyordu (faturanın vadesi ilk taksitten önceyken düğme 600 yazar, müşteride 300 borç kalır).
    for (const [ad, eskiBorc, kart, beklenen] of [["kart faturanın, 300 eski borcu kapattı", 300, 900, 0], ["kart iki borcun, 300 eskisini kapattı", 300, 1200, 0], ["300 bu faturanın taksidine ödendi", 0, 900, 300]]) {
      it(`Düzenle: Mevcut Borç kartına bölünmüş 900'lük fatura, ${ad}: düğme ${900 - beklenen} yazar`, async () => {
        const id = await cari();
        if (eskiBorc) await kayit(id, "debt", eskiBorc, "2026-09-25", { dueDate: "2026-10-19" });
        const belge = ek => { const g = govde(id, 900, { issueDate: "2026-10-12", ...ek }); return { ...g, payment: { ...g.payment, dueDate: "2026-11-08" } }; };
        const f = bekle(await k.admin.post(`${W}/invoices`, belge()));
        k.server.clock.advance({ days: 1 });
        bekle(await k.admin.post(`${W}/plans`, { name: "Taksit", registeredOn: "2026-10-30", total: String(kart), accountId: id, coversBalance: true, mode: "auto", count: "3", firstDue: "2026-11-10" }));
        k.server.clock.advance({ days: 8 }); // ilk taksidin günü geçti
        await kayit(id, "in", 300, "2026-11-14");
        assert.equal(await avans(belge(), f.id), beklenen);
        k.server.clock.advance({ days: 1 });
        const d = bekle(await k.admin.get(`${W}/invoices/${f.id}`));
        bekle(await k.admin.post(`${W}/invoices/${f.id}/edit`, { ...belge({ pesin: 900 - beklenen }), number: d.number, updatedAt: d.updatedAt, cashForce: true, force: true }));
        assert.equal(await bakiye(id), 0);
      });
    }
    // Dokuzuncu bağımsız kontrol: kartlı faturada ölçü belgesi kartla birlikte kendi gününe alınınca S-258-124 (eski borca giden, geri verilen para) ve S-258-111 (alacak) kartta sayılmıyor,
    // kayıtlı peşin de ikinci kez düşülüyordu. Ölçü artık faturanın kendisidir: kartıyla yerinde, yeni tutarıyla kaydedilseydi açığı ne kalırdı? Onuncu kontrolün satırları: tutarı artan faturada sonradan
    // verilen kapora, Mahsup Et'li faturada eski borca giden para, eski borcu kapatan Alacak Yaz, taksit kartındaki indirim.
    const eski3000 = [id => kayit(id, "debt", 3000, "2026-10-01", { dueDate: "2026-11-25" }), id => kayit(id, "in", 500, BUGUN)];
    const eski300 = [id => kayit(id, "debt", 300, "2026-09-25", { dueDate: "2026-11-07" })];
    const alisla = async (id, { f }) => {
      const a = bekle(await k.admin.post(`${W}/invoices`, govde(id, 300, { kind: "purchase", issueDate: "2026-11-08" }))).id;
      bekle(await k.admin.post(`${W}/invoices/${f}/offsets`, { counterType: "invoice", counterId: a, amount: 300, date: "2026-11-08" }));
    };
    // On birinci kontrol: geri verilen para hiç alınmamış gibidir — hangi borcu kapattıysa o açılır, Alacak Yaz ile birlikteyken bir kez düşer; formda silinen peşinin yerine öbür para girer.
    const karttan = (plan, amount, date) => k.admin.post(`${W}/plans/${plan}/entries`, { kind: "in", amount: String(amount), date, method: "cash", cashForce: true, similarOk: true }).then(bekle);
    const ikinciIs = async (id, { plan }) => {
      bekle(await k.admin.post(`${W}/invoices`, govde(id, 600, { issueDate: "2026-11-07" })));
      const b = bekle(await k.admin.post(`${W}/plans`, { name: "İkinci İş", registeredOn: "2026-11-07", total: "600", accountId: id, coversBalance: true, mode: "auto", count: "2", firstDue: "2026-11-09" })).id;
      await karttan(plan, 300, "2026-11-10");
      await karttan(b, 300, "2026-11-11");
    };
    for (const [ad, toplam, { once = [], pesin = 0, kart, sonra = [], yeni = toplam, tip = "customer", form = pesin }, beklenen, kalan = 0] of [
      ["eski borcun 300'ü alınıp geri verildi, sonra ilk taksit karttan alındı", 900, { once: eski300, kart: 900, sonra: [id => kayit(id, "in", 300, "2026-11-10"), id => kayit(id, "out", 300, "2026-11-12"), (id, { plan }) => karttan(plan, 300, "2026-11-14")] }, 600, 300],
      ["iki taksitli işin ikisinden de 300 alındı, ikincisininki geri verildi", 900, { kart: 900, sonra: [ikinciIs, id => kayit(id, "out", 300, "2026-11-12")] }, 600, 600],
      ["300 alındı, 100 Alacak Yaz, 100 geri verildi", 900, { kart: 900, sonra: [id => kayit(id, "in", 300, "2026-11-10"), id => kayit(id, "credit", 100, "2026-11-11"), id => kayit(id, "out", 100, "2026-11-12")] }, 600],
      ["300 Alacak Yaz parayla geri verildi", 900, { kart: 900, sonra: [id => kayit(id, "credit", 300, "2026-11-10"), id => kayit(id, "out", 300, "2026-11-12")] }, 900],
      ["300 alınıp geri verildi, arada 100 Alacak Yaz", 900, { kart: 900, sonra: [id => kayit(id, "in", 300, "2026-11-10"), id => kayit(id, "credit", 100, "2026-11-11"), id => kayit(id, "out", 300, "2026-11-12")] }, 800],
      ["tamamı ödendi, 200'ü geri verildi", 900, { kart: 900, sonra: [id => kayit(id, "in", 900, "2026-11-10"), id => kayit(id, "out", 200, "2026-11-12")] }, 200],
      ["ondan 100'lük mal alındı, 300 alındı, 250 ödendi (100'ü malın)", 900, { kart: 900, tip: "both", sonra: [id => kayit(id, "in", 300, "2026-11-10"), async id => bekle(await k.admin.post(`${W}/invoices`, govde(id, 100, { kind: "purchase", issueDate: "2026-11-11" }))), id => kayit(id, "out", 250, "2026-11-12")] }, 750],
      ["peşin 200, taksitlere 800 geldi; peşin satırı formda silindi", 900, { pesin: 200, form: 0, kart: 700, sonra: [id => kayit(id, "in", 800, "2026-11-10")] }, 100],
      ["taksitleri ödendi, 500 kapora daha verildi, tutar 1.500 oldu", 900, { kart: 900, yeni: 1500, sonra: [id => kayit(id, "in", 900, "2026-11-10"), id => kayit(id, "in", 500, "2026-11-12")] }, 100],
      ["300'lük alışla Mahsup Et, 300 eski borcu kapattı", 900, { once: eski300, kart: 900, tip: "both", sonra: [alisla, id => kayit(id, "in", 300, "2026-11-10")] }, 600],
      ["300 eski borç Alacak Yaz ile kapandı", 900, { once: eski300, kart: 900, sonra: [id => kayit(id, "credit", 300, "2026-11-10")] }, 900],
      ["300 ödendi, kartta 100 indirim", 900, { kart: 900, sonra: [id => kayit(id, "in", 300, "2026-11-10"), async (id, { plan }) => bekle(await k.admin.post(`${W}/plans/${plan}/discount`, { amount: 100 }))] }, 500],
      ["alınan 300 iki gün sonra geri verildi", 900, { kart: 900, sonra: [id => kayit(id, "in", 300, "2026-11-10"), id => kayit(id, "out", 300, "2026-11-12")] }, 900],
      ["alınan 600'ün 400'ü geri verildi", 900, { kart: 900, sonra: [id => kayit(id, "in", 600, "2026-11-10"), id => kayit(id, "out", 400, "2026-11-12")] }, 700],
      ["aynı gün önce 500 eski borca ödendi, kart iki borcun", 1000, { once: eski3000, kart: 3500 }, 1000, 2500],
      ["100 Alacak Yaz", 900, { kart: 900, sonra: [id => kayit(id, "credit", 100, "2026-11-10")] }, 800],
      ["peşin 200, kart kalan 700'ün; 300 eski borcu kapattı", 900, { once: [id => kayit(id, "debt", 300, "2026-09-25", { dueDate: "2026-11-07" })], pesin: 200, kart: 700, sonra: [id => kayit(id, "in", 300, "2026-11-10")] }, 700],
      ["peşin 200, kart kalan 700'ün; ilk taksidi ödendi", 900, { pesin: 200, kart: 700, sonra: [id => kayit(id, "in", 233.33, "2026-11-10")] }, 466.67],
    ]) {
      it(`Düzenle: Mevcut Borç kartına bölünmüş ${toplam}'lük fatura, ${ad}: düğme ${beklenen} yazar`, async () => {
        const id = await cari(tip);
        for (const is of once) { await is(id); sonraki(); }
        const f = bekle(await k.admin.post(`${W}/invoices`, { ...govde(id, toplam, { pesin }), cashForce: true }));
        k.server.clock.advance({ days: 1 });
        const plan = bekle(await k.admin.post(`${W}/plans`, { name: "Taksit", registeredOn: "2026-11-06", total: String(kart), accountId: id, coversBalance: true, mode: "auto", count: "3", firstDue: "2026-11-08" })).id;
        k.server.clock.advance({ days: 8 });
        for (const is of sonra) { await is(id, { f: f.id, plan }); sonraki(); }
        const { credit = 0, owed, offset = 0 } = bekle(await k.admin.post(`${W}/invoices/calc`, { ...govde(id, yeni, { pesin: form }), askCredit: true, existingId: f.id }));
        const dugme = Math.round((yeni - credit - (owed?.amount || 0) - offset - form) * 100) / 100;
        assert.equal(dugme, beklenen);
        const d = bekle(await k.admin.get(`${W}/invoices/${f.id}`));
        bekle(await k.admin.post(`${W}/invoices/${f.id}/edit`, { ...govde(id, yeni, { pesin: Math.round((dugme + form) * 100) / 100 }), number: d.number, updatedAt: d.updatedAt, cashForce: true, force: true }));
        assert.equal(await bakiye(id), kalan);
      });
    }
    it("Düzenle: faturaya bağlı tahsilat, daha eski borç dururken de bu faturanındır", async () => {
      const id = await cari();
      await kayit(id, "debt", 500, "2026-10-20", { dueDate: "2026-11-01" });
      const f = bekle(await k.admin.post(`${W}/invoices`, govde(id, 1000)));
      sonraki();
      await kayit(id, "in", 1000, BUGUN, { invoiceId: f.id });
      assert.deepEqual([await avans(govde(id, 1000), f.id), await bakiye(id)], [1000, 500]);
    });
  });
  it("Düzenle: alışla Mahsup Et yapılmış faturada mahsup edilen 4.000 yeniden istenmez; alışın kendisinde de", async () => {
    const id = await cari("both");
    const satis = bekle(await k.admin.post(`${W}/invoices`, govde(id, 30000, { issueDate: "2026-11-02" }))).id;
    const alis = bekle(await k.admin.post(`${W}/invoices`, govde(id, 4000, { kind: "purchase", issueDate: "2026-11-03" }))).id;
    bekle(await k.admin.post(`${W}/invoices/${satis}/offsets`, { counterType: "invoice", counterId: alis, amount: 4000, date: "2026-11-04" }));
    const sor = async (body, existingId) => { const { credit = 0, owed, offset = 0 } = bekle(await k.admin.post(`${W}/invoices/calc`, { ...body, askCredit: true, existingId })); return [offset, credit, owed?.amount || 0]; };
    assert.deepEqual(await sor(govde(id, 30000, { issueDate: "2026-11-02" }), satis), [4000, 0, 0]);
    assert.deepEqual(await sor(govde(id, 4000, { kind: "purchase", issueDate: "2026-11-03" }), alis), [4000, 0, 0]);
    assert.deepEqual(await sor(govde(id, 500), ""), [0, 0, 0]);
    bekle(await k.admin.post(`${W}/invoices/${satis}/edit`, { ...govde(id, 30000, { issueDate: "2026-11-02", pesin: 26000 }), cashForce: true }));
    const acik = async f => bekle(await k.admin.get(`${W}/invoices/${f}`)).open;
    assert.deepEqual([await acik(satis), await acik(alis), await bakiye(id)], [0, 0, 0]);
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
