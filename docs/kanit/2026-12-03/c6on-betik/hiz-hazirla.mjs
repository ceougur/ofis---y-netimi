// Ç6-ÖN adım 9 HIZ — ölçüm durumlarını temiz-100k'nın KENDİ kopyalarında 2.5.1'in GERÇEK koduyla (etiket v2.5.1, bootVersion) kurar. Kaynak OKUNUR, yazılmaz.
// Durumlar: kilitsiz (olduğu gibi) · kilitli (kilit 30.06.2026 — 2.5.1'in Dönem Kilidi ucu) · fis (kilitli + Kural Farkı Düzeltme Fişi, 2.5.1 ucu) · bulgu1 (fis + kilit 31.12.2025'e geri, 2.5.1 ucu —
// 2.5.1 reddetmiyordu). Her adımın yanıt kodu ve veri tabanındaki kilit yazılır (ders 3). Kullanım: node hiz-hazirla.mjs <depo kökü (surumler.mjs için)> <kaynak> <hedef kök>
import { cpSync, rmSync, mkdirSync } from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";

process.env.HUKUK_LICENSE_URL ||= "http://127.0.0.1:9";
const [KOK, SRC, OUT] = process.argv.slice(2);
const { bootVersion } = await import(pathToFileURL(path.join(KOK, "test/guvenilirlik/surumler.mjs")).href);
const SAAT = { time: "2026-10-08T12:00:00+03:00", fixed: true };
const lockOf = app => app.store.get("SELECT value FROM settings WHERE key = 'ledger.lockedUntil'")?.value || "";
const kopyala = (from, ad) => {
  const to = path.join(OUT, ad);
  rmSync(to, { recursive: true, force: true });
  mkdirSync(OUT, { recursive: true });
  cpSync(from, to, { recursive: true });
  return to;
};
const adim = async (dir, fn) => {
  const server = await bootVersion("v2.5.1", { dataDir: path.join(dir, "data"), backupDir: path.join(dir, "backups"), maxCompanies: 10, now: SAAT, integrityScan: false });
  try {
    const t0 = performance.now();
    await server.app.ledger.snapshots.runPending();
    const api = await server.login();
    await fn(server.app, api);
    await server.app.ledger.snapshots.runPending();
    console.log(`  ${path.basename(dir)}: kilit ${lockOf(server.app) || "(yok)"} · kapsam ${server.app.ledger.snapshots.state().coverage || "(yok)"} · ${Math.round(performance.now() - t0)} ms`);
  } finally {
    await server.close().catch(() => {});
  }
};
const kilitsiz = kopyala(SRC, "kilitsiz");
await adim(kilitsiz, async () => {});
const kilitli = kopyala(kilitsiz, "kilitli");
await adim(kilitli, async (app, api) => {
  const res = await api.put("/api/admin/period-lock", { lockedUntil: "2026-06-30", force: true });
  console.log(`  kilit 30.06.2026 → ${res.status}`);
  if (res.status !== 200) throw new Error(JSON.stringify(res.data).slice(0, 300));
});
const fis = kopyala(kilitli, "fis");
await adim(fis, async (app, api) => {
  const view = (await api.get("/api/admin/ledger/rule-diff-correction")).data;
  if (view.disabled) throw new Error(`fiş yazılamaz: ${view.code} ${view.reason}`);
  const res = await api.post("/api/admin/ledger/rule-diff-correction", { requestId: "c6on-hiz-fis-0000000001", digest: view.digest, confirm: true });
  console.log(`  fiş → ${res.status} ${res.status === 200 ? `${res.data.voucher.noText} ${res.data.voucher.date} · ${res.data.voucher.lines.length} satır` : JSON.stringify(res.data).slice(0, 300)}`);
  if (res.status !== 200) throw new Error("fiş");
});
const bulgu1 = kopyala(fis, "bulgu1");
await adim(bulgu1, async (app, api) => {
  const res = await api.put("/api/admin/period-lock", { lockedUntil: "2025-12-31", force: true });
  console.log(`  kilit 31.12.2025'e geri → ${res.status}`);
  if (res.status !== 200) throw new Error(JSON.stringify(res.data).slice(0, 300));
});
console.log("hazır", OUT);
process.exit(0);
