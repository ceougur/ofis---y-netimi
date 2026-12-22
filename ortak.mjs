// Kabul betiklerinin ortak yardımcıları (hücre yazımı, sunucu, araya giren vekil). KOK = program kökü.
import http from "node:http";
import path from "node:path";
import { createRequire } from "node:module";
import { pathToFileURL } from "node:url";
export const KOK = process.env.KOK;
if (!KOK) throw new Error("KOK verilmedi");
export const al = yol => import(pathToFileURL(path.join(KOK, yol)).href);
export const { startTestServer, loginAdmin, createUser, ADMIN_PASSWORD } = await al("test/helpers.mjs");
export const uyu = ms => new Promise(r => setTimeout(r, ms));
const BUGUN = process.argv.includes("--bugun");
const sonuclar = [];
const kisa = v => (typeof v === "string" ? v : JSON.stringify(v) ?? "yok").replace(/\s+/g, " ").slice(0, 420);
/** Hücre: fn → { beklenen, gorulen, tuttu }. Hata fırlatan hücre öbürlerini durdurmaz. */
export async function hucre(no, ad, fn) {
  let durum = "HATA";
  try {
    const { beklenen, gorulen, tuttu } = await fn();
    durum = tuttu ? "TUTTU" : "TUTMADI";
    console.log(`${no} | ${ad} | beklenen ${kisa(beklenen)} | görülen ${kisa(gorulen)} | ${durum}`);
  } catch (e) {
    console.log(`${no} | ${ad} | HATA: ${kisa(e?.message || String(e))}`);
  }
  sonuclar.push({ no, durum });
}
export const esit = (beklenen, gorulen) => ({ beklenen, gorulen, tuttu: JSON.stringify(beklenen) === JSON.stringify(gorulen) });
export function bitir(BUGUN_TUTMAZ) {
  const say = d => sonuclar.filter(s => s.durum === d).length;
  if (BUGUN) {
    const g = sonuclar.filter(s => s.durum !== "TUTTU").map(s => s.no);
    const fazla = g.filter(n => !BUGUN_TUTMAZ.includes(n)), eksik = BUGUN_TUTMAZ.filter(n => !g.includes(n));
    if (fazla.length || eksik.length) console.log(`BUGÜN LİSTESİ TUTMADI: listede yok ama tutmadı ${fazla.join(", ") || "—"} · listede var ama tuttu ${eksik.join(", ") || "—"}`);
    process.exitCode = fazla.length || eksik.length ? 1 : 0;
  } else process.exitCode = say("TUTTU") === sonuclar.length ? 0 : 1;
  console.log(`hücre ${sonuclar.length} · tuttu ${say("TUTTU")} · tutmadı ${say("TUTMADI")} · hata ${say("HATA")}`);
}
/** Araya giren vekil: sabit adres; hedef sunucu yeniden açılınca `hedef` değişir. kural(req) → null | { bekle: ms, sonra: "gec" | "kes" | {durum, govde}, once } */
export async function vekil(ilk) {
  const v = { hedef: ilk, kural: null, istekler: [] };
  // Yanıt yolda kopar: başlık gider, gövde yarım kalır (tarayıcı isteği kendiliğinden yinelemesin diye başlık önce yazılır).
  const kes = res => { res.writeHead(200, { "content-type": "application/json", "content-length": "500" }); res.write("{"); setTimeout(() => res.destroy(), 30); };
  const srv = http.createServer((req, res) => {
    const parca = [];
    req.on("data", d => parca.push(d));
    req.on("end", async () => {
      const govde = Buffer.concat(parca);
      v.istekler.push({ m: req.method, u: req.url, g: govde.toString("utf8").slice(0, 300), t: Date.now() });
      const k = v.kural?.(req) || null;
      if (k?.istekBekle) await k.istekBekle;
      if (k?.uydur) {
        if (k.bekle) await k.bekle;
        if (k.uydur === "kes") return kes(res);
        res.writeHead(k.uydur.durum, { "content-type": "application/json" });
        return res.end(JSON.stringify(k.uydur.govde));
      }
      const u = new URL(v.hedef);
      const p = http.request({ host: u.hostname, port: u.port, method: req.method, path: req.url, headers: req.headers }, r => {
        const c = [];
        r.on("data", d => c.push(d));
        if (/event-stream/.test(r.headers["content-type"] || "")) { res.writeHead(r.statusCode, r.headers); r.pipe(res); return; }
        r.on("end", async () => {
          if (k?.bekle) await k.bekle;
          if (k?.sonra === "kes") return kes(res);
          if (k?.sonra?.durum) { res.writeHead(k.sonra.durum, { "content-type": "application/json" }); return res.end(JSON.stringify(k.sonra.govde)); }
          if (res.destroyed) return;
          const h = { ...r.headers }; delete h["transfer-encoding"];
          const b = Buffer.concat(c);
          res.writeHead(r.statusCode, h);
          res.end(b);
        });
      });
      p.on("error", () => { if (!res.headersSent) { res.writeHead(503, { "content-type": "application/json" }); res.end(JSON.stringify({ ok: false, error: "Program yeniden başlatılıyor.", code: "MAINTENANCE" })); } else res.destroy(); });
      p.end(govde);
    });
  });
  srv.on("connection", s => s.on("error", () => {}));
  await new Promise(r => srv.listen(0, "127.0.0.1", r));
  v.adres = `http://127.0.0.1:${srv.address().port}`;
  v.kapat = () => { srv.closeAllConnections?.(); srv.close(); };
  return v;
}
export const chromiumAc = async () => {
  const { chromium } = createRequire(path.join(KOK, "package.json"))("playwright");
  return chromium.launch({ env: { ...process.env, LANG: "tr_TR.UTF-8" } });
};
