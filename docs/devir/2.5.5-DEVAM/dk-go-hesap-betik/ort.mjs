// bağımsız dar kontrol: ortak düzenek (TREE = denenen ağaç)
export const TREE = process.env.TREE || "/home/user/ofis---y-netimi/.claude/worktrees/agent-a65b6154ea98d31b4";
const { boot } = await import(`${TREE}/test/banka-210-ortak.mjs`);
export const ortak = await import(`${TREE}/test/banka-210-ortak.mjs`);
export const helpers = await import(`${TREE}/test/helpers.mjs`);
export const A = "/api/workspace/accounts";
export const I = "/api/workspace/invoices";
export const kr = v => Math.round((Number(v) || 0) * 100);
export function saat(ilk) {
  let gun = ilk, t0 = Date.now();
  return { now: () => new Date(new Date(`${gun}T10:00:00`).getTime() + (Date.now() - t0)), gun: y => { gun = y; t0 = Date.now(); } };
}
export const bulgu = [];
export const not = (...a) => console.log(...a);
export function bak(ad, gercek, beklenen) {
  const g = JSON.stringify(gercek), b = JSON.stringify(beklenen);
  if (g === b) { console.log("  tamam", ad, g.length < 160 ? g : ""); return true; }
  bulgu.push(ad); console.log("  FARK ", ad, "\n     gelen   ", g.slice(0, 900), "\n     beklenen", b.slice(0, 900)); return false;
}
let no = 0;
export async function ac(opt = {}) {
  const s = opt.saat || saat(opt.gun || "2026-11-05");
  const ctx = await boot({ now: s.now, ...opt });
  return sar(ctx, s);
}
export function sar(ctx, s, q = u => u) {
  const { api } = ctx, store = ctx.store;
  const ok = async (ad, p) => { const r = await p; if (r.status !== 200) throw new Error(`${ad}: ${r.status} ${JSON.stringify(r.data).slice(0, 500)}`); return r.data; };
  const g = {
    ...ctx, s, ok,
    cari: async (name, type = "supplier", ek = {}) => (await ok("cari", api.post(q(A), { name, type, registeredOn: "2026-01-02", ...ek }))).id,
    ham: (id, body) => api.post(q(`${A}/${id}/entries`), { method: "cash", cashForce: true, similarOk: true, ...body, amount: String(body.amount) }),
    yaz: (id, kind, amount, date, ek = {}) => ok(`${kind} ${amount}`, g.ham(id, { kind, amount, date, ...ek })),
    gider: (id, amount, date, code = "rent", ek = {}) => g.yaz(id, "out", amount, date, { expense: true, expenseCode: code, ...ek }),
    duz: (id, e, body) => api.put(q(`${A}/${id}/entries/${e}`), { cashForce: true, ...body }),
    sil: (id, e) => api.del(q(`${A}/${id}/entries/${e}?cashForce=1`)),
    kart: id => ok("kart", api.get(q(`${A}/${id}`))),
    geri: async ref => { const l = await ok("çöp", api.get(q("/api/admin/trash"))); const x = l.find(r => r.ref === ref); if (!x) throw new Error("çöpte yok " + ref); return api.post(q("/api/admin/trash/restore"), { id: x.id, cashForce: true }); },
    fatura: async (kind, id, amount, date, ek = {}) => { no += 1; return ok(`fatura ${kind}`, api.post(q(I), { kind, accountId: id, ...(kind === "purchase" ? { number: `AF${no}` } : {}), issueDate: date, pricesIncludeVat: false, lines: [{ name: "Hizmet", qty: 1, unitPrice: amount, discountRate: 0, vatRate: ek.kdv ?? 0, ...(kind === "purchase" ? { expenseCode: ek.code || "rent" } : {}), ...(ek.line || {}) }], payment: { cash: [], cheques: [], endorse: [], rest: "open", ...(ek.vade ? { dueDate: ek.vade } : {}) }, ...(ek.originalId ? { originalId: ek.originalId } : {}), force: true, cashForce: true, stockForce: true })); },
    cek: (id, amount, date) => { no += 1; return ok("çek", api.post(q("/api/workspace/cheques"), { direction: "out", instrument: "cheque", serialNo: `V${no}`, bank: "Akbank", amount: String(amount), issueDate: date, dueDate: "2026-12-30", accountId: id })); },
    kilit: date => ok("kilit", api.put(q("/api/admin/period-lock"), { lockedUntil: date, force: true })),
    rapor: (id, sorgu = "") => ok("rapor " + id, api.get(q(`/api/workspace/report-center/${id}${sorgu}`))),
    mutabakat: async ad => { const r = await ok("mutabakat", api.get(q("/api/workspace/ledger/integrity"))); const kotu = r.checks.filter(c => c.ok === false); if (!r.ok || kotu.length) { bulgu.push("MUTABAKAT " + ad); console.log("  FARK  MUTABAKAT", ad, JSON.stringify(kotu.length ? kotu : r.failures).slice(0, 1200)); } return r; },
    satir: id => store.all("SELECT id, account_id, kind, amount, date, note, source, source_id, method, invoice_id, gl_reason, expense_open_minor, created_at, created_by FROM account_entries WHERE (? = '' OR account_id = ?) ORDER BY date, created_at, rowid", id || "", id || ""),
    defter: () => { const o = {}; for (const e of ctx.app.ledger.build()) for (const l of e.lines) { const k = l.sub ? `${l.account}|${l.sub}` : l.account; o[k] = (o[k] || 0) + l.debit - l.credit; } return o; },
    vade: async (id, sorgu = "preset=open") => (await ok("vade", api.get(q(`/api/workspace/overview/vade-takip?${sorgu}`)))).rows.filter(r => !id || r.ref?.id === id),
    adaylar: (sorgu = "") => ok("adaylar", api.get(q(`${A}/expense-candidates${sorgu}`))),
    ofset: (items, ek = {}) => api.post(q(`${A}/expense-offsets`), { items, ...ek }),
  };
  return g;
}
export const son = async g => { try { await g?.server?.close(); } catch {} console.log(bulgu.length ? `SONUÇ: ${bulgu.length} FARK → ${[...new Set(bulgu)].join(" | ").slice(0, 1500)}` : "SONUÇ: fark yok"); process.exit(bulgu.length ? 1 : 0); };
