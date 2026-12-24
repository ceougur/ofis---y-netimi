import re
K='/root/destek-ortam/ana-yk/gunluk-255/'
def oku(p): return open(K+p,encoding='utf-8').read()
def yaz(p,s): open(K+p,'w',encoding='utf-8').write(s)
def degis(s,a,b,n=1):
    assert s.count(a)==n,(s.count(a),a[:90])
    return s.replace(a,b)

# ---- lib/stock-price.mjs
p='server/lib/stock-price.mjs'; s=oku(p)
s=degis(s,"(kesim günündeki fiyat — lib/devir/plan-reader.mjs cutPricesOf). Yalnız hesap; okuma ve yazma routes/stock.mjs invoiceStock ve lib/devir/renew.mjs renewCardPrices.",
 "(kesim günündeki fiyat — lib/devir/plan-reader.mjs cutPricesOf). Bu modül dosyaya yazmaz: canlı yazım routes/stock.mjs invoiceStock, Devri Yenile lib/devir/renew.mjs mergeCardPrices.")
s=s.rstrip('\n')+'''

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

/** Ürünün sahipsiz eski satırlarının sahipleri: belgeler stok hareketlerinden, anları denetim izinden (ownOldRows girdisi). Sahipsiz alış yoksa ikisi de boş. */
export function oldOwnersOf(store, itemId, schema = "main") {
  const known = new Set(store.all(`SELECT DISTINCT source_id AS id FROM ${schema}.stock_price_history WHERE item_id = ? AND source_id <> '' AND ${FIRST_ROW_SQL}`, itemId).map(row => row.id));
  const docs = new Map(); // aynı belgede iki kalem: sonuncusu
  for (const move of store.all(
    `SELECT m.id, m.invoice_id AS invoiceId, m.qty, m.amount, m.unit_price AS unitPrice, COALESCE(NULLIF(i.issued_at, ''), m.created_at) AS since
       FROM ${schema}.stock_moves m LEFT JOIN ${schema}.invoices i ON i.id = m.invoice_id WHERE m.item_id = ? AND m.kind = 'in' AND m.reason = '' AND m.is_opening = 0 ORDER BY m.rowid`,
    itemId,
  )) {
    const id = move.invoiceId || move.id;
    const price = move.invoiceId ? (move.qty > 0 ? Math.round((move.amount / move.qty) * 10000) / 10000 : 0) : move.unitPrice;
    if (!known.has(id)) docs.set(id, { id, price, first: { from: move.since, to: new Date(Date.parse(move.since) + 5000).toISOString() }, edits: [] });
  }
  if (!docs.size) return { owned: [], added: [] };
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
  const begin = store.get(`SELECT MIN(changed_at) AS at FROM ${schema}.stock_price_history WHERE changed_at <> ''`)?.at || "";
  const card = Number(store.get(`SELECT unit_price AS price FROM ${schema}.stock_items WHERE id = ?`, itemId)?.price) || 0;
  return ownOldRows({ rows: priceRowsOf(store, itemId, schema), docs: [...docs.values()], hands, card, begin });
}

/** Ürünün geçmişi, sahipsiz eski satırlar sahiplenmiş ve boşlukları işaretlenmiş olarak (dosyaya yazılmadan). */
export function ownedRowsOf(store, itemId, schema) {
  const { owned, added } = oldOwnersOf(store, itemId, schema);
  const owners = new Map(owned.map(row => [row.id, row]));
  const rows = byTime([...priceRowsOf(store, itemId, schema).map(row => ({ ...row, ...owners.get(row.id) })), ...added]);
  return rows.map((row, index) => ({ ...row, gap: index > 0 && !near(row.oldPrice, rows[index - 1].newPrice) }));
}
'''
yaz(p,s)

# ---- routes/stock.mjs
p='server/routes/stock.mjs'; s=oku(p)
s=degis(s,'import { NEVER, ownOldRows, replayPrices, takesPrice } from "../lib/stock-price.mjs";','import { FIRST_ROW_SQL, NEVER, oldOwnersOf, priceRowsOf, replayPrices, takesPrice } from "../lib/stock-price.mjs";')
i=s.index("  const priceRows = itemId => store.all("); j=s.index("\n",i)+1
s=s[:i]+s[j:]
s=s.replace("priceRows(itemId)","priceRowsOf(store, itemId)")
i=s.index('      const FIRST = "source_was IS NULL OR source_was < 0";'); j=s.index("      for (const row of owned) store.run(")
s=s[:i]+'''      if (store.get(`SELECT 1 AS found FROM stock_price_history WHERE item_id = ? AND source_id = ? AND ${FIRST_ROW_SQL}`, itemId, sourceId)) return;
      const { owned, added } = oldOwnersOf(store, itemId);
'''+s[j:]
yaz(p,s)

# ---- lib/devir/renew.mjs
p='server/lib/devir/renew.mjs'; s=oku(p)
s=degis(s,'import { invoiceItemKey, invoiceShareKey } from "./doubtful-piece.mjs";\n','import { invoiceItemKey, invoiceShareKey } from "./doubtful-piece.mjs";\nimport { mergePrices, near, ownedRowsOf, priceRowsOf } from "../stock-price.mjs";\n')
s=degis(s,"ürün fiyat geçmişi (kartı izler; K'deki fiyat geçmişten okunur)","ürün fiyat geçmişi (kartı izler; K'deki fiyat geçmişten okunur; kendi birleşimi var — mergeCardPrices)")
s=degis(s,'''const sameRow = (store, table, key, cols) => {''','''// Kartın Alış Fiyatı'nı alışlar yazar (S-255-18 = A): genel karşılaştırmaya ve yazmaya girmez, geçmişiyle birleşir (mergeCardPrices).
const OWN_MERGE = Object.freeze({ stock_items: ["unit_price"] });
/**
 * Ürün kartının Alış Fiyatı: oturumda düzeltilen / iptal edilen eski alış ile yeni yılda girilen alış TEK geçmişte, yazıldıkları sırayla yeniden yürür — hepsi devredilmemiş dosyada yazılmış gibi.
 * Kesim gününe kadarki alışlar oturumdan (`s`), sonrakiler yeni yıl dosyasından okunur. Fiyat oturumda ELLE değiştirildiyse ve yeni yılda da değiştiyse öbür kart alanları gibi DURUR.
 */
function mergeCardPrices(store, K, clash) {
  const lines = schema => `SELECT item_id AS id, changed_at, old_price, new_price FROM ${schema}.stock_price_history`;
  const items = store.all(`SELECT id FROM (${lines("s")} EXCEPT ${lines("b")}) UNION SELECT id FROM (${lines("b")} EXCEPT ${lines("s")})
    UNION SELECT x.id FROM s.stock_items x JOIN b.stock_items y ON y.id = x.id WHERE x.unit_price IS NOT y.unit_price`).map(row => row.id);
  let merged = 0;
  for (const id of items) {
    const [live, base, fixed] = ["main", "b", "s"].map(schema => store.get(`SELECT unit_price AS price FROM ${schema}.stock_items WHERE id = ?`, id));
    if (!live || !fixed) continue; // çıkarılmış satır (item_id '') ya da yeni yılda olmayan ürün
    const session = ownedRowsOf(store, id, "s");
    const own = ownedRowsOf(store, id, "main");
    const shared = new Set(priceRowsOf(store, id, "b").map(row => row.changedAt));
    if (base && live.price !== base.price && session.some(row => row.sourceId === "" && !shared.has(row.changedAt))) {
      clash.push({ tablo: "stock_items", satir: id, neden: "iki-yerde-degisti" });
      continue;
    }
    for (const row of session) shared.add(row.changedAt);
    // Devirden önce girilmiş, kesim gününden sonraki tarihli alış yeni yılda silindiyse satırı gelmez.
    const source = alias => `COALESCE(NULLIF(${alias}.invoice_id, ''), ${alias}.id)`;
    const gone = new Set(store.all(
      `SELECT DISTINCT ${source("m")} AS id FROM s.stock_moves m WHERE m.item_id = ?1 AND m.kind = 'in' AND m.date > ?2 AND NOT EXISTS (SELECT 1 FROM main.stock_moves x WHERE x.item_id = ?1 AND x.kind = 'in' AND ${source("x")} = ${source("m")})`, id, K,
    ).map(row => row.id));
    const { rows, card } = mergePrices({ session: session.filter(row => !gone.has(row.sourceId)), january: own.filter(row => !shared.has(row.changedAt)), start: session[0]?.oldPrice ?? fixed.price });
    store.run("DELETE FROM main.stock_price_history WHERE item_id = ?", id);
    for (const row of rows) store.run("INSERT INTO main.stock_price_history (item_id, old_price, new_price, changed_at, source_id, source_price, source_was) VALUES (?, ?, ?, ?, ?, ?, ?)", id, row.oldPrice, row.newPrice, row.changedAt, row.sourceId, row.sourcePrice, row.sourceWas);
    // Kart kendi geçmişinin sonunu taşımıyorsa ona dokunulmaz. updated_at aynı kalır: tetikleyici ikinci bir satır yazmaz.
    if (near(live.price, own.at(-1)?.newPrice ?? base?.price ?? live.price)) store.run("UPDATE main.stock_items SET unit_price = ? WHERE id = ?", card, id);
    merged += 1;
  }
  return merged;
}

const sameRow = (store, table, key, cols) => {''')
s=degis(s,'''    const skip = new Set(DEVIR_TOUCHED[table] || []);
    const written = cols.filter(col => !skip.has(col));
    const compare = contentCols(table, written);
    const list = cols.map(col => `"${col}"`).join(", ");''','''    const skip = new Set([...(DEVIR_TOUCHED[table] || []), ...(OWN_MERGE[table] || [])]);
    const written = cols.filter(col => !skip.has(col));
    const compare = contentCols(table, written);
    const list = cols.map(col => `"${col}"`).join(", ");''')
s=degis(s,'''  if (clash.length) nedenler.push({ kod: "yenile-iki-yerde",''','''  if (has(store, "stock_items") && has(store, "stock_price_history")) out.alisFiyati = mergeCardPrices(store, K, clash);
  if (clash.length) nedenler.push({ kod: "yenile-iki-yerde",''')
yaz(p,s)
print('tamam')
