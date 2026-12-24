// küçük örnekler: kilitten sonra açık kalemlerin neti = bakiye mi (fatura kalemleri dahil)
import { ac, kr, I } from "./ort.mjs";
const g = await ac();
const H = {
  a: [["debt",1000,"2026-06-12","D"],["credit",300,"2026-06-30"],["AL",1000,"2026-07-05","F1"],["M",1000,"F1"]],
  b: [["debt",1000,"2026-06-12","D"],["credit",300,"2026-06-20"],["AL",1000,"2026-07-05","F1"],["M",1000,"F1"]],
  c: [["debt",1000,"2026-06-12","D"],["credit",300,"2026-06-30"],["AL",1000,"2026-07-05","F1"],["M",800,"F1"]],
  d: [["debt",1000,"2026-06-12","D"],["credit",300,"2026-06-30"],["AL",1000,"2026-07-05","F1"],["M",1000,"F1"],["credit",500,"2026-08-19"]],
  e: [["debt",1000,"2026-06-12","D"],["credit",300,"2026-06-30"],["AL",1000,"2026-07-05","F1"],["M",1000,"F1"],["debt",400,"2026-07-07"]],
  f: [["debt",1000,"2026-06-12","D"],["credit",300,"2026-06-30"],["AL",1000,"2026-07-05","F1"],["M",800,"F1"],["debt",400,"2026-07-07"]],
  h: [["debt",1000,"2026-06-12","D"],["credit",300,"2026-06-30"],["AL",1000,"2026-07-05","F1"],["M",900,"F1"],["debt",50,"2026-07-07"],["credit",500,"2026-08-19"]],
};
const C = []; for (const [ad, z] of Object.entries(H)) { const c = await g.cari(`Ö${ad}`); const K = {}; for (const [t, m, d, n] of z) { if (t === "AL") K[n] = (await g.fatura("purchase", c, m, d)).id; else if (t === "M") { const r = await g.api.post(`${I}/${K[d]}/offsets`, { counterType: "entry", counterId: K.D, amount: String(m), date: "2026-11-01" }); if (r.status !== 200) console.log("mahsup", r.status, r.error); } else { const y = await g.yaz(c, t, m, d); if (n) K[n] = y.entryId; } } C.push([ad, c, Object.values(K)]); }
const oku = async () => { const v = await g.vade(""); const o = {}; for (const [ad, c, ids] of C) { const s = v.filter(x => x.ref?.id === c || ids.includes(x.ref?.id)); o[ad] = [(await g.kart(c)).totals.balance, s.reduce((t, x) => t + (x.direction === "in" ? 1 : -1) * kr(x.amount), 0) / 100, s.map(x => `${x.direction === "in" ? "+" : "−"}${x.amount} ${x.ref?.id === c ? x.date || x.dueDate : "fatura"}`).join(", ")]; } return o; };
const once = await oku(); await g.kilit("2026-06-30"); const sonra = await oku();
for (const [ad] of C) console.log(ad, JSON.stringify(H[ad].map(x => x.join(" "))), "\n   kilitsiz bakiye", ...once[ad].slice(0, 2), "·", once[ad][2], "\n   kilitli  bakiye", ...sonra[ad].slice(0, 2), "·", sonra[ad][2], sonra[ad][0] === sonra[ad][1] ? "" : "  <<< TUTMUYOR");
const m = await g.ok("mutabakat", g.api.get("/api/workspace/ledger/integrity")); console.log("Mutabakat Testi", m.ok, JSON.stringify(m.checks.filter(x => x.ok === false)).slice(0, 400)); process.exit(0);
