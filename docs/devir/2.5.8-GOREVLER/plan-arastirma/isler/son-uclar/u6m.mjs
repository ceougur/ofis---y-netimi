process.env.HUKUK_LICENSE_URL = "http://127.0.0.1:9";
const R = process.argv[2]; const KILIT = process.argv[3] !== "kilitsiz"; const J = JSON.stringify;
const { boot } = await import(`${R}/test/banka-210-ortak.mjs`); const { islemler, saat } = await import(`${R}/test/fixtures/para-254-ortak.mjs`); const { createLogger } = await import(`${R}/server/lib/logger.mjs`);
const s = saat("2026-06-12"); const side = await boot({ log: createLogger("silent"), now: s.now }); const company = (await side.api.post("/api/companies", { name: "Deneme" })).data.company.id; const p = islemler(side.api, company);
// [ilk satır türü, ilk karşı satır türü, mahsup öğesi türü] — Haziran: 12.000 bir yönde, 1.200 öbür yönde; Haziran kilitlenir; Temmuz'da 12.000 öbür yönde fatura; Mahsup Et
const H = {
 "satış F1 12.000 · alış 1.200 · alış 12.000": { ilk: ["sale", 12000], karsi: ["purchase", 1200], son: "purchase" },
 "satış F1 12.000 · tahsilat 1.200 · alış 12.000": { ilk: ["sale", 12000], karsi: ["in", 1200], son: "purchase" },
 "alış F1 12.000 · ödeme 1.200 · satış 12.000": { ilk: ["purchase", 12000], karsi: ["out", 1200], son: "sale" },
 "Borç Yaz 12.000 · tahsilat 1.200 · alış 12.000": { ilk: ["debt", 12000], karsi: ["in", 1200], son: "purchase" },
 "Alacak Yaz 12.000 · ödeme 1.200 · satış 12.000": { ilk: ["credit", 12000], karsi: ["out", 1200], son: "sale" },
 "Alacak Yaz 12.000 · satış 1.200 · satış 12.000": { ilk: ["credit", 12000], karsi: ["sale", 1200], son: "sale" },
};
const yaz1 = async (C, [t, m], gun) => t === "sale" || t === "purchase" ? { type: "invoice", id: (await p.fatura(C, gun, 1, { rest: "open" }, { kind: t, fiyat: m })).id } : { type: "entry", id: (await p.kayit(C, t, m, gun)).entryId };
const D = {}; for (const [ad, h] of Object.entries(H)) { D[ad] = { C: await p.cari(ad, "both").catch(() => p.cari(ad)) }; D[ad].ilk = await yaz1(D[ad].C, h.ilk, "2026-06-12"); }
s.gun("2026-06-30"); for (const [ad, h] of Object.entries(H)) await yaz1(D[ad].C, h.karsi, "2026-06-30");
s.gun("2026-07-03"); if (KILIT) await p.kilit("2026-06-30");
s.gun("2026-07-05"); for (const [ad, h] of Object.entries(H)) { const d = D[ad]; d.son = (await yaz1(d.C, [h.son, 12000], "2026-07-05")).id; const a = await p.ok("aday", p.api.get(p.w(`invoices/${d.son}/offsets`))); d.aday = J({ open: a.open, suggest: a.suggest, inv: (a.invoices || []).map(x => [x.open ?? x.remaining, x.suggest, x.payable]), ent: (a.entries || []).map(x => { const { id, note, ...o } = x; return o; }) }); }
const oku = async k => { const vt = (await p.ok("vt", p.api.get(p.w("overview/vade-takip?from=2025-01-01&to=2028-12-31")))).rows; for (const ad in H) { const d = D[ad]; const t = (await p.ok("c", p.api.get(p.w(`accounts/${d.C}`)))).totals; const v = vt.filter(r => r.party === ad); const top = v.reduce((x, r) => x + (r.direction === "in" ? 1 : -1) * r.amount, 0); const af = (await p.rapor("acik-faturalar", `account=${d.C}`)).rows; console.log(k.padEnd(14), ad.padEnd(48), d.m || "-", "| bakiye", t.balance, "Gecikmiş", t.overdueDebt, "VT", top, Math.abs(top - t.balance) > 0.005 ? "<<< FARK" : "", J(v.map(r => [r.date, r.amount])), "AF", J(af.map(r => [r[2], r.at(-3)]))); } };
for (const ad in H) console.log("ADAY", ad, D[ad].aday); await oku("önce");
s.gun("2026-07-06"); for (const ad in H) { const d = D[ad]; let r; for (const m of [12000, 10800]) { r = await p.api.post(p.w(`invoices/${d.son}/offsets`), { counterType: d.ilk.type, counterId: d.ilk.id, amount: String(m), date: "2026-07-06" }); d.m = (d.m ? d.m + " → " : "") + `${m}:${r.status} ${r.status === 200 ? "" : J(r.data?.error || r.error).slice(0, 140)}`; if (r.status === 200) break; } }
await oku("mahsup"); if (KILIT) { s.gun("2026-08-03"); await p.kilit("2026-07-31"); await oku("kilit 31.07"); } await p.mutabakat("x"); await side.server.close(); process.exit(0);
