// Ölçü 1, 2 ve döküm, rastgele diziler. argv: ağaç, ilk tohum, adet, devirli(0/1), ayar(JSON)
import { kur, yurut, kisa } from "./lib.mjs"; import { uret } from "./gen.mjs";
const [, , tree, s0, n, dev = "0", ayar = "{}"] = process.argv; const A = await kur(tree); const ay = JSON.parse(ayar);
const H = {}; for (let s = +s0; s < +s0 + +n; s++) H[s] = uret(s, ay);
const okuma = ["2026-12-15", "2027-01-20", "2027-02-20", "2027-04-15", "2027-06-30"];
const r = await yurut(A, { hucreler: H, okuma, devirli: dev === "1" });
let say = {}; const ornek = {}; let logs = {};
const ek = (k, s, g) => { say[k] = (say[k] || 0) + 1; (ornek[k] ||= []).push([s, g]); };
for (const s of Object.keys(H)) {
  for (const l of r[s].log) { const k = l.replace(/^\d+:/, "").replace(/\d+[.,\d]*/g, "#").slice(0, 200); logs[k] = (logs[k] || 0) + 1; }
  for (const g of okuma) {
    const d = r[s][g]; const top = d.kartlar.reduce((q, k) => q + (k.st === "closed" ? 0 : k.kal || 0), 0);
    const para = H[s].filter((o, i) => o[0] <= g && !r[s].log.some(l => l.startsWith(i + ":"))).reduce((q, o) => q + (o[1] === "tahsilat" ? o[3] : o[1] === "karttan" ? o[4] : 0), 0) * 100;
    const al = d.kartlar.reduce((q, k) => q + (k.al || 0), 0);
    if (top !== Math.max(0, d.bak)) { ek(top > d.bak ? "kart>borç" : "kart<borç", s, g); }
    if (al > para) ek("alınan>para", s, g);
    for (const k of d.kartlar) if (!k.yok && k.al + k.iad + k.not + k.alis + k.kal !== k.top) ek("döküm", s, g);
    if (d.kartlar.every(k => !k.yok && k.it.reduce((q, i) => q + i[1], 0) === k.top)) { const o = d.kartlar.reduce((q, k) => q + k.it.filter(i => i[0] < g).reduce((a, i) => a + i[2], 0), 0); if (o !== d.gec) ek("gecikmiş≠taksitler", s, g); }
    const ind = H[s].filter((o, i) => o[0] <= g && o[1] === "indirim" && !r[s].log.some(l => l.startsWith(i + ":"))).reduce((q, o) => q + o[4], 0) * 100; const gi = d.kartlar.reduce((q, k) => q + (k.ind || 0), 0);
    if (gi !== ind) ek("indirim≠yazılan", s, g);
  }
}
console.log(say, "MUT", r.MUT || "ok"); console.log(logs);
for (const [k, l] of Object.entries(ornek)) { const ss = [...new Set(l.map(x => x[0]))]; console.log("=====", k, "hücre", ss.length, ss.slice(0, 40).join(",")); ss.sort((a, b) => H[a].length - H[b].length); for (const s of ss.slice(0, 2)) { const g = l.find(x => x[0] === s)[1]; console.log(s, JSON.stringify(H[s])); console.log("   LOG", r[s].log.join(" ; ").slice(0, 300)); console.log("  ", g, kisa(r[s][g])); } }
