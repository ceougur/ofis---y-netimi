import path from "node:path"; import { pathToFileURL } from "node:url"; import { mkdtempSync } from "node:fs"; import { tmpdir } from "node:os";
const T = process.argv[2]; const im = f => import(pathToFileURL(path.join(T, f)).href);
const { boot, must } = await im("test/banka-210-ortak.mjs"); const { saat } = await im("test/fixtures/para-254-ortak.mjs"); const { removeTestDir } = await im("test/helpers.mjs");
const W = "/api/workspace"; const s = saat("2026-10-06"); const kok = mkdtempSync(path.join(tmpdir(), "dk5b-")); let side, api;
const ac = async () => { side = await boot({ now: s.now, dataDir: path.join(kok, "veri"), backupDir: path.join(kok, "yedek") }); api = side.api; };
const yeniden = async () => { await side.server.close(); await ac(); };
const q = (sql, ...a) => side.db.prepare(sql).get(...a); const x = (sql, ...a) => side.db.prepare(sql).run(...a);
const hareket = (C, kind, date, amount, ek = {}) => must(`${kind} ${amount}`, api.post(`${W}/accounts/${C}/entries`, { kind, amount: String(amount), date, ...(kind === "in" ? { method: "cash" } : {}), similarOk: true, ...ek }));
const cari = async (name, borc) => { const { id } = await must("cari", api.post(`${W}/accounts`, { name, type: "customer", registeredOn: "2026-09-01" })); if (borc) await hareket(id, "debt", "2026-10-01", borc); return id; };
const supheli = async (C, t) => (await must("ş", api.post(`${W}/accounts/${C}/doubtful`, { amount: String(t), date: "2026-10-06", reason: "other" }))).record.id;
const yaz = async (C, did, t, date) => { await must("değersiz", api.post(`${W}/accounts/${C}/doubtful/${did}/write-off`, { amount: String(t), date })); return q("SELECT id FROM account_entries WHERE account_id = ? AND source='doubtful' ORDER BY rowid DESC", C).id; };
const goster = async ad => {
  const r = await must("m", api.get(`${W}/ledger/integrity`)); const k = r.checks.filter(c => !c.ok);
  console.log(`\n### ${ad} | ok=${r.ok} | denetim ${r.checks.length} | ${k.map(c => `${c.code}:${c.count}:${c.severity || "-"}:${c.notice || "-"}:${c.legacy || 0}`).join(", ")}`);
  for (const c of k) { console.log(`  [${c.code}] İPUCU: ${c.hint || "(yok)"}`); if (process.argv[3]) console.log("  ÖRNEK:", c.sample); }
  const m = await must("dm", api.get(`${W}/report-center/defter-mutabakati`)); console.log(`  ALT BAŞLIK (${m.subtitle.length}): ${m.subtitle}`); console.log(`  SONUÇ ${JSON.stringify(m.summary)} ${m.rows.filter(z => z[5] !== "Tutarlı").map(z => `${z[1]}→${z[5]}`).join(" ; ")}`);
};
await ac();
const boz = (id, t) => { x("UPDATE account_entries SET amount=? WHERE id=?", t, id); x("UPDATE fin_events SET try_minor=? WHERE type='doubtful_writeoff' AND src_id=? AND status='active'", t * 100, id); };

const L = []; for (const ad of ["Birinci Müşteri", "İkinci Müşteri"]) { s.gun("2026-10-06"); s.gun("2026-10-25"); const C = await cari(ad, 500), d = await supheli(C, 500); await hareket(C, "in", "2026-10-22", 400); L.push([C, d, await yaz(C, d, 50, "2026-10-21")]); }
for (const [, , w] of L) boz(w, 200); await yeniden(); await goster("iki carinin bozuk Değersiz satırı");
for (const [C, d, w] of L) { const r = await api.del(`${W}/accounts/${C}/doubtful/${d}/write-offs/${w}`); console.log("  YOL satırı sil →", r.status, (r.data?.error || "").slice(0, 260)); }
await goster("iki cari sonra");
await side.server.close(); removeTestDir(kok); console.log("BİTTİ");
