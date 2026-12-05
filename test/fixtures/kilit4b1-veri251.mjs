// 2.5.2 KİLİT TUR 4b-1 — test yardımcısı (test dosyası DEĞİL): 2.5.1'in GERÇEK koduyla (etiket v2.5.1; test/guvenilirlik/surumler.mjs bootVersion — ayrı kod kopyası, ders 23)
// üretilen kilit / Kural Farkı Düzeltme Fişi durumları. Kaynak: programın ürettiği v2.4.9 fikstürü surum-2.4.9-s127 (kilit 31.12.2025). 2.5.1'in kilit ucunda etkin fiş varken geri alma
// reddedilmiyordu (BM-K4A-2 (2): kilit paketi 2.5.1'de yoktu) — bu yüzden "fiş etkin, kilit fişin düzelttiği günden önce" durumu müşteri verisinde OLABİLİR.
// Adımlar (hepsi v2.5.1'in API'sinden; yanıt kodu denetlenir — ders 3):
//   F1: kilit 31.12.2025'te Kural Farkı Düzeltme Fişi (01.01.2026; düzelttiği gün 31.12.2025)
//   F2 (iki fişte): kilit 31.10.2025'e geri → kalan fark → fiş (01.11.2025; düzelttiği gün 31.10.2025)
//   son: kilit istenen güne (ileri / geri — 2.5.1'de ikisi de 200).
// Dönüş: { dataDir, backupDir, today, fisler: [{ id, no, date, totalMinor }], lock, cleanup }. Saat sahte ve sabit (ders 13); lisans servisi yok (ders 30).
import assert from "node:assert/strict";
import { cpSync, mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { bootVersion, tagsAvailable } from "../guvenilirlik/surumler.mjs";
import { readFixture, unpackFixture } from "../guvenilirlik/fikstur.mjs";

process.env.HUKUK_LICENSE_URL ||= "http://127.0.0.1:9";
export const ESKI = "v2.5.1";
export const ESKI_VAR = tagsAvailable([ESKI]);
const FIXTURE = "surum-2.4.9-s127";
const URL = "/api/admin/ledger/rule-diff-correction";
let seq = 0;
const rid = () => `k4b1-251-${process.pid}-${String(++seq).padStart(8, "0")}`;

export function fiksturGunu() {
  const meta = readFixture(FIXTURE);
  return meta.oncesi?.today || String(meta.now || "").slice(0, 10);
}
export const saatOf = today => ({ time: `${today}T12:00:00+03:00`, fixed: true });

/**
 * 2.5.1'in gerçek koduyla durum kurar: fisSayisi 1 ya da 2; kilit = son kilit günü.
 * 2.5.2 KİLİT TUR 4b-2 (BM-DKK4B1-1 (1) — "aynı günü düzelten iki fiş"): ayniGun = true → F1'den sonra 2.5.1'de kilit KALDIRILIR ve 31.12.2025'e yeniden konur; 2.5.1'in ön izlemesi
 * (BM-SONDA-K1) 01.01.2026 tarihli İKİNCİ fişi önerir ve yazılır → iki etkin fiş AYNI günü (31.12.2025) düzeltir. 2.5.1 müşterisinin verisinde olabilir (2.5.1 kilit kaldırmayı
 * reddetmiyordu).
 */
export async function kur251({ fisSayisi, kilit, ayniGun = false }) {
  const today = fiksturGunu();
  const fixture = unpackFixture(FIXTURE);
  const server = await bootVersion(ESKI, { dataDir: fixture.dataDir, backupDir: fixture.backupDir, maxCompanies: 10, now: saatOf(today), integrityScan: false });
  const fisler = [];
  try {
    const app = server.app;
    await app.ledger.snapshots.runPending();
    const api = await server.login();
    const lockOf = () => app.store.get("SELECT value FROM settings WHERE key = 'ledger.lockedUntil'")?.value || "";
    const lock = async value => {
      const res = await api.put("/api/admin/period-lock", { lockedUntil: value, force: true });
      assert.equal(res.status, 200, `2.5.1 kilit ${value}: ${res.status} ${JSON.stringify(res.data).slice(0, 300)}`);
      await app.ledger.snapshots.runPending();
      assert.equal(lockOf(), value, `2.5.1 kilit ${value} (veri tabanı)`);
    };
    const post = async () => {
      const view = (await api.get(URL)).data;
      assert.equal(view.disabled, false, `2.5.1 fiş yazılabilir (${view.code} ${view.reason})`);
      const res = await api.post(URL, { requestId: rid(), digest: view.digest, confirm: true });
      assert.equal(res.status, 200, `2.5.1 fiş: ${JSON.stringify(res.data).slice(0, 300)}`);
      const voucher = res.data.voucher;
      fisler.push({ id: voucher.id, no: voucher.noText, date: voucher.date, totalMinor: voucher.lines.reduce((sum, line) => sum + line.debit, 0) });
    };
    assert.equal(lockOf(), "2025-12-31", "fikstür kilidi 31.12.2025");
    await post();
    if (ayniGun) {
      await lock("");
      await lock("2025-12-31");
      await post();
    }
    if (fisSayisi === 2) {
      await lock("2025-10-31");
      await post();
    }
    if (lockOf() !== kilit) await lock(kilit);
  } finally {
    await server.close().catch(() => {});
  }
  return { dataDir: fixture.dataDir, backupDir: fixture.backupDir, root: fixture.root, today, fisler, lock: kilit, cleanup: fixture.cleanup };
}

/** Durumun bağımsız kopyası (sunucu kapalıyken; her hücre kendi kopyasında). */
export function kopya(durum) {
  const root = mkdtempSync(path.join(tmpdir(), "destekofis-k4b1-hucre-"));
  cpSync(durum.dataDir, path.join(root, "data"), { recursive: true });
  cpSync(durum.backupDir, path.join(root, "backups"), { recursive: true });
  return { dataDir: path.join(root, "data"), backupDir: path.join(root, "backups"), cleanup: () => rmSync(root, { recursive: true, force: true }) };
}
