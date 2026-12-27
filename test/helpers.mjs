// Test yardımcıları: geçici klasörlerle sunucu başlatma ve çerezli HTTP istemcisi.
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { createApp } from "../server/app.mjs";
import { REAL_DATE } from "./fixtures/surec-saati.mjs";

export const ADMIN_PASSWORD = "Test-Admin-2026!";

// 2.5.0 Ç3 tur 2 (ders 20 — "dondurma arkada sürüyor" penceresini ZORLA üretmek): HOF_TEST_DONMA_GECIKME_MS verilirse kendi kancası olmayan her test sunucusunda dondurma
// tamamlanmadan önce o kadar bekler (iş parçacığı yolu, "before-done"). Dönem kilidi ucu arka işi en çok LOCK_WAIT_MS (5 sn) bekler; gecikme bunu aşarsa (ör. 6000) yanıt
// dondurma bitmeden gelir ve kilitten hemen sonra donmuş defteri okuyan ya da kilitli döneme yakın yazan testler bu pencerede koşar. Varsayılan kapalı (CI ve npm test
// etkilenmez); yalnız komşu taraması için elle verilir.
const FREEZE_DELAY_MS = Number(process.env.HOF_TEST_DONMA_GECIKME_MS) || 0;
const freezeDelayHook = () => ({ fn: phase => (phase === "before-done" ? new Promise(resolve => setTimeout(resolve, FREEZE_DELAY_MS)) : undefined) });

export async function startTestServer(options = {}) {
  const root = mkdtempSync(path.join(tmpdir(), "destekofis-test-"));
  trackTestDir(root);
  const dataDir = options.dataDir || path.join(root, "data");
  const backupDir = options.backupDir || path.join(root, "backups");
  if (options.prepare) options.prepare({ dataDir, backupDir });
  const app = createApp({
    dataDir,
    backupDir,
    logLevel: "silent",
    scheduleBackups: false,
    // Zamanlanmış Sheet eşitlemesi testlerde kapalıdır (gerekirse ortam değişkeniyle açılır).
    env: { HUKUK_ADMIN_PASSWORD: options.adminPassword ?? ADMIN_PASSWORD, HUKUK_DATASET_AUTOSYNC: "0", ...(options.env || {}) },
    fetchImpl: options.fetchImpl,
    // Lisans kilidi yalnızca lisans testlerinde uygulanır (test/license.test.mjs); diğer testler lisanslı gibi çalışır.
    license: options.license ?? { enforce: false, machineId: "0123456789abcdef0123456789abcdef" },
    startLicenseTimers: options.startLicenseTimers ?? false,
    // e-Belge bağlantısı programda kapalıdır; yalnız entegratör testleri açar.
    ...(options.edocEnabled ? { edocEnabled: true } : {}),
    ...(options.edocLive ? { edocLive: true } : {}),
    ...(options.esmmEnabled ? { esmmEnabled: true } : {}),
    // 2.4.3 (H7): iptal öncesi "işleniyor" durumunun yeniden sorulma aralıkları (üretimde 1 sn + 2 sn); testler kısa verir.
    ...(options.edocStatusPollMs ? { edocStatusPollMs: options.edocStatusPollMs } : {}),
    // Dar kontrol 2.4.3 (Y1): Tümünü Gönder'in istek başına süre bütçesi (üretimde 10 sn).
    ...(options.edocSendBudgetMs ? { edocSendBudgetMs: options.edocSendBudgetMs } : {}),
    // 2.4.2: test serisi (TEF/TEA/TES) üretimde firmaya özgü rastgele büyük numaradan başlar (EDM test hesabı ortak). Eski testler numarayı
    // 1'den bekler; üretim davranışını deneyen test testSeriesStart: null verir (üretimdeki gibi rastgele).
    ...(options.testSeriesStart === null ? {} : { testSeriesStart: options.testSeriesStart || (() => 1) }),
    ...(options.fxEnabled ? { fxEnabled: true } : {}),
    // Bu sürümde olmayan banka özelliklerinin gizli ayarlarını değiştiren testler (doğrulama kuralları, Elle Banka Fişi).
    ...(options.bankLater ? { bankLater: true } : {}),
    ...(options.bankPickLegacy ? { bankPickLegacy: true } : {}),
    // 2.4.5 madde 4: tablonun ödeme kalemlerini zil / Takvim / Vade Takip / Projeksiyon'da gösteren 2.4.4 davranışı (tablo takvim motorunu bu uçlardan sınayan testler).
    ...(options.legacyTableDues ? { legacyTableDues: true } : {}),
    ...(options.supervisorLink ? { supervisorLink: options.supervisorLink } : {}),
    // Yönetim → Ağ Bağlantısı → Bağlantıyı Dene adresi (vekil sunucu testleri yerel sahte sunucu verir).
    ...(options.networkTestUrl ? { networkTestUrl: options.networkTestUrl } : {}),
    ...(options.outboundTls ? { outboundTls: options.outboundTls } : {}),
    // Şirket sınırı (en fazla 2): 2'den çok şirketi olan eski kurulumu canlandıran testler sınırı yükseltir.
    ...(options.maxCompanies ? { maxCompanies: options.maxCompanies } : {}),
    // 2.4.7 E4: kullanım defterine yazım kesintisi (row → true: ekleme düşer); yalnız testlerde.
    ...(options.edocUsageFault ? { edocUsageFault: options.edocUsageFault } : {}),
    // Sahte saat (v2.1.0): sunucunun "bugün"ü ve iş zaman damgaları (config.now). Zaman (Date/sayı/ISO metni; akar) ya da
    // { time, fixed: true } (durur). server.clock.set/advance ile ilerletilir; tarayıcıyla eşleme: installPageClock/moveClock.
    ...(options.now !== undefined ? { now: options.now } : {}),
    // 2.4.7 M2: uzaktan erişimin güvenlik saati (karekod, uzak oturum, uzak giriş kilidi; config.remoteNow) ve karekodun uzak adresi.
    ...(options.remoteNow !== undefined ? { remoteNow: options.remoteNow } : {}),
    ...(options.mobileRemoteUrl ? { mobileRemoteUrl: options.mobileRemoteUrl } : {}),
    // 2.4.7 M3: şifreli özetin kapıcısı (yalnız YEREL sahte kapıcı — test/kapi-yerel.mjs; ders 30) ve ofisin telefon adresi kalıbı. Kapıcı istekleri vekil
    // sunucusuz doğrudan (yerel adres). mobileSyncAuto: false → zamanlayıcı yok, yüklemeyi test tetikler.
    ...(options.mobileKapiUrl
      ? { mobileKapiUrl: options.mobileKapiUrl, mobileOfficeUrl: options.mobileOfficeUrl || "http://{ofis}.destekofis.test", mobileKapiFetch: options.mobileKapiFetch || ((...args) => globalThis.fetch(...args)), mobileSyncAuto: options.mobileSyncAuto ?? false }
      : {}),
    // 2.4.7 M4: tünel yöneticisinin test bağlantıları (sahte cloudflared runner, zamanlama, bileşen klasörü; lib/tunnel/attach.mjs). Gate verilmezse gerçek
    // kapıcı istemcisi mobileKapiUrl'e (yalnız YEREL sahte kapıcı) gider.
    ...(options.tunnel ? { tunnel: options.tunnel } : {}),
    // 2.4.8 W1: Meta WhatsApp Cloud API adresi — yalnız YEREL sahte Graph sunucusu (test/whatsapp-sahte-graph.mjs; ders 30, test/whatsapp-meta-izolasyon.test.mjs).
    // Verilmezse adres boştur, WhatsApp API'ye istek gitmez. whatsappTimeoutMs: Meta zaman aşımı (üretimde 15 sn). log: günlüğü yakalayan testler (belirteç izi).
    ...(options.whatsappGraphUrl ? { whatsappGraphUrl: options.whatsappGraphUrl } : {}),
    ...(options.whatsappTimeoutMs ? { whatsappTimeoutMs: options.whatsappTimeoutMs } : {}),
    // 2.4.8 W2: gönderim işçisi testlerde ELLE sürülür (zamanlayıcı yarışı yok — ders 20); kendi zamanlayıcısını sınayan test whatsappWorker: "auto" verir.
    whatsappWorker: options.whatsappWorker ?? "manual",
    ...(options.whatsappGapMs !== undefined ? { whatsappGapMs: options.whatsappGapMs } : {}),
    ...(options.whatsappFault ? { whatsappFault: options.whatsappFault } : {}),
    ...(options.whatsappLedgerFault ? { whatsappLedgerFault: options.whatsappLedgerFault } : {}),
    // 2.4.8 İş P1 (lib/write-lock.mjs): arka plan kilit sınaması / işaret süresi — yalnız test oluşturucusundan (üretim yapılandırması bu alanları taşımaz).
    ...(options.__testWriteLockProbe === false ? { __testWriteLockProbe: false } : {}),
    ...(Number.isFinite(options.__testWriteLockBackoffMs) ? { __testWriteLockBackoffMs: options.__testWriteLockBackoffMs } : {}),
    ...(options.log ? { log: options.log } : {}),
    // 2.4.9 B1: açılış kesintisi kancası (server/app.mjs openFault; yalnız test/createapp-acilis-geri-alma-249.test.mjs).
    ...(options.__testOpenFault ? { __testOpenFault: options.__testOpenFault } : {}),
    // 2.5.0 Ç3 (test/donmus-defter-250.test.mjs): kural değişikliği benzetimi ({ fn(entries) }), dondurma kancası ({ fn(phase) }) ve parça boyu (satır) — yalnız testlerde.
    ...(options.__testLedgerRule ? { __testLedgerRule: options.__testLedgerRule } : {}),
    ...(options.__testFreezeHook ? { __testFreezeHook: options.__testFreezeHook } : FREEZE_DELAY_MS > 0 ? { __testFreezeHook: freezeDelayHook() } : {}),
    ...(options.freezeBatchLines ? { freezeBatchLines: options.freezeBatchLines } : {}),
    // Para yazımı denetimi (K6) test kipinde: bank.post dışından para satırı ya da ham düzeltme/silme hata verir (üretimde günlük).
    // Üretim davranışını sınayan testler { moneyStrict: false } verir.
    moneyStrict: options.moneyStrict ?? true,
    // Mutabakat kapısı eşdeğerlik denetimi (v2.1.0, §3.11): tam kapı her işlemde de çalışır; dokunulan varlıklar yolu temiz deyip tam
    // kapı reddederse 500 "gate-equivalence". Üretim yolunu (yalnız süzgeç) sınayan testler { gateVerify: false } verir.
    gateVerify: options.gateVerify ?? true,
    ...(options.scopePartyRows !== undefined ? { scopePartyRows: options.scopePartyRows } : {}),
    // Büyük banka raporlarının iş parçacığı (11.10.2026 hız düzeltmesi): testlerde hız için kapalı (rapor yerinde, aynı kodla hazırlanır);
    // iş parçacığı yolunu sınayan testler (test/banka-210-hiz-esdegerlik, banka-210-rapor-is-parcacigi) { reportWorker: true } verir.
    reportWorker: options.reportWorker ?? false,
    // 2.4.5 madde 1–2: kayıt tahsilatı (POST/PUT) ve Tablodan Aktar programda KAPALI (410; üretimde anahtar yok). Eski veriyi programın kendi API'sinden üreten
    // testler (45+ dosya) için varsayılan AÇIK; 2.4.5 davranışını (kapı) sınayan testler { legacyCasePayments: false, legacyTableTransfer: false } verir.
    legacyCasePayments: options.legacyCasePayments ?? true,
    legacyTableTransfer: options.legacyTableTransfer ?? true,
  });
  const address = await app.listen(0, "127.0.0.1");
  const base = `http://127.0.0.1:${address.port}`;
  return {
    app,
    base,
    root,
    dataDir,
    backupDir,
    // Sunucunun saati (app.config.now): gerçek saat ya da options.now ile verilen sahte saat.
    clock: app.config.now,
    client: () => createClient(base),
    async close() {
      await app.close();
      if (removeTestDir(root)) TEST_DIRS.delete(root);
    },
  };
}

// Uzun Doğrulama run 39045380135 (2.4.3, Windows, mutabakat tohum 1): 5.000 işlemin hepsi tutarlıydı, ama sunucu kapandıktan hemen sonra geçici
// klasörü silmek EPERM verdi (Windows dosyayı bir an daha tutuyor) ve koşu kırmızıya döndü. Temizlik hatası asıl sonucu ezmez (ders 21): önce
// yeniden denenir (rmSync EPERM/EBUSY'de bekleyip yineler); Windows'ta yine silinemezse klasör uyarıyla bırakılır. Başka platformda hata yükselir.
export function removeTestDir(dir, { rm = rmSync, platform = process.platform, warn = console.warn } = {}) {
  try {
    rm(dir, { recursive: true, force: true, maxRetries: 10, retryDelay: 200 });
  } catch (error) {
    if (platform === "win32" && ["EPERM", "EBUSY", "ENOTEMPTY"].includes(error?.code)) {
      warn(`[test] geçici klasör silinemedi (${error.code}), bırakıldı: ${dir}`);
      return false;
    }
    throw error;
  }
  return true;
}

// 2.5.3 P00 (B 195; S-DISK-3, 04.12.2026: /tmp altında ~10.090 'destekofis-test-…' klasörü, ~7,5 GB): sunucuyu `close()` yerine yalnız `app.close()` ile kapatan ya
// da kapatmadan biten / düşen testler geçici klasörü bırakıyordu (kâhin sürücüleri dahil). Süreç biterken (process 'exit') bu süreçte açılıp hâlâ duran HER test
// klasörü silinir. İnceleme için bırakma: HOF_TEST_KLASOR_BIRAK=basarisiz (süreç başarısız biterse bırakır) ya da =hep. Temizlik hatası koşunun sonucunu ve
// çıkış kodunu DEĞİŞTİRMEZ (ders 21): Windows'ta kilitli dosya removeTestDir'in yeniden denemesinden sonra da silinmezse uyarıyla bırakılır (ders 48).
const TEST_DIRS = new Set();
let exitHookInstalled = false;
function trackTestDir(dir) {
  TEST_DIRS.add(dir);
  if (exitHookInstalled) return;
  exitHookInstalled = true;
  // Süreç sonunda bu sürecin hâlâ açık tuttuğu dosya (kapatılmamış veri tabanı) Windows'ta zaten silinemez; uzun yeniden deneme (10 × artan 200 ms ≈ 11 sn)
  // her süreç sonunu boşuna uzatırdı. Kısa deneme (3 × artan 100 ms ≈ 0,6 sn) anlık tutmaya (virüs tarayıcı) yeter; silinemeyen klasör uyarıyla kalır.
  process.on("exit", code => cleanupTestDirs({ exitCode: code, remove: exitRemove }));
}
const exitRemove = (dir, { warn } = {}) => removeTestDir(dir, { warn, rm: (target, options) => rmSync(target, { ...options, maxRetries: 3, retryDelay: 100 }) });
export function cleanupTestDirs({ dirs = TEST_DIRS, exitCode = process.exitCode, keep = process.env.HOF_TEST_KLASOR_BIRAK, remove = removeTestDir, warn = console.warn } = {}) {
  const mode = String(keep || "").trim().toLowerCase();
  const failed = Boolean(exitCode) && exitCode !== 0;
  const result = { silinen: [], birakilan: [] };
  for (const dir of [...dirs]) {
    if (mode === "hep" || (mode === "basarisiz" && failed)) {
      warn(`[test] geçici klasör inceleme için bırakıldı (HOF_TEST_KLASOR_BIRAK=${mode}): ${dir}`);
      result.birakilan.push(dir);
      continue;
    }
    try {
      if (remove(dir, { warn })) {
        dirs.delete(dir);
        result.silinen.push(dir);
      } else result.birakilan.push(dir);
    } catch (error) {
      warn(`[test] geçici klasör silinemedi (${error?.code || error?.message}), bırakıldı: ${dir}`);
      result.birakilan.push(dir);
    }
  }
  return result;
}

export function createClient(base) {
  let cookie = "";
  const request = async (method, url, body, extraHeaders = {}) => {
    const headers = { ...extraHeaders };
    if (cookie) headers.cookie = cookie;
    let payload;
    if (body !== undefined) {
      headers["content-type"] = headers["content-type"] || "application/json";
      payload = typeof body === "string" ? body : JSON.stringify(body);
    }
    const response = await fetch(base + url, { method, headers, body: payload, redirect: "manual" });
    const setCookie = response.headers.get("set-cookie");
    if (setCookie) cookie = setCookie.split(";")[0].endsWith("=") ? "" : setCookie.split(";")[0];
    const type = response.headers.get("content-type") || "";
    const data = type.includes("json") ? await response.json() : await response.text();
    return { status: response.status, data, headers: response.headers };
  };
  // İkili istek/yanıt (Excel dışa aktarımı, belgeler): gövde Buffer olabilir, yanıt Buffer olarak döner.
  const raw = async (method, url, { body, headers = {} } = {}) => {
    const response = await fetch(base + url, { method, headers: { ...(cookie ? { cookie } : {}), ...headers }, body, redirect: "manual" });
    const buffer = Buffer.from(await response.arrayBuffer());
    const type = response.headers.get("content-type") || "";
    let data = null;
    if (type.includes("json")) data = JSON.parse(buffer.toString("utf8"));
    return { status: response.status, buffer, data, headers: response.headers };
  };
  return {
    raw,
    get: (url, headers) => request("GET", url, undefined, headers),
    post: (url, body = {}, headers) => request("POST", url, body, headers),
    put: (url, body = {}, headers) => request("PUT", url, body, headers),
    patch: (url, body = {}, headers) => request("PATCH", url, body, headers),
    del: (url, headers) => request("DELETE", url, undefined, headers),
    login: (username, password) => request("POST", "/api/auth/login", { username, password }),
    get cookie() {
      return cookie;
    },
  };
}

export async function loginAdmin(server) {
  const client = server.client();
  const result = await client.login("admin", ADMIN_PASSWORD);
  if (result.status !== 200) throw new Error(`Admin girişi başarısız: ${JSON.stringify(result.data)}`);
  return client;
}

export async function createUser(server, admin, { username, role = "personel", password = "Personel-2026!", name } = {}) {
  const created = await admin.post("/api/admin/users", { username, name: name || username, role, password, mustChangePassword: false });
  if (created.status !== 200) throw new Error(`Kullanıcı oluşturulamadı: ${JSON.stringify(created.data)}`);
  const client = server.client();
  const login = await client.login(username, password);
  if (login.status !== 200) throw new Error("Kullanıcı girişi başarısız");
  return client;
}

// Playwright sayfa saatini kendi sürecinin Date.now()'ı ile kurar ve sayfanın gerçek saatiyle ölçer. Süreç saati kaydırılmışsa (test/fixtures/surec-saati*.mjs) ikisi ayrılır:
// 00:00–06:00 arasında sayfanın performance.now()'ı EKSİYE düşer (gerçek tarayıcıda olmaz; CI #1220), gündüz sayfa saati ileri kayar. Bu yüzden saat çağrıları gerçek Date ile
// yapılır (ders 67). Verilecek an önceden okunur: sunucunun akan sahte saati de Date.now()'a bakar.
let realDateDepth = 0;
let shiftedDate = null;
export async function withRealDate(work) {
  const real = globalThis[REAL_DATE];
  if (!real) return work();
  if (realDateDepth === 0) {
    shiftedDate = globalThis.Date;
    globalThis.Date = real;
  }
  realDateDepth += 1;
  try {
    return await work();
  } finally {
    realDateDepth -= 1;
    if (realDateDepth === 0) globalThis.Date = shiftedDate;
  }
}

// Playwright tarayıcı saatini sunucunun saatine bağlar (v2.1.0). Sayfa açılmadan önce çağrılır: tarayıcıdaki `new Date()`
// (form tarihleri, "Bu Ay" süzgeci) sunucunun bugünüyle aynı günü gösterir. Sabit sunucu saatinde tarayıcı da durur.
export async function installPageClock(page, clock) {
  const time = clock.ms();
  await withRealDate(async () => {
    await page.clock.install({ time });
    if (clock.isFixed?.()) await page.clock.setFixedTime(time);
  });
  const born = await page.evaluate(() => performance.now());
  if (!(born >= 0)) throw new Error(`sayfa saati eksi: ${born}`);
}
// Sunucu saatini ve bağlı sayfaların saatini birlikte değiştirir. time: Date/sayı/ISO metni ya da { days, hours, minutes } (ilerlet).
export async function moveClock(clock, pages, time) {
  if (time && typeof time === "object" && !(time instanceof Date)) clock.advance(time);
  else clock.set(time);
  for (const page of [pages].flat().filter(Boolean)) {
    const ms = clock.ms();
    await withRealDate(() => (clock.isFixed?.() ? page.clock.setFixedTime(ms) : page.clock.setSystemTime(ms)));
  }
}
