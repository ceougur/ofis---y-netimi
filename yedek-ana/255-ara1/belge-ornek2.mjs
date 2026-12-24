// Sürüm belgesindeki örnekler, iki sürümde: node belge-ornek2.mjs <ağaç> <v2.5.4|guncel>
const [,, K, surum] = process.argv; const { bootVersion } = await import(`${K}/test/guvenilirlik/surumler.mjs`); const { saat } = await import(`${K}/test/fixtures/para-254-ortak.mjs`);
import { mkdtempSync } from "node:fs"; import path from "node:path"; import { tmpdir } from "node:os";
const W = "/api/workspace", s = saat("2026-09-02"), d = mkdtempSync(path.join(tmpdir(), "bo-")); const e = await bootVersion(surum, { dataDir: `${d}/v`, backupDir: `${d}/y`, now: s.now, env: { HUKUK_LICENSE_URL: "http://127.0.0.1:9" } }); const api = await e.login();
let n = 0; const gun = () => { n += 1; const x = new Date(Date.UTC(2026, 8, 2 + n)).toISOString().slice(0, 10); s.gun(x); return x; };
const ok = (ad, r) => { if (r.status !== 200) throw new Error(`${ad} ${r.status} ${r.error || JSON.stringify(r.data).slice(0, 200)}`); return r.data; };
const cari = async ad => ok("cari", await api.post(`${W}/accounts`, { name: ad, type: "customer", registeredOn: "2026-09-02" })).id;
const fatura = async (C, t) => ok("fatura", await api.post(`${W}/invoices`, { kind: "sale", accountId: C, issueDate: gun(), lines: [{ name: "Mal", qty: 1, unitPrice: t, vatRate: 0 }], payment: { cash: [], cheques: [], endorse: [], rest: "open" }, force: true })).id;
const kart = async (C, t, g = gun()) => api.post(`${W}/plans`, { name: "Kart", registeredOn: g, total: String(t), accountId: C, mode: "auto", count: "3", firstDue: "2027-02-01", coversBalance: true });
const kayit = async (C, kind, t) => ok(kind, await api.post(`${W}/accounts/${C}/entries`, { kind, amount: String(t), date: gun(), method: "cash", similarOk: true }));
const yaz = r => (r.status === 200 ? "KABUL" : `RET · ${r.error || r.data?.error}`);
const oku = async C => { const a = ok("cari", await api.get(`${W}/accounts/${C}`)); const L = []; for (const p of a.plans) { const q = ok("kart", await api.get(`${W}/plans/${p.id}`)); L.push(`kart ${q.totals.total}: Tahsil ${q.totals.paid} · Alacak Yaz ${q.totals.nettedNote ?? "-"} · Alış ${q.totals.nettedBuy ?? "-"} · Kalan ${q.totals.remaining}`); } return `bakiye ${a.totals.balance} · ${L.join(" ; ")}`; };
console.log(`== ${surum}`);
{ const C = await cari("Ö1"); await fatura(C, 900); ok("kart", await kart(C, 900)); await kayit(C, "credit", 100); console.log("Ö1 900 kart + 100 Alacak Yaz:", await oku(C)); }
{ const C = await cari("Ö2"); await fatura(C, 600); ok("kart", await kart(C, 600)); await kayit(C, "in", 300); await fatura(C, 600); const g = gun(); console.log("Ö2 600 kart, 300 ödenmiş, yeni fatura 600 → 600,01:", yaz(await kart(C, 600.01, g))); console.log("   600:", yaz(await kart(C, 600, g))); console.log("  ", await oku(C)); }
{ const C = await cari("Ö3"); const f = await fatura(C, 700); ok("kart", await kart(C, 700)); const a = ok("alış", await api.post(`${W}/invoices`, { scenario: "expense_purchase", accountId: C, number: "A1", issueDate: gun(), pricesIncludeVat: false, lines: [{ name: "Gider", qty: 1, unitPrice: 110, vatRate: 0 }], payment: { rest: "open" }, force: true })).id; console.log("Ö3 700 kart + alış 110:", await oku(C)); ok("mahsup", await api.post(`${W}/invoices/${f}/offsets`, { counterType: "invoice", counterId: a, amount: "110", date: gun() })); console.log("   + Mahsup Et 110:", await oku(C)); }
await e.close(); process.exit(0);
