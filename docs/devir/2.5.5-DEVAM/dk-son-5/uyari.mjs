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
await goster("0 temiz");
// B1: satır tahsilattan SONRAKİ günde, kalanı aşıyor (Tutar 200, kalan 100)
const A = await cari("Ayşe Yılmaz", 500), da = await supheli(A, 500); s.gun("2026-10-22"); await hareket(A, "in", "2026-10-22", 400); s.gun("2026-10-25"); const wa = await yaz(A, da, 50, "2026-10-25"); boz(wa, 200); await yeniden(); await goster("B1 tahsilattan sonraki günlü Değersiz satırı kalanı aşıyor");
{ const r = await api.del(`${W}/accounts/${A}/doubtful/${da}/write-offs/${wa}`); console.log("  YOL: satırı sil →", r.status, r.data?.error || ""); await goster("B1 yazılan yol uygulandı"); }
// B2: tahsilat yok, satır kaydın tutarını aşıyor
const B = await cari("Mehmet Öz (Şube)", 1000), db = await supheli(B, 500); const wb = await yaz(B, db, 50, "2026-10-25"); boz(wb, 600); await yeniden(); await goster("B2 tahsilatsız, satır kayıt tutarını aşıyor");
{ const r = await api.del(`${W}/accounts/${B}/doubtful/${db}/write-offs/${wb}`); console.log("  YOL: satırı sil →", r.status, r.data?.error || ""); await goster("B2 yol uygulandı"); }
// B3: satırı dışarıdan silinmiş başlık
const C = await cari("Can Ak", 500), dc = await supheli(C, 500), wc = await yaz(C, dc, 50, "2026-10-25"); const row = q("SELECT * FROM account_entries WHERE id=?", wc); x("DELETE FROM account_entries WHERE id=?", wc); await yeniden(); await goster("B3 başlığın satırı yok");
x(`INSERT INTO account_entries (${Object.keys(row).join(",")}) VALUES (${Object.keys(row).map(() => "?").join(",")})`, ...Object.values(row));
// B4: satır tarihi kayıttan önce
x("UPDATE account_entries SET date='2026-10-02' WHERE id=?", wc); await yeniden(); await goster("B4 satırın günü başlıkla uyuşmuyor / kayıttan önce"); x("UPDATE account_entries SET date='2026-10-25' WHERE id=?", wc); await yeniden();
// B5: dört cari, 120 eksi (önceye tarihli tahsilat)
const eksi = []; for (const ad of ["Eksi Bir", "Eksi İki", "Eksi Üç", "Eksi Dört"]) { const E = await cari(ad, 700); await supheli(E, 500); await hareket(E, "in", "2026-10-25", 400); eksi.push([E, q("SELECT id FROM account_entries WHERE account_id=? AND kind='in'", E).id]); }
for (const [, id] of eksi) { x("UPDATE account_entries SET date='2026-10-05' WHERE id=?", id); x("UPDATE fin_events SET date='2026-10-05' WHERE src_id=? AND status='active'", id); }
await yeniden(); await goster("B5 dört carinin 120'si eksi");
for (const [E, id] of eksi) { const r = await api.put(`${W}/accounts/${E}/entries/${id}`, { kind: "in", amount: "400", date: "2026-10-25", method: "cash", note: "" }); console.log("  YOL: tahsilat tarihi 25.10 →", r.status, (r.data?.error || "").slice(0, 200)); }
await goster("B5 yol uygulandı");
// B6: Kasa açılışından önce hareket uyarısı + gerçek sapma birlikte
boz(wc, 700); await yeniden(); await goster("B6 tek satır, borçtan da fazla");
boz(wc, 50); await yeniden(); await goster("SON temiz");
await side.server.close(); removeTestDir(kok); console.log("BİTTİ");
