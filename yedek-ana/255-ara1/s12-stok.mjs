// S-255-28 ekinin elle sayıları (a)–(d): kartında fiyat olmayan ürün, eski tarihli faturasız girişler, 2026 devri. DEPO=<ağaç>
const T = `${process.env.DEPO}/test/`;
const { kos, devret } = await import(`${T}fixtures/ikiz-255-ortak.mjs`);
const { boot, must } = await import(`${T}banka-210-ortak.mjs`);
let simdi = "2026-12-20T09:00:00Z";
const side = await boot({ now: () => new Date(simdi) });
const W = "/api/workspace";
const { api } = side;
const urun = {};
simdi = "2027-01-05T09:00:00Z";
const hareket = (id, kind, qty, unitPrice, date) => api.post(`${W}/stock/${id}/moves`, { kind, qty, ...(unitPrice ? { unitPrice } : {}), date, note: "t", force: true });
const DENE = { a: [["in", 10, 25, "2026-03-10"], ["in", 10, 35, "2026-10-10"]], b: [["in", 10, 35, "2026-10-10"], ["in", 10, 25, "2026-03-10"]], c: [["in", 10, 25, "2026-03-10"], ["in", 10, 35, "2026-10-10"], ["out", 4, 0, "2026-11-15"]], d: [["in", 10, 25, "2026-03-10"], ["in", 10, 35, "2026-10-10"], ["in", 5, 50, "2027-01-05"]] };
for (const [ad, isler] of Object.entries(DENE)) {
  const r = await api.post(`${W}/stock`, { name: `Ürün ${ad}`, unit: "Adet" });
  urun[ad] = (r.data?.data || r.data)?.id;
  for (const is of isler) { const y = await hareket(urun[ad], ...is); if (y.status !== 200) console.log(ad, is, y.status, String(y.error || JSON.stringify(y.data)).slice(0, 200)); }
}
const { companies } = await must("şirketler", api.get("/api/companies"));
try { await devret(api, companies[0].id); console.log("devir tamam"); const c = (await must("şirketler", api.get("/api/companies"))); console.log(JSON.stringify(c).slice(0, 400)); } catch (e) { console.log("DEVİR:", String(e.message).slice(0, 300)); }
for (const [ad, id] of Object.entries(urun)) {
  const s = await must("stok", api.get(`${W}/stock/${id}`));
  console.log(ad, (s.moves || []).map(m => `${m.date} ${m.kind} ${m.qty}×${m.unitPrice}=${m.amount} ${m.reason || ""} "${String(m.note).slice(0, 40)}"`).join(" | "));
}
const led = (await must("mizan", api.get(`${W}/ledger`))).trial.accounts.filter(row => /^15/.test(row.code)).map(row => [row.code, row.balance]);
console.log("mizan 15x", JSON.stringify(led)); const v = await api.get(`${W}/financial-statements/stock-valuation`); console.log(v.status, JSON.stringify(v.data?.data || v.data).slice(0, 900));
side.server.close(); process.exit(0);
