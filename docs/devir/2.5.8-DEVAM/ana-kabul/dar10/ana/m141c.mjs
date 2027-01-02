// Düzenle'de "Kalanın Tamamını" — adlandırılmış durumlar, üç ağaç. ESKİ (2.5.7): düğme bütün kalanı yazar.
import { A, ac, klasor, sil, yurut, sat } from "./ortak.mjs";
const govde = (tutar, vade = "", pesin = 0) => ({ kind: "sale", profile: "KAGIT", status: "issued", lines: sat(tutar).map(l => ({ ...l, qty: 1, unitPrice: tutar })), payment: { cash: pesin ? [{ amount: pesin, method: "cash", lineKey: "p" }] : [], cheques: [], endorse: [], rest: "open", ...(vade ? { dueDate: vade } : {}) } });
const F = (tutar, vade) => async (D, o, g) => { o.f.push((await D.yaz("fatura", "invoices", { ...govde(tutar, vade), accountId: o.C, issueDate: g, force: true, cashForce: true })).id); };
const geriVer = t => async (D, o, g) => D.kayit(o.C, "out", t, g);
const uc = (t, ilk = [["2026-11-10"], ["2026-12-10"], ["2027-01-10"]]) => A.kart(ilk.map(([d]) => [d, t / 3]));
// [adımlar, fatura tutarı, vade, doğru düğme, doğru son bakiye, düzenlenen fatura sırası]
const FP = (tutar, vade, pesin) => async (D, o, g) => { o.f.push((await D.yaz("fatura", "invoices", { ...govde(tutar, vade, pesin), accountId: o.C, issueDate: g, force: true, cashForce: true })).id); };
const e300 = ["2026-09-25", A.borc(300, "2026-10-19")];
const k700 = A.kart([["2026-11-10", 350], ["2026-12-10", 350]]);
// 5. alan: faturanın kayıtlı peşini
const S = {
  "6 peşin 200 + kart 700, eski 300 ödendi (vade fatura günü)": [[e300, ["2026-10-12", FP(900, "", 200)], ["2026-10-13", k700], ["2026-11-06", A.ode(300)]], 900, "", 700, 0, 200],
  "6b aynı, 14.11 ödendi": [[e300, ["2026-10-12", FP(900, "", 200)], ["2026-10-13", k700], ["2026-11-14", A.ode(300)]], 900, "", 700, 0, 200],
  "6c vade 20.12": [[e300, ["2026-10-12", FP(900, "2026-12-20", 200)], ["2026-10-13", k700], ["2026-11-14", A.ode(300)]], 900, "2026-12-20", 700, 0, 200],
  "6d peşin 200, eski borç yok, 1. taksit 350 ödendi": [[["2026-10-12", FP(900, "", 200)], ["2026-10-13", k700], ["2026-11-10", A.ode(350)]], 900, "", 350, 0, 200],
  "6e peşinli, kartsız": [[e300, ["2026-10-12", FP(900, "2026-11-20", 200)], ["2026-11-06", A.ode(300)]], 900, "2026-11-20", 700, 0, 200],
  "7 eski 300 açık, taksit karttan 300 ödendi": [[e300, ["2026-10-12", F(900, "")], ["2026-10-13", uc(900)], ["2026-11-10", A.karttan(0, 1, 300)]], 900, "", 600, 300],
  "8 tutar Düzenle'de 1.200": [[e300, ["2026-10-12", F(900, "2026-11-08")], ["2026-10-30", uc(900)], ["2026-11-14", A.ode(300)]], 1200, "2026-11-08", 1200, 0],
  "8b tutar 600": [[e300, ["2026-10-12", F(900, "2026-11-08")], ["2026-10-30", uc(900)], ["2026-11-14", A.ode(300)]], 600, "2026-11-08", 600, 0],
  "9 kart silinmiş": [[e300, ["2026-10-12", F(900, "2026-11-08")], ["2026-10-30", uc(900)], ["2026-11-01", A.kartSil(0)], ["2026-11-14", A.ode(300)]], 900, "2026-11-08", 900, 0],
  "10 faturadan 300 iade + eski 300 ödendi": [[e300, ["2026-10-12", F(900, "2026-11-08")], ["2026-10-30", uc(900)], ["2026-11-14", A.ode(300)], ["2026-11-14", A.alacak(100)]], 900, "2026-11-08", 800, 0],
  "11 kart kapatılmış": [[e300, ["2026-10-12", F(900, "2026-11-08")], ["2026-10-30", uc(900)], ["2026-11-14", A.ode(300)], ["2026-11-14", A.kartKapat(0)]], 900, "2026-11-08", 900, 0],
  "12 aynı gün ödedi, fatura kartı (eski 1.000 @25.11, 300 ödedi, 900 mal vade 20.12)": [[["2026-10-01", A.borc(1000, "2026-11-25")], ["2026-11-05", A.ode(300)], ["2026-11-05", F(900, "2026-12-20")], ["2026-11-06", A.kart([["2026-11-12", 450], ["2026-12-12", 450]])]], 900, "2026-12-20", 900, 700],
  "13 1.000 alındı, 400 geri verildi, kartlı": [[["2026-10-12", F(900, "")], ["2026-10-13", uc(900)], ["2026-11-10", A.ode(600)], ["2026-11-12", geriVer(400)]], 900, "", 700, 0],
};
const out = {};
if (process.env.YALNIZ) for (const k of Object.keys(S)) if (!process.env.YALNIZ.split(",").includes(k.split(" ")[0])) delete S[k];
for (const agac of (process.env.AGACLAR || "ESKI,ONCEKI,YENI").split(",")) {
  const yer = klasor(); const D = await ac(agac, yer, "2026-09-01"); const H = {}, ol = []; let n = 0;
  for (const [ad, [adim]] of Object.entries(S)) { H[ad] = { C: await D.cari(ad.slice(0, 60)), f: [], k: [], i: [], e: [], s: [] }; for (const [gun, is] of adim) ol.push({ gun, is, ad, n: n += 1 }); }
  await yurut(D, ol, H); D.gun("2026-11-15");
  for (const [ad, [, tutar, vade, , , kp = 0]] of Object.entries(S)) {
    const o = H[ad]; if (o.hata) { (out[ad] ||= {})[agac] = o.hata; continue; }
    const d = await D.oku(`invoices/${o.f[0]}`), b = { ...govde(tutar, vade, kp), accountId: o.C, issueDate: d.issueDate };
    const c = await D.ok("calc", D.api.post(D.w("invoices/calc"), { ...b, askCredit: true, existingId: o.f[0] }));
    const dugme = Math.max(0, Math.round((tutar - kp - (c.credit || 0) - (c.owed?.amount || 0)) * 100) / 100);
    const once = (await D.oku(`accounts/${o.C}`)).totals.balance;
    let son; try { await D.yaz("kaydet", `invoices/${o.f[0]}/edit`, { ...govde(tutar, vade, kp + dugme), accountId: o.C, number: d.number, issueDate: d.issueDate, updatedAt: d.updatedAt, force: true, cashForce: true }); son = (await D.oku(`accounts/${o.C}`)).totals.balance; } catch (e) { son = e.message.slice(0, 120); }
    (out[ad] ||= {})[agac] = `düğme ${dugme} (önce bakiye ${once}) son ${son}`;
  }
  await D.close(); sil(yer);
}
for (const [ad, x] of Object.entries(out)) console.log(`${ad}\n   doğru düğme ${S[ad][3]} son ${S[ad][4]} | E ${x.ESKI} | Ö ${x.ONCEKI} | Y ${x.YENI}`);
