// 2.5.2 D4b TUR 2 — devrin TAKASI (docs/devir/D3-D4-TASARIM.md §4.1 adım 8–9, §4.2, §4.9, §4.10; D2 §2 sıra şartı + §12; tasarım notu docs/devir/2.5.2-DEVAM/d4b2-tasarim.md).
//
// Tur 1'in iş parçacığı iki çalışma dosyasını (<şirket>/devir-calisma/<runId>/arsiv.sqlite, yeni-yil.sqlite) üretip değişmezlerini ölçtükten SONRA bu modül onları yerine koyar. Canlı dosya
// yalnız TEK adımda değişir (yeni yıl dosyasının canlının adına taşınması — 002+; ya da 001'de yeniden başlatmada uygulanan hazırlık). Sıra (kesme noktası tablosu tasarım notu §5):
//   002+: (sahipsiz arşiv park) → (8a) arşiv arsiv/<yıl>/'a → (8b) yeni yıl canlının yerine → (8c) arşiv kaydı + yan dosya.
//   001 : HAZIRLIK (geri-yukleme.json + taşınmış yeni yıl dosyası) → (sahipsiz park) → (8a) arşiv → (8c) kayıt; yeni yıl yeniden başlatmada (applyStagedRestore; devir denetimi AÇIK).
// Her kesme noktasında canlı ya ESKİ hâlinde ya YENİ YILDA — ara durum yok: arşiv kaydı yoksa reconcileArchives arşivi ancak canlının devir.years'ı aynı yılı AYNI runId ile taşıyorsa tanır
// (lib/devir/archives.mjs adoptionOf); 001'de hazırlık kayıtla tutmuyorsa uygulanmaz (lib/company-backups.mjs assertDevirConsistent).
// WINDOWS (ders 48): bütün taşımalar moveWithRetry (lib/devir/archive-open.mjs moveIntoPlace deseni — EPERM / EBUSY / EACCES, 6 deneme, artan bekleme, olay döngüsü tutulmaz, her denemeden
// önce koruyucu); silmeler removeWithRetry. Tutamaklar çağıranda kapanır (şirket + arşiv örnekleri closeCompany; ön izleme iş parçacığı sonlandırılır; uygulayıcı iş parçacığı bitmiştir).
// Bu modül şirket dosyasını AÇMAZ (yalnız taşır); kayıt defteri ve hazırlık çağıranın verdiği işlevlerle yazılır (döngüsel içe aktarma yok).
import { existsSync, mkdirSync, renameSync } from "node:fs";
import { rm as rmAsync } from "node:fs/promises";
import path from "node:path";
import { ARCHIVE_ROOT, archiveDirOf, archiveFileOf, archiveSideFile, readArchiveFacts } from "./archives.mjs";
import { WORK_FILES } from "./apply.mjs";
import { renameWithRetry } from "../app-layout.mjs";

export const TRANSIENT_FILE_ERRORS = Object.freeze(["EPERM", "EBUSY", "EACCES"]);
export const MOVE_ATTEMPTS = 6;
/** Arşivden kaldırılan / sahipsiz arşiv klasörlerinin yeri: <şirket>/arsiv/silinen/<zaman>/<yıl>/ (SİLİNMEZ — yalnız taşınır). */
export const ARCHIVE_TRASH_DIR = "silinen";
/** Takasın adımları (kesme noktaları; YALNIZ TEST kancaları bu adlarla). */
export const SWAP_STEPS = Object.freeze(["kapat", "hazirlik", "sahipsiz", "arsiv", "canli", "kayit", "rapor"]);

const defaultSleep = ms => new Promise(resolve => setTimeout(resolve, ms));
/** Dosya işlemleri (testler zorla EPERM üretmek için kendi işlemlerini verir — routes/devir.mjs YALNIZ TEST). */
// Silme ZAMANUYUMSUZ (2.5.2 D4b tur 2 olay döngüsü ölçümü: 001'in iki çalışma dosyasının (≈ 2 × 300 MB) eşzamanlı silinmesi ana iş parçacığını ~280 ms tutuyordu); ad değişimi tek sistem çağrısı.
export const FILE_OPS = Object.freeze({ rename: (from, to) => renameSync(from, to), rm: (target, options) => rmAsync(target, options) });

/**
 * Yeniden denemeli taşıma (moveIntoPlace deseni). guard: her denemeden ÖNCE çağrılır; fırlatırsa (iş iptal / bakım bitti) taşınmaz. Dönüş: deneme sayısı. Kalıcı hata ya da denemeler
 * bitince hata (devirIslem / denemeler alanlarıyla) fırlatır.
 */
export async function moveWithRetry(from, to, { attempts = MOVE_ATTEMPTS, guard = null, ops = FILE_OPS, sleep = defaultSleep, label = "" } = {}) {
  for (let attempt = 1; ; attempt += 1) {
    guard?.();
    try {
      ops.rename(from, to, label);
      return attempt;
    } catch (error) {
      if (attempt >= attempts || !TRANSIENT_FILE_ERRORS.includes(error?.code)) {
        throw Object.assign(error instanceof Error ? error : new Error(String(error)), { devirIslem: label, denemeler: attempt });
      }
    }
    await sleep(100 * attempt);
  }
}

/** Yeniden denemeli silme (dosya ya da klasör; yalnız verilen TAM yol — ders 36). Dönüş: silindi mi. */
export async function removeWithRetry(target, { attempts = MOVE_ATTEMPTS, ops = FILE_OPS, sleep = defaultSleep, label = "" } = {}) {
  for (let attempt = 1; ; attempt += 1) {
    try {
      await ops.rm(target, { recursive: true, force: true }, label);
      return !existsSync(target);
    } catch (error) {
      if (attempt >= attempts || ![...TRANSIENT_FILE_ERRORS, "ENOTEMPTY"].includes(error?.code)) throw Object.assign(error, { devirIslem: label, denemeler: attempt });
    }
    await sleep(100 * attempt);
  }
}

const stampOf = at => String(at || new Date().toISOString()).replace(/[:.]/g, "-");

/**
 * Aynı yılın KAYITSIZ arşiv klasörünü (önceki yarım devirden kalan sahipsiz arşiv) arsiv/silinen/<zaman>/<yıl>/'a TAŞIR — silmez (§4.2). Kayıtlı arşiv buraya hiç gelmez (çağıran
 * denetler; ön denetim "aynı yıl ikinci kez devredilemez"). Dönüş: taşındığı yol ya da null (klasör yok).
 */
export async function parkOrphanArchive({ companyDataDir, year, at, guard = null, ops = FILE_OPS, sleep = defaultSleep }) {
  const dir = archiveDirOf(companyDataDir, year);
  if (!existsSync(dir)) return null;
  let parent = path.join(companyDataDir, ARCHIVE_ROOT, ARCHIVE_TRASH_DIR, stampOf(at));
  for (let n = 2; existsSync(path.join(parent, String(year))); n += 1) parent = path.join(companyDataDir, ARCHIVE_ROOT, ARCHIVE_TRASH_DIR, `${stampOf(at)}-${n}`);
  mkdirSync(parent, { recursive: true });
  const target = path.join(parent, String(year));
  await moveWithRetry(dir, target, { guard, ops, sleep, label: "sahipsiz-arsiv" });
  return target;
}

/** Çalışma dosyaları takasa hazır mı: ikisi de var, yanlarında işlenmemiş günlük (boş olmayan -wal / -journal) yok. Değilse hata (devirNeden "beklenmeyen"). */
export function assertWorkFilesReady(workDir) {
  const files = { arsiv: path.join(workDir, WORK_FILES.arsiv), yeniYil: path.join(workDir, WORK_FILES.yeniYil) };
  for (const [key, file] of Object.entries(files)) {
    if (!existsSync(file)) throw Object.assign(new Error(`devir çalışma dosyası yok (${key})`), { devirNeden: "beklenmeyen" });
    const side = archiveSideFile(file);
    if (side) throw Object.assign(new Error(`devir çalışma dosyasının yanında işlenmemiş günlük var (${key}${side})`), { devirNeden: "beklenmeyen" });
  }
  return files;
}

/** Arşiv kaydı girdisi (D2 §2 alanları). */
export function archiveEntryOf({ year, cutoff, runId, sha256, size, file, by = "", backup = "", ledgerRule = "", at }) {
  // 2.5.2 D4c TUR 2: arşivin donduğu defter kuralı ilk devirde de yazılır (Yenile kural farkında durur — d4c2-tasarim.md §B Y-7).
  return { year: String(year), cutoff, runId, sha256, size, schemaVersion: readArchiveFacts(file)?.schemaVersion || 0, createdAt: at, createdBy: by, backup, ...(ledgerRule ? { ledgerRule } : {}) };
}

const run = async (fn, name) => (typeof fn === "function" ? fn(name) : undefined);

/**
 * 002+ takası (canlı; yeniden başlatma yok). Çağıran: şirket örneğini ve arşiv örneklerini KAPATMIŞ, şirketi meşgul işaretlemiş (yeniden açılmasın), bakım kipini tutuyor.
 * swapIn: (geçici, canlı, { guard, ops }) → Promise — lib/company-backups.mjs swapInRestoredFileAsync. registry: addArchive. step: YALNIZ TEST kesme noktaları (await edilir).
 * Dönüş: { arsiv (yol), sahipsiz (park edildiği yol | null), kayit (girdi), adimlar: [{ ad, deneme }] }.
 */
export async function swapCompany({ companyId, livePath, workDir, companyDataDir, year, entryFields, registry, swapIn, step = null, guard = null, ops = FILE_OPS, sleep = defaultSleep, at }) {
  const files = assertWorkFilesReady(workDir);
  const steps = [];
  if (registry.archiveOf(companyId, year)) throw Object.assign(new Error(`${year} arşivi zaten kayıtlı`), { devirNeden: "beklenmeyen" });
  const parked = await parkOrphanArchive({ companyDataDir, year, at, guard, ops, sleep });
  await run(step, "sahipsiz");
  const archiveFile = archiveFileOf(companyDataDir, year);
  mkdirSync(path.dirname(archiveFile), { recursive: true });
  // (8a) arşiv yerine (kayıtsız → sahipsiz; canlı henüz eski).
  steps.push({ ad: "arsiv", deneme: await moveWithRetry(files.arsiv, archiveFile, { guard, ops, sleep, label: "arsiv-tasi" }) });
  await run(step, "arsiv");
  // (8b) yeni yıl canlının yerine (TEK değişim anı).
  steps.push({ ad: "canli", deneme: await swapIn(files.yeniYil, livePath, { guard, ops, sleep }) });
  await run(step, "canli");
  // (8c) kayıt + yan dosya.
  const entry = registry.addArchive(companyId, archiveEntryOf({ ...entryFields, year, file: archiveFile, at }));
  await run(step, "kayit");
  return { arsiv: archiveFile, sahipsiz: parked, kayit: entry, adimlar: steps };
}

/**
 * 001'in devir hazırlığı AÇILIŞTA uygulanamadıysa (lib/company-backups.mjs applyStagedRestore — kesinti, güncellemenin deneme açılışı, bozuk hazırlık) kaydı GERİ ALIR: bu çalışmanın arşiv
 * kaydı silinir, arşiv klasörü arsiv/silinen/<zaman>/<yıl>/'a taşınır (silinmez) → canlı eski hâlinde, devir yeniden yapılabilir (ara durum yok: K yılı tek dosyada). Açılışta çağrılır (olay
 * döngüsü yok — eşzamanlı, D4-ÖN'ün yeniden denemeli adlandırması). Dönüş: { kayitSilindi, tasindi (yol | null) }.
 */
export function rollbackRootDevirSync({ registry, companyId, companyDataDir, devir, at = new Date().toISOString(), rename = renameWithRetry }) {
  const year = String(devir?.year || "");
  const out = { kayitSilindi: false, tasindi: null };
  if (!/^\d{4}$/.test(year)) return out;
  if (registry.archiveOf(companyId, year)?.runId === devir.runId) {
    registry.removeArchive(companyId, year);
    out.kayitSilindi = true;
  }
  const dir = archiveDirOf(companyDataDir, year);
  const file = archiveFileOf(companyDataDir, year);
  if (existsSync(file) && !registry.archiveOf(companyId, year) && readArchiveFacts(file)?.mark?.runId === devir.runId) {
    let parent = path.join(companyDataDir, ARCHIVE_ROOT, ARCHIVE_TRASH_DIR, stampOf(at));
    for (let n = 2; existsSync(path.join(parent, year)); n += 1) parent = path.join(companyDataDir, ARCHIVE_ROOT, ARCHIVE_TRASH_DIR, `${stampOf(at)}-${n}`);
    mkdirSync(parent, { recursive: true });
    rename(dir, path.join(parent, year));
    out.tasindi = path.join(parent, year);
  }
  return out;
}

/**
 * 001 takası (ortak katman aynı dosyada; yeniden başlatmalı). stage: (yeni yıl dosyası, { devir }) → Promise<iş> — lib/company-backups.mjs stageRootDevir (dosyayı TAŞIR, geri-yukleme.json'u
 * atomik yazar). Sıra: hazırlık → sahipsiz park → arşiv → kayıt (hazırlık yazılamazsa arşiv yerleşmez, kayıt eklenmez). Dönüş: swapCompany gibi + hazirlik (iş).
 */
export async function stageRootSwap({ companyId, workDir, companyDataDir, year, cutoff, runId, entryFields, registry, stage, step = null, guard = null, ops = FILE_OPS, sleep = defaultSleep, at }) {
  const files = assertWorkFilesReady(workDir);
  if (registry.archiveOf(companyId, year)) throw Object.assign(new Error(`${year} arşivi zaten kayıtlı`), { devirNeden: "beklenmeyen" });
  const staged = await stage(files.yeniYil, { devir: { runId, year: String(year), cutoff }, guard, ops, sleep });
  await run(step, "hazirlik");
  const parked = await parkOrphanArchive({ companyDataDir, year, at, guard, ops, sleep });
  await run(step, "sahipsiz");
  const archiveFile = archiveFileOf(companyDataDir, year);
  mkdirSync(path.dirname(archiveFile), { recursive: true });
  const steps = [{ ad: "arsiv", deneme: await moveWithRetry(files.arsiv, archiveFile, { guard, ops, sleep, label: "arsiv-tasi" }) }];
  await run(step, "arsiv");
  const entry = registry.addArchive(companyId, archiveEntryOf({ ...entryFields, year, file: archiveFile, at }));
  await run(step, "kayit");
  return { arsiv: archiveFile, sahipsiz: parked, kayit: entry, hazirlik: staged, adimlar: steps };
}
