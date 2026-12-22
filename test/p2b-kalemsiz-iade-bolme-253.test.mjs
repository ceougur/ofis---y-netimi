// 2.5.3 P2b — madde 3 (kalemsiz iade bölmesi, KB2-4 = A). Karar docs/devir/2.5.3-IS-LISTESI.md D BM-253-SORU-1. Beklenen sayılar kararın örneklerinden (p2b-girdi.md §6 / §7 s207 —
// KB-2b raporu 'SÜRÜCÜ İÇİN'); programdan TÜRETİLMEDİ.
// MADDE 3: programda KDV DAHİL tutarın matrah + KDV'ye bölündüğü yol 'Fiyatlar KDV Dahil' belgesidir (iade belgesi asıl faturanın ayarını alır; lib/invoice-math.mjs computeLine): matrah
//   önce yuvarlanır, KDV = toplam − matrah. Kod DEĞİŞMEDİ — yol kararla zaten aynı; bu test onu tutar. DERS 59: 'KDV önce yuvarlanır' kodu 999,99 / %20'de 833,32 + 166,67 verir → kırmızı;
//   100,01 / %10 ve 1,00 / %1 iki ayrı oran / büyüklükte aynı ayrımı yapar (kuruş yarımı: 833,325 yukarı).
import "./fixtures/surec-saati-sabah.mjs";
import assert from "node:assert/strict";
import { after, describe, it } from "node:test";
import { boot, must } from "./banka-210-ortak.mjs";
import { computeLine } from "../server/lib/invoice-math.mjs";

const ENV = { HUKUK_LICENSE_URL: "http://127.0.0.1:9" };
const sides = [];
after(async () => {
  for (const side of sides.reverse()) await side.server.close?.().catch?.(() => {});
});
const pay = { cash: [], cheques: [], endorse: [], rest: "open" };

describe("P2b madde 3 — kalemsiz iadede KDV dahil tutarın bölünmesi (KB2-4 = A: matrah önce yuvarlanır, KDV = toplam − matrah)", () => {
  it("saf hesap: 999,99 / %20 → 833,33 + 166,66; 100,01 / %10 → 90,92 + 9,09; 1,00 / %1 → 0,99 + 0,01", () => {
    for (const [price, rate, net, vat] of [[999.99, 20, 83333, 16666], [100.01, 10, 9092, 909], [1, 1, 99, 1]]) {
      const line = computeLine({ qty: 1, unitPrice: price, vatRate: rate }, { pricesIncludeVat: true });
      assert.deepEqual([line.net, line.vat, line.gross], [net, vat, Math.round(price * 100)], `${price} / %${rate}`);
    }
  });
  it("programın yolu: 'Fiyatlar KDV Dahil' satış faturası (üç kalem) ve tamamının Satıştan İade belgesi — iade kalemleri ve belge toplamları aynı bölmeyle (veri tabanından)", async () => {
    const side = await boot({ now: { time: "2026-12-10T10:00:00+03:00", fixed: true }, env: ENV });
    sides.push(side);
    const api = side.api;
    const c = await must("müşteri", api.post("/api/workspace/accounts", { name: "İade Müşterisi", type: "customer" }));
    const lines = [[999.99, 20], [100.01, 10], [1, 1]].map(([unitPrice, vatRate], index) => ({ name: `Kalem ${index + 1}`, qty: 1, unitPrice, discountRate: 0, vatRate }));
    const sale = await must("satış", api.post("/api/workspace/invoices", { kind: "sale", accountId: c.id, issueDate: "2026-12-01", pricesIncludeVat: true, lines, payment: pay, force: true }));
    const saleLines = side.store.all("SELECT id, net, vat FROM invoice_lines WHERE invoice_id = ? ORDER BY rowid", sale.id);
    const back = await must("iade", api.post("/api/workspace/invoices", { kind: "sale_return", accountId: c.id, originalId: sale.id, issueDate: "2026-12-05", lines: saleLines.map(line => ({ originLineId: line.id, qty: 1 })), payment: pay, force: true }));
    const head = side.store.get("SELECT prices_include_vat AS inc, net_total AS net, vat_total AS vat, payable_total AS payable FROM invoices WHERE id = ?", back.id);
    const rows = side.store.all("SELECT net, vat FROM invoice_lines WHERE invoice_id = ? ORDER BY rowid", back.id).map(row => [Math.round(row.net * 100), Math.round(row.vat * 100)]);
    assert.deepEqual(rows, [[83333, 16666], [9092, 909], [99, 1]], "iade kalemleri: matrah önce");
    assert.deepEqual([head.inc, Math.round(head.net * 100), Math.round(head.vat * 100), Math.round(head.payable * 100)], [1, 92524, 17576, 110100], "iade belgesi: KDV dahil 1.101,00 = 925,24 + 175,76");
  });
});

