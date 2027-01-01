// İndirim satırı sonradan düzeltilirse: tahsilata çevirme, günü karttan önceye alma; fatura taksitli → açık → taksitli
import { kur, yurut, kisa, OPS } from "./lib.mjs"; const A = await kur(process.argv[2]);
OPS.cevir = async (p, o, d, ad, kind, tutar, gun) => { const r = await p.api.put(p.w(`accounts/${o.C}/entries/${o.E[ad]}`), { kind, amount: String(tutar), date: gun || d, note: "Nakit alındı", method: "cash", similarOk: true, cashForce: true }); o.log.push(`PUT ${r.status} ${JSON.stringify(r.data).slice(0, 120)}`); };
OPS.bak = async (p, o) => { const c = await p.ok("c", p.api.get(p.w(`accounts/${o.C}`))); o.log.push(c.ledger.filter(l => l.credit).map(l => `${l.date} ${l.kind ?? l.type ?? ""} ${l.note} ${l.credit}`).join(" / ")); };
OPS.odeme2 = async (p, o, d, j, rest) => { const J = o.J[j]; await p.vadeDegistir(o.C, J.f, J.d, J.tutar / 10, rest === "open" ? { rest: "open" } : { cash: [], rest: "installments", installments: { count: J.adet, firstDue: J.ilk, everyMonths: 1 } }); const f = await p.ok("f", p.api.get(p.w(`invoices/${J.f.id}`))); if (f.planId) J.k = [f.planId]; };
const N = "2026-11-05", X = ["2026-12-05", "2027-01-05", "2027-02-05", "2027-03-05", "2027-04-05", "2027-05-05"].map(v => [v, 2000]);
const KUR = { F: [[N, "taksitli", 0, 12000, 6, "2026-12-05"]], MB: [[N, "borc", 0, 12000, "2026-12-01"], [N, "kart", 0, 12000, X]], YB: [[N, "kart", 0, 12000, X, true]] };
const g = "2026-12-10", h = "2026-12-11", ind = [g, "indirim", "i", 0, 1200], H = {};
for (const [k, ku] of Object.entries(KUR)) { H[`${k} tahsilata çevrilir`] = [...ku, ind, [h, "cevir", "i", "in", 1200, g], [h, "bak"]]; H[`${k} günü 01.11'e alınır`] = [...ku, ind, [h, "cevir", "i", "credit", 1200, "2026-11-01"], [h, "bak"]]; H[`${k} günü 06.11'e alınır`] = [...ku, ind, [h, "cevir", "i", "credit", 1200, "2026-11-06"]]; }
H["F taksitli-açık-taksitli"] = [...KUR.F, ind, [h, "odeme2", 0, "open"], ["2026-12-12", "odeme2", 0, "t"]]; H["F taksitli-açık-taksitli, karttan 12.000"] = [...KUR.F, ind, [h, "odeme2", 0, "open"], ["2026-12-12", "odeme2", 0, "t"], ["2026-12-12", "karttan", "a", 0, 12000]];
H["MB günü 01.11, karttan 12.000"] = [...KUR.MB, ind, [h, "cevir", "i", "credit", 1200, "2026-11-01"], ["2026-12-12", "karttan", "a", 0, 12000]];
const q = await yurut(A, { hucreler: H, okuma: ["2026-12-15", "2027-01-20"] });
for (const ad of Object.keys(H)) console.log("##", ad, q[ad].log.join(" ; ").slice(0, 500), "\n    ", kisa(q[ad]["2026-12-15"]), "| 20.01 gec", q[ad]["2027-01-20"].gec / 100); console.log(q.MUT || "ok");
