// dk2-fatura: ağaçtan bağımsız koşum. Kullanım: AGAC=<yol> node <betik>
import assert from "node:assert/strict";
export const AGAC = process.env.AGAC;
const imp = p => import(`${AGAC}/${p}`);
export const { must, integrityOf } = await imp("test/banka-210-ortak.mjs");
export const { BANK, openAccount } = await imp("test/banka-210-hesap-ortak.mjs");
export const { bootBank } = await imp("test/banka-220-pos-ortak.mjs");
import { oku as dbOku, fark, farkSatirlari } from "/home/user/ofis---y-netimi/.claude/worktrees/agent-a5aafe7053240823e/test/e2e/dokunmadan-ortak.mjs";
export { dbOku, fark, farkSatirlari, assert };
export const W = "/api/workspace";
export async function kurSec(secenek) {
  const ctx = await bootBank(secenek);
  const { api, store, server } = ctx;
  const musteri = await must("müşteri", api.post(`${W}/accounts`, { name: "Evrak Müşterisi", type: "customer" }));
  const tedarikci = await must("tedarikçi", api.post(`${W}/accounts`, { name: "Evrak Tedarikçisi", type: "supplier" }));
  await must("kasa", api.post(`${W}/cash/opening`, { amount: "500.000", date: "2026-01-02" }));
  const oku = id => must("oku", api.get(`${W}/invoices/${id}`));
  // Ekranın Düzenle gövdesi (hof-invoices.js payFrom + payBody + docBody); iki sürümde de aynı alanlar, evrak kimliği yalnız sunucu verirse.
  const govde = doc => {
    const alis = ["purchase", "purchase_return"].includes(doc.kind);
    return {
      scenario: doc.scenario, accountId: doc.accountId, originalId: doc.originalId || "", issueDate: doc.issueDate, issueTime: doc.issueTime, profile: doc.profile === "KAGIT" ? "" : doc.profile, currency: doc.currency, rate: doc.currency === "TRY" ? "" : doc.rate,
      pricesIncludeVat: doc.pricesIncludeVat, discountRate: doc.discountRate || "0", ...(["smm", "purchase"].includes(doc.kind) ? { stoppageRate: doc.stoppageRate } : {}), number: alis ? doc.number : "", paperNo: doc.paperNo, ...(doc.kind === "purchase" ? { vatPeriod: doc.vatPeriod || "" } : {}), note: doc.note,
      lines: doc.lines.map(l => ({ itemId: l.itemId, name: l.name, code: l.code, description: l.description, serialNo: l.serialNo, lotNo: l.lotNo, unit: l.unit, qty: l.qty, unitPrice: l.unitPrice, discountRate: l.discountRate, vatRate: l.vatRate, withholdingCode: l.withholdingCode, exemptionCode: l.exemptionCode, expenseCode: l.expenseCode, originLineId: l.originLineId })),
      payment: {
        cash: (doc.payment.cash || []).map((c, i) => {
          const pos = c.method === "card" && !alis;
          return { amount: c.amount, method: c.method, lineKey: c.lineKey || `i${i}`, ...(!pos && c.bankAccountId ? { bankAccountId: c.bankAccountId } : {}), ...(pos ? { posId: c.posId || c.bankAccountId, posInstallments: Number(c.posInstallments || c.installments || 1), authCode: c.authCode || "", cardLast4: c.cardLast4 || "" } : {}) };
        }),
        cheques: (doc.payment.cheques || []).map(c => ({ instrument: c.instrument, amount: c.amount, dueDate: c.dueDate, serialNo: c.serialNo || "", bank: c.bank || "", drawer: c.drawer || "", bankAccountId: c.bankAccountId || "", ...(c.id ? { id: c.id } : {}) })),
        endorse: doc.payment.endorse || [],
        rest: doc.payment.mode === "installments" ? "installments" : "open", dueDate: doc.payment.mode === "open" ? doc.dueDate : doc.payment.dueDate || "", installments: doc.payment.installments || { count: "3", firstDue: "", everyMonths: "1" },
      },
    };
  };
  const duzenle = async (id, degis = b => b, ek = {}) => api.post(`${W}/invoices/${id}/edit`, { ...degis(govde(await oku(id))), ...ek });
  let no = 0;
  const satis = (gun, lines, payment = {}, ek = {}) => must("satış", api.post(`${W}/invoices`, { scenario: "goods_sale", accountId: musteri.id, issueDate: gun, lines, payment: { rest: "open", ...payment }, ...ek }));
  const alis = (gun, lines, payment = {}, ek = {}) => must("alış", api.post(`${W}/invoices`, { scenario: "goods_purchase", accountId: tedarikci.id, number: `AL-${++no}`, issueDate: gun, lines, payment: { rest: "open", ...payment }, ...ek }));
  const urun = async (name, unitPrice = "", adet = 0) => {
    const item = await must("ürün", api.post(`${W}/stock`, { name, unit: "Adet", salePrice: "500" }));
    if (adet) await must("giriş", api.post(`${W}/stock/${item.id}/moves`, { kind: "in", qty: String(adet), pay: "none", date: "2026-09-15" }));
    if (unitPrice) await fiyatYaz(item.id, unitPrice);
    return item;
  };
  const fiyatYaz = async (id, unitPrice) => must("fiyat", api.put(`${W}/stock/${id}`, { ...(await must("ürün oku", api.get(`${W}/stock/${id}`))), unitPrice }));
  const kart = id => store.get("SELECT unit_price AS p FROM stock_items WHERE id = ?", id).p;
  const maliyet = id => store.all("SELECT unit_cost AS c FROM invoice_lines WHERE invoice_id = ? ORDER BY seq", id).map(r => r.c);
  const evrak = id => store.all("SELECT id, instrument t, amount a, due_date v, serial_no n, bank b, drawer d, note x, bank_account_id h FROM cheques WHERE invoice_id = ? AND deleted_at IS NULL ORDER BY rowid", id).map(r => ({ ...r }));
  const kisa = id => evrak(id).map(e => `${e.t}|${e.a}|${e.v}|${e.n}|${e.b}|${e.d}|${e.x}|${e.h ? "H" : "-"}`);
  const mutabik = async ad => { const r = await integrityOf(api); if (!r.ok) console.log(`   !! MUTABAKAT BOZUK ${ad}`, JSON.stringify(r.failures).slice(0, 500)); return r.ok; };
  const bakiye = async id => (await must("cari", api.get(`${W}/accounts/${id}`))).balance;
  return { ...ctx, musteri, tedarikci, oku, govde, duzenle, satis, alis, urun, fiyatYaz, kart, maliyet, evrak, kisa, mutabik, bakiye };
}
export const ozet = r => (r.status === 200 ? "200" : `${r.status} ${r.code || ""} ${String(r.error?.message || r.error || JSON.stringify(r.data)).slice(0, 220)}`);
export async function bolum(ad, fn) { try { console.log(`\n## ${ad}`); await fn(); } catch (e) { console.log("   HATA", String(e.message).slice(0, 500)); } }
export async function bitir(server) { await server?.close?.(); setTimeout(() => process.exit(0), 200); }
