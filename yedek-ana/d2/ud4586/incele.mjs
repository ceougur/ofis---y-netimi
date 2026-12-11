// UD #4586 yeniden üretiminin saklanan veri tabanını okur (yalnız okuma): kilit ayarı + izi, asıl fatura, bağlı iadeler (işaret, kesimler), kart.
import { DatabaseSync } from "node:sqlite";
const [file, number] = process.argv.slice(2);
const db = new DatabaseSync(file, { readOnly: true });
const one = (sql, ...a) => db.prepare(sql).get(...a);
const all = (sql, ...a) => db.prepare(sql).all(...a);
const cut = (s, n = 600) => String(s ?? "").slice(0, n);
console.log("KİLİT AYARI", one("SELECT value FROM settings WHERE key = 'ledger.lockedUntil'")?.value ?? "(yok)");
for (const r of all("SELECT created_at, type, payload_json FROM audit_events WHERE type IN ('ledger.period.locked','ledger.period.unlocked') ORDER BY created_at")) console.log("KİLİT İZİ", r.created_at, r.type, cut(r.payload_json, 200));
const inv = one("SELECT id, kind, number, issue_date, plan_id, status, payment_json, created_at FROM invoices WHERE number = ?", number);
if (!inv) { console.log("FATURA YOK", number); process.exit(2); }
console.log("FATURA", inv.id, inv.kind, inv.number, inv.issue_date, inv.status, "kart", inv.plan_id, "yazım", inv.created_at);
console.log("  ödeme", cut(inv.payment_json, 900));
for (const r of all("SELECT id, number, issue_date, status, payment_json, created_at, updated_at FROM invoices WHERE kind = 'sale_return' AND original_id = ? ORDER BY created_at", inv.id)) {
  console.log("İADE", r.id, r.number, r.issue_date, r.status, "yazım", r.created_at, "güncelleme", r.updated_at);
  console.log("  ödeme", cut(r.payment_json, 1500));
  for (const e of all("SELECT id, kind, amount, date, note FROM account_entries WHERE source = 'invoice' AND source_id = ?", r.id)) console.log("  cari satırı", JSON.stringify(e));
}
if (inv.plan_id) {
  console.log("KART", JSON.stringify(one("SELECT id, total, status, note, created_at, updated_at, deleted_at FROM plans WHERE id = ?", inv.plan_id)));
  for (const it of all("SELECT seq, due_date, amount, note, updated_at FROM plan_items WHERE plan_id = ? ORDER BY seq", inv.plan_id)) console.log("  taksit", JSON.stringify(it));
  for (const e of all("SELECT * FROM plan_entries WHERE plan_id = ? ORDER BY date", inv.plan_id)) console.log("  kart hareketi", cut(JSON.stringify(e), 300));
}
for (const a of all("SELECT created_at, type, entity_id, payload_json FROM audit_events WHERE entity_id IN (?, ?) ORDER BY created_at", inv.id, inv.plan_id || "-")) console.log("İZ", a.created_at, a.type, a.entity_id.slice(0, 18), cut(a.payload_json, 400));
