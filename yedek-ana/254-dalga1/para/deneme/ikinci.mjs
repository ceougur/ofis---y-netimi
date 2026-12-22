import { ac } from "../ortak.mjs";
for (const dv of [false, true]) { const d = await ac("2026-01-02"); try {
  await d.sirket("İkinci"); const O = {}; for (const h of ["S1", "S2"]) O[h] = { C: await d.cari(h) };
  d.gun("2026-06-01"); for (const h in O) O[h].x = await d.fatura(O[h].C, "2026-06-01", 36, 100, { vade: "2026-07-01" }); d.gun("2026-06-15"); for (const h in O) O[h].y = await d.fatura(O[h].C, "2026-06-15", 24, 100, { vade: "2026-08-01" });
  d.gun("2026-12-20"); await d.supheli(O.S1.C, 6000, "2026-12-20"); await d.supheli(O.S2.C, 5000, "2026-12-20"); d.gun("2027-01-05"); if (dv) await d.devir();
  const c1 = await d.cariOku(O.S1.C); console.log(dv, JSON.stringify(c1.ledger.map(l => [l.id?.slice(0, 40), l.label, l.note, l.debit, l.credit, l.remaining ?? l.open])));
  const e = await d.ok("ekstre", "get", `overview/ekstre?account=${O.S1.C}&from=2027-01-01&to=2027-12-31`); console.log(JSON.stringify(e).slice(0, 1200));
  const vt = await d.ok("vt", "get", "overview/vade-takip?from=2026-01-01&to=2027-12-31"); console.log("VT", JSON.stringify(vt.rows.map(r => [r.date, r.amount, r.label, r.party])));
  d.gun("2028-01-05"); if (dv) { const { previewOf } = await import(process.env.KOK + "/test/fixtures/devir-d4b1-ortak.mjs"); void previewOf; try { await d.devir({ cutoff: "2027-12-31" }); } catch (x) { console.log("2. DEVİR", x.message.slice(0, 500)); } }
  for (const h in O) { const af = await d.acikFaturalar(O[h].C), c = (await d.cariOku(O[h].C)).totals; console.log(dv, h, JSON.stringify(af.satir), c.balance, c.overdueDebt, c.doubtfulQueue, JSON.stringify(await d.secici(O[h].C))); }
  console.log(await d.mutabakat(), await d.hesap("120"), await d.hesap("128"), JSON.stringify((await d.ok("y", "get", "report-center/alacak-yaslandirma")).rows));
} catch (e) { console.log("HATA", e.message); } finally { await d.kapat(); } }
