import { DatabaseSync } from "node:sqlite";
const db = new DatabaseSync(process.argv[2], { readOnly: true });
const H = `FROM invoices i WHERE i.status = 'issued' AND EXISTS (SELECT 1 FROM invoices r WHERE r.original_id = i.id AND +r.kind = 'sale_return' AND +r.status = 'issued' AND (CASE WHEN json_valid(r.payment_json) THEN json_type(r.payment_json, '$.lockAwareReturn') END) = 'true')`;
const plan = (sql, ...a) => console.log("\n" + sql.slice(0, 120) + "…\n  " + db.prepare("EXPLAIN QUERY PLAN " + sql).all(...a).map(r => r.detail).join("\n  "));
plan(`SELECT i.id ${H} AND i.plan_id = ? ORDER BY i.kind, i.rowid LIMIT 1`, "x");
plan(`SELECT i.plan_id AS planId, i.id ${H} AND i.plan_id IN (SELECT value FROM json_each(?)) ORDER BY i.kind, i.rowid`, "[]");
plan("SELECT id, issue_date AS date, payment_json AS j FROM invoices WHERE +kind = 'sale_return' AND +status = 'issued' AND original_id = ?", "x");
let t = performance.now(); const ids = db.prepare("SELECT id FROM plans LIMIT 200").all().map(r => r.id); const st = db.prepare(`SELECT i.id ${H} AND i.plan_id = ? ORDER BY i.kind, i.rowid LIMIT 1`); for (const id of ids) st.get(id); console.log("\ntek kart okuması ortalama", ((performance.now() - t) / ids.length).toFixed(2), "ms");
