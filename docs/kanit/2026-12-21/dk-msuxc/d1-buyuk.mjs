// Birkaç bin hareket, KANCASIZ gerçek dondurma: kilit → hemen Bitir (dondurma ortasında), kâhinle karşılaştırma. node d1 <hareket>
import path from "node:path";
import { K, ac, acilislar, arsiv, arsivDosya, bitir, canli, dataDirOf, DEVIR_SOURCE_FILE, dondu, ekranlar, fark, kapat, kilitGor, kosular, liveOf, must, oturum, at, takas, veri, yaz, yenileBaslat, yurut } from "./ortak.mjs";
const N = Number(process.argv[2]) || 3000;
const doldur = async side => {
  await veri(side, { ilkKilit: "" });
  const db = side.server.app.companies ? null : null; void db;
  for (let i = 0; i < N; i += 1) {
    const g = `2026-${String(8 + (i % 5)).padStart(2, "0")}-${String(1 + (i % 28)).padStart(2, "0")}`;
    if (i % 4 === 0) await must("stok", side.api.post(at(`/api/workspace/stock/${side.ids[["u1", "u2", "u3"][i % 3]]}/moves`, side.company), { pay: "none", note: `s${i}`, kind: "in", qty: "1", date: g }));
    else await must("gider", side.api.post(at("/api/workspace/cash", side.company), { kind: i % 2 ? "out" : "in", amount: String(1 + (i % 37)), date: g, description: `h${i}`, cashForce: true }));
  }
  const t = performance.now(); await must("kilit", side.api.put(at("/api/admin/period-lock", side.company), { lockedUntil: K })); console.log(`  ilk kilit yanıtı ${Math.round(performance.now() - t)} ms`); await dondu(side);
};
const kah = await ac({ gateVerify: false }), otu = await ac({ gateVerify: false }); await doldur(kah); await doldur(otu);
const adim = [["kilit", "2026-07-31"], ["gider", "2026-08-05", 77], ["fiyat", "u1", 130]], son = [["kilit", "2026-11-30"], ["fiyat", "u1", 150], ["alis", "u2", "2026-12-07", 3, 99], ["kilit", K]];
await yurut(kah, adim); await yurut(kah, son); await yurut(kah, [["fiyat", "u1", 199]]); const kD = kosular(liveOf(kah, kah.company)); const kt = await takas(kah.api, { company: kah.company });
const od = await takas(otu.api, { company: otu.company }); if (od.job.state !== "done") throw new Error("devir");
const job = await yenileBaslat(otu.api, otu.company); await yurut(otu, adim, job); await yurut(otu, son.slice(0, 3), job);
// son kilit: yanıt BEKLENMEDEN fiyat 199 ve Bitir (dondurma sürerken)
const url = p => oturum(p, otu.company, job);
const t0 = performance.now(); const kilit = otu.api.put(url("/api/admin/period-lock"), { lockedUntil: K }).then(r => [r.status, Math.round(performance.now() - t0), r.data?.freeze?.pending?.no ?? null, r.data?.frozenThrough]);
let v; do { v = await kilitGor(otu, job); } while (v.lockedUntil !== K); console.log("  kilit kondu, bekleyen koşu", JSON.stringify(v.freeze.pending), `${Math.round(performance.now() - t0)} ms`);
await yurut(otu, [["fiyat", "u1", 199]], job); const b = await bitir(otu.api, job); console.log("  kilit yanıtı", JSON.stringify(await kilit));
const kaynak = kosular(path.join(path.dirname(arsivDosya(otu)), DEVIR_SOURCE_FILE));
console.log("  koşular", kaynak.runs.map(r => `${r.no}:${r.kind}/${r.state}/${r.t}/${r.l}`).join(" "));
yaz(`d1 ${N} hareket`, { kahinDevir: kt.job.state, oturumBitir: b.state, durumlar: [], nedenler: b.nedenler, farklar: { kaynak: fark(kD, kaynak), arsiv: fark(kosular(arsivDosya(kah)), kosular(arsivDosya(otu))), arsivEkran: fark(await ekranlar(kah, arsiv(kah)), await ekranlar(otu, arsiv(otu))), yeniEkran: fark(await ekranlar(kah, canli(kah), [K, "2027-01-05"]), await ekranlar(otu, canli(otu), [K, "2027-01-05"])), acilis: fark(acilislar(liveOf(kah, kah.company)), acilislar(liveOf(otu, otu.company))) } });
await kapat(); process.exit(0);
