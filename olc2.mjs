// İş emri hazırlığı ölçümü (program kodu değil): 100 binlik dosyada (1) geçmişin kısa biçim boyu, (2) bugünkü devirli kuyruğun açık kalemleri geçmişle koşan kuyruktan kaç caride farklı.
import path from "node:path"; import { pathToFileURL } from "node:url"; import { readFileSync, copyFileSync, rmSync, statSync } from "node:fs"; import { deflateSync } from "node:zlib";
import { gecmisOf, birlestir } from "/root/destek-ortam/255-hazirlik/para/gecmis.mjs";
const kok = process.env.KOK, al = p => import(pathToFileURL(path.join(kok, p)).href);
const { openDatabase, createStore } = await al("server/lib/db.mjs"), { runMigrations } = await al("server/lib/migrations.mjs"), { servicesFor } = await al("server/lib/devir/devir-worker.mjs"), { pruneNewYear, writeOpenings, newRunId, floorRowsOf } = await al("server/lib/devir/apply.mjs"), { runPreview } = await al(process.env.ONIZ || "server/lib/devir/plan-worker.mjs"), { createObligationInput } = await al("server/lib/obligation-input.mjs"), { buildObligations } = await al("server/lib/obligation-queue.mjs");
const src = process.env.VERI, dosya = path.join(process.env.TMPDIR, "olc.sqlite"); copyFileSync(src, dosya);
const K = "2026-12-31", time = "2027-01-05T10:00:00+03:00", db = openDatabase(dosya), store = createStore(db);
runMigrations(store, { backupDir: null, log: null, company: { id: "sirket-001", code: "001", name: "X" }, now: () => new Date(time) });
const s = servicesFor(store, time, { bank: true });
const gun = new Map(store.all("SELECT id, issue_date AS d FROM invoices").map(r => [r.id, r.d]));
const G0 = createObligationInput({ store }).batchInputs("2027-01-05"); const H = new Map([...G0].map(([id, g]) => [id, gecmisOf(g, K, gun)]));
// Boy: (a) nesne JSON, (b) dizi + boş alan atılmış, (c) b'nin sıkıştırılmışı
const satir = l => [l.id, l.origin, l.kind, l.date, l.at, Math.round((l.debit || 0) * 100), Math.round((l.credit || 0) * 100), l.sourceId || 0, l.planId || 0, l.itemId || 0, l.opening ? 1 : 0, l.invoiceId || 0, l.refundOf || 0, l.stockReason || 0, l.method || 0, l.cheque || 0, l.covers ? [l.coverTotal, l.coverGross, l.coverSource, l.coverSale] : 0];
const kisa = h => JSON.stringify([h.lines.map(satir), h.invoices.map(i => [i.id, i.kind, i.status, Math.round(i.payable * 100), i.originalId || 0, i.dueDate || 0, i.planId || 0, i.issuedAt]), [...h.links], [...h.chequeEvents], [...h.reversals], h.offsets.map(o => [o.id, o.invoiceId, o.counterType, o.counterId, o.amount, o.date, o.createdAt]), [...h.dueDates], [...h.promises]]);
let a = 0, b = 0, c = 0, satirN = 0; for (const h of H.values()) { const d = kisa(h); a += JSON.stringify({ ...h, links: [...h.links], chequeEvents: [...h.chequeEvents], reversals: [...h.reversals], dueDates: [...h.dueDates], promises: [...h.promises], posRefunds: [...h.posRefunds] }).length; b += d.length; c += deflateSync(d, { level: 6 }).length; satirN += h.lines.length; }
console.log("dosya MB", (statSync(dosya).size / 1e6).toFixed(1), "| cari", H.size, "satır", satirN, "| nesne MB", (a / 1e6).toFixed(1), "| kısa MB", (b / 1e6).toFixed(1), "| sıkışık MB", (c / 1e6).toFixed(1));
const pr = runPreview({ store, ledger: s.ledger, job: { K, today: "2027-01-05", option: "borc-alacak", company: { id: "sirket-001", label: "x" } } });
s.floorRows = floorRowsOf(store, K); const runId = newRunId("2026");
store.tx(() => store.raw("x", () => { pruneNewYear(store, K, pr.plan, { runId, at: time }); writeOpenings(store, s, { K, plan: pr.plan, runId, user: { id: "system" }, at: time, liveLock: "" }); }));
const G1 = createObligationInput({ store }).batchInputs("2027-01-05");
const asil = k => String(k).replace(/devir-\d{4}-kalem-(inv|line):/g, "").replace(/^(line|inv):(line|inv):/, "$2:").replace(/^(line|inv|entry|bounce|stock):/, "");
const ozet = r => r.items.map(i => `${i.planId ? `${i.planId}/${i.itemId}` : asil(i.key)}|${i.vade}|${i.day || i.date}|${i.remaining}|${i.doubtful || 0}`);
const avans = i => i.side === "payable" && !i.due; const ozet2 = r => [...r.items.filter(i => !avans(i)).map(i => `${i.planId ? `${i.planId}/${i.itemId}` : "x"}|${i.vade}|${i.remaining}|${i.doubtful || 0}`), "avans " + Math.round(r.items.filter(avans).reduce((t, i) => t + i.remaining, 0) * 100)];
globalThis.__KAP = null; const KAP = new Map(); for (const [id, h] of G0) { const r = buildObligations(h); for (const [planId, map] of r.installments) KAP.set(planId, new Map([...map].filter(([k, x]) => k !== "back" && x.paid > 0).map(([k, x]) => [k, Math.round(x.paid * 100)]))); }
// Kart ödemesi geçmişte (K'deki kuyruk): yalnız tarihi <=K olan dosyada geçerli
for (const mod of ["bugün", "taksit kapanışları yazılı"]) { globalThis.__KAP = mod === "bugün" ? null : KAP; let n = 0, f2 = 0, eF = 0, yF = 0, eH = 0, satir = 0; const orn = [];
for (const [id, g] of G1) { const h = H.get(id); if (!h) continue; n++; let t = performance.now(); const e = buildObligations(g); const a = performance.now() - t; eH += a; const sakla = globalThis.__KAP; globalThis.__KAP = null; const m = birlestir(g, h); t = performance.now(); const y = buildObligations(m); const b = performance.now() - t; globalThis.__KAP = sakla; if (JSON.stringify(ozet2(e)) !== JSON.stringify(ozet2(y))) { f2++; eF += a; yF += b; satir += m.lines.length; if (orn.length < 60) orn.push([id, ozet2(e), ozet2(y)]); } }
console.log(mod, JSON.stringify({ cari: n, farkli: f2, farklilarinBugunkuMs: Math.round(eF), farklilarinGecmisMs: Math.round(yF), butunCarilerMs: Math.round(eH), satir }));
for (const [id, e, y] of orn.slice(0, 3)) console.log(id, "ESKİ-YENİ", e.filter(x => !y.includes(x)).slice(0, 5), "YENİ-ESKİ", y.filter(x => !e.includes(x)).slice(0, 5), e.length, y.length); }
await import("node:fs").then(f => f.rmSync(dosya, { force: true }));
