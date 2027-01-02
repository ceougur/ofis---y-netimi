// sonrapara.mjs <ağaç>: borç 7.000, ödeme(ler), SONRA alınan para; işaret sırası (S-258-136)
process.env.HUKUK_LICENSE_URL ||= "http://127.0.0.1:9";
const { bootGO } = await import(`${process.argv[2]}/test/gider-odemesi-255-ortak.mjs`);
const go = await bootGO({ now: { time: "2026-11-05T10:00:00+03:00" } }); let n = 0;
const ode = (c, a, d) => go.odeme(c, a, d).then(r => r.entryId), gid = (c, a, d) => go.gider(c, a, d, "rent").then(r => r.entryId);
const kutu = (c, id, a, d, v = true) => go.duzelt(c, id, { kind: "out", amount: a, date: d, method: "cash", expense: v, ...(v ? { expenseCode: "rent" } : {}) });
const al = (c, a, d) => go.yaz(c, { kind: "in", amount: a, date: d });
const sirala = (ids, sira) => sira.map(i => ids[i]);
for (const [ad, L, sonra] of [
  ["tek 14500 @04", [[14500, "2026-10-04"]], 12500],
  ["3000 @04, 11500 @04", [[3000, "2026-10-04"], [11500, "2026-10-04"]], 12500],
  ["3000 @04, 11500 @05", [[3000, "2026-10-04"], [11500, "2026-10-05"]], 12500],
  ["11500 @04, 3000 @05", [[11500, "2026-10-04"], [3000, "2026-10-05"]], 12500],
  ["3000 @04, 11500 @05, sonra 5000", [[3000, "2026-10-04"], [11500, "2026-10-05"]], 5000],
  ["8000 @04, 4000 @05, sonra 5000", [[8000, "2026-10-04"], [4000, "2026-10-05"]], 5000],
]) for (const kip of ["yazarken", "0", "1", "01", "10"]) {
  if (L.length === 1 && !["yazarken", "0"].includes(kip)) continue;
  const c = await go.cari(`s${n += 1}`, "supplier"); await go.alacak(c, 7000, "2026-09-10"); const ids = [];
  for (const [a, d] of L) ids.push([await (kip === "yazarken" ? gid : ode)(c, a, d), a, d]);
  await al(c, sonra, "2026-10-20");
  if (kip !== "yazarken") for (const i of kip) await kutu(c, ...ids[i]);
  console.log(ad.padEnd(34), (kip === "yazarken" ? "yazarken işaretli" : `sonradan ${kip}`).padEnd(20), String(await go.bakiye(c)).padStart(8), ids.map(x => go.tutar(x[0])).join(" / "));
}
process.exit(0);
