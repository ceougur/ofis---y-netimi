// 2.5.8 (S-258-68 = A) — bir iade silinince (iptal edilince, düzeltilince, geri yüklenince) ondan SONRA yazılmış iadeler taksitlere yeniden paylaştırılır: kesimleri geri alınır, sonra her biri
// kartı yazım sırasıyla ve kendi yazıldığı andaki deftere göre (as-of.mjs) yeniden keser. Aradan çıkan iade hiç yazılmamış gibi olur (ikiz ilkesi — prensip §2 2c). Silinmişken üzerine iade
// yazılmış kart geri yüklenince de aynı yol. Sonuç değişmiyorsa hiçbir şey yazılmaz.
// OLDUĞU GİBİ kalanlar: kilitli dönemin faturasına yazılmış iade (kaydı değişmez; S-FARK251-1 = B — listede yoktur) · artık olmayan ya da kalanı düşülmüş kartı kesmiş iade · taksitleri sonradan
// elle değiştirilmiş kart · karttan alınmış paranın sığmadığı kart.
import { waivesRemaining } from "./accounts.mjs";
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
    const rows = store.all(`SELECT entity_id AS id, type, payload_json AS json FROM audit_events WHERE created_at > ? AND type IN (${BY_HAND.map(() => "?").join(", ")})`, since, ...BY_HAND);
    return rows.some(row => {
      const { planId = "", previous, total, reason = "" } = JSON.parse(row.json || "{}");
      // reason: kartı programın kapattığı / yeniden açtığı kayıt; Kartı Düzelt'te yoktur.
      if (row.type === "plan.updated") return ids.includes(row.id) && !reason && Math.abs((Number(previous?.total) || 0) - (Number(total) || 0)) > 0.005;
      return ids.includes(row.id) || ids.includes(planId);
    });
  }
  // Değişiklik Geçmişi ara adımları (kesimi geri al, yeniden kes) değil sonucu yazar: kart başına bir satır, iade başına son kesimi.
  function traceResult(user, rowid, cards, before, after, note, since) {
    const rows = store.all("SELECT rowid AS seq, type, entity_id AS id FROM audit_events WHERE rowid > ? AND type IN ('plan.grown', 'plan.trimmed', ?) ORDER BY rowid", rowid, CUTS);
    const last = new Map(rows.filter(row => row.type === CUTS).map(row => [row.id, row.seq]));
    store.run("DELETE FROM audit_events WHERE rowid IN (SELECT value FROM json_each(?))", JSON.stringify(rows.filter(row => last.get(row.id) !== row.seq).map(row => row.seq)));
    for (const id of cards) audit(user, "plan.recut", id, { from: before.get(id).total, to: after.get(id).total, reason: note, since });
  }
  // Borç ya da kart Silinenler'deyken yeniden paylaştırılmış iadeler, o borç / kart yokmuş gibi kesilmişti: geri yükleme onların ilkinden başlar.
  const whileAway = (ids, since) => store.all("SELECT entity_id AS id, payload_json AS json FROM audit_events WHERE type = 'plan.recut' AND created_at > ?", since)
    .reduce((first, row) => { const from = (ids.has(row.id) && JSON.parse(row.json).since) || first; return from < first ? from : first; }, since);
  /**
   * Çağıranın işleminde, o iadenin kendi değişikliği yazıldıktan sonra. since: o iadenin yazım anı; include: iade duruyorsa kimliği (kendisi de o andaki deftere göre yeniden keser);
   * grown: iadenin büyüttüğü kartlar [{ id, grow }]; restored: geri yüklenen borç / kart (since: silindiği an); entryId: değişen cari satırı. Dönüş: { cards: değişen kartlar, grown: kartların net büyümesi }.
   */
  function recutLater(user, { accountId, since: from, include = "", note = "", grown = [], restored = false, entryId = "" }) {
    const unchanged = { cards: [], grown };
    const before = accountId && from ? cardsOf(accountId) : new Map();
    if (!before.size) return unchanged;
    const since = restored ? whileAway(before, from) : from;
    const oldest = [...before.values()][0].at;
    const rows = sources()
      .filter(Boolean)
      .flatMap(source => source.list(accountId).map(row => ({ ...row, source })))
      .filter(row => (row.at > since || row.id === include) && row.at >= oldest && row.cards.every(id => before.get(id)?.live))
      .sort((a, b) => (a.at < b.at ? -1 : Number(a.at > b.at)));
    // O iadeden sonra yazılmış indirimler de bugünkü taksitlere dağılır.
    const respread = () => plans()?.respreadAfter?.(user, accountId, since, entryId);
    if (!rows.length) {
      respread();
      return unchanged;
    }
    const keep = new Error("değişiklik yok");
    try {
      return store.tx(() => {
        const { rowid } = store.get("SELECT COALESCE(MAX(rowid), 0) AS rowid FROM audit_events");
        for (const { source, ...row } of [...rows].reverse()) source.undo(user, row, note);
        for (const { source, ...row } of rows) source.cut(user, row, note);
        const after = cardsOf(accountId);
        const cards = [...after.keys()].filter(id => after.get(id).items !== before.get(id).items || Math.abs(after.get(id).total - before.get(id).total) > 0.005);
        // Karttan alınmış para kartın yeni tutarına sığmıyorsa (sonradan büyütülen iade) paylaştırma bugünkü gibi kalır: kart, alınanın altına inmez.
        const overpaid = id => after.get(id).total < before.get(id).total - 0.005 && plans()?.signedLeftOf(id) < -0.005;
        if (!cards.length || cards.some(overpaid) || changedByHand(cards, since)) throw keep;
        traceResult(user, rowid, cards, before, after, note, since);
        respread();
        const net = new Map(grown.map(plan => [plan.id, plan.grow]));
        for (const id of cards) net.set(id, roundMoney((net.get(id) || 0) + after.get(id).total - before.get(id).total));
        return { cards, grown: [...net].filter(([, grow]) => grow > 0.005).map(([id, grow]) => ({ id, grow })) };
      });
    } catch (error) {
      if (error !== keep) throw error;
      respread();
      return unchanged;
    }
  }
  /**
   * S-258-77 = A: silinen, düzeltilen, geri alınan ya da geri yüklenen kayıt (tahsilat, Alacak Yaz, Borç Yaz, çek, mahsup, fatura) hiç yazılmamış, baştan bu hâliyle yazılmış ya da hiç silinmemiş
   * gibidir: ondan sonra yazılmış iadeler ve indirimler yeniden paylaştırılır. since: kaydın yazım anı. Çağıranın işleminde, kaydın değişikliği yazıldıktan sonra. Dönüş: değişen kartlar.
   */
  function settleAfter(user, accountId, since, note, entryId = "") {
    const { cards, grown } = recutLater(user, { accountId, since, note, entryId });
    plans()?.settleGrown?.(user, accountId, grown, note);
    return cards;
  }
  return { recutLater, settleAfter };
}
