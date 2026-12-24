// S-255-19 geriye dönük etkisi: aşama "yaz" (2.5.4'ün gerçek kodu) → "oku" (yeni kod, aynı veri klasörünün kopyası)
import path from "node:path"; import { pathToFileURL } from "node:url"; import { writeFileSync, readFileSync } from "node:fs";
const A = process.env.AGAC, D = process.env.VERI, ASAMA = process.env.ASAMA; const al = f => import(pathToFileURL(path.join(A, f)).href);
const { boot, must } = await al("test/banka-210-ortak.mjs");
const side = await boot({ now: () => new Date(ASAMA === "yaz" ? "2026-11-05T09:00:00Z" : "2026-11-06T09:00:00Z"), dataDir: path.join(D, "data"), backupDir: path.join(D, "yedek") }); const api = side.api; const W = "/api/workspace";
const N = path.join(D, "not.json"); const kr = v => Math.round(Number(v) * 100) / 100;
const oku = async (ad, c) => {
  const k = await must("kart", api.get(`${W}/accounts/${c}`)); const r = (await must("ş", api.get(`${W}/accounts/${c}/doubtful`))).records;
  console.log(" ", ad.padEnd(46), `bakiye ${kr(k.totals.balance)} · şüpheli ${r.map(x => `${x.status} kalan ${x.remainingMinor / 100}`).join(" | ")}`);
};
const mut = async ad => { const m = await must("mutabakat", api.get(`${W}/ledger/integrity`)); console.log("  Mutabakat", ad, m.ok, JSON.stringify((m.failures || []).slice(0, 3)).slice(0, 700)); };
if (ASAMA === "yaz") {
  const V = {};
  for (const [ad, asan, silgi] of [["V1 aşan + Değersiz tam", 1618.52, true], ["V2 aşan, Değersiz yok", 1618.52, false], ["V3 aşmayan + Değersiz tam", 1500, true]]) {
    const c = (await must("cari", api.post(`${W}/accounts`, { name: ad, type: "customer", registeredOn: "2026-09-01" }))).id;
    const f = await must("fatura", api.post(`${W}/invoices`, { kind: "sale", accountId: c, issueDate: "2026-09-14", lines: [{ name: "a", qty: 1, unitPrice: 1500, vatRate: 0 }], payment: { rest: "open" } }));
    await must("borç", api.post(`${W}/accounts/${c}/entries`, { kind: "debt", amount: "3400", date: "2026-09-12", note: "Borç" }));
    const s = (await must("şüpheli", api.post(`${W}/accounts/${c}/doubtful`, { amount: "500", date: "2026-10-01", reason: "lawsuit" }))).record.id;
    const t = await must("tahsilat", api.post(`${W}/accounts/${c}/entries`, { kind: "in", amount: String(asan), method: "cash", date: "2026-10-05", invoiceId: f.id }));
    if (silgi) await must("Değersiz", api.post(`${W}/accounts/${c}/doubtful/${s}/write-off`, { amount: "500", date: "2026-10-15" }));
    V[ad] = { c, f: f.id, s, t: t.entryId || t.entry?.id };
    await oku(ad, c);
  }
  await mut("yazan sürüm");
  if (process.env.KILIT) console.log("  kilit", (await api.put(`/api/workspace/period-lock`, { date: "2026-10-31" })).status);
  writeFileSync(N, JSON.stringify(V)); 
} else {
  const V = JSON.parse(readFileSync(N, "utf8"));
  for (const [ad, x] of Object.entries(V)) await oku(ad, x.c);
  await mut("okuyan sürüm");
  for (const [ad, x] of Object.entries(V)) {
    const dene = async (is, istek) => { const r = await istek; console.log("  ", ad.slice(0, 2), is.padEnd(26), r.status, r.status === 200 ? "" : String(r.error || r.data?.error || "").slice(0, 330)); };
    await dene("yeni borç 10", api.post(`${W}/accounts/${x.c}/entries`, { kind: "debt", amount: "10", date: "2026-11-06", note: "Yeni" }));
    await dene("bağsız tahsilat 20", api.post(`${W}/accounts/${x.c}/entries`, { kind: "in", amount: "20", method: "cash", date: "2026-11-06" }));
    await dene("yeni fatura 100", api.post(`${W}/invoices`, { kind: "sale", accountId: x.c, issueDate: "2026-11-06", lines: [{ name: "a", qty: 1, unitPrice: 100, vatRate: 0 }], payment: { rest: "open" } }));
    await dene("eski tahsilatın notu", api.put(`${W}/accounts/${x.c}/entries/${x.t}`, { kind: "in", amount: ad.startsWith("V3") ? "1500" : "1618.52", method: "cash", date: "2026-10-05", invoiceId: x.f, note: "not" }));
    await oku(ad, x.c);
  }
  await mut("yazdıktan sonra");
}
await new Promise(r => side.server.close(r)); process.exit(0);
