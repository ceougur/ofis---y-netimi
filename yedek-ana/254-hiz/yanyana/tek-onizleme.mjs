// Devir ön izlemesinin hesabı (lib/devir/plan-worker.mjs runPreview) TEK süreçte, verilen ağacın koduyla, salt okunur veride. Kullanım: node tek-onizleme.mjs <kök> <db> <today>
import path from "node:path";
import { pathToFileURL } from "node:url";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
const [kok, dbPath, today = "2027-01-10"] = process.argv.slice(2);
const imp = yol => import(pathToFileURL(path.join(kok, yol)).href);
const calin = () => Number(readFileSync("/proc/stat", "utf8").split("\n")[0].split(/\s+/)[8]); // steal (1/100 sn, dört çekirdek toplamı)
// Kalibrasyon: sürümden bağımsız sabit iş — makinenin o anki hızı.
const kal = () => { const s = performance.now(); let h = Buffer.alloc(1 << 16, 7); for (let i = 0; i < 2500; i += 1) h = Buffer.concat([createHash("sha256").update(h).digest(), h.subarray(32)]); let t = 0; for (let i = 0; i < 6e7; i += 1) t = (t * 31 + i) % 1000003; return Math.round(performance.now() - s) + (t < 0 ? 1 : 0); };
const kal1 = kal();
const { openDatabase, createStore } = await imp("server/lib/db.mjs");
const { runPreview, readOnlyServices } = await imp("server/lib/devir/plan-worker.mjs");
const db = openDatabase(dbPath, { readOnly: true });
const store = createStore(db);
const { ledger } = readOnlyServices({ store, time: `${today}T12:00:00+03:00` });
db.exec("BEGIN");
const c0 = calin(), u0 = process.cpuUsage(), t0 = performance.now();
const data = runPreview({ store, ledger, job: { K: "2026-12-31", today, option: "borc-alacak", company: { id: "sirket-001", code: "001", name: "Ölçüm", label: "001 · Ölçüm" }, isRoot: true, arsivler: [] } });
const ms = performance.now() - t0, u = process.cpuUsage(u0), c1 = calin();
db.exec("COMMIT"); db.close();
const kal2 = kal();
const ozet = createHash("sha256").update(JSON.stringify(data.plan)).digest("hex").slice(0, 12);
console.log(JSON.stringify({ kok: path.basename(kok), ms: Math.round(ms), islemci: Math.round((u.user + u.system) / 1000), calinan: (c1 - c0) * 10, kal1, kal2, planOzeti: ozet, asama: data.zamanlama }));
