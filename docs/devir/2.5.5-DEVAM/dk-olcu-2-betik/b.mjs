import path from "node:path";
const KOK = process.env.KOK; const I = p => import(path.join(KOK, p));
const { bootGO, ACC } = await I("test/gider-odemesi-255-ortak.mjs");
const go = await bootGO(); const { api } = go;
const must = async (l, p) => { const r = await p; if (!(r.status >= 200 && r.status < 300)) throw new Error(`${l}: ${r.status} ${r.error || JSON.stringify(r.data)}`); return r.data; };
let kotu = 0; const E = (ad, g, b) => { const [x, y] = [JSON.stringify(g), JSON.stringify(b)]; if (x !== y) kotu++; console.log(x === y ? "ok  " : "FARK", ad, x, x === y ? "" : `beklenen ${y}`); };
const bos = { cash: [], cheques: [], endorse: [], rest: "open" };
const satis = async (id, qty, fiyat, gun) => { const { id: f } = await must("satış", api.post("/api/workspace/invoices", { kind: "sale", accountId: id, issueDate: gun, lines: [{ name: "Hizmet", qty, unitPrice: fiyat, discountRate: 0, vatRate: 0 }], payment: bos, force: true })); const k = await must("f", api.get(`/api/workspace/invoices/${f}`)); return { id: f, line: (k.invoice || k).lines[0].id }; };
const iade = (id, f, qty, gun) => must("iade", api.post("/api/workspace/invoices", { kind: "sale_return", accountId: id, originalId: f.id, issueDate: gun, lines: [{ originLineId: f.line, qty }], payment: bos, force: true }));
const on = (id, e, gun, t) => must("on", api.get(`${ACC}/${id}/open-payable?date=${gun}&payment=${e}&amount=${t}`)).then(({ expense, received }) => [expense, received]);
const acik = (id, gun) => must("acik", api.get(`${ACC}/${id}/open-payable?date=${gun}`)).then(r => [r.open, r.received]);
const vade = async id => (await go.vade(id)).map(r => [r.label ?? r.title ?? r.type, r.amount ?? r.remaining, r.date ?? r.dueDate]);
const dene = async (ad, f) => { try { await f(); } catch (e) { kotu++; console.log("PATLADI", ad, e.message.slice(0, 400)); } };
const isaret = (id, e) => go.duzelt(id, e, { expense: true, expenseCode: "rent" }).then(r => r.expenseWritten);

// --- Hücreler (fatura tarihleri artan sırada tutulur) ---
const S = {};
for (const y of ["bas", "son"]) { S[`c2${y}`] = await go.cari(`H2 ${y}`, "supplier"); S[`c4b${y}`] = await go.cari(`H4 bagli ${y}`); S[`c4s${y}`] = await go.cari(`H4 bagsiz ${y}`); S[`c3${y}`] = await go.cari(`H3 ${y}`); }
S.c6 = await go.cari("H6", "supplier");
const F = {};
for (const y of ["bas", "son"]) { F[`2${y}`] = await satis(S[`c2${y}`], 5, 1000, "2026-05-01"); for (const t of ["b", "s"]) F[`4${t}${y}`] = await satis(S[`c4${t}${y}`], 10, 1000, "2026-05-01"); }
F.s6 = await satis(S.c6, 10, 1000, "2026-05-01");
await dene("H1", async () => { const id = await go.cari("H1"); await go.yaz(id, { kind: "in", amount: 50000, date: "2026-05-01" }); await go.alis(id, 8000, "2026-05-05"); const g = []; for (const m of ["06", "07", "08", "09"]) g.push([(await go.gider(id, 20000, `2026-${m}-10`)).expenseWritten.amount, await go.bakiye(id)]); E("H1", g, [[12000, -50000], [20000, -50000], [20000, -50000], [20000, -50000]]); });
for (const y of ["bas", "son"]) {
  const ode = async (id, t, gun) => y === "bas" ? (await go.gider(id, t, gun)).expenseWritten : isaret(id, (await go.odeme(id, t, gun)).entryId);
  await dene(`H2 ${y}`, async () => { const id = S[`c2${y}`]; const a = await go.alis(id, 8000, "2026-05-05"); const w = await ode(id, 10000, "2026-05-10"); E(`H2 ${y}`, [w.amount, await go.bakiye(id), await go.faturaKalan(F[`2${y}`].id), await go.faturaKalan(a.id)], [7000, 0, 5000, 5000]); });
  await dene(`H3 ${y}`, async () => { const id = S[`c3${y}`]; await go.borc(id, 5000, "2026-05-01"); await go.alacak(id, 5000, "2026-05-05"); const w = await ode(id, 3000, "2026-06-10"); E(`H3 ${y}`, [w.amount, await go.bakiye(id), await vade(id)], [3000, 0, []]); });
  for (const t of ["b", "s"]) await dene(`H4 ${t} ${y}`, async () => { const id = S[`c4${t}${y}`], f = F[`4${t}${y}`]; await go.yaz(id, { kind: "in", amount: 6000, date: "2026-05-02", ...(t === "b" ? { invoiceId: f.id } : {}) }); await iade(id, f, 10, "2026-05-05"); const w = await ode(id, 12000, "2026-05-10"); E(`H4 ${t} ${y}`, [w.amount, await go.bakiye(id), await go.faturaKalan(f.id)], [6000, 0, 0]); });
}
await dene("H5", async () => { const id = await go.cari("H5"); await go.yaz(id, { kind: "in", amount: 10000, date: "2026-05-01" }); const { entryId: e } = await go.odeme(id, 12000, "2026-05-16"); await go.alis(id, 3000, "2026-05-20"); const o = await on(id, e, "2026-05-16", 12000); const w = await isaret(id, e); E("H5", [o, w.amount, await go.bakiye(id), await acik(id, "2026-06-01")], [[10000, 8000], 10000, -11000, [3000, 8000]]); });
await dene("H6", async () => { const id = S.c6; await go.alis(id, 10000, "2026-05-02"); let g = 0; for (const m of ["06", "07", "08", "09", "10"]) g += (await go.gider(id, 3000, `2026-${m}-05`)).expenseWritten.amount; E("H6", [g, await go.bakiye(id)], [15000, 0]); });

// --- İş 1: ev sahibi ---
await dene("I1", async () => {
  const id = await go.cari("Ev Sahibi"); const g0 = await go.mizan("770");
  const m5 = (await go.odeme(id, 10000, "2026-05-01")).entryId; // ilk ay kutu unutulur
  const dep = (await go.odeme(id, 20000, "2026-05-02")).entryId; // depozito
  E("I1 depozitolu kira", [(await go.gider(id, 10000, "2026-06-01")).expenseWritten, await go.bakiye(id)], [{ amount: 10000, open: 0 }, 30000]);
  E("I1 unutulan", [await on(id, m5, "2026-05-01", 10000), await isaret(id, m5), await go.bakiye(id)], [[10000, 0], { amount: 10000, open: 0 }, 20000]);
  E("I1 eksik/fazla", [(await go.gider(id, 7000, "2026-07-01")).expenseWritten.amount, (await go.gider(id, 13000, "2026-08-01")).expenseWritten.amount, await go.bakiye(id)], [7000, 13000, 20000]);
  await go.yaz(id, { kind: "in", amount: 20000, date: "2026-10-01" });
  E("I1 depozito geri", [await go.bakiye(id), await vade(id), await go.mizan("770") - g0], [0, [], 40000]);
  E("I1 sonraki kira", [(await go.gider(id, 10000, "2026-10-05")).expenseWritten.amount, await go.bakiye(id)], [10000, 0]);
});
await dene("I1b", async () => { // depozito geri geldikten SONRA hatırlanan ilk ay
  const id = await go.cari("Ev Sahibi 2"); const e = (await go.odeme(id, 10000, "2026-05-01")).entryId; const d = (await go.odeme(id, 20000, "2026-05-02")).entryId; await go.yaz(id, { kind: "in", amount: 20000, date: "2026-10-01" });
  console.log("BİLGİ I1b (kira unutuldu, depozito geri geldi, sonra kira işaretlenir)", JSON.stringify([await go.bakiye(id), await on(id, e, "2026-05-01", 10000), await isaret(id, e), await go.bakiye(id), await vade(id), await on(id, d, "2026-05-02", 20000)]));
});
// --- İş 4: yanlış Borç Yaz düzeltmesi ---
await dene("I4", async () => {
  const id = await go.cari("Yanlış Borç"); const b = (await go.borc(id, 5000, "2026-05-01")).entryId; const a = (await go.alacak(id, 5000, "2026-05-05")).entryId;
  const { entryId: e, expenseWritten: w } = await go.gider(id, 3000, "2026-06-10"); E("I4 kutulu", [w.amount, await go.bakiye(id), await vade(id)], [3000, 0, []]);
  E("I4 tutar 4.500", [(await go.duzelt(id, e, { amount: 4500 })).expenseWritten, await go.bakiye(id)], [{ amount: 4500, open: 0 }, 0]);
  await go.sil(id, e); E("I4 sil", [await go.bakiye(id), await vade(id), go.karsilik(e).length], [0, [], 0]);
  await go.geriAl(e); E("I4 geri al", [await go.bakiye(id), await vade(id), go.tutar(e)], [0, [], 4500]);
  await go.sil(id, a); E("I4 Alacak Yaz silinir", [await go.bakiye(id), (await vade(id)).map(r => r[1])], [5000, [5000]]);
  await go.sil(id, b); E("I4 Borç Yaz da silinir", [await go.bakiye(id), await vade(id)], [0, []]);
  const c = await go.cari("Kısmi düzeltme"); await go.borc(c, 5000, "2026-05-01"); await go.alacak(c, 7000, "2026-05-05");
  E("I4 kısmi", [await acik(c, "2026-06-10"), (await go.gider(c, 3000, "2026-06-10")).expenseWritten, await go.bakiye(c), await vade(c)], [[2000, 0], { amount: 1000, open: 2000 }, 0, []]);
});
// --- İş 5: Karşılığını Yaz + kilit ---
await dene("I5", async () => {
  const id = await go.cari("Liste"); await go.borc(id, 4000, "2026-05-01"); await go.alacak(id, 4000, "2026-05-02"); const e1 = (await go.odeme(id, 3000, "2026-06-01")).entryId, e2 = (await go.odeme(id, 2000, "2026-07-01")).entryId;
  const l = (await go.adaylar()).items.filter(r => r.accountId === id); console.log("BİLGİ I5 liste", JSON.stringify(l.map(r => [r.date, r.amount, r.entryAmount, r.reason])), "bakiye", await go.bakiye(id), "vade", JSON.stringify(await vade(id)), "on", JSON.stringify([await on(id, e1, "2026-06-01", 3000), await on(id, e2, "2026-07-01", 2000)]));
  const t = await must("toplu", go.karsiliginiYaz(l.map(r => ({ entryId: r.entryId, amount: String(r.amount), expenseCode: "rent" })))); E("I5 toplu", [t.total, await go.bakiye(id), await vade(id), go.tutar(e1), go.tutar(e2)], [5000, 0, [], 3000, 2000]);
  const id2 = await go.cari("Liste tek"); await go.borc(id2, 4000, "2026-05-01"); await go.alacak(id2, 4000, "2026-05-02"); const e3 = (await go.odeme(id2, 6000, "2026-06-01")).entryId;
  const l2 = (await go.adaylar(`?entryId=${e3}`)).items; console.log("BİLGİ I5 tek", JSON.stringify(l2.map(r => [r.amount, r.entryAmount, r.reason])), JSON.stringify(await vade(id2)));
  await must("tek", go.karsiliginiYaz(l2.map(r => ({ entryId: r.entryId, amount: String(r.amount), expenseCode: "rent" })))); console.log("BİLGİ I5 tek sonuç", JSON.stringify([go.tutar(e3), await go.bakiye(id2), await vade(id2)]));
  const rap = await go.rapor("gider", "?from=2026-05-01&to=2026-11-05").catch(e => e.message); console.log("BİLGİ rapor", JSON.stringify(rap).slice(0, 300));
});
const r = await must("mutabakat", api.get("/api/workspace/ledger/integrity")); E("mutabakat", r.ok, true); if (!r.ok) console.log(JSON.stringify(r.failures).slice(0, 800));
await dene("kilit", async () => { const id = await go.cari("Kilitli"); await go.borc(id, 5000, "2026-05-01"); await go.alacak(id, 5000, "2026-05-05"); const e = (await go.odeme(id, 3000, "2026-06-10")).entryId; await go.kilit("2026-06-30"); const x = await go.duzeltIste(id, e, { expense: true, expenseCode: "rent" }); console.log("BİLGİ kilit", x.status, x.error, JSON.stringify(await go.bakiye(id))); E("kilit sonrası kira", [(await go.gider(id, 3000, "2026-07-10")).expenseWritten.amount, await go.bakiye(id)], [3000, 3000]); });
const r2 = await must("mutabakat", api.get("/api/workspace/ledger/integrity")); E("mutabakat 2", r2.ok, true);
console.log("KOTU", kotu); await go.server.close(); process.exit(0);
