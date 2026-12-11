// 2.5.2 A 20 (H1) — devir ön izlemesi iş parçacığının 'bayt' kipi EŞDEĞERLİĞİ (ders 47: hız düzeltmesi sonucu değiştirmez). Ön izleme AYNI veride iki kez koşulur:
// eski düzen (sonuç metin — json) ve 'bayt' kipi (sonuç UTF-8 baytları aktarılır + başlatmanın okuduğu küçük özet). Beklenen: baytların metni = json (yalnız
// zamanlama alanı — ölçülen milisaniyeler — hariç, iki koşuda doğal olarak farklı), rapor metni AYNI, özet = sonucun onDenetim.durdurur / plan.newYear.banka /
// plan.meta.veriSurumu alanları (bayt bayt) ve aktarılan bayt dizisi kopyalanmadan geldi (ArrayBuffer boyu = bayt sayısı).
// Veri programın KENDİ API'sinden (devir-d3-banka düzeni, küçültülmüş). K = 31.12.2026, bugün 10.02.2027 (sahte saat — ders 13).
// DERS 59 — hangi yanlış kod bu testi geçerdi? (1) Özeti boş dizilerle kuran kod: veride DURDURUR (bu sürümde yeni yıla taşınamayan bankaya geçmemiş POS tahsilatı — Onarım Bekliyor kaydı; KTA-POS'a kadar fatura peşiniydi) ve banka satırları VAR — özet
// boş olsa eşitlik kırılır (test ayrıca ikisinin de BOŞ OLMADIĞINI doğrular). (2) Baytları farklı kodlayan (ör. latin1) kod: veride Türkçe harfli adlar var
// (ş, ğ, ı, İ) — UTF-8 dışı kodlama metni değiştirir. (3) Yanlış veri sürümünü yazan kod: veriSurumu sonuçtakiyle karşılaştırılır. (4) Sonucu kesen / eksik
// gönderen kod: tam metin karşılaştırılır. Ayırt edemediği: sonucun başlatma dışı bir alanını özete eklemeyen kod (özet bilerek alt kümedir).
import assert from "node:assert/strict";
import { Worker } from "node:worker_threads";
import { after, before, describe, it } from "node:test";
import { boot, must, rawRun } from "./banka-210-ortak.mjs";

const ozetModule = await import("../server/lib/devir/hiz-ozet.mjs").catch(() => null);
const PREVIEW_ENTRY = new URL("../server/lib/devir/plan-worker.mjs", import.meta.url);
const K = "2026-12-31";
const pay = { cash: [], cheques: [], endorse: [], rest: "open" };

function runWorker(workerData) {
  return new Promise((resolve, reject) => {
    const worker = new Worker(PREVIEW_ENTRY, { workerData: { ...workerData, devirPreview: true } });
    worker.on("message", message => {
      if (message?.type === "progress") return;
      worker.terminate().catch(() => {});
      if (message?.ok) resolve(message);
      else reject(new Error(message?.message || "ön izleme başarısız"));
    });
    worker.once("error", reject);
  });
}
const withoutTimings = text => {
  const data = JSON.parse(text);
  delete data.zamanlama;
  return JSON.stringify(data);
};

describe("A 20 (H1) — ön izleme iş parçacığının 'bayt' kipi eski düzenle eşdeğer", () => {
  let ctx;
  let metin;
  let bayt;
  before(async () => {
    ctx = await boot({ now: { time: "2027-02-10T12:00:00+03:00", fixed: true } });
    const api = ctx.api;
    const opening = { date: "2026-01-01", amount: "0", confirmed: true };
    const z = (await must("Z", api.post("/api/workspace/bank/accounts", { bankName: "Ziraat Bankası", name: "Ziraat Vadesiz Şubesi", kind: "demand", currency: "TRY", usePos: true, opening }))).id;
    await must("P", api.post("/api/workspace/bank/pos", { name: "Mağaza POS", bankAccountId: z, kind: "physical", providerKind: "bank", tax: "bsmv_incl", valorRule: "business", valorDays: 2, installmentPayout: "monthly", provisionDays: 0, refundCommission: "none", validFrom: "2026-01-01", rates: [{ installments: 1, rate: "2,5" }] }));
    const p = ctx.store.get("SELECT id FROM pos_terminals WHERE name = 'Mağaza POS'").id;
    const m = (await must("M", api.post("/api/workspace/accounts", { name: "Işıklı Ağaç İşleri", type: "customer" }))).id;
    const t = (await must("T", api.post("/api/workspace/accounts", { name: "Şükrü Öğün Tedarik", type: "supplier" }))).id;
    const line = price => [{ name: "Hizmet", qty: 1, unitPrice: price, discountRate: 0, vatRate: 0 }];
    await must("M satış", api.post("/api/workspace/invoices", { kind: "sale", accountId: m, issueDate: "2026-11-01", lines: line(6000), payment: pay, force: true }));
    await must("T alış", api.post("/api/workspace/invoices", { kind: "purchase", accountId: t, number: "AL-T1", issueDate: "2026-11-05", lines: line(3000), payment: pay, force: true }));
    await must("havale", api.post(`/api/workspace/accounts/${m}/entries`, { kind: "in", amount: "3000", date: "2026-11-10", note: "Havale", method: "bank", bankAccountId: z }));
    await must("EFT", api.post(`/api/workspace/accounts/${t}/entries`, { kind: "out", amount: "1500", date: "2026-11-20", note: "EFT", method: "bank", bankAccountId: z }));
    await must("POS K'den önce, valör K'den sonra", api.post(`/api/workspace/accounts/${m}/entries`, { kind: "in", amount: "800", date: "2026-12-30", note: "POS", method: "card", posId: p, posInstallments: 1 }));
    // 2.5.2 KTA-X — BİLEREK DEĞİŞTİ (S-D4A11-2 = A): cari POS tahsilatı artık devri DURDURMAZ (yeni yıla iziyle taşınır). Testin DURDURUR koşulu (DERS 59 (1)) için bu sürümde
    // taşınamayan alt durum eklendi: fatura peşini POS ('pos-bekleyen-kismi' — neden 'fatura-pesini').
    // 2.5.2 KTA-POS — BİLEREK DEĞİŞTİ (S-KTAX-1 = A): fatura peşini de artık taşınır; DURDURUR koşulu için peşinin POS kaydı 'Onarım Bekliyor'a çekilir (veri tabanına doğrudan —
    // eski veri durumu; 'pos-bekleyen-kismi' — neden 'onarim').
    await must("fatura POS peşini (K'den önce, valör K'den sonra)", api.post("/api/workspace/invoices", { kind: "sale", accountId: m, issueDate: "2026-12-30", lines: line(600), payment: { cash: [{ amount: 600, method: "card", posId: p, lineKey: "p1", posInstallments: 1 }], cheques: [], endorse: [], rest: "open" }, force: true }));
    rawRun(ctx.server.app.db, "UPDATE pos_sales SET status = 'repair' WHERE kind = 'sale' AND date = '2026-12-30' AND gross_minor = 60000");
    const company = ctx.app.companies.list().find(item => item.code === "001");
    const job = { K, today: "2027-02-10", option: "borc-alacak", company: { id: company.id, code: company.code, name: company.name, label: `${company.code} · ${company.name}` }, isRoot: true, arsivler: [], hazirlayan: "Yönetici", hazirlanma: "2027-02-10T09:00:00.000Z" };
    const base = { dbPath: ctx.app.config.dbPath, time: "2027-02-10T09:00:00.000Z", job };
    metin = await runWorker(base);
    bayt = await runWorker({ ...base, bayt: true });
  });
  after(async () => ctx?.server.close());

  it("eski düzen metin gönderir (kip verilmezse davranış aynen)", () => {
    assert.equal(typeof metin.json, "string");
    assert.equal(metin.bytes, undefined);
  });
  it("'bayt' kipinde sonuç UTF-8 baytlarıyla, kopyasız (kendi ArrayBuffer'ı) gelir; metni eski düzenin json'u ile aynı (zamanlama hariç)", () => {
    assert.ok(bayt.bytes instanceof Uint8Array, "bayt kipi bytes göndermedi");
    assert.equal(bayt.json, undefined, "bayt kipinde metin de gönderildi (ana iş parçacığı yine çözer)");
    assert.equal(bayt.bytes.buffer.byteLength, bayt.bytes.byteLength, "bayt dizisi paylaşılan / büyük bir ArrayBuffer'ın parçası");
    const text = Buffer.from(bayt.bytes.buffer, bayt.bytes.byteOffset, bayt.bytes.byteLength).toString("utf8");
    assert.ok(/Işıklı Ağaç İşleri/.test(text), "Türkçe harfli ad sonuçta yok");
    assert.equal(withoutTimings(text), withoutTimings(metin.json));
  });
  it("rapor metni iki kipte aynı", () => {
    assert.equal(bayt.raporJson, metin.raporJson);
  });
  it("özet = sonucun başlatmanın okuduğu alanları (bayt bayt); DURDURUR ve banka satırı boş değil", () => {
    assert.ok(ozetModule, "hiz-ozet.mjs yok");
    const full = JSON.parse(metin.json);
    const ozet = JSON.parse(bayt.ozetJson);
    assert.ok(full.onDenetim.durdurur.length > 0, "veride DURDURUR maddesi yok (test ayırt edici değil)");
    assert.ok(full.plan.newYear.banka.length > 0, "veride banka satırı yok (test ayırt edici değil)");
    assert.equal(JSON.stringify(ozet.onDenetim.durdurur), JSON.stringify(full.onDenetim.durdurur));
    assert.equal(JSON.stringify(ozet.plan.newYear.banka), JSON.stringify(full.plan.newYear.banka));
    assert.equal(ozet.plan.meta.veriSurumu, full.plan.meta.veriSurumu);
    assert.ok(/^[0-9a-f]{24}$/.test(ozet.plan.meta.veriSurumu));
    assert.deepEqual(Object.keys(ozet).sort(), ["onDenetim", "plan"]);
    assert.deepEqual(ozetModule.previewOzeti(full), ozet);
  });
  it("özet işlevi eksik alanı yazmaz (boş / kısmi sonuç)", () => {
    assert.ok(ozetModule, "hiz-ozet.mjs yok");
    assert.deepEqual(ozetModule.previewOzeti(null), {});
    assert.deepEqual(ozetModule.previewOzeti({ plan: { meta: { veriSurumu: "a" } } }), { plan: { meta: { veriSurumu: "a" } } });
    assert.deepEqual(ozetModule.previewOzeti({ onDenetim: { durdurur: [] }, plan: { newYear: { banka: [] }, meta: {} } }), { onDenetim: { durdurur: [] }, plan: { newYear: { banka: [] } } });
  });
});
