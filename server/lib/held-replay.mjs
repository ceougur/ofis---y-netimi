// 2.5.3 P1 — göç 68 (F-5 = A; KULLANICI kararı BM-SORU-46, plan §3 F-5 "A (öneri): güncelleme kesimi olay sırasından (yazılış / iptal anları) yeniden kurar → 1.300 (2.5.1 ile aynı).
// Kayıt geçmişinden okunamayan dosyada B'ye düşülür ve kullanıcıya söylenir"): 2.5.2'nin kilit varken yazdığı (işaretli — lockAwareReturn: true) satış iadelerinin KESİM KAYDI
// (heldCutItems — routes/invoices.mjs captureHeld) 2.5.2'de yoktu. Bu modül kaydı işlem geçmişinin (audit_events) yazım sırasından (rowid — ders 31: aynı anda yazılmış iki olayı
// yazım sırası ayırır; sahte / sabit saatte bütün anlar aynıdır) yeniden kurar: her işaretli iadenin YAZILDIĞI ANDAKİ durum — kartın taksitleri, o ana dek yazılmış ve iptal edilmemiş
// önceki iadelerin kayıtları, o andaki kart tahsilatları (sonradan silinen / değişen dahil) — ve 2.5.3'ün tek borç sırasındaki kural (kayıtlı iadeler → kartın tahsilatları (taksite
// bağlı olan önce kendi taksitine, artanı en eski açıktan) → bu iade en eski açıktan). Kayıt bir faturanın bütün işaretli iadeleri için birlikte kurulur ya da hiçbiri kurulmaz.
// Okunamayan fatura (aşağıdaki nedenler) yerinde B'ye düşer: iadenin ödeme alanına heldLegacy = { plan, reason } yazılır; açılışta routes/invoices.mjs settleLegacyHeld o anki
// dağıtımı kayıt olarak dondurur ve nedenini Mutabakat Günlüğü'ne (Açılış Onarımı) açık Türkçe cümleyle yazar. Yalnız ekleyici (ödeme alanına iki anahtar); başka hiçbir satır değişmez.
// Hacim (ders 47): işaretli iadesi olan faturalar TEK sorguda; işlem geçmişi yalnız o faturaların / iadelerin / kartların / tahsilatların kimlikleriyle (entity_id dizini) ve silinen
// tahsilatlar ile kart taksiti değişiklikleri için tek tür süzgeçli tarama. 2.5.1 dosyasında (işaretli iade yok) ilk sorgu boş döner, başka hiçbir şey okunmaz.
// 2.5.3 P1f (D BM-253-P1F-AYRIM / BM-253-SORU-P1F-DUZELT — KULLANICI 21.12.2026, AYNEN: "bulguyu düzelt eğer gerçekten hataysa"): yeniden kurulum yalnız kartın KENDİ tahsilatlarını ve
// faturanın iadelerini görür; karta dışarıdan değen parayı (kart seçilmeden alınan tahsilat, avans, mahsup — tek borç sırasının kartın taksitini bağsız kapattığı pay) işlem geçmişi
// okuyamaz (o para iadenin yazıldığı gün hangi taksiti kapatıyordu, carinin bütün borç sırasına bağlı). Bu yüzden göç kaydı DOĞRUDAN yazmaz: aday kaydı heldReplay = { plan, items }
// olarak yazar; açılışta routes/invoices.mjs settleLegacyHeld tek borç sırasıyla denetler — kartın taksitlerine dışarıdan para değmiyorsa aday kayıt olur (olay sırası, 1.300 — F-5 = A
// AYNEN), değiyorsa F-5 = A'nın B yolu (güncelleme anındaki dağıtım donar) + kullanıcıya cümle (neden "bagsiz-para"). Önceden aday doğrudan kayıttı: bağsız paralı caride kilitten
// sonraki iade kilitten önce bağsız parayla kapanmış taksite yazılıyor, kendi kartını küçültmüyor, tutarı başka borca kayıyordu (2.5.2'de kart kalanı 300, güncelleme sonrası 600).

const cents = value => Math.round((Number(value) || 0) * 100);
const money = value => Math.round(value) / 100;
const parse = text => {
  try {
    const value = JSON.parse(text || "{}");
    return value && typeof value === "object" ? value : {};
  } catch {
    return {};
  }
};
const chunk = (list, size = 400) => {
  const out = [];
  for (let index = 0; index < list.length; index += size) out.push(list.slice(index, index + size));
  return out;
};
const hasTable = (store, name) => Boolean(store.get("SELECT 1 AS found FROM sqlite_master WHERE type = 'table' AND name = ?", name));

// Okunamama nedenleri (settleLegacyHeld cümleye çevirir — REASON_TEXT).
export const HELD_REASONS = Object.freeze({
  archive: "asil-fatura-yok",
  unmarked: "kural-disi-iade",
  edited: "duzenlendi",
  cardChanged: "kart-degisti",
  cardMismatch: "kart-tutmuyor",
  noHistory: "gecmis-yok",
  refund: "geri-odeme",
  outside: "kart-disi-acik",
  entryHistory: "tahsilat-okunamadi",
  negative: "eksi-havuz",
  // 2.5.3 P1f: açılışta (settleLegacyHeld) — kartın taksitlerine dışarıdan para değiyor; göç bu nedeni yazmaz, açılış denetimi verir.
  outsideMoney: "bagsiz-para",
});
export const HELD_LEGACY_KEY = "heldLegacy";
// 2.5.3 P1f: olay sırasından kurulan ADAY kayıt ({ plan, items }); açılışta kayda çevrilir ya da B'ye düşer (yukarıdaki başlık).
export const HELD_REPLAY_KEY = "heldReplay";
const HELD_KEY = "heldCutItems";
const ISSUE_TYPES = new Set(["invoice.issued", "invoice.created"]);
const ENTRY_CREATE_TYPES = new Set(["plan.collected", "plan.refunded"]);

/**
 * 2.5.2 verisindeki işaretli ve kaydı olmayan satış iadelerinin kesim kaydının ADAYINI kurar (göç 68; açılışta settleLegacyHeld kayda çevirir ya da B'ye düşürür — 2.5.3 P1f).
 * Dönüş: { invoices, rebuilt, legacy } (sayılar).
 * Aynı veri tabanı işleminde çağrılır (göç adımı store.tx içinde) — yarıda kesilirse hiçbir şey yazılmamış olur, sonraki açılışta baştan.
 */
export function rebuildHeldCuts(store) {
  const out = { invoices: 0, rebuilt: 0, legacy: 0 };
  if (!hasTable(store, "invoices")) return out;
  const marked = store.all(
    "SELECT id, original_id AS originalId FROM invoices WHERE kind = 'sale_return' AND status IN ('issued', 'cancelled') AND payment_json LIKE '%\"lockAwareReturn\":true%' AND payment_json NOT LIKE '%heldCutItems%' AND payment_json NOT LIKE '%heldLegacy%' AND payment_json NOT LIKE '%heldReplay%'",
  );
  if (!marked.length) return out;
  const originals = [...new Set(marked.map(row => row.originalId).filter(Boolean))];
  const orphan = marked.filter(row => !row.originalId);
  const audit = hasTable(store, "audit_events");
  // Faturalar, kartlar ve iadeler toplu (kimlik listesiyle).
  const invoiceRows = new Map();
  const returnsOf = new Map();
  for (const part of chunk(originals)) {
    const marks = part.map(() => "?").join(", ");
    for (const row of store.all(`SELECT id, account_id AS accountId, plan_id AS planId, kind, status, payable_total AS payable, payment_json AS j FROM invoices WHERE id IN (${marks})`, ...part)) invoiceRows.set(row.id, row);
    for (const row of store.all(`SELECT id, original_id AS originalId, kind, status, payable_total AS payable, payment_json AS j FROM invoices WHERE original_id IN (${marks}) AND status IN ('issued', 'cancelled') ORDER BY rowid`, ...part)) {
      if (!returnsOf.has(row.originalId)) returnsOf.set(row.originalId, []);
      returnsOf.get(row.originalId).push(row);
    }
  }
  const planIds = [...new Set([...invoiceRows.values()].map(row => row.planId).filter(Boolean))];
  const itemsOf = new Map();
  const entriesOf = new Map();
  for (const part of chunk(planIds)) {
    const marks = part.map(() => "?").join(", ");
    for (const row of store.all(`SELECT id, plan_id AS planId, seq, due_date AS dueDate, amount, note FROM plan_items WHERE plan_id IN (${marks})`, ...part)) {
      if (!itemsOf.has(row.planId)) itemsOf.set(row.planId, []);
      itemsOf.get(row.planId).push(row);
    }
    for (const row of store.all(`SELECT id, plan_id AS planId, item_id AS itemId, kind, amount FROM plan_entries WHERE plan_id IN (${marks})`, ...part)) {
      if (!entriesOf.has(row.planId)) entriesOf.set(row.planId, []);
      entriesOf.get(row.planId).push(row);
    }
  }
  // İşlem geçmişi: kimlikle (fatura, iade, kart, var olan tahsilat) + türle (silinen tahsilat, kart taksiti değişiklikleri — kimliği bugün bilinmeyen satırlar).
  const events = new Map(); // entity → [{ seq, type, p }]
  const push = row => {
    if (!events.has(row.entity)) events.set(row.entity, []);
    events.get(row.entity).push({ seq: Number(row.seq), type: row.type, p: parse(row.j) });
  };
  const byPlanDeleted = new Map(); // planId → [{ seq, entity, p }] (plan.entry.deleted)
  const byPlanItem = new Map(); // planId → sayı (plan.item.* olayları)
  if (audit) {
    const ids = [...originals, ...[...returnsOf.values()].flat().map(row => row.id), ...planIds, ...[...entriesOf.values()].flat().map(row => row.id)];
    for (const part of chunk([...new Set(ids)])) {
      const marks = part.map(() => "?").join(", ");
      for (const row of store.all(`SELECT rowid AS seq, type, entity_id AS entity, payload_json AS j FROM audit_events WHERE entity_id IN (${marks})`, ...part)) push(row);
    }
    const planSet = new Set(planIds);
    for (const row of store.all("SELECT rowid AS seq, type, entity_id AS entity, payload_json AS j FROM audit_events WHERE type IN ('plan.entry.deleted', 'plan.item.created', 'plan.item.updated', 'plan.item.deleted')")) {
      const p = parse(row.j);
      const planId = String(p.planId || "");
      if (!planSet.has(planId)) continue;
      if (row.type === "plan.entry.deleted") {
        if (!byPlanDeleted.has(planId)) byPlanDeleted.set(planId, []);
        byPlanDeleted.get(planId).push({ seq: Number(row.seq), entity: row.entity, p });
        if (!events.has(row.entity)) {
          // Silinen tahsilatın yazılış olayı (kimlik bugün tabloda yok — kimlikle ayrıca okunur).
          for (const created of store.all("SELECT rowid AS seq, type, entity_id AS entity, payload_json AS j FROM audit_events WHERE entity_id = ?", row.entity)) push(created);
        }
      } else byPlanItem.set(planId, (byPlanItem.get(planId) || 0) + 1);
    }
  }
  const write = (id, patch) => {
    const payment = parse(store.get("SELECT payment_json AS j FROM invoices WHERE id = ?", id)?.j);
    store.run("UPDATE invoices SET payment_json = ? WHERE id = ?", JSON.stringify({ ...payment, ...patch }), id);
  };
  const legacy = (rows, planId, reason) => {
    for (const row of rows) {
      write(row.id, { [HELD_LEGACY_KEY]: { plan: planId || "", reason } });
      out.legacy += 1;
    }
  };
  for (const row of orphan) legacy([row], "", HELD_REASONS.archive);
  for (const originalId of originals) {
    out.invoices += 1;
    const original = invoiceRows.get(originalId);
    const all = returnsOf.get(originalId) || [];
    const targets = all.filter(row => {
      const p = parse(row.j);
      return p.lockAwareReturn === true && !(HELD_KEY in p) && !(HELD_REPLAY_KEY in p);
    });
    const pending = marked.filter(row => row.originalId === originalId);
    // 2.5.3 P1f (S-P1F-KARTSIZ = A — KULLANICI 21.12.2026, AYNEN: "önerini uygula"): fatura dosyada ama taksit kartı YOK → atlanır. Kartsız faturanın iadesi kart taksiti kesmez;
    // canlı kesim kaydı da kartsız faturada hiçbir şey tutmaz (routes/invoices.mjs captureHeld). Önceden bu iade 'asıl fatura yok' nedenine düşüyor, açılışta Mutabakat Günlüğü'ne
    // yanlış cümle ("fatura bu dosyada yok … iadeyi iptal edip yeniden yazın") yazılıyordu; sayılar ve iadenin ödeme alanı iki yolda da aynı. Fatura dosyada YOKSA (devirle
    // arşive taşınmış) neden AYNEN 'asıl fatura yok'.
    if (original && !original.planId) continue;
    if (!original) {
      legacy(pending, "", HELD_REASONS.archive);
      continue;
    }
    const result = replay({ original, returns: all, targets, items: itemsOf.get(original.planId) || [], entries: entriesOf.get(original.planId) || [], events, deleted: byPlanDeleted.get(original.planId) || [], itemEvents: byPlanItem.get(original.planId) || 0, audit });
    if (result.reason) {
      legacy(pending, original.planId, result.reason);
      continue;
    }
    for (const row of targets) {
      write(row.id, { [HELD_REPLAY_KEY]: { plan: original.planId, items: result.records.get(row.id) || [] } });
      out.rebuilt += 1;
    }
  }
  return out;
}

// Bir faturanın yeniden kurulumu: { records: Map(iade → liste) } ya da { reason }.
function replay({ original, returns, targets, items, entries, events, deleted, itemEvents, audit }) {
  if (!audit) return { reason: HELD_REASONS.noHistory };
  const planId = original.planId;
  // (1) Faturanın bütün iadeleri işaretli (true) olmalı — işaretsiz / kural dışı iade kartı yazıldığı anda küçültmüştür; o anki kart okunamaz.
  if (returns.some(row => parse(row.j).lockAwareReturn !== true)) return { reason: HELD_REASONS.unmarked };
  // (2) Fatura ya da iadelerinden biri Düzenle'yle değişmişse (yazım anı ve tutar değişir) okunmaz.
  for (const id of [original.id, ...returns.map(row => row.id)]) if ((events.get(id) || []).some(event => event.type === "invoice.edited")) return { reason: HELD_REASONS.edited };
  // (3) Kart: yazılış olayı (plan.created toplamı) ve sonradan elle değişmemiş taksitler.
  const planEvents = events.get(planId) || [];
  const created = planEvents.filter(event => event.type === "plan.created").sort((a, b) => a.seq - b.seq)[0];
  if (!created) return { reason: HELD_REASONS.noHistory };
  if (itemEvents > 0 || planEvents.some(event => event.type === "plan.distributed" || (event.type === "plan.updated" && event.p?.total !== undefined && cents(event.p.total) !== cents(event.p.previous?.total)))) return { reason: HELD_REASONS.cardChanged };
  // (4) Kartın ilk taksitleri: bugünkü taksitler + yürürlükteki iadelerin kilit kaldırma kesimi (ownCutItems — 2.5.2 iade iptalinde geri yazar). Toplam kartın ilk tutarını tutmalı.
  const base = new Map(items.map(item => [item.id, { id: item.id, seq: Number(item.seq) || 0, dueDate: String(item.dueDate || ""), note: item.note || "", amount: cents(item.amount) }]));
  for (const row of returns) {
    if (row.status !== "issued") continue;
    const list = parse(row.j).ownCutItems?.[planId];
    if (!Array.isArray(list)) continue;
    for (const cut of list) {
      const id = String(cut?.id || "");
      if (!id) return { reason: HELD_REASONS.cardMismatch };
      if (!base.has(id)) base.set(id, { id, seq: Number(cut.seq) || 0, dueDate: String(cut.dueDate || ""), note: cut.note || "", amount: 0 });
      base.get(id).amount += cents(cut.take);
    }
  }
  const total = [...base.values()].reduce((sum, item) => sum + item.amount, 0);
  if (total !== cents(created.p?.total)) return { reason: HELD_REASONS.cardMismatch };
  // (5) Fatura kartın dışında açık bırakmamalı (iade önce faturanın kendi kalemini kapatırdı): tutar = kart + peşin / çek / ciro.
  const pay = parse(original.j);
  const paid = ["cash", "cheques", "endorse"].reduce((sum, key) => sum + (Array.isArray(pay[key]) ? pay[key].reduce((inner, part) => inner + cents(part?.amount), 0) : 0), 0);
  if (Math.abs(cents(original.payable) - total - paid) > 1) return { reason: HELD_REASONS.outside };
  // (6) İadelerin yazılış / iptal anları (işlem geçmişinin yazım sırası) ve para geri ödemesi.
  const times = new Map();
  for (const row of returns) {
    const list = events.get(row.id) || [];
    const issue = list.filter(event => ISSUE_TYPES.has(event.type)).sort((a, b) => a.seq - b.seq)[0];
    const cancel = list.filter(event => event.type === "invoice.cancelled").sort((a, b) => a.seq - b.seq)[0];
    if (!issue || (row.status === "cancelled" && !cancel)) return { reason: HELD_REASONS.noHistory };
    const p = parse(row.j);
    if (["cash", "cheques", "endorse"].some(key => Array.isArray(p[key]) && p[key].some(part => cents(part?.amount) > 0))) return { reason: HELD_REASONS.refund };
    times.set(row.id, { issue: issue.seq, cancel: cancel ? cancel.seq : Infinity, share: cents(row.payable) });
  }
  // (7) Kart tahsilatları: yazılış (plan.collected / plan.refunded), değişiklik (plan.entry.updated — önceki hâliyle), silme (plan.entry.deleted). Yaşam aralığı ve o andaki tutar / taksit.
  const lives = [];
  const lifeOf = (id, current) => {
    const list = (events.get(id) || []).slice().sort((a, b) => a.seq - b.seq);
    const create = list.find(event => ENTRY_CREATE_TYPES.has(event.type));
    if (!create) return null;
    const removed = list.filter(event => event.type === "plan.entry.deleted");
    if (removed.length > 1 || (current && removed.length)) return null; // geri alınmış silme — yeniden yazılış anı okunamaz
    const updates = list.filter(event => event.type === "plan.entry.updated");
    const last = current || removed[0]?.p;
    if (!last) return null;
    return { start: create.seq, end: removed[0]?.seq ?? Infinity, updates, last: { kind: last.kind, amount: cents(last.amount), itemId: last.itemId || "" } };
  };
  for (const entry of entries) {
    const life = lifeOf(entry.id, { kind: entry.kind, amount: entry.amount, itemId: entry.itemId || "" });
    if (!life) return { reason: HELD_REASONS.entryHistory };
    lives.push(life);
  }
  for (const gone of deleted) {
    const life = lifeOf(gone.entity, null);
    if (!life) return { reason: HELD_REASONS.entryHistory };
    lives.push(life);
  }
  const stateAt = (life, seq) => {
    const next = life.updates.find(event => event.seq > seq);
    if (!next) return life.last;
    const prev = next.p?.previous || {};
    return { kind: prev.kind || life.last.kind, amount: cents(prev.amount), itemId: prev.itemId || "" };
  };
  // (8) Yazım sırasıyla: her işaretli iade için o anki kart.
  const order = [...base.values()].sort((a, b) => (a.dueDate === b.dueDate ? a.seq - b.seq : a.dueDate < b.dueDate ? -1 : 1));
  const records = new Map();
  const sorted = returns.slice().sort((a, b) => times.get(a.id).issue - times.get(b.id).issue);
  const targetIds = new Set(targets.map(row => row.id));
  for (const row of sorted) {
    const at = times.get(row.id).issue;
    const left = new Map(order.map(item => [item.id, item.amount]));
    // kayıtlı önceki iadeler (o anda yürürlükte)
    for (const prior of sorted) {
      const time = times.get(prior.id);
      if (prior === row || !(time.issue < at) || !(time.cancel > at)) continue;
      for (const cut of records.get(prior.id) || []) {
        const take = Math.min(left.get(cut.id) || 0, cents(cut.take));
        left.set(cut.id, (left.get(cut.id) || 0) - take);
      }
    }
    // o anki kart tahsilatları: taksite bağlı olan önce kendi taksitine, artanı (iade / ödeme çıkışı düşülerek) en eski açıktan.
    let pool = 0;
    for (const life of lives) {
      if (!(life.start < at) || !(life.end > at)) continue;
      const state = stateAt(life, at);
      if (state.kind === "out") {
        pool -= state.amount;
        continue;
      }
      const own = state.itemId && left.has(state.itemId) ? Math.min(left.get(state.itemId), state.amount) : 0;
      if (own > 0) left.set(state.itemId, left.get(state.itemId) - own);
      pool += state.amount - own;
    }
    if (pool < 0) return { reason: HELD_REASONS.negative };
    for (const item of order) {
      if (!(pool > 0)) break;
      const take = Math.min(left.get(item.id), pool);
      left.set(item.id, left.get(item.id) - take);
      pool -= take;
    }
    // bu iade: en eski açıktan, payı kadar
    let share = times.get(row.id).share;
    const list = [];
    for (const item of order) {
      if (!(share > 0)) break;
      const take = Math.min(left.get(item.id), share);
      if (!(take > 0)) continue;
      share -= take;
      list.push({ id: item.id, seq: item.seq, dueDate: item.dueDate, note: item.note, take: money(take) });
    }
    records.set(row.id, list);
  }
  for (const id of [...records.keys()]) if (!targetIds.has(id)) records.delete(id);
  return { records };
}
