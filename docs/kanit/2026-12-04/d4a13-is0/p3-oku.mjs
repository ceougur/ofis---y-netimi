// dk-a611 sonda 3 (okuma): p3-uret.mjs'in v2.4.9 dosyası ROOT kodunda açılır (göçler koşar); cari defteri (Cari Mizanı = 'mizan', cari kartı) ↔ Ana Defter
// (Hesap Planı Mizanı 120 / 127) 30.11.2026 ve 31.12.2026'da; Mutabakat; kart eski kural sabiti (pinnedOld).
// Kullanım: ROOT=<kod> SRC=<sqlite> node p3-oku.mjs
import { copyFileSync, mkdirSync, mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
const ROOT = process.env.ROOT;
const { boot, must } = await import(`${ROOT}/test/banka-210-ortak.mjs`);
const root = mkdtempSync(path.join(tmpdir(), "dk-a611-p3o-"));
const dataDir = path.join(root, "data");
mkdirSync(dataDir, { recursive: true });
copyFileSync(process.env.SRC, path.join(dataDir, "destekofis.sqlite"));
const side = await boot({ dataDir, backupDir: path.join(root, "backups"), now: { time: "2026-12-05T10:00:00+03:00", fixed: true }, env: { HUKUK_LICENSE_URL: "http://127.0.0.1:9" } });
const api = side.api;
const out = {};
const pick = (report, re) => (report.rows || []).filter(row => row.some(cell => re.test(String(cell))));
for (const to of ["2026-06-30", "2026-11-30", "2026-12-31"]) {
  const q = `from=2026-01-01&to=${to}`;
  const cari = await must("Cari Mizanı", api.get(`/api/workspace/report-center/mizan?${q}`));
  const hesap = await must("Hesap Planı Mizanı", api.get(`/api/workspace/report-center/hesap-mizani?${q}`));
  out[to] = { cariMizani: pick(cari, /Haziran Öğrencisi/), cariToplam: cari.footers || cari.summary, hesap120_127: pick(hesap, /^(120|127)\b/) };
}
const accounts = (await must("cariler", api.get("/api/workspace/accounts?status=all"))).accounts;
const a = accounts.find(x => x.name === "Haziran Öğrencisi");
if (a) {
  const d = await must("cari kartı", api.get(`/api/workspace/accounts/${a.id}`));
  out.kart = { bakiye: a.balance, satirlar: (d.ledger || []).map(l => [l.date, l.kind, l.debit, l.credit, l.label]) };
  const ek = await must("Cari Ekstre", api.get(`/api/workspace/report-center/cari-ekstre?from=2026-01-01&to=2026-11-30&account=${a.id}`));
  out.ekstre30Kasim = { rows: ek.rows, summary: ek.summary };
}
const integ = await must("Mutabakat", api.get("/api/workspace/ledger/integrity"));
out.mutabakat = { ok: integ.ok, kirmizi: integ.checks.filter(c => !c.ok).map(c => ({ code: c.code, sample: (c.sample || []).slice(0, 2), difference: c.difference })) };
try {
  const { oldRulePinnedPlans } = await import(`${ROOT}/server/lib/ledger-opening.mjs`);
  out.pinnedOld = [...oldRulePinnedPlans(side.app.store)].length;
} catch (e) { out.pinnedOld = `okunamadı: ${e.message}`; }
out.snapshotRuns = side.app.store.all("SELECT no, kind, state, from_date, through, rule_version FROM ledger_snapshot_runs ORDER BY no");
console.log(JSON.stringify(out, null, 1));
await side.server.close();
process.exit(0);
