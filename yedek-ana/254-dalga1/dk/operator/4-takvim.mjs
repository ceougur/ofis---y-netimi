import fs from "node:fs"; await import("/root/destek-ortam/dk-operator/site/web/assets/admin-kurallar.js"); const K = globalThis.OperatorKurallari;
let f = 0, n = 0, giz = 0, old = 0, grup = 0; const d = JSON.parse(fs.readFileSync(process.argv[2], "utf8"));
const bic = s => s.map(r => [r.events.map(e => e.id).sort((a, b) => a - b), r.first, r.last, r.older]);
const esit = s => JSON.stringify([...s].sort((a, b) => (a[1] < b[1] ? 1 : a[1] > b[1] ? -1 : JSON.stringify(a) < JSON.stringify(b) ? -1 : 1)));
for (const v of d) { const now = new Date(v.now); for (const [w, b] of [[true, v.pen], [false, v.tam]]) { n++; const o = bic(K.groupEvents(v.ev, { now, window: w })); if (o.some((x, i) => i && x[1] > o[i - 1][1])) { f++; console.log("SIRA", v.now); } if (esit(o) !== esit(b)) { if (f++ < 3) console.log("FARK", v.now, w, esit(o).slice(0, 500), "\nBEK", esit(b).slice(0, 500)); } old += o.filter(x => x[3]).length; grup += o.filter(x => x[0].length > 1).length; }
  for (const [it, g] of v.ins) { n++; giz += g; if (K.isHiddenTrial(it, now) !== g) { if (f++ < 6) console.log("GİZ", v.now, JSON.stringify(it), g); } } }
console.log(process.env.TZ, "karşılaştırma", n, "fark", f, "| gizli", giz, "older", old, "çoklu grup", grup);
