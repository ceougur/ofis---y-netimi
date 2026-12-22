// İkinci devir: rastgele cariler + 2027 işlemleri + Ocak 2028 iadeleri → 2027→2028 devri; devirsiz ↔ iki kez devirli
import { writeFileSync } from "node:fs"; import { boot, rng, saat, surucu, devirYap } from "./ortak.mjs"; import { uret } from "./rastgele-uret.mjs";
const SEED = Number(process.env.SEED), N = Number(process.env.N), S = uret(SEED, N);
S.forEach((x, i) => { const R = rng(SEED * 77 + i), p = y => R() < y, sec = l => l[Math.floor(R() * l.length)];
  x.s.push({ g: "2027-11-01", t: "fatura", ad: "f3", qty: 3, fiyat: 300, ode: p(0.6) ? { tip: "taksit", n: 3, ilk: "2028-02-01" } : { tip: "acik", vade: "2028-01-20" } });
  if (p(0.6)) x.s.push({ g: "2027-12-10", t: "kayit", kind: "in", tutar: sec([300, 600, 1500]) });
  if (p(0.5)) x.s.push({ g: "2027-12-11", t: "kayit", kind: "debt", tutar: 1000 });
  if (p(0.8)) x.s.push({ g: "2028-01-02", t: "iade", ad: "r9", f: "f3", qty: sec([1, 2, 3]) });
  if (p(0.3)) x.s.push({ g: "2028-01-03", t: "iade", ad: "r8", f: "f1", qty: 1 }); });
async function kos(devret) {
  const sa = saat("2026-01-02"), side = await boot({ now: sa.now }), out = { devret, dur: "" };
  try { const company = (await side.api.post("/api/companies", { name: "DK" })).data.company.id, d = surucu(side.api, company), C = S.map(x => ({ ad: x.ad, f: {}, r: {}, log: [], oku: {} }));
    const gunler = [...new Set(S.flatMap(x => x.s.map(y => y.g)))].sort(); let sira = 0; const devirler = [["2027-01-05", "2026-12-31"], ["2028-01-05", "2027-12-31"]];
    const dev = async () => { const [g, K] = devirler[sira++]; sa.gun(g); for (const c of C) c.oku[`once${g}`] = await d.oku(c); if (!devret) return; const r = await devirYap(side.api, company, K); out.dur += `${K}: ${r.dur || "tamam"} | `; if (r.dur) throw new Error("DUR"); out.dur += `mutabakat ${await d.mutabakat()} | `; };
    for (const g of gunler) { while (sira < 2 && g > devirler[sira][0]) await dev(); sa.gun(g); for (let i = 0; i < S.length; i += 1) for (const a of S[i].s) if (a.g === g) C[i].log.push(await d.uygula(C[i], a, g)); }
    while (sira < 2) await dev();
    for (const g of ["2028-01-06", "2028-02-05", "2028-03-05", "2028-05-05"]) { sa.gun(g); for (const c of C) c.oku[g] = await d.oku(c); }
    return { ...out, C: C.map(({ ad, log, oku }) => ({ ad, log, oku })) };
  } catch (e) { out.dur += ` HATA ${e.message.slice(0, 1500)}`; return { ...out, C: [] }; } finally { await side.server.close(); }
}
const a = await kos(false), b = await kos(true); console.log("devirsiz", a.dur, "| devirli", b.dur); writeFileSync(process.env.OUT, JSON.stringify({ a, b }));
const n = {}; b.C.forEach((c, i) => { const z = a.C[i]; const al = o => [[o.bakiye, o.gb, o.ga, o.sup].join("/"), o.kart]; for (const [k, ix] of [["para", 0], ["kart", 1]]) { const f = Object.keys(z.oku).filter(g => g.startsWith("2028") && al(z.oku[g])[ix] !== al(c.oku[g])[ix]); (n[`${k} ${f.length ? "AYRI" : "aynı"}`] ??= []).push(c.ad); } if (JSON.stringify(z.log) !== JSON.stringify(c.log)) (n["adım yanıtı ayrı"] ??= []).push(c.ad); });
for (const k in n) console.log(k, n[k].length, n[k].slice(0, 25).join(" "));
