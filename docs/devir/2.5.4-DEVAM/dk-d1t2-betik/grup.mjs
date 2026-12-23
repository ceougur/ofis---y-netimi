// node grup.mjs <kök> <E.json> <evreler> <tohum> <adet> [ek]: devir durursa iletide adı geçen müşteriler çıkarılıp yeniden; sonuç json'una durduran: { M..: evre }
import { spawnSync } from "node:child_process"; import { existsSync, readFileSync, writeFileSync } from "node:fs";
const [kok, cikti, evreler, ...ek] = process.argv.slice(2); const b = Date.now(); const dur = existsSync(cikti + ".dur") ? JSON.parse(readFileSync(cikti + ".dur")) : {}; let tur = 0; let ileti = "";
for (;;) {
  const denetim = Object.keys(dur).length < 900 && !ek.includes("--tam") && tur < 30; void denetim;
  const h = Object.keys(dur).join(",");
  const r = spawnSync(process.execPath, ["--disable-warning=ExperimentalWarning", new URL("./kos.mjs", import.meta.url).pathname, kok, cikti, evreler, ...ek, ...(h ? ["--haric", h] : [])], { encoding: "utf8" }); tur++;
  if (r.status !== 0) { console.log("HATA", r.status, r.stderr.slice(-1500), r.stdout.slice(-300)); process.exit(1); }
  const d = JSON.parse(readFileSync(cikti)); const kotu = Object.entries(d.devir).filter(([, v]) => (Array.isArray(v) ? v.some(x => x !== "tamam") : v !== "tamam")); if (!kotu.length) { d.durduran = dur; writeFileSync(cikti, JSON.stringify(d, null, 1)); console.log("tamam", tur, "tur", Math.round((Date.now() - b) / 1000), "sn; durduran", JSON.stringify(dur), Object.entries(d.oku).map(([k, v]) => `${k} ${v.hesap} mut=${v.mut}`).join(" | "), d.nakitHata || "", JSON.stringify(d.duzeltme || "")); break; }
  const m = JSON.stringify(kotu); const adlar = [...new Set([...m.matchAll(/Cari ([A-Z][A-Z0-9_]*)/g)].map(x => x[1]))]; ileti ||= m.slice(0, 900);
  const yeniAd = adlar.filter(x => !dur[x]); if (!yeniAd.length) { console.log("AD YOK", m.slice(0, 2500)); d.durduran = dur; writeFileSync(cikti, JSON.stringify(d)); break; }
  for (const x of yeniAd) dur[x] = kotu[0][0]; writeFileSync(cikti + ".dur", JSON.stringify(dur)); if (tur === 1) console.log(kotu[0][0], ileti.slice(0, 700));
}
