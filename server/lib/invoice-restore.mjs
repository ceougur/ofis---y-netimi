// 2.5.8 (S-258-31 = A) — silinen kaydedilmiş fatura bütün etkileriyle döner. Silme, kendi işleminde değiştirdiği satırların önceki ve sonraki hâlini Silinenler'deki kayda yazar (capture);
// geri yükleme aynı satırları yerine koyar (apply). Sonuç hesaplanmaz, okunur: belge hiç silinmemiş gibi olur.
//   SIKI: taksit kartı, çek / senet ve iadelerin kart kaydı. Silmenin bıraktığı hâlde değilse geri yükleme durur (o arada yapılan iş ezilmez); nedeni ve kartın adı söylenir.
//   GEVŞEK: bağlar (Kapatılacak Fatura, mahsup). O arada değiştiyse fatura bağsız döner ve söylenir; mahsubun karşı belgesi de Silinenler'deyse mahsup o belgenin kaydına geçer.
import { HttpError, parseJson } from "./http.mjs";
import { roundMoney } from "./money.mjs";

export const EFFECTS_VERSION = 1;
const CUTS = "stock.return.cuts";
const SPREAD = "account.discount.spread";
const STAMPS = new Set(["updated_at", "updated_by", "__rowid"]);
// Yerine koyma sırası: satır, bağlı olduğu satırdan sonra.
const TABLES = ["invoices", "stock_moves", "cheques", "cheque_events", "account_entries", "plans", "plan_items", "plan_entries", "invoice_offsets"];
const CARD_TABLES = new Set(["plans", "plan_items", "plan_entries"]);
const BONDS = new Set(["account_entries", "cheque_events"]);
const same = (a, b) => (a ?? "") === (b ?? "") || (typeof a === "number" && typeof b === "number" && Math.abs(a - b) < 0.000001);
const clean = ({ __rowid, ...row }) => row;

/** Silinenler'deki kayıt bütün etkileri taşıyor mu (2.5.7 ve öncesinin silmesi taşımaz: belge "İptal Edildi" döner). */
export const hasEffects = payload => payload?.effects?.v === EFFECTS_VERSION && Boolean(payload.effects.invoice?.id);

export function createInvoiceRestore({ store, bank, audit }) {
  const lastTrace = () => store.get("SELECT COALESCE(MAX(rowid), 0) AS seq FROM audit_events").seq;
  const stateOf = (type, id, until) => store.get("SELECT payload_json AS json FROM audit_events WHERE entity_id = ? AND type = ? AND rowid <= ? ORDER BY rowid DESC LIMIT 1", id, type, until)?.json || "";
  const debtsInTrash = accountId => new Map(store.all("SELECT id, payload_json AS json FROM trash WHERE restored_at IS NULL AND kind = 'account-entry' AND instr(payload_json, ?) > 0", accountId).map(row => [row.id, JSON.stringify(parseJson(row.json, {}).cards || null)]));
  // Kartın taksitleri ve tutarı: silmeden sonra karta dokunulduysa ayrışır.
  const cardPrint = id => {
    const plan = store.get("SELECT total, status, deleted_at AS gone FROM plans WHERE id = ?", id);
    return plan ? `${roundMoney(plan.total)}|${plan.status}|${plan.gone ? 1 : 0}|${store.all("SELECT id, amount FROM plan_items WHERE plan_id = ? ORDER BY id", id).map(item => `${item.id}=${roundMoney(item.amount)}`).join(";")}` : "";
  };

  // Kart satırının kartı.
  const cardOf = row => (row.table === "plans" ? row.id : (row.before || row.added || {}).plan_id || store.get(`SELECT plan_id AS id FROM ${row.table} WHERE id = ?`, row.id)?.id || "");

  /** Silmeden ÖNCE çağrılır; dönen işlev silmenin etkileri yazıldıktan sonra (aynı işlemde) yükü verir. invoice: { id, accountId }. */
  function watch({ id, accountId }) {
    const start = lastTrace();
    const debts = debtsInTrash(accountId);
    return () => {
      const touched = store.touchedRows(TABLES);
      if (!touched) return null;
      const rows = [];
      let issued = null;
      for (const table of TABLES) {
        const { before, added } = touched[table];
        for (const row of before) {
          const live = store.get(`SELECT rowid AS __rowid, * FROM ${table} WHERE id = ?`, row.id);
          if (table === "invoices" && row.id === id) {
            issued = row;
            continue;
          }
          if (!live) {
            rows.push({ table, id: row.id, rowid: row.__rowid, before: clean(row) });
            continue;
          }
          const keys = Object.keys(row).filter(key => !STAMPS.has(key) && !same(row[key], live[key]));
          if (keys.length) rows.push({ table, id: row.id, set: Object.fromEntries(keys.map(key => [key, [row[key], live[key]]])) });
        }
        for (const row of added) rows.push({ table, id: row.id, added: clean(row) });
      }
      if (!issued) return null;
      const cards = new Set(rows.filter(row => CARD_TABLES.has(row.table)).map(cardOf).filter(Boolean));
      const traces = [];
      const freed = {};
      for (const row of store.all(`SELECT type, entity_id AS id, payload_json AS json FROM audit_events WHERE rowid > ? AND type IN ('${CUTS}', '${SPREAD}', 'plan.trimmed', 'plan.grown') ORDER BY rowid`, start)) {
        if (row.type === CUTS || row.type === SPREAD) {
          if (!traces.some(item => item.type === row.type && item.id === row.id)) traces.push({ type: row.type, id: row.id, before: stateOf(row.type, row.id, start) });
          continue;
        }
        const value = Number(parseJson(row.json, {}).freed) || 0;
        if (value) freed[row.id] = roundMoney((freed[row.id] || 0) + (row.type === "plan.grown" ? -value : value));
      }
      for (const item of traces) item.after = stateOf(item.type, item.id, lastTrace());
      const carried = [...debtsInTrash(accountId)].filter(([key, json]) => debts.has(key) && debts.get(key) !== json).map(([key, json]) => ({ id: key, before: debts.get(key), after: json }));
      return { v: EFFECTS_VERSION, rowid: issued.__rowid, invoice: clean(issued), rows, cards: Object.fromEntries([...cards].map(planId => [planId, cardPrint(planId)])), traces, freed, carried };
    };
  }

  // Satırı silinmeden önceki yerine yazar: aynı günün kayıtları arasındaki sıra değişmez (yeri dolduysa sona; yazım anı yine kendisinindir).
  function putBack(table, row, rowid) {
    const free = Number(rowid) > 0 && !store.get(`SELECT 1 AS found FROM ${table} WHERE rowid = ?`, rowid);
    const values = { ...(free ? { rowid: Number(rowid) } : {}), ...row };
    if (row.event_id) values.event_id = bank.eventFor(table, row);
    store.run(`INSERT INTO ${table} (${Object.keys(values).join(", ")}) VALUES (${Object.keys(values).map(() => "?").join(", ")})`, ...Object.values(values));
  }

  /** Kart, silmenin bıraktığı hâlde değil mi: değişen kartların kimlikleri. */
  const changedCards = effects => Object.entries(effects.cards || {}).filter(([id, print]) => cardPrint(id) !== print).map(([id]) => id);

  const liveOf = item => store.get(`SELECT * FROM ${item.table} WHERE id = ?`, item.id);
  const asLeft = (item, live) => Object.entries(item.set).every(([key, [, left]]) => same(live?.[key], left));
  function setBack(item) {
    const keys = Object.keys(item.set);
    const live = liveOf(item);
    // Para satırının işlem başlığı da bağın geri geldiğini görsün.
    if (live?.event_id) bank.eventFor(item.table, { ...live, ...Object.fromEntries(keys.map(key => [key, item.set[key][0]])) });
    store.run(`UPDATE ${item.table} SET ${keys.map(key => `${key} = ?`).join(", ")} WHERE id = ?`, ...keys.map(key => item.set[key][0]), item.id);
  }
  const wasChanged = what => new HttpError(409, `${what} Hiçbir kayıt değişmedi; belge Silinenler'de kalır.`, { code: "invoice-restore-changed" });

  /**
   * Belgenin kartlar dışındaki etkileri (stok, cari, çek, bağlar). fits(offset): mahsup iki belgeye de sığıyor mu; handOver(offset, rowid): sığmayan mahsup, karşı belgesi de Silinenler'deyse onun
   * kaydına geçer → o belgenin adı. Dönüş: kurulamayan bağlar { entries, offsets, waiting: mahsubu bekleten belgelerin adları } ve düşen banka bağının nedeni.
   */
  function applyRecords(effects, { fits = () => true, handOver = () => "" } = {}) {
    const lost = { entries: 0, offsets: 0, waiting: [], dropped: "" };
    for (const table of TABLES.filter(name => name !== "invoices" && !CARD_TABLES.has(name))) {
      for (const item of effects.rows.filter(row => row.table === table)) {
        const live = liveOf(item);
        if (item.added) {
          if (live) store.run(`DELETE FROM ${table} WHERE id = ?`, item.id);
          continue;
        }
        if (item.before) {
          if (live) throw wasChanged("Belgenin bir hareketi zaten var.");
          const row = { ...item.before };
          if (table === "invoice_offsets" && !fits(row)) {
            const other = handOver(row, item.rowid);
            if (other) lost.waiting.push(other);
            else lost.offsets += 1;
            continue;
          }
          if (row.fin_ref) {
            const kept = bank.keepRef(row.fin_ref, { method: row.method, date: row.date });
            row.fin_ref = kept.ref;
            lost.dropped ||= kept.dropped;
          }
          putBack(table, row, item.rowid);
          continue;
        }
        if (BONDS.has(table) && Object.keys(item.set).every(key => key === "invoice_id")) {
          if (live && asLeft(item, live)) setBack(item);
          else lost.entries += 1;
          continue;
        }
        if (!live || !asLeft(item, live)) throw wasChanged("Belgenin çeki / senedi ya da hareketi bu arada değişti.");
        setBack(item);
      }
    }
    return lost;
  }

  /**
   * Taksit kartları ve iadelerin kart kaydı. Dönüş: { grown: büyüyen kartlar [{ id, grow }], cards: yeniden açılan / büyüyen kartlar }. nameOf(kartlar): iletinin kart adları.
   * onlyCard: yalnız bu kart (belgenin kendi taksit kartı; '' = hiçbiri) yerine konur, öbür kartlar ve iadelerin kart kaydı bugünkü hâliyle kalır.
   */
  function applyCards(user, full, note, nameOf, onlyCard = null) {
    const effects = onlyCard === null ? full : {
      ...full, traces: [], carried: [], freed: {},
      cards: Object.fromEntries(Object.entries(full.cards || {}).filter(([id]) => id === onlyCard)),
      rows: full.rows.filter(row => onlyCard && CARD_TABLES.has(row.table) && cardOf(row) === onlyCard),
    };
    const changed = changedCards(effects);
    if (changed.length) throw wasChanged(`Belge silindikten sonra ${nameOf(changed)} değişti.`);
    const totals = new Map(Object.keys(effects.cards || {}).map(id => [id, store.get("SELECT total, status, deleted_at AS gone FROM plans WHERE id = ?", id)]));
    const rows = effects.rows.filter(row => CARD_TABLES.has(row.table) || row.table === "invoices");
    for (const item of rows) {
      const live = liveOf(item);
      if (item.added) {
        if (live) store.run(`DELETE FROM ${item.table} WHERE id = ?`, item.id);
      } else if (item.before) {
        if (live) throw wasChanged("Taksit bu arada yeniden yazılmış.");
        putBack(item.table, item.before, item.rowid);
      } else if (item.table === "plan_entries") {
        if (live && asLeft(item, live)) setBack(item);
      } else {
        if (!live || !asLeft(item, live)) throw wasChanged(item.table === "invoices" ? "Belge silindikten sonra aynı carinin iadesi ya da faturası değişti." : `Belge silindikten sonra ${nameOf([item.id])} değişti.`);
        setBack(item);
      }
    }
    for (const item of effects.traces) {
      if (stateOf(item.type, item.id, lastTrace()) !== item.after) throw wasChanged("Belge silindikten sonra carinin stok iadesi ya da taksit indirimi değişti.");
      audit(user, item.type === CUTS ? "stock.return.cuts" : "account.discount.spread", item.id, item.before ? parseJson(item.before, {}) : item.type === CUTS ? { accountId: effects.invoice.account_id || "", cuts: {}, items: {}, undone: true } : { ...parseJson(item.after, {}), items: {} });
    }
    for (const item of effects.carried || []) {
      const live = store.get("SELECT payload_json AS json FROM trash WHERE id = ? AND restored_at IS NULL", item.id);
      const payload = parseJson(live?.json, null);
      if (!payload || JSON.stringify(payload.cards || null) !== item.after) continue;
      const { cards, ...rest } = payload;
      const before = parseJson(item.before, null);
      store.run("UPDATE trash SET payload_json = ? WHERE id = ?", JSON.stringify(before ? { ...rest, cards: before } : rest), item.id);
    }
    const grown = [];
    const cards = [];
    const traces = [];
    for (const [id, was] of totals) {
      const next = store.get("SELECT name, total, status, deleted_at AS gone FROM plans WHERE id = ?", id);
      if (!next || !was) continue;
      if (was.gone && !next.gone) audit(user, "plan.restored", id, { name: next.name, reason: "invoice-restored", note });
      else if (was.status !== next.status) audit(user, "plan.updated", id, { previous: { status: was.status, total: was.total }, status: next.status, total: next.total, reason: "cover-invoice-restored", note });
      const grow = roundMoney(Number(next.total) - Number(was.total));
      if (grow > 0.005) grown.push({ id, grow });
      if (!next.gone && next.status === "active" && (grow > 0.005 || was.status !== next.status)) cards.push(id);
      const freed = roundMoney(effects.freed?.[id] || 0);
      if (!(Math.abs(grow) > 0.005) && !freed) continue;
      const write = () => audit(user, freed < 0 || (!freed && grow < 0) ? "plan.trimmed" : "plan.grown", id, { from: was.total, to: next.total, reason: note, ...(freed ? { freed: Math.abs(freed) } : {}) });
      write();
      if (freed) traces.push({ seq: lastTrace(), id, write });
    }
    // Kartın ödenmiş kısmından kesilen pay izden okunur (plans.mjs trimFreedOf); sonraki iadelerin yeniden kesimi bu izleri sonucuyla değiştirir, pay yeniden yazılır.
    const keepFreed = () => { for (const { seq, id, write } of traces) if (!store.get("SELECT 1 AS found FROM audit_events WHERE rowid = ? AND entity_id = ?", seq, id)) write(); };
    return { grown, cards, keepFreed };
  }

  return { watch, applyRecords, applyCards, changedCards, putBack };
}
