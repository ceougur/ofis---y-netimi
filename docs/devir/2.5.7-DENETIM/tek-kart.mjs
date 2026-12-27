// tek-kart.mjs <kod kopyası> [örnek başı] — tek taksit kartı, para kart seçmeden (cari kartından) ya da Taksit Tahsilatı ile alınmış; sonra borcu düşüren işlem.
// "GECİKMİŞ BORÇ" ekrandaki sayı (totals.overdueDebt), "HATIRLATMA" iletinin tutarı (totals.reminderDebt).
const agac = process.argv[2];
await import(`${agac}/test/fixtures/surec-saati-sabah.mjs`);
const { loginAdmin, startTestServer } = await import(`${agac}/test/helpers.mjs`);
const { addDays, motorNow } = await import(`${agac}/test/mutabakat/motor.mjs`);
const s = await startTestServer({ bankPickLegacy: true, now: motorNow() });
const api = await loginAdmin(s), W = "/api/workspace";
const ok = async (ad, p) => { const r = await p; if (r.status !== 200) throw new Error(ad + " " + r.status + " " + JSON.stringify(r.data).slice(0, 300)); return r.data.data ?? r.data; };
const gun = k => addDays(new Date(motorNow()).toISOString().slice(0, 10), -k);
const item = (await ok("ürün", api.post(W + "/stock", { name: "Ürün", unit: "Adet", salePrice: "10" }))).id;
await ok("stok", api.post(`${W}/stock/${item}/moves`, { kind: "in", qty: "9000000", unitPrice: "1", pay: "none", date: gun(100) }));
const durum = async c => { const d = await ok("kart", api.get(`${W}/accounts/${c}`)); return `bakiye ${d.totals.balance} · gecikmiş ${d.totals.overdue} · GECİKMİŞ BORÇ ${d.totals.overdueDebt} · HATIRLATMA ${d.totals.reminderDebt} · ` + (d.plans.map(p => `T${p.totals.total}/tah${p.totals.paid}/K${p.totals.remaining}/${p.status}`).join(" | ") || "kart yok"); };
const taksitler = async c => { const d = await ok("kart", api.get(`${W}/accounts/${c}`)); const out = []; for (const p of d.plans) { const q = await ok("plan", api.get(`${W}/plans/${p.id}`)); out.push((q.items || q.plan?.items || []).map(i => `${(i.dueDate || "").slice(5)}:${i.amount}${i.remaining !== undefined ? "(" + i.remaining + ")" : ""}`).join(" ")); } return out.join(" || "); };
const fatura = (c, t, k, ek = {}) => ok("fatura", api.post(W + "/invoices", { kind: "sale", accountId: c, issueDate: gun(k), lines: [{ itemId: item, name: "", qty: t / 10, unitPrice: 10, discountRate: 0, vatRate: 0, withholdingCode: "" }], payment: { cash: [], cheques: [], endorse: [], rest: "open", ...ek }, force: true }));
let no = 0;
const cari = async () => (await ok("cari", api.post(W + "/accounts", { name: `T ${++no}`, type: "customer", registeredOn: gun(100) }))).id;
const taksitliSat = (c, t, k, n, ilk) => ok("satış", api.post(`${W}/stock/${item}/moves`, { kind: "out", qty: String(t / 10), unitPrice: "10", pay: "account", accountId: c, date: gun(k), force: true, installments: { count: n, firstDue: gun(ilk) } }));
const al = (c, t, k) => ok("tahsilat", api.post(`${W}/accounts/${c}/entries`, { kind: "in", amount: t.toFixed(2), method: "cash", date: gun(k) }));
const kart = async c => (await ok("kart", api.get(`${W}/accounts/${c}`))).plans[0].id;
const taksitTahsil = async (c, t, k) => ok("taksit tahsilatı", api.post(`${W}/plans/${await kart(c)}/entries`, { kind: "in", amount: t.toFixed(2), method: "cash", date: gun(k) }));
const D = {
  "1 stoktan iade 100 (faturasız)": async (c, once) => { await once(); await ok("iade", api.post(`${W}/stock/${item}/moves`, { kind: "in", reason: "return", qty: "10", unitPrice: "10", pay: "account", accountId: c, date: gun(5), force: true })); },
  "2 Alacak Yaz 100": async (c, once) => { await once(); await ok("alacak", api.post(`${W}/accounts/${c}/entries`, { kind: "credit", amount: "100.00", date: gun(5) })); },
  "3 başka faturanın (300) iptali": async (c, once) => { const r = await fatura(c, 300, 20); await once(); await ok("iptal", api.post(`${W}/invoices/${r.id || r.invoice.id}/cancel`, { reason: "x", force: true })); },
  "4 başka faturanın (300) silinmesi": async (c, once) => { const r = await fatura(c, 300, 20); await once(); await ok("sil", api.del(`${W}/invoices/${r.id || r.invoice.id}?force=1`)); },
};
const sec = process.argv[3];
for (const [odeme, ad] of [["cari", "350 TL cari kartından (kart seçilmeden)"], ["taksit", "350 TL Taksit Tahsilatı ile"]]) {
  console.log("######", ad);
  for (const [d, f] of Object.entries(D)) {
    if (sec && !d.startsWith(sec)) continue;
    const c = await cari(); await taksitliSat(c, 1200, 64, 6, 45); if (odeme === "cari") await al(c, 350, 40); else await taksitTahsil(c, 350, 40);
    console.log("==", d);
    try { await f(c, async () => console.log("   önce ", await durum(c))); console.log("   sonra", await durum(c)); console.log("        ", await taksitler(c)); } catch (e) { console.log("   DURDU", e.message.slice(0, 260)); }
  }
}
await s.close(); process.exit(0);
