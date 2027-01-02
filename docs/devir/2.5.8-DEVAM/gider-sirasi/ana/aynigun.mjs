// aynigun.mjs <ağaç>: aynı gün iki işaretli ödeme; yazım ve işaret sırası (S-258-136)
process.env.HUKUK_LICENSE_URL ||= "http://127.0.0.1:9";
const { bootGO } = await import(`${process.argv[2]}/test/gider-odemesi-255-ortak.mjs`);
const go = await bootGO({ now: { time: "2026-11-05T10:00:00+03:00" } }); let n = 0;
const ode = (c, a, d) => go.odeme(c, a, d).then(r => r.entryId), gid = (c, a, d) => go.gider(c, a, d, "rent").then(r => r.entryId);
const kutu = (c, id, a, d, v = true) => go.duzelt(c, id, { kind: "out", amount: a, date: d, method: "cash", expense: v, ...(v ? { expenseCode: "rent" } : {}) });
const al = (c, a, d) => go.yaz(c, { kind: "in", amount: a, date: d });
const D = "2026-10-04";
for (const [ad, once, sonra] of [["hiç para alınmadı", 0, 0], ["para önce alındı", 10000, 0], ["para sonra alındı", 0, 12500]])
  for (const [yz, a1, a2] of [["3000, 11500", 3000, 11500], ["11500, 3000", 11500, 3000]])
    for (const kip of ["işaretli yazıldı", "sonradan, ilki önce", "sonradan, ikincisi önce", "işaretli + ilki çevrildi", "işaretli + ikincisi çevrildi"]) {
      const c = await go.cari(`k${n += 1}`, "supplier"); if (once) await al(c, once, "2026-09-01"); await go.alacak(c, 7000, "2026-09-10");
      const f = kip.startsWith("işaretli") ? gid : ode; const x = await f(c, a1, D), y = await f(c, a2, D);
      if (sonra) await al(c, sonra, "2026-10-20");
      if (kip === "sonradan, ilki önce") { await kutu(c, x, a1, D); await kutu(c, y, a2, D); }
      if (kip === "sonradan, ikincisi önce") { await kutu(c, y, a2, D); await kutu(c, x, a1, D); }
      if (kip.includes("ilki çev")) { await kutu(c, x, a1, D, false); await kutu(c, x, a1, D); }
      if (kip.includes("ikincisi çev")) { await kutu(c, y, a2, D, false); await kutu(c, y, a2, D); }
      const b = await go.bakiye(c); console.log(`${b === -(once + sonra) ? " " : "✗"} ${ad} · ${yz} · ${kip}`.padEnd(70), String(b).padStart(8), [x, y].map(go.tutar).join(" / "));
    }
process.exit(0);
