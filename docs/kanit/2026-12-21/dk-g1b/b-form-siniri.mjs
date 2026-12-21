// dk-g1b (a)(4)+(b): kart penceresinin Tahsilat formu — sunucu sınırı, form önerisi (istemci formülü g1b hof-plans.js editEntry'nin KOPYASI), eşdeğerlik sayıları.
// kullanım: node b-form-siniri.mjs <kök> [senaryo...]
import path from "node:path";
const ROOT = path.resolve(process.argv[2]);
const only = process.argv.slice(3);
const { boot, must } = await import(path.join(ROOT, "test/banka-210-ortak.mjs"));
const K = v => Math.round((Number(v) || 0) * 100);
const pay = { cash: [], cheques: [], endorse: [], rest: "open" };
const L = (name, price, qty = 1) => ({ name, qty, unitPrice: price, discountRate: 0, vatRate: 0 });
// g1b istemcisinin formu (yeni kod) ve g1-aday istemcisinin formu (collectLeft okumaz)
function form(plan, { item = null, entry = null, newClient = true } = {}) {
  const t = plan.totals;
  const own = newClient ? (t.collectLeft ?? t.ownRemaining ?? t.remaining ?? 0) : (t.ownRemaining ?? t.remaining ?? 0);
  const cap = v => (newClient ? Math.round(Math.max(0, Math.min(Number(v) || 0, own)) * 100) / 100 : Number(v) || 0);
  const ownLeft = row => row.ownRemaining ?? row.remaining;
  const ownNext = plan.ownNext || plan.next;
  const suggested = entry ? entry.amount : item ? cap(item.ownRemaining ?? item.remaining) : ownNext ? cap(ownNext.remaining) : "";
  const covered = !entry && Number.isFinite(t.queueRemaining) ? Math.round((own - t.queueRemaining) * 100) / 100 : 0;
  const nextRow = ownNext ? plan.items.find(r => r.id === ownNext.id) : null;
  const nextState = !ownNext ? "" : covered > 0.005 && nextRow && nextRow.remaining <= 0.005 ? "carinin avansıyla kapalı görünüyor" : covered > 0.005 && nextRow && nextRow.remaining < ownNext.remaining - 0.005 ? `${ownNext.remaining - nextRow.remaining} kadarı carinin avansıyla kapalı görünüyor` : `gün ${ownNext.days}`;
  return { kalanYazisi: `${covered > 0.005 ? "Kartın kendi tahsilatlarına göre kalanı" : "Kalan"} ${own}${ownNext ? ` · sıradaki ${ownNext.no}. taksit ${cap(ownNext.remaining)} (${nextState}; satır: ${nextRow?.state} kalan ${nextRow?.remaining})` : ""}`, oneri: suggested, kapsamaNotu: covered > 0.005 ? covered : 0, secenekler: plan.items.filter(r => ownLeft(r) > 0.005 || r.id === entry?.itemId).map(r => `${r.no}:${cap(ownLeft(r))}`).join(" ") };
}
async function setup(api, { tur = "kapsayan", count = 3, iadeAdet = 1, bagsiz = 0, kartOnce = 0, total = "900,00", firstDue = "2027-02-01" }) {
  const C = (await must("cari", api.post("/api/workspace/accounts", { name: `Form ${tur} ${count} ${iadeAdet} ${bagsiz} ${kartOnce}`, type: "customer", registeredOn: "2026-10-01" }))).id;
  const kendi = tur === "kendi";
  const F = await must("fatura", api.post("/api/workspace/invoices", { kind: "sale", accountId: C, issueDate: "2026-12-01", lines: [L("Hizmet", 300, 3)], payment: kendi ? { ...pay, rest: "installments", installments: { count, firstDue: "2027-02-01" } } : pay, force: true, cashForce: true }));
  const lineId = (await must("fatura", api.get(`/api/workspace/invoices/${F.id}`))).lines[0].id;
  let planId = F.planId || F.plan?.id;
  if (!kendi) planId = (await must("Mevcut Borç kartı", api.post("/api/workspace/plans", { name: "Kart M", registeredOn: "2026-12-02", total, accountId: C, mode: "auto", count: String(count), firstDue, coversBalance: true }))).id;
  if (kartOnce) await must("kart tahsilatı (kilitten önce)", api.post(`/api/workspace/plans/${planId}/entries`, { kind: "in", amount: String(kartOnce), method: "cash", date: "2026-12-10", cashForce: true, similarOk: true }));
  if (iadeAdet !== null) await must("kilit", api.put("/api/admin/period-lock", { lockedUntil: "2026-12-31", force: true }));
  if (bagsiz) await must("bağsız", api.post(`/api/workspace/accounts/${C}/entries`, { kind: "in", amount: String(bagsiz), date: "2027-01-05", method: "cash", cashForce: true, similarOk: true }));
  if (iadeAdet) await must("iade", api.post("/api/workspace/invoices", { kind: "sale_return", accountId: C, originalId: F.id, issueDate: "2027-01-10", lines: [{ originLineId: lineId, qty: iadeAdet }], payment: {}, force: true, cashForce: true }));
  return { C, F: F.id, planId };
}
async function look(api, d, label) {
  const plan = await must("kart", api.get(`/api/workspace/plans/${d.planId}`));
  const card = await must("cari", api.get(`/api/workspace/accounts/${d.C}`));
  const oz = card.plans.find(p => p.id === d.planId);
  const t = plan.totals;
  return {
    label,
    sayilar: { total: K(t.total), paid: K(t.paid), returned: K(t.returned), rem: K(t.remaining), own: K(t.ownRemaining), queue: K(t.queueRemaining), collectLeft: "collectLeft" in t ? K(t.collectLeft) : "yok", ozetCollect: oz && "collectLeft" in oz.totals ? K(oz.totals.collectLeft) : "yok", bakiye: K(card.totals.balance), gecikmis: K(card.totals.overdueDebt), items: plan.items.map(i => `${i.no}:${K(i.paid)}/${K(i.remaining)}/${K(i.ownRemaining)}/${i.state}`).join(" ") },
    formYeni: form(plan), formEski: form(plan, { newClient: false }),
    taksitButonuYeni: plan.items.map(i => form(plan, { item: i }).oneri).join(" "),
    plan,
  };
}
const tryPay = async (api, planId, amount, extra = {}) => { const r = await api.post(`/api/workspace/plans/${planId}/entries`, { kind: "in", amount: String(amount).replace(".", ","), method: "cash", date: "2027-01-20", cashForce: true, similarOk: true, ...extra }); return `${amount}→${r.status}${r.status !== 200 ? ` ${r.data?.code || ""} ${String(r.data?.error || "").slice(0, 120)}` : ""}`; };
const S = {
  async kapsayan3(api) { const d = await setup(api, {}); const l = await look(api, d, "kapsayan 3×300 iade 300"); const r = [await tryPay(api, d.planId, l.formYeni.oneri + 300.01), await tryPay(api, d.planId, Number(String(l.plan.totals.collectLeft ?? l.plan.totals.ownRemaining)) + 0.01)]; delete l.plan; return { ...l, ret: r }; },
  async kapsayan3Bagsiz(api) { const d = await setup(api, { bagsiz: 100 }); const l = await look(api, d, "kapsayan 3×300 bağsız100 iade 300"); delete l.plan; return l; },
  async kapsayanIade600(api) { const d = await setup(api, { iadeAdet: 2 }); const l = await look(api, d, "kapsayan iade 600"); const lim = l.plan.totals.collectLeft ?? l.plan.totals.ownRemaining; const r = [await tryPay(api, d.planId, lim + 0.01), await tryPay(api, d.planId, lim)]; delete l.plan; return { ...l, ret: r }; },
  async kapsayanKartOnce(api) { const d = await setup(api, { kartOnce: 300 }); const l = await look(api, d, "kapsayan kart önce 300 + iade 300"); const lim = l.plan.totals.collectLeft ?? l.plan.totals.ownRemaining; const r = [await tryPay(api, d.planId, lim + 0.01), await tryPay(api, d.planId, lim)]; delete l.plan; return { ...l, ret: r }; },
  async kapsayanKucuk(api) { const d = await setup(api, { total: "600,00" }); const l = await look(api, d, "kapsayan 600 (fatura 900) iade 300"); const lim = l.plan.totals.collectLeft ?? l.plan.totals.ownRemaining; const r = [await tryPay(api, d.planId, lim + 0.01), await tryPay(api, d.planId, lim)]; delete l.plan; return { ...l, ret: r }; },
  async kendiHeld(api) { const d = await setup(api, { tur: "kendi", kartOnce: 300 }); const l = await look(api, d, "kendi kart önce 300 + iade 300"); const lim = l.plan.totals.collectLeft ?? l.plan.totals.ownRemaining; const r = [await tryPay(api, d.planId, lim + 0.01), await tryPay(api, d.planId, lim)]; delete l.plan; return { ...l, ret: r }; },
  async kendiHeldBagsiz(api) { const d = await setup(api, { tur: "kendi", kartOnce: 300, bagsiz: 100 }); const l = await look(api, d, "kendi önce300 bağsız100 iade300"); delete l.plan; return l; },
  async kapsayanIadesiz(api) { const d = await setup(api, { iadeAdet: 0 }); const l = await look(api, d, "kapsayan iadesiz kilitli"); delete l.plan; return l; },
  // vadesi geçmiş ilk taksit (ilk vade 15.01.2027, bugün 20.01): form cümlesi ↔ satır; sonra 300 "En Eski Açık Taksite" nereye düşer
  async kapsayanGeciken(api) {
    const d = await setup(api, { firstDue: "2027-01-15" });
    const l = await look(api, d, "kapsayan 3×300 ilk vade 15.01, iade 300");
    const r = await api.post(`/api/workspace/plans/${d.planId}/entries`, { kind: "in", amount: "300", method: "cash", date: "2027-01-20", cashForce: true, similarOk: true });
    const l2 = await look(api, d, "sonra 300 (taksit seçilmeden)");
    delete l.plan; delete l2.plan;
    return { once: l, odeme: r.status, sonra: l2.sayilar };
  },
  // DÜZELTME: kapsayan + iade 300 → kart tahsilatı 600 (sınırın tamamı) → bu tahsilatı düzelt (tutar 600 → 600 aynen ve 500)
  async kapsayanDuzelt(api) {
    const d = await setup(api, {});
    const r = await api.post(`/api/workspace/plans/${d.planId}/entries`, { kind: "in", amount: "600", method: "cash", date: "2027-01-20", cashForce: true, similarOk: true });
    const l = await look(api, d, "kapsayan iade300 + tahsilat 600 → düzelt");
    const entry = l.plan.entries.find(e => e.kind === "in");
    const fe = form(l.plan, { entry });
    const put = async amount => { const cur = (await must("kart", api.get(`/api/workspace/plans/${d.planId}`))).entries.find(e => e.id === entry.id); const x = await api.put(`/api/workspace/plans/${d.planId}/entries/${entry.id}`, { kind: "in", amount, method: "cash", date: entry.date, updatedAt: cur.updatedAt || "", cashForce: true, similarOk: true }); return `${amount}→${x.status} ${x.data?.code || ""} ${String(x.data?.error || "").slice(0, 100)}`; };
    const out = { post600: r.status, sayilar: l.sayilar, formDuzelt: fe, put: [await put("600"), await put("600,01")] };
    return out;
  },
};
for (const [name, fn] of Object.entries(S)) {
  if (only.length && !only.includes(name)) continue;
  const ctx = await boot({ now: process.env.SABIT ? { time: "2027-01-20T10:00:00+03:00", fixed: true } : "2027-01-20T10:00:00" });
  try { console.log(name, JSON.stringify(await fn(ctx.api))); } catch (e) { console.log(name, "HATA", String(e.stack).slice(0, 500)); } finally { await ctx.server.close(); }
}
process.exit(0);
