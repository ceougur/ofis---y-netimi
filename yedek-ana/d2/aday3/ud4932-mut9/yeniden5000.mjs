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
    const detail = await admin.get(`/api/workspace/plans/${planId}`);
    const d = detail.data?.data ?? detail.data;
    const brief = o => JSON.stringify(o, (k, v) => (typeof v === "string" && v.length > 300 ? v.slice(0, 300) + "…" : v)).slice(0, 6000);
    console.log("PROGRAM KART AYRINTISI (API):", detail.status, brief(d));
    for (const file of dbs) {
      const db = new DatabaseSync(file, { readOnly: true });
      const has = name => db.prepare("SELECT 1 FROM sqlite_master WHERE type='table' AND name=?").get(name);
      const cols = t => db.prepare(`PRAGMA table_info("${t}")`).all().map(c => c.name);
      if (!has("plans") || !has("invoices")) { db.close(); continue; }
      const plan = db.prepare("SELECT * FROM plans WHERE id = ?").get(planId);
      if (!plan) { db.close(); continue; }
      console.log("KART (plans):", brief(plan));
      console.log("KART HAREKETLERİ (plan_entries):", brief(db.prepare("SELECT * FROM plan_entries WHERE plan_id = ? ORDER BY rowid").all(planId)));
      if (has("plan_items")) console.log("TAKSİTLER (plan_items):", brief(db.prepare("SELECT * FROM plan_items WHERE plan_id = ? ORDER BY due_date, seq").all(planId)));
      const invCols = cols("invoices");
      const link = invCols.includes("plan_id") ? db.prepare("SELECT * FROM invoices WHERE plan_id = ?").all(planId) : [];
      console.log("invoices sütunları:", invCols.join(","));
      for (const inv of link) {
        console.log("FATURA:", brief(inv));
        for (const r of db.prepare("SELECT * FROM invoices WHERE original_id = ? ORDER BY rowid").all(inv.id)) console.log("  İADE:", brief(r));
      }
      if (!link.length) console.log("plan_id ile bağlı fatura yok; kartın sütunları:", Object.keys(plan).join(","));
      if (has("settings")) console.log("AYAR (kilit):", brief(db.prepare("SELECT * FROM settings WHERE key LIKE '%lock%'").all()));
      if (has("audit_events")) console.log("KİLİT İZİ:", brief(db.prepare("SELECT rowid AS rid, type, payload_json, created_at FROM audit_events WHERE entity_id = 'period' ORDER BY rowid").all()));
      db.close();
    }
  }
} finally {
  await server.close?.();
}
