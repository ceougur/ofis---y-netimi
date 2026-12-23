// node b1.mjs <yeni|eski|s253|deneme> <devirli|ikiz> <çıktı> [eskidevir] — dk-ik3 B1: devirden sonra vadesi eşitlenen iki kart; R: iki kart da yeniden dağıtılınca (D5)
import { writeFileSync } from "node:fs";
import { ac, devret, geciciKlasor, gorunum, islemler, saat, temizle } from "./ortak.mjs";
import { uygula } from "./uret.mjs";
const [kod, tur, cikti, ek = ""] = process.argv.slice(2);
const kart = (i, gun, count, ilk, toplam) => ({ gun, op: "kart", i, t: "elle", count, ilk, toplam, ay: 1 });
const sup = (gun, tutar) => ({ gun, op: "supheli", tutar }); const inn = (gun, tutar) => ({ gun, op: "in", tutar });
const dagit = (gun, i, count, ilk) => ({ gun, op: "dagit", i, count, ilk, ay: 1 });
const kt = (gun, i, tutar) => ({ gun, op: "karttan", i, tutar }); const tut = (gun, i, sira, tutar) => ({ gun, op: "tutar", i, sira, tutar });
const G = "2027-01-10", P = inn("2027-01-12", 100), vd = (i, ilk, gun = G) => ({ gun, op: "vade", i, sira: 0, ilk });
const A = kart(0, "2026-12-01", 1, "2027-03-01", 300), B = kart(1, "2026-12-05", 1, "2027-01-15", 100), S = sup("2026-12-10", 100), V = vd(1, "2027-03-01");
const A3 = kart(0, "2026-12-01", 3, "2027-01-20", 600), B3 = kart(1, "2026-12-05", 3, "2027-01-25", 450);
const H = {
  B0: [A, B, S, V, P],
  B1: [A, B, S, dagit(G, 1, 1, "2027-03-01"), P],
  B2: [kart(0, "2026-12-01", 3, "2027-03-01", 300), kart(1, "2026-12-05", 2, "2027-01-15", 200), S, dagit(G, 1, 2, "2027-03-01"), inn("2027-01-12", 250)],
  B3: [A, kart(1, "2026-12-05", 1, "2027-02-15", 100), S, vd(0, "2027-02-15"), P],
  B4: [kart(0, "2026-12-01", 1, "2027-01-15", 300), kart(1, "2026-12-05", 1, "2027-01-20", 100), sup("2026-12-10", 350), vd(0, "2027-03-01"), vd(1, "2027-03-01"), P],
  B5: [A, B, S, V],
  B6: [A, B, S, V, inn("2027-01-12", 50)],
  B7: [A, B, kart(2, "2026-12-07", 1, "2027-03-01", 200), S, V, inn("2027-01-12", 350)],
  B8: [kart(0, "2026-12-05", 1, "2027-03-01", 300), kart(1, "2026-12-01", 1, "2027-01-15", 100), S, V, P],
  B9: [{ gun: "2026-12-01", op: "fatura", fiyat: 300, vade: "2027-03-01" }, kart(0, "2026-12-05", 1, "2027-01-15", 100), S, vd(0, "2027-03-01"), P],
  B10: [kart(0, "2026-12-01", 1, "2027-03-01", 300), { gun: "2026-12-05", op: "fatura", fiyat: 100, vade: "2027-01-15" }, S, vd(0, "2027-01-15"), P],
  B11: [kart(0, "2026-12-01", 1, "2027-01-15", 300), B, S, inn("2027-01-12", 150)],
  B12: [{ ...A, t: "fatura", fiyat: 300 }, { ...B, t: "fatura", fiyat: 100 }, S, V, P],
  T0: [kart(0, "2026-12-05", 1, "2027-02-10", 300), { gun: "2026-12-08", op: "fatura", fiyat: 100, vade: "2027-02-10" }, kart(1, "2026-12-01", 1, "2027-03-01", 200), sup("2026-12-10", 350), vd(1, "2027-02-10"), P],
  T1: [kart(0, "2026-12-05", 1, "2027-02-10", 300), { gun: "2026-12-08", op: "fatura", fiyat: 100, vade: "2027-02-10" }, kart(1, "2026-12-01", 1, "2027-03-01", 200), sup("2026-12-10", 350), vd(1, "2027-02-10"), inn("2027-01-12", 350)],
  D5: [kart(0, "2026-12-01", 3, "2027-01-10", 600), { ...kart(1, "2026-12-02", 3, "2027-01-20", 450), t: "fatura", fiyat: 150 }, sup("2026-12-10", 500), dagit("2027-01-10", 0, 2, "2027-04-01"), dagit("2027-01-11", 1, 2, "2027-02-10")],
  R0: [A3, B3, sup("2026-12-10", 500), dagit(G, 0, 3, "2027-02-10"), dagit(G, 1, 3, "2027-02-15")],
  R1: [A3, B3, sup("2026-12-10", 500), dagit(G, 1, 3, "2027-02-15")],
  R2: [A3, B3, sup("2026-12-10", 500), dagit(G, 0, 3, "2027-02-10"), dagit(G, 1, 3, "2027-02-15"), inn("2027-01-12", 300)],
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
