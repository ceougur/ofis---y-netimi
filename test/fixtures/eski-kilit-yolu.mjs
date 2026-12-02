// 2.5.1 KİLİT PAKETİ — test yardımcısı (test dosyası DEĞİL). S-KD2-3 = A'dan (kullanıcı 27.11 18:16 UTC) sonra etkin Kural Farkı Düzeltme Fişi varken Dönem Kilidi açılamaz (PUT period-lock
// 409 rule-diff-correction-active). v2.5.0 ve öncesinin verisinde bu durum ZATEN olabilir (fiş yazılmış, sonra kilit kaldırılmış / geriye alınmış): programın o veriyi gösterme kuralları
// (fiş fazla — S185 = A, Ç6 KALAN) sürer. Bu yardımcı eski sürümün kilit ucunun yaptığını (S-KD2-3 öncesi; routes/ledger.mjs PUT period-lock'un sırası: temizlik → kilit + dondurma kancası
// tek işlemde → kilit izi → kapının izi) ret denetimi OLMADAN yapar — yalnız eski sürüm verisinin durumunu kurmak için. Ürün yolu değildir.
import { randomUUID } from "node:crypto";

export async function eskiSurumKilidi(app, value) {
  const snapshots = app.ledger.snapshots;
  if (snapshots.state().pending) await snapshots.cancel();
  if (snapshots.lockNeedsCleanup(value)) await snapshots.purgeStale();
  const previous = app.period.lockedUntil();
  app.store.tx(() => {
    const before = app.period.lockedUntil();
    const next = app.period.setLock(value);
    snapshots.lockChanged({ previous: before, next, user: null, reason: "lock" });
  });
  app.store.run(
    "INSERT INTO audit_events (id, type, entity_id, actor_id, actor_name, payload_json, created_at) VALUES (?, ?, 'period', 'test', 'Eski Sürüm Yolu', ?, ?)",
    `event-${randomUUID()}`, value ? "ledger.period.locked" : "ledger.period.unlocked", JSON.stringify({ previous, lockedUntil: value }), new Date().toISOString(),
  );
  app.integrity?.adoptLock?.({ lock: value, digest: null });
  await snapshots.runPending();
  if (value && app.integrity?.adoptLock) app.integrity.adoptLock({ lock: value, digest: await snapshots.digestOf(value) });
}

/** Etkin (ters kaydedilmemiş) Kural Farkı Düzeltme Fişi var mı ve hedef bir AÇMA mı (kaldırma / daha erken gün) — S-KD2-3 = A'nın ret koşulu (beklenen 409). */
export function acmaReddedilir(app, value) {
  const current = app.period.lockedUntil();
  const active = app.store.get("SELECT COUNT(*) AS n FROM ledger_vouchers v WHERE v.type = 'rule-diff-correction' AND NOT EXISTS (SELECT 1 FROM ledger_vouchers r WHERE r.reversal_of = v.id)").n;
  return Boolean(current) && (!value || value < current) && active > 0;
}
