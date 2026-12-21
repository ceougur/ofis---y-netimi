import { DatabaseSync } from "node:sqlite";
const db = new DatabaseSync(process.argv[2], { readOnly: true });
const J = `(CASE WHEN json_valid(r.payment_json) THEN json_type(r.payment_json, '$.lockAwareReturn') END) = 'true'`;
const Q = {
  q1eski: `SELECT i.id FROM invoices i WHERE i.plan_id = ? AND i.status = 'issued' AND EXISTS (SELECT 1 FROM invoices r WHERE r.original_id = i.id AND r.kind = 'sale_return' AND r.status = 'issued' AND ${J}) LIMIT 1`,
  q2fatura: `SELECT i.id FROM invoices i WHERE i.plan_id = ? AND i.status = 'issued' AND EXISTS (SELECT 1 FROM invoices r WHERE r.original_id = i.id AND +r.kind = 'sale_return' AND +r.status = 'issued' AND ${J}) ORDER BY i.kind, i.rowid LIMIT 1`,
  q3iade: `SELECT i.id FROM invoices r CROSS JOIN invoices i ON i.id = r.original_id WHERE r.kind = 'sale_return' AND r.status = 'issued' AND ${J} AND i.status = 'issued' AND i.plan_id = ? ORDER BY i.kind, i.rowid LIMIT 1`,
};
for (const [k, sql] of Object.entries(Q)) console.log(k, "::", db.prepare("EXPLAIN QUERY PLAN " + sql).all("x").map(r => r.detail).join(" | "));
const ids = db.prepare("SELECT id FROM plans").all().map(r => r.id);
const kept = new Set(db.prepare(`SELECT DISTINCT i.plan_id AS p FROM invoices i JOIN invoices r ON r.original_id = i.id WHERE i.status = 'issued' AND i.plan_id <> '' AND r.kind = 'sale_return' AND r.status = 'issued' AND r.payment_json LIKE '%"lockAwareReturn":true%'`).all().map(r => r.p));
const sample = [...ids.slice(0, 150), ...[...kept].slice(0, 50)];
const res = {};
for (const [k, sql] of Object.entries(Q)) {
  const st = db.prepare(sql);
  const t = performance.now();
  res[k] = new Map(ids.map(id => [id, st.get(id)?.id ?? null]));
  console.log(k, "bütün kartlar", ids.length, "ortalama", ((performance.now() - t) / ids.length).toFixed(3), "ms");
}
let fark = 0;
for (const id of ids) if (res.q1eski.get(id) !== res.q2fatura.get(id) || res.q1eski.get(id) !== res.q3iade.get(id)) fark++;
console.log("tutulan kart", kept.size, "dolu sonuç", [...res.q1eski.values()].filter(Boolean).length, "fark", fark);
