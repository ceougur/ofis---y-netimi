import { readFileSync } from "node:fs"; const [ad, alanlar, ...gunler] = process.argv.slice(2);
const o = t => { try { return JSON.parse(readFileSync(`r-${ad}-${t}.json`)); } catch { return null; } }; const R = { ikiz: o("ni"), yeni: o("nd"), eski: o("od"), eskiIkiz: o("oi") };
const g = JSON.parse(readFileSync(`g-${ad}.json`));
for (const no of Object.keys(g.hucreler)) { console.log(`C${no}: ${g.hucreler[no].map(i => `${i.gun.slice(5)} ${i.tur}${i.yon ? ":" + i.yon : ""} ${i.tutar ?? ""}${i.ref ? "→" + i.ref : ""}`).join(" · ")}`); 
 const yan = Object.entries(R).filter(([, r]) => r?.iz[no]).map(([k, r]) => `${k}:${r.iz[no].filter(([y]) => y !== "tamam").map(([y]) => y).join("|")}`); if (yan.some(x => !x.endsWith(":"))) console.log("   yanit", yan.join("  "));
 for (const gun of gunler) for (const al of alanlar.split(",")) { const v = Object.entries(R).map(([k, r]) => { const e = r?.ekran[gun]; return [k, e ? JSON.stringify(e.cari[no]?.[al] ?? e.ek[no]?.[al]) : "-"]; }); const f = v[0][1] !== v[1][1]; console.log(`   ${gun} ${al}${f ? "  <<<< FARK" : ""}`); if (f || process.env.HEPSI) for (const [k, x] of v) console.log(`       ${k.padEnd(9)} ${String(x).slice(0, 500)}`); } }
