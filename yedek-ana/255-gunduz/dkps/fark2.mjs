// önceki kodun (ajanın koşusu) farkları ↔ düzeltilmiş kodun farkları: yalnız önceki = kapandı, yalnız yeni = getirildi
import { readFileSync, existsSync } from "node:fs"; import { karsilastir } from "./karsi.mjs";
const oku = f => JSON.parse(readFileSync(f)); const B = "/root/destek-ortam/dk-para-sira/b";
let T = [0, 0, 0];
for (const ad of process.argv.slice(2)) {
  const f = d => `${d}/r-${ad}-`; if (!existsSync(`${f(B)}nd.json`) || !existsSync(`${f(".")}nd.json`)) { console.log(ad, "eksik"); continue; }
  const F = d => new Map(karsilastir(oku(`${f(d)}ni.json`), oku(`${f(d)}nd.json`)).fark.map(x => [`${x.no}|${x.yer}|${x.alan}`, x]));
  const [o, n] = [F(B), F(".")]; const kapandi = [...o.keys()].filter(k => !n.has(k)), yeni = [...n.keys()].filter(k => !o.has(k)), degisen = [...n.keys()].filter(k => o.has(k) && JSON.stringify([o.get(k).a, o.get(k).b]) !== JSON.stringify([n.get(k).a, n.get(k).b]));
  T[0] += kapandi.length; T[1] += yeni.length; T[2] += degisen.length;
  const s = l => { const m = {}; for (const k of l) { const [no, , alan] = k.split("|"); (m[alan] ||= new Set()).add(no); } return Object.entries(m).map(([a, x]) => `${a}:${[...x].join(",")}`).join(" · "); };
  console.log(`${ad}: önce ${o.size} şimdi ${n.size} · kapanan ${kapandi.length} [${s(kapandi)}] · YENİ ${yeni.length} [${s(yeni)}] · değeri değişen ${degisen.length} [${s(degisen)}]`);
  for (const k of [...yeni, ...degisen].slice(0, 3)) console.log("    ", k, "ikiz", String(n.get(k).a).slice(0, 300), "| devirli", String(n.get(k).b).slice(0, 300));
}
console.log("toplam kapanan / yeni / değişen", T.join(" / "));
