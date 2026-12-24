// node p2.mjs <girdi…> : devir GERÇEK 2.5.4 ile; sonra aynı dosyanın iki kopyası — biri 2.5.4 ile, biri yeni kodla açılıp aynı işlemlerle sürer
import { cpSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs"; import path from "node:path";
import { at, cariGor, devret, ekranlar, saat, seri, uygula } from "./motor.mjs"; import { karsilastir } from "./karsi.mjs";
const { bootVersion } = await import(`${process.env.AGAC}/test/guvenilirlik/surumler.mjs`);
const T = `${process.env.TMPDIR}/p2-${process.pid}`; const DG = "2027-01-05";
const ac = async (surum, dir, s) => { mkdirSync(`${dir}/d`, { recursive: true }); const v = await bootVersion(surum, { dataDir: `${dir}/d`, backupDir: `${dir}/b`, now: s.now }); return { v, api: await v.login() }; };
for (const g of process.argv.slice(2)) {
  const S = JSON.parse(readFileSync(g)); const cik = new Set(); let hucreler, O, co, tam = false; const s = saat("2026-09-01"); const A = `${T}/A`;
  for (let n = 0; n < 8 && !tam; n += 1) {
    rmSync(T, { recursive: true, force: true }); s.gun("2026-09-01"); hucreler = Object.fromEntries(Object.entries(S.hucreler).filter(([no]) => !cik.has(no)));
    const { v, api } = await ac("v2.5.4", A, s);
    try {
      const r = await api.post("/api/companies", { name: "Ikiz" }); co = r.data.company.id; const c = { api, co, s, devirli: true, devredildi: false }; O = {};
      for (const no of Object.keys(hucreler)) O[no] = { ad: `C${no}_`, C: (await api.post(at("/api/workspace/accounts", co), { name: `C${no}_`, type: S.tipler[no] || "customer" })).data.id, n: {} };
      const gunler = [...new Set([...Object.values(hucreler).flatMap(h => h.map(i => i.gun)).filter(x => x < DG), DG])].sort();
      for (const gun of gunler) { s.gun(gun); for (const [no, h] of Object.entries(hucreler)) for (const i of h) if (i.gun === gun && gun < DG) await uygula(c, O[no], i).catch(e => console.log("hata", e.message.slice(0, 100))); }
      await devret(api, co); tam = true;
    } catch (e) { const a = [...new Set([...String(e.message).matchAll(/C(\d+)_/g)].map(x => x[1]))]; console.log("DURDU", String(e.message).slice(0, 300), a.join()); if (!a.length) throw e; a.forEach(x => cik.add(x)); } finally { await v.close(); }
  }
  cpSync(A, `${T}/B`, { recursive: true });
  const sur = async (surum, dir) => {
    const o2 = structuredClone(O); s.gun(DG); const { v, api } = await ac(surum, dir, s); const c = { api, co, s, devirli: true, devredildi: true };
    const son = { iz: Object.fromEntries(Object.keys(o2).map(n => [n, []])), ekran: {}, uyari: [] };
    try { const ok = ["2027-01-05", "2027-01-20", "2027-02-28", "2027-06-30"]; const gunler = [...new Set([...Object.values(hucreler).flatMap(h => h.map(i => i.gun)).filter(x => x >= DG), ...ok])].sort(); const bas = async gun => { son.ekran[gun] = { ek: await ekranlar(c, o2), cari: Object.fromEntries(await seri(Object.keys(o2), async no => [no, await cariGor(c, o2[no])])) }; };
      await bas("2027-01-05 ilk");
      for (const gun of gunler) { s.gun(gun); for (const [no, h] of Object.entries(hucreler)) for (const [x, i] of h.entries()) if (i.gun === gun) { let y; try { y = await uygula(c, o2[no], i); } catch (e) { y = `HATA ${e.message}`; } son.iz[no].push([y, await cariGor(c, o2[no])]); } if (ok.includes(gun)) await bas(gun); }
    } finally { await v.close(); } return son; };
  const a = await sur("v2.5.4", A), b = await sur(process.env.SURUM || "guncel", `${T}/B`);
  const { fark, dur } = karsilastir(a, b); const cari = {}; for (const f of fark) (cari[f.no] ||= []).push(f);
  console.log(`== P2 ${g}: cari ${Object.keys(hucreler).length} fark ${fark.length} duran ${dur.size}`); for (const [no, l] of Object.entries(cari)) { console.log(`--- C${no} ${[...new Set(l.map(f => f.alan))].join(",")}`); console.log(`   ${l[0].yer} ${l[0].alan}\n     2.5.4 ${String(l[0].a).slice(0, 300)}\n     yeni  ${String(l[0].b).slice(0, 300)}`); }
  writeFileSync(`s-p2-${path.basename(g)}`, JSON.stringify({ ...S, fark })); rmSync(T, { recursive: true, force: true });
}
