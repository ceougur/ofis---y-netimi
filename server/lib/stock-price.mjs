// 2.5.5 G4 (S-255-18 = A): ürün kartının Alış Fiyatı'nı alış yazar; alış silinince ya da iptal edilince fiyat, o belge HİÇ YAZILMAMIŞ GİBİ geri döner. Bunun için her alış fiyat geçmişine
// (stock_price_history) kendi satırını yazar: sahibi, fiyatı ve yazılış biçimi (göç 69). Silinen belgenin satırları geçmişten çıkar, kalanlar baştan yürütülür. Geçmişi yıl sonu devri de okur
// (kesim günündeki fiyat — lib/devir/plan-reader.mjs cutPricesOf). Yalnız hesap; okuma ve yazma routes/stock.mjs invoiceStock ve lib/devir/renew.mjs renewCardPrices.
//
// Satır: { id, oldPrice, newPrice, changedAt, sourceId, sourcePrice, sourceWas }, sıra (changedAt, id).
//   sourceId: fatura ya da stok girişi · '' = elle / Excel · null = 2.5.4 ve öncesi, sahibi yazılmamış (ownOldRows bulur)
//   sourceWas: null = ilk yazılış, karta her zaman geçer · 0 ve üstü = Düzenle, belgenin önceki fiyatı: yalnız kart hâlâ onu taşıyorsa geçer · NEVER = karta yazmayan giriş (fiyatsız / yetkisiz)

export const NEVER = -1;
const EDIT_MS = 10_000; // Düzenle'nin yazımı, izinden en çok bu kadar önce başlar
export const near = (a, b) => Math.abs((Number(a) || 0) - (Number(b) || 0)) < 0.005;

/** Belgenin fiyatı karta geçer mi (canlı yazım ile yeniden yürütme aynı kuralı okur). 2.5.4: Düzenle yeni bir alış değildir. */
export const takesPrice = (card, was) => was === null || (was >= 0 && near(card, was));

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
 * işlemindir; satırı olmayan alış ve Düzenle kendi anına satır alır. Fiyat geçmişi başlamadan (begin; 2.5.2) yazılmış alışların kartı sırayla yazdığı varsayılır.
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
