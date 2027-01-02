// node uretkart.mjs <kart> <tohum> <adet> <çıktı> — iki yönlü cari + taksitli satış / Mevcut Borç kartı, aynı gün çok iş. K: aynı gün sırası değişmiş; E: aynı gündeki paralar ertesi güne yazılmış
import fs from "node:fs";
const [tur, tohum, adet, cikti] = process.argv.slice(2);
let st = Number(tohum) * 7919 + 13; const rnd = () => { st = (st * 1103515245 + 12345) % 2147483648; return ((st >> 8) / 8388608) % 1; };
const R = (a, b) => a + Math.floor(rnd() * (b - a + 1)); const pick = a => a[R(0, a.length - 1)];
const gun = n => new Date(Date.UTC(2026, 8, 1) + n * 864e5).toISOString().slice(0, 10); const H = {};
for (let h = 0; h < Number(adet); h++) {
  const ops = []; let n = 0, br = 0, bp = 0, kart = ""; let d0 = R(3, 15);
  const kartGun = R(1, 3); const adim = R(3, 5);
  for (let g = 0; g < adim; g++, d0 += 2 * R(2, 14)) {
    const d = gun(d0);
    for (let j = R(1, 3); j > 0; j--) { const id = `x${++n}`, amt = R(1, 10) * 300, due = gun(d0 + pick([0, 10, 30, 60, 100]));
      const z = rnd();
      if (z < .32) { ops.push({ d, k: "sale", id, amt, due }); br += amt; if (rnd() < .35) { ops.push({ d, k: "in", id: `y${n}`, amt }); br -= amt; } }
      else if (z < .6) { ops.push({ d, k: rnd() < .8 ? "purchase" : "credit", id, amt, due }); bp += amt; if (rnd() < .35) { ops.push({ d, k: "out", id: `y${n}`, amt }); bp -= amt; } }
      else if (z < .68) { ops.push({ d, k: "salei", id, amt, n: 3, first: gun(d0 + pick([10, 30])) }); br += amt; }
      else if (z < .84 && br > 0) { const a = Math.min(br, rnd() < .5 ? br : amt); ops.push({ d, k: kart && rnd() < .4 ? "kin" : "in", c: kart, id, amt: a }); br -= a; }
      else if (bp > 0) { const a = Math.min(bp, rnd() < .6 ? bp : amt); ops.push({ d, k: "out", id, amt: a }); bp -= a; }
    }
    if (g === kartGun && br - bp > 300 && !ops.some(x => x.k === "salei")) { kart = `K${g}`; const t = br - bp; const a = Math.round(t / 200) * 100 || 100; ops.push({ d, k: "cover", id: kart, amt: t, items: a >= t ? [[gun(d0 + 30), t]] : [[gun(d0 + pick([5, 30])), a], [gun(d0 + 60), t - a]] }); }
  }
  ops.sort((a, b) => (a.d < b.d ? -1 : a.d > b.d ? 1 : 0));
  const ad = `${tohum}.${h}`; H[`${ad} B`] = ops;
  const kd = ops.find(x => x.k === "cover");
  const para = x => ["in", "out", "kin"].includes(x.k);
  const gr = {}; ops.forEach(x => (gr[x.d] ||= []).push(x));
  H[`${ad} K`] = Object.values(gr).flatMap(l => { if (kd && l.includes(kd)) return l; const p = l.filter(para), q = l.filter(x => !para(x)); return [...p.reverse(), ...q.reverse()]; });
  if (!kd || true) H[`${ad} E`] = ops.map(x => (para(x) && !(kd && kd.d === x.d) ? { ...x, d: gun(Math.round((Date.parse(x.d) - Date.UTC(2026, 8, 1)) / 864e5) + 1) } : x)).sort((a, b) => (a.d < b.d ? -1 : a.d > b.d ? 1 : 0));
}
fs.writeFileSync(cikti, JSON.stringify(H));
