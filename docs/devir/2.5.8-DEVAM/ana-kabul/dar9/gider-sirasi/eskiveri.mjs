// node eskiveri.mjs <ağaç> yaz|oku <veri klasörü> — 2.5.7'nin gerçek koduyla yazılmış ödemeler, yeni sürümde açılır
const [, , agac, is, dataDir] = process.argv; const fs = await import("node:fs");
const { bootGO } = await import(`${agac}/test/gider-odemesi-255-ortak.mjs`);
const go = await bootGO({ dataDir, now: { time: is === "yaz" ? "2026-11-05T10:00:00+03:00" : "2026-11-06T10:00:00+03:00" } });
const ode = async (c, a, d) => ({ id: (await go.odeme(c, a, d)).entryId, a, d });
const gid = async (c, a, d) => ({ id: (await go.gider(c, a, d)).entryId, a, d });
const kutu = (c, o, on = true) => go.duzelt(c, o.id, { kind: "out", amount: o.a, date: o.d, expense: on, ...(on ? { expenseCode: "rent" } : {}) });
const yaz = async (ad, c, ...o) => console.log(`${ad}: bakiye ${await go.bakiye(c)} giderler ${o.map(x => go.tutar(x.id)).join("/")}`);
const dosya = `${dataDir}.json`;
if (is === "yaz") {
  const v = {}; let n = 0;
  const ortak = async () => { const c = await go.cari(`E${(n += 1)}`, "other"); await go.yaz(c, { kind: "in", amount: 10000, date: "2026-10-01" }); await go.alis(c, 6000, "2026-10-05"); return c; };
  { const c = await ortak(); v.L1 = { c, y: await gid(c, 4000, "2026-10-20") }; }
  { const c = await ortak(); const y = await gid(c, 4000, "2026-10-20"); go.server.clock?.advance?.(60000); await go.duzelt(c, y.id, { kind: "out", amount: 4000, date: y.d, note: "kira" }); v.L2 = { c, y }; }
  { const c = await ortak(); const e = await ode(c, 8000, "2026-10-10"); const y = await ode(c, 4000, "2026-10-20"); await kutu(c, y); await kutu(c, e); v.L3 = { c, e, y }; await yaz("L3 2.5.7'de ters", c, e, y); }
  { const c = await ortak(); const y = await gid(c, 4000, "2026-10-20"); const e = await gid(c, 8000, "2026-10-10"); v.L4 = { c, e, y }; await yaz("L4 2.5.7'de unutulan", c, e, y); }
  fs.writeFileSync(dosya, JSON.stringify(v)); await go.server.app.close(); process.exit(0);
}
const v = JSON.parse(fs.readFileSync(dosya));
for (const ad of ["L1", "L2"]) { const { c, y } = v[ad]; await yaz(`${ad} açılışta (-12000)`, c, y); const e = await gid(c, 8000, "2026-10-10"); await yaz(`${ad} unutulan eklendi (doğru -10000)`, c, e, y); await go.sil(c, e.id); await yaz(`${ad} silindi (doğru -12000)`, c, y); }
{ const { c, e, y } = v.L3; await yaz("L3 açılışta (eski hâl -6000)", c, e, y); await kutu(c, e, false); await yaz("L3 eskinin kutusu kalktı (-4000)", c, e, y); await kutu(c, e); await yaz("L3 kondu (doğru -10000)", c, e, y); }
{ const { c, e, y } = v.L4; await yaz("L4 açılışta (eski hâl -6000)", c, e, y); await kutu(c, e, false); await yaz("L4 eskinin kutusu kalktı", c, e, y); await kutu(c, e); await yaz("L4 kondu (doğru -10000)", c, e, y); }
await go.mutabakat("son"); console.log("mutabakat tamam"); process.exit(0);
