// Yeni bulgu: v2.5.7'de geçen yılın alışıyla Mahsup Et → Gecikmiş o gün. Hücreler. node is3j.mjs <ağaç>
const [agac] = process.argv.slice(2);
const { devret } = await import(`${agac}/test/fixtures/ikiz-255-ortak.mjs`); const { islemler, saat } = await import(`${agac}/test/fixtures/para-254-ortak.mjs`); const { boot } = await import(`${agac}/test/banka-210-ortak.mjs`); const { createLogger } = await import(`${agac}/server/lib/logger.mjs`);
// [ad, eski satış, eski alış, satış vadesi, yeni satış günü, mahsup günü, bugün, tutar]
const H = [["satış 400 + alış 600, mahsup bugün tarihli", 400, 600, "2026-12-20", "2027-01-11", "2027-01-11", "2027-01-11", 600], ["aynı, mahsup dün tarihli", 400, 600, "2026-12-20", "2027-01-10", "2027-01-10", "2027-01-11", 600], ["aynı, mahsup bugün, sonra başka cariye kayıt", 400, 600, "2026-12-20", "2027-01-11", "2027-01-11", "2027-01-11", 600, 1], ["satış 4.000 + alış 1.500'e yakın: satış 4.000 + alış 5.000, mahsup 3.000", 4000, 5000, "2026-12-20", "2027-01-11", "2027-01-11", "2027-01-11", 3000]];
for (const [ad, sa, al, v, yg, mg, bugun, t, ek] of H) for (const tur of ["kilitsiz", "kilitli", "devirli"]) {
  const s = saat("2026-12-05"); const side = await boot({ log: createLogger("silent"), now: s.now }); const company = (await side.api.post("/api/companies", { name: "Deneme" })).data.company.id; const p = islemler(side.api, company);
  const C = await p.cari("Bir"), Z = await p.cari("Öbür"); await p.fatura(C, "2026-12-05", 1, { rest: "open" }, { fiyat: sa, vade: v }); s.gun("2026-12-10"); await p.fatura(C, "2026-12-10", 1, { rest: "open" }, { kind: "purchase", fiyat: al, vade: v }); s.gun("2027-01-05"); if (tur === "devirli") await devret(side.api, company); if (tur === "kilitli") await p.kilit("2026-12-31"); s.gun(yg);
  const f = await p.fatura(C, yg, 1, { rest: "open" }, { fiyat: 6000, vade: "2027-02-20" }); s.gun(bugun); const o0 = await p.oku(C); const inv = (await p.secici(C, "purchase"))[0].id; await p.mahsup(f.id, inv.startsWith("devir-") ? "entry" : "invoice", inv, t, mg); if (ek) await p.kayit(Z, "debt", 10, bugun);
  const o = await p.oku(C); const lst = (await p.api.get(p.w("accounts"))).data; const row = (lst.accounts || lst.items || lst.rows || []).find(q => q.id === C); const { rows, headers } = await p.rapor("acik-faturalar", `account=${C}`); const w = await p.api.get(p.w(`overview/vade-takip?from=2026-01-01&to=2028-12-31`));
  const vt = (w.data.rows || []).filter(q => q.direction === "in" && q.state === "overdue" && JSON.stringify(q).includes("Bir")).reduce((x, q) => x + q.amount, 0);
  console.log(ad, "·", tur, `önce ${o0.gecikmis} · mahsuptan sonra kart ${o.gecikmis} liste ${row?.overdueDebt ?? row?.overdue} Vade Takip ${vt} bakiye ${o.bakiye / 100} · ${rows.map(q => ["Fatura Tarihi", "Taraf", "Kalan"].map(k => q[headers.indexOf(k)]).join(" ")).join(" | ")}`);
  s.gun("2027-01-12"); console.log("    ertesi gün", (await p.oku(C)).gecikmis); await side.server.close();
}
process.exit(0);
