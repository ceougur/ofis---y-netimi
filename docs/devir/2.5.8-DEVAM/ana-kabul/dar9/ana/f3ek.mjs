const [kok] = process.argv.slice(2);
const { ac, islem, yeniCari } = await import("/tmp/claude-0/s/464153500745/scratchpad/kabul258/dar9/ilk-acilis-kart/ortak.mjs");
const g = d => Math.round((Date.parse(`${d}T00:00:00Z`) - Date.UTC(2026, 8, 1)) / 864e5);
const x = await ac(kok, { gun: "2026-09-01" }); const p = islem(x.api); const W = p.w;
const o = yeniCari("a", await p.cari("Cari a"), "Cari a");
for (const [d, op, a] of [["2026-09-25", "borc", { t: 300, v: "2026-10-19" }], ["2026-10-12", "fatura", { t: 900, v: "2026-12-01" }], ["2026-10-30", "mevcutKart", { m: "serbest", t: 1200, n: 3, v: "2026-12-05" }], ["2026-12-09", "tahsilat", { t: 300 }]]) { x.s.gun(d); await p.op[op](o, d, { i: 0, j: 0, ...a, ...(a.v ? { v: g(a.v) } : {}) }); }
x.s.gun("2026-12-20");
const d = await p.X(x.api.get(W(`invoices/${o.f[0].id}`)));
console.log(Object.entries(d).filter(([, v]) => typeof v === "number" || typeof v === "string").map(([k, v]) => `${k}=${v}`).join(" ").slice(0, 900));
const k = await p.X(x.api.get(W(`accounts/${o.C}`)));
console.log(JSON.stringify(k.obligations || k.openInvoices || Object.keys(k)).slice(0, 700));
await x.server.close();
