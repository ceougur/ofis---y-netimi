process.env.HUKUK_LICENSE_URL = "http://127.0.0.1:9";
const R = process.argv[2]; const J = JSON.stringify;
const { boot } = await import(`${R}/test/banka-210-ortak.mjs`); const { islemler, saat } = await import(`${R}/test/fixtures/para-254-ortak.mjs`); const { createLogger } = await import(`${R}/server/lib/logger.mjs`);
const s = saat("2026-06-12"); const side = await boot({ log: createLogger("silent"), now: s.now }); const company = (await side.api.post("/api/companies", { name: "Deneme" })).data.company.id; const p = islemler(side.api, company);
// doğal sıra: Haziran Temmuz başında kilitlenir, alış ve mahsup sonra gelir. yon: tedarikçi / müşteri aynası; satırın türü
const H = { "T mahsup 11.000": ["T", 11000], "T mahsup 12.000": ["T", 12000], "T mahsup 10.800": ["T", 10800], "M mahsup 11.000": ["M", 11000], "M mahsup 12.000": ["M", 12000] }; const C = {};
for (const [ad, [y]] of Object.entries(H)) { C[ad] = { id: await p.cari(ad, y === "T" ? "supplier" : "customer") }; C[ad].b = await p.kayit(C[ad].id, y === "T" ? "debt" : "credit", 12000, "2026-06-12"); }
s.gun("2026-06-30"); for (const [ad, [y]] of Object.entries(H)) await p.kayit(C[ad].id, y === "T" ? "credit" : "debt", 1200, "2026-06-30");
const yaz = async k => { const vt = (await p.ok("vt", p.api.get(p.w("overview/vade-takip?from=2025-01-01&to=2028-12-31")))).rows; for (const ad in H) { const t = (await p.ok("c", p.api.get(p.w(`accounts/${C[ad].id}`)))).totals; const v = vt.filter(r => r.party === ad); const top = v.reduce((x, r) => x + (r.direction === "in" ? 1 : -1) * r.amount, 0); const af = (await p.rapor("acik-faturalar", `account=${C[ad].id}`)).rows; console.log(k.padEnd(22), ad.padEnd(16), C[ad].m || "-", "| bakiye", t.balance, "Gecikmiş", t.overdueDebt, "VT", top, Math.abs(top - t.balance) > 0.005 ? "<<< FARK" : "", J(v.map(r => [r.date, r.amount])), "AçıkFat", J(af.map(r => r.at(-3)))); } };
if (process.argv[3] !== "sonra") { s.gun("2026-07-03"); await p.kilit("2026-06-30"); }
s.gun("2026-07-05"); for (const [ad, [y]] of Object.entries(H)) C[ad].f = (await p.fatura(C[ad].id, "2026-07-05", 1, { rest: "open" }, { kind: y === "T" ? "purchase" : "sale", fiyat: 12000 })).id; await yaz("mahsuptan önce");
s.gun("2026-07-06"); for (const [ad, [, m]] of Object.entries(H)) { const r = await p.api.post(p.w(`invoices/${C[ad].f}/offsets`), { counterType: "entry", counterId: C[ad].b.entryId, amount: String(m), date: "2026-07-06" }); C[ad].m = r.status + " " + J(r.data?.error || r.error || "").slice(0, 160); }
await yaz("mahsuptan sonra"); if (process.argv[3] === "sonra") { await p.kilit("2026-06-30"); await yaz("6 Temmuz: kilit 30.06"); }
s.gun("2026-08-03"); await p.kilit("2026-07-31"); await yaz("kilit 31.07"); await p.mutabakat("x"); await side.server.close(); process.exit(0);
