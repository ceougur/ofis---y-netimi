// karsilastir.mjs <yeni.json> <eski.json> : üç küme
import { readFileSync } from "node:fs";
const [Y, E] = process.argv.slice(2, 4).map(f => JSON.parse(readFileSync(f))); const AY = process.env.AYRINTI || "";
const GUN = ["2027-01-12", "2027-02-05", "2027-03-05", "2027-05-05"];
const acikN = rows => rows.map(r => { const v = Array.isArray(r) ? r : r.cells || Object.values(r); return v.map(x => (typeof x === "object" && x ? x.value ?? x.text ?? "" : x)).join("|"); }).sort();
const alan = o => ({ para: [o.bakiye, o.gb, o.ga, o.sup].join("/"), kart: o.kart, kartK: o.kart.split(" ").map(k => k.split("/").slice(0, 4).join("/")).join(" "), acik: acikN(o.acik).join("\n") });
console.log("devir yeni:", Y.devirli.dur || "tamam", "| eski:", E.devirli.dur || "tamam", "| ayırma", Y.devirli.ayirma, E.devirli.ayirma);
console.log("mutabakat yeni:", Y.devirsiz.mutabakat, Y.devirli.mutabakatHemen, Y.devirli.mutabakat, "| eski:", E.devirsiz.mutabakat, E.devirli.mutabakatHemen, E.devirli.mutabakat);
const n = {}; const say = (k, c) => ((n[k] ??= []).push(c));
Y.devirsiz.C.forEach((c, i) => {
  const eS = E.devirsiz.C[i], yD = Y.devirli.C[i], eD = E.devirli.C[i];
  const farkS = GUN.some(g => JSON.stringify(alan(c.oku[g])) !== JSON.stringify(alan(eS.oku[g]))); if (farkS) say("DEVIRSIZ eski≠yeni", c.ad);
  if (JSON.stringify(c.log) !== JSON.stringify(yD.log)) say("adım yanıtı devirsiz≠devirli (yeni)", c.ad);
  if (JSON.stringify(eD.log) !== JSON.stringify(yD.log)) say("adım yanıtı devirli eski≠yeni", c.ad);
  const iadeli = c.log.some(l => /^2027-01-0[1-4] iade: ok/.test(l));
  if (!iadeli && JSON.stringify(yD.devir) !== JSON.stringify(eD.devir)) say("İADESİZ plan farkı", c.ad);
  if (iadeli) say("ocak iadeli", c.ad);
  const alisli = c.log.some(l => l.includes("ALIS")) || Y.alisli?.[i];
  for (const k of ["para", "kart", "kartK", "acik"]) {
    const y = GUN.every(g => alan(c.oku[g])[k] === alan(yD.oku[g])[k]), e = GUN.every(g => alan(eS.oku[g])[k] === alan(eD.oku[g])[k]);
    say(`${k}: ${y ? (e ? "ikisinde aynı" : "DÜZELEN") : e ? "GERİLEME" : JSON.stringify(GUN.map(g => alan(yD.oku[g])[k])) === JSON.stringify(GUN.map(g => alan(eD.oku[g])[k])) ? "ikisinde ayrı (aynı değer)" : "ikisinde ayrı (değer değişti)"}`, c.ad);
  }
});
for (const k of Object.keys(n).sort()) console.log(k, n[k].length, /aynı$|iadeli/.test(k) ? "" : n[k].slice(0, 14).join(" "));
for (const ad of AY.split(",").filter(Boolean)) {
  const f = (x) => x.C.find(c => c.ad === ad), a = f(Y.devirsiz), b = f(Y.devirli), c = f(E.devirli); console.log("\n==", ad); console.log(a.log.join("\n")); console.log("adım devirli:", b.log.filter((l, i) => l !== a.log[i]).join(" ; "));
  console.log("devir yeni", b.devir, "\ndevir eski", c.devir);
  for (const g of GUN) for (const k of (process.env.ALAN || "para,kart").split(",")) console.log(g, k, "\n  devirsiz", alan(a.oku[g])[k], "\n  yeni    ", alan(b.oku[g])[k], "\n  eski    ", alan(c.oku[g])[k]);
}
