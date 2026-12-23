// denetle.mjs <yeni.json> [eski.json]: süzgeç / toplam denetimi ve eski ↔ yeni farkı
import { yukle, hucreKurus as h, kurus } from "./ortak.mjs";
const Y = yukle(process.argv[2]); let n = 0, kotu = 0; const bak = (ad, a, b) => { n += 1; if (JSON.stringify(a) !== JSON.stringify(b)) { kotu += 1; if (kotu < 25) console.log("FARK", ad, JSON.stringify(a).slice(0, 260), "|", JSON.stringify(b).slice(0, 260)); } };
const TIP = ["", "customer", "supplier", "other"], YAN = ["", "debtor", "creditor", "nonzero", "zero", "overdue"]; const top = a => a.reduce((s, v) => s + v, 0); const xl = v => (typeof v === "number" ? kurus(v) : h(v));
const say = {};
for (const t of TIP) for (const s of YAN) {
  const q = `type=${t}&side=${s}`; const r = Y[`admin /api/workspace/report-center/cari-listesi?${q}`].d; const l = Y[`admin /api/workspace/accounts?status=all&limit=5000&type=${t}&balance=${s || "all"}`].d;
  say[q] = r.total; const ek = l.accounts.filter(a => a.name).map(a => [a.name, kurus(a.overdue)]).sort();
  bak(`${q} sayı`, r.total, l.accounts.length); bak(`${q} ozet=ekran`, h(r.summary.at(-1)[1]), kurus(l.totals.overdue)); bak(`${q} toplam satır`, r.footer ? h(r.footer.at(-1)) || 0 : 0, top(ek.map(e => e[1])));
  const sat = r.rows.map(x => [x[1], h(x.at(-1)) || 0]).sort(); if (r.total <= 200) bak(`${q} satırlar`, sat, ek); else bak(`${q} ilk 200`, sat.every(([a, v]) => ek.some(e => e[0] === a && e[1] === v)), true);
  const X = Y[`xlsx ${q}`]; const bi = X.d.findIndex(x => x.includes("Cari No")); if (r.total) { const k = X.d[bi].indexOf("Gecikmiş Borç"); const govde = X.d.slice(bi + 1).filter(x => x[1] && ek.some(e => e[0] === x[1])).map(x => [x[1], xl(x[k]) || 0]).sort(); bak(`${q} xlsx satır`, govde, ek); const tt = X.d.find((x, i) => i > bi && x.includes("TOPLAM")); bak(`${q} xlsx toplam`, xl(tt?.[k]) || 0, top(ek.map(e => e[1]))); }
  else console.log("boş:", q, "xlsx", X.s, X.d.length, "pdf", Y[`pdf ${q}`].s, "footer", JSON.stringify(r.footer), "özet", JSON.stringify(r.summary.at(-1)));
  const P = Y[`pdf ${q}`].d; bak(`${q} pdf adı`, /Gecikmiş ?\n?Borç/.test(P) && !/Geciken/.test(P), true); if (r.total) bak(`${q} pdf bütün cariler`, l.accounts.filter(a => !P.replace(/\s+/g, " ").includes(a.name)).length, 0); bak(`${q} pdf toplam`, P.includes(r.summary.at(-1)[1]), true);
  if (s === "overdue") for (const k of Object.keys(Y).filter(k => k.startsWith("admin /api/workspace/overview/mizan?limit=5000&preset=") && k.endsWith(`&${q}`))) {
    const d = /preset=(\w+)/.exec(k)[1]; const hepsi = Y[k.replace("side=overdue", "side=")]; const m = Y[k]; const rm = Y[`admin /api/workspace/report-center/mizan?preset=${d}&${q}`];
    if (m.s !== 200) { if (!t) console.log("mizan", d, m.s, JSON.stringify(m.d).slice(0, 80)); continue; }
    const gec = new Set(ek.map(e => e[0])); const bek = hepsi.d.rows.map(x => x.name).filter(a => gec.has(a)).sort(); bak(`mizan ${d} ${q}`, m.d.rows.map(x => x.name).sort(), bek); bak(`mizan rapor ${d} ${q} sayı`, rm.d.total, bek.length); bak(`mizan ${d} ${q} toplam`, kurus(m.d.totals.closing), top(m.d.rows.map(x => kurus(x.closing))));
    if (!t) console.log(`mizan ${d}: gecikmişi olan ${gec.size}, mizanda ${bek.length}, dışarıda: ${[...gec].filter(a => !bek.includes(a)).slice(0, 6).join(", ")}`);
  }
}
console.log("sayılar", JSON.stringify(say)); console.log("denetim", n, "uyuşmayan", kotu);
if (process.argv[3]) { const E = yukle(process.argv[3]); const grup = {}; const duz = v => JSON.stringify(v, (k, x) => (/^(durationMs|generatedAt|elapsed|serverTime|token|csrf\w*|lastLogin\w*)$/.test(k) ? undefined : x));
  const yol = (a, b, p, o) => { if (o.length > 60) return; if (a && b && typeof a === "object" && typeof b === "object") { for (const k of new Set([...Object.keys(a), ...Object.keys(b)])) yol(a[k], b[k], `${p}.${k}`, o); } else if (a !== b) o.push(`${p}: ${JSON.stringify(b)?.slice(0, 90)} → ${JSON.stringify(a)?.slice(0, 90)}`); };
  const farkli = Object.keys(Y).filter(k => duz(Y[k]) !== duz(E[k])); for (const k of farkli) { const g = k.replace(/(type|side|preset|limit|balance)=[^&]*/g, "$1").slice(0, 110) + (/side=overdue/.test(k) ? " [overdue]" : ""); (grup[g] ||= []).push(k); }
  console.log("\nESKİ↔YENİ: okuma", Object.keys(Y).length, "eskide", Object.keys(E).length, "farklı", farkli.length); for (const [g, ks] of Object.entries(grup)) { const o = []; yol(Y[ks[0]], E[ks[0]], "", o); console.log(`- ${g} ×${ks.length} :: ${o.slice(0, 4).join(" ; ").slice(0, 330)}`); }
  const dur = {}; for (const k of Object.keys(Y)) { const rol = k.split(" ")[0]; if (Y[k].s !== E[k]?.s) console.log("DURUM FARKI", k, E[k]?.s, Y[k].s); if (["admin", "muhasebe", "avukat", "personel"].includes(rol) && /cari-listesi$|companies\/report|overview$|mizan\?side=overdue$/.test(k)) (dur[rol] ||= []).push(`${k.split("/").slice(-2).join("/")}=${E[k].s}/${Y[k].s}`); } console.log(JSON.stringify(dur, null, 1)); }
