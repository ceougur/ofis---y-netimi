// Değişiklik geçmişi (audit). Her önemli işlem kim, ne zaman, ne yaptı olarak saklanır.
import { randomUUID } from "node:crypto";
import { isDeletion } from "./audit-catalog.mjs";
import { systemClock } from "./clock.mjs";

// 2.5.7 K1: isteğin bilgisayarı (ip) ve toplu işlemin kimliği kullanıcı nesnesinde taşınır (lib/auth.mjs currentUser koyar; simge anahtar JSON'a ve veri tabanına girmez).
export const REQUEST_TRACE = Symbol.for("destekofis.request-trace");
const localIp = value => String(value || "").replace(/^::ffff:/i, "").replace(/^::1$/, "127.0.0.1");
export function traceRequest(user, ip) {
  if (user) user[REQUEST_TRACE] = { ip: localIp(ip) };
  return user;
}
const BATCH_ID = /^batch-[0-9a-f-]{36}$/;
/**
 * Birlikte silinen / iptal edilen belgelerin izini tek kimlikte toplar. size: seçilen belge sayısı (reddedilenler dahil; silinen sayısı izlerden sayılır). previous: aynı seçimin
 * "Yine de" ile yinelenen isteği ilk isteğin kimliğini gönderir (belgeler iki gruba bölünmez).
 */
export function batchUser(user, size, previous = null) {
  const kept = previous && BATCH_ID.test(String(previous.id || "")) && Number(previous.size) >= size ? { id: String(previous.id), size: Math.min(1000, Math.floor(Number(previous.size))) } : null;
  if (!user || (!kept && size < 2)) return user;
  return { ...user, [REQUEST_TRACE]: { ...user[REQUEST_TRACE], batch: kept || { id: `batch-${randomUUID()}`, size } } };
}
export const batchOf = user => user?.[REQUEST_TRACE]?.batch || null;

// now: iş saati (config.now); işlem geçmişinin zamanı hareketlerle aynı saatten (sahte saatli testlerde de).
// canWrite (2.5.0 BS-7): false iken (yeni şemalı, yalnız görüntülenen şirket) iz yazılmaz.
export function createAudit(store, { now = systemClock, canWrite = () => true } = {}) {
  return function audit(user, type, entityId, payload = {}) {
    if (!canWrite()) return;
    const trace = isDeletion(type, payload) ? user?.[REQUEST_TRACE] : null;
    store.run(
      "INSERT INTO audit_events (id, type, entity_id, actor_id, actor_name, payload_json, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)",
      `event-${randomUUID()}`,
      type,
      String(entityId ?? ""),
      user?.id || "system",
      user?.display_name || user?.name || "Sistem",
      JSON.stringify(trace ? { ...payload, ...(trace.ip ? { ip: trace.ip } : {}), ...(trace.batch ? { batch: trace.batch } : {}) } : (payload ?? {})),
      now().toISOString(),
    );
  };
}
