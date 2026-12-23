// y13-vade.mjs — Y13 hücresi iki dosyada: kart satırlarının VADESİ ve kalanı, 15.03 / 15.04'te gecikmiş borç. node y13-vade.mjs <ağaç>
const K = process.argv[2]; const im = f => import(`${K}/test/${f}`);
const { boot } = await im("banka-210-ortak.mjs"); const { islemler, saat, taksit } = await im("fixtures/para-254-ortak.mjs"); const { devret } = await im("fixtures/supheli-devir-254-ortak.mjs");
for (const devirli of [0, 1]) {
  const s = saat("2026-01-02"); const side = await boot({ now: s.now });
  const company = (await side.api.post("/api/companies", { name: "Y13" })).data.company.id; const p = islemler(side.api, company);
  s.gun("2026-12-01"); const C = await p.cari("Cari Y13", "customer");
  const tak = (count, firstDue) => ({ cash: [], rest: "installments", installments: { count, firstDue, everyMonths: 1 } });
  const f = await p.fatura(C, "2026-12-01", 4, tak(4, "2027-02-01")); const plan = (await p.ok("f", p.api.get(p.w(`invoices/${f.id}`)))).planId;
  s.gun("2026-12-05"); await p.kayit(C, "in", 300, "2026-12-05");
  s.gun("2026-12-20"); await p.fatura(C, "2026-12-20", 2, tak(2, "2028-05-15"));
  s.gun("2027-01-05"); if (devirli) await devret(side.api, company, "2026-12-31");
  s.gun("2027-01-10"); await p.iade(C, { ...f, ...(devirli ? { arsiv: `arsiv:2026:${f.id}` } : {}) }, "2027-01-10", 1);
  const kart = await p.ok("kart", p.api.get(p.w(`plans/${plan}`)));
  console.log(devirli ? "devirli " : "devirsiz", (kart.items || kart.plan?.items || []).map(x => `${x.dueDate} ${x.remaining ?? x.open ?? JSON.stringify(x).slice(0, 120)}`).join(" · "));
  for (const gun of ["2027-02-15", "2027-03-15", "2027-04-15", "2027-05-15"]) { s.gun(gun); const o = await p.oku(C); console.log("   ", gun, "bakiye", o.bakiye, "gecikmiş", o.gecikmis); }
  await side.server.close();
}
