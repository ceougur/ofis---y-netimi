// Rastgele cariler: V sürümünün gerçek koduyla devredilir, ROOT koduyla açılır; Yenile → adımlar → Yenile → okuma → Geri Al
import { mkdtempSync, writeFileSync } from "node:fs"; import path from "node:path"; import { tmpdir } from "node:os";
import { boot, saat, surucu, devirYap, d4c1, d4c2, surum } from "./ortak.mjs"; import { uret } from "./rastgele-uret.mjs";
const SEED = Number(process.env.SEED), N = Number(process.env.N), V = process.env.V, ILKYENILE = process.env.ILKYENILE !== "0";
const kok = mkdtempSync(path.join(tmpdir(), "dk-yen-")), dizin = { dataDir: path.join(kok, "data"), backupDir: path.join(kok, "b") };
const S = uret(SEED, N), C = S.map(x => ({ ad: x.ad, f: {}, r: {}, log: [], oku: {} })), gunler = [...new Set(S.flatMap(x => x.s.map(y => y.g)))].sort();
const kosGun = async (sa, d, g) => { sa.gun(g); for (let i = 0; i < S.length; i += 1) for (const a of S[i].s) if (a.g === g) C[i].log.push(await d.uygula(C[i], a, g)); };
const out = { V, adimlar: [] }; const yaz = x => { out.adimlar.push(x); console.log(x); };
let company; const s1 = saat("2026-01-02");
const eski = await surum.bootVersion(V, { ...dizin, now: s1.now, env: { HUKUK_LICENSE_URL: "http://127.0.0.1:9" } });
try { const api = await eski.login(); company = (await api.post("/api/companies", { name: "DK Sirketi" })).data.company.id; const d = surucu(api, company);
  for (const g of gunler.filter(x => x < "2027-01-05")) await kosGun(s1, d, g); s1.gun("2027-01-05"); for (const c of C) c.oku.once = await d.oku(c); const r = await devirYap(api, company); yaz(`${V} devir: ${r.dur || "tamam"}`); } finally { await eski.close(); }
const sa = saat("2027-01-06"), side = await boot({ ...dizin, now: sa.now });
const yenile = async ad => { try { const j = await d4c2.yenileBaslat(side.api, company); const son = await d4c2.bitir(side.api, j); yaz(`${ad}: ${son.state} ${son.state === "done" ? "" : JSON.stringify(son.nedenler || son).slice(0, 2500)} | mutabakat ${await d.mutabakat()}`); return son; } catch (e) { yaz(`${ad}: HATA ${e.message.slice(0, 2500)}`); return null; } };
const d = surucu(side.api, company);
try {
  if (ILKYENILE) await yenile("Yenile 1");
  for (const g of gunler.filter(x => x > "2027-01-05")) await kosGun(sa, d, g);
  sa.gun("2027-01-10"); await yenile("Yenile 2"); await yenile("Yenile 3");
  for (const g of ["2027-01-12", "2027-02-05", "2027-03-05", "2027-05-05"]) { sa.gun(g); for (const c of C) c.oku[g] = await d.oku(c); }
  yaz(`mutabakat son: ${await d.mutabakat()}`);
  if (process.env.GERIAL !== "0") { sa.gun("2027-01-11"); try { const code = side.server.app.companies.get(company).code || "002"; const g = await d4c1.geriAl(side.api, { company, code }); yaz(`Geri Al: ${g.job.state} ${g.job.state === "done" ? "" : JSON.stringify(g.job).slice(0, 1200)} | mutabakat ${await d.mutabakat()}`); sa.gun("2027-01-05"); for (const c of C) c.oku.geri = await d.oku(c); const f = C.filter(c => { const x = ({ acik, toplamlar, ...r }) => JSON.stringify(r); return x(c.oku.geri) !== x(c.oku.once); }); yaz(`Geri Al sonrası devir öncesiyle farklı cari: ${f.length} ${f.slice(0, 5).map(c => c.ad)}`); } catch (e) { yaz(`Geri Al: HATA ${e.message.slice(0, 1200)}`); } }
} finally { out.C = C.map(({ ad, log, oku }) => ({ ad, log, oku })); writeFileSync(process.env.OUT, JSON.stringify(out)); await side.server.app.close(); }
