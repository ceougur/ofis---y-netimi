// sabit.mjs <ağaç> : verilen diziler (JSON) M ve ikiz olarak yürür; adım adım kart durumu yazılır
const agac = process.argv[2];
await import(`${agac}/test/fixtures/surec-saati-sabah.mjs`);
const { loginAdmin, startTestServer } = await import(`${agac}/test/helpers.mjs`);
const { addDays, motorNow } = await import(`${agac}/test/mutabakat/motor.mjs`);
const s = await startTestServer({ bankPickLegacy: true, now: motorNow() });
const api = await loginAdmin(s), W = "/api/workspace";
const ok = async (ad, p) => { const r = await p; if (r.status !== 200) throw new Error(ad + " " + r.status + JSON.stringify(r.data).slice(0, 300)); return r.data.data ?? r.data; };
const gun = k => addDays(new Date(motorNow()).toISOString().slice(0, 10), -k);
const item = (await ok("ürün", api.post(W + "/stock", { name: "Ürün", unit: "Adet", salePrice: "10" }))).id;
await ok("stok", api.post(`${W}/stock/${item}/moves`, { kind: "in", qty: "9000000", unitPrice: "1", pay: "none", date: gun(100) }));
const oz = async c => { const d = await ok("kart", api.get(`${W}/accounts/${c}`)); return `bakiye ${d.totals.balance} · gecikmiş ${d.totals.overdue ?? "?"} · ` + d.plans.map(p => `${p.name.slice(0, 14)} ${p.totals.total}/${p.totals.paid}/${p.totals.remaining}/${p.status}`).join(" | "); };
let no = 0;
export const yur = async (adim, ikiz, sessiz, ek = []) => {
  const c = (await ok("cari", api.post(W + "/accounts", { name: `C ${++no}`, type: "customer", registeredOn: gun(100) }))).id; let f = "";
  for (const [a, t, k, n, ilk] of adim) {
    if (a === "İPTAL" && ikiz) continue;
    if (a === "kart") await ok(a, api.post(`${W}/stock/${item}/moves`, { kind: "out", qty: String(t / 10), unitPrice: "10", pay: "account", accountId: c, date: gun(k), force: true, installments: { count: n, firstDue: gun(ilk) } }));
    else if (a === "İPTAL" || a === "fatura") { const r = await ok(a, api.post(W + "/invoices", { kind: "sale", accountId: c, issueDate: gun(k), lines: [{ itemId: item, name: "", qty: t / 10, unitPrice: 10, discountRate: 0, vatRate: 0, withholdingCode: "" }], payment: { cash: [], cheques: [], endorse: [], rest: "open" }, force: true })); if (a === "İPTAL") f = r.id || r.invoice?.id; }
    else await ok(a, api.post(`${W}/accounts/${c}/entries`, { kind: a, amount: t.toFixed(2), method: "cash", date: gun(k) }));
    if (!sessiz) console.log("   ", a, t, "→", await oz(c));
  }
  if (!ikiz) { await ok("iptal", api.post(`${W}/invoices/${f}/cancel`, { reason: "x", force: true, cashForce: true })); }
  const o = await oz(c); console.log(ikiz ? "  İKİZ " : "  İPTAL", o); const sonra = [];
  for (const [a, t, k] of ek) { if (a === "fatura") await ok(a, api.post(W + "/invoices", { kind: "sale", accountId: c, issueDate: gun(k), lines: [{ itemId: item, name: "", qty: t / 10, unitPrice: 10, discountRate: 0, vatRate: 0, withholdingCode: "" }], payment: { cash: [], cheques: [], endorse: [], rest: "open" }, force: true })); else await ok(a, api.post(`${W}/accounts/${c}/entries`, { kind: a, amount: t.toFixed(2), method: "cash", date: gun(k) })); sonra.push(await oz(c)); }
  for (const x of sonra) console.log("      sonra", x); return o;
};
const dene = {
 "A fatura 20, fazla ödeme 249, sonra taksitli satış 520 (geçmiş vade)": [["İPTAL", 20, 72], ["in", 249, 70], ["kart", 520, 64, 1, 45]],
 "B aynısı, eski kart da var": [["kart", 100, 74, 1, 74], ["İPTAL", 20, 72], ["in", 249, 70], ["kart", 520, 64, 1, 45]],
 "C fatura 600 hiç ödenmemiş, taksitli satış 520, kısmi ödeme 100": [["İPTAL", 600, 72], ["kart", 520, 64, 2, 45], ["in", 100, 40]],
 "D fatura 600 ödenmiş 600, taksitli satış 520": [["İPTAL", 600, 72], ["in", 600, 70], ["kart", 520, 64, 2, 45]],
 "E fatura 600 yarısı ödenmiş, taksitli satış 520": [["İPTAL", 600, 72], ["in", 300, 70], ["kart", 520, 64, 2, 45]],
 "F önce taksitli satış, sonra fatura, sonra ödeme": [["kart", 520, 72, 2, 45], ["İPTAL", 600, 64], ["in", 300, 40]],
 "G önce taksitli satış, sonra fatura 20, ödeme yok": [["kart", 520, 72, 2, 45], ["İPTAL", 20, 64]],
 "H taksitli satış, fatura 600, fazla ödeme 1000": [["kart", 520, 72, 2, 45], ["İPTAL", 600, 64], ["in", 1000, 40]],
 "I A'nın aynısı, bugüne yakın: fatura 1.000, ödeme 1.500, taksitli satış 5.000 ilk vade 30 gün sonra": [["İPTAL", 1000, 20], ["in", 1500, 10], ["kart", 5000, 1, 5, -30]],
};
for (const [ad, d] of Object.entries(dene)) { console.log("==", ad); await yur(d, false, true); await yur(d, true, true); }
await s.close(); process.exit(0);
