// node dugme.mjs <AĞAÇ> <TOHUM> <ADET> [devir]: her carinin son açık faturası Düzenle'de açılır; düğmenin yazacağı tutar, kaydedilince belge kapanıyor mu
import path from "node:path";
import { ac, dizi, islem, rnd, tl, yeniCari, yurut } from "./ortak.mjs";
const [kok, tohum, adet, dv = ""] = process.argv.slice(2);
const PROFIL = { fatura: 14, alis: 7, alacak: 9, mahsup: 22, bagli: 5, borc: 5, tahsilat: 8, odeme: 4, iade: 3, cek: 2, ...(process.env.KART ? { mevcutKart: 8, karttan: 4, taksitliFatura: 3 } : {}) };
const r = rnd(Number(tohum)); const x = await ac(kok, { gun: "2026-09-01" }); let sirket = "";
if (dv) sirket = (await x.api.post("/api/companies", { name: "Devirli" })).data.company.id;
const p = islem(x.api, sirket); const W = p.w; const O = [];
for (let i = 0; i < Number(adet); i += 1) { const ad = `Cari ${String(i).padStart(3, "0")}`; const o = yeniCari(`c${i}`, await p.cari(ad, i % 2 ? "both" : "customer"), ad); o.tip = i % 2 ? "both" : "customer"; o.log = []; o.p = p; o.adim = dizi(r, Object.entries(PROFIL), { adet: [4, 8] }); O.push(o); }
await yurut(x.s, O);
const gun = dv ? "2027-01-20" : "2026-12-20";
if (dv) { const { devret } = await import(path.join(kok, "test/fixtures/ikiz-255-ortak.mjs")); x.s.gun("2027-01-05"); await devret(x.api, sirket); x.s.gun("2027-01-10");
  for (const o of O) { o.f = []; try { await p.op.fatura(o, "2027-01-10", { t: [300, 500, 900][Math.floor(r() * 3)], v: 150 }); const u = W(`invoices/${o.f[0].id}/offsets`); const d = await p.X(x.api.get(u)); const aday = [...(d.entries || []).map(e => ["entry", e]), ...(d.invoices || []).map(e => ["invoice", e])]; if (aday.length) { const [t, e] = aday[Math.floor(r() * aday.length)]; const m = Math.min(Number(e.open ?? e.remaining ?? e.amount), o.f[0].t, [100, 200, 900][Math.floor(r() * 3)]); await p.X(x.api.post(u, { counterType: t, counterId: e.id, amount: String(m), date: "2027-01-10" })); o.log.push(`2027-01-10 devirden sonra mahsup ${t} ${m} OK`); } else o.log.push("mahsup adayı yok"); } catch (e) { o.log.push("2027 " + e.message.slice(0, 150)); } } }
x.s.gun(gun);
const bos = { cash: [], cheques: [], endorse: [], rest: "open" }; let n = 0, kotu = 0, mahsuplu = 0, red = 0;
for (const o of O) { const f = o.f.filter(z => !z.silik && !z.taksitli).at(-1); if (!f) continue; const d = await p.X(x.api.get(W(`invoices/${f.id}`))); if (!(d.open > 0)) continue;
  const govde = pay => ({ kind: "sale", accountId: o.C, number: d.number, issueDate: d.issueDate, updatedAt: d.updatedAt, lines: d.lines.map(l => ({ name: "Hizmet", qty: l.qty, unitPrice: l.unitPrice, discountRate: 0, vatRate: 0 })), payment: { ...bos, dueDate: d.dueDate, ...pay }, force: true, cashForce: true });
  const c = await p.X(x.api.post(W("invoices/calc"), { ...govde({}), askCredit: true, existingId: f.id }));
  const T = c.totals.payable, offset = c.offset || 0, credit = c.credit || 0, owed = c.owed?.amount || 0, to = c.owed?.toOffset || 0; const dugme = tl(Math.max(0, T - offset - credit - owed));
  const e = await x.api.post(W(`invoices/${f.id}/edit`), govde(dugme > 0 ? { cash: [{ method: "cash", amount: String(dugme) }] } : {})); n += 1; if (e.status !== 200) { red += 1; if (red < 4) console.log("RED", o.no, e.error?.slice(0, 200)); continue; }
  const s = await p.X(x.api.get(W(`invoices/${f.id}`))); const beklenen = Math.min(to, T - offset - credit - (owed - to)); if (offset || owed - to > 0) mahsuplu += 1;
  if (Math.abs(s.open - Math.max(0, tl(beklenen))) > 0.005) { kotu += 1; if (kotu <= 8) { console.log(`-- ${o.no} ${o.tip} fatura ${T} Kalan ${d.open} ödenen ${d.paid}: düğme ${dugme} (offset ${offset}, avans ${credit}, alacak ${owed}, mahsup edilecek ${to}) → kaydedilince Kalan ${s.open}, beklenen ${tl(beklenen)}`); for (const l of o.log.filter(z => !z.includes(" RED "))) console.log("     ", l.replace(/"/g, "")); } } }
const m = await p.X(x.api.get(W("ledger/integrity"))); await x.server.close();
console.log(`denenen ${n}, mahsuplu ${mahsuplu}, kapanmayan / fazla ${kotu}, ret ${red}, mutabakat ${m.ok}`);
