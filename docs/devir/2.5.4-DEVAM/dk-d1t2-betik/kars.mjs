// node kars.mjs <okuma> <devirsiz.json> <ad=dosya>... : her müşteri için devirsizden farklı alanlar; ilk ad = yeni
import { readFileSync } from "node:fs";
const [ev, taban, ...L] = process.argv.slice(2); const T = JSON.parse(readFileSync(taban)); const S = L.map(x => { const [a, f] = x.split("="); return [a, JSON.parse(readFileSync(f))]; });
const nakit = l => { const m = {}; for (const x of l) { const [d, t, y] = x.split(" "); m[`${d} ${y}`] = (m[`${d} ${y}`] || 0) + Number(t); } return Object.entries(m).sort().join("|"); };
const norm = (x, v) => (v === undefined ? "yok" : x === "nf" ? nakit(v) : x === "nl" || x === "vt" ? nakit(v) : ev === "ikinci" && (x === "af" || x === "sec") ? v.map(z => z.replace(/^.* (?=[AB] \d|\d+$)/, "")).sort().join("|") : x === "kay" ? v.split(" ").filter(z => !/:0$/.test(z)).join(" ") : JSON.stringify(v));
const say = {}; const satir = [];
for (const [a, d] of S) for (const k in d.oku[ev]?.R || {}) {
  const t = T.oku[ev].R[k]; const y = d.oku[ev].R[k]; if (!t) continue;
  const f = Object.keys(t).filter(x => norm(x, t[x]) !== norm(x, y[x])); const red = JSON.stringify((T.log[k] || []).map(x => x.slice(0, 7))) !== JSON.stringify((d.log[k] || []).map(x => x.slice(0, 7)));
  if (red) f.push("RED"); for (const x of f) (say[x] ||= {})[a] = (say[x][a] || 0) + 1; if (f.length) satir.push([k, a, f]);
}
console.log("hesap taban", T.oku[ev].hesap, "mut", T.oku[ev].mut); for (const [a, d] of S) console.log(a, d.oku[ev]?.hesap, "mut", d.oku[ev]?.mut, "müşteri", Object.keys(d.oku[ev]?.R || {}).length);
console.table(say);
const by = {}; const k0 = v => Object.keys(by).find(k => by[k] === v); for (const [k, a, f] of satir) (by[k] ||= {})[a] = f; const ilk = S[0][0];
const ger = Object.entries(by).filter(([, v]) => (v[ilk] || []).some(x => S.slice(1).some(([a, d]) => d.oku[ev]?.R[k0(v, by)] && !(v[a] || []).includes(x)))); console.log("yenide farklı, başka birinde eşit:", ger.map(([k, v]) => `${k}{${Object.entries(v).map(([a, f]) => `${a}:${f.join("+")}`).join(" ; ")}}`).join("\n  "));
if (process.env.TUM) for (const [k, v] of Object.entries(by)) console.log(k, JSON.stringify(v));
