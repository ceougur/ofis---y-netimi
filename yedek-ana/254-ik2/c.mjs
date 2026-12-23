// node c.mjs <yeni|eski|s253> <devirli|ikiz> <çıktı> [eskidevir] — A4: şüpheli pay AÇIKKEN kart devirden sonra öne alınınca Gecikmiş
import { writeFileSync } from "node:fs";
import { ac, devret, geciciKlasor, gorunum, islemler, saat, temizle } from "./ortak.mjs";
import { uygula } from "./uret.mjs";
const [kod, tur, cikti, ek = ""] = process.argv.slice(2);
const kart = (i, gun, count, ilk, toplam) => ({ gun, op: "kart", i, t: "elle", count, ilk, toplam, ay: 1 });
const sup = (gun, tutar) => ({ gun, op: "supheli", tutar }); const inn = (gun, tutar) => ({ gun, op: "in", tutar });
const dagit = (gun, i, count, ilk) => ({ gun, op: "dagit", i, count, ilk, ay: 1 });
const K3 = kart(0, "2026-12-04", 3, "2027-05-05", 300); const S = sup("2026-12-10", 150);
const H = {
  C0: [K3, S], // dokunulmamış
  C1: [K3, S, dagit("2027-01-11", 0, 3, "2027-02-05")],
  C2: [K3, S, { gun: "2027-01-11", op: "sil", i: 0, sira: 1 }],
  C3: [K3, S, { gun: "2027-01-11", op: "vade", i: 0, sira: 2, ilk: "2027-02-05" }],
  C4: [K3, S, dagit("2027-01-11", 0, 3, "2027-06-05")],
  C5: [kart(0, "2026-12-04", 3, "2027-05-05", 300), kart(1, "2026-12-06", 2, "2027-08-05", 200), S, dagit("2027-01-11", 0, 3, "2027-02-05")],
  C6: [kart(0, "2026-12-04", 4, "2027-03-15", 1200), sup("2026-12-10", 600), dagit("2027-01-11", 0, 4, "2027-01-25")],
  C7: [K3, S, inn("2027-01-08", 50), dagit("2027-01-11", 0, 3, "2027-02-05")],
  C8: [K3, S, inn("2027-01-08", 150), dagit("2027-01-11", 0, 3, "2027-02-05")],
  C9: [{ ...K3, t: "fatura", fiyat: 100 }, S, dagit("2027-01-11", 0, 3, "2027-02-05")],
  C10: [K3, sup("2026-12-10", 300), dagit("2027-01-11", 0, 3, "2027-02-05")],
  C11: [K3, sup("2026-12-10", 100), dagit("2027-01-11", 0, 3, "2027-02-05")],
  C12: [K3, S, { gun: "2027-01-11", op: "ekle", i: 0, tutar: 100, ilk: "2027-02-05" }],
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
