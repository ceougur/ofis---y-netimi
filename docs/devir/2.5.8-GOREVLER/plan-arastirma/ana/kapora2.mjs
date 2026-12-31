// S-258-44 A denemesi: kapora 5.000; 30.000'lik taksitli faturanın yalnız 25.000'i taksitlere bölünürse (5.000 bölünmemiş) sayılar ne olur? node kapora2.mjs <ağaç>
process.env.HUKUK_LICENSE_URL = "http://127.0.0.1:9";
const R = process.argv[2] + "/test/fixtures/"; const X = await import(R + "ikiz-255-ortak.mjs"); const { tahsilat, taksitliFatura, borcYaz, elle } = X;
const oku = async (ad, p, o) => { const t = (await p.ok("c", p.api.get(p.w(`accounts/${o.C}`)))).totals;
  console.log(ad.padEnd(46), "borç", t.balance, "| gecikmiş", t.overdueDebt);
  for (const k of o.k) { const d = await p.ok("k", p.api.get(p.w(`plans/${k}`))); const pl = d.plan || d; console.log("   kart: toplam", pl.totals.total, "bölünen", pl.totals.planned, "tahsil", pl.totals.paid, "kalan", pl.totals.remaining, "| taksitler:", pl.items.map(i => `${i.dueDate.slice(5)} ${i.amount} kalan ${i.remaining}`).join(" · ")); } };
const say = (gun, ad) => elle(gun, async (p, o) => { await oku(ad, p, o); });
const sonTaksitSil = gun => elle(gun, async (p, o) => { const d = await p.ok("k", p.api.get(p.w(`plans/${o.k[0]}`))); const pl = d.plan || d; const i = pl.items.at(-1); await p.ok("sil", p.api.del(p.w(`plans/${o.k[0]}/items/${i.id}`))); });
const karttan = (gun, t) => elle(gun, async (p, o) => { await p.karttan(o.C, t, "2026-12-22", o.k[0]); });
await X.kos({ devirli: false, raporlu: false, mutabakat: true, okumalar: [], kilit: false, hucreler: {
  A: { adim: [tahsilat("01.12", 5000), taksitliFatura("10.12", 30000, 6, "10.01"), sonTaksitSil("10.12"), say("20.12", "A kapora 5.000 · 5 × 5.000"), karttan("22.12", 5000), say("23.12", "A + 5.000 daha (ilk taksit)")] },
  B: { adim: [borcYaz("01.11", 3000, "15.11"), tahsilat("01.12", 5000), taksitliFatura("10.12", 30000, 6, "10.01"), sonTaksitSil("10.12"), say("20.12", "B eski borç 3.000 de var · 5 × 5.000")] },
} });
process.exit(0);
