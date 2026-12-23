// node c.mjs <yeni|eski|s253> <devirli|ikiz> <çıktı> [eskidevir] — A4: şüpheli pay AÇIKKEN kart devirden sonra öne alınınca Gecikmiş
import { writeFileSync } from "node:fs";
import { ac, devret, geciciKlasor, gorunum, islemler, saat, temizle } from "./ortak.mjs";
import { uygula } from "./uret.mjs";
const [kod, tur, cikti, ek = ""] = process.argv.slice(2);
const kart = (i, gun, count, ilk, toplam) => ({ gun, op: "kart", i, t: "elle", count, ilk, toplam, ay: 1 });
const sup = (gun, tutar) => ({ gun, op: "supheli", tutar }); const inn = (gun, tutar) => ({ gun, op: "in", tutar });
const dagit = (gun, i, count, ilk) => ({ gun, op: "dagit", i, count, ilk, ay: 1 });
const kt = (gun, i, tutar) => ({ gun, op: "karttan", i, tutar }); const tut = (gun, i, sira, tutar) => ({ gun, op: "tutar", i, sira, tutar });
const A = kart(0, "2026-12-01", 2, "2027-03-10", 600), B = { ...kart(1, "2026-12-03", 4, "2027-01-05", 1200), ay: 2 }; const G = "2027-01-11";
const H = {
  D0: [A, kt("2026-12-02", 0, 350), B, inn("2026-12-04", 100)],
  D1: [A, kt("2026-12-02", 0, 350), B, inn("2026-12-04", 100), tut(G, 0, 1, 200)],
  D2: [A, B, inn("2026-12-04", 100), tut(G, 0, 1, 200)],
  D3: [A, kt("2026-12-02", 0, 350), B, inn("2026-12-04", 100), { gun: G, op: "sil", i: 0, sira: 1 }],
  D4: [A, kt("2026-12-02", 0, 350), B, inn("2026-12-04", 100), { gun: G, op: "not", i: 0, sira: 1 }],
  D5: [A, kt("2026-12-02", 0, 350), B, inn("2026-12-04", 100), tut(G, 1, 3, 200)],
  D6: [A, kt("2026-12-02", 0, 350), B, tut(G, 0, 1, 200)],
  D7: [A, kt("2026-12-02", 0, 100), B, inn("2026-12-04", 100), tut(G, 0, 1, 200)],
};
const s = saat("2026-01-02"); const kok = geciciKlasor(); const O = Object.entries(H).map(([ad, adim]) => ({ ad: `Cari ${ad}x`, adim, k: [], f: [], od: [], yeniOd: 1 }));
let side = await ac(ek ? "s253" : kod, kok, s.now); const son = { adim: {}, oku: {}, mutabakat: {}, meta: {} };
try {
  const company = (await side.api.post("/api/companies", { name: "C" })).data.company.id; let p = islemler(side.api, company);
  s.gun("2026-12-01"); for (const o of O) { o.C = await p.cari(o.ad); await p.ok("telefon", side.api.put(p.w(`accounts/${o.C}`), { name: o.ad, type: "customer", phone: "05321234567" })); }
  const OKU = ["2027-01-05", "2027-01-20", "2027-02-20", "2027-03-20", "2027-04-21"];
  for (const gun of [...new Set([...O.flatMap(o => o.adim.map(a => a.gun)), ...OKU])].sort()) {
    s.gun(gun); if (gun === "2027-01-05" && tur === "devirli") { await devret(side.api, company, "2026-12-31"); if (ek && kod !== "s253") { await side.kapat(); side = await ac(kod, kok, s.now); p = islemler(side.api, company); } }
    for (const o of O) for (const a of o.adim) if (a.gun === gun) (son.adim[o.ad] ||= []).push(`${gun} ${a.op} ${await uygula(p, o, a)}`);
    if (OKU.includes(gun)) { son.oku[gun] = await gorunum(p, O); son.mutabakat[gun] = (await p.ok("m", side.api.get(p.w("ledger/integrity")))).ok ? "ok" : "BOZUK"; }
  }
  for (const o of O) son.meta[o.ad] = { dokun: true, et: ["supheli"], adim: o.adim };
  writeFileSync(cikti, JSON.stringify(son)); console.log("TAMAM", kod, tur, ek, JSON.stringify(son.mutabakat));
} catch (e) { console.log("HATA", kod, tur, e.stack.slice(0, 1500)); process.exitCode = 1; } finally { await side.kapat().catch(() => {}); temizle(kok); }
