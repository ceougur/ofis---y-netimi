// Bulgu 15 (B1): kart açılmadan önce alınmış para, eski borç silinince kartın taksitsiz kısmına sayılıyor. Kullanım: node b1.mjs <ağaç>
const agac = process.argv[2];
const { boot } = await import(`${agac}/test/banka-210-ortak.mjs`);
const { islemler, saat } = await import(`${agac}/test/fixtures/para-254-ortak.mjs`);
const { createLogger } = await import(`${agac}/server/lib/logger.mjs`);
const s = saat("2026-05-04"); const side = await boot({ log: createLogger("silent"), now: s.now });
const company = (await side.api.post("/api/companies", { name: "Deneme" })).data.company.id;
const p = islemler(side.api, company); const { api, w, ok } = p;
// kisim: kartın taksitsiz kısmının (borcun kendi vadesinin) günü; tak: taksitin günü
const V = [];
for (const [kisim, tak, ad] of [["2027-06-01", "2026-12-01", "taksitsiz kısım geç vadeli"], ["2026-06-01", "2026-12-01", "taksitsiz kısım erken vadeli"]])
  for (const taksitli of [false, true]) for (const paraSonra of [false, true]) V.push({ kisim, tak, taksitli, paraSonra, ad: `${ad} · ${taksitli ? "tamamı taksitli" : "kısmen bölünmüş"} · para karttan ${paraSonra ? "sonra" : "önce"}` });
s.gun("2026-05-04"); for (const v of V) { v.C = await p.cari(v.ad); v.ilk = await p.kayit(v.C, "debt", 300, "2026-05-04", { dueDate: "2026-05-10" }); }
s.gun("2026-05-11"); for (const v of V) if (!v.paraSonra) await p.kayit(v.C, "in", 200, "2026-05-11");
s.gun("2026-05-12"); for (const v of V) await p.kayit(v.C, "debt", 600, "2026-05-12", { dueDate: v.kisim });
s.gun("2026-05-13"); for (const v of V) { v.kart = (await ok("kart", api.post(w("plans"), { name: "K", registeredOn: "2026-05-13", total: "600", accountId: v.C, mode: "manual", coversBalance: true }))).id;
  for (const [d, t] of (v.taksitli ? [[v.tak, 300], [v.kisim, 300]] : [[v.tak, 300]]).sort()) await ok("taksit", api.post(w(`plans/${v.kart}/items`), { dueDate: d, amount: String(t) })); }
s.gun("2026-05-14"); for (const v of V) if (v.paraSonra) await p.kayit(v.C, "in", 200, "2026-05-14");
s.gun("2026-05-20"); for (const v of V) await ok("borç sil", api.del(w(`accounts/${v.C}/entries/${v.ilk.entryId}?cashForce=1`)));
for (const g of ["2026-07-15", "2027-01-20"]) { s.gun(g); for (const v of V) { const c = await ok("c", api.get(w(`accounts/${v.C}`))); const k = await ok("k", api.get(w(`plans/${v.kart}`))); (v.out ||= []).push(`${g}: bakiye ${c.totals.balance} gecikmiş ${c.totals.overdueDebt} kart ${k.totals.remaining}`); } }
for (const v of V) console.log(v.ad.padEnd(78), v.out.join(" | "));
side.server.close(); process.exit(0);
