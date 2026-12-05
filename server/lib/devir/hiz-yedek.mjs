// 2.5.2 A 20 (H1) — devir yedeğinin veri tabanı kopyasını (createBackup: VACUUM INTO + kullanım defteri + şirket kimliği) İŞ PARÇACIĞINDA alır.
// ÖLÇÜLDÜ (docs/devir/2.5.2-DEVAM/hiz20-rapor.md): 100 bin satırlık 001'de devir yedeğinin VACUUM INTO'su ana iş parçacığında ~240 ms (olay döngüsü bütçesi 50 ms;
// 1 M satırda ~2,4 sn). Bu işlev AYNI createBackup'ı iş parçacığında, canlı dosyaya açılan KISA SÜRELİ SALT OKUNUR bağlantıyla çağırır (devir iş parçacığının
// çalışma kopyasıyla aynı düzen — apply.mjs makeWorkCopies). Çağıran bakım kipinde olmalıdır (yazım yok; WAL'daki işlenmiş satırlar salt okunur bağlantıda görünür).
// Sonuç createBackup'ın dönüşüyle AYNI ({ name, path, size, folder, company, identity }); hata createBackup'ınki (ileti + kod) — iş parçacığı kapanırsa Error.
// Eşdeğerlik: test/devir-hiz-yedek.test.mjs (ana iş parçacığı ↔ iş parçacığı yedeği: dosya adı, tablolar ve satırlar aynı).
// KULLANIM (öneri yaması — lib/devir/devir-backups.mjs createDevirBackup; H2'de uygulanır): createBackup(db, …) yerine await createBackupInWorker({ dbPath, backupDir, options }).
import { isMainThread, parentPort, Worker, workerData } from "node:worker_threads";
import { createBackup } from "../backup.mjs";
import { openDatabase } from "../db.mjs";

const ENTRY = new URL(import.meta.url);
export const BACKUP_WORKER_TIMEOUT_MS = 30 * 60_000;

/** dbPath: canlı veri dosyası; backupDir + options: createBackup'ın aynı bağımsız değişkenleri (kopyalanabilir değerler). */
export function createBackupInWorker({ dbPath, backupDir, options = {}, timeoutMs = BACKUP_WORKER_TIMEOUT_MS }) {
  return new Promise((resolve, reject) => {
    let settled = false;
    const worker = new Worker(ENTRY, { workerData: { devirYedekVt: true, dbPath, backupDir, options }, name: "destekofis-devir-yedek" });
    worker.unref();
    const finish = (error, value) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      if (error) reject(error);
      else resolve(value);
      worker.terminate().catch(() => {});
    };
    const timer = setTimeout(() => finish(new Error("devir yedeği zamanında alınamadı")), timeoutMs);
    timer.unref?.();
    worker.on("message", message => {
      if (message?.ok) return finish(null, message.result);
      return finish(Object.assign(new Error(message?.message || "devir yedeği alınamadı"), { code: message?.code || undefined, stack: message?.stack || "" }));
    });
    worker.once("error", error => finish(error instanceof Error ? error : new Error(String(error))));
    worker.once("exit", code => finish(new Error(`devir yedeği iş parçacığı kapandı (kod ${code})`)));
  });
}

if (!isMainThread && workerData?.devirYedekVt) {
  let reply;
  let db = null;
  try {
    db = openDatabase(workerData.dbPath, { readOnly: true });
    reply = { ok: true, result: createBackup(db, workerData.backupDir, workerData.options || {}) };
  } catch (error) {
    reply = { ok: false, message: String(error?.message || error), code: error?.code || "", stack: String(error?.stack || "") };
  } finally {
    try {
      db?.close();
    } catch {
      // zaten kapalı
    }
  }
  parentPort.postMessage(reply);
}
