// Ölçü 4: devirli = devirsiz (kilitli yıl). argv: ağaç tohum adet ayar göster
import { kur, yurut, kisa, yalin } from "./lib.mjs"; import { uret } from "./gen.mjs";
const [, , tree, s0, n, ayar = "{}", goster = "3"] = process.argv; const A = await kur(tree); const ay = JSON.parse(ayar);
const H = {}; for (let s = +s0; s < +s0 + +n; s++) { H[s] = uret(s, ay).filter(o => !(o[1] === "mahsup" && o[0] >= "2027-01-01")).map(o => (o[0] >= "2027-01-01" && o[0] <= "2027-01-05" ? ["2027-01-06", ...o.slice(1)] : o));
  if (ay.geri) { const l = H[s].filter(o => o[0] > "2027-01-05" && /^e\d/.test(o[2])); const x = l[0]; const y = { iade: "iptal", indirim: "eSil", tahsilat: "eSil", alacak: "eSil", karttan: "kSil" }[x?.[1]]; if (y) H[s].push([H[s].at(-1)[0], y, x[2]]); } }
const okuma = ["2027-01-20", "2027-02-20", "2027-04-15", "2027-06-30"];
const a = await yurut(A, { hucreler: H, okuma, kilit: true }), b = await yurut(A, { hucreler: H, okuma, devirli: true });
let top = 0, red = 0; const orn = [], rl = {};
const cik = d => JSON.stringify([d.bak, d.gec, d.kartlar.map(k => [k.st, k.top, k.al, k.iad, k.ind, k.not, k.alis, k.kal, k.it, process.env.SINIR ? k.sinir ?? k.kal : 0])]);
for (const s of Object.keys(H)) { top++; const f = l => l.map(x => x.replace(/^\d+:/, "").replace(/\d+[.,\d]*/g, "#").slice(0, 150)).join("|"); if (f(a[s].log) !== f(b[s].log)) { const k = "D- " + f(a[s].log) + "  D+ " + f(b[s].log); (rl[k] ||= []).push(s); red++; continue; } const g = okuma.find(g => cik(a[s][g]) !== cik(b[s][g])); if (g) orn.push([s, g]); }
console.log({ top, fark: orn.length, retFarki: red }, a.MUT || "ok", b.MUT || "ok"); for (const [k, v] of Object.entries(rl).slice(0, 12)) console.log(v.join(","), k.slice(0, 500));
console.log(orn.map(x => x[0]).join(",")); orn.sort((x, y) => H[x[0]].length - H[y[0]].length);
for (const [s, g] of orn.slice(0, +goster)) console.log(s, JSON.stringify(H[s]), a[s].log.join(";").slice(0, 200), "\n  ", g, "devirsiz", kisa(a[s][g]), "\n  ", g, "devirli ", kisa(b[s][g]));
