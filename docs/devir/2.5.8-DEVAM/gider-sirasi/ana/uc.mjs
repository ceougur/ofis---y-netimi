// uc.mjs <ağaç>: "mal arada" örneğinde işaretlemeden sonra açık görünen (mal mı, alınan para mı) ve yeni giderin sonucu
process.env.HUKUK_LICENSE_URL ||= "http://127.0.0.1:9";
const { bootGO, must } = await import(`${process.argv[2]}/test/gider-odemesi-255-ortak.mjs`);
const go = await bootGO({ now: { time: "2026-11-05T10:00:00+03:00" } });
const ACC = "/api/workspace/accounts";
const kutu = (c, id, a, d) => go.duzelt(c, id, { kind: "out", amount: a, date: d, expense: true, expenseCode: "rent" });
for (const [ad, ikinci] of [["yalnız 50.000 (işaretsiz)", -1], ["yalnız 50.000", 0], ["50.000 + 20.000, eskiden", 1], ["yeniden", 2]]) {
  const c = await go.cari(ad, "other");
  await go.yaz(c, { kind: "in", amount: 10000, date: "2026-09-01" });
  const a = (await go.odeme(c, 50000, "2026-09-10")).entryId;
  const f = await go.alis(c, 30000, "2026-09-15");
  let b = "";
  if (ikinci > 0) b = (await go.odeme(c, 20000, "2026-09-20")).entryId;
  if (ikinci === 0) await kutu(c, a, 50000, "2026-09-10");
  if (ikinci === 1) { await kutu(c, a, 50000, "2026-09-10"); await kutu(c, b, 20000, "2026-09-20"); }
  if (ikinci === 2) { await kutu(c, b, 20000, "2026-09-20"); await kutu(c, a, 50000, "2026-09-10"); }
  const r = await must("o", go.api.get(`${ACC}/${c}/open-payable?date=2026-11-05`));
  console.log(ad.padEnd(28), "bakiye", await go.bakiye(c), "gider", go.tutar(a), b ? go.tutar(b) : "-", "fatura kalanı", await go.faturaKalan(f.id), "ön okuma", JSON.stringify(r));
}
process.exit(0);
