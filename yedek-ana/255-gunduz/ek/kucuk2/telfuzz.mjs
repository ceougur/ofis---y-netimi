import path from "node:path"; import vm from "node:vm"; import { readFileSync } from "node:fs";
const oku = async kok => {
  const { waNumber } = await import(path.join(kok, "server/lib/whatsapp/alici.mjs"));
  const parca = (yol, bas, son, d) => { const m = readFileSync(path.join(kok, yol), "utf8"); const a = m.indexOf(bas), b = m.indexOf(son, a); if (a < 0 || b < 0) throw new Error(bas); return vm.runInNewContext(`"use strict";(()=>{const HOF={};${m.slice(a, b)}\nreturn {${d.join(",")}}})()`); };
  const { extractPhones } = parca("client/assets/hof-workspace.js", "  const turkishPhone = ", "  const openWhatsApp = ", ["extractPhones"]);
  const { numaraOku } = parca("client/assets/hof-doc-share.js", "/* MI2-NUMARA-BASLA */", "/* MI2-NUMARA-BITIS */", ["numaraOku"]);
  return { k: y => [...extractPhones(y)].join(","), p: y => [...extractPhones(y, { strict: true })].join(","), b: y => numaraOku(y).no || "", s: y => { const r = waNumber(y); return r.valid ? r.wa : ""; } };
};
const Y = await oku(process.argv[2]), E = await oku(process.argv[3]);
let sd = 7; const rnd = n => { sd = (sd * 1103515245 + 12345) % 2147483648; return Math.floor(sd / 65536) % n; }; const pick = a => a[rnd(a.length)];
const NUM = [["49", "1512", "3456789"], ["44", "7500", "123456"], ["90", "500", "1112233"], ["90", "532", "111", "22", "33"], ["33", "6", "12", "34", "56", "78"], ["1", "505", "1234567"], ["593", "987", "654321"], ["7", "912", "3456789"], ["994", "50", "1234567"], ["31", "6", "12345678"]];
let a = 0, fa = [], b = 0, fb = [], u = 0, fu = {};
for (let i = 0; i < 40000; i++) {
  const n = pick(NUM); const on = pick(["", "", "Tel: ", "0500 111 22 33 / ", "Ali "]); const art = pick([" ", "", "  ", " / ", " Ali", " 3+1", ", 0532 444 55 66"]);
  const g1 = pick(["", " ", "  "]), g2 = pick(["", " ", "  ", "-", " - "]); const rest = n.slice(1).join(pick([" ", "-", ".", ""])); const bas = pick(["+", "+", "00", "+ ", "(+"]); const kap = bas === "(+" ? ")" : "";
  const zli = `${on}${bas}${n[0]}${kap}${g1}(0)${g2}${rest}${art}`, sade = `${on}${bas}${n[0]}${kap} ${rest}${art}`;
  // (1) sade yazılışta fark yok
  a++; for (const k of "kpbs") if (Y[k](sade) !== E[k](sade)) fa.push([k, sade, E[k](sade), Y[k](sade)]);
  // (2) (0)'lı = sade
  b++; for (const k of "kpbs") if (Y[k](zli) !== Y[k](sade)) fb.push([k, zli, Y[k](zli), Y[k](sade)]);
}
console.log("sade eski=yeni", a, "fark", fa.length, fa.slice(0, 5)); console.log("(0)'lı = sade", b, "fark", fb.length); const g = {}; for (const f of fb) (g[f[0]] ||= []).push(f); for (const k in g) console.log(k, g[k].length, JSON.stringify(g[k].slice(0, 12), null, 0));
