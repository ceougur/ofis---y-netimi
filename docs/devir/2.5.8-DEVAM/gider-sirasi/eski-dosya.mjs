// 2.5.7'nin gerçek koduyla üretilmiş dosya yeni kodda. node eski-dosya.mjs uret <v2.5.7 ağacı> <veri klasörü> <adet> | node eski-dosya.mjs oku <ağaç> <veri klasörü>  (GS_YOL=1 | boş)
import { readFileSync, rmSync, writeFileSync } from "node:fs";
const [is, ROOT, DATA, adet] = process.argv.slice(2);
process.env.HUKUK_LICENSE_URL ||= "http://127.0.0.1:9";
process.env.VERI = DATA; process.env.KAPI = is === "uret" ? "" : "1";
let src = readFileSync(new URL("./dizi.mjs", import.meta.url), "utf8");
src = src.slice(0, src.indexOf("const say = {")).replace('boot({ now:', 'boot({ dataDir: process.env.VERI, now:');
const tmp = new URL("./_eski-gecici.mjs", import.meta.url);
writeFileSync(tmp, `${src}\nexport { Cari, plan, side, api, store }; export const tohum = n => { state = n | 0; };`);
process.argv = [process.argv[0], "x", ROOT, "1", "0", "B", "x"];
const { Cari, plan, side, api, store, tohum } = await import(tmp.href); rmSync(tmp);
const ACC = "/api/workspace/accounts";
const LISTE = `${DATA}-liste.json`;
if (is === "uret") {
  const liste = [];
  for (let i = 0; i < Number(adet); i += 1) {
    tohum(257001 + i * 7919);
    const p = plan("B"); const c = new Cari(); await c.open(p.opening);
    for (const op of p.ops) if (op.op !== "lock") await c.run(op);
    liste.push({ id: c.id, sonuc: await c.sonuc(), ids: [...c.ids], meta: [...c.meta] });
  }
  writeFileSync(LISTE, JSON.stringify(liste));
  console.log("üretildi", liste.length, "sürüm", JSON.parse(readFileSync(`${ROOT}/package.json`)).version);
} else {
  const liste = JSON.parse(readFileSync(LISTE));
  const cari = x => Object.assign(new Cari(), { id: x.id, ids: new Map(x.ids), meta: new Map(x.meta) });
  let fark = 0, iki = 0, alinan = 0, ters = 0, dokununca = 0; const ornek = [];
  for (const x of liste) {
    const c = cari(x); const s = await c.sonuc();
    if (JSON.stringify(s) !== JSON.stringify(x.sonuc)) fark += 1;
    const isaretli = [...c.meta].filter(([, m]) => m.kind === "out" && m.alive && m.marked).sort(([, a], [, b]) => (a.date < b.date ? -1 : 1));
    if (isaretli.length < 2) continue;
    iki += 1;
    if (![...c.meta].some(([, m]) => m.kind === "in" && m.alive)) continue;
    alinan += 1;
    // Kullanıcı en eski kutuyu kaldırıp yeniden işaretler (başka hiçbir şey yapmaz).
    const [k] = isaretli[0];
    if (!(await c.put(k, { expense: false })) || !(await c.put(k, { expense: true }))) continue;
    const y = await c.sonuc();
    const baska = Object.keys(y.gider).filter(z => z !== k && y.gider[z] !== s.gider[z]);
    if (baska.length) ters += 1;
    if (y.bakiye !== s.bakiye) { dokununca += 1; if (ornek.length < 4) ornek.push({ bakiye: [s.bakiye / 100, y.bakiye / 100], gider: [s.gider, y.gider] }); }
  }
  const butun = await api.get("/api/workspace/ledger/integrity");
  console.log(JSON.stringify({ yol: process.env.GS_YOL || "bugünkü", kisi: liste.length, guncellemeyleDegisen: fark, ikiIsaretliOdemeli: iki, ayricaAlinanParali: alinan, enEskiKutuCevrilinceBaskaOdemesiDegisen: ters, bakiyesiDegisen: dokununca, mutabakat: butun.data.ok }));
  for (const o of ornek) console.log(JSON.stringify(o));
}
await side.server.close?.();
process.exit(0);
