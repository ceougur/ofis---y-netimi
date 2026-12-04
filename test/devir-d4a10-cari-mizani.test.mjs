// 2.5.2 D4a TUR 10 — İş 3 (S-D4A2345-1 = A — BM-SORU-3 (4); BM-D4A9-4 (1)): devirden sonra Cari Mizanı'nda devir satırları cari başına NET olarak Devir sütununda, Dönem Borç / Alacak
// yalnız yeni yılın hareketleri; başlangıcı 01.01'den sonra seçilen dönemde Devir sütunu devir + aradaki hareketler (devirsiz dosyayla aynı). Başlangıç: D4a TUR 9'un öneri testi
// (docs/kanit/2026-12-04/d4a9-is1/devir-d4a9-cari-mizani-oneri.test.mjs.txt). Beklenen sayılar ELLE (ders 5): kg17 senaryosunun K bakiyeleri (A 2.500, B −200, T −900, S 1.000).
import assert from "node:assert/strict";
import { after, before, describe, it } from "node:test";
import { boot, must } from "./banka-210-ortak.mjs";
import { NOW, K } from "./fixtures/devir-d4b1-ortak.mjs";
import { devirliKur } from "./fixtures/devir-d4a-yeni-yil.mjs";
import { NAMES, cariMizani, hesapMizani, kg17Senaryo } from "./fixtures/devir-d4a9-ortak.mjs";

describe("D4a TUR 10 — İş 3: Cari Mizanı'nda devir cari başına NET Devir sütununda (S-D4A2345-1 = A)", () => {
  let devirsiz;
  let devirli;
  let ids;
  before(async () => {
    devirsiz = await boot({ now: NOW });
    ids = await kg17Senaryo(devirsiz);
    devirli = await devirliKur(devirsiz, { K, now: NOW });
  });
  after(async () => {
    await devirli?.server.close().catch(() => {});
    await devirsiz?.server.close().catch(() => {});
  });
  it("Cari Mizanı (01.01–31.12.2027): devir NET Devir sütununda, Dönem Borç / Alacak 0", async t => {
    const { rows, totals } = await cariMizani(devirli.api, "2027-01-01", "2027-12-31");
    t.diagnostic(`DEVIRLI ${JSON.stringify({ rows, totals })}`);
    assert.deepEqual(rows[NAMES.a], { opening: 2500, debit: 0, credit: 0, closing: 2500 });
    assert.deepEqual(rows[NAMES.b], { opening: -200, debit: 0, credit: 0, closing: -200 });
    assert.deepEqual(rows[NAMES.t], { opening: -900, debit: 0, credit: 0, closing: -900 });
    assert.deepEqual(rows[NAMES.s], { opening: 1000, debit: 0, credit: 0, closing: 1000 });
    assert.equal(totals.debit, 0);
    assert.equal(totals.credit, 0);
    // Toplam satırı = satırlar (rapor toplamı kuralı).
    assert.equal(Math.round(totals.opening * 100), Math.round(Object.values(rows).reduce((sum, row) => sum + row.opening, 0) * 100));
  });
  it("devirli = devirsiz: 01.01–31.12.2027 Bakiye sütunu ve Devir toplamı aynı (devirsiz dosyada 2026 hareketi Devir'de)", async () => {
    const devirliM = await cariMizani(devirli.api, "2027-01-01", "2027-12-31");
    const devirsizM = await cariMizani(devirsiz.api, "2027-01-01", "2027-12-31");
    for (const name of [NAMES.a, NAMES.b, NAMES.t, NAMES.s]) assert.deepEqual(devirliM.rows[name], devirsizM.rows[name], name);
  });
  it("Cari Mizanı ↔ Hesap Planı Mizanı aynı netlik (KG-17 A): 2027'de 120 / 320 dönem borç / alacak yalnız yeni yıl", async () => {
    const hp = await hesapMizani(devirli.api, "2027-01-01", "2027-12-31");
    const cm = await cariMizani(devirli.api, "2027-01-01", "2027-12-31");
    const net = Object.values(cm.rows).reduce((sum, row) => sum + row.closing, 0);
    const hpNet = ["120", "320", "336", "128"].reduce((sum, code) => sum + (hp.rows[code]?.balance || 0), 0);
    assert.equal(Math.round(net * 100), Math.round(hpNet * 100));
  });
  it("01.01'den sonra başlayan dönemde Devir sütunu = devir + aradaki hareketler; devirsiz dosyada aynı dönem aynı", async () => {
    for (const side of [devirli, devirsiz]) await must("A Ocak borç", side.api.post(`/api/workspace/accounts/${ids.a}/entries`, { kind: "debt", amount: "100", date: "2027-01-03", note: "Ocak borcu" }));
    const after4 = await cariMizani(devirli.api, "2027-01-04", "2027-12-31");
    assert.deepEqual(after4.rows[NAMES.a], { opening: 2600, debit: 0, credit: 0, closing: 2600 });
    const from1 = await cariMizani(devirli.api, "2027-01-01", "2027-12-31");
    assert.deepEqual(from1.rows[NAMES.a], { opening: 2500, debit: 100, credit: 0, closing: 2600 });
    const base4 = await cariMizani(devirsiz.api, "2027-01-04", "2027-12-31");
    assert.deepEqual(base4.rows[NAMES.a], after4.rows[NAMES.a]);
  });
  it("Cari Mizanı PDF ve Excel çıktısı aynı işlevden (200)", async () => {
    for (const ext of ["pdf", "xlsx"]) {
      const r = await devirli.api.get(`/api/workspace/overview/mizan.${ext}?from=2027-01-01&to=2027-12-31&idle=1`);
      assert.equal(r.status, 200, ext);
    }
  });
});
