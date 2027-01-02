// node hedef.mjs <ağaç yolu> — hedefli diziler; her dizide bakiye, ödeme giderleri, 770 yazılır
const agac = process.argv[2];
const { bootGO, ACC } = await import(`${agac}/test/gider-odemesi-255-ortak.mjs`);
const go = await bootGO({ now: { time: "2026-11-05T10:00:00+03:00" } });
let n = 0;
const kisi = async () => go.cari(`K${(n += 1)}`, "other");
const al = (c, a, d) => go.yaz(c, { kind: "in", amount: a, date: d });
const ode = async (c, a, d) => ({ id: (await go.odeme(c, a, d)).entryId, a, d });
const gid = async (c, a, d) => ({ id: (await go.gider(c, a, d)).entryId, a, d });
const kutu = (c, o, on = true) => go.duzelt(c, o.id, { kind: "out", amount: o.a, date: o.d, expense: on, ...(on ? { expenseCode: "rent" } : {}) });
const ortak = async () => { const c = await kisi(); await al(c, 10000, "2026-10-01"); await go.alis(c, 6000, "2026-10-05"); return c; };
const yaz = async (ad, c, ...o) => { const k = (await go.kart(c)).totals; console.log(`${ad}: bakiye ${k.balance} gecikmiş ${k.overdueDebt} giderler ${o.map(x => go.tutar(x.id)).join("/")}`); };
const dene = async (ad, f) => { try { await f(); } catch (e) { console.log(ad, "HATA", String(e.message).slice(0, 300)); } };


const sor = async (c, a, d, id = "") => JSON.stringify((await go.api.get(`${ACC}/${c}/open-payable?date=${d}&amount=${a}${id ? `&payment=${id}` : ""}`)).data.others || null);
for (const [A, B, dogru] of [[4000, 14000, -10000], [3000, 5000, -10000], [6000, 12000, -10000], [2000, 20000, -10000]]) await dene("G1", async () => {
  const c = await ortak(); const k0 = await go.kasa(); const g0 = go.hesap("770");
  const a = await gid(c, A, "2026-10-10"); await yaz(`G1 aynı gün ilk ${A}`, c, a); const soz = await sor(c, B, "2026-10-10");
  const b = await gid(c, B, "2026-10-10"); await yaz(`G1 aynı gün ikinci ${B} (doğru bakiye ${dogru}, gider ${Math.max(0, A - 6000)}/${B - Math.max(0, 6000 - A)}) cümle=${soz}`, c, a, b);
  console.log("   770 farkı", go.hesap("770") - g0, "kasa farkı", (await go.kasa()) - k0);
});
await dene("G2", async () => { const c = await ortak(); const a = await gid(c, 4000, "2026-10-10"); const b = await ode(c, 14000, "2026-10-10"); await kutu(c, b); await yaz("G2 ikincisi sonradan işaretli (doğru -10000)", c, a, b); });
await dene("G3", async () => { const c = await ortak(); const a = await ode(c, 4000, "2026-10-10"); const b = await ode(c, 14000, "2026-10-10"); await kutu(c, a); await kutu(c, b); await yaz("G3 ikisi sonradan, yazım sırasıyla (doğru -10000)", c, a, b); });
await dene("G4", async () => { const c = await ortak(); const a = await ode(c, 4000, "2026-10-10"); const b = await ode(c, 14000, "2026-10-10"); await kutu(c, b); await kutu(c, a); await yaz("G4 ikisi sonradan, ters (doğru -10000)", c, a, b); });
await dene("G5", async () => { const c = await ortak(); const a = await gid(c, 4000, "2026-10-10"); const b = await gid(c, 14000, "2026-10-11"); await yaz("G5 kontrol: ertesi gün (doğru -10000)", c, a, b); });
await dene("G6", async () => { const c = await ortak(); const a = await gid(c, 4000, "2026-11-05"); const r = (await go.api.post(`${ACC}/${c}/entries`, { kind: "out", amount: "14000", date: "2026-11-05", method: "cash", expense: true, expenseCode: "rent", cashForce: true, similarOk: true })); await yaz("G6 bugün iki ödeme (telefondaki gibi) (doğru -10000)", c, a, { id: r.data.entryId }); });
console.log("770", go.hesap("770"), "760", go.hesap("760"));
await go.mutabakat("son"); console.log("mutabakat tamam");
await go.server.close(); process.exit(0);
