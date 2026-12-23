// node kiyas.mjs <önek>  → cikti/<önek>-{ikiz,yeni,eski,s253}.json karşılaştırması
import { existsSync, readFileSync } from "node:fs";
const onekler = process.argv.slice(2);
const top = {}; const say = (k, n = 1) => { top[k] = (top[k] || 0) + n; };
const ornek = {};
const ALAN = ["bakiye", "gec", "gecAdet", "gecGun", "supheli", "kartKalan", "tak", "kart", "acikFat", "yas", "geciken", "vade", "kartRap", "liste", "takvim", "akis", "vt", "wa"];
const nrm = (alan, v) => { let s = JSON.stringify(v ?? null); if (alan === "wa" && v) s = JSON.stringify([v[0], v[1], v[2]]); return s; };
for (const on of onekler) {
  const oku = ad => { const f = `/root/destek-ortam/254-hazirlik/dalga2/ikikart/dk2/cikti/${on}-${ad}.json`; return existsSync(f) ? JSON.parse(readFileSync(f, "utf8")) : null; };
  const [ikiz, yeni, eski, s253] = ["ikiz", "yeni", "eski", "s253"].map(oku);
  if (!yeni || !ikiz) { console.log(on, "eksik"); continue; }
  for (const [ad, m] of Object.entries(ikiz.meta)) {
    say("cari"); say(m.dokun ? "dokunulmuş" : "dokunulmamış");
    if (JSON.stringify(ikiz.adim[ad]) !== JSON.stringify(yeni.adim[ad])) { say("ADIM FARKI yeni"); (ornek["ADIM"] ||= []).push(`${ad} ${ikiz.adim[ad].filter((x, i) => x !== yeni.adim[ad][i]).join(";")} ↔ ${yeni.adim[ad].filter((x, i) => x !== ikiz.adim[ad][i]).join(";")}`); }
    for (const gun of Object.keys(ikiz.oku)) { const TAM = ["bakiye", "gec", "gecAdet", "gecGun", "supheli", "kartKalan", "tak", "acikFat", "yas", "geciken", "vade", "liste", "akis", "vt"]; const d = k => k ? TAM.filter(a => nrm(a, k.oku[gun].cari[ad][a]) !== nrm(a, ikiz.oku[gun].cari[ad][a])) : null; const [dy, de, ds] = [d(yeni), d(eski), d(s253)]; const c = m.et.includes("supheli") ? "ş" : "-";
      say(`TAM hâl: yeni ${dy.length ? "farklı" : "eşit"}${de ? ` / eski ${de.length ? "farklı" : "eşit"}` : ""}${ds ? ` / 253 ${ds.length ? "farklı" : "eşit"}` : ""} ${c}`);
      if (dy.length && de && !de.length) (ornek[`TAMGER eski eşit yeni farklı ${c}`] ||= []).push(`${ad} ${gun}`); if (dy.length && ds && !ds.length) (ornek[`TAMGER 253 eşit yeni farklı ${c}`] ||= []).push(`${ad} ${gun}`);
      if (dy.length && de && dy.length > de.length) (ornek[`DAHA ÇOK FARK ${c}`] ||= []).push(`${ad} ${gun}`); }
    for (const gun of Object.keys(ikiz.oku)) for (const alan of ALAN) {
      const v = k => (k?.oku[gun] ? nrm(alan, k.oku[gun].cari[ad]?.[alan]) : undefined);
      const [i, y, e, s] = [v(ikiz), v(yeni), v(eski), v(s253)];
      const sup = m.et.includes("supheli") ? "ş" : "-"; const dk = m.dokun ? "D" : "d0";
      if (y !== i) say(`yeni≠ikiz ${alan} ${dk}${sup}`);
      if (e !== undefined && e !== i) say(`eski≠ikiz ${alan} ${dk}${sup}`);
      if (e !== undefined && e === i && y !== i) { say(`GERİLEME ${alan} ${dk}${sup}`); (ornek[`GER ${alan} ${dk}${sup}`] ||= []).push(`${ad} ${gun}`); }
      if (s !== undefined && s === i && y !== i) { say(`253'e göre GERİLEME ${alan} ${dk}${sup}`); (ornek[`GER253 ${alan} ${dk}${sup}`] ||= []).push(`${ad} ${gun}`); }
      if (e !== undefined && y !== e && !m.dokun) { say(`DOKUNULMAMIŞ yeni≠eski ${alan} ${sup}`); (ornek[`DOK ${alan} ${sup}`] ||= []).push(`${ad} ${gun}`); }
      if (e !== undefined && y === i && e !== i) say(`düzelen ${alan}`);
      if (y !== i && ["bakiye", "gec", "kartKalan"].includes(alan) && !m.et.includes("supheli")) (ornek[`KALAN ${alan} ${dk}`] ||= []).push(`${ad} ${gun}`);
    }
  }
  for (const [k, x] of Object.entries({ ikiz, yeni, eski, s253 })) if (x) for (const [g, r] of Object.entries(x.mutabakat)) if (r !== "ok") console.log("MUTABAKAT", on, k, g, r.slice(0, 400));
}
for (const k of Object.keys(top).sort()) if (process.env.AYR || !/^(eski≠|yeni≠|düzelen)/.test(k)) console.log(k, top[k]);
for (const [k, l] of Object.entries(ornek)) console.log("örnek", k, l.length, [...new Set(l.map(x => x.split(" 2027")[0].split(" 2028")[0]))].slice(0, 8).join(" ; "));
