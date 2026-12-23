try { await import("./mutant.mjs"); } catch (e) { console.log("MUTANT HATA", e.stack); }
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
const ozet2 = r => r.items.map(i => `${i.planId ? `${i.planId}/${i.itemId}` : "x"}|${i.vade}|${i.remaining}|${i.doubtful || 0}`);
let n = 0, fark = 0, farkSira = 0, farkTutar = 0, bagli = 0, yazN = 0, eskiMs = 0, yeniMs = 0, farkMs = 0, farkSatir = 0; const orn = [];
for (const [id, g] of G1) { const h = H.get(id); if (!h) continue; n++; let t = performance.now(); const e = buildObligations(g); eskiMs += performance.now() - t; const m = birlestir(g, h); t = performance.now(); const y = buildObligations(m); const ms = performance.now() - t; yeniMs += ms;
  const b1 = h.lines.some(l => l.origin === "plan" && l.kind !== "plan" && l.itemId); if (b1) bagli++;
  const f1 = JSON.stringify(ozet(e)) !== JSON.stringify(ozet(y)), f2 = JSON.stringify(ozet2(e)) !== JSON.stringify(ozet2(y)), f3 = JSON.stringify([...ozet2(e)].sort()) !== JSON.stringify([...ozet2(y)].sort());
  if (f1) fark++; if (f2) { farkSira++; farkMs += ms; farkSatir += m.lines.length; if (orn.length < 6) orn.push({ id, bagliTaksit: b1, eski: ozet(e).slice(0, 6), yeni: ozet(y).slice(0, 6) }); } if (f3) farkTutar++; }
console.log({ cari: n, taksiteBagliTahsilati: bagli, farkGunDahil: fark, farkSiraliKalem: farkSira, farkKalemKumesi: farkTutar, eskiMs: Math.round(eskiMs), hepsiGecmisMs: Math.round(yeniMs), farklilarMs: Math.round(farkMs), farkSatir }); console.log(JSON.stringify(orn, null, 1)); console.log("yük", readFileSync("/proc/loadavg", "utf8").trim()); db.close(); for (const x of ["", "-wal", "-shm"]) rmSync(dosya + x, { force: true });
