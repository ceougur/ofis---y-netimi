// DENEME ortak parçası (yalnız claude/ajan-258-motor dalı): programı boş veriyle açar; istenirse "cross-origin-opener-policy" başlığını düşürür (kök neden ayrımı için).
import http from "node:http";
import { execSync } from "node:child_process";
import { cpSync, existsSync, mkdtempSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { homedir, networkInterfaces, tmpdir } from "node:os";
import path from "node:path";
import { createApp } from "../../server/app.mjs";
import { okulServisiXlsx } from "../fixtures/okul-servisi-ornek.mjs";

export const PASS = "Prova-Admin-2026!"; export const bekle = ms => new Promise(r => setTimeout(r, ms));
export const ayar = { coopSil: false };
const asil = http.ServerResponse.prototype.writeHead;
http.ServerResponse.prototype.writeHead = function writeHead(kod, ...k) {
  if (ayar.coopSil) { const h = k.find(x => x && typeof x === "object" && !Array.isArray(x)); if (h) for (const ad of Object.keys(h)) if (/^cross-origin-opener-policy$/i.test(ad)) delete h[ad]; this.removeHeader("cross-origin-opener-policy"); }
  return asil.call(this, kod, ...k);
};
export const agAdresi = () => Object.values(networkInterfaces()).flat().find(x => x.family === "IPv4" && !x.internal)?.address || "127.0.0.1";
export const programAc = async (adres = "127.0.0.1", ek = {}) => {
  const root = mkdtempSync(path.join(tmpdir(), "destekofis-dn-")); const excel = path.join(root, "ornek.xlsx"); writeFileSync(excel, okulServisiXlsx());
  const app = createApp({ dataDir: path.join(root, "data"), backupDir: path.join(root, "backups"), logLevel: "warn", scheduleBackups: false, env: { HUKUK_ADMIN_PASSWORD: PASS, HUKUK_DATASET_AUTOSYNC: "0" }, license: { enforce: false }, ...ek });
  const { port } = await app.listen(0, "0.0.0.0"); return { app, excel, root, BASE: `http://${adres}:${port}` };
};
// macOS çöküş raporu: çöken iş parçacığının ilk kareleri (motorun kendi işlev adları).
const RAPOR = path.join(homedir(), "Library/Logs/DiagnosticReports"); const gorulen = new Set(existsSync(RAPOR) ? readdirSync(RAPOR) : []);
export const cokusRaporu = async () => {
  for (let i = 0; i < 8; i += 1) { if (existsSync(RAPOR) && readdirSync(RAPOR).some(f => !gorulen.has(f) && f.endsWith(".ips"))) break; await bekle(1000); }
  if (!existsSync(RAPOR)) return console.log("   çöküş raporu klasörü yok");
  const yeni = readdirSync(RAPOR).filter(f => !gorulen.has(f) && f.endsWith(".ips")); console.log(`   çöküş raporu ${yeni.length}`);
  for (const f of yeni.slice(0, 2)) { gorulen.add(f); try { const t = readFileSync(path.join(RAPOR, f), "utf8"); const j = JSON.parse(t.slice(t.indexOf("\n") + 1)); const is = j.threads.find(x => x.triggered) || j.threads[0]; console.log(`   ${f}: ${j.procName} · ${j.exception?.type} ${j.exception?.signal || ""} ${JSON.stringify(j.asi || j.termination?.indicator || "").slice(0, 300)}`); for (const k of is.frames.slice(0, 26)) console.log(`     # ${j.usedImages[k.imageIndex]?.name || "?"} ${k.symbol || `+${k.imageOffset}`} ${k.symbolLocation ?? ""}`.slice(0, 220)); } catch (e) { console.log(`   rapor okunamadı ${f} ${e.message}`); } }
};
// hof-home.css yanıtını geciktirir (biçem ↔ betik sırası denemesi).
const asilSon = http.ServerResponse.prototype.end; ayar.bicemGecikme = 0;
http.ServerResponse.prototype.end = function end(...a) { if (ayar.bicemGecikme && /hof-home\.css/.test(this.req?.url || "")) { setTimeout(() => asilSon.apply(this, a), ayar.bicemGecikme); return this; } return asilSon.apply(this, a); };
// Bu daldaki istemci ÇÖZÜM ADAYIDIR (hof-bekle.js + hof-stock.js'te düğme yazısı yalnız değişince yazılır). bugunkuIstemci() ikisini geri alıp yayındaki hâli kurar.
export const bugunkuIstemci = () => {
  const hedef = path.join(mkdtempSync(path.join(tmpdir(), "destekofis-ist-")), "client"); cpSync(path.resolve("client"), hedef, { recursive: true });
  const degistir = (dosya, eski, yeni) => { const f = path.join(hedef, dosya); const t = readFileSync(f, "utf8"); if (t.split(eski).length !== 2) throw new Error(`${dosya}: beklenen metin yok`); writeFileSync(f, t.replace(eski, yeni)); };
  degistir("index.html", '    <script src="/assets/hof-bekle.js?v=2.5.7"></script>\n', "");
  degistir("assets/hof-stock.js", 'const ad = service ? "Hizmeti Aç" : "Ürünü Aç"; if (submit && submit.textContent !== ad) submit.textContent = ad;', 'if (submit) submit.textContent = service ? "Hizmeti Aç" : "Ürünü Aç";');
  return hedef;
};
export const komut = k => { try { return execSync(k).toString().trim(); } catch (e) { return `(${String(e.message).split("\n")[0]})`; } };
