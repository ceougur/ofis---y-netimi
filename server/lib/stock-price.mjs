// 2.5.5 G4 (S-255-18 = A): ürün kartının Alış Fiyatı'nı alış yazar; alış silinince ya da iptal edilince fiyat, o belge HİÇ YAZILMAMIŞ GİBİ geri döner. Bunun için her alış fiyat geçmişine
// (stock_price_history) kendi satırını yazar: sahibi, fiyatı ve yazılış biçimi (göç 69). Silinen belgenin satırları geçmişten çıkar, kalanlar baştan yürütülür. Geçmişi yıl sonu devri de okur
// (kesim günündeki fiyat — lib/devir/plan-reader.mjs cutPricesOf). Bu modül dosyaya yazmaz: canlı yazım routes/stock.mjs invoiceStock, Devri Yenile lib/devir/renew.mjs mergeCardPrices.
//
// Satır: { id, oldPrice, newPrice, changedAt, sourceId, sourcePrice, sourceWas }, sıra (changedAt, id).
//   sourceId: fatura ya da stok girişi · '' = elle / Excel · null = 2.5.4 ve öncesi, sahibi yazılmamış (ownOldRows bulur)
//   sourceWas: null = ilk yazılış, karta her zaman geçer · 0 ve üstü = Düzenle, belgenin önceki fiyatı: yalnız kart hâlâ onu taşıyorsa geçer · NEVER = karta yazmayan giriş (fiyatsız / yetkisiz)
//              · VOID = 2.5.4 ve öncesinde silinmiş alışın satırı: fiyatı kartta kalmıştı; bir alış silinene kadar durur, sonra o da çıkar (removalOf)

export const NEVER = -1;
export const VOID = -2;
export const BEGIN_KEY = "stock.price.begin"; // göç 69 yazar: 2.5.5'ten önceki geçmişin ilk anı (geçmiş boşsa ayar yok)
const EDIT_MS = 10_000; // Düzenle'nin yazımı, izinden en çok bu kadar önce başlar
export const near = (a, b) => Math.abs((Number(a) || 0) - (Number(b) || 0)) < 0.005;

/** Belgenin fiyatı karta geçer mi (canlı yazım ile yeniden yürütme aynı kuralı okur). 2.5.4: Düzenle yeni bir alış değildir. */
export const takesPrice = (card, was) => was === null || was === VOID || (was >= 0 && near(card, was));

/** Belge silinince geçmişten çıkacak satırlar: kendi satırları; fiyatı karta geçmişse, 2.5.4'te silinmiş alışlarınkiler de (iptal edilen alışın fiyatı sayılmaz: S-255-18 = A). */
export function removalOf(rows, sourceId) {
  const own = rows.filter(row => row.sourceId === sourceId);
  const priced = own.some(row => takesPrice(row.oldPrice, row.sourceWas));
  return new Set([...own, ...(priced ? rows.filter(row => row.sourceWas === VOID) : [])].map(row => row.id));
}

/**
 * Geçmişi, çıkarılan (removed) satırlar hiç yazılmamış ya da geri gelen (returned) satırlar hiç silinmemiş gibi yeniden yürütür. rows: ürünün satırları, ikisi de içinde; card: kartın bugünkü fiyatı.
 * Dönüş: { updates: [{ id, oldPrice, newPrice }], card }.
 */
export function replayPrices(rows, { removed = new Set(), returned = new Set(), card }) {
  const start = rows.findIndex(row => removed.has(row.id) || returned.has(row.id));
  if (start < 0) return { updates: [], card };
  const chain = rows.filter(row => !returned.has(row.id)); // değişiklikten önceki geçmiş
  let value = removed.has(rows[start].id) ? rows[start].oldPrice : start > 0 ? rows[start - 1].newPrice : (chain[0]?.oldPrice ?? card);
  let before = value;
  const updates = [];
  for (const row of rows.slice(start)) {
    if (!returned.has(row.id)) {
      if (!near(row.oldPrice, before)) value = row.oldPrice; // arada geçmişe düşmemiş bir değişiklik var: ondan sürer
      before = row.newPrice;
      if (removed.has(row.id)) continue;
    }
    const newPrice = takesPrice(value, row.sourceWas) ? (row.sourcePrice ?? row.newPrice) : value;
    if (row.oldPrice !== value || row.newPrice !== newPrice) updates.push({ id: row.id, oldPrice: value, newPrice });
    value = newPrice;
  }
  // Kart geçmişin son fiyatını taşımıyorsa ona dokunulmaz.
  return { updates, card: near(card, chain.at(-1)?.newPrice ?? card) ? value : card };
}

/**
 * 2.5.4 ve öncesinin geçmişi (ürün başına bir kez): satırda sahip yoktu ve fiyatı değiştirmeyen alış satır düşürmüyordu. Sahip denetim izinden bulunur — satır, kendisinden sonra izi yazılan İLK
 * işlemindir; satırı olmayan alış ve Düzenle kendi anına satır alır. Fiyat geçmişi başlamadan (begin; BEGIN_KEY) yazılmış alışların kartı sırayla yazdığı varsayılır.
 * docs: ürünün dosyadaki, sahipli satırı olmayan alışları [{ id, price, first: { from, to }, edits: [{ at, changed }] }] (price: belgenin bugünkü fiyatı); hands: kartın elle düzeltildiği anlar.
 * Dönüş: { owned: [{ id, newPrice, sourceId, sourcePrice, sourceWas }], added: [{ oldPrice, newPrice, changedAt, sourceId, sourcePrice, sourceWas }] }.
 */
export function ownOldRows({ rows, docs, hands = [], card, begin = "" }) {
  const lines = rows.map(row => ({ ...row }));
  // Aynı milisaniyedeki ikinci yazım satır düşürmüyordu (aynı ürün iki kalemde): satırın fiyatı, sonraki satırın devraldığı fiyattır.
  lines.forEach((line, index) => {
    if (line.sourceId === null) line.newPrice = index + 1 < lines.length ? lines[index + 1].oldPrice : card;
  });
  const early = at => new Date(Date.parse(at) - EDIT_MS).toISOString();
  const acts = docs.flatMap(doc => [{ doc, ...doc.first }, ...doc.edits.map(edit => ({ doc, edit, from: early(edit.at), to: edit.at }))]).concat(hands.map(at => ({ from: early(at), to: at })));
  acts.sort((a, b) => (a.to < b.to ? -1 : a.to > b.to ? 1 : 0));
  const taken = new Map(acts.map(act => [act, []]));
  for (const line of lines) if (line.sourceId === null) taken.get(acts.find(act => line.changedAt >= act.from && line.changedAt <= act.to))?.push(line);
  const valueAt = at => lines.filter(line => line.changedAt <= at).at(-1)?.newPrice ?? lines[0]?.oldPrice ?? card;

  const added = [];
  const own = (line, doc, was) => Object.assign(line, { sourceId: doc.id, sourcePrice: line.newPrice, sourceWas: was });
  const add = (doc, at, { from, to = from, price = to, was = null }) => added.push({ oldPrice: from, newPrice: to, changedAt: at, sourceId: doc.id, sourcePrice: price, sourceWas: was });
  let previous = null; // geçmiş başlamadan yazılmış bir önceki alışın fiyatı
  for (const doc of [...docs].sort((a, b) => (a.first.to < b.first.to ? -1 : a.first.to > b.first.to ? 1 : 0))) {
    const steps = acts.filter(act => act.doc === doc && act.edit);
    const start = acts.find(act => act.doc === doc && !act.edit);
    let price = 0; // belgenin o ana kadar karta yazdığı fiyat
    if (!begin || doc.first.to < begin) {
      price = steps.flatMap(act => taken.get(act))[0]?.oldPrice ?? doc.price;
      if (price > 0) add(doc, doc.first.to, { from: previous ?? price, to: price });
      previous = price > 0 ? price : previous;
    } else if (taken.get(start).length) {
      for (const line of taken.get(start)) own(line, doc, null);
      price = taken.get(start).at(-1).newPrice;
    } else {
      const value = valueAt(doc.first.to);
      if (doc.price > 0 && (steps.length || near(doc.price, value))) {
        add(doc, doc.first.to, { from: value });
        price = value;
      }
    }
    let quiet = null; // satır düşürmemiş son Düzenle (kalemi değişen öncelikli)
    for (const act of steps) {
      const written = taken.get(act);
      if (!written.length) {
        if (act.edit.changed || !quiet?.edit.changed) quiet = act;
        continue;
      }
      for (const line of written) {
        own(line, doc, near(line.oldPrice, price) ? price : null);
        price = line.newPrice;
      }
      quiet = null;
    }
    if (quiet && doc.price > 0 && !near(doc.price, price) && !near(valueAt(quiet.to), price)) add(doc, quiet.to, { from: valueAt(quiet.to), price: doc.price, was: price });
  }
  const unknown = new Set(rows.filter(row => row.sourceId === null).map(row => row.id));
  return { owned: lines.filter(line => unknown.has(line.id)).map(line => ({ id: line.id, newPrice: line.newPrice, sourceId: line.sourceId ?? "", sourcePrice: line.sourcePrice, sourceWas: line.sourceWas })), added };
}

/**
 * Devri Yenile: düzeltme oturumunun geçmişi (session) ile yeni yıl dosyasının kendi satırları (january) yazıldıkları sırayla TEK geçmiş olur ve baştan yürütülür — hepsi tek dosyada yazılmış gibi.
 * start: ilk satırdan önceki fiyat; row.gap: kendi geçmişinde, satırı olmayan bir değişiklikten sonra gelen satır (oradan sürer). Dönüş: { rows, card }.
 */
export function mergePrices({ session, january, start }) {
  let value = start;
  const rows = byTime([...session, ...january]).map(row => {
    const oldPrice = row.gap ? row.oldPrice : value;
    value = takesPrice(oldPrice, row.sourceWas) ? (row.sourcePrice ?? row.newPrice) : oldPrice;
    return { ...row, oldPrice, newPrice: value };
  });
  return { rows, card: value };
}
const byTime = rows => rows.sort((a, b) => (a.changedAt < b.changedAt ? -1 : a.changedAt > b.changedAt ? 1 : 0)); // eşitlikte verilen sıra kalır

// ---------- Dosyadan okuma (schema: açık dosya ya da ona eklenmiş kopya) ----------
export const FIRST_ROW_SQL = "(source_was IS NULL OR source_was < 0)"; // belgenin ilk yazılışının satırı
export const priceRowsOf = (store, itemId, schema = "main") =>
  store.all(`SELECT id, old_price AS oldPrice, new_price AS newPrice, changed_at AS changedAt, source_id AS sourceId, source_price AS sourcePrice, source_was AS sourceWas FROM ${schema}.stock_price_history WHERE item_id = ? ORDER BY changed_at, id`, itemId);

/** Ürünün sahipsiz eski satırlarının sahipleri: belgeler stok hareketlerinden, anları denetim izinden (ownOldRows girdisi). Sahipsiz satır da alış da yoksa ikisi de boş. */
export function oldOwnersOf(store, itemId, schema = "main") {
  const known = new Set(store.all(`SELECT DISTINCT source_id AS id FROM ${schema}.stock_price_history WHERE item_id = ? AND source_id <> '' AND ${FIRST_ROW_SQL}`, itemId).map(row => row.id));
  const docs = new Map(); // aynı belgede iki kalem: fiyatlı olanların sonuncusu
  for (const move of store.all(
    `SELECT m.id, m.invoice_id AS invoiceId, m.qty, m.amount, m.unit_price AS unitPrice, COALESCE(NULLIF(i.issued_at, ''), m.created_at) AS since
       FROM ${schema}.stock_moves m LEFT JOIN ${schema}.invoices i ON i.id = m.invoice_id WHERE m.item_id = ? AND m.kind = 'in' AND m.reason = '' AND m.is_opening = 0 ORDER BY m.rowid`,
    itemId,
  )) {
    const id = move.invoiceId || move.id;
    const price = move.invoiceId ? (move.qty > 0 ? Math.round((move.amount / move.qty) * 10000) / 10000 : 0) : move.unitPrice;
    if (!known.has(id)) docs.set(id, { id, price: price || docs.get(id)?.price || 0, first: { from: move.since, to: new Date(Date.parse(move.since) + 5000).toISOString() }, edits: [] });
  }
  const rows = priceRowsOf(store, itemId, schema);
  if (!docs.size && !rows.some(row => row.sourceId === null)) return { owned: [], added: [] };
  const hands = [];
  for (const act of store.all(
    `SELECT type, entity_id AS id, created_at AS at, payload_json AS payload FROM ${schema}.audit_events
      WHERE entity_id IN (SELECT value FROM json_each(?)) AND type IN ('invoice.created', 'invoice.issued', 'invoice.edited', 'stock.in', 'stock.item.updated') ORDER BY rowid`,
    JSON.stringify([...docs.keys(), itemId]),
  )) {
    const doc = docs.get(act.id);
    let payload = {};
    try {
      payload = JSON.parse(act.payload) || {};
    } catch {
      // okunamayan iz: yalnız anı kullanılır
    }
    if (act.type === "stock.item.updated") hands.push(act.at);
    else if (act.type === "invoice.edited") doc?.edits.push({ at: act.at, changed: JSON.stringify(payload.before?.lines) !== JSON.stringify(payload.after?.lines) });
    else if (doc) {
      doc.first.to = act.at;
      if (act.type === "stock.in") doc.price = Number(payload.unitPrice) || 0; // Düzelt karta yazmaz: yazıldığı andaki fiyat
    }
  }
  const begin = store.get(`SELECT value FROM ${schema}.settings WHERE key = ?`, BEGIN_KEY)?.value || "";
  const card = Number(store.get(`SELECT unit_price AS price FROM ${schema}.stock_items WHERE id = ?`, itemId)?.price) || 0;
  const found = ownOldRows({ rows, docs: [...docs.values()], hands, card, begin });
  const changedAt = new Map(rows.map(row => [row.id, row.changedAt]));
  for (const row of found.owned) {
    if (row.sourceId) continue;
    const id = goneOwnerOf(store, itemId, changedAt.get(row.id), schema);
    if (id) Object.assign(row, { sourceId: id, sourcePrice: row.newPrice, sourceWas: VOID });
  }
  return found;
}

/** Dosyadaki belgelerin sahiplenmediği eski satırı yazan alış, 2.5.4 ve öncesinde iptal edilmiş / silinmişse ya da ürün belgesinden çıkarılmışsa onun kimliği; elle ve Excel'den yazılmışsa boş. */
function goneOwnerOf(store, itemId, at, schema) {
  const act = store.get(
    `SELECT type, entity_id AS id FROM ${schema}.audit_events WHERE created_at BETWEEN ?1 AND ?2
        AND type IN ('invoice.created', 'invoice.issued', 'invoice.edited', 'stock.in', 'stock.item.updated', 'stock.imported') ORDER BY created_at, rowid LIMIT 1`,
    at, new Date(Date.parse(at) + EDIT_MS).toISOString(),
  );
  const lastOf = types => store.get(`SELECT type FROM ${schema}.audit_events WHERE entity_id = ?1 AND type IN (SELECT value FROM json_each(?2)) ORDER BY rowid DESC LIMIT 1`, act.id, JSON.stringify(types))?.type;
  if (act?.type === "stock.in") return lastOf(["stock.move.deleted", "stock.move.restored"]) === "stock.move.deleted" ? act.id : "";
  if (!act?.type.startsWith("invoice.")) return "";
  const dropped = store.get(`SELECT 1 AS found FROM ${schema}.invoices i WHERE i.id = ?1 AND i.status = 'issued' AND NOT EXISTS (SELECT 1 FROM ${schema}.invoice_lines l WHERE l.invoice_id = i.id AND l.item_id = ?2)`, act.id, itemId);
  return dropped || lastOf(["invoice.cancelled"]) ? act.id : "";
}

/** Ürünün geçmişi, sahipsiz eski satırlar sahiplenmiş ve boşlukları işaretlenmiş olarak (dosyaya yazılmadan). */
export function ownedRowsOf(store, itemId, schema) {
  const { owned, added } = oldOwnersOf(store, itemId, schema);
  const owners = new Map(owned.map(row => [row.id, row]));
  const rows = byTime([...priceRowsOf(store, itemId, schema).map(row => ({ ...row, ...owners.get(row.id) })), ...added]);
  return rows.map((row, index) => ({ ...row, gap: index > 0 && !near(row.oldPrice, rows[index - 1].newPrice) }));
}
