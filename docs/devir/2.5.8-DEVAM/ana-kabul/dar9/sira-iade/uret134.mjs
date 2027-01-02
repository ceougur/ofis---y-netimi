// node uret134.mjs <tür: 134|134o> <tohum> <adet> <çıktı>  (134o: aralarında tahsilat ve bölünmemiş kısım da var)
import fs from "node:fs";
const [tur, tohum, adet, cikti] = process.argv.slice(2);
let st = Number(tohum) * 7919 + 13; const rnd = () => { st = (st * 1103515245 + 12345) % 2147483648; return ((st >> 8) / 8388608) % 1; };
const R = (a, b) => a + Math.floor(rnd() * (b - a + 1)); const pick = a => a[R(0, a.length - 1)];
const gun = n => new Date(Date.UTC(2026, 8, 1) + n * 864e5).toISOString().slice(0, 10);
const H = {};
for (let h = 0; h < Number(adet); h++) {
  const ops = []; let n = 0; const fat = {};
  const paket = (d0, adetF) => { // adetF fatura + kart
    const ids = []; let top = 0;
    for (let i = 0; i < adetF; i++) { const id = `F${++n}`; const amt = rnd() < .25 && ids.length ? fat[ids[0]].amt : R(2, 12) * 50; ops.push({ d: gun(d0 + i), k: "sale", id, amt, due: gun(pick([20, 60, 95, 130, 146, 160])) }); fat[id] = { amt, kalan: amt, d: d0 + i }; ids.push(id); top += amt; }
    const tk = R(1, 3); let kalan = top; const items = []; let v = pick([95, 105, 130, 146]);
    for (let i = 0; i < tk; i++) { const a = i === tk - 1 ? (tur === "134o" && rnd() < .3 ? Math.max(50, Math.floor(kalan / 100) * 50) : kalan) : Math.max(50, Math.round(kalan / (tk - i) / 50) * 50); if (a <= 0 || kalan <= 0) break; items.push([gun(v), Math.min(a, kalan)]); kalan -= a; v += 28; }
    ops.push({ d: gun(d0 + adetF), k: "cover", id: `K${d0}`, amt: top, items }); return ids;
  };
  const a = [], sira = rnd() < .5;
  if (sira) { a.push(...paket(2, 2)); paket(6, 1); } else { paket(2, 1); a.push(...paket(6, R(2, 3))); }
  const hepsi = Object.keys(fat);
  for (let i = tur === "134o" ? R(0, 2) : 0; i > 0; i--) ops.push({ d: gun(R(11, 60)), k: rnd() < .6 ? "in" : "kin", c: pick(["K2", "K6"]), id: `t${i}`, amt: R(1, 8) * 50 });
  const iade = (d, j) => { const f = rnd() < .85 ? pick(a) : pick(hepsi); if (fat[f].kalan < 50) return; const amt = rnd() < .25 ? fat[f].kalan : R(1, fat[f].kalan / 50) * 50; fat[f].kalan -= amt; ops.push({ d, k: "ret", id: `r${j}`, f, amt }); };
  for (let i = R(1, 2); i > 0; i--) iade(gun(30 + 10 * (3 - i)), `e${i}`);
  for (let i = R(1, 3); i > 0; i--) iade(gun(131 + 2 * (4 - i)), `y${i}`);
  if (tur === "134p") { for (let i = R(1, 2); i > 0; i--) { const d = R(12, 70), amt = R(2, 12) * 50; ops.push({ d: gun(d), k: "purchase", id: `A${i}`, amt, due: gun(d + pick([0, 30, 80])) }); if (rnd() < .6) ops.push({ d: gun(rnd() < .5 ? d : d + 15), k: "out", id: `o${i}`, amt }); } if (rnd() < .4) ops.push({ d: gun(R(128, 137)), k: rnd() < .5 ? "in" : "out", id: "oc", amt: R(1, 6) * 50 }); }
  ops.sort((x, y) => (x.d < y.d ? -1 : x.d > y.d ? 1 : 0));
  for (const x of ops) if (x.k === "ret" && x.id[1] === "e") x.once = false;
  H[`${tohum}.${h} T`] = ops;
  const son = ops.filter(x => x.k === "ret" && x.id[1] === "y").at(-1);
  if (son && tur === "134e") { const f = fat[son.f]; const yer = f.kalan + son.amt; const yeni = R(1, yer / 50) * 50; H[`${tohum}.${h} E`] = [...ops, { d: gun(140), k: "redit", r: son.id, f: son.f, gun: son.d, amt: yeni, id: "e1" }]; H[`${tohum}.${h} D`] = ops.map(x => (x === son ? { ...x, amt: yeni } : x)); }
  else if (son && rnd() < .3) { H[`${tohum}.${h} I`] = [...ops, { d: gun(139), k: "cancel", r: son.id, id: "c1" }]; H[`${tohum}.${h} Z`] = ops.filter(x => x !== son); }
}
fs.writeFileSync(cikti, JSON.stringify(H));
