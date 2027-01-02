// soru.mjs <ağaç>: S-258-136 / 137'nin örnekleri, sorudaki sayılarla
process.env.HUKUK_LICENSE_URL ||= "http://127.0.0.1:9";
const { bootGO } = await import(`${process.argv[2]}/test/gider-odemesi-255-ortak.mjs`);
const go = await bootGO({ now: { time: "2026-11-05T10:00:00+03:00" } });
const ode = (c, a, d) => go.odeme(c, a, d).then(r => r.entryId), gid = (c, a, d) => go.gider(c, a, d, "rent").then(r => r.entryId);
const kutu = (c, id, a, d, v = true) => go.duzelt(c, id, { kind: "out", amount: a, date: d, method: "cash", expense: v, ...(v ? { expenseCode: "rent" } : {}) });
const al = (c, a, d) => go.yaz(c, { kind: "in", amount: a, date: d });
const yaz = async (ad, c, ...ids) => console.log(ad.padEnd(62), "bakiye", String(await go.bakiye(c)).padStart(8), "gider", ids.map(go.tutar).join(" / "));
for (const ters of [false, true]) {
  const c = await go.cari(`bir ${ters}`, "supplier"); await al(c, 10000, "2026-10-01"); await go.alis(c, 6000, "2026-10-05");
  const L = [[await ode(c, 8000, "2026-10-10"), 8000, "2026-10-10"], [await ode(c, 4000, "2026-10-20"), 4000, "2026-10-20"]];
  for (const x of ters ? [...L].reverse() : L) await kutu(c, ...x); await yaz(`136/1 sıra, ${ters ? "önce yenisi" : "önce eskisi"}`, c, L[0][0], L[1][0]);
}
{ const c = await go.cari("unutulan", "supplier"); await al(c, 10000, "2026-10-01"); await go.alis(c, 6000, "2026-10-05"); const b = await gid(c, 4000, "2026-10-20"), a = await gid(c, 8000, "2026-10-10"); await yaz("136/2 unutulan eski ödeme sonradan işaretli yazıldı", c, a, b); }
for (const ters of [false, true]) {
  const c = await go.cari(`uc ${ters}`, "supplier"); await al(c, 10000, "2026-09-01"); const a = await ode(c, 50000, "2026-09-10"); await go.alis(c, 30000, "2026-09-15"); const b = await ode(c, 20000, "2026-09-20");
  await yaz("   işaretlenmeden", c, a, b); const L = [[a, 50000, "2026-09-10"], [b, 20000, "2026-09-20"]];
  for (const x of ters ? [...L].reverse() : L) await kutu(c, ...x); await yaz(`136/3 iki ödeme arasında mal alındı, ${ters ? "önce yenisi" : "önce eskisi"}`, c, a, b);
}
{ const c = await go.cari("tarih", "supplier"); await al(c, 50000, "2026-09-02"); const k = (await go.alacak(c, 8000, "2026-09-05")).entryId; const a = await gid(c, 20000, "2026-09-26");
  await go.duzelt(c, k, { kind: "credit", amount: 8000, date: "2026-09-27", note: "x" }); const b = await gid(c, 20000, "2026-10-26"); await yaz("137/1 borcun tarihi ileri alındı", c, a, b);
  await kutu(c, a, 20000, "2026-09-26", false); await kutu(c, a, 20000, "2026-09-26"); await yaz("      eski ödemenin kutusu kaldırılıp konunca", c, a, b); }
{ const c = await go.cari("silme", "supplier"); await al(c, 50000, "2026-09-02"); const k = (await go.alacak(c, 8000, "2026-09-05")).entryId; const a = await gid(c, 20000, "2026-09-26"); await go.sil(c, k); await yaz("137/2 borç sonradan silindi", c, a);
  await kutu(c, a, 20000, "2026-09-26", false); await kutu(c, a, 20000, "2026-09-26"); await yaz("      kutu kaldırılıp konunca", c, a); }
process.exit(0);
