// ET-19: 500 borç, aynı gün 100 tahsilat + kalan 400 şüpheliye. node et19.mjs <ağaç>
process.env.HUKUK_LICENSE_URL = "http://127.0.0.1:9";
const agac = process.argv[2];
const { boot } = await import(`${agac}/test/banka-210-ortak.mjs`); const { islemler, saat } = await import(`${agac}/test/fixtures/para-254-ortak.mjs`); const { createLogger } = await import(`${agac}/server/lib/logger.mjs`);
const s = saat("2026-11-01"); const side = await boot({ log: createLogger("silent"), now: s.now });
const company = (await side.api.post("/api/companies", { name: "Deneme" })).data.company.id; const p = islemler(side.api, company);
const C = {}; for (const ad of ["önce ödeme", "önce şüpheli", "ertesi gün şüpheli", "ödeme Normal Cariye", "yalnız şüpheli"]) { C[ad] = await p.cari(ad); await p.kayit(C[ad], "debt", 500, "2026-11-01"); }
s.gun("2026-11-05");
await p.kayit(C["önce ödeme"], "in", 100, "2026-11-05"); await p.supheli(C["önce ödeme"], 400, "2026-11-05");
await p.supheli(C["önce şüpheli"], 400, "2026-11-05"); await p.kayit(C["önce şüpheli"], "in", 100, "2026-11-05");
await p.kayit(C["ertesi gün şüpheli"], "in", 100, "2026-11-05");
const t = await p.kayit(C["ödeme Normal Cariye"], "in", 100, "2026-11-05"); await p.supheli(C["ödeme Normal Cariye"], 400, "2026-11-05");
console.log("yanıt", JSON.stringify(t).slice(0,150)); const tId = (await p.ok("c", p.api.get(p.w(`accounts/${C["ödeme Normal Cariye"]}`)))).ledger.find(l => l.credit === 100).id; const y = await p.api.put(p.w(`accounts/${C["ödeme Normal Cariye"]}/entries/${tId}`), { kind: "in", amount: "100", date: "2026-11-05", method: "cash", note: "x", doubtfulSkip: true, similarOk: true, cashForce: true }); console.log("sonradan 'Normal Cari Hesaba İşle':", y.status, JSON.stringify(y.data).slice(0, 160));
await p.supheli(C["yalnız şüpheli"], 400, "2026-11-05");
s.gun("2026-11-06"); await p.supheli(C["ertesi gün şüpheli"], 400, "2026-11-06");
for (const [ad, id] of Object.entries(C)) { const r = (await p.ok("d", p.api.get(p.w(`accounts/${id}/doubtful`)))).records[0]; const o = await p.oku(id); console.log(ad.padEnd(24), "bakiye", o.bakiye / 100, "| gecikmiş", o.gecikmis, "| şüpheli tutar", r.amount, "kalan", r.remainingMinor / 100, "tahsil", r.collectedMinor / 100); }
console.log("mizan 120", await p.hesap("120") / 100, "128", await p.hesap("128") / 100); await p.mutabakat("son"); process.exit(0);
