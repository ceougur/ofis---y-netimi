// node uret.mjs <tür> <tohum> <adet> <çıktı>
import fs from "node:fs";
const [tur, tohum, adet, cikti] = process.argv.slice(2);
let st = Number(tohum) * 7919 + 13;
const rnd = () => { st = (st * 1103515245 + 12345) % 2147483648; return (st >> 8) / 8388608 % 1; };
const R = (a, b) => a + Math.floor(rnd() * (b - a + 1)); const pick = a => a[R(0, a.length - 1)];
const gun = n => new Date(Date.UTC(2026, 8, 1) + n * 864e5).toISOString().slice(0, 10);
const H = {};
const yon = { sale: "r", salei: "r", in: "r", chin: "r", debt: "r", purchase: "p", out: "p", chout: "p", credit: "p", exp: "p" };
const taraf = (x, ops) => x.k === "ret" ? yon[ops.find(y => y.id === x.f).k] : x.k === "del" ? yon[ops.find(y => y.id === x.e).k] : x.k === "cancel" ? taraf(ops.find(y => y.id === x.r), ops) : x.k === "stin" ? "r" : x.k === "stout" ? "p" : yon[x.k];
const karistir = ops => { // aynı gün içinde rastgele sıra; fatura bağlı işten önce
  const g = {}; for (const x of ops) (g[x.d] ||= []).push(x);
  return Object.keys(g).sort().flatMap(d => { const a = g[d].map(x => [rnd(), x]).sort((a, b) => a[0] - b[0]).map(x => x[1]); return a.sort((x, y) => (["ret", "del", "cancel"].includes(x.k) || x.f ? 1 : 0) - (["ret", "del", "cancel"].includes(y.k) || y.f ? 1 : 0)); });
};
for (let h = 0; h < Number(adet); h++) {
  const gunler = Array.from({ length: R(3, 6) }, () => R(5, 110)).sort((a, b) => a - b); // eylül-aralık
  if (rnd() < .5) gunler.push(R(127, 160));
  const ops = []; let n = 0; const borc = { r: 0, p: 0 }; const fat = [];
  for (const d0 of gunler) for (let j = R(1, 3); j > 0; j--) {
    const d = gun(d0), id = `x${++n}`; const t = R(1, 12) * 500; const due = gun(d0 + pick([0, 10, 30, 45, 75, 100]));
    const s = pick(["r", "p"]); const z = rnd();
    if (z < .5 || !fat.length) { if (tur === "yon+" && z < .08) { ops.push({ d, k: s === "r" ? "debt" : "credit", id, amt: t, due }); borc[s] += t; continue; } ops.push({ d, k: s === "r" ? "sale" : "purchase", id, amt: t, due }); fat.push({ id, s, kalan: t }); borc[s] += t; if (rnd() < .3) { ops.push({ d, k: s === "r" ? "in" : "out", id: `y${n}`, amt: t }); borc[s] -= t; } }
    else if (z < .9 || tur === "yon") { const s2 = borc[s] > 0 ? s : borc.r > 0 ? "r" : borc.p > 0 ? "p" : s; if (borc[s2] <= 0 && rnd() < .7) continue; const a = borc[s2] > 0 && rnd() < .6 ? borc[s2] : t; const cek = tur === "yon+" && rnd() < .2; ops.push({ d, k: (s2 === "r" ? "in" : "out"), id, amt: a }); if (cek) Object.assign(ops.at(-1), { k: s2 === "r" ? "chin" : "chout", due: gun(d0 + 200) }); borc[s2] -= a; if (tur === "yon+" && !cek && rnd() < .12) ops.push({ d: gun(d0 + 1), k: "del", e: id, id: `d${n}` }), borc[s2] += a; }
    else { const f = pick(fat); if (f.kalan < 500) continue; const a = rnd() < .3 ? f.kalan : R(1, f.kalan / 500) * 500; f.kalan -= a; ops.push({ d, k: "ret", id, f: f.id, amt: a }); borc[f.s] -= a; }
  }
  ops.sort((a, b) => a.d < b.d ? -1 : a.d > b.d ? 1 : 0);
  const ad = `${tohum}.${h}`;
  H[`${ad} B`] = ops; H[`${ad} K`] = karistir(ops);
  H[`${ad} S`] = ops.filter(x => taraf(x, ops) === "r"); H[`${ad} P`] = ops.filter(x => taraf(x, ops) === "p");
}
fs.writeFileSync(cikti, JSON.stringify(H));
