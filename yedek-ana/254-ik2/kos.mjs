// node kos.mjs <yeni|eski|s253> <devirli|ikiz> <tohum> <adet> <kart sayısı|0=2> <çıktı.json> [ek: ikinci (2028 devri), eskidevir (253'le devret, <kod>la oku)]
import { writeFileSync } from "node:fs";
import { ac, bitir, devret, yenileBaslat, YENI, geciciKlasor, gorunum, islemler, saat, temizle } from "./ortak.mjs";
import { cariUret, uygula } from "./uret.mjs";
const [kod, tur, T, N, K, cikti, ek = ""] = process.argv.slice(2);
const { geriAl } = await import(YENI + "/test/fixtures/devir-d4c1-ortak.mjs");
const yenile = async (api, company, n) => { for (let i = 0; i < n; i += 1) { const r = await bitir(api, await yenileBaslat(api, company)); if (r.state !== "done") throw new Error("yenile " + JSON.stringify(r.nedenler || r).slice(0, 2500)); } };
const s = saat("2026-01-02"); const kok = geciciKlasor();
const O = Array.from({ length: Number(N) }, (_, i) => cariUret(Number(T), i, { kartSayisi: Number(K) || 2, supheliOran: Number(process.env.SUP || 0.3) }));
if (process.env.TEK) { const t = process.env.TEK.split(",").map(Number); O.splice(0, O.length, ...O.filter((_, i) => t.includes(i))); }
const OKU = ["2027-01-05", "2027-01-20", "2027-02-20", "2027-04-21", ...(ek.includes("ikinci") ? ["2028-01-05", "2028-02-20"] : [])];
let side = await ac(ek.includes("eskidevir") ? "s253" : kod, kok, s.now);
const sonuc = { adim: {}, oku: {}, mutabakat: {} };
try {
  const company = (await side.api.post("/api/companies", { name: "Fuzz" })).data.company.id;
  let p = islemler(side.api, company);
  s.gun("2026-12-01"); for (const o of O) o.C = await p.cari(o.ad);
  const gunler = [...new Set([...O.flatMap(o => o.adim.map(a => a.gun)), ...OKU])].sort();
  for (const gun of gunler) {
    s.gun(gun);
    if (gun === "2027-01-05") { if (tur === "devirli") await devret(side.api, company, "2026-12-31"); for (const o of O) o.od = [];
      if (ek.includes("eskidevir") && kod !== "s253") { await side.kapat(); side = await ac(kod, kok, s.now); p = islemler(side.api, company); } }
    if (gun === "2027-01-05" && tur === "devirli") {
      if (ek.includes("gerial")) { const g = await geriAl(side.api, { company, code: "002" }); console.log("geri al", JSON.stringify(g).slice(0, 160)); await devret(side.api, company, "2026-12-31"); }
      if (ek.includes("yenileonce")) await yenile(side.api, company, 2);
    }
    if (gun === "2027-01-20" && tur === "devirli" && ek.includes("yenilesonra")) await yenile(side.api, company, 2);
    if (gun === "2028-01-05" && tur === "devirli") await devret(side.api, company, "2027-12-31");
    for (const o of O) for (const a of o.adim) if (a.gun === gun) { if (gun > "2027-01-05") o.yeniOd = 1; (sonuc.adim[o.ad] ||= []).push(`${gun} ${a.op} ${await uygula(p, o, a)}`); }
    if (OKU.includes(gun)) { sonuc.oku[gun] = await gorunum(p, O); const m = await p.ok("mutabakat", side.api.get(p.w("ledger/integrity"))); sonuc.mutabakat[gun] = m.ok === true ? "ok" : JSON.stringify(m.checks.filter(c => c.ok === false)).slice(0, 1500); }
  }
  sonuc.meta = Object.fromEntries(O.map(o => [o.ad, { dokun: o.dokun, et: o.et, adim: o.adim }]));
  writeFileSync(cikti, JSON.stringify(sonuc));
  console.log("TAMAM", kod, tur, T, JSON.stringify(sonuc.mutabakat).slice(0, 300));
} catch (e) { console.log("HATA", kod, tur, T, e.stack.slice(0, 2500)); process.exitCode = 1; } finally { await side.kapat().catch(() => {}); temizle(kok); }
