// kb-2 A1 (h): A 500 (şüpheli 500), B 600, C 400; 05.01'de B'ye bağlı 800 → fatura açıkları; kilitsiz ve 31.12 kilitli. DEPO=<ağaç>
const T = `${process.env.DEPO}/test/`;
const { boot, must } = await import(`${T}banka-210-ortak.mjs`);
const W = "/api/workspace";
for (const kilit of [false, true]) {
  let simdi = "2026-10-01";
  const side = await boot({ now: () => new Date(`${simdi}T09:00:00Z`) });
  const { api } = side;
  const C = (await must("cari", api.post(`${W}/accounts`, { name: "H", type: "customer", registeredOn: "2026-09-01" }))).id;
  const f = {};
  const fatura = async (ad, gun, tutar) => { simdi = gun; f[ad] = (await must("fatura", api.post(`${W}/invoices`, { kind: "sale", accountId: C, issueDate: gun, lines: [{ name: "Mal", qty: tutar / 10, unitPrice: 10, vatRate: 0 }], payment: { rest: "open" } }))).id; };
  await fatura("A", "2026-10-01", 500);
  simdi = "2026-10-06"; await must("şüpheli", api.post(`${W}/accounts/${C}/doubtful`, { amount: "500", date: simdi, reason: "lawsuit" }));
  await fatura("B", "2026-11-02", 600); await fatura("C", "2026-11-03", 400);
  simdi = "2027-01-05"; if (kilit) await must("kilit", api.put("/api/admin/period-lock", { lockedUntil: "2026-12-31", force: true }));
  const r = await api.post(`${W}/accounts/${C}/entries`, { kind: "in", amount: "800", method: "cash", date: simdi, note: "t", similarOk: true, invoiceId: f.B });
  const acik = []; for (const ad of ["A", "B", "C"]) acik.push(`${ad} ${(await must("f", api.get(`${W}/invoices/${f[ad]}`))).open}`);
  const { records } = await must("ş", api.get(`${W}/accounts/${C}/doubtful`)); const { totals } = await must("c", api.get(`${W}/accounts/${C}`));
  console.log(kilit ? "kilitli " : "kilitsiz", r.status, String(r.error || "").slice(0, 160), acik.join(" · "), "· bakiye", totals.balance, "· şüpheli", records[0].remainingMinor / 100, "· gecikmiş", totals.overdue ?? "");
  const liste = await must("liste", api.get(`${W}/accounts`)); const s = (liste.accounts || liste.items || liste.rows || []).find(x => x.id === C); console.log("   totals", JSON.stringify(totals).slice(0, 420)); console.log("   liste", JSON.stringify(Object.fromEntries(Object.entries(s || {}).filter(([k]) => /over|late|gecik|due|balance/i.test(k)))).slice(0, 300)); const r2 = await must("rapor", api.get(`${W}/report-center/cari-listesi`)); console.log("   rapor", JSON.stringify(r2.columns?.map(c => c.label || c)).slice(0, 300), JSON.stringify(r2.rows[0]).slice(0, 300));
  side.server.close();
}
process.exit(0);
