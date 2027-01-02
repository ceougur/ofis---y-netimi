const agac = process.argv[2];
const { bootGO } = await import(`${agac}/test/gider-odemesi-255-ortak.mjs`);
const go = await bootGO({ now: { time: "2026-11-05T10:00:00+03:00" } });
let n = 0;
const kisi = () => go.cari(`K${(n += 1)}`, "other");
const al = (c, a, d) => go.yaz(c, { kind: "in", amount: a, date: d });
const ode = async (c, a, d) => ({ id: (await go.odeme(c, a, d)).entryId, a, d });
const gid = async (c, a, d) => ({ id: (await go.gider(c, a, d)).entryId, a, d });
const kutu = (c, o, on = true) => go.duzelt(c, o.id, { kind: "out", amount: o.a, date: o.d, expense: on, ...(on ? { expenseCode: "rent" } : {}) });
const pay = o => go.server.app ? 0 : 0;
const bak = async (ad, c, o) => { const k = (await go.kart(c)).totals; console.log(ad, k.balance, k.overdueDebt, Object.entries(o).map(([a, x]) => `${a}:${go.tutar(x.id)}`).join(" ")); };
for (const [ad, tur, gun] of [["ağustos sonradan", ode, "2026-08-25"], ["ağustos baştan", gid, "2026-08-25"], ["ekim baştan", gid, "2026-10-25"], ["ekim sonradan", ode, "2026-10-25"]]) {
  for (const ters of [false, true]) {
    const c = await kisi(); const o = {};
    if (gun < "2026-09") { o.k = await tur(c, 1000, gun); if (tur === ode) await kutu(c, o.k); }
    await al(c, 10000, "2026-09-01"); o.e = await ode(c, 50000, "2026-09-10"); await go.alis(c, 30000, "2026-09-15"); o.y = await ode(c, 20000, "2026-09-20");
    if (gun > "2026-09") { o.k = await tur(c, 1000, gun); if (tur === ode) await kutu(c, o.k); }
    for (const x of ters ? ["y", "e"] : ["e", "y"]) await kutu(c, o[x]);
    await bak(`${ad} · ${ters ? "yeniden eskiye" : "eskiden yeniye"}`, c, o);
  }
}
await go.server.close(); process.exit(0);
