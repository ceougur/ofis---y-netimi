// (E) Mutabakat yazısı: bir caride iki bozuk satır / aynı gün aynı tutar / iki kayıt; yazılan yol çalışıyor mu. KOK = kod ağacı.
import path from "node:path"; import { mkdtempSync } from "node:fs"; import { tmpdir } from "node:os";
const R = process.env.KOK;
const { boot, must } = await import(`${R}/test/banka-210-ortak.mjs`);
const { saat } = await import(`${R}/test/fixtures/para-254-ortak.mjs`);
const W = "/api/workspace";
async function hucre(ad, kur) {
  const s = saat("2026-10-06"); const kok = mkdtempSync(path.join(tmpdir(), "e-"));
  let side, api;
  const ac = async () => { side = await boot({ now: s.now, dataDir: path.join(kok, "veri"), backupDir: path.join(kok, "yedek") }); api = side.api; };
  await ac();
  const cari = async (name, borc) => { const { id } = await must("cari", api.post(`${W}/accounts`, { name, type: "customer", registeredOn: "2026-09-01" })); await must("borç", api.post(`${W}/accounts/${id}/entries`, { kind: "debt", amount: String(borc), date: "2026-10-01", similarOk: true })); return id; };
  const supheli = async (C, t) => (await must("ş", api.post(`${W}/accounts/${C}/doubtful`, { amount: String(t), date: "2026-10-06", reason: "other" }))).record.id;
  const deg = async (C, did, t, date) => { const once = new Set(side.db.prepare("SELECT id FROM account_entries WHERE account_id=? AND source='doubtful'").all(C).map(r => r.id)); await must("d", api.post(`${W}/accounts/${C}/doubtful/${did}/write-off`, { amount: String(t), date, similarOk: true })); return side.db.prepare("SELECT id FROM account_entries WHERE account_id=? AND source='doubtful'").all(C).map(r => r.id).find(x => !once.has(x)); };
  const kayitlar = await kur({ cari, supheli, deg, s });
  for (const k of kayitlar) { side.db.prepare("UPDATE account_entries SET amount=? WHERE id=?").run(k.yeni, k.id); side.db.prepare("UPDATE fin_events SET try_minor=? WHERE type='doubtful_writeoff' AND src_id=? AND status='active'").run(k.yeni * 100, k.id); }
  await side.server.close(); await ac();
  const den = async () => { const c = (await must("m", api.get(`${W}/ledger/integrity`))).checks.filter(x => x.code.startsWith("doubtful")); return c.map(x => `${x.code} ok=${x.ok} sayi=${x.count} yazi=${x.hint || "-"}`).join("\n   "); };
  console.log(`\n== ${ad}\n   ${await den()}`);
  for (const k of kayitlar) { const r = await api.del(`${W}/accounts/${k.C}/doubtful/${k.did}/write-offs/${k.id}`); console.log(`   SİL ${k.yeni} → ${r.status} ${r.status >= 400 ? (r.error || r.data?.error) : ""}`); }
  console.log(`   SONRA ${await den()}`);
  // sil yolu reddedildiyse yeniden dene (program bir daha açılıp)
  await side.server.close(); await ac();
  for (const k of kayitlar) { const r = await api.del(`${W}/accounts/${k.C}/doubtful/${k.did}/write-offs/${k.id}`); console.log(`   yeniden açılıştan sonra SİL ${k.yeni} → ${r.status}`); }
  await side.server.close();
}
await hucre("tek cari, tek kayıt, iki bozuk satır (farklı gün)", async o => { o.s.gun("2026-10-06"); const C = await o.cari("Ali Can", 2000); const did = await o.supheli(C, 500); o.s.gun("2026-10-27"); return [{ C, did, id: await o.deg(C, did, 50, "2026-10-25"), yeni: 600 }, { C, did, id: await o.deg(C, did, 40, "2026-10-26"), yeni: 700 }]; });
await hucre("tek cari, iki kayıt, her birinde bir bozuk satır", async o => { const C = await o.cari("Veli Er", 3000); const d1 = await o.supheli(C, 500); const d2 = await o.supheli(C, 400); o.s.gun("2026-10-27"); return [{ C, did: d1, id: await o.deg(C, d1, 50, "2026-10-25"), yeni: 600 }, { C, did: d2, id: await o.deg(C, d2, 40, "2026-10-26"), yeni: 700 }]; });
await hucre("tek cari, iki bozuk satır aynı gün aynı tutar", async o => { const C = await o.cari("Aynı Gün", 3000); const d1 = await o.supheli(C, 500); const d2 = await o.supheli(C, 400); o.s.gun("2026-10-27"); return [{ C, did: d1, id: await o.deg(C, d1, 50, "2026-10-25"), yeni: 600 }, { C, did: d2, id: await o.deg(C, d2, 40, "2026-10-25"), yeni: 600 }]; });
await hucre("iki cari", async o => { const l = []; for (const ad of ["Bir", "İki"]) { o.s.gun("2026-10-06"); const C = await o.cari(ad, 3000); const d = await o.supheli(C, 500); o.s.gun("2026-10-27"); l.push({ C, did: d, id: await o.deg(C, d, 50, "2026-10-25"), yeni: 600 }); } return l; });
process.exit(0);
