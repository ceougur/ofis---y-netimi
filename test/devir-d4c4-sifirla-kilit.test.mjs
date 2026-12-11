// 2.5.2 D4c TUR 4 — İş 3 (F; BM-DKA1213-1 + D5 TUR 2 §15 'D4a TUR 14'E' 2. madde): Şirket Verisini Sıfırla'nın yanıtı kilidin önceki / sonraki hâlini ve devir tabanını döner
// (`kilit: { onceki, sonraki, devirTabani }`). Devirli dosyada kilit KALKMAZ, devir tabanına İNER — yanıtta 'unlocked' boş, denetim kaydında 'ledger.period.unlocked' YOK; kilit değiştiyse
// Dönem Kilidi'nin indirmede yazdığı 'ledger.period.locked' { previous, lockedUntil } olayı, değişmediyse olay YOK. Devirsiz dosyada var olan alanlar ve olay AYNEN (yalnız yeni alan).
// DERS 59 — hangi yanlış kod bu testi geçerdi? Her durumda 'unlocked' olayı yazan kod (taban): devirli iki satır kırmızı. Kilit değişmese de olay yazan kod: 'kilit = taban' satırı kırmızı.
// Sonraki kilidi '' bildiren kod: devirli satırlar kırmızı. Devirsizde 'unlocked'ı boşaltan kod: devirsiz satır kırmızı. Kilit günleri (03.01.2027 / 31.12.2026 / 30.06.2026) birbirinden
// ayrık; devir tabanı 31.12.2026 — önceki ile sonraki her satırda farklı okunabiliyor. Ayırt edemediği: yok.
import assert from "node:assert/strict";
import { after, describe, it } from "node:test";
import { boot, must } from "./banka-210-ortak.mjs";
import { devirliKur } from "./fixtures/devir-d4a-yeni-yil.mjs";
import { ADMIN_PASSWORD } from "./helpers.mjs";

const K = "2026-12-31";
const NOW = { time: "2027-01-05T10:00:00+03:00", fixed: true };
const sides = [];
after(async () => {
  for (const side of sides) await (side.server?.app?.close?.() || side.server?.close?.())?.catch?.(() => {});
});

async function fresh() {
  const side = await boot({ now: NOW });
  sides.push(side);
  const clock = side.server.clock;
  clock.set("2026-11-10T10:00:00+03:00");
  await side.api.post("/api/workspace/bank/setup/dismiss", {});
  await must("KT-1", side.api.post("/api/workspace/cases/KT-1/payments", { amount: "1000", date: "2026-11-10", method: "cash", note: "Kasım", caseTitle: "Kayıt Bir" }));
  clock.set(NOW.time);
  return side;
}
async function devirli() {
  const side = await devirliKur(await fresh(), { K, now: NOW });
  sides.push(side);
  return side;
}
const lockEvents = (store, after) =>
  store.all("SELECT type, payload_json AS p FROM audit_events WHERE entity_id = 'period' AND type IN ('ledger.period.locked', 'ledger.period.unlocked') AND rowid > ? ORDER BY rowid", after)
    .map(row => { const p = JSON.parse(row.p || "{}"); return [row.type, p.previous ?? null, p.lockedUntil ?? null]; });

describe("D4c TUR 4 — F: Şirket Verisini Sıfırla'nın kilit yanıtı ve denetim kaydı", () => {
  for (const mode of ["movements", "all"]) {
    it(`${mode}: devirli, kilit 03.01.2027 → yanıt önceki 03.01.2027 / sonraki 31.12.2026, olay 'locked' (indirildi), 'unlocked' yok`, async () => {
      const side = await devirli();
      const store = side.server.app.store;
      await must("kilit 03.01.2027", side.api.put("/api/admin/period-lock", { lockedUntil: "2027-01-03" }));
      assert.equal(store.setting("ledger.lockedUntil", ""), "2027-01-03");
      const from = 0; // sıfırlama audit_events tablosunu da boşaltır — kalan kilit olayları sıfırlamanın yazdıkları
      const reset = await must("sıfırla", side.api.post("/api/companies/sirket-001/reset", { mode, confirm: "001", password: ADMIN_PASSWORD }));
      assert.deepEqual(reset.kilit, { onceki: "2027-01-03", sonraki: K, devirTabani: K });
      assert.equal(reset.unlocked, "");
      assert.equal(store.setting("ledger.lockedUntil", ""), K, "veri tabanında kilit devir tabanında");
      assert.deepEqual(lockEvents(store, from), [["ledger.period.locked", "2027-01-03", K]]);
    });
    it(`${mode}: devirli, kilit = devir tabanı (31.12.2026) → yanıt önceki = sonraki, kilit olayı YOK`, async () => {
      const side = await devirli();
      const store = side.server.app.store;
      assert.equal(store.setting("ledger.lockedUntil", ""), K);
      const from = 0; // sıfırlama audit_events tablosunu da boşaltır — kalan kilit olayları sıfırlamanın yazdıkları
      const reset = await must("sıfırla", side.api.post("/api/companies/sirket-001/reset", { mode, confirm: "001", password: ADMIN_PASSWORD }));
      assert.deepEqual(reset.kilit, { onceki: K, sonraki: K, devirTabani: K });
      assert.equal(reset.unlocked, "");
      assert.equal(store.setting("ledger.lockedUntil", ""), K);
      assert.deepEqual(lockEvents(store, from), []);
    });
    it(`${mode}: devirsiz, kilit 30.06.2026 → bugünkü yanıt ('unlocked' 30.06.2026) + yeni alan, olay 'unlocked' AYNEN, kilit kalktı`, async () => {
      const side = await fresh();
      const store = side.server.app.store;
      await must("kilit 30.06.2026", side.api.put("/api/admin/period-lock", { lockedUntil: "2026-06-30" }));
      const from = 0; // sıfırlama audit_events tablosunu da boşaltır — kalan kilit olayları sıfırlamanın yazdıkları
      const reset = await must("sıfırla", side.api.post("/api/companies/sirket-001/reset", { mode, confirm: "001", password: ADMIN_PASSWORD }));
      assert.equal(reset.unlocked, "2026-06-30");
      assert.deepEqual(reset.kilit, { onceki: "2026-06-30", sonraki: "", devirTabani: "" });
      assert.equal(store.setting("ledger.lockedUntil", ""), "");
      assert.deepEqual(lockEvents(store, from), [["ledger.period.unlocked", "2026-06-30", ""]]);
    });
  }
});
