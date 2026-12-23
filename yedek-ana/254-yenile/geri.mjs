// dk-d2t2'nin iki notunun ana oturumca yeniden üretimi.  node geri.mjs <yeni|s253|eski> <evrak|pos>
import { ac, bitir, devret, yenileBaslat, oturum, geciciKlasor, islemler, saat, temizle } from "./ortak.mjs";
const [kod, is] = process.argv.slice(2);
const s = saat("2026-12-10"), kok = geciciKlasor(), yaz = (...a) => console.log(...a);
const side = await ac(kod, kok, s.now), api = side.api;
const zorla = { reason: "yanlış belge", force: true, cashForce: true, stockForce: true };
const satir = (n, id) => ({ name: "Hizmet", qty: n, unitPrice: 100, discountRate: 0, vatRate: 0, ...(id ? { originLineId: id } : {}) });
const bos = { cash: [], cheques: [], endorse: [], rest: "open" };
try {
  const company = (await api.post("/api/companies", { name: "Deneme" })).data.company.id;
  const p = islemler(api, company), ik = islemler(api, "sirket-001");
  const ac_ = async (q, kind, ad) => {
    const C = await q.cari(ad, kind === "purchase" ? "supplier" : undefined);
    const f = await q.ok("fatura", api.post(q.w("invoices"), { kind, accountId: C, issueDate: "2026-12-01", dueDate: "2027-01-15", ...(kind === "purchase" ? { number: `T-${ad}` } : {}), lines: [satir(10)], payment: { ...bos, dueDate: "2027-01-15" } }));
    const o = await q.ok("oku", api.get(q.w(`invoices/${f.id}`)));
    return { ad, C, id: f.id, kind, line: o.lines[0].id };
  };
  if (is === "evrak") {
    const HAL = ["iptal", "tamiade", "tamtahsil"], TUR = ["sale", "purchase"], X = [], Y = [];
    for (const [q, L] of [[p, X], [ik, Y]]) for (const k of TUR) for (const h of HAL) L.push({ ...(await ac_(q, k, `${k}-${h}`)), h });
    s.gun("2027-01-05"); await devret(api, company, "2026-12-31"); s.gun("2027-01-08");
    for (const [q, L, dev] of [[p, X, 1], [ik, Y, 0]]) for (const x of L) {
if (process.env.HANGI === "tahsilat") {
        const govde = { kind: x.kind === "sale" ? "in" : "out", amount: "400", method: "cash", date: "2027-01-08", cashForce: true, similarOk: true, invoiceId: dev ? `devir-2026-kalem-inv:${x.id}` : x.id };
        const t = await q.ok("tahsilat", api.post(q.w(`accounts/${x.C}/entries`), govde)); x.cek = t.entryId;
        const yol = q.w(`accounts/${x.C}/entries/${x.cek}`); await q.ok("tahsilat sil", api.del(`${yol}${yol.includes("?") ? "&" : "?"}cashForce=1`)); continue;
      }
      const c = await q.ok("çek", api.post(q.w("cheques"), { direction: x.kind === "sale" ? "in" : "out", instrument: "cheque", accountId: x.C, invoiceId: dev ? `devir-2026-kalem-inv:${x.id}` : x.id, amount: "400", issueDate: "2027-01-08", dueDate: "2027-02-20", serialNo: x.ad, bank: "Ziraat", drawer: "Deneme" }));
      x.cek = c.id || c.cheque?.id; await q.ok("çek sil", api.del(q.w(`cheques/${x.cek}`)));
    }
    const job = await yenileBaslat(api, company), o = islemler(api, company, u => oturum(u, company, job));
    for (const [q, L] of [[o, X], [ik, Y]]) for (const x of L) {
      if (x.h === "iptal") await q.ok("iptal", api.post(q.w(`invoices/${x.id}/cancel`), zorla));
      if (x.h === "tamiade") await q.ok("iade", api.post(q.w("invoices"), { kind: `${x.kind}_return`, accountId: x.C, originalId: x.id, issueDate: "2026-12-20", ...(x.kind === "purchase" ? {} : {}), lines: [satir(10, x.line)], payment: bos }));
      if (x.h === "tamtahsil") await q.kayit(x.C, x.kind === "sale" ? "in" : "out", 1000, "2026-12-20", { invoiceId: x.id, cashForce: true });
    }
    const son = await bitir(api, job); yaz("BİTİR", son.state, (son.nedenler || []).map(n => n.neOldu).join(" | ").slice(0, 700));
    const adm = (u, q) => (q === ik ? u : `${u}?hofCompany=${company}`);
    for (let i = 0; i < X.length; i += 1) {
      const cik = [];
      for (const [q, x] of [[p, X[i]], [ik, Y[i]]]) {
        const cop = await api.get(adm("/api/admin/trash", q)); const it = (cop.data.items || cop.data.rows || cop.data).find(r => String(r.id).includes(x.cek) || JSON.stringify(r).includes(x.cek) || (process.env.HANGI === "tahsilat" && String(r.title + r.detail).includes(x.ad)));
        const r = it ? await api.post(adm("/api/admin/trash/restore", q), { id: it.id, cashForce: true, force: true }) : { status: "YOK", data: {} };
        const t = (await q.ok("cari", api.get(q.w(`accounts/${x.C}`)))).totals;
        cik.push(`${r.status} ${r.data?.message || r.data?.error || ""} · bakiye ${t.balance} · gecikmiş ${t.overdueDebt} · açık alacak ${t.openCredit ?? t.creditOpen ?? "-"}`);
      }
      yaz(X[i].ad, "\n   devirli:", cik[0], "\n   ikiz   :", cik[1]);
    }
    await p.mutabakat("devirli"); await ik.mutabakat("ikiz"); yaz("Mutabakat iki dosyada tutarlı");
  } else {
    await p.ok("kasa", api.post(p.w("cash/opening"), { amount: "500000", date: "2026-01-01" }));
    await p.ok("kur", api.post(p.w("bank/setup/dismiss"), {}));
    const banka = (await p.ok("banka", api.post(p.w("bank/accounts"), { bankName: "Ziraat Bankası", name: "Vadesiz", kind: "demand", currency: "TRY", usePos: true, useCheque: true, opening: { date: "2026-01-01", amount: "100000", confirmed: true } }))).id;
    const pos = (await p.ok("POS", api.post(p.w("bank/pos"), { name: "POS", bankAccountId: banka, kind: "physical", providerKind: "bank", tax: "bsmv_incl", valorRule: "business", valorDays: 2, installmentPayout: "monthly", provisionDays: 0, refundCommission: "none", validFrom: "2026-01-01", rates: [{ installments: 1, rate: "0" }] }))).pos.id;
    const x = await ac_(p, "sale", "POS Müşterisi"); const y = await ac_(p, "sale", "Nakit Müşterisi"); const z = await ac_(p, "sale", "Yeni Yıl Müşterisi");
    if (process.env.ILK) { s.gun("2026-12-30"); await p.kayit(z.C, "in", 400, "2026-12-30", { invoiceId: z.id, method: "card", posId: pos, posInstallments: 1 }); }
    s.gun("2027-01-05");
    try { await devret(api, company, "2026-12-31"); yaz("birinci devir bitti"); } catch (e) { yaz("BİRİNCİ YIL DEVRİ DURDU:", e.message.slice(0, 700)); throw new Error("dur"); }
    const gun = process.env.GUN || "2027-01-08"; s.gun(gun);
    if (process.env.YENIYIL) { const f = await p.ok("2027 faturası", api.post(p.w("invoices"), { kind: "sale", accountId: z.C, issueDate: gun, dueDate: "2027-02-15", lines: [satir(10)], payment: { ...bos, dueDate: "2027-02-15" } })); await p.kayit(z.C, "in", 400, gun, { invoiceId: f.id, method: "card", posId: pos, posInstallments: 1 }); }
    if (process.env.HANGI !== "nakit") await p.kayit(x.C, "in", 400, gun, { invoiceId: process.env.BAGSIZ ? undefined : `devir-2026-kalem-inv:${x.id}`, method: "card", posId: pos, posInstallments: 1 });
    await p.kayit(y.C, "in", 400, gun, { invoiceId: `devir-2026-kalem-inv:${y.id}` });
    if (process.env.GECIR) {
      s.gun("2027-06-01"); const l = await api.get(p.w("bank/pos/settlements")); yaz("geçiş listesi", l.status, JSON.stringify(l.data).slice(0, 300));
    }
    s.gun("2028-01-05");
    try { await devret(api, company, "2027-12-31"); yaz("İKİNCİ YIL DEVRİ BİTTİ"); } catch (e) { yaz("İKİNCİ YIL DEVRİ DURDU:", e.message.slice(0, 900)); }
    await p.mutabakat("canlı"); yaz("canlı Mutabakat tutarlı");
  }
} catch (e) { yaz("HATA", e.stack.slice(0, 1200)); process.exitCode = 1; } finally { await side.kapat(); temizle(kok); }
process.exit();
