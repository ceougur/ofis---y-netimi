const R = process.argv[2]; const { boot } = await import(`${R}/test/banka-210-ortak.mjs`); const { islemler, saat } = await import(`${R}/test/fixtures/para-254-ortak.mjs`);
const s = saat("2026-12-20"); const side = await boot({ now: s.now }); const co = (await side.api.post("/api/companies", { name: "D" })).data.company.id; const p = islemler(side.api, co);
const bak = async (ad, C) => console.log(ad.padEnd(52), (await p.ok("k", p.api.get(p.w(`accounts/${C}`)))).totals.balance);
const kutu = (C, id, t, g, v) => p.ok("kutu", p.api.put(p.w(`accounts/${C}/entries/${id}`), { kind: "out", amount: String(t), date: g, method: "cash", cashForce: true, expense: v, ...(v ? { expenseCode: "rent" } : {}) }));
const G = { expense: true, expenseCode: "rent" };
for (const hangi of ["eski", "yeni"]) { const C = await p.cari(`B2 ${hangi}`, "supplier"); await p.kayit(C, "in", 10000, "2026-10-01"); await p.kayit(C, "credit", 6000, "2026-10-05"); const b = (await p.kayit(C, "out", 4000, "2026-10-20", G)).entryId; const a = (await p.kayit(C, "out", 8000, "2026-10-10", G)).entryId; await bak("bulgu 2", C);
  const [id, t, g] = hangi === "eski" ? [a, 8000, "2026-10-10"] : [b, 4000, "2026-10-20"]; await kutu(C, id, t, g, false); await kutu(C, id, t, g, true); await bak(`  ${hangi} ödemenin kutusu kaldırılıp yeniden konunca`, C); }
{ const C = await p.cari("B1", "supplier"); await p.kayit(C, "in", 50000, "2026-09-02"); const k = (await p.kayit(C, "credit", 8000, "2026-09-05")).entryId; let a = (await p.kayit(C, "out", 20000, "2026-09-26", G)).entryId; await p.ok("t", p.api.put(p.w(`accounts/${C}/entries/${k}`), { amount: "8000", date: "2026-09-27", note: "x" })); await p.kayit(C, "out", 20000, "2026-10-26", G); await bak("bulgu 1", C);
  await kutu(C, a, 20000, "2026-09-26", false); await kutu(C, a, 20000, "2026-09-26", true); await bak("  kutu kaldırılıp yeniden konunca", C);
  const r = await p.api.del(p.w(`accounts/${C}/entries/${a}`), {}); console.log("  sil", r.status); await p.kayit(C, "out", 20000, "2026-09-26", G); await bak("  ödeme silinip yeniden işaretli yazılınca", C); }
process.exit(0);
