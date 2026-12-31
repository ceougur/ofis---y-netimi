// Otomatik güncellemenin akışı (servis yöneticisi içinde çalışır).
//
// Denetim: servis açılışında (ağ yoksa ilk 30 dakikada birkaç kez yeniden denenir) ve servis açıkken saatte bir (+ 5
//          dakikaya kadar rastgele kayma; 2.1.0'a kadar 6 saatte bir). "Kendiliğinden kur" ayarı KAPALIYKEN de denetlenir:
//          bulunan sürüm indirilmez, kurulmaz; yöneticiye Yönetim → Sistem → Güncellemeler'de ve zilde "Yeni sürüm hazır"
//          olarak görünür; "Şimdi Güncelle" ile kurulur.
// Kurulum ("kendiliğinden kur" AÇIKKEN): sunucu boştaysa (servis yöneticisine son 15 dakikadır sağlık/keşif dışında istek
//          gelmediyse) ya da mesai dışındaysa (hafta içi 20:00–07:00, hafta sonu; sunucunun yerel saati) hemen kurulur.
//          Mesai içinde kullanıcılar çalışırken bulunursa kurulmaz: paket HEMEN arka planda indirilir, doğrulanır ve açılır
//          (servis durmaz; "hazır — sunucu bir sonraki açılışta kuracak"); saatte bir yeniden bakılır, o anda boşta ya da
//          mesai dışıysa kurulur. Sunucu kapatılıp açılınca (çoğu ofiste her sabah) hazır paket uygulama BAŞLAMADAN kurulur:
//          önce en çok 60 sn'lik son denetim — daha yeni sürüm varsa o indirilip kurulur, ağ yoksa hazırdaki kurulur; denetim
//          hatasız döner ama hazırdaki sürüm yayında artık kurulabilir en yeni değilse (yayından geri çekildi) kurulmaz, silinir
//          ve Yönetim → Sistem'de "yayından kaldırıldığı için kurulmadı" görünür (yayındaki en yeni çalışandan yeniyse o kurulur). Hazır
//          paket yoksa açılışta uygulama başlar, denetim arka planda yapılır; bulunan sürüm (henüz istek gelmediği için)
//          hemen kurulur. Yönetici her zaman "Şimdi Güncelle" diyebilir.
// Kurulum adımları: yeni sürüm uygulama çalışırken indirilip doğrulanır → kısa bir bakım penceresinde ("Sistem
//          güncelleniyor…") eski sürüm durdurulur, veritabanı yedeklenir, yeni sürüm deneme kipinde açılır → sağlık
//          kontrolü geçerse onaylanır; geçmezse önceki sürüme dönülür ve o sürüm bir daha kendiliğinden denenmez.
import { isInstalledVersion, pruneVersions, readCurrent, versionDir, writeCurrent } from "./app-layout.mjs";
import { compareVersions } from "./semver.mjs";
import { UpdateError } from "./update-envelope.mjs";

const RECENT_CHECK_MS = 10 * 60_000;
// v2.0.17 (müşteri: "güncelleme geç geliyor" — servis 22 saat açıkken yeni sürüm hiç denetlenmiyordu): servis açıkken
// sessiz denetim. 2.1.0: 6 saatten saate indi (ofislerin çoğu sunucuyu akşam kapatıyor; gün içinde bulunan sürüm arka planda
// indirilip ertesi sabahki açılışta kurulur). GitHub yükü: saatte 1 API isteği (son 10 yayın) + yalnız yeni sürüm varken
// imzalı bildirge (github.com indirme adresi, API sınırına sayılmaz); kimliksiz sınır saatte 60 istek.
const PERIODIC_CHECK_MS = 60 * 60_000;
const PERIODIC_JITTER_MS = 5 * 60_000;
// Açılışta hazır paket varken kurmadan önceki son denetimin (ve gerekirse daha yeni paketin indirilmesinin) üst sınırı.
const STARTUP_CHECK_MS = 60_000;
const DEFER_RECHECK_MS = 60 * 60_000;
// Mesai dışı: hafta içi 20:00–07:00 ve hafta sonu (yerel saat).
export function isQuietTime(date = new Date()) {
  const day = date.getDay();
  const hour = date.getHours();
  return day === 0 || day === 6 || hour < 7 || hour >= 20;
}

const summarize = found =>
  found
    ? { version: found.version, notes: found.manifest.notes, releasedAt: found.manifest.releasedAt, size: found.manifest.package.size, channel: found.manifest.channel, releaseUrl: found.releaseUrl || null }
    : null;

export function createUpdateOrchestrator({ updater, controller, appsDir, runningVersion, runningDir = null, log, retryDelays = [60_000, 180_000, 600_000, 1_200_000], trialTimeoutMs = 90_000, periodicCheckMs = PERIODIC_CHECK_MS, periodicJitterMs = PERIODIC_JITTER_MS, deferRecheckMs = DEFER_RECHECK_MS, startupCheckMs = STARTUP_CHECK_MS, quietTime = isQuietTime, random = Math.random, applyDelayMs = 400, waitingSwap = () => "" }) {
  const status = { state: "idle", progress: null, lastFound: null, lastFoundAt: 0, lastResult: null, incompatible: null, lastError: null, skipped: [] };
  const aborter = new AbortController();
  let job = null;
  let checking = null;
  let retryTimer = null;
  let applyTimer = null;
  let periodicTimer = null;
  let deferTimer = null;
  let deferred = null;
  let preparing = null;
  let preparingVersion = null;
  let retryIndex = 0;
  let stopped = false;
  const now = () => new Date().toISOString();
  // 2.5.0 D2 (DEVIR-PLANI G1.1; docs/devir/D2-ALTYAPI-TASARIM.md §5.3): uygulama bir şirketi BAKIM KİPİNE (yıl sonu devri) alınca "update:hold" ister; tutma
  // varken güncelleme KURULMAZ (kendiliğinden, ertelenmiş ya da "Şimdi Güncelle"). Tutma SÜRELİDİR (uygulama kip sürdükçe yeniler): uygulama ölürse düşer.
  const holds = new Map(); // anahtar (şirket kimliği) → bitiş (ms)
  const HOLD_MAX_MS = 2 * 60 * 60_000;
  const held = () => {
    const at = Date.now();
    for (const [key, until] of holds) if (until <= at) holds.delete(key);
    return holds.size > 0 || swapWaits();
  };
  // 2.5.8 ET-56 (S-258-13 = A): ilk şirketin hazırlanmış yıl sonu devri (ya da geri yüklemesi) ancak program açılırken, hazırlayan sürümle uygulanır; önce yeni sürüm kurulursa uygulanmaz ve kullanıcı
  // devri baştan yapar. İşaret (waitingSwap: dosyanın kimliği, yoksa "") dururken güncelleme kurulmaz. Uygulama bir kez açılmayı denediyse aynı işaret artık bekletmez (silinemeyen dosya ya da açılamayan
  // sürüm güncellemeyi sonsuza dek durdurmasın).
  let triedSwap = "";
  const swapWaits = () => {
    const id = waitingSwap();
    return Boolean(id) && id !== triedSwap;
  };
  const heldText = () => (holds.size ? "Bir şirkette yıl sonu devri sürüyor; güncelleme devir bitince" : "İlk şirketin hazırlanan yıl sonu devri ya da geri yüklemesi programın yeniden açılmasını bekliyor; güncelleme o uygulandıktan sonra");
  // Bulunan sürüm çalışan uygulamadan gerçekten yeni mi? (Servis yöneticisi yeniden başlamadan sürüm değişmiş olabilir.)
  const newer = found => Boolean(found?.version) && compareVersions(found.version, controller.appVersion()) > 0;

  function publicStatus() {
    const cfg = updater.config();
    const saved = updater.state();
    return {
      enabled: true,
      autoUpdate: cfg.enabled,
      channel: cfg.channel,
      currentVersion: controller.appVersion(),
      state: status.state,
      progress: status.progress,
      available: newer(status.lastFound) ? summarize(status.lastFound) : null,
      incompatible: status.incompatible,
      lastCheck: saved.lastCheck,
      lastResult: status.lastResult,
      lastError: status.lastError,
      failedVersions: Object.keys(saved.failed),
      // v2.0.17: bulunan sürüm mesai dışına ertelendi (yönetici "Şimdi Güncelle" ile hemen kurabilir).
      deferred: deferred ? { version: deferred.version, since: deferred.since } : null,
      // 2.1.0: arka planda indirilmiş, doğrulanmış ve açılmış paket — sunucu bir sonraki açılışta (ya da boşta / mesai dışında) kurar.
      prepared: saved.prepared && compareVersions(saved.prepared.version, controller.appVersion()) > 0 ? { version: saved.prepared.version, stagedAt: saved.prepared.stagedAt } : null,
      preparing: preparingVersion,
      periodicCheckMs,
      skippedVersions: status.skipped,
      history: saved.history.slice(-10).reverse(),
    };
  }

  function scheduleRetry() {
    if (stopped || retryIndex >= retryDelays.length) return;
    const delay = retryDelays[retryIndex];
    retryIndex += 1;
    clearTimeout(retryTimer);
    retryTimer = setTimeout(() => runCheck({ auto: true }).catch(() => {}), delay);
    retryTimer.unref?.();
    log.info(`Güncelleme denetimi ${Math.round(delay / 1000)} sn sonra yeniden denenecek.`);
  }

  async function runCheck({ auto = false, attempts = 1, signal = null } = {}) {
    if (checking) return checking;
    if (job) return { status: "busy" };
    checking = (async () => {
      status.state = "checking";
      try {
        const result = await updater.check({ signal: signal || aborter.signal, attempts });
        status.lastFound = result.status === "available" && newer(result) ? result : null;
        status.lastFoundAt = Date.now();
        status.incompatible = result.status === "incompatible" ? { version: result.version, reason: result.reason } : null;
        status.lastError = result.status === "error" ? result.reason : null;
        status.skipped = result.skipped || [];
        return result;
      } finally {
        status.state = job ? status.state : "idle";
        checking = null;
      }
    })();
    const result = await checking;
    if (auto && !stopped) withdrawPreparedIfGone(result);
    if (auto && !stopped) {
      if (result.status === "available" && newer(result)) {
        if (updater.config().enabled && !held() && (quietTime() || !controller.busy?.())) install(result);
        else {
          defer(result);
          if (updater.config().enabled) prepareLater(result);
        }
      } else if (result.status === "error" && result.retryable) scheduleRetry();
    }
    return result;
  }
  // Çalışırken (periyodik denetim) hazırdaki paketin yayından geri çekildiği görülürse açılış yolundaki (installPreparedAtStartup) kararın
  // aynısı verilir: günlük + "prepared-withdrawn" kaydı + hazır paket silinir. 15.10.2026 (CI #744/#745 Windows, test (2)): yayın listesi
  // değişince servis durdurulurken periyodik denetim araya giriyor, geri çekilen 9.0.2 sessizce (kayıtsız) 9.0.1 ile değişiyordu.
  function withdrawPreparedIfGone(latest) {
    const prepared = updater.state?.().prepared;
    if (!prepared || !updater.discardPrepared || !updater.addHistory) return;
    if (latest.status === "available" && compareVersions(latest.version, prepared.version) >= 0) return;
    if (latest.status !== "available" && latest.status !== "up-to-date") return;
    const reason = `${prepared.version} sürümü yayından kaldırıldığı için kurulmadı (son denetim: ${latest.status === "available" ? `yayındaki en yeni ${latest.version}` : "yayında daha yeni sürüm yok"}); hazırdaki paket silindi.`;
    log.warn?.(reason);
    updater.addHistory("prepared-withdrawn", { version: prepared.version, reason });
    updater.discardPrepared({ all: true, protectedDirs: [controller.appDir(), runningDir] });
    status.lastResult = { outcome: "withdrawn", version: prepared.version, reason, at: now() };
  }
  // Hemen kurulmayan sürüm: yönetici panelinde "hazır" görünür. "Kendiliğinden kur" kapalıysa öyle kalır (yönetici Şimdi
  // Güncelle der). Açıksa (mesai içinde kullanıcılar çalışıyordu) saatte bir yeniden bakılır — o anda sunucu 15 dakikadır
  // boşsa ya da mesai dışıysa kendiliğinden kurulur.
  function defer(found) {
    if (!deferred || deferred.version !== found.version) {
      deferred = { version: found.version, since: now() };
      log.info(`${found.version} sürümü hazır; ${updater.config().enabled ? "kullanıcılar çalışıyor; paket arka planda indirilip doğrulanacak, sunucu bir sonraki açılışta ya da 15 dakika boş kalınca / mesai dışında kendiliğinden kuracak (saatte bir bakılır)" : "kendiliğinden kurulum kapalı, kurulmayacak"} (Yönetim → Sistem → Şimdi Güncelle ile hemen kurulabilir).`);
    }
    clearTimeout(deferTimer);
    if (!updater.config().enabled || stopped) return;
    deferTimer = setTimeout(() => {
      // Bu arada yönetici "kendiliğinden kur"u kapattıysa ertelenen sürüm kurulmaz (yalnız "hazır" görünür).
      if (stopped || job || !updater.config().enabled) return;
      if (status.lastFound && newer(status.lastFound) && !held() && (quietTime() || !controller.busy?.())) install(status.lastFound);
      else runCheck({ auto: true }).catch(() => {});
    }, deferRecheckMs);
    deferTimer.unref?.();
  }
  // Kullanıcılar çalışırken bulunan sürümün paketi hemen arka planda indirilir, doğrulanır, açılır (servis durmaz). Yalnız
  // "kendiliğinden kur" açıkken. Hazırda yalnız en yeni paket durur (updater.prepare öbürlerini siler).
  function prepareLater(found) {
    if (stopped || job || !updater.prepare || !updater.config().enabled) return null;
    if (preparing) {
      if (preparingVersion === found.version) return preparing;
      // Hazırlık sürerken daha yeni sürüm bulundu: bitince yeniden denenir (bir sonraki saatlik denetim de yakalar).
      preparing.finally(() => status.lastFound && newer(status.lastFound) && compareVersions(status.lastFound.version, found.version) >= 0 && prepareLater(status.lastFound));
      return preparing;
    }
    preparingVersion = found.version;
    preparing = (async () => {
      try {
        await updater.prepare(found, { signal: aborter.signal, protectedDirs: [controller.appDir(), runningDir] });
        log.info(`${found.version} sürümü arka planda indirildi ve doğrulandı; sunucu bir sonraki açılışta (ya da boşta / mesai dışında) kuracak.`);
      } catch (error) {
        if (error?.code !== "ABORTED") log.warn?.(`${found.version} sürümü arka planda hazırlanamadı (bir sonraki denetimde yeniden denenecek): ${error.message}`);
      } finally {
        preparing = null;
        preparingVersion = null;
      }
    })();
    return preparing;
  }

  function schedulePeriodic() {
    if (stopped || !periodicCheckMs) return;
    clearTimeout(periodicTimer);
    const delay = periodicCheckMs + Math.floor(random() * periodicJitterMs);
    periodicTimer = setTimeout(() => {
      schedulePeriodic();
      // "Kendiliğinden kur" kapalıyken de denetlenir; kurulup kurulmayacağına runCheck karar verir.
      if (job) return;
      runCheck({ auto: true }).catch(error => log.error("Periyodik güncelleme denetimi hatası", error));
    }, delay);
    periodicTimer.unref?.();
  }

  // Yeni sürümü deneme kipinde açar; başarılıysa onaylar, değilse önceki sürüme döner.
  async function trial(info) {
    const ready = await controller.startTrial(trialTimeoutMs);
    let reason = ready ? null : "Yeni sürüm zamanında başlatılamadı veya açılırken kapandı.";
    if (!reason) {
      const probe = await controller.probe(info.version);
      if (!probe.ok) reason = probe.reason;
    }
    if (!reason) {
      updater.confirm(info.version);
      updater.discardPrepared?.({ protectedDirs: [controller.appDir(), runningDir] });
      controller.release();
      status.lastResult = { outcome: "success", version: info.version, previous: info.previous || null, at: now() };
      log.info(`DestekOfis ${info.version} sürümüne güncellendi${info.previous ? ` (önceki ${info.previous})` : ""}.`);
      const removed = pruneVersions(appsDir, [info.version, info.previous, runningVersion]);
      if (removed.length) log.info(`Eski sürüm klasörleri silindi: ${removed.join(", ")}`);
      return true;
    }
    log.error(`${info.version} sürümü doğrulanamadı: ${reason}`);
    await controller.stop();
    const previousDir = info.previousDir || (info.previous && isInstalledVersion(appsDir, info.previous) ? versionDir(appsDir, info.previous) : null);
    if (!previousDir) {
      log.error("Dönülecek önceki sürüm bulunamadı; mevcut sürüm yeniden başlatılıyor.");
      controller.release();
      await controller.start();
      return false;
    }
    try {
      const schemaNow = controller.schemaVersion();
      if (info.backup && Number.isInteger(info.schemaBefore) && Number.isInteger(schemaNow) && schemaNow > info.schemaBefore) {
        controller.backupDatabase(`basarisiz-guncelleme-${info.version}`);
        controller.restoreDatabase(info.backup);
        log.info(`Veritabanı güncelleme öncesi yedeğe döndürüldü: ${info.backup}`);
      }
    } catch (error) {
      log.error("Veritabanı güncelleme öncesi hâline döndürülemedi", error);
    }
    // 2.5.0 BS-7: 001 dışındaki şirketler — deneme sırasında yeni sürümün göç ettirdiği her şirket kendi güncelleme öncesi yedeğine döner (yedeği yoksa
    // şirket yeni şemada kalır ve uygulamanın şema kapısı onu yalnız görüntülenir açar).
    try {
      const restored = controller.restoreCompanies?.(info.companies, `basarisiz-guncelleme-${info.version}`) || [];
      if (restored.length) log.info(`Güncelleme öncesi yedeğe döndürülen öbür şirketler: ${restored.join(", ")}`);
    } catch (error) {
      log.error("Öbür şirketler güncelleme öncesi hâline döndürülemedi", error);
    }
    updater.rollback({ version: info.version, previous: info.previous, reason });
    updater.discardPrepared?.({ protectedDirs: [previousDir, runningDir] });
    controller.setAppDir(previousDir);
    controller.release();
    controller.setPhase("restarting", "Önceki sürüme dönülüyor");
    await controller.start();
    status.lastResult = { outcome: "rolled-back", version: info.version, previous: info.previous, reason, at: now() };
    log.error(`${info.version} kurulamadı; ${info.previous} sürümüne dönüldü. Bu sürüm bir daha kendiliğinden denenmeyecek.`);
    return false;
  }

  function install(found) {
    if (job) return job;
    if (!newer(found)) {
      log.info(`${found?.version} sürümü zaten çalışıyor; kurulum atlandı.`);
      status.lastFound = null;
      return Promise.resolve();
    }
    job = (async () => {
      // Arka planda hazırlık sürüyorsa önce biter (aynı paket iki kez indirilmesin).
      if (preparing) await preparing.catch(() => {});
      const from = controller.appVersion();
      const fromDir = controller.appDir();
      const version = found.version;
      let activated = false;
      try {
        // Hazır pakette yeniden indirilmez (yeniden doğrulanır).
        const ready = !found.zipPath && updater.loadPrepared ? updater.loadPrepared() : null;
        const source = ready?.ok && ready.found.version === version ? { ...found, zipPath: ready.found.zipPath } : found;
        status.state = "downloading";
        status.progress = { received: 0, total: found.manifest.package.size };
        if (source.zipPath) log.info(`${version} sürümü hazırdaki paketten kuruluyor (paket yeniden doğrulanıyor; indirme yok)…`);
        else log.info(`${version} sürümü indiriliyor (${Math.ceil(found.manifest.package.size / 1024)} KB)…`);
        const zip = await updater.download(source, { signal: aborter.signal, onProgress: progress => (status.progress = progress) });
        status.state = "installing";
        status.progress = null;
        const dir = updater.stage(found, zip, { protectedDirs: [fromDir, runningDir] });
        if (stopped || controller.stopping()) return;
        // Eski sürüm hâlâ açılıyorsa (ör. veritabanı göçü) yarıda kesmemek için hazır olmasını bekle.
        await controller.waitReady?.(30_000);
        // 2.5.0 D2: indirme sürerken bir şirket bakım kipine (devir) girdiyse eski sürüm durdurulmaz — kurulum burada bırakılır (periyodik denetim yeniden bulur).
        if (held()) {
          status.lastResult = { outcome: "held", version, reason: `${heldText()} kurulacak.`, at: now() };
          log.info(`${version} sürümü şimdi kurulmadı. ${heldText()} yeniden denenecek.`);
          return;
        }
        status.state = "switching";
        controller.setPhase("updating", `${version} sürümüne geçiliyor`);
        await controller.stop();
        const schemaBefore = controller.schemaVersion();
        let backup = null;
        try {
          backup = controller.backupDatabase(`guncelleme-oncesi-${from}`);
        } catch (error) {
          throw new UpdateError(`Güncelleme öncesi veritabanı yedeği alınamadı: ${error.message}`, "BACKUP_FAILED");
        }
        // 2.5.0 BS-7: öbür şirketlerin şeması + güncelleme öncesi yedeği (alınamayan şirket güncellemeyi durdurmaz; kapı korur).
        let companies = [];
        try {
          companies = controller.backupCompanies?.(`guncelleme-oncesi-${from}`) || [];
        } catch (error) {
          log.warn?.(`Öbür şirketlerin güncelleme öncesi yedeği alınamadı: ${error.message}`);
        }
        updater.activate({ version, previous: from, backup: backup?.name, schemaBefore, companies });
        activated = true;
        controller.setAppDir(dir);
        await trial({ version, previous: from, previousDir: fromDir, backup: backup?.name, schemaBefore, companies });
      } catch (error) {
        const reason = error instanceof UpdateError ? error.message : `Beklenmeyen hata: ${error.message}`;
        status.lastResult = { outcome: "failed", version, reason, at: now() };
        updater.addHistory("error", { version, reason });
        log.error(`Güncelleme (${version}) tamamlanamadı: ${reason}`);
        if (activated) writeCurrent(appsDir, { version: from, rolledBackFrom: version, selectedAt: now() });
        if (!controller.isRunning() && !controller.stopping()) {
          controller.setAppDir(fromDir);
          controller.release();
          await controller.start();
        }
        if (error.retryable && !stopped) scheduleRetry();
      } finally {
        status.state = "idle";
        status.progress = null;
        status.lastFound = null;
        deferred = null;
        clearTimeout(deferTimer);
        job = null;
      }
    })();
    return job;
  }

  async function startup() {
    const current = readCurrent(appsDir);
    if (current?.fallbackFrom) {
      const reason = "Yeni sürümün servis yöneticisi açılamadı; önceki sürüme dönüldü.";
      updater.recordFailure(current.fallbackFrom, reason);
      status.lastResult = { outcome: "rolled-back", version: current.fallbackFrom, previous: current.version, reason, at: now() };
      writeCurrent(appsDir, { ...current, fallbackFrom: undefined, rolledBackFrom: current.fallbackFrom });
    }
    let checkedAtStartup = false;
    if (current?.pending && current.version === controller.appVersion()) {
      log.info(`${current.version} sürümü önceki açılışta etkinleştirilmiş ama onaylanmamış; deneme açılışı yapılıyor.`);
      controller.setPhase("updating", `${current.version} sürümü doğrulanıyor`);
      await trial({ version: current.version, previous: current.previous, backup: current.backup, schemaBefore: current.schemaBefore, companies: current.companies });
    } else {
      const swap = waitingSwap();
      if (swap) log.info("İlk şirketin yıl sonu devri ya da geri yüklemesi uygulanacak; hazır güncelleme varsa ondan sonra kurulur.");
      else checkedAtStartup = await installPreparedAtStartup();
      if (!controller.isRunning() && !stopped) await controller.start();
      if (swap) {
        // Büyük dosyada uygulama uzun sürebilir; hazır olmadan denetim başlarsa kurulum uygulamayı yarıda kapatırdı.
        await controller.waitReady?.(trialTimeoutMs);
        triedSwap = swap;
      }
    }
    // "Kendiliğinden kur" kapalıyken de açılışta denetlenir (2.1.0); kapalıysa bulunan sürüm yalnız "hazır" görünür.
    if (!stopped && !checkedAtStartup) runCheck({ auto: true }).catch(error => log.error("Güncelleme denetimi hatası", error));
    schedulePeriodic();
  }

  // Açılışta hazır paket: uygulama başlamadan kurulur (kullanıcılar bağlanmadan; bu sırada bakım sayfası görünür). Önce en çok
  // startupCheckMs'lik son denetim: daha yeni sürüm varsa o indirilip kurulur (tek geçiş); ağ yoksa ya da süre dolarsa hazırdaki.
  // Dönen değer: açılış denetimi yapıldı mı (yapıldıysa uygulama açıldıktan sonra yeniden denetlenmez).
  async function installPreparedAtStartup() {
    if (!updater.loadPrepared) return false;
    if (!updater.config().enabled) {
      updater.discardPrepared({ all: true, protectedDirs: [controller.appDir(), runningDir] });
      return false;
    }
    const ready = updater.loadPrepared();
    if (!ready?.ok) {
      if (ready) status.lastResult = { outcome: "failed", version: ready.version, reason: `Hazırdaki paket kurulmadı: ${ready.reason}`, at: now() };
      return false;
    }
    let target = ready.found;
    controller.setPhase("updating", `${target.version} sürümü kuruluyor`);
    log.info(`Açılışta hazır güncelleme var (${target.version}); kurmadan önce son denetim (en çok ${Math.round(startupCheckMs / 1000)} sn).`);
    const deadline = AbortSignal.any([aborter.signal, AbortSignal.timeout(startupCheckMs)]);
    const latest = await runCheck({ signal: deadline }).catch(error => ({ status: "error", reason: error.message }));
    // Son denetim HATASIZ döndü ama hazırdaki sürüm yayın listesinde kurulabilir en yeni değil (yayından geri çekildi: kaynak
    // "güncel" diyor ya da en yeni yayın hazırdakinden eski): hazır paket kurulmaz, silinir. Daha eski ama çalışandan yeni bir
    // sürüm yayındaysa o indirilip kurulur (tek geçiş). Ağ hatasında bu karar verilemez → hazırdaki kurulur (aşağıda).
    if (latest.status !== "error" && !(latest.status === "available" && compareVersions(latest.version, target.version) >= 0)) {
      const reason = `${target.version} sürümü yayından kaldırıldığı için kurulmadı (son denetim: ${latest.status === "available" ? `yayındaki en yeni ${latest.version}` : latest.status === "up-to-date" ? "yayında daha yeni sürüm yok" : latest.reason || latest.status}); hazırdaki paket silindi.`;
      log.warn?.(reason);
      updater.addHistory("prepared-withdrawn", { version: target.version, reason });
      updater.discardPrepared({ all: true, protectedDirs: [controller.appDir(), runningDir] });
      status.lastResult = { outcome: "withdrawn", version: target.version, reason, at: now() };
      if (stopped || latest.status !== "available" || !newer(latest)) return true;
      await install(latest);
      return true;
    }
    if (latest.status === "available" && compareVersions(latest.version, target.version) > 0) {
      try {
        await updater.prepare(latest, { signal: deadline, protectedDirs: [controller.appDir(), runningDir] });
        const newest = updater.loadPrepared();
        if (newest?.ok && newest.found.version === latest.version) target = newest.found;
      } catch (error) {
        log.warn?.(`Daha yeni sürüm (${latest.version}) açılışta indirilemedi (${error.message}); hazırdaki ${target.version} kuruluyor.`);
        const again = updater.loadPrepared();
        if (!again?.ok) return latest.status !== "error";
        target = again.found;
      }
    } else if (latest.status === "error") log.info(`Açılıştaki son denetim yapılamadı (${latest.reason}); hazırdaki ${target.version} kuruluyor.`);
    if (stopped) return true;
    await install(target);
    return latest.status !== "error";
  }

  async function handle(action, payload = {}) {
    if (action === "status") return publicStatus();
    if (action === "check") {
      // Elle denetim: 3 deneme (artan bekleme), updater.check içinde.
      await runCheck({ attempts: 3 });
      return publicStatus();
    }
    if (action === "config") {
      updater.saveConfig(payload);
      // Ayar değişince bekleyen sürümün zamanlayıcısı yeniden kurulur: açıldıysa saatlik bakış başlar (ve paket arka planda
      // hazırlanır), kapandıysa durur ve hazırdaki paket silinir (yönetici kendiliğinden kurulum istemiyor).
      if (!updater.config().enabled) updater.discardPrepared?.({ all: true, protectedDirs: [controller.appDir(), runningDir] });
      if (status.lastFound && newer(status.lastFound) && !job) {
        defer(status.lastFound);
        if (updater.config().enabled) prepareLater(status.lastFound);
      } else if (!updater.config().enabled) clearTimeout(deferTimer);
      return publicStatus();
    }
    if (action === "hold") {
      // 2.5.0 D2: { key, on, ttlMs } — switching: güncelleme şu an eski sürümü durdurma / yeni sürümü açma adımında (uygulama bakım kipini açmaz).
      const key = String(payload.key || "").slice(0, 120);
      if (!key) throw new UpdateError("Tutma anahtarı gerekli.", "BAD_REQUEST");
      if (payload.on) holds.set(key, Date.now() + Math.max(60_000, Math.min(HOLD_MAX_MS, Number(payload.ttlMs) || 30 * 60_000)));
      else holds.delete(key);
      held();
      return { held: [...holds.keys()], switching: status.state === "switching" };
    }
    if (action === "apply") {
      if (job) throw new UpdateError("Bir güncelleme zaten sürüyor.", "BUSY");
      if (held()) throw new UpdateError(`${heldText()} kurulabilir.${holds.size ? "" : " Programı kapatıp açın, sonra yeniden deneyin."}`, "MAINTENANCE");
      if (payload.retryFailed) {
        // Yönetici daha önce kurulamayan sürümü yeniden denemek istedi.
        for (const version of Object.keys(updater.state().failed)) updater.clearFailure(version);
        status.lastFound = null;
      }
      let found = status.lastFound && Date.now() - status.lastFoundAt < RECENT_CHECK_MS && newer(status.lastFound) ? status.lastFound : null;
      if (!found) {
        const result = await runCheck();
        found = result.status === "available" ? result : null;
      }
      if (!newer(found)) throw new UpdateError(status.incompatible?.reason || status.lastError || `Kurulacak yeni bir sürüm yok; sistem güncel (${controller.appVersion()}).`, "NOTHING_TO_INSTALL");
      // Yanıt yöneticinin tarayıcısına ulaşsın diye kurulum kısa bir gecikmeyle başlar.
      clearTimeout(applyTimer);
      applyTimer = setTimeout(() => install(found), applyDelayMs);
      return { ...publicStatus(), accepted: true, version: found.version };
    }
    throw new UpdateError("Bilinmeyen güncelleme işlemi.", "UNKNOWN_ACTION");
  }

  function stop() {
    stopped = true;
    aborter.abort();
    clearTimeout(retryTimer);
    clearTimeout(applyTimer);
    clearTimeout(periodicTimer);
    clearTimeout(deferTimer);
  }

  return { startup, handle, status: publicStatus, runCheck, install, stop, schedulePeriodic, idle: () => Promise.all([job, checking, preparing].map(item => (item || Promise.resolve()).catch(() => {}))) };
}
