// Yaşam döngüsü (c): KOD=<ağaç>. Devirsiz ikiz ile karşılaştırma. node yasam.mjs <tohum> <adet>
import { pathToFileURL } from "node:url";
import { kos, musteri, okuHepsi } from "./dk.mjs";
const KOD = process.env.KOD, m = u => import(pathToFileURL(`${KOD}/${u}`).href);
const { yenileBaslat, bitir, oturum } = await m("test/fixtures/d4c2-yenile-ortak.mjs"), { geriAl, ADMIN_PASSWORD } = await m("test/fixtures/devir-d4c1-ortak.mjs"), { previewOf } = await m("test/fixtures/devir-d4b1-ortak.mjs"), { waitJob } = await m("test/fixtures/devir-d4b2-ortak.mjs");
const [T, N] = process.argv.slice(2).map(Number), K = {};
// K'den önceki Ocak iadesi / kart kapatma ve devir sonrası vade değişimi (BULGU 1) bu betikte yok.
const ms = Array.from({ length: N }, (_, i) => musteri(T * 7919 + i * 31).filter(a => !(a.gun > "2026-12-31" && ["dag", "kap"].includes(a.tur))));
const kopya = l => JSON.parse(JSON.stringify(l.map(o => o.oku)));
const al = async (c, ad) => { const { p, liste, xlsxSheets } = c; const eski = liste.map(o => ({ ...o.oku })); for (const o of liste) o.oku = {}; await okuHepsi(p, liste, xlsxSheets, ad); await p.mutabakat(ad); const r = liste.map(o => o.oku[ad]); liste.forEach((o, i) => { o.oku = eski[i]; }); return r; };
const devret = async (c, cutoff) => { const g = { company: c.company, cutoff, option: "borc-alacak" }, api = c.side.api; const on = await previewOf(api, g); if (on.state !== "done") throw new Error(JSON.stringify(on.error)); const b = await api.post("/api/admin/devir/uygula", { ...g, previewId: on.id }); if (b.status !== 200) throw new Error(`devir ${b.status} ${JSON.stringify(b.data).slice(0, 900)}`); const j = await waitJob(api, b.data.id); if (j.state !== "done") throw new Error(`devir ${cutoff}: ${JSON.stringify(j.nedenler || j).slice(0, 1500)}`); };
const duzelt = async (c, p, liste) => { for (const o of liste) { if (o.no % 3 === 0) await p.kayit(o.C, "in", 137.45, "2026-12-29"); else if (o.no % 3 === 1) await p.kart(o.C, "2026-12-30", 222.22, 2, "2027-01-08"); } };
const surum = async devirli => {
  const R = {};
  await kos({ KOD, devirli, tohum: T, adet: N, kilit: 0, musteriler: ms, DBG: async c => {
    const { gun, side, s, company, p, liste, islemler } = c, code = side.server.app.companies.get(company).code;
    if (gun === "2027-01-07") {
      R["0 devir"] = await al(c, "2027-01-07");
      if (devirli) {
        const { job } = await geriAl(side.api, { company, code }); if (job.state !== "done") throw new Error(`geri al ${JSON.stringify(job).slice(0, 800)}`);
        for (const o of liste) for (const f of o.f) delete f.arsiv;
        R["1 geri al"] = await al(c, "2027-01-07"); await devret(c, "2026-12-31"); for (const o of liste) for (const f of o.f) f.arsiv = `arsiv:2026:${f.id}`;
        R["2 yeniden devir"] = await al(c, "2027-01-07");
      } else R["1 geri al"] = R["2 yeniden devir"] = R["0 devir"];
    }
    if (gun === "2027-01-20") {
      R["3 ocak"] = await al(c, "2027-01-20");
      if (devirli) {
        for (const i of [1, 2]) { const j = await bitir(side.api, await yenileBaslat(side.api, company)); if (j.state !== "done") throw new Error(`yenile ${i}: ${JSON.stringify(j.nedenler || j).slice(0, 1500)}`); R[`4 düzeltmesiz yenile ${i}`] = await al(c, "2027-01-20"); }
        const job = await yenileBaslat(side.api, company), pa = islemler(side.api, company, u => oturum(u, company, job));
        await duzelt(c, pa, liste); const j = await bitir(side.api, job); if (j.state !== "done") throw new Error(`düzeltmeli yenile: ${JSON.stringify(j.nedenler || j).slice(0, 1500)}`);
        R["5 düzeltmeli yenile"] = await al(c, "2027-01-20");
        // yedek al / değiştir / geri yükle
        const b = await p.ok("yedek", side.api.post("/api/admin/backups", { scope: "one", companyId: company })); await p.kayit(liste[0].C, "in", 11, "2027-01-20");
        await p.ok("geri yükle", side.api.post("/api/admin/backups/restore", { name: b.name, company, confirm: code, password: ADMIN_PASSWORD })); R["6 yedekten"] = await al(c, "2027-01-20");
      } else { R["4 düzeltmesiz yenile 1"] = R["4 düzeltmesiz yenile 2"] = R["3 ocak"]; await duzelt(c, p, liste); R["5 düzeltmeli yenile"] = R["6 yedekten"] = await al(c, "2027-01-20"); }
    }
    if (gun === "2027-04-20") {
      for (const o of liste) if (o.no % 2 === 0) { await p.kayit(o.C, "in", 50, "2027-04-20"); }
      s.gun("2027-12-20"); for (const o of liste) if (o.no % 4 === 1) await p.kart(o.C, "2027-12-20", 240, 2, "2028-01-10");
      s.gun("2028-01-05"); if (devirli) await devret(c, "2027-12-31"); s.gun("2028-01-20"); R["7 ikinci devir"] = await al(c, "2028-01-20");
    }
  } });
  return R;
};
process.env.OKUSUZ = "2027-01-06";
const [S, D] = [await surum(false), await surum(true)];
const once = new Set(), AL = ["bakiye", "gecikmis", "supheli", "kartGec", "liste", "kalan", "taksit", "acik", "wa", "nakit", "yas"];
for (const ad of Object.keys(D).sort()) { const f = []; D[ad].forEach((y, i) => { const a = AL.filter(k => JSON.stringify(y[k]) !== JSON.stringify(S[ad][i][k])); if (a.length) f.push(`${i}:${a.join("/")}`); }); console.log(`${ad}: farklı müşteri ${f.length}/${N}`, f.slice(0, 14).join("  ")); }
if (process.env.GOR) for (const i of process.env.GOR.split(",").map(Number)) { console.log(i, JSON.stringify(ms[i])); for (const ad of Object.keys(D).sort()) for (const k of ["taksit", "acik", "gecikmis"]) if (JSON.stringify(D[ad][i][k]) !== JSON.stringify(S[ad][i][k])) console.log(ad, k, "\n  siz", JSON.stringify(S[ad][i][k]), "\n  li ", JSON.stringify(D[ad][i][k])); }
process.exit(0);
