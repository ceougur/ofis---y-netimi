// dk-g1d — yorum (2) / (4): okuma (GET plans/:id) ↔ Taksitler liste satırı (GET plans?status=all) — tyk-tur2b1'in head() alanları (state, totals, next) anahtar anahtar,
// testin verisinde OLMAYAN sınıflarda: kilit varken iadesi yazılmış kendi taksitli fatura kartı (tutulan pay) ve kapsayan Mevcut Borç kartı. Saat AKAN 2027-01-20 10:00.
// Çalıştırma: HUKUK_LICENSE_URL=http://127.0.0.1:9 node docs/kanit/2026-12-21/dk-g1d/okuma-liste-fark.mjs
import "../../../../test/fixtures/surec-saati-sabah.mjs";
import { boot, must } from "../../../../test/banka-210-ortak.mjs";

process.env.HUKUK_LICENSE_URL = "http://127.0.0.1:9";
const ctx = await boot({ now: "2027-01-20T10:00:00" });
const api = ctx.api;
const pay = { cash: [], cheques: [], endorse: [], rest: "open" };
const line = [{ name: "Hizmet", qty: 3, unitPrice: 300, discountRate: 0, vatRate: 0 }];
async function kur(ad, tur) {
  const C = (await must("cari", api.post("/api/workspace/accounts", { name: ad, type: "customer", registeredOn: "2026-10-01" }))).id;
  const kendi = tur !== "kapsayan";
  const F = await must("fatura", api.post("/api/workspace/invoices", { kind: "sale", accountId: C, issueDate: "2026-12-01", lines: line, payment: kendi ? { ...pay, rest: "installments", installments: { count: 3, firstDue: "2026-12-15" } } : pay, force: true, cashForce: true }));
  const lineId = (await must("fatura", api.get(`/api/workspace/invoices/${F.id}`))).lines[0].id;
  let planId = F.planId || F.plan?.id;
  if (kendi) await must("kart tahsilatı", api.post(`/api/workspace/plans/${planId}/entries`, { kind: "in", amount: "300", method: "cash", date: "2026-12-10", cashForce: true }));
  else planId = ((r) => r.id ?? r.plan?.id)(await must("kart", api.post("/api/workspace/plans", { name: `${ad} Kart`, registeredOn: "2026-12-02", total: "900,00", accountId: C, mode: "auto", count: "3", firstDue: "2026-12-15", coversBalance: true })));
  return { ad, C, F: F.id, lineId, planId, tur };
}
const cs = [await kur("Kendi Kilitli İade", "kendi"), await kur("Kendi İadesiz", "iadesiz"), await kur("Kapsayan Kilitli İade", "kapsayan")];
await must("kilit", api.put("/api/admin/period-lock", { lockedUntil: "2026-12-31", force: true }));
for (const c of cs) if (c.tur !== "iadesiz") await must("iade", api.post("/api/workspace/invoices", { kind: "sale_return", accountId: c.C, originalId: c.F, issueDate: "2027-01-10", lines: [{ originLineId: c.lineId, qty: 1 }], payment: {}, force: true, cashForce: true }));
const liste = await must("liste", api.get("/api/workspace/plans?status=all&limit=5000"));
const headOld = p => JSON.stringify({ state: p.state, totals: p.totals, next: p.next });
const headNew = p => JSON.stringify({ state: p.state, totals: { ...p.totals, collectLeft: undefined }, next: p.next });
for (const c of cs) {
  const okuma = await must("okuma", api.get(`/api/workspace/plans/${c.planId}`));
  const satir = liste.plans.find(p => p.id === c.planId);
  const keys = [...new Set([...Object.keys(okuma.totals), ...Object.keys(satir.totals)])];
  const fark = keys.filter(k => JSON.stringify(okuma.totals[k]) !== JSON.stringify(satir.totals[k])).map(k => `${k}: okuma ${JSON.stringify(okuma.totals[k])} / liste ${JSON.stringify(satir.totals[k])}`);
  console.log(JSON.stringify({ tz: process.env.TZ || "(sistem)", kart: c.ad, stateAyni: okuma.state === satir.state, nextAyni: JSON.stringify(okuma.next) === JSON.stringify(satir.next), totalsFarki: fark, headG1c: headOld(okuma) === headOld(satir) ? "EŞİT" : "FARKLI", headG1d: headNew(okuma) === headNew(satir) ? "EŞİT" : "FARKLI" }));
}
await ctx.server.close();
