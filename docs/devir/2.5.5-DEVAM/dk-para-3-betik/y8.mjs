// Y8: v2.5.4'ün gerçek koduyla yazılmış (devirli / devredilmemiş) dosya; aynı kopya önceki ve yeni kodda açılır, bütün ekranlar okunur, sonra birkaç yeni adım atılıp yine okunur. ASAMA=kur | oku
import { A, yurut, oku, yenile, boot, islemler, saat, fark, al } from "./surucu.mjs"; import { hucre, tohumla } from "./uretec.mjs"; import * as fs from "node:fs"; import path from "node:path"; import { spawnSync } from "node:child_process";
const K = "/root/destek-ortam/dk-para-3/y8"; const asama = process.env.ASAMA || "hepsi";
const tohumlar = (process.env.TOHUM || "201").split(",").map(Number); const H = {}; for (const t of tohumlar) { tohumla(t); for (let n = 0; n < 22; n += 1) H[`Y${t}x${n}`] = hucre(); }
Object.assign(H, { I3: [A.fatura("10.11", 600, "", { taksit: 2, ilk: "10.01" }), A.iade("03.01", 0, 200), A.iadeIptal("08.01", 0)], G1: [A.kart("01.11", 2, 300, "10.03"), A.fatura("05.11", 200, "20.03"), A.cek("28.12", 300, "11.01"), A.cekIs("12.01", 0, "bounce")], KC: [A.kart("10.11", 3, 200, "10.01"), A.cek("12.12", 200, "15.01", { plan: 0, no: 1 }), A.cekIs("12.01", 0, "bounce")], M1: [A.fatura("10.11", 600, "", { taksit: 3, ilk: "10.01" }), A.iade("08.01", 0, 200), A.iade("09.01", 0, 50), A.iadeIptal("12.01", 0)] });
if (asama === "hepsi") {
  fs.rmSync(K, { recursive: true, force: true }); fs.mkdirSync(K, { recursive: true });
  const cal = (a, env) => { const r = spawnSync("node", ["--disable-warning=ExperimentalWarning", new URL(import.meta.url).pathname], { env: { ...process.env, ASAMA: a, ...env }, encoding: "utf8" }); if (r.status !== 0) console.log(a, JSON.stringify(env), "ÇIKIŞ", r.status, r.stderr.slice(-900)); process.stdout.write(r.stdout); };
  for (const d of ["d", "i"]) cal("kur", { DOSYA: d });
  for (const d of ["d", "i"]) for (const kod of ["eski", "yeni"]) { fs.cpSync(`${K}/${d}`, `${K}/${d}-${kod}`, { recursive: true }); cal("oku", { DOSYA: d, KOD: kod, ...(kod === "eski" ? { AGAC: "/root/destek-ortam/dk-para-3/eski" } : {}) }); }
  const j = n => JSON.parse(fs.readFileSync(`${K}/${n}.json`, "utf8"));
  for (const d of ["d", "i"]) { const e = j(`${d}-eski`), y = j(`${d}-yeni`); for (const a of ["acilis", "sonra"]) { const f = fark(e[a], y[a]); console.log(`== ${d === "d" ? "2.5.4 ile devredilmiş" : "devredilmemiş"} ${a}: önceki ↔ yeni kod farkı ${f.length}`); f.slice(0, 12).forEach(x => console.log("  ", x.slice(0, 500))); } console.log("yanıt farkı", fark(e.yanit, y.yanit)); }
  const kur = j("d-kur"), kurI = j("i-kur"); for (const no of ["I3", "G1", "KC", "M1"]) console.log("2.5.4 devirli", no, JSON.stringify(kur.okuma["2027-01-31"][no].toplam), JSON.stringify(kur.okuma["2027-01-31"][no].kart.map(k => k.t)), "| 2.5.4 ikiz", JSON.stringify(kurI.okuma["2027-01-31"][no].toplam), JSON.stringify(kurI.okuma["2027-01-31"][no].kart.map(k => k.t)));
  if (kur.yenilenmis) for (const no of ["I3", "G1", "KC", "M1"]) console.log("2.5.4 kendi Yenile'sinden sonra", no, JSON.stringify(kur.yenilenmis[no].toplam), JSON.stringify(kur.yenilenmis[no].kart.map(k => k.t)));
  const dy = j("d-yeni"), iy = j("i-yeni"); console.log("YENILE", JSON.stringify(dy.yenile).slice(0, 700)); fs.writeFileSync("/root/destek-ortam/dk-para-3/y8c.json", JSON.stringify({ i: { okuma: { "2027-02-20": iy.sonra }, yanit: kurI.yanit }, d: { okuma: { "2027-02-20": dy.yenilenmis }, yanit: kur.yanit } }));
  console.log("mutabakat", JSON.stringify([dy.mut, iy.mut]).slice(0, 900));
} else if (asama === "kur") {
  const { bootVersion } = await al("test/guvenilirlik/surumler.mjs"); const d = process.env.DOSYA; const yol = { dataDir: `${K}/${d}/veri`, backupDir: `${K}/${d}/yedek` }; Object.values(yol).forEach(x => fs.mkdirSync(x, { recursive: true })); let v;
  const bootIle = async o => { v = await bootVersion("v2.5.4", { ...yol, now: o.now }); return { api: await v.login(), app: v.app, server: { app: v.app, close: () => v.close() } }; };
  const r = await yurut({ devirli: d === "d", hucreler: H, okumalar: ["31.01"], bootIle, son: ({ company, O }) => { fs.writeFileSync(`${K}/${d}-O.json`, JSON.stringify({ company, O })); } }); fs.writeFileSync(`${K}/${d}-kur.json`, JSON.stringify(r)); console.log("kuruldu", d, r.mutabakat);
} else {
  const { DOSYA: d, KOD: kod } = process.env; const { company, O } = JSON.parse(fs.readFileSync(`${K}/${d}-O.json`, "utf8")); const s = saat("2027-02-20"); const side = await boot({ dataDir: `${K}/${d}-${kod}/veri`, backupDir: `${K}/${d}-${kod}/yedek`, now: s.now }); const out = { yanit: {} };
  try { const p = islemler(side.api, company); out.acilis = await oku(p, O);
    for (const no in O) { out.yanit[no] = []; for (const [, ad, f] of [A.kayit("20.02", "in", 70), ...(O[no].k.length ? [A.karttan("20.02", 0, 2, 40), A.oneriyle("20.02", O[no].k.length - 1)] : []), ...(O[no].f.length && O[no].tip !== "supplier" ? [A.faturaya("20.02", 0, 30), A.iade("20.02", 0, 20)] : [])]) try { await f(p, O[no]); out.yanit[no].push(`${ad} tamam`); } catch (e) { out.yanit[no].push(`${ad} ${e.durum} ${e.kod}`); } }
    out.sonra = await oku(p, O); if (d === "d" && kod === "yeni") { out.yenile = await yenile(side, company); out.yenilenmis = await oku(p, O); } const m = await p.ok("m", p.api.get(p.w("ledger/integrity"))); out.mut = m.checks.filter(x => x.ok === false);
  } finally { await side.server.close(); } fs.writeFileSync(`${K}/${d}-${kod}.json`, JSON.stringify(out));
}
