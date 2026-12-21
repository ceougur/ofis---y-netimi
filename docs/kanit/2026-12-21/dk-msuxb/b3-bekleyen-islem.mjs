// (3) dondurma BEKLERKEN oturumda işlem: kilit 30.11 → 20.12 (bekleyen koşu) → 22.12 faturası, tahsilat, mahsup geri / yeniden (31.12) → kilit K → Bitir; kâhin: aynı adımlar devirden önce.
import { K, ac, adim, takas, raporlar, fark, at, oturum, yenileBaslat, bitir, arsivOf, liveOf, acilislar, donmus, kapat, nedenMetni, Y } from "./ortak.mjs";
const isle = async (s, ids, job) => {
  const u = p => (job ? oturum(p, s.company, job) : at(p, s.company)); const w = async (l, q) => { const r = await q; console.log("  ", l, r.status, r.status === 200 ? "" : r.data.error); };
  await adim(s, ids, job, ["kilit", "2026-11-30"]); const k = await adim(s, ids, job, ["kilit", "2026-12-20"]); console.log("  bekleyen", JSON.stringify(k.freeze.pending));
  await w("mahsup geri", s.api.post(u(`/api/workspace/tax/vat-offset/${ids.mahsup}/reverse`), {}));
  await w("fatura 22.12", s.api.post(u("/api/workspace/invoices"), { kind: "sale", accountId: ids.c3, issueDate: "2026-12-22", lines: [{ name: "Ek", qty: 1, unitPrice: 500, discountRate: 0, vatRate: 20 }], payment: { cash: [], cheques: [], endorse: [], rest: "open", dueDate: "2027-02-20" }, force: true }));
  await w("tahsilat 23.12", s.api.post(u(`/api/workspace/accounts/${ids.c2}/entries`), { kind: "in", amount: "150", date: "2026-12-23", note: "geç", method: "cash", cashForce: true }));
  await w("mahsup", s.api.post(u("/api/workspace/tax/vat-offset"), { month: "2026-12" }));
  await adim(s, ids, job, ["kilit", K]);
  for (const g of ["ledger", "ledger/integrity"]) await w(`GET ${g}`, s.api.get(u(`/api/workspace/${g}`)));
};
const kur = async ad => { const s = await ac(ad); const ids = await Y.yenileVerisi(s.api, s.company); await adim(s, ids, null, ["kilit", K]); return { s, ids }; };
const k = await kur("K"); await isle(k.s, k.ids, null); const kr = await raporlar(k.s.api, p => at(p, k.s.company)); console.log("kâhin", (await takas(k.s.api, { company: k.s.company })).job.state);
const o = await kur("O"); await takas(o.s.api, { company: o.s.company }); const job = await yenileBaslat(o.s.api, o.s.company); await isle(o.s, o.ids, job);
console.log("oturum ekran farkı", JSON.stringify(fark(kr, await raporlar(o.s.api, p => oturum(p, o.s.company, job)))));
const r = await bitir(o.s.api, job); console.log("Bitir", r.state, nedenMetni(r).slice(0, 400), "açılış farkı", JSON.stringify(fark(acilislar(liveOf(k.s)), acilislar(liveOf(o.s)))), "arşiv defteri", JSON.stringify(fark(donmus(arsivOf(k.s)).satir, donmus(arsivOf(o.s)).satir)));
await kapat(); process.exit(0);
