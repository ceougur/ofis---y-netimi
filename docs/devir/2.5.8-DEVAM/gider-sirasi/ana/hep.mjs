import { readFileSync } from "node:fs";
const S = "1:genis+kutu+para+geri", H = S + "+hep"; const ay = (x, y) => x.bakiye === y.bakiye && x.gecikmis === y.gecikmis && Object.keys(y.gider).every(q => x.gider[q] === y.gider[q]);
for (const f of process.argv.slice(2)) { const a = JSON.parse(readFileSync(f)); const o = {};
  for (const [ad, k] of [["son", S], ["hep", H]]) { let d = 0, b = 0, s = 0, t = 0, kb = []; for (const r of a) { const e = ay(r.v, r.r2), y = ay(r["v" + k], r.r2); d += !e && y; if (e && !y) { b++; kb.push(r.i); } s += r["v" + k].bakiye !== r["n" + k].bakiye; t += !ay(r["v" + k], r["n" + k]); } o[ad] = `düzelen ${d} bozulan ${b} [${kb.slice(0, 5)}] · sıraya göre bakiye farkı ${s}, bölünüş dahil ${t}`; }
  console.log(f, a.length, "\n  son:", o.son, "\n  hep:", o.hep); }
