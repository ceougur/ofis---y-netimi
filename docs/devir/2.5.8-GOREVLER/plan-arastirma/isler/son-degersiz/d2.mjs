// D2: T2-14 (B5: kayıt silinip geç günle yeniden alınır; R1: yeni yılda çıkarılıp yeniden alınır), T2-15 (iki yıla bölünen pay), T3-3 (onay açıkken başkası yazar).
const agac = process.argv[2];
const { dosyaAc, islemler } = await import(`${agac}/test/fixtures/fatura-255-ortak.mjs`);
const { degersiz } = await import(`${agac}/test/fixtures/degersiz-kdv-255-ortak.mjs`);
const { previewOf } = await import(`${agac}/test/fixtures/devir-d4b1-ortak.mjs`);
const { at, waitJob } = await import(`${agac}/test/fixtures/devir-d4b2-ortak.mjs`);
const { removeTestDir } = await import(`${agac}/test/helpers.mjs`);
const kutu = { vatShare: true };
const bitir = async D => { await D.close(); removeTestDir(D.yer.root); };
const pay = async (q, C, did, gun, n) => { const r = await q.form(C, did, gun, String(n)); return `${n} için pay ${r.vatShareMinor / 100}${r.vatShareWhy ? " (" + r.vatShareWhy + ")" : ""}`; };
const A = q => async (C, net, kdv, vade) => q.fatura(C, "2026-11-10", { net, kdv, vade });
const iki = async (q, C) => { await A(q)(C, 5000, 20, "2026-11-15"); await A(q)(C, 5000, 10, "2026-11-20"); };
const cikar = (q, C, did, gun) => q.yaz("çıkar", `accounts/${C}/doubtful/${did}/release`, { date: gun });
const sil = (q, C, did) => q.yaz("sil", `accounts/${C}/doubtful/${did}`, undefined, "del");
// ---- a) devirsiz: kayıt silinip geç günle yeniden alınır (T2-14 = B5)
{
  const D = degersiz(await dosyaAc("2026-11-10")); D.tik(); const x = {};
  const adlar = ["tek kayıt, Değersiz yok", "iki kayıt, Değersiz yok", "iki kayıt, B değersiz (kutulu)", "iki kayıt, A değersiz, B silinir", "tek oran, B değersiz", "arada Borç Yaz"];
  for (const ad of adlar) { const C = await D.cari(ad); if (ad.startsWith("tek oran")) { await A(D)(C, 5000, 20, "2026-11-15"); await A(D)(C, 5000, 20, "2026-11-20"); } else await iki(D, C); x[ad] = { C }; }
  D.gun("2026-12-01"); for (const ad of adlar) { const k = x[ad]; k.d = ad.startsWith("tek kayıt") ? [await D.supheliAl(k.C, 6000, "2026-12-01")] : [await D.supheliAl(k.C, 6000, "2026-12-01"), await D.supheliAl(k.C, ad.startsWith("tek oran") ? 6000 : 5500, "2026-12-01")]; }
  D.gun("2026-12-05"); await D.degersiz(x[adlar[2]].C, x[adlar[2]].d[1], 5500, "2026-12-05", kutu); await D.degersiz(x[adlar[3]].C, x[adlar[3]].d[0], 6000, "2026-12-05", kutu); await D.degersiz(x[adlar[4]].C, x[adlar[4]].d[1], 6000, "2026-12-05", kutu);
  D.gun("2026-12-12"); for (const ad of adlar) { const k = x[ad], i = ad === adlar[3] ? 1 : 0; if (ad === adlar[5]) await D.kayit(k.C, "debt", 3000, "2026-11-11", { dueDate: "2026-11-11" }); await sil(D, k.C, k.d[i]); k.d[i] = await D.supheliAl(k.C, i ? 5500 : 6000, "2026-12-12"); }
  D.gun("2026-12-20"); const el = ["1.000", "1.000", "1.000", "500", "1.000", "A'dan 1.000; sıra 3.000 borcu öne alır (3.000 + A'nın 3.000'i): 500"];
  for (const [n, ad] of adlar.entries()) { const k = x[ad], i = ad === adlar[3] ? 1 : 0; console.log(`a) ${ad}: ${await pay(D, k.C, k.d[i], "2026-12-20", i ? 5500 : 6000)} | elle ${el[n]}`); }
  // çare: ikinci (kalan) kaydı değiştirmeden önce Değersiz satırını silip sırayla yeniden yazmak
  const k = x[adlar[2]]; await D.sil2(k.C, k.d[1], D.satir(k.d[1])); D.tik(); console.log("a) çare (B'nin Değersiz satırı silindi): A", await pay(D, k.C, k.d[0], "2026-12-20", 6000)); const r = await D.dene(`accounts/${k.C}/doubtful/${k.d[0]}/write-off`, { amount: "6000", date: "2026-12-20", ...kutu }); console.log("   A yazıldı", r.status, r.error || "", "B", await pay(D, k.C, k.d[1], "2026-12-20", 5500), "satır payları", JSON.stringify(D.paylar(k.d[0])));
  const r2 = await D.dene(`accounts/${k.C}/doubtful/${k.d[1]}/write-off`, { amount: "5500", date: "2026-12-20", ...kutu }); console.log("   B yazıldı", r2.status, r2.error || "", JSON.stringify(D.paylar(k.d[1]))); await D.mutabakat("a"); await bitir(D);
}
// ---- b) devirli ve ikiz: yeni yılda çıkarılıp yeniden alınan (R1), silinip geç günle alınan; c) 1 kuruş
{
  const D = degersiz(await dosyaAc("2026-11-10")); D.tik(); const co = (await D.ok("şirket", D.api.post("/api/companies", { name: "Devirli", select: false }))).company.id;
  const Q = { devirli: degersiz(islemler(D.srv.app, D.api, { adres: url => at(url, co) })), ikiz: degersiz(islemler(D.srv.app, D.api, { adres: url => at(url, "sirket-001") })) }; const x = { devirli: {}, ikiz: {} };
  const her = async f => { for (const n of ["devirli", "ikiz"]) await f(Q[n], x[n], n); };
  await her(async (q, k) => { for (const ad of ["R1 B değersiz, A yeni yılda çıkar + al", "R1b kutulu", "R1c Değersiz yok", "R1d A değersiz 1.000, B çıkar + al"]) { const C = await q.cari(ad); await iki(q, C); k[ad] = { C }; }
    for (const [ad, net, kdv] of [["K1", 100.01, 20], ["K2", 333.33, 20], ["K3", 1234.57, 10], ["K4", 77.77, 1], ["K5", 1000, 20]]) { const C = await q.cari(ad); await A(q)(C, net, kdv, "2026-11-15"); k[ad] = { C, t: Math.round(net * (100 + kdv)) / 100, kdv: Math.round(net * kdv) / 100 }; } });
  D.gun("2026-12-01"); await her(async (q, k) => { for (const [ad, o] of Object.entries(k)) o.d = ad[0] === "R" ? [await q.supheliAl(o.C, 6000, "2026-12-01"), await q.supheliAl(o.C, 5500, "2026-12-01")] : [await q.supheliAl(o.C, o.t, "2026-12-01")]; });
  D.gun("2026-12-10"); await her(async (q, k) => { await q.degersiz(k["R1 B değersiz, A yeni yılda çıkar + al"].C, k["R1 B değersiz, A yeni yılda çıkar + al"].d[1], 5500, "2026-12-10"); await q.degersiz(k["R1b kutulu"].C, k["R1b kutulu"].d[1], 5500, "2026-12-10", kutu); await q.degersiz(k["R1d A değersiz 1.000, B çıkar + al"].C, k["R1d A değersiz 1.000, B çıkar + al"].d[0], 1000, "2026-12-10", kutu); for (const ad of ["K1", "K2", "K3", "K4", "K5"]) { const o = k[ad]; const r = await q.degersiz(o.C, o.d[0], (Math.round(o.t * 100 / 3) / 100).toFixed(2), "2026-12-10", kutu); o.p1 = (r.vatMinor ?? r.record?.vatMinor); } });
  D.gun("2027-01-02"); await her(async q => { await q.mahsup("2026-11"); await q.mahsup("2026-12"); }); D.gun("2027-01-05"); const p = await previewOf(D.api, { company: co, cutoff: "2026-12-31" }); const st = await D.api.post("/api/admin/devir/uygula", { company: co, cutoff: "2026-12-31", option: "borc-alacak", previewId: p.id }); if (st.status !== 200) { console.log("DEVİR BAŞLAMADI", st.status, JSON.stringify(p.result?.onDenetim?.durdurur || st.data).slice(0, 900)); process.exit(1); } const job = await waitJob(D.api, st.data.id); console.log("devir", job.state, JSON.stringify(job.nedenler || ""));
  D.gun("2027-02-10"); await her(async (q, k, n) => { for (const ad of Object.keys(k)) if (ad[0] === "R") { const o = k[ad], i = ad.startsWith("R1d") ? 1 : 0; const l = await q.oku(`accounts/${o.C}/doubtful`); const id = l.records.filter(r => r.status === "open"); await cikar(q, o.C, o.d[i], "2027-02-10"); o.d[i] = await q.supheliAl(o.C, i ? 5500 : 6000, "2027-02-10"); } });
  D.gun("2027-02-20"); await her(async (q, k, n) => { for (const ad of Object.keys(k)) { const o = k[ad]; if (ad[0] === "R") { const i = ad.startsWith("R1d") ? 1 : 0; console.log(`b) ${n} ${ad}: ${await pay(q, o.C, o.d[i], "2027-02-20", i ? 5500 : 6000)} | elle ${i ? "500" : "1.000"}`); } else { const kalan = (await q.oku(`accounts/${o.C}/doubtful`)).records[0].remainingMinor / 100; const yarim = (Math.round(kalan * 50) / 100).toFixed(2); const r = await q.degersiz(o.C, o.d[0], yarim, "2027-02-20", kutu); const kalan2 = (await q.oku(`accounts/${o.C}/doubtful`)).records[0].remainingMinor / 100; const r2 = await q.degersiz(o.C, o.d[0], String(kalan2), "2027-02-20", kutu); console.log(`c) ${n} ${ad}: fatura ${o.t} KDV ${o.kdv} · paylar ${o.p1 / 100} + ${r.vatMinor / 100} + ${r2.vatMinor / 100} = ${(o.p1 + r.vatMinor + r2.vatMinor) / 100}`); } } });
  await bitir(D);
}
// ---- d) onay açıkken başkası yazar: ekrandaki istek sırası (okuma → onay → POST)
{
  const D = degersiz(await dosyaAc("2026-11-10")); D.tik(); const ek = { "başkası aynı kayda kutulu 2.000 yazdı": async k => D.degersiz(k.C, k.d, 2000, "2026-12-20", kutu), "başkası A'ya 1.000 tahsilat girdi": async k => D.kayit(k.C, "in", 1000, "2026-12-20", { invoiceId: k.a }), "başkası vadesi erken 3.000 borç girdi": async k => D.kayit(k.C, "debt", 3000, "2026-11-11", { dueDate: "2026-11-11" }), "kimse yazmadı": async () => {} }; const x = {};
  for (const ad in ek) { const C = await D.cari(ad); const a = await A(D)(C, 5000, 20, "2026-11-15"); await A(D)(C, 5000, 10, "2026-11-20"); x[ad] = { C, a }; } D.gun("2026-12-01"); for (const ad in ek) x[ad].d = await D.supheliAl(x[ad].C, 11500, "2026-12-01"); D.gun("2026-12-20");
  for (const ad in ek) { const k = x[ad]; const o = await D.form(k.C, k.d, "2026-12-20", "6000"); await ek[ad](k); const y = await D.form(k.C, k.d, "2026-12-20", "6000"); const r = await D.dene(`accounts/${k.C}/doubtful/${k.d}/write-off`, { amount: "6000", date: "2026-12-20", ...kutu }); console.log(`d) ${ad}: onay yazısı ${o.vatShareMinor / 100} · o an doğru ${y.vatShareMinor / 100} · kayıt ${r.status} ${r.error || ""} yanıt payı ${r.data?.vatMinor / 100} · saklanan ${D.paylar(k.d).at(-1) / 100} · 191 ${(await D.mizan())["191"] || 0}`); }
  await D.mutabakat("d"); await bitir(D);
}
process.exit(0);
