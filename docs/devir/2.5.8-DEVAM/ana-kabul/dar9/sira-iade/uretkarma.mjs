// node uretkarma.mjs <karma> <tohum> <adet> <çıktı> — iki yönlü caride Mahsup Et, Alacak / Borç Yaz, çek, şüpheli, stoktan iade, bağlı tahsilat, silme; aynı gün çok iş, yeni yılda da para ve iade
import fs from "node:fs";
const [tur, tohum, adet, cikti] = process.argv.slice(2);
let st = Number(tohum) * 7919 + 13; const rnd = () => { st = (st * 1103515245 + 12345) % 2147483648; return ((st >> 8) / 8388608) % 1; };
const R = (a, b) => a + Math.floor(rnd() * (b - a + 1)); const pick = a => a[R(0, a.length - 1)];
const gun = n => new Date(Date.UTC(2026, 8, 1) + n * 864e5).toISOString().slice(0, 10); const H = {};
for (let h = 0; h < Number(adet); h++) {
  const ops = []; let n = 0; const b = { r: 0, p: 0 }, F = [];
  const gunler = [R(3, 20), R(21, 50), R(51, 80), R(81, 115), R(128, 139), R(143, 160)].filter(() => rnd() < .85);
  for (const d0 of gunler) { const d = gun(d0); for (let j = R(1, 3); j > 0; j--) {
    const id = `x${++n}`, amt = R(1, 10) * 500, due = gun(d0 + pick([0, 10, 30, 60, 100])), s = pick(["r", "p"]), z = rnd(); const aday = F.filter(f => f.s === s && f.kalan >= 500);
    if (z < .45 || !F.length) { ops.push({ d, k: s === "r" ? "sale" : "purchase", id, amt, due }); F.push({ id, s, kalan: amt, tut: amt }); b[s] += amt; if (rnd() < .35) { ops.push({ d, k: s === "r" ? "in" : "out", id: `y${n}`, amt }); b[s] -= amt; } }
    else if (z < .6) { const a = b[s] > 0 && rnd() < .7 ? b[s] : amt; ops.push({ d, k: s === "r" ? "in" : "out", id, amt: a }); b[s] -= a; }
    else if (z < .66) { ops.push({ d, k: s === "r" ? "debt" : "credit", id, amt, due }); b[s] += amt; }
    else if (z < .71) { ops.push({ d, k: s === "r" ? "chin" : "chout", id, amt, due: gun(d0 + 200) }); b[s] -= amt; }
    else if (z < .77 && F.some(f => f.s === "r") && F.some(f => f.s === "p")) { const x = pick(F.filter(f => f.s === "r")), y = pick(F.filter(f => f.s === "p")); const a = Math.min(x.tut, y.tut, amt); ops.push({ d, k: "mahsup", id, s: x.id, p: y.id, amt: a }); b.r -= a; b.p -= a; }
    else if (z < .82 && b.r >= 500) { ops.push({ d, k: "doubt", id, amt: Math.min(amt, b.r) }); }
    else if (z < .87) { const a = Math.min(amt, 1000); ops.push({ d, k: s === "r" ? "stin" : "stout", id, amt: a }); b[s] -= a; }
    else if (z < .93 && aday.length) { const f = pick(aday); const a = Math.min(f.kalan, amt); ops.push({ d, k: s === "r" ? "in" : "out", id, amt: a, f: f.id }); b[s] -= a; }
    else if (aday.length) { const f = pick(aday); const a = rnd() < .3 ? f.kalan : R(1, f.kalan / 500) * 500; f.kalan -= a; ops.push({ d, k: "ret", id, f: f.id, amt: a }); b[s] -= a; }
  } }
  ops.sort((x, y) => (x.d < y.d ? -1 : x.d > y.d ? 1 : 0));
  H[`${tohum}.${h} B`] = ops;
}
fs.writeFileSync(cikti, JSON.stringify(H));
