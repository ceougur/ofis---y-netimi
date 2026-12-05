// 2.5.2 D4a TUR 13 — O2 (BM-DKA611 ORTA-2 = TUR 12 raporu §14 (5); BM-D4A12-1 (3)(b)): devirli dosyada Şirket Verisini Sıfırla (iki kip) devrin yazdığı öbür iki açılışı da siler —
// kayıt tahsilatının devir açılışı (göç 60 payment_openings) ve KDV Özeti detayının devir açılışı (göç 63 vat_invoice_openings). Taban: sıfırlamadan sonra iki tabloda 1 + 1 satır,
// Hesap Mizanı 336 −1.000 / 519 +1.000, Ocak yevmiyesi 2 satır, Ocak KDV Özeti 1 satır (ana oturumun p1-sifirla verisi AYNEN). Devirsiz dosyada sıfırlama bugünkü gibi.
// Kesinti (BM-D4A12-1 (3)(c)): sıfırlama işlemi bitip kilit işlemi başlamadan süreç düşerse kilit '' kalır; devir tabanının ≤ K yazım yasağı kilitten bağımsız sürer.
// DERS 59 — hangi yanlış kod bu testi geçerdi? Yalnız payment_openings'i silen kod KDV Özeti / vat_invoice_openings denetiminde, yalnız vat_invoice_openings'i silen kod 336 / 519 ve
// payment_openings denetiminde kırmızı (iki tablo da bu veride DOLU — ön koşul denetlenir). Ayırt EDEMEDİĞİ: tabloları sıfırlama yerine devrin geri alınmasıyla boşaltan kod (kapsam dışı).
import assert from "node:assert/strict";
import { after, before, describe, it } from "node:test";
import { boot, must } from "./banka-210-ortak.mjs";
import { devirliKur } from "./fixtures/devir-d4a-yeni-yil.mjs";
import { restart } from "./fixtures/devir-d4b2-ortak.mjs";
import { ADMIN_PASSWORD } from "./helpers.mjs";

const K = "2026-12-31";
const NOW = { time: "2027-01-05T10:00:00+03:00", fixed: true };
const sides = [];

async function build(side) {
  const api = side.api;
  const clock = side.server.clock;
  clock.set("2026-11-10T10:00:00+03:00");
  await api.post("/api/workspace/bank/setup/dismiss", {});
  await must("KT-1", api.post("/api/workspace/cases/KT-1/payments", { amount: "1000", date: "2026-11-10", method: "cash", note: "Kasım", caseTitle: "Kayıt Bir" }));
  clock.set("2026-12-01T10:00:00+03:00");
  const c = (await must("müşteri", api.post("/api/workspace/accounts", { name: "KDV Müşterisi", type: "customer" }))).id;
  const s = (await must("tedarikçi", api.post("/api/workspace/accounts", { name: "KDV Tedarikçisi", type: "supplier" }))).id;
  const line = unitPrice => ({ name: "Hizmet", qty: 1, unitPrice, discountRate: 0, vatRate: 20 });
  const inv = (label, body) => must(label, api.post("/api/workspace/invoices", { payment: { cash: [], cheques: [], endorse: [], rest: "open" }, force: true, ...body }));
  clock.set("2026-12-05T10:00:00+03:00");
  await inv("S-12", { kind: "sale", accountId: c, issueDate: "2026-12-05", lines: [line(1000)] });
  clock.set("2026-12-20T10:00:00+03:00");
  await inv("A-12", { kind: "purchase", accountId: s, number: "A-12", issueDate: "2026-12-20", vatPeriod: "2027-01", lines: [line(300)] });
  clock.set("2026-12-31T18:00:00+03:00");
  await must("Aralık mahsup", api.post("/api/workspace/tax/vat-offset", { month: "2026-12" }));
  clock.set("2027-01-03T10:00:00+03:00");
  await must("KT-1 Ocak", api.post("/api/workspace/cases/KT-1/payments", { amount: "200", date: "2027-01-03", method: "cash", note: "Ocak", caseTitle: "Kayıt Bir" }));
  clock.set(NOW.time);
}

async function fresh() {
  const side = await boot({ now: NOW });
  sides.push(side);
  await build(side);
  return side;
}
async function devirliOf() {
  const source = await fresh();
  const devirli = await devirliKur(source, { K, now: NOW });
  sides.push(devirli);
  return devirli;
}

const count = (store, table) => store.get(`SELECT COUNT(*) AS n FROM ${table}`).n;
async function snap(api, store) {
  const mizan = await must("Hesap Mizanı 2027", api.get("/api/workspace/report-center/hesap-mizani?from=2027-01-01&to=2027-12-31"));
  const kdv = await must("KDV Özeti Ocak", api.get("/api/workspace/report-center/kdv-ozeti?from=2027-01-01&to=2027-01-31"));
  const yev = await must("Yevmiye Ocak", api.get("/api/workspace/report-center/yevmiye?from=2027-01-01&to=2027-01-31"));
  const integ = await must("Mutabakat", api.get("/api/workspace/ledger/integrity"));
  return {
    tablolar: { payment_openings: count(store, "payment_openings"), vat_invoice_openings: count(store, "vat_invoice_openings"), vat_openings: count(store, "vat_openings") },
    hesaplar: (mizan.rows || []).map(row => String(row[0])).filter(code => /^\d{3}$/.test(code)),
    kdvSatir: (kdv.rows || []).length,
    yevmiyeSatir: (yev.rows || []).length,
    mutabakat: integ.ok,
    kirmizi: (integ.checks || []).filter(check => check.ok === false).map(check => check.code),
  };
}

after(async () => {
  for (const side of sides) await (side.server?.app?.close?.() || side.server?.close?.())?.catch?.(() => {});
});

describe("D4a TUR 13 — O2: Şirket Verisini Sıfırla devrin iki açılış tablosunu da siler (göç 60 / 63)", () => {
  for (const mode of ["movements", "all"]) {
    it(`${mode === "all" ? "Tümünü Sıfırla" : "Tüm Hareketleri Sil"}: iki tablo 0, 336 / 519 yok, Ocak yevmiyesi ve KDV Özeti boş, Mutabakat yeşil, kilit devir tabanında; geri yükleme iki tabloyu getirir`, async () => {
      const devirli = await devirliOf();
      const store = devirli.server.app.store;
      const once = { payment_openings: count(store, "payment_openings"), vat_invoice_openings: count(store, "vat_invoice_openings") };
      assert.ok(once.payment_openings > 0 && once.vat_invoice_openings > 0, `ön koşul (DERS 59): iki tablo da dolu ${JSON.stringify(once)}`);
      const years = store.setting("devir.years", "");
      const reset = await must("sıfırla", devirli.api.post("/api/companies/sirket-001/reset", { mode, confirm: "001", password: ADMIN_PASSWORD }));
      const got = await snap(devirli.api, store);
      assert.deepEqual(got.tablolar, { payment_openings: 0, vat_invoice_openings: 0, vat_openings: 0 }, JSON.stringify(got));
      for (const code of ["190", "191", "336", "360", "391", "519"]) assert.ok(!got.hesaplar.includes(code), `2027 Hesap Mizanı'nda ${code} yok: ${JSON.stringify(got.hesaplar)}`);
      assert.equal(got.kdvSatir, 0, "Ocak KDV Özeti boş");
      assert.equal(got.yevmiyeSatir, 0, "Ocak yevmiyesi boş");
      assert.equal(got.mutabakat, true, JSON.stringify(got.kirmizi));
      assert.equal(store.setting("ledger.lockedUntil", ""), K, "kilit devir tabanında (TUR 12)");
      assert.equal(store.setting("devir.years", ""), years, "devir yılı kaydı aynen");
      // Zorunlu yedekten geri yükleme: iki tablo AYNEN geri gelir.
      await must("geri yükle", devirli.api.post("/api/admin/backups/restore", { name: reset.backup, company: "sirket-001", confirm: "001", password: ADMIN_PASSWORD }));
      const back = await restart({ server: devirli.server, api: devirli.api }, { now: NOW });
      sides.push(back);
      assert.equal(back.server.app.stagedRestore?.ok, true, JSON.stringify(back.server.app.stagedRestore));
      const s2 = back.server.app.store;
      assert.deepEqual({ payment_openings: count(s2, "payment_openings"), vat_invoice_openings: count(s2, "vat_invoice_openings") }, once, "geri yüklemede iki tablo aynen");
      // Yeniden sıfırlama (geri yüklenmiş dosyada): yine boşalır.
      await must("yeniden sıfırla", back.api.post("/api/companies/sirket-001/reset", { mode, confirm: "001", password: ADMIN_PASSWORD }));
      assert.deepEqual({ payment_openings: count(s2, "payment_openings"), vat_invoice_openings: count(s2, "vat_invoice_openings") }, { payment_openings: 0, vat_invoice_openings: 0 });
    });
  }

  it("devirsiz dosyada sıfırlama bugünkü gibi (iki tablo zaten boş; yanıtın sayıları yalnız silinen tablolar)", async () => {
    const side = await fresh();
    const store = side.server.app.store;
    assert.equal(count(store, "payment_openings") + count(store, "vat_invoice_openings"), 0);
    const reset = await must("sıfırla (devirsiz)", side.api.post("/api/companies/sirket-001/reset", { mode: "movements", confirm: "001", password: ADMIN_PASSWORD }));
    const nonzero = Object.fromEntries(Object.entries(reset.counts || {}).filter(([, value]) => value));
    assert.ok(!("payment_openings" in nonzero) && !("vat_invoice_openings" in nonzero), JSON.stringify(nonzero));
    const got = await snap(side.api, store);
    assert.deepEqual(got.hesaplar, []);
    assert.equal(got.mutabakat, true);
    assert.equal(store.setting("ledger.lockedUntil", ""), "");
  });

  it("kesinti: sıfırlama işlemi bitip kilit işlemi başlamadan süreç düşerse kilit '' kalır, ≤ K yazımı yine reddedilir, yeniden açılışta Mutabakat yeşil (BM-D4A12-1 (3)(c))", async () => {
    const devirli = await devirliOf();
    const app = devirli.server.app;
    const raw = app.store.raw.bind(app.store);
    // Test yardımcısı (ürün koduna kanca YOK): ikinci işlem ('company.reset.lock') başlamadan düşer — sürecin o anda ölmesinin benzetimi.
    app.store.raw = (name, fn) => {
      if (name === "company.reset.lock") throw new Error("benzetim: süreç kilit işleminden önce düştü");
      return raw(name, fn);
    };
    const reset = await devirli.api.post("/api/companies/sirket-001/reset", { mode: "movements", confirm: "001", password: ADMIN_PASSWORD });
    app.store.raw = raw;
    assert.notEqual(reset.status, 200, `sıfırlama yanıtı: ${reset.status}`);
    const back = await restart({ server: devirli.server, api: devirli.api }, { now: NOW });
    sides.push(back);
    const store = back.server.app.store;
    assert.equal(count(store, "payment_openings") + count(store, "vat_invoice_openings") + count(store, "payments"), 0, "sıfırlama işlemi kesinleşmişti");
    assert.equal(store.setting("ledger.lockedUntil", ""), "", "kilit '' kaldı (BİLİNEN SINIR)");
    assert.equal(back.server.app.period.devirBase(), K, "devir tabanı kilitten bağımsız");
    const write = await back.api.post("/api/workspace/cases/KT-1/payments", { amount: "50", date: "2026-12-20", method: "cash", note: "≤ K", caseTitle: "Kayıt Bir" });
    assert.equal(write.status, 409, `≤ K yazımı reddedilir: ${write.status} ${JSON.stringify(write.data).slice(0, 400)}`);
    console.log(`# kesinti: ≤ K yazım yanıtı ${write.status} ${JSON.stringify({ code: write.data?.code, error: write.data?.error })}`);
    const integ = await must("Mutabakat", back.api.get("/api/workspace/ledger/integrity"));
    assert.equal(integ.ok, true, JSON.stringify((integ.checks || []).filter(check => check.ok === false).map(check => check.code)));
    console.log(`# kesinti: sıfırlama yanıtı ${reset.status} ${JSON.stringify(reset.data).slice(0, 300)}`);
  });
});
