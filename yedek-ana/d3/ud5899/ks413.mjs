// Ana oturum — KS41-3'ün KENDİ örneği (kararın metni): F 900 (3 × 300), 10.12 bağsız 300, eski borç D 1.000, kilit yok, F'nin tamamı iade. Sonra: (1) 'Mevcut Borç' kartı 700 açılabilir mi; (2) bağsız 300 silinince / çek karşılıksız
// çıkınca kart ne gösterir. DEPO = kod.
import path from "node:path"; import { pathToFileURL } from "node:url";
process.env.HUKUK_LICENSE_URL ||= "http://127.0.0.1:9";
const DEPO = process.env.DEPO; const im = p => import(pathToFileURL(path.join(DEPO, p)).href);
const { boot, at, must } = await im("test/fixtures/devir-d4b2-ortak.mjs");
let gun = "2026-12-01", dk = 0; const saat = { now: () => new Date(`${gun}T10:${String((dk += 1) % 60).padStart(2, "0")}:00+03:00`) };
const s = await boot({ now: () => saat.now() });
const co = (await must("002", s.api.post("/api/companies", { name: "KS413" }))).company.id; const u = p => at(p, co); const w = p => u(`/api/workspace/${p}`);
const X = {}; // gün hep ileri gider: bütün müşterilerin aynı günkü adımları birlikte
const M = [["Müşteri A", "nakit"], ["Müşteri B", "nakit"], ["Müşteri C", "çek"]];
gun = "2026-12-01"; for (const [ad] of M) { const c = (await must(ad, s.api.post(w("accounts"), { name: ad, type: "customer" }))).id; const f = await must("F", s.api.post(w("invoices"), { kind: "sale", accountId: c, issueDate: "2026-12-01", lines: [{ name: "Mal", qty: 1, unitPrice: 900, discountRate: 0, vatRate: 0 }], payment: { cash: [], cheques: [], endorse: [], rest: "installments", installments: { count: 3, firstDue: "2027-02-01", everyMonths: 1 } } })); X[ad] = { c, f: f.id }; }
gun = "2026-12-10"; for (const [ad, o] of M) { if (o === "nakit") await must("300", s.api.post(w(`accounts/${X[ad].c}/entries`), { kind: "in", amount: "300", method: "cash", date: "2026-12-10", note: "bağsız", cashForce: true })); else X[ad].odeme = (await must("çek", s.api.post(w("cheques"), { direction: "in", instrument: "cheque", amount: "300", accountId: X[ad].c, issueDate: "2026-12-10", dueDate: "2026-12-20", serialNo: `C-${X[ad].c.slice(-4)}`, bank: "Akbank", drawer: ad }))).id; }
gun = "2026-12-11"; for (const [ad] of M) await must("D", s.api.post(w(`accounts/${X[ad].c}/entries`), { kind: "debt", amount: "1000", date: "2026-12-11", note: "D" }));
gun = "2027-01-10"; for (const [ad] of M) { const fi = await must("F oku", s.api.get(w(`invoices/${X[ad].f}`))); await must("iade", s.api.post(w("invoices"), { kind: "sale_return", accountId: X[ad].c, issueDate: "2027-01-10", originalId: X[ad].f, lines: [{ originLineId: fi.lines[0].id, name: "Mal", qty: 1, unitPrice: 900, discountRate: 0, vatRate: 0 }], payment: { rest: "open" } })); }
const goster = async (ne, x) => { const a = await must("cari", s.api.get(w(`accounts/${x.c}`))); const p = a.plans?.find(q => q.invoiceId === x.f) || a.plans?.[0]; const k = p ? await must("kart", s.api.get(w(`plans/${p.id}`))) : null; const wa = await must("wa", s.api.post(w("whatsapp/targets"), { kind: "message", all: true, status: "all" })); const r = (wa.recipients || []).find(q => q.id === x.c); console.log(`  ${ne}: bakiye ${a.totals.balance} · Gecikmiş ${a.totals.overdueDebt} · KART Toplam ${k?.totals.total} Ödenen ${k?.totals.paid} Kalan ${k?.totals.remaining} geciken ${k?.totals.overdue} · hatırlatma ${JSON.stringify(r?.overdue)}`); };
console.log("KOD", DEPO.split("/").pop());
const a = X["Müşteri A"], b = X["Müşteri B"], c = X["Müşteri C"];
await goster("A iade sonrası (karar örneği)", a); await goster("C iade sonrası (300 çekle)", c);
gun = "2027-01-12"; const kart = await s.api.post(w("plans"), { accountId: a.c, name: "Kalan borç", total: "700", count: 2, firstDue: "2027-03-01", registeredOn: "2027-01-12", coversBalance: true });
console.log("  A 'Mevcut Borç' kartı 700:", kart.status, (kart.data?.error || "kabul").slice(0, 160));
gun = "2027-01-15"; const led = (await must("cari", s.api.get(w(`accounts/${b.c}`)))).ledger.find(l => (l.note || "").includes("bağsız"));
const sil = await s.api.del(w(`accounts/${b.c}/entries/${led.entryId || led.id}`)); console.log("  B bağsız 300 silindi:", sil.status, (sil.data?.error || "").slice(0, 140)); await goster("B silme sonrası 15.01", b);
const ks = await s.api.post(w(`cheques/${c.odeme}/actions`), { action: "bounce", date: "2027-01-15" }); console.log("  C çek karşılıksız:", ks.status, (ks.data?.error || "").slice(0, 140)); await goster("C karşılıksız sonrası 15.01", c);
gun = "2027-04-05"; await goster("B 05.04.2027", b); await goster("C 05.04.2027", c);
await s.server.app.close(); process.exit(0);
