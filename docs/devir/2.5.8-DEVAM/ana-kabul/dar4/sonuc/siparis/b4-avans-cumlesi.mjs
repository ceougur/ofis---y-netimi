// Siparişten AÇIK HESAP faturada "… avansı var; kendiliğinden düşer" cümlesinin tutarı ↔ gerçekte düşen: node b4-avans-cumlesi.mjs <yeni ağaç>
const [agac] = process.argv.slice(2);
const { W, bekle, kur } = await import(`${agac}/test/fixtures/teklif-258.mjs`);
const { faturaGovdesi } = await import(`${agac}/test/fixtures/siparis-fatura-258.mjs`);
const k = await kur({ time: "2026-10-05T09:00:00" }); const post = async (u, b) => bekle(await k.admin.post(`${W}/${u}`, b)), get = async u => bekle(await k.admin.get(`${W}/${u}`));
try {
  for (const [ad, eskiVade, kaporaGunu, vade] of [["eski 3.000 vadesi 20.10, kapora fatura günü, fatura vadesi 04.11", "2026-10-20", "2026-10-05", "2026-11-04"], ["aynı, kapora 01.10", "2026-10-20", "2026-10-01", "2026-11-04"], ["eski vade 20.10, kapora fatura günü, fatura vadesi 05.10", "2026-10-20", "2026-10-05", "2026-10-05"], ["eski 3.000 vadesi 20.11, kapora fatura günü, fatura vadesi 04.11", "2026-11-20", "2026-10-05", "2026-11-04"]]) {
    const c = (await k.cari(ad)).id; const s = await k.siparis(c, { issueDate: "2026-10-01", lines: [{ name: "Mutfak", qty: 10, unit: "Adet", unitPrice: 2000, vatRate: 0 }] });
    await post(`accounts/${c}/entries`, { kind: "debt", amount: 3000, date: "2026-09-20", dueDate: eskiVade }); await post(`accounts/${c}/entries`, { kind: "in", amount: 5000, date: kaporaGunu, method: "cash" });
    const b = faturaGovdesi(s, [10], { issueDate: "2026-10-05", payment: { cash: [], cheques: [], endorse: [], rest: "open", dueDate: vade } });
    const h = (await post("invoices/calc", b)).advance; const f = await post("invoices", b); const d = await get(`invoices/${f.id}`);
    console.log(ad, "\n  ekran cümlesi:", JSON.stringify(h), "\n  kayıttan sonra faturadan düşen", d.paid, "açık", d.open);
    const c2 = (await k.cari(ad + " taksitli")).id; const s2 = await k.siparis(c2, { issueDate: "2026-10-01", lines: [{ name: "Mutfak", qty: 10, unit: "Adet", unitPrice: 2000, vatRate: 0 }] });
    await post(`accounts/${c2}/entries`, { kind: "debt", amount: 3000, date: "2026-09-20", dueDate: eskiVade }); await post(`accounts/${c2}/entries`, { kind: "in", amount: 5000, date: kaporaGunu, method: "cash" });
    const b2 = { ...b, accountId: c2, lines: faturaGovdesi(s2, [10]).lines, payment: { cash: [], cheques: [], endorse: [], rest: "installments", installments: { count: 5, firstDue: "2026-11-10", everyMonths: 1 } } };
    const f2 = await post("invoices", b2); const p = (await get(`plans/${f2.planId}`)); const pl = p.plan || p; console.log("  taksitli:", pl.items.map(i => `${i.amount}/${i.remaining}`).join(" "), "kart kalan", pl.totals.remaining, "gecikmiş", (await get(`accounts/${c2}`)).totals.overdueDebt);
  }
} finally { await k.server.close(); }
