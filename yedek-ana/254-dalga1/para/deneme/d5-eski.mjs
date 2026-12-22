import { ac } from "../ortak.mjs";
const taks = p => p.items.map(i => `${i.dueDate.slice(5)} ${i.amount}:${i.paid}/${i.returned}/${i.remaining}`).join(" ");
for (const kip of ["kilitli", "kilitsiz", "devirli"]) { const d = await ac("2026-12-01"); try { await d.sirket("X"); const O = {};
  for (const h of ["t0-v0120", "t100-v0120", "t0-v0110", "t100-v0110"]) { O[h] = { C: await d.cari(h) }; }
  for (const h in O) { const o = O[h]; o.f = await d.fatura(o.C, "2026-12-01", 3, 300, { vade: "2026-12-01" }); o.k = await d.kart(o.C, "2026-12-01", 900, 3, "2027-01-15"); }
  d.gun("2027-01-04"); if (kip === "kilitli") await d.kilit("2026-12-31"); if (kip === "devirli") { await d.devir(); for (const h in O) O[h].f.arsiv = `arsiv:2026:${O[h].f.id}`; }
  for (const h in O) O[h].j = await d.fatura(O[h].C, "2027-01-04", 3, 300, { vade: `2027-${h.slice(-4, -2)}-${h.slice(-2)}` });
  d.gun("2027-01-10"); for (const h in O) await d.iade(O[h].f, "2027-01-10", 1);
  d.gun("2027-01-15"); for (const h in O) if (h.startsWith("t100")) await d.karttan(O[h].k, 100, "2027-01-15");
  d.gun("2027-01-20"); for (const h in O) { const p = await d.kartOku(O[h].k), c = (await d.cariOku(O[h].C)).totals; console.log(kip, h, `kart ${p.totals.total}/${p.totals.remaining}/${p.totals.collectLeft ?? p.totals.ownRemaining} [${taks(p)}]`, "bak", c.balance, "gec", c.overdueDebt, JSON.stringify((await d.acikFaturalar(O[h].C)).satir.map(x => [x.vade, x.kalan]))); }
} catch (e) { console.log("HATA", e.message); } finally { await d.kapat(); } }
