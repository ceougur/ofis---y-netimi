// dk-p1f (a): aynı veride kart penceresi / cari kartı / WhatsApp kişi listesi / Ödeme Hatırlatma (önizleme + gönderim). Kullanım: node b1-wa.mjs <depo kökü>
import path from "node:path";
import { pathToFileURL } from "node:url";
process.env.HUKUK_LICENSE_URL = "http://127.0.0.1:9";
const root = path.resolve(process.argv[2]);
const { OFFICE, URLS, startWa } = await import(pathToFileURL(path.join(root, "test/whatsapp-248-ortak.mjs")).href);
const NOW = "2027-04-05T10:00:00+03:00";
const unwrap = r => ({ ...r, data: r.data && typeof r.data === "object" && "ok" in r.data ? (r.data.ok ? r.data.data : r.data) : r.data });
const ctx = await startWa({ now: { time: NOW, fixed: false } });
const api = { get: async u => unwrap(await ctx.api.get(u)), post: async (u, b) => unwrap(await ctx.api.post(u, b)), put: async (u, b) => unwrap(await ctx.api.put(u, b)) };
const must = async (label, p) => { const r = await p; if (r.status !== 200) throw new Error(`${label}: ${r.status} ${JSON.stringify(r.data).slice(0, 300)}`); return r.data; };
const pay = { cash: [], cheques: [], endorse: [], rest: "open" };
const cust = (name, phone, type = "customer") => must(`cari ${name}`, api.post("/api/workspace/accounts", { name, phone, type, registeredOn: "2026-09-01" }));
const sale = async (acc, total, count, firstDue, date = "2026-12-01") => {
  const f = await must("fatura", api.post("/api/workspace/invoices", { kind: "sale", accountId: acc.id, issueDate: date, lines: [{ name: "Hizmet", qty: 1, unitPrice: total, discountRate: 0, vatRate: 0 }], payment: count ? { ...pay, rest: "installments", installments: { count, firstDue } } : pay, force: true, cashForce: true }));
  return { id: f.id, planId: f.planId || f.plan?.id || "", line: f.lines?.[0]?.id };
};
const bagsiz = (acc, amount, date) => must("bağsız", api.post(`/api/workspace/accounts/${acc.id}/entries`, { kind: "in", amount: String(amount), date, method: "cash", cashForce: true, similarOk: true }));
const lock = day => must("kilit", api.put("/api/admin/period-lock", { lockedUntil: day, force: true }));
async function read(acc, plans) {
  const out = { plans: {} };
  for (const id of plans) { const k = await must("kart", api.get(`/api/workspace/plans/${id}`)); out.plans[id.slice(-4)] = { status: k.status ?? k.plan?.status, overdue: k.totals.overdue, overdueCount: k.totals.overdueCount, overdueRest: k.totals.overdueRest, remaining: k.totals.remaining, next: k.next ? `${k.next.dueDate}:${k.next.remaining}` : null }; }
  const c = await must("cari", api.get(`/api/workspace/accounts/${acc.id}`));
  out.cari = { balance: c.totals.balance, overdueDebt: c.totals.overdueDebt, waOverdue: c.totals.overdue, waCount: c.totals.overdueCount, overdueInstallments: c.totals.overdueInstallments };
  const t = await must("targets", api.post("/api/workspace/whatsapp/targets", { ids: [acc.id], kind: "statement", preset: "thisYear" }));
  const p = t.recipients.find(x => x.id === acc.id);
  out.wa = { overdue: p?.overdue, next: p?.next, satirlar: String(p?.statement || "").split(/\r?\n/).filter(l => /^(Vadesi geçen|Sıradaki taksit)/.test(l)) };
  out.preview = (await must("önizleme", api.post(URLS.preview, { kind: "reminder", ids: [acc.id] }))).people.find(x => x.id === acc.id)?.skip;
  const b = await api.post(URLS.batches, { kind: "reminder", ids: [acc.id] });
  if (b.status === 200) { await ctx.drain(); out.sent = ctx.messages().filter(m => m.params?.[0] === acc.name).map(m => m.params.slice(2)); } else out.sent = `batch ${b.status}`;
  return out;
}
const res = {};
try {
  // A: alış faturasıyla bize alacaklı (net −100) — Bakiyeden Netleşsin
  { const a = await cust("DK A Alışlı", "0533 111 00 01", "both"); const f = await sale(a, 900, 3, "2027-02-01");
    const al = await api.post("/api/workspace/invoices", { kind: "purchase", accountId: a.id, number: "AL-A1", issueDate: "2026-12-15", lines: [{ name: "Malzeme", qty: 1, unitPrice: 1000, discountRate: 0, vatRate: 0 }], payment: pay, force: true, cashForce: true });
    res.A_alis = { alis: al.status, ...(await read(a, [f.planId])) }; }
  // D: bağsız 450 — kısmi
  { const a = await cust("DK D Kısmi", "0533 111 00 04"); const f = await sale(a, 900, 3, "2027-02-01"); await bagsiz(a, 450, "2026-12-10"); res.D_kismi = await read(a, [f.planId]); }
  // E: iki açık kart + bağsız 600
  { const a = await cust("DK E İki Kart", "0533 111 00 05"); const f1 = await sale(a, 900, 3, "2027-02-01"); const f2 = await sale(a, 600, 2, "2027-03-15", "2026-12-02"); await bagsiz(a, 600, "2026-12-10"); res.E_iki = await read(a, [f1.planId, f2.planId]); }
  // C: iki kart, biri kapalı (Borçta Kalsın) + kart dışı açık hesap faturası 500 (vadesi geçmiş) + bağsız 300
  { const a = await cust("DK C Kapalı Kart", "0533 111 00 03"); const f1 = await sale(a, 900, 3, "2027-02-01", "2026-12-03"); const f2 = await sale(a, 600, 2, "2027-02-15", "2026-12-03");
    await must("kapat", api.put(`/api/workspace/plans/${f2.planId}`, { status: "closed", closeRemaining: 600 }));
    await sale(a, 500, 0, null, "2026-12-03"); await bagsiz(a, 300, "2026-12-10"); res.C_kapali = await read(a, [f1.planId, f2.planId]); }
  // B: kapsayan Mevcut Borç kartı + kilit + iade (tam 900 / kısmi 300) — iki cari, faturalar önce (tarih sırası)
  { const a = await cust("DK B Kapsayan", "0533 111 00 02"); const f = await sale(a, 900, 0, null, "2026-12-04");
    const planA = await must("kart", api.post("/api/workspace/plans", { name: "DK B Kart", registeredOn: "2026-12-05", total: "900", accountId: a.id, mode: "auto", count: "3", firstDue: "2027-02-01", coversBalance: true }));
    const b2 = await cust("DK B2 Kapsayan", "0533 111 00 06");
    const g = await must("fatura", api.post("/api/workspace/invoices", { kind: "sale", accountId: b2.id, issueDate: "2026-12-04", lines: [{ name: "Hizmet", qty: 3, unitPrice: 300, discountRate: 0, vatRate: 0 }], payment: pay, force: true, cashForce: true }));
    const planB = await must("kart", api.post("/api/workspace/plans", { name: "DK B2 Kart", registeredOn: "2026-12-05", total: "900", accountId: b2.id, mode: "auto", count: "3", firstDue: "2027-02-01", coversBalance: true }));
    await lock("2026-12-31");
    await must("iade", api.post("/api/workspace/invoices", { kind: "sale_return", accountId: a.id, originalId: f.id, issueDate: "2027-01-10", lines: [{ originLineId: f.line, qty: 1 }], payment: {}, force: true, cashForce: true }));
    await must("iade2", api.post("/api/workspace/invoices", { kind: "sale_return", accountId: b2.id, originalId: g.id, issueDate: "2027-01-11", lines: [{ originLineId: g.lines[0].id, qty: 1 }], payment: {}, force: true, cashForce: true }));
    res.B_kapsayan_tam = await read(a, [planA.id]);
    res.B2_kapsayan_300 = await read(b2, [planB.id]); }
} catch (e) { res.error = String(e.stack || e); }
await ctx.close();
console.log(JSON.stringify(res, null, 1));
