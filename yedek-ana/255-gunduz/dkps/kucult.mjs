// node kucult.mjs <s-dosya> <cari> <alan> [yer-regex] : en küçük işlem dizisi (yeni ikiz ↔ yeni devirli)
import { readFileSync, writeFileSync } from "node:fs"; import { kos } from "./motor.mjs"; import { karsilastir } from "./karsi.mjs";
const isler = process.argv.slice(2).map(x => x.split("@")); // dosya@cari@alan@yer
const okumalar = ["2027-01-20", "2027-02-28", "2027-06-30", "2027-12-31"];
const D = isler.map(([d, no, alan, yer = ""]) => { const s = JSON.parse(readFileSync(d)); return { ad: `${d}/${no}/${alan}`, tip: s.tipler[no], alan, yer: new RegExp(yer), ops: s.hucreler[no], bitti: false }; });
const son = Date.now() + Number(process.env.SURE || 240) * 1000;
for (let tur = 0; tur < 12 && Date.now() < son; tur += 1) {
  const h = {}, tipler = {}, kim = {}; let n = 0;
  for (const [q, d] of D.entries()) { if (d.bitti) continue; const V = d.sonraki || d.ops.map((_, i) => d.ops.filter((_, j) => j !== i)); d.V = V; for (const v of V) if (v.length) { h[++n] = v; tipler[n] = d.tip; kim[n] = [q, v]; } }
  if (!n) break;
  const ikinci = D.some(d => !d.bitti && !/^\^2027|adim/.test(d.yer.source));
  const a = await kos({ devirli: false, hucreler: h, tipler, okumalar, ikinci, adimOku: true }), b = await kos({ devirli: true, hucreler: h, tipler, okumalar, ikinci, adimOku: true });
  const { fark } = karsilastir(a, b);
  for (const [q, d] of D.entries()) { if (d.bitti) continue;
    const kotu = Object.keys(kim).filter(k => kim[k][0] === q && fark.some(f => f.no === k && f.alan === d.alan && d.yer.test(f.yer))).map(k => kim[k][1]).sort((x, y) => x.length - y.length);
    if (d.sonraki) { if (kotu.length) d.ops = kotu[0]; d.sonraki = null; if (kotu[0]) d.f = fark.find(f => kim[f.no]?.[1] === kotu[0] && f.alan === d.alan && d.yer.test(f.yer)); continue; }
    if (!kotu.length) { d.bitti = true; continue; }
    // tek tek çıkarılabilenlerin hepsi birlikte + yarısı + her biri
    const cik = d.ops.filter(o => kotu.some(v => !v.includes(o))); d.ops = kotu[0]; d.f = fark.find(f => kim[f.no]?.[1] === kotu[0] && f.alan === d.alan && d.yer.test(f.yer));
    const kalan = kotu[0]; const aday = []; const c2 = cik.filter(o => kalan.includes(o));
    aday.push(kalan.filter(o => !c2.includes(o))); for (let m = 1; m < c2.length; m += 1) aday.push(kalan.filter(o => !c2.slice(0, m).includes(o)), kalan.filter(o => !c2.slice(m).includes(o)));
    if (c2.length > 1) d.sonraki = aday.slice(0, 14);
  }
}
for (const d of D) { console.log(`#### ${d.ad} ${d.tip} ${d.bitti ? "" : "(süre bitti)"}`); for (const o of d.ops) console.log("  " + JSON.stringify(o)); if (d.f) console.log(`  ${d.f.yer} ${d.f.alan}\n   ikiz    ${d.f.a}\n   devirli ${d.f.b}`); }
