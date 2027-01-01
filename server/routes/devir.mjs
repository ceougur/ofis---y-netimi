// 2.5.0 D2 — devir altyapısının yönetim uçları (docs/devir/D2-ALTYAPI-TASARIM.md §8). Ortak katmanda (server/app.mjs HUB_ONLY: admin/devir, admin/maintenance);
// hepsi system.manage ister ve kullanıcının görebildiği şirketlerle sınırlıdır. Devri yapan uçlar (ön izleme, başlat, yenile, geri al) D3–D4'ün işi; burada:
//   GET  /api/admin/devir/archives          arşiv kayıtları + dosya durumu (özet hesaplanmaz) + sahipsiz arşiv klasörleri
//   POST /api/admin/devir/archives/verify   { company, year } — arşiv dosyasının bütünlük özeti (akışla; okuma işi)
//   GET  /api/admin/devir/backups           kalıcı devir yedekleri (Yönetim → Yedekler → Devir Yedekleri)
//   POST /api/admin/devir/backups/verify    { company, name } — devir yedeğinin her dosyası bildirgesiyle aynı mı
//   GET  /api/admin/maintenance             bakım kipindeki şirketler + önceki çalışmada yarıda kalan kip
// 2.5.1 D3 — devir ÖN İZLEMESİ (yalnız okuma; yazan uç YOK — D4; docs/devir/D3-D4-TASARIM.md §3.9):
//   POST /api/admin/devir/preview           { company, cutoff (YYYY-12-31), option ("borc-alacak" | "sadece-bakiye") } → { id, state } — iş parçacığında başlar; aynı şirkette
//                                           süren ön izleme varsa YENİSİ açılmaz, sürenin kimliği döner (joined: true)
//   GET  /api/admin/devir/preview/:id       { id, company, state (running | done | failed), asama, result? { plan, onDenetim, rapor, zamanlama }, stale, error? } — sonuç iş parçacığında
//                                           JSON'a çevrilmiş metin olarak eklenir (ana iş parçacığında büyük nesne yok)
//   GET  /api/admin/devir/preview/:id/report.pdf | report.xlsx   Devir Raporu (ekran = PDF = Excel; aynı satırlar)
// 2.5.2 D4b TUR 1 — devri UYGULAYAN kodun KURU KOŞUSU (kopyada üret → doğrula; TAKAS YOK — D4b TUR 2; docs/devir/2.5.2-DEVAM/d4b1-tasarim.md):
//   POST /api/admin/devir/uygula-dene      { company, cutoff, option, previewId } → { id, state } — ön izleme ŞART (bitmiş, aynı şirket / K / seçenek; DURDURUR maddesi yoksa); şirket
//                                           açılır → bakım kipi → kalıcı devir yedeği → boş alan → iş parçacığında iki çalışma dosyası (arşiv, yeni yıl) + değişmezler. Canlı dosya DEĞİŞMEZ.
//                                           Kurulumda aynı anda tek devir (409 devir-suruyor); bakımdaki şirket 409 bakimda.
//   GET  /api/admin/devir/uygula-dene/:id  { id, company, state (running | done | stopped), asama, runId, canli { once, sonra, ayni }, sonuc?, nedenler? (DEVİR NEDEN DURDU), calismaSilindi? }
// 2.5.2 D4c TUR 1 — DEVRİ GERİ AL (yalnız yönetici, yalnız SON devir; ekran YOK — D5; tasarım notu docs/devir/2.5.2-DEVAM/d4c1-tasarim.md):
//   GET  /api/admin/devir/geri-al/on-bilgi?company=  geri alınacak devir, devir öncesi yedeğin durumu, "devirden sonra girilen kayıt" sayımı, durduran nedenler (YALNIZ OKUR)
//   POST /api/admin/devir/geri-al          { company, year?, confirm (şirket kodu), onay ("GERİ AL"), password, gerekce, kayitSayisi } → { id, state }
//   GET  /api/admin/devir/geri-al/:id      { id, company, yil, state (running | done | stopped), asama, yedek, kaynak, sonrakiKayit, sonuc?, nedenler?, uyarilar? }
import { copyFileSync, existsSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import path from "node:path";
import { Worker } from "node:worker_threads";
import { randomUUID } from "node:crypto";
import { HttpError, ok, readJson, sendBody, sendBuffer, text } from "../lib/http.mjs";
import { createReportHeader } from "../lib/report-header.mjs";
import { reportFileBase } from "../lib/report-files.mjs";
import { ROOT_COMPANY_ID } from "../lib/companies.mjs";
import { resolveDbPath } from "../lib/db-path.mjs";
import { checkCutoff, DEVIR_OPTIONS } from "../lib/devir/plan.mjs";
import { devirReportPdf, devirReportXlsx, readableStoredReport, withStopReasons } from "../lib/devir/report.mjs";
import { canUser } from "../lib/permissions.mjs";
import { runPreview } from "../lib/devir/plan-worker.mjs";
import { bakimKapisiIletisi, beklenmeyenHataIletisi, degismezFarklari, devirIletisi, devirTakasIletisi, devirUygulamaIletisi, DEVIR_TARGETS, onIzlemeBayatIletisi, onIzlemeReddiIletisi } from "../lib/devir/iletiler.mjs";
import { CHART } from "../lib/general-ledger.mjs";
import { devirVeriSurumu } from "../lib/devir/plan-reader.mjs";
import { posKarsilanmayan, tersKayitKSonrasiIletisi, tersKayitKSonrasiOlgusu, yenileAdimi } from "../lib/devir/preflight.mjs";
import { cleanStaleWork, dataFileBytes, checkFreeSpace, isDiskFull, isRunId, newRunId, ROOT_SWAP_SPACE_FACTOR, SPACE_FACTOR, workDirOf } from "../lib/devir/apply.mjs";
import { hashFile } from "../lib/devir/archives.mjs";
import { archiveDirOf, archiveFileOf, archiveKey, readArchiveFacts, readDevirYears, validYear } from "../lib/devir/archives.mjs";
import { FILE_OPS, TRANSIENT_FILE_ERRORS, moveWithRetry, parkOrphanArchive, removeWithRetry, stageRootSwap, swapCompany } from "../lib/devir/swap.mjs";
import { swapInRestoredFileAsync } from "../lib/company-backups.mjs";
import { createAudit } from "../lib/audit.mjs";
import { createStore, openDatabase } from "../lib/db.mjs";
import { LATEST_VERSION } from "../lib/migrations.mjs";
import { commitPendingMigration, migrateWorkCopy, verifyArchive } from "../lib/devir/archive-open.mjs";
import { devirBackupRoot, devirBackupTitle, verifyDevirBackup } from "../lib/devir/devir-backups.mjs";
// 2.5.2 D4c tur 1 — Devri Geri Al.
import { devirGeriAlIletisi } from "../lib/devir/iletiler.mjs";
import { verifyPassword } from "../lib/passwords.mjs";
import { assertDevirConsistent } from "../lib/company-backups.mjs";
import { checkDevirBackup, devirYearsOrNull, fileBytes, finishUndo, isUndoId, liveStateOf, newUndoId, pickDevirBackup, removeUndoJournal, resolveUndoJournalSync, runChainOf, undoTargetOf, undoWordOk, UNDO_CONFIRM_WORD, writeUndoJournal, writeUndoTrace } from "../lib/devir/undo.mjs";
// 2.5.2 D4c TUR 2 — Devri Yenile.
import { devirYenileDurmaIletileri, devirYenileIletisi } from "../lib/devir/iletiler.mjs";
import { DEVIR_SOURCE_FILE, RENEW_TIMEOUT_MS, RENEW_WARNING, cardsBeforeCancel, needsSecondConfirm, newRenewId, reasonOk, removeRenewJournal, resolveRenewJournalSync, writeRenewJournal } from "../lib/devir/renew.mjs";
import { LEDGER_RULE_VERSION } from "../lib/general-ledger.mjs";
import { isIsoDate, LOCK_KEY } from "../lib/period.mjs";
import { ARCHIVE_ROOT } from "../lib/devir/archives.mjs";
import { ARCHIVE_TRASH_DIR } from "../lib/devir/swap.mjs";

const BACKUP_DIR_NAME = /^\d{4}-\d{2}-\d{2}T\d{2}-\d{2}-\d{2}-\d{3}Z-[a-z0-9-]+$/;

const PREVIEW_ENTRY = new URL("../lib/devir/plan-worker.mjs", import.meta.url);
const PREVIEW_KEEP = 8;
const PREVIEW_TIMEOUT_MS = 30 * 60_000;
const APPLY_ENTRY = new URL("../lib/devir/devir-worker.mjs", import.meta.url);
const APPLY_TIMEOUT_MS = 90 * 60_000;
/**
 * YALNIZ TEST (2.5.2 D4b tur 1; tasarım notu §5): kesme noktaları ve disk dolu benzetimi. kes: aşama (kip | yedek | alan | kopya | plan | arsiv | yeni-yil | degismez) — o noktada iş
 * durur (iş parçacığında süreç ölümü benzetimi); diskDolu: aşama (kopya | plan | arsiv | budama | yeni-yil; Yenile'de oturum-kopyasi) — SQLITE_FULL; bosBayt: boş alan denetiminin gördüğü bayt; boz: "kasa" | "arsiv" | "bag"
 * (değişmez denetiminin dişi). Üretimde boş; testler aynı süreçteki sunucu için yazar ve sonra temizler.
 */
export const __devirUygulamaTest = { kes: "", diskDolu: "", bosBayt: null, boz: "", takasKes: "", takasOl: "", kilitli: null, izle: null, geriAlKes: "", geriAlOl: "", yenileSure: 0 };
// 2.5.2 D4c tur 1 YALNIZ TEST: geriAlKes — Devri Geri Al'ın adımında (lib/devir/undo.mjs UNDO_STEPS) hata (aynı süreç); geriAlOl — o adımda iş DURUR, temizlik çalışmaz (süreç ölümü benzetimi);
// kilitli ve bosBayt Geri Al'da da kullanılır (kilitli: islem "canli-takas" | "sahipsiz-arsiv" | "hazirlik-tasi").
// 2.5.2 D4b tur 2 YALNIZ TEST: takasKes — takasın adımında (lib/devir/swap.mjs SWAP_STEPS) hata (aynı süreç); takasOl — o adımda iş DURUR, temizlik çalışmaz (süreç ölümü benzetimi);
// kilitli — { islem (taşımanın etiketi), kez } zorla EPERM; izle — (aşama) aşama geçişlerini bildirir (hız ölçümü).
// 2.5.2 D4a TUR 6 (İş 6; BM-D4A3-1 (4)): ölçüm şartı atlama kancası (olcumSartAtla) KALDIRILDI — 100 bin eğitim verisinde takaslı devir şartla biter; takas şartı, ön denetimin DURDURUR
// maddeleri ve başlatma redleri hiçbir yoldan atlanmaz.
/** Devir Raporu'nun kalıcı yeri: arsiv/<yıl>/devir-raporu.json (tasarım §4.1 adım 9). */
export const DEVIR_REPORT_FILE = "devir-raporu.json";
// Takas şartı (tasarım notu §2): açılışı bu sürümde yazılamayan PARA kalemleri (apply.mjs writeOpenings "yazilmadi"). Arşiv başvurusu para değildir.
const UNWRITTEN_MONEY = Object.freeze({ vergi: "KDV ve Vergi Açılışı", "diger-alt-defter": "Öbür Alt Defter Açılışı", banka: "Banka Hesabı Açılışı (Döviz ya da Bulunamayan Hesap)", "banka-atanmamis": "Hesabı Atanmamış Banka Bakiyesi", pos: "Bekleyen POS Tahsilatı" });
export function unwrittenMoney(list) {
  const byType = new Map();
  for (const row of list || []) {
    if (!Object.hasOwn(UNWRITTEN_MONEY, row?.tur)) continue;
    const acc = byType.get(row.tur) || { tur: row.tur, ad: UNWRITTEN_MONEY[row.tur], adet: 0, minor: 0 };
    acc.adet += Number(row.adet) || 1;
    acc.minor += Math.abs(Number(row.minor) || 0);
    byType.set(row.tur, acc);
  }
  return [...byType.values()];
}

/** Uygulayıcı iş parçacığı: workerData → sonuç metni (JSON). Hata: devirNeden alanlı Error ya da beklenmeyen hata. Kesinti (iş parçacığı sonuçsuz kapandı) → devirNeden "kesinti". */
export function runApplyWorker(data, { onProgress = () => {}, onReport = () => {}, timeoutMs = APPLY_TIMEOUT_MS } = {}) {
  return new Promise((resolve, reject) => {
    let settled = false;
    const worker = new Worker(APPLY_ENTRY, { workerData: { ...data, devirUygula: true }, name: "destekofis-devir-uygula" });
    worker.unref();
    const finish = (error, value) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      if (error) reject(error);
      else resolve(value);
      worker.terminate().catch(() => {});
    };
    const timer = setTimeout(() => finish(Object.assign(new Error("devir zamanında bitmedi"), { devirNeden: "kesinti" })), timeoutMs);
    timer.unref?.();
    worker.on("message", message => {
      if (message?.type === "progress") return onProgress(message.asama);
      if (message?.ok) {
        // 2.5.2 D4b tur 2: Devir Raporu (plan ↔ ölçüm) iş parçacığında METNE çevrilmiş gelir; ana iş parçacığı ayrıştırmadan arşiv klasörüne yazar.
        if (message.raporJson) onReport(message.raporJson);
        return finish(null, message.json);
      }
      if (message?.neden) return finish(Object.assign(new Error(message.message || message.neden.kod), { devirNeden: message.neden.kod, ayrinti: message.neden.ayrinti }));
      return finish(Object.assign(new Error(message?.message || "devir başarısız"), { stack: message?.stack || "" }));
    });
    worker.once("error", error => finish(error instanceof Error ? error : new Error(String(error))));
    // Sonuçsuz kapanış = kesinti (süreç ölümü benzetimi; temizlik ana iş parçacığında).
    worker.once("exit", code => finish(Object.assign(new Error(`devir iş parçacığı kapandı (kod ${code})`), { devirNeden: "kesinti" })));
  });
}
/** Canlı dosyanın bayt bayt özeti: ana dosya + -wal (varsa). */
async function liveDigest(file) {
  const main = await hashFile(file);
  const wal = existsSync(`${file}-wal`) ? await hashFile(`${file}-wal`) : "";
  return wal ? `${main}:${wal}` : main;
}

/** Ön izleme iş parçacığı: { dbPath, time, job } → sonuç; onProgress(aşama). Hata: HttpError (aynı durum kodu) ya da 500. */
export function runPreviewWorker(data, { onProgress = () => {}, timeoutMs = PREVIEW_TIMEOUT_MS } = {}) {
  let worker = null;
  const promise = new Promise((resolve, reject) => {
    let settled = false;
    worker = new Worker(PREVIEW_ENTRY, { workerData: { ...data, devirPreview: true }, name: "destekofis-devir-on-izleme" });
    worker.unref();
    const finish = (error, value) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      if (error) reject(error);
      else resolve(value);
      worker.terminate().catch(() => {});
    };
    const timer = setTimeout(() => finish(new Error("devir ön izlemesi zamanında bitmedi")), timeoutMs);
    timer.unref?.();
    worker.on("message", message => {
      if (message?.type === "progress") return onProgress(message.asama);
      if (message?.ok) return finish(null, { json: message.json, raporJson: message.raporJson });
      if (message && message.status && message.status < 500) return finish(new HttpError(message.status, message.message, { code: message.code }));
      return finish(Object.assign(new Error(message?.message || "devir ön izlemesi başarısız"), { stack: message?.stack || "" }));
    });
    worker.once("error", error => finish(error instanceof Error ? error : new Error(String(error))));
    worker.once("exit", code => finish(new Error(`devir ön izleme iş parçacığı kapandı (kod ${code})`)));
  });
  return { promise, terminate: () => worker?.terminate().catch(() => {}) };
}

export function registerDevirRoutes(router, { auth, companies, backups, maintenance, archiveView, archiveCache, appFor = null, now = null, log = null, busyCompanies = null, closeCompany = null, requestRestart = null, store = null, stagedRestore = null, closeRenewSession = null, restoreRenewLock = null, cancelRenewInvoices = null, whatsapp = null }) {
  const companyFor = (admin, id) => {
    const company = companies.get(text(id));
    if (!company || !companies.canAccess(admin, company.id)) throw new HttpError(404, "Şirket bulunamadı ya da bu şirketi görme yetkiniz yok.");
    return company;
  };

  router.get("/api/admin/devir/archives", async ({ req, res }) => {
    const admin = auth.requirePermission(req, "system.manage");
    const visible = backups.accessible(admin);
    const ids = new Set(visible.map(company => company.id));
    // 2.5.2 D4c TUR 3 (İş 1 — DURUM YANITI; D5 TUR 2'nin Devri Yenile düğmesi): arşiv satırı başına yenile { mumkun, durum, neden } + son 001 yenileme hazırlığının açılış sonucu (sonYenile).
    const liveYears = new Map();
    const yearsOf = company => {
      if (!liveYears.has(company.id)) liveYears.set(company.id, devirYearsOrNull(resolveDbPath(companies.dirsOf(company).dataDir)) || []);
      return liveYears.get(company.id);
    };
    ok(res, {
      archives: visible.flatMap(company => archiveView(company).map(row => ({ ...row, yenile: renewStatusOf(company, row, yearsOf) }))),
      orphans: companies.orphanArchives().filter(item => ids.has(item.companyId)),
      sonYenile: lastRootRenew(),
    });
  });
  // Yenilenebilir mi + neden (POST /yenile'nin ucuz ön koşulları — taban yedeğinin özeti / şema denetimi POST'ta). durum: hazir | suruyor (bu şirkette açık oturum ya da iş; is = iş kimliği) |
  // yeniden-baslatma-bekliyor (001: hazırlandı, program yeniden başlatılınca uygulanacak) | engel. neden: dört alanlı ileti (hazırda null).
  function renewStatusOf(company, row, yearsOf) {
    const label = `${company.code} · ${company.name}`;
    const no = (durum, neden, extra = {}) => ({ mumkun: false, durum, neden, ...extra });
    // 2.5.3 P3a (B 224): hangi işlem bekliyor (devir / devri-geri-al / devri-yenile) — ekran durum bandını o işlemin adıyla yazar (iletinin metni AYNEN).
    if (restartPending.has(company.id)) return no("yeniden-baslatma-bekliyor", devirYenileIletisi("yeniden-baslatma-bekliyor", { sirket: label, bekleyen: restartPending.get(company.id)?.reason || "devir" }), { bekleyen: restartPending.get(company.id)?.reason || "devir" });
    if (devirIsi) {
      const own = devirIsi.companyId === company.id && renews.get(devirIsi.id) === devirIsi;
      return no(own ? "suruyor" : "engel", devirYenileIletisi("devir-suruyor", { sirket: devirIsi.label }), own ? { is: devirIsi.id } : {});
    }
    if (company.id === ROOT_COMPANY_ID && backups.pendingRestore?.()) return no("engel", devirYenileIletisi("bekleyen-hazirlik"));
    if (maintenance?.has?.(company.id)) return no("engel", devirUygulamaIletisi("bakimda", { sirket: label }));
    const picked = undoTargetOf({ archives: companies.archivesOf?.(company.id) || [], liveYears: yearsOf(company), year: String(row.year) });
    if (!picked.entry) return no("engel", devirYenileIletisi(picked.kod, picked.ayrinti));
    if ((picked.entry.ledgerRule || LEDGER_RULE_VERSION) !== LEDGER_RULE_VERSION) return no("engel", devirYenileIletisi("kural-farki", { yil: String(row.year) }));
    return { mumkun: true, durum: "hazir", neden: null };
  }
  // 001'in son yenileme hazırlığının açılış sonucu (app.mjs devir.lastSwap, yenile: true): { ok, yil, an, calisma, ileti? } ya da null.
  function lastRootRenew() {
    try {
      const value = JSON.parse(store?.setting?.("devir.lastSwap", "") || "null");
      return value?.yenile ? { ok: Boolean(value.ok), yil: String(value.year || ""), an: String(value.at || ""), calisma: String(value.runId || ""), ...(value.ileti ? { ileti: value.ileti } : {}) } : null;
    } catch {
      return null;
    }
  }

  // 2.5.2 D4c TUR 2 (D (1); d5-rapor §11-1): YÖNETİCİ OLMAYAN kullanıcıya arşiv bilgisi (şirket seçicideki arşiv satırları ve 'Bu dönem arşivde' notu) — yalnız okuma; yalnız
  // görebildiği şirketler; dosya yolu / özet / doğrulama ayrıntısı YOK. Yazma yetkisi doğurmaz (arşiv örneği yazmayı her durumda reddeder).
  router.get("/api/admin/devir/arsiv-bilgi", async ({ req, res }) => {
    const user = auth.requireUser(req);
    const rows = [];
    for (const company of companies.list?.() || []) {
      if (!companies.canAccess(user, company.id)) continue;
      for (const entry of companies.archivesOf(company.id)) {
        rows.push({ companyId: company.id, companyLabel: `${company.code} · ${company.name}`, year: String(entry.year), cutoff: entry.cutoff || "", createdAt: entry.createdAt || "", renewedAt: entry.renewedAt || "", readOnly: true });
      }
    }
    ok(res, { archives: rows });
  });

  // 2.5.2 D4c TUR 2 (D (3); d5-rapor §11-3): UYGULANMIŞ devrin ölçülmüş Devir Raporu (arsiv/<yıl>/devir-raporu.json — takasın yazdığı; Yenile'de yenisi, öncekiler adıyla saklı) —
  // sayfa yenilenince Sonuç ekranı raporu buradan okur (ön izleme işi bellekten düşse de). Ekran / PDF / Excel aynı veriden. + son Devri Geri Al bilgisi.
  const appliedReportOf = (admin, url) => {
    const company = companyFor(admin, url.searchParams.get("company"));
    const entries = companies.archivesOf(company.id);
    const year = text(url.searchParams.get("year")) || String(entries.at(-1)?.year || "");
    if (!validYear(year) || !companies.archiveOf(company.id, year)) {
      throw refuse(404, devirIletisi({ kod: "devir-rapor-yok", baslik: "Devir Raporu Bulunamadı", neOldu: `${year ? `${year} devri` : "Bu şirketin devri"} uygulanmamış`, neden: "Devir Raporu yalnız uygulanmış devir için saklanır", neYapmali: ["Yıl Sonu Devri'nden devri uygulayın ya da arşiv yılını seçin"], nereye: DEVIR_TARGETS.yilSonuDevri, guvence: "Verileriniz değişmedi" }));
    }
    const dir = archiveDirOf(companies.dirsOf(company).dataDir, year);
    let data = null;
    try {
      data = JSON.parse(readFileSync(path.join(dir, DEVIR_REPORT_FILE), "utf8"));
    } catch {
      throw refuse(404, devirIletisi({ kod: "devir-rapor-okunamadi", baslik: "Devir Raporu Okunamadı", neOldu: `${year} devrinin raporu arşiv klasöründe bulunamadı ya da okunamadı`, neden: "Rapor dosyası taşınmış ya da bozulmuş olabilir; devrin sayıları arşivde ve yeni yılda duruyor", neYapmali: ["Arşivi Doğrula'yı çalıştırın", "Sorun sürerse destek ekibine iletin"], nereye: DEVIR_TARGETS.yilSonuDevri, guvence: "Verileriniz değişmedi" }));
    }
    const onceki = readdirSync(dir).filter(name => /^devir-raporu-devir-\d{4}-[a-z0-9-]+\.json$/.test(name)).sort();
    // 2.5.3 DZ1 (K1): eski sürümün sakladığı raporda iç tablo adı / iç stok kimliği okuma anında Türkçeye çevrilir (dosya değişmez) — /rapor, rapor.pdf, rapor.xlsx aynı.
    if (data && typeof data === "object" && data.rapor) data = { ...data, rapor: readableStoredReport(data.rapor) };
    return { company, year, data, onceki };
  };
  // 2.5.3 P3a (B 221 — F-8 (b) = A, kullanıcı 11.12.2026 AYNEN: "Muhasebe rolü Devir Raporu'nu okur"): uygulanmış devrin Devir Raporu (ekran / PDF / Excel) YALNIZ OKUMA için
  // Finans Raporları yetkisiyle (overview.view — Muhasebe rolünde varsayılan; yönetici kişiden kaldırabilir) de açılır. Devir başlatma / geri alma / yenileme, ön izleme, arşiv doğrulama
  // ve devir yedekleri system.manage'da KALIR. Şirket görme yetkisi (companyFor) aynen.
  const requireReportReader = req => {
    const user = auth.requireUser(req);
    if (!canUser(user, "system.manage") && !canUser(user, "overview.view")) throw new HttpError(403, "Bu işlem için yetkiniz yok.", { code: "FORBIDDEN", permission: "overview.view" });
    return user;
  };
  router.get("/api/admin/devir/rapor", async ({ req, res, url }) => {
    const admin = requireReportReader(req);
    const { company, year, data, onceki } = appliedReportOf(admin, url);
    const entry = companies.archiveOf(company.id, year);
    ok(res, { company: company.id, yil: year, kesim: data.kesim || entry.cutoff || "", runId: data.runId || "", secenek: data.secenek || "", an: data.an || "", yapan: data.yapan || null, yedek: data.yedek || "", yenilenen: entry.renewedFrom || [], oncekiRaporlar: onceki, rapor: data.rapor || null, sonGeriAl: lastUndoOf(company) });
  });
  const appliedReportCtx = (admin, company) => ({ now: clockNow(), companyLabel: `${company.code} · ${company.name}`, userName: admin.display_name || admin.username || "" });
  router.get("/api/admin/devir/rapor.pdf", async ({ req, res, url }) => {
    const admin = requireReportReader(req);
    const { company, data } = appliedReportOf(admin, url);
    if (!data.rapor) throw new HttpError(404, "Devir Raporu bu devirde saklanmamış.");
    sendBuffer(res, devirReportPdf(data.rapor, appliedReportCtx(admin, company)), { type: "application/pdf", name: `${reportFileBase(data.rapor.title, String(data.an || "").slice(0, 10))}.pdf`, inline: url.searchParams.get("download") !== "1" });
  });
  router.get("/api/admin/devir/rapor.xlsx", async ({ req, res, url }) => {
    const admin = requireReportReader(req);
    const { company, data } = appliedReportOf(admin, url);
    if (!data.rapor) throw new HttpError(404, "Devir Raporu bu devirde saklanmamış.");
    sendBuffer(res, devirReportXlsx(data.rapor, appliedReportCtx(admin, company)), { type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet", name: `${reportFileBase(data.rapor.title, String(data.an || "").slice(0, 10))}.xlsx` });
  });
  // Son Devri Geri Al (canlı dosyanın devir.lastUndo ayarı; okunamazsa null).
  function lastUndoOf(company) {
    try {
      const raw = appFor?.(company)?.store?.setting?.("devir.lastUndo", "");
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  }

  router.post("/api/admin/devir/archives/verify", async ({ req, res }) => {
    const admin = auth.requirePermission(req, "system.manage");
    const body = await readJson(req);
    const company = companyFor(admin, body.company);
    const year = text(body.year);
    if (!validYear(year)) throw new HttpError(400, "Arşiv yılı dört haneli olmalı (ör. 2026).");
    const entry = companies.archiveOf(company.id, year);
    if (!entry) throw new HttpError(404, `${year} arşivi bulunamadı.`, { code: "archive-not-found" });
    const file = archiveFileOf(companies.dirsOf(company).dataDir, year);
    const result = await verifyArchive({ file, entry, cache: archiveCache(), key: archiveKey(company.id, year) });
    // Diskten tanınmış (özeti olmayan) arşivin özeti ilk doğrulamada kayda girer (açılıştaki kuralla aynı).
    if (result.state === "recovered") companies.updateArchive(company.id, year, { sha256: result.sha256, size: result.size, verifiedAt: new Date().toISOString() });
    // 2.5.0 D2 tur 2: taşımadan sonra kesilen göç (dosya bekleyen özeti tutuyor) — açılıştaki kuralla aynı, kayıt kesinleştirilir.
    if (result.pending) commitPendingMigration({ registry: companies, company, entry, integrity: result, schemaVersion: readArchiveFacts(file)?.schemaVersion ?? entry.schemaVersion });
    if (result.state === "ok") companies.updateArchive(company.id, year, { verifiedAt: new Date().toISOString() });
    ok(res, { company: company.id, year, state: result.state === "recovered" ? "ok" : result.state, sha256: result.sha256, size: result.size });
  });

  router.get("/api/admin/devir/backups", async ({ req, res }) => {
    const admin = auth.requirePermission(req, "system.manage");
    ok(res, { backups: backups.accessible(admin).flatMap(company => backups.listDevirBackupsFor(company)).map(({ dir, ...item }) => item) });
  });

  router.post("/api/admin/devir/backups/verify", async ({ req, res }) => {
    const admin = auth.requirePermission(req, "system.manage");
    const body = await readJson(req);
    const company = companyFor(admin, body.company);
    const name = text(body.name);
    if (!BACKUP_DIR_NAME.test(name)) throw new HttpError(400, "Geçersiz devir yedeği adı.");
    const root = devirBackupRoot(backups.folderOf(company));
    const dir = path.join(root, name);
    if (path.dirname(path.resolve(dir)) !== path.resolve(root)) throw new HttpError(400, "Geçersiz devir yedeği adı.");
    ok(res, { company: company.id, name, ...(await verifyDevirBackup(dir)) });
  });

  // ---------- 2.5.1 D3: ön izleme işleri (bellekte; şirket başına en çok bir süren iş) ----------
  // D3 tur 3 (DEVİR NEDEN DURDU): ön izlemenin her reddi dört alanlı Türkçe ileti (iletiler.mjs); kod makine alanında (`code`), kullanıcıya giden metin `error` = ileti.metin. Bu
  // bölümde HttpError YALNIZ buradan kurulur (kaynak tarayan denetim: test/devir-d3-ileti.test.mjs).
  const refuse = (status, ileti) => new HttpError(status, ileti.metin, { code: ileti.kod, ileti });
  const previews = new Map(); // id → iş
  const running = new Map(); // şirket → süren işin kimliği
  const clockNow = () => (typeof now === "function" ? now() : new Date());
  const publicJob = job => ({
    id: job.id,
    company: job.companyId,
    cutoff: job.job.K,
    option: job.job.option,
    state: job.state,
    asama: job.asama,
    startedAt: job.startedAt,
    finishedAt: job.finishedAt || "",
    // Ön izleme sürerken bakım kipi açıldıysa (Devri Başlat) sonuç bayattır (tasarım §3.11 madde 40); D4 kopyada yeniden hesaplar.
    stale: job.stale || Boolean(maintenance?.has?.(job.companyId)),
    ...(job.error ? { error: job.error } : {}),
  });
  // Sonuç önceden JSON'a çevrilmiş metindir (iş parçacığında): gövdeye metin olarak eklenir — büyük sonuç her yoklamada yeniden çevrilmez (lib/http.mjs sendBody deseni).
  // 2.5.3 P3a (B 211 (1); DEVİR NEDEN DURDU): bu ön izlemeyle başlatılan devir (Denetle / Devri Başlat) SONRADAN durduysa (son denetim, disk …) ön izlemenin Devir Raporu durduran nedenleri
  // de taşır (report.mjs withStopReasons; tutar satırları aynen). Metne bir kez çevrilir (durunca; her yoklamada değil). Ekran ("durmaRaporu") = PDF = Excel aynı veri.
  const stoppedReportJson = job => {
    if (!job.durma?.nedenler?.length || !job.raporJson) return "";
    if (!job.durmaRaporJson) job.durmaRaporJson = JSON.stringify(withStopReasons(JSON.parse(job.raporJson), job.durma.nedenler));
    return job.durmaRaporJson;
  };
  const sendJob = (res, job) => {
    const head = JSON.stringify({ ok: true, data: publicJob(job) });
    const stopped = stoppedReportJson(job);
    const extra = `${stopped ? `,"durmaRaporu":${stopped}` : ""}${job.resultJson ? `,"result":${job.resultJson}` : ""}`;
    sendBody(res, 200, extra ? `${head.slice(0, -2)}${extra}}}` : head);
  };
  const keepRecent = () => {
    const done = [...previews.values()].filter(job => job.state !== "running").sort((a, b) => (a.finishedAt < b.finishedAt ? -1 : 1));
    while (done.length > PREVIEW_KEEP) previews.delete(done.shift().id);
  };
  router.post("/api/admin/devir/preview", async ({ req, res }) => {
    const admin = auth.requirePermission(req, "system.manage");
    const body = (await readJson(req)) || {};
    const company = companyFor(admin, body.company);
    const cutoff = text(body.cutoff);
    const option = text(body.option) || "borc-alacak";
    if (!DEVIR_OPTIONS[option]) throw refuse(400, onIzlemeReddiIletisi("DEVIR_SECENEK"));
    if (typeof appFor !== "function") throw refuse(503, devirIletisi({ kod: "devir-on-izleme-yok", baslik: "Ön İzleme Kullanılamıyor", neOldu: "Bu kurulumda devir ön izlemesi açılamadı", neden: "Ön izleme olmadan devrin sonucu gösterilemez", neYapmali: ["Programı yeniden başlatıp yeniden deneyin", "Sorun sürerse destek ekibine haber verin"], nereye: DEVIR_TARGETS.yilSonuDevri, guvence: "Verileriniz değişmedi" }));
    // Şirket ÖNCE açılır (bekleyen göçü koşar; meşgulse 503 — geri yükleme / ayırma sürüyor).
    const target = appFor(company);
    const today = target.context?.period?.today?.() || clockNow().toISOString().slice(0, 10);
    try {
      checkCutoff(cutoff, today);
    } catch (error) {
      throw refuse(error.status || 400, onIzlemeReddiIletisi(error.code, { cutoff, today }));
    }
    const existing = running.get(company.id);
    if (existing && previews.get(existing)?.state === "running") return ok(res, { ...publicJob(previews.get(existing)), joined: true });
    // Günü gelmiş tekrarlayan faturanın taslağı ön denetimden önce hazırlanır: kapanacak yılın faturası eksik kalmaz (Taslak Fatura maddesi söyler).
    const tekrar = target.context?.invoices?.prepareRepeats?.() || null;
    const label = createReportHeader({ store: target.store, company: () => company }).companyLabel() || `${company.code} · ${company.name}`;
    // D3 tur 4: şirketin arşiv kaydı (yalnız BU şirketinki; dosya diskte mi) — ön denetim "aynı yıl ikinci kez devredilemez" (BAŞ MİMAR KARARI 27.11); ön izlemeyi hazırlayan ve anı
    // Devir Raporu'nun başlığına (uzman görüşü (6)).
    const dataDir = companies.dirsOf?.(company)?.dataDir || "";
    const arsivler = (companies.archivesOf?.(company.id) || []).map(entry => ({ yil: String(entry.year), kesim: entry.cutoff || "", tarih: entry.createdAt || "", dosyaVar: dataDir ? existsSync(archiveFileOf(dataDir, entry.year)) : true }));
    const job = { K: cutoff, today, option, company: { id: company.id, code: company.code, name: company.name, label }, isRoot: company.id === ROOT_COMPANY_ID, arsivler, tekrar: tekrar && { stopped: tekrar.stopped, unread: tekrar.unread }, hazirlayan: admin.display_name || admin.username || "", hazirlanma: clockNow().toISOString() };
    const entry = { id: `onizleme-${randomUUID()}`, companyId: company.id, job, state: "running", asama: "basladi", startedAt: clockNow().toISOString(), finishedAt: "", resultJson: "", raporJson: "", error: null, stale: false, label };
    previews.set(entry.id, entry);
    running.set(company.id, entry.id);
    const dbPath = target.config?.dbPath || "";
    const finish = (error, result) => {
      entry.finishedAt = clockNow().toISOString();
      if (error) {
        entry.state = "failed";
        // D3 tur 3: beklenmeyen hata Türkçe cümle + "Verileriniz değişmedi." (ön izleme yazmaz); ham ileti / yığın izi yanıt gövdesine girmez, sunucu günlüğüne yazılır.
        const code = error.code || error.extra?.code || "";
        const ileti = error.status && error.status < 500 ? error.extra?.ileti || onIzlemeReddiIletisi(code, { cutoff, today }) : beklenmeyenHataIletisi();
        if (!error.status || error.status >= 500) log?.warn?.(`Devir ön izlemesi hesaplanamadı (${company.code}): ${error.stack || error.message || error}`);
        entry.error = { status: error.status || 500, code: ileti.kod, message: ileti.metin, ileti };
      } else {
        entry.state = "done";
        entry.resultJson = result.json;
        // Rapor satırları ayrı metin: PDF / Excel istenince çözülür (ana iş parçacığına iletide yalnız metin gelir — nesne ağacı kopyalanmaz).
        entry.raporJson = result.raporJson;
      }
      if (maintenance?.has?.(company.id)) entry.stale = true;
      if (running.get(company.id) === entry.id) running.delete(company.id);
      keepRecent();
    };
    if (dbPath && dbPath !== ":memory:" && !target.store.inTransaction) {
      const handle = runPreviewWorker({ dbPath, time: clockNow().toISOString(), job }, { onProgress: asama => (entry.asama = asama) });
      entry.terminate = handle.terminate;
      handle.promise.then(result => finish(null, result), error => finish(error));
    } else {
      // İş parçacığısız yol (bellekteki veri tabanı): aynı işlev, şirket örneğinin kendi hizmetleriyle.
      try {
        const data = runPreview({ store: target.store, ledger: target.context.ledger, job, progress: asama => (entry.asama = asama) });
        finish(null, { json: JSON.stringify(data), raporJson: JSON.stringify(data.rapor) });
      } catch (error) {
        finish(error);
      }
    }
    ok(res, publicJob(entry));
  });
  const previewOf = (admin, id) => {
    const entry = previews.get(text(id));
    if (!entry || !companies.canAccess(admin, entry.companyId)) {
      throw refuse(404, devirIletisi({ kod: "devir-preview-not-found", baslik: "Ön İzleme Bulunamadı", neOldu: "İstenen devir ön izlemesi bulunamadı (süresi dolmuş ya da program yeniden başlatılmış olabilir)", neden: "Ön izlemeler yalnız program açıkken ve son birkaç tanesi saklanır", neYapmali: ["Yıl Sonu Devri'ne dönüp Ön Denetim adımında Yeniden Denetle'ye basın"], nereye: DEVIR_TARGETS.yilSonuDevri, guvence: "Verileriniz değişmedi" }));
    }
    return entry;
  };
  router.get("/api/admin/devir/preview/:id", async ({ req, res, params }) => {
    const admin = auth.requirePermission(req, "system.manage");
    sendJob(res, previewOf(admin, params.id));
  });
  const reportFile = (admin, id) => {
    const entry = previewOf(admin, id);
    if (entry.state !== "done" || !entry.raporJson) {
      throw refuse(409, devirIletisi({ kod: "devir-preview-running", baslik: "Ön İzleme Henüz Bitmedi", neOldu: entry.state === "failed" ? "Ön izleme tamamlanamadığı için Devir Raporu üretilemedi" : "Ön izleme hâlâ hesaplanıyor", neden: "Devir Raporu ön izlemenin sonucundan üretilir", neYapmali: [entry.state === "failed" ? "Yıl Sonu Devri'ne dönüp Ön Denetim adımında Yeniden Denetle'ye basın" : "Ön izleme bitince Devir Raporu'nu yeniden isteyin"], nereye: DEVIR_TARGETS.yilSonuDevri, guvence: "Verileriniz değişmedi" }));
    }
    return { entry, data: JSON.parse(stoppedReportJson(entry) || entry.raporJson), ctx: { now: clockNow(), companyLabel: entry.label, userName: admin.display_name || admin.username || "" } };
  };
  router.get("/api/admin/devir/preview/:id/report.pdf", async ({ req, res, params, url }) => {
    const admin = auth.requirePermission(req, "system.manage");
    const { entry, data, ctx } = reportFile(admin, params.id);
    sendBuffer(res, devirReportPdf(data, ctx), { type: "application/pdf", name: `${reportFileBase(data.title, entry.job.today)}.pdf`, inline: url.searchParams.get("download") !== "1" });
  });
  router.get("/api/admin/devir/preview/:id/report.xlsx", async ({ req, res, params }) => {
    const admin = auth.requirePermission(req, "system.manage");
    const { entry, data, ctx } = reportFile(admin, params.id);
    sendBuffer(res, devirReportXlsx(data, ctx), { type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet", name: `${reportFileBase(data.title, entry.job.today)}.xlsx` });
  });

  // ---------- 2.5.2 D4b TUR 1: devri UYGULAYAN kodun KURU KOŞUSU (bellekte; kurulumda aynı anda tek devir) ----------
  // ---------- 2.5.2 D4b TUR 2: TAKAS (aynı iş; mode "takas" — kopyalar doğrulandıktan sonra yerine konur; tasarım notu docs/devir/2.5.2-DEVAM/d4b2-tasarim.md) ----------
  const applies = new Map(); // id → iş
  // 2.5.2 D4c TUR 2 (Y-6; BM-D4C1 (4)): kurulumda aynı anda TEK devir işlemi — devir (kuru koşu / takas), Devri Geri Al ve Devri Yenile (oturumu dahil) aynı değişkeni tutar.
  let devirIsi = null;
  // 001'in devri hazırlandı, yeniden başlatma bekleniyor (bakım kipi bu süreçte açık kalır; app.mjs bakım kapısının iletisi bunu söyler). Süreç yeniden başlayınca boşalır.
  const restartPending = new Map();
  // Önceki çalışmadan kalan çalışma klasörleri (kesinti / süreç ölümü — tasarım §4.2): uçlar kurulurken (açılışta) bir kez silinir; yalnız kendi tam yolları (lib/devir/apply.mjs).
  for (const company of companies.list?.() || []) {
    try {
      const removed = cleanStaleWork(companies.dirsOf(company).dataDir, { log });
      if (removed.length) log?.warn?.(`Yarıda kalan devir çalışma klasörleri silindi (${company.code}): ${removed.join(", ")}; canlı veri değişmemişti.`);
    } catch (error) {
      log?.warn?.(`Devir çalışma klasörleri denetlenemedi (${company.code}): ${error.message}`);
    }
    // 2.5.2 D4c tur 1: yarıda kalan Devri Geri Al (günlük) açılışta TAMAMLANIR ya da (geri yükleme olmamışsa) atılır — hâl dosyadan okunur (lib/devir/undo.mjs resolveUndoJournalSync;
    // tasarım notu §4). 001'de hazırlık bu noktadan ÖNCE uygulanmıştır (app.mjs applyStagedRestore); uygulanamadıysa nedeni iletiye girer.
    try {
      const dataDir = companies.dirsOf(company).dataDir;
      const failure = company.id === ROOT_COMPANY_ID && stagedRestore?.geriAl && !stagedRestore.ok ? stagedRestore.error || "hazırlık uygulanamadı" : "";
      const resolved = resolveUndoJournalSync({ registry: companies, companyId: company.id, companyDataDir: dataDir, livePath: resolveDbPath(dataDir), now: () => clockNow(), log, failure });
      if (resolved) companies.reconcileArchives?.();
    } catch (error) {
      log?.warn?.(`Yarıda kalan devri geri alma denetlenemedi (${company.code}): ${error.message}`);
    }
    // 2.5.2 D4c TUR 2: yarıda kalan Devri Yenile (günlük) — YA önceki çift YA yenilenmiş çift (lib/devir/renew.mjs resolveRenewJournalSync).
    try {
      const dataDir = companies.dirsOf(company).dataDir;
      const resolved = resolveRenewJournalSync({ registry: companies, companyId: company.id, companyDataDir: dataDir, livePath: resolveDbPath(dataDir), log });
      if (resolved) companies.reconcileArchives?.();
    } catch (error) {
      log?.warn?.(`Yarıda kalan devri yenileme denetlenemedi (${company.code}): ${error.message}`);
    }
  }
  const publicApply = job => ({
    id: job.id,
    company: job.companyId,
    cutoff: job.cutoff,
    option: job.option,
    mode: job.mode,
    state: job.state,
    asama: job.asama,
    runId: job.runId,
    startedAt: job.startedAt,
    finishedAt: job.finishedAt || "",
    yedek: job.yedek || "",
    canli: job.canli,
    ...(job.sonuc ? { sonuc: job.sonuc } : {}),
    ...(job.takas ? { takas: job.takas } : {}),
    ...(job.nedenler.length ? { nedenler: job.nedenler } : {}),
    ...(job.uyarilar.length ? { uyarilar: job.uyarilar } : {}),
    ...(job.calismaSilindi !== undefined ? { calismaSilindi: job.calismaSilindi } : {}),
  });
  const keepApplies = () => {
    const done = [...applies.values()].filter(job => job.state !== "running").sort((a, b) => (a.finishedAt < b.finishedAt ? -1 : 1));
    while (done.length > PREVIEW_KEEP) applies.delete(done.shift().id);
  };
  const takasStop = (kod, ayrinti = {}, cause = null) => Object.assign(new Error(cause?.message || kod), { devirTakas: kod, ayrinti, ...(cause?.code ? { code: cause.code } : {}) });
  // Bu şirketin süren ön izleme iş parçacıkları sonlandırılır (BM-4: canlı dosyada salt okunur tutamak — Windows'ta takası düşürür; ön izleme zaten bakımla bayatlamıştır).
  async function terminatePreviews(companyId) {
    const pending = [];
    for (const job of previews.values()) {
      if (job.companyId !== companyId || job.state !== "running" || typeof job.terminate !== "function") continue;
      job.stale = true;
      pending.push(Promise.resolve(job.terminate()).catch(() => {}));
    }
    await Promise.all(pending);
    return pending.length;
  }
  // Devir Raporu kalıcı (arsiv/<yıl>/devir-raporu.json): iş parçacığında METNE çevrilmiş rapor aynen gömülür (ana iş parçacığı ayrıştırmaz — olay döngüsü).
  async function writeDevirReport({ dataDir, year, entry, admin, raporJson, ops }) {
    const file = path.join(archiveDirOf(dataDir, year), DEVIR_REPORT_FILE);
    const head = JSON.stringify({
      surum: 1, runId: entry.runId, sirket: { id: entry.companyId, ad: entry.label }, yil: String(year), kesim: entry.cutoff, secenek: entry.option,
      yapan: { id: admin.id || "", ad: admin.display_name || admin.username || "" }, an: clockNow().toISOString(), yedek: entry.yedek || "",
      degismezler: (entry.sonuc?.degismezler || []).map(row => ({ kod: row.kod, ad: row.ad, dosya: row.dosya, kabul: row.kabul, ok: row.ok })),
    });
    const text = `${head.slice(0, -1)},"rapor":${raporJson || "null"}}`;
    writeFileSync(`${file}.yaziliyor`, text);
    await moveWithRetry(`${file}.yaziliyor`, file, { ops, label: "rapor" });
    return file;
  }
  // YALNIZ TEST (zorla EPERM): kilitli = { islem: taşımanın etiketi (arsiv-tasi | canli-takas | hazirlik-tasi | sahipsiz-arsiv | rapor …), kez: kaç deneme EPERM }.
  const testOps = locked => {
    if (!locked?.islem) return FILE_OPS;
    let left = Number(locked.kez) || 0;
    return {
      rename: (from, to, label) => {
        if (label === locked.islem && left > 0) {
          left -= 1;
          throw Object.assign(new Error(`EPERM: operation not permitted, rename '${from}' (YALNIZ TEST)`), { code: "EPERM" });
        }
        return FILE_OPS.rename(from, to);
      },
      // son-mm1: silme de etiketle zorlanabilir (yalnız 'yenile-cikti' — Yenile'nin durmadan sonra iş parçacığı çıktılarını silmesi); öbür etiketlerde davranış AYNEN.
      rm: (target, options, label) => {
        if (label === locked.islem && label === "yenile-cikti" && left > 0) {
          left -= 1;
          throw Object.assign(new Error(`EPERM: operation not permitted, unlink '${target}' (YALNIZ TEST)`), { code: "EPERM" });
        }
        return FILE_OPS.rm(target, options);
      },
    };
  };
  // Takas başarısız olduysa (aynı süreç) canlının hangi hâlde olduğu DOSYADAN okunur: devir.years bu yılı BU çalışmayla taşıyorsa yeni yıl (8b oldu), değilse eski hâl.
  const swappedLive = (livePath, year, runId) => readDevirYears(livePath).some(item => item.year === String(year) && item.runId === runId);
  // Eski hâlde kalan takasın kendi arşiv dosyası (8a oldu, 8b olmadı): kaldırılmış arşivlere taşınır (en iyi çaba; olmazsa bir sonraki devir park eder).
  async function parkOwnArchive({ dataDir, year, runId, companyId, ops }) {
    const file = archiveFileOf(dataDir, year);
    if (!existsSync(file) || companies.archiveOf(companyId, year)) return null;
    if (readArchiveFacts(file)?.mark?.runId !== runId) return null;
    try {
      return await parkOrphanArchive({ companyDataDir: dataDir, year, at: clockNow().toISOString(), ops });
    } catch (error) {
      log?.warn?.(`Yarım kalan devrin arşiv dosyası kaldırılmış arşivlere taşınamadı (${error.code || error.message}); bir sonraki devirde taşınır.`);
      return null;
    }
  }

  // Yedek alınamadığında iletiye giden kısa neden (createDevirBackup'ın Türkçe iletisinden; iç kod yok).
  const backupFailureText = error => {
    const match = /alınamadı: ([^.]+)\./.exec(String(error?.message || ""));
    return match ? match[1] : "";
  };
  // Devir, Devri Geri Al ve Devri Yenile'nin ZORUNLU yedeği. Alınamaması işin kendi nedenidir (DEVİR NEDEN DURDU, kullanıcı 27.11.2026): yedek yazanın Türkçe nedeni iletiye girer, 'beklenmeyen'
  // denmez; iç neden yalnız günlüğe. field: nedenin okunduğu alan (devirNeden | geriAlNeden | yenileNeden).
  async function requiredBackup(company, options, field) {
    try {
      return await backups.createDevirBackupFor(company, options);
    } catch (error) {
      log?.warn?.(`Zorunlu devir yedeği alınamadı (${company.code}, ${options.label}): ${error?.extra?.cause || error?.stack || error}`);
      throw Object.assign(error, { [field]: "yedek-alinamadi", ayrinti: { neden: backupFailureText(error) } });
    }
  }

  async function runApply(entry, { company, target, admin, job, stamp, dataDir }) {
    const hooks = { ...__devirUygulamaTest };
    const hook = name => {
      entry.asama = name;
      hooks.izle?.(name);
      if (hooks.kes === name) throw Object.assign(new Error(`kesinti (${name})`), { devirNeden: "kesinti" });
    };
    const isRoot = company.id === ROOT_COMPANY_ID;
    const livePath = target.config.dbPath;
    const year = entry.cutoff.slice(0, 4);
    const user = { id: admin.id || "system", display_name: admin.display_name || admin.username || "" };
    let entered = false;
    let keepMaintenance = false;
    let raporJson = "";
    try {
      await maintenance.enter(company.id, { reason: "devir", runId: entry.runId, by: admin, label: entry.label });
      entered = true;
      entry.canli.once = await liveDigest(livePath);
      hook("kip");
      const backup = await requiredBackup(company, { label: `devir-oncesi-${year}`, year, runId: entry.runId, by: admin }, "devirNeden");
      entry.yedek = backup?.name || "";
      hook("yedek");
      // 001'in takası açılışta ek yer ister (güvenlik yedeği + hazırlık kopyası — apply.mjs ROOT_SWAP_SPACE_FACTOR).
      const need = (isRoot && entry.mode === "takas" ? ROOT_SWAP_SPACE_FACTOR : SPACE_FACTOR) * dataFileBytes(livePath);
      const space = checkFreeSpace({ dir: dataDir, need, free: hooks.bosBayt ?? null });
      if (!space.ok) throw Object.assign(new Error("boş alan yetersiz"), { devirNeden: "disk-dolu", ayrinti: { gerekBayt: need, bosBayt: space.free } });
      hook("alan");
      const json = await runApplyWorker(
        { livePath, workDir: entry.workDir, job, time: clockNow().toISOString(), previewStamp: stamp, runId: entry.runId, user, companyId: company.id, test: { kes: hooks.kes, diskDolu: hooks.diskDolu, boz: hooks.boz, } },
        {
          onProgress: asama => {
            entry.asama = asama;
            hooks.izle?.(asama);
          },
          onReport: text => (raporJson = text),
        },
      );
      entry.sonuc = JSON.parse(json);
      entry.sonuc.dosyalar = {};
      for (const [key, name] of [["arsiv", "arsiv.sqlite"], ["yeniYil", "yeni-yil.sqlite"]]) {
        const file = path.join(entry.workDir, name);
        entry.sonuc.dosyalar[key] = { yol: file, sha256: await hashFile(file), boy: dataFileBytes(file) };
      }
      if (entry.mode === "takas") {
        // TAKAS ŞARTI (tasarım notu §2): bütün değişmezler (kabul + bekleyen) yeşil; açılışı yazılamayan para kalemi yok.
        const bekleyen = (entry.sonuc.degismezler || []).filter(row => !row.ok);
        if (bekleyen.length) throw Object.assign(new Error("takas şartı: değişmez"), { devirNeden: "degismez", ayrinti: { degismezler: bekleyen, sonuc: entry.sonuc } });
        const yazilamayan = unwrittenMoney(entry.sonuc.yeniYil?.yazilmadi || []);
        if (yazilamayan.length) throw takasStop("yazilamayan-kalem", { kalemler: yazilamayan });
        await swapPhase({ entry, company, admin, dataDir, livePath, year, isRoot, hooks, raporJson, setKeep: () => (keepMaintenance = true) });
      }
      entry.canli.sonra = entry.canli.sonra || (await liveDigest(livePath));
      entry.canli.ayni = entry.canli.once === entry.canli.sonra;
      entry.finishedAt = clockNow().toISOString();
      entry.state = "done";
    } catch (error) {
      // Durum EN SONDA "stopped" olur (kopyalar silinip canlının özeti yeniden okunduktan sonra) — yoklayan istemci yarım sonuç görmez.
      const kod = error?.devirNeden || (isDiskFull(error) ? "disk-dolu" : "beklenmeyen"); // B16: iş parçacığının dışında dolan disk de adıyla
      if (!error?.devirNeden && !error?.devirTakas) log?.warn?.(`Devir (${entry.mode === "takas" ? "takas" : "kuru koşu"}) tamamlanamadı (${company.code}): ${error?.stack || error?.message || error}`);
      const ayrinti = error?.ayrinti || {};
      if (error?.devirTakas) entry.nedenler.push(devirTakasIletisi(error.devirTakas, ayrinti));
      else if (kod === "on-denetim") entry.nedenler.push(devirUygulamaIletisi(kod, { adet: (ayrinti.iletiler || []).length }), ...(ayrinti.iletiler || []));
      else if (kod === "on-izleme-bayat") entry.nedenler.push(onIzlemeBayatIletisi({ onIzlemeAni: entry.onIzlemeAni }));
      else if (kod === "degismez") {
        // 2.5.2 D4a TUR 6 (İş 4 (b)): ilk farklar (hesap, beklenen, bulunan) ve canlı dosyanın Mutabakat Testi (devir-worker ölçer; yoksa null — adım eskisi gibi).
        const live = ayrinti.sonuc?.canliMutabakat;
        entry.nedenler.push(devirUygulamaIletisi(kod, { adlar: (ayrinti.degismezler || []).map(row => row.ad), farklar: degismezFarklari(ayrinti.degismezler || [], CHART), canliKirmizi: live ? live.kirmizi : null, secenek: entry.option, bagliPara: ayrinti.bagliPara || [] }));
        entry.sonuc = ayrinti.sonuc || { degismezler: ayrinti.degismezler || [] };
      } else entry.nedenler.push(devirUygulamaIletisi(kod, ayrinti));
      // Kopyalar silinir (yalnız kendi tam yolu); canlı dosya aynen (özet yeniden okunur).
      try {
        entry.calismaSilindi = existsSync(entry.workDir) ? await removeWorkDirRetry(entry.workDir) : true;
      } catch (removeError) {
        entry.calismaSilindi = false;
        log?.warn?.(`Devir çalışma klasörü silinemedi (${entry.workDir}): ${removeError.message}; bir sonraki açılışta silinir.`);
      }
      try {
        entry.canli.sonra = await liveDigest(livePath);
        entry.canli.ayni = Boolean(entry.canli.once) && entry.canli.once === entry.canli.sonra;
      } catch {
        entry.canli.sonra = "";
      }
      entry.finishedAt = clockNow().toISOString();
      // 2.5.3 P3a (B 211 (1)): ön izlemenin Devir Raporu bu nedenleri de taşır (sendJob / reportFile).
      const preview = previews.get(entry.previewId);
      if (preview && entry.nedenler.length) {
        preview.durma = { nedenler: entry.nedenler, an: entry.finishedAt, mode: entry.mode };
        preview.durmaRaporJson = "";
      }
      entry.state = "stopped";
    } finally {
      if (entered && !keepMaintenance) await maintenance.exit(company.id, { runId: entry.runId }).catch(error => log?.error?.("Bakım kipi kapatılamadı", error));
      if (devirIsi === entry) devirIsi = null;
      keepApplies();
    }
  }
  // Devrin denetim izi (002+): yeni yıl dosyasına KISA SÜRELİ bağlantıyla, şirket örneği yeniden açılmadan (takasın sonunda, meşgul işareti kalkmadan). 2.5.2 D4b tur 2 olay döngüsü ölçümü:
  // izi şirket örneğinden (appFor) yazmak şirketi devrin içinde yeniden açıyordu — 32 MB'lık 002'de ana iş parçacığı ~1,1 sn tutuldu. Açılış artık ilk kullanıcı isteğinde (her açılış gibi).
  // 001'in izini açılışta app.mjs yazar.
  function writeSwapAudit(file, admin, entry, year) {
    try {
      const db = openDatabase(file);
      try {
        createAudit(createStore(db), { now: () => clockNow() })(admin, "devir.completed", entry.runId, { year, cutoff: entry.cutoff, option: entry.option, archiveSha256: entry.takas?.kayit?.sha256 || "", backup: entry.yedek || "", report: Boolean(entry.takas?.rapor) });
      } finally {
        db.close();
      }
    } catch (error) {
      log?.warn?.(`Devrin denetim izi yazılamadı (${entry.label}): ${error.message}`);
    }
  }

  // devirwa (2.5.4, S-C5C-9 = A): devir UYGULANDI → şirketin süren / duraklatılmış toplu WhatsApp gönderimleri makine defterinde durur (şirket dosyasına yazılmaz; örnek yeniden
  // açılınca kuyruk "Durduruldu (Devir)" yazar). 001'inki yeniden başlatmada (server/app.mjs). Defter yazılamazsa devir yine tamamdır.
  function stopWhatsapp(entry, company) {
    try {
      whatsapp?.ledger.stopCompany(company.id, `devir:${entry.runId}`, clockNow().toISOString());
    } catch (error) {
      log?.warn?.(`WhatsApp gönderimleri devirden sonra durdurulamadı (${entry.label}): ${error.message}`);
    }
  }

  // TAKAS (kopyalar doğrulandı; tasarım notu §3). Hata: devirTakas alanlı (canlının hâli dosyadan okunup iletiye yansır) — çağıranın catch'i "stopped" yapar. Yeni yıl canlıya geçtikten sonraki
  // hata (kayıt / rapor) durdurmaz: uyarıya döner, devir tamam sayılır (ara durum yok — kayıt diskten tanınır).
  async function swapPhase({ entry, company, admin, dataDir, livePath, year, isRoot, hooks, raporJson, setKeep }) {
    const ops = testOps(hooks.kilitli);
    const at = clockNow().toISOString();
    const guard = () => {
      const current = maintenance.get(company.id);
      if (!current || current.runId !== entry.runId) throw takasStop("takas-kesildi", {}, new Error("bakım kipi kapandı"));
    };
    const step = async name => {
      entry.asama = `takas-${name}`;
      await hooks.izle?.(entry.asama);
      if (hooks.takasKes === name) throw takasStop("takas-kesildi", {}, new Error(`takas kesintisi (${name}; YALNIZ TEST)`));
      // Süreç ölümü benzetimi: iş burada durur, hiçbir temizlik çalışmaz (test sunucuyu kapatıp aynı klasörlerle yeniden açar).
      if (hooks.takasOl === name) await new Promise(() => {});
    };
    const entryFields = { cutoff: entry.cutoff, runId: entry.runId, sha256: entry.sonuc.dosyalar.arsiv.sha256, size: entry.sonuc.dosyalar.arsiv.boy, by: admin.display_name || admin.username || "", backup: entry.yedek || "", ledgerRule: LEDGER_RULE_VERSION };
    entry.takas = { yontem: isRoot ? "yeniden-baslatma" : "canli", adimlar: [] };
    await terminatePreviews(company.id);
    if (isRoot) {
      await closeCompany?.(company.id); // 001'in açık arşiv örnekleri (ortak katmanın bağlantısı açık kalır — takas yeniden başlatmada)
      await step("kapat");
      let result;
      try {
        result = await stageRootSwap({ companyId: company.id, workDir: entry.workDir, companyDataDir: dataDir, year, cutoff: entry.cutoff, runId: entry.runId, entryFields, registry: companies, stage: (file, options) => backups.stageRootDevir(admin, file, options), step, guard, ops, at });
      } catch (error) {
        // Kayıt eklenmediyse hazırlık geri alınır (yeniden başlatmada uygulanmasın) ve kendi arşivi kaldırılmış arşivlere taşınır → eski hâl.
        if (companies.archiveOf(company.id, year)?.runId !== entry.runId) {
          if (backups.pendingRestore()?.devir?.runId === entry.runId) backups.cancelRestore();
          entry.takas.sahipsizTasindi = await parkOwnArchive({ dataDir, year, runId: entry.runId, companyId: company.id, ops });
          throw error.devirTakas ? error : takasStop(TRANSIENT_FILE_ERRORS.includes(error?.code) ? "kilitli-dosya" : "takas-kesildi", { arsivTasindi: Boolean(entry.takas.sahipsizTasindi) }, error);
        }
        // Kayıt yazıldıktan sonraki kesinti: hazırlık + arşiv + kayıt tamam → yeniden başlatmada uygulanır (devir tamam; ara durum yok).
        result = { kayit: companies.archiveOf(company.id, year), arsiv: archiveFileOf(dataDir, year), sahipsiz: null, adimlar: [] };
      }
      setKeep();
      companies.reconcileArchives?.();
      restartPending.set(company.id, { runId: entry.runId, year, at });
      Object.assign(entry.takas, { arsiv: result.arsiv, sahipsiz: result.sahipsiz, kayit: result.kayit, adimlar: result.adimlar, hazirlik: result.hazirlik ? { ad: result.hazirlik.name } : null });
      await reportPhase({ entry, admin, dataDir, year, raporJson, ops, step });
      const istendi = Boolean(requestRestart?.("devir"));
      entry.takas.yenidenBaslatma = { gerekli: true, istendi };
      entry.uyarilar.push(devirTakasIletisi("yeniden-baslatma", { sirket: entry.label, yil: year, istendi }));
      return;
    }
    // Meşgul: şirket örneği takas bitene kadar YENİDEN AÇILMAZ (okuma da 503 — açılan örnek canlı dosyayı tutar, Windows'ta takası düşürür). İleti bakım kapısınınki (dört alan).
    busyCompanies?.set(company.id, bakimKapisiIletisi({ label: entry.label, reason: "devir" }).metin);
    try {
      await closeCompany?.(company.id);
      await step("kapat");
      let result = null;
      try {
        result = await swapCompany({ companyId: company.id, livePath, workDir: entry.workDir, companyDataDir: dataDir, year, entryFields, registry: companies, swapIn: (temp, live, options) => swapInRestoredFileAsync(temp, live, options), step, guard, ops, at });
      } catch (error) {
        if (!swappedLive(livePath, year, entry.runId)) {
          entry.takas.sahipsizTasindi = await parkOwnArchive({ dataDir, year, runId: entry.runId, companyId: company.id, ops });
          companies.reconcileArchives?.();
          throw error.devirTakas ? error : takasStop(TRANSIENT_FILE_ERRORS.includes(error?.code) ? "kilitli-dosya" : "takas-kesildi", { arsivTasindi: Boolean(entry.takas.sahipsizTasindi) }, error);
        }
        // Yeni yıl canlıda (8b oldu). Kayıt yazılamadıysa diskten tanınır (işaret + devir.years aynı runId — D2 §2); kayıt yazıldıysa (kayıttan sonraki kesinti) devir tamam. Ara durum yok.
        if (companies.archiveOf(company.id, year)?.runId !== entry.runId) {
          log?.warn?.(`Devrin arşiv kaydı yazılamadı (${entry.label}: ${error?.message || error}); arşiv diskten tanınıyor.`);
          companies.reconcileArchives?.();
          entry.uyarilar.push(devirTakasIletisi("kayit-diskten", { yil: year }));
        } else log?.warn?.(`Devrin takası kayıttan sonra kesildi (${entry.label}: ${error?.message || error}); devir tamam.`);
        result = { kayit: companies.archiveOf(company.id, year), arsiv: archiveFileOf(dataDir, year), sahipsiz: null, adimlar: [] };
      }
      Object.assign(entry.takas, { arsiv: result.arsiv, sahipsiz: result.sahipsiz, kayit: result.kayit, adimlar: result.adimlar });
      // Sahipsiz arşiv listesi (Yönetim) güncellenir: park edilen artık sahipsiz değil.
      companies.reconcileArchives?.();
      // Takas edilen canlı dosya = doğrulanan kopya (bayt bayt) — şirket örneği yeniden açılmadan ÖNCE okunur (açılış ayar yazar).
      entry.canli.sonra = await liveDigest(livePath);
      entry.takas.canliKopyaIleAyni = entry.canli.sonra === entry.sonuc.dosyalar.yeniYil.sha256;
      stopWhatsapp(entry, company);
      await reportPhase({ entry, admin, dataDir, year, raporJson, ops, step });
      writeSwapAudit(livePath, admin, entry, year);
    } finally {
      busyCompanies?.delete(company.id);
    }
  }
  async function reportPhase({ entry, admin, dataDir, year, raporJson, ops, step }) {
    try {
      entry.takas.rapor = await writeDevirReport({ dataDir, year, entry, admin, raporJson, ops });
    } catch (error) {
      log?.warn?.(`Devir Raporu arşiv klasörüne yazılamadı (${entry.label}): ${error.message}`);
      entry.takas.rapor = "";
      entry.uyarilar.push(devirTakasIletisi("rapor-yazilamadi"));
    }
    try {
      // Devir tamam: bu adımdan sonraki kesinti (YALNIZ TEST kancası dahil) sonucu değiştirmez.
      await step("rapor");
    } catch (error) {
      log?.warn?.(`Devir Raporu'ndan sonra kesinti (${entry.label}): ${error.message}; devir tamam.`);
    }
    try {
      if (existsSync(entry.workDir)) entry.calismaSilindi = await removeWorkDirRetry(entry.workDir);
    } catch (error) {
      log?.warn?.(`Devir çalışma klasörü silinemedi (${entry.workDir}): ${error.message}; bir sonraki açılışta silinir.`);
    }
  }
  // Çalışma klasörü (yalnız kendi tam yolu — apply.mjs removeWorkDir denetimi) yeniden denemeli silinir.
  async function removeWorkDirRetry(dir) {
    workDirOfCheck(dir);
    return removeWithRetry(dir, { label: "calisma-klasoru" });
  }
  const workDirOfCheck = dir => {
    if (path.basename(path.dirname(path.resolve(dir))) !== "devir-calisma" || !isRunId(path.basename(dir))) throw new TypeError(`devir çalışma klasörü değil: ${dir}`);
  };

  async function startApply(req, res, mode) {
    const admin = auth.requirePermission(req, "system.manage");
    const body = (await readJson(req)) || {};
    const company = companyFor(admin, body.company);
    const cutoff = text(body.cutoff);
    const option = text(body.option) || "borc-alacak";
    if (!DEVIR_OPTIONS[option]) throw refuse(400, onIzlemeReddiIletisi("DEVIR_SECENEK"));
    const label = `${company.code} · ${company.name}`;
    if (devirIsi) throw refuse(409, devirUygulamaIletisi("devir-suruyor", { sirket: devirIsi.label }));
    if (maintenance?.has?.(company.id)) throw refuse(409, devirUygulamaIletisi("bakimda", { sirket: label }));
    const preview = previews.get(text(body.previewId));
    if (!preview || preview.state !== "done" || !preview.resultJson || preview.companyId !== company.id || preview.job.K !== cutoff || preview.job.option !== option || preview.stale) {
      throw refuse(409, devirUygulamaIletisi("on-izleme-gerekli"));
    }
    const previewData = JSON.parse(preview.resultJson);
    const durdurur = previewData.onDenetim?.durdurur || [];
    // Ön denetimin DURDURUR maddesi varsa uygulayıcı BAŞLAMAZ (bakım kipi açılmaz, yedek alınmaz).
    if (durdurur.length) throw refuse(409, { ...devirUygulamaIletisi("on-denetim", { adet: durdurur.length }), nedenler: durdurur });
    if (mode === "takas") {
      // TUR 2 başlatma redleri (tasarım notu §1): açılışı bu sürümde yazılamayan banka / POS bakiyesi; 001'de bekleyen geri yükleme.
      const banka = previewData.plan?.newYear?.banka || [];
      // 2.5.2 D4a TUR 5 (2a; S-D4B2-1 = A): hesabı atanmamış 102.00 / 108.00 bakiyesi yeni yılda AYNI alt hesaba K+1 açılışıyla yazılır (lib/devir/apply.mjs writeOpenings) — artık
      // başlatma reddi değil. Sahibi bulunamayan başka alt hesap (ör. silinmiş kart / kredi hesabının 309 / 300 bakiyesi) açılışı yazılamadığından ret AYNEN.
      const atanmamis = banka.filter(row => row.atanmamis && row.minor && !((row.hesap === "102" && row.alt === "102.00") || (row.hesap === "108" && row.alt === "108.00"))).map(row => ({ hesap: row.hesap, alt: row.alt, ad: row.ad, minor: row.minor }));
      if (atanmamis.length) throw refuse(409, devirTakasIletisi("atanmamis-banka", { kalemler: atanmamis, kesim: cutoff }));
      // KTA-X (S-D4A11-2 = A): bankaya geçmemiş POS tahsilatı artık başlatma reddi DEĞİL (yeni yıla POS kaydının iziyle açılır); yalnız bu sürümde doğru açılamayan alt durum
      // (ön izlemenin DURDURUR maddesiyle AYNI seçim — preflight.mjs posKarsilanmayan) reddedilir.
      const pos = posKarsilanmayan(banka, previewData.plan?.newYear?.pos);
      if (pos.length) throw refuse(409, devirTakasIletisi("pos-bekleyen-kismi", { kalemler: pos, kesim: cutoff }));
      if (company.id === ROOT_COMPANY_ID) {
        const pending = backups.pendingRestore?.();
        if (pending) throw refuse(409, devirTakasIletisi("bekleyen-geri-yukleme", { ad: pending.name, hazirlayan: pending.byName, an: pending.at }));
      }
    }
    // Şirket ÖNCE açılır (bekleyen göç — D2 §12), sonra veri damgası: ön izlemeden sonra kayıt girildiyse BAŞLAMAZ (uzman görüşü (2) → BAŞ MİMAR KARARI 27.11).
    const target = appFor(company);
    // 2.5.2 D4b tur 2 — BM-D4B1 (1) (ÖLÇÜLDÜ: yeni yıl budaması yabancı anahtarla düşüyordu): K'den sonra ters kaydedilmiş ≤K fiş → ön denetimin YENİ DURDURUR maddesi (preflight.mjs);
    // okuyucu yasak dosya olduğundan olgu burada okunur (iki kipte de; yedek alınmaz, bakım açılmaz).
    const reversed = tersKayitKSonrasiOlgusu(target.store, cutoff);
    if (reversed.adet) throw refuse(409, { ...devirUygulamaIletisi("on-denetim", { adet: 1 }), nedenler: [tersKayitKSonrasiIletisi(reversed, cutoff)] });
    const stamp = previewData.plan?.meta?.veriSurumu || "";
    if (!stamp || devirVeriSurumu(target.store) !== stamp) throw refuse(409, onIzlemeBayatIletisi({ onIzlemeAni: preview.finishedAt }));
    if (!target.config?.dbPath || target.config.dbPath === ":memory:") throw refuse(503, devirUygulamaIletisi("beklenmeyen"));
    const dataDir = companies.dirsOf(company).dataDir;
    const runId = newRunId(cutoff.slice(0, 4));
    // 2.5.3 P3a (B 211 (1)): yeni deneme ön izlemenin önceki durma nedenlerini siler (rapor yeniden yalnız ön denetimi taşır; yine durursa yenileri yazılır).
    preview.durma = null;
    preview.durmaRaporJson = "";
    const entry = {
      id: `uygula-${randomUUID()}`, previewId: preview.id, companyId: company.id, label, cutoff, option, runId, mode, state: "running", asama: "basladi", startedAt: clockNow().toISOString(), finishedAt: "",
      workDir: workDirOf(dataDir, runId), onIzlemeAni: preview.finishedAt, canli: { once: "", sonra: "", ayni: null }, sonuc: null, takas: null, nedenler: [], uyarilar: [], yedek: "",
    };
    // Önceki kuru koşunun çalışma dosyaları yeni denemeden önce silinir.
    cleanStaleWork(dataDir, { log });
    applies.set(entry.id, entry);
    devirIsi = entry;
    const job = { ...preview.job, hazirlayan: admin.display_name || admin.username || "", hazirlanma: clockNow().toISOString() };
    runApply(entry, { company, target, admin, job, stamp, dataDir });
    ok(res, publicApply(entry));
  }
  const applyOf = (admin, id) => {
    const entry = applies.get(text(id));
    if (!entry || !companies.canAccess(admin, entry.companyId)) throw refuse(404, devirIletisi({ kod: "devir-uygula-yok", baslik: "Devir İşi Bulunamadı", neOldu: "İstenen devir işi bulunamadı (program yeniden başlatılmış olabilir)", neden: "Devir işleri yalnız program açıkken saklanır", neYapmali: ["Devri yeniden başlatın"], nereye: DEVIR_TARGETS.yilSonuDevri, guvence: "Verileriniz değişmedi" }));
    return entry;
  };
  router.post("/api/admin/devir/uygula-dene", async ({ req, res }) => startApply(req, res, "dene"));
  router.get("/api/admin/devir/uygula-dene/:id", async ({ req, res, params }) => {
    const admin = auth.requirePermission(req, "system.manage");
    ok(res, publicApply(applyOf(admin, params.id)));
  });
  router.post("/api/admin/devir/uygula", async ({ req, res }) => startApply(req, res, "takas"));
  router.get("/api/admin/devir/uygula/:id", async ({ req, res, params }) => {
    const admin = auth.requirePermission(req, "system.manage");
    ok(res, publicApply(applyOf(admin, params.id)));
  });

  // ---------- 2.5.2 D4c TUR 1: DEVRİ GERİ AL (bellekte; kurulumda aynı anda tek devir işlemi — tasarım notu docs/devir/2.5.2-DEVAM/d4c1-tasarim.md) ----------
  // DEVİR NEDEN DURDU: her ret / durma nedeni dört alanlı Türkçe ileti (lib/devir/iletiler.mjs devirGeriAlIletisi); birden çok neden ön bilgide BİRLİKTE listelenir.
  const undos = new Map(); // id → iş
  const undoRefuse = (status, kod, ayrinti = {}) => refuse(status, devirGeriAlIletisi(kod, ayrinti));
  const publicUndo = job => ({
    id: job.id,
    company: job.companyId,
    yil: job.yil,
    kesim: job.kesim,
    devirCalisma: job.devirRunId,
    state: job.state,
    asama: job.asama,
    startedAt: job.startedAt,
    finishedAt: job.finishedAt || "",
    yedek: job.yedek || "",
    kaynak: job.kaynak || "",
    sonrakiKayit: job.sonrakiKayit || null,
    canli: job.canli,
    ...(job.sonuc ? { sonuc: job.sonuc } : {}),
    ...(job.nedenler.length ? { nedenler: job.nedenler } : {}),
    ...(job.uyarilar.length ? { uyarilar: job.uyarilar } : {}),
  });
  const keepUndos = () => {
    const done = [...undos.values()].filter(job => job.state !== "running").sort((a, b) => (a.finishedAt < b.finishedAt ? -1 : 1));
    while (done.length > PREVIEW_KEEP) undos.delete(done.shift().id);
  };
  // "Devirden sonra girilen kayıt" sayımı iş parçacığında (iki dosya salt okunur; olay döngüsü tutulmaz — ders 47).
  function runCountWorker(data, { timeoutMs = APPLY_TIMEOUT_MS } = {}) {
    return new Promise((resolve, reject) => {
      let settled = false;
      const worker = new Worker(APPLY_ENTRY, { workerData: { ...data, devirGeriAlSay: true }, name: "destekofis-devir-geri-al-sayim" });
      worker.unref();
      const finish = (error, value) => {
        if (settled) return;
        settled = true;
        clearTimeout(timer);
        if (error) reject(error);
        else resolve(value);
        worker.terminate().catch(() => {});
      };
      const timer = setTimeout(() => finish(new Error("devirden sonraki kayıtların sayımı zamanında bitmedi")), timeoutMs);
      timer.unref?.();
      worker.on("message", message => (message?.ok ? finish(null, JSON.parse(message.json)) : finish(Object.assign(new Error(message?.message || "sayım başarısız"), { stack: message?.stack || "" }))));
      worker.once("error", error => finish(error instanceof Error ? error : new Error(String(error))));
      worker.once("exit", code => finish(new Error(`sayım iş parçacığı kapandı (kod ${code})`)));
    });
  }
  // Ön koşullar (tasarım notu §2; bakım AÇILMADAN, yedek ALINMADAN). Dönüş: olgular + durduran nedenler (hepsi birlikte).
  async function undoFacts(company, year, { count = true } = {}) {
    const isRoot = company.id === ROOT_COMPANY_ID;
    const dataDir = companies.dirsOf(company).dataDir;
    const label = `${company.code} · ${company.name}`;
    // Şirket ÖNCE açılır (bekleyen göç — D2 §12); canlı dosyanın yolu örnekten.
    const livePath = appFor(company).config.dbPath;
    const facts = { company, label, isRoot, dataDir, livePath, nedenler: [], entry: null, backup: null, source: "", sonrakiKayit: null };
    if (isRoot) {
      const pending = backups.pendingRestore?.();
      if (pending) facts.nedenler.push(devirGeriAlIletisi("bekleyen-geri-yukleme", { hazirlayan: pending.byName, an: pending.at }));
    }
    const archives = companies.archivesOf?.(company.id) || [];
    const picked = undoTargetOf({ archives, liveYears: devirYearsOrNull(livePath) || [], year });
    if (!picked.entry) {
      facts.nedenler.push(devirGeriAlIletisi(picked.kod, picked.ayrinti));
      return facts;
    }
    facts.entry = picked.entry;
    const yil = String(picked.entry.year);
    const chosen = pickDevirBackup({ list: backups.listDevirBackupsFor(company), entry: picked.entry, year: yil });
    if (!chosen.backup) {
      facts.nedenler.push(devirGeriAlIletisi(chosen.kod, chosen.ayrinti));
      return facts;
    }
    const checked = await checkDevirBackup({ backup: chosen.backup, company, year: yil, consistent: file => assertDevirConsistent({ file, archives: archives.filter(item => String(item.year) !== yil) }) });
    if (!checked.file) {
      facts.nedenler.push(devirGeriAlIletisi(checked.kod, checked.ayrinti));
      return facts;
    }
    facts.backup = chosen.backup;
    facts.source = checked.file;
    if (count) {
      try {
        facts.sonrakiKayit = await runCountWorker({ livePath, backupPath: checked.file, cutoff: picked.entry.cutoff || "", devirAt: picked.entry.createdAt || "" });
      } catch (error) {
        log?.warn?.(`Devirden sonraki kayıtlar sayılamadı (${company.code}): ${error.stack || error.message}`);
        facts.nedenler.push(devirGeriAlIletisi("beklenmeyen"));
      }
    }
    return facts;
  }
  router.get("/api/admin/devir/geri-al/on-bilgi", async ({ req, res, url }) => {
    const admin = auth.requirePermission(req, "system.manage");
    const company = companyFor(admin, url.searchParams.get("company"));
    const facts = await undoFacts(company, text(url.searchParams.get("year")));
    const running = devirIsi;
    if (running) facts.nedenler.push(devirGeriAlIletisi("geri-al-suruyor", { sirket: running.label }));
    if (maintenance?.has?.(company.id)) facts.nedenler.push(devirUygulamaIletisi("bakimda", { sirket: facts.label }));
    const sayi = facts.sonrakiKayit?.toplam || 0;
    ok(res, {
      company: company.id,
      sirket: facts.label,
      yil: facts.entry ? String(facts.entry.year) : "",
      kesim: facts.entry?.cutoff || "",
      devirAni: facts.entry?.createdAt || "",
      devirCalisma: facts.entry?.runId || "",
      // 2.5.3 DZ1 (M3 — DKB DÜŞÜK-2; K3): yedeği ALAN KİŞİ yapılandırılmış alanda ('alan'; bildirgenin createdBy.name'i) — pencere başlık metnini ayrıştırmaz.
      yedek: facts.backup ? { ad: facts.backup.name, baslik: facts.backup.title || devirBackupTitle(facts.backup), alindi: facts.backup.createdAt || "", alan: facts.backup.createdBy?.name || "", boy: facts.backup.size || 0 } : null,
      // 2.5.2 D4c TUR 2 (D (3)): son Devri Geri Al (canlı dosyanın devir.lastUndo izi; yoksa null).
      sonGeriAl: lastUndoOf(company),
      sonrakiKayit: facts.sonrakiKayit,
      ikinciOnayGerekli: sayi > 0,
      yenidenBaslatma: facts.isRoot,
      onay: { kod: company.code, sozcuk: UNDO_CONFIRM_WORD },
      nedenler: facts.nedenler,
    });
  });
  // 2.5.4 (3.4): Devri Geri Al'ın SONUCU — şirketin KENDİ dosyasındaki izden (devir.lastUndo; iş belleği program yeniden başlayınca boşalır). Ekran 'geri alındı'yı yalnız buradan
  // okuyunca yazar. company; is (isteğe bağlı): sorulan işin kimliği → is.durum: tamam | uygulanamadi | bekliyor | suruyor | bilinmiyor (belirsiz sonuç başarı sayılmaz).
  // goster: Durum satırı — izden sonra yeni devir / yenileme ya da bu şirketin sıfırlanması varsa eskimiştir, gösterilmez.
  const undoRecordIletisi = record => devirGeriAlIletisi(record.neden === "acilista-uygulanamadi" ? "acilista-uygulanamadi" : "kesinti", { yil: record.yil });
  // Şirketin sıfırlanma izi kendi dosyasında kendi kimliğiyle; 001'in dosyasında öbür şirketlerin 'company.reset' izi de durur (routes/companies.mjs) — şirkete göre süzülür.
  function resetAfter(company, at) {
    try {
      return Boolean(appFor?.(company)?.store?.get?.("SELECT 1 AS found FROM audit_events WHERE type = 'company.reset' AND entity_id = ? AND created_at > ? LIMIT 1", company.id, at));
    } catch {
      return false;
    }
  }
  function undoShown(company, record) {
    if (!record?.id || !record.an) return false;
    if ((companies.archivesOf?.(company.id) || []).some(entry => String(entry.createdAt || "") > record.an || String(entry.renewedAt || "") > record.an)) return false;
    return !resetAfter(company, record.an);
  }
  function undoJobResult(company, id, record) {
    if (record?.id === id) return record.ok ? { durum: "tamam" } : { durum: "uygulanamadi", ileti: undoRecordIletisi(record) };
    if (restartPending.get(company.id)?.runId === id) return { durum: "bekliyor" };
    const job = undos.get(id);
    if (job?.companyId === company.id) {
      if (job.state === "running") return { durum: "suruyor" };
      if (job.state === "stopped") return { durum: "uygulanamadi", ileti: job.nedenler[0] || devirGeriAlIletisi("beklenmeyen") };
      // Bitti, yeniden başlatma gerekmiyor: dosya değişti (kaydı yazılamadıysa açılışta tamamlanır — iş uyarısı 'tamamlanmasi-acilista').
      if (!job.sonuc?.yenidenBaslatma?.gerekli) return { durum: "tamam" };
    }
    return { durum: "bilinmiyor", ileti: devirGeriAlIletisi("sonuc-okunamadi", { yil: isUndoId(id) ? id.split("-")[2] : "" }) };
  }
  router.get("/api/admin/devir/geri-al/sonuc", async ({ req, res, url }) => {
    const admin = auth.requirePermission(req, "system.manage");
    const company = companyFor(admin, url.searchParams.get("company"));
    const record = lastUndoOf(company);
    const id = text(url.searchParams.get("is"));
    ok(res, {
      company: company.id,
      sonuc: record ? { id: String(record.id || ""), yil: String(record.yil || ""), an: String(record.an || ""), ok: record.ok === true, ...(record.ok === true ? {} : { ileti: undoRecordIletisi(record) }) } : null,
      goster: undoShown(company, record),
      is: id ? undoJobResult(company, id, record) : null,
    });
  });
  router.post("/api/admin/devir/geri-al", async ({ req, res }) => {
    const admin = auth.requirePermission(req, "system.manage");
    const body = (await readJson(req)) || {};
    const company = companyFor(admin, body.company);
    const label = `${company.code} · ${company.name}`;
    const running = devirIsi;
    if (running) throw undoRefuse(409, "geri-al-suruyor", { sirket: running.label });
    if (maintenance?.has?.(company.id)) throw refuse(409, devirUygulamaIletisi("bakimda", { sirket: label }));
    // Onay (geri yükleme ucunun düzeni + "GERİ AL" yazımı — plan §6) ve gerekçe (denetim izi — G7).
    if (text(body.confirm) !== company.code || !undoWordOk(body.onay)) throw undoRefuse(400, "onay-eksik", { kod: company.code, sozcuk: UNDO_CONFIRM_WORD });
    const gerekce = text(body.gerekce);
    if (gerekce.length < 3) throw undoRefuse(400, "gerekce-eksik");
    const row = store?.get?.("SELECT password_hash AS hash FROM users WHERE id = ?", admin.id);
    if (!row || !verifyPassword(String(body.password || ""), row.hash)) throw undoRefuse(403, "parola");
    // Ön koşullar zamanuyumsuz (yedek denetimi, sayım): bu arada ikinci istek başlamasın.
    const placeholder = { label, id: "" };
    devirIsi = placeholder;
    let facts;
    try {
      facts = await undoFacts(company, text(body.year));
      if (facts.nedenler.length) throw refuse(409, { ...facts.nedenler[0], nedenler: facts.nedenler });
      const sayi = facts.sonrakiKayit?.toplam || 0;
      const raw = body.kayitSayisi;
      const onayli = raw === undefined || raw === null || raw === "" ? null : Number(raw);
      // İKİNCİ ONAY: devirden sonra kayıt varsa sayısı aynen onaylanmalı (bayat onayla geri alma yok — plan §6).
      if (sayi > 0 && onayli !== sayi) throw refuse(409, { ...devirGeriAlIletisi("ikinci-onay", { sayi, onayli, tablolar: facts.sonrakiKayit.tablolar, yil: String(facts.entry.year) }), sonrakiKayit: facts.sonrakiKayit });
    } catch (error) {
      if (devirIsi === placeholder) devirIsi = null;
      throw error;
    }
    const year = String(facts.entry.year);
    const entry = {
      id: newUndoId(year), companyId: company.id, label, yil: year, kesim: facts.entry.cutoff || "", devirRunId: facts.entry.runId || "", devirAni: facts.entry.createdAt || "", state: "running", asama: "basladi",
      startedAt: clockNow().toISOString(), finishedAt: "", yedek: "", kaynak: facts.backup.name, kaynakDir: facts.backup.dir, source: facts.source, sonrakiKayit: facts.sonrakiKayit,
      onayliSayi: facts.sonrakiKayit?.toplam || 0, gerekce, canli: { once: "", sonra: "", ayni: null }, sonuc: null, nedenler: [], uyarilar: [],
    };
    undos.set(entry.id, entry);
    devirIsi = entry;
    runUndo(entry, { company, admin, facts });
    ok(res, publicUndo(entry));
  });
  router.get("/api/admin/devir/geri-al/:id", async ({ req, res, params }) => {
    const admin = auth.requirePermission(req, "system.manage");
    const entry = undos.get(text(params.id));
    if (!entry || !companies.canAccess(admin, entry.companyId)) throw refuse(404, devirIletisi({ kod: "devir-geri-al-yok", baslik: "Geri Alma İşi Bulunamadı", neOldu: "İstenen devri geri alma işi bulunamadı (program yeniden başlatılmış olabilir)", neden: "Geri alma işleri yalnız program açıkken saklanır", neYapmali: ["Yıl Sonu Devri'nde devrin ve arşivin durumuna bakın"], nereye: DEVIR_TARGETS.yilSonuDevri, guvence: "Verileriniz değişmedi" }));
    ok(res, publicUndo(entry));
  });

  const lockedError = error => TRANSIENT_FILE_ERRORS.some(code => String(error?.code || "") === code || String(error?.message || "").includes(code));

  async function runUndo(entry, { company, admin, facts }) {
    const hooks = { ...__devirUygulamaTest };
    const ops = testOps(hooks.kilitli);
    const step = async name => {
      entry.asama = name;
      await hooks.izle?.(`geri-al-${name}`);
      if (hooks.geriAlKes === name) throw Object.assign(new Error(`geri alma kesintisi (${name}; YALNIZ TEST)`), { geriAlNeden: "kesinti" });
      // Süreç ölümü benzetimi: iş burada durur, hiçbir temizlik çalışmaz (test sunucuyu kapatıp aynı klasörlerle yeniden açar).
      if (hooks.geriAlOl === name) await new Promise(() => {});
    };
    const { isRoot, dataDir, livePath } = facts;
    const year = entry.yil;
    const st = { entered: false, keep: false, journal: null, staged: false, swapped: false };
    try {
      // 1. Bakım kipi (yazma 503, arka plan yazıcıları durur, güncelleme tutulur — D2); ön izleme iş parçacıkları sonlanır (BM-4).
      await maintenance.enter(company.id, { reason: "devri-geri-al", runId: entry.id, by: admin, label: entry.label });
      st.entered = true;
      await terminatePreviews(company.id);
      entry.canli.once = await liveDigest(livePath);
      await step("kip");
      // 2. ZORUNLU geri-al-öncesi yedek (kalıcı sınıf — G5). Alınamazsa DURUR.
      const backup = await requiredBackup(company, { label: `devri-geri-al-oncesi-${year}`, year, runId: entry.devirRunId, by: admin }, "geriAlNeden");
      entry.yedek = backup?.name || "";
      await step("yedek");
      // 3. Boş alan (geri yüklemenin hazırlık kopyası + kendi güvenlik yedeği; 001'de açılışta güvenlik yedeği + hazırlık — devrin 001 çarpanı).
      const need = (isRoot ? ROOT_SWAP_SPACE_FACTOR : SPACE_FACTOR) * Math.max(dataFileBytes(livePath), fileBytes(entry.source));
      const space = checkFreeSpace({ dir: dataDir, need, free: hooks.bosBayt ?? null });
      if (!space.ok) throw Object.assign(new Error("boş alan yetersiz"), { geriAlNeden: "disk-dolu", ayrinti: { gerekBayt: need, bosBayt: space.free } });
      await step("alan");
      // 4. Sayım YENİDEN (bakımda değişemez): onaylanandan farklıysa DURUR.
      const count = await runCountWorker({ livePath, backupPath: entry.source, cutoff: entry.kesim, devirAt: entry.devirAni });
      if (count.toplam !== entry.onayliSayi) throw Object.assign(new Error("kayıt sayısı değişti"), { geriAlNeden: "kayit-degisti", ayrinti: { sayi: count.toplam, onayli: entry.onayliSayi } });
      entry.sonrakiKayit = count;
      await step("sayim");
      // 5. Günlük (açılışta tamamlamanın dayanağı).
      st.journal = { id: entry.id, devirRunId: entry.devirRunId, yil: year, kesim: entry.kesim, sirket: company.id, kaynak: entry.kaynak, kaynakDir: entry.kaynakDir, yedek: entry.yedek, gerekce: entry.gerekce, kayitSayisi: count.toplam, yapan: { id: admin.id || "", ad: admin.display_name || admin.username || "" }, an: clockNow().toISOString() };
      writeUndoJournal(dataDir, st.journal);
      await step("gunluk");
      // 6. Geri yükleme — BUGÜNKÜ yol (WhatsApp ilke 5: makine defteri dokunulmaz; toplu işler "restored").
      if (isRoot) {
        await backups.restoreCompany({ file: entry.source, target: company, user: admin, devirCheck: false, allowPaused: true, geriAl: { id: entry.id, devirRunId: entry.devirRunId, yil: year }, ops });
        st.staged = true;
        await step("geri-yukle");
        // 001: kip yeniden başlatmaya kadar AÇIK (D4b 001 deseni); arşiv kaydı açılışta, hazırlık uygulanınca kalkar.
        st.keep = true;
        restartPending.set(company.id, { runId: entry.id, year, at: clockNow().toISOString(), reason: "devri-geri-al" });
        const istendi = Boolean(requestRestart?.("devri-geri-al"));
        entry.sonuc = { yenidenBaslatma: { gerekli: true, istendi } };
        entry.uyarilar.push(devirGeriAlIletisi("yeniden-baslatma", { sirket: entry.label, yil: year, istendi }));
        entry.canli.sonra = await liveDigest(livePath);
        entry.canli.ayni = entry.canli.once === entry.canli.sonra;
        entry.finishedAt = clockNow().toISOString();
        entry.state = "done";
        return;
      }
      try {
        await backups.restoreCompany({ file: entry.source, target: company, user: admin, devirCheck: false, allowPaused: true, ops });
      } catch (error) {
        // Değişim olmadıysa (canlı hâlâ devirli) durur; olduysa (değişimden sonraki hata) sürer.
        if (liveStateOf(livePath, st.journal) !== "devir-oncesi") throw Object.assign(error, { geriAlNeden: lockedError(error) ? "kilitli-dosya" : "beklenmeyen" });
        log?.warn?.(`Devri geri almada geri yüklemeden sonra hata (${entry.label}): ${error.message}; dosya değişmişti, sürüyor.`);
      }
      st.swapped = true;
      await step("geri-yukle");
    } catch (error) {
      if (!st.swapped) {
        await stopUndo(entry, { error, st, livePath, dataDir });
        if (st.entered && !st.keep) await maintenance.exit(company.id, { runId: entry.id }).catch(exitError => log?.error?.("Bakım kipi kapatılamadı", exitError));
        if (devirIsi === entry) devirIsi = null;
        keepUndos();
        return;
      }
      log?.warn?.(`Devri geri almada geri yüklemeden sonra kesinti (${entry.label}): ${error.message}; devir öncesi hâl, tamamlanıyor.`);
    }
    if (st.swapped) {
      try {
        await finishAfterSwap(entry, { company, admin, dataDir, livePath, journal: st.journal, step, ops });
      } catch (error) {
        log?.warn?.(`Devri geri alma tamamlanırken hata (${entry.label}): ${error.stack || error.message}`);
      }
    }
    if (st.entered && !st.keep) await maintenance.exit(company.id, { runId: entry.id }).catch(error => log?.error?.("Bakım kipi kapatılamadı", error));
    if (devirIsi === entry) devirIsi = null;
    keepUndos();
  }
  // Geri yükleme OLMADAN durma: canlı aynen (özetle denetlenir); günlük silinir; 001'in hazırlığı geri alınır.
  async function stopUndo(entry, { error, st, livePath, dataDir }) {
    const kod = error?.geriAlNeden || (error?.code === "maintenance-busy" ? "geri-al-suruyor" : isDiskFull(error) ? "disk-dolu" : "beklenmeyen");
    if (!error?.geriAlNeden) log?.warn?.(`Devri geri alma tamamlanamadı (${entry.label}): ${error?.stack || error?.message || error}`);
    try {
      if (st.staged && backups.pendingRestore?.()?.geriAl?.id === entry.id) backups.cancelRestore();
    } catch (cancelError) {
      log?.warn?.(`Devri geri almanın hazırlığı kaldırılamadı: ${cancelError.message}`);
    }
    if (st.journal) removeUndoJournal(dataDir);
    entry.nedenler.push(devirGeriAlIletisi(kod, error?.ayrinti || {}));
    try {
      entry.canli.sonra = await liveDigest(livePath);
      entry.canli.ayni = Boolean(entry.canli.once) && entry.canli.once === entry.canli.sonra;
    } catch {
      entry.canli.sonra = "";
    }
    entry.finishedAt = clockNow().toISOString();
    entry.state = "stopped";
  }
  // Geri yükleme OLDU (002+): kayıt → arşiv klasörü → eksik dosyalar → iz → günlük. Hata devri geri getirmez; bir kez daha denenir, olmazsa açılışta tamamlanır (uyarı).
  async function finishAfterSwap(entry, { company, admin, dataDir, livePath, journal, step, ops }) {
    const at = clockNow().toISOString();
    let sonuc = null;
    try {
      sonuc = await finishUndo({ registry: companies, companyId: company.id, companyDataDir: dataDir, journal, at, step, ops });
    } catch (error) {
      log?.warn?.(`Devri geri almanın son adımları kesildi (${entry.label}): ${error.message}; yeniden deneniyor.`);
      try {
        sonuc = await finishUndo({ registry: companies, companyId: company.id, companyDataDir: dataDir, journal, at, ops });
      } catch (again) {
        log?.warn?.(`Devri geri almanın son adımları yeniden denemede de olmadı (${entry.label}): ${again.message}; açılışta tamamlanır.`);
        sonuc = null;
      }
    }
    companies.reconcileArchives?.();
    const stillRegistered = companies.archiveOf(company.id, entry.yil)?.runId === entry.devirRunId;
    if (!sonuc || stillRegistered) {
      entry.uyarilar.push(devirGeriAlIletisi("tamamlanmasi-acilista", { yil: entry.yil }));
    } else {
      if (sonuc.arsivHata) entry.uyarilar.push(devirGeriAlIletisi("arsiv-tasinamadi", { yil: entry.yil }));
      const missing = ["belgeler", "mesaj"].reduce((sum, key) => sum + (Number(sonuc[key]?.atlanan) || 0) + (sonuc[key]?.hata ? 1 : 0), 0);
      if (missing) entry.uyarilar.push(devirGeriAlIletisi("eksik-dosya", { adet: missing }));
      const moved = sonuc.arsivTasindi ? path.relative(dataDir, sonuc.arsivTasindi).split(path.sep).join("/") : "";
      writeUndoTrace(livePath, {
        actor: admin, type: "devir.undone", entity: entry.id, now: () => clockNow(),
        data: { year: entry.yil, cutoff: entry.kesim, devirRunId: entry.devirRunId, reason: entry.gerekce, records: entry.sonrakiKayit?.toplam || 0, backup: entry.yedek, source: entry.kaynak, archiveMovedTo: moved },
        lastUndo: { ok: true, id: entry.id, yil: entry.yil, an: at },
      });
      try {
        await step("iz");
      } catch (error) {
        log?.warn?.(`Devri geri almanın izinden sonra kesinti (${entry.label}): ${error.message}; geri alma tamam.`);
      }
      removeUndoJournal(dataDir);
    }
    entry.sonuc = { kayitSilindi: Boolean(sonuc?.kayitSilindi) || !stillRegistered, arsivTasindi: sonuc?.arsivTasindi ? path.relative(dataDir, sonuc.arsivTasindi).split(path.sep).join("/") : "", belgeler: sonuc?.belgeler || null, mesaj: sonuc?.mesaj || null };
    entry.canli.sonra = await liveDigest(livePath);
    entry.canli.ayni = entry.canli.once === entry.canli.sonra;
    entry.finishedAt = clockNow().toISOString();
    entry.state = "done";
  }

  // ---------- 2.5.2 D4c TUR 2: DEVRİ YENİLE (bellekte; tek devir işlemi kilidi devirIsi — tasarım notu docs/devir/2.5.2-DEVAM/d4c2-tasarim.md §B) ----------
  //   POST /api/admin/devir/yenile            { company, year?, gerekce, uyari: true, ikinciOnay? } → { id, state: "oturum", oturum { adres } } — bakım kipi, zorunlu yedek, kaynak kopyası
  //   GET  /api/admin/devir/yenile/:id        { id, company, yil, state (oturum | running | done | stopped), asama, nedenler, cakisma[], rapor { onceki, yeni }, sonuc? }
  //   POST /api/admin/devir/yenile/:id/bitir  düzeltilmiş kaynaktan yeniden üretim + iki dosyanın takası (iş parçacığında)
  //   POST /api/admin/devir/yenile/:id/vazgec oturum kapanır; kopya silinir; canlı ve arşiv oturum boyunca HİÇ yazılmadı (önceki çift bayt bayt aynı)
  const renews = new Map(); // id → oturum
  const renewRefuse = (status, kod, ayrinti = {}) => refuse(status, devirYenileIletisi(kod, ayrinti));
  const publicRenew = job => ({
    id: job.id,
    company: job.companyId,
    yil: job.yil,
    kesim: job.kesim,
    oncekiCalisma: job.oldRunId,
    yeniCalisma: job.runId,
    state: job.state,
    asama: job.asama,
    startedAt: job.startedAt,
    finishedAt: job.finishedAt || "",
    sonGun: job.expiresAt || "",
    yedek: job.yedek || "",
    kaynak: job.kaynakAdi || "",
    // 2.5.3 MS/UX (ORTA-2): devirdeki Dönem Kilidi (kaynağın kilidi) — istemci Bitir'den önce oturumun kilidiyle karşılaştırır, geriye alınıp yeniden konmadıysa hatırlatır.
    kilit: job.kilit || "",
    uyari: RENEW_WARNING,
    oturum: job.state === "oturum" ? { adres: `/?hofCompany=${encodeURIComponent(job.companyId)}&hofArchive=${job.yil}&yenile=${job.id}` } : null,
    canli: job.canli,
    cakisma: job.cakisma || [],
    rapor: job.rapor || null,
    ...(job.sonuc ? { sonuc: job.sonuc } : {}),
    ...(job.nedenler.length ? { nedenler: job.nedenler } : {}),
    ...(job.uyarilar.length ? { uyarilar: job.uyarilar } : {}),
  });
  const keepRenews = () => {
    const done = [...renews.values()].filter(job => !["oturum", "running"].includes(job.state)).sort((a, b) => (a.finishedAt < b.finishedAt ? -1 : 1));
    while (done.length > PREVIEW_KEEP) renews.delete(done.shift().id);
  };
  // Devrin seçeneği (borç / alacak ya da yalnız bakiye) arşivdeki Devir Raporu'ndan; okunamazsa varsayılan.
  const optionOfArchive = (dataDir, year) => {
    try {
      const head = JSON.parse(readFileSync(path.join(archiveDirOf(dataDir, year), DEVIR_REPORT_FILE), "utf8"));
      return DEVIR_OPTIONS[head?.secenek] ? head.secenek : "borc-alacak";
    } catch {
      return "borc-alacak";
    }
  };
  // 2.5.5 ZEMİN Z2: kaynağı bu şemada ya da sonrasında alınmış devir (2.5.3 ve sonrası) yenilenir — düzeltme oturumunun KOPYASI programın şemasına çıkarılır, yedeğin / saklanan kaynağın kendisi
  // değişmez. Daha eski kaynak 'Devir Kaynağı Eski Sürümde' cümlesiyle durur (baş mimar kararı, docs/devir/2.5.5-DEVAM/zemin-girdi.md).
  const RENEW_MIN_SCHEMA = 68;
  /** Yenile'nin tabanı: önceki Yenile'nin saklanan kaynağı (özeti kayıtta) ya da ilk devrin devir öncesi yedeği. Dönüş: { file, ad } ya da { kod }. */
  async function renewBaseOf(company, entry, dataDir) {
    const kept = path.join(archiveDirOf(dataDir, entry.year), DEVIR_SOURCE_FILE);
    if (entry.sourceSha256) {
      if (!existsSync(kept) || (await hashFile(kept)) !== entry.sourceSha256) return { kod: "kaynak-yok" };
      return { file: kept, ad: "önceki yenilemenin kaynağı" };
    }
    const archives = companies.archivesOf?.(company.id) || [];
    const chosen = pickDevirBackup({ list: backups.listDevirBackupsFor(company), entry, year: String(entry.year) });
    if (!chosen.backup) return { kod: "kaynak-yok" };
    const checked = await checkDevirBackup({ backup: chosen.backup, company, year: String(entry.year), consistent: file => assertDevirConsistent({ file, archives: archives.filter(item => String(item.year) !== String(entry.year)) }) });
    if (!checked.file) return { kod: "kaynak-yok" };
    return { file: checked.file, ad: chosen.backup.name };
  }
  router.post("/api/admin/devir/yenile", async ({ req, res }) => {
    const admin = auth.requirePermission(req, "system.manage");
    const body = (await readJson(req)) || {};
    const company = companyFor(admin, body.company);
    const label = `${company.code} · ${company.name}`;
    // 2.5.2 D4c TUR 3 (İş 1): 001 de yenilenir — takasın 001 deseniyle (yeni yıl dosyası program yeniden başlarken uygulanır; renewSwap). Ret yalnız yeniden başlatma bekleyen ya da
    // bekleyen başka 001 hazırlığında (geri yükleme / devir / Geri Al — iki hazırlık birbirini bozar).
    if (devirIsi) throw renewRefuse(409, "devir-suruyor", { sirket: devirIsi.label });
    if (restartPending.has(company.id)) throw renewRefuse(409, "yeniden-baslatma-bekliyor", { sirket: label, bekleyen: restartPending.get(company.id)?.reason || "devir" });
    if (company.id === ROOT_COMPANY_ID && backups.pendingRestore?.()) throw renewRefuse(409, "bekleyen-hazirlik");
    if (maintenance?.has?.(company.id)) throw refuse(409, devirUygulamaIletisi("bakimda", { sirket: label }));
    if (body.uyari !== true) throw renewRefuse(400, "uyari-onayi");
    const gerekce = text(body.gerekce);
    if (!reasonOk(gerekce)) throw renewRefuse(400, "gerekce-eksik");
    const target = appFor(company);
    const livePath = target.config.dbPath;
    const dataDir = companies.dirsOf(company).dataDir;
    const picked = undoTargetOf({ archives: companies.archivesOf?.(company.id) || [], liveYears: devirYearsOrNull(livePath) || [], year: text(body.year) });
    if (!picked.entry) throw renewRefuse(409, picked.kod, picked.ayrinti);
    const entry = picked.entry;
    const year = String(entry.year);
    const today = target.context?.period?.today?.() || clockNow().toISOString().slice(0, 10);
    if (needsSecondConfirm(today, year) && body.ikinciOnay !== true) throw renewRefuse(409, "ikinci-onay", { yil: year });
    if ((entry.ledgerRule || LEDGER_RULE_VERSION) !== LEDGER_RULE_VERSION) throw renewRefuse(409, "kural-farki", { yil: year });
    const placeholder = { label, id: "" };
    devirIsi = placeholder;
    let base;
    let kilit = "";
    let gocEder = false; // kaynağın kopyası oturumdan önce programın şemasına çıkarılacak mı
    try {
      base = await renewBaseOf(company, entry, dataDir);
      if (!base.file) throw renewRefuse(409, base.kod, { yil: year });
      let version = -1;
      try {
        const db = openDatabase(base.file, { readOnly: true });
        try {
          version = Number(db.prepare("PRAGMA user_version").get().user_version) || 0;
          kilit = String(db.prepare("SELECT value FROM settings WHERE key = ?").get(LOCK_KEY)?.value || "");
        } finally {
          db.close();
        }
      } catch {
        version = -1;
      }
      const canliSema = Number(target.store.get("PRAGMA user_version")?.user_version ?? -2);
      gocEder = canliSema === LATEST_VERSION && version >= RENEW_MIN_SCHEMA && version < canliSema;
      if (version !== canliSema && !gocEder) throw renewRefuse(409, "sema-farki");
    } catch (error) {
      if (devirIsi === placeholder) devirIsi = null;
      throw error;
    }
    const runId = newRunId(year);
    const job = {
      id: newRenewId(year), companyId: company.id, label, yil: year, kesim: entry.cutoff || `${year}-12-31`, devirAni: entry.createdAt || "", oldRunId: entry.runId, runId, option: optionOfArchive(dataDir, year), state: "running", asama: "basladi",
      startedAt: clockNow().toISOString(), finishedAt: "", expiresAt: "", adminId: admin.id || "", adminName: admin.display_name || admin.username || "", gerekce, ikinciOnay: body.ikinciOnay === true,
      workDir: workDirOf(dataDir, runId), kaynakAdi: base.ad, kilit: isIsoDate(kilit) ? kilit : "", yedek: "", canli: { once: "", sonra: "", ayni: null }, arsivOnce: "", sonuc: null, cakisma: [], rapor: null, nedenler: [], uyarilar: [],
    };
    renews.set(job.id, job);
    devirIsi = job;
    let entered = false;
    try {
      await maintenance.enter(company.id, { reason: "devri-yenile", runId: job.id, by: admin, label });
      entered = true;
      await terminatePreviews(company.id);
      job.canli.once = await liveDigest(livePath);
      job.arsivOnce = existsSync(archiveFileOf(dataDir, year)) ? await hashFile(archiveFileOf(dataDir, year)) : "";
      const backup = await requiredBackup(company, { label: `devri-yenile-oncesi-${year}`, year, runId: entry.runId, by: admin }, "yenileNeden");
      job.yedek = backup?.name || "";
      // 001: açılışta güvenlik yedeği + hazırlık kopyası da (devrin 001 çarpanı — apply.mjs ROOT_SWAP_SPACE_FACTOR).
      const need = ((company.id === ROOT_COMPANY_ID ? ROOT_SWAP_SPACE_FACTOR : SPACE_FACTOR) + 2) * Math.max(dataFileBytes(livePath), dataFileBytes(base.file));
      const space = checkFreeSpace({ dir: dataDir, need, free: __devirUygulamaTest.bosBayt ?? null });
      if (!space.ok) throw Object.assign(new Error("boş alan yetersiz"), { yenileNeden: "disk-dolu", ayrinti: { gerekBayt: need, bosBayt: space.free } });
      cleanStaleWork(dataDir, { log });
      mkdirSync(job.workDir, { recursive: true });
      // Taban ve oturum kopyası TEK dosya (VACUUM INTO; yedek klasöründeki dosyaya dokunulmaz).
      const taban = path.join(job.workDir, "yenile-taban.sqlite");
      const source = openDatabase(base.file, { readOnly: true });
      try {
        source.exec(`VACUUM INTO '${taban.replaceAll("'", "''")}'`);
      } finally {
        source.close();
      }
      if (__devirUygulamaTest.diskDolu === "oturum-kopyasi") throw Object.assign(new Error("database or disk is full"), { errcode: 13 });
      // Taban ve oturum AYNI göçten geçer: aralarındaki fark yalnız kullanıcının düzeltmesidir (renew.mjs sessionDiff).
      if (gocEder) migrateWorkCopy(taban, { company, log, now });
      const kaynak = path.join(job.workDir, "yenile-kaynak.sqlite");
      copyFileSync(taban, kaynak);
      await cancelLateReturns(job, { company, admin, livePath, taban, kaynak });
      job.state = "oturum";
      job.asama = "oturum";
      const limitMs = __devirUygulamaTest.yenileSure > 0 ? __devirUygulamaTest.yenileSure : RENEW_TIMEOUT_MS;
      job.expiresAt = new Date(clockNow().getTime() + limitMs).toISOString();
      job.timer = setTimeout(() => cancelRenew(job, "sure-doldu").catch(error => log?.warn?.(`Devir düzeltme oturumu süre aşımında kapatılamadı: ${error.message}`)), limitMs);
      job.timer.unref?.();
    } catch (error) {
      if (!error?.status || !error?.yenileNeden) log?.warn?.(`Devri Yenile başlatılamadı (${label}): ${error?.stack || error?.message || error}`);
      job.nedenler.push(devirYenileIletisi(error?.yenileNeden || (isDiskFull(error) ? "disk-dolu" : "beklenmeyen"), error?.ayrinti || {}));
      await removeRenewWork(job);
      if (entered) await maintenance.exit(company.id, { runId: job.id }).catch(exitError => log?.error?.("Bakım kipi kapatılamadı", exitError));
      job.state = "stopped";
      job.finishedAt = clockNow().toISOString();
      if (devirIsi === job) devirIsi = null;
      keepRenews();
      throw refuse(500, { ...job.nedenler[0], nedenler: job.nedenler });
    }
    ok(res, publicRenew(job));
  });
  const renewOf = (admin, id) => {
    const job = renews.get(text(id));
    if (!job || !companies.canAccess(admin, job.companyId)) throw renewRefuse(404, "oturum-yok");
    return job;
  };
  router.get("/api/admin/devir/yenile/:id", async ({ req, res, params }) => {
    const admin = auth.requirePermission(req, "system.manage");
    ok(res, publicRenew(renewOf(admin, params.id)));
  });
  router.post("/api/admin/devir/yenile/:id/vazgec", async ({ req, res, params }) => {
    const admin = auth.requirePermission(req, "system.manage");
    const job = renewOf(admin, params.id);
    if (job.state !== "oturum") throw renewRefuse(409, "oturum-durumu");
    await cancelRenew(job, "vazgecildi");
    ok(res, publicRenew(job));
  });
  router.post("/api/admin/devir/yenile/:id/bitir", async ({ req, res, params }) => {
    const admin = auth.requirePermission(req, "system.manage");
    const job = renewOf(admin, params.id);
    if (job.state !== "oturum") throw renewRefuse(409, "oturum-durumu");
    clearTimeout(job.timer);
    job.state = "running";
    job.asama = "bitir";
    // son-mm1 (S-MS-1 = A): oturum önceki bir Bitir'in durmasından sonra açık kalmış olabilir — önceki koşunun nedenleri / sonucu bu koşuya karışmaz.
    job.nedenler = [];
    job.uyarilar = [];
    job.cakisma = [];
    job.sonuc = null;
    const company = companies.get(job.companyId);
    try {
      await restoreJobLock(job, { company, admin });
    } catch (error) {
      if (!error?.status) log?.warn?.(`Devri Yenile: düzeltme oturumunun Dönem Kilidi geri konamadı (${job.label}): ${error?.stack || error?.message || error}`);
      reopenRenew(job);
      // engel: yalnız Dönem Kilidi'nin kendi ret cümlesi (HttpError). Beklenmeyen hatanın iletisi günlükte kalır, ekrana yazılmaz.
      const engel = error?.status ? String(error.message || "") : "";
      throw renewRefuse(409, "kilit-konamadi", { kilit: job.kilit, engel });
    }
    runRenew(job, { company, admin });
    ok(res, publicRenew(job));
  });
  /**
   * 2.5.4 yenile: oturumda geriye alınıp yeniden konmamış Dönem Kilidi, oturum açılırken devralınan güne (job.kilit) geri konur — oturum örneği kapanmadan önce. Kilit dosyadan salt okunur sorulur;
   * geride değilse oturum dosyasına hiç yazılmaz (kapalı örnek açılmaz; açık örnekte bekleyen kilit isteği bundan sonra kilidi değiştiremez).
   */
  async function restoreJobLock(job, { company, admin }) {
    const file = path.join(job.workDir, "yenile-kaynak.sqlite");
    const db = openDatabase(file, { readOnly: true });
    let kilit = "";
    try {
      kilit = String(db.prepare("SELECT value FROM settings WHERE key = ?").get(LOCK_KEY)?.value || "");
    } finally {
      db.close();
    }
    await restoreRenewLock(company, { id: job.id, companyId: job.companyId, year: job.yil, cutoff: job.kesim, file, adminId: job.adminId }, { user: admin, target: job.kilit }, kilit < job.kilit);
  }
  /**
   * Devirden önce yazılmış Ocak iadesi yeni yılda iptal edilmiş ya da silinmişse (2.5.8, ET-27) iki kopyada da iptal sayılır: devredilmemiş dosyada faturanın iptaline / düzenlenmesine engel olmazdı. Programın kendi iptaliyle
   * (defter, stok ve kart etkisiyle) oturum kopyasında yapılır, sonra o kopya taban olur: aralarındaki fark yalnız kullanıcının düzeltmesidir.
   */
  async function cancelLateReturns(job, { company, admin, livePath, taban, kaynak }) {
    const db = openDatabase(taban, { readOnly: true });
    let returns = [];
    try {
      db.exec(`ATTACH DATABASE '${livePath.replaceAll("'", "''")}' AS canli`);
      returns = db.prepare(`SELECT t.id, t.number AS no, t.issue_date AS tarih, COALESCE(a.name, '') AS cari, c.id IS NULL AS silinmis FROM main.invoices t LEFT JOIN canli.invoices c ON c.id = t.id LEFT JOIN main.accounts a ON a.id = t.account_id
        WHERE (c.id IS NULL OR c.status = 'cancelled') AND t.kind IN ('sale_return', 'purchase_return') AND t.status = 'issued' AND t.issue_date > ? ORDER BY t.issue_date DESC, t.rowid DESC`).all(job.kesim);
    } finally {
      db.close();
    }
    if (!returns.length) return;
    try {
      for (const { id, ...iade } of returns) {
        try {
          cancelRenewInvoices(company, { id: job.id, companyId: job.companyId, year: job.yil, cutoff: job.kesim, file: kaynak, adminId: job.adminId }, admin, [id]);
        } catch (error) {
          if (!error?.status) throw error;
          log?.warn?.(`Devri Yenile: yeni yılda iptal edilmiş iade kopyada iptal edilemedi (${job.label}, ${iade.no}): ${error.code || ""} ${error.message}`);
          throw Object.assign(new Error("iade iptali reddedildi"), { yenileNeden: "iade-iptali", ayrinti: { ...iade, neden: error.message } });
        }
      }
    } finally {
      await closeRenewSession(job.id);
    }
    const source = openDatabase(kaynak, { readOnly: true });
    try {
      job.eskiKartlar = cardsBeforeCancel(source, taban);
      rmSync(taban);
      source.exec(`VACUUM INTO '${taban.replaceAll("'", "''")}'`);
    } finally {
      source.close();
    }
  }
  async function removeRenewWork(job) {
    try {
      if (existsSync(job.workDir)) await removeWorkDirRetry(job.workDir);
    } catch (error) {
      log?.warn?.(`Devir yenileme çalışma klasörü silinemedi (${job.workDir}): ${error.message}; bir sonraki açılışta silinir.`);
    }
  }
  // Oturum kapanır (Vazgeç / süre aşımı): oturum örneği kapanır, kopyalar silinir; canlı ve arşiv yazılmadı (özetle denetlenir).
  async function cancelRenew(job, kod) {
    if (job.state !== "oturum") return;
    clearTimeout(job.timer);
    job.state = "running";
    await closeRenewSession?.(job.id).catch(error => log?.warn?.(`Devir düzeltme oturumu kapatılamadı: ${error.message}`));
    await removeRenewWork(job);
    const company = companies.get(job.companyId);
    const dataDir = companies.dirsOf(company).dataDir;
    try {
      job.canli.sonra = await liveDigest(appFor(company).config.dbPath);
      job.canli.ayni = job.canli.once === job.canli.sonra;
      job.arsivSonra = existsSync(archiveFileOf(dataDir, job.yil)) ? await hashFile(archiveFileOf(dataDir, job.yil)) : "";
    } catch {
      job.canli.sonra = "";
    }
    await maintenance.exit(job.companyId, { runId: job.id }).catch(error => log?.error?.("Bakım kipi kapatılamadı", error));
    // son-mm1: oturum bir Bitir durmasından sonra açık kalmış olabilir — kapanışın nedeni önceki durma nedenlerinin YERİNE yazılır.
    job.nedenler = [devirYenileIletisi(kod)];
    job.cakisma = [];
    job.state = "stopped";
    job.asama = kod;
    job.finishedAt = clockNow().toISOString();
    if (devirIsi === job) devirIsi = null;
    keepRenews();
  }
  /** Yenile iş parçacığı (devir-worker.mjs runRenewDry). */
  function runRenewWorker(data, { onProgress = () => {}, onReport = () => {}, timeoutMs = APPLY_TIMEOUT_MS } = {}) {
    return new Promise((resolve, reject) => {
      let settled = false;
      const worker = new Worker(APPLY_ENTRY, { workerData: { ...data, devirYenile: true }, name: "destekofis-devri-yenile" });
      worker.unref();
      const finish = (error, value) => {
        if (settled) return;
        settled = true;
        clearTimeout(timer);
        if (error) reject(error);
        else resolve(value);
        worker.terminate().catch(() => {});
      };
      const timer = setTimeout(() => finish(Object.assign(new Error("devri yenileme zamanında bitmedi"), { devirNeden: "kesinti" })), timeoutMs);
      timer.unref?.();
      worker.on("message", message => {
        if (message?.type === "progress") return onProgress(message.asama);
        if (message?.ok) {
          if (message.raporJson) onReport(message.raporJson);
          return finish(null, message.json);
        }
        if (message?.neden) return finish(Object.assign(new Error(message.message || message.neden.kod), { devirNeden: message.neden.kod, ayrinti: message.neden.ayrinti }));
        return finish(Object.assign(new Error(message?.message || "devri yenileme başarısız"), { stack: message?.stack || "" }));
      });
      worker.once("error", error => finish(error instanceof Error ? error : new Error(String(error))));
      worker.once("exit", code => finish(Object.assign(new Error(`devri yenileme iş parçacığı kapandı (kod ${code})`), { devirNeden: "kesinti" })));
    });
  }
  // 2.5.2 D4c TUR 4 (İş 2 — BM-D5T3-1 (3)): yenilemenin çöp klasörü sabit saatte de benzersiz (takasın / geri almanın '-n' deseni — swap.mjs parkOrphanArchive). Önceden yalnız saatle
  // adlanıyordu: aynı saniyede (donmuş saat) ikinci yenileme eski arşivi dolu klasöre taşımaya çalışıp duruyordu.
  function renewTrashParent(dataDir, at, year) {
    const base = `${at.replace(/[:.]/g, "-")}-yenile`;
    let parent = path.join(dataDir, ARCHIVE_ROOT, ARCHIVE_TRASH_DIR, base);
    for (let n = 2; existsSync(path.join(parent, String(year))); n += 1) parent = path.join(dataDir, ARCHIVE_ROOT, ARCHIVE_TRASH_DIR, `${base}-${n}`);
    return parent;
  }
  // 2.5.2 D4c TUR 4 (İş 2 — BM-D5T3-1 (3); DEVİR NEDEN DURDU): takasın KENDİ kodu okunur — önceden her takas kesilmesi 'Devir Dosyası Kullanımda' (+ virüs programı önerisi) gösteriliyordu.
  // 'kilitli-dosya' yalnız dosya gerçekten kullanımdayken (EPERM / EBUSY / EACCES, yeniden denemeden sonra); bekleyen 001 hazırlığı kendi cümlesiyle; öbürü genel ama doğru cümle.
  const RENEW_TAKAS = { "kilitli-dosya": "kilitli-dosya", "bekleyen-hazirlik": "bekleyen-hazirlik" };
  const renewTakasKod = kod => (kod ? RENEW_TAKAS[kod] || "takas-kesildi" : "");
  const RENEW_STOP = { "yenile-k-sonrasi": "k-sonrasi", "yenile-cakisma": "cakisma", "yenile-tasinan-kalem": "tasinan-kalem", "yenile-iki-yerde": "iki-yerde", "yenile-taksit-tahsilati": "taksit-tahsilati", "yenile-iadeli-fatura": "iadeli-fatura", "yenile-fis-ters": "fis-ters", "yenile-mutabakat": "mutabakat", "yenile-sema": "sema-farki" };
  async function runRenew(job, { company, admin }) {
    const hooks = { ...__devirUygulamaTest };
    const ops = testOps(hooks.kilitli);
    const dataDir = companies.dirsOf(company).dataDir;
    const target = appFor(company);
    const livePath = target.config.dbPath;
    const year = job.yil;
    const user = { id: admin.id || "system", display_name: admin.display_name || admin.username || "" };
    let raporJson = "";
    // keep (2.5.2 D4c TUR 3): 001'in yenilemesi hazırlandı — bakım kipi yeniden başlatmaya kadar AÇIK (devrin 001 deseni).
    // takas (son-mm1): takas başladı — bundan sonraki durma bugünkü güvenli geri dönüşle oturumu KAPATIR; öncesindeki durma oturumu AÇIK bırakır (reopened).
    const st = { swapped: false, journal: false, keep: false, takas: false, reopened: false };
    const isRoot = company.id === ROOT_COMPANY_ID;
    try {
      await closeRenewSession?.(job.id);
      // son-mm1: önceki (durmuş) Bitir'in iş parçacığı çıktıları silinir — VACUUM INTO dolu hedefe yazamaz; taban ve oturum dosyası KALIR.
      await clearRenewOutputs(job, ops);
      const arsivler = (companies.archivesOf?.(company.id) || []).filter(item => String(item.year) !== year).map(item => ({ yil: String(item.year), kesim: item.cutoff || "", tarih: item.createdAt || "", dosyaVar: existsSync(archiveFileOf(dataDir, item.year)) }));
      const companyLabel = createReportHeader({ store: target.store, company: () => company }).companyLabel() || job.label;
      const today = target.context?.period?.today?.() || clockNow().toISOString().slice(0, 10);
      const workerJob = { K: job.kesim, devirAni: job.devirAni, today, option: job.option, company: { id: company.id, code: company.code, name: company.name, label: companyLabel }, isRoot, arsivler, hazirlayan: job.adminName, hazirlanma: clockNow().toISOString() };
      const json = await runRenewWorker(
        { livePath, basePath: path.join(job.workDir, "yenile-taban.sqlite"), sessionPath: path.join(job.workDir, "yenile-kaynak.sqlite"), workDir: job.workDir, job: workerJob, time: clockNow().toISOString(), runId: job.runId, oldRunId: job.oldRunId, user, companyId: company.id, eskiKartlar: job.eskiKartlar || [], test: { boz: hooks.boz } },
        { onProgress: asama => (job.asama = asama), onReport: textValue => (raporJson = textValue) },
      );
      job.sonuc = JSON.parse(json);
      st.takas = true;
      if (isRoot) await renewSwapRoot(job, { company, admin, dataDir, livePath, year, raporJson, ops, hooks, st });
      else await renewSwap(job, { company, admin, dataDir, livePath, year, raporJson, ops, hooks, st });
      job.state = "done";
    } catch (error) {
      if (!st.takas && !error?.devirNeden && !error?.devirTakas && isDiskFull(error)) error.devirNeden = "disk-dolu"; // B16
      const kod = RENEW_STOP[error?.devirNeden] || renewTakasKod(error?.devirTakas);
      if (!kod) log?.warn?.(`Devri Yenile tamamlanamadı (${job.label}): ${error?.stack || error?.message || error}`);
      const ayrinti = error?.ayrinti || {};
      // 2.5.4 yenile: birden çok neden BİRLİKTE (ayrinti.ek — renew.mjs / devir-worker.mjs).
      const ek = (ayrinti.ek || []).filter(row => RENEW_STOP[row.kod]);
      if (kod === "cakisma") job.cakisma = ayrinti.cakisma || [];
      else job.cakisma = ek.find(row => row.kod === "yenile-cakisma")?.ayrinti.cakisma || [];
      // son-mm1 (S-MS-1 = A): takas BAŞLAMADAN durdu ve oturumun dosyaları yerinde → düzeltme oturumu AÇIK kalır (nedenler oturumda yapılacakları söyler).
      const reopen = !st.takas && !st.swapped && renewFilesKept(job);
      if (reopen) {
        job.sonuc = null;
        if (kod) job.nedenler.push(...[{ kod, ayrinti }, ...ek.map(row => ({ kod: RENEW_STOP[row.kod], ayrinti: row.ayrinti }))].map(row => devirYenileIletisi(row.kod, { ...row.ayrinti, kesim: job.kesim, kilit: job.kilit, oturumAcik: true })));
        else if (error?.devirNeden === "degismez") job.nedenler.push(...devirYenileDurmaIletileri("degismez", { adlar: (ayrinti.degismezler || []).map(row => row.ad), farklar: degismezFarklari(ayrinti.degismezler || [], CHART), supheli: ayrinti.supheli }));
        else if (error?.devirNeden && error.devirNeden !== "kesinti") job.nedenler.push(...devirYenileDurmaIletileri(error.devirNeden, ayrinti, { adim: yenileAdimi }));
        else job.nedenler.push(devirYenileIletisi("beklenmeyen", { oturumAcik: true }));
        if (!kod) job.nedenler.push(...ek.map(row => devirYenileIletisi(RENEW_STOP[row.kod], { ...row.ayrinti, kesim: job.kesim, kilit: job.kilit, oturumAcik: true })));
      } else if (!kod && !st.takas && error?.devirNeden && error.devirNeden !== "kesinti") {
        // Devrin kendi yolunun durma nedeni (ön denetim, değişmez, disk) — devrin iletisiyle (yalnız oturumun dosyaları kaybolduysa; beklenmez).
        if (error.devirNeden === "on-denetim") job.nedenler.push(devirUygulamaIletisi("on-denetim", { adet: (ayrinti.iletiler || []).length }), ...(ayrinti.iletiler || []));
        else if (error.devirNeden === "degismez") job.nedenler.push(devirUygulamaIletisi("degismez", { adlar: (ayrinti.degismezler || []).map(row => row.ad), farklar: degismezFarklari(ayrinti.degismezler || [], CHART), canliKirmizi: null }));
        else job.nedenler.push(devirUygulamaIletisi(error.devirNeden, ayrinti));
      } else job.nedenler.push(devirYenileIletisi(kod || "beklenmeyen", { ...ayrinti, kesim: job.kesim, takas: st.takas && !st.swapped }));
      // Çıktı silinemezse (ör. dosya başka programda açık) iş 'running'de asılı kalmaz: uyarı yazılır, oturum yine açılır; sonraki Bitir silmeyi yeniden dener.
      if (reopen) await clearRenewOutputs(job, ops).catch(cleanError => log?.warn?.(`Devir yenileme çıktıları silinemedi (${job.workDir}): ${cleanError.message}; bir sonraki Bitir'de yeniden denenir.`));
      else if (!st.swapped) await removeRenewWork(job);
      try {
        job.canli.sonra = await liveDigest(livePath);
        job.canli.ayni = job.canli.once === job.canli.sonra;
      } catch {
        job.canli.sonra = "";
      }
      if (reopen) {
        reopenRenew(job);
        st.reopened = true;
      } else job.state = st.swapped ? "done" : "stopped";
    } finally {
      // son-mm1: oturum yeniden açıldıysa bakım kipi ve tek devir işlemi kilidi SÜRER (oturum açıkken şirket bakımda — Yenile'nin başlangıç düzeni).
      if (!st.reopened) {
        job.finishedAt = clockNow().toISOString();
        if (!st.keep) await maintenance.exit(company.id, { runId: job.id }).catch(error => log?.error?.("Bakım kipi kapatılamadı", error));
        if (devirIsi === job) devirIsi = null;
      }
      keepRenews();
    }
  }
  /** Yeni yılda değiştirildiği için yenilenmeyen kartlar adlarıyla söylenir (renew.mjs yeniYildaKalan). */
  function keptCards(job) {
    const kartlar = (job.sonuc?.yenile?.yeniYildaKalan || []).filter(row => row.neden === "yeni-yilda-degismis" && row.ad);
    if (kartlar.length) job.uyarilar.push(devirYenileIletisi("kart-yeni-yilda-kaldi", { kartlar: kartlar.slice(0, 5), adet: kartlar.length }));
  }
  // son-mm1 (S-MS-1 = A): durmuş Bitir'den sonra düzeltme oturumu — taban ve oturum dosyası (yenile-taban / yenile-kaynak; WAL eşleriyle) dışındaki her şey iş parçacığının çıktısıdır.
  const RENEW_SESSION_FILES = new Set(["yenile-taban.sqlite", "yenile-kaynak.sqlite"]);
  const renewFilesKept = job => [...RENEW_SESSION_FILES].every(name => existsSync(path.join(job.workDir, name)));
  async function clearRenewOutputs(job, ops = FILE_OPS) {
    if (!existsSync(job.workDir)) return;
    workDirOfCheck(job.workDir);
    for (const name of readdirSync(job.workDir)) {
      if (RENEW_SESSION_FILES.has(name.replace(/-(wal|shm|journal)$/, ""))) continue;
      await removeWithRetry(path.join(job.workDir, name), { label: "yenile-cikti", ops });
    }
  }
  // Oturum yeniden açılır: süre TAM süreyle yeniden başlar (POST /yenile'nin zamanlayıcısı); finishedAt boş (oturum sürüyor); durduAt son durmanın anı.
  function reopenRenew(job) {
    job.state = "oturum";
    job.asama = "oturum";
    job.finishedAt = "";
    job.durduAt = clockNow().toISOString();
    const limitMs = __devirUygulamaTest.yenileSure > 0 ? __devirUygulamaTest.yenileSure : RENEW_TIMEOUT_MS;
    job.expiresAt = new Date(clockNow().getTime() + limitMs).toISOString();
    clearTimeout(job.timer);
    job.timer = setTimeout(() => cancelRenew(job, "sure-doldu").catch(error => log?.warn?.(`Devir düzeltme oturumu süre aşımında kapatılamadı: ${error.message}`)), limitMs);
    job.timer.unref?.();
  }
  // İKİ DOSYANIN TAKASI (günlük devri-yenile.json; kesme noktasında YA önceki çift YA yenilenmiş çift — açılışta lib/devir/renew.mjs resolveRenewJournalSync).
  async function renewSwap(job, { company, admin, dataDir, livePath, year, raporJson, ops, hooks, st }) {
    const at = clockNow().toISOString();
    const step = async name => {
      job.asama = `yenile-takas-${name}`;
      await hooks.izle?.(job.asama);
      if (hooks.takasKes === name) throw takasStop("takas-kesildi", {}, new Error(`yenileme takası kesintisi (${name}; YALNIZ TEST)`));
      if (hooks.takasOl === name) await new Promise(() => {});
    };
    const archiveDir = archiveDirOf(dataDir, year);
    const newArchive = path.join(job.workDir, "arsiv.sqlite");
    const newYear = path.join(job.workDir, "yenile-yeni-yil.sqlite");
    const newSource = path.join(job.workDir, "yenile-kaynak.sqlite");
    const previous = companies.archiveOf(company.id, year);
    const patch = {
      runId: job.runId, sha256: await hashFile(newArchive), size: dataFileBytes(newArchive), schemaVersion: readArchiveFacts(newArchive)?.schemaVersion || previous.schemaVersion, renewedFrom: [...runChainOf(previous)],
      renewedAt: at, renewedBy: job.adminName, ledgerRule: LEDGER_RULE_VERSION, sourceSha256: await hashFile(newSource), verifiedAt: "",
    };
    const trashParent = renewTrashParent(dataDir, at, year);
    const trash = path.join(trashParent, year);
    const journal = { id: job.id, yil: year, oldRunId: job.oldRunId, runId: job.runId, eskiArsiv: trash, yeniArsiv: newArchive, yeniKaynak: newSource, eskiKayit: previous, kayit: patch, at, yapan: { id: admin.id || "", ad: job.adminName }, gerekce: job.gerekce };
    busyCompanies?.set(company.id, bakimKapisiIletisi({ label: job.label, reason: "devri-yenile" }).metin);
    await terminatePreviews(company.id);
    try {
      await closeCompany?.(company.id);
      await step("kapat");
      writeRenewJournal(dataDir, journal);
      st.journal = true;
      try {
        mkdirSync(trashParent, { recursive: true });
        await moveWithRetry(archiveDir, trash, { ops, label: "yenile-eski-arsiv" });
        await step("eski-arsiv");
        mkdirSync(archiveDir, { recursive: true });
        await moveWithRetry(newArchive, archiveFileOf(dataDir, year), { ops, label: "yenile-arsiv" });
        await moveWithRetry(newSource, path.join(archiveDir, DEVIR_SOURCE_FILE), { ops, label: "yenile-kaynak" });
        // Önceki raporlar arşivle birlikte kalır (devir-raporu-<çalışma>.json; Devir Raporu iki sürümü gösterir).
        for (const name of readdirSync(trash)) if (/^devir-raporu-devir-\d{4}-[a-z0-9-]+\.json$/.test(name)) copyFileSync(path.join(trash, name), path.join(archiveDir, name));
        if (existsSync(path.join(trash, DEVIR_REPORT_FILE))) copyFileSync(path.join(trash, DEVIR_REPORT_FILE), path.join(archiveDir, `devir-raporu-${job.oldRunId}.json`));
        await step("arsiv");
        await swapInRestoredFileAsync(newYear, livePath, { ops });
        st.swapped = true;
        await step("canli");
      } catch (error) {
        if (!st.swapped && !swappedLive(livePath, year, job.runId)) {
          // Önceki çift geri konur (yeni arşiv kaldırılmış arşivlere; eski arşiv yerine).
          try {
            if (existsSync(archiveDir) && existsSync(trash)) await moveWithRetry(archiveDir, path.join(trashParent, `${year}-yeni`), { label: "yenile-geri-yeni" });
            if (!existsSync(archiveDir) && existsSync(trash)) await moveWithRetry(trash, archiveDir, { label: "yenile-geri-eski" });
            removeRenewJournal(dataDir);
            st.journal = false;
          } catch (rollbackError) {
            log?.warn?.(`Devri Yenile geri dönüşü tamamlanamadı (${job.label}): ${rollbackError.message}; açılışta tamamlanır.`);
          }
          archiveCache?.()?.delete(archiveKey(company.id, year));
          throw error.devirTakas ? error : takasStop(TRANSIENT_FILE_ERRORS.includes(error?.code) ? "kilitli-dosya" : "takas-kesildi", {}, error);
        }
        st.swapped = true;
        log?.warn?.(`Devri Yenile takasından sonra kesinti (${job.label}: ${error?.message || error}); yenileme tamamlanıyor.`);
      }
      companies.updateArchive(company.id, year, patch);
      archiveCache?.()?.delete(archiveKey(company.id, year));
      // Canlı takas edildikten sonra kesinti yenilemeyi DURDURMAZ (çift artık yenilenmiş; rapor / iz / günlük temizliği sürer).
      await step("kayit").catch(error => log?.warn?.(`Devri Yenile kaydından sonra kesinti (${job.label}: ${error?.message || error}); yenileme tamamlanıyor.`));
      keptCards(job);
      try {
        const file = await writeDevirReport({ dataDir, year, entry: { runId: job.runId, companyId: company.id, label: job.label, cutoff: job.kesim, option: job.option, yedek: job.yedek, sonuc: job.sonuc }, admin, raporJson, ops });
        job.rapor = { yeni: path.basename(file), onceki: `devir-raporu-${job.oldRunId}.json` };
      } catch (error) {
        log?.warn?.(`Yenilenmiş Devir Raporu yazılamadı (${job.label}): ${error.message}`);
        job.uyarilar.push(devirTakasIletisi("rapor-yazilamadi"));
      }
      try {
        const db = openDatabase(livePath);
        try {
          createAudit(createStore(db), { now: () => clockNow() })(admin, "devir.renewed", job.runId, { year, cutoff: job.kesim, previousRunId: job.oldRunId, reason: job.gerekce, backup: job.yedek, secondConfirm: job.ikinciOnay, archiveSha256: patch.sha256 });
        } finally {
          db.close();
        }
      } catch (error) {
        log?.warn?.(`Devri Yenile izi yazılamadı (${job.label}): ${error.message}`);
      }
      removeRenewJournal(dataDir);
      st.journal = false;
      companies.reconcileArchives?.();
      job.canli.sonra = await liveDigest(livePath);
      job.canli.ayni = job.canli.once === job.canli.sonra;
      await removeRenewWork(job);
    } finally {
      busyCompanies?.delete(company.id);
    }
  }

  // 2.5.2 D4c TUR 3 (İş 1; tasarım docs/devir/2.5.2-DEVAM/d4c3-tasarim.md §a) — 001'İN YENİLEMESİ: takasın 001 deseni. Canlı 001 ortak katmanı da taşır → yeni yıl dosyası HAZIRLANIR
  // (geri-yukleme.json, yenile alanıyla) ve program yeniden başlarken uygulanır (app.mjs applyStagedRestore). Sıra: kapat → iz (yeni yıl dosyasına) → günlük → hazırlık → eski arşiv → yeni arşiv →
  // kayıt. Kayıttan ÖNCE hata: hazırlık iptal, önceki çift geri, günlük silinir (stopped). Kayıttan SONRA: yeniden başlatmada uygulanır (done). Açılışta günlük çözülür: uygulandıysa
  // "yenilendi", uygulanamadıysa (kayıttan önce süreç ölümü, deneme açılışı, okunamayan hazırlık) "onceki" — ARA DURUM YOK (lib/devir/renew.mjs resolveRenewJournalSync).
  async function renewSwapRoot(job, { company, admin, dataDir, livePath, year, raporJson, ops, hooks, st }) {
    const at = clockNow().toISOString();
    const step = async name => {
      job.asama = `yenile-takas-${name}`;
      await hooks.izle?.(job.asama);
      if (hooks.takasKes === name) throw takasStop("takas-kesildi", {}, new Error(`yenileme takası kesintisi (${name}; YALNIZ TEST)`));
      if (hooks.takasOl === name) await new Promise(() => {});
    };
    const archiveDir = archiveDirOf(dataDir, year);
    const newArchive = path.join(job.workDir, "arsiv.sqlite");
    const newYear = path.join(job.workDir, "yenile-yeni-yil.sqlite");
    const newSource = path.join(job.workDir, "yenile-kaynak.sqlite");
    const previous = companies.archiveOf(company.id, year);
    const patch = {
      runId: job.runId, sha256: await hashFile(newArchive), size: dataFileBytes(newArchive), schemaVersion: readArchiveFacts(newArchive)?.schemaVersion || previous.schemaVersion, renewedFrom: [...runChainOf(previous)],
      renewedAt: at, renewedBy: job.adminName, ledgerRule: LEDGER_RULE_VERSION, sourceSha256: await hashFile(newSource), verifiedAt: "",
    };
    const trashParent = renewTrashParent(dataDir, at, year);
    const trash = path.join(trashParent, year);
    const journal = { id: job.id, yil: year, oldRunId: job.oldRunId, runId: job.runId, yontem: "yeniden-baslatma", eskiArsiv: trash, yeniArsiv: newArchive, yeniKaynak: newSource, eskiKayit: previous, kayit: patch, at, yapan: { id: admin.id || "", ad: job.adminName }, gerekce: job.gerekce };
    await terminatePreviews(company.id);
    await closeCompany?.(company.id); // 001'in açık arşiv örnekleri (ortak katmanın bağlantısı açık kalır — dosya yeniden başlatmada değişir)
    await step("kapat");
    // Devir denetim izi YENİ YIL dosyasına (hazırlık uygulanınca canlıdadır; uygulanamazsa açılış izi devir.renew_failed canlıya yazılır).
    try {
      const db = openDatabase(newYear);
      try {
        createAudit(createStore(db), { now: () => clockNow() })(admin, "devir.renewed", job.runId, { year, cutoff: job.kesim, previousRunId: job.oldRunId, reason: job.gerekce, backup: job.yedek, secondConfirm: job.ikinciOnay, archiveSha256: patch.sha256, restart: true });
      } finally {
        db.close();
      }
    } catch (error) {
      log?.warn?.(`Devri Yenile izi yazılamadı (${job.label}): ${error.message}`);
    }
    // Başka bir 001 hazırlığı bu arada yazıldıysa (bakım kipinde beklenmez) üstüne yazılmaz.
    if (backups.pendingRestore?.()) throw takasStop("bekleyen-hazirlik", {}, new Error("bekleyen başka 001 hazırlığı"));
    writeRenewJournal(dataDir, journal);
    st.journal = true;
    let registered = false;
    try {
      await backups.stageRootDevir(admin, newYear, { devir: { runId: job.runId, year, cutoff: job.kesim, yenile: job.id }, ops });
      await step("hazirlik");
      mkdirSync(trashParent, { recursive: true });
      await moveWithRetry(archiveDir, trash, { ops, label: "yenile-eski-arsiv" });
      await step("eski-arsiv");
      mkdirSync(archiveDir, { recursive: true });
      await moveWithRetry(newArchive, archiveFileOf(dataDir, year), { ops, label: "yenile-arsiv" });
      await moveWithRetry(newSource, path.join(archiveDir, DEVIR_SOURCE_FILE), { ops, label: "yenile-kaynak" });
      for (const name of readdirSync(trash)) if (/^devir-raporu-devir-\d{4}-[a-z0-9-]+\.json$/.test(name)) copyFileSync(path.join(trash, name), path.join(archiveDir, name));
      if (existsSync(path.join(trash, DEVIR_REPORT_FILE))) copyFileSync(path.join(trash, DEVIR_REPORT_FILE), path.join(archiveDir, `devir-raporu-${job.oldRunId}.json`));
      await step("arsiv");
      companies.updateArchive(company.id, year, patch);
      registered = true;
      archiveCache?.()?.delete(archiveKey(company.id, year));
      await step("kayit");
    } catch (error) {
      if (!registered && companies.archiveOf(company.id, year)?.runId !== job.runId) {
        // Kayıt yazılmadı: hazırlık (bu işinse) iptal, önceki çift geri, günlük silinir → yenilemeden önceki hâl.
        try {
          if (backups.pendingRestore?.()?.devir?.yenile === job.id) backups.cancelRestore();
          if (existsSync(archiveDir) && existsSync(trash)) await moveWithRetry(archiveDir, path.join(trashParent, `${year}-yeni`), { label: "yenile-geri-yeni" });
          if (!existsSync(archiveDir) && existsSync(trash)) await moveWithRetry(trash, archiveDir, { label: "yenile-geri-eski" });
          removeRenewJournal(dataDir);
          st.journal = false;
        } catch (rollbackError) {
          log?.warn?.(`Devri Yenile geri dönüşü tamamlanamadı (${job.label}): ${rollbackError.message}; açılışta tamamlanır.`);
        }
        archiveCache?.()?.delete(archiveKey(company.id, year));
        throw error.devirTakas ? error : takasStop(TRANSIENT_FILE_ERRORS.includes(error?.code) ? "kilitli-dosya" : "takas-kesildi", {}, error);
      }
      // Kayıttan sonraki kesinti: hazırlık + arşiv + kayıt tamam → yeniden başlatmada uygulanır (ara durum yok).
      log?.warn?.(`Devri Yenile (001) kayıttan sonra kesildi (${job.label}: ${error?.message || error}); yeniden başlatmada uygulanır.`);
    }
    // Hazırlık bağlandı: bakım kipi yeniden başlatmaya kadar açık, günlük açılışta çözülür (silinmez).
    st.swapped = true;
    st.keep = true;
    companies.reconcileArchives?.();
    restartPending.set(company.id, { runId: job.id, year, at, reason: "devri-yenile" });
    keptCards(job);
    try {
      const file = await writeDevirReport({ dataDir, year, entry: { runId: job.runId, companyId: company.id, label: job.label, cutoff: job.kesim, option: job.option, yedek: job.yedek, sonuc: job.sonuc }, admin, raporJson, ops });
      job.rapor = { yeni: path.basename(file), onceki: `devir-raporu-${job.oldRunId}.json` };
    } catch (error) {
      log?.warn?.(`Yenilenmiş Devir Raporu yazılamadı (${job.label}): ${error.message}`);
      job.uyarilar.push(devirTakasIletisi("rapor-yazilamadi"));
    }
    await removeRenewWork(job);
    job.canli.sonra = await liveDigest(livePath);
    job.canli.ayni = job.canli.once === job.canli.sonra;
    const istendi = Boolean(requestRestart?.("devri-yenile"));
    job.sonuc = { ...(job.sonuc || {}), yenidenBaslatma: { gerekli: true, istendi } };
    job.asama = "yeniden-baslatma-bekliyor";
    job.uyarilar.push(devirYenileIletisi("yeniden-baslatma", { sirket: job.label, yil: year, istendi }));
  }

  router.get("/api/admin/maintenance", async ({ req, res }) => {
    const admin = auth.requirePermission(req, "system.manage");
    const ids = new Set(backups.accessible(admin).map(company => company.id));
    const status = maintenance.status();
    ok(res, { active: status.active.filter(item => ids.has(item.companyId)), lastAborted: status.lastAborted });
  });
  // 2.5.2 D4b tur 2: bakım kapısının iletisi (server/app.mjs) 001'in "yeniden başlatma bekliyor" hâlini buradan okur.
  return {
    restartPending: id => restartPending.has(String(id || "")),
    // 2.5.2 D4c TUR 2: düzeltme oturumu (app.mjs ?hofArchive=<yıl>&yenile=<oturum> yönlendirmesi) — yalnız AÇIK oturum.
    renewSession: id => {
      const job = renews.get(String(id || ""));
      return job && job.state === "oturum" ? { id: job.id, companyId: job.companyId, year: job.yil, cutoff: job.kesim, file: path.join(job.workDir, "yenile-kaynak.sqlite"), adminId: job.adminId } : null;
    },
  };
}
