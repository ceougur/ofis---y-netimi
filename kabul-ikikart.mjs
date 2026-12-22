// I1–I23: birden çok taksit kartı olan müşteri — devirli dosya = devirsiz ikizi (bütün okumalar) + elle yazılmış sayılar + Mutabakat Testi. SONUC=<dosya> verilirse bütün okumalar yazılır (eski kod ↔ yeni kod karşılaştırması: karsilastir.mjs).
import { writeFileSync } from "node:fs"; import { defter } from "./ortak.mjs"; import { H, BUGUNKU, GUNLER, kos } from "./ortak-ik.mjs";
const BUGUN_TUTMAZ = (process.env.BUGUN_TUTMAZ || "").split(" ").filter(Boolean), D = defter(), KUME = { ...H, ...BUGUNKU };
const siz = await kos(KUME, false), li = await kos(KUME, true); if (process.env.SONUC) writeFileSync(process.env.SONUC, JSON.stringify({ siz: siz.cikti, li: li.cikti, hata: { siz: siz.hata, li: li.hata } }));
const yaz = (s, no) => `${s[no].para} · ${s[no].kart}`;
for (const no in H) {
  await D.hucre(`${no}i`, `ikiz: ${H[no].ad}`, () => {
    if (siz.hata[no] || li.hata[no]) throw new Error(`devirsiz ${siz.hata[no] || "-"} | devirli ${li.hata[no] || "-"}`);
    const b = [], g = []; for (const gun of GUNLER) for (const k in siz.cikti[gun][no]) if (siz.cikti[gun][no][k] !== li.cikti[gun][no][k]) { b.push(`${gun} ${k}: ${siz.cikti[gun][no][k]}`); g.push(`${gun} ${k}: ${li.cikti[gun][no][k]}`); }
    return [b.join(" ‖ ") || "aynı", g.join(" ‖ ") || "aynı"]; });
  if (H[no].bekle) for (const [i, gun] of GUNLER.slice(0, 2).entries()) {
    await D.hucre(`${no}s${i + 1}`, `elle sayı, devirsiz ${gun}`, () => [H[no].bekle[i].split(" · ")[0] + " · " + H[no].bekle[i].split(" · ")[1].split(" ").sort((a, b) => a.localeCompare(b, "en")).join(" "), yaz(siz.cikti[gun], no)]);
    await D.hucre(`${no}d${i + 1}`, `elle sayı, devirli ${gun}`, () => [H[no].bekle[i].split(" · ")[0] + " · " + H[no].bekle[i].split(" · ")[1].split(" ").sort((a, b) => a.localeCompare(b, "en")).join(" "), yaz(li.cikti[gun], no)]);
  }
}
for (const gun of GUNLER) await D.hucre(`M${gun.slice(5)}`, `Mutabakat Testi ${gun} (devirsiz · devirli)`, () => ["temiz · temiz", `${siz.cikti[gun].mutabakat} · ${li.cikti[gun].mutabakat}`]);
process.exitCode = D.bitir(BUGUN_TUTMAZ); process.exit();
