// Ç6-ÖN adım 2: BULGU-1'i 2.5.1'in gerçek koduyla üretilmiş veride, verilen kökün koduyla ("guncel") yeniden üret + yeni kodda geri almanın reddi.
// Kullanım: node bulgu1-uret.mjs <kod kökü> <çıktı.json>
import path from "node:path";
import { writeFileSync } from "node:fs";
import { pathToFileURL } from "node:url";

const KOK = path.resolve(process.argv[2]);
const OUT = process.argv[3];
const { kur251, oku, kopya, SAAT } = await import(pathToFileURL(path.join(KOK, "test/fixtures/c6on-veri251.mjs")).href);
const { bootVersion, CURRENT } = await import(pathToFileURL(path.join(KOK, "test/guvenilirlik/surumler.mjs")).href);
const FS = "/api/workspace/financial-statements";
const OK = {
  gt25: `${FS}/income-statement?from=2025-01-01&to=2025-12-31`, gt26a: `${FS}/income-statement?from=2026-01-01&to=2026-06-30`,
  gt26: `${FS}/income-statement?from=2026-01-01&to=2026-10-20`, gt26b: `${FS}/income-statement?from=2026-07-01&to=2026-10-20`,
  bsNow: `${FS}/balance-sheet?date=2026-10-20`, bs1231: `${FS}/balance-sheet?date=2025-12-31`, plan: "/api/admin/ledger/rule-diff-correction",
};
const ozet = o => {
  const r = {};
  for (const [k, v] of Object.entries(o)) {
    if (k === "$durum") { r[k] = v; continue; }
    const d = v.data || {};
    if (k === "plan") { r[k] = { status: v.status, code: d.code, lines: (d.lines || []).map(l => `${l.account}${l.sub ? ` (${l.sub})` : ""}: ${l.debit - l.credit}`), over: d.ownYearOver }; continue; }
    r[k] = { status: v.status, kd: (d.kesinDegil || []).map(x => [x.kod, x.ayrinti]), bilgi: d.bilgi, dnk: d.subtotals?.donemNetKari ?? d.hesaplanmis?.donemNetKari?.tutarMinor, fark: d.toplamlar?.farkMinor };
  }
  return r;
};
const sonuc = {};
for (const sinif of ["kasa", "pos", "stok", "elle-borc-alacak"]) {
  sonuc[sinif] = {};
  for (const [ad, adimlar] of Object.entries({ S0: [], S1: ["fis"], S2: ["fis", "kilit:2025-12-31"], S3: ["fis", "kilit:2025-12-31", "fis"], S4: ["fis", "kilit:"] })) {
    let d;
    try { d = await kur251(sinif, adimlar); } catch (e) { sonuc[sinif][ad] = { kurulamadi: String(e.message).slice(0, 400) }; continue; }
    try {
      sonuc[sinif][ad] = { adimlar: d.adimlar, fisler: d.fisler, okuma: ozet(await oku(CURRENT, d, OK)) };
      if (ad === "S1") {
        // yeni kodda aynı geri almayı dene: kilit 30.06.2026 → 31.12.2025 ve kaldır
        for (const hedef of ["2025-12-31", ""]) {
          const yer = kopya(d);
          const server = await bootVersion(CURRENT, { dataDir: yer.dataDir, backupDir: yer.backupDir, maxCompanies: 10, now: SAAT, integrityScan: false });
          try {
            await server.app.ledger.snapshots.runPending();
            const api = await server.login();
            const res = await api.put("/api/admin/period-lock", { lockedUntil: hedef, force: true });
            sonuc[sinif][`ret-${hedef || "kaldir"}`] = { status: res.status, body: res.data, kilit: server.app.store.get("SELECT value FROM settings WHERE key = 'ledger.lockedUntil'")?.value };
          } finally { await server.close().catch(() => {}); yer.cleanup(); }
        }
      }
    } finally { d.cleanup(); }
  }
}
writeFileSync(OUT, JSON.stringify(sonuc, null, 1));
console.log("yazıldı", OUT);
