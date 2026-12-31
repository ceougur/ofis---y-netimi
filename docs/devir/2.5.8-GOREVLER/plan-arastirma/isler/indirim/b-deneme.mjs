// Seçenek "tek kayıt": kartın Toplam'ı değişmez; Alacak Yaz (İndirim) + hangi taksitten ne kadar düştüğünün kaydı. PUT plans/:id { yay: tutar, spread }
const [agac] = process.argv.slice(2);
const { boot } = await import(`${agac}/test/banka-210-ortak.mjs`); const { islemler, saat } = await import(`${agac}/test/fixtures/para-254-ortak.mjs`); const { createLogger } = await import(`${agac}/server/lib/logger.mjs`); const { takas } = await import(`${agac}/test/fixtures/devir-d4b2-ortak.mjs`);
const s = saat("2026-11-05"); const side = await boot({ log: createLogger("silent"), now: s.now, env: { HUKUK_LICENSE_URL: "http://127.0.0.1:9" } }); const N = x => Number(x) || 0; const gun = () => s.now().toISOString().slice(0, 10);
const S = { devirli: islemler(side.api, (await side.api.post("/api/companies", { name: "devirli" })).data.company.id), ikiz: islemler(side.api, "sirket-001") }; const O = { devirli: {}, ikiz: {} }; let sapan = 0;
const oku = async (p, x) => { const k = await p.ok("k", p.api.get(p.w(`plans/${x.id}`))), c = await p.ok("c", p.api.get(p.w(`accounts/${x.a}`))); return `toplam ${k.totals.total} tahsil ${k.totals.paid} AY ${k.totals.nettedNote || 0} KALAN ${k.totals.remaining} cari ${c.totals.balance} geciken ${c.totals.overdueDebt} | ${k.items.map(i => N(i.remaining)).join("·")}`; };
const hepsi = async (ad, is) => { const y = {}; for (const [k, p] of Object.entries(S)) for (const [t, x] of Object.entries(O[k])) { const r = await is(p, x, t); if (r?.status >= 300) console.log(`   RED ${k} ${t} ${r.status} ${JSON.stringify(r.data).slice(0, 220)}`); (y[t] ||= {})[k] = await oku(p, x); } console.log(`== ${ad}`); for (const [t, v] of Object.entries(y)) { const ayni = v.devirli === v.ikiz; if (!ayni) sapan++; console.log(`   ${t.padEnd(12)} ${v.ikiz}${ayni ? "" : `\n      <<DEVİRLİ FARKLI>> ${v.devirli}`}`); } };
for (const [k, p] of Object.entries(S)) for (const t of ["MB", "MB geç vade", "YB", "FT", "aynı gün MB", "yıl içi MB", "yıl içi FT"]) { const a = await p.cari(t); let id; if (t.endsWith("FT")) { const f = await p.fatura(a, gun(), 40, { cash: [], rest: "installments", installments: { count: 6, firstDue: "2026-12-20", everyMonths: 1 } }); id = (await p.ok("f", p.api.get(p.w(`invoices/${f.id}`)))).planId; } else { if (t !== "YB") await p.kayit(a, "debt", 12000, gun(), t === "MB geç vade" ? { dueDate: "2027-12-31" } : {}); id = await p.kart(a, gun(), 12000, 6, "2026-12-20", t !== "YB"); } O[k][t] = { a, id }; }
const ode = (p, x, t) => p.api.post(p.w(`plans/${x.id}/entries`), { kind: "in", amount: String(t), date: gun(), method: "cash" }); const yay = (p, x, t, spread = "equal") => p.api.put(p.w(`plans/${x.id}`), { yay: t, spread });
await hepsi("05.11 aynı gün indirim", async (p, x, t) => (t === "aynı gün MB" ? yay(p, x, 1200) : null));
s.gun("2026-12-08"); await hepsi("08.12 2.000 tahsilat", (p, x) => ode(p, x, 2000));
s.gun("2026-12-10"); await hepsi("10.12 'yıl içi' kartlara 1.200 indirim", async (p, x, t) => (t.startsWith("yıl içi") ? yay(p, x, 1200) : null));
s.gun("2027-01-05"); await takas(side.api, { company: S.devirli.company }); await hepsi("05.01 devirden sonra", async () => null);
s.gun("2027-01-10"); await hepsi("10.01 öbür kartlara 1.200 indirim", async (p, x, t) => (["MB", "MB geç vade", "YB", "FT"].includes(t) ? yay(p, x, 1200) : null));
s.gun("2027-01-25"); await hepsi("25.01 karttan 1.000", (p, x) => ode(p, x, 1000));
s.gun("2027-02-01"); await hepsi("01.02 kart seçilmeden 2.000", (p, x) => p.kayit(x.a, "in", 2000, gun()));
s.gun("2027-02-05"); await hepsi("05.02 ikinci indirim 500 son taksitten", (p, x) => yay(p, x, 500, "last"));
s.gun("2027-02-06"); await hepsi("06.02 fazla ödeme: kart seçilmeden 6.000", (p, x) => p.kayit(x.a, "in", 6000, gun()));
for (const [k, p] of Object.entries(S)) console.log(k, "Mutabakat", (await p.ok("m", p.api.get(p.w("ledger/integrity")))).ok); console.log("devirli ≠ ikiz:", sapan);
side.server.close(); process.exit(0);
