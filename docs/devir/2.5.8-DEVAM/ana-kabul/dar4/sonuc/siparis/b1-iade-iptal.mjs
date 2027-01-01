// BULGU 1/2: node b1-iade-iptal.mjs <ağaç>   (eski ağaçta kutu yoktur: 5 × 6.000 yürür)
const [agac] = process.argv.slice(2);
const { startTestServer, loginAdmin } = await import(`${agac}/test/helpers.mjs`);
const W = "/api/workspace", sessiz = { info() {}, warn() {}, error() {}, debug() {} };
const server = await startTestServer({ now: { time: "2026-10-05T09:00:00", fixed: true }, log: sessiz }); const api = await loginAdmin(server);
const al = (r, ad) => { const b = r.data ?? r.body; if (r.status !== 200) throw new Error(`${ad} ${r.status} ${JSON.stringify(b).slice(0, 400)}`); return b?.data ?? b; };
const post = async (u, b) => al(await api.post(`${W}/${u}`, b), u), get = async u => al(await api.get(`${W}/${u}`), u);
const cari = async ad => (await post("accounts", { name: ad, type: "customer" })).id;
const kayit = (c, kind, amount, date) => post(`accounts/${c}/entries`, { kind, amount, date, method: "cash" });
const kes = (c, tutar = 30000) => post("invoices", { kind: "sale", profile: "KAGIT", accountId: c, issueDate: "2026-10-05", status: "issued", lines: [{ name: "Mutfak", qty: 10, unit: "Adet", unitPrice: tutar / 10, vatRate: 0 }], payment: { cash: [], cheques: [], endorse: [], rest: "installments", installments: { count: 5, firstDue: "2026-11-10", everyMonths: 1 }, deductAdvance: true } });
const iade = async (f, qty) => post("invoices", { kind: "sale_return", profile: "KAGIT", originalId: f.id, issueDate: "2026-10-05", status: "issued", lines: [{ originLineId: (await get(`invoices/${f.id}`)).lines[0].id, qty }], payment: { cash: [] } });
const goster = async (ad, f, c) => { const d = await get(`plans/${f.planId}`), p = d.plan || d, t = (await get(`accounts/${c}`)).totals; console.log(`  ${ad}: taksitler (tutar/kalan) ${p.items.map(i => `${i.amount}/${i.remaining}`).join("  ")} · kart ${p.totals.total} kalan ${p.totals.remaining} durum ${p.state || p.status} · borç ${t.balance} gecikmiş ${t.overdueDebt}`); };
const saat = g => server.clock.set(new Date(`${g}T09:00:00`));
try {
  const K = [];
  for (const q of [8, 9, 10]) { const c = await cari(`İade ${q}`); await kayit(c, "in", 5000, "2026-10-01"); const f = await kes(c); console.log(`iade ${q * 3000}`); await goster("önce", f, c); const r = await iade(f, q); await goster("iade", f, c); al(await api.post(`${W}/invoices/${r.id}/cancel`, { reason: "yanlış" }), "iptal"); await goster("iade iptal", f, c); K.push([f, c]); }
  { const c = await cari("İade sil"); await kayit(c, "in", 5000, "2026-10-01"); const f = await kes(c); console.log("tam iade, iade SİLİNİR"); const r = await iade(f, 10); const s = await api.delete?.(`${W}/invoices/${r.id}?force=1`) ?? await api.del(`${W}/invoices/${r.id}?force=1`); console.log("  sil", s.status); await goster("sonra", f, c); }
  { const c = await cari("İade düzenle"); await kayit(c, "in", 5000, "2026-10-01"); const f = await kes(c); console.log("iade 30.000 yazıldı, Düzenle ile 6.000 yapıldı (doğrusu baştan 6.000: 4.000 5.000 5.000 5.000)"); const r = await iade(f, 10); const d = await get(`invoices/${r.id}`); const e = await api.post(`${W}/invoices/${r.id}/edit`, { updatedAt: d.updatedAt, kind: "sale_return", profile: "KAGIT", accountId: c, originalId: f.id, issueDate: "2026-10-05", lines: [{ originLineId: d.lines[0].originLineId, qty: 2 }], payment: { cash: [] } }); console.log("  düzenle", e.status, e.status === 200 ? "" : JSON.stringify(e.data).slice(0, 300)); await goster("sonra", f, c); }
  saat("2026-11-15");
  console.log("15 Kasım"); for (const [i, [f, c]] of K.entries()) await goster(`iade ${[8, 9, 10][i] * 3000} iptal`, f, c);
  console.log("BULGU 2: bütün taksitler ödendi");
  for (const yol of ["karttan", "cariden"]) { const c = await cari(`Öde ${yol}`); await kayit(c, "in", 5000, "2026-10-01"); const f = await kes(c); if (yol === "karttan") await post(`plans/${f.planId}/entries`, { kind: "in", amount: 25000, date: "2026-11-15", method: "cash" }); else await kayit(c, "in", 25000, "2026-11-15"); await goster(yol, f, c); }
  for (const s of ["", "active", "done", "closed"]) { const l = await get(`plans?limit=100${s ? `&status=${s}` : ""}`); console.log(`  liste status=${s || "-"}:`, (l.plans || l.rows || []).filter(p => /^Öde/.test(p.name)).map(p => `${p.name}:${p.state || p.status}:kalan ${p.totals?.remaining ?? p.remaining}`).join(", "), JSON.stringify(l.summary || l.counts || {}).slice(0, 250)); }
  const d = al(await api.get(`${W}/ledger/integrity`), "mutabakat"); console.log("mutabakat", d.ok);
} finally { await server.close(); }
