// Sürüm belgesi / kılavuz: kapatılmış kart (aynı yıl) ve geçen yıl taksite sayılmış çekin karşılıksız çıkması, iki sürümde: node belge-ornek3.mjs <ağaç> <v2.5.4|guncel>
const [,, K, surum] = process.argv; const { bootVersion } = await import(`${K}/test/guvenilirlik/surumler.mjs`); const { saat } = await import(`${K}/test/fixtures/para-254-ortak.mjs`);
import { mkdtempSync } from "node:fs"; import path from "node:path"; import { tmpdir } from "node:os";
const W = "/api/workspace", s = saat("2026-09-02"), d = mkdtempSync(path.join(tmpdir(), "bo3-")); const e = await bootVersion(surum, { dataDir: `${d}/v`, backupDir: `${d}/y`, now: s.now, env: { HUKUK_LICENSE_URL: "http://127.0.0.1:9" } }); const api = await e.login();
let n = 0; const gun = () => { n += 1; const x = new Date(Date.UTC(2026, 8, 2 + n)).toISOString().slice(0, 10); s.gun(x); return x; };
const ok = (ad, r) => { if (r.status !== 200) throw new Error(`${ad} ${r.status} ${r.error || JSON.stringify(r.data).slice(0, 200)}`); return r.data; };
const cari = async ad => ok("cari", await api.post(`${W}/accounts`, { name: ad, type: "customer", registeredOn: "2026-09-02" })).id;
const fatura = async (C, t) => ok("fatura", await api.post(`${W}/invoices`, { kind: "sale", accountId: C, issueDate: gun(), lines: [{ name: "Mal", qty: 1, unitPrice: t, vatRate: 0 }], payment: { cash: [], cheques: [], endorse: [], rest: "open" }, force: true })).id;
const kart = async (C, t, ek = {}) => api.post(`${W}/plans`, { name: ek.ad || "Kart", registeredOn: gun(), total: String(t), accountId: C, mode: "auto", count: "3", firstDue: "2027-02-01", coversBalance: true, ...ek });
const yaz = r => (r.status === 200 ? "KABUL" : `RET · ${r.error || r.data?.error}`);
const oku = async C => { const a = ok("cari", await api.get(`${W}/accounts/${C}`)); const L = []; for (const p of a.plans) { const q = ok("kart", await api.get(`${W}/plans/${p.id}`)); L.push(`${q.name} (${q.status}) ${q.totals.total}: Tahsil ${q.totals.paid} · Kalan ${q.totals.remaining} [${q.items.map(i => i.remaining).join(", ")}]`); } return `bakiye ${a.totals.balance} · ${L.join(" ; ")}`; };
console.log(`== ${surum}`);
{ const C = await cari("K1"); await fatura(C, 700); const k = ok("kart", await kart(C, 700)); const id = k.id || k.plan?.id; ok("kapat", await api.put(`${W}/plans/${id}`, { status: "closed", closeMode: "keep" })); console.log("K1 kapandı:", await oku(C));
  console.log("   yeni kart (Mevcut Borç) 700:", yaz(await kart(C, 700, { ad: "Yeni Anlaşma" }))); console.log("  ", await oku(C));
  if (surum === "guncel") { ok("aç", await api.put(`${W}/plans/${id}`, { status: "active" })); ok("dağıt", await api.post(`${W}/plans/${id}/distribute`, { count: 5, firstDue: "2027-02-01", everyMonths: 1 })); console.log("   Yeniden Aç + Otomatik Dağıt 5:", await oku(C)); } }
await e.close(); process.exit(0);
