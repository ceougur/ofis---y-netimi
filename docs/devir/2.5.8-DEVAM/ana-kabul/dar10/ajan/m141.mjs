// Düzenle'de "Kalanın Tamamını": credit (ÖNCEKİ ↔ YENİ) ve kaydedince bakiye. argüman: tohum adet
import { A, ac, klasor, sil, yurut, sat } from "./ortak.mjs";
let t = Number(process.argv[2] || 1); const adet = Number(process.argv[3] || 100);
const r = () => { t ^= t << 13; t ^= t >>> 17; t ^= t << 5; t >>>= 0; return t / 4294967296; };
for (let i = 0; i < 20; i += 1) r();
const sec = l => l[Math.floor(r() * l.length)];
const S = {};
for (let i = 0; i < adet; i += 1) {
  const tur = sec(["sale", "sale", "sale", "sale", "sale", "smm", "purchase"]);
  const O = sec([0, 300, 300, 1000]), Ov = sec(["2026-10-05", "2026-10-19", "2026-11-25"]), F = sec([600, 900]), Fv = sec(["", "2026-11-08", "2026-12-20"]);
  const kart = tur === "sale" ? sec(["F", "F", "F", "iki", "yok", "kendi", "kismi"]) : tur === "smm" ? sec(["F", "iki", "yok"]) : "yok";
  const ilk = sec(["2026-11-05", "2026-11-10", "2026-12-01"]); const ay = m => { const d = new Date(Date.parse(ilk)); d.setUTCMonth(d.getUTCMonth() + m); return d.toISOString().slice(0, 10); };
  const giris = tur === "purchase" ? "out" : "in", borc = tur === "purchase" ? "credit" : "debt";
  const adim = [], soz = [tur];
  let M = 0; const ode = (gun, p) => { adim.push([gun, async (D, o, g) => D.kayit(o.C, giris, p, g)]); soz.push(`${gun.slice(5)} öde ${p}`); M += p; };
  if (O) { adim.push(["2026-09-25", async (D, o, g) => D.kayit(o.C, borc, O, g, { dueDate: Ov })]); soz.push(`eski ${O}@${Ov.slice(5)}`); }
  if (r() < 0.2) ode("2026-10-08", sec([100, 300]));
  if (r() < 0.15) ode("2026-10-12", sec([100, 300, 500]));
  const govde = (tutar, pesin = 0) => ({ kind: tur, ...(tur === "smm" ? { scenario: "smm" } : { profile: "KAGIT" }), lines: sat(tutar).map(l => ({ ...l, qty: 1, unitPrice: tutar })), payment: { cash: pesin ? [{ amount: pesin, method: "cash", lineKey: "p" }] : [], cheques: [], endorse: [], rest: "open", ...(Fv ? { dueDate: Fv } : {}) } });
  adim.push(["2026-10-12", async (D, o, g) => { const b = { ...govde(F), accountId: o.C, issueDate: g, status: "issued", force: true, cashForce: true, ...(tur === "purchase" ? { number: `T${i}` } : {}) }; if (kart === "kendi") b.payment = { cash: [], cheques: [], endorse: [], rest: "installments", installments: { count: 3, firstDue: ilk, everyMonths: 1 } }; o.f.push((await D.yaz("fatura", "invoices", b)).id); }]);
  soz.push(`FATURA ${F} vade ${Fv.slice(5) || "aynı gün"} kart ${kart}${kart === "yok" ? "" : ` 3x@${ilk.slice(5)}`}`);
  if (r() < 0.15) ode("2026-10-12", sec([100, 300]));
  if (["F", "iki", "kismi"].includes(kart)) { const T = kart === "F" ? F : kart === "iki" ? O + F : F - 150; adim.push(["2026-10-13", async (D, o, g) => { const top = Math.min(T, Math.max(0, O + F - M0)); await A.kart([[ay(0), top / 3], [ay(1), top / 3], [ay(2), top / 3]])(D, o, g); }]); const M0 = M; }
  if (r() < 0.25) { adim.push(["2026-10-15", async (D, o, g) => D.kayit(o.C, borc, 400, g, { dueDate: "2026-11-12" })]); soz.push("10-15 yeni borç 400@11-12"); }
  const x = r();
  if (x < 0.6) ode(sec(["2026-10-20", "2026-11-06", "2026-11-14"]), sec([100, 300, 300, 600]));
  else if (x < 0.8 && ["F", "iki", "kendi"].includes(kart)) { adim.push(["2026-11-06", A.karttan(0, 1, 100)]); soz.push("karttan 100"); M += 100; }
  if (r() < 0.25) ode("2026-11-14", sec([100, 300]));
  const yeni = r() < 0.7 ? F : sec([F + 300, F - 300]); if (yeni !== F) soz.push(`Düzenle'de tutar ${yeni}`);
  S[`M${i}`] = { adim, soz, tur, yeni, F, O, kart, govde, digerBorc: () => O + (soz.includes("10-15 yeni borç 400@11-12") ? 400 : 0), M };
}
const SS = {};
for (const agac of ["ONCEKI", "YENI"]) {
  const yer = klasor(); const D = await ac(agac, yer, "2026-09-01"); const H = {}, ol = []; let n = 0;
  for (const [ad, x] of Object.entries(S)) { H[ad] = { C: await D.cari(ad, x.tur === "purchase" ? "supplier" : "customer"), f: [], k: [], i: [], e: [], s: [] }; for (const [gun, is] of x.adim) ol.push({ gun, is, ad, n: n += 1 }); }
  await yurut(D, ol, H); D.gun("2026-11-15");
  for (const [ad, x] of Object.entries(S)) {
    const o = H[ad], out = ((SS[ad] ||= {})[agac] = { hata: o.hata || "" }); if (o.hata) continue;
    const d = await D.oku(`invoices/${o.f[0]}`); out.acik = d.open; out.iz = o.k.map(k => k.length).length;
    const b = { ...x.govde(x.yeni), accountId: o.C, issueDate: d.issueDate, status: "issued" };
    const c = await D.ok("calc", D.api.post(D.w("invoices/calc"), { ...b, askCredit: true, existingId: o.f[0] }));
    out.credit = c.credit || 0; out.owed = c.owed?.amount || 0; out.once = (await D.oku(`accounts/${o.C}`)).totals.balance;
    if (x.kart === "kendi") continue; // kendi formu: düğme ayrı, yalnız yanıt
    const pesin = Math.max(0, Math.round((x.yeni - out.credit - out.owed) * 100) / 100);
    try { await D.yaz("kaydet", `invoices/${o.f[0]}/edit`, { ...x.govde(x.yeni, pesin), accountId: o.C, number: d.number, issueDate: d.issueDate, updatedAt: d.updatedAt, force: true, cashForce: true }); out.son = (await D.oku(`accounts/${o.C}`)).totals.balance; out.acikSon = (await D.oku(`invoices/${o.f[0]}`)).open; } catch (e) { out.kayitHata = e.message.slice(0, 160); }
  }
  const mut = await D.oku("ledger/integrity"); if (!mut.ok) console.log("!! mutabakat", agac, JSON.stringify(mut.checks.filter(c => c.ok === false)).slice(0, 400));
  await D.close(); sil(yer);
}
const say = {};
for (const [ad, x] of Object.entries(S)) {
  const { ONCEKI: p, YENI: y } = SS[ad]; const c = (say[`${x.tur}/${x.kart}`] ||= { n: 0, red: 0, "Ö≠Y": 0, kusku: 0 }); c.n += 1;
  if (p.hata || y.hata) { c.red += 1; if (process.env.RED) console.log(y.hata); continue; }
  const yon = x.tur === "purchase" ? -1 : 1, D = x.digerBorc(), enAz = Math.max(0, Math.min(x.yeni, x.M - D)), odenen = Math.round((x.F - y.acik) * 100) / 100;
  const beklenenSon = Math.max(0, D - x.M) * yon; // düğme paranın hepsini öbür borca sayarsa
  const farkli = p.credit !== y.credit || p.owed !== y.owed || p.son !== y.son || p.acikSon !== y.acikSon;
  if (farkli) c["Ö≠Y"] += 1;
  const kusku = y.credit !== enAz && y.credit !== Math.min(odenen, x.yeni);
  const eksi = y.son !== undefined && y.son * yon < -0.005 && !(D + x.yeni < x.M);
  if (kusku || eksi || y.kayitHata) c.kusku += 1;
  if (farkli || kusku || eksi || y.kayitHata) console.log(`${farkli ? "Ö≠Y " : ""}${kusku ? "KUŞKU " : ""}${eksi ? "EKSİ " : ""}${x.soz.join(", ")} | credit Ö ${p.credit} Y ${y.credit} (enAz ${enAz}, sırada ödenen ${odenen}) | son bakiye Ö ${p.son} Y ${y.son} (öbür borç − para ${beklenenSon}) | fatura açık Ö ${p.acikSon} Y ${y.acikSon} ${y.kayitHata || ""}`);
}
console.log(say);
