// Düzenle'de "Kalanın Tamamını" — adlandırılmış durumlar, üç ağaç. ESKİ (2.5.7): düğme bütün kalanı yazar.
import { A, ac, klasor, sil, yurut, sat } from "./ortak.mjs";
const govde = (tutar, vade = "", pesin = 0) => ({ kind: "sale", profile: "KAGIT", status: "issued", lines: sat(tutar).map(l => ({ ...l, qty: 1, unitPrice: tutar })), payment: { cash: pesin ? [{ amount: pesin, method: "cash", lineKey: "p" }] : [], cheques: [], endorse: [], rest: "open", ...(vade ? { dueDate: vade } : {}) } });
const F = (tutar, vade) => async (D, o, g) => { o.f.push((await D.yaz("fatura", "invoices", { ...govde(tutar, vade), accountId: o.C, issueDate: g, force: true, cashForce: true })).id); };
const geriVer = t => async (D, o, g) => D.kayit(o.C, "out", t, g);
const uc = (t, ilk = [["2026-11-10"], ["2026-12-10"], ["2027-01-10"]]) => A.kart(ilk.map(([d]) => [d, t / 3]));
// [adımlar, fatura tutarı, vade, doğru düğme, doğru son bakiye, düzenlenen fatura sırası]
const S = {
  "1 soru 141: eski 300 ödenmiş": [[["2026-09-25", A.borc(300, "2026-10-19")], ["2026-10-12", F(900, "2026-11-08")], ["2026-10-30", uc(900)], ["2026-11-14", A.ode(300)]], 900, "2026-11-08", 900, 0],
  "2 300 alındı, aynı 300 geri verildi": [[["2026-10-12", F(900, "")], ["2026-10-13", uc(900)], ["2026-11-10", A.ode(300)], ["2026-11-12", geriVer(300)]], 900, "", 900, 0],
  "2b aynı, faturanın vadesi 20.12": [[["2026-10-12", F(900, "2026-12-20")], ["2026-10-13", uc(900)], ["2026-11-10", A.ode(300)], ["2026-11-12", geriVer(300)]], 900, "2026-12-20", 900, 0],
  "2c fazla ödeme 1000, 100 geri verildi": [[["2026-10-12", F(900, "")], ["2026-10-13", uc(900)], ["2026-11-10", A.ode(1000)], ["2026-11-12", geriVer(100)]], 900, "", 0, 0],
  "2d kartı yok": [[["2026-10-12", F(900, "")], ["2026-11-10", A.ode(300)], ["2026-11-12", geriVer(300)]], 900, "", 900, 0],
  "3 S-124: aynı gün önce 500 eski borca, sonra 1.000 mal; 3.500 taksit": [[["2026-10-01", A.borc(3000, "2026-11-25")], ["2026-11-05", A.ode(500)], ["2026-11-05", F(1000, "")], ["2026-11-06", A.kart([["2026-12-06", 1750], ["2027-01-06", 1750]])]], 1000, "", 1000, 2500],
  "3b kartsız": [[["2026-10-01", A.borc(3000, "2026-11-25")], ["2026-11-05", A.ode(500)], ["2026-11-05", F(1000, "")]], 1000, "", 1000, 2500],
  "3c eski 3.000'in tamamı ödendi, 1.000 kart": [[["2026-10-01", A.borc(3000, "2026-11-25")], ["2026-11-05", A.ode(3000)], ["2026-11-05", F(1000, "")], ["2026-11-06", A.kart([["2026-12-06", 500], ["2027-01-06", 500]])]], 1000, "", 1000, 0],
  "3d 2.000 ödendi, kart 2.000": [[["2026-10-01", A.borc(3000, "2026-11-25")], ["2026-11-05", A.ode(2000)], ["2026-11-05", F(1000, "")], ["2026-11-06", A.kart([["2026-12-06", 1000], ["2027-01-06", 1000]])]], 1000, "", 1000, 1000],
  "3e 12 taksidin biri bugün + 800'lük mal, 800 kart": [[["2026-10-01", A.borc(1200, "2026-10-01")], ["2026-10-02", A.kart([["2026-11-25", 600], ["2026-12-25", 600]])], ["2026-11-05", A.ode(600)], ["2026-11-05", F(800, "")], ["2026-11-06", A.kart([["2026-12-06", 400], ["2027-01-06", 400]])]], 800, "", 800, 600],
  "4 iki kart, eski 300 ödendi": [[["2026-09-25", A.borc(300, "2026-10-19")], ["2026-10-11", A.kart([["2026-11-05", 150], ["2026-12-05", 150]])], ["2026-10-12", F(900, "2026-11-08")], ["2026-10-30", uc(900)], ["2026-11-14", A.ode(300)]], 900, "2026-11-08", null, null],
  "5 kapora 200, kart 700": [[["2026-10-10", A.ode(200)], ["2026-10-12", F(900, "")], ["2026-10-13", uc(699)], ["2026-11-14", A.ode(233)]], 900, "", 467, 0],
};
const out = {};
if (process.env.YALNIZ) for (const k of Object.keys(S)) if (!process.env.YALNIZ.split(",").includes(k.split(" ")[0])) delete S[k];
for (const agac of (process.env.AGACLAR || "ESKI,ONCEKI,YENI").split(",")) {
  const yer = klasor(); const D = await ac(agac, yer, "2026-09-01"); const H = {}, ol = []; let n = 0;
  for (const [ad, [adim]] of Object.entries(S)) { H[ad] = { C: await D.cari(ad.slice(0, 60)), f: [], k: [], i: [], e: [], s: [] }; for (const [gun, is] of adim) ol.push({ gun, is, ad, n: n += 1 }); }
  await yurut(D, ol, H); D.gun("2026-11-15");
  for (const [ad, [, tutar, vade]] of Object.entries(S)) {
    const o = H[ad]; if (o.hata) { (out[ad] ||= {})[agac] = o.hata; continue; }
    const d = await D.oku(`invoices/${o.f[0]}`), b = { ...govde(tutar, vade), accountId: o.C, issueDate: d.issueDate };
    const c = await D.ok("calc", D.api.post(D.w("invoices/calc"), { ...b, askCredit: true, existingId: o.f[0] }));
    const dugme = Math.max(0, Math.round((tutar - (c.credit || 0) - (c.owed?.amount || 0)) * 100) / 100);
    const once = (await D.oku(`accounts/${o.C}`)).totals.balance;
    let son; try { await D.yaz("kaydet", `invoices/${o.f[0]}/edit`, { ...govde(tutar, vade, dugme), accountId: o.C, number: d.number, issueDate: d.issueDate, updatedAt: d.updatedAt, force: true, cashForce: true }); son = (await D.oku(`accounts/${o.C}`)).totals.balance; } catch (e) { son = e.message.slice(0, 120); }
    (out[ad] ||= {})[agac] = `düğme ${dugme} (önce bakiye ${once}) son ${son}`;
  }
  await D.close(); sil(yer);
}
for (const [ad, x] of Object.entries(out)) console.log(`${ad}\n   doğru düğme ${S[ad][3]} son ${S[ad][4]} | E ${x.ESKI} | Ö ${x.ONCEKI} | Y ${x.YENI}`);
