import { writeFileSync } from "node:fs";
import { boot, saat, surucu, devirYap, d4c1, d4c2 } from "./ortak.mjs";
import { uret } from "./rastgele-uret.mjs";
const SEED = Number(process.env.SEED || 1), N = Number(process.env.N || 60);
const DEVIR = "2027-01-05";
async function kos(devret) {
  const S = process.env.OZEL ? (await import("./ozel.mjs")).S : uret(SEED, N), sa = saat("2026-01-02"), side = await boot({ now: sa.now });
  try {
    const company = (await side.api.post("/api/companies", { name: "DK Sirketi" })).data.company.id;
    const d = surucu(side.api, company);
    const C = S.map(x => ({ ad: x.ad, f: {}, r: {}, log: [], oku: {} }));
    const gunler = [...new Set(S.flatMap(x => x.s.map(y => y.g)))].sort();
    const kosGun = async g => { sa.gun(g); if (process.env.KILIT === g) { await side.api.post(`/api/workspace/tax/vat-offset?hofCompany=${company}`, { month: "2026-12" }); const k = await side.api.put(`/api/admin/period-lock?hofCompany=${company}`, { lockedUntil: "2026-12-31", force: true }); console.log("kilit", g, k.status); } for (let i = 0; i < S.length; i += 1) for (const a of S[i].s) if (a.g === g) C[i].log.push(await d.uygula(C[i], a, g)); };
    for (const g of gunler.filter(x => x < DEVIR)) await kosGun(g);
    sa.gun(DEVIR);
    const out = { devret };
    for (const c of C) c.oku.once = await d.oku(c);
    if (devret) {
      const r = await devirYap(side.api, company);
      out.dur = r.dur || ""; if (r.dur) return { ...out, C: C.map(({ ad, log, oku }) => ({ ad, log, oku })) };
      out.uyarilar = r.preview.result?.plan?.uyarilar || r.preview.result?.uyarilar || null;
      out.ayirma = r.preview.result?.plan?.newYear?.mahsupAyirmalari?.length;
      const f = d4c1.liveOf(side, company);
      for (const c of C) c.devir = d4c2.read(f, "SELECT kind, amount, date, due_date AS vade, note, devir_role AS rol FROM account_entries WHERE account_id = ? AND devir_run <> '' ORDER BY note, kind, amount", c.C).map(x => Object.values(x).join("|")).concat(d4c2.read(f, "SELECT name, devir_open_minor AS m FROM plans WHERE account_id = ? ORDER BY name, m", c.C).map(x => `kart|${x.m}`));
      out.mutabakatHemen = await d.mutabakat();
    }
    for (const g of gunler.filter(x => x >= DEVIR)) await kosGun(g);
    for (const g of ["2027-01-12", "2027-02-05", "2027-03-05", "2027-05-05"]) { sa.gun(g); for (const c of C) c.oku[g] = await d.oku(c); }
    out.mutabakat = await d.mutabakat();
    return { ...out, C: C.map(({ ad, log, oku, devir }) => ({ ad, log, oku, devir })) };
  } finally { await side.server.close(); }
}
if (process.env.OUT) { const r = { devirsiz: await kos(false), devirli: await kos(true) }; writeFileSync(process.env.OUT, JSON.stringify(r)); console.log("bitti", process.env.OUT, "devir:", r.devirli.dur || "tamam", "| mutabakat", r.devirsiz.mutabakat, r.devirli.mutabakat); }
