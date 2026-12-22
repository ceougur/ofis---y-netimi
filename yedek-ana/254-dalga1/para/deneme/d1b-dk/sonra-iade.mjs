// K'de kapanmış faturaya devirden SONRA yazılan iade: Açık Faturalar devirli = devirsiz mi? KOK=<ağaç> [FIX=<fixtures>] node sonra-iade.mjs
const K = process.env.KOK; const T = p => import(`${K}/test/${p}`);
const { boot } = await T("banka-210-ortak.mjs"); const { takas } = await T("fixtures/devir-d4b2-ortak.mjs"); const { liveOf } = await T("fixtures/devir-d4c1-ortak.mjs"); const { read } = await T("fixtures/d4c2-yenile-ortak.mjs");
const { acik, islemler, saat, taksit } = await import(`${process.env.FIX || `${K}/test/fixtures`}/para-254-ortak.mjs`);
const H = { P1: { ode: acik, tahsil: 900 }, P2: { ode: taksit(3), tahsil: 900 }, P3: { ode: acik, tahsil: 700 }, P4: { ode: acik, tahsil: 900, D: 1000 }, P5: { ode: acik, tahsil: 0 }, P6: { ode: { cash: [{ amount: 900, method: "cash" }], rest: "open" }, tahsil: 0 } };
const out = {};
await Promise.all([false, true].map(async devret => {
  const s = saat("2026-01-02"), side = await boot({ now: s.now }), O = {};
  try {
    const company = (await side.api.post("/api/companies", { name: "Sonra" })).data.company.id, p = islemler(side.api, company);
    s.gun("2026-12-01"); for (const h in H) { const o = O[h] = { C: await p.cari(`Cari ${h}`) }; o.f = await p.fatura(o.C, "2026-12-01", 3, H[h].ode); }
    s.gun("2026-12-10"); for (const h in H) if (H[h].tahsil) await p.kayit(O[h].C, "in", H[h].tahsil, "2026-12-10");
    s.gun("2026-12-11"); for (const h in H) if (H[h].D) await p.kayit(O[h].C, "debt", H[h].D, "2026-12-11");
    s.gun("2027-01-05"); if (devret) { const { job } = await takas(side.api, { company }); if (job.state !== "done") console.log("devir", JSON.stringify(job).slice(0, 400)); }
    s.gun("2027-01-06"); for (const h in H) { const o = O[h]; if (devret) o.f.arsiv = `arsiv:2026:${o.f.id}`; await p.iade(o.C, o.f, "2027-01-06", 1); }
    s.gun("2027-02-05");
    for (const h in H) { const o = O[h], r = await p.oku(o.C), af = await p.ok("af", side.api.get(p.w(`report-center/acik-faturalar?account=${o.C}`)));
      const bag = devret ? ` bağ ${JSON.stringify(read(liveOf(side, company), "SELECT original_id AS b FROM invoices WHERE account_id = ? AND kind LIKE '%return'", o.C).map(x => x.b.replace(/invoice-[0-9a-f-]+/, "f")))}` : "";
      (out[h] ??= {})[devret] = `bak ${r.bakiye / 100} gec ${r.gecikmis} kart ${r.kart} açık ${JSON.stringify(af.rows.map(x => [x[2], x[5], x[6]]))}${bag}`; }
  } finally { await side.server.close(); }
}));
for (const h in H) console.log(`${h} ${out[h][false] === out[h][true].replace(/ bağ .*/, "") ? "AYNI" : "FARKLI"}\n  devirsiz ${out[h][false]}\n  devirli  ${out[h][true]}`);
