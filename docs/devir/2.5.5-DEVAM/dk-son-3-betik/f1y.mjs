// F1 devirli: devredilmiş yılda yalnız iptal edilmiş (ters kaydı yazılmış) faturası olan carinin türü yeni yılda değişince arşivin defteri ve Devri Yenile
const T = "/home/user/ofis---y-netimi/.claude/worktrees/agent-a34a2d33cee999732/test/";
const { elle, fatura, kos } = await import(T + "fixtures/ikiz-255-ortak.mjs"); const { bitir, yenileBaslat } = await import(T + "fixtures/d4c2-yenile-ortak.mjs"); const { at } = await import(T + "fixtures/devir-d4b2-ortak.mjs");
await kos({ devirli: true, raporlu: false, okumalar: ["2027-01-20"], hucreler: { X: { adim: [fatura("01.11", 1000), elle("05.12", (p, o) => p.iptal(o.f[0].id))] }, Y: { adim: [fatura("01.11", 700)] } }, sonra: async ({ p, O, side, company }) => {
  const arsiv = async () => { const r = await side.api.get(`${at("/api/workspace/ledger", company)}&hofArchive=2026&from=2026-01-01&to=2026-12-31`); return r.status === 200 ? JSON.stringify(r.data.trial.accounts.filter(a => /^(120|320|600)/.test(a.code)).map(a => [a.code, a.debit, a.credit, a.balance])) : `${r.status} ${JSON.stringify(r.data).slice(0, 150)}`; };
  const mut = async () => { const m = (await p.api.get(p.w("ledger/integrity"))).data; return m.ok ? "yeşil" : "KIRMIZI " + JSON.stringify(m.checks.filter(c => c.ok === false).map(c => c.code)); };
  console.log("arşiv önce", await arsiv(), "Mutabakat", await mut());
  for (const k of ["X", "Y"]) { const r = await p.api.put(p.w(`accounts/${O[k].C}`), { name: O[k].ad, type: "supplier" }); console.log(k, "tür → Tedarikçi", r.status, r.data?.code || ""); }
  console.log("arşiv sonra", await arsiv(), "Mutabakat", await mut());
  const job = await yenileBaslat(side.api, company); const son = await bitir(side.api, job); console.log("Yenile", son.state, JSON.stringify(son.nedenler || "").slice(0, 700));
  console.log("arşiv Yenile'den sonra", await arsiv(), "Mutabakat", await mut(), "tür", (await p.api.get(p.w(`accounts/${O.X.C}`))).data.type);
} }); process.exit(0);
