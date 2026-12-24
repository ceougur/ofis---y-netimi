// verilen dosyayı TREE koduyla açar, bütün okuma uçlarını döker (YER, CIKTI)
import { writeFileSync, mkdirSync } from "node:fs"; import { createHash } from "node:crypto";
import { sar, not, A, I, ortak } from "./ort.mjs";
const S = await import(`${process.env.TREE}/test/guvenilirlik/surumler.mjs`);
const NOW = { time: "2026-11-06T10:00:00", fixed: true }; const v = await S.bootVersion("guncel", { dataDir: process.env.VERI + "/data", backupDir: process.env.VERI + "/backups", now: NOW }); const api = await v.login();
await new Promise(q => setTimeout(q, 3000)); const D = {}; const al = async u => { const r = await api.get(u); D[u] = [r.status, r.data]; return r.data; };
const mz = await al("/api/workspace/ledger/integrity"); not("mutabakat", mz.ok, JSON.stringify(mz.checks.filter(c => c.ok === false || c.warning || c.warnings?.length).map(c => [c.title || c.id || c.key, c.detail || c.warning])).slice(0, 700));
const liste = await al("/api/workspace/report-center"); const ids = []; const gez = x => { if (Array.isArray(x)) x.forEach(gez); else if (x && typeof x === "object") { if (typeof x.id === "string" && (x.title || x.name)) ids.push(x.id); Object.values(x).forEach(gez); } }; gez(liste);
const cs = v.app.store.all("SELECT id FROM accounts").map(x => x.id);
for (const id of new Set(ids)) for (const q of ["", "?from=2026-01-01&to=2026-12-31", "?from=2026-03-01&to=2026-06-30", `?account=${cs[1]}&from=2026-01-01&to=2026-12-31`]) await al(`/api/workspace/report-center/${id}${q}`);
for (const q of ["preset=open", "preset=open&direction=in", "preset=open&direction=out", "preset=overdue"]) await al(`/api/workspace/overview/vade-takip?${q}`);
for (const u of ["overview", "overview/mizan", "overview/nakit-akisi", "dues", "ledger", "ledger?from=2026-01-01&to=2026-12-31", "cash", "accounts?limit=500", "accounts/group-summary", "tax", "tax?month=2026-08", "insight", "bank/summary", "bank/balances", "bank/movements", "bank/sub-trial", "financial-statements/income-statement?from=2026-01-01&to=2026-12-31", "financial-statements/balance-sheet?date=2026-10-31", "invoices?limit=500", "cheques", "doubtful", "maliyet", "tax/statement", "ledger/lock"]) await al("/api/workspace/" + u);
for (const c of cs) { await al(`${A}/${c}`); await al(`/api/workspace/overview/ekstre?account=${c}`); }
const ali = await api.post("/api/workspace/whatsapp/targets", { kind: "statement", ids: cs, preset: "thisMonth" }); D.wa = [ali.status, ali.data];
for (const u of [`${A}/${cs[1]}/ekstre.pdf`, `${A}/export.xlsx`, `${A}/liste.pdf`, "/api/workspace/overview/vade-takip.xlsx?preset=open"]) { const r = await api.client.raw("GET", u); const b = r.buffer; D["bin " + u] = [r.status, u.includes("pdf") ? ortak.pdfText(b) : ortak.xlsxSheets ? ortak.xlsxSheets(b) : b.length]; }
D.defter = v.app.ledger?.build ? v.app.ledger.build().map(e => [e.date, e.label || e.kind, e.lines]) : null;
writeFileSync(process.env.CIKTI, JSON.stringify(D)); not("SONUÇ:", Object.keys(D).length, "yanıt;", Object.values(D).filter(x => x && x[0] === 200).length, "adet 200;", [...new Set(ids)].length, "rapor"); await v.close(); process.exit(0);
