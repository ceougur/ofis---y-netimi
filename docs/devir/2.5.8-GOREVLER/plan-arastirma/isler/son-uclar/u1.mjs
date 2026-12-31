process.env.HUKUK_LICENSE_URL = "http://127.0.0.1:9";
const R = process.argv[2];
const { boot, must } = await import(`${R}/test/banka-210-ortak.mjs`);
const { devirliKur } = await import(`${R}/test/fixtures/devir-d4a-yeni-yil.mjs`);
const B = "/api/workspace/bank", W = "/api/workspace", K = "2026-12-31", NOW = { time: "2027-01-05T10:00:00+03:00", fixed: true };
const J = (x, n = 420) => JSON.stringify(x)?.slice(0, n);
const S = await boot({ now: NOW, env: { HUKUK_LICENSE_URL: "http://127.0.0.1:9" } });
const api = S.api, saat = S.server.clock;
await api.post(`${B}/setup/dismiss`, {}); saat.set("2026-10-01T10:00:00+03:00");
const z = (await must("banka", api.post(`${B}/accounts`, { bankName: "Ziraat Bankası", name: "Ziraat Vadesiz", kind: "demand", currency: "TRY", usePos: true, opening: { date: "2026-01-01", amount: "0", confirmed: true } }))).id;
await must("pos", api.post(`${B}/pos`, { name: "Ziraat POS", bankAccountId: z, kind: "physical", providerKind: "bank", tax: "bsmv_incl", valorRule: "business", valorDays: 2, installmentPayout: "monthly", provisionDays: 0, refundCommission: "proportional", validFrom: "2026-01-01", rates: [{ installments: 1, rate: "2" }] }));
const pos = S.store.get("SELECT id FROM pos_terminals").id;
const C = {};
for (const [ad, kart] of [["Kart A", 1000], ["Kart B", 1000], ["Kart C", 1000], ["Kart D", 1000], ["Kart E", 1000]]) {
  saat.set("2026-10-10T10:00:00+03:00");
  const c = C[ad] = { id: (await must("cari", api.post(`${W}/accounts`, { name: ad, type: "customer" }))).id };
  c.f = (await must("fatura", api.post(`${W}/invoices`, { kind: "sale", accountId: c.id, issueDate: "2026-10-10", lines: [{ name: "Hizmet", qty: 10, unitPrice: 100, discountRate: 0, vatRate: 0 }], payment: { cash: [{ amount: String(kart), method: "card", posId: pos }], cheques: [], endorse: [], rest: "open" }, force: true }))).id;
  c.line = (await must("f", api.get(`${W}/invoices/${c.f}`))).lines[0].id;
}
saat.set("2026-10-20T23:00:00+03:00"); await must("aktarım", api.post(`${B}/settle`, {}));
saat.set(NOW.time); await must("aktarım", api.post(`${B}/settle`, {}));
const D = await devirliKur({ server: S.server, api }, { K, option: "borc-alacak", now: NOW });
console.log("devir tamam");
for (const [ad, side] of [["DEVREDİLMEMİŞ", S], ["DEVİRLİ", D]]) {
  const a = side.api; side.server.clock.set("2027-01-10T10:00:00+03:00");
  const miz = async () => { const t = (await must("m", a.get(`${W}/ledger`))).trial.accounts; return ["102", "108", "120", "653", "610"].map(k => `${k}=${t.filter(r => r.code === k).reduce((s, r) => s + r.balance, 0)}`).join(" "); };
  const oku = async k => { const c = await must("c", a.get(`${W}/accounts/${C[k].id}`)); const p = await must("p", a.get(`${B}/pos`)); return `bakiye ${c.totals.balance} gecikmiş ${c.totals.overdueDebt} | ${await miz()} | POS bekleyen ${p.stats?.netMinor / 100}`; };
  const iade = async (k, t, ek, method = "card") => { const r = await a.post(`${W}/accounts/${C[k].id}/entries`, { kind: "out", method, amount: String(t), date: "2027-01-10", ...(method === "card" ? { posId: pos, posRefund: true } : {}), note: "POS İadesi", ...ek }); return `${r.status} ${r.error || r.data?.error || r.data?.code || ""}`; };
  console.log("=====", ad, "başlangıç", await oku("Kart A"));
  const liste = await a.get(`${B}/pos/sales?party=${C["Kart A"].id}&kind=sale`); console.log("asıl satış listesi", liste.status, J((liste.data.sales || []).map(s => [s.date, s.grossMinor, s.remainingMinor])));
  console.log("A Otomatik 300:", await iade("Kart A", 300, {})); console.log("A Otomatik 1500:", await iade("Kart A", 1500, {})); console.log("  A", await oku("Kart A"));
  console.log("B Kaynaksız 1500 (satış 1000):", await iade("Kart B", 1500, { posSourceless: true })); console.log("  B", await oku("Kart B"));
  console.log("C Kaynaksız 1000 iki kez:", await iade("Kart C", 1000, { posSourceless: true }), "/", await iade("Kart C", 1000, { posSourceless: true, date: "2027-01-10" }), "/ similarOk", await iade("Kart C", 1000, { posSourceless: true, similarOk: true })); console.log("  C", await oku("Kart C"));
  console.log("D nakit 1500:", await iade("Kart D", 1500, { cashForce: true }, "cash")); console.log("  D", await oku("Kart D"));
  // iade faturası + kartla iade
  const org = ad === "DEVİRLİ" ? `arsiv:2026:${C["Kart E"].f}` : C["Kart E"].f;
  for (const [ne, qty, para, ek] of [["iade faturası 200, POS otomatik 200", 2, 200, {}], ["iade faturası 200, Kaynaksız 200", 2, 200, { posSourceless: true }], ["iade faturası 200, Kaynaksız 500", 2, 500, { posSourceless: true }]]) {
    const r = await a.post(`${W}/invoices`, { kind: "sale_return", accountId: C["Kart E"].id, originalId: org, issueDate: "2027-01-10", lines: [{ originLineId: C["Kart E"].line, name: "Hizmet", qty, unitPrice: 100, discountRate: 0, vatRate: 0 }], payment: { cash: [{ amount: String(para), method: "card", posId: pos, ...ek }], cheques: [], endorse: [], rest: "open" }, force: true, cashForce: true });
    console.log("E", ne, r.status, J(r.error || r.data?.error || ""), "|", await oku("Kart E"));
  }
  side.server.clock.set("2027-01-20T23:00:00+03:00"); await must("aktarım", a.post(`${B}/settle`, {})); console.log("aktarımdan sonra", await oku("Kart B"));
  const mu = await must("mut", a.get(`${W}/ledger/integrity`)); console.log("Mutabakat", mu.ok, J(mu.checks.filter(x => !x.ok).map(x => x.code)));
  const rp = await a.get(`${W}/report-center/banka-pos-hareketleri?from=2027-01-01&to=2027-01-31`); console.log("POS hareketleri", J(rp.data.rows, 900));
}
process.exit(0);
