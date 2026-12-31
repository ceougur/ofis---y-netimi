p='kopya/server/lib/stock-price.mjs'; s=open(p).read()
old='''  if (saved.K === K) for (const [itemId, price] of Object.entries(saved.prices)) out.set(itemId, price);
  return out;
}
/**
 * Map(ürün → K günü sonundaki'''
assert s.count(old)==1
s=s.replace(old,'''  // Kesim gününden sonra Silinenler'den dönen giriş hiç silinmemiş sayılır: K'ye kadar karta son yazan oysa o günün fiyatı onundur.
  for (const move of restoredAfter(store, K)) {
    const written = writtenPrice(store, move.itemId, contextOf(store), { until: K, fallen: fallen.get(move.itemId) || [] });
    if (written?.id === move.id) out.set(move.itemId, written.price);
  }
'''+old)
old2='''/** O günkü fiyatı düşmüş bir belgeden gelen ürünler'''
assert s.count(old2)==1
s=s.replace(old2,'''// K gününden sonra geri yüklenmiş, K'ye kadar yazılmış girişler.
const restoredAfter = (store, K) => all(
  store,
  `SELECT DISTINCT m.id, m.item_id AS itemId, m.created_at AS at, m.unit_price AS price FROM audit_events e JOIN stock_moves m ON m.id = e.entity_id
    WHERE e.type = 'stock.move.restored' AND e.created_at >= ? AND m.kind = 'in' AND m.reason = '' AND m.unit_price > 0`, dayAfterOf(K),
).filter(move => localDayOf(move.at) <= K);
'''+old2)
old3='''    else if (context.history && store.get("SELECT 1 AS found FROM stock_price_history'''
assert s.count(old3)==1
s=s.replace(old3,'''    else if (restoredAfter(store, K).some(move => move.id === last.id)) out.late[itemId] = { at: since, price: last.price };
'''+old3)
open(p,'w').write(s)
