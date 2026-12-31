// 6-p5 sınır 5: planlı işlemin tahmini ↔ Gerçekleştir'in bankadan çektiği
process.env.HUKUK_LICENSE_URL ||= "http://127.0.0.1:9";
const agac = process.argv[2]; const W = "/api/workspace";
const { BANK, bootBank, must, openAccount } = await import(`${agac}/test/banka-210-hesap-ortak.mjs`);
const ctx = await bootBank(); const api = ctx.api;
const a = await openAccount(api, { bankName: "Ziraat Bankası", name: "Vadesiz", kind: "demand", opening: { date: "2026-10-01", amount: "10.000", confirmed: true } });
const b = await openAccount(api, { bankName: "Garanti BBVA", name: "Vadesiz", kind: "demand", opening: { date: "2026-10-01", amount: "10.000", confirmed: true } });
const P = { "masraf 100 BSMV Hariç": { kind: "fee", amount: "100", tax: "bsmv_excl" }, "masraf 100 KDV Hariç": { kind: "fee", amount: "100", tax: "vat_excl", documentNo: "X1" }, "masraf 100 BSMV Dahil": { kind: "fee", amount: "100", tax: "bsmv_incl" }, "faiz geliri 1.000, stopaj %15": { kind: "interest_in", amount: "1.000", stoppageRate: "15" }, "transfer 1.000, ücret 5 + BSMV": { kind: "transfer", toAccountId: b.id, amount: "1.000", feeAmount: "5", feeTax: "bsmv_excl" } };
const bak = async id => (await must("hesap", api.get(`${BANK}/accounts/${id}`))).balanceMinor / 100;
for (const [ad, g] of Object.entries(P)) {
  const r = await api.post(`${BANK}/plans`, { plannedDate: "2026-10-08", accountId: a.id, description: ad, ...g });
  if (r.status !== 200) { console.log(ad, r.status, JSON.stringify(r.data).slice(0, 300)); continue; }
  const zil = (await must("zil", api.get(`${W}/dues`))).items.filter(x => x.bankPlanId === r.data.id).map(x => `${x.direction || "iç"} ${x.amount}`);
  const vt = await must("vade", api.get(`${W}/overview/vade-takip?preset=open&sources=bank`)); const v = (vt.items || vt.rows).filter(x => JSON.stringify(x).includes(r.data.id)).map(x => `${x.direction || "iç"} ${x.amount}`);
  const [oa, ob] = [await bak(a.id), await bak(b.id)];
  const e = await api.post(`${BANK}/plans/${r.data.id}/execute`, {});
  console.log(ad, "| zil", zil.join(), "| Vade Takip", v.join(), "| gerçekleştir", e.status, "| banka A", (await bak(a.id) - oa).toFixed(2), "B", (await bak(b.id) - ob).toFixed(2));
}
await ctx.server.close(); process.exit(0);
