// S-255-7 (kilidin kestiği kısım) geriye dönük: 2.5.4 yazar → yeni kod okur. L1: F1 bağsızla kapanır, kilit, sonra F1'e bağlı 600 (hepsi kesilir), Değersiz tam
import path from "node:path"; import { pathToFileURL } from "node:url"; import { writeFileSync, readFileSync } from "node:fs";
const A = process.env.AGAC, D = process.env.VERI, ASAMA = process.env.ASAMA; const al = f => import(pathToFileURL(path.join(A, f)).href);
const { boot, must } = await al("test/banka-210-ortak.mjs");
const side = await boot({ now: () => new Date(ASAMA === "yaz" ? "2026-11-05T09:00:00Z" : "2026-11-06T09:00:00Z"), dataDir: path.join(D, "data"), backupDir: path.join(D, "yedek") }); const api = side.api; const W = "/api/workspace"; const N = path.join(D, "not.json");
const oku = async (ad, c) => { const k = await must("kart", api.get(`${W}/accounts/${c}`)); const r = (await must("ş", api.get(`${W}/accounts/${c}/doubtful`))).records; console.log(" ", ad.padEnd(40), `bakiye ${k.totals.balance} · şüpheli ${r.map(x => `${x.status} kalan ${x.remainingMinor / 100}`).join(" | ")}`); };
const mut = async ad => { const m = await must("mutabakat", api.get(`${W}/ledger/integrity`)); console.log("  Mutabakat", ad, m.ok, JSON.stringify((m.failures || []).slice(0, 2)).slice(0, 500)); };
if (ASAMA === "yaz") {
  const V = {};
  const giris = (c, kind, amount, date, ek = {}) => must(`${kind} ${amount}`, api.post(`${W}/accounts/${c}/entries`, { kind, amount: String(amount), date, ...(kind === "in" ? { method: "cash" } : { note: "Borç" }), ...ek, similarOk: true }));
  for (const [ad, silgi] of [["L1 kesilen 600 + Değersiz tam", true], ["L2 kesilen 600, Değersiz yok", false]]) {
    const c = (await must("cari", api.post(`${W}/accounts`, { name: ad, type: "customer", registeredOn: "2026-09-01" }))).id;
    const f = await must("fatura", api.post(`${W}/invoices`, { kind: "sale", accountId: c, issueDate: "2026-09-10", lines: [{ name: "a", qty: 1, unitPrice: 600, vatRate: 0 }], payment: { rest: "open" } }));
    await giris(c, "in", 600, "2026-09-20"); await giris(c, "debt", 3400, "2026-09-25");
    const s = (await must("şüpheli", api.post(`${W}/accounts/${c}/doubtful`, { amount: "500", date: "2026-09-28", reason: "lawsuit" }))).record.id;
    V[ad] = { c, f: f.id, s, silgi };
  }
  const y = await api.put("/api/admin/period-lock", { lockedUntil: "2026-09-30", force: true }); console.log("  kilit", y.status, y.status === 200 ? "" : JSON.stringify(y.data || y).slice(0, 300));
  for (const [ad, x] of Object.entries(V)) { await giris(x.c, "in", 600, "2026-10-05", { invoiceId: x.f }); if (x.silgi) await must("Değersiz", api.post(`${W}/accounts/${x.c}/doubtful/${x.s}/write-off`, { amount: "500", date: "2026-10-15" })); await oku(ad, x.c); const k = await must("k", api.get(`${W}/accounts/${x.c}`)); console.log("    kesilen", (k.entries || []).map(e => e.lockCut || 0).join(",")); }
  await mut("yazan"); writeFileSync(N, JSON.stringify(V));
} else { const V = JSON.parse(readFileSync(N, "utf8")); for (const [ad, x] of Object.entries(V)) await oku(ad, x.c); await mut("okuyan"); }
process.exit(0);
