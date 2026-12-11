// Ana oturum sondası — BM-K4A-1 (1) (KİLİT TUR 4a raporu §11): devir ön denetiminin etkin Kural Farkı Düzeltme Fişi adımı, kilit fişin tarihinden ileride iken.
// Yalnız programın API'si. Veri: programın ürettiği v2.4.9 fikstürü surum-2.4.9-s127 (kilit 31.12.2025). Kullanım: ROOT=<kod kökü> node probe.mjs
import path from "node:path";
import { pathToFileURL } from "node:url";

process.env.HUKUK_LICENSE_URL ||= "http://127.0.0.1:9";
const ROOT = process.env.ROOT;
const imp = rel => import(pathToFileURL(path.join(ROOT, rel)).href);
const { CURRENT, bootVersion } = await imp("test/guvenilirlik/surumler.mjs");
const { readFixture, unpackFixture } = await imp("test/guvenilirlik/fikstur.mjs");
const NAME = "surum-2.4.9-s127";
const K = "2025-12-31";
const CORRECTION = "/api/admin/ledger/rule-diff-correction";
let seq = 0;
const rid = () => `ana-onden-${process.pid}-${String(++seq).padStart(6, "0")}`;
const meta = readFixture(NAME);
const fixture = unpackFixture(NAME);
const server = await bootVersion(CURRENT, { dataDir: fixture.dataDir, backupDir: fixture.backupDir, maxCompanies: 10, now: { time: meta.now, fixed: true }, integrityScan: false });
const app = server.app;
await app.ledger.snapshots.runPending();
const api = await server.login();
const lockOf = () => app.store.get("SELECT value FROM settings WHERE key = 'ledger.lockedUntil'")?.value || "";
const codeOf = res => res.data?.code ?? res.data?.error?.code ?? "";
const short = value => JSON.stringify(value).slice(0, 300);
const out = (...a) => console.log(...a);
out(`kod ${ROOT} · TZ ${process.env.TZ || "-"} · bugün ${meta.now} · kilit (başta) ${lockOf()}`);
const lock = async value => {
  const res = await api.put("/api/admin/period-lock", { lockedUntil: value, force: true });
  await app.ledger.snapshots.runPending();
  out(`  PUT kilit ${value || "(kaldır)"}: ${res.status} ${codeOf(res)} → kilit ${lockOf()}${res.status >= 400 ? ` · ${short(res.data)}` : ""}`);
  return res;
};
const previewOf = async label => {
  const started = await api.post("/api/admin/devir/preview", { company: "sirket-001", cutoff: K });
  if (started.status !== 200) { out(`  ön izleme başlamadı ${started.status} ${short(started.data)}`); return null; }
  for (let i = 0; i < 2400; i += 1) {
    const job = (await api.get(`/api/admin/devir/preview/${started.data.id}`)).data;
    if (job.state !== "running") {
      const stop = job.result?.onDenetim?.durdurur || [];
      out(`  ÖN İZLEME (${label}) durum ${job.state} · durdurur: ${stop.map(row => row.kod).join(", ") || "(yok)"}`);
      for (const row of stop.filter(item => String(item.kod).startsWith("kural-farki"))) {
        out(`    [${row.kod}] ${row.baslik}`);
        out(`      neOldu: ${row.neOldu}`);
        (row.neYapmali || []).forEach((step, index) => out(`      adım ${index + 1}: ${step}`));
      }
      return job;
    }
    await new Promise(resolve => setTimeout(resolve, 50));
  }
  out("  ön izleme bitmedi");
  return null;
};
// 1) Kilit 31.12.2025'te (fikstür) kural farkı var → fiş 01.01.2026 (fişin düzelttiği gün 31.12.2025).
const view = (await api.get(CORRECTION)).data;
out(`1) Kural Farkı ön izleme: disabled ${view.disabled} · tarih ${view.date} · tutar ${view.totalMinor}`);
const posted = await api.post(CORRECTION, { requestId: rid(), digest: view.digest, confirm: true });
const voucher = posted.data?.voucher || {};
out(`   fiş yazıldı: ${posted.status} · no ${voucher.year}-${voucher.no} · tarih ${voucher.date} · kimlik ${voucher.id}`);
// 2) Kilit ileri: 31.03.2026 (fiş artık kilitli dönemin içinde).
out("2) kilit ileri");
await lock("2026-03-31");
// 3) Devir ön izlemesi K = 31.12.2025.
out("3) devir ön izlemesi (kilit 31.03.2026, fiş 01.01.2026 etkin)");
await previewOf("kilit 31.03.2026");
// 4) İletinin ilk adımı: Ters Kaydet — şimdiki kilitle.
const rev1 = await api.post(`/api/admin/ledger/vouchers/${voucher.id}/reverse`, { requestId: rid() });
out(`4) Ters Kaydet (kilit ${lockOf()}): ${rev1.status} ${codeOf(rev1)} · ${short(rev1.data)}`);
// 5) S-KLDK-1 = A: kilit fişin düzelttiği güne (31.12.2025) geri — fiş etkinken.
out("5) kilit fişin düzelttiği güne geri (fiş etkin)");
await lock("2025-12-31");
await previewOf("kilit 31.12.2025");
const rev2 = await api.post(`/api/admin/ledger/vouchers/${voucher.id}/reverse`, { requestId: rid() });
out(`6) Ters Kaydet (kilit ${lockOf()}): ${rev2.status} ${codeOf(rev2)}${rev2.status >= 400 ? ` · ${short(rev2.data)}` : ""}`);
out("7) iletideki adımlarla devam: kilit 30.12.2025");
await lock("2025-12-30");
const view2 = (await api.get(CORRECTION)).data;
out(`   Kural Farkı ön izleme: disabled ${view2.disabled} · tarih ${view2.date} · tutar ${view2.totalMinor}`);
await server.close().catch(() => {});
fixture.cleanup();
out("bitti");
