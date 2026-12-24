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

for (const [ad, n] of [["tek cari", 1], ["iki cari", 2]]) {
  const L = []; for (let i = 0; i < n; i += 1) { s.gun("2026-10-25"); const E = await cari(`${ad} ${i}`, 700); const did = await supheli(E, 500); await hareket(E, "in", "2026-10-25", 400); L.push([E, q("SELECT id FROM account_entries WHERE account_id=? AND kind='in'", E).id, did]); }
  for (const [, id] of L) { x("UPDATE account_entries SET date='2026-10-05' WHERE id=?", id); x("UPDATE fin_events SET date='2026-10-05' WHERE src_id=? AND status='active'", id); }
  await yeniden(); await goster(ad);
  { const r = await api.post(`${W}/accounts`, { name: `ilgisiz ${ad}`, type: "customer" }); console.log("  ilgisiz cari açma →", r.status, (r.data?.error || "").slice(0, 160)); }
  for (const [E, id, did] of L) {
    const r = await api.put(`${W}/accounts/${E}/entries/${id}`, { kind: "in", amount: "400", date: "2026-10-25", method: "cash", note: "" }); console.log("  YOL tarih düzelt →", r.status, (r.data?.error || "").slice(0, 200), JSON.stringify(r.data?.failures || "").slice(0, 700)); console.log("   satır", q("SELECT date FROM account_entries WHERE id=?", id));
    if (r.status !== 200) { const d = await api.del(`${W}/accounts/${E}/entries/${id}`); console.log("  tahsilatı sil →", d.status, (d.data?.error || "").slice(0, 200)); if (d.status !== 200) { const c = await api.post(`${W}/accounts/${E}/doubtful/${did}/release`, { date: "2026-10-25" }); console.log("  Şüpheliden Çıkar →", c.status, (c.data?.error || "").slice(0, 200)); } }
  }
  await goster(`${ad} sonra`);
}
await side.server.close(); removeTestDir(kok); console.log("BİTTİ");
