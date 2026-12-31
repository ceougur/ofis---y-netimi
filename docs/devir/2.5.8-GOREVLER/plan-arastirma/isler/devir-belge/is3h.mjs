// İş 3: mahsuptan sonra Gecikmiş; aynı gün, ertesi gün, vadeli/vadesi geçmiş yeni satış. node is3h.mjs <ağaç>
const [agac] = process.argv.slice(2);
const { devret, sorgu } = await import(`${agac}/test/fixtures/ikiz-255-ortak.mjs`); const { islemler, saat } = await import(`${agac}/test/fixtures/para-254-ortak.mjs`); const { boot } = await import(`${agac}/test/banka-210-ortak.mjs`); const { liveOf } = await import(`${agac}/test/fixtures/devir-d4c1-ortak.mjs`); const { createLogger } = await import(`${agac}/server/lib/logger.mjs`);
for (const vade of ["2027-02-20", "2027-01-11"]) for (const devirli of [false, true]) {
  const s = saat("2026-12-05"); const side = await boot({ log: createLogger("silent"), now: s.now }); const company = (await side.api.post("/api/companies", { name: "Deneme" })).data.company.id; const p = islemler(side.api, company);
  const C = await p.cari("Bir"); const Z = await p.cari("Öbür"); await p.fatura(Z, "2026-12-05", 1, { rest: "open" }, { fiyat: 900, vade: "2026-12-20" }); await p.fatura(C, "2026-12-05", 1, { rest: "open" }, { fiyat: 400, vade: "2026-12-20" }); s.gun("2026-12-10"); await p.fatura(C, "2026-12-10", 1, { rest: "open" }, { kind: "purchase", fiyat: 400, vade: "2026-12-20" });
  s.gun("2027-01-05"); if (devirli) await devret(side.api, company); s.gun("2027-01-11"); const y = devirli ? "devirli " : "devirsiz";
  const oz = async e => { const { headers, rows } = await p.rapor("acik-faturalar", `account=${C}`); const o = await p.oku(C); console.log(y, `vade ${vade}`, e, `bakiye ${o.bakiye / 100} gecikmiş ${o.gecikmis} · ${rows.map(q => ["Fatura Tarihi", "Taraf", "Kalan"].map(k => q[headers.indexOf(k)]).join(" ")).sort().join(" | ") || "yok"}`); };
  await oz("önce"); const f = await p.fatura(C, "2027-01-11", 1, { rest: "open" }, { fiyat: 1000, vade }); await oz("yeni satış"); const inv = (await p.secici(C, "purchase"))[0]?.id; if (!inv) { console.log(y, "aday yok"); await side.server.close(); continue; }
  await p.mahsup(f.id, inv.startsWith("devir-") ? "entry" : "invoice", inv, 400, "2027-01-11"); await oz("mahsup"); await oz("yeniden okuma"); s.gun("2027-01-12"); await oz("ertesi gün"); s.gun("2027-02-25"); await oz("25.02");

  await side.server.close();
}
process.exit(0);
