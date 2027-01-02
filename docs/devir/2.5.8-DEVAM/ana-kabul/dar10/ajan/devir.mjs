// node devir.mjs <ağaç> — devredilmiş ve devredilmemiş dosyada 139'un satırları (2026'da para ve mal, Ocak 2027'de ödemeler)
const [A] = process.argv.slice(2);
const { previewOf } = await import(`${A}/test/fixtures/devir-d4b1-ortak.mjs`);
const { at, waitJob } = await import(`${A}/test/fixtures/devir-d4b2-ortak.mjs`);
const { dosyaAc, islemler } = await import(`${A}/test/fixtures/fatura-255-ortak.mjs`);
const D = await dosyaAc("2026-11-10");
const G = { expense: true, expenseCode: "rent" };
const senaryolar = {
  "aynı gün 4.000 + 14.000": [[-10000, 0, 12000], async p => [await p.g(4000, "2027-01-10"), await p.g(14000, "2027-01-10")]],
  "unutulan 14.000 kutusuz, sonra kutu": [[-10000, 8000, 4000], async p => { const y = await p.g(4000, "2027-01-15"), e = await p.o(14000, "2027-01-10"); await p.kutu(e); return [e, y]; }],
  "ikisi silinip geri yüklenir": [[-10000, 2000, 4000], async p => { const y = await p.g(4000, "2027-01-15"), e = await p.g(8000, "2027-01-10"); await p.sil(e); await p.sil(y); await p.geri(y); await p.geri(e); return [e, y]; }],
  "not düzelt, eskisini sil": [[-12000, 0], async p => { const y = await p.g(4000, "2027-01-15"), e = await p.g(8000, "2027-01-10"); await p.yaz("not", `accounts/${p.C}/entries/${y.id}`, { cashForce: true, kind: "out", amount: "4000", date: y.date, note: "x", ...G }, "put"); await p.sil(e); return [y]; }],
  "üçüncü işaretli ödeme varken eskiden yeniye": [[-10000, 2000, 4000, 1000], async p => { const u = await p.g(1000, "2027-01-18"), e = await p.o(8000, "2027-01-10"), y = await p.o(4000, "2027-01-12"); await p.kutu(e); await p.kutu(y); return [e, y, u]; }],
  "aynısı yeniden eskiye": [[-10000, 2000, 4000, 1000], async p => { const u = await p.g(1000, "2027-01-18"), e = await p.o(8000, "2027-01-10"), y = await p.o(4000, "2027-01-12"); await p.kutu(y); await p.kutu(e); return [e, y, u]; }],
};
const kur = async ad => {
  D.gun("2026-11-10"); D.tik();
  const company = ad ? (await D.ok("şirket", D.api.post("/api/companies", { name: ad, select: false }))).company.id : "";
  const p = company ? islemler(D.srv.app, D.api, { adres: u => at(u, company) }) : D;
  const adr = u => (company ? at(u, company) : u);
  const cariler = [];
  for (const malGun of ["2026-11-10", "2027-01-05"]) for (const [s, [bek, is]] of Object.entries(senaryolar)) { const C = await p.cari(`${s} ${malGun}`, "other"); await p.kayit(C, "in", 10000, "2026-11-10"); if (malGun < "2027") await p.kayit(C, "credit", 6000, malGun); cariler.push({ s, malGun, C, bek, is }); }
  return { ad: ad || "devirsiz", company, p, adr, cariler };
};
const [devirli, devirsiz] = [await kur("Devirli"), await kur("")];
D.gun("2027-01-04");
const pre = await previewOf(D.api, { company: devirli.company, cutoff: "2026-12-31" });
const st = await D.api.post("/api/admin/devir/uygula", { company: devirli.company, cutoff: "2026-12-31", option: "borc-alacak", previewId: pre.id });
const job = await waitJob(D.api, st.data.id); console.log("devir", job.state);
D.gun("2027-01-20");
for (const x of [devirsiz, devirli]) for (const k of x.cariler) {
  const { p, adr } = x; const C = k.C;
  if (k.malGun >= "2027") await p.kayit(C, "credit", 6000, k.malGun);
  const q = { ...p, C, g: async (a, d) => ({ id: (await p.kayit(C, "out", a, d, G)).entryId, amount: a, date: d }), o: async (a, d) => ({ id: (await p.kayit(C, "out", a, d)).entryId, amount: a, date: d }),
    kutu: o => p.yaz("kutu", `accounts/${C}/entries/${o.id}`, { cashForce: true, kind: "out", amount: String(o.amount), date: o.date, ...G }, "put"),
    sil: async o => { D.tik(); await D.ok("sil", D.api.del(adr(`/api/workspace/accounts/${C}/entries/${o.id}?cashForce=1`))); },
    geri: async o => { D.tik(); const l = await D.ok("çöp", D.api.get(adr("/api/admin/trash"))); await D.ok("geri", D.api.post(adr("/api/admin/trash/restore"), { id: l.find(r => r.ref === o.id).id, cashForce: true })); } };
  const l = await k.is(q); const kart = await p.oku(`accounts/${C}`);
  const satir = kart.entries || kart.statement || [];
  const son = [kart.totals.balance, ...l.map(o => satir.filter(r => r.source === "expense" && r.sourceId === o.id).reduce((s, r) => s + r.amount, 0))];
  console.log(son[0] === k.bek[0] ? "DOĞRU " : "YANLIŞ", x.ad, k.s, "mal", k.malGun, "| doğru", JSON.stringify(k.bek), "çıkan", JSON.stringify(son));
}
for (const x of [devirsiz, devirli]) console.log("mutabakat", x.ad, (await D.ok("m", D.api.get(x.adr("/api/workspace/ledger/integrity")))).ok);
await D.close(); process.exit(0);
