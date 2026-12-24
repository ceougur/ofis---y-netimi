// Geçen yıl (aralıkta) Borçta Kalsın ile kapatılmış kart + ocakta aynı müşteriyle yeniden taksit anlaşması. node kapali-kart.mjs <ağaç> <devirli 0|1> [kilit 0|1]
const [,, K, dev, kil = "1"] = process.argv;
const I = await import(`${K}/test/fixtures/ikiz-255-ortak.mjs`);
const { g, elle, kos } = I;
const kap = I.kartiKapat("09.12", 0);
const dene = o => elle("08.01", async (p, st) => {
  const C = st.C, y = st.y = {}; const m = q => q.status === 200 ? "KABUL" : `RET ${q.status} ${q.code || q.data?.code || ""} · ${q.error || q.data?.error || ""}`;
  const once = await p.ok("cari", p.api.get(p.w(`accounts/${C}`)));
  y.once = `bakiye ${once.totals.balance} · gecikmiş ${once.totals.overdueDebt} · kartlar ${once.plans.map(k => `${k.name} ${k.status} kalan ${k.totals.remaining}`).join(" ; ")}`;
  const id = st.k[0];
  y.yeniKart = m(await p.api.post(p.w("plans"), { name: "Yeniden Anlaşma", registeredOn: g("08.01"), total: "700", accountId: C, mode: "auto", count: "5", firstDue: "2027-02-01", coversBalance: true }));
  const ara = await p.ok("cari", p.api.get(p.w(`accounts/${C}`)));
  y.sonra = `bakiye ${ara.totals.balance} · gecikmiş ${ara.totals.overdueDebt} · kartlar ${ara.plans.map(k => `${k.name} ${k.status} kalan ${k.totals.remaining}`).join(" ; ")}`;
  const dok = async etiket => { const c = await p.ok("cari", p.api.get(p.w(`accounts/${C}`))); const L = []; for (const k of c.plans) { const q = await p.ok("kart", p.api.get(p.w(`plans/${k.id}`))); L.push(`${k.name} ${k.status} ${q.totals.total}: tahsil ${q.totals.paid} kalan ${q.totals.remaining} [${q.items.map(i => i.remaining).join(",")}]`); } y[etiket] = `bakiye ${c.totals.balance} · gecikmiş ${c.totals.overdueDebt} · ${L.join(" ; ")}`; };
  if (y.yeniKart === "KABUL") { await dok("satırlar"); const yeni = (await p.ok("cari", p.api.get(p.w(`accounts/${C}`)))).plans.find(k => k.name === "Yeniden Anlaşma"); y.tahsilat = m(await p.api.post(p.w(`plans/${yeni.id}/entries`), { kind: "in", amount: "140", method: "cash", date: g("08.01"), similarOk: true, cashForce: true })); await dok("140 tahsilattan sonra"); }
  y.yenidenAc = m(await p.api.put(p.w(`plans/${id}`), { status: "active" }));
  if (y.yenidenAc === "KABUL") y.dagit = m(await p.api.post(p.w(`plans/${id}/distribute`), { count: 5, firstDue: "2027-02-01", everyMonths: 1 }));
});
const H = {
  YENI: { adim: [I.kart("01.12", 3, 300, "01.02"), I.karttan("05.12", 0, 200), kap, dene()] },
  MEVCUT: { adim: [I.fatura("30.11", 900), I.borcKarti("01.12", "01.12", 900, 3, "01.02"), I.karttan("05.12", 0, 200), kap, dene()] },
  // Kapatılmış kartın yanında karta girmemiş 300'lük yeni borç: istenen 700 > serbest 300
  YANINDA: { adim: [I.kart("01.12", 3, 300, "01.02"), I.karttan("05.12", 0, 200), kap, I.fatura("06.01", 300), dene()] },
};
let O; await kos({ devirli: dev === "1", kilit: kil === "1", hucreler: H, raporlu: false, mutabakat: true, sonra: async a => { O = a.O; } });
console.log(`== ${K.split("/").pop()} ${dev === "1" ? "DEVİRLİ" : kil === "1" ? "devirsiz (31.12 kilitli)" : "devirsiz (kilitsiz)"}`);
for (const [no, st] of Object.entries(O)) { console.log(no); for (const [k, v] of Object.entries(st.y || {})) console.log(`   ${k}: ${v}`); }
process.exit(0);
