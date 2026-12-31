// İki yıllık ikiz: node <betik> <ağaç>. hucreler: {no:{ad, adim:[[gün, f(p,o)]]}}; 05.01.2027 ve 05.01.2028'de devir ya da Dönem Kilidi. okumalar: gün → acik faturalar + bakiye.
export async function ikiYil(agac, hucreler, { okumalar = [], bitiste = null } = {}) {
  const { devret } = await import(`${agac}/test/fixtures/ikiz-255-ortak.mjs`);
  const { islemler, saat } = await import(`${agac}/test/fixtures/para-254-ortak.mjs`);
  const { boot } = await import(`${agac}/test/banka-210-ortak.mjs`);
  const { liveOf } = await import(`${agac}/test/fixtures/devir-d4c1-ortak.mjs`);
  const { createLogger } = await import(`${agac}/server/lib/logger.mjs`);
  const sonuc = {};
  for (const devirli of [false, true]) {
    const s = saat("2026-09-01"); const side = await boot({ log: createLogger("silent"), now: s.now });
    const company = (await side.api.post("/api/companies", { name: "Deneme" })).data.company.id; const p = islemler(side.api, company);
    const O = {}; for (const no of Object.keys(hucreler)) O[no] = { C: await p.cari(`Cari ${no}`), f: [], not: [] };
    const gunler = [...new Set([...Object.values(hucreler).flatMap(h => h.adim.map(a => a[0])), "2027-01-05", "2028-01-05", ...okumalar])].sort();
    const r = {};
    for (const gun of gunler) {
      s.gun(gun);
      if (gun.endsWith("-01-05")) { const y = Number(gun.slice(0, 4)) - 1; if (devirli) await devret(side.api, company, `${y}-12-31`); else await p.kilit(`${y}-12-31`); if (devirli && y === 2026) for (const o of Object.values(O)) for (const f of o.f) f.arsiv ||= `arsiv:2026:${f.id}`; }
      for (const [no, h] of Object.entries(hucreler)) for (const [g, f] of h.adim) if (g === gun) await f(p, O[no]);
      if (okumalar.includes(gun)) { await p.mutabakat(gun); for (const [no, o] of Object.entries(O)) {
        const { headers, rows } = await p.rapor("acik-faturalar", `account=${o.C}`); const i = ["Fatura Tarihi", "Fatura No", "Taraf", "Kalan"].map(a => headers.indexOf(a));
        const t = await p.oku(o.C); (r[no] ||= {})[gun] = `bakiye ${t.bakiye / 100} gecikmiş ${t.gecikmis} · açık: ${rows.map(x => [x[i[0]], x[i[2]], x[i[3]]].join(" ")).sort().join(" | ") || "yok"}`;
      } }
    }
    if (bitiste) await bitiste({ devirli, p, O, side, company, dosya: liveOf(side, company), s });
    sonuc[devirli ? "devirli" : "devirsiz"] = r; r.not = Object.fromEntries(Object.entries(O).map(([k, o]) => [k, o.not]));
    await side.server.close();
  }
  return sonuc;
}
export const yaz = (H, r) => { for (const [no, h] of Object.entries(H)) { console.log(`\n${no}) ${h.ad}`); for (const gun of Object.keys(r.devirsiz[no])) { const a = r.devirsiz[no][gun], b = r.devirli[no][gun]; console.log(`  ${gun} devirsiz: ${a}\n  ${gun} devirli : ${b}${a === b ? "" : "   <<< FARK"}`); } for (const ad of ["devirsiz", "devirli"]) for (const n of r[ad].not[no]) console.log(`    ${ad}: ${n}`); } };
