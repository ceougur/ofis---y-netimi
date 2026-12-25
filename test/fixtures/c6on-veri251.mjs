// 2.5.2 Ç6-ÖN — test yardımcısı (test dosyası DEĞİL): BULGU-1 ve eski sürüm sınıf tablosu için veri 2.5.1'in GERÇEK koduyla (etiket v2.5.1; test/guvenilirlik/surumler.mjs
// bootVersion — ayrı kod kopyası, ders 23) API'den üretilir. Kaynak: v2.4.9'un gerçek koduyla üretilmiş Ç6-HESAP fikstürleri (test/fixtures/c6h-v249/<sınıf>-<kilitli|kilitsiz>; kilit
// 30.06.2026, bugün 20.10.2026). 2.5.1 etkin Kural Farkı Düzeltme Fişi varken kilidin fişin düzelttiği günden önceye alınmasını ve kaldırılmasını REDDETMİYORDU (BM-K4A-2 (2); 2.5.2'de
// S-KLDK-1 = A ile 409) — bu yüzden BULGU-1 durumu müşteri verisinde OLABİLİR ve yalnız 2.5.1'in koduyla kurulabilir.
// Adımlar (hepsi v2.5.1'in API'sinden; yanıt kodu ve veri tabanı denetlenir — ders 3): "fis" = Yönetim'in önizlemesi + yazma (POST /api/admin/ledger/rule-diff-correction);
// "kilit:<gün>" = Dönem Kilidi (PUT /api/admin/period-lock, force) — "kilit:" boş = kilidi kaldır. Saat sahte ve sabit (ders 13); lisans servisi yok (ders 30).
import assert from "node:assert/strict";
import { cpSync, copyFileSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { gunzipSync } from "node:zlib";
import { bootVersion, tagsAvailable } from "../guvenilirlik/surumler.mjs";
import { bugunkuAdlarla } from "./hesap-adlari-255.mjs";

process.env.HUKUK_LICENSE_URL ||= "http://127.0.0.1:9";
export const ESKI = "v2.5.1";
export const ESKI_VAR = tagsAvailable([ESKI]);
const DIR = path.join(path.dirname(fileURLToPath(import.meta.url)), "c6h-v249");
const META = JSON.parse(readFileSync(path.join(DIR, "v249.json"), "utf8"));
export const BUGUN = META.today;
export const SAAT = { time: META.now, fixed: true };
const URL = "/api/admin/ledger/rule-diff-correction";
let seq = 0;
const rid = () => `c6on-251-${process.pid}-${String(++seq).padStart(8, "0")}`;
const lockOf = app => app.store.get("SELECT value FROM settings WHERE key = 'ledger.lockedUntil'")?.value || "";

/** Fikstürü yeni geçici klasöre açar. */
function ac(sinif, varyant) {
  const root = mkdtempSync(path.join(tmpdir(), `destekofis-c6on-${sinif}-`));
  const dataDir = path.join(root, "data");
  mkdirSync(dataDir, { recursive: true });
  mkdirSync(path.join(root, "backups"), { recursive: true });
  writeFileSync(path.join(dataDir, "destekofis.sqlite"), gunzipSync(readFileSync(path.join(DIR, `${sinif}-${varyant}.sqlite.gz`))));
  copyFileSync(path.join(DIR, `${sinif}-${varyant}.sirketler.json`), path.join(dataDir, "sirketler.json"));
  return { root, dataDir, backupDir: path.join(root, "backups"), cleanup: () => rmSync(root, { recursive: true, force: true }) };
}

/** 2.5.1'in gerçek koduyla durum kurar. adimlar: ["fis", "kilit:2025-12-31", "fis", "kilit:"] gibi. Dönüş: { dataDir, backupDir, fisler, lock, adimlar, cleanup }. */
export async function kur251(sinif, adimlar = [], { varyant = "kilitli" } = {}) {
  const yer = ac(sinif, varyant);
  const fisler = [];
  const kayit = [];
  const server = await bootVersion(ESKI, { dataDir: yer.dataDir, backupDir: yer.backupDir, maxCompanies: 10, now: SAAT, integrityScan: false });
  try {
    const app = server.app;
    await app.ledger.snapshots.runPending();
    const api = await server.login();
    for (const adim of adimlar) {
      if (adim === "fis") {
        const view = (await api.get(URL)).data;
        assert.equal(view.disabled, false, `2.5.1 ${sinif}: fiş yazılabilir (${view.code} ${view.reason})`);
        const res = await api.post(URL, { requestId: rid(), digest: view.digest, confirm: true });
        assert.equal(res.status, 200, `2.5.1 ${sinif} fiş: ${res.status} ${JSON.stringify(res.data).slice(0, 300)}`);
        const v = res.data.voucher;
        fisler.push({ id: v.id, no: v.noText, date: v.date, lines: v.lines.map(line => ({ account: line.account, sub: line.sub || "", debit: line.debit, credit: line.credit })) });
        kayit.push(`fiş ${v.noText} ${v.date} → 200`);
      } else if (adim.startsWith("kilit:")) {
        const value = adim.slice(6);
        const res = await api.put("/api/admin/period-lock", { lockedUntil: value, force: true });
        assert.equal(res.status, 200, `2.5.1 ${sinif} kilit '${value}': ${res.status} ${JSON.stringify(res.data).slice(0, 300)}`);
        await app.ledger.snapshots.runPending();
        assert.equal(lockOf(app), value, `2.5.1 ${sinif} kilit '${value}' (veri tabanı)`);
        kayit.push(`kilit '${value}' → 200`);
      } else throw new Error(`bilinmeyen adım ${adim}`);
    }
    return { ...yer, sinif, varyant, fisler, lock: lockOf(app), adimlar: kayit };
  } catch (error) {
    yer.cleanup();
    throw error;
  } finally {
    await server.close().catch(() => {});
  }
}

/** Durumun bağımsız kopyası (sunucu kapalıyken). */
export function kopya(durum) {
  const root = mkdtempSync(path.join(tmpdir(), "destekofis-c6on-kopya-"));
  cpSync(durum.dataDir, path.join(root, "data"), { recursive: true });
  cpSync(durum.backupDir, path.join(root, "backups"), { recursive: true });
  return { dataDir: path.join(root, "data"), backupDir: path.join(root, "backups"), cleanup: () => rmSync(root, { recursive: true, force: true }) };
}

const unwrap = res => (res.data && typeof res.data === "object" && "ok" in res.data ? (res.data.ok ? res.data.data : res.data) : res.data);

/** Durumun KOPYASINI verilen sürümle açar, okumaları yapar (her biri { status, data }), kapatır, kopyayı siler. Eski sürümün yanıtında 600 / 602 bugünkü adıyla (hesap-adlari-255). */
export async function oku(surum, durum, okumalar) {
  const yer = kopya(durum);
  const server = await bootVersion(surum, { dataDir: yer.dataDir, backupDir: yer.backupDir, maxCompanies: 10, now: SAAT, integrityScan: false });
  try {
    await server.app.ledger.snapshots.runPending();
    const api = await server.login();
    const out = {};
    for (const [ad, url] of Object.entries(okumalar)) {
      const res = await api.get(url);
      out[ad] = { status: res.status, data: surum === ESKI ? bugunkuAdlarla(unwrap(res)) : unwrap(res) };
    }
    out.$durum = { lock: lockOf(server.app), coverage: server.app.ledger.snapshots.state().coverage || "" };
    return out;
  } finally {
    await server.close().catch(() => {});
    yer.cleanup();
  }
}
