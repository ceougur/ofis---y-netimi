// 2.5.2 KİLİT TUR 4b-3 — kullanıcı kararları BM-SORU-15 (KULLANICI 05.12.2026 03:35 UTC, AYNEN: "önerini uygula") kalıcı testi: S-K4B2-1 = A, S-K4B2-2 = A, S-K4B2-4 = A (BM 1).
//   (1) S-K4B2-1 = A: "kâhin bakımı 35 örneğinde 01.02'deki Gecikmiş Borç 550 kalır: mahsuptan kesilen 150 bağsız ödeme kalemi gibi (S96 = A ile tutarlı; kalemler toplamı = bakiye);
//       S-KS35-6 = A'nın örnek metnindeki 400 bu satırda geçmez". NEDEN 400 DEĞİL: S-KS35-6 = A'nın örnek metni gecikmişi kesilen 150'siz saymıştı; S96 = A bağsız ödeme kalemini
//       vadesi geçince gecikmiş sayar ve kalemlerin toplamı bakiyeye eşit olmalı → 250 (S1) + 150 (kesilen, vade 17.01) + 150 (S2, vade 30.01) = 550.
//   (2) S-K4B2-2 = A: "Mahsup Et'in iki belgesi de kilitli dönemdeyse bugünkü davranış kalır (yalnız mahsubun girildiği taraf ölçülür; iki belge kilit anındaki hâlinde)" — beklenen sayı
//       TABANIN (t252-k4b3-taban = 4b-2) gerçek kodundan (fark testi kâhini: karar bu sınıfı değiştirmez).
//   (4) S-K4B2-4 = A: "S-KS35-6 = A devirli dosyada da geçerli: ≤K belgenin K'deki netleşmesi yerinde kalır" — DEVİRLİ = DEVİRSİZ (gecikmiş, açık kalemler, en eski vade), iki yön
//       (alış — S-KS35-6; satış — S-K3-1 = A, kullanıcı 03.12.2026 03:57 UTC), iki giriş sayfası, kısmi pay (ikinci veri — ders 59).
// Veri programın KENDİ API'sinden; K = 31.12.2026 = Dönem Kilidi (S24 = A: devirsiz eşi aynı kilitle). Saat sahte ve sabit (ders 13); lisans servisi yok (ders 30).
// Ders 59 — hangi yanlış kod bu testi geçerdi?
//   "payı mahsubun GİRİLDİĞİ faturanın kapatanından oku" (4b-2'nin plan okuyucusu) → devirli 01.01 = 400 (alış), satış yönünde MHF1 ayrılır (kırmızı: devirli ≠ devirsiz);
//   "arşivdeki / devir kalemindeki karşı belgeyi iki taraflı say" → kısmi veride devir kalemi 50'den fazlasını alamaz ama kesilen 100 kaybolur → bakiye / kalemler ayrışır (kırmızı);
//   "alış yönünü atla" → ALIS'ta devirli S1 400 (kırmızı); "satış yönünü atla" → SATIS'ta MHF3 açık (kırmızı); kısmi veri (A1 K'de 50 açık) "pay = 0" ile "pay = tam" okumalarını ayırır.
import assert from "node:assert/strict";
import { after, before, describe, it } from "node:test";
import { boot, must } from "./banka-210-ortak.mjs";

const planModule = await import("../server/lib/devir/plan.mjs").catch(() => null);
const fixture = await import("./fixtures/devir-d3-esdeger.mjs");
const K = "2026-12-31";
const pay = { cash: [], cheques: [], endorse: [], rest: "open" };
const line = price => [{ name: "Hizmet", qty: 1, unitPrice: price, discountRate: 0, vatRate: 0 }];
const kurus = value => Math.round((Number(value) || 0) * 100);
const DAYS = ["2027-01-01", "2027-01-16", "2027-01-17", "2027-01-29", "2027-02-01"];

async function waitPreview(api, body) {
  const started = await must("ön izleme", api.post("/api/admin/devir/preview", body));
  for (let i = 0; i < 600; i += 1) {
    const job = await must("ön izleme durumu", api.get(`/api/admin/devir/preview/${started.id}`));
    if (job.state !== "running") return job;
    await new Promise(resolve => setTimeout(resolve, 50));
  }
  throw new Error("ön izleme bitmedi");
}

describe("KİLİT TUR 4b-3 — BM-SORU-15: S-K4B2-1 (550), S-K4B2-2 (iki belge kilitli), S-K4B2-4 (devirli = devirsiz, iki yön)", () => {
  let ctx;
  let api;
  let job;
  const ids = {};
  const card = {};
  const sale = async (label, account, issueDate, price, dueDate) => must(label, api.post("/api/workspace/invoices", { kind: "sale", accountId: account, issueDate, lines: line(price), payment: dueDate ? { ...pay, dueDate } : pay, force: true }));
  const purchase = async (label, account, number, issueDate, price) => must(label, api.post("/api/workspace/invoices", { kind: "purchase", accountId: account, number, issueDate, lines: line(price), payment: pay, force: true }));
  const offset = (label, invoiceId, counterType, counterId, amount, date) => must(label, api.post(`/api/workspace/invoices/${invoiceId}/offsets`, { counterType, counterId, amount: String(amount), date }));
  before(async () => {
    ctx = await boot({ now: { time: "2027-02-01T10:00:00+03:00", fixed: true } });
    api = ctx.api;
    for (const key of ["alis", "alis2", "kismi", "satis", "iki"]) ids[key] = (await must(key, api.post("/api/workspace/accounts", { name: `Kilit Devir ${key}`, type: "other" }))).id;
    // Satış faturaları numara / tarih sırası ister (chronology) → belgeler TARİH SIRASIYLA girilir.
    // ALIS (S-KS35-6 / S-K4B2-1 örneği; Mahsup Et S2'nin sayfasından): S1 satış 05.12 400 (vade 20.12) · A1 alış 10.12 150 · S2 satış 10.01 300 (vade 30.01) · 17.01 Mahsup Et S2 ↔ A1 150.
    // ALIS2: aynı veri, Mahsup Et A1'in (alış) sayfasından — iki giriş sayfası aynı.
    // KISMI (ikinci veri, ders 59): S1 satış 05.12 100 (vade 20.12) · A1 alış 10.12 150 (K'de S1'i netler, 50 açık) · S2 satış 10.01 300 (vade 30.01) · 17.01 Mahsup Et S2 ↔ A1 150.
    //   Kilitli A1 yalnız K anındaki 50'yi alır; S2 150; kesilen 100 bağsız ödeme kalemi → S2 150 + 100 = bakiye 250.
    // SATIS (S-K3-1 = A örneği; kâhinin d75 kurgusu): MHF1 satış 01.11 10.000 · Borç Yaz 05.12 10.000 (vade 31.03) · MHF3 satış 05.01 10.000 · MHA alış 06.01 10.000 · 07.01 Mahsup Et
    //   MHF1 ↔ MHA · SONRA 20.11 tarihli bağsız 10.000 tahsilat (MHF1'i kilit anında kapatır). A: MHA 0, MHF3 0, Borç 10.000; bakiye 10.000.
    // IKI (S-K4B2-2 = A): S1 satış 05.12 400 (vade 20.12) · A1 alış 10.12 150 · 15.01 Mahsup Et S1 ↔ A1 150 (iki belge ≤K; yalnız tarih kilitten sonra).
    ids.mhf1 = (await sale("SATIS MHF1", ids.satis, "2026-11-01", 10000)).id;
    for (const key of ["alis", "alis2", "iki"]) ids[`${key}S1`] = (await sale(`${key} S1`, ids[key], "2026-12-05", 400, "2026-12-20")).id;
    ids.kismiS1 = (await sale("KISMI S1", ids.kismi, "2026-12-05", 100, "2026-12-20")).id;
    ids.borc = (await must("SATIS Borç Yaz", api.post(`/api/workspace/accounts/${ids.satis}/entries`, { kind: "debt", amount: "10000", date: "2026-12-05", dueDate: "2027-03-31", note: "Borç" }))).entryId;
    ids.alisA1 = (await purchase("ALIS A1", ids.alis, "AL-K1", "2026-12-10", 150)).id;
    ids.alis2A1 = (await purchase("ALIS2 A1", ids.alis2, "AL-K2", "2026-12-10", 150)).id;
    ids.kismiA1 = (await purchase("KISMI A1", ids.kismi, "AL-K3", "2026-12-10", 150)).id;
    ids.ikiA1 = (await purchase("IKI A1", ids.iki, "AL-K4", "2026-12-10", 150)).id;
    ids.mhf3 = (await sale("SATIS MHF3", ids.satis, "2027-01-05", 10000)).id;
    ids.mha = (await purchase("SATIS MHA", ids.satis, "AL-MHA", "2027-01-06", 10000)).id;
    await offset("SATIS mahsup", ids.mhf1, "invoice", ids.mha, 10000, "2027-01-07");
    for (const key of ["alis", "alis2", "kismi"]) ids[`${key}S2`] = (await sale(`${key} S2`, ids[key], "2027-01-10", 300, "2027-01-30")).id;
    await offset("IKI mahsup", ids.ikiS1, "invoice", ids.ikiA1, 150, "2027-01-15");
    await offset("ALIS mahsup (S2 sayfası)", ids.alisS2, "invoice", ids.alisA1, 150, "2027-01-17");
    await offset("ALIS2 mahsup (A1 sayfası)", ids.alis2A1, "invoice", ids.alis2S2, 150, "2027-01-17");
    await offset("KISMI mahsup", ids.kismiS2, "invoice", ids.kismiA1, 150, "2027-01-17");
    await must("SATIS bağsız tahsilat (geriye tarihli)", api.post(`/api/workspace/accounts/${ids.satis}/entries`, { kind: "in", amount: "10000", date: "2026-11-20", method: "cash", cashForce: true, similarOk: true, note: "Tahsilat" }));
    ctx.server.clock.set("2027-02-01T11:00:00+03:00");
    await must("kilit", api.put("/api/admin/period-lock", { lockedUntil: K }));
    await ctx.app.ledger.snapshots.runPending();
    ctx.server.clock.set("2027-02-01T12:00:00+03:00");
    for (const key of ["alis", "alis2", "kismi", "satis", "iki"]) card[key] = (await must("cari kartı", api.get(`/api/workspace/accounts/${ids[key]}`))).totals;
    for (const [key, id] of Object.entries({ alisS1: ids.alisS1, alisS2: ids.alisS2, alisA1: ids.alisA1, mhf3: ids.mhf3, mha: ids.mha, ikiS1: ids.ikiS1, ikiA1: ids.ikiA1 })) {
      const d = await must("fatura", api.get(`/api/workspace/invoices/${id}`));
      card[key] = kurus("ownOpen" in d ? d.ownOpen : d.open);
    }
    job = planModule ? await waitPreview(api, { company: "sirket-001", cutoff: K, option: "borc-alacak" }) : null;
  });
  after(() => ctx?.server.close());
  const rowOf = key => job.result.plan.newYear.cariler.find(row => row.cari === ids[key]);
  const eqOf = key => fixture.createEquivalence(ctx.store).compare(ids[key], rowOf(key), K, DAYS, { redirect: true });

  it("S-K4B2-1 = A (devirsiz program, 01.02): ALIS ve ALIS2 Gecikmiş Borç 550, bakiye 550; açık kalemler S1 250 · kesilen 150 (17.01) · S2 150", () => {
    for (const key of ["alis", "alis2"]) assert.deepEqual([kurus(card[key].overdueDebt), kurus(card[key].balance)], [55000, 55000], key);
    const out = eqOf("alis").at(-1);
    assert.deepEqual(out.kalemDevirsiz, ["2026-12-20|25000", "2027-01-17|15000", "2027-01-30|15000"]);
  });
  it("S-K4B2-4 = A (devirli = devirsiz, alış yönü, iki giriş sayfası): her gün aynı; 01.01 = 250 (S-T2-1 = B'nin eski örneği 400 değil), 01.02 = 550; ayırım yok", () => {
    assert.ok(planModule, "D3 devir planı modülü yok (eski kod)");
    for (const key of ["alis", "alis2"]) {
      const outs = eqOf(key);
      for (const out of outs) {
        assert.equal(out.devirli, out.devirsiz, `${key} ${out.day} gecikmiş`);
        assert.deepEqual(out.kalemDevirli, out.kalemDevirsiz, `${key} ${out.day} açık kalemler`);
        assert.equal(out.sinceDevirli, out.sinceDevirsiz, `${key} ${out.day} en eski vade`);
      }
      assert.deepEqual(outs.map(out => out.devirli), [25000, 25000, 25000, 40000, 55000], key);
      assert.deepEqual(rowOf(key).satirlar.filter(row => row.tur === "acik-kalem").map(row => [row.yon, row.tutarMinor, row.vade]), [["debt", 25000, "2026-12-20"]], key);
    }
    const mine = job.result.plan.newYear.mahsupAyirmalari.filter(row => [ids.alis, ids.alis2].includes(row.cari));
    assert.deepEqual(mine, []);
  });
  it("KISMI (ikinci veri): devirsiz bakiye 250, 01.02 gecikmiş 250 (S2 150 + kesilen 100); devirli = devirsiz; A1'in K'deki 50'si ayrılır", () => {
    assert.ok(planModule, "D3 devir planı modülü yok (eski kod)");
    assert.deepEqual([kurus(card.kismi.overdueDebt), kurus(card.kismi.balance)], [25000, 25000]);
    const outs = eqOf("kismi");
    for (const out of outs) {
      assert.equal(out.devirli, out.devirsiz, `kismi ${out.day} gecikmiş`);
      assert.deepEqual(out.kalemDevirli, out.kalemDevirsiz, `kismi ${out.day} açık kalemler`);
    }
    assert.deepEqual(outs.at(-1).kalemDevirsiz, ["2027-01-17|10000", "2027-01-30|15000"]);
    const mine = job.result.plan.newYear.mahsupAyirmalari.filter(row => row.cari === ids.kismi).map(row => [row.tur, row.tutarMinor]);
    assert.deepEqual(mine, [["yeni-yila-ayrildi", 5000]]);
  });
  it("S-K3-1 = A (satış yönü): MHA 0, MHF3 0, Borç Yaz 10.000 açık; bakiye 10.000, gecikmiş 0; devirli = devirsiz; MHF1 ayrılmaz", () => {
    assert.ok(planModule, "D3 devir planı modülü yok (eski kod)");
    assert.deepEqual([card.mha, card.mhf3, kurus(card.satis.balance), kurus(card.satis.overdueDebt)], [0, 0, 1000000, 0]);
    for (const out of eqOf("satis")) {
      assert.equal(out.devirli, out.devirsiz, `satis ${out.day} gecikmiş`);
      assert.deepEqual(out.kalemDevirli, out.kalemDevirsiz, `satis ${out.day} açık kalemler`);
    }
    assert.deepEqual(job.result.plan.newYear.mahsupAyirmalari.filter(row => row.cari === ids.satis), []);
    // FATURA DURUMU (net görünüm iki okumayı ayırmaz — MHA açık kalsa MHF3'ü neter): yeni yılda Mahsup Et'in ≤K tarafı arşivde ('') — tek taraflı kural MHA'yı kapatır; kural yoksa
    // (mahsup düşer) devirli MHA 10.000 açık kalır (ders 59 ayırt edici okuma). Devirsiz ile aynı.
    const eq = fixture.createEquivalence(ctx.store);
    const side = result => [ids.mha, ids.mhf3].map(id => Math.round((Number(result.invoices.get(id)?.open) || 0) * 100));
    assert.deepEqual(side(eq.devirli(ids.satis, rowOf("satis"), K, "2027-02-01", { redirect: true })), side(eq.devirsiz(ids.satis, "2027-02-01")));
    assert.deepEqual(side(eq.devirsiz(ids.satis, "2027-02-01")), [0, 0]);
  });
  it("S-K4B2-2 = A (iki belge kilitli, mahsup kilitten sonra): bugünkü davranış — tabandaki (4b-2) sayılar AYNEN; devirli = devirsiz", () => {
    assert.ok(planModule, "D3 devir planı modülü yok (eski kod)");
    assert.deepEqual({ S1: card.ikiS1, A1: card.ikiA1, gecikmis: kurus(card.iki.overdueDebt), bakiye: kurus(card.iki.balance) }, IKI_TABAN);
    for (const out of eqOf("iki")) {
      assert.equal(out.devirli, out.devirsiz, `iki ${out.day} gecikmiş`);
      assert.deepEqual(out.kalemDevirli, out.kalemDevirsiz, `iki ${out.day} açık kalemler`);
    }
  });
});
// Tabanın (t252-k4b3-taban) gerçek kodunda ölçülen S-K4B2-2 sayıları (fark testi kâhini; kanıt docs/kanit/2026-12-05/kilit4b3-taban-*): bkz. rapor.
const IKI_TABAN = { S1: 25000, A1: 0, gecikmis: 25000, bakiye: 25000 }; // taban UTC koşusu 05.12.2026: S1 250 açık, A1 0, gecikmiş 250, bakiye 250
