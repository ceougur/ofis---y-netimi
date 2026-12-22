// 600 rastgele cari: dkr/r<tohum>-<etiket>.json (yeni) ↔ dk-d1b/cikti/r<tohum>-eski.json. ETIKET=t2 node dkr-toplam.mjs — toplam.mjs'nin ölçüsü, iki önceki sonuçla (yeni kodun ilk turu) yan yana
import { readFileSync } from "node:fs"; const G = ["2027-01-12", "2027-02-05", "2027-03-05", "2027-05-05"], E = process.env.ETIKET || "t2", C = "/root/destek-ortam/ana-yk/para254-tmp/dkr", D = "/root/destek-ortam/dk-d1b/cikti";
const al = o => ({ para: [o.bakiye, o.gb, o.ga, o.sup].join("/"), kart: o.kart.split(" ").map(k => k.split("/").slice(0, 4).join("/")).join(" "), acik: JSON.stringify(o.acik.map(r => (Array.isArray(r) ? r : Object.values(r)).map(x => (typeof x === "object" && x ? x.value ?? x.text ?? "" : x)).join("|")).sort()) });
const say = { ilk: {}, ikinci: {} }; let N = 0; const alis = {};
for (const s of [1, 2, 3, 5, 6, 7, 8, 9, 10, 11]) {
  const old = JSON.parse(readFileSync(`${D}/r${s}-eski.json`));
  for (const [tur, yol] of [["ilk", `${D}/r${s}-yeni.json`], ["ikinci", `${C}/r${s}-${E}.json`]]) {
    const Y = JSON.parse(readFileSync(yol)); if (Y.devirli.dur || Y.devirli.mutabakat !== "TAMAM" || Y.devirsiz.mutabakat !== "TAMAM") console.log("DİKKAT", yol, Y.devirli.dur, Y.devirli.mutabakat);
    Y.devirsiz.C.forEach((c, i) => { if (tur === "ikinci") N += 1; const d = Y.devirli.C[i], es = old.devirsiz.C[i], e = old.devirli.C[i];
      if (tur === "ikinci" && G.some(g => JSON.stringify(al(c.oku[g])) !== JSON.stringify(al(es.oku[g])))) (say.ikinci["DEVİRSİZ eski ≠ yeni"] ??= []).push(c.ad);
      for (const k of ["para", "kart", "acik"]) { const y = G.every(g => al(c.oku[g])[k] === al(d.oku[g])[k]), o = G.every(g => al(es.oku[g])[k] === al(e.oku[g])[k]);
        const ad = `${k} ${y ? (o ? "aynı-aynı" : "DÜZELEN") : o ? "GERİLEME" : "ikisinde ayrı"}`; (say[tur][ad] ??= []).push(c.ad); } });
  }
}
console.log("cari", N); for (const ad of [...new Set([...Object.keys(say.ilk), ...Object.keys(say.ikinci)])].sort()) { const a = say.ilk[ad] || [], b = say.ikinci[ad] || []; console.log(ad.padEnd(24), "ilk tur", String(a.length).padStart(4), "· ikinci tur", String(b.length).padStart(4), /aynı-aynı/.test(ad) ? "" : b.slice(0, 24).join(" ")); }
