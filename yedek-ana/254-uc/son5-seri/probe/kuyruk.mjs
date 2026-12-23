// kuyruk.mjs <program kökü> <veri klasörü> <cari no> <gün> — bir carinin borç kuyruğu (kalem, vade, doğum, kalan, şüpheli); veri tabanı yalnız okunur
import { DatabaseSync } from "node:sqlite";
const [kok, dizin, no, gun] = process.argv.slice(2);
const db = new DatabaseSync(`${dizin}/data/sirketler/002/destekofis.sqlite`, { readOnly: true });
const duz = p => p.map(v => v === undefined ? null : v);
const store = { all: (s, ...p) => db.prepare(s).all(...duz(p)), get: (s, ...p) => db.prepare(s).get(...duz(p)), inTransaction: false };
const { createObligationInput } = await import(`${kok}/server/lib/obligation-input.mjs`);
const Q = await import(`${kok}/server/lib/obligation-queue.mjs`);
const ac = store.get("SELECT id, name FROM accounts WHERE name LIKE ? AND deleted_at IS NULL", `%G-${String(no).padStart(3, "0")}%`);
const I = createObligationInput({ store });
const girdi = I.accountInput(ac.id, gun);
console.log("==", ac.name, gun, kok.split("/").pop());
for (const r of store.all("SELECT id, date, kind, amount_minor AS a, note, source_id AS s FROM account_entries WHERE account_id = ? AND deleted_at IS NULL ORDER BY date, rowid", ac.id)) console.log("  satır", r.date, r.kind, (r.a / 100), "|", r.note, "|", r.id.startsWith("devir-") ? r.id : "", r.s ? `kart ${String(r.s).slice(0, 8)}` : "");
for (const d of girdi.doubtful || []) console.log("  şüpheli", JSON.stringify(d).slice(0, 260));
const s = Q.buildObligations(girdi);
const L = s.obligations || s.items || [];
console.log("  anahtarlar", Object.keys(s).join(","));
for (const o of L) console.log("  kalem", o.kind, o.vade, "tarih", o.date, "doğum", o.born || "", "gün", o.day || "", "kalan", o.left ?? o.open ?? o.remaining, "şüpheli", JSON.stringify(o.doubtful ?? ""), "|", (o.label || o.title || o.key || "").toString().slice(0, 60), o.planId ? `kart ${String(o.planId).slice(0, 8)}` : "");
