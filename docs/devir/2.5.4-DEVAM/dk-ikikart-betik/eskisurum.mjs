// (d) v2.5.x ile girilip DEVREDİLEN dosya → kopyaları t254-birlesik4 ve t254-ikikart kodunda açılır; aynı devir sonrası adımlar; bütün okumalar bayt bayt. Sonra (yeni) Devri Yenile ↔ devirsiz ikiz (gün 20.01).
// node eskisurum.mjs hazirla <v> <tohum> <adet> <dizin> | sur <dizin> <çıktı> [yenile] ; fark <a> <b>
import { cpSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { pathToFileURL } from "node:url";
import { ISLEM, musteri, okuHepsi } from "./dk.mjs";
const KOD = process.env.KOD, m = u => import(pathToFileURL(`${KOD}/${u}`).href), [k, ...a] = process.argv.slice(2);
const adimla = async (p, liste, s, bas, son) => { for (const gun of [...new Set(liste.flatMap(o => o.adim.map(x => x.gun)))].sort()) { if (gun < bas || gun > son) continue; s.gun(gun); for (const o of liste) for (const [i, x] of o.adim.entries()) if (x.gun === gun) try { await ISLEM[x.tur](p, o, x); } catch (e) { if (!/: [45]\d\d /.test(String(e.message))) throw e; o.red.push(`${i}:${x.tur}:${/: ([45]\d\d)/.exec(e.message)[1]}`); } } };
if (k === "fark") {
  const [A, B] = a.map(f => JSON.parse(readFileSync(f))); let n = 0, t = 0; const say = {};
  A.forEach((x, i) => { let f = []; for (const d in x.oku) for (const al in x.oku[d]) { t += 1; if (JSON.stringify(x.oku[d][al]) !== JSON.stringify(B[i].oku[d]?.[al])) { f.push(`${d}:${al}`); say[al] = (say[al] || 0) + 1; } } if (x.red.join() !== B[i].red.join()) f.push("red"); if (f.length) { n += 1; if (n < 9) console.log(i, x.adim.map(y => y.gun.slice(5) + y.tur + (y.sira ?? "")).join(" "), "|", f.slice(0, 6).join(" ")); } });
  console.log(`farklı müşteri ${n}/${A.length} (okunan alan ${t})`, JSON.stringify(say)); process.exit(0);
}
const { islemler, saat } = await m("test/fixtures/para-254-ortak.mjs"), { takas } = await m("test/fixtures/devir-d4b2-ortak.mjs"), { boot, xlsxSheets } = await m("test/banka-210-ortak.mjs");
if (k === "hazirla") {
  const { bootVersion } = await m("test/guvenilirlik/surumler.mjs"), [v, T, N, dir] = a, s = saat("2026-01-02"), d = { dataDir: `${dir}/data`, backupDir: `${dir}/backups` }; mkdirSync(dir, { recursive: true });
  const e = await bootVersion(v, { ...d, now: s.now, env: { HUKUK_LICENSE_URL: "http://127.0.0.1:9" } }), api = await e.login();
  const company = (await api.post("/api/companies", { name: "Eski" })).data.company.id, p = islemler(api, company), liste = []; s.gun("2026-12-01");
  for (let i = 0; i < +N; i += 1) { const ad = `Mst${String(i).padStart(4, "0")}`; liste.push({ no: i, ad, adim: musteri(+T * 7919 + i * 31), C: await p.cari(ad), k: [], f: [], acik: [], red: [], oku: {} }); }
  await adimla(p, liste, s, "2026-12-01", "2027-01-04"); 
  await e.close(); cpSync(dir, `${dir}-siz`, { recursive: true });
  const e2 = await bootVersion(v, { ...d, now: s.now, env: { HUKUK_LICENSE_URL: "http://127.0.0.1:9" } }), api2 = await e2.login(); s.gun("2027-01-05");
  const { job } = await takas(api2, { company }); if (job.state !== "done") throw new Error(JSON.stringify(job.nedenler || job).slice(0, 1500));
  await e2.close(); writeFileSync(`${dir}/liste.json`, JSON.stringify({ company, liste })); writeFileSync(`${dir}-siz/liste.json`, JSON.stringify({ company, liste, siz: 1 })); console.log("hazır", v, liste.length, "red", liste.flatMap(o => o.red).length); process.exit(0);
}
if (k === "sur") {
  const { company, liste, siz } = JSON.parse(readFileSync(`${a[0]}/liste.json`)), kop = `${a[0]}-kopya-${process.pid}`; cpSync(a[0], kop, { recursive: true });
  const s = saat("2027-01-06"), side = await boot({ dataDir: `${kop}/data`, backupDir: `${kop}/backups`, now: s.now }), p = islemler(side.api, company);
  if (!siz) for (const o of liste) for (const f of o.f) f.arsiv = `arsiv:2026:${f.id}`;
  for (const o of liste) { const by = new Map(o.f.map(f => [f.id, f])); o.acik = o.acik.map(f => by.get(f.id) || f); }
  const oku = async g => { s.gun(g); await okuHepsi(p, liste, xlsxSheets, g); await p.mutabakat(g); };
  await oku("2027-01-07"); if (a[2] === "yenile") { const { yenileBaslat, bitir } = await m("test/fixtures/d4c2-yenile-ortak.mjs"); const j = await bitir(side.api, await yenileBaslat(side.api, company)); if (j.state !== "done") throw new Error(JSON.stringify(j.nedenler || j).slice(0, 1500)); await oku("2027-01-07"); }
  await adimla(p, liste, s, "2027-01-08", "2027-01-19"); await oku("2027-01-20"); await oku("2027-02-20");
  writeFileSync(a[1], JSON.stringify(liste)); await side.server.app.close(); console.log("tamam", KOD.slice(-8), a[2] || ""); process.exit(0);
}
