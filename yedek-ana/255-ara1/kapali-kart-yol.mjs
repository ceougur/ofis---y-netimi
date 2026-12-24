// Yol çalışıyor mu: ocakta yeniden anlaşma → Devri Yenile ile 2026 açılır → Yeniden Aç + Otomatik Dağıt (5 × 140, ilk vade 01.02.2027) → Bitir → yeni yılda kart 5 × 140, Gecikmiş 0?
const [,, K] = process.argv;
const I = await import(`${K}/test/fixtures/ikiz-255-ortak.mjs`); const Y = await import(`${K}/test/fixtures/d4c2-yenile-ortak.mjs`);
const H = {
  YENI: { adim: [I.kart("01.12", 3, 300, "01.02"), I.karttan("05.12", 0, 200), I.kartiKapat("09.12", 0)] },
  MEVCUT: { adim: [I.fatura("30.11", 900), I.borcKarti("01.12", "01.12", 900, 3, "01.02"), I.karttan("05.12", 0, 200), I.kartiKapat("09.12", 0)] },
};
await I.kos({ devirli: true, hucreler: H, raporlu: false, sonra: async ({ p, O, side, s }) => {
  s.gun("2027-01-08"); const api = side.api; const company = (await api.get("/api/companies")).data.companies?.find(c => c.name === "İkiz")?.id ?? p.company;
  const dok = async et => { for (const [no, st] of Object.entries(O)) { const c = await p.ok("cari", api.get(p.w(`accounts/${st.C}`))); const L = []; for (const k of c.plans) { const q = await p.ok("kart", api.get(p.w(`plans/${k.id}`))); L.push(`${k.name} ${k.status} ${q.totals.total}: tahsil ${q.totals.paid} kalan ${q.totals.remaining} [${q.items.map(i => `${i.dueDate.slice(5)} ${i.remaining}`).join(", ")}]`); } console.log(`${et} ${no}: bakiye ${c.totals.balance} · gecikmiş ${c.totals.overdueDebt} · ${L.join(" ; ")}`); } };
  await dok("ÖNCE");
  const job = await Y.yenileBaslat(api, company);
  const w = yol => Y.oturum(`/api/workspace/${yol}`, company, job);
  for (const [no, st] of Object.entries(O)) {
    const id = st.k[0];
    const ac = await api.put(w(`plans/${id}`), { status: "active" }); console.log(no, "Yeniden Aç", ac.status, ac.error || ac.data?.error || "");
    const d = await api.post(w(`plans/${id}/distribute`), { count: 5, firstDue: "2027-02-01", everyMonths: 1 }); console.log(no, "Otomatik Dağıt", d.status, d.error || d.data?.error || "");
  }
  const son = await Y.bitir(api, job); console.log("Devri Yenile", son.state, JSON.stringify(son.nedenler || son.error || "").slice(0, 600));
  await dok("SONRA");
} });
process.exit(0);
