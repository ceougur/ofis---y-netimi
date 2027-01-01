// Dönem sonu stok değerlemesi — TEK İŞLEV (2.5.0 Ç6-HESAP tur 1; docs/erp/C6-HESAP-TASARIM.md §3).
// Kaynak: kural kitabı §5.1 / §5.2 (dönemsel ağırlıklı ortalama alış fiyatı, VUK 274; DEVIR-PLANI §11.4), EK-1 M5 (eksi dönem başı miktar ortalamada 0, miktar devri eksi
// dahil), EK-1 M6 / E3 (t itibarıyla tahmini: aralık [1 Ocak, t]), KG-9 A (eksi miktarlı ürün değeri 0 + Kesin Değil), KG-10 A (alışı ve dönem başı stoku olmayan ürün: kartın ALIŞ fiyatı,
// o da yoksa 0 + uyarı), KG-12 A (önceki yıl sonları da aynı kuralla), G-1 (ürün başına kuruşa yarım yukarı; eksi tutarda mutlak değere; toplam = yuvarlanmış satırların toplamı).
//
// Gelir Tablosu / Bilanço `at(t)`, devir (D3 / D4) `yearEnd(K)` çağırır — iki ayrı formül YOK. Hesap yalnız MİKTAR ve BİRİM MALİYET için stok hareketlerini okur (defterde ürün boyutu
// yoktur); satışların maliyetinin defter biçimi lib/financial-statements.mjs estimatedCost'tadır (153 defter hareketi − DSS). Hiçbir şey yazmaz.
//
// Tamsayı aritmetiği: para kuruş, miktar 1/1000 (roundQty üç ondalık), birim fiyat 1/10.000 TL; ürün değeri BigInt ile tek bölmede yuvarlanır (kayan nokta birikmez).
import { localDayOf, stockOpeningValue } from "./general-ledger.mjs";
import { frozenValuationCards } from "./ledger-snapshots.mjs";

/** Hareket sınıfı (defterin 153 maddeleriyle AYNI ayrım — general-ledger journal(): stok açılışı, peşin / açık hesap alım ve iade, fatura matrahı). */
export const MOVE_CLASS = Object.freeze({ opening: "opening", purchase: "purchase", purchaseReturn: "purchaseReturn", quantity: "quantity" });

const QTY_SCALE = 1000;
const PRICE_SCALE = 10000;
const toMilli = qty => Math.round((Number(qty) || 0) * QTY_SCALE);
const toMinor = amount => Math.round((Number(amount) || 0) * 100);
const yearOf = day => Number(String(day).slice(0, 4));
const yearEndDay = year => `${String(year).padStart(4, "0")}-12-31`;

/** n / d (BigInt, d > 0), G-1 yarım yukarı — eksi tutarda mutlak değere. */
function roundDiv(n, d) {
  const negative = n < 0n;
  const a = negative ? -n : n;
  const q = (2n * a + d) / (2n * d);
  return negative ? -q : q;
}

/**
 * Hareketin değerleme sınıfı. row: { kind, reason, pay, invoiced, opening }.
 * - AÇILIŞ (M-07): işaretli, giriş, parasız (defter: B 153 / A 519, değer miktar × birim fiyat).
 * - ALIŞ (F-05 / S-02): giriş, iade değil, açılış değil; fatura bağlı ya da Kasa / cariye yazılmış (defter: B 153).
 * - ALIŞ İADESİ (F-12 / S-05): çıkış, tedarikçiye iade; fatura bağlı ya da Kasa / cariye yazılmış (defter: A 153).
 * - YALNIZ MİKTAR: satış, müşteri iadesi (S-04 birim maliyeti değiştirmez), parasız giriş / çıkış (S-06 sayım farkı).
 */
export function classifyMove(row) {
  const kind = String(row.kind || "");
  const reason = String(row.reason || "");
  const paid = row.pay === "cash" || row.pay === "account" || Number(row.invoiced) === 1;
  if (kind === "in" && Number(row.opening) === 1 && row.pay === "none" && Number(row.invoiced) !== 1 && !reason) return MOVE_CLASS.opening;
  if (kind === "in" && !reason && paid) return MOVE_CLASS.purchase;
  if (kind === "out" && reason === "preturn" && paid) return MOVE_CLASS.purchaseReturn;
  return MOVE_CLASS.quantity;
}

const hasColumn = (store, table, column) => store.all(`PRAGMA table_info(${table})`).some(row => row.name === column);
const hasTable = (store, table) => Boolean(store.get("SELECT 1 AS found FROM sqlite_master WHERE type = 'table' AND name = ?", table));

// Belge türü → [asıl hareketin sınıfı, tersinin sınıfı, stok yönü]. Satış ve satıştan iade yalnız miktardır (değer 0).
const CANCELLED_CLASS = {
  purchase: [MOVE_CLASS.purchase, MOVE_CLASS.purchaseReturn, 1],
  purchase_return: [MOVE_CLASS.purchaseReturn, MOVE_CLASS.purchase, -1],
  sale: [MOVE_CLASS.quantity, MOVE_CLASS.quantity, -1],
  sale_return: [MOVE_CLASS.quantity, MOVE_CLASS.quantity, 1],
};
/** İptali deftere yazılmış stoklu belgelerin kalemleri, TEK sorgu: fatura gününde asıl hareket, iptal gününde tersi. Değer = kalemin TL neti (dövizde × kur, kuruşa yuvarlı — deftere yazılan). */
function cancelledMoves(store) {
  const out = [];
  for (const row of store.all(`SELECT l.item_id AS itemId, l.qty, l.net, i.rate, i.kind, i.issue_date AS date, i.cancel_date AS cancelDate FROM invoices i CROSS JOIN invoice_lines l ON l.invoice_id = i.id
                               WHERE i.cancel_date <> '' AND i.status = 'cancelled' AND l.goods = 1 AND l.item_id <> '' ORDER BY i.rowid, l.seq`)) {
    const rule = CANCELLED_CLASS[row.kind];
    if (!rule) continue;
    const [cls, reverse, sign] = rule;
    const net = toMinor(row.net);
    const valueMinor = cls === MOVE_CLASS.quantity ? 0 : (Number(row.rate) || 1) === 1 ? net : Math.round(net * row.rate);
    const qtyMilli = sign * toMilli(row.qty);
    out.push({ itemId: row.itemId, date: row.date, cls, qtyMilli, valueMinor }, { itemId: row.itemId, date: row.cancelDate, cls: reverse, qtyMilli: -qtyMilli, valueMinor });
  }
  return out;
}

/**
 * Değerleme girdisi: İKİ toplu sorgu (ürün başına sorgu yok — ders 47). Hizmet kalemi girdiye alınmaz (S-07). Eski dosyada is_opening kolonu yoksa açılış yok (defterle aynı).
 * Dönüş: { items: [{ id, code, name, unit, unitPriceE4, deletedDay }], moves: [{ itemId, date, cls, qtyMilli, valueMinor }] } (hareketler tarih + yazım sırasıyla).
 * cancelled (2.5.5 S-MMI-1 = A; yalnız Gelir Tablosu ve Bilanço): iptal edilen stoklu belgenin 153 / 600 maddesi defterde kendi gününde durur, stok hareketi ise silinmiştir — satışların maliyeti
 * defterle aynı kümeden çıksın diye kalemleri fatura gününde asıl hareket, iptal gününde tersi olarak eklenir. Stok ekranları, Stok Değerleme ve devir bugünkü hareketleri okur.
 */
export function loadValuationInput(store, { cancelled = false } = {}) {
  if (!hasTable(store, "stock_items") || !hasTable(store, "stock_moves")) return { items: [], moves: [] };
  const itemKind = hasColumn(store, "stock_items", "kind") ? "i.kind" : "'product'";
  // Tur 4 (S236 = A; tasarım §11.3): kilitli dönemin donmuş kartları — güncel türü Hizmet olup donmuş kartı Ürün olan kalem de girdiye alınır (kilitli yılda değerlenir; `service` işaretiyle).
  const frozen = frozenValuationCards(store);
  const frozenProduct = new Set();
  for (const run of frozen.runs) for (const [id, card] of run.cards) if (card.kind !== "service") frozenProduct.add(id);
  const items = [];
  for (const row of store.all(`SELECT i.id, i.code, i.name, i.unit, i.unit_price AS unitPrice, i.deleted_at AS deletedAt, ${itemKind} AS kind FROM stock_items i`)) {
    const service = row.kind === "service";
    if (service && !frozenProduct.has(row.id)) continue;
    items.push({
      id: row.id,
      code: row.code || "",
      name: row.name || "",
      unit: row.unit || "",
      unitPriceE4: Math.round((Number(row.unitPrice) || 0) * PRICE_SCALE),
      deletedDay: row.deletedAt ? localDayOf(row.deletedAt) : "",
      ...(service ? { service: true } : {}),
    });
  }
  const known = new Set(items.map(item => item.id));
  const opening = hasColumn(store, "stock_moves", "is_opening") ? "m.is_opening" : "0";
  const reason = hasColumn(store, "stock_moves", "reason") ? "m.reason" : "''";
  const invoiced = hasColumn(store, "stock_moves", "invoice_id") ? "CASE WHEN m.invoice_id <> '' THEN 1 ELSE 0 END" : "0";
  // 2.5.2 D4a TUR 6 (S-D4A4-1 = A): devir izli açılışın değeri hareketin tutarı (general-ledger.mjs stockOpeningValue — defterle aynı kural); eski dosyada sütun yok: ''.
  const devirRun = hasColumn(store, "stock_moves", "devir_run") ? "m.devir_run" : "''";
  // KTA-POS2 (S-KTAPOS-2 = A; göç 67): devrin bekleyen POS izi (stok satışı, devir_role 'pos') stok hareketi değil — miktar ve değer devrin stok açılışında.
  const posTrace = hasColumn(store, "stock_moves", "devir_role") ? " WHERE m.devir_role = ''" : "";
  const moves = [];
  for (const row of store.all(`SELECT m.item_id AS itemId, m.kind, m.qty, m.unit_price AS unitPrice, m.amount, m.date, m.pay, ${reason} AS reason, ${invoiced} AS invoiced, ${opening} AS opening, ${devirRun} AS devirRun
                               FROM stock_moves m${posTrace} ORDER BY m.date, m.rowid`)) {
    if (!known.has(row.itemId)) continue;
    const cls = classifyMove(row);
    const sign = row.kind === "out" ? -1 : 1;
    const valueMinor = cls === MOVE_CLASS.opening ? toMinor(stockOpeningValue(row)) : cls === MOVE_CLASS.quantity ? 0 : toMinor(row.amount);
    // 2.5.3 P4b — B 208: devrin stok açılışı (devir izli açılış satırı; giriş ya da eksi stokta çıkış yönlü) işaretlenir — ayrıntılı okumada 'Dönem Başı' (DBS) sütununa yazılır (aşağıda stateAt).
    const devir = Number(row.opening) === 1 && Boolean(row.devirRun) ? { devir: true } : {};
    moves.push({ itemId: row.itemId, date: String(row.date), cls, qtyMilli: sign * toMilli(row.qty), valueMinor, ...devir });
  }
  if (cancelled && hasTable(store, "invoice_lines") && hasTable(store, "invoices") && hasColumn(store, "invoices", "cancel_date")) {
    const added = cancelledMoves(store).filter(move => known.has(move.itemId));
    if (added.length) {
      moves.push(...added);
      moves.sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : 0)); // kararlı: aynı günün gerçek hareketleri yazım sırasını korur
    }
  }
  if (!frozen.runs.length) return { items, moves };
  const runs = frozen.runs.map(run => ({
    no: run.no,
    from: run.from,
    through: run.through,
    cards: new Map([...run.cards].map(([id, card]) => [id, { unitPriceE4: Math.round(card.unitPrice * PRICE_SCALE), deletedDay: card.deletedAt ? localDayOf(card.deletedAt) : "", ...(card.kind === "service" ? { service: true } : {}) }])),
  }));
  return { items, moves, frozen: { cover: frozen.cover, runs } };
}

const emptyYear = () => ({ openQ: 0, openV: 0, buyQ: 0, buyV: 0, retQ: 0, retV: 0 });

/**
 * Değerleme. input: loadValuationInput çıktısı (testler elle de verir).
 * at(t, { detail }) → t günü sonu itibarıyla t'nin yılı için (tahmini; t = 31 Aralık'ta kesin değerleme):
 *   { date, year, totals: { dbsMinor, openingMinor, purchaseMinor, returnMinor, dssMinor, smmStockMinor }, negative: [...], clipped: [{ …ürün, clippedMinor }] (S209 = B), warnings: [...], products?: [...] }
 * yearEnd(Y, opts) = at("Y-12-31", opts).
 */
export function createStockValuation({ items = [], moves = [], frozen = null } = {}) {
  const itemById = new Map(items.map(item => [item.id, item]));
  // Tur 4 (S236 = A; tasarım §11.3): t ≤ kapsam → t'yi kapsayan (from < t ≤ through) en son tamamlanmış koşunun DONMUŞ kartı (tür, kart alış fiyatı, silinme günü); t > kapsam ya da koşuda o
  // kalem yoksa güncel kart. Donmuş kart yoksa sonuç birebir eski. Yıl sonu durumu (endOf) 31.12'nin kartıyla → açık yılın dönem başı = kilitli yılın donmuş dönem sonu (süreklilik).
  const frozenCover = frozen?.cover || "";
  const frozenRuns = frozen?.runs || [];
  const cardAt = (item, day) => {
    if (!frozenCover || day > frozenCover) return item;
    for (const run of frozenRuns) {
      if (!(run.from < day && day <= run.through)) continue;
      const card = run.cards.get(item.id);
      return card ? { ...item, unitPriceE4: card.unitPriceE4, deletedDay: card.deletedDay, service: card.service === true } : item;
    }
    return item;
  };
  // Ürün → yıl → hareketler (girdi tarih sırasında).
  const byItem = new Map();
  let firstYear = Infinity;
  for (const move of moves) {
    if (!itemById.has(move.itemId)) continue;
    const year = yearOf(move.date);
    if (!Number.isFinite(year)) continue;
    firstYear = Math.min(firstYear, year);
    let years = byItem.get(move.itemId);
    if (!years) byItem.set(move.itemId, (years = new Map()));
    let list = years.get(year);
    if (!list) years.set(year, (list = []));
    list.push(move);
  }
  // Yıl sonu durumu (ürün başına): { qMilli (gerçek miktar, eksi dahil), vMinor (DSS değeri) }. Yıl → Map. Kesin: yalnız ≤ 31.12 hareketlerine bağlıdır → saklanır.
  const ends = new Map();
  const base = new Map(); // ilk yıldan önce: her ürün 0.

  function valueOf(item, qMilli, acc, prior, day) {
    // M5: eksi dönem başı miktar ortalamada 0; değer KG-9 A gereği zaten 0.
    const q0 = Math.max(0, prior.qMilli);
    const num = BigInt(prior.vMinor + acc.openV + acc.buyV - acc.retV);
    const den = BigInt(q0 + acc.openQ + acc.buyQ - acc.retQ);
    const deleted = Boolean(item.deletedDay) && item.deletedDay <= day;
    let basis = "ortalama";
    let unitCost = den > 0n ? Number(num) / (Number(den) / QTY_SCALE) / 100 : 0;
    if (den <= 0n) {
      basis = item.unitPriceE4 > 0 ? "kart" : "yok";
      unitCost = item.unitPriceE4 / PRICE_SCALE;
    }
    let vMinor = 0;
    let clippedMinor = 0;
    if (qMilli > 0 && !deleted) {
      if (den > 0n) vMinor = Number(roundDiv(BigInt(qMilli) * num, den));
      else vMinor = Number(roundDiv(BigInt(qMilli) * BigInt(item.unitPriceE4), BigInt(QTY_SCALE * 100)));
    }
    // S209 = B (kullanıcı kuralıyla öneri uygulandı 19.11 22:45; tasarım §7): alış iadesinin değeri alışlardan büyükse (pay < 0, payda > 0) birim maliyet 0'a KIRPILIR, değer 0;
    // formülün verdiği eksi değer kırpılan tutar olarak döner (Kesin Değil "Eksi Birim Maliyet" ayrıntısı — para gizlenmez).
    if (den > 0n && num < 0n) {
      clippedMinor = vMinor;
      vMinor = 0;
      unitCost = 0;
    }
    return { vMinor, unitCost, basis, deleted, clippedMinor };
  }

  function stateAt(year, day, { detail = false } = {}) {
    const prior = year - 1 < firstYear ? base : endOf(year - 1);
    const totals = { dbsMinor: 0, openingMinor: 0, purchaseMinor: 0, returnMinor: 0, dssMinor: 0, smmStockMinor: 0 };
    const negative = [];
    const clipped = [];
    const warnings = [];
    const products = detail ? [] : null;
    const state = new Map();
    for (const listed of items) {
      const item = cardAt(listed, day);
      const before = prior.get(item.id) || { qMilli: 0, vMinor: 0 };
      // Hizmet (S-07) stok değildir; donmuş kartı Ürün olup sonradan Hizmet'e çevrilen kalemin dönem başı değeri (donmuş) dönem başı toplamına girer, yıl sonunda envanterde değildir
      // (değeri o yılın satışların maliyetine düşer — tasarım §11.3; silinmiş ürünle aynı yön).
      if (item.service) {
        totals.dbsMinor += before.vMinor;
        continue;
      }
      const acc = emptyYear();
      let qMilli = before.qMilli;
      // 2.5.3 P4b — B 208 (devirli = devirsiz; S-LIMIT-2 = A'nın BİLİNEN SINIRI, 2.5.3'e): devrin stok açılışı K'nin yıl sonu stokudur — devirsiz dosyada aynı miktar ve değer önceki yılın sonundan
      // 'Dönem Başı' (dbsQty / dbsMinor) gelir. AYRINTILI okumada (Stok Değerleme — ürün sütunları ve toplamı) devir açılışı Dönem Başı'na yazılır, 'Açılış' sütununa değil. Birim maliyet ve
      // dönem sonu değeri AYNI formülle (açılış değeri ortalamanın payında, miktarı paydasında — devirsizde önceki yıl sonu gibi; eksi devir miktar sınıfında, değeri 0 — M5 / KG-9 A).
      // Ayrıntısız okuma (Gelir Tablosu / Bilanço / devir planının toplamları) AYNEN: satışların maliyetinin stok-153 karşılaştırması (financial-statements.mjs estimatedCost) açılışı dönemin
      // stok hareketinde sayar — devir açılış fişi 153'e o yılda yazılır; DBS'ye alınsaydı fark uyarısı doğardı.
      const devirDbs = { qMilli: 0, vMinor: 0 };
      for (const move of byItem.get(item.id)?.get(year) || []) {
        if (move.date > day) break;
        qMilli += move.qtyMilli;
        if (detail && move.devir) {
          devirDbs.qMilli += move.qtyMilli;
          if (move.cls === MOVE_CLASS.opening) devirDbs.vMinor += move.valueMinor;
        }
        if (move.cls === MOVE_CLASS.opening) {
          acc.openQ += move.qtyMilli;
          acc.openV += move.valueMinor;
        } else if (move.cls === MOVE_CLASS.purchase) {
          acc.buyQ += move.qtyMilli;
          acc.buyV += move.valueMinor;
        } else if (move.cls === MOVE_CLASS.purchaseReturn) {
          acc.retQ -= move.qtyMilli; // çıkış: qtyMilli eksi
          acc.retV += move.valueMinor;
        }
      }
      const value = valueOf(item, qMilli, acc, before, day);
      state.set(item.id, { qMilli, vMinor: value.vMinor });
      totals.dbsMinor += before.vMinor + devirDbs.vMinor;
      totals.openingMinor += acc.openV - devirDbs.vMinor;
      totals.purchaseMinor += acc.buyV;
      totals.returnMinor += acc.retV;
      totals.dssMinor += value.vMinor;
      const qty = qMilli / QTY_SCALE;
      const name = { id: item.id, code: item.code, name: item.name, unit: item.unit, qty };
      const active = qMilli !== 0 || before.qMilli !== 0 || acc.openQ || acc.buyQ || acc.retQ;
      if (qMilli < 0 && !value.deleted) negative.push(name);
      if (active && qMilli > 0 && !value.deleted && value.basis === "kart") warnings.push({ ...name, type: "kart-fiyati" });
      if (active && qMilli > 0 && !value.deleted && value.basis === "yok") warnings.push({ ...name, type: "fiyat-yok" });
      if (value.clippedMinor) clipped.push({ ...name, clippedMinor: value.clippedMinor });
      if (active && qMilli > 0 && value.deleted) warnings.push({ ...name, type: "silinmis-urun", deletedDay: item.deletedDay });
      if (products && active) {
        // dbsQty: eksi dönem başı 0 gösterilir (M5) — devir açılışı da önceki yıl sonu gibi (eksi devir miktarı Dönem Başı'nda 0, değeri 0).
        const dbsQtyMilli = Math.max(0, before.qMilli + devirDbs.qMilli);
        const devirOpenQ = devirDbs.qMilli > 0 ? devirDbs.qMilli : 0;
        products.push({ ...name, dbsQty: dbsQtyMilli / QTY_SCALE, dbsMinor: before.vMinor + devirDbs.vMinor, openingQty: (acc.openQ - devirOpenQ) / QTY_SCALE, openingMinor: acc.openV - devirDbs.vMinor, purchaseQty: acc.buyQ / QTY_SCALE,
          purchaseMinor: acc.buyV, returnQty: acc.retQ / QTY_SCALE, returnMinor: acc.retV, unitCost: Math.round(value.unitCost * 10000) / 10000, basis: value.basis, valueMinor: value.vMinor,
          deleted: value.deleted, ...(value.clippedMinor ? { kirpilanMinor: value.clippedMinor } : {}) });
      }
    }
    totals.smmStockMinor = totals.dbsMinor + totals.openingMinor + totals.purchaseMinor - totals.returnMinor - totals.dssMinor;
    return { state, out: { date: day, year, totals, negative, clipped, warnings, ...(products ? { products } : {}) } };
  }

  function endOf(year) {
    if (year < firstYear) return base;
    if (ends.has(year)) return ends.get(year).state;
    // Önceki yıllar sırayla (özyineleme derinliği yıl sayısı kadar; döngüyle kurulur).
    for (let y = firstYear; y <= year; y += 1) if (!ends.has(y)) ends.set(y, stateAt(y, yearEndDay(y)));
    return ends.get(year).state;
  }

  // Ayrıntısız sonuçlar gün başına saklanır (Bilanço ile aynı çağrıdaki Gelir Tablosu at(t)'yi bir kez hesaplatır; girdi değişmez — nesne salt okunur kullanılır).
  const days = new Map();
  function at(day, options = {}) {
    const year = yearOf(day);
    if (!Number.isFinite(year)) throw new Error(`Geçersiz tarih: ${day}`);
    if (!options.detail && day === yearEndDay(year) && year >= firstYear) {
      endOf(year);
      return ends.get(year).out;
    }
    if (options.detail) return stateAt(year, day, options).out;
    if (!days.has(day)) days.set(day, stateAt(year, day).out);
    return days.get(day);
  }

  /** Ürünün t'nin yılında t gününe kadar hareketi var mı (yıl sonu devrinin stok açılışı hareket sayılmaz). */
  const movedInYear = (itemId, day) => (byItem.get(itemId)?.get(yearOf(day)) || []).some(move => move.date <= day && !move.devir);

  return { at, movedInYear, yearEnd: (year, options = {}) => at(yearEndDay(year), options), firstYear: Number.isFinite(firstYear) ? firstYear : null };
}
