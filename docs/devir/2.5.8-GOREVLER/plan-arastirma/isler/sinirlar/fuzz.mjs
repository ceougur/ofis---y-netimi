// kullanım: node fuzz.mjs <ağaç> <tohum> <cari> [iki|tek] — devirli ↔ devirsiz rastgele ikiz; ayrılan alanlar ve adımlar
import { hazir } from "./ikiz.mjs";
const [agac, tohumS, adetS, kip = "iki", agac2 = ""] = process.argv.slice(2);
const h = await hazir(agac);
const { rng } = await import(`${agac}/test/mutabakat/motor.mjs`);
const R = rng(Number(tohumS));
const iki = kip === "iki";
const gun = n => new Date(Date.UTC(2026, 9, 1) + n * 86400000).toISOString().slice(0, 10);
const SON = iki ? 480 : 125; // 2028-01-24 / 2027-02-03
const H = {};
for (let c = 0; c < Number(adetS); c += 1) {
  const n = R.int(4, 9); const gunler = Array.from({ length: n }, () => { const z = R.int(1, 100); return iki ? (z < 45 ? R.int(0, 91) : z < 80 ? R.int(97, 455) : R.int(462, 475)) : (z < 65 ? R.int(0, 91) : R.int(97, 120)); }).sort((a, b) => a - b);
  const adim = []; let f = 0, k = 0; const yon = [];
  gunler.forEach((g, i) => {
    const d = gun(g); const T = R.int(1, 60) * 10; const z = i === 0 ? R.int(1, 45) : R.int(1, 100); const vade = R.chance(0.6) ? gun(g + R.int(0, 120)) : "";
    if (z <= 18) { adim.push([d, "satis", T, { vade }]); yon.push([f++, T]); }
    else if (z <= 28) { adim.push([d, "alis", T, { vade }]); yon.push([f++, T]); }
    else if (z <= 36) adim.push([d, "borc", T, { vade }]);
    else if (z <= 42) { const t = R.int(1, 10) * 60; adim.push([d, "taksitli", t, { n: R.int(2, 6), ilk: gun(g + R.int(5, 60)) }]); yon.push([f++, t]); k++; }
    else if (z <= 52) adim.push([d, "alacak", T]);
    else if (z <= 68) adim.push([d, "in", T]);
    else if (z <= 78) adim.push([d, "out", T]);
    else if (z <= 92 && yon.length) { const [no, t] = yon[R.int(0, yon.length - 1)]; adim.push([d, "iade", Math.max(10, Math.floor(R.int(1, 10) / 10 * t / 10) * 10), { f: no }]); }
    else adim.push([d, "cek", T, { vade: gun(g + R.int(30, 200)) }]);
  });
  H[`T${tohumS}-${c}`] = { adim, oku: [gun(SON)] };
}
const a = await h.kos(H, { devirli: false, iki }), b = await h.kos(H, { devirli: true, iki });
const say = {}; let karsi = 0;
for (const no in H) {
  if (a.red[no].join() !== b.red[no].join() && (a.red[no].length !== b.red[no].length)) { say["ret ayrı"] = (say["ret ayrı"] || 0) + 1; }
  if (a.red[no].length !== b.red[no].length) continue;
  karsi++;
  const x = Object.values(a.out[no])[0], y = Object.values(b.out[no])[0];
  const f = Object.keys(x).filter(k => x[k] !== y[k]); if (!f.length) continue;
  for (const k of f) say[k] = (say[k] || 0) + 1;
  if (f.join() === "secici") continue;
  console.log(no, f.filter(k => k !== "secici").map(k => `${k}: ${x[k]} ≠ ${y[k]}`).join(" ; "), "\n   ", JSON.stringify(H[no].adim));
}
console.log("TOPLAM", kip, "tohum", tohumS, "karşılaştırılan", karsi, "/", Object.keys(H).length, JSON.stringify(say), "mutabakat", a.mut, b.mut);
process.exit(0);
