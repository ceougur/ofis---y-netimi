// M4: eski doubtfulModel ile yeni doubtfulModelOf; eski trimCovers ile coverCuts — aynı rastgele girdiler.
import { readFileSync } from "node:fs";
import { coverCuts, doubtfulModelOf, rng } from "./temel/test/mutabakat/motor.mjs";
const src = readFileSync("./temel/test/mutabakat/motor-eski.mjs", "utf8");
const i = src.indexOf("  function doubtfulModel(allEvents"), j = src.indexOf("  const doubtfulOpenOf");
const eskiD = (ev, dc) => new Function("D", "doubtfulCustomers", src.slice(i, j) + "\nreturn doubtfulModel;")({ events: ev }, dc)(ev);
const ti = src.indexOf("  async function trimCovers("), tj = src.indexOf("  // ---------- Fatura (v2.0.15)");
const govde = src.slice(ti, tj);
const pl = src.match(/export function planLeft|function planLeft/);
const R = rng(4242);
// planLeft eski motordan: faturasız kartta max(0, total - max(0, paid))
const planLeft = p => Math.max(0, p.total - Math.max(0, p.paid));
console.log("planLeft kaynak:", src.slice(src.indexOf("planLeft"), src.indexOf("planLeft") + 200).replace(/\n/g, " "));
const eskiT = new Function("M", "shownPlans", "planLeft", govde + "\nreturn trimCovers;");
let n = 0, fark = 0, ornek = [];
for (let t = 0; t < 60000; t++) {
  const kart = Array.from({ length: R.int(0, 4) }, (_, k) => ({ id: "k" + k, total: R.int(0, 5000), paid: R.int(-300, 5200), order: k + 1, status: R.pick(["active", "active", "closed"]), accountId: "c", covers: true, invoiceId: "" }));
  const shown = new Map(kart.filter(() => R.chance(0.9)).map(k => [k.id, { paid: R.int(0, 5500), total: k.total }]));
  const bal = R.int(-1000, 9000), closed = R.chance(0.5);
  const kur = () => new Map(kart.map(k => [k.id, { ...k }]));
  const A = { plans: kur(), cari: new Map([["c", bal]]) };
  const cutA = await eskiT(A, async () => shown, planLeft)("c", { closed });
  const B = kur();
  const cards = [...B.entries()].filter(([, p]) => p.status === "active" || (closed && p.status === "closed"));
  const cutB = coverCuts(cards, new Map([...shown].map(([id, r]) => [id, r.paid])), bal);
  for (const [p, c] of cutB) p.total -= c;
  const oz = (P, C) => JSON.stringify([[...P].map(([id, p]) => [id, p.total]), [...C].map(([p, c]) => [p.id, c]).sort()]);
  n++; if (oz(A.plans, cutA) !== oz(B, cutB)) { fark++; if (ornek.length < 3) ornek.push([kart, [...shown], bal, closed, oz(A.plans, cutA), oz(B, cutB)]); }
}
console.log("coverCuts:", n, "fark", fark, JSON.stringify(ornek).slice(0, 900));
// doubtful: geçerli diziler + M1'i tetikleyen diziler ayrı sayılır
let dn = 0, dfark = 0, m1 = 0, ay = 0, dor = [];
for (let t = 0; t < 40000; t++) {
  const ev = []; let seq = 0, g = 0; const ids = [];
  for (let a = R.int(3, 14); a > 0; a--) {
    if (R.chance(0.5)) g += R.int(0, 2); const geri = R.chance(0.15) ? R.int(0, Math.min(3, g)) : 0;
    const date = "2026-03-" + String(1 + g - geri).padStart(2, "0"), party = R.pick(["p", "q"]), z = R.int(1, 100), kay = ids.length ? R.pick(ids) : null;
    if (z <= 30) { const id = "r" + ++seq; ids.push({ id, party }); ev.push({ kind: "take", party, date, cents: R.int(50, 5000), id, seq }); }
    else if (z <= 50 && kay) ev.push({ kind: "provision", party: kay.party, date, cents: R.int(1, 2500), recordId: kay.id, seq: ++seq });
    else if (z <= 75) ev.push({ kind: "credit", party, date, cents: R.int(1, 3000), seq: ++seq });
    else if (z <= 85 && kay) ev.push({ kind: "credit", party: kay.party, date, cents: R.int(1, 2000), target: kay.id, seq: ++seq });
    else if (kay) ev.push({ kind: "release", party: kay.party, date, cents: 0, recordId: kay.id, seq: ++seq });
  }
  const P = [{ id: "p" }, { id: "q" }], a = eskiD(ev, P), b = doubtfulModelOf(ev, P);
  // Bağımsız işaret: karşılık anında kalan aşılıyor mu (M1 dalı) — önekleri eski modelle koşarak
  const sira = { take: 0, provision: 1, w: 2, credit: 3, release: 4 }, o = e => e.kind === "credit" && e.target ? 2 : sira[e.kind];
  const s2 = [...ev].sort((x, y) => x.date === y.date ? o(x) - o(y) || x.seq - y.seq : x.date < y.date ? -1 : 1);
  let tet = false;
  for (let k = 0; k < s2.length && !tet; k++) if (s2[k].kind === "provision") { const st = eskiD(s2.slice(0, k), P).records.get(s2[k].recordId); if (st && !st.released && st.provision + s2[k].cents > st.remaining) tet = true; }
  const oz = x => JSON.stringify([x.open, x.provision, x.groundless, x.expense, x.loss, x.writeOffOverflow, [...x.records]]);
  dn++; if (tet) m1++;
  if (oz(a) !== oz(b)) { if (tet) ay++; else { dfark++; if (dor.length < 2) dor.push([ev, oz(a), oz(b)]); } }
}
console.log("doubtful:", dn, "M1 tetiklenen", m1, "(farklı", ay + ")", "M1 dışında fark", dfark, JSON.stringify(dor).slice(0, 900));
