// node hedef.mjs <ağaç yolu> — hedefli diziler; her dizide bakiye, ödeme giderleri, 770 yazılır
const agac = process.argv[2];
const { bootGO, ACC } = await import(`${agac}/test/gider-odemesi-255-ortak.mjs`);
const go = await bootGO({ now: { time: "2026-11-05T10:00:00+03:00" } });
let n = 0;
const kisi = async () => go.cari(`K${(n += 1)}`, "other");
const al = (c, a, d) => go.yaz(c, { kind: "in", amount: a, date: d });
const ode = async (c, a, d) => ({ id: (await go.odeme(c, a, d)).entryId, a, d });
const gid = async (c, a, d) => ({ id: (await go.gider(c, a, d)).entryId, a, d });
const kutu = (c, o, on = true) => go.duzelt(c, o.id, { kind: "out", amount: o.a, date: o.d, expense: on, ...(on ? { expenseCode: "rent" } : {}) });
const ortak = async () => { const c = await kisi(); await al(c, 10000, "2026-10-01"); await go.alis(c, 6000, "2026-10-05"); return c; };
const yaz = async (ad, c, ...o) => { const k = (await go.kart(c)).totals; console.log(`${ad}: bakiye ${k.balance} gecikmiş ${k.overdueDebt} giderler ${o.map(x => go.tutar(x.id)).join("/")}`); };
const dene = async (ad, f) => { try { await f(); } catch (e) { console.log(ad, "HATA", String(e.message).slice(0, 300)); } };

await dene("S1", async () => {
  const c = await ortak(); const y = await gid(c, 4000, "2026-10-20"); await yaz("S1a yeni işaretli", c, y);
  const e = await gid(c, 8000, "2026-10-10"); await yaz("S1b eski eklendi", c, e, y);
  await go.duzelt(c, y.id, { kind: "out", amount: 4000, date: y.d, note: "ekim kirası", expense: true, expenseCode: "rent" }); await yaz("S1c yeninin notu", c, e, y);
  await go.sil(c, e.id); await yaz("S1d eski silindi (doğru -12000, gider 0)", c, y);
});
await dene("S2", async () => {
  for (const E of [8000, 14000, 18000]) {
    const c = await ortak(); const y = await gid(c, 4000, "2026-10-20");
    const e = await ode(c, E, "2026-10-10"); await yaz(`S2 ${E} kutusuz eklendi`, c, e, y);
    const s = (await go.api.get(`${ACC}/${c}/open-payable?date=${e.d}&amount=${E}&payment=${e.id}`)).data;
    await kutu(c, e); await yaz(`S2 ${E} kutu kondu (doğru -10000) ön=${JSON.stringify(s)}`, c, e, y);
  }
});
await dene("S3", async () => {
  const c = await ortak(); const y = await gid(c, 4000, "2026-10-20"); const e = await gid(c, 8000, "2026-10-10"); await yaz("S3a", c, e, y);
  await go.sil(c, e.id); await go.sil(c, y.id); await go.geriAl(e.id); await go.geriAl(y.id); await yaz("S3b ikisi silinip eski önce geri (ilk hâl olmalı)", c, e, y);
});
await dene("S3t", async () => {
  const c = await ortak(); const e = await gid(c, 8000, "2026-10-10"); const y = await gid(c, 4000, "2026-10-20"); await yaz("S3t-a sırayla girildi", c, e, y);
  await go.sil(c, e.id); await yaz("S3t-b eski silindi", c, y); await go.sil(c, y.id); await go.geriAl(e.id); await go.geriAl(y.id); await yaz("S3t-c", c, e, y);
});
await dene("S5", async () => { // ikisi sonradan işaretli; eskisi sil/geri
  const c = await ortak(); const e = await ode(c, 8000, "2026-10-10"); const y = await ode(c, 4000, "2026-10-20"); await kutu(c, e); await kutu(c, y); await yaz("S5a", c, e, y);
  await go.sil(c, e.id); await yaz("S5b eski silindi", c, y); await go.geriAl(e.id); await yaz("S5c geri", c, e, y);
  await kutu(c, y, false); await yaz("S5d yeninin kutusu kalktı", c, e, y); await kutu(c, y); await yaz("S5e kondu", c, e, y);
});
await dene("S6", async () => { // eski yazılıp öbürü değişti; yeninin türü sonra eskinin kutusu kalkar
  const c = await ortak(); const y = await gid(c, 4000, "2026-10-20"); const e = await gid(c, 8000, "2026-10-10");
  await kutu(c, e, false); await yaz("S6a eskinin kutusu kalktı", c, e, y); await go.sil(c, e.id); await yaz("S6b eski silindi (doğru -12000)", c, y);
});
await dene("S7", async () => { // eskinin kutusuz ikizi: S6a ile karşılaştır
  const c = await ortak(); const y = await gid(c, 4000, "2026-10-20"); const e = await ode(c, 8000, "2026-10-10"); await yaz("S7a ikiz: eski hiç işaretlenmedi", c, e, y);
});
console.log("770", go.hesap("770"), "760", go.hesap("760"));
await go.mutabakat("son"); console.log("mutabakat tamam");
await go.server.close(); process.exit(0);
