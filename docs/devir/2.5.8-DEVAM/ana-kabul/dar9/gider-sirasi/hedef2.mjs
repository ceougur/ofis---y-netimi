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


const arada = async (ekler, ters, ad, dogru) => { // kullanıcının tablosundaki 4. ve 5. satır + aynı kişide baştan işaretli üçüncü ödeme
  const c = await kisi(); await al(c, 10000, "2026-09-01");
  const e = await ode(c, 50000, "2026-09-10"); await go.alis(c, 30000, "2026-09-15"); const y = await ode(c, 20000, "2026-09-20");
  const ek = []; for (const [a, d] of ekler) ek.push(await gid(c, a, d));
  await yaz(`${ad} kutulardan önce`, c, e, y, ...ek);
  for (const o of ters ? [y, e] : [e, y]) { await kutu(c, o); await yaz(`${ad} ${o.a} kutusu kondu`, c, e, y, ...ek); }
  console.log(`   -> doğru bakiye ${dogru}`);
};
await dene("T0", () => arada([], false, "T0 tablo satır 4", -10000));
await dene("T1", () => arada([[1000, "2026-10-25"]], false, "T1 + ekimde 1.000 baştan işaretli", -10000));
await dene("T2", () => arada([[1000, "2026-10-25"]], true, "T2 ters", -10000));
await dene("T3", async () => { // üçüncü ödeme en başta yazılmış (ağustos kirası)
  const c = await kisi(); const k = await gid(c, 1000, "2026-08-25"); await al(c, 10000, "2026-09-01");
  const e = await ode(c, 50000, "2026-09-10"); await go.alis(c, 30000, "2026-09-15"); const y = await ode(c, 20000, "2026-09-20");
  await kutu(c, e); await kutu(c, y); await yaz("T3 ağustosta 1.000 baştan işaretli; eskiden yeniye (doğru -10000)", c, e, y, k);
});
await dene("T4", async () => { // üçüncü de sonradan işaretli
  const c = await kisi(); const k = await ode(c, 1000, "2026-08-25"); await kutu(c, k); await al(c, 10000, "2026-09-01");
  const e = await ode(c, 50000, "2026-09-10"); await go.alis(c, 30000, "2026-09-15"); const y = await ode(c, 20000, "2026-09-20");
  await kutu(c, e); await kutu(c, y); await yaz("T4 ağustosta 1.000 sonradan işaretli; eskiden yeniye (doğru -10000)", c, e, y, k);
});
await dene("T5", async () => { // basit örnek, üçüncü ödeme
  for (const ters of [false, true]) { const c = await kisi(); const k = await gid(c, 1000, "2026-09-25"); await al(c, 10000, "2026-10-01"); await go.alis(c, 6000, "2026-10-05");
  const e = await ode(c, 8000, "2026-10-10"); const y = await ode(c, 4000, "2026-10-20"); for (const o of ters ? [y, e] : [e, y]) await kutu(c, o); await yaz(`T5 ${ters} basit örnek + eylülde 1.000 işaretli (doğru -10000)`, c, e, y, k); }
});
await dene("T6", async () => { // tür düzeltmesi Kira -> Elektrik, sonra yanlış eklenen silinir
  const c = await ortak(); const y = await gid(c, 4000, "2026-10-20"); const e = await gid(c, 8000, "2026-10-10");
  await go.duzelt(c, y.id, { kind: "out", amount: 4000, date: y.d, expense: true, expenseCode: "fuel" }); await go.sil(c, e.id); await yaz("T6 tür değişti, eski silindi (doğru -12000)", c, y);
});
await dene("T7", async () => { // taşıma: yanlış cariye yazılan eski ödeme, arada not düzeltme, doğru cariye taşınır
  const c = await ortak(); const d = await ortak(); const y = await gid(c, 4000, "2026-10-20"); const e = await gid(c, 8000, "2026-10-10");
  await go.duzelt(c, y.id, { kind: "out", amount: 4000, date: y.d, note: "ekim", expense: true, expenseCode: "rent" });
  await go.duzelt(c, e.id, { kind: "out", amount: 8000, date: e.d, accountId: d }); await yaz("T7 yanlış cariden taşındı (doğru -12000)", c, y);
});
console.log("770", go.hesap("770"), "760", go.hesap("760"));
await go.mutabakat("son"); console.log("mutabakat tamam");
await go.server.close(); process.exit(0);
