// 2.5.2 D4a TUR 13 — O2'nin Mutabakat değerlendirmesinden çıkan kaynak denetimi (BM-D4A12-1 (3)(b); BM-SORU-13 'değerlendir'): devrin budadığı / yeni yıla yazdığı her tablo (plan sınıfı B —
// server/lib/devir/plan-reader.mjs DEVIR_TABLE_CLASSES) Şirket Verisini Sıfırla'nın silme listelerinde (server/app.mjs MOVEMENT_TABLES / CARD_TABLES) ya da kendi silme işlevi olan beş defter
// tablosunda olmalı. Neden test: devrin açılış tabloları (göç 60 payment_openings, göç 63 vat_invoice_openings) kendi alt defteridir — Ana Defter maddesi onlardan türer (karşı hesap 519,
// dengeli), Mutabakat'ın karşılaştıracağı ikinci kaynak yok; listeden düşen tablo Mutabakat'ı yeşil bırakır (O2'nin tabanda yeniden üretimi: iki tablo dolu, Mutabakat yeşil). Yeni bir B tablosu
// (ör. sonraki göç) eklenip sıfırlama listesine girmezse bu test kırmızı olur.
// DERS 59 — hangi yanlış kod bu testi geçerdi? Tabloyu listeye koyup silmeyen kod (listede ama DELETE yok) — o davranışı test/devir-d4a13-o2.test.mjs (veri tabanından okuyarak) yakalar.
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { describe, it } from "node:test";
import { fileURLToPath } from "node:url";
import { DEVIR_TABLE_CLASSES } from "../server/lib/devir/plan-reader.mjs";

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
// Sıfırlamada kendi işleviyle silinenler (server/app.mjs resetData: clearVouchers — lib/ledger-vouchers.mjs; clearSnapshots — lib/ledger-snapshots.mjs; ledger_snapshots 2.5.0 Ç3'te
// listeden çıkarıldı — listedeki adı yalnız yorumda geçer, yorum satırları sayılmaz).
const OWN_CLEAR = new Set(["ledger_vouchers", "ledger_voucher_lines", "ledger_snapshots", "ledger_snapshot_runs", "ledger_valuation_cards"]);

function listOf(source, name) {
  const match = new RegExp(`const ${name} = \\[([\\s\\S]*?)\\];`).exec(source);
  assert.ok(match, `server/app.mjs içinde ${name} bulunamadı`);
  // Yorum satırları atlanır (satır bölme CRLF'yi bilir — ders 27).
  const body = match[1].split(/\r?\n/).filter(line => !/^\s*\/\//.test(line)).join("\n");
  return [...body.matchAll(/"([a-z_0-9]+)"/g)].map(item => item[1]);
}

describe("D4a TUR 13 — Şirket Verisini Sıfırla devrin bütün B sınıfı tablolarını kapsar", () => {
  it("plan sınıfı B olan her tablo sıfırlama listesinde ya da kendi silme işlevinde", () => {
    const source = fs.readFileSync(path.join(ROOT, "server/app.mjs"), "utf8");
    const reset = new Set([...listOf(source, "MOVEMENT_TABLES"), ...listOf(source, "CARD_TABLES")]);
    const missing = Object.entries(DEVIR_TABLE_CLASSES).filter(([table, spec]) => spec.sinif === "B" && !reset.has(table) && !OWN_CLEAR.has(table)).map(([table]) => table);
    assert.deepEqual(missing, [], `sıfırlamada silinmeyen B tabloları: ${missing.join(", ")}`);
    // Dişin ön koşulu: devrin iki açılış tablosu B sınıfında (bu testin varlık nedeni).
    assert.equal(DEVIR_TABLE_CLASSES.payment_openings?.sinif, "B");
    assert.equal(DEVIR_TABLE_CLASSES.vat_invoice_openings?.sinif, "B");
  });
});
