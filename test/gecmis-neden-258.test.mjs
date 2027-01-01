// 2.5.8 S-258-57 (9): Değişiklik Geçmişi'nde silinen kaydın yanında programın iç kodu ("Neden: lawsuit") değil Türkçe adı yazar. Kullanıcının yazdığı neden olduğu gibi kalır.
// DERS 59: kod haritası eksik kalsaydı kod aynen görünürdü (hiçbir satırda küçük Latin harfli iç kod yok); kullanıcı metnini de çeviren kod "return" yazan kullanıcının sözünü değiştirirdi.
import assert from "node:assert/strict";
import { test } from "node:test";
import { DOUBTFUL_REASONS } from "../server/lib/doubtful-gl.mjs";
import { boot } from "./banka-210-ortak.mjs";
import { at } from "./fixtures/devir-d4b2-ortak.mjs";
import { islemler, saat } from "./fixtures/para-254-ortak.mjs";

test("silinen kaydın nedeni Türkçe yazar", { timeout: 60_000 }, async t => {
  const s = saat("2026-11-05");
  const side = await boot({ now: s.now });
  t.after(() => side.server.close());
  const company = (await side.api.post("/api/companies", { name: "Deneme" })).data.company.id;
  const { api, w, ok, cari, fatura } = islemler(side.api, company);
  const C = await cari("Ayşe Demir");
  await ok("borç", api.post(w(`accounts/${C}/entries`), { kind: "debt", amount: "5000", date: "2026-11-01", note: "Borç" }));
  const beklenen = [];
  for (const [kod, ad] of Object.entries(DOUBTFUL_REASONS)) {
    if (kod === "cheque" || kod === "note") continue; // evraka bağlı nedenler aynı haritadan
    const kayit = await ok("şüpheli", api.post(w(`accounts/${C}/doubtful`), { amount: "100", date: "2026-11-05", reason: kod }));
    await ok("şüpheli sil", api.del(w(`accounts/${C}/doubtful/${kayit.record?.id || kayit.id}`)));
    beklenen.push(`Neden: ${ad}`);
  }
  const urun = (await ok("ürün", api.post(w("stock"), { name: "Defter", unit: "Adet", unitPrice: "10", openingQty: "100", openingCash: false, openingDate: "2026-11-01" }))).id;
  for (const [kind, reason] of [["in", "return"], ["out", "preturn"]]) {
    const hareket = await ok(reason, api.post(w(`stock/${urun}/moves`), { kind, reason, qty: "1", unitPrice: "10", pay: "account", accountId: C, date: "2026-11-05" }));
    await ok(`${reason} sil`, api.del(w(`stock/${urun}/moves/${hareket.moveId}?cashForce=1&force=1`)));
  }
  const f = await fatura(C, "2026-11-05", 1, { rest: "installments", installments: { count: 2, firstDue: "2026-12-05", everyMonths: 1 } }, { fiyat: 100 });
  await ok("fatura iptal", api.post(w(`invoices/${f.id}/cancel`), { reason: "return", force: true, cashForce: true, stockForce: true }));
  const sayfa = await ok("geçmiş", api.get(at(`/api/admin/audit?page=1&size=100`, company)));
  assert.deepEqual(sayfa.rows.filter(row => row.deletion || row.type === "invoice.cancelled").map(row => `${row.type}: ${row.detail.split(" · ").filter(part => /Neden|İade|return/.test(part)).join(" · ")}`).reverse(), [
    ...beklenen.map(neden => `doubtful.deleted: ${neden}`),
    "stock.move.deleted: Satıştan İade",
    "stock.move.deleted: Alıştan İade",
    "plan.deleted: Neden: Fatura iptal edildi",
    "invoice.cancelled: Neden: return",
  ]);
});
