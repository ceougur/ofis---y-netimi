// 2.5.2 D4c TUR 4 — İş 5 (K1 kök; mutant m5 'süzgeç yalnız Kasa'da' YAŞADI → eksik test, bu dosya): Kasa / Banka özetinin (bank/money-lines.mjs summary) BÜTÜN 'Bugün' alanları —
// toplam (today), nakit (cashOnly.today), nakit dışı (noncash.today) — devir açılışını saymaz; 'Bu Ay' da saymaz (D4c TUR 3'ten); bakiye açılışı sayar.
// Veri: 001'de Aralık 2026 kasa girişi 50.000,00 → devir K = 31.12.2026 → açılış satırı 01.01.2027. Özet 01.01.2027 günüyle okunur (o gün gerçek hareket YOK).
// Beklenen ELLE: Bugün 0 / 0 (üç alan), Bu Ay 0, bakiye 50.000,00.
// DERS 59 — hangi yanlış kod bu testi geçerdi? Süzgeci yalnız nakit 'Bugün'de tutan kod (m5): toplam 'Bugün' 50.000 → kırmızı. Süzgeçsiz taban: üç alan da 50.000 → kırmızı. Açılışı bakiyeden
// de düşen kod: bakiye satırı kırmızı. Ayırt edemediği: nakit dışı 'Bugün' (banka açılışı) — bu veride banka yolu yok; noncash.today yalnız Banka modülü yokken okunur (Genel Bakış bankBlock).
import assert from "node:assert/strict";
import { after, describe, it } from "node:test";
import { boot, must } from "./banka-210-ortak.mjs";
import { K, NOW } from "./fixtures/devir-d4b1-ortak.mjs";
import { devirliKur } from "./fixtures/devir-d4a-yeni-yil.mjs";

const sides = [];
after(async () => {
  for (const side of sides) await side.server.close().catch(() => {});
});

describe("D4c TUR 4 — İş 5: Kasa / Banka özetinin bütün 'Bugün' alanları devir açılışını saymaz", () => {
  it("devirli 01.01.2027: today / cashOnly.today / noncash.today = 0; bakiye 50.000", { timeout: 600_000 }, async () => {
    const side = await boot({ now: NOW });
    sides.push(side);
    await must("Aralık kasa girişi", side.api.post("/api/workspace/cash", { kind: "in", amount: "50000", date: "2026-12-10", description: "Aralık girişi" }));
    const devirli = await devirliKur(side, { K, now: NOW });
    sides.push(devirli);
    const ozet = devirli.server.app.context.cash.summary("2027-01-01");
    console.log(`K1-OZET ${JSON.stringify({ tz: process.env.TZ || "", today: ozet.today, cash: ozet.cashOnly?.today, noncash: ozet.noncash?.today, month: ozet.month, balance: ozet.balance })}`);
    assert.equal(ozet.balance, 50000, "açılış bakiyeye girer");
    assert.deepEqual(ozet.today, { in: 0, out: 0 }, "toplam 'Bugün' devir açılışını saymaz");
    assert.deepEqual(ozet.cashOnly.today, { in: 0, out: 0 }, "nakit 'Bugün' devir açılışını saymaz");
    assert.deepEqual(ozet.noncash.today, { in: 0, out: 0 }, "nakit dışı 'Bugün' devir açılışını saymaz");
    assert.deepEqual(ozet.month, { in: 0, out: 0 }, "'Bu Ay' devir açılışını saymaz");
  });
});
