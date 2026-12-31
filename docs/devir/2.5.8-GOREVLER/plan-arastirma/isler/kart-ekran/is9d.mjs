const [agac] = process.argv.slice(2);
const { boot } = await import(`${agac}/test/banka-210-ortak.mjs`);
const { islemler, saat, acik, kurus } = await import(`${agac}/test/fixtures/para-254-ortak.mjs`);
const { createLogger } = await import(`${agac}/server/lib/logger.mjs`);
const at = (await import(`${agac}/test/fixtures/devir-d4b2-ortak.mjs`)).at;
const s = saat("2026-11-01"); const side = await boot({ log: createLogger("silent"), now: s.now });
const company = (await side.api.post("/api/companies", { name: "Deneme" })).data.company.id; const p = islemler(side.api, company);
const S = { "sonra 1000": [["in", 1000]], "sonra 300": [["in", 300]], "sonra iade 1 adet": "iade", "önce karttan 400, sonra 300": [["in", 300]] };
const O = Object.entries(S).flatMap(([ad, x]) => [{ ad, x }, { ad: ad + " İKİZ", x, ikiz: true }]);
for (const o of O) { o.C = await p.cari(o.ad); o.f = await p.fatura(o.C, "2026-11-01", 2, acik, { fiyat: 500 }); }
s.gun("2026-11-02"); for (const o of O) { o.k = await p.kart(o.C, "2026-11-02", 1000, 2, "2026-12-01", true); if (o.ad.startsWith("önce")) await p.karttan(o.C, 400, "2026-11-02", o.k); }
s.gun("2026-11-06"); for (const o of O) {
  if (!o.ikiz) await p.ok("sil", side.api.del(p.w(`plans/${o.k}`)));
  if (o.x === "iade") await p.iade(o.C, o.f, "2026-11-06", 1); else for (const [k, t] of o.x) await p.kayit(o.C, k, t, "2026-11-06");
  const g = o.ikiz ? { status: "-" } : await side.api.post(at("/api/admin/trash/restore", company), { id: `plan:${o.k}` });
  const inv = await p.ok("f", side.api.get(p.w(`invoices/${o.f.id}`)));
  console.log(o.ad.padEnd(36), "geri", g.status, "fatura açığı", inv.open, JSON.stringify(await p.oku(o.C)), (g.error || "").slice(0, 140));
}
await p.mutabakat("son"); console.log("mutabakat ok"); side.server.close?.(); process.exit(0);
