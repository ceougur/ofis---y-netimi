// POS tahsilatı (cari hareketi): sil → geri yükle (bankaya geçmemiş / geçmiş), POS kaydıyla.
import { ac, fark, W } from "./ortak.mjs";
for (const [ad, gun] of [["bankaya geçmemiş", "2026-11-20"], ["bankaya geçmiş", "2026-11-10"]]) {
  const P = await ac("2026-11-20", false);
  const B = (await P.ok("hesap", P.api.post(`${W}bank/accounts`, { bankName: "Örnek", name: "Ana", kind: "demand", currency: "TRY", usePos: true, opening: { date: "2026-09-01", amount: "5000", confirmed: true } }))).id;
  const pos = (await P.ok("POS", P.api.post(`${W}bank/pos`, { name: "Mağaza POS", bankAccountId: B, kind: "physical", providerKind: "bank", tax: "bsmv_incl", valorRule: "business", valorDays: 2, installmentPayout: "monthly", provisionDays: 0, refundCommission: "none", validFrom: "2026-01-01", rates: [{ installments: 1, rate: "2,5" }] }))).id;
  const C = await P.cari("Ali"); await P.kayit(C, "debt", 900, "2026-11-01"); const e = await P.kayit(C, "in", 900, gun, { method: "card", posId: pos, installments: 1 });
  P.s.gun("2026-11-21"); const banka = () => JSON.stringify(P.store.all("SELECT status, amount_minor AS a FROM fin_events ORDER BY rowid").map(x => `${x.status}:${x.a}`)) + JSON.stringify(P.store.all("SELECT status FROM pos_sales").map(x => x.status));
  const once = { ...await P.oku(), banka: banka() }; const d = await P.api.del(`${W}accounts/${C}/entries/${e}?cashForce=1`); console.log(`## ${ad}\n   sil ${d.status} ${d.code ?? ""} ${(d.error ?? "").slice(0, 300)}`);
  if (d.status === 200) { const r = await P.geri(e); console.log(`   geri ${r.status} ${r.error ?? r.data?.message}`); const f = fark(once, { ...await P.oku(), banka: banka() }); console.log(f.length ? "   " + f.join("\n   ") : "   AYNI"); }
  await P.kapat();
}
process.exit(0);
