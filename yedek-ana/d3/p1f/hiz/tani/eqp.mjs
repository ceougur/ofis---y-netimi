import { DatabaseSync } from "node:sqlite";
const db = new DatabaseSync(process.argv[2], { readOnly: true });
console.log(db.prepare("SELECT name, sql FROM sqlite_master WHERE type='index' AND tbl_name='invoices'").all().map(r => `${r.name}: ${r.sql}`).join("\n"));
console.log("analyze tabloları:", db.prepare("SELECT name FROM sqlite_master WHERE name LIKE 'sqlite_stat%'").all().map(r => r.name).join(","));
const plan = (sql, ...a) => console.log("\n" + sql.slice(0, 160) + "\n  " + db.prepare("EXPLAIN QUERY PLAN " + sql).all(...a).map(r => r.detail).join("\n  "));
const pid = db.prepare(`SELECT DISTINCT i.plan_id AS p FROM invoices i JOIN invoices r ON r.original_id = i.id WHERE i.status = 'issued' AND i.plan_id <> '' AND r.kind = 'sale_return' AND r.status = 'issued' AND r.payment_json LIKE '%"lockAwareReturn":true%' LIMIT 1`).get()?.p;
console.log("örnek kart", pid, "invoices", db.prepare("SELECT COUNT(*) n FROM invoices").get().n, "iade", db.prepare("SELECT COUNT(*) n FROM invoices WHERE kind='sale_return'").get().n, "issued", db.prepare("SELECT COUNT(*) n FROM invoices WHERE status='issued'").get().n);
plan(`SELECT i.id FROM invoices i WHERE i.plan_id = ? AND i.status = 'issued' AND EXISTS (SELECT 1 FROM invoices r WHERE r.original_id = i.id AND r.kind = 'sale_return' AND r.status = 'issued' AND (CASE WHEN json_valid(r.payment_json) THEN json_type(r.payment_json, '$.lockAwareReturn') END) = 'true') LIMIT 1`, pid);
plan("SELECT id, issue_date AS date, payment_json AS j FROM invoices WHERE kind = 'sale_return' AND status = 'issued' AND original_id = ?", "x");
