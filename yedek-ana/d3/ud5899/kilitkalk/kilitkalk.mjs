// Ana oturum — iade kilit VARKEN yazılmış, sonra kilit KALKMIŞ (KS42-4 sınıfı): kendi kartın Toplam'ı ve ödeme sonradan silinince ne olur. DEPO = kod. (S-KS413-1 = A'nın bu sınıftaki karşılığı 2.5.2'de ne?)
import path from "node:path"; import { pathToFileURL } from "node:url";
process.env.HUKUK_LICENSE_URL ||= "http://127.0.0.1:9";
const DEPO = process.env.DEPO; const im = p => import(pathToFileURL(path.join(DEPO, p)).href);
const { boot, at, must } = await im("test/fixtures/devir-d4b2-ortak.mjs");
let gun = "2026-12-01", dk = 0; const saat = { now: () => new Date(`${gun}T10:${String((dk += 1) % 60).padStart(2, "0")}:00+03:00`) };
const s = await boot({ now: () => saat.now() });
const co = (await must("002", s.api.post("/api/companies", { name: "KK" }))).company.id; const u = p => at(p, co); const w = p => u(`/api/workspace/${p}`);
const kilit = async g => must(`kilit ${g || "kaldır"}`, s.api.put(u("/api/admin/period-lock"), { lockedUntil: g, force: true }));
// [ad, D, ödeme iadeden önce mi]
const M = [["UB2 (önce ödeme, D 1000)", 1000, true, false], ["LB3 (önce ödeme, D 200)", 200, true, false], ["KP (ödeme iadeden sonra, D yok)", 0, false, false], ["OWN (kendi kartına 300, D 1000)", 1000, true, true]];
const X = {};
const pesin = { cash: [], cheques: [], endorse: [], rest: "installments", installments: { count: 3, firstDue: "2027-02-01", everyMonths: 1 } };
for (const [ad] of M) { const c = (await must(ad, s.api.post(w("accounts"), { name: ad, type: "customer" }))).id; const f = await must("F", s.api.post(w("invoices"), { kind: "sale", accountId: c, issueDate: "2026-12-01", lines: [{ name: "Mal", qty: 1, unitPrice: 900, discountRate: 0, vatRate: 0 }], payment: pesin })); X[ad] = { c, f: f.id }; }
const kartOf = async x => { const a = await must("cari", s.api.get(w(`accounts/${x.c}`))); const p = a.plans.find(q => (q.invoiceId || "") === x.f) || a.plans[0]; return { a, k: await must("kart", s.api.get(w(`plans/${p.id}`))), id: p.id }; };
const ode = async (ad, own) => own ? must("kart ödemesi", s.api.post(w(`plans/${(await kartOf(X[ad])).id}/entries`), { kind: "in", amount: "300", method: "cash", date: gun, cashForce: true })) : must("bağsız 300", s.api.post(w(`accounts/${X[ad].c}/entries`), { kind: "in", amount: "300", method: "cash", date: gun, note: "bağsız", cashForce: true }));
gun = "2026-12-10"; for (const [ad, , once, own] of M) if (once) { try { await ode(ad, own); } catch (e) { console.log("  ödeme yolu:", ad, String(e.message).slice(0, 160)); } }
gun = "2026-12-11"; for (const [ad, D] of M) if (D) await must("D", s.api.post(w(`accounts/${X[ad].c}/entries`), { kind: "debt", amount: String(D), date: gun, note: "D" }));
gun = "2027-01-10"; if (process.env.KILIT !== "0") await kilit("2026-12-31");
for (const [ad] of M) { const fi = await must("F oku", s.api.get(w(`invoices/${X[ad].f}`))); await must("iade", s.api.post(w("invoices"), { kind: "sale_return", accountId: X[ad].c, issueDate: gun, originalId: X[ad].f, lines: [{ originLineId: fi.lines[0].id, name: "Mal", qty: 1, unitPrice: 900, discountRate: 0, vatRate: 0 }], payment: { rest: "open" } })); }
gun = "2027-01-12"; for (const [ad, , once, own] of M) if (!once) await ode(ad, own);
const goster = async ne => { for (const [ad] of M) { const { a, k } = await kartOf(X[ad]); console.log(`  ${ne} · ${ad}: kart Toplam ${k.totals.total} Kalan ${k.totals.remaining} (kuyruk ${k.totals.queueRemaining ?? "-"}) · bakiye ${a.totals.balance} gecikmiş ${a.totals.overdueDebt}`); } };
console.log("KOD", DEPO.split("/").pop(), "TZ", process.env.TZ, "kilit", process.env.KILIT !== "0" ? "var → kalkar" : "hiç yok");
await goster("kilitli   ");
gun = "2027-01-15"; await kilit(""); await goster("kilit kalktı");
const b = X[M[0][0]]; const led = (await must("cari", s.api.get(w(`accounts/${b.c}`)))).ledger.find(l => (l.note || "").includes("bağsız"));
const sil = await s.api.del(w(`accounts/${b.c}/entries/${led.entryId || led.id}?cashForce=1`)); console.log("  UB2 bağsız 300 silindi:", sil.status, (sil.data?.error || "").slice(0, 140));
gun = "2027-04-05"; await goster("silme sonrası 05.04");
await s.server.app.close(); process.exit(0);
