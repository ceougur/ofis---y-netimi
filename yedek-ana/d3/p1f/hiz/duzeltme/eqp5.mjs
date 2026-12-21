import { DatabaseSync } from "node:sqlite";
const db = new DatabaseSync(process.argv[2], { readOnly: true });
const J = `(CASE WHEN json_valid(r.payment_json) THEN json_type(r.payment_json, '$.lockAwareReturn') END) = 'true'`;
const forms = {
  q3: `SELECT i.id FROM invoices r CROSS JOIN invoices i ON i.id = r.original_id WHERE r.kind = 'sale_return' AND r.status = 'issued' AND ${J} AND i.status = 'issued' AND i.plan_id = ? ORDER BY i.kind, i.rowid LIMIT 1`,
  q3instr: `SELECT i.id FROM invoices r CROSS JOIN invoices i ON i.id = r.original_id WHERE r.kind = 'sale_return' AND r.status = 'issued' AND instr(r.payment_json, 'lockAwareReturn') > 0 AND ${J} AND i.status = 'issued' AND i.plan_id = ? ORDER BY i.kind, i.rowid LIMIT 1`,
  q3planOnce: `SELECT i.id FROM invoices r CROSS JOIN invoices i ON i.id = r.original_id WHERE r.kind = 'sale_return' AND r.status = 'issued' AND i.status = 'issued' AND i.plan_id = ? AND ${J} ORDER BY i.kind, i.rowid LIMIT 1`,
};
const kept = db.prepare(`SELECT DISTINCT i.plan_id AS p FROM invoices i JOIN invoices r ON r.original_id = i.id WHERE i.status = 'issued' AND i.plan_id <> '' AND r.kind = 'sale_return' AND r.status = 'issued' AND r.payment_json LIKE '%"lockAwareReturn":true%'`).all().map(r => r.p);
const ids = [...db.prepare("SELECT id FROM plans LIMIT 150").all().map(r => r.id), ...kept.slice(0, 150)];
const res = {};
for (const [k, sql] of Object.entries(forms)) {
  const st = db.prepare(sql);
  st.get(ids[0]);
  const t = performance.now();
  res[k] = ids.map(id => st.get(id)?.id ?? null);
  console.log(k, ((performance.now() - t) / ids.length).toFixed(2), "ms/kart ::", db.prepare("EXPLAIN QUERY PLAN " + sql).all("x").map(r => r.detail).join(" | "));
}
console.log("fark", ids.filter((_, i) => res.q3[i] !== res.q3instr[i] || res.q3[i] !== res.q3planOnce[i]).length);
