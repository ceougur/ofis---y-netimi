// Yorum (1)+(3): aynı kilit / düzeltme dizisi — kâhin (çalışma yılı, devirden önce) ↔ oturum. Oturum ekranları, arşiv, yeni yıl, yenilemenin kaynağı.
import { K, NOW, ac, adim, veri, takas, raporlar, donmus, fark, at, oturum, yenileBaslat, bitir, arsivOf, liveOf, acilislar, kapat, nedenMetni, AGAC } from "./ortak.mjs";
import path from "node:path";
const DIZI = {
  "geri-ileri": [["kilit", "2026-12-29"], ["borc", 900], ["kilit", K], ["fiyat", 150]],
  "geri-ileri-geri-ileri": [["kilit", "2026-12-29"], ["borc", 900], ["kilit", K], ["kilit", "2026-11-30"], ["gider", 40, "2026-12-15"], ["kilit", K], ["fiyat", 150]],
  "ara-gune-geri": [["kilit", "2026-12-29"], ["borc", 900], ["kilit", K], ["fiyat", 150], ["kilit", "2026-12-30"], ["gider", 40, "2026-12-31"], ["kilit", K]],
  "basa-kadar-geri": [["kilit", "2025-12-31"], ["gider", 40, "2026-01-05"], ["borc", 900], ["kilit", K]],
  "baska-gune-ileri": [["kilit", "2026-11-30"], ["gider", 40, "2026-12-15"], ["kilit", "2026-12-20"]],
  "K-sonrasina-ileri": [["kilit", "2026-12-29"], ["borc", 900], ["kilit", "2027-01-02"]],
  "yalniz-ileri": [["kilit", "2027-01-02"]],
  "ay-ay-ileri": [["kilit", "2026-10-31"], ["gider", 40, "2026-11-20"], ["kilit", "2026-11-30"], ["alis", 2, 150, "2026-12-15"], ["kilit", K]],
  "ay-ay-ileri-alissiz": [["kilit", "2026-10-31"], ["gider", 40, "2026-11-20"], ["kilit", "2026-11-30"], ["borc", 900], ["kilit", K]],
  "ayni-gun-yinele": [["kilit", "2026-12-29"], ["borc", 900], ["kilit", K], ["kilit", K], ["kilit", K]],
};
const sec = process.argv[2] ? process.argv[2].split(",") : Object.keys(DIZI);
console.log("AGAC", AGAC, "TZ", process.env.TZ);
for (const ad of sec) {
  const kahin = await ac("Kahin");
  const kid = await veri(kahin);
  for (const s of DIZI[ad]) await adim(kahin, kid, null, s);
  const kCalisma = await raporlar(kahin.api, p => at(p, kahin.company));
  const kDonmus = donmus(liveOf(kahin));
  const kd = await takas(kahin.api, { company: kahin.company });
  console.log(`\n== ${ad}: kâhin devir ${kd.job.state} ${kd.job.state === "done" ? "" : nedenMetni(kd.job).slice(0, 600)}`);
  const side = await ac("Oturum");
  const ids = await veri(side);
  const d = await takas(side.api, { company: side.company });
  if (d.job.state !== "done") { console.log("devir olmadı"); continue; }
  const job = await yenileBaslat(side.api, side.company);
  let son;
  for (const s of DIZI[ad]) { const r = await adim(side, ids, job, s); if (s[0] === "kilit") son = r; }
  console.log("oturum son kilit yanıtı", JSON.stringify(son).slice(0, 300));
  const oRap = await raporlar(side.api, p => oturum(p, side.company, job));
  console.log("OTURUM EKRANLARI ↔ KÂHİN farkı:", JSON.stringify(fark(kCalisma, oRap), null, 1));
  const son2 = await bitir(side.api, job);
  console.log("Bitir:", son2.state, son2.state === "done" ? "" : nedenMetni(son2).slice(0, 900));
  if (son2.state !== "done") continue;
  const kaynak = path.join(path.dirname(arsivOf(side)), "devir-kaynagi.sqlite");
  const oD = donmus(kaynak);
  console.log("KAYNAK donmuş satır farkı:", JSON.stringify(fark(kDonmus.satir, oD.satir)), "bayat", kDonmus.bayat, oD.bayat);
  console.log("kâhin koşular", JSON.stringify(kDonmus.kosu.map(r => [r.no, r.kind, r.state, r.from_date, r.through, r.state_lines, r.state_debit])));
  console.log("oturum koşular", JSON.stringify(oD.kosu.map(r => [r.no, r.kind, r.state, r.from_date, r.through, r.state_lines, r.state_debit])));
  console.log("kart kâhin", JSON.stringify(kDonmus.kart.filter(r => r.name === "Kart Ürünü").map(r => [r.run, r.f])), "oturum", JSON.stringify(oD.kart.filter(r => r.name === "Kart Ürünü").map(r => [r.run, r.f])));
  const ars = s => raporlar(s.api, p => `${at(p, s.company)}&hofArchive=2026`);
  console.log("ARŞİV farkı:", JSON.stringify(fark(await ars(kahin), await ars(side)), null, 1));
  const yeni = s => raporlar(s.api, p => at(p, s.company), ["2027-01-01", "2027-01-05"]);
  const [ky, oy] = [await yeni(kahin), await yeni(side)];
  console.log("YENİ YIL farkı:", JSON.stringify(fark(ky, oy), null, 1), "mutabakat", JSON.stringify(oy.mutabakat));
  console.log("AÇILIŞ farkı:", JSON.stringify(fark(acilislar(liveOf(kahin)), acilislar(liveOf(side)))));
  const lk = f => donmus(f).kosu.map(r => [r.no, r.kind, r.state, r.through]);
  console.log("yeni yıl koşu", JSON.stringify(lk(liveOf(kahin))), JSON.stringify(lk(liveOf(side))));
}
await kapat();
process.exit(0);
