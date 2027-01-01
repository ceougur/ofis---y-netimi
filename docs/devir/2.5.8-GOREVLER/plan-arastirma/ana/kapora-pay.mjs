// "Bu faturaya düşen avans" tanımının denemesi: fatura taksitsiz (vadesi kendi günü) kesilseydi fatura tarihine kadarki paradan ona ne düşerdi? + iade ve küçülen fatura. node kapora-pay.mjs <ağaç> <örnek no>
process.env.HUKUK_LICENSE_URL = "http://127.0.0.1:9";
const R = process.argv[2] + "/test/fixtures/"; const X = await import(R + "ikiz-255-ortak.mjs"); const { tahsilat, kart, elle, g, fatura, iade } = X;
const kartlar = async (p, o) => { for (const k of o.k) { const d = await p.ok("k", p.api.get(p.w(`plans/${k}`))); const pl = d.plan || d; console.log("      kart", pl.totals.total, "bölünen", pl.totals.planned, "kalan", pl.totals.remaining, "|", pl.items.map(i => `${i.dueDate.slice(8)}.${i.dueDate.slice(5, 7)} ${i.amount}→${i.remaining}`).join(" · ")); } };
const say = (gun, ad) => elle(gun, async (p, o) => { const t = (await p.ok("c", p.api.get(p.w(`accounts/${o.C}`)))).totals; console.log("  " + ad.padEnd(40), "| borç", t.balance, "| gecikmiş", t.overdueDebt);
  for (const f of o.f) { const d = await p.ok("f", p.api.get(p.w(`invoices/${f.id}`))); console.log("      fatura", d.issueDate, d.totals?.payable ?? d.payable ?? "", "açık", d.open ?? d.settlement?.open ?? "?"); } await kartlar(p, o); });
const isaretli = (gun, tarih, toplam, adet, ilk, her) => elle(gun, async (p, o) => { const f = await p.fatura(o.C, g(tarih), toplam / 10, { cash: [], rest: "installments", installments: { count: adet, firstDue: g(ilk), everyMonths: 1 } }, { fiyat: 10 });
  o.f.push(f); const planId = (await p.ok("fatura", p.api.get(p.w(`invoices/${f.id}`)))).planId; o.k.push(planId); const d = await p.ok("k", p.api.get(p.w(`plans/${planId}`))); const pl = d.plan || d;
  if (her) for (const item of pl.items) await p.ok("taksit", p.api.put(p.w(`plans/${planId}/items/${item.id}`), { amount: String(her) })); });
const duzenle = (gun, sira, tarih, toplam, plan) => elle(gun, async (p, o) => { const id = o.f[sira].id; const r = await p.api.post(p.w(`invoices/${id}/edit`), { kind: "sale", accountId: o.C, issueDate: g(tarih), lines: [{ name: "Hizmet", qty: toplam / 10, unitPrice: 10, discountRate: 0, vatRate: 0 }], payment: { cash: [], cheques: [], endorse: [], rest: "installments", installments: { count: plan[0], firstDue: g(plan[1]), everyMonths: 1 } }, force: true, cashForce: true });
  if (r.status !== 200) return console.log("   !! düzenle", r.status, JSON.stringify(r.data).slice(0, 300)); o.k[o.k.length - 1] = (await p.ok("fatura", p.api.get(p.w(`invoices/${id}`)))).planId; });
const H = {
  "1 aynı gün kapora, eski kart sürüyor, fatura TAKSİTSİZ": [kart("01.09", 5, 1000, "10.11"), tahsilat("05.10", 5000), fatura("05.10", 30000), say("06.10", "")],
  "2 kapora önce, eski kart 3 × 1.000, fatura TAKSİTSİZ": [kart("01.09", 3, 1000, "10.11"), tahsilat("01.10", 5000), fatura("05.10", 30000), say("06.10", "")],
  "3 aynı gün kapora, eski faturanın vadesi 30.11": [fatura("01.09", 3000, "30.11"), tahsilat("05.10", 5000), fatura("05.10", 30000), say("06.10", "")],
  "4 kutulu kart (5 × 5.000 + 5.000 kapora), 6.000 iade": [tahsilat("01.10", 5000), isaretli("05.10", "05.10", 30000, 5, "10.11", 5000), say("06.10", "önce"), iade("20.10", 0, 6000), say("21.10", "6.000 iade")],
  "5 kutusuz kart (6 × 5.000), 6.000 iade": [tahsilat("01.10", 5000), isaretli("05.10", "05.10", 30000, 6, "10.11", 0), say("06.10", "önce"), iade("20.10", 0, 6000), say("21.10", "6.000 iade")],
  "6 kutulu kart 20.000'e indi (taksitlere dokunulmadan okunur)": [tahsilat("01.10", 5000), isaretli("05.10", "05.10", 30000, 5, "10.11", 5000), duzenle("15.10", 0, "05.10", 20000, [5, "10.11"]), say("16.10", "bugünkü program ne yapıyor")],
  "7 kutulu kart 36.000'e çıktı (taksitlere dokunulmadan okunur)": [tahsilat("01.10", 5000), isaretli("05.10", "05.10", 30000, 5, "10.11", 5000), duzenle("15.10", 0, "05.10", 36000, [5, "10.11"]), say("16.10", "bugünkü program ne yapıyor")],
};
for (const [ad, adim] of Object.entries(H).filter(([k]) => k.startsWith(process.argv[3]))) { console.log("\n" + ad); try { await X.kos({ devirli: false, raporlu: false, mutabakat: true, okumalar: [], kilit: false, hucreler: { x: { adim } } }); } catch (e) { console.log("   !! ", String(e?.message || e).slice(0, 500)); } }
process.exit(0);
