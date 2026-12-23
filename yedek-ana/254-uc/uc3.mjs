// node uc3.mjs <yeni|deneme|s253> <devirli|ikiz> <çıktı> — dk-uc'un bulgusu: şüpheli paylı devreden fatura + iki kart AYNI güne gelince sıra. Ana oturumun kendi üretimi (elle örnekler).
import { writeFileSync } from "node:fs";
import { ac, devret, geciciKlasor, gorunum, islemler, saat, temizle } from "./ortak.mjs";
import { uygula } from "./uret.mjs";
const [kod, tur, cikti] = process.argv.slice(2);
const kart = (i, gun, ilk, toplam, count = 1) => ({ gun, op: "kart", i, t: "elle", count, ilk, toplam, fiyat: 0, ay: 1 });
const fat = (gun, fiyat, vade) => ({ gun, op: "fatura", fiyat, vade }); const sup = tutar => ({ gun: "2026-12-10", op: "supheli", tutar });
const vade = (i, ilk) => ({ gun: "2027-01-11", op: "vade", i, sira: 0, ilk }); const ktan = (gun, i, tutar) => ({ gun, op: "karttan", i, tutar });
const inn = (gun, tutar) => ({ gun, op: "in", tutar }); const bagli = (gun, tutar) => ({ gun, op: "bagli", tutar });
const T3 = [fat("2026-12-01", 200, "2027-02-10"), kart(0, "2026-12-02", "2027-02-10", 300), kart(1, "2026-12-03", "2027-01-15", 100)]; // fatura, kart 1 aynı gün; kart 2 daha erken vadeli
const ELLE = {
  U3: [...T3, sup(300), vade(1, "2027-02-10"), ktan("2027-01-12", 1, 100), inn("2027-01-13", 100)],
  W7: [...T3, sup(300), vade(1, "2027-02-10"), ktan("2027-01-12", 1, 100), bagli("2027-01-13", 50), inn("2027-01-14", 100)],
  A1: [...T3, sup(300), vade(1, "2027-02-10")], // tahsilatsız
  A2: [...T3, sup(300), vade(1, "2027-02-10"), inn("2027-01-13", 100)], // karttan tahsilat yok
  A3: [...T3, sup(300), ktan("2027-01-12", 1, 100), inn("2027-01-13", 100)], // vade değişmedi (dokunulmamış)
  A4: [fat("2026-12-01", 200, "2027-02-10"), kart(0, "2026-12-02", "2027-02-10", 300), kart(1, "2026-12-03", "2027-02-10", 100), sup(300), ktan("2027-01-12", 1, 100), inn("2027-01-13", 100)], // üçü de baştan aynı gün, dokunulmamış
  A5: [kart(0, "2026-12-01", "2027-02-10", 300), fat("2026-12-02", 200, "2027-02-10"), kart(1, "2026-12-03", "2027-01-15", 100), sup(300), vade(1, "2027-02-10"), inn("2027-01-13", 100)], // kart 1 faturadan önce
  A6: [...T3, sup(300), vade(1, "2027-02-09"), ktan("2027-01-12", 1, 100), inn("2027-01-13", 100)], // bir gün farkla (eşit değil)
};
const s = saat("2026-01-02"); const kok = geciciKlasor(); const O = Object.entries(ELLE).map(([ad, adim]) => ({ ad: `Cari ${ad}x`, adim, k: [], f: [], od: [], yeniOd: 1 }));
const side = await ac(kod, kok, s.now); const son = { adim: {}, oku: {}, mutabakat: {} };
try {
  const company = (await side.api.post("/api/companies", { name: "F" })).data.company.id; const p = islemler(side.api, company);
  s.gun("2026-12-01"); for (const o of O) { o.C = await p.cari(o.ad); await p.ok("telefon", side.api.put(p.w(`accounts/${o.C}`), { name: o.ad, type: "customer", phone: "05321234567" })); }
  const OKU = ["2027-01-05", "2027-01-20", "2027-02-12", "2027-03-20"];
  for (const gun of [...new Set([...O.flatMap(o => o.adim.map(a => a.gun)), ...OKU])].sort()) {
    s.gun(gun); if (gun === "2027-01-05" && tur === "devirli") await devret(side.api, company, "2026-12-31");
    for (const o of O) for (const a of o.adim) if (a.gun === gun) {
      let r;
      if (a.op === "bagli") { const f = (await p.secici(o.C))[0]; const y = f && await side.api.post(p.w(`accounts/${o.C}/entries`), { kind: "in", amount: String(a.tutar), date: gun, method: "cash", similarOk: true, cashForce: true, invoiceId: f.id }); r = y ? `${y.status}` : "liste boş"; }
      else r = await uygula(p, o, a);
      (son.adim[o.ad] ||= []).push(`${gun} ${a.op} ${r}`); }
    if (OKU.includes(gun)) { son.oku[gun] = await gorunum(p, O); son.mutabakat[gun] = (await p.ok("m", side.api.get(p.w("ledger/integrity")))).ok ? "ok" : "BOZUK"; }
  }
  writeFileSync(cikti, JSON.stringify(son)); console.log("TAMAM", kod, tur, JSON.stringify(son.mutabakat));
} catch (e) { console.log("HATA", kod, tur, e.stack.slice(0, 1500)); process.exitCode = 1; } finally { await side.kapat().catch(() => {}); temizle(kok); }
