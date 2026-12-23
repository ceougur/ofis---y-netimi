// node c.mjs <yeni|eski|s253> <devirli|ikiz> <çıktı> [eskidevir] — A4: şüpheli pay AÇIKKEN kart devirden sonra öne alınınca Gecikmiş
import { writeFileSync } from "node:fs";
import { ac, devret, geciciKlasor, gorunum, islemler, saat, temizle } from "./ortak.mjs";
import { uygula } from "./uret.mjs";
const [kod, tur, cikti, ek = ""] = process.argv.slice(2);
const kart = (i, gun, count, ilk, toplam) => ({ gun, op: "kart", i, t: "elle", count, ilk, toplam, ay: 1 });
const sup = (gun, tutar) => ({ gun, op: "supheli", tutar }); const inn = (gun, tutar) => ({ gun, op: "in", tutar });
const dagit = (gun, i, count, ilk) => ({ gun, op: "dagit", i, count, ilk, ay: 1 });
const kt = (gun, i, tutar) => ({ gun, op: "karttan", i, tutar }); const tut = (gun, i, sira, tutar) => ({ gun, op: "tutar", i, sira, tutar });
const A = { ...kart(0, "2026-12-04", 4, "2027-05-25", 600), t: "fatura", fiyat: 150, ay: 2 }, B = kart(1, "2026-12-05", 2, "2027-05-05", 400);
const G = "2027-01-13", bz = { gun: "2026-12-13", op: "borc", tutar: 600 }, P = inn("2026-12-09", 550), KB = kt("2026-12-10", 1, 175), J = inn("2027-01-02", 550);
const dg = dagit(G, 0, 1, "2027-04-20"), ka = kt("2027-01-14", 0, 150), ek1 = { gun: "2027-01-18", op: "ekle", i: 1, tutar: 700, ilk: "2027-11-10" };
const H = {
  E0: [A, B, P, KB, bz, J, dg, ka, ek1],
  E1: [A, B, P, KB, bz, J, dg],
  E2: [A, B, P, KB, bz, J, ka],
  E3: [A, B, P, KB, bz, J, dg, ka],
  E4: [A, B, P, KB, bz, J, ek1],
  E5: [A, B, P, KB, bz, J],
  E6: [A, B, P, bz, J, dg],
  E7: [A, B, P, KB, dg],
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
