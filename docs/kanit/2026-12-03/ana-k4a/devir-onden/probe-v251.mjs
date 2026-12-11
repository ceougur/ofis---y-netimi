// Ana oturum sondası — BM-K4A-1 (1), 2.5.1 kullanıcısının yolu (kullanıcı 03.12.2026: "BİZ ŞUAN 2.5.1 SÜRÜMÜNÜ KULLANIYORUZ").
// MODE=eski : v2.5.1'in GERÇEK kodu (ROOT = v2.5.1 kopyası) programın ürettiği v2.4.9 fikstürünü açar (göç), 2.5.1'in API'siyle Kural Farkı Düzeltme Fişi yazar,
//             kilidi ileri alır, kilidi geri almayı dener (2.5.1 davranışı), veriyi VERI klasöründe bırakır.
// MODE=yeni : yeni kod (ROOT = sınama ağacı) AYNI veriyi açar (2.5.1 → yeni göç), devir ön izlemesi, iletinin ilk adımı (Ters Kaydet), S-KLDK-1 yolu.
// Yalnız programın API'si; sayılar yanıt gövdesinden ve veri tabanından.
import { existsSync } from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";

process.env.HUKUK_LICENSE_URL ||= "http://127.0.0.1:9";
const { ROOT, MODE, VERI } = process.env;
const imp = rel => import(pathToFileURL(path.join(ROOT, rel)).href);
const { CURRENT, bootVersion } = await imp("test/guvenilirlik/surumler.mjs");
const { readFixture, unpackFixture } = await imp("test/guvenilirlik/fikstur.mjs");
const NAME = "surum-2.4.9-s127";
const K = "2025-12-31";
const CORRECTION = "/api/admin/ledger/rule-diff-correction";
let seq = 0;
const rid = () => `ana-v251-${MODE}-${process.pid}-${String(++seq).padStart(6, "0")}`;
const meta = readFixture(NAME);
const out = (...a) => console.log(...a);
let dataDir;
let backupDir;
if (MODE === "eski") {
  if (existsSync(VERI)) throw new Error(`VERI zaten var: ${VERI}`);
  const fixture = unpackFixture(NAME, { root: VERI });
  dataDir = fixture.dataDir;
  backupDir = fixture.backupDir;
} else {
  dataDir = path.join(VERI, "data");
  backupDir = path.join(VERI, "backups");
  if (!existsSync(dataDir)) throw new Error(`veri yok: ${dataDir}`);
}
const server = await bootVersion(CURRENT, { dataDir, backupDir, maxCompanies: 10, now: { time: meta.now, fixed: true }, integrityScan: false });
const app = server.app;
await app.ledger.snapshots.runPending();
const api = await server.login();
const version = (await api.get("/api/version").catch(() => ({ data: {} }))).data;
const lockOf = () => app.store.get("SELECT value FROM settings WHERE key = 'ledger.lockedUntil'")?.value || "";
const active = () => app.store.all("SELECT v.id, v.year || '-' || v.no AS no, v.date FROM ledger_vouchers v WHERE v.type = 'rule-diff-correction' AND NOT EXISTS (SELECT 1 FROM ledger_vouchers r WHERE r.reversal_of = v.id) ORDER BY v.date");
const codeOf = res => res.data?.code ?? res.data?.error?.code ?? "";
const short = value => JSON.stringify(value).slice(0, 420);
out(`MOD ${MODE} · kod ${ROOT} · sürüm ${version?.version || version?.data?.version || "?"} · TZ ${process.env.TZ || "-"} · bugün ${meta.now} · veri ${VERI} · kilit (başta) ${lockOf() || "-"} · etkin fiş ${JSON.stringify(active())}`);
const lock = async value => {
  const res = await api.put("/api/admin/period-lock", { lockedUntil: value, force: true });
  await app.ledger.snapshots.runPending();
  out(`  PUT kilit ${value || "(kaldır)"}: ${res.status} ${codeOf(res)} → kilit ${lockOf() || "-"}${res.status >= 400 ? ` · ${short(res.data)}` : ""}`);
  return res;
};
if (MODE === "eski") {
  const view = (await api.get(CORRECTION)).data;
  out(`1) [2.5.1] Kural Farkı ön izleme: disabled ${view.disabled} · tarih ${view.date} · tutar ${view.totalMinor}`);
  const posted = await api.post(CORRECTION, { requestId: rid(), digest: view.digest, confirm: true });
  const voucher = posted.data?.voucher || {};
  out(`   [2.5.1] fiş yazıldı: ${posted.status} · no ${voucher.year}-${voucher.no} · tarih ${voucher.date}`);
  out("2) [2.5.1] kilit ileri");
  await lock("2026-03-31");
  out("3) [2.5.1] kilidi fişin düzelttiği güne geri almayı dene");
  await lock("2025-12-31");
  out(`   [2.5.1] son durum: kilit ${lockOf()} · etkin fiş ${JSON.stringify(active().map(row => `${row.no} ${row.date}`))}`);
  await server.close().catch(() => {});
  out("bitti (veri bırakıldı)");
} else {
  const fis = active()[0];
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
  out("4) [yeni] devir ön izlemesi (2.5.1'den gelen veri: kilit 31.03.2026, fiş 01.01.2026 etkin)");
  await previewOf(`kilit ${lockOf()}`);
  const rev1 = await api.post(`/api/admin/ledger/vouchers/${fis.id}/reverse`, { requestId: rid() });
  out(`5) [yeni] iletinin 1. adımı Ters Kaydet (kilit ${lockOf()}): ${rev1.status} ${codeOf(rev1)} · ${short(rev1.data)}`);
  out("6) [yeni] S-KLDK-1 = A: kilit fişin düzelttiği güne (fiş etkin)");
  await lock("2025-12-31");
  const rev2 = await api.post(`/api/admin/ledger/vouchers/${fis.id}/reverse`, { requestId: rid() });
  out(`7) [yeni] Ters Kaydet (kilit ${lockOf()}): ${rev2.status} ${codeOf(rev2)}${rev2.status >= 400 ? ` · ${short(rev2.data)}` : ""}`);
  await lock("2025-12-30");
  const view2 = (await api.get(CORRECTION)).data;
  out(`8) [yeni] Kural Farkı ön izleme: disabled ${view2.disabled} · tarih ${view2.date} · tutar ${view2.totalMinor}`);
  await server.close().catch(() => {});
  out("bitti");
}
