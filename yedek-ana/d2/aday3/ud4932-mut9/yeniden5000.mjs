// UD #4932 Mutabakat tohum 9 — işlem 2789'a kadar yeniden üretim (ana oturum; ders 6). Aday 3 kodu: /root/destek-ortam/ana-yk/aday3k (fef57a73a; program 8ec5426e1 ile aynı).
// Kullanım: TZ=UTC HUKUK_LICENSE_URL=http://127.0.0.1:9 node --disable-warning=ExperimentalWarning yeniden.mjs <islem>
import { readdirSync, statSync } from "node:fs";
import path from "node:path";
import { DatabaseSync } from "node:sqlite";

const KOK = "/root/destek-ortam/ana-yk/aday3k";
const { loginAdmin, startTestServer } = await import(`${KOK}/test/helpers.mjs`);
const { sigmaReader } = await import(`${KOK}/test/mutabakat/sigma.mjs`);
const { motorNow, runReconciliation } = await import("/tmp/claude-0/s/464153500745/scratchpad/mut9/kopya/motor.mjs");

const operations = Number(process.argv[2] || 5000);
const server = await startTestServer({ bankPickLegacy: true, now: motorNow() });
const findDbs = dir => readdirSync(dir).flatMap(name => {
  const full = path.join(dir, name);
  return statSync(full).isDirectory() ? findDbs(full) : /\.(db|sqlite)$/i.test(name) ? [full] : [];
});
try {
  const admin = await loginAdmin(server);
  const started = performance.now();
  const report = await runReconciliation({ client: admin, seed: 9, operations, verifyEvery: 1, burst: 60, pos: true, sigmaOf: sigmaReader(server), log: () => {} });
  console.log(`işlem ${report.operations}, doğrulama ${report.checks}, süre ${((performance.now() - started) / 1000).toFixed(0)} sn, uyuşmazlık ${report.mismatches.length}`);
  for (const m of report.mismatches) console.log(`  ${m.at} :: ${m.problems.join(" | ").slice(0, 400)}`);
  const text = report.mismatches.map(m => m.problems.join(" ")).join(" ");
  const planId = (text.match(/plan-[0-9a-f-]{36}/) || [])[0];
  if (!planId) { console.log("planId bulunamadı"); process.exitCode = 2; }
  else {
    const dbs = findDbs(server.dataDir || "");
    console.log("veri dosyaları:", dbs.map(f => path.relative(server.dataDir, f)).join(", "));
    for (const file of dbs) {
      const db = new DatabaseSync(file, { readOnly: true });
      const has = name => db.prepare("SELECT 1 FROM sqlite_master WHERE type='table' AND name=?").get(name);
      if (!has("plans") || !has("invoices")) { db.close(); continue; }
      const plan = db.prepare("SELECT * FROM plans WHERE id = ?").get(planId);
      if (!plan) { db.close(); continue; }
      const pick = (o, keys) => Object.fromEntries(keys.filter(k => k in o).map(k => [k, o[k]]));
      console.log("KART:", JSON.stringify(pick(plan, ["id", "status", "total", "account_id", "registered_on", "start_date", "covers", "created_at", "deleted_at"])));
      const entries = db.prepare("SELECT id, kind, amount, method, date, deleted_at FROM plan_entries WHERE plan_id = ? ORDER BY rowid").all(planId);
      console.log("KART HAREKETLERİ:", JSON.stringify(entries));
      const items = has("plan_items") ? db.prepare("SELECT * FROM plan_items WHERE plan_id = ? ORDER BY rowid").all(planId) : [];
      console.log("TAKSİTLER:", JSON.stringify(items.map(i => pick(i, ["due_date", "amount", "paid", "status"]))));
      const inv = db.prepare("SELECT rowid AS rid, id, kind, status, issue_date, total, payment_json FROM invoices WHERE plan_id = ?").get(planId);
      if (inv) {
        console.log("FATURA:", JSON.stringify({ ...inv, payment_json: String(inv.payment_json || "").slice(0, 300) }));
        const rets = db.prepare("SELECT rowid AS rid, id, kind, status, issue_date, total, payment_json, created_at FROM invoices WHERE original_id = ? ORDER BY rowid").all(inv.id);
        for (const r of rets) console.log("  İADE:", JSON.stringify({ ...r, payment_json: String(r.payment_json || "").slice(0, 400) }));
      }
      const lockTables = db.prepare("SELECT name FROM sqlite_master WHERE type='table' AND (name LIKE '%lock%' OR name LIKE '%setting%' OR name LIKE '%kilit%')").all().map(r => r.name);
      for (const t of lockTables) {
        const rows = db.prepare(`SELECT * FROM "${t}"`).all().filter(r => /lock|kilit/i.test(JSON.stringify(r)));
        console.log(`TABLO ${t}:`, JSON.stringify(rows).slice(0, 1200));
      }
      db.close();
    }
  }
} finally {
  await server.close?.();
}
