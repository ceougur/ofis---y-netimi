// Teklif / sipariş sorusu: kapora (avans) sonradan kesilen taksitli faturada ve eski borçlu müşteride bugün ne yapıyor? node kapora.mjs <ağaç>
process.env.HUKUK_LICENSE_URL = "http://127.0.0.1:9";
const R = process.argv[2] + "/test/fixtures/"; const X = await import(R + "ikiz-255-ortak.mjs"); const { tahsilat, taksitliFatura, parcaliFatura, borcYaz, borcKarti, elle, g } = X;
const oku = async (ad, p, o) => { const t = (await p.ok("c", p.api.get(p.w(`accounts/${o.C}`)))).totals; const f = (await p.acikFaturalar(o.C)).satirlar.map(r => r.no.slice(-3) + " kalan " + r.kalan / 100).join(", ");
  console.log(ad.padEnd(44), "borç", t.balance, "| gecikmiş", t.overdueDebt, "| açık fatura:", f || "yok");
  for (const k of o.k) { const d = await p.ok("k", p.api.get(p.w(`plans/${k}`))); const pl = d.plan || d; console.log("   kart: toplam", pl.totals.total, "tahsil", pl.totals.paid, "kalan", pl.totals.remaining, "| taksitler:", pl.items.map(i => `${i.dueDate.slice(5)} ${i.amount} kalan ${i.remaining}`).join(" · ")); } };
const son = elle("20.12", async (p, o) => { await oku(o.ad || "", p, o); });
const say = ad => elle("20.12", async (p, o) => { await oku(ad, p, o); });
await X.kos({ devirli: false, raporlu: false, mutabakat: false, okumalar: [], kilit: false, hucreler: {
  A: { adim: [tahsilat("01.12", 5000), taksitliFatura("10.12", 30000, 5, "10.01"), say("A kapora 5.000, sonra 30.000 / 5 taksit")] },
  B: { adim: [borcYaz("01.11", 3000, "15.11"), tahsilat("01.12", 5000), parcaliFatura("10.12", 20000, "10.01"), say("B eski borç 3.000, kapora 5.000, fatura 20.000")] },
  C: { adim: [borcYaz("01.11", 3000, "15.11"), tahsilat("01.12", 5000), taksitliFatura("10.12", 20000, 4, "10.01"), say("C aynısı, fatura 4 taksit")] },
} });
process.exit(0);
