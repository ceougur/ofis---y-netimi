import { dosyaAc, sirketAc, devir, acilislar, canli, yaz, kisa, H, kilitDene, removeTestDir, yenileBaslat, bitir, oturum, islemler, at, readAll } from "./ort.mjs";
let D;
const K = "2026-12-31";
const oku = async (p, C) => { const c = await p.oku(`accounts/${C}`); const k = []; for (const x of c.plans || []) { const d = await p.oku(`plans/${x.id}`); k.push({ kalan: d.totals.remaining, tahsil: d.totals.paid, taksit: d.items.map(i => `${i.dueDate}:${i.amount}/${i.remaining}`) }); } return { bakiye: c.totals.balance, gecikmis: c.totals.overdueDebt, kart: k }; };
const secili = (process.env.HUCRE || "").split(",").filter(Boolean);
const HH = (kod, ad, f) => (secili.length && !secili.includes(kod) ? null : H(`${kod} ${ad}`, async () => { D = await dosyaAc("2026-06-01", { maxCompanies: 40 }); try { await f(); } finally { await D.close(); removeTestDir(D.yer.root); } }));
const MUT = async p => { const r = await p.oku("ledger/integrity"); return r.ok ? "mutabakat yeşil" : `MUTABAKAT KIRMIZI ${kisa(r.checks.filter(c => c.ok === false), 500)}`; };

await HH("L1", "Sadece Bakiyeyi Aktar: Aralık'ta son taksitini ödeyen", async () => {
  for (const [ad, option] of [["devirsiz", ""], ["borc-alacak", "borc-alacak"], ["sadece-bakiye", "sadece-bakiye"]]) {
    const p = await sirketAc(D, `L1 ${ad}`);
    D.gun("2026-10-01"); const M = await p.cari("M");
    const k = await p.kart(M, "2026-10-01", 900, 3, "2026-10-15", false); // 15.10, 15.11, 15.12
    D.gun("2026-12-20"); const pl = await p.oku(`plans/${k}`);
    await p.yaz("taksit 3", `plans/${k}/entries`, { kind: "in", amount: "300", method: "cash", date: "2026-12-20", itemId: pl.items[2].id, similarOk: true });
    D.gun("2027-01-05"); if (option) { const d = await devir(D, p, { option }); if (!d.ok) yaz(kisa(d)); }
    D.gun("2027-01-20"); yaz(ad, await oku(p, M));
  }
  // vade ocakta olan son taksit erken ödendi
  for (const [ad, option] of [["devirsiz", ""], ["sadece-bakiye", "sadece-bakiye"]]) {
    const p = await sirketAc(D, `L1b ${ad}`);
    D.gun("2026-10-01"); const M = await p.cari("M"); const k = await p.kart(M, "2026-10-01", 900, 3, "2026-11-10", false); // 10.11, 10.12, 10.01? 
    D.gun("2026-12-20"); const pl = await p.oku(`plans/${k}`);
    await p.yaz("taksit 3", `plans/${k}/entries`, { kind: "in", amount: "300", method: "cash", date: "2026-12-20", itemId: pl.items[2].id, similarOk: true });
    D.gun("2027-01-02"); if (option) { const d = await devir(D, p, { option }); if (!d.ok) yaz(kisa(d)); }
    D.gun("2027-01-05"); yaz("vadesi Ocak olan son taksit", ad, await oku(p, M));
  }
});
await HH("L4", "Davalık: iadeli faturaya fazla tahsilat, Ocak da kilitli", async () => {
  const kur = async (ad, paraGun) => {
    const p = await sirketAc(D, ad); D.gun("2026-10-01"); const M = await p.cari("Davalık");
    const f1 = await p.fatura(M, "2026-10-01", { net: 1000, qty: 10 }); D.gun("2026-10-02"); await p.fatura(M, "2026-10-02", { net: 500, qty: 5 });
    D.gun("2026-10-05"); const s = (await p.oku(`invoices/${f1}`)).lines[0].id;
    await p.yaz("iade", "invoices", { kind: "sale_return", accountId: M, issueDate: "2026-10-05", originalId: f1, lines: [{ name: "Hizmet", qty: 4, unitPrice: 100, discountRate: 0, vatRate: 0, originLineId: s }], payment: { cash: [], cheques: [], endorse: [], rest: "open" }, force: true });
    D.gun("2026-10-06"); await p.supheli(M, 1100, "2026-10-06");
    D.gun(paraGun); const t = await p.kayit(M, "in", 800, paraGun, { invoiceId: f1 });
    return { p, M, f1, t: t.entry?.id || t.entryId || t.id, paraGun };
  };
  for (const gun of ["2026-12-20", "2027-01-03"]) for (const yol of ["borc-alacak", "sadece-bakiye", "böl+sadece", "böl+sadece, kilit 31.12", "sadece, kilit 31.12"]) {
    const o = await kur(`L4 ${gun} ${yol}`, gun); const { p } = o;
    D.gun("2027-02-03"); const kilitGun = yol.includes("31.12") ? K : "2027-01-31";
    await p.kilit(kilitGun);
    if (yol.startsWith("böl")) {
      await p.kilit("");
      const s = await p.dene(`accounts/${o.M}/entries/${o.t}?cashForce=1`, undefined, "del"); if (s.status !== 200) yaz("sil", s.status, s.error);
      const a = await p.dene(`accounts/${o.M}/entries`, { kind: "in", amount: "600", date: gun, method: "cash", similarOk: true, cashForce: true, invoiceId: o.f1 }); const b = await p.dene(`accounts/${o.M}/entries`, { kind: "in", amount: "200", date: gun, method: "cash", similarOk: true, cashForce: true });
      if (a.status !== 200 || b.status !== 200) yaz("böl", a.status, a.error, b.status, b.error);
      await p.kilit(kilitGun);
    }
    let d = await devir(D, p, { option: yol.startsWith("böl") || yol.startsWith("sadece") ? "sadece-bakiye" : "borc-alacak" });
    yaz(`para ${gun} · ${yol} · kilit ${kilitGun}:`, d.ok ? "devir TAMAM" : `DURDU ${kisa(d.ayrinti, 700)}`);
    if (!d.ok) { // önerilen yol
      if (yol === "borc-alacak") { await p.kilit(K); d = await devir(D, p); yaz("  kilit 31.12'ye alınınca:", d.ok ? "TAMAM" : `DURDU ${kisa(d.ayrinti, 500)}`); if (d.ok) { const kk = await kilitDene(p, "2027-01-31"); yaz("  Ocak yeniden kilit:", kk.status, kk.error || ""); } }
      else { d = await devir(D, p); yaz("  Borç ve Alacakları Aktar seçilince (aynı kilit):", d.ok ? "TAMAM" : `DURDU ${kisa(d.ayrinti, 500)}`); if (!d.ok) { await p.kilit(K); d = await devir(D, p); yaz("  + kilit 31.12:", d.ok ? "TAMAM" : `DURDU ${kisa(d.ayrinti, 300)}`); } }
    }
    if (d.ok) yaz("  ", kisa(await oku(p, o.M), 200), await MUT(p));
  }
});
await HH("L6", "Ocak iadesi devirden önce, iptali sonra; Devri Yenile", async () => {
  const p = await sirketAc(D, "L6"); D.gun("2026-10-01"); const M = await p.cari("M");
  const f = await p.fatura(M, "2026-10-01", { net: 900, qty: 9, payment: { rest: "installments", installments: { count: 3, firstDue: "2026-11-01", everyMonths: 1 } } });
  const s = (await p.oku(`invoices/${f}`)).lines[0].id;
  D.gun("2027-01-03"); const i = await p.yaz("iade", "invoices", { kind: "sale_return", accountId: M, issueDate: "2027-01-03", originalId: f, lines: [{ name: "Hizmet", qty: 3, unitPrice: 100, discountRate: 0, vatRate: 0, originLineId: s }], payment: { cash: [], cheques: [], endorse: [], rest: "open" }, force: true });
  D.gun("2027-01-05"); const d = await devir(D, p); if (!d.ok) return yaz(kisa(d, 900));
  yaz("devirden sonra", await oku(p, M)); D.gun("2027-01-10"); const r = await p.iptalDene(i.id); yaz("iade iptal", r.status, r.error || "");
  D.gun("2027-01-20"); yaz("iptalden sonra", await oku(p, M), "Açık Faturalar:", (await p.rapor("acik-faturalar", `account=${M}`)).rows);
  const job = await yenileBaslat(D.api, p.company); const son = await bitir(D.api, job); yaz("Bitir", son.state, kisa(son.nedenler || "", 500));
  yaz("Yenile'den sonra", await oku(p, M), await MUT(p));
});
await HH("L7", "Fiyatı olmayan ürün", async () => {
  const p = await sirketAc(D, "L7"); D.gun("2026-06-01"); const S = await p.cari("S", "supplier"); const U = {};
  const g = (id, q, f, t) => p.yaz("giriş", `stock/${id}/moves`, { kind: "in", qty: String(q), unitPrice: String(f), date: t, pay: "none", note: "g" });
  const al = (id, ad, q, f, t) => p.fatura(S, t, { kind: "purchase", lines: [{ name: ad, itemId: id, stockItemId: id, qty: q, unitPrice: f, discountRate: 0, vatRate: 0 }] });
  for (const a of ["A giriş 40, 60; kart 0", "B fatura 30,50; kart 0", "C fatura 30,50; kart 100", "D fatura 30 + giriş 70; kart 0", "E hiç fiyat yok", "F giriş 40; kart 25"]) U[a[0]] = await p.urun(a);
  await g(U.A, 10, 40, "2026-06-01"); await al(U.B, "B", 10, 30, "2026-06-01"); await al(U.C, "C", 10, 30, "2026-06-01"); await al(U.D, "D", 10, 30, "2026-06-01"); await p.yaz("giriş", `stock/${U.E}/moves`, { kind: "in", qty: "10", unitPrice: "", date: "2026-06-01", pay: "none", note: "g" }).catch(e => yaz(e.message.slice(0, 200))); await g(U.F, 10, 40, "2026-06-01");
  D.gun("2026-09-01"); await g(U.A, 10, 60, "2026-09-01"); await al(U.B, "B", 10, 50, "2026-09-01"); await al(U.C, "C", 10, 50, "2026-09-01"); await g(U.D, 10, 70, "2026-09-01");
  for (const x of "ABD") await p.yaz("fiyat 0", `stock/${U[x]}`, { unitPrice: "" }, "put"); await p.yaz("fiyat", `stock/${U.C}`, { unitPrice: "100" }, "put"); await p.yaz("fiyat", `stock/${U.F}`, { unitPrice: "25" }, "put");
  D.gun("2027-01-05"); const d = await devir(D, p); yaz(d.ok ? "" : kisa(d)); for (const r of acilislar(canli(D, p.company)).stok) yaz(r.urun, r.qty, "→", r.tutar);
});
await HH("L8", "Karşılığı Girilmemiş Ödeme uyarısı", async () => {
  for (const n of [1, 3]) { const p = await sirketAc(D, `L8-${n}`); D.gun("2026-12-10"); for (let i = 0; i < n; i++) { const C = await p.cari(`Kiracı ${i + 1}`, "supplier"); await p.kayit(C, "out", 1000 + i, "2026-12-10"); }
    D.gun("2027-01-05"); const d = await devir(D, p); yaz(n, d.ok ? "devir tamam" : "DURDU", kisa(d.den || d.uyari, 1300)); }
});
await HH("B1x", "V fiyatı Ocak'ta değişmişken çıkış yolu", async () => {
  const p = await sirketAc(D, "B1x"); D.gun("2026-06-01"); const f = (id, x) => p.yaz("fiyat", `stock/${id}`, { unitPrice: String(x) }, "put");
  const U = await p.urun("U", { unitPrice: "100" }), V = await p.urun("V", { unitPrice: "50" }); for (const [i, x] of [[U, 100], [V, 50]]) await p.yaz("g", `stock/${i}/moves`, { kind: "in", qty: "10", unitPrice: String(x), date: "2026-06-01", pay: "none", note: "g" });
  await f(U, 1000); D.gun("2027-01-02"); await p.kilit(K); D.gun("2027-01-03"); await f(V, 80);
  D.gun("2027-01-04"); await f(U, 100); await f(V, 50); await p.kilit(""); await p.kilit(K); await f(V, 80);
  D.gun("2027-01-05"); await devir(D, p); yaz("V'yi 50'ye döndür → kilit → 80:", acilislar(canli(D, p.company)).stok.map(r => `${r.urun} ${r.tutar}`));
  const p2 = await sirketAc(D, "B1y"); D.gun("2026-06-01"); const U2 = await p2.urun("U", { unitPrice: "1000" }); await p2.yaz("g", `stock/${U2}/moves`, { kind: "in", qty: "10", unitPrice: "1000", date: "2026-06-01", pay: "none", note: "g" });
  D.gun("2027-01-05"); await devir(D, p2); const job = await yenileBaslat(D.api, p2.company); const o = islemler(D.srv.app, D.api, { adres: u => oturum(u, p2.company, job) });
  const r = await o.dene(`stock/${U2}`, { unitPrice: "100" }, "put"); yaz("devirden sonra Devri Yenile oturumunda Alış Fiyatı düzeltme:", r.status, r.error || ""); const son = await bitir(D.api, job); yaz(son.state, kisa(son.nedenler || "", 300), acilislar(canli(D, p2.company)).stok.map(x => `${x.urun} ${x.tutar}`));
});
