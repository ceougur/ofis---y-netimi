// 2.5.8 (S-258-68 = A) — bir iade silinince (iptal edilince, düzeltilince, geri yüklenince) ondan SONRA yazılmış iadeler taksitlere yeniden paylaştırılır: kesimleri geri alınır, sonra her biri
// kartı yazım sırasıyla ve kendi yazıldığı andaki deftere göre (as-of.mjs) yeniden keser. Aradan çıkan iade hiç yazılmamış gibi olur (ikiz ilkesi — prensip §2 2c). Silinmişken üzerine iade
// yazılmış kart geri yüklenince de aynı yol. Sonuç değişmiyorsa hiçbir şey yazılmaz.
// OLDUĞU GİBİ kalanlar: kilitli dönemin faturasına yazılmış iade (kaydı değişmez; S-FARK251-1 = B — listede yoktur) · artık olmayan ya da kalanı düşülmüş kartı kesmiş iade · taksitleri sonradan
// elle değiştirilmiş kart · karttan alınmış paranın sığmadığı kart.
import { waivesRemaining } from "./accounts.mjs";
import { asOf } from "./as-of.mjs";
import { roundMoney } from "./money.mjs";

const BY_HAND = ["plan.distributed", "plan.updated", "plan.item.created", "plan.item.updated", "plan.item.deleted"];
const CUTS = "stock.return.cuts";

/** sources: iade türlerinin kesim işlevleri (routes/stock.mjs, routes/invoices.mjs) — { list(accountId) → [{ id, at, cards }], undo(user, row, note), cut(user, row, note) }. */
export function createReturnRecut({ store, audit, plans, sources }) {
  function cardsOf(accountId) {
    const cards = new Map();
    for (const row of store.all("SELECT p.id, p.total, p.status, p.close_rule AS closeRule, p.created_at AS at, i.id AS itemId, i.amount FROM plans p LEFT JOIN plan_items i ON i.plan_id = p.id WHERE p.account_id = ? AND p.deleted_at IS NULL ORDER BY p.created_at, i.id", accountId)) {
      if (!cards.has(row.id)) cards.set(row.id, { at: row.at, live: !waivesRemaining(row), total: Number(row.total) || 0, items: "" });
      if (row.itemId) cards.get(row.id).items += `${row.itemId}=${roundMoney(row.amount)};`;
    }
    return cards;
  }
  function changedByHand(ids, since) {
    const rows = store.all(`SELECT rowid AS seq, entity_id AS id, type, payload_json AS json FROM audit_events WHERE created_at > ? AND type IN (${BY_HAND.map(() => "?").join(", ")})`, since, ...BY_HAND);
    return rows.some(row => {
      const { planId = "", previous, total, reason = "" } = JSON.parse(row.json || "{}");
      // reason: kartı programın kapattığı / yeniden açtığı kayıt; Kartı Düzelt'te yoktur.
      // Silinip Silinenler'den geri gelen taksit hiç silinmemiş gibidir (S-258-34 = A).
      if (row.type === "plan.item.deleted" && store.get("SELECT 1 AS found FROM audit_events WHERE entity_id = ? AND type = 'plan.item.restored' AND rowid > ?", row.id, row.seq)) return false;
      if (row.type === "plan.updated") return ids.includes(row.id) && !reason && Math.abs((Number(previous?.total) || 0) - (Number(total) || 0)) > 0.005;
      return ids.includes(row.id) || ids.includes(planId);
    });
  }
  // Taksidi Silinenler'de duran kart elle değiştirilmiş sayılır, yeniden paylaştırma yapılmaz; taksit geri gelince (plans.mjs restoreItem) buradan başlanır.
  // trimmed: o değişiklik kartı bugünkü ölçüyle küçülttü, taksit artık geri yüklenmez. İz Silinenler'deki kaydın içindedir.
  function noteSkipped(cards, since, trimmed) {
    for (const row of store.all("SELECT id, payload_json AS json FROM trash WHERE restored_at IS NULL AND kind = 'plan-item'")) {
      const payload = JSON.parse(row.json);
      if (!cards.has(payload.row?.plan_id)) continue;
      const first = payload.recutSince && payload.recutSince < since ? payload.recutSince : since;
      store.run("UPDATE trash SET payload_json = ? WHERE id = ?", JSON.stringify({ ...payload, recutSince: first, trimmed: trimmed || payload.trimmed || false }), row.id);
    }
  }
  const lastTrace = () => store.get("SELECT COALESCE(MAX(rowid), 0) AS seq FROM audit_events").seq;
  const tracesAfter = rowid => store.all("SELECT rowid AS seq, type, entity_id AS id, payload_json AS json FROM audit_events WHERE rowid > ? AND type IN ('plan.grown', 'plan.trimmed', ?) ORDER BY rowid", rowid, CUTS);
  // Değişiklik Geçmişi ara adımları (kesimi geri al, yeniden kes) değil sonucu yazar: kart başına bir satır, iade başına son kesimi. own: kaydın kendisinin küçülttüğü kartların satırları — satır o
  // kaydın adıyla durur, ödenmiş kısımdan kesilen payı (freed) borç sırası oradan okur.
  function traceResult(user, rowid, cards, before, after, note, since, own) {
    const rows = tracesAfter(rowid);
    const keep = new Map(rows.filter(row => row.type === CUTS).map(row => [row.id, row.seq]));
    const freed = new Map();
    for (const row of own) {
      keep.set(row.id, row.seq);
      freed.set(row.id, roundMoney((freed.get(row.id) || 0) + (Number(JSON.parse(row.json).freed) || 0)));
    }
    for (const id of new Set([...cards, ...freed.keys()])) {
      const result = { from: before.get(id).total, to: after.get(id).total, reason: note, since };
      if (freed.get(id) > 0.005 || (freed.has(id) && result.to < result.from - 0.005)) {
        store.run("UPDATE audit_events SET payload_json = ? WHERE rowid = ?", JSON.stringify({ ...JSON.parse(own.find(row => row.seq === keep.get(id)).json), ...result, ...(freed.get(id) > 0.005 ? { freed: freed.get(id) } : {}) }), keep.get(id));
        continue;
      }
      keep.delete(id);
      if (cards.includes(id)) audit(user, "plan.recut", id, result);
    }
    store.run("DELETE FROM audit_events WHERE rowid IN (SELECT value FROM json_each(?))", JSON.stringify(rows.filter(row => keep.get(row.id) !== row.seq).map(row => row.seq)));
  }
  // Borç ya da kart Silinenler'deyken (away: silindiği an) yeniden paylaştırılmış iadeler, o borç / kart yokmuş gibi kesilmişti: geri yükleme onların ilkinden başlar.
  const whileAway = (ids, since, away) => store.all("SELECT entity_id AS id, payload_json AS json FROM audit_events WHERE type IN ('plan.recut', 'plan.trimmed') AND created_at > ?", away)
    .reduce((first, row) => { const from = (ids.has(row.id) && JSON.parse(row.json).since) || first; return from < first ? from : first; }, since);
  // since'ten sonra yazılmış, yeniden kesilebilecek iadeler (yazım sırasıyla).
  function laterReturns(accountId, cards, since, include = "") {
    const oldest = [...cards.values()][0].at;
    return sources()
      .filter(Boolean)
      .flatMap(source => source.list(accountId).map(row => ({ ...row, source })))
      .filter(row => (row.at > since || row.id === include) && row.at >= oldest && row.cards.every(id => cards.get(id)?.live))
      .sort((a, b) => (a.at < b.at ? -1 : Number(a.at > b.at)));
  }
  const undoAll = (user, rows, note) => {
    for (const { source, ...row } of [...rows].reverse()) source.undo(user, row, note);
  };
  const withoutThese = (rows, read) => asOf(store, { without: new Set(rows.map(row => row.id)) }, read);
  /**
   * Kartı da küçültecek değişiklikten (borcun silinmesi, azaltılması, faturanın iptali) ÖNCE, çağıranın işleminde: since'ten sonra iade yazılmışsa read(), o iadeler hiç yazılmamış ve kartı hiç
   * kesmemiş gibi okunur → { value }. Böyle iade yoksa null (değişikliği çağıran kendi yerinde yapar). past: geçen yılın faturasına yazılmış iadeler de yok sayılır;
   * unless(at): o iadelerin ilkinin anı verilir, true dönerse iadeler yok sayılmaz (null).
   */
  function withoutLater(user, { accountId, since, past = false, unless = () => false }, read) {
    const cards = accountId && since ? cardsOf(accountId) : new Map();
    const rows = cards.size ? laterReturns(accountId, cards, since) : [];
    const older = past && cards.size ? sources().flatMap(source => source?.past?.(accountId) || []).filter(row => row.at > since) : [];
    if (!rows.length && !older.length) return null;
    if (unless([...rows, ...older].reduce((first, row) => (!first || row.at < first ? row.at : first), ""))) return null;
    const done = new Error("okundu");
    let value;
    try {
      store.tx(() => {
        undoAll(user, rows, "");
        value = withoutThese([...rows, ...older], read);
        throw done;
      });
    } catch (error) {
      if (error !== done) throw error;
    }
    return { value };
  }
  /**
   * Çağıranın işleminde, o iadenin kendi değişikliği yazıldıktan sonra. since: o iadenin yazım anı; include: iade duruyorsa kimliği (kendisi de o andaki deftere göre yeniden keser);
   * grown: iadenin büyüttüğü kartlar [{ id, grow }]; away: geri yüklenen borcun / kartın silindiği an; entryId: değişen cari satırı. fromFirst: kartın elle değişmiş sayılması ilk iadeden sonraki
   * değişikliğe bakar (kayıt karttan eski olabilir; kartın ilk iadeden önceki hâli zaten bugünkü hâlidir). change(past): kaydın kartı küçültmesi — iadelerin kesimi
   * geri alındıktan sonra, yeniden kesilmeden önce (past: true → withoutLater'ın okuduğu ölçüyle; false → paylaştırma olduğu gibi kaldı, bugünkü ölçüyle). Böylece önce iade sonra silme ile önce silme
   * sonra iade aynı kartı verir. Dönüş: { cards: değişen kartlar, grown: kartların net büyümesi }.
   */
  function recutLater(user, { accountId, since: from, include = "", note = "", grown = [], away = "", entryId = "", fromFirst = false, change = null }) {
    const unchanged = { cards: [], grown };
    const before = accountId && from ? cardsOf(accountId) : new Map();
    const since = away && before.size ? whileAway(before, from, away) : from;
    const rows = before.size ? laterReturns(accountId, before, since, include) : [];
    // O iadeden sonra yazılmış indirimler de bugünkü taksitlere dağılır.
    const respread = () => before.size && plans()?.respreadAfter?.(user, accountId, since, entryId);
    const asBefore = () => {
      change?.(false);
      respread();
      return unchanged;
    };
    if (!rows.length) return asBefore();
    const keep = new Error("değişiklik yok");
    let byHand = false;
    try {
      return store.tx(() => {
        const start = lastTrace();
        undoAll(user, rows, note);
        const changeStart = lastTrace();
        if (change) withoutThese(rows, () => change(true));
        // Değişiklik silinmiş bir kartı geri getirdiyse (silinen fatura geri yüklendi) ölçüsü geri geldiği hâlidir.
        if (change) for (const [id, card] of cardsOf(accountId)) if (!before.has(id)) before.set(id, card);
        const own = change ? tracesAfter(changeStart).filter(row => row.type === "plan.trimmed") : [];
        for (const { source, ...row } of rows) source.cut(user, row, note);
        const after = cardsOf(accountId);
        const cards = [...after.keys()].filter(id => after.get(id).items !== before.get(id).items || Math.abs(after.get(id).total - before.get(id).total) > 0.005);
        // Karttan alınmış para kartın yeni tutarına sığmıyorsa (sonradan büyütülen iade) paylaştırma bugünkü gibi kalır: kart, alınanın altına inmez.
        const overpaid = id => after.get(id).total < before.get(id).total - 0.005 && plans()?.signedLeftOf(id) < -0.005;
        if ((!change && !cards.length) || cards.some(overpaid)) throw keep;
        byHand = changedByHand(cards, fromFirst ? rows[0].at : since);
        if (byHand) throw keep;
        traceResult(user, start, cards, before, after, note, since, own);
        respread();
        const net = new Map(grown.map(plan => [plan.id, plan.grow]));
        for (const id of cards) net.set(id, roundMoney((net.get(id) || 0) + after.get(id).total - before.get(id).total));
        return { cards, grown: [...net].filter(([, grow]) => grow > 0.005).map(([id, grow]) => ({ id, grow })) };
      });
    } catch (error) {
      if (error !== keep) throw error;
      const result = asBefore();
      if (byHand) noteSkipped(before, since, [...cardsOf(accountId)].some(([id, card]) => card.total < (before.get(id)?.total ?? 0) - 0.005));
      return result;
    }
  }
  /**
   * S-258-77 = A: silinen, düzeltilen, geri alınan ya da geri yüklenen kayıt (tahsilat, Alacak Yaz, Borç Yaz, çek, mahsup, fatura) hiç yazılmamış, baştan bu hâliyle yazılmış ya da hiç silinmemiş
   * gibidir: ondan sonra yazılmış iadeler ve indirimler yeniden paylaştırılır. since: kaydın yazım anı. Çağıranın işleminde, kaydın değişikliği yazıldıktan sonra; change: kaydın kartı küçültmesi
   * (recutLater). Dönüş: değişen kartlar.
   */
  function settleAfter(user, accountId, since, note, entryId = "", change = null) {
    const { cards, grown } = recutLater(user, { accountId, since, note, entryId, fromFirst: true, change });
    plans()?.settleGrown?.(user, accountId, grown, note);
    return cards;
  }
  return { recutLater, settleAfter, withoutLater };
}
