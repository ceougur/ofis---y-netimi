// 2.5.5 G4 (S-255-18 = A): silinen / iptal edilen alışın fiyatı. Kartın Alış Fiyatı'nı alış yazar; alış silinince fiyat geçmişi (stock_price_history) o belge HİÇ YAZILMAMIŞ GİBİ
// yeniden yürütülür ve kart ona göre döner. Geçmiş de düzelir: yıl sonu devri kesim günündeki fiyatı ondan okur (lib/devir/plan-reader.mjs cutPricesOf).
// Yalnız hesap (veri tabanı yok); okuma ve yazma routes/stock.mjs invoiceStock.restorePrice.

const WINDOW_MS = 5000; // alışın fiyat satırı alışla aynı işlemde, birkaç ms sonra yazılır
const near = (a, b) => Math.abs((Number(a) || 0) - (Number(b) || 0)) < 0.005;
const time = value => Date.parse(value) || 0;

/**
 * rows: ürünün `since` ve sonrasındaki fiyat satırları, sırayla ({ id, oldPrice, newPrice, changedAt }).
 * purchases: ürünün KALAN, fiyatı olan alışları ({ at, price }); açılış ve devir satırı hariç.
 * price, since: silinen alışın kart fiyatı ve yazıldığı an. card: kartın bugünkü fiyatı. oldest: fiyat geçmişinin (bütün ürünler) ilk anı.
 * Dönüş: { updates: [{ id, oldPrice, newPrice }], inserts: [{ oldPrice, newPrice, changedAt }], card } — geri alınacak bir şey yoksa null.
 */
export function replayPrices({ rows, purchases, price, since, card, oldest = "" }) {
  const start = time(since);
  const lines = rows.map(row => ({ ...row, at: time(row.changedAt) }));
  const buys = purchases.map(buy => ({ ...buy, ms: time(buy.at) })).sort((a, b) => a.ms - b.ms);
  const buyTimes = [start, ...buys.map(buy => buy.ms)];
  // Satır bu alışın mı: alıştan hemen sonra ve arada ürünün başka alışı yazılmamış.
  const together = (line, at) => line.at >= at && line.at - at <= WINDOW_MS && !buyTimes.some(other => other > at && other <= line.at);
  const others = new Set(lines.filter(line => buys.some(buy => together(line, buy.ms))));
  const first = lines.length ? lines[0].oldPrice : card;
  const last = lines.length ? lines.at(-1).newPrice : card;

  // (a) Belge yazılmadan önceki fiyat.
  const ownFirst = lines.length > 0 && together(lines[0], start);
  let value;
  if (ownFirst || (oldest && time(oldest) <= start + WINDOW_MS)) {
    if (!lines.length) return null; // belge fiyatı değiştirmemiş
    value = first;
  } else {
    // Belge fiyat geçmişinden eski: ondan önceki son alışın fiyatı.
    if (!near(first, price)) return null;
    const before = buys.filter(buy => buy.ms < start).at(-1);
    if (!before) return null;
    value = before.price;
  }

  // (b) Belgenin kendi satırları (yazılışı ve Düzenle'leri).
  const own = new Set(ownFirst ? [lines[0]] : []);
  let mark = -1;
  for (let index = ownFirst ? 1 : 0; index < lines.length; index += 1) {
    if (others.has(lines[index])) {
      if (ownFirst) break;
      continue;
    }
    if (near(lines[index].newPrice, price) && !near(lines[index].oldPrice, lines[index].newPrice)) mark = index;
  }
  if (mark >= 0) for (const line of ownFirst ? lines.slice(0, mark + 1) : [lines[mark]]) own.add(line);

  // (c) Fiyatı o anki çizgiyle aynı olduğu için satır düşürmemiş sonraki alışlar da olaydır.
  const lineAt = at => lines.filter(line => line.at <= at).at(-1)?.newPrice ?? first;
  const silent = buys.filter(buy => buy.ms > start && !lines.some(line => together(line, buy.ms)) && near(buy.price, lineAt(buy.ms)));
  const events = [...lines.map(line => ({ at: line.at, line })), ...silent.map(buy => ({ at: buy.ms, buy }))].sort((a, b) => a.at - b.at);

  // (d) Yürüt.
  const updates = [];
  const inserts = [];
  for (const { line, buy } of events) {
    if (buy) {
      if (!near(buy.price, value)) inserts.push({ oldPrice: value, newPrice: buy.price, changedAt: buy.at });
      value = buy.price;
      continue;
    }
    const newPrice = own.has(line) || (near(line.oldPrice, line.newPrice) && !others.has(line)) ? value : line.newPrice;
    if (line.oldPrice !== value || line.newPrice !== newPrice) updates.push({ id: line.id, oldPrice: value, newPrice });
    value = newPrice;
  }
  // (e) Kart yalnız geçmişin son fiyatını taşıyorsa döner.
  return { updates, inserts, card: near(card, last) && !near(card, value) ? value : card };
}
