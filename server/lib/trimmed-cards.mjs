// S-258-30 = A (ET-15) — Kontrol Edilecek Taksit Kartları: 2.5.6 ve öncesi bazı Mevcut Borç kartlarını fazla küçültüyordu; borç doğru, ama vadesi gelmemiş para gecikmiş görünüyordu. 2.5.7 yalnız yeni
// küçültmeleri doğru yapar. Burası yalnız OKUR: hiçbir tutar, vade ya da kart değişmez; taksit gününü kullanıcı düzeltir.
import { DELETION_TYPES } from "./audit-catalog.mjs";
import { roundMoney } from "./money.mjs";

// Kartı kullanıcının düzenlediği işlemler: küçülmeden sonra biri varsa kart listeden düşer.
const EDITS = ["plan.updated", "plan.distributed"];
const ITEM_EDITS = ["plan.item.created", "plan.item.updated", "plan.item.deleted"];

/** 2.5.7 veya sonrasının ilk izi: silme izleri 2.5.7'den beri isteğin bilgisayarını (ip) taşır. Yoksa boş (dosya 2.5.7'de hiç silme görmemiş). */
const firstNewTrace = store =>
  store.get("SELECT created_at AS at FROM audit_events WHERE type IN (SELECT value FROM json_each(?)) AND COALESCE(json_extract(payload_json, '$.ip'), '') <> '' ORDER BY rowid LIMIT 1", JSON.stringify(DELETION_TYPES))?.at || "";

/** Dönüş: Map(kart → { from, to, at, reason }) — küçülmeden önceki tutar, küçülünce tutar, son küçülmenin anı ve nedeni. */
export function trimmedCards(store) {
  const cuts = new Map();
  const edited = new Map();
  const note = (id, at) => at > (edited.get(id) || "") && edited.set(id, at);
  for (const row of store.all(`SELECT a.entity_id AS id, a.type, a.created_at AS at, a.payload_json AS json FROM plans p CROSS JOIN audit_events a ON a.entity_id = p.id
      WHERE p.deleted_at IS NULL AND p.status = 'active' AND a.type IN ('plan.trimmed', 'plan.updated', 'plan.distributed') ORDER BY a.rowid`)) {
    if (EDITS.includes(row.type)) note(row.id, row.at);
    else cuts.set(row.id, [...(cuts.get(row.id) || []), { at: row.at, ...JSON.parse(row.json) }]);
  }
  if (!cuts.size) return new Map();
  const limit = firstNewTrace(store);
  const out = new Map();
  for (const [id, rows] of cuts) {
    const old = rows.filter(row => !limit || row.at < limit);
    if (old.length) out.set(id, { from: roundMoney(Number(old[0].from) || 0), to: roundMoney(Number(old.at(-1).to) || 0), at: old.at(-1).at, reason: String(old.at(-1).reason || "") });
  }
  if (!out.size) return out;
  const since = [...out.values()].reduce((min, row) => (row.at < min ? row.at : min), "9999");
  for (const row of store.all("SELECT created_at AS at, json_extract(payload_json, '$.planId') AS id FROM audit_events WHERE created_at > ? AND type IN (SELECT value FROM json_each(?))", since, JSON.stringify(ITEM_EDITS))) note(row.id, row.at);
  for (const [id, row] of out) if ((edited.get(id) || "") > row.at) out.delete(id);
  return out;
}
