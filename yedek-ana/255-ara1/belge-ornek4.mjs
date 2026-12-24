// Bölünmemiş kalan: 900'lük Mevcut Borç kartı, bir taksit silinir, cariden (kart seçmeden) 350 alınır; sonra Otomatik Dağıt. node belge-ornek4.mjs <ağaç> <v2.5.4|guncel>
const [,, K, surum] = process.argv; const { bootVersion } = await import(`${K}/test/guvenilirlik/surumler.mjs`); const { saat } = await import(`${K}/test/fixtures/para-254-ortak.mjs`);
import { mkdtempSync } from "node:fs"; import path from "node:path"; import { tmpdir } from "node:os";
const W = "/api/workspace", s = saat("2026-09-02"), d = mkdtempSync(path.join(tmpdir(), "bo4-")); const e = await bootVersion(surum, { dataDir: `${d}/v`, backupDir: `${d}/y`, now: s.now, env: { HUKUK_LICENSE_URL: "http://127.0.0.1:9" } }); const api = await e.login();
let n = 0; const gun = () => { n += 1; const x = new Date(Date.UTC(2026, 8, 2 + n)).toISOString().slice(0, 10); s.gun(x); return x; };
const ok = (ad, r) => { if (r.status !== 200) throw new Error(`${ad} ${r.status} ${r.error || JSON.stringify(r.data).slice(0, 200)}`); return r.data; };
const cari = async ad => ok("cari", await api.post(`${W}/accounts`, { name: ad, type: "customer", registeredOn: "2026-09-02" })).id;
const fatura = async (C, t) => ok("fatura", await api.post(`${W}/invoices`, { kind: "sale", accountId: C, issueDate: gun(), lines: [{ name: "Mal", qty: 1, unitPrice: t, vatRate: 0 }], payment: { cash: [], cheques: [], endorse: [], rest: "open" }, force: true })).id;
const oku = async C => { const a = ok("cari", await api.get(`${W}/accounts/${C}`)); const L = []; for (const p of a.plans) { const q = ok("kart", await api.get(`${W}/plans/${p.id}`)); L.push(`${q.name} ${q.totals.total}: Tahsil ${q.totals.paid} · Alacak Yaz ${q.totals.nettedNote ?? "-"} · Kalan ${q.totals.remaining} [${q.items.map(i => i.remaining).join(", ")}]`); } return `bakiye ${a.totals.balance} · ${L.join(" ; ")}`; };
console.log(`== ${surum}`);
const C = await cari("B1"); await fatura(C, 900); const k = ok("kart", await api.post(`${W}/plans`, { name: "Kart", registeredOn: gun(), total: "900", accountId: C, mode: "auto", count: "3", firstDue: "2027-02-01", coversBalance: true })); const id = k.id || k.plan?.id;
const q = ok("kart", await api.get(`${W}/plans/${id}`)); const son = q.items.at(-1);
const sil = await api.del ? await api.del(`${W}/plans/${id}/items/${son.id}`) : await api.delete(`${W}/plans/${id}/items/${son.id}`); console.log("taksit sil", sil.status, sil.error || ""); console.log("  ", await oku(C));
ok("tahsilat", await api.post(`${W}/accounts/${C}/entries`, { kind: "in", amount: "350", date: gun(), method: "cash", similarOk: true })); console.log("cariden 350:", await oku(C));
const da = await api.post(`${W}/plans/${id}/distribute`, { count: 3, firstDue: "2027-02-01", everyMonths: 1 }); console.log("Otomatik Dağıt 3:", da.status, da.error || "", await oku(C));
await e.close(); process.exit(0);
