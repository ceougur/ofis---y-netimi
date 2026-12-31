// Alış A (8) silinip geri geldi; sonra alış B (9) silinir → kart A'nın fiyatına (8) dönmeli. İkizde A hiç silinmez. Ayrıca A geri geldikten sonra Mutabakat ve ikinci silme.
import { ac, U, W } from "./ortak.mjs";
for (const sil of [false, true]) { const P = await ac(); const T = await P.cari("Ted", "supplier"), I = await P.urun("Vida"); const k = () => P.store.get("SELECT unit_price AS p FROM stock_items WHERE id = ?", I).p; await P.giris(I, 10, 5, "2026-09-01");
  const a = await P.fatura(T, "2026-10-01", [U(I, 10, 8)], {}, { kind: "purchase", number: "A" }); const iz = [k()]; if (sil) { await P.fsil(a.id); iz.push(k()); const r = await P.geri(a.id); iz.push(r.status, k()); }
  P.s.gun("2026-11-21"); const b = await P.fatura(T, "2026-10-02", [U(I, 10, 9)], {}, { kind: "purchase", number: "B" }); iz.push(k()); await P.fsil(b.id); iz.push(`B silinince ${k()}`); const f = await P.fatura(await P.cari("Ali"), "2026-10-05", [U(I, 1, 20)]); console.log(sil ? "silinip dönen:" : "ikiz:         ", iz.join(" → "), "· satış maliyeti", P.store.get("SELECT unit_cost AS c FROM invoice_lines WHERE invoice_id = ?", f.id).c); await P.kapat(); }
process.exit(0);
