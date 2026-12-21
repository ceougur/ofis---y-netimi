import { DatabaseSync } from "node:sqlite";
const db = new DatabaseSync(process.argv[2], { readOnly: true });
console.log("kilit ayarı", JSON.stringify(db.prepare("SELECT key, value FROM settings WHERE key LIKE '%lock%'").all()));
console.log("iade tarihleri", JSON.stringify(db.prepare(`SELECT MIN(r.issue_date) a, MAX(r.issue_date) b, COUNT(*) n, MIN(i.issue_date) ia, MAX(i.issue_date) ib FROM invoices r JOIN invoices i ON i.id = r.original_id WHERE r.kind='sale_return' AND r.status='issued' AND r.payment_json LIKE '%"lockAwareReturn":true%'`).get()));
console.log("tablolar", db.prepare("SELECT name FROM sqlite_master WHERE type='table' AND (name LIKE '%lock%' OR name LIKE '%period%')").all().map(r => r.name).join(","));
