// Aralık'ta yanlış fiyatla yazılıp Ocak'ta İPTAL EDİLMEDEN Düzenle ile düzeltilen alış: yıl sonu devrinde faturasız ürünün değeri (S-255-18'in komşusu).
import { ac } from "./kabul-ortak.mjs";
const W = "/api/workspace";
for (const [ad, yanlis, dogru, gun] of [["doğru fiyatla yazılmış", 100, 0, ""], ["yanlış, Ocak'ta düzeltilmiş", 1000, 100, "2027-01-05"], ["yanlış, Aralık'ta düzeltilmiş", 1000, 100, "2026-12-29"]]) {
  let x = await ac("2026-06-03");
  try {
    const u = await x.urun("HALI", 100);
    await x.ok("faturasız giriş", x.api.post(`${W}/stock/${u}/moves`, { kind: "in", qty: "20", unitPrice: "100", pay: "none", date: "2026-06-03", note: "faturasız giriş" }));
    x.git("2026-12-28");
    const T = await x.cari("Tedarikçi", "supplier");
    const a = await x.fatura("purchase", T, "2026-12-28", [{ itemId: u, name: "HALI", unit: "Adet", qty: 1, unitPrice: yanlis, discountRate: 0, vatRate: 20 }]);
    if (dogru) {
      x.git(gun);
      const v = await x.faturaOku(a.id);
      const r = await x.api.post(`${W}/invoices/${a.id}/edit`, { kind: v.kind, scenario: v.scenario, accountId: v.accountId, issueDate: v.issueDate, issueTime: v.issueTime, profile: v.profile, currency: v.currency, number: v.number, note: "", pricesIncludeVat: v.pricesIncludeVat, dueDate: v.dueDate, lines: v.lines.map(l => ({ itemId: l.itemId, name: l.name, unit: l.unit, qty: l.qty, unitPrice: dogru, discountRate: 0, vatRate: l.vatRate })), payment: { rest: "open", dueDate: v.dueDate }, force: true, cashForce: true, stockForce: true });
      console.log(ad, "| düzenle", r.status, r.status === 200 ? "" : r.error, "| kart fiyatı", x.store.get("SELECT unit_price AS p FROM stock_items WHERE id = ?", u).p, "| geçmiş", JSON.stringify(x.store.all("SELECT old_price AS o, new_price AS n, substr(changed_at,1,10) AS t FROM stock_price_history WHERE item_id = ? ORDER BY id", u)));
    }
    x.git("2027-01-06");
    await x.mahsup("2026-12");
    const y = await x.devret("2027-01-06");
    x = y;
    console.log(ad, "| yeni yıl açılışı", JSON.stringify(y.store.all("SELECT qty, unit_price AS f, amount FROM stock_moves WHERE is_opening = 1")), "| 153", JSON.stringify(await y.mizan("", ["153"])));
  } catch (e) { console.log(ad, "HATA", String(e.message).slice(0, 400)); }
  finally { await x.kapat(); }
}
