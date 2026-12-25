import { islemler, sirketAc, devir, canli, acilislar, yenileBaslat, bitir, oturum, at, klasor, dosyaAc, yaz, kisa, removeTestDir } from "./ort.mjs";
import { H } from "./ort.mjs";
let D;
const secili = (process.env.HUCRE || "").split(",").filter(Boolean);
const HH = (kod, ad, gun, f) => (secili.length && !secili.includes(kod) ? null : H(`${kod} ${ad}`, async () => { D = await dosyaAc(gun); try { await f(); } finally { await D.close(); removeTestDir(D.yer.root); } }));
const yeniD = async () => { await D.close(); removeTestDir(D.yer.root); D = await dosyaAc("2026-10-01"); };
const bak = async (C) => { const t = (await D.oku(`accounts/${C}`)).totals; return `bakiye ${t.balance} gecikmiş ${t.overdueDebt}`; };
const gid = p => D.satirlar("SELECT amount, kind, gl_reason AS tur FROM account_entries WHERE source = 'expense' AND source_id = ?", p).map(r => r.amount);
const eid = r => r.entry?.id || r.entryId || r.id;
const muh = async () => { const r = await D.oku("ledger/integrity"); return r.ok ? "mutabakat yeşil" : `KIRMIZI ${kisa(r.checks.filter(c => c.ok === false), 400)}`; };
const mal = async M => ({ kirmizi: await muh() });


const kasa = async () => (await D.oku("cash")).totals.balance;
await HH("T1", "Borç Yaz taksitli kart: hiç borç kalmadı → belge 'kartı silin'", "2026-10-01", async () => {
  for (const yol of ["kartı sil", "Otomatik Dağıt Toplam=tahsil"]) for (const [ad, yeni] of [["satır 600→100", 100], ["satır silindi", 0]]) {
    await yeniD(); await D.yaz("kasa açılış", "cash/opening", { amount: "1000", date: "2026-10-01" }); const M = await D.cari("Müşteri"); const b = eid(await D.kayit(M, "debt", 600, "2026-10-01")); const k = await D.kart(M, "2026-10-01", 600, 3, "2026-10-15", true);
    D.gun("2026-10-15"); await D.yaz("tahsilat", `plans/${k}/entries`, { kind: "in", amount: "100", method: "cash", date: "2026-10-15", similarOk: true });
    D.gun("2026-10-16"); yeni ? await D.dene(`accounts/${M}/entries/${b}`, { kind: "debt", amount: String(yeni), date: "2026-10-01", note: "x" }, "put") : await D.dene(`accounts/${M}/entries/${b}?cashForce=1`, undefined, "del");
    const o = `${await bak(M)} Kasa ${await kasa()}`;
    const r = yol === "kartı sil" ? await D.dene(`plans/${k}`, undefined, "del") : await D.dene(`plans/${k}/distribute`, { total: "100", count: 1, firstDue: "2026-11-15", everyMonths: 1 });
    const p = yol === "kartı sil" ? "" : `kart Kalan ${(await D.oku(`plans/${k}`)).totals.remaining}`; yaz(yol, "·", ad, "· önce:", o, "· sonra:", r.status, r.error || "", await bak(M), "Kasa", await kasa(), p, await muh());
  }
});
await HH("T2", "Gider kutusu sonradan; ödemeden sonra para alınmış (türlü düzenler)", "2026-10-01", async () => {
  const E = { expense: true, expenseCode: "rent" };
  const duzen = { "yok → 20.000 öde → 20.000 al": [[], 20000, [["in", 20000]]], "borç 5.000 → 20.000 öde → 8.000 al": [[["credit", 5000]], 20000, [["in", 8000]]], "al 10.000 → 20.000 öde → 15.000 al": [[["in", 10000]], 20000, [["in", 15000]]], "alış 5.000 + al 10.000 → 12.000 öde → al 30.000": [[["credit", 5000], ["in", 10000]], 12000, [["in", 30000]]] };
  for (const [ad, [once, ode, sonra]] of Object.entries(duzen)) { const s = {}; for (const yol of ["baştan", "Düzelt", "sil+yeniden"]) { await yeniD(); const C = await D.cari("Kişi", "other"); for (const [t, a] of once) await D.kayit(C, t, a, "2026-10-01"); D.gun("2026-10-05"); let id = eid(await D.kayit(C, "out", ode, "2026-10-05", yol === "baştan" ? E : {})); D.gun("2026-10-08"); for (const [t, a] of sonra) await D.kayit(C, t, a, "2026-10-08"); D.gun("2026-10-10"); let r = { status: 200 };
      if (yol === "Düzelt") r = await D.dene(`accounts/${C}/entries/${id}`, { kind: "out", amount: String(ode), date: "2026-10-05", method: "cash", note: "x", cashForce: true, ...E }, "put");
      if (yol === "sil+yeniden") { await D.dene(`accounts/${C}/entries/${id}?cashForce=1`, undefined, "del"); r = await D.dene(`accounts/${C}/entries`, { kind: "out", amount: String(ode), date: "2026-10-05", method: "cash", similarOk: true, cashForce: true, ...E }); id = r.data && eid(r.data); }
      s[yol] = `${r.status}${r.error ? ` ${r.error.slice(0, 200)}` : ""} ${await bak(C)} gider ${gid(id)}`; } yaz(ad, s); }
});
await HH("T3", "Diğer Gider (banka), Kasa çıkışı: Gider Raporu ↔ Gelir Tablosu", "2026-10-05", async () => {
  D.gun("2026-10-05"); const b = (await D.yaz("banka", "bank/accounts", { name: "Ziraat", kind: "demand", currency: "TRY", bankName: "Ziraat", opening: "5000", openingDate: "2026-09-01" })).id; const r = await D.dene("bank/vouchers", { type: "other_out", accountId: b, amount: "70", date: "2026-10-05", similarOk: true }); yaz("fiş", r.status, r.error || "");
  const m = await D.dene("bank/vouchers", { type: "fee", accountId: b, amount: "8", date: "2026-10-05", similarOk: true }); yaz("masraf", m.status, m.error || ""); await D.dene("cash/opening", { amount: "1000", date: "2026-10-01" }); const c = await D.dene("cash", { kind: "out", amount: "50", date: "2026-10-05", description: "Kasa gideri" }); yaz("kasa", c.status, c.error || "");
  const A = await D.cari("Alacaklı", "supplier"); await D.kayit(A, "credit", 300, "2026-10-05");
  yaz("Gider Raporu", (await D.rapor("gider-raporu", "from=2026-10-01&to=2026-10-31")).rows); yaz("Gelir Tablosu", (await D.rapor("gelir-tablosu", "from=2026-10-01&to=2026-10-31")).rows.filter(x => /^\d{3}/.test(x[0]) && !/^0,00/.test(x.at(-1))).map(x => x.join(" | ")));
});
await HH("T4", "Geçen yıl hem para alınan hem borçlanılan kişi; Ocak'ta kutusuz ödeme, sonra Gider Ödemesi", "2026-10-01", async () => {
  for (const [ad, opt] of [["devirsiz", ""], ["borc-alacak", "borc-alacak"], ["sadece-bakiye", "sadece-bakiye"], ["2.5.4 ile devredilmiş", "254"], ["2.5.4 + Devri Yenile", "254Y"]]) {
    await yeniD(); const eski = opt.startsWith("254"); if (eski) { await D.close(); removeTestDir(D.yer.root); D = await dosyaAc("2026-10-01", { surum: "v2.5.4" }); }
    let p = await sirketAc(D, "X"); D.gun("2026-10-01"); const C = await p.cari("Ortak", "other"); await p.kayit(C, "in", 5000, "2026-10-01"); D.gun("2026-11-01"); await p.kayit(C, "credit", 3000, "2026-11-01"); D.gun("2027-01-05");
    if (opt) { const d = await devir(D, p, { option: eski ? "borc-alacak" : opt }); if (!d.ok) { yaz(ad, kisa(d)); continue; } }
    if (eski) { const yer = D.yer; await D.close(); D = await dosyaAc("2027-01-06", { yer }); const c = p.company; p = Object.assign(islemler(D.srv.app, D.api, { adres: u => at(u, c) }), { company: c }); if (opt === "254Y") { const job = await yenileBaslat(D.api, c); const s = await bitir(D.api, job); if (s.state !== "done") yaz("Bitir", kisa(s)); } }
    D.gun("2027-01-10"); await p.kayit(C, "out", 3000, "2027-01-10"); D.gun("2027-01-20"); const r = await p.kayit(C, "out", 4000, "2027-01-20", { expense: true, expenseCode: "rent" });
    const g = p.company ? p.api : null; const db = (await import("node:sqlite")).DatabaseSync; const f = new db(canli(D, p.company), { readOnly: true }); const n = f.prepare("SELECT amount FROM account_entries WHERE source='expense' AND source_id=?").all(eid(r)).map(x => x.amount); f.close(); yaz(ad, "gider", n, "bakiye", (await p.oku(`accounts/${C}`)).totals.balance);
  }
});
await HH("T5", "Hatırlatma metni: karşılığı yazılmamış kira", "2026-10-01", async () => {
  const C = await D.cari("Ev Sahibi", "other"); await D.kayit(C, "out", 9000, "2026-10-01"); D.gun("2026-11-10"); const t = await D.oku("accounts?limit=10"); const w = await D.ok("hedef", D.api.post("/api/workspace/whatsapp/targets", { ids: [C], kind: "message" })); yaz(kisa(w.recipients[0], 500));
  const on = await D.api.post("/api/workspace/whatsapp/batches/preview", { kind: "reminder", ids: [C] }); yaz("otomatik ön izleme:", on.status, kisa(on.data, 600));
  const c = await D.oku("accounts/expense-candidates"); const it = (c.rows || c.items)[0]; const y = await D.api.post("/api/workspace/accounts/expense-offsets", { items: [{ entryId: it.entryId, expenseCode: "rent" }] }); yaz("Karşılığını Yaz", y.status, kisa(y.data, 200)); yaz(kisa((await D.ok("hedef", D.api.post("/api/workspace/whatsapp/targets", { ids: [C], kind: "message" }))).recipients[0], 300));
});
await HH("T6", "Kesin Değil 2027'de; Açılış Eşleştirme 519=0 iken", "2026-10-05", async () => {
  D.gun("2026-10-05"); const M = await D.cari("M"); await D.fatura(M, "2026-10-05", { net: 1000, kdv: 20 }); D.gun("2027-01-05"); await D.fatura(M, "2027-01-05", { net: 500, kdv: 20 });
  const oku = async () => { const r = await D.rapor("gelir-tablosu", "from=2027-01-01&to=2027-01-05"); return (r.notes || []).filter(n => /Kesin Değil/.test(n)).map(n => n.slice(0, 200)); };
  yaz(await oku()); for (const ay of ["2026-10", "2026-11", "2026-12"]) await D.mahsup(ay).catch(e => yaz(ay, e.message.slice(0, 200))); yaz("mahsuptan sonra", await oku());
  const o = await D.api.get("/api/admin/ledger/opening-match"); yaz("Açılış Eşleştirme (519=0):", kisa({ b: o.data.balanceMinor, disabled: o.data.disabled, reason: o.data.reason }, 400));
});
