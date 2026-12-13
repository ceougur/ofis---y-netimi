// 2.5.3 P2b — madde 4 (Kapatılacak Fatura bağının kilidi, KB2-6 = B, S-K32-TEYIT = A). Kararlar docs/devir/2.5.3-IS-LISTESI.md D BM-253-SORU-1 / -8. Beklenen sayılar kâhin
// girdisinden (p2b-girdi.md §7 s160 — kâhin kodu görmeden yazdı); programdan TÜRETİLMEDİ.
// DOSYA ADI '.p1b-bekliyor.mjs' (npm test deseni '*.test.mjs' DIŞINDA): düzeltme P1'in dosyasında (lib/obligation-queue.mjs) — P1b birleşince '.test.mjs' adına çevrilir ve CI listesine
// girer; o zamana kadar tam npm test'i kırmızıya düşürmesin diye (BAŞ MİMAR KARARI GEREKİYOR — p2b-rapor.md). Elle koşu: node --test test/kf-guncel-kilit-253.p1b-bekliyor.mjs
// MADDE 4: Kapatılacak Fatura bağı GÜNCEL kilitle ölçülür (s160: kilit 31.03 → 31.12 → 30.06'ya geri; bağın günü 15.05 güncel kilidin İÇİNDE) — beklenen TF2 açığı 408,00, gecikmiş
//   408,00; kilit geri alınmadan (yalnız 31.03 + 31.12) 280,00. Düzeltme lib/obligation-queue.mjs bondLockOf'ta (P1'in dosyası — P2b'de KODLANMADI, 'P1b'YE'); bu dosyanın 408 testi
//   P1b birleşene kadar KIRMIZI (görev metni: 'todo DEĞİL'). DERS 59: 'yazılış kilidi' (bağın tarihinden önceki son kilit günü — bugünkü kod) 280 verir → kırmızı; 'güncel kilidi
//   her durumda' okuyan kod geri almasız ikinci testte de 408 verirse → kırmızı (280 beklenir).
import "./fixtures/surec-saati-sabah.mjs";
import assert from "node:assert/strict";
import { after, describe, it } from "node:test";
import { boot, must } from "./banka-210-ortak.mjs";
import { buildObligations } from "../server/lib/obligation-queue.mjs";
import { createObligationInput } from "../server/lib/obligation-input.mjs";

const ENV = { HUKUK_LICENSE_URL: "http://127.0.0.1:9" };
const sides = [];
after(async () => {
  for (const side of sides.reverse()) await side.server.close?.().catch?.(() => {});
});
const pay = { cash: [], cheques: [], endorse: [], rest: "open" };

/** s160 verisi (kâhin girdisi §7 §3): sahte saat olay sırasıyla ilerler; geri: true → 31.12 kilidinden sonra kilit 30.06'ya geri alınır. Dönüş: 15.01.2027'de TF2 açığı ve C1 gecikmiş (kuruş). */
async function s160({ geri }) {
  const side = await boot({ now: { time: "2026-03-01T10:00:00+03:00", fixed: true }, env: ENV });
  sides.push(side);
  const { api, store } = side;
  const at = iso => side.server.clock.set(iso);
  const c1 = await must("C1", api.post("/api/workspace/accounts", { name: "Kilit Bağ Müşterisi C1", type: "customer" }));
  const L = (name, price) => ({ name, qty: 1, unitPrice: price, discountRate: 0, vatRate: 0 });
  const tf = await must("TF", api.post("/api/workspace/invoices", { kind: "sale", accountId: c1.id, issueDate: "2026-03-01", lines: [L("Hizmet A", 175.2), L("Hizmet B", 175.2)], payment: pay, force: true }));
  at("2026-03-05T10:00:00+03:00");
  await must("TB Borç Yaz", api.post(`/api/workspace/accounts/${c1.id}/entries`, { kind: "debt", amount: "1245.40", date: "2026-03-05", dueDate: "2027-02-19", note: "Borç Yaz TB" }));
  at("2026-03-10T10:00:00+03:00");
  await must("TI iade", api.post("/api/workspace/invoices", { kind: "sale_return", originalId: tf.id, issueDate: "2026-03-10", lines: [{ originLineId: tf.lines[0].id, qty: 1 }], payment: {} }));
  at("2026-03-15T10:00:00+03:00");
  await must("bağsız havale", api.post(`/api/workspace/accounts/${c1.id}/entries`, { kind: "in", amount: "175.20", date: "2026-03-15", note: "Havale" }));
  at("2026-03-22T10:00:00+03:00");
  const tf2 = await must("TF2", api.post("/api/workspace/invoices", { kind: "sale", accountId: c1.id, issueDate: "2026-03-22", lines: [L("Hizmet", 408)], payment: pay, force: true }));
  at("2026-04-01T10:00:00+03:00");
  await must("kilit 31.03", api.put("/api/admin/period-lock", { lockedUntil: "2026-03-31" }));
  at("2026-05-15T10:00:00+03:00");
  await must("bağlı havale", api.post(`/api/workspace/accounts/${c1.id}/entries`, { kind: "in", amount: "128", date: "2026-05-15", note: "Havale TF", invoiceId: tf.id }));
  at("2027-01-02T10:00:00+03:00");
  await must("kilit 31.12", api.put("/api/admin/period-lock", { lockedUntil: "2026-12-31" }));
  if (geri) {
    at("2027-01-03T10:00:00+03:00");
    await must("kilit 30.06'ya geri", api.put("/api/admin/period-lock", { lockedUntil: "2026-06-30", force: true }));
  }
  at("2027-01-15T10:00:00+03:00");
  assert.equal(store.get("SELECT value FROM settings WHERE key = 'ledger.lockedUntil'")?.value, geri ? "2026-06-30" : "2026-12-31", "ön koşul: güncel kilit");
  assert.equal(store.get("SELECT invoice_id AS inv FROM account_entries WHERE date = '2026-05-15'")?.inv, tf.id, "ön koşul: 128,00 Kapatılacak Fatura = TF");
  const r = buildObligations(createObligationInput({ store }).accountInput(c1.id, "2027-01-15"));
  return { tf2: Math.round((r.invoices.get(tf2.id)?.open || 0) * 100), gecikmis: Math.round(r.overdue("2027-01-15").amount * 100) };
}

describe("P2b madde 4 — Kapatılacak Fatura bağı GÜNCEL kilitle (KB2-6 = B, S-K32-TEYIT = A; s160)", () => {
  it("kilit 31.03 → 31.12 → 30.06'ya GERİ (bağın günü 15.05 güncel kilidin içinde): Açık Faturalar TF2 408,00; Gecikmiş C1 408,00 — P1b'YE (lib/obligation-queue.mjs bondLockOf); P1b'ye kadar KIRMIZI", async () => {
    assert.deepEqual(await s160({ geri: true }), { tf2: 40800, gecikmis: 40800 });
  });
  it("kilit geri alınmadan (yalnız 31.03 + 31.12): TF2 280,00; Gecikmiş 280,00 (bağ 31.03 kilidiyle — bugünkü gibi)", async () => {
    assert.deepEqual(await s160({ geri: false }), { tf2: 28000, gecikmis: 28000 });
  });
});
