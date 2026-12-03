// 2.5.2 D4c TUR 1 — Devri Geri Al testlerinin ortak yardımcıları (docs/devir/2.5.2-DEVAM/d4c1-tasarim.md). Veri programın KENDİ API'sinden (ders 17): D4b tur 2'nin takasa uygun senaryosu
// (kasa, stok, K'de sıfır bakiyeli cari — tek borç sırasına bağlı fark yok; BM-D4B2-1) programın kendi devriyle devredilir, sonra Geri Al uçlarıyla geri alınır. Sayılar veri tabanından (canlı
// dosya, arsiv/, arsiv/silinen/, kayıt defteri, devir.years, yedek listesi) ve yanıt gövdesinden (ders 3).
import assert from "node:assert/strict";
import { existsSync, readdirSync } from "node:fs";
import path from "node:path";
import { DatabaseSync } from "node:sqlite";
import { ADMIN_PASSWORD } from "../helpers.mjs";
import { ROOT, YEAR, at, must } from "./devir-d4b2-ortak.mjs";

export { ADMIN_PASSWORD };
export const companyLabelOf = (side, id) => side.server.app.companies.get(id);
export const dataDirOf = (side, id) => side.server.app.companies.dirsOf(side.server.app.companies.get(id)).dataDir;
export const liveOf = (side, id) => path.join(dataDirOf(side, id), "destekofis.sqlite");

/** Ön bilgi (yalnız okur). */
export const onBilgi = (api, company = ROOT) => api.get(`/api/admin/devir/geri-al/on-bilgi?company=${encodeURIComponent(company)}`);
/** Geri Al başlatır (yanıt döner). body: confirm / onay / password / gerekce / kayitSayisi geçersiz kılınabilir. */
export function startGeriAl(api, { company = ROOT, code = "001", ...body } = {}) {
  return api.post("/api/admin/devir/geri-al", { company, confirm: code, onay: "GERİ AL", password: ADMIN_PASSWORD, gerekce: "Aralık faturası eksik girilmişti", ...body });
}
export async function waitUndo(api, id, until = job => job.state !== "running") {
  for (let i = 0; i < 12000; i += 1) {
    const job = (await api.get(`/api/admin/devir/geri-al/${id}`)).data;
    if (until(job)) return job;
    await new Promise(resolve => setTimeout(resolve, 25));
  }
  throw new Error("geri alma işi süresi doldu");
}
/** Ön bilgi + Geri Al (ikinci onay ön bilginin sayısıyla) + bitiş. */
export async function geriAl(api, { company = ROOT, code = "001", ...body } = {}) {
  const info = await must("ön bilgi", onBilgi(api, company));
  assert.deepEqual(info.nedenler, [], `ön bilgi durduran neden: ${JSON.stringify(info.nedenler).slice(0, 800)}`);
  const started = await startGeriAl(api, { company, code, kayitSayisi: info.sonrakiKayit?.toplam ?? 0, ...body });
  assert.equal(started.status, 200, `geri al: ${started.status} ${JSON.stringify(started.data).slice(0, 800)}`);
  return { info, job: await waitUndo(api, started.data.id) };
}

/** Dosyanın tablo tablo satır sayıları ve para toplamları (karşılaştırma için; hariç: ortak katman / iz / ayar / oturum). */
const SKIP = new Set(["settings", "audit_events", "sessions", "users", "roles", "mobile_access", "mobile_codes", "mobile_devices", "mobile_sessions", "integrity_log", "backup_meta", "edoc_usage_defter", "sqlite_sequence", "request_keys"]);
const MONEY = { cash_entries: "amount", account_entries: "amount", stock_moves: "amount", plan_entries: "amount", payments: "amount", cheque_events: "amount" };
export function tablesOf(file) {
  const db = new DatabaseSync(file, { readOnly: true });
  try {
    const out = {};
    for (const { name } of db.prepare("SELECT name FROM sqlite_master WHERE type = 'table' AND name NOT LIKE 'sqlite_%' ORDER BY name").all()) {
      if (SKIP.has(name) || name.startsWith("ledger_snapshot")) continue;
      out[name] = Number(db.prepare(`SELECT COUNT(*) AS n FROM "${name}"`).get().n);
      if (MONEY[name]) out[`${name}.toplam`] = Number(db.prepare(`SELECT COALESCE(SUM(${MONEY[name]}), 0) AS s FROM "${name}"`).get().s);
    }
    return out;
  } finally {
    db.close();
  }
}
/** arsiv/silinen/ altındaki taşınmış arşiv klasörleri (yıl klasörü yolları). */
export function trashedArchives(dataDir, year = YEAR) {
  const root = path.join(dataDir, "arsiv", "silinen");
  if (!existsSync(root)) return [];
  return readdirSync(root).map(stamp => path.join(root, stamp, String(year))).filter(dir => existsSync(dir));
}
export const devirBackupsOf = async (api, company) => (await must("devir yedekleri", api.get("/api/admin/devir/backups"))).backups.filter(item => item.companyId === company);
export { at, must };
