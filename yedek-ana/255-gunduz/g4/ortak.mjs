import { pathToFileURL } from "node:url";
export const KOK = process.env.KOK;
export const al = yol => import(pathToFileURL(`${KOK}/${yol}`).href);
const o = await al("test/banka-210-ortak.mjs");
export const { apiOf, integrityOf } = o;
export const W = "/api/workspace";
export const must = async (label, p) => { const r = await p; if (r.status !== 200) throw new Error(`${label}: ${r.status} ${r.code} ${r.error || JSON.stringify(r.data).slice(0, 300)}`); return r.data; };
export const rng = seed => { let a = seed >>> 0; return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
export async function ofis(now = "2026-12-08T10:00:00+03:00", opts = {}) {
  const ctx = await o.boot({ now, ...opts });
  const h = ctx.api; const adim = f => (...a) => { ctx.server.clock.advance({ seconds: 7 }); return f(...a); };
  const api = { ...h, post: adim(h.post), put: adim(h.put), del: adim(h.del) };
  const say = (sql, ...a) => ctx.store.get(sql, ...a);
  const r = { ...ctx, ham: h, api, say, hep: (sql, ...a) => ctx.store.all(sql, ...a).map(x => ({ ...x })),
    gun: iso => ctx.server.clock.set(`${iso}T10:00:00+03:00`),
    bugun: () => { const d = new Date(ctx.server.clock.ms() + 3 * 3600e3); return d.toISOString().slice(0, 10); },
    cari: (name, type = "customer") => must(`cari ${name}`, api.post(`${W}/accounts`, { name, type })),
    oku: id => must("oku", api.get(`${W}/invoices/${id}`)),
    urun: (name, qty, p) => must("urun", api.post(`${W}/stock`, { name, unit: "Adet", openingQty: String(qty), unitPrice: String(p).replace(".", ",") })),
    mutabakat: async ad => { const m = await integrityOf(h); if (!m.ok) console.log(`  !! MUTABAKAT BOZUK [${ad}]`, JSON.stringify(m.failures).slice(0, 700)); return m.ok; },
    kart: id => say("SELECT unit_price p FROM stock_items WHERE id=?", id).p,
    bakiye: async id => (await must("cari", api.get(`${W}/accounts/${id}`))).totals.balance,
  };
  return r;
}
export const govde = (d, ek = {}) => ({ scenario: d.scenario, accountId: d.accountId, issueDate: d.issueDate, number: d.number, pricesIncludeVat: d.pricesIncludeVat, note: d.note, ...(d.originalId ? { originalId: d.originalId } : {}),
  lines: d.lines.map(l => ({ itemId: l.itemId, name: l.name, unit: l.unit, qty: l.qty, unitPrice: l.unitPrice, discountRate: l.discountRate, vatRate: l.vatRate, ...(l.originLineId ? { originLineId: l.originLineId } : {}), ...(l.expenseCode ? { expenseCode: l.expenseCode } : {}) })),
  payment: { cash: d.payment.cash || [], cheques: d.payment.cheques || [], endorse: d.payment.endorse || [], rest: d.payment.installments ? "installments" : "open", dueDate: d.dueDate, ...(d.payment.installments ? { installments: d.payment.installments } : {}) }, ...ek });
