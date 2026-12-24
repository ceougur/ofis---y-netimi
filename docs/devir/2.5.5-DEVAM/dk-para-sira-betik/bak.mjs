import { readFileSync } from "node:fs";
const [d, no, n = 3, alan = ""] = process.argv.slice(2);
const s = JSON.parse(readFileSync(`/root/destek-ortam/dk-para-sira/b/${d}`));
console.log(`C${no} ${s.tipler[no]}`);
for (const [x, i] of s.hucreler[no].entries()) { const { no: q, gun, tarih, tur, ...r } = i; console.log(`  ${x} #${q} ${gun}${tarih && tarih !== gun ? `(${tarih})` : ""} ${tur} ${JSON.stringify(r)}`); }
const fark = (a, b, y = "") => { if (JSON.stringify(a) === JSON.stringify(b)) return []; if (a && b && typeof a === "object" && typeof b === "object") return [...new Set([...Object.keys(a), ...Object.keys(b)])].flatMap(k => fark(a[k], b[k], `${y}.${k}`)); return [`${y}: ${JSON.stringify(a)} ≠ ${JSON.stringify(b)}`]; };
const p = x => { try { return JSON.parse(x); } catch { return x; } };
for (const f of s.fark.filter(f => f.no === no && (!alan || f.alan === alan)).slice(0, Number(n))) console.log(`  >> ${f.yer} ${f.alan}: ${fark(p(f.a), p(f.b)).slice(0, 8).join("\n        ").slice(0, 900)}${f.eski !== undefined ? `\n      eski devirli ↔ ikiz: ${f.eskiAyni ? 'yeniyle AYNI' : fark(p(f.a), p(f.eski)).filter(x => !x.includes('cariden')).slice(0, 6).join(' | ').slice(0, 500) || 'eskide FARK YOK'}` : ''}`);
