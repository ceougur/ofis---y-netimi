// Canlı denetim: eski sürümlerin GERÇEK güncelleyicisi, gerçek GitHub yayınına karşı (api ve API 403 → yedek yol).
import http from "node:http"; import fs from "node:fs"; import path from "node:path"; import crypto from "node:crypto"; import { pathToFileURL } from "node:url"; import { tasimaFetch } from "./tasima.mjs";
const out = process.argv[2], beklenen = process.argv[3]; const targets = process.argv.slice(4);
const srv = http.createServer((q, r) => { r.writeHead(403, { "content-type": "application/json", "x-ratelimit-remaining": "0" }); r.end('{"message":"API rate limit exceeded"}'); });
await new Promise(r => srv.listen(0, "127.0.0.1", r));
let bad = 0;
for (const t of targets) {
  const [root, version] = t.split("=");
  const { createUpdater } = await import(pathToFileURL(path.join(root, "server/lib/updater.mjs")).href);
  for (const m of ["api", "api403"]) {
    const work = fs.mkdtempSync(path.join(out, `calisma-${version}-${m}-`));
    const opts = { appsDir: work, configDir: work, currentVersion: version, bootstrapVersion: 2, nodeVersion: "24.21.0", fetchImpl: tasimaFetch };
    if (m === "api403") opts.githubApi = `http://127.0.0.1:${srv.address().port}`;
    const u = createUpdater(opts);
    const r = await u.check();
    let dl = "";
    if (r.status === "available") {
      try { const zp = await u.download(r); dl = ` · indirildi + özet doğrulandı (${fs.statSync(zp).size} B, sha256 ${crypto.createHash("sha256").update(fs.readFileSync(zp)).digest("hex").slice(0, 16)}…)`; } catch (e) { dl = ` · İNDİRME HATASI ${e.code || ""} ${e.message}`; bad++; }
    }
    const ok = r.status === "available" && r.version === beklenen;
    if (!ok) bad++;
    console.log(`[${m}] kurulu ${version} (kod ${path.basename(root)}) → ${r.status}${r.version ? " " + r.version : ""}${r.viaFallback ? " (yedek yol)" : ""}${r.keyId ? " anahtar " + r.keyId : ""}${r.reason ? " · " + r.reason : ""}${r.error ? " · hata " + (r.error.code || r.error) : ""}${dl} · ${ok ? "TAMAM" : "UYUŞMADI"}`);
  }
}
srv.close();
console.log(bad ? `SONUÇ: ${bad} uyuşmazlık` : "SONUÇ: hepsi beklendiği gibi (canlı GitHub)");
process.exit(bad ? 1 : 0);
