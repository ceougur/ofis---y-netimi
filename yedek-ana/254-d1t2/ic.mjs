// ic.mjs — bir dosyada carinin alacak satırlarının 128 / 120 payı ve borç sırasının kapamaları (yalnız okuma).
export async function ic(kok, dbPath, accountId) {
  const { DatabaseSync } = await import("node:sqlite");
  const { doubtfulRows, doubtfulCredits } = await import(`${kok}/server/lib/bank/doubtful.mjs`);
  const { allocateDoubtful } = await import(`${kok}/server/lib/doubtful-gl.mjs`);
  const { buildObligations } = await import(`${kok}/server/lib/obligation-queue.mjs`);
  const { createObligationInput } = await import(`${kok}/server/lib/obligation-input.mjs`);
  const db = new DatabaseSync(dbPath, { readOnly: true });
  const store = { all: (q, ...a) => db.prepare(q).all(...a), get: (q, ...a) => db.prepare(q).get(...a), db };
  const rows = doubtfulRows(store); const credits = doubtfulCredits(store, new Set([accountId]));
  const { allocations } = allocateDoubtful({ records: rows.records.filter(r => r.party === accountId), credits, linked: rows.linked });
  const kisa = id => String(id).replace(/([0-9a-f]{4})[0-9a-f]{4}-[0-9a-f-]{27}/g, "$1");
  const sira = buildObligations(createObligationInput({ store }).accountInput(accountId, "2027-01-25"));
  const out = {
    kayitlar: rows.records.filter(r => r.party === accountId).map(r => [r.date, r.amountMinor, r.devirOpenMinor ?? null]),
    alacaklar: credits.map(c => [kisa(c.key), c.date, c.minor, "128:", (allocations.get(c.key)?.records || []).reduce((n, x) => n + x.minor, 0)]),
    kalemler: [...sira.items].map(i => [kisa(i.key || ""), i.dueDate || i.due || "", i.kind || "", i.remaining, (sira.closuresOf?.(i.key) || []).map(c => `${c.date} ${c.mode}/${c.kind} ${c.minor} ${kisa(c.lineId)}`)]),
  };
  db.close();
  return out;
}
