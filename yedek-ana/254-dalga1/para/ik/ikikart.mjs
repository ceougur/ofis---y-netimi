// İKİ KARTLI MÜŞTERİ (BM-254-IKI-KART) — küçük örnekler: devirli ↔ devirsiz. Kullanım: KOD=<kod kopyası> node ikikart.mjs
const KOD = process.env.KOD; const FIX = process.env.FIX || KOD;
const { boot } = await import(`${KOD}/test/banka-210-ortak.mjs`); const { takas } = await import(`${KOD}/test/fixtures/devir-d4b2-ortak.mjs`);
const { islemler, saat, kurus } = await import(`${FIX}/test/fixtures/para-254-ortak.mjs`);
import { mkdtempSync, rmSync } from "node:fs"; import path from "node:path"; import { tmpdir } from "node:os";
const kart = (count, firstDue) => ({ cash: [], rest: "installments", installments: { count, firstDue, everyMonths: 1 } }); const acik = { rest: "open" };
// adımlar: [gün, işlev(p, o)]
const H = {
  IK1: { ad: "f1 3×300 (01.02), 05.12 bağsız 600, f2 2×300 (15.01; 20.12)", adim: [["2026-12-01", async (p, o) => { o.f1 = await p.fatura(o.C, "2026-12-01", 3, kart(3, "2027-02-01")); }], ["2026-12-05", (p, o) => p.kayit(o.C, "in", 600, "2026-12-05")], ["2026-12-20", async (p, o) => { o.f2 = await p.fatura(o.C, "2026-12-20", 2, kart(2, "2027-01-15")); }]] },
  IK2: { ad: "aynısı, ödeme iki karttan SONRA (25.12)", adim: [["2026-12-01", async (p, o) => { o.f1 = await p.fatura(o.C, "2026-12-01", 3, kart(3, "2027-02-01")); }], ["2026-12-20", async (p, o) => { o.f2 = await p.fatura(o.C, "2026-12-20", 2, kart(2, "2027-01-15")); }], ["2026-12-25", (p, o) => p.kayit(o.C, "in", 600, "2026-12-25")]] },
  IK3: { ad: "tek kart 3×300 (01.02), 05.12 bağsız 600, sonra vadesi 15.01 açık fatura 600", adim: [["2026-12-01", async (p, o) => { o.f1 = await p.fatura(o.C, "2026-12-01", 3, kart(3, "2027-02-01")); }], ["2026-12-05", (p, o) => p.kayit(o.C, "in", 600, "2026-12-05")], ["2026-12-20", async (p, o) => { o.f2 = await p.fatura(o.C, "2026-12-20", 2, acik, { vade: "2027-01-15" }); }]] },
  IK4: { ad: "elle iki kart: 900 = 3×300 (01.02), 05.12 bağsız 600, 600 = 2×300 (15.01; 20.12)", adim: [["2026-12-01", (p, o) => p.kart(o.C, "2026-12-01", 900, 3, "2027-02-01")], ["2026-12-05", (p, o) => p.kayit(o.C, "in", 600, "2026-12-05")], ["2026-12-20", (p, o) => p.kart(o.C, "2026-12-20", 600, 2, "2027-01-15")]] },
  IK5: { ad: "açık fatura 600 (vade 15.01, 01.12), 05.12 bağsız 600, sonra kart 3×300 (10.01; 20.12)", adim: [["2026-12-01", async (p, o) => { o.f1 = await p.fatura(o.C, "2026-12-01", 2, acik, { vade: "2027-03-15" }); }], ["2026-12-05", (p, o) => p.kayit(o.C, "in", 600, "2026-12-05")], ["2026-12-20", async (p, o) => { o.f2 = await p.fatura(o.C, "2026-12-20", 3, kart(3, "2027-01-10")); }]] },
};
const secim = (process.argv[2] || Object.keys(H).join(",")).split(",");
async function kos(devirli) {
  const kok = mkdtempSync(path.join(tmpdir(), "ikikart-")); const s = saat("2026-01-02"); const side = await boot({ dataDir: path.join(kok, "data"), backupDir: path.join(kok, "backups"), now: s.now }); const O = {}; const cikti = {};
  try {
    const company = (await side.api.post("/api/companies", { name: "İki Kart" })).data.company.id; const p = islemler(side.api, company);
    for (const no of secim) { O[no] = {}; }
    s.gun("2026-12-01"); for (const no of secim) O[no].C = await p.cari(`Cari ${no}`);
    const gunler = [...new Set(secim.flatMap(no => H[no].adim.map(a => a[0])))].sort();
    for (const g of gunler) { s.gun(g); for (const no of secim) for (const [gun, f] of H[no].adim) if (gun === g) await f(p, O[no]); }
    s.gun("2027-01-05");
    if (devirli) { const { job } = await takas(side.api, { company }); if (job.state !== "done") throw new Error(`devir: ${JSON.stringify(job.nedenler || job).slice(0, 900)}`); }
    for (const gun of ["2027-01-20", "2027-02-20"]) { s.gun(gun);
      for (const no of secim) { const o = await p.oku(O[no].C); const cari = await p.ok("cari", side.api.get(p.w(`accounts/${O[no].C}`))); const kartlar = [];
        for (const k of cari.plans || []) { const d = await p.ok("kart", side.api.get(p.w(`plans/${k.id}`))); kartlar.push({ tut: kurus(d.totals.total), kalan: kurus(d.totals.remaining), odenen: kurus(d.totals.paid), t: (d.schedule || d.items || []).map(i => `${String(i.dueDate).slice(5)}:${kurus(i.remaining ?? i.left ?? (i.amount - (i.paid || 0))) / 100}`).join(" ") }); }
        kartlar.sort((a, b) => b.tut - a.tut); (cikti[no] ??= {})[gun] = `bakiye ${o.bakiye / 100} gecikmiş ${o.gecikmis.split("/").map(x => x / 100).join("/")} · ${kartlar.map(k => `${k.tut / 100}/${k.odenen / 100}/${k.kalan / 100} [${k.t}]`).join(" ; ")} · açık ${JSON.stringify((await p.acikFaturalar(O[no].C)).satirlar.map(r => [r.vade, r.kalan / 100]))}`; } }
    return cikti;
  } finally { await side.server.app.close(); rmSync(kok, { recursive: true, force: true }); }
}
const [siz, li] = [await kos(false), await kos(true)];
for (const no of secim) { console.log(`\n${no} ${H[no].ad}`); for (const g of Object.keys(siz[no])) { console.log(`  ${g} devirsiz ${siz[no][g]}`); console.log(`  ${g} devirli  ${li[no][g]}${siz[no][g] === li[no][g] ? "  =" : "  ≠"}`); } }
process.exit(0);
