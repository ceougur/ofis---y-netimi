// ic3.mjs — bağlı alacak satırının kesiti: o anki açık kayıtlar, kalemlerin kalanı ve kapamaları.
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
    if (r) { // kesitin kapamaları: kesite giren satırlarla kurulan kuyruk
      const cut = base.lines.find(l => l.id === credit.key.slice(8));
      const kept = base.lines.filter(l => { if (l.id === cut.id) return true; if (l.date !== cut.date) return l.date < cut.date; const k = `${l.origin === "invoice" ? "invoice" : l.origin === "plan" ? "plan-entry" : "account"}:${l.origin === "invoice" ? l.sourceId : l.id}`; return view.known?.has(k) ? view.done.has(k) : false; });
      const q = Q.buildObligations({ ...base, lines: kept, doubtfulRecords: view.open });
      const keys = new Set([...q.items.map(i => i.key), ...base.lines.map(l => l.origin === "invoice" ? `inv:${l.sourceId}` : l.id.startsWith("devir-") && l.id.includes("-kalem-") ? `inv:${l.id.split("-kalem-inv:")[1]}` : `line:${l.id}`)]);
      kesitler.at(-1).kapama = [...keys].map(k => [kisa(k), q.items.find(i => i.key === k)?.remaining ?? 0, q.closuresOf(k).map(c => `${c.date} ${c.mode}/${c.kind} ${c.minor} ${kisa(c.lineId)}`)]).filter(z => z[1] || z[2].length);
      kesitler.at(-1).girenler = kept.map(l => kisa(l.id));
    }
    return r;
  } : null;
  const { allocations } = allocateDoubtful({ records: rows.records.filter(r => r.party === accountId), credits, linked });
  const out = { satirlar: base.lines.map(l => [kisa(l.id), l.origin, l.kind, l.debit || 0, l.credit || 0, l.date, l.dueDate || "", kisa(base.links.get(l.id) || "")].join(" ")), kesitler,
    alacaklar: credits.map(c => [kisa(c.key), c.date, c.minor, "128:", (allocations.get(c.key)?.records || []).reduce((n, x) => n + x.minor, 0)].join(" ")) };
  db.close();
  return out;
}
