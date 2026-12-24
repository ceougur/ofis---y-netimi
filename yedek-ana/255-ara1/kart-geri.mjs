// Silinen Mevcut Borç kartının geri yüklenmesi: (i) tek kart, cariden 300; (ii) tek kart, karttan 300; (iii) iki kart (k51-05); (iv) hiç ödeme yok; (v) arada para. node kart-geri.mjs <ağaç> <v2.5.4|guncel>
const [,, K, surum] = process.argv; const { bootVersion } = await import(`${K}/test/guvenilirlik/surumler.mjs`); const { saat } = await import(`${K}/test/fixtures/para-254-ortak.mjs`);
import { mkdtempSync } from "node:fs"; import path from "node:path"; import { tmpdir } from "node:os";
const W = "/api/workspace", s = saat("2026-09-02"), d = mkdtempSync(path.join(tmpdir(), "kg-")); const e = await bootVersion(surum, { dataDir: `${d}/v`, backupDir: `${d}/y`, now: s.now, env: { HUKUK_LICENSE_URL: "http://127.0.0.1:9" } }); const api = await e.login();
let n = 0; const gun = () => { n += 1; const x = new Date(Date.UTC(2026, 8, 2 + n)).toISOString().slice(0, 10); s.gun(x); return x; };
const ok = (ad, r) => { if (r.status !== 200) throw new Error(`${ad} ${r.status} ${r.error || JSON.stringify(r.data).slice(0, 200)}`); return r.data; };
const sil = u => (api.del ? api.del(u) : api.delete(u));
const cari = async ad => ok("cari", await api.post(`${W}/accounts`, { name: ad, type: "customer", registeredOn: "2026-09-02" })).id;
const fatura = async (C, t) => ok("fatura", await api.post(`${W}/invoices`, { kind: "sale", accountId: C, issueDate: gun(), lines: [{ name: "Mal", qty: 1, unitPrice: t, vatRate: 0 }], payment: { cash: [], cheques: [], endorse: [], rest: "open" }, force: true })).id;
const kart = async (C, t, ad) => { const r = ok("kart", await api.post(`${W}/plans`, { name: ad, registeredOn: gun(), total: String(t), accountId: C, mode: "auto", count: "3", firstDue: "2027-02-01", coversBalance: true })); return r.id || r.plan?.id; };
const kayit = async (C, kind, t) => ok(kind, await api.post(`${W}/accounts/${C}/entries`, { kind, amount: String(t), date: gun(), method: "cash", similarOk: true }));
const karttan = async (P, t) => ok("karttan", await api.post(`${W}/plans/${P}/entries`, { kind: "in", amount: String(t), date: gun(), method: "cash", similarOk: true }));
const oku = async C => { const a = ok("cari", await api.get(`${W}/accounts/${C}`)); const L = []; for (const p of a.plans) { const q = ok("kart", await api.get(`${W}/plans/${p.id}`)); L.push(`${q.name} ${q.totals.total}: Tahsil ${q.totals.paid} Kalan ${q.totals.remaining}`); } return `bakiye ${a.totals.balance} · ${L.join(" ; ") || "kart yok"}`; };
const dene = async (ad, C, P, arada) => { const once = await oku(C); const r = await sil(`${W}/plans/${P}`); if (r.status !== 200) { console.log(ad, "SİLME RET", r.status, (r.error || "").slice(0, 160)); return; } if (arada) await arada(); const cop = ok("çöp", await api.get("/api/admin/trash")); const x = (Array.isArray(cop) ? cop : cop.items).find(i => i.ref === P || JSON.stringify(i).includes(P)); const g = await api.post("/api/admin/trash/restore", { id: x.id, cashForce: true }); console.log(`${ad} | önce ${once} | geri yükle ${g.status === 200 ? "KABUL" : "RET " + (g.error || "").slice(0, 170)} | sonra ${await oku(C)}`); };
console.log(`== ${surum}`);
{ const C = await cari("G1"); await fatura(C, 900); const P = await kart(C, 900, "Bir"); await kayit(C, "in", 300); await dene("(i) cariden 300", C, P); }
{ const C = await cari("G2"); await fatura(C, 900); const P = await kart(C, 900, "Bir"); await karttan(P, 300); await dene("(ii) karttan 300", C, P); }
{ const C = await cari("G3"); await fatura(C, 900); const P = await kart(C, 600, "Bir"); await kayit(C, "in", 600); await fatura(C, 600); await kart(C, 600, "İki").catch(x => console.log("  ikinci kart:", x.message.slice(0, 120))); await dene("(iii) iki kart", C, P); }
{ const C = await cari("G4"); await fatura(C, 900); const P = await kart(C, 900, "Bir"); await dene("(iv) ödeme yok", C, P); }
{ const C = await cari("G5"); await fatura(C, 900); const P = await kart(C, 900, "Bir"); await dene("(v) arada 300", C, P, () => kayit(C, "in", 300)); }
{ const C = await cari("G6"); await fatura(C, 900); const P = await kart(C, 900, "Bir"); await kayit(C, "credit", 100); await dene("(vi) Alacak Yaz 100", C, P); }
await e.close(); process.exit(0);
