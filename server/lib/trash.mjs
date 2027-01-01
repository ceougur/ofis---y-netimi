// Silinenler (v2.0.2): tamamen silinen verinin (tahsilat, kasa hareketi, serbest sayfa satırı ve kolonu) içeriği silinirken
// burada saklanır; yönetim panelindeki "Silinenler" listesinden geri yüklenir. Tablo satırı, belge ve serbest sayfa
// zaten yumuşak silinir (verisi durur); onlar kendi tablolarından listelenir (server/routes/trash.mjs).
import { randomUUID } from "node:crypto";
import { batchOf } from "./audit.mjs";
import { systemClock } from "./clock.mjs";
import { hiddenKeyOf, saveHidden } from "./cash-opening.mjs";

// Birleşik tur 8 (DK-B7 ORTA-1): tek satırlık para öğesinin Silinenler özeti (kimlik → tarih|kuruş) — geri yükleme yalnız silinirkenki hâliyle dönen satırı açıklar
// (lib/cash-opening.mjs restoringCash). Satırın tablosu Kasa uyarısının kimliğiyle aynı (cash-opening TABLE_OF_SOURCE).
const ROW_TABLES = { payment: "payments", cash: "cash_entries", "plan-entry": "plan_entries", "account-entry": "account_entries" };
// 2.5.8 (S-258-34 = A): silinen personel kartı bu kadar gün durur (belgelerle aynı süre, lib/documents.mjs), sonra gerçekten silinir.
export const STAFF_KEEP_DAYS = 30;
const sigOf = row => `${row?.date || ""}|${Math.round((Number(row?.amount) || 0) * 100)}`;

export function createTrash(store, { now: clock = systemClock } = {}) {
  const now = () => clock().toISOString();
  function add({ kind, ref, datasetKey = "", title = "", detail = "", payload = {}, user }) {
    const id = `trash-${randomUUID()}`;
    // 2.5.8 (S-258-32 = A): birlikte silinenlerin ortak kimliği (lib/audit.mjs batchUser); listede tek satır olurlar.
    const batch = batchOf(user);
    store.run(
      "INSERT INTO trash (id, kind, ref, dataset_key, title, detail, payload_json, deleted_by, deleted_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)",
      id,
      kind,
      String(ref || ""),
      datasetKey,
      String(title || "").slice(0, 200),
      String(detail || "").slice(0, 300),
      JSON.stringify(batch ? { ...payload, batch } : payload),
      user?.id || "",
      now(),
    );
    const table = ROW_TABLES[kind];
    if (table && ref) {
      const rows = { [`${table}:${ref}`]: sigOf(payload) };
      if (payload?.twin?.id) rows[`${table}:${payload.twin.id}`] = sigOf(payload.twin);
      saveHidden(store, hiddenKeyOf("trash", id), rows);
    }
    return id;
  }
  // Liste (sınırsız, 2.5.8): silinen içeriğin bütünü okunmaz, yalnız satırda yazan alanları.
  const field = name => `CASE WHEN json_valid(t.payload_json) THEN json_extract(t.payload_json, '$.${name}') END`;
  const open = () =>
    store.all(`SELECT t.rowid AS seq, t.id, t.kind, t.ref, t.dataset_key, t.title, t.detail, t.deleted_by, t.deleted_at, COALESCE(u.display_name, '') AS actor_name,
      ${field("amount")} AS amount, ${field("date")} AS date, ${field("kind")} AS entry_kind, ${field("wasStatus")} AS was_status, ${field("receiptNo")} AS receipt_no, ${field("effects.v")} AS full, ${field("batch.id")} AS batch_id,
      CASE WHEN t.kind = 'invoice' THEN ${field("invoice.kind")} END AS invoice_kind, CASE WHEN t.kind = 'invoice' THEN ${field("invoice.try_payable")} END AS payable
      FROM trash t LEFT JOIN users u ON u.id = t.deleted_by WHERE t.restored_at IS NULL AND t.kind <> 'staff' ORDER BY t.deleted_at DESC, t.rowid DESC`);
  /** 2.5.7'de birlikte silinen faturalar: kimlik yükte değil silmenin izindedir. Dönüş: belge kimliği → birlikte silme kimliği. */
  const batchesFromTrace = () =>
    new Map(
      store
        .all(`SELECT entity_id AS ref, CASE WHEN json_valid(payload_json) THEN json_extract(payload_json, '$.batch.id') END AS batch FROM audit_events WHERE type IN ('invoice.deleted', 'invoice.draft.deleted') ORDER BY rowid`)
        .map(row => [row.ref, row.batch || ""]),
    );
  // Personel kartı (KVKK): ayrı okunur — satırı, adı ve sayısı yalnız Personel Özlük Düzenleme yetkisi olana gider (routes/trash.mjs). Süresi dolan, temizlik koşmamış olsa da görünmez.
  const staffCutoff = () => new Date(clock().getTime() - STAFF_KEEP_DAYS * 86_400_000).toISOString();
  const staff = () =>
    store.all(`SELECT t.id, t.ref, ${field("full_name")} AS name, t.deleted_by, t.deleted_at, COALESCE(u.display_name, '') AS actor_name
      FROM trash t LEFT JOIN users u ON u.id = t.deleted_by WHERE t.kind = 'staff' AND t.restored_at IS NULL AND t.deleted_at >= ? ORDER BY t.deleted_at DESC, t.rowid DESC`, staffCutoff());
  const staffExpired = item => item.kind === "staff" && item.deleted_at < staffCutoff();
  /** Geri yüklenen personel kartının Silinenler'deki kopyası kalmaz. */
  const dropStaff = id => store.run("DELETE FROM trash WHERE id = ? AND kind = 'staff'", id);
  const purgeStaff = () => (store.get("SELECT 1 AS found FROM trash WHERE kind = 'staff' AND deleted_at < ? LIMIT 1", staffCutoff()) ? store.run("DELETE FROM trash WHERE kind = 'staff' AND deleted_at < ?", staffCutoff()).changes : 0);
  const get = id => store.get("SELECT * FROM trash WHERE id = ? AND restored_at IS NULL", String(id || ""));
  const markRestored = (id, user) => store.run("UPDATE trash SET restored_at = ?, restored_by = ? WHERE id = ?", now(), user?.id || "", id);
  return { add, open, get, markRestored, batchesFromTrace, staff, staffExpired, dropStaff, purgeStaff };
}
