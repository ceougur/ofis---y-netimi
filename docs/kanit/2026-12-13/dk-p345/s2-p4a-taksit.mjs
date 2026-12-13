// DAR KONTROL P4a+P3b+P5 — s2: taksit kartı + şüpheli (NE ARA b). Kart kaydı 01.09.2026, taksitler 20.09 / 20.10 / 20.11 (1.000'er), şüpheli 2.000 (10.12.2026); rapor 05.01.2027.
// Elle beklenen (devirsiz kalem günleri — taksit vadesi): 20.09 → 107 gün (90+), 20.10 → 77 gün (61–90), 20.11 → 46 gün (31–60). Kart kayıt gününü kullanan yanlış yol: 01.09 → 126 gün (90+).
import path from "node:path";
import { pathToFileURL } from "node:url";
process.env.HUKUK_LICENSE_URL = "http://127.0.0.1:9";
const ROOT = path.resolve(process.env.ROOT || ".");
const imp = rel => import(pathToFileURL(path.join(ROOT, rel)).href);
await imp("test/fixtures/surec-saati-sabah.mjs");
const { boot, must } = await imp("test/banka-210-ortak.mjs");
const { K, NOW } = await imp("test/fixtures/devir-d4b1-ortak.mjs");
const { devirliKur } = await imp("test/fixtures/devir-d4a-yeni-yil.mjs");
const { hesapMizani } = await imp("test/fixtures/devir-d4a9-ortak.mjs");
const AD = "Taksitli Şüpheli";
const devirsiz = await boot({ now: NOW });
const api = devirsiz.api;
await must("kasa", api.post("/api/workspace/cash/opening", { amount: "1000", date: "2026-01-01" }));
const id = (await must(AD, api.post("/api/workspace/accounts", { name: AD, type: "customer", registeredOn: "2026-01-01" }))).id;
const plan = await must("kart", api.post("/api/workspace/plans", { accountId: id, name: AD, total: "3.000", mode: "auto", count: 3, firstDue: "2026-09-20", registeredOn: "2026-09-01" }));
const pid = plan.id || plan.plan?.id;
console.log("# KART", JSON.stringify(devirsiz.store.all("SELECT date, kind, amount FROM plan_entries WHERE plan_id = ? ORDER BY date", pid)));
await must("şüpheli", api.post(`/api/workspace/accounts/${id}/doubtful`, { amount: "2000", date: "2026-12-10", reason: "lawsuit", note: "Dava" }));
const devirli = await devirliKur(devirsiz, { K, now: NOW });
await must("kilit K", api.put("/api/admin/period-lock", { lockedUntil: K, force: true }));
console.log("# PARCALAR", JSON.stringify(devirli.store.all("SELECT id, amount, due_date AS vade, note FROM account_entries WHERE id LIKE 'devir-%-supheli-%'").map(r => [r.id.replace(/^devir-\d{4}-supheli-[^:]+/, ""), r.amount, r.vade, r.note])));
console.log("# DEVIRLI KART SATIRLARI", JSON.stringify(devirli.store.all("SELECT date, kind, amount, devir_run <> '' AS devir FROM plan_entries ORDER BY date")));
for (const [t, s] of [["DEVIRSIZ", devirsiz], ["DEVIRLI", devirli]]) {
  const ay = await must("Alacak Yaşlandırma", s.api.get("/api/workspace/report-center/alacak-yaslandirma"));
  const row = ay.rows.find(r => r[0] === AD);
  console.log(`# ${t} ${ay.headers.slice(1).map((h, i) => `${h}=${row?.[i + 1]}`).filter(x => !/=(undefined|)$/.test(x)).join(" | ")}`);
  const card = await must("kart", s.api.get(`/api/workspace/accounts/${id}`));
  console.log(`# ${t} KART bakiye=${card.totals?.balance ?? card.balance} gecikmis=${card.totals?.overdueDebt}`);
  const rows = (await hesapMizani(s.api, "2027-01-01", "2027-12-31")).rows;
  console.log(`# ${t} MIZAN 120=${rows["120"]?.balance} 127=${rows["127"]?.balance} 128=${rows["128"]?.balance}`);
}
await devirsiz.server.close?.();
await devirli.server.close?.();
process.exit(0);
