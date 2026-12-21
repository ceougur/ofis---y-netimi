// Ana oturum denetimi (dk-p1f DÜŞÜK 3, DOĞRULANMADI): şüpheli alacaklı caride kart penceresi / cari ekranı / WhatsApp hedefi / Ödeme Hatırlatma tutarı.
// Kullanım: node supheli-wa.mjs <kod kökü>
import path from "node:path";
import { pathToFileURL } from "node:url";
process.env.HUKUK_LICENSE_URL = "http://127.0.0.1:9";
const root = path.resolve(process.argv[2]);
const { URLS, startWa } = await import(pathToFileURL(path.join(root, "test/whatsapp-248-ortak.mjs")).href);
const NOW = "2027-04-05T10:00:00+03:00";
const unwrap = r => ({ ...r, data: r.data && typeof r.data === "object" && "ok" in r.data ? (r.data.ok ? r.data.data : r.data) : r.data });
const ctx = await startWa({ now: { time: NOW, fixed: false } });
const api = { get: async u => unwrap(await ctx.api.get(u)), post: async (u, b) => unwrap(await ctx.api.post(u, b)), put: async (u, b) => unwrap(await ctx.api.put(u, b)) };
const must = async (label, p) => { const r = await p; if (r.status !== 200) throw new Error(`${label}: ${r.status} ${JSON.stringify(r.data).slice(0, 300)}`); return r.data; };
const pay = { cash: [], cheques: [], endorse: [], rest: "open" };
async function read(acc, planId) {
  const k = await must("kart", api.get(`/api/workspace/plans/${planId}`));
  const c = await must("cari", api.get(`/api/workspace/accounts/${acc.id}`));
  const t = await must("targets", api.post("/api/workspace/whatsapp/targets", { ids: [acc.id], kind: "statement", preset: "thisYear" }));
  const p = t.recipients.find(x => x.id === acc.id);
  const out = {
    kart: { overdue: k.totals.overdue, overdueCount: k.totals.overdueCount, remaining: k.totals.remaining, doubtful: k.totals.doubtful },
    cari: { balance: c.totals.balance, gecikmisBorc: c.totals.overdueDebt, eskiAnlamGecikmis: c.totals.overdue, eskiAnlamAdet: c.totals.overdueCount, supheli: c.totals.doubtful },
    wa: { overdue: p?.overdue, satirlar: String(p?.statement || "").split(/\r?\n/).filter(l => /^(Vadesi geçen|Sıradaki taksit)/.test(l)) },
  };
  const b = await api.post(URLS.batches, { kind: "reminder", ids: [acc.id] });
  if (b.status === 200) { await ctx.drain(); out.gonderilen = ctx.messages().filter(m => m.params?.[0] === acc.name).map(m => m.params.slice(2)); } else out.gonderilen = `batch ${b.status}`;
  return out;
}
const res = {};
try {
  for (const [ad, tel, sup] of [["DK S0 Supheli Yok", "0533 222 00 01", 0], ["DK S1 Supheli 300", "0533 222 00 02", 300]]) {
    const a = await must("cari", api.post("/api/workspace/accounts", { name: ad, phone: tel, type: "customer", registeredOn: "2026-09-01" }));
    const f = await must("fatura", api.post("/api/workspace/invoices", { kind: "sale", accountId: a.id, issueDate: "2026-12-01", lines: [{ name: "Hizmet", qty: 1, unitPrice: 900, discountRate: 0, vatRate: 0 }], payment: { ...pay, rest: "installments", installments: { count: 3, firstDue: "2027-02-01" } }, force: true, cashForce: true }));
    const planId = f.planId || f.plan?.id;
    if (sup) await must("şüpheli", api.post(`/api/workspace/accounts/${a.id}/doubtful`, { amount: String(sup), date: "2027-03-20", reason: "enforcement", note: "deneme" }));
    res[ad] = await read(a, planId);
  }
} catch (e) { res.error = String(e.stack || e).slice(0, 800); }
await ctx.close();
console.log(JSON.stringify(res, null, 1));
