// I12: v2.5.3'ün GERÇEK koduyla (ESKI = o sürümün kökü) devredilmiş dosya yeni kodla açılır → 2.5.3'ün gösterdiğiyle AYNI; düzeltmesiz Devri Yenile'den sonra devirsiz ikizle aynı; ikinci yenilemede de.
import path from "node:path"; import { mkdtempSync, rmSync } from "node:fs"; import { pathToFileURL } from "node:url"; import { ac, al, defter } from "./ortak.mjs"; import { H, kos, oku, DEVIR } from "./ortak-ik.mjs";
const D = defter(), E = await import(pathToFileURL(path.join(process.env.ESKI, "test/helpers.mjs")).href), Y = await al("test/helpers.mjs"), { yenileBaslat, bitir } = await al("test/fixtures/d4c2-yenile-ortak.mjs");
const ad = "I1 I2 I3 I4 I5 I8 I8b I8d I9b I15 I16 I17 I18 I19 I21 I22 I23".split(" "), KUME = Object.fromEntries(ad.map(no => [no, H[no]])), G = ["2027-01-06", "2027-01-20", "2027-02-20", "2027-04-20"];
const siz = await kos(KUME, false, { gunler: G });
const kok = mkdtempSync(path.join(process.env.TMPDIR, "ik12-")), dizin = { dataDir: path.join(kok, "data"), backupDir: path.join(kok, "backups") }, O = {}, S = {}, hata = {};
const okuG = async (d, gunler) => { const c = {}; for (const g of gunler) { d.gun(g); c[g] = await oku(d, O); c[g].mutabakat = await d.mutabakat(); } return c; };
const a = await ac("2026-01-02", { yardimci: E, dizin }); const co = await a.sirket("Eski Devir"); a.gun("2026-11-01"); let n = 0; for (const no of ad) O[no] = { ad: `Müşteri ${String(++n).padStart(4, "0")}` }; for (const no of ad) O[no].C = await a.cari(O[no].ad);
const isler = []; for (const no of ad) KUME[no].adim.forEach(([gun, f], i) => isler.push([gun, i, no, f])); isler.sort((x, y) => (x[0] < y[0] ? -1 : x[0] > y[0] ? 1 : x[1] - y[1]));
for (const [gun, , no, f] of isler) { a.gun(gun); try { await f(a, O[no]); } catch (e) { hata[no] = String(e.message || e).slice(0, 200); } }
a.gun(DEVIR); await a.devir(); S.eski = await okuG(a, ["2027-01-06"]); await a.s.app.close();
const b = await ac("2027-01-06", { yardimci: Y, dizin, sirket: co });
try { S.acik = await okuG(b, ["2027-01-06"]); const is = await yenileBaslat(b.api, co), son = await bitir(b.api, is); S.durum1 = `${son.state} ${JSON.stringify(son.nedenler || son.error || "").slice(0, 400)}`; S.bir = await okuG(b, ["2027-01-06"]);
  b.gun("2027-01-07"); const is2 = await yenileBaslat(b.api, co), son2 = await bitir(b.api, is2); S.durum2 = `${son2.state} ${JSON.stringify(son2.nedenler || son2.error || "").slice(0, 400)}`; b.gun("2027-01-08"); S.iki = await okuG(b, ["2027-01-20", "2027-02-20", "2027-04-20"]);
} catch (e) { S.hata = e; } finally { await b.kapat(); }
const fark = (x, y) => { const b2 = [], g2 = []; for (const k in x) if (x[k] !== y[k]) { b2.push(`${k}: ${x[k]}`); g2.push(`${k}: ${y[k]}`); } return [b2.join(" ‖ ") || "aynı", g2.join(" ‖ ") || "aynı"]; };
const al1 = f => { if (S.hata) throw S.hata; return f(); };
await D.hucre("Y0", "iki yenileme de tamamlanır; Mutabakat Testi her adımda temiz", () => al1(() => ['done "" · done "" · temiz temiz temiz temiz', `${S.durum1} · ${S.durum2} · ${S.acik["2027-01-06"].mutabakat} ${S.bir["2027-01-06"].mutabakat} ${S.iki["2027-01-20"].mutabakat} ${S.iki["2027-04-20"].mutabakat}`]));
for (const no of ad) {
  await D.hucre(`${no}e`, `eski dosya yeni kodla = 2.5.3'ün gösterdiği: ${H[no].ad}`, () => al1(() => { if (hata[no]) throw new Error(hata[no]); return fark(S.eski["2027-01-06"][no], S.acik["2027-01-06"][no]); }));
  await D.hucre(`${no}y`, `Devri Yenile'den sonra = devirsiz ikiz (06.01)`, () => al1(() => fark(siz.cikti["2027-01-06"][no], S.bir["2027-01-06"][no])));
  await D.hucre(`${no}z`, `ikinci yenilemeden sonra = devirsiz ikiz (20.01, 20.02, 20.04)`, () => al1(() => { const B = [], C = []; for (const g of ["2027-01-20", "2027-02-20", "2027-04-20"]) { const [x, y] = fark(siz.cikti[g][no], S.iki[g][no]); if (x !== y) { B.push(`${g} ${x}`); C.push(`${g} ${y}`); } } return [B.join(" ‖ ") || "aynı", C.join(" ‖ ") || "aynı"]; }));
}
rmSync(kok, { recursive: true, force: true }); process.exitCode = D.bitir((process.env.BUGUN_TUTMAZ || "").split(" ").filter(Boolean)); process.exit();
