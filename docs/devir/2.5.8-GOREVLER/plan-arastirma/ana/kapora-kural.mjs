// S-258-55 / 56 = A: "Önce Avansı Düş" işaretli kart bugünkü programla benzetilir (kart toplamı = fatura, taksitlere bölünen = fatura − düşen avans).
// node kapora-kural.mjs <ağaç> [örnek no]
process.env.HUKUK_LICENSE_URL = "http://127.0.0.1:9";
const R = process.argv[2] + "/test/fixtures/"; const X = await import(R + "ikiz-255-ortak.mjs"); const { tahsilat, kart, elle, g, borcYaz } = X;
const oku = async (ad, p, o) => {
  const c = await p.ok("c", p.api.get(p.w(`accounts/${o.C}`))); const t = c.totals;
  console.log("  " + ad.padEnd(44), "| borç", t.balance, "| gecikmiş", t.overdueDebt);
  for (const k of o.k) { const d = await p.ok("k", p.api.get(p.w(`plans/${k}`))); const pl = d.plan || d;
    console.log("      kart", pl.totals.total, "bölünen", pl.totals.planned, "kalan", pl.totals.remaining, "|", pl.items.map(i => `${i.dueDate.slice(8)}.${i.dueDate.slice(5, 7)} ${i.amount}→${i.remaining}`).join(" · ")); }
};
const say = (gun, ad) => elle(gun, (p, o) => oku(ad, p, o));
// Fatura (toplam, adet) kesilir; taksitler "her" tutarına indirilir: aradaki tutar bölünmemiş (düşen avans) kalır.
const isle = async (p, planId, her) => { const d = await p.ok("k", p.api.get(p.w(`plans/${planId}`))); const pl = d.plan || d;
  for (const [i, item] of pl.items.entries()) { const r = await p.api.put(p.w(`plans/${planId}/items/${item.id}`), { amount: String(Array.isArray(her) ? her[i] : her) }); if (r.status !== 200) console.log("   !! taksit", r.status, String(r.data?.error || "").slice(0, 200)); } };
const govde = (o, tarih, toplam, adet, ilk) => ({ kind: "sale", accountId: o.C, issueDate: tarih, lines: [{ name: "Mutfak", qty: 1, unit: "Adet", unitPrice: toplam, vatRate: 0 }], payment: { cash: [], rest: "installments", installments: { count: adet, firstDue: ilk, everyMonths: 1 } } });
const isaretli = (gun, tarih, toplam, adet, ilk, her) => elle(gun, async (p, o) => { const f = await p.fatura(o.C, g(tarih), toplam / 10, { cash: [], rest: "installments", installments: { count: adet, firstDue: g(ilk), everyMonths: 1 } }, { fiyat: 10 });
  o.f.push(f); const planId = (await p.ok("fatura", p.api.get(p.w(`invoices/${f.id}`)))).planId; o.k.push(planId); if (her) await isle(p, planId, her); });
const duzenle = (gun, sira, tarih, toplam, plan, her) => elle(gun, async (p, o) => { const id = o.f[sira].id;
  const payment = plan ? { cash: [], cheques: [], endorse: [], rest: "installments", installments: { count: plan[0], firstDue: g(plan[1]), everyMonths: 1 } } : { cash: [], cheques: [], endorse: [], rest: "open", dueDate: g(tarih) };
  const r = await p.api.post(p.w(`invoices/${id}/edit`), { kind: "sale", accountId: o.C, issueDate: g(tarih), lines: [{ name: "Hizmet", qty: toplam / 10, unitPrice: 10, discountRate: 0, vatRate: 0 }], payment, force: true, cashForce: true });
  if (r.status !== 200) { console.log("   !! düzenle", r.status, JSON.stringify(r.data).slice(0, 400)); return; }
  const planId = (await p.ok("fatura", p.api.get(p.w(`invoices/${id}`)))).planId; if (!planId) { o.k.pop(); return; }
  o.k[o.k.length - 1] = planId; if (her) { await p.ok("dağıt", p.api.post(p.w(`plans/${planId}/distribute`), { count: plan[0], firstDue: g(plan[1]), everyMonths: 1 })); await isle(p, planId, her); } });
const kaporaSil = gun => elle(gun, async (p, o) => { const c = await p.ok("c", p.api.get(p.w(`accounts/${o.C}`))); const e = c.entries.find(x => x.kind === "in"); const r = await p.api.del(p.w(`accounts/${o.C}/entries/${e.id}`)); console.log("   >> kapora silindi", r.status); });
const H = {
  "1 S-258-55: 5.000 kapora, 30.000/5; ilk ay ödendi; 36.000": { adim: [tahsilat("01.10", 5000), isaretli("05.10", "05.10", 30000, 5, "10.11", 5000), say("06.10", "fatura kesildi"), tahsilat("10.11", 5000), say("12.11", "ilk ay ödendi"), duzenle("15.11", 0, "05.10", 36000, [5, "10.11"], 6200), say("16.11", "36.000'e çıktı, 5 × 6.200")] },
  "2 kapora sonradan silinir": { adim: [tahsilat("01.10", 5000), isaretli("05.10", "05.10", 30000, 5, "10.11", 5000), kaporaSil("20.10"), say("21.10", "kapora yok")] },
  "3 fatura geç yazıldı (05.10 tarihli, 15.11'de)": { adim: [tahsilat("01.10", 5000), tahsilat("10.11", 5000), isaretli("15.11", "05.10", 30000, 5, "10.11", 5000), say("16.11", "yalnız 05.10'a kadarki 5.000 kapora")] },
  "3b aynı, bütün para kapora sayılsaydı": { adim: [tahsilat("01.10", 5000), tahsilat("10.11", 5000), isaretli("15.11", "05.10", 30000, 5, "10.11", 4000), say("16.11", "10.000 kapora")] },
  "4 kapora faturayla AYNI gün, eski kart 5 × 1.000 sürüyor (10.11'den)": { adim: [kart("01.09", 5, 1000, "10.11"), tahsilat("05.10", 5000), isaretli("05.10", "05.10", 30000, 5, "10.11", 5000), say("06.10", "5.000 düşüldü"), say("12.11", "ilk vadeler geçti")] },
  "4b aynı gün, avans düşülmezse": { adim: [kart("01.09", 5, 1000, "10.11"), tahsilat("05.10", 5000), isaretli("05.10", "05.10", 30000, 5, "10.11", 0), say("06.10", "5 × 6.000")] },
  "5 kapora ÖNCE, eski kart 3 × 1.000 (günü gelmemiş)": { adim: [kart("01.09", 3, 1000, "10.11"), tahsilat("01.10", 5000), isaretli("05.10", "05.10", 30000, 5, "10.11", 5600), say("06.10", "2.000 düşüldü, 5 × 5.600")] },
  "6 fatura 4.000'e indi (kapora 5.000)": { adim: [tahsilat("01.10", 5000), isaretli("05.10", "05.10", 30000, 5, "10.11", 5000), say("06.10", "30.000"), duzenle("08.10", 0, "05.10", 4000, null, 0), say("09.10", "4.000 (taksitsiz)")] },
  "7 ilk kayıt işaretsiz (5 × 6.000), 1.000 daha ödendi, sonra işaretlendi": { adim: [tahsilat("01.10", 5000), isaretli("05.10", "05.10", 30000, 5, "10.11", 0), say("06.10", "işaretsiz"), tahsilat("10.11", 1000), say("12.11", "ilk ay tamamlandı"), duzenle("15.11", 0, "05.10", 30000, [5, "10.11"], 5000), say("16.11", "işaretlendi: yalnız 5.000 kapora")] },
  "8 küçüldü: 20.000, 5 × 3.000 (ilk ay 5.000 ödenmişti)": { adim: [tahsilat("01.10", 5000), isaretli("05.10", "05.10", 30000, 5, "10.11", 5000), tahsilat("10.11", 5000), duzenle("15.11", 0, "05.10", 20000, [5, "10.11"], 3000), say("16.11", "20.000")] },
  "9 faturadan önceki tarihle 3.000 borç girdi, sonra fatura 31.000 oldu": { adim: [tahsilat("01.10", 5000), isaretli("05.10", "05.10", 30000, 5, "10.11", 5000), elle("21.10", async (p, o) => { await p.kayit(o.C, "debt", 3000, g("15.09"), { dueDate: g("15.09") }); }), say("22.10", "3.000 eski borç eklendi, faturaya dokunulmadı"), duzenle("25.10", 0, "05.10", 31000, [5, "10.11"], 5800), say("26.10", "31.000: 2.000 kapora düştü")] },
};
let sec = process.argv[3]; const sonuc = Object.fromEntries(Object.entries(H).filter(([k]) => !sec || k.startsWith(sec)));
for (const [ad, h] of Object.entries(sonuc)) { console.log("\n" + ad); try { await X.kos({ devirli: false, raporlu: false, mutabakat: true, okumalar: [], kilit: false, hucreler: { [ad.replace(/[^a-z0-9]/gi, "").slice(0, 12) || "x"]: h } }); } catch (e) { console.log("   !! ", String(e?.message || e).slice(0, 500)); } }
process.exit(0);
