// node devir.mjs <ağaç> — devredilmiş dosyada sıra
const agac = process.argv[2];
const { boot } = await import(`${agac}/test/banka-210-ortak.mjs`);
const { basicScenario, takas, restart } = await import(`${agac}/test/fixtures/devir-d4b2-ortak.mjs`);
const { saat } = await import(`${agac}/test/fixtures/para-254-ortak.mjs`);
const { duzenek } = await import(`${agac}/test/gider-odemesi-255-ortak.mjs`);
const s = saat("2026-12-31"); let side = await boot({ now: s.now }); let go = duzenek(side);
s.gun("2027-01-05"); await basicScenario(side.api);
let n = 0;
const ortak = async () => { const c = await go.cari(`D${(n += 1)}`, "other"); await go.yaz(c, { kind: "in", amount: 10000, date: "2026-12-01" }); await go.alacak(c, 6000, "2026-12-05"); return c; };
const cs = []; for (let i = 0; i < 6; i += 1) cs.push(await ortak());
const { job } = await takas(side.api, {}); console.log("devir", job.state, JSON.stringify(job.nedenler || job.error || "").slice(0, 300));
side = await restart(side, { now: s.now }); go = duzenek({ ...side, store: side.app.store });
const gid = async (c, a, d) => ({ id: (await go.gider(c, a, d)).entryId, a, d });
const ode = async (c, a, d) => ({ id: (await go.odeme(c, a, d)).entryId, a, d });
const kutu = (c, o, on = true) => go.duzelt(c, o.id, { kind: "out", amount: o.a, date: o.d, expense: on, ...(on ? { expenseCode: "rent" } : {}) });
const yaz = async (ad, c, ...o) => { const k = await go.kart(c); const e = new Map(k.entries.map(x => [x.id, x.expense?.amount ?? 0])); console.log(`${ad}: bakiye ${k.totals.balance} giderler ${o.map(x => e.get(x.id)).join("/")}`); };
const dene = async (ad, f) => { try { await f(); } catch (e) { console.log(ad, "HATA", String(e.message).slice(0, 300)); } };
await dene("V1", async () => { const c = cs[0]; const e = await gid(c, 8000, "2027-01-03"); const y = await gid(c, 4000, "2027-01-04"); await yaz("V1 sırayla (doğru -10000)", c, e, y); });
await dene("V2", async () => { const c = cs[1]; const y = await gid(c, 4000, "2027-01-04"); await yaz("V2 yeni tek (doğru -12000)", c, y); const e = await gid(c, 8000, "2027-01-03"); await yaz("V2 unutulan (doğru -10000)", c, e, y); await go.sil(c, e.id); await yaz("V2 silindi (doğru -12000)", c, y); });
await dene("V3", async () => { const c = cs[2]; const e = await ode(c, 8000, "2027-01-03"); const y = await ode(c, 4000, "2027-01-04"); await kutu(c, y); await kutu(c, e); await yaz("V3 ters kutu (doğru -10000)", c, e, y); });
await dene("V4", async () => { const c = cs[3]; const e = await ode(c, 8000, "2027-01-03"); const y = await ode(c, 4000, "2027-01-04"); await kutu(c, e); await kutu(c, y); await yaz("V4 eskiden yeniye (doğru -10000)", c, e, y); });
await dene("V5", async () => { const c = cs[4]; const y = await gid(c, 4000, "2027-01-04"); await yaz("V5 tek (doğru -12000)", c, y); await kutu(c, y, false); await kutu(c, y); await yaz("V5 kaldır koy (doğru -12000)", c, y); });
try { await go.mutabakat("son"); console.log("mutabakat tamam"); } catch (e) { console.log("mutabakat", String(e.message).slice(0, 300)); }
process.exit(0);
