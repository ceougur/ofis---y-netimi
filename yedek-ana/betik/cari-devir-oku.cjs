// Ana oturum (04.12): devirli kopyada bir carinin hareket tarihleri / türleri / devir işareti (salt okunur).
const { DatabaseSync } = require("node:sqlite");
const db = new DatabaseSync(process.argv[2], { readOnly: true });
const id = process.argv[3];
const q = (s, ...a) => db.prepare(s).all(...a);
console.log(q("SELECT COUNT(*) n, MIN(date) mn, MAX(date) mx, SUM(devir_run <> '') dv FROM account_entries WHERE account_id = ?", id));
console.log(q("SELECT date, kind, amount, source, substr(note, 1, 70) note, devir_run <> '' dv FROM account_entries WHERE account_id = ? ORDER BY date, rowid LIMIT 6", id));
console.log(q("SELECT date, COUNT(*) n FROM account_entries WHERE devir_run <> '' GROUP BY date ORDER BY n DESC LIMIT 5"));
console.log(q("SELECT kind, COUNT(*) n, ROUND(SUM(amount), 2) s FROM account_entries WHERE account_id = ? GROUP BY kind", id));
console.log(q("SELECT COUNT(*) n FROM account_entries WHERE devir_run = ''"));
