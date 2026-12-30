// İmzalı paketin içeriği commit'teki dosyalarla bayt bayt aynı mı; bildirge / özet / sürüm notu; sır ya da iç belge var mı.
// Kullanım: node icerik-denetle.mjs <commit kopyası> <guncelleme klasörü> <sürüm>
import fs from "node:fs"; import path from "node:path"; import crypto from "node:crypto"; import { execFileSync } from "node:child_process"; import { pathToFileURL } from "node:url";
const [kok, dir, surum] = process.argv.slice(2);
const al = p => import(pathToFileURL(path.join(kok, p)).href);
const { verifyEnvelope } = await al("server/lib/update-envelope.mjs"), { TRUSTED_UPDATE_KEYS } = await al("server/lib/update-keys.mjs"), { readZip } = await al("server/lib/zip.mjs");
let kotu = 0; const yaz = (ok, m) => { if (!ok) kotu++; console.log(`${ok ? "✓" : "✗"} ${m}`); };
const ad = `destekofis-guncelleme-${surum}.zip`, zip = fs.readFileSync(path.join(dir, ad)), zarf = JSON.parse(fs.readFileSync(path.join(dir, "destekofis-guncelleme.json"), "utf8"));
const { manifest: m, keyId } = verifyEnvelope(zarf, TRUSTED_UPDATE_KEYS);
yaz(keyId === "destekofis-2026-1", `imza geçerli · anahtar ${keyId}`);
yaz(m.version === surum && m.channel === "stable" && m.package.name === ad && m.package.size === zip.length, `bildirge: ${m.version} · ${m.channel} · ${m.package.size} B`);
yaz(m.package.sha256 === crypto.createHash("sha256").update(zip).digest("hex"), `zip özeti ${m.package.sha256}`);
console.log(`--- sürüm notu (programda görünen)\n${m.notes}\n---`);
const girdiler = readZip(zip); const liste = Array.isArray(girdiler) ? girdiler : [...girdiler.entries()].map(([name, v]) => ({ name, data: v.data ?? v }));
const izlenen = new Set(execFileSync("git", ["-C", kok, "ls-files", "-z"], { encoding: "utf8", maxBuffer: 1 << 28 }).split("\0"));
let fark = 0, izsiz = 0, sir = [];
for (const g of liste) {
  if (g.name.endsWith("/")) continue;
  const veri = Buffer.from(g.data);
  if (!izlenen.has(g.name)) { izsiz++; console.log(`  izlenmeyen: ${g.name}`); continue; }
  const commit = execFileSync("git", ["-C", kok, "show", `HEAD:${g.name}`], { maxBuffer: 1 << 28 });
  if (!commit.equals(veri)) { fark++; console.log(`  farklı: ${g.name}`); }
  if (/PRIVATE KEY-----\s*\n[A-Za-z0-9+/=\s]{40,}/.test(veri.toString("latin1")) || /\.(pem|sqlite|db)$/i.test(g.name) || /^docs\/(devir|erp|fatura|kanit)/.test(g.name)) sir.push(g.name);
}
yaz(fark === 0 && izsiz === 0, `${liste.length} dosya commit'teki hâliyle bayt bayt aynı (farklı ${fark}, izlenmeyen ${izsiz})`);
yaz(sir.length === 0, `sır / veri tabanı / iç belge yok${sir.length ? `: ${sir.join(", ")}` : ""}`);
console.log(kotu ? `SONUÇ: ${kotu} UYUŞMAZLIK` : "SONUÇ: içerik doğrulandı"); process.exit(kotu ? 1 : 0);
