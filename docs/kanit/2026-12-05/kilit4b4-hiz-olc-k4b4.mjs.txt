// KİLİT TUR 4b-4: 4b-3'ün betiği (docs/kanit/2026-12-05/kilit4b3-hiz-olc-k4b3.mjs.txt) + kilitsiz YAZIM bağlı iade ve kilitli YAZIM iade Düzenle (S-K4B3-2 = B'nin değişen yolları).
// KİLİT TUR 4b-3 — HIZ (ders 47, 53 (a)): değişen her yol temiz-100k'nın hazırlanmış (taslak silinmiş + KDV mahsubu) TAZE kopyasında; önce (taban) / sonra (bu ağaç) AYNI veriden.
// Kip 'devirsiz': devir ön izlemesi (offsetReservations) → okumalar (Açık Faturalar, taksit kartı, fatura kartı, cari kartı) → kilit 31.12.2026 → YAZIM bağlı iade (kilitli taksitli satışa;
//   retarget / ownTarget), YAZIM kart tahsilatı + DÜZENLEME (syncOwnCard → ownTarget) → aynı okumalar.
// Kip 'devirli': takaslı devirden SONRAKİ dosyada okumalar (tek borç sırası devirli dalı): Açık Faturalar, en çok devir kalemli cari kartı / ekstre, Vade Takip, takvim / zil.
// Kullanım: flock -x <olcum.lock> node olc-k4b3.mjs <kod kökü> <veri kopyası (içinde data/)> <devirsiz|devirli> [tekrar=3]
import { readFileSync } from "node:fs";
import path from "node:path";
import { monitorEventLoopDelay } from "node:perf_hooks";
import { pathToFileURL } from "node:url";

process.env.HUKUK_LICENSE_URL ||= "http://127.0.0.1:9";
const [root, dir, kip = "devirsiz", repeatText = "3"] = process.argv.slice(2);
const repeat = Number(repeatText) || 3;
const load = () => readFileSync("/proc/loadavg", "utf8").trim().split(" ").slice(0, 3).join(" ");
console.log(`kod ${root} · veri ${dir} · kip ${kip} · yük (başta) ${load()}`);
const { createApp } = await import(pathToFileURL(path.join(root, "server", "app.mjs")).href);
const { createClient } = await import(pathToFileURL(path.join(root, "test", "helpers.mjs")).href);
const PASS = process.env.OLCUM_PAROLA;
if (!PASS) throw new Error("OLCUM_PAROLA yok");
const t0 = performance.now();
const app = createApp({
  dataDir: path.join(dir, "data"), backupDir: path.join(dir, "backups"), logLevel: "silent", scheduleBackups: false,
  env: { HUKUK_ADMIN_PASSWORD: PASS, HUKUK_DATASET_AUTOSYNC: "0" }, license: { enforce: false, machineId: "0123456789abcdef0123456789abcdef" },
  startLicenseTimers: false, integrityScan: false, analysisWorker: false, now: { time: "2027-01-10T12:00:00+03:00", fixed: true }, moneyStrict: false,
});
const { port } = await app.listen(0, "127.0.0.1");
console.log(`açılış ${Math.round(performance.now() - t0)} ms`);
const client = createClient(`http://127.0.0.1:${port}`);
if ((await client.login("admin", PASS)).status !== 200) throw new Error("giriş");
const store = app.store;
const h = monitorEventLoopDelay({ resolution: 5 });
h.enable();
const r = v => Math.round(v * 10) / 10;
const body = res => (res.data && typeof res.data === "object" && res.data.ok === true ? res.data.data : res.data);
const timed = async (label, call) => {
  h.reset();
  const s = performance.now();
  const res = await call();
  const ms = performance.now() - s;
  console.log(`  ${label}: ${res.status} · ${r(ms)} ms · olay döngüsü en çok ${r(h.max / 1e6)} ms`);
  return res;
};
const RANGE = "from=2026-01-01&to=2027-12-31";
if (kip === "devirsiz") {
  const inv = store.get("SELECT i.id, i.account_id AS acc, i.plan_id AS plan, i.issue_date AS date FROM invoices i WHERE i.status = 'issued' AND i.kind = 'sale' AND i.plan_id <> '' AND i.issue_date <= '2026-12-31' AND EXISTS (SELECT 1 FROM plan_items p WHERE p.plan_id = i.plan_id AND p.due_date > '2027-01-10') ORDER BY i.issue_date DESC, i.id LIMIT 1");
  if (!inv) throw new Error("kilitli dönemde taksitli satış yok");
  const counts = store.get("SELECT (SELECT COUNT(*) FROM accounts WHERE deleted_at IS NULL) AS a, (SELECT COUNT(*) FROM account_entries) AS e, (SELECT COUNT(*) FROM invoices) AS i, (SELECT COUNT(*) FROM plans) AS p, (SELECT COUNT(*) FROM invoice_offsets) AS o");
  console.log(`veri: ${counts.a} cari, ${counts.e} cari satırı, ${counts.i} fatura, ${counts.p} kart, ${counts.o} mahsup; taksitli satış ${inv.id} ${inv.date} kart ${inv.plan} cari ${inv.acc}`);
  h.reset();
  const ps = performance.now();
  const started = body(await client.post("/api/admin/devir/preview", { company: "sirket-001", cutoff: "2026-12-31", option: "borc-alacak" }));
  let preview;
  let maxLoop = 0;
  for (;;) {
    preview = body(await client.get(`/api/admin/devir/preview/${started.id}`));
    maxLoop = Math.max(maxLoop, h.max / 1e6);
    if (preview.state !== "running") break;
    await new Promise(resolve => setTimeout(resolve, 200));
  }
  console.log(`  devir ön izleme (devirsiz, borc-alacak): ${preview.state} · ${r(performance.now() - ps)} ms · olay döngüsü en çok ${r(maxLoop)} ms · durdurur ${(preview.result?.onDenetim?.durdurur || []).length} · mahsup ayırımı ${(preview.result?.plan?.offsetReservations || preview.result?.offsetReservations || []).length ?? "?"}`);
  const reads = async phase => {
    await timed(`${phase} Açık Faturalar (pay=open)`, () => client.get("/api/workspace/invoices?pay=open&limit=50"));
    await timed(`${phase} taksit kartı`, () => client.get(`/api/workspace/plans/${inv.plan}`));
    await timed(`${phase} fatura kartı`, () => client.get(`/api/workspace/invoices/${inv.id}`));
    await timed(`${phase} cari kartı`, () => client.get(`/api/workspace/accounts/${inv.acc}`));
  };
  await client.get("/api/workspace/accounts?status=all&limit=50");
  const line0 = body(await client.get(`/api/workspace/invoices/${inv.id}`))?.lines?.[0];
  for (let i = 0; i < repeat; i += 1) {
    console.log(`kilitsiz tur ${i + 1} · yük ${load()}`);
    await reads("kilitsiz");
    // KİLİT 4b-4: kilitsiz YAZIM bağlı iade (S-K4B3-2 = B — işaret yazım anında hesaplanır: false)
    await timed("kilitsiz YAZIM bağlı iade", () => client.post("/api/workspace/invoices", { kind: "sale_return", accountId: inv.acc, originalId: inv.id, issueDate: "2027-01-04", lines: [{ originLineId: line0.id, qty: Math.min(0.01, Number(line0.qty) || 0.01) }], payment: {}, force: true }));
  }
  const lockRes = await client.put("/api/admin/period-lock", { lockedUntil: "2026-12-31", force: true });
  const lt = performance.now();
  await app.ledger.snapshots.runPending();
  console.log(`kilit 31.12.2026: ${lockRes.status} · dondurma ${Math.round(performance.now() - lt)} ms`);
  const line = body(await client.get(`/api/workspace/invoices/${inv.id}`))?.lines?.[0];
  for (let i = 0; i < repeat; i += 1) {
    console.log(`kilitli tur ${i + 1} · yük ${load()}`);
    await reads("kilitli");
    const made = body(await timed("kilitli YAZIM bağlı iade (kilitli taksitli satışa)", () => client.post("/api/workspace/invoices", { kind: "sale_return", accountId: inv.acc, originalId: inv.id, issueDate: "2027-01-05", lines: [{ originLineId: line.id, qty: Math.min(0.01, Number(line.qty) || 0.01) }], payment: {}, force: true })));
    // KİLİT 4b-4: kilitli YAZIM iade Düzenle (işaret eski belgeden taşınır)
    const ret = body(await client.get(`/api/workspace/invoices/${made?.id}`));
    await timed("kilitli YAZIM iade Düzenle", () => client.post(`/api/workspace/invoices/${made?.id}/edit`, { kind: "sale_return", accountId: inv.acc, originalId: inv.id, number: ret?.number, issueDate: "2027-01-05", lines: [{ originLineId: line.id, qty: Math.min(0.02, Number(line.qty) || 0.02) }], payment: {}, force: true }));
    const entry = body(await client.post(`/api/workspace/plans/${inv.plan}/entries`, { kind: "in", amount: "1", method: "cash", date: "2027-01-06", cashForce: true, similarOk: true }));
    await timed("kilitli YAZIM kart tahsilatı düzenle", () => client.put(`/api/workspace/plans/${inv.plan}/entries/${entry?.entryId}`, { kind: "in", amount: "2", method: "cash", date: "2027-01-06", note: "ölçüm", cashForce: true }));
  }
} else {
  const counts = store.get("SELECT (SELECT COUNT(*) FROM accounts WHERE deleted_at IS NULL) AS a, (SELECT COUNT(*) FROM account_entries) AS e, (SELECT COUNT(*) FROM account_entries WHERE id LIKE 'devir-%-kalem-%') AS k, (SELECT COUNT(*) FROM invoices) AS i");
  const acc = store.get("SELECT account_id AS id, COUNT(*) AS n FROM account_entries WHERE id LIKE 'devir-%-kalem-%' GROUP BY account_id ORDER BY n DESC, account_id LIMIT 1");
  console.log(`veri (devirli): ${counts.a} cari, ${counts.e} cari satırı (${counts.k} devir kalemi), ${counts.i} fatura; ölçülen cari ${acc?.id} (${acc?.n} devir kalemi)`);
  await client.get("/api/workspace/accounts?status=all&limit=50");
  for (let i = 0; i < repeat; i += 1) {
    console.log(`devirli tur ${i + 1} · yük ${load()}`);
    await timed("devirli Açık Faturalar (pay=open)", () => client.get("/api/workspace/invoices?pay=open&limit=50"));
    if (acc) await timed("devirli cari kartı", () => client.get(`/api/workspace/accounts/${acc.id}`));
    if (acc) await timed("devirli cari ekstre", () => client.get(`/api/workspace/accounts/${acc.id}/ekstre`));
    await timed("devirli Vade Takip", () => client.get(`/api/workspace/overview/vade-takip?${RANGE}`));
    await timed("devirli takvim / zil", () => client.get("/api/workspace/dues"));
  }
}
console.log(`yük (sonda) ${load()}`);
await app.close();
