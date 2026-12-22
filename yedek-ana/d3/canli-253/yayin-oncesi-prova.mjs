// Yayın öncesi prova: eski sürümün GERÇEK güncelleyicisi, taslağa YÜKLENMİŞ dosyaları yayımlanmış gibi görür (GitHub'a yazmaz).
import fs from "node:fs"; import path from "node:path"; import crypto from "node:crypto"; import { pathToFileURL } from "node:url";
const [, , D, kok, surum] = process.argv, rel = { ...JSON.parse(fs.readFileSync(`${D}/yayin.json`, "utf8"))[0], draft: false, published_at: new Date().toISOString() };
const dosya = f => fs.readFileSync(`${D}/indir/${f}`), bilinmeyen = [];
rel.assets = rel.assets.map(a => ({ ...a, url: `https://api.github.com/repos/ceougur/ofis---y-netimi/releases/assets/${a.id}`, browser_download_url: `https://github.com/ceougur/ofis---y-netimi/releases/download/v2.5.3/${a.name}` }));
const fetchImpl = async u => { u = String(u); const j = x => new Response(JSON.stringify(x), { status: 200, headers: { "content-type": "application/json" } });
  const a = rel.assets.find(x => u === x.url || u.endsWith(`/${x.name}`)); if (a) { const b = dosya(a.name); return new Response(b, { status: 200, headers: { "content-type": "application/octet-stream", "content-length": String(b.length) } }); }
  if (/\/releases\/latest(\?|$)/.test(u) || /\/releases\/tags\//.test(u)) return j(rel); if (/\/releases(\?|$)/.test(u)) return j([rel]); bilinmeyen.push(u); return new Response("yok", { status: 404 }); };
const { createUpdater } = await import(pathToFileURL(path.join(kok, "server/lib/updater.mjs")).href), work = fs.mkdtempSync(path.join(D, `c-${surum}-`));
const u = createUpdater({ appsDir: work, configDir: work, currentVersion: surum, bootstrapVersion: 2, nodeVersion: "24.21.0", fetchImpl }), r = await u.check(); let dl = "";
if (r.status === "available") { try { const z = await u.download(r), b = fs.readFileSync(z); dl = ` · paket indi, özeti tuttu (${b.length} bayt, ${crypto.createHash("sha256").update(b).digest("hex").slice(0, 12)})`; } catch (e) { dl = ` · İNDİRME HATASI ${e.code || ""} ${e.message}`; } }
const ok = r.status === "available" && r.version === "2.5.3" && dl.includes("özeti tuttu"); console.log(`${ok ? "TAMAM" : "KÖTÜ "} kurulu ${surum} → ${r.status} ${r.version || ""}${r.keyId ? ` · imza anahtarı ${r.keyId}` : ""}${r.reason ? ` · ${r.reason}` : ""}${r.error ? ` · ${r.error}` : ""}${dl}${bilinmeyen.length ? ` · bilinmeyen istek ${bilinmeyen.join(" ")}` : ""}`); process.exit(ok ? 0 : 1);
