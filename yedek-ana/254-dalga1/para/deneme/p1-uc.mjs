import { ac, say } from "../ortak.mjs"; const g = "2027-01-25";
for (const kl of [false, true]) { const d = await ac("2026-12-01"); try { await d.sirket("Uç"); const O = {};
  for (const h of ["T6", "UC", "UC2"]) O[h] = { C: await d.cari(h), f: [], k: [] };
  for (const h in O) { const o = O[h]; o.f.push(await d.fatura(o.C, "2026-12-01", 3)); o.k.push(await d.kart(o.C, "2026-12-01", 900, 3, "2027-02-01")); if (h !== "T6") { o.f.push(await d.fatura(o.C, "2026-12-01", 3)); o.k.push(await d.kart(o.C, "2026-12-01", 900, 3, "2027-05-01")); } }
  d.gun("2027-01-20"); if (kl) await d.kilit("2026-12-31"); d.gun(g);
  await d.iade(O.T6.f[0], g, 1); await d.iade(O.T6.f[0], g, 1);
  await d.iade(O.UC.f[0], g, 1); await d.kayit(O.UC.C, "in", 100, g); await d.iade(O.UC.f[1], g, 1);
  await d.kayit(O.UC2.C, "in", 100, g); await d.iade(O.UC2.f[0], g, 1); await d.iade(O.UC2.f[1], g, 1);
  if (kl) await d.kilit("");
  for (const gg of ["2027-02-15", "2027-03-15"]) { d.gun(gg); for (const h in O) { const x = []; for (const k of O[h].k) { const p = await d.kartOku(k); x.push(`${p.totals.total}/${p.totals.queueRemaining ?? p.totals.remaining}/${p.collectLeft ?? p.totals.collectLeft ?? p.totals.ownRemaining} [${p.items.map(i => `${i.dueDate.slice(5)} ${i.amount}/${i.remaining}`).join(" ")}]`); } const c = (await d.cariOku(O[h].C)).totals; console.log(kl ? "kilit kalktı " : "hiç kilitsiz", gg, h, x.join(" + "), "bak", c.balance, "gec", c.overdueDebt); } }
} catch (e) { console.log("HATA", e.message); } finally { await d.kapat(); } }
