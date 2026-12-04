// Ana oturum (04.12): devirli kopyada devir cari satırlarının tür × yön toplamı ve cari başına net (salt okunur) — KG-17 A karşılaştırması.
const { DatabaseSync } = require("node:sqlite");
const db = new DatabaseSync(process.argv[2], { readOnly: true });
const q = (s, ...a) => db.prepare(s).all(...a);
console.log(q("SELECT a.type, e.kind, COUNT(*) n, ROUND(SUM(e.amount), 2) s FROM account_entries e JOIN accounts a ON a.id = e.account_id WHERE e.devir_run <> '' GROUP BY a.type, e.kind"));
console.log(q("SELECT type, ROUND(SUM(CASE WHEN net > 0 THEN net ELSE 0 END), 2) borclu, ROUND(SUM(CASE WHEN net < 0 THEN -net ELSE 0 END), 2) alacakli, COUNT(*) n FROM (SELECT a.type, SUM(CASE WHEN e.kind IN ('debt','out') THEN e.amount ELSE -e.amount END) net FROM account_entries e JOIN accounts a ON a.id = e.account_id WHERE e.devir_run <> '' GROUP BY e.account_id) GROUP BY type"));
