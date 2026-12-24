// H34 / H35 İLK devirde: devirli ↔ ikiz kart göstergeleri. node bolunmemis.mjs <ağaç> <devirli 0|1>
const [,, K, dev] = process.argv; const I = await import(`${K}/test/fixtures/ikiz-255-ortak.mjs`); const { g, elle } = I;
const taksitSil = (gun, no) => elle(gun, async (p, o) => { const { items } = await p.ok("kart", p.api.get(p.w(`plans/${o.k[0]}`))); await p.ok("taksit sil", p.api.del(p.w(`plans/${o.k[0]}/items/${items[no - 1].id}`))); });
const kilit = (gun, k) => elle(gun, (p) => p.kilit(k));
const taksitli = (gun, tutar, n, ilk) => elle(gun, async (p, o) => { const f = await p.fatura(o.C, g(gun), tutar / 10, { rest: "installments", installments: { count: n, firstDue: g(ilk), everyMonths: 1 } }, { fiyat: 10 }); o.f.push(f); const c = await p.ok("cari", p.api.get(p.w(`accounts/${o.C}`))); o.k.push(c.plans[0].id); });
const H = {
  H35a: { adim: [I.fatura("01.12", 900), I.borcKarti("02.12", "02.12", 900, 3, "01.02"), taksitSil("03.12", 3), I.karttan("05.12", 0, 350)] },
  H35b: { adim: [I.fatura("01.12", 900), I.borcKarti("02.12", "02.12", 900, 3, "01.02"), taksitSil("03.12", 3)] },
  H35c: { adim: [I.fatura("01.12", 900), I.borcKarti("02.12", "02.12", 900, 3, "01.02"), taksitSil("03.12", 3), I.tahsilat("05.12", 350)] },
  H35d: { adim: [I.fatura("01.12", 900), I.borcKarti("02.12", "02.12", 900, 3, "01.02"), taksitSil("03.12", 3), I.karttan("05.12", 0, 600)] },
  H35e: { adim: [I.kart("02.12", 3, 300, "01.02"), taksitSil("03.12", 3), I.karttan("05.12", 0, 350)] },
  H35f: { adim: [I.fatura("01.12", 900), I.borcKarti("02.12", "02.12", 900, 3, "01.02"), taksitSil("03.12", 3), I.karttan("05.12", 0, 350), I.tahsilat("07.01", 100)] },
  H34a: { adim: [taksitli("10.11", 600, 3, "10.02"), kilit("01.12", "2026-11-30"), I.iade("05.12", 0, 100)] },
};
if (process.env.YALNIZ) for (const k of Object.keys(H)) if (!process.env.YALNIZ.split(",").includes(k)) delete H[k];
const R = {}; await I.kos({ devirli: dev === "1", kilit: false, hucreler: H, raporlu: false, mutabakat: true, sonra: async ({ p, O }) => {
  for (const [no, o] of Object.entries(O)) { const c = await p.ok("cari", p.api.get(p.w(`accounts/${o.C}`))); const L = []; for (const id of o.k) { const q = await p.ok("kart", p.api.get(p.w(`plans/${id}`))); const t = q.totals; L.push(`${t.total}: tahsil ${t.paid} iade ${t.returned} kalan ${t.remaining} [${q.items.map(i => `${i.paid}/${i.remaining}/${i.ownRemaining}`).join(", ")}] bölünmemiş ${t.unplanned ?? "-"}/${t.unplannedRemaining ?? "-"} planlı ${t.planned} fazla ${t.extra} kendi ${t.ownPaid}/${t.ownRemaining} kuyruk ${t.queueRemaining}`); } R[no] = `bakiye ${c.totals.balance} gecikmiş ${c.totals.overdueDebt} · ${L.join(" ; ")}`; }
} });
for (const [k, v] of Object.entries(R)) console.log(`${k} ${dev === "1" ? "DEVİRLİ" : "ikiz   "} ${v}`); process.exit(0);
