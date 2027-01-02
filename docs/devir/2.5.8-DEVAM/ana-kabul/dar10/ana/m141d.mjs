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
const S = {
  "14 kartlı 900, 100 Alacak Yaz": [[["2026-10-12", F(900, "")], ["2026-10-13", uc(900)], ["2026-10-20", A.alacak(100)]], 900, "", 800, 0],
  "14b kartsız": [[["2026-10-12", F(900, "")], ["2026-10-20", A.alacak(100)]], 900, "", 800, 0],
  "14c vade 20.12": [[["2026-10-12", F(900, "2026-12-20")], ["2026-10-13", uc(900)], ["2026-10-20", A.alacak(100)]], 900, "2026-12-20", 800, 0],
  "14d İndirim 100": [[["2026-10-12", F(900, "")], ["2026-10-13", uc(900)], ["2026-10-20", A.iskonto(100)]], 900, "", 800, 0],
  "14e kartlı, eski 300 açık, 100 Alacak Yaz": [[e300, ["2026-10-12", F(900, "")], ["2026-10-13", uc(900)], ["2026-10-20", A.alacak(100)]], 900, "", null, null],
  "14f faturadan önce 100 Alacak Yaz, kart 800": [[["2026-10-10", A.alacak(100)], ["2026-10-12", F(900, "")], ["2026-10-13", A.kart([["2026-11-10", 400], ["2026-12-10", 400]])]], 900, "", 800, 0],
  "14g kendi formundan taksitli": [[["2026-10-12", async (D, o, g) => { const b = { ...govde(900), accountId: o.C, issueDate: g, force: true, cashForce: true }; b.payment = { cash: [], cheques: [], endorse: [], rest: "installments", installments: { count: 3, firstDue: "2026-11-10", everyMonths: 1 } }; o.f.push((await D.yaz("fatura", "invoices", b)).id); }], ["2026-10-20", A.alacak(100)]], 900, "", 800, 0],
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
