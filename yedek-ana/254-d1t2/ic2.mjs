// ic2.mjs — bağlı alacak satırının kesiti: o anki açık kayıtlar, kalemlerin kalanı ve kapamaları.
export async function ic(kok, dbPath, accountId) {
  const { DatabaseSync } = await import("node:sqlite");
  const { doubtfulRows, doubtfulCredits } = await import(`${kok}/server/lib/bank/doubtful.mjs`);
  const { allocateDoubtful } = await import(`${kok}/server/lib/doubtful-gl.mjs`);
  const Q = await import(`${kok}/server/lib/obligation-queue.mjs`);
  const { createObligationInput } = await import(`${kok}/server/lib/obligation-input.mjs`);
  const { createAccountLines } = await import(`${kok}/server/lib/account-lines.mjs`);
  const db = new DatabaseSync(dbPath, { readOnly: true });
  const store = { all: (q, ...a) => db.prepare(q).all(...a), get: (q, ...a) => db.prepare(q).get(...a), db };
  const kisa = id => String(id).replace(/([0-9a-f]{4})[0-9a-f]{4}-[0-9a-f-]{27}/g, "$1");
  const rows = doubtfulRows(store); const credits = doubtfulCredits(store, new Set([accountId]));
  const input = createObligationInput({ store }); const lines = createAccountLines({ store });
  const plans = lines.ledgerPlansOf([accountId]);
  const ledger = input.ledgerLines({ ids: [accountId], plans }).get(accountId) || [];
  const base = input.withExtras(input.accountSettleInput(accountId, ledger, ""), input.obligationExtras(accountId, new Map()), accountId);
  const kesitler = [];
  const linked = rows.linked ? (credit, view) => {
    const r = rows.linked(credit, view);
    if (r) kesitler.push({ satir: kisa(credit.key), tutar: credit.minor, acik: view.open, pay: r.map(z => z.minor), bag: kisa(base.links.get(credit.key.slice(8)) || ""),
      kesit: [...Q.doubtfulBefore({ ...base, doubtfulRecords: view.open }, { lineId: credit.key.slice(8), include: line => { const k = `${line.origin === "invoice" ? "invoice" : line.origin === "plan" ? "plan-entry" : "account"}:${line.origin === "invoice" ? line.sourceId : line.id}`; return view.known?.has(k) ? view.done.has(k) : undefined; } })].map(([k, v]) => [kisa(k), v.minor]) });
    return r;
  } : null;
  const { allocations } = allocateDoubtful({ records: rows.records.filter(r => r.party === accountId), credits, linked });
  const out = { satirlar: base.lines.map(l => [kisa(l.id), l.origin, l.kind, l.debit || 0, l.credit || 0, l.date, l.dueDate || "", kisa(base.links.get(l.id) || "")].join(" ")), kesitler,
    alacaklar: credits.map(c => [kisa(c.key), c.date, c.minor, "128:", (allocations.get(c.key)?.records || []).reduce((n, x) => n + x.minor, 0)].join(" ")) };
  db.close();
  return out;
}
