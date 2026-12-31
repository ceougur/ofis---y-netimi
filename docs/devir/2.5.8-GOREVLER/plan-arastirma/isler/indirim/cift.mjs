// A şıkkının sunucu etkisi, bugünkü API ile benzetilir: Toplam Tutar 12.000→10.800 + açık taksitler 1.760 + Alacak Yaz (İndirim) 1.200
const [agac, suz = ""] = process.argv.slice(2);
const { boot } = await import(`${agac}/test/banka-210-ortak.mjs`); const { islemler, saat } = await import(`${agac}/test/fixtures/para-254-ortak.mjs`); const { createLogger } = await import(`${agac}/server/lib/logger.mjs`);
const s = saat("2026-11-05"); const side = await boot({ log: createLogger("silent"), now: s.now, env: { HUKUK_LICENSE_URL: "http://127.0.0.1:9" } });
const company = (await side.api.post("/api/companies", { name: "Deneme" })).data.company.id; const p = islemler(side.api, company), api = side.api, w = p.w, N = x => Number(x) || 0;
let n = 0; const gun = () => s.now().toISOString().slice(0, 10);
const kart = o => p.ok("kart", api.get(w(`plans/${o.id}`))); const cari = o => p.ok("c", api.get(w(`accounts/${o.a}`)));
const R = async (ad, pr) => { const r = await pr; if (r.status >= 300) console.log(`   RED ${ad} ${r.status} ${JSON.stringify(r.data).slice(0, 300)}`); return r; };
const oku = async (o, not) => { const k = await kart(o), c = await cari(o), T = k.totals; const g = (await p.ok("wa", api.post(w("whatsapp/targets"), { ids: [o.a] }))).recipients[0];
  const disi = Math.round((N(c.totals.balance) - N(T.remaining)) * 100) / 100; const son = c.ledger.filter(l => N(l.remaining) > 0 && !String(l.kind).includes("plan")).map(l => `${l.date} ${l.kind} ${l.remaining}`).slice(0, 5);
  console.log(`   ${not}: kart ${T.total} tahsil ${T.paid} AY ${T.nettedNote || 0} KALAN ${T.remaining} | cari ${c.totals.balance} (kart dışı ${disi}) geciken ${c.totals.overdueDebt} hatırlatma ${g.overdue.amount} | taksit kalan ${k.items.map(i => N(i.remaining)).join("·")}${son.length ? ` | açık satır ${son.join(", ")}` : ""}`); };
const toplam = (o, t) => R("toplam", api.put(w(`plans/${o.id}`), { total: String(t) }));
const esit = async (o, ind) => { const acik = (await kart(o)).items.filter(i => N(i.ownRemaining) > 0); const pay = ind / acik.length; for (const i of acik) await R("taksit", api.put(w(`plans/${o.id}/items/${i.id}`), { dueDate: i.dueDate, amount: String(N(i.amount) - pay), note: "" })); };
const alacak = async (o, t) => { const r = await R("alacak", api.post(w(`accounts/${o.a}/entries`), { kind: "credit", amount: String(t), date: gun(), note: "Taksit indirimi", reason: "discount", similarOk: true })); o.ay = r.data.entryId; };
const A = async (o, ind = 1200) => { const t = N((await kart(o)).totals.total); await esit(o, ind); await toplam(o, t - ind); await alacak(o, ind); };
const A2 = async (o, ind = 1200) => { const t = N((await kart(o)).totals.total); await alacak(o, ind); await esit(o, ind); await toplam(o, t - ind); };
const ode = (o, t) => R("tahsilat", api.post(w(`plans/${o.id}/entries`), { kind: "in", amount: String(t), date: gun(), method: "cash" }));
const borc = (o, t, ek = {}) => p.kayit(o.a, "debt", t, gun(), ek);
const mb = async (o, t = 12000, c = 6, ilk = "2026-12-20") => { o.id = await p.kart(o.a, gun(), t, c, ilk, true); };
const H = {
  "1 vadesiz borç, A": [async o => { await borc(o, 12000); await mb(o); }, o => A(o)],
  "2 vadesiz borç, önce Alacak Yaz sonra kart": [async o => { await borc(o, 12000); await mb(o); }, o => A2(o)],
  "3 borcun vadesi son taksitten SONRA": [async o => { await borc(o, 12000, { dueDate: "2027-12-31" }); await mb(o); }, o => A(o)],
  "4 kapsanan borç açık fatura": [async o => { await p.fatura(o.a, gun(), 40, { rest: "open" }); await mb(o); }, o => A(o)],
  "5 fatura, vadesi son taksitten sonra": [async o => { await p.fatura(o.a, gun(), 40, { rest: "open" }, { vade: "2027-12-31" }); await mb(o); }, o => A(o)],
  "6 iki borç 8.000+7.000, kart 12.000": [async o => { await borc(o, 8000); await borc(o, 7000); await mb(o); }, o => A(o)],
  "7 karttan sonra yeni 3.000 borç (vade 2027-06-30)": [async o => { await borc(o, 12000); await mb(o); await borc(o, 3000, { dueDate: "2027-06-30" }); }, o => A(o)],
  "8 karttan sonra yeni 3.000 borç, vadesi geçmiş": [async o => { await borc(o, 12000); await mb(o); await borc(o, 3000, { dueDate: "2026-11-20" }); }, o => A(o)],
  "9 hepsi aynı gün": [async o => { await borc(o, 12000); await mb(o); await ode(o, 2000); await A(o); await oku(o, "aynı gün"); }, null],
  "9b aynı gün, yalnız Alacak Yaz": [async o => { await borc(o, 12000); await mb(o); await ode(o, 2000); await alacak(o, 1200); await oku(o, "aynı gün"); }, null],
  "10 A sonra ekrandan bir de Alacak Yaz (iki kez)": [async o => { await borc(o, 12000); await mb(o); }, async o => { await A(o); await alacak(o, 1200); }],
  "11 A sonra indirim satırı silinir": [async o => { await borc(o, 12000); await mb(o); }, async o => { await A(o); await oku(o, "A"); await R("sil", api.del(w(`accounts/${o.a}/entries/${o.ay}`))); }],
  "12 kalanın tamamı 10.000": [async o => { await borc(o, 12000); await mb(o); }, async o => { const k = await kart(o); for (const i of k.items.filter(i => N(i.ownRemaining) > 0)) await R("sil", api.del(w(`plans/${o.id}/items/${i.id}`))); await toplam(o, 2000); await alacak(o, 10000); }],
  "13 yalnız Alacak Yaz 10.000": [async o => { await borc(o, 12000); await mb(o); }, o => alacak(o, 10000)],
  "14 Toplam ödenenin altına (1.000)": [async o => { await borc(o, 12000); await mb(o); }, o => toplam(o, 1000)],
  "15 kart seçilmeden 2.000 tahsilat, sonra A": [async o => { await borc(o, 12000); await mb(o); await p.kayit(o.a, "in", 2000, gun()); }, o => A(o)],
};
const L = []; for (const [ad, [kur, is]] of Object.entries(H)) { if (suz && !new RegExp(suz).test(ad)) continue; const o = { a: await p.cari(`Müşteri ${++n}`) }; if (!is) console.log(`== ${ad}`); await kur(o); L.push([ad, o, is]); }
s.gun("2026-12-08"); for (const [ad, o, is] of L) if (is && !ad.startsWith("15")) await ode(o, 2000);
s.gun("2026-12-10"); for (const [ad, o, is] of L) if (is) { console.log(`== ${ad}`); await oku(o, "önce"); await is(o); await oku(o, "SONRA"); await ode(o, 1760); await oku(o, "+1.760 tahsilat"); }
const m = await p.ok("m", api.get(w("ledger/integrity"))); console.log("Mutabakat Testi ok:", m.ok);
side.server.close(); process.exit(0);
