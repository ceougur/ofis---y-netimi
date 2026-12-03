// Ç6-ÖN adım 5 EŞDEĞERLİK: tabanın (t252-c6on-taban; ayrı kopya) ve yeni kodun Gelir Tablosu / Bilanço yanıtları AYNI veride (2.5.1'in gerçek koduyla üretilmiş) bayt bayt.
// Bütün c6h-v249 sınıfları × durumlar (kilitsiz, fişsiz, fiş, BULGU-1, iki fiş, kilit kaldırılmış) × okumalar (GT 2025 / 2026a / 2026 / 2026b / 2026 Ekim; Bilanço 31.12.2025 / 30.06 / 01.07 / 20.10).
// Fark yalnız BULGU-1 hücrelerinde ve yalnız neden / bilgi alanında beklenir; hepsi listelenir.
// Kullanım: node esdeger.mjs <yeni kök> <taban kök> <çıktı.json>
import path from "node:path";
import { writeFileSync } from "node:fs";
import { pathToFileURL } from "node:url";

const [YENI, TABAN, OUT] = [path.resolve(process.argv[2]), path.resolve(process.argv[3]), process.argv[4]];
const { kur251, kopya, SAAT } = await import(pathToFileURL(path.join(YENI, "test/fixtures/c6on-veri251.mjs")).href);
const yeniBoot = (await import(pathToFileURL(path.join(YENI, "test/guvenilirlik/surumler.mjs")).href)).bootVersion;
const tabanBoot = (await import(pathToFileURL(path.join(TABAN, "test/guvenilirlik/surumler.mjs")).href)).bootVersion;
const FS = "/api/workspace/financial-statements";
const OKUMA = {
  gt25: `${FS}/income-statement?from=2025-01-01&to=2025-12-31`, gt26a: `${FS}/income-statement?from=2026-01-01&to=2026-06-30`,
  gt26: `${FS}/income-statement?from=2026-01-01&to=2026-10-20`, gt26b: `${FS}/income-statement?from=2026-07-01&to=2026-10-20`,
  gt26ekim: `${FS}/income-statement?from=2026-10-01&to=2026-10-20`,
  bs1231: `${FS}/balance-sheet?date=2025-12-31`, bs0630: `${FS}/balance-sheet?date=2026-06-30`, bs0701: `${FS}/balance-sheet?date=2026-07-01`, bsNow: `${FS}/balance-sheet?date=2026-10-20`,
};
const unwrap = res => (res.data && typeof res.data === "object" && "ok" in res.data ? (res.data.ok ? res.data.data : res.data) : res.data);
async function oku(boot, durum) {
  const yer = kopya(durum);
  const server = await boot("guncel", { dataDir: yer.dataDir, backupDir: yer.backupDir, maxCompanies: 10, now: SAAT, integrityScan: false });
  try {
    await server.app.ledger.snapshots.runPending();
    const api = await server.login();
    const out = {};
    for (const [k, u] of Object.entries(OKUMA)) {
      const r = await api.get(u);
      out[k] = { status: r.status, data: unwrap(r) };
    }
    return out;
  } finally {
    await server.close().catch(() => {});
    yer.cleanup();
  }
}
const yalniz = out => JSON.stringify({ ...out, kesinDegil: (out?.kesinDegil || []).filter(r => r.kod !== "kural-farki"), bilgi: undefined });
const SINIFLAR = ["bos", "satis-fatura", "alis-fatura", "banka", "kasa", "pos", "stok", "elle-borc-alacak", "cek-senet", "supheli", "taksit", "vergi", "acilis"];
const DURUMLAR = { kilitsiz: ["kilitsiz", []], fissiz: ["kilitli", []], fis: ["kilitli", ["fis"]], "bulgu-1": ["kilitli", ["fis", "kilit:2025-12-31"]], "iki-fis": ["kilitli", ["fis", "kilit:2025-12-31", "fis"]], "kilit-kaldirildi": ["kilitli", ["fis", "kilit:"]] };
const sonuc = { hucre: 0, ayni: 0, fark: [], kurulamadi: [] };
for (const sinif of SINIFLAR) {
  for (const [ad, [varyant, adimlar]] of Object.entries(DURUMLAR)) {
    let d;
    try { d = await kur251(sinif, adimlar, { varyant }); } catch (e) { sonuc.kurulamadi.push(`${sinif} ${ad}: ${String(e.message).split("\n")[0].slice(0, 200)}`); continue; }
    try {
      const [a, b] = [await oku(tabanBoot, d), await oku(yeniBoot, d)];
      for (const k of Object.keys(OKUMA)) {
        sonuc.hucre++;
        const sa = JSON.stringify(a[k]), sb = JSON.stringify(b[k]);
        if (sa === sb) { sonuc.ayni++; continue; }
        sonuc.fark.push({ sinif, durum: ad, okuma: k, yalnizNedenBilgi: yalniz(a[k].data) === yalniz(b[k].data) && a[k].status === b[k].status,
          taban: (a[k].data?.kesinDegil || []).filter(r => r.kod === "kural-farki").map(r => r.ayrinti), yeni: (b[k].data?.kesinDegil || []).filter(r => r.kod === "kural-farki").map(r => r.ayrinti),
          tabanBilgi: a[k].data?.bilgi, yeniBilgi: b[k].data?.bilgi });
      }
    } finally { d.cleanup(); }
  }
}
writeFileSync(OUT, JSON.stringify(sonuc, null, 1));
console.log(`EŞDEĞERLİK: ${sonuc.hucre} hücre, AYNI ${sonuc.ayni}, FARK ${sonuc.fark.length} (yalnız neden/bilgi ${sonuc.fark.filter(x => x.yalnizNedenBilgi).length}), kurulamayan durum ${sonuc.kurulamadi.length}`);
for (const x of sonuc.fark) console.log(`  FARK ${x.sinif} ${x.durum} ${x.okuma} yalnız neden/bilgi=${x.yalnizNedenBilgi} taban ${JSON.stringify(x.taban)} → yeni ${JSON.stringify(x.yeni)}`);
for (const x of sonuc.kurulamadi) console.log(`  KURULAMADI ${x}`);
