import re
K='/root/destek-ortam/ana-yk/gunluk-255/'
def deg(yol, parcalar):
    s=open(K+yol,encoding='utf-8').read()
    for a,b in parcalar:
        assert s.count(a)==1, (yol, s.count(a), a[:120])
        s=s.replace(a,b)
    open(K+yol,'w',encoding='utf-8').write(s)
# hesap: gizli ikinci yazım
deg('server/lib/stock-price.mjs',[(
"""  lines.forEach((line, index) => {
    if (line.sourceId === null) line.newPrice = lines[index + 1]?.oldPrice ?? (index + 1 < lines.length ? line.newPrice : card);
  });
""",
"""  lines.forEach((line, index) => {
    if (line.sourceId === null) line.newPrice = index + 1 < lines.length ? lines[index + 1].oldPrice : card;
  });
""")])
# göç 69
deg('server/lib/migrations.mjs',[(
"""      //   devir_history: devrin borç sırası geçmişi, cari başına yıl satırı; yalnız devir yazar (year = devredilen yıl; satırın günü yeni yılın ilk günüdür — plan-reader DEVIR_TABLE_CLASSES).
""",
"""      //   devir_history: devrin borç sırası geçmişi, cari başına yıl satırı; yalnız devir yazar (year = devredilen yıl; satırın günü yeni yılın ilk günüdür — plan-reader DEVIR_TABLE_CLASSES).
      //   stock_price_history.source_*: fiyat satırının sahibi (kural ve değerler lib/stock-price.mjs); NULL = 2.5.4 ve öncesinin satırı, tetikleyicinin satırı '' (elle / Excel).
"""),(
"""            PRIMARY KEY (account_id, year)
          );
        `);
      });
    },
  },
];
""",
"""            PRIMARY KEY (account_id, year)
          );
        `);
        if (table("stock_price_history")) {
          addColumn(store, "stock_price_history", "source_id", "TEXT");
          addColumn(store, "stock_price_history", "source_price", "REAL");
          addColumn(store, "stock_price_history", "source_was", "REAL");
          if (store.get("SELECT 1 AS found FROM sqlite_master WHERE type = 'trigger' AND name = 'trg_stock_price_history'")) {
            store.exec(`
              DROP TRIGGER trg_stock_price_history;
              CREATE TRIGGER trg_stock_price_history AFTER UPDATE OF unit_price ON stock_items
              WHEN OLD.unit_price IS NOT NEW.unit_price AND NEW.updated_at IS NOT OLD.updated_at
              BEGIN
                INSERT INTO stock_price_history (item_id, old_price, new_price, changed_at, source_id) VALUES (NEW.id, OLD.unit_price, NEW.unit_price, COALESCE(NEW.updated_at, ''), '');
              END;
            `);
          }
        }
      });
    },
  },
];
"""),(
"""    name: "v2.5.5 Gider Ödemesi, iptalin ters kaydı ve Değersiz Alacak KDV payının alanları; devrin borç sırası geçmişi (devir_history; yalnız ekleyici)",
""",
"""    name: "v2.5.5 Gider Ödemesi, iptalin ters kaydı ve Değersiz Alacak KDV payının alanları; fiyat geçmişinin sahibi; devrin borç sırası geçmişi (devir_history; yalnız ekleyici)",
""")])
# stok
deg('server/routes/stock.mjs',[(
"import { replayPrices } from \"../lib/stock-price.mjs\";",
"import { NEVER, ownOldRows, replayPrices, takesPrice } from \"../lib/stock-price.mjs\";"),
("""      // Alımda birim fiyat verildiyse ürünün son birim fiyatı güncellenir (stok değeri güncel kalsın).
      if (input.kind === "in" && input.reason !== "return" && input.unitPrice > 0 && canUser(user, "stock.manage")) store.run("UPDATE stock_items SET unit_price = ?, updated_at = ? WHERE id = ?", input.unitPrice, now(), item.id);
""",
"""      // Alımda birim fiyat verildiyse ürünün son birim fiyatı güncellenir (stok değeri güncel kalsın).
      if (input.kind === "in" && input.reason !== "return") invoiceStock.takePrice(item.id, { sourceId: moveId, price: canUser(user, "stock.manage") ? input.unitPrice : 0 });
"""),
("""        k7.capture();
        store.run("DELETE FROM stock_moves WHERE id = ?", previous.id);
        accountId = accounts()?.stockEntry ? accounts().stockEntry.remove(previous.id) : "";
""",
"""        k7.capture();
        // 2.5.5 G4: silinen alış girişinin yazdığı Alış Fiyatı geri alınır (geri yüklenince döner — restoreMove).
        if (previous.kind === "in" && !previous.reason && !previous.isOpening) invoiceStock.dropPrice(item.id, { user, sourceId: previous.id });
        store.run("DELETE FROM stock_moves WHERE id = ?", previous.id);
        accountId = accounts()?.stockEntry ? accounts().stockEntry.remove(previous.id) : "";
"""),
("""        // 2.5.5 G4: silinen alış girişinin yazdığı Alış Fiyatı geri alınır (yazan yolla aynı koşul); geri yüklemede yeniden yazılsın diye Silinenler kaydında durur.
        const bought = previous.kind === "in" && !previous.reason && !previous.isOpening && previous.unitPrice > 0 && canUser(user, "stock.manage");
        const cardPrice = bought ? invoiceStock.restorePrice(item.id, { user, price: previous.unitPrice, since: previous.createdAt }) : null;
""",""),
("payload: { ...previous, itemId: item.id, itemName: item.name, unit: item.unit, ...(cardPrice ? { cardPrice } : {}) }, user });","payload: { ...previous, itemId: item.id, itemName: item.name, unit: item.unit }, user });"),
("""    add(user, { itemId, kind, qty, unitPrice, amount, date, note, reason = "", invoiceId, force = false, unitCost = 0 }) {
""",
"""    // cardPrice: alış kaleminin karta yazacağı fiyat { price, was } (takePrice); null: yazılmaz.
    add(user, { itemId, kind, qty, unitPrice, amount, date, note, reason = "", invoiceId, force = false, cardPrice = null }) {
"""),
("""      if (kind === "in" && reason === "" && unitCost > 0) store.run("UPDATE stock_items SET unit_price = ?, updated_at = ? WHERE id = ?", Math.round(unitCost * 10000) / 10000, now(), item.id);
      return id;
""",
"""      if (cardPrice) this.takePrice(item.id, { ...cardPrice, sourceId: invoiceId });
      return id;
"""),
("""        // 2.5.5 G4: silinirken geri alınan Alış Fiyatı, kart o günden beri elle değişmediyse olağan fiyat değişikliği olarak yeniden yazılır.
        if (payload.cardPrice && Math.abs(Number(store.get("SELECT unit_price AS price FROM stock_items WHERE id = ?", item.id).price) - payload.cardPrice.to) < 0.005) store.run("UPDATE stock_items SET unit_price = ?, updated_at = ? WHERE id = ?", payload.cardPrice.from, now(), item.id);
""",
"""        // 2.5.5 G4: silinirken geçmişten çıkan Alış Fiyatı kendi yerine döner (sonraki alış ve elle verilen fiyat korunur).
        invoiceStock.returnPrice(item.id, { user, sourceId: entry.ref });
"""),
])
s=open(K+'server/routes/stock.mjs',encoding='utf-8').read()
a=s.index("    priceHistoryStart: () => store.get(")
b=s.index("    publish: (user, itemIds) => itemIds.forEach(")
yeni='''    // ---------- Alış Fiyatı ve geçmişi (2.5.5 G4; kural lib/stock-price.mjs) ----------
    /** Alışın fiyatı karta ve geçmişe yazılır. was: Düzenle'de belgenin önceki fiyatı; ilk yazılışta null. Fiyatsız ya da yetkisiz giriş karta geçmez, satırı yine yazılır (alış geçmişte görünsün). */
    takePrice(itemId, { sourceId, price, was = null }) {
      const card = cardPriceOf(itemId);
      const rule = was === null && !(price > 0) ? NEVER : was;
      const taken = takesPrice(card, rule);
      const next = taken ? Math.round(price * 10000) / 10000 : card;
      store.run("INSERT INTO stock_price_history (item_id, old_price, new_price, changed_at, source_id, source_price, source_was) VALUES (?, ?, ?, ?, ?, ?, ?)", itemId, card, next, now(), sourceId, Math.round(price * 10000) / 10000, rule);
      if (taken) setCardPrice(itemId, next);
    },
    /** Silinen / iptal edilen alışın (Düzenle'de belgeden çıkarılan ürünün) fiyatı geri alınır. Alış silinmeden ÖNCE, aynı işlemde çağrılır. */
    dropPrice(itemId, { user, sourceId }) {
      this.settlePrices(itemId, sourceId);
      const rows = priceRows(itemId);
      const removed = new Set(rows.filter(row => row.sourceId === sourceId).map(row => row.id));
      if (removed.size) replay(itemId, rows, { user, sourceId, removed });
    },
    /** Silinenler'den dönen stok girişinin fiyatı geçmişteki yerine döner. */
    returnPrice(itemId, { user, sourceId }) {
      const returned = new Set(store.all("SELECT id FROM stock_price_history WHERE item_id = '' AND source_id = ?", sourceId).map(row => row.id));
      if (!returned.size) return;
      for (const id of returned) store.run("UPDATE stock_price_history SET item_id = ? WHERE id = ?", itemId, id);
      replay(itemId, priceRows(itemId), { user, sourceId, returned });
    },
    /** 2.5.4 ve öncesinde yazılmış alışın ilk değişikliğinden önce: ürünün eski fiyat satırlarına sahipleri yazılır (ürün başına bir kez). */
    settlePrices(itemId, sourceId) {
      const FIRST = "source_was IS NULL OR source_was < 0";
      if (store.get(`SELECT 1 AS found FROM stock_price_history WHERE item_id = ? AND source_id = ? AND (${FIRST})`, itemId, sourceId)) return;
      const known = new Set(store.all(`SELECT DISTINCT source_id AS id FROM stock_price_history WHERE item_id = ? AND source_id <> '' AND (${FIRST})`, itemId).map(row => row.id));
      const docs = new Map(); // aynı belgede iki kalem: sonuncusu
      for (const move of store.all("SELECT m.id, m.invoice_id AS invoiceId, m.qty, m.amount, m.unit_price AS unitPrice, COALESCE(NULLIF(i.issued_at, ''), m.created_at) AS since FROM stock_moves m LEFT JOIN invoices i ON i.id = m.invoice_id WHERE m.item_id = ? AND m.kind = 'in' AND m.reason = '' AND m.is_opening = 0 ORDER BY m.rowid", itemId)) {
        const id = move.invoiceId || move.id;
        if (!known.has(id)) docs.set(id, { id, price: move.invoiceId ? (move.qty > 0 ? Math.round((move.amount / move.qty) * 10000) / 10000 : 0) : move.unitPrice, first: { from: move.since, to: new Date(Date.parse(move.since) + 5000).toISOString() }, edits: [] });
      }
      if (!docs.size) return;
      const hands = [];
      for (const act of store.all("SELECT type, entity_id AS id, created_at AS at, payload_json AS payload FROM audit_events WHERE entity_id IN (SELECT value FROM json_each(?)) AND type IN ('invoice.created', 'invoice.issued', 'invoice.edited', 'stock.in', 'stock.item.updated') ORDER BY rowid", JSON.stringify([...docs.keys(), itemId]))) {
        const doc = docs.get(act.id);
        const payload = parseJson(act.payload, {});
        if (act.type === "stock.item.updated") hands.push(act.at);
        else if (act.type === "invoice.edited") doc?.edits.push({ at: act.at, changed: JSON.stringify(payload.before?.lines) !== JSON.stringify(payload.after?.lines) });
        else if (doc) {
          doc.first.to = act.at;
          if (act.type === "stock.in") doc.price = Number(payload.unitPrice) || 0; // Düzelt karta yazmaz: yazıldığı andaki fiyat
        }
      }
      const begin = store.get("SELECT MIN(changed_at) AS at FROM stock_price_history WHERE changed_at <> ''")?.at || "";
      const { owned, added } = ownOldRows({ rows: priceRows(itemId), docs: [...docs.values()], hands, card: cardPriceOf(itemId), begin });
      for (const row of owned) store.run("UPDATE stock_price_history SET new_price = ?, source_id = ?, source_price = ?, source_was = ? WHERE id = ?", row.newPrice, row.sourceId, row.sourcePrice, row.sourceWas, row.id);
      for (const row of added) store.run("INSERT INTO stock_price_history (item_id, old_price, new_price, changed_at, source_id, source_price, source_was) VALUES (?, ?, ?, ?, ?, ?, ?)", itemId, row.oldPrice, row.newPrice, row.changedAt, row.sourceId, row.sourcePrice, row.sourceWas);
    },
'''
s=s[:a]+yeni+s[b:]
isaret="  const invoiceStock = {\n    itemFor(itemId) {"
assert s.count(isaret)==1
s=s.replace(isaret,'''  const cardPriceOf = itemId => Number(store.get("SELECT unit_price AS price FROM stock_items WHERE id = ?", itemId)?.price) || 0;
  const priceRows = itemId => store.all("SELECT id, old_price AS oldPrice, new_price AS newPrice, changed_at AS changedAt, source_id AS sourceId, source_price AS sourcePrice, source_was AS sourceWas FROM stock_price_history WHERE item_id = ? ORDER BY changed_at, id", itemId);
  // İki deyim: fiyat değişirken updated_at aynı kalır (geçmişin tetikleyicisi satır yazmaz, satırı çağıran yazar); sonra kartın sürümü ilerler (açık ürün kartının denetimi görsün).
  function setCardPrice(itemId, price) {
    store.run("UPDATE stock_items SET unit_price = ? WHERE id = ?", price, itemId);
    store.run("UPDATE stock_items SET updated_at = ? WHERE id = ?", now(), itemId);
  }
  /** Geçmiş, çıkan ya da dönen satırlarla yeniden yürütülür; çıkan satır üründen ayrılır (item_id ''), silinmez. */
  function replay(itemId, rows, { user, sourceId, removed = new Set(), returned = new Set() }) {
    const from = cardPriceOf(itemId);
    const { updates, card } = replayPrices(rows, { removed, returned, card: from });
    for (const row of updates) store.run("UPDATE stock_price_history SET old_price = ?, new_price = ? WHERE id = ?", row.oldPrice, row.newPrice, row.id);
    for (const id of removed) store.run("UPDATE stock_price_history SET item_id = '' WHERE id = ?", id);
    if (card === from) return;
    setCardPrice(itemId, card);
    audit(user, "stock.price.restored", itemId, { from, to: card, sourceId });
  }
'''+isaret)
open(K+'server/routes/stock.mjs','w',encoding='utf-8').write(s)
# fatura
deg('server/routes/invoices.mjs',[(
"""  // 2.5.4: Düzenle yeni bir alış değildir — kartın Alış Fiyatı yalnız bu faturadaki fiyat değiştiyse ve kart hâlâ bu faturanın fiyatını taşıyorsa yenilenir (0: yazılmaz). Eski alış açılıp
  // kaydedilince sonraki alışın ya da elle yazılanın yerine eski fiyat geçiyordu. Faturaya yeni eklenen ürün yeni alış sayılır.
  function editedCardPrice(itemId, price, last, previous) {
    if (!last) return 0;
    if (!previous) return price;
    const card = Number(stock().invoiceStock.itemFor(itemId).unitPrice) || 0;
    return price !== previous.price && Math.abs(card - previous.price) < 0.005 ? price : 0;
  }
""",
"""  // 2.5.4: Düzenle yeni bir alış değildir — kartın Alış Fiyatı yalnız bu faturadaki fiyat değiştiyse ve kart hâlâ bu faturanın önceki fiyatını (was) taşıyorsa yenilenir. Eski alış açılıp
  // kaydedilince sonraki alışın ya da elle yazılanın yerine eski fiyat geçiyordu. Faturaya yeni eklenen ürün yeni alış sayılır. Dönüş: invoiceStock.takePrice girdisi ya da null.
  const cardPriceFor = (price, previous) => (!previous ? { price } : price > 0 && price !== previous.price ? { price, was: previous.price } : null);
"""),
("""            // 2.5.5 G4: aynı ürün iki kalemdeyse fiyatı yalnız sonuncusu yazar (iki yazım aynı milisaniyeye düşünce fiyat geçmişine ikincisi girmiyordu).
            unitCost: doc.kind !== "purchase" ? 0 : edit ? editedCardPrice(input.itemId, cardPriceOf(line.net, doc.rate, line.qty), index === lastLineOf.get(input.itemId), recorded.get(input.itemId)) : index === lastLineOf.get(input.itemId) ? tryNet / 100 / line.qty : 0,
""",
"""            // 2.5.5 G4: aynı ürün iki kalemdeyse fiyatı yalnız sonuncusu yazar.
            cardPrice: doc.kind === "purchase" && index === lastLineOf.get(input.itemId) ? cardPriceFor(cardPriceOf(line.net, doc.rate, line.qty), recorded.get(input.itemId)) : null,
"""),
("""      // 2.5.5 G4: Düzenle ile alıştan çıkarılan ürünün Alış Fiyatı geri alınır (an: belgenin ilk kaydı — hareketler Düzenle'de yeniden yazılır).
      if (edit && doc.kind === "purchase") {
        const kept = new Set(doc.lines.map(line => line.itemId));
        restoreCardPrices(user, new Map([...recorded].filter(([itemId]) => !kept.has(itemId)).map(([itemId, item]) => [itemId, item.price])), edit.issuedAt);
      }
""",
"""      // 2.5.5 G4: Düzenle ile alıştan çıkarılan ürünün Alış Fiyatı geri alınır.
      if (edit && doc.kind === "purchase") {
        const kept = new Set(doc.lines.map(line => line.itemId));
        for (const itemId of recorded.keys()) if (!kept.has(itemId)) stock().invoiceStock.dropPrice(itemId, { user, sourceId: invoiceId });
      }
"""),
("""  // 2.5.5 G4: alıştan çıkan ürünlerin (ürün → alışın kart fiyatı) Alış Fiyatı geri alınır; fiyat geçmişinin ilk anı belge başına bir kez okunur.
  function restoreCardPrices(user, prices, since) {
    const oldest = prices.size ? stock().invoiceStock.priceHistoryStart() : "";
    for (const [itemId, price] of prices) if (price > 0) stock().invoiceStock.restorePrice(itemId, { user, price, since, oldest });
  }
""",""),
("""    for (const itemId of stock()?.invoiceStock ? stock().invoiceStock.removeFor(invoice.id, { force: edit || force.stock === true }) : []) touched.items.add(itemId);
    // 2.5.5 G4 (S-255-18 = A): silinen / iptal edilen alışın yazdığı Alış Fiyatı geri alınır (Düzenle'de writeIssued).
    if (!edit && invoice.kind === "purchase") {
      const prices = new Map(linesOf(invoice.id).filter(line => line.itemId && line.goods).map(line => [line.itemId, cardPriceOf(Math.round(line.net * 100), invoice.rate, line.qty)]));
      restoreCardPrices(user, prices, invoice.issuedAt);
    }
""",
"""    // 2.5.5 G4 (S-255-18 = A): silinen / iptal edilen alışın yazdığı Alış Fiyatı geri alınır. Düzenle'de belgenin eski fiyat satırları (2.5.4 ve öncesi) sahibini bulur; gerisi writeIssued'da.
    if (invoice.kind === "purchase" && stock()?.invoiceStock) {
      for (const itemId of new Set(linesOf(invoice.id).filter(line => line.itemId && line.goods).map(line => line.itemId))) {
        if (edit) stock().invoiceStock.settlePrices(itemId, invoice.id);
        else stock().invoiceStock.dropPrice(itemId, { user, sourceId: invoice.id });
      }
    }
    for (const itemId of stock()?.invoiceStock ? stock().invoiceStock.removeFor(invoice.id, { force: edit || force.stock === true }) : []) touched.items.add(itemId);
"""),
])
print('tamam')
