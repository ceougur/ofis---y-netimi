// DENEME: programla İLGİSİZ, üç satırlık bir sayfada da çöküyor mu? (yalnız dosya kutusu; dosya seçilir, sayfa iki kez yenilenir)
import http from "node:http";
import { mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { motorAdi, tarayiciAc } from "./tarayici.mjs";
const dosya = path.join(mkdtempSync(path.join(tmpdir(), "yalin-")), "a.txt"); writeFileSync(dosya, "merhaba");
const sayfalar = {
  "yalnız dosya kutusu": '<!doctype html><title>a</title><input type="file">',
  "dosya kutusu, sayfa okuyor": '<!doctype html><title>a</title><input type="file"><script>document.querySelector("input").addEventListener("change", async e => { document.title = await e.target.files[0].text(); });</script>',
  "dosya kutusu, seçilince silinir": '<!doctype html><title>a</title><div><input type="file"></div><script>document.querySelector("input").addEventListener("change", e => { window.f = e.target.files[0]; e.target.parentElement.replaceChildren(); });</script>',
  "metin kutusu (dosya yok)": '<!doctype html><title>a</title><input type="text">',
};
let govde = "", baslik = {};
const sunucu = http.createServer((q, r) => { r.writeHead(q.url === "/" ? 200 : 404, { "content-type": "text/html; charset=utf-8", ...baslik }); r.end(q.url === "/" ? govde : ""); }); await new Promise(r => sunucu.listen(0, "127.0.0.1", r)); const BASE = `http://127.0.0.1:${sunucu.address().port}/`;
for (const [onbellek, h] of [["önbellek serbest", {}], ["no-store", { "cache-control": "no-store" }]]) for (const [ad, icerik] of Object.entries(sayfalar)) {
  govde = icerik; baslik = h; const browser = await tarayiciAc(); const page = await browser.newPage(); const adim = [];
  try { await page.goto(BASE); if (ad.startsWith("metin")) await page.fill("input", "a"); else await page.setInputFiles("input[type=file]", dosya); await page.waitForTimeout(300); for (let i = 1; i <= 4; i += 1) { await page.reload({ timeout: 8000 }); adim.push("açıldı"); } } catch (e) { adim.push(/crash/i.test(e.message) ? "ÇÖKTÜ" : `TAKILDI ${String(e.message).split("\n")[0].slice(0, 70)}`); }
  console.log(`DENEY ${ad}, ${onbellek}: ${adim.join(" · ")}`); await Promise.race([browser.close().catch(() => null), new Promise(r => setTimeout(r, 2500))]);
}
console.log(`motor ${motorAdi} bitti`); process.exit(0);
