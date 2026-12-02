// 2.5.1 KİLİT PAKETİ — S-KD3-1 = a (27.11.2026 22:43 UTC — kullanıcının 20:26 yetkisiyle öneri uygulandı; iş listesi C, AYNEN: "tahsilat kilitli ya da devredilmiş dönemdeyken kilitten SONRA
// yapılan kısmi POS iadesi kilitli dönemi DEĞİŞTİRMEZ — iade ayrı kalem olur (örnek: F1 500 vade 15.12, 28.12 POS tahsilatı 500, 31.12 kilit, 02.01 iade 10 → 02.01'de gecikmiş 0,
// 03.01'de 10)"). Beklenen sayılar ELLE, kararın örneğinden; kısmi tahsilat (300) ve faturaya bağlı POS tahsilatı aynı kuralla: fatura kendi kalanıyla, iade ayrı kalem (vade 02.01).
// SABİTLEME testi: ölçüm (rapor §1 (f)) programın bu davranışı kilit paketinden ÖNCE de verdiğini gösterdi (eski kodda da yeşil — kod değişmedi; dişi kilit paketinin mutantlarında
// değil, bu sınıfın kendisinde: kilitli dönemi açan her değişiklik 02.01 gecikmişini 0'dan 10'a çıkarır). Kilitsiz dönem S-SUR-1 = B'nin alanı — bu dosya onu SABİTLEMEZ (rapor).
import assert from "node:assert/strict";
import { describe, it } from "node:test";
import * as P from "./banka-220-pos-ortak.mjs";
import { buildObligations } from "../server/lib/obligation-queue.mjs";
import { createObligationInput } from "../server/lib/obligation-input.mjs";
import { buildPos } from "./fixtures/kilit-siniflar.mjs";

const CASES = [
  // [ad, tahsilat, bağlı, { gün: [gecikmiş kuruş, açık kalemler] }]
  ["tam POS tahsilatı (bağsız) — kararın örneği", "500", false, { "2027-01-02": [0, [["payment", "2027-01-02", 1000]]], "2027-01-03": [1000, [["payment", "2027-01-02", 1000]]] }],
  ["tam POS tahsilatı faturaya bağlı", "500", true, { "2027-01-02": [0, [["payment", "2027-01-02", 1000]]], "2027-01-03": [1000, [["payment", "2027-01-02", 1000]]] }],
  ["kısmi POS tahsilatı (300; fatura 200 açık)", "300", false, { "2027-01-02": [20000, [["F1", "2026-12-15", 20000], ["payment", "2027-01-02", 1000]]], "2027-01-03": [21000, [["F1", "2026-12-15", 20000], ["payment", "2027-01-02", 1000]]] }],
];

describe("S-KD3-1 = a — kilitten sonra kısmi POS iadesi kilitli dönemi değiştirmez, ayrı kalem olur", () => {
  for (const [name, tahsilat, bagli, days] of CASES) {
    it(name, { timeout: 120_000 }, async () => {
      const ctx = await P.bootBank({ now: { time: "2026-12-01T10:00:00+03:00", fixed: true } });
      try {
        const { party, invoice } = await buildPos({ P, api: ctx.api, clock: iso => ctx.server.clock.set(iso), lock: true, tahsilat, bagli });
        assert.equal(ctx.store.get("SELECT value FROM settings WHERE key = 'ledger.lockedUntil'").value, "2026-12-31", "kilit 31.12.2026");
        const refund = ctx.store.get("SELECT kind, amount, date, method FROM account_entries WHERE account_id = ? AND kind = 'out'", party);
        assert.deepEqual([refund.kind, refund.amount, refund.date, refund.method], ["out", 10, "2027-01-02", "card"], "POS iadesi cari hareketi (veri tabanı)");
        for (const [day, [overdue, items]] of Object.entries(days)) {
          const r = buildObligations(createObligationInput({ store: ctx.store }).accountInput(party, day));
          const open = r.items.filter(item => item.remaining > 0.005).map(item => [item.invoiceId === invoice ? "F1" : item.kind, item.vade, Math.round(item.remaining * 100)]);
          assert.deepEqual(open, items, `${day} açık kalemler`);
          assert.equal(Math.round(r.overdue(day).amount * 100), overdue, `${day} gecikmiş`);
        }
        ctx.server.clock.set("2027-01-03T10:00:00+03:00");
        const detail = await P.must("cari kartı", ctx.api.get(`/api/workspace/accounts/${party}`));
        assert.equal(Math.round(detail.totals.overdueDebt * 100), days["2027-01-03"][0], "cari kartının Gecikmiş Borç'u (03.01)");
      } finally {
        await ctx.server.close();
      }
    });
  }
});
