// 2.5.3 paketi yayımlanmadan ÖNCE: eski sürümlerin GERÇEK güncelleyicisi (git archive v<s>), yerel sahte yayına karşı.
// Kullanım: node sahte-yayin.mjs <paket klasörü (zip + json)> <beklenen sürüm> <eski kod klasörü>=<sürüm> …
// Denenen: API yolu, API 403 → API'siz yedek yol, kurulu sürüm = yayındaki sürüm (güncel), tahrifli bildirge, bozuk imza, tahrifli zip.
import http from "node:http"; import fs from "node:fs"; import os from "node:os"; import path from "node:path"; import crypto from "node:crypto"; import { pathToFileURL } from "node:url";
const [dir, surum, ...hedefler] = process.argv.slice(2);
if (!dir || !surum || !hedefler.length) { console.error("eksik bağımsız değişken"); process.exit(2); }
const zipAd = `destekofis-guncelleme-${surum}.zip`, jsonAd = "destekofis-guncelleme.json";
const zip = fs.readFileSync(path.join(dir, zipAd)), json = fs.readFileSync(path.join(dir, jsonAd));
const zarf = JSON.parse(json);
// Tahrif 1: içerik değişti, imza eski (sürüm notu değiştirildi). Tahrif 2: imzanın bir baytı değişti. Tahrif 3: zip'in son baytlarından biri değişti.
const icerik = JSON.parse(Buffer.from(zarf.payload, "base64").toString("utf8"));
const tahrifIcerik = Buffer.from(JSON.stringify({ ...zarf, payload: Buffer.from(JSON.stringify({ ...icerik, notes: `${icerik.notes} ` }), "utf8").toString("base64") }));
const imza = Buffer.from(zarf.signatures[0].sig, "base64"); imza[0] ^= 1;
const tahrifImza = Buffer.from(JSON.stringify({ ...zarf, signatures: [{ ...zarf.signatures[0], sig: imza.toString("base64") }] }));
const tahrifZip = Buffer.from(zip); tahrifZip[Math.floor(zip.length / 2)] ^= 1;
let kip = "sag", api403 = false; const istekler = [];
const srv = http.createServer((q, r) => {
  const u = new URL(q.url, "http://x"); istekler.push(u.pathname);
  const taban = `http://127.0.0.1:${srv.address().port}`;
  if (/^\/repos\/[^/]+\/[^/]+\/releases$/.test(u.pathname)) {
    if (api403) { r.writeHead(403, { "content-type": "application/json", "x-ratelimit-remaining": "0" }); return r.end('{"message":"API rate limit exceeded"}'); }
    r.writeHead(200, { "content-type": "application/json" });
    return r.end(JSON.stringify([{ tag_name: `v${surum}`, draft: false, prerelease: false, html_url: `${taban}/yayin`, assets: [
      { name: zipAd, size: zip.length, browser_download_url: `${taban}/dosya/${zipAd}` }, { name: jsonAd, size: json.length, browser_download_url: `${taban}/dosya/${jsonAd}` }] }]));
  }
  const ad = decodeURIComponent(u.pathname.split("/").pop());
  const govde = ad === zipAd ? (kip === "zip" ? tahrifZip : zip) : ad === jsonAd ? (kip === "icerik" ? tahrifIcerik : kip === "imza" ? tahrifImza : json) : null;
  if (!govde) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { "content-type": "application/octet-stream", "content-length": govde.length }); r.end(govde);
});
await new Promise(r => srv.listen(0, "127.0.0.1", r));
const taban = `http://127.0.0.1:${srv.address().port}`;
const ozet = crypto.createHash("sha256").update(zip).digest("hex");
let kotu = 0; const yaz = (ok, m) => { if (!ok) kotu++; console.log(`${ok ? "✓" : "✗"} ${m}`); };
for (const h of hedefler) {
  const [kok, kurulu] = h.split("=");
  const { createUpdater } = await import(pathToFileURL(path.join(path.resolve(kok), "server/lib/updater.mjs")).href);
  const dene = async (k, a403, sur) => {
    kip = k; api403 = a403;
    const is = fs.mkdtempSync(path.join(os.tmpdir(), "sahte-yayin-"));
    const u = createUpdater({ appsDir: is, configDir: is, currentVersion: sur, bootstrapVersion: 2, nodeVersion: "24.21.0", githubApi: taban, githubWeb: taban });
    let r, hata = null, indi = null;
    try { r = await u.check(); if (r.status === "available") { try { const p = await u.download(r); indi = crypto.createHash("sha256").update(fs.readFileSync(p)).digest("hex"); } catch (e) { hata = `${e.code || ""} ${e.message}`; } } } catch (e) { hata = `${e.code || ""} ${e.message}`; }
    fs.rmSync(is, { recursive: true, force: true });
    return { r, hata, indi };
  };
  for (const a of [false, true]) {
    const x = await dene("sag", a, kurulu);
    yaz(x.r?.status === "available" && x.r.version === surum && x.indi === ozet && Boolean(x.r.viaFallback) === a, `kurulu ${kurulu} · ${a ? "API'siz yedek yol" : "API"} → ${x.r?.status} ${x.r?.version || ""} · anahtar ${x.r?.keyId || "-"} · indirilen özet ${x.indi === ozet ? "aynı" : x.indi || x.hata}`);
  }
  const g = await dene("sag", false, surum); yaz(g.r?.status === "up-to-date", `kod ${kurulu}, kurulu ${surum} → ${g.r?.status}`);
  for (const k of ["icerik", "imza"]) { const x = await dene(k, false, kurulu); yaz(x.r?.status !== "available" , `kurulu ${kurulu} · tahrif (${k === "icerik" ? "bildirgenin içeriği" : "imza"}) → ${x.r?.status || "hata"} ${x.hata || JSON.stringify(x.r?.problems || x.r?.error?.code || x.r?.error || "").slice(0, 160)}`); }
  const z = await dene("zip", false, kurulu); yaz(!z.indi && z.hata, `kurulu ${kurulu} · tahrif (zip) → indirme reddi: ${String(z.hata).slice(0, 160)}`);
}
srv.close(); srv.closeAllConnections?.();
console.log(kotu ? `SONUÇ: ${kotu} UYUŞMAZLIK` : "SONUÇ: hepsi beklendiği gibi");
process.exit(kotu ? 1 : 0);
