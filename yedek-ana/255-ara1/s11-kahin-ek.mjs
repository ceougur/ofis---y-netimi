// S-255-33: kilitten ÖNCE yazılmış 800, kilitten SONRA değiştirilirse (küçültme, gün, ödeme yolu, bağın kaldırılması ve geri konması). node s9.mjs  (DEPO=<ağaç>)
const T = `${process.env.DEPO}/test/`;
const { boot, must } = await import(`${T}banka-210-ortak.mjs`);
const W = "/api/workspace";
let simdi = "2026-10-01";
const side = await boot({ now: () => new Date(`${simdi}T09:00:00Z`) });
const { api } = side;
const satir = (tutar, ek = {}) => [{ name: "Mal", qty: tutar / 10, unitPrice: 10, vatRate: 0, ...ek }];

const C = {};
const oku = async ad => {
  const { totals } = await must("cari", api.get(`${W}/accounts/${C[ad].id}`));
  const { records } = await must("şüpheli", api.get(`${W}/accounts/${C[ad].id}/doubtful`));
  const { ok } = await must("Mutabakat", api.get(`${W}/ledger/integrity`));
  return `bakiye ${totals.balance} şüpheli ${records.reduce((sum, row) => sum + (row.status === "open" ? row.remainingMinor / 100 : 0), 0)} ${ok ? "yeşil" : "KIRMIZI"}`;
};
const cari = async ad => { C[ad] = { id: (await must("cari", api.post(`${W}/accounts`, { name: ad, type: "customer", registeredOn: "2026-09-01" }))).id, f: [] }; };
const fatura = async (ad, tutar) => C[ad].f.push((await must("fatura", api.post(`${W}/invoices`, { kind: "sale", accountId: C[ad].id, issueDate: simdi, lines: satir(tutar), payment: { rest: "open" } }))).id);
const iade = async (ad, sira, tutar) => { const { lines } = await must("oku", api.get(`${W}/invoices/${C[ad].f[sira]}`)); await must("iade", api.post(`${W}/invoices`, { kind: "sale_return", accountId: C[ad].id, originalId: C[ad].f[sira], issueDate: simdi, lines: satir(tutar, { originLineId: lines[0].id }), payment: { rest: "open" } })); };
const supheli = (ad, tutar) => must("şüpheli", api.post(`${W}/accounts/${C[ad].id}/doubtful`, { amount: String(tutar), date: simdi, reason: "lawsuit" }));
const para = async (ad, tutar, sira = null) => { const r = await api.post(`${W}/accounts/${C[ad].id}/entries`, { kind: "in", amount: String(tutar), method: "cash", date: simdi, note: "t", similarOk: true, ...(sira === null ? {} : { invoiceId: C[ad].f[sira] }) }); return r.status; };
const adlar = ["a", "a2", "a3", "b2", "d"];
for (const ad of adlar) await cari(ad);
simdi = "2026-10-01"; for (const ad of adlar) await fatura(ad, ad === "d" ? 500 : 1000);
simdi = "2026-10-02"; for (const ad of adlar) await fatura(ad, ad === "d" ? 1000 : 500);
simdi = "2026-10-05"; for (const ad of adlar) await iade(ad, ad === "d" ? 1 : 0, 400);
simdi = "2026-10-06"; for (const ad of adlar) await supheli(ad, ad === "d" ? 500 : 1100);
simdi = "2026-12-10"; await must("borç", api.post(`${W}/accounts/${C.a3.id}/entries`, { kind: "debt", amount: "500", date: simdi, note: "b" }));
simdi = "2027-01-04"; console.log("b2 800 kilitten önce", await para("b2", 800, 0), await oku("b2"));
simdi = "2027-01-05"; await must("kilit", api.put("/api/admin/period-lock", { lockedUntil: "2026-12-31", force: true }));
console.log("b  kilit sonra       ", await oku("b2"));
console.log("a  800               ", await para("a", 800, 0), await oku("a"));
console.log("d  800               ", await para("d", 800, 1), await oku("d"));
console.log("a2 600 + 200         ", await para("a2", 600, 0), await para("a2", 200), await oku("a2"));
console.log("a3 800 (normal 500)  ", await para("a3", 800, 0), await oku("a3"));
const kayit = (await must("cari", api.get(`${W}/accounts/${C.b2.id}`))).entries.find(row => row.kind === "in");
for (const tutar of [900, 700]) { const r = await api.put(`${W}/accounts/${C.b2.id}/entries/${kayit.id}`, { kind: "in", amount: String(tutar), method: "cash", date: "2027-01-04", note: "t", invoiceId: C.b2.f[0], similarOk: true }); console.log(`b2 ${tutar}`, r.status, await oku("b2")); }
side.server.close(); process.exit(0);
