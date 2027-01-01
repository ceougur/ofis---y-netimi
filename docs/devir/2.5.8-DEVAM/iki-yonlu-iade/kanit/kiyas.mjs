// node kiyas.mjs <yeni ağaç> <eski ağaç> <karışım> <devir: yok|kilit|devir> <tohumlar> <adet> [boy] [aylik]
import { writeFileSync } from "node:fs";
const [yeniA, eskiA, karisim, devir, tohumlar, adet, boy = "8", aylik = ""] = process.argv.slice(2);
const Y = await import(`${yeniA}/test/fixtures/iki-yonlu-rastgele-258.mjs`), E = await import(`${eskiA}/test/fixtures/iki-yonlu-rastgele-258.mjs`);
const secim = { devirli: { yok: null, kilit: false, devir: true }[devir], kilit: Boolean(aylik) };
const T = { dizi: 0, okuma: 0, belge: 0, ikiYonOkuma: 0, ayniDogru: 0, ayniModelDegil: 0, düzelen: 0, BOZULAN: 0, belirsizYaklasan: 0, belirsizUZAKLASAN: 0, kartUstuYalnizYeni: 0, tekYonDegisen: 0, bakiyeFark: 0, modelBakiyeFark: 0, kartDegisen: 0, kartUstuYeni: 0, kartUstuEski: 0, kartOlculen: 0, gecikmisDegisen: 0, takvimDegisen: 0, s98siz: [0, 0, 0], modelsizIkiYon: [0, 0], modelsizTekYon: [0, 0], yanitFark: 0, karsilastirilmayan: 0, raporListeFark: 0, ayniIkiYonFazla: 0, gecikmisUstuYeni: 0, gecikmisUstuEski: 0, gec: [0, 0, 0, 0, 0], kartNet: [0, 0, 0, 0, 0] };
const yanitlar = {}; const ornek = { BOZULAN: [], belirsiz: [], ayniModelDegil: [], yanitFark: [], tekYonDegisen: [], kart: [], kartUstu: [], ikiYonFazla: [], ikiOkuma: [], modelsizIki: [], gecikmisUstu: [], gecBozulan: [], kartBozulan: [], gecAyni: [], kartAyni: [], gecikmis: [], takvim: [], bakiye: [] , duzelen: []};
const ekle = (ad, x) => { if (ornek[ad].length < 30) ornek[ad].push(x); };
for (const tohum of tohumlar.split(",").map(Number)) {
  const dizi = Y.diziler(tohum, Number(adet), { karisim, boy: Number(boy), vadeli: Boolean(process.env.VADELI) });
  const y = await Y.yurut({ dizi, ...secim }), e = await E.yurut({ dizi, ...secim });
  for (const no of Object.keys(y)) {
    T.dizi++;
    for (const r of y[no].yanit) { const k = r.replace(/\d[\d.,]* TL|[\d.]+,\d\d/g, "#").slice(0, 110); yanitlar[k] = (yanitlar[k] || 0) + 1; }
    if (y[no].yanit.join() !== e[no].yanit.join()) { T.yanitFark++; ekle("yanitFark", `t${tohum}#${no}\n  Y ${y[no].yanit.filter((r, i) => r !== e[no].yanit[i]).join(" | ")}\n  E ${e[no].yanit.filter((r, i) => r !== y[no].yanit[i]).join(" | ")}\n  ${y[no].okuma.at(-1).dokum}`); }
    let yFark=false;
    y[no].okuma.forEach((a, i) => {
      const b = e[no].okuma[i]; if (!b) return; if (a.dokum !== b.dokum) yFark = true; if (yFark) { T.karsilastirilmayan++; return; }
      T.okuma++; if (a.ikiYon) T.ikiYonOkuma++;
      const yer = `t${tohum}#${no} ${a.ad} bakiye ${a.bakiye}\n  ${a.dokum}\n  yeni ${a.belgeler.map(x => `#${x.no}:${x.program}`).join(" ")} kart ${a.kartlar} gec ${a.gecikmis} tak [${a.takvim}]\n  eski ${b.belgeler.map(x => `#${x.no}:${x.program}`).join(" ")} kart ${b.kartlar} gec ${b.gecikmis} tak [${b.takvim}]\n  model ${a.belgeler.map(x => `#${x.no}:${x.model}`).join(" ")}`;
      if (a.bakiye !== b.bakiye) { T.bakiyeFark++; ekle("bakiye", yer); } if (!a.modelsiz && a.bakiye !== a.modelBakiye) { T.modelBakiyeFark++; ekle("bakiye", yer); }
      if (a.kartlar.join() !== b.kartlar.join()) { T.kartDegisen++; ekle("kart", yer); }
      if (a.gecikmis !== b.gecikmis) { T.gecikmisDegisen++; ekle("gecikmis", yer); }
      if (a.takvim !== b.takvim) { T.takvimDegisen++; ekle("takvim", yer); }
      if (a.gecikmis > Math.max(0, a.bakiye) + 0.01) { T.gecikmisUstuYeni++; ekle("gecikmisUstu", yer); } if (b.gecikmis > Math.max(0, b.bakiye) + 0.01) T.gecikmisUstuEski++;
      // [aynı ve doğru, aynı ve modelden farklı, düzelen, BOZULAN, ikisi de modelden farklı ama değişen]
      const olc = (ad, yy, ee, m, e1, e2) => { const esit = (p, q) => Math.abs(p - q) < 0.02; const z = esit(yy, ee) ? (esit(yy, m) ? 0 : 1) : esit(yy, m) ? 2 : esit(ee, m) ? 3 : 4; T[ad][z]++; if (z === 1) ekle(e2, yer + ` ${m}`); if (z > 2) ekle(e1, yer + ` ${m}`); };
      olc("gec", a.gecikmis, b.gecikmis, a.modelGecikmis, "gecBozulan", "gecAyni");
      if (a.kartlar.length) olc("kartNet", a.kartlar.reduce((q, t) => q + t, 0), b.kartlar.reduce((q, t) => q + t, 0), a.modelKart, "kartBozulan", "kartAyni");
      const kartModel = a.belgeler.filter(x => x.kart).reduce((q, x) => q + x.model, 0); const top = l => l.reduce((q, t) => q + t, 0);
      if (a.kartlar.length) { T.kartOlculen++; if (top(a.kartlar) > kartModel + 0.01) { T.kartUstuYeni++; if (top(b.kartlar) <= kartModel + 0.01) { T.kartUstuYalnizYeni++; ekle("kartUstu", yer); } } if (top(b.kartlar) > kartModel + 0.01) T.kartUstuEski++; }
      a.belgeler.forEach((x, j) => {
        const z = b.belgeler[j]; if (x.program === null || z.program === null) { T.karsilastirilmayan++; return; }
        T.belge++; if (x.liste !== null && x.liste !== x.program) T.raporListeFark++;
        if (a.modelsiz) { const f = x.program !== z.program || a.kartlar.join() !== b.kartlar.join() || a.gecikmis !== b.gecikmis || a.takvim !== b.takvim; T[a.ikiYon ? "modelsizIkiYon" : "modelsizTekYon"][f ? 1 : 0]++; if (f) ekle(a.ikiYon ? "modelsizIki" : "tekYonDegisen", yer); return; }
        if (x.avanssiz !== x.model && [x.program, z.program].includes(x.avanssiz)) { // modelin ikinci okuması (S98 uygulanmadan): [aynı, düzelen, BOZULAN]
          const k = x.program === z.program ? 0 : x.program === x.avanssiz && z.program !== x.model ? 1 : x.program === x.avanssiz ? 3 : z.program === x.avanssiz && x.program !== x.model ? 2 : 4;
          if (k < 3) { T.s98siz[k]++; if (k === 2) ekle("BOZULAN", yer); return; }
          if (k === 3) { T.ikiOkuma = (T.ikiOkuma || 0) + 1; ekle("ikiOkuma", yer); return; }
        }
        if (x.program === z.program) { if (x.program === x.model) T.ayniDogru++; else { T.ayniModelDegil++; ekle("ayniModelDegil", yer); if (a.ikiYon && x.program > x.model) { T.ayniIkiYonFazla++; ekle("ikiYonFazla", yer); } } return; }
        if (!a.ikiYon) { T.tekYonDegisen++; ekle("tekYonDegisen", yer); }
        if (x.program === x.model) { T.düzelen++; ekle("duzelen", yer); } else if (z.program === x.model) { T.BOZULAN++; ekle("BOZULAN", yer); } else { const uzak = Math.abs(x.program - x.model) >= Math.abs(z.program - x.model); T[uzak ? "belirsizUZAKLASAN" : "belirsizYaklasan"]++; if (uzak) ekle("belirsiz", yer); }
      });
    });
  }
}
console.log(karisim, devir, tohumlar, adet, boy, aylik, JSON.stringify(T)); console.log("yanıtlar", JSON.stringify(yanitlar, null, 0));
const cikti = process.env.ORNEK; if (cikti) writeFileSync(cikti, Object.entries(ornek).map(([k, l]) => `==== ${k}\n${[...new Set(l)].join("\n\n")}`).join("\n"));
process.exit(0);
