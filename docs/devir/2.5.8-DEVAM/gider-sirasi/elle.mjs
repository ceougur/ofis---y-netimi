// Günlük örnekler, sayılarla. Kullanım: GS_YOL=<''|1> node elle.mjs <ağaç>
process.env.HUKUK_LICENSE_URL ||= "http://127.0.0.1:9";
const R = process.argv[2];
const { bootGO } = await import(`${R}/test/gider-odemesi-255-ortak.mjs`);
const go = await bootGO();
const TL = go.tutar;
const api = go.api;
const inp = (c, amount, date) => go.yaz(c, { kind: "in", amount, date }).then(r => r.entryId);
const ode = (c, amount, date, ek = {}) => go.odeme(c, amount, date, ek).then(r => r.entryId);
const gid = (c, amount, date, kod = "rent") => go.gider(c, amount, date, kod).then(r => r.entryId);
const kutu = (c, id, amount, date, v, kod = "rent") => go.duzelt(c, id, { kind: "out", amount, date, method: "cash", expense: v, ...(v ? { expenseCode: kod } : {}) });
const yaz = async (ad, c, ...ids) => console.log(ad.padEnd(66), "bakiye", String(await go.bakiye(c)).padStart(8), " gider", ids.map(TL).join(" / "));
const faturaTarih = async (c, f, amount, date) => { const inv = (await api.get(`/api/workspace/invoices/${f.id}`)).data; const r = await api.post(`/api/workspace/invoices/${f.id}/edit`, { kind: "purchase", accountId: c, number: inv.number, issueDate: date, pricesIncludeVat: false, lines: [{ name: "Hizmet", qty: 1, unitPrice: amount, discountRate: 0, vatRate: 0 }], payment: { cash: [], cheques: [], endorse: [], rest: "open" }, force: true }); if (r.status !== 200) console.log("RET", r.status, r.error); };
for (const ters of [false, true]) {
  const c = await go.cari(`ortak ${ters}`, "supplier"); await inp(c, 10000, "2026-10-01"); await go.alis(c, 6000, "2026-10-05");
  const a = await ode(c, 8000, "2026-10-10"), b = await ode(c, 4000, "2026-10-20");
  const L = [[a, 8000, "2026-10-10"], [b, 4000, "2026-10-20"]]; for (const [id, t, g] of ters ? L.reverse() : L) await kutu(c, id, t, g, true);
  await yaz(`1 ${ters ? "yeniden eskiye" : "eskiden yeniye"} işaretlendi (8.000 / 4.000)`, c, a, b);
  await kutu(c, a, 8000, "2026-10-10", false); await yaz("  sonra 8.000'in kutusu kaldırıldı", c, b);
  await kutu(c, a, 8000, "2026-10-10", true); await yaz("  yeniden işaretlendi", c, a, b);
}
for (const tur of ["Alacak Yaz", "alış faturası"]) {
  const c = await go.cari(`tarih ${tur}`, "supplier"); await inp(c, 50000, "2026-09-02");
  const kr = tur === "Alacak Yaz" ? (await go.alacak(c, 8000, "2026-09-05")).entryId : await go.alis(c, 8000, "2026-09-05");
  const tasi = g => (tur === "Alacak Yaz" ? go.duzelt(c, kr, { kind: "credit", amount: 8000, date: g, note: "x" }) : faturaTarih(c, kr, 8000, g));
  const a = await gid(c, 20000, "2026-09-26"); await yaz(`2 ${tur} 05.09, ödeme 26.09`, c, a);
  await tasi("2026-09-27"); await yaz("  borcun tarihi 27.09 oldu", c, a);
  await tasi("2026-09-05"); await yaz("  tarih geri alındı (05.09)", c, a);
  await tasi("2026-09-27"); const b = await gid(c, 20000, "2026-10-26"); await yaz("  yeniden 27.09 + ikinci ödeme 26.10", c, a, b);
}
{ // alınan parası olmayan cari: hiçbir şey değişmez
  const c = await go.cari("parasız", "supplier"); const kr = (await go.alacak(c, 8000, "2026-09-05")).entryId; const a = await ode(c, 9000, "2026-09-20"), b = await ode(c, 4000, "2026-09-26");
  await kutu(c, b, 4000, "2026-09-26", true); await kutu(c, a, 9000, "2026-09-20", true); await yaz("3 alınan para yok, ters sıra", c, a, b);
  await go.duzelt(c, kr, { kind: "credit", amount: 8000, date: "2026-09-27", note: "x" }); await yaz("  borcun tarihi 27.09", c, a, b);
}
{ // kilit: eskisi kilitli, yenisi açık
  const c = await go.cari("kilit", "supplier"); await inp(c, 10000, "2026-09-01"); await go.alis(c, 6000, "2026-09-05"); const a = await ode(c, 8000, "2026-09-10"), b = await ode(c, 4000, "2026-10-20");
  await kutu(c, b, 4000, "2026-10-20", true); await yaz("4 yalnız yenisi işaretli", c, b); await go.kilit("2026-09-30");
  const r = await go.duzeltIste(c, a, { kind: "out", amount: 8000, date: "2026-09-10", method: "cash", expense: true, expenseCode: "rent" }); console.log("  kilitli ödemeyi işaretleme:", r.status, r.error);
  await yaz("  sonuç", c, b); await api.put("/api/admin/period-lock", { lockedUntil: "", force: true });
  await kutu(c, a, 8000, "2026-09-10", true); await yaz("  kilit kalkınca işaretlendi", c, a, b);
}
{ // unutulan ödeme geriye tarihli, kutusu işaretli yazılır
  const c = await go.cari("geriye", "supplier"); await inp(c, 10000, "2026-10-01"); await go.alis(c, 6000, "2026-10-05");
  const b = await gid(c, 4000, "2026-10-20"); await yaz("5 yalnız 20.10 ödemesi (4.000) işaretli", c, b); const a = await gid(c, 8000, "2026-10-10"); await yaz("  unutulan 10.10 ödemesi (8.000) işaretli yazıldı", c, a, b);
  await go.sil(c, a); await yaz("  o ödeme silindi", c, b); await go.geriAl(a); await yaz("  geri yüklendi", c, a, b);
}
for (const nasil of ["silindi", "4.000'e indirildi"]) {
  const c = await go.cari(`borç ${nasil}`, "supplier"); await inp(c, 50000, "2026-09-02"); const kr = (await go.alacak(c, 8000, "2026-09-05")).entryId; const a = await gid(c, 20000, "2026-09-26");
  if (nasil === "silindi") await go.sil(c, kr); else await go.duzelt(c, kr, { kind: "credit", amount: 4000, date: "2026-09-05", note: "x" });
  await yaz(`6 50.000 alınmış, 8.000 borç, 20.000 gider ödemesi; borç ${nasil}`, c, a);
  const d = await go.cari(`borç baştan ${nasil}`, "supplier"); await inp(d, 50000, "2026-09-02"); if (nasil !== "silindi") await go.alacak(d, 4000, "2026-09-05"); const e = await gid(d, 20000, "2026-09-26"); await yaz("  hiç yazılmamış / baştan 4.000 olsaydı", d, e);
}
{ // avans, sonraki borç: eskiden yeniye işaretlemede aynı borç iki kez açık sayılıyor mu
  for (const bas of [false, true]) {
    const c = await go.cari(`sonraki borç ${bas}`, "supplier"); await inp(c, 1000, "2026-09-01"); const a = bas ? await gid(c, 5000, "2026-09-10") : await ode(c, 5000, "2026-09-10"); await go.alacak(c, 3000, "2026-09-15"); const b = bas ? await gid(c, 2000, "2026-09-20") : await ode(c, 2000, "2026-09-20");
    if (!bas) { await kutu(c, a, 5000, "2026-09-10", true); await yaz("7 1.000 alınmış; 5.000 ödeme, sonra 3.000 borç, 2.000 ödeme: biri işaretli", c, a, b); await kutu(c, b, 2000, "2026-09-20", true); }
    await yaz(bas ? "  ikisi baştan işaretli" : "  ikisi eskiden yeniye işaretli", c, a, b);
  }
}
{ // denetim ve iz
  await go.mutabakat("son"); console.log("mutabakat testi tamam; iz:", JSON.stringify(go.store.all("SELECT type, COUNT(*) AS n FROM audit_events WHERE payload_json LIKE '%resplit%' GROUP BY type")));
}
process.exit(0);
