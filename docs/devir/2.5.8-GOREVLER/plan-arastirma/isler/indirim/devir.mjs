// Devredilmiş kartta indirim. ZORLA=1 yalnız kopyada: devir kartı reddi atlanır, ikiz (devredilmemiş şirket) ile karşılaştırılır.
const [agac] = process.argv.slice(2);
const { boot } = await import(`${agac}/test/banka-210-ortak.mjs`); const { islemler, saat } = await import(`${agac}/test/fixtures/para-254-ortak.mjs`); const { createLogger } = await import(`${agac}/server/lib/logger.mjs`); const { takas } = await import(`${agac}/test/fixtures/devir-d4b2-ortak.mjs`);
const s = saat("2026-11-05"); const side = await boot({ log: createLogger("silent"), now: s.now, env: { HUKUK_LICENSE_URL: "http://127.0.0.1:9" } }); const N = x => Number(x) || 0;
const S = {}; S.devirli = islemler(side.api, (await side.api.post("/api/companies", { name: "devirli" })).data.company.id); S.ikiz = islemler(side.api, "sirket-001");
const O = {}; const hepsi = async is => { for (const [ad, p] of Object.entries(S)) await is(p, O[ad] ||= {}, ad); };
const gun = () => s.now().toISOString().slice(0, 10);
await hepsi(async (p, o) => { for (const t of ["MB", "MBgeç", "YB"]) { const a = await p.cari(t); if (t !== "YB") await p.kayit(a, "debt", 12000, gun(), t === "MBgeç" ? { dueDate: "2027-12-31" } : {}); o[t] = { a, id: await p.kart(a, gun(), 12000, 6, "2026-12-20", t !== "YB") }; } });
s.gun("2026-12-08"); await hepsi(async (p, o) => { for (const x of Object.values(o)) await p.ok("öde", p.api.post(p.w(`plans/${x.id}/entries`), { kind: "in", amount: "2000", date: gun(), method: "cash" })); });
s.gun("2027-01-05"); await takas(side.api, { company: S.devirli.company });
const oku = async (p, x) => { const k = await p.ok("k", p.api.get(p.w(`plans/${x.id}`))), c = await p.ok("c", p.api.get(p.w(`accounts/${x.a}`))); return `toplam ${k.totals.total} KALAN ${k.totals.remaining} cari ${c.totals.balance} geciken ${c.totals.overdueDebt} | ${k.items.map(i => N(i.remaining)).join("·")}`; };
await hepsi(async (p, o, ad) => { for (const [t, x] of Object.entries(o)) console.log(`${ad} ${t} devirden sonra: ${await oku(p, x)}`); });
s.gun("2027-01-10"); await hepsi(async (p, o, ad) => { for (const [t, x] of Object.entries(o)) { const r = await p.api.put(p.w(`plans/${x.id}`), { total: "10800", spread: "equal", discount: true }); console.log(`${ad} ${t} Toplam 10.800: ${r.status} ${r.status >= 300 ? r.data?.error : await oku(p, x)}`);
  if (r.status >= 300) { const y = await p.api.post(p.w(`accounts/${x.a}/entries`), { kind: "credit", amount: "1200", date: gun(), note: "i", reason: "discount" }); console.log(`   Alacak Yaz 1.200: ${y.status} ${await oku(p, x)}`); } } });
s.gun("2027-01-25"); await hepsi(async (p, o, ad) => { for (const [t, x] of Object.entries(o)) { const r = await p.api.post(p.w(`plans/${x.id}/entries`), { kind: "in", amount: "1000", date: gun(), method: "cash" }); console.log(`${ad} ${t} 25.01 +1.000 (${r.status}): ${await oku(p, x)}`); } const m = await p.ok("m", p.api.get(p.w("ledger/integrity"))); console.log(ad, "Mutabakat", m.ok); });
side.server.close(); process.exit(0);
