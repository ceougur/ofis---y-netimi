// A şıkkının denemesi (kopyadaki yamayla): PUT plans/:id { total, spread: "equal"|"last", discount: true }
const [agac] = process.argv.slice(2);
const { boot } = await import(`${agac}/test/banka-210-ortak.mjs`); const { islemler, saat } = await import(`${agac}/test/fixtures/para-254-ortak.mjs`); const { createLogger } = await import(`${agac}/server/lib/logger.mjs`);
const s = saat("2026-11-05"); const side = await boot({ log: createLogger("silent"), now: s.now, env: { HUKUK_LICENSE_URL: "http://127.0.0.1:9" } });
const company = (await side.api.post("/api/companies", { name: "Deneme" })).data.company.id; const p = islemler(side.api, company), api = side.api, w = p.w, N = x => Number(x) || 0;
let n = 0, kirik = 0; const gun = () => s.now().toISOString().slice(0, 10); const kart = o => p.ok("kart", api.get(w(`plans/${o.id}`))); const cari = o => p.ok("c", api.get(w(`accounts/${o.a}`)));
const R = async (ad, pr) => { const r = await pr; if (r.status >= 300) console.log(`   RED ${ad} ${r.status} ${JSON.stringify(r.data).slice(0, 260)}`); return r; };
const oku = async (o, not, bek) => { const k = await kart(o), c = await cari(o), T = k.totals; const disi = Math.round((N(c.totals.balance) - N(T.remaining)) * 100) / 100; const tk = k.items.map(i => N(i.remaining)).join("·"); const son = `${N(T.remaining)}|${N(c.totals.balance)}|${tk}`;
  if (bek && bek !== son) kirik++; console.log(`   ${not}: kart ${T.total} tahsil ${T.paid} AY ${T.nettedNote || 0} KALAN ${T.remaining} | cari ${c.totals.balance} (kart dışı ${disi}) geciken ${c.totals.overdueDebt} | taksit kalan ${tk}${bek ? (bek === son ? "  UYDU" : `  <<BEKLENEN ${bek}>>`) : ""}`); };
const A = (o, t, spread = "equal", discount = true) => R("A", api.put(w(`plans/${o.id}`), { total: String(t), spread, discount }));
const ode = (o, t) => R("tahsilat", api.post(w(`plans/${o.id}/entries`), { kind: "in", amount: String(t), date: gun(), method: "cash" }));
const borc = (o, t, ek = {}) => p.kayit(o.a, "debt", t, gun(), ek); const mb = async (o, t = 12000, ilk = "2026-12-20", c = 6) => { o.id = await p.kart(o.a, gun(), t, c, ilk, true); };
const sil = async o => { const c = await cari(o); const e = c.ledger.find(l => l.kind === "credit" && /indirimi/.test(l.note || l.text || "")) || c.ledger.find(l => N(l.credit) && l.kind === "credit"); await R("sil", api.del(w(`accounts/${o.a}/entries/${e.entryId || e.id}`))); };
const E = "8800|8800|0·1760·1760·1760·1760·1760";
const H = {
  "1 vadesiz borç": [async o => { await borc(o, 12000); await mb(o); }, o => A(o, 10800), E],
  "3 borcun vadesi son taksitten sonra": [async o => { await borc(o, 12000, { dueDate: "2027-12-31" }); await mb(o); }, o => A(o, 10800), E],
  "5 fatura, vadesi son taksitten sonra": [async o => { await p.fatura(o.a, gun(), 40, { rest: "open" }, { vade: "2027-12-31" }); await mb(o); }, o => A(o, 10800), E],
  "5b fatura vadesi ikinci taksitle üçüncü arası": [async o => { await p.fatura(o.a, gun(), 40, { rest: "open" }, { vade: "2027-01-31" }); await mb(o); }, o => A(o, 10800), E],
  "6 iki borç, kart 12.000": [async o => { await borc(o, 8000); await borc(o, 7000); await mb(o); }, o => A(o, 10800), "8800|11800|0·1760·1760·1760·1760·1760"],
  "7 sonradan 3.000 (vade 2027-06-30)": [async o => { await borc(o, 12000, { dueDate: "2027-12-31" }); await mb(o); await borc(o, 3000, { dueDate: "2027-06-30" }); }, o => A(o, 10800), "8800|11800|0·1760·1760·1760·1760·1760"],
  "15 kart seçilmeden 2.000": [async o => { await borc(o, 12000); await mb(o); o.bagsiz = 1; await p.kayit(o.a, "in", 2000, gun()); }, o => A(o, 10800), E],
  "16 son taksitten": [async o => { await borc(o, 12000, { dueDate: "2027-12-31" }); await mb(o); }, o => A(o, 10800, "last"), "8800|8800|0·2000·2000·2000·2000·800"],
  "17 son taksitten 2.500": [async o => { await borc(o, 12000); await mb(o); }, o => A(o, 9500, "last"), "7500|7500|0·2000·2000·2000·1500"],
  "18 yalnız kartı küçült": [async o => { await borc(o, 12000); await mb(o); }, o => A(o, 10800, "equal", false), "8800|10000|0·1760·1760·1760·1760·1760"],
  "19 A, sonra indirim silinir": [async o => { await borc(o, 12000, { dueDate: "2027-12-31" }); await mb(o); }, async o => { await A(o, 10800); await sil(o); }, "10000|10000|0·2000·2000·2000·2000·2000"],
  "20 iki indirim 1.200 + 300": [async o => { await borc(o, 12000, { dueDate: "2027-12-31" }); await mb(o); }, async o => { await A(o, 10800); await A(o, 10500); }, "8500|8500|0·1700·1700·1700·1700·1700"],
  "21 kalanın tamamı": [async o => { await borc(o, 12000, { dueDate: "2027-12-31" }); await mb(o); }, o => A(o, 2000), "0|0|0"],
  "22 kalandan fazla (RED beklenir)": [async o => { await borc(o, 12000); await mb(o); }, o => A(o, 1000), "10000|10000|0·2000·2000·2000·2000·2000"],
  "23 Yeni Borç kartı": [async o => { o.id = await p.kart(o.a, gun(), 12000, 6, "2026-12-20", false); }, o => A(o, 10800), E],
  "24 önce elle Alacak Yaz 1.200, sonra kart küçült (indirim değil)": [async o => { await borc(o, 12000, { dueDate: "2027-12-31" }); await mb(o); }, async o => { await p.kayit(o.a, "credit", 1200, gun(), { reason: "discount" }); await oku(o, "Alacak Yaz"); await A(o, 10800, "equal", false); }, null],
  "25 kuruş: 1.000,01": [async o => { await borc(o, 12000); await mb(o); }, o => A(o, 10999.99), "8999.99|8999.99|0·1800·1800·1800·1800·1799.99"],
};
const L = []; for (const [ad, h] of Object.entries(H)) { const o = { a: await p.cari(`Müşteri ${++n}`) }; await h[0](o); L.push([ad, o, h]); }
s.gun("2026-12-08"); for (const [, o] of L) if (!o.bagsiz) await ode(o, 2000);
s.gun("2026-12-10"); for (const [ad, o, h] of L) { console.log(`== ${ad}`); await h[1](o); await oku(o, "SONRA", h[2]); }
s.gun("2027-01-25"); console.log("== 25.01.2027: 1.760 tahsilat + okuma"); for (const [ad, o] of L.slice(0, 3)) { await ode(o, 1760); await oku(o, ad); }
const yil = await p.ok("gt", api.get(w("financial-statements/income-statement?from=2026-01-01&to=2026-12-31"))); console.log("Gelir Tablosu satırları:", JSON.stringify(yil).match(/"(code|account)":"6(00|02|11)[^}]*}/g)?.slice(0, 6).join(" ").slice(0, 700));
const m = await p.ok("m", api.get(w("ledger/integrity"))); console.log("Mutabakat Testi ok:", m.ok, JSON.stringify(m.failures || []).slice(0, 300), "| beklenenden sapan:", kirik);
side.server.close(); process.exit(0);
