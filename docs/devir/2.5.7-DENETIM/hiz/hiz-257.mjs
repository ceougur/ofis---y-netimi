// 2.5.7 hız kabulü (ders 53 (a)): değişen okuma ve yazma yolları; aynı verinin iki kopyası, eski sürüm ve yeni kod sırayla. Kullanım: flock -x -n <olcum.lock> node hiz-257.mjs <kod kökü> <veri kopyası> [tekrar=3]
import { readFileSync } from "node:fs";
import path from "node:path";
import { monitorEventLoopDelay } from "node:perf_hooks";
import { pathToFileURL } from "node:url";

process.env.HUKUK_LICENSE_URL ||= "http://127.0.0.1:9";
const [root, dir, repeatText = "3"] = process.argv.slice(2);
const repeat = Number(repeatText) || 3;
const load = () => readFileSync("/proc/loadavg", "utf8").trim().split(" ").slice(0, 3).join(" ");
console.log(`kod ${root} · veri ${dir} · yük (başta) ${load()}`);
const { createApp } = await import(pathToFileURL(path.join(root, "server", "app.mjs")).href);
const { createClient } = await import(pathToFileURL(path.join(root, "test", "helpers.mjs")).href);
const PASS = "Kapi-Olcum-2026!";
const t0 = performance.now();
const app = createApp({
  dataDir: path.join(dir, "data"), backupDir: path.join(dir, "backups"), logLevel: "silent", scheduleBackups: false,
  env: { HUKUK_ADMIN_PASSWORD: PASS, HUKUK_DATASET_AUTOSYNC: "0" }, license: { enforce: false, machineId: "0123456789abcdef0123456789abcdef" },
  startLicenseTimers: false, integrityScan: false, analysisWorker: false, now: "2026-10-08T12:00:00+03:00", moneyStrict: false,
});
const { port } = await app.listen(0, "127.0.0.1");
console.log(`açılış ${Math.round(performance.now() - t0)} ms`);
const client = createClient(`http://127.0.0.1:${port}`);
if ((await client.login("admin", PASS)).status !== 200) throw new Error("giriş");
const store = app.store;
const plan = store.get("SELECT p.id, p.account_id AS acc, (SELECT COUNT(*) FROM plan_items i WHERE i.plan_id = p.id) AS n FROM plans p WHERE p.deleted_at IS NULL AND p.status = 'active' AND p.account_id <> '' ORDER BY (SELECT COUNT(*) FROM account_entries e WHERE e.account_id = p.account_id) DESC LIMIT 1");
const counts = store.get("SELECT (SELECT COUNT(*) FROM accounts WHERE deleted_at IS NULL) AS a, (SELECT COUNT(*) FROM account_entries) AS e, (SELECT COUNT(*) FROM invoices) AS i, (SELECT COUNT(*) FROM plans) AS p");
console.log(`veri: ${counts.a} cari, ${counts.e} cari satırı, ${counts.i} fatura, ${counts.p} kart; ölçülen kart ${plan.id} (${plan.n} taksit; carisinin satırı ${store.get("SELECT COUNT(*) AS n FROM account_entries WHERE account_id = ?", plan.acc).n})`);
const h = monitorEventLoopDelay({ resolution: 5 });
h.enable();
const r = v => Math.round(v * 10) / 10;
const timed = async (label, call) => {
  h.reset();
  const s = performance.now();
  const res = await call();
  const ms = performance.now() - s;
  const gate = app.integrity?.stats?.().gate || {};
  console.log(`  ${label}: ${res.status} · ${r(ms)} ms · olay döngüsü en çok ${r(h.max / 1e6)} ms${label.includes("YAZIM") ? ` · kapı yolu ${gate.path}${gate.reason ? ` (neden: ${gate.reason})` : ""} · kapı ${r(gate.ms || 0)} ms` : ""}`);
  return res;
};
const RANGE = "from=2026-01-01&to=2027-12-31";
const busiest = store.get("SELECT account_id AS id, COUNT(*) AS n FROM account_entries WHERE account_id IN (SELECT id FROM accounts WHERE deleted_at IS NULL AND type = 'customer') GROUP BY account_id ORDER BY n DESC LIMIT 1");
const inv = store.get("SELECT id FROM invoices WHERE account_id = ? ORDER BY issue_date DESC LIMIT 1", busiest.id) || store.get("SELECT id FROM invoices ORDER BY issue_date DESC LIMIT 1");
console.log(`en yoğun müşteri ${busiest.id} (${busiest.n} satır); fatura ${inv?.id}`);
const audit = ["eski-kirmizi"].some(name => root.includes(name)) ? [] : [["Kaydım nerede (numara)", `/api/admin/audit/where?q=${encodeURIComponent("93")}`], ["Kaydım nerede (tutar)", `/api/admin/audit/where?q=${encodeURIComponent("300,00")}`]];
const rapor = id => `/api/workspace/report-center/${id}?preset=thisYear`;
const reads = [
  ["Cari Listesi", "/api/workspace/accounts?status=all&limit=50"], ["cari kartı", `/api/workspace/accounts/${busiest.id}`],
  ["fatura listesi", "/api/workspace/invoices?limit=50"], ["fatura kartı", `/api/workspace/invoices/${inv.id}`],
  ["Taksitler", "/api/workspace/plans"], ["kart penceresi", `/api/workspace/plans/${plan.id}`],
  ["şüpheli kayıtlar", `/api/workspace/accounts/${busiest.id}/doubtful`],
  ["zil / takvim", "/api/workspace/dues"], ["Vade Takip", `/api/workspace/overview/vade-takip?${RANGE}`], ["nakit akışı", `/api/workspace/overview/nakit-akisi?${RANGE}`],
  ["Mizan", rapor("mizan")], ["Açık Faturalar", rapor("acik-faturalar")], ["Taksit Kartları", rapor("taksit-kartlari")], ["Alacak Yaşlandırma", rapor("alacak-yaslandirma")], ["İşlem Geçmişi", rapor("islem-gecmisi")],
  ["Değişiklik Geçmişi", "/api/admin/audit?limit=50"], ...audit,
];
for (const [, url] of reads) await client.get(url);
for (let i = 0; i < repeat; i += 1) {
  console.log(`tur ${i + 1} · yük ${load()}`);
  for (const [label, url] of reads) await timed(`${label} (ılık)`, () => client.get(url));
  const post = (label, url, body) => timed(`YAZIM ${label}`, () => client.post(url, body));
  const satir = `/api/workspace/accounts/${plan.acc}/entries`;
  await post("tahsilat", `/api/workspace/accounts/${busiest.id}/entries`, { kind: "in", amount: "10", date: "2026-10-08", method: "cash", cashForce: true, similarOk: true, note: "ölçüm" });
  const debt = await post("Borç Yaz (kartı olan cari)", satir, { kind: "debt", amount: "50", date: "2026-10-08", dueDate: "2026-12-01", similarOk: true, note: "ölçüm" });
  const eid = debt.data?.data?.entryId ?? debt.data?.entryId; if (!eid) console.log("  KİMLİK YOK", JSON.stringify(debt.data).slice(0, 200));
  await timed("YAZIM Borç Yaz sil", () => client.del(`${satir}/${eid}`));
  await timed("kart penceresi (yazımdan sonra ilk)", () => client.get(`/api/workspace/plans/${plan.id}`));
  await timed("Cari Listesi (yazımdan sonra ilk)", () => client.get("/api/workspace/accounts?status=all&limit=50"));
}
console.log(`yük (sonda) ${load()}`);
await app.close();
