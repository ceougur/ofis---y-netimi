import path from "node:path";
const KOK = process.env.KOK; const { bootGO, ACC } = await import(path.join(KOK, "test/gider-odemesi-255-ortak.mjs")); const go = await bootGO(); const { api } = go;
const must = async (l, p) => { const r = await p; if (!(r.status >= 200 && r.status < 300)) throw new Error(`${l}: ${r.status} ${r.error || JSON.stringify(r.data)}`); return r.data; };
const G = ["2026-07-10", "2026-08-10", "2026-09-10"];
const acik = (id, g = "2026-10-01") => must("a", api.get(`${ACC}/${id}/open-payable?date=${g}`)).then(r => [r.open, r.received]);
for (const [ad, on, P] of [["10 alındı, alış 6; 8+4+7", async id => { await go.yaz(id, { kind: "in", amount: 10000, date: "2026-06-01" }); await go.alis(id, 6000, "2026-06-11"); }, [8000, 4000, 7000]], ["10 alındı, alış 6; 8+4 (iki ödeme)", async id => { await go.yaz(id, { kind: "in", amount: 10000, date: "2026-06-01" }); await go.alis(id, 6000, "2026-06-11"); }, [8000, 4000]]])
  for (const yol of ["bas", "sirali", "ters"]) { const id = await go.cari(`${ad} ${yol}`, "supplier"); await on(id); const e = [];
    for (const [i, t] of P.entries()) e.push(yol === "bas" ? (await go.gider(id, t, G[i])).entryId : (await go.odeme(id, t, G[i])).entryId);
    const c = []; if (yol !== "bas") for (const i of yol === "ters" ? P.map((_, i) => i).reverse() : P.map((_, i) => i)) { const o = await must("on", api.get(`${ACC}/${id}/open-payable?date=${G[i]}&payment=${e[i]}&amount=${P[i]}`)); await go.duzelt(id, e[i], { expense: true, expenseCode: "rent" }); c.push([P[i], o.expense, o.received, await go.bakiye(id)]); }
    console.log(ad, yol, "gider", JSON.stringify(e.map(x => go.tutar(x))), "bakiye", await go.bakiye(id), "açık/alınan", JSON.stringify(await acik(id)), JSON.stringify(c));
    if (yol === "ters") { for (const x of e) await go.duzelt(id, x, { expense: false }); for (const x of e) await go.duzelt(id, x, { expense: true, expenseCode: "rent" }); console.log("   kutular kaldırılıp tarih sırasıyla yeniden:", JSON.stringify(e.map(x => go.tutar(x))), await go.bakiye(id)); } }
// t12 c8: alış 5, 2 alındı, alış 8, satış 9, iade 5; 7+2+12 ters sırayla
for (const yol of ["bas", "sirali", "ters"]) { const id = await go.cari(`c8 ${yol}`); const L = q => [{ name: "H", qty: q, unitPrice: 1000, discountRate: 0, vatRate: 0 }]; const bos = { cash: [], cheques: [], endorse: [], rest: "open" };
  await go.alis(id, 5000, "2026-06-01"); await go.yaz(id, { kind: "in", amount: 2000, date: "2026-06-06" }); await go.alis(id, 8000, "2026-06-11"); const f = await go.satis(id, 9000, "2026-06-16"); void f;
  console.log("c8", yol, "iadesiz önce", await go.bakiye(id), JSON.stringify(await acik(id))); const P = [7000, 2000, 12000]; const e = []; for (const [i, t] of P.entries()) e.push(yol === "bas" ? (await go.gider(id, t, G[i])).entryId : (await go.odeme(id, t, G[i])).entryId);
  if (yol !== "bas") for (const i of yol === "ters" ? [2, 1, 0] : [0, 1, 2]) await go.duzelt(id, e[i], { expense: true, expenseCode: "rent" }); console.log("   gider", JSON.stringify(e.map(x => go.tutar(x))), "bakiye", await go.bakiye(id), JSON.stringify(await acik(id))); }
await go.server.close(); process.exit(0);
