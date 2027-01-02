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


await dene("H1", async () => { // cariden alınan para çoktan geri verilmiş; aynı gün kira + aidat
  const c = await kisi(); await al(c, 1000, "2026-03-02"); await ode(c, 1000, "2026-03-20"); await go.alacak(c, 6000, "2026-10-01");
  const a = await gid(c, 6000, "2026-10-10"); await yaz("H1 kira 6.000 (borcu kapatır)", c, a); const b = await gid(c, 3000, "2026-10-10"); await yaz("H1 aynı gün 3.000 (doğru 0, gider 0/3000)", c, a, b);
});
await dene("H2", async () => { // tedarikçi: satış peşin tahsil edilmiş (kind in), sonra alış ve aynı gün iki ödeme
  const c = await go.cari("H2 tedarikçi", "supplier"); await go.borc(c, 1000, "2026-09-01"); await al(c, 1000, "2026-09-01"); await go.alis(c, 6000, "2026-10-05");
  const a = await gid(c, 6000, "2026-10-10"); const b = await gid(c, 3000, "2026-10-10"); await yaz("H2 borcunu ödemiş cari, aynı gün 6.000 + 3.000 (doğru 0, gider 0/3000)", c, a, b);
});
await dene("H3", async () => { // her ay aynı gün iki ödeme, üç ay
  const c = await ortak(); const o = [];
  for (const d of ["2026-10-10", "2026-11-04"]) for (const a of [4000, 14000]) o.push(await gid(c, a, d)); await yaz("H3 iki ay aynı gün 4.000 + 14.000 (doğru -10000, 0/12000/4000/14000)", c, ...o);
});
await dene("H4", async () => { // aynı gün iki ödeme sil + geri
  const c = await ortak(); const a = await ode(c, 4000, "2026-10-10"); await kutu(c, a); const b = await gid(c, 14000, "2026-10-10"); await yaz("H4 ilki sonradan, ikincisi baştan (doğru -10000)", c, a, b);
  await go.sil(c, b.id); await yaz("H4 ikincisi silindi (doğru -12000)", c, a); await go.geriAl(b.id); await yaz("H4 geri (doğru -10000)", c, a, b);
});
await dene("H5", async () => { // kilit: kilitli ayda yanlış sırayla yazılmış ödeme + açık ayda kutu
  const c = await ortak(); const y = await gid(c, 4000, "2026-10-20"); await go.kilit("2026-10-31"); const z = await gid(c, 5000, "2026-11-02"); await yaz("H5 kilitten sonra 5.000 (doğru: mal kalanı 2.000 -> gider 0/3000, -10000)", c, y, z);
  const w = await gid(c, 1000, "2026-11-01"); await yaz("H5 geriye 1.000 kasım başı (doğru -10000)", c, y, w, z); await go.sil(c, w.id); await yaz("H5 silindi (doğru -10000, 0/3000)", c, y, z); await go.kilit("");
});
await dene("H6", async () => { // çekle alınan para
  const c = await kisi(); await go.api.post("/api/workspace/cheques", { direction: "in", instrument: "cheque", serialNo: "A1", bank: "Akbank", amount: "10000", issueDate: "2026-10-01", dueDate: "2026-12-30", accountId: c }); await go.alis(c, 6000, "2026-10-05");
  const y = await gid(c, 4000, "2026-10-20"); const e = await gid(c, 8000, "2026-10-10"); await yaz("H6 çekle alınan para (doğru -10000)", c, e, y);
});
console.log("770", go.hesap("770"), "760", go.hesap("760"));
await go.mutabakat("son"); console.log("mutabakat tamam");
await go.server.close(); process.exit(0);
