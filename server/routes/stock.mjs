// Stok (v2.0.6): Kasa mantığıyla çalışan basit stok. Ürün kartı (ad, kod, birim, kategori, kritik seviye, birim fiyat)
// ve giriş/çıkış hareketleri; mevcut miktar hareketlerden hesaplanır. Tutar = miktar × birim fiyat. Para isteğe bağlı:
//   giriş (alım)  : Kasa'dan ödendi → Kasa'ya gider (çıkış) · Cariye yazıldı → tedarikçi carisine alacak
//   çıkış (satış) : Kasa'ya tahsil edildi → Kasa'ya giriş · Cariye yazıldı → müşteri carisine borç
//   yok           : yalnız miktar (ofiste çay, şeker, yağ tüketimi)
// Kritik seviyenin altına düşen ürün sol menüde rozet ve listede uyarı olarak görünür.
import { assertNotDevirRow, devirRoleOf, devirRunOf } from "../lib/devir/kurallar.mjs";
import { randomUUID } from "node:crypto";
import { STOCK_OPENING_NOTES, mapStockHeaders, parseQty, roundQty, stockLevel } from "../lib/accounts.mjs";
import { asOf } from "../lib/as-of.mjs";
import { inferRolesByValues, findHeaderRow, sanitizeCell, validateRows } from "../lib/import-gate.mjs";
import { HttpError, limited, ok, parseJson, readJson, sendBuffer, text } from "../lib/http.mjs";
import { matrixText, parseAmount, roundMoney } from "../lib/money.mjs";
import { bankForm } from "../lib/bank/module-ref.mjs";
import { posMetaOf } from "../lib/bank/pos.mjs";
import { canUser, seesPlans } from "../lib/permissions.mjs";
import { dayText, isoDay, unplannedCut } from "../lib/plans.mjs";
import { methodInput, methodLabel } from "../lib/pay-method.mjs";
import { createReportHeader } from "../lib/report-header.mjs";
import { tablePdf, tl } from "../lib/report-pdf.mjs";
import { unitLabel } from "../lib/units.mjs";
import { buildXlsx } from "../lib/xlsx-write.mjs";
import { VAT_RATES } from "../lib/invoice-math.mjs";
import { systemClock } from "../lib/clock.mjs";
import { IMPORT_SCOPES, createImportRequests } from "../lib/import-request.mjs";
import { assertRowVersion, rowVersion, sameFields } from "../lib/row-version.mjs";
import { importConfirms, invoicePricesOf, lastTraceAt, refreshCardPrices, restoreCardPrice, samePrice, settledPrices, staleCardPrices } from "../lib/stock-price.mjs";

const DATE = /^\d{4}-\d{2}-\d{2}$/;
const validDate = value => DATE.test(value) && !Number.isNaN(new Date(value).getTime());
const MAX_IMPORT = 250_000;
const MAX_QTY = 1e9;
const PAY = new Set(["none", "cash", "account"]);
const qtyFormat = new Intl.NumberFormat("tr-TR", { maximumFractionDigits: 3 });
const moneyFormat = new Intl.NumberFormat("tr-TR", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
// 2.5.5 G10: Birim Fiyat en az iki, en çok dört hane (0,0745); tutarlar iki hane.
const priceFormat = new Intl.NumberFormat("tr-TR", { minimumFractionDigits: 2, maximumFractionDigits: 4 });
const qtyText = value => qtyFormat.format(Number(value) || 0);
// v2.0.17: eksi stok sorusu sonucu söyler ("Kayıttan sonra stok: −15 Adet olacak").
const afterText = (qty, unit) => `Kayıttan sonra stok: ${qtyText(qty)} ${unit} olacak.`;
const collator = new Intl.Collator("tr", { numeric: true, sensitivity: "base" });

export function registerStockRoutes(router, { store, bank, auth, audit, events, trash, cash = null, period = null, accounts = () => null, plans = () => null, invoices = () => null, bankModule = () => null, offers = () => null, returnRecut = () => null, archives = () => [], canAsk = () => true, now: clock = systemClock }) {
  // İş saati (v2.1.0): context.now (config.now).
  const now = () => clock().toISOString();
  const today = () => isoDay(clock());
  const newId = prefix => `${prefix}-${randomUUID()}`;
  const office = () => store.setting("office.name", "");
  // 2.4.5 madde 6c: rapor / ekstre PDF başlığı Tabela Adı ayarından (boşsa bugünkü unvan); makbuz ve belge unvanı değişmez.
  const header = createReportHeader({ store });
  const changed = (user, detail = {}) => events?.publish("workspace.changed", { kind: "stock", actorId: user.id, actorName: user.display_name, ...detail }, { except: user.id });
  const dateOf = (value, label = "Tarih", fallback = "") => {
    const date = text(value) || fallback;
    if (!validDate(date)) throw new HttpError(400, `${label} için geçerli bir tarih seçin.`);
    return date;
  };
  const qtyOf = (value, label = "Miktar") => {
    const qty = parseQty(value);
    if (!Number.isFinite(qty) || qty < 0 || qty > MAX_QTY) throw new HttpError(400, `${label} geçerli bir sayı olmalı.`);
    return roundQty(qty);
  };
  // Boş bırakılabilen miktar alanları (kritik seviye, açılış stoku): boş = 0.
  const optionalQty = (value, label) => (value === undefined || value === null || String(value).trim() === "" ? 0 : qtyOf(value, label));
  const priceOf = (value, label = "Birim fiyat") => {
    if (value === undefined || value === null || String(value).trim() === "") return 0;
    const price = parseAmount(value);
    if (!Number.isFinite(price) || price < 0 || price > 1e12) throw new HttpError(400, `${label} geçerli bir tutar olmalı.`);
    return Math.round(price * 10000) / 10000;
  };

  // ---------- Okuma ----------
  const ITEM_SQL = `SELECT i.id, i.kind, i.code, i.name, i.unit, i.category, i.min_qty AS minQty, i.unit_price AS unitPrice, i.sale_price AS salePrice, i.vat_rate AS vatRate, i.note, i.fields_json AS fieldsJson,
      i.created_by AS createdBy, i.created_at AS createdAt, i.updated_at AS updatedAt, COALESCE(u.display_name, '') AS actorName
    FROM stock_items i LEFT JOIN users u ON u.id = i.created_by`;
  const parseFields = json => {
    try {
      const value = JSON.parse(json || "[]");
      return Array.isArray(value) ? value.filter(item => item && typeof item.label === "string") : [];
    } catch {
      return [];
    }
  };
  const itemRow = id => {
    const row = store.get(`${ITEM_SQL} WHERE i.id = ? AND i.deleted_at IS NULL`, limited(id, 120, "Ürün"));
    if (!row) throw new HttpError(404, "Ürün bulunamadı. Silinmiş olabilir.");
    const { fieldsJson, ...rest } = row;
    return { ...rest, fields: parseFields(fieldsJson) };
  };
  // KTA-POS2 (S-KTAPOS-2 = A; göç 67): yıl sonu devrinin bekleyen POS izi (stok satışı, devir_role 'pos') stok hareketi DEĞİL — miktar / değer K açılışında; ekranlar ve stok hesabı
  // görmez (para okuyucuları — lib/bank/money-lines.mjs, POS — izi POS kaydının karşılığı olarak okur). Devirsiz dosyada boş koşul (her satır '').
  const stockTrace = alias => (store.all("PRAGMA table_info(stock_moves)").some(column => column.name === "devir_role") ? ` AND ${alias}devir_role = ''` : "");
  const movesOf = itemId =>
    store.all(
      `SELECT m.id, m.kind, m.qty, m.unit_price AS unitPrice, m.amount, m.date, m.note, m.pay, m.reason, m.method, m.fin_ref AS finRef, m.account_id AS accountId, COALESCE(a.name, '') AS accountName,
              m.invoice_id AS invoiceId, COALESCE(inv.number, '') AS invoiceNumber, COALESCE(inv.kind, '') AS invoiceKind, COALESCE(ia.name, '') AS invoiceAccountName,
              m.created_by AS createdBy, m.created_at AS createdAt, m.updated_at AS updatedAt, COALESCE(u.display_name, '') AS actorName
       FROM stock_moves m LEFT JOIN users u ON u.id = m.created_by LEFT JOIN accounts a ON a.id = m.account_id
         LEFT JOIN invoices inv ON inv.id = m.invoice_id AND m.invoice_id <> '' LEFT JOIN accounts ia ON ia.id = inv.account_id
       WHERE m.item_id = ?${stockTrace("m.")} ORDER BY m.date, m.created_at, m.rowid`,
      itemId,
    );
  function detail(id, user) {
    const item = itemRow(id);
    const manage = canUser(user, "stock.manage");
    let running = 0;
    const moves = movesOf(item.id).map(move => {
      running = roundQty(running + (move.kind === "in" ? move.qty : -move.qty));
      // Faturadan gelen hareket faturanın parçasıdır: yalnız faturadan (iptal / iade) değişir.
      return { ...move, balance: running, editable: !move.invoiceId && (manage || (move.createdBy === user.id && move.pay === "none")) };
    });
    const level = stockLevel(item, moves);
    const sums = moves.reduce((acc, move) => ({ inAmount: acc.inAmount + (move.kind === "in" ? move.amount : 0), outAmount: acc.outAmount + (move.kind === "out" ? move.amount : 0) }), { inAmount: 0, outAmount: 0 });
    // 2.5.8 (S-258-46): kartta da yalnız açık siparişi olan üründe "Siparişte" (listeyle aynı alan).
    const ordered = offers()?.orderedQty([item.id]).items;
    return { ...item, ...level, moves, inAmount: roundMoney(sums.inAmount), outAmount: roundMoney(sums.outAmount), ...(ordered?.has(item.id) ? { ordered: ordered.get(item.id) } : {}), canManage: manage, canMove: canUser(user, "stock.move") };
  }
  const listQuery = params => ({
    q: text(params.get("q")).slice(0, 120),
    category: text(params.get("category")).slice(0, 80),
    state: ["all", "low", "out", "negative", "product", "service"].includes(text(params.get("state"))) ? text(params.get("state")) : "all",
    sort: ["name", "code", "qty", "value", "category"].includes(text(params.get("sort"))) ? text(params.get("sort")) : "name",
  });
  // ids (v2.1.0, §3.11): yalnız bu ürünler (mutabakat kapısı dokunulan ürünleri denetler); miktar hesabı aynıdır.
  function list(user, { q = "", category = "", state = "all", sort = "name", ids = null } = {}) {
    const only = ids ? JSON.stringify([...ids]) : null;
    // ids: tekli + deleted_at indeksini kapatır (birincil anahtar seçilir; değer aynı).
    const items = only ? store.all(`${ITEM_SQL} WHERE +i.deleted_at IS NULL AND i.id IN (SELECT value FROM json_each(?)) ORDER BY i.name COLLATE NOCASE`, only) : store.all(`${ITEM_SQL} WHERE i.deleted_at IS NULL ORDER BY i.name COLLATE NOCASE`);
    const moves = new Map();
    for (const move of only ? store.all(`SELECT item_id AS itemId, kind, qty, date FROM stock_moves WHERE item_id IN (SELECT value FROM json_each(?))${stockTrace("")} ORDER BY date, created_at`, only) : store.all(`SELECT item_id AS itemId, kind, qty, date FROM stock_moves WHERE 1 = 1${stockTrace("")} ORDER BY date, created_at`)) {
      if (!moves.has(move.itemId)) moves.set(move.itemId, []);
      moves.get(move.itemId).push(move);
    }
    const needle = String(q || "").toLocaleLowerCase("tr-TR").trim();
    const totals = { count: 0, low: 0, out: 0, negative: 0, value: 0, services: 0 };
    // Durum düğmelerinin ve göstergelerinin sayısı: arama ve kategori süzgecindeki bütün ürünlerden (Durum seçilince öbür durumlar 0 görünmesin). totals gösterilen listenindir.
    const states = { low: 0, out: 0, negative: 0 };
    const categories = new Set();
    const out = [];
    for (const row of items) {
      if (row.category) categories.add(row.category);
      if (category && row.category !== category) continue;
      if (needle && !`${row.name} ${row.code} ${row.category} ${row.note}`.toLocaleLowerCase("tr-TR").includes(needle)) continue;
      const own = moves.get(row.id) || [];
      const level = stockLevel(row, own);
      const service = row.kind === "service";
      // 2.4.3 (keşif B9): göstergeler ayrışık — her ürün tek göstergede: Kritik Seviyede (0 < miktar ≤ kritik), Tükenen (0), Eksi Stokta (< 0).
      // Önceden eksi ürün üçünde birden sayılıyordu. Dikkat isteyen ürünlerin listesi (sol menü rozeti, bildirim: alerts) eskisi gibi hepsini kapsar.
      const isOut = !service && level.qty === 0;
      const isNegative = !service && level.qty < 0;
      if (level.state === "low") states.low += 1;
      if (isOut) states.out += 1;
      if (isNegative) states.negative += 1;
      if (state === "low" && level.state !== "low") continue;
      if (state === "out" && !isOut) continue;
      if (state === "negative" && !isNegative) continue;
      if (state === "service" && !service) continue;
      if (state === "product" && service) continue;
      totals.count += 1;
      if (service) totals.services += 1;
      if (level.state === "low") totals.low += 1;
      if (isOut) totals.out += 1;
      if (isNegative) totals.negative += 1;
      totals.value = roundMoney(totals.value + level.value);
      out.push({ id: row.id, kind: row.kind || "product", code: row.code, name: row.name, unit: unitLabel(row.unit), category: row.category, minQty: row.minQty, unitPrice: row.unitPrice, salePrice: row.salePrice || 0, vatRate: row.vatRate ?? null, note: row.note, ...level, lastMove: own.at(-1)?.date || "" });
    }
    const byName = (a, b) => collator.compare(a.name, b.name);
    const compare = {
      name: byName,
      code: (a, b) => collator.compare(String(a.code), String(b.code)) || byName(a, b),
      qty: (a, b) => a.qty - b.qty || byName(a, b),
      value: (a, b) => b.value - a.value || byName(a, b),
      category: (a, b) => collator.compare(String(a.category), String(b.category)) || byName(a, b),
    }[sort];
    // Kritik ürünler her sıralamada önce (göz önünde olsun).
    out.sort((a, b) => Number(b.low) - Number(a.low) || compare(a, b));
    return { items: out, totals, states, categories: [...categories].sort(collator.compare), sort, canManage: canUser(user, "stock.manage"), canMove: canUser(user, "stock.move"), canSell: canUser(user, "stock.sell") || canUser(user, "stock.manage"), today: today() };
  }

  // Liste sayfa sayfa (limit/offset); toplamlar ve kategori listesi tüm süzgeç için.
  router.get("/api/workspace/stock", async ({ req, res, url }) => {
    const user = auth.requirePermission(req, "stock.view");
    const data = list(user, listQuery(url.searchParams));
    const limit = Math.min(5000, Math.max(1, Math.trunc(Number(url.searchParams.get("limit")) || 300)));
    const offset = Math.max(0, Math.trunc(Number(url.searchParams.get("offset")) || 0));
    // 2.5.8 (S-258-46): yalnız açık siparişi olan üründe "Siparişte" (ordered); stok, değer ve eksi stok sorusu değişmez.
    const ordered = offers()?.orderedQty().items;
    const items = data.items.slice(offset, offset + limit).map(item => (ordered?.has(item.id) ? { ...item, ordered: ordered.get(item.id) } : item));
    ok(res, { ...data, items, total: data.items.length, offset, limit, hasMore: offset + limit < data.items.length });
  });
  const PDF_ROWS = 20_000;

  router.get("/api/workspace/stock/alerts", async ({ req, res }) => {
    auth.requirePermission(req, "stock.view");
    ok(res, alerts());
  });
  // 2.4.3 (keşif B8): "Kritik stok" bildirimi kullanıcı başına günde bir kez. Önceden günü tarayıcı saklıyordu (localStorage): her yeni oturumda /
  // başka bilgisayarda / tarayıcı verisi silinince yeniden çıkıyordu. İlk soran "göster" yanıtını alır, aynı gün sonrakiler almaz (sunucunun günü).
  router.post("/api/workspace/stock/alerts/notified", async ({ req, res }) => {
    const user = auth.requirePermission(req, "stock.view");
    const key = `stock.alertNotified.${user.id}`;
    const day = today();
    const show = store.setting(key, "") !== day;
    if (show) store.setSetting(key, day, user.id);
    ok(res, { show, day });
  });

  // 2.5.8 (ET-64): eski sürümde iptal edilen yanlış alışın fiyatını taşıyan kartlar yöneticiye bir kez sorulur (lib/stock-price.mjs staleCardPrices). "Böyle Kalsın" denen kart, fiyatı
  // değişmedikçe yeniden sorulmaz. Arşivde, düzeltme oturumunda ve salt okunur açılan şirkette sorulmaz.
  const PRICE_KEPT_KEY = "stock.priceKept";
  const keptPrices = () => parseJson(store.setting(PRICE_KEPT_KEY, ""), {});
  const priceReview = () => (canAsk() ? staleCardPrices(store, archives(), keptPrices()) : []);
  router.get("/api/workspace/stock/price-review", async ({ req, res }) => {
    auth.requirePermission(req, "system.manage");
    ok(res, { items: priceReview() });
  });
  // Gövde: { items: [{ id, card, price, fix }] } — ekranda gösterilen iki fiyat ve karar. Arada kartı değişen (skipped) ya da başka yöneticinin karar verdiği (decided) ürüne dokunulmaz.
  router.post("/api/workspace/stock/price-review", async ({ req, res }) => {
    const user = auth.requirePermission(req, "system.manage");
    const { items } = (await readJson(req)) || {};
    if (!Array.isArray(items) || !items.length || items.some(item => !item || typeof item !== "object")) throw new HttpError(400, "Kararı kaydedilecek ürün yok. Pencereyi kapatıp yeniden açın.");
    const result = store.tx(() => {
      const open = new Map(priceReview().map(item => [item.id, item]));
      const kept = keptPrices();
      const out = { fixed: [], kept: 0, decided: 0, skipped: 0 };
      // Başka yönetici "Hiçbirini Değiştirme" demişse kart ve kayıtlı karar aynı fiyattadır; düzeltmişse kart önerilen fiyattadır.
      const decided = (id, card, price) => {
        const current = store.get("SELECT unit_price AS price FROM stock_items WHERE id = ? AND deleted_at IS NULL", id)?.price;
        return current !== undefined && (samePrice(current, card) ? id in kept && samePrice(kept[id], card) : samePrice(current, price));
      };
      for (const { id, card, price, fix } of items) {
        const item = open.get(text(id));
        if (!item || !samePrice(item.card, card) || !samePrice(item.price, price)) out[!item && decided(text(id), card, price) ? "decided" : "skipped"] += 1;
        else if (fix === true) {
          const previous = itemRow(item.id);
          updateItem(user, previous, itemInput({ ...previous, unitPrice: item.price }, previous), { priceReview: true });
          out.fixed.push(item.id);
        } else {
          kept[item.id] = item.card;
          out.kept += 1;
        }
      }
      if (out.kept) store.setSetting(PRICE_KEPT_KEY, JSON.stringify(kept), user.id);
      return out;
    });
    for (const itemId of result.fixed) changed(user, { itemId });
    ok(res, { ...result, fixed: result.fixed.length });
  });

  // ---------- Ürün kartı ----------
  const itemInput = (body, previous = null) => {
    const name = limited(body.name, 160, "Ürün adı");
    if (!name) throw new HttpError(400, "Ürünün adını yazın (ör. Çay, Şeker, Motor yağı).");
    // Hizmet kalemi (v2.0.7): miktarı ve kritik seviyesi izlenmez; kritik stok sayısına girmez.
    const kind = body.kind === "service" ? "service" : body.kind === "product" ? "product" : previous?.kind || "product";
    return {
      kind,
      name,
      code: limited(body.code, 60, "Stok Kodu"),
      unit: unitLabel(limited(body.unit, 20, "Birim") || previous?.unit),
      category: limited(body.category, 80, "Kategori"),
      minQty: kind === "service" ? 0 : optionalQty(body.minQty, "Kritik seviye"),
      unitPrice: priceOf(body.unitPrice),
      // v2.0.13: satış fiyatı (raf/etiket). Birim fiyat alış/maliyettir; çıkış formu satış fiyatıyla açılır.
      salePrice: priceOf(body.salePrice),
      // 2.4.3 (H8): KDV oranı isteğe bağlı (boş = faturada formun varsayılanı). Düzenlemede gövde önceki kayıtla birleştirilir (PUT): alanı
      // göndermeyen istemci (eski sürüm, kısmi düzenleme) oranı değiştirmez.
      vatRate: vatRateOf(body.vatRate),
      note: limited(body.note, 1000, "Not"),
    };
  };
  function vatRateOf(value) {
    if (value === undefined || value === null || String(value).trim() === "") return null;
    const rate = Number(String(value).replace("%", "").replace(",", ".").trim());
    if (!VAT_RATES.includes(rate)) throw new HttpError(400, `KDV oranı ${VAT_RATES.map(item => `%${item}`).join(", ")} olabilir (boş bırakılırsa faturada seçilir).`, { field: "vatRate" });
    return rate;
  }
  // Excel hücresi: "%20", "20", "0,20" → 20; tanınmayan değer boş (null) kalır, satır yine aktarılır.
  const vatCell = value => {
    const raw = String(value ?? "").replace("%", "").replace(",", ".").trim();
    if (!raw) return null;
    let rate = Number(raw);
    if (Number.isFinite(rate) && rate > 0 && rate < 1) rate = Math.round(rate * 100);
    return VAT_RATES.includes(rate) ? rate : undefined;
  };
  // v2.0.16 (müşteri): Stok Kodu (barkod) tektir — faturada kodla ya da barkod okuyucuyla seçilen ürün tek olmalı.
  const assertCodeFree = (code, exceptId = "") => {
    const value = String(code || "").trim();
    if (!value) return;
    const owner = store.get("SELECT name FROM stock_items WHERE deleted_at IS NULL AND code = ? COLLATE NOCASE AND id <> ?", value, exceptId);
    if (owner) throw new HttpError(409, `“${value}” Stok Kodu “${owner.name}” ürününde kullanılıyor; her ürünün kodu ayrı olmalı.`, { code: "stock-code-taken", field: "code" });
  };
  function insertItem(user, input, fields = []) {
    const id = newId("stock");
    store.run(
      "INSERT INTO stock_items (id, kind, code, name, unit, category, min_qty, unit_price, sale_price, vat_rate, note, fields_json, created_by, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)",
      id, input.kind || "product", input.code, input.name, input.unit, input.category, input.minQty, input.unitPrice, input.salePrice || 0, input.vatRate ?? null, input.note, JSON.stringify(fields), user.id, now(), now(),
    );
    return id;
  }
  router.post("/api/workspace/stock", async ({ req, res }) => {
    const user = auth.requirePermission(req, "stock.manage");
    const body = await readJson(req);
    let openingMove = null;
    let touched = [];
    // v2.1.0 (bank.post): ilk alım peşinse (Kasa/banka/POS) para satırıdır ve İşlem No'lu işlem başlığı alır.
    const result = bank.post({ user, module: "stock", op: "create", write: () => {
      const input = itemInput(body);
      if (store.get("SELECT 1 AS found FROM stock_items WHERE deleted_at IS NULL AND name = ? COLLATE NOCASE AND unit = ? COLLATE NOCASE", input.name, input.unit)) throw new HttpError(409, `“${input.name}” (${input.unit}) zaten var. Aynı ürüne giriş yapın.`);
      assertCodeFree(input.code);
      const id = insertItem(user, input);
      // İlk miktar (v2.0.8): elde olan stok (açılış; para yazılmaz), ya da yeni alım — Kasa'dan ödendi (Kasa'ya "Stok
      // ödemesi" gideri: miktar × birim fiyat) veya tedarikçiye borç (cariye). Stok girişiyle aynı kural (moveInput).
      const opening = input.kind === "service" ? 0 : optionalQty(body.openingQty, "Açılış stoku");
      if (opening > 0) {
        const pay = PAY.has(text(body.openingPay)) ? text(body.openingPay) : "none";
        openingMove =
          pay === "none"
            ? { kind: "in", qty: opening, unitPrice: input.unitPrice, amount: 0, date: period ? period.movementDate(body, { field: "openingDate" }) : dateOf(body.openingDate, "Tarih", today()), note: "Açılış stoku", pay: "none", accountId: "", isOpening: true }
            : moveInput({ kind: "in", qty: opening, unitPrice: input.unitPrice, pay, accountId: body.openingAccountId, date: body.openingDate, note: limited(body.openingNote, 300, "Açıklama") || "İlk alım" }, user, { ...input, id });
        if (openingMove.pay === "cash") cash?.guardOut?.(openingMove.amount, openingMove.date, body.cashForce === true, openingMove.method);
        const moveId = insertMove(user, id, openingMove);
        touched = syncAccount(user, input, moveId, openingMove);
      }
      audit(user, "stock.item.created", id, { name: input.name, unit: input.unit, opening, openingPay: openingMove?.pay || "none", amount: openingMove?.amount || 0 });
      return detail(id, user);
    } });
    changed(user, { itemId: result.id });
    if (openingMove?.pay === "cash") changed(user, { kind: "cash" });
    publishAccounts(user, touched);
    ok(res, result);
  });
  router.get("/api/workspace/stock/liste.pdf", async ({ req, res, url }) => {
    const user = auth.requirePermission(req, "stock.view");
    const query = listQuery(url.searchParams);
    const data = list(user, query);
    const clipped = data.items.length > PDF_ROWS;
    if (clipped) data.items = data.items.slice(0, PDF_ROWS);
    const title = limited(url.searchParams.get("title"), 60, "Başlık") || "Stok";
    const pdf = tablePdf({
      now: clock(),
      title: `${title} Durumu`,
      subtitle: [query.state === "low" ? "Kritik seviyede" : query.state === "out" ? "Tükenen" : query.state === "negative" ? "Eksi stoktakiler" : "Tüm ürünler", query.category, query.q ? `“${query.q}”` : "", clipped ? `ilk ${PDF_ROWS.toLocaleString("tr-TR")} satır (tamamı Excel'de)` : ""].filter(Boolean).join(" · "),
      headers: ["Stok Kodu", "Ürün", "Kategori", "Mevcut", "Birim", "Kritik Seviye", "Birim Fiyat", "Değer", "Son Hareket", "Durum"],
      types: ["text", "text", "text", "text", "text", "text", "money", "money", "text", "text"],
      rows: data.items.map(item => [item.code, item.name, item.category, qtyText(item.qty), item.unit, item.minQty ? qtyText(item.minQty) : "", `${priceFormat.format(item.unitPrice || 0)} TL`, tl(item.value), dayText(item.lastMove), item.kind === "service" ? "Hizmet" : item.qty < 0 ? `Eksi (${qtyText(item.qty)} ${item.unit})` : item.qty <= 0 ? "Tükendi" : item.low ? "Kritik" : ""]),
      summary: [["Ürün", String(data.totals.count)], ["Kritik", String(data.totals.low)], ["Tükenen", String(data.totals.out)], ["Eksi Stok", String(data.totals.negative)], ["Stok Değeri", tl(data.totals.value)]],
      userName: user.display_name || user.username || "",
      ...header.pdf({ brand: office() }),
    });
    audit(user, "stock.list.exported", "list", { ...query, count: data.totals.count });
    sendBuffer(res, pdf, { type: "application/pdf", name: `${title}-durumu ${dayText(today())}.pdf`, inline: url.searchParams.get("download") !== "1" });
  });
  router.get("/api/workspace/stock/export.xlsx", async ({ req, res, url }) => {
    const user = auth.requirePermission(req, "stock.view");
    const data = list(user, listQuery(url.searchParams));
    const title = limited(url.searchParams.get("title"), 60, "Başlık") || "Stok";
    const number = value => qtyFormat.format(value || 0);
    const money = value => moneyFormat.format(value || 0);
    const columns = ["Stok Kodu", "Ürün", "Kategori", "Birim", "Mevcut", "Toplam Giriş", "Toplam Çıkış", "Kritik Seviye", "Birim Fiyat", "Değer", "Son Hareket", "Not"];
    const rows = data.items.map(item => ({ Kod: item.code, Ürün: item.name, Kategori: item.category, Birim: item.unit, Mevcut: number(item.qty), "Toplam Giriş": number(item.qtyIn), "Toplam Çıkış": number(item.qtyOut), "Kritik Seviye": number(item.minQty), "Birim Fiyat": priceFormat.format(item.unitPrice || 0), Değer: money(item.value), "Son Hareket": dayText(item.lastMove), Not: item.note }));
    const buffer = buildXlsx([{ name: title.slice(0, 31), columns, rows }], { now: clock(), title: `${title} Durumu` });
    audit(user, "stock.list.exported", "xlsx", { count: rows.length });
    sendBuffer(res, buffer, { type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet", name: `${title}-durumu ${dayText(today())}.xlsx` });
  });
  router.get("/api/workspace/stock/:id", async ({ req, res, params }) => {
    const user = auth.requirePermission(req, "stock.view");
    ok(res, detail(params.id, user));
  });
  // 2.5.0 BİRLEŞİK TUR 3 (3a; iyimser kilit, lib/row-version.mjs): stok kartı düzenleme formu açıldığı andaki kartın sürümünü (updatedAt) gönderir; kart o andan sonra
  // değiştiyse (başka biri düzeltti, alım hareketi Alış Fiyatı'nı güncelledi, Excel'den güncellendi) 409 stock-item-stale. Önceden tam form öbür kişinin düzeltmesini
  // sessizce geri yazıyordu (B Satış Fiyatı'nı 15 → 20 yaptı, yalnız notu değiştiren A'nın formu 15'i yazdı; arada girilen alımın 12'lik fiyatı 10'a döndü). Gövdede
  // updatedAt yoksa (eski istemci) denetim yok.
  const ITEM_STALE = { code: "stock-item-stale", message: "Bu stok kartı siz açtıktan sonra başka biri tarafından değiştirildi; değişikliğiniz kaydedilmedi. Kartı yenileyip yeniden deneyin." };
  // trace: izin ek alanı. priceReview: onaylanan fiyat elle yazılmış sayılmaz, Dönem Kilidi onu 31 Aralık'a taşımaz ve Devri Yenile'yi durdurmaz (lib/stock-price.mjs).
  function updateItem(user, previous, input, trace = {}) {
    store.run("UPDATE stock_items SET kind = ?, code = ?, name = ?, unit = ?, category = ?, min_qty = ?, unit_price = ?, sale_price = ?, vat_rate = ?, note = ?, updated_by = ?, updated_at = ? WHERE id = ?", input.kind, input.code, input.name, input.unit, input.category, input.minQty, input.unitPrice, input.salePrice, input.vatRate ?? null, input.note, user.id, now(), previous.id);
    audit(user, "stock.item.updated", previous.id, { previous: { name: previous.name, minQty: previous.minQty, unitPrice: previous.unitPrice }, ...input, ...trace });
  }
  router.put("/api/workspace/stock/:id", async ({ req, res, params }) => {
    const user = auth.requirePermission(req, "stock.manage");
    const opened = itemRow(params.id);
    const body = await readJson(req);
    let wrote = false;
    const result = store.tx(() => {
      // Kart yazım işleminin İÇİNDE yeniden okunur (birleşik tur 1 deseni): gövde beklenirken kart değiştiyse denetimler ve gövdede olmayan alanlar GÜNCEL karttan;
      // silindiyse 404.
      const previous = itemRow(opened.id);
      const input = itemInput({ ...previous, ...body }, previous);
      // 2.5.0 BİRLEŞİK TUR 4 (tur 3 dar kontrolü ORTA-1; Kasa açılışındaki desen): "değişiklik yok" kısa yolu işlemin İÇİNDE, GÜNCEL kartla ve sürüm denetiminden
      // ÖNCE — birleşmiş girdi kartta yazılacak her alanda güncel kartla aynıysa hiçbir şey yazılmaz, 200 + güncel kart. Önceden yanıtı kopan KENDİ kaydının yeniden
      // gönderimi (aynı form, eski sürüm) 409 "değişikliğiniz kaydedilmedi" alıyordu (kaydedilmişti).
      if (sameFields(previous, input, { texts: ["kind", "code", "name", "unit", "category", "vatRate", "note"], numbers: ["minQty", "unitPrice", "salePrice"] })) return detail(previous.id, user);
      assertRowVersion(body, previous, ITEM_STALE);
      wrote = true;
      if (store.get("SELECT 1 AS found FROM stock_items WHERE deleted_at IS NULL AND name = ? COLLATE NOCASE AND unit = ? COLLATE NOCASE AND id <> ?", input.name, input.unit, previous.id)) throw new HttpError(409, `“${input.name}” (${input.unit}) adlı başka bir ürün var.`);
      if (String(input.code).toLocaleLowerCase("tr-TR") !== String(previous.code || "").toLocaleLowerCase("tr-TR")) assertCodeFree(input.code, previous.id);
      updateItem(user, previous, input);
      return detail(previous.id, user);
    });
    if (wrote) changed(user, { itemId: opened.id });
    ok(res, result);
  });
  router.delete("/api/workspace/stock/:id", async ({ req, res, params }) => {
    const user = auth.requirePermission(req, "stock.manage");
    const item = itemRow(params.id);
    store.tx(() => {
      // v2.0.15: faturadan gelen hareketi olan ürün silinmez (fatura kalemi yasal belgedir; stok izi kopmaz). Önce fatura
      // iptal edilir ya da iade kesilir; fatura iptali hareketi zaten kaldırır.
      const linked = store.get("SELECT COUNT(*) AS n, MIN(inv.number) AS number FROM stock_moves m JOIN invoices inv ON inv.id = m.invoice_id WHERE m.item_id = ? AND m.invoice_id <> ''", item.id);
      if (linked?.n) throw new HttpError(409, `“${item.name}” ${linked.n} fatura kalemine bağlı (ör. ${linked.number || "taslak"}); fatura kalemi olan ürün silinmez. Önce faturayı iptal edin ya da iade kesin.`, { code: "invoice-linked", count: linked.n });
      const ordered = offers()?.itemBlock(item);
      if (ordered) throw new HttpError(409, ordered.message, { code: "offer-linked", offers: ordered.numbers });
      // Yumuşak silme: hareketler durur. Ödenmiş para gerçektir; Kasa'daki ve carideki karşılıkları silinmez.
      store.run("UPDATE stock_items SET deleted_by = ?, deleted_at = ? WHERE id = ?", user.id, now(), item.id);
      audit(user, "stock.item.deleted", item.id, { name: item.name });
    });
    changed(user, { itemId: item.id });
    ok(res, { id: item.id });
  });

  // ---------- Hareketler ----------
  // MM4 (2.4.3, göç 29): açılış stoku (elde olan; para yazılmaz) işaretle tanınır — Ana Defter B 153 / A 500 (miktar × birim fiyat). Yalnız giriş, yalnız
  // miktar (pay 'none'), faturasız ve iadesiz hareket açılış olabilir; açılış hareketi peşin/açık hesaba çevrilirse işaret düşer (alım olur).
  // Dar kontrol 3 (2.4.3, B-3): tanım göç v30 ile AYNI — işaretli olarak açılmış ya da açıklaması programın açılış metni ("Açılış stoku", "Açılış stoku
  // (Excel)") olan yalnız miktar girişi. Önceden yalnız önceki işarete bakılıyordu: açılış Düzenle ile peşine çevrilip (işaret düşer) yeniden "yalnız
  // miktar"a çevrilince işaret geri gelmiyor, açılış 153/500'den sessizce düşüyordu (Mutabakat Testi görmüyordu: defter ile işaret kendi içinde tutarlı).
  const openingFlag = move => ((move.isOpening || STOCK_OPENING_NOTES.includes(move.note)) && move.kind === "in" && move.pay === "none" && !move.invoiceId && !move.reason ? 1 : 0);
  // first (2.5.5 S-255-12): Düzenle ile yeniden yazılan faturanın hareketi stok kartındaki yerinde kalır: ilk yazıldığı an ve yazan { at, by }.
  function insertMove(user, itemId, move, { first = null } = {}) {
    const id = newId("smove");
    const method = move.pay === "cash" ? methodInput(move.method) : "cash";
    // v2.1.0 (bank.post): peşin (Kasa/banka/POS) hareket para satırıdır ve İşlem No'lu işlem başlığı alır; yalnız miktar ya da açık
    // hesap hareketi para satırı değildir.
    const finRef = move.pay === "cash" ? move.finRef || "" : "";
    const eventId = bank.eventFor("stock_moves", { kind: move.kind, pay: move.pay, amount: move.amount, date: move.date, method, fin_ref: finRef, pos: finRef ? move.pos || null : null });
    store.run(
      "INSERT INTO stock_moves (id, item_id, kind, qty, unit_price, amount, date, note, pay, reason, method, account_id, invoice_id, fin_ref, event_id, is_opening, created_by, created_at, updated_by, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)",
      id, itemId, move.kind, move.qty, move.unitPrice, move.amount, move.date, move.note, move.pay, move.reason || "", method, move.accountId || "", move.invoiceId || "", finRef, eventId, openingFlag(move), first ? first.by : user.id, first ? first.at : now(), first ? user.id : null, first ? now() : null,
    );
    return id;
  }
  const moveInput = (body, user, item, previous = null) => {
    const kind = text(body.kind) || previous?.kind || "in";
    if (!["in", "out"].includes(kind)) throw new HttpError(400, "Hareket türü giriş ya da çıkış olmalı.");
    const qty = qtyOf(body.qty);
    if (!(qty > 0)) throw new HttpError(400, "Miktar sıfırdan büyük olmalı.");
    const pay = PAY.has(text(body.pay)) ? text(body.pay) : "none";
    const unitPrice = priceOf(body.unitPrice);
    const amount = roundMoney(qty * unitPrice);
    if (pay !== "none" && !(amount > 0)) throw new HttpError(400, unitPrice > 0 ? "Tutar 0,00 TL çıkıyor (miktar × birim fiyat kuruşa yuvarlanınca). Miktarı ya da fiyatı kontrol edin." : "Kasa'ya ya da cariye yazmak için birim fiyat girin (tutar = miktar × birim fiyat).");
    // v2.0.13: müşteri iadesi — satıştan dönen mal (yalnız girişte). Kasa'da "Satış iadesi", caride alacak "Satış iadesi"
    // olarak görünür; alım sayılmaz (ürünün maliyet fiyatı değişmez).
    // 2.4.6 madde 10 (KS7.1 simetrisi): tedarikçiye iade — alıştan dönen mal (yalnız çıkışta; 'preturn'). Tedarikçi carisinde borç "Alış iadesi" (borcumuz
    // azalır; fatura kapamasında bağsız ödeme, en eski açık alış faturasını kapatır) ya da para tedarikçiden geri alınır (Kasa'ya / bankaya giriş). Satış
    // sayılmaz (600'e yazılmaz; 153 azalır). Önceden yalnız birim testte vardı (formda yol yoktu): tedarikçiye nedensiz çıkış bugünkü gibi yükümlülüktür (KS7.1).
    const reason = kind === "in" && text(body.reason) === "return" ? "return" : kind === "out" && text(body.reason) === "preturn" ? "preturn" : "";
    // Para yazan hareket (Kasa ya da cari) yönetim yetkisidir; yalnız miktar hareketini herkes girer.
    // v2.0.13: "Satış Yapma" yetkisi (stock.sell) satış ve müşteri iadesinde para yazdırır; alım ve tedarikçiye iade yönetim yetkisidir.
    const selling = (kind === "out" && reason !== "preturn") || reason === "return";
    if (pay !== "none" && !canUser(user, "stock.manage") && !(selling && canUser(user, "stock.sell"))) throw new HttpError(403, "Kasa'ya ya da cariye yazılan stok hareketi yönetim yetkisidir (satış ve iade için \"Satış Yapma\" yetkisi yeter). Yalnız miktarı girebilirsiniz.");
    const accountId = pay === "account" ? limited(body.accountId, 120, "Cari") : "";
    if (pay === "account" && !accountId) throw new HttpError(400, reason === "preturn" ? "İadenin yazılacağı tedarikçi carisini seçin." : kind === "in" ? "Alımın yazılacağı tedarikçi carisini seçin." : "Satışın yazılacağı müşteri carisini seçin.");
    if (accountId && !accounts()?.exists(accountId)) throw new HttpError(400, "Seçilen cari bulunamadı; silinmiş olabilir.");
    // v2.0.13: para Kasa'dan/Kasa'ya geçiyorsa yolu: nakit, havale/EFT ya da kredi kartı (POS).
    // 2.4.6 madde 10: tedarikçiye iadede kart yolu yok (kart satışı POS'tur, tedarikçinin firmanın kredi kartına iadesi değil): Açık Hesap + cari kartında
    // Tahsilat → Kredi Kartına İade (Geri Ödenen İade: bu iade).
    if (reason === "preturn" && pay === "cash" && methodInput(body.method) === "card") throw new HttpError(400, "Tedarikçiye iadede Kredi Kartı yolu yok. Para firmanın kredi kartına iade edildiyse Açık Hesap seçin, sonra cari kartında Tahsilat → Kredi Kartına İade girin (Geri Ödenen İade: bu iade).", { code: "preturn-card", field: "pay" });
    return { kind, qty, unitPrice, amount, date: period ? period.movementDate(body) : dateOf(body.date, "Tarih", today()), note: limited(body.note, 300, "Açıklama"), pay, reason, method: pay === "cash" ? methodInput(body.method) : "cash", accountId };
  };
  // Eksiye düşme kontrolü: çıkış mevcuttan fazlaysa sorulur (force ile kaydedilir; sayım farkı olabilir).
  function assertAvailable(item, move, previous, force) {
    if (move.kind !== "out" || force || item.kind === "service") return;
    const moves = movesOf(item.id).filter(row => row.id !== previous?.id);
    const available = stockLevel(item, moves).qty;
    if (move.qty > available + 1e-9) throw new HttpError(409, `Stokta ${qtyText(available)} ${item.unit} var; ${qtyText(move.qty)} ${item.unit} çıkış stoğu eksiye düşürür. ${afterText(roundQty(available - move.qty), item.unit)}`, { code: "stock-negative", available, after: roundQty(available - move.qty) });
  }
  const accountNote = (item, move) => `${move.reason === "return" ? "Satış iadesi" : move.reason === "preturn" ? "Alış iadesi" : `Stok ${move.kind === "in" ? "alımı" : "satışı"}`}: ${item.name} ${qtyText(move.qty)} ${item.unit} × ${tl(move.unitPrice)}${move.note ? ` · ${move.note}` : ""}`;
  // 2.5.0 İzleyen tur 2 — İş 5 (S238 = A'nın komşusu, ders 10; tasarım §20.5): faturasız müşteri iadesinin (açık hesaba) kestiği taksitler hareketin izine yazılır (audit 'stock.return.cuts':
  // { cuts: { kart: TL }, items: { kart: [kesilen taksitler] } } — iade belgesinin coverCuts / coverCutItems'ı gibi; iz silinmez, yedekle taşınır, göç gerekmez). Hareket silinince / düzeltilince
  // kart aynı taksitlere geri büyür (plans.growForInvoice items — iade iptaliyle aynı yardımcı); kaydı olmayan eski hareket bugünkü gibi (geri büyümez). Aynı işlemin içinde çağrılır.
  const RETURN_CUTS = "stock.return.cuts";
  function trimReturn(user, moveId, accountId, note) {
    // 2.5.7: iade kartı en çok kendi tutarı kadar küçültür (iade faturasındaki gibi).
    const trimmed = plans().trimCovers(accountId, user, note, { returnId: moveId, limit: Number(store.get("SELECT amount FROM stock_moves WHERE id = ?", moveId)?.amount) || 0 });
    if (trimmed.length) {
      const cuts = {};
      const items = {};
      for (const plan of trimmed) {
        cuts[plan.id] = roundMoney((cuts[plan.id] || 0) + plan.cut);
        items[plan.id] = [...(items[plan.id] || []), ...(plan.items || [])];
      }
      audit(user, RETURN_CUTS, moveId, { accountId, cuts, items });
    }
    return trimmed;
  }
  function undoReturnCuts(user, moveId, note) {
    const record = parseJson(store.get("SELECT payload_json AS j FROM audit_events WHERE type = ? AND entity_id = ? ORDER BY rowid DESC LIMIT 1", RETURN_CUTS, moveId)?.j, {});
    const cuts = record && typeof record.cuts === "object" && record.cuts ? record.cuts : {};
    if (!Object.keys(cuts).length || !plans()?.growForInvoice) return [];
    const grown = [];
    for (const [planId, cut] of Object.entries(cuts)) {
      const total = Number(store.get("SELECT total FROM plans WHERE id = ? AND deleted_at IS NULL", planId)?.total);
      if (!Number.isFinite(total)) continue;
      if (plans().growForInvoice(user, planId, Number(cut) || 0, roundMoney(total + (Number(cut) || 0)), note, { items: Array.isArray(record.items?.[planId]) ? record.items[planId] : null, unplanned: unplannedCut(cut, record.items?.[planId]) })) grown.push({ id: planId, grow: Number(cut) || 0 });
    }
    audit(user, RETURN_CUTS, moveId, { accountId: record.accountId || "", cuts: {}, items: {}, undone: true });
    return grown;
  }
  const lastCuts = moveId => parseJson(store.get("SELECT payload_json AS j FROM audit_events WHERE type = ? AND entity_id = ? ORDER BY rowid DESC LIMIT 1", RETURN_CUTS, moveId)?.j, {})?.cuts || {};
  // lib/return-recut.mjs'in stok ayağı: faturasız müşteri iadeleri (açık hesaba).
  const returnCuts = {
    list: accountId =>
      store
        .all("SELECT id, item_id AS itemId, kind, qty, unit_price AS unitPrice, amount, reason, note, created_at AS at FROM stock_moves WHERE account_id = ? AND kind = 'in' AND reason = 'return' AND pay = 'account' ORDER BY created_at, rowid", accountId)
        .map(move => ({ ...move, accountId, cards: Object.keys(lastCuts(move.id)) })),
    undo: (user, move, note) => undoReturnCuts(user, move.id, note),
    cut(user, move, note) {
      const item = store.get("SELECT name, unit FROM stock_items WHERE id = ?", move.itemId) || { name: "", unit: "" };
      asOf(store, { until: move.at, ref: move.id }, () => trimReturn(user, move.id, move.accountId, note || accountNote(item, move)));
    },
  };
  function syncAccount(user, item, moveId, move, previousAccountId = "", createdAt = "", entryId = "") {
    const service = accounts();
    if (!service?.stockEntry) return [];
    const touched = new Set([previousAccountId].filter(Boolean));
    if (move.pay === "account") {
      service.stockEntry.upsert(user, moveId, { accountId: move.accountId, kind: move.kind === "in" ? "credit" : "debt", amount: move.amount, date: move.date, note: accountNote(item, move), createdAt, entryId });
      touched.add(move.accountId);
    } else service.stockEntry.remove(moveId);
    return [...touched];
  }
  const publishAccounts = (user, ids) => ids.forEach(id => events?.publish("workspace.changed", { kind: "accounts", accountId: id, actorId: user.id, actorName: user.display_name }, { except: user.id }));
  // 2.5.0 İzleyen tur 3 (§21.2): iadenin küçülttüğü / geri büyüttüğü her kart (fatura yolu publishAll gibi — açık kart penceresi ve Taksitler, zil).
  const publishCards = (user, ids) => new Set(ids).forEach(planId => changed(user, { kind: "plans", planId }));

  // v2.1.0 Aşama 8 (plan §3.7 #8): peşin havale/EFT satış, alım ve iade banka hesabına bağlanır (fin_ref); istek kimliği, Benzer İşlem, K7
  // (alım ve iade bankadan çıkar), bankadan çıkış bank.move ister. Stok girişi (alım ya da müşteri iadesi) = bankadan çıkış.
  const banking = bankForm(bankModule);
  const bankOut = move => move.kind === "in";
  // K2 (plan §3.7 #8, §4.6): stok alımında kart yolu kurumsal kartla ödemedir (309); satışta POS, müşteri iadesinde POS iadesi (2.2.0).
  const corporate = move => move.kind === "in" && move.reason !== "return";
  router.post("/api/workspace/stock/:id/moves", async ({ req, res, params }) => {
    const user = auth.requirePermission(req, "stock.move");
    const item = itemRow(params.id);
    const body = await readJson(req);
    const input = moveInput(body, user, item);
    // 2.2.0: satışta POS (posId, taksit sayısı, provizyon), müşteri iadesinde POS İadesi.
    input.finRef = input.pay === "cash" ? banking.ref({ method: input.method, value: body.bankAccountId, date: input.date, corporate: corporate(input), posId: body.posId, posRefundOf: body.posRefundOf }) : "";
    input.pos = input.finRef ? posMetaOf(body) : null;
    banking.requireOut(user, bankOut(input), input.finRef);
    const k7 = banking.negative([input.finRef], input.date, banking.forced(body));
    let touched = [];
    let trimmed = [];
    // Hakem K4 (plan §3.3 sırası "1 istek kimliği → 2 prepare"): eksi stok ve Kasa ön denetimleri istek kimliği bakışından SONRA, işlemin içinde.
    // Önceden önce çalışıyordu: stoğu ya da Kasa'yı 0'a indiren hareketin yinelemesi 409 stock-negative / cash-negative alıyordu.
    // 2.4.9 C1 TUR 1 (madde 4; plans.mjs assertPlanLive ile aynı desen): ürün isteğin başında okunur; gövde beklenirken (await readJson) ürün silinirse
    // satış silinmiş ürüne yazılıyor, yanıt yazımdan SONRA 404 oluyordu (kullanıcı yineler → cariye çift borç / Kasa'ya çift giriş). İşlemin içinde
    // yeniden denetlenir: silinmişse 404, hiçbir şey yazılmaz.
    const prepare = () => {
      itemRow(item.id);
      assertAvailable(item, input, null, body.force === true);
      if (input.kind === "in" && input.pay === "cash") cash?.guardOut?.(input.amount, input.date, body.cashForce === true, input.method);
    };
    const posted = bank.post({ user, module: "stock", op: "create", requestId: banking.requestId(req, body), scope: "stock.move.create", body: { ...body, itemId: item.id }, similarOk: body.similarOk === true, prepare, guard: k7.guard, write: () => {
      k7.capture();
      const writeOff = returnGuard(input, item.id);
      const moveId = insertMove(user, item.id, input);
      touched = syncAccount(user, item, moveId, input);
      // Alımda birim fiyat verildiyse ürünün son birim fiyatı güncellenir (stok değeri güncel kalsın).
      const cardPrice = input.kind === "in" && input.reason !== "return" && input.unitPrice > 0 && canUser(user, "stock.manage");
      if (cardPrice) store.run("UPDATE stock_items SET unit_price = ?, updated_at = ? WHERE id = ?", input.unitPrice, now(), item.id);
      // cardPrice (2.5.7): giriş kartın fiyatını yazdı mı — sonradan silinen girişte kart bununla geri okunur (lib/stock-price.mjs).
      audit(user, input.kind === "in" ? (input.reason === "return" ? "stock.return" : "stock.in") : input.reason === "preturn" ? "stock.preturn" : "stock.out", moveId, { itemId: item.id, itemName: item.name, ...input, ...(input.kind === "in" && input.reason !== "return" ? { cardPrice } : {}) });
      // v2.0.13: veresiye satışı taksitlendir — satış carinin borcunu bir kez yazar; kart bu borcu vadelere böler
      // (mevcut borcu taksitlendiren kart, ikinci kez borç yazmaz).
      const plan = body.installments && typeof body.installments === "object" ? body.installments : null;
      // Tedarikçiye iade (2.4.6 madde 10) satış değildir: taksitlendirilmez.
      if (plan && input.kind === "out" && input.pay === "account" && input.reason !== "preturn") {
        if (!canUser(user, "plans.manage")) throw new HttpError(403, "Satışı taksitlendirmek taksit yönetimi yetkisidir.");
        const account = accounts()?.detail ? accounts().detail(input.accountId, user) : null;
        const count = Math.trunc(Number(plan.count));
        // Vade satış tarihinden önce olamaz (v2.0.13).
        if (period) period.dueDate(text(plan.firstDue), { from: input.date, label: "İlk Vade" });
        const distribution = plans()?.validDistribution ? plans().validDistribution({ count, firstDue: plan.firstDue, everyMonths: plan.everyMonths }, input.amount) : null;
        if (account && distribution) plans().createForAccount(user, account, { total: input.amount, count, firstDue: text(plan.firstDue), everyMonths: Math.trunc(Number(plan.everyMonths) || 1), note: accountNote(item, input), coversBalance: true, saleMoveId: moveId });
      }
      // Açık hesaba müşteri iadesi: borç azalır; taksitlendirilmiş borç kalandan büyük kalmasın (kart da küçülür).
      if (input.reason === "return" && input.pay === "account" && plans()?.trimCovers) trimmed = trimReturn(user, moveId, input.accountId, accountNote(item, input));
      writeOff?.check();
      return { id: moveId };
    } });
    k7.prime(posted);
    const id = posted?.replayed ? posted.refId : posted.id;
    if (posted?.replayed) return ok(res, { ...detail(item.id, user), moveId: id, replayed: true, trimmedPlans: [] });
    changed(user, { itemId: item.id });
    if (input.pay === "cash") changed(user, { kind: "cash" });
    publishAccounts(user, touched);
    if (trimmed.length) changed(user, { kind: "plans" });
    ok(res, { ...detail(item.id, user), moveId: id, trimmedPlans: seesPlans(user) ? trimmed : trimmed.map(plan => ({ id: plan.id })) });
  });
  const moveOf = (itemId, moveId) => {
    const move = store.get("SELECT id, kind, qty, unit_price AS unitPrice, amount, date, note, pay, reason, method, account_id AS accountId, invoice_id AS invoiceId, event_id AS eventId, fin_ref AS finRef, is_opening AS isOpening, created_by AS createdBy, created_at AS createdAt FROM stock_moves WHERE item_id = ? AND id = ?", itemId, limited(moveId, 120, "Hareket"));
    if (!move) throw new HttpError(404, "Stok hareketi bulunamadı. Başka biri silmiş olabilir.");
    return move;
  };
  // Kasa'ya etkisi: peşin satış Kasa'ya giriş, peşin alım ve nakit iade Kasa'dan çıkış (düzeltme/silme koruması için).
  const cashSide = move => (move && move.pay === "cash" && Number(move.amount) > 0 ? { kind: move.kind === "out" ? "in" : "out", amount: move.amount, method: move.method || "cash", date: move.date } : null);
  // 2.5.0 BİRLEŞİK TUR 1 (YB-1): hareket düzeltmesinde iyimser kilit (lib/row-version.mjs; gövdede updatedAt varsa).
  const MOVE_STALE = { code: "stock-move-stale", message: "Bu stok hareketi siz açtıktan sonra başka biri tarafından değiştirildi; düzeltmeniz kaydedilmedi. Listeyi yenileyip yeniden deneyin." };
  const onAccount = move => move.kind === "out" && move.pay === "account";
  // S-258-116 = A: değersiz yazılmış satışın malı stoktan müşteri iadesiyle dönüyorsa program durur. Yazımdan önce kurulur, sonra denetlenir.
  const returnGuard = (move, itemId, op = "") => (move.reason === "return" && move.pay === "account" ? invoices()?.stockReturnGuardOf?.(move.accountId, itemId, `stock-return${op}`) : null);
  /**
   * Silinen ya da azalan açık hesap satış, Borç Yaz satırının kurallarıyla durur: değersiz yazılmış tutar (S-258-99 = A) ve taksit indirimi (S-258-101 = A) açıkta kalmaz. Yazımdan önce kurulur. kept: satıştan
   * cariye kalan. Kart borcunu hareketin cari satırıyla, satışla açılan kart hareketin kendisiyle tanır.
   */
  function saleGuard(user, move, op) {
    if (!onAccount(move)) return null;
    const debtIds = [move.id, store.get("SELECT id FROM account_entries WHERE source = 'stock' AND source_id = ?", move.id)?.id];
    const writeOff = invoices()?.writeOffGuardOf?.(move.accountId, debtIds, `stock-${op}`);
    const discounts = plans()?.discountGuard?.(move.accountId, user, { debtIds });
    return {
      check(kept = 0) {
        if (kept >= move.amount - 0.005) return;
        writeOff?.check();
        discounts?.check(op === "delete" ? "Stok hareketi silinemez" : "Stok hareketi düzeltilemez", { debt: kept });
      },
    };
  }
  const requireMoveRight = (user, move) => {
    if (move.invoiceId) throw new HttpError(409, "Bu hareket bir faturadan geldi; Fatura ekranından iptal edin ya da iade faturası kesin.", { code: "invoice-linked", invoiceId: move.invoiceId });
    if (canUser(user, "stock.manage")) return;
    if (move.createdBy !== user.id || move.pay !== "none") throw new HttpError(403, "Bu hareketi yalnızca yönetici, uzman ve muhasebe değiştirebilir.");
  };
  router.put("/api/workspace/stock/:id/moves/:moveId", async ({ req, res, params }) => {
    const user = auth.requirePermission(req, "stock.move");
    const item = itemRow(params.id);
    // Gövde okunmadan önceki denetimler yalnız erken yanıt içindir (yok / yetkisiz / kilitli dönem); karar aşağıda işlemin İÇİNDE güncel satırla yinelenir.
    const opened = moveOf(item.id, params.moveId);
    requireMoveRight(user, opened);
    // 2.5.2 D4a tur 1 — devir satırı koruması (lib/devir/kurallar.mjs; tasarım §4.4 madde 3): devrin yazdığı açılış satırı normal ekrandan değişmez.
    assertNotDevirRow({ devirRun: devirRunOf(store, "stock_moves", opened.id) }, { what: "Bu stok hareketi", date: opened.date, rol: devirRoleOf(store, "stock_moves", opened.id) });
    period?.assertOpen(opened.date, "Bu stok hareketi");
    const body = await readJson(req);
    // 2.5.0 BİRLEŞİK TUR 1 (YB-1; routes/accounts.mjs PUT entries ile aynı): eksi stok, Kasa ve banka (K7) denetimleri, gövdeyle birleştirme ve Değişiklik
    // Geçmişi'nin "önceki"si yazım işleminin İÇİNDE yeniden okunan güncel hareketten (önceden isteğin başındaki okuma gövde beklenirken eskiyordu: arada başka
    // kullanıcı aynı hareketi düzeltirse Kasa "Engelle" atlanıyordu). Gövdede updatedAt varsa iyimser kilit: hareket form açıldıktan sonra değiştiyse 409.
    const current = []; // bank.post'un "prev"i: prepare güncel satırı koyar (adım 3 ondan sonra okur)
    let step = null;
    let touched = [];
    let cards = new Set();
    const result = bank.post({
      user,
      module: "stock",
      op: "update",
      prev: current,
      requestId: banking.requestId(req, body),
      scope: "stock.move.update",
      body: { ...body, moveId: opened.id },
      guard: (outcome, ctx) => step?.k7.guard?.(outcome, ctx),
      // 2.4.9 C1 TUR 1 (madde 4): gövde beklenirken ürün silinirse düzeltme yazılmaz (POST …/moves ile aynı; işlemin içinde, 404).
      // 2.5.0 BS-3 (d): aynı desen hareketin kendisi için — gövde beklenirken hareket silinirse 404 "Stok hareketi bulunamadı" (önceden UPDATE 0 satır,
      // cari satırı silinmiş harekete yeniden yazılıyor, kapı 409 ledger-integrity "yöneticinize bildirin" ile geri alıyordu).
      prepare: () => {
        const product = itemRow(item.id);
        const previous = moveOf(item.id, opened.id);
        assertRowVersion(body, rowVersion(store, "stock_moves", previous.id), MOVE_STALE);
        requireMoveRight(user, previous);
        period?.assertOpen(previous.date, "Bu stok hareketi");
        const input = moveInput({ ...previous, ...body, kind: previous.kind }, user, product, previous);
        assertAvailable(product, input, previous, body.force === true);
        cash?.guardChange?.(cashSide(previous), cashSide(input), body.cashForce === true);
        const before = { method: previous.pay === "cash" ? previous.method || "cash" : "", finRef: previous.finRef };
        const moved = previous.pay !== input.pay || (previous.method || "cash") !== (input.method || "cash") || Math.abs(Number(previous.amount) - input.amount) > 0.004 || previous.date !== input.date;
        const finRef = input.pay === "cash" ? banking.ref({ method: input.method, value: body.bankAccountId, date: input.date, previous: before, changed: moved, corporate: corporate(input), posId: body.posId, posRefundOf: body.posRefundOf }) : "";
        if (finRef !== (previous.finRef || "")) banking.requireOut(user, bankOut(previous), finRef);
        const k7 = banking.negative([previous.finRef, finRef], previous.date < input.date ? previous.date : input.date, banking.forced(body));
        current.push(previous);
        step = { product, previous, input, finRef, k7 };
      },
      write: () => {
        const { product, previous, input, finRef, k7 } = step;
        k7.capture();
        const guard = saleGuard(user, previous, "edit");
        const writeOff = returnGuard(input, item.id, "-edit");
        const purchase = previous.kind === "in" && !previous.reason && canUser(user, "stock.manage");
        const settled = purchase && !input.reason && previous.date !== input.date ? settledPrices(store, [item.id]) : [];
        // 2.5.7 G13: açılış stokuna para yazılmaz (amount 0, değeri miktar × birim fiyat); düzeltme tutar yazınca kartın Toplam Giriş'i açılış kadar büyüyordu.
        // Para yazılan alıma çevrilip geri alınan açılış, açıklaması programın metni olmasa da açılıştır: ilk hâli düzeltme izinden okunur.
        const wasOpening = Number(previous.isOpening) === 1 || Boolean(input.pay === "none" && previous.pay !== "none" && store.get("SELECT 1 AS found FROM audit_events WHERE entity_id = ? AND type = 'stock.move.updated' AND json_extract(payload_json, '$.previous.isOpening') = 1 LIMIT 1", previous.id));
        const opening = openingFlag({ ...input, isOpening: wasOpening });
        if (opening) input.amount = Number(previous.isOpening) === 1 && previous.qty === input.qty && samePrice(previous.unitPrice, input.unitPrice) ? previous.amount : 0;
        // Peşin ↔ açık hesap geçişi: para satırı olmaktan çıkan hareketin olayı iptal olur, yeniden peşin olan yeni olay alır.
        const eventId = bank.eventFor("stock_moves", { kind: previous.kind, pay: input.pay, amount: input.amount, date: input.date, method: input.method || "cash", fin_ref: finRef, event_id: previous.eventId, pos: finRef ? posMetaOf(body) : null });
        store.run("UPDATE stock_moves SET qty = ?, unit_price = ?, amount = ?, date = ?, note = ?, pay = ?, reason = ?, method = ?, account_id = ?, fin_ref = ?, event_id = ?, is_opening = ?, updated_by = ?, updated_at = ? WHERE id = ?", input.qty, input.unitPrice, input.amount, input.date, input.note, input.pay, input.reason || "", input.method || "cash", input.accountId, finRef, eventId, opening, user.id, now(), previous.id);
        touched = syncAccount(user, product, previous.id, input, previous.accountId);
        // 2.5.0 İzleyen tur 2 — İş 5 (§20.5): müşteri iadesinin düzeltmesi iade faturasının Düzenle'si gibi — eski kesim kayıtlı taksitlere geri büyür, yeni iade karar (4) ile yeniden keser.
        // 2.5.0 İzleyen tur 3 (§21.2): kartı küçülten / geri büyüten iade değişen kartları öbür ekranlara bildirir (fatura yolu publishAll gibi).
        cards = new Set();
        // 2.5.5 G7 (S-255-11 = A): miktar, fiyat, tutar, tarih ve cari aynıysa (yalnız açıklama düzeltildi) taksitlere dokunulmaz; kesim izi olduğu gibi kalır.
        const back = move => move.reason === "return" && move.pay === "account";
        const same = back(previous) && back(input) && previous.date === input.date && previous.accountId === input.accountId && ["qty", "unitPrice", "amount"].every(key => Math.abs((Number(previous[key]) || 0) - (Number(input[key]) || 0)) < 1e-9);
        const grown = [];
        if (!same && previous.reason === "return" && previous.pay === "account") grown.push(...undoReturnCuts(user, previous.id, "Stok iadesi düzeltildi"));
        if (!same && input.reason === "return" && input.pay === "account" && plans()?.trimCovers) for (const plan of trimReturn(user, previous.id, input.accountId, accountNote(product, input))) cards.add(plan.id);
        // S-258-68 = A: düzeltilen iade baştan bu hâliyle yazılmış gibidir; ondan sonraki iadeler kartı yeniden keser.
        const stays = back(input) && (!back(previous) || input.accountId === previous.accountId);
        const later = same || !(back(previous) || back(input)) ? null : returnRecut()?.recutLater(user, { accountId: stays ? input.accountId : previous.accountId, since: previous.createdAt, include: stays ? previous.id : "", note: "Stok iadesi düzeltildi", grown });
        plans()?.settleGrown?.(user, previous.accountId, later?.grown || grown, "Stok iadesi düzeltildi");
        for (const id of [...grown.map(plan => plan.id), ...(later?.cards || [])]) cards.add(id);
        // S-258-77 = A: düzeltilen açık hesap satış / alıştan sonra yazılmış iadeler de taksitlere yeniden paylaştırılır; yalnız büyüyen satış kartı büyütmez (S242 = A).
        const change = roundMoney(input.amount - previous.amount);
        const moved = ["kind", "reason", "pay", "date", "accountId"].some(key => (previous[key] || "") !== (input[key] || "")) || (input.kind === "out" ? change < 0 : change !== 0);
        if (moved && !back(previous) && !back(input)) for (const id of new Set([previous.accountId, input.accountId].filter(Boolean))) for (const planId of returnRecut()?.settleAfter(user, id, previous.createdAt, "Stok hareketi düzeltildi") || []) cards.add(planId);
        guard?.check(onAccount(input) && input.accountId === previous.accountId ? input.amount : 0);
        writeOff?.check();
        // 2.5.7 (S-256-3a = A): düzeltilen girişin fiyatı kartta duruyorsa kart da düzelir; iadeye çevrilen giriş hiç alınmamış gibidir, yeniden alışa çevrilince fiyatı geri gelir. Fiyatsız girişe sonradan yazılan fiyat fiyatsız karta geçer.
        const cardPrice = purchase && !input.reason && input.unitPrice > 0 && !(Number(previous.unitPrice) > 0) && !(Number(product.unitPrice) > 0);
        if (cardPrice) store.run("UPDATE stock_items SET unit_price = ?, updated_at = ? WHERE id = ?", input.unitPrice, now(), item.id);
        audit(user, "stock.move.updated", previous.id, { itemId: item.id, previous, ...input, finRef, ...(cardPrice ? { cardPrice } : {}) });
        const fallen = purchase && (input.reason || !samePrice(previous.unitPrice, input.unitPrice)) ? [{ itemId: item.id, price: previous.unitPrice, id: previous.id, at: previous.createdAt }] : [];
        if (fallen.length || settled.length) refreshCardPrices(store, [...fallen, ...settled], lastTraceAt(store));
        else if (previous.kind === "in" && previous.reason === "return" && !input.reason && input.unitPrice > 0 && canUser(user, "stock.manage")) restoreCardPrice(store, item.id, previous.id, lastTraceAt(store));
        return { id: previous.id };
      },
    });
    step?.k7.prime(result);
    changed(user, { itemId: item.id });
    changed(user, { kind: "cash" });
    publishAccounts(user, touched);
    publishCards(user, cards);
    ok(res, detail(item.id, user));
  });
  router.delete("/api/workspace/stock/:id/moves/:moveId", async ({ req, res, params, url }) => {
    const user = auth.requirePermission(req, "stock.move");
    const item = itemRow(params.id);
    const previous = moveOf(item.id, params.moveId);
    requireMoveRight(user, previous);
    // 2.5.2 D4a tur 1 — devir satırı koruması (lib/devir/kurallar.mjs; tasarım §4.4 madde 3): devrin yazdığı açılış satırı normal ekrandan değişmez.
    assertNotDevirRow({ devirRun: devirRunOf(store, "stock_moves", previous.id) }, { what: "Bu stok hareketi", date: previous.date, rol: devirRoleOf(store, "stock_moves", previous.id) });
    period?.assertOpen(previous.date, "Bu stok hareketi");
    cash?.guardChange?.(cashSide(previous), null, url.searchParams.get("cashForce") === "1", "Bu stok hareketi silinince");
    let accountId = "";
    let cards = [];
    const k7 = banking.negative([previous.finRef], previous.date, banking.forced(null, url));
    const result = bank.post({
      user,
      module: "stock",
      op: "delete",
      prev: previous,
      guard: k7.guard,
      write: () => {
        k7.capture();
        const guard = saleGuard(user, previous, "delete");
        const entryId = store.get("SELECT id FROM account_entries WHERE source = 'stock' AND source_id = ?", previous.id)?.id || "";
        store.run("DELETE FROM stock_moves WHERE id = ?", previous.id);
        accountId = accounts()?.stockEntry ? accounts().stockEntry.remove(previous.id) : "";
        // 2.5.0 İzleyen tur 2 — İş 5 (S238 = A'nın komşusu; §20.5): silinen müşteri iadesinin kestiği taksitler aynı taksitlere geri büyür (iade iptali gibi).
        if (previous.reason === "return" && previous.pay === "account") {
          const grown = undoReturnCuts(user, previous.id, "Stok iadesi silindi");
          // S-258-68 = A: silinen iadeden sonraki iadeler taksitlere yeniden paylaştırılır.
          const later = returnRecut()?.recutLater(user, { accountId: previous.accountId, since: previous.createdAt, note: "Stok iadesi silindi", grown });
          plans()?.settleGrown?.(user, previous.accountId, later?.grown || grown, "Stok iadesi silindi");
          cards = [...new Set([...grown.map(plan => plan.id), ...(later?.cards || [])])];
        } else if (previous.pay === "account") cards = returnRecut()?.settleAfter(user, previous.accountId, previous.createdAt, "Stok hareketi silindi") || [];
        guard?.check();
        trash?.add({ kind: "stock-move", ref: previous.id, title: item.name, detail: `${previous.kind === "in" ? "Giriş" : "Çıkış"} ${qtyText(previous.qty)} ${item.unit}${previous.note ? ` · ${previous.note}` : ""}`, payload: { ...previous, entryId, itemId: item.id, itemName: item.name, unit: item.unit }, user });
        audit(user, "stock.move.deleted", previous.id, { itemId: item.id, itemName: item.name, ...previous });
        if (previous.kind === "in" && !previous.reason && canUser(user, "stock.manage")) refreshCardPrices(store, [{ itemId: item.id, price: previous.unitPrice, id: previous.id, at: previous.createdAt }], lastTraceAt(store));
        return { id: previous.id };
      },
    });
    k7.prime(result);
    changed(user, { itemId: item.id });
    if (previous.pay === "cash") changed(user, { kind: "cash" });
    publishAccounts(user, [accountId].filter(Boolean));
    publishCards(user, cards);
    ok(res, detail(item.id, user));
  });
  router.get("/api/workspace/stock/:id/hareketler.pdf", async ({ req, res, params, url }) => {
    const user = auth.requirePermission(req, "stock.view");
    const item = detail(params.id, user);
    const payText = move => (move.pay === "cash" && (move.method || "cash") !== "cash" ? `${methodLabel(move.method, move.kind === "out" || move.reason === "return" ? "in" : "out")} ile ${move.kind === "in" ? (move.reason === "return" ? "iade edildi" : "ödendi") : move.reason === "preturn" ? "iade alındı" : "tahsil"}` : move.pay === "cash" ? (move.kind === "in" ? (move.reason === "return" ? "Kasa'dan iade edildi" : "Kasa'dan ödendi") : move.reason === "preturn" ? "Kasa'ya iade alındı" : "Kasa'ya tahsil") : move.pay === "account" ? `Cari: ${move.accountName}` : "");
    const pdf = tablePdf({
      now: clock(),
      title: `Stok Hareketleri · ${item.name}`,
      subtitle: [item.code ? `Kod ${item.code}` : "", item.category, `Birim: ${item.unit}`].filter(Boolean).join(" · "),
      headers: ["Tarih", "İşlem", "Açıklama", "Giriş", "Çıkış", "Kalan", "Birim Fiyat", "Tutar", "Ödeme"],
      types: ["text", "text", "text", "text", "text", "text", "money", "money", "text"],
      rows: item.moves.map(move => [dayText(move.date), move.reason === "return" ? "Satıştan İade" : move.reason === "preturn" ? "Alıştan İade" : move.kind === "in" ? "Giriş" : "Çıkış", move.note || "", move.kind === "in" ? qtyText(move.qty) : "", move.kind === "out" ? qtyText(move.qty) : "", qtyText(move.balance), move.unitPrice ? `${priceFormat.format(move.unitPrice)} TL` : "", move.amount ? tl(move.amount) : "", payText(move)]),
      summary: [["Mevcut", `${qtyText(item.qty)} ${item.unit}`], ["Toplam Giriş", `${qtyText(item.qtyIn)} ${item.unit}`], ["Toplam Çıkış", `${qtyText(item.qtyOut)} ${item.unit}`], ["Değer", tl(item.value)]],
      userName: user.display_name || user.username || "",
      ...header.pdf({ brand: office() }),
    });
    sendBuffer(res, pdf, { type: "application/pdf", name: `Stok ${item.name}.pdf`, inline: url.searchParams.get("download") !== "1" });
  });

  // ---------- Excel'den toplu alım ----------
  // Bilinen kolonlar (ürün, kod, birim, kategori, miktar, fiyat, kritik seviye, not) alanlara; miktar "Açılış stoku"
  // girişi olur (para yazılmaz). Aynı ad + birim ile ürün varsa atlanır ya da (güncelle seçilirse) bilgileri yenilenir.
  router.post("/api/workspace/stock/import/preview", async ({ req, res }) => {
    auth.requirePermission(req, "stock.manage");
    const body = await readJson(req, { limit: 40_000_000 });
    const matrix = matrixText(body.matrix); // 31e: sayı hücresi Türkçe ondalık metin (money.mjs cellText)
    const headerAt = findHeaderRow(matrix, { mapper: mapStockHeaders });
    if (headerAt < 0) throw new HttpError(400, "Sayfada başlık satırı bulunamadı.");
    const headers = matrix[headerAt].map(sanitizeCell);
    const rows = matrix.slice(headerAt + 1, headerAt + 1 + MAX_IMPORT);
    const roles = body.roles && typeof body.roles === "object" ? body.roles : inferRolesByValues(headers, rows, mapStockHeaders(headers), "stock");
    ok(res, { headerAt, headers, roles, rows: matrix.length - headerAt - 1, gate: validateRows(headers, rows, roles, "stock", { headerAt }) });
  });
  // 2.4.8 I1: kalıcı istek kimliği (lib/import-request.mjs; kapsam "stock.import"): yanıt kaybolup yeniden "Ürünleri Oluştur"a basılınca yükleme ikinci kez
  // işlenmez, ilk yüklemenin raporu ve bildirimi döner (replayed; önceden ikinci istek "0 ürün açıldı, N satır atlandı" diyordu). Denetim ve kayıt işlemde.
  const imports = createImportRequests({ store, now: clock });
  router.post("/api/workspace/stock/import", async ({ req, res }) => {
    const user = auth.requirePermission(req, "stock.manage");
    const body = await readJson(req, { limit: 40_000_000 });
    const ticket = imports.ticket(req, body, user, IMPORT_SCOPES.stock);
    const matrix = matrixText(body.matrix); // 31e: sayı hücresi Türkçe ondalık metin (money.mjs cellText)
    const headerAt = Math.max(0, Math.trunc(Number(body.headerAt) || 0));
    const headers = (matrix[headerAt] || []).map(cell => String(cell ?? "").replace(/\s+/g, " ").trim());
    const roles = body.roles && typeof body.roles === "object" ? body.roles : {};
    const columnOf = role => {
      const found = Object.entries(roles).find(([, value]) => value === role);
      return found ? Number(found[0]) : -1;
    };
    const col = Object.fromEntries(["code", "name", "unit", "category", "qty", "price", "salePrice", "vat", "min", "note", "kind"].map(role => [role, columnOf(role)]));
    const extraColumns = Object.entries(roles).filter(([, value]) => value === "extra").map(([index]) => Number(index)).filter(index => headers[index]);
    if (col.name < 0) throw new HttpError(400, "Ürün adı kolonunu seçin.");
    const mode = body.mode === "update" ? "update" : "skip";
    const defaultUnit = unitLabel(limited(body.unit, 20, "Birim"));
    const cell = (row, index) => (index >= 0 ? sanitizeCell(row[index]) : "");
    const number = (row, index) => {
      const value = parseQty(cell(row, index));
      return Number.isFinite(value) && value >= 0 && value <= MAX_QTY ? roundQty(value) : 0;
    };
    const money = (row, index) => {
      const value = parseAmount(cell(row, index));
      return Number.isFinite(value) && value >= 0 ? Math.round(value * 10000) / 10000 : 0;
    };
    const rows = matrix.slice(headerAt + 1, headerAt + 1 + MAX_IMPORT);
    // skipped: aktarılmayan satırlar; notes: aktarılan ama bir alanı boş bırakılan satırlar (KDV oranı tanınmadı, Stok Kodu başka üründe).
    const report = { created: 0, updated: 0, skipped: [], skippedTotal: 0, notes: [], vatUnknown: 0, vatKept: 0, codeCleared: 0, opening: 0, truncated: Math.max(0, matrix.length - headerAt - 1 - MAX_IMPORT) };
    let skippedTotal = 0;
    const skip = (index, reason) => {
      skippedTotal += 1;
      if (report.skipped.length < 500) report.skipped.push({ row: headerAt + index + 2, reason });
      report.skippedTotal = skippedTotal;
    };
    const replayed = store.tx(() => {
      const prior = imports.replay(ticket);
      if (prior) return prior;
      const same = []; // fiyatı karttakiyle aynı gelen ürünler (lib/stock-price.mjs importConfirms)
      const confirms = importConfirms(store);
      rows.forEach((row, index) => {
        if (!Array.isArray(row) || !row.some(value => sanitizeCell(value))) return;
        const name = cell(row, col.name).slice(0, 160);
        if (!name) return skip(index, "Ürün adı boş");
        const kind = /^(hizmet|servis|işçilik|iscilik)/i.test(cell(row, col.kind)) ? "service" : "product";
        const input = { kind, name, code: cell(row, col.code).slice(0, 60), unit: unitLabel(cell(row, col.unit) || defaultUnit), category: cell(row, col.category).slice(0, 80), minQty: number(row, col.min), unitPrice: money(row, col.price), salePrice: money(row, col.salePrice), vatRate: col.vat >= 0 ? vatCell(cell(row, col.vat)) : null, note: cell(row, col.note).slice(0, 1000) };
        // Gözden geçirme 2.4.3 (5c): satır AKTARILIR, yalnız alan boş kalır — "atlandı" sayılmaz (notes; bildirim "N satırda KDV Oranı tanınmadı").
        // Dar kontrol 2.4.3 (D3): tanınmayan KDV yalnız AKTARILAN satırda sayılır (atlanan satır "boş bırakıldı" diye de sayılıyordu); güncellenen
        // üründe kayıtlı oran korunur (COALESCE) — "boş bırakıldı" değil "korundu" denir.
        const vatBad = input.vatRate === undefined;
        if (vatBad) input.vatRate = null;
        const vatNote = kept => {
          if (!vatBad) return;
          if (kept) report.vatKept += 1;
          else report.vatUnknown = (report.vatUnknown || 0) + 1;
          if (report.notes.length < 500) report.notes.push({ row: headerAt + index + 2, reason: `KDV oranı “${cell(row, col.vat)}” tanınmadı (%0, %1, %10, %20); ${kept ? "kayıtlı oran korundu" : "boş bırakıldı"}` });
        };
        const fields = extraColumns.map(column => ({ label: headers[column].slice(0, 80), value: cell(row, column).slice(0, 1000) })).filter(field => field.value);
        // İki ayrı indeksli arama (kodla, sonra ad + birimle): binlerce satırda da hızlı.
        // Kod tek başına kimlik sayılmaz (Excel'deki sıra numarası olabilir): aynı kod ancak ad da aynıysa aynı ürün.
        const existing = (input.code && store.get("SELECT id, vat_rate AS vatRate, unit_price AS unitPrice FROM stock_items WHERE deleted_at IS NULL AND code = ? AND name = ? COLLATE NOCASE", input.code, input.name)) || store.get("SELECT id, vat_rate AS vatRate, unit_price AS unitPrice FROM stock_items WHERE deleted_at IS NULL AND name = ? COLLATE NOCASE AND unit = ? COLLATE NOCASE", input.name, input.unit);
        if (existing && mode === "skip") return skip(index, "Bu ürün zaten var");
        // v2.0.16: Stok Kodu tektir; başka üründe kullanılan kod bu satıra yazılmaz (ürün yine aktarılır, rapora düşer).
        if (input.code && store.get("SELECT 1 AS found FROM stock_items WHERE deleted_at IS NULL AND code = ? COLLATE NOCASE AND id <> ?", input.code, existing?.id || "")) {
          report.codeCleared = (report.codeCleared || 0) + 1;
          if (report.notes.length < 500) report.notes.push({ row: headerAt + index + 2, reason: `Stok Kodu “${input.code}” başka üründe; kod boş bırakıldı` });
          input.code = "";
        }
        if (existing) {
          store.run(
            "UPDATE stock_items SET code = CASE WHEN ? <> '' THEN ? ELSE code END, category = CASE WHEN ? <> '' THEN ? ELSE category END, min_qty = CASE WHEN ? > 0 THEN ? ELSE min_qty END, unit_price = CASE WHEN ? > 0 THEN ? ELSE unit_price END, sale_price = CASE WHEN ? > 0 THEN ? ELSE sale_price END, vat_rate = COALESCE(?, vat_rate), note = CASE WHEN ? <> '' THEN ? ELSE note END, updated_by = ?, updated_at = ? WHERE id = ?",
            input.code, input.code, input.category, input.category, input.minQty, input.minQty, input.unitPrice, input.unitPrice, input.salePrice, input.salePrice, input.vatRate, input.note, input.note, user.id, now(), existing.id,
          );
          if (input.unitPrice > 0 && samePrice(existing.unitPrice, input.unitPrice) && confirms(existing.id)) same.push(existing.id);
          report.updated += 1;
          vatNote(existing.vatRate !== null && existing.vatRate !== undefined);
          return;
        }
        vatNote(false);
        const id = insertItem(user, input, fields);
        const qty = kind === "service" ? 0 : number(row, col.qty);
        if (qty > 0) {
          insertMove(user, id, { kind: "in", qty, unitPrice: input.unitPrice, amount: 0, date: today(), note: "Açılış stoku (Excel)", pay: "none", accountId: "", isOpening: true });
          report.opening += 1;
        }
        report.created += 1;
      });
      audit(user, "stock.imported", "import", { created: report.created, updated: report.updated, skipped: report.skippedTotal, file: limited(body.fileName, 200, "Dosya adı"), ...(same.length ? { samePrice: same } : {}) });
      // Bildirim metni tek yerde (ekran bunu gösterir): atlanan satır ile alanı boş bırakılan satır ayrı sayılır. I1: kimlikle saklanan rapora girsin diye işlemde.
      const n = value => value.toLocaleString("tr-TR");
      const parts = [`${n(report.created)} ürün açıldı${report.opening ? `, ${n(report.opening)} ürüne açılış stoku yazıldı` : ""}${report.updated ? `, ${n(report.updated)} ürün güncellendi` : ""}.`];
      if (report.skippedTotal) parts.push(`${n(report.skippedTotal)} satır atlandı (${[...new Set(report.skipped.map(item => item.reason))].join("; ")}).`);
      if (report.vatUnknown) parts.push(`${n(report.vatUnknown)} satırda KDV Oranı tanınmadı, boş bırakıldı (faturada seçilir; %0, %1, %10, %20 olabilir).`);
      if (report.vatKept) parts.push(`${n(report.vatKept)} satırda KDV Oranı tanınmadı; ürünün kayıtlı KDV Oranı korundu.`);
      if (report.codeCleared) parts.push(`${n(report.codeCleared)} satırda Stok Kodu başka üründe kullanıldığı için kod boş bırakıldı.`);
      report.message = parts.join(" ");
      imports.remember(ticket, report);
      return null;
    });
    if (replayed) return ok(res, replayed);
    changed(user, {});
    ok(res, report);
  });

  // ---------- Diğer modüller için ----------
  // Kasa (v2.1.0, K5): Kasa'dan ödenen alımlar (çıkış) ve Kasa'ya tahsil edilen satışlar (giriş) tek kaynaktan (lib/bank/money-lines.mjs,
  // kaynak 7) okunur. Ürün silinse de para gerçektir; kalır.
  // v2.0.15: faturanın stoklu kalemleri. Hareket faturaya bağlıdır (invoice_id); para faturadan yazılır (pay = 'none').
  // reason: '' (alış girişi / satış çıkışı), 'return' (satıştan iade: giriş), 'preturn' (alıştan iade: çıkış).
  // Alışta ürünün birim fiyatı (stok değeri ve maliyet) faturanın iskontolu TL birim maliyetiyle güncellenir.
  const invoiceStock = {
    itemFor(itemId) {
      const item = store.get(`${ITEM_SQL} WHERE i.id = ? AND i.deleted_at IS NULL`, String(itemId || ""));
      if (!item) throw new HttpError(400, "Faturadaki ürün stokta bulunamadı; silinmiş olabilir.", { code: "item-missing" });
      return item;
    },
    // v2.0.16 (müşteri): "Stoğa Mal Alışı"nda stokta olmayan ürün için kart, faturanın kaydıyla AYNI işlemde açılır.
    // Aynı ad ve birimde kart varsa o kullanılır (çift kart açılmaz).
    createFor(user, { name, unit, code = "", salePrice = 0, unitPrice = 0, vatRate = null, invoiceId = "" }) {
      const input = itemInput({ name, unit, code, salePrice, unitPrice, vatRate, kind: "product" });
      const existing = store.get("SELECT id FROM stock_items WHERE deleted_at IS NULL AND name = ? COLLATE NOCASE AND unit = ? COLLATE NOCASE", input.name, input.unit);
      if (existing) return { id: existing.id, created: false };
      assertCodeFree(input.code);
      const id = insertItem(user, input);
      audit(user, "stock.item.created", id, { name: input.name, unit: input.unit, code: input.code, opening: 0, from: "invoice", invoiceId });
      return { id, created: true };
    },
    codeOwner: code => (String(code || "").trim() ? store.get("SELECT id, name FROM stock_items WHERE deleted_at IS NULL AND code = ? COLLATE NOCASE", String(code).trim()) || null : null),
    available(itemId, exceptInvoiceId = "") {
      const item = this.itemFor(itemId);
      const moves = movesOf(item.id).filter(move => !exceptInvoiceId || move.invoiceId !== exceptInvoiceId);
      return stockLevel(item, moves).qty;
    },
    add(user, { itemId, kind, qty, unitPrice, amount, date, note, reason = "", invoiceId, force = false, unitCost = 0, first = null }) {
      const item = this.itemFor(itemId);
      if (item.kind === "service") return "";
      const move = { kind, qty: roundQty(qty), unitPrice, amount: roundMoney(amount), date, note: String(note || "").slice(0, 300), pay: "none", reason, accountId: "", invoiceId };
      if (kind === "out" && !force) {
        const available = stockLevel(item, movesOf(item.id)).qty;
        if (move.qty > available + 1e-9) throw new HttpError(409, `“${item.name}” stokta ${qtyText(available)} ${item.unit} var; faturadaki ${qtyText(move.qty)} ${item.unit} stoğu eksiye düşürür. ${afterText(roundQty(available - move.qty), item.unit)}`, { code: "stock-negative", available, after: roundQty(available - move.qty), itemId: item.id, itemName: item.name });
      }
      const id = insertMove(user, item.id, move, { first });
      if (kind === "in" && reason === "" && unitCost > 0) store.run("UPDATE stock_items SET unit_price = ?, updated_at = ? WHERE id = ?", Math.round(unitCost * 10000) / 10000, now(), item.id);
      return id;
    },
    // Fatura iptalinde: faturanın hareketleri silinir. Girişin silinmesi stoğu eksiye düşürecekse (mal satılmış) sorulur.
    removeFor(invoiceId, { force = false } = {}) {
      const moves = store.all("SELECT id, item_id AS itemId, kind, qty FROM stock_moves WHERE invoice_id = ?", invoiceId);
      if (!force) {
        for (const move of moves.filter(row => row.kind === "in")) {
          const item = store.get(`${ITEM_SQL} WHERE i.id = ?`, move.itemId);
          if (!item || item.kind === "service") continue;
          const left = stockLevel(item, movesOf(item.id).filter(row => row.invoiceId !== invoiceId)).qty;
          if (left < -1e-9) throw new HttpError(409, `“${item.name}” bu faturayla girdi ve bir kısmı çıktı; iptal stoğu ${qtyText(left)} ${item.unit} yapar. ${afterText(left, item.unit)}`, { code: "stock-negative", itemId: item.id, itemName: item.name, available: left, after: left });
        }
      }
      store.run("DELETE FROM stock_moves WHERE invoice_id = ?", invoiceId);
      return [...new Set(moves.map(move => move.itemId))];
    },
    // 2.5.7 (S-255-18 = A): belgenin karta yazdığı fiyatlar etkisi geri alınmadan ÖNCE okunur, kart SONRA yenilenir. removeFor'a konmaz: Düzenle de onu çağırır, belge yeniden yazılmadan kart okunamaz.
    pricesOf: invoiceId => invoicePricesOf(store, invoiceId),
    // traced: belgenin izi yazıldıktan sonra çağrılıyor (Düzenle).
    restorePrice: (itemId, invoiceId) => restoreCardPrice(store, itemId, invoiceId, lastTraceAt(store)),
    // 2.5.8 (S-258-31 = A): geri yüklenen faturanın ürünleri — stok geri yüklemeyle azalıp eksiye düşüyorsa sorulur (bütün ürünler tek soruda).
    levels: itemIds => new Map(itemIds.map(itemId => [itemId, stockLevel(store.get(`${ITEM_SQL} WHERE i.id = ?`, itemId), movesOf(itemId)).qty])),
    assertLevels(itemIds, before, force = false) {
      if (force) return;
      const after = this.levels(itemIds);
      const short = itemIds.filter(itemId => after.get(itemId) < -1e-9 && after.get(itemId) < before.get(itemId) - 1e-9).map(itemId => ({ ...store.get("SELECT name, unit, kind FROM stock_items WHERE id = ?", itemId), before: before.get(itemId), after: after.get(itemId) })).filter(item => item.kind !== "service");
      if (short.length) throw new HttpError(409, `Belge geri gelince stok eksiye düşer: ${short.map(item => `“${item.name}” ${qtyText(item.before)} ${item.unit} iken ${qtyText(item.after)} ${item.unit} olur`).join("; ")}.`, { code: "stock-negative", available: short[0].before, after: short[0].after });
    },
    refreshPrices: (prices, { traced = false } = {}) => refreshCardPrices(store, prices, traced ? lastTraceAt(store) : now()),
    publish: (user, itemIds) => itemIds.forEach(itemId => changed(user, { itemId })),
  };
  // Sol menüdeki rozet: kritik seviyedeki ya da tükenen (kritik seviyesi tanımlı) ürün sayısı ve adları.
  // 2.4.3 H2 (fatura yükte hız testi): rozet açık her pencereden, başkasının her kaydından sonra istenir (5 pencerede 10 dk'da 1.619 istek);
  // her istek bütün stok hareketlerini okuyordu (20.000 hareket ~35 ms). Sonuç veri tabanına bir yazma olana kadar saklanır: total_changes()
  // bu bağlantının her INSERT/UPDATE/DELETE'inde artar, data_version başka bir bağlantının kesinleşen yazmasında değişir (fatura listesindeki
  // ödeme durumu önbelleğiyle aynı kural). Veri tabanı işleminin içinde (yazma henüz kesinleşmemiş, geri alınabilir) önbellek ne okunur ne yazılır.
  let alertsCache = { key: "", value: null };
  function alerts() {
    const inTx = store.inTransaction;
    const key = `${store.get("SELECT total_changes() AS n").n}|${store.get("PRAGMA data_version").data_version}`;
    if (!inTx && alertsCache.key === key && alertsCache.value) return alertsCache.value.map(item => ({ ...item }));
    // 2.4.3 B9 (fatura paketi): göstergeler ayrışık (Kritik / Tükenen / Eksi); rozet dikkat isteyen hepsini (item.low) kapsar.
    const data = list({ role: "admin" }, {});
    const value = data.items.filter(item => item.low).map(item => ({ id: item.id, name: item.name, qty: item.qty, unit: item.unit, minQty: item.minQty }));
    if (!inTx) alertsCache = { key, value: value.map(item => ({ ...item })) };
    return value;
  }
  const deletedList = () =>
    store.all("SELECT i.id, i.name, i.unit, i.deleted_at AS deletedAt, i.deleted_by AS actorId, COALESCE(u.display_name, '') AS actorName FROM stock_items i LEFT JOIN users u ON u.id = i.deleted_by WHERE i.deleted_at IS NOT NULL").map(item => ({
      id: `stock:${item.id}`,
      kind: "stock",
      title: item.name,
      detail: `Birim: ${item.unit}`,
      deletedAt: item.deletedAt,
      actorId: item.actorId,
      actorName: item.actorName,
      restorable: true,
      note: "Hareketleriyle Stok listesine geri döner.",
    }));
  function restoreDeleted(user, id) {
    const item = store.get("SELECT id, name, unit FROM stock_items WHERE id = ? AND deleted_at IS NOT NULL", id);
    if (!item) throw new HttpError(404, "Bu ürün zaten geri yüklenmiş.");
    if (store.get("SELECT 1 AS found FROM stock_items WHERE deleted_at IS NULL AND name = ? COLLATE NOCASE AND unit = ? COLLATE NOCASE", item.name, item.unit)) throw new HttpError(409, `“${item.name}” adıyla başka bir ürün açılmış; önce onun adını değiştirin.`);
    store.tx(() => {
      store.run("UPDATE stock_items SET deleted_at = NULL, deleted_by = NULL, updated_by = ?, updated_at = ? WHERE id = ?", user.id, now(), item.id);
      audit(user, "stock.item.restored", item.id, { name: item.name });
    });
    changed(user, { itemId: item.id });
    return `“${item.name}” ürünü geri geldi.`;
  }
  function restoreMove(user, entry, payload, { force = false, banking = null } = {}) {
    if (!["in", "out"].includes(payload.kind)) throw new HttpError(409, "Hareketin bilgisi eksik; geri yüklenemez.");
    const item = store.get("SELECT id, name, unit, deleted_at AS deletedAt FROM stock_items WHERE id = ?", payload.itemId);
    if (!item) throw new HttpError(409, "Hareketin ürünü artık yok; geri yüklenemez.");
    if (item.deletedAt) throw new HttpError(409, `“${payload.itemName}” ürünü silinmiş. Önce ürünü geri yükleyin.`);
    // v2.0.26 (A7, B7): kapanmış dönemdeki hareket geri yüklenmez; tutar kuruşa yuvarlanır; yol katı okunur (tanınmayan yol
    // 400 — önceden sessizce nakit sayılıyordu).
    period?.restoreDate(payload.date, "Bu stok hareketi");
    // 2.5.8 (S-258-33 = A): cariye yazılmış hareket yarım dönmez (önceden cari silinmişse yalnız miktar dönüyor, borç ya da alacak kayboluyordu).
    if (payload.pay === "account" && !accounts()?.exists(payload.accountId)) {
      const name = payload.accountName || store.get("SELECT name FROM accounts WHERE id = ?", payload.accountId)?.name || "";
      throw new HttpError(409, name ? `“${name}” carisi silinmiş. Önce cariyi geri yükleyin.` : "Hareketin carisi silinmiş. Önce cariyi geri yükleyin.", { code: "stock-restore-account" });
    }
    const pay = PAY.has(payload.pay) ? payload.pay : "none";
    const move = { kind: payload.kind, qty: Number(payload.qty) || 0, unitPrice: Number(payload.unitPrice) || 0, amount: roundMoney(Number(payload.amount) || 0), date: payload.date, note: payload.note || "", pay, reason: payload.reason === "return" && payload.kind === "in" ? "return" : payload.reason === "preturn" && payload.kind === "out" ? "preturn" : "", method: pay === "cash" ? methodInput(payload.method) : "cash", accountId: pay === "account" ? payload.accountId : "", isOpening: Number(payload.isOpening) === 1 };
    // GG2 (K13/7): peşin satış/alışın banka hesabı bağı da döner (hesap silinmişse bağsız; söylenir).
    const kept = pay === "cash" ? bank.keepRef(payload.finRef, { method: move.method, date: move.date }) : { ref: "", dropped: "" };
    // Yargıç K2 (plan §3.8, §9.2/7, §3.9): banka bağlı satırda kaynak modül yetkisi + bank.move, pasif hesap 400, K7 son durumla.
    const k7 = banking?.restore(user, { refs: [kept.ref], date: move.date, force, permission: "stock.move" }) || { capture() {}, guard: null, prime() {} };
    let cards = [];
    const result = bank.post({
      user,
      module: "stock",
      op: "restore",
      prev: payload,
      guard: k7.guard,
      write: () => {
        k7.capture();
        if (!store.get("SELECT 1 AS found FROM stock_moves WHERE id = ?", entry.ref)) {
          const writeOff = returnGuard(move, item.id, "-restore");
          store.run(
            "INSERT INTO stock_moves (id, item_id, kind, qty, unit_price, amount, date, note, pay, reason, method, account_id, fin_ref, event_id, is_opening, created_by, created_at, updated_by, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)",
            entry.ref, item.id, move.kind, move.qty, move.unitPrice, move.amount, move.date, move.note, move.pay, move.reason, move.method, move.accountId, kept.ref,
            bank.eventFor("stock_moves", { kind: move.kind, pay: move.pay, amount: move.amount, date: move.date, method: move.method, event_id: payload.eventId || "" }), openingFlag(move), payload.createdBy || user.id, payload.createdAt || now(), user.id, now(),
          );
          const back = move.reason === "return" && move.pay === "account";
          // Cari satırı eski kimliğiyle döner: onu içine almış Mevcut Borç kartı borcunu kimliğinden tanır (plans.mjs nameCoverDebts).
          syncAccount(user, item, entry.ref, move, "", payload.createdAt || "", payload.entryId || "");
          // 2.5.0 İzleyen tur 2 — İş 5 (§20.5): geri yüklenen müşteri iadesi kartı yeniden küçültür (silmede geri büyümüştü; kayıtla).
          if (back && plans()?.trimCovers) {
            cards = trimReturn(user, entry.ref, move.accountId, accountNote(item, move)).map(plan => plan.id);
            // S-258-68 = A: hiç silinmemiş gibi — kart, iadenin ilk yazıldığı andaki deftere göre kesilir; sonraki iadeler de yeniden.
            const later = returnRecut()?.recutLater(user, { accountId: move.accountId, since: payload.createdAt || "", include: entry.ref, note: "Stok iadesi geri yüklendi" });
            cards = [...new Set([...cards, ...(later?.cards || [])])];
          } else if (move.pay === "account") cards = returnRecut()?.settleAfter(user, move.accountId, payload.createdAt || "", "Stok hareketi geri yüklendi") || [];
          writeOff?.check();
        }
        trash.markRestored(entry.id, user);
        audit(user, "stock.move.restored", entry.ref, { itemId: item.id, kind: move.kind, qty: move.qty });
        // Hiç silinmemiş gibi (S-258-26 = A): kimin geri yüklediği fark etmez; giriş karta yazmışsa fiyatı döner (yetkisiz kullanıcının girişi karta zaten yazmamıştır).
        if (move.kind === "in" && !move.reason && move.unitPrice > 0) restoreCardPrice(store, item.id, entry.ref, lastTraceAt(store));
      },
    });
    k7.prime(result);
    changed(user, { itemId: item.id });
    changed(user, { kind: "cash" });
    // 2.5.0 İzleyen tur 3 (§21.2): geri yüklenen hareket kartı değiştirdiyse cari ve kart ekranları da yenilenir.
    if (cards.length) {
      publishAccounts(user, [move.accountId]);
      publishCards(user, cards);
    }
    return `Stok hareketi geri eklendi.${kept.dropped ? ` ${bank.droppedText(kept.dropped)}` : ""}`;
  }
  const fingerprint = () => {
    const row = store.get("SELECT (SELECT COUNT(*) || '/' || COALESCE(MAX(COALESCE(updated_at, created_at)), '') FROM stock_moves) AS m, (SELECT COUNT(*) || '/' || COALESCE(MAX(updated_at), '') FROM stock_items) AS i");
    return `${row.m}|${row.i}`;
  };

  return { alerts, returnCuts, deletedList, restoreDeleted, restoreMove, fingerprint, list, detail, invoiceStock, itemRow };
}
