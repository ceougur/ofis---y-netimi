// WhatsApp Business API GÖNDERİM ÇEKİRDEĞİ — 2.4.8 W2 (docs/erp/WHATSAPP-API-PLANI-2.4.8.md §6 W2, §7a netleştirmeler 1–32, §8 "Nasıl bozulur?"). Şirket başına
// bir kuyruk (bu şirketin veri dosyasındaki wa_batches / wa_jobs, göç v40); işçi ortak katmanda TEK (lib/whatsapp/scheduler.mjs): bütün şirketler, iletiler
// arası ~1 sn.
//
// DURUM MAKİNESİ (iş): Bekliyor (pending) → Hazırlanıyor (preparing: cari GÖNDERİM ANINDA okunur — telefon, ad, bakiye, PDF aynı okumadan; §7a 1) →
// Gönderiliyor (sending: İSTEKTEN ÖNCE yazılır + makine defterine talep) → Meta Kabul Etti (accepted, wamid) → Gönderildi (sent) → Teslim Edildi (delivered) →
// Okundu (read). Yan dallar: Başarısız (failed; kod + Türkçe neden), Sonucu Belirsiz (uncertain; yanıtsız istek — KENDİLİĞİNDEN yeniden gönderilmez; yalnız
// Meta imzalı durum bildirimi + iş kimliğiyle çözülür, §7a 3), Sınır Nedeniyle Bekliyor (limited), Meta Bekletti (24 Saat Sonra Yeniden) (held; 131049),
// Duraklatıldı (paused; toplu iş duraklayınca bekleyenler), İptal (canceled), Süresi Doldu (expired; bildirim yolu çalışırken TTL + 1 sa teslim yok, §7a 16),
// Atlandı (skipped; numara geçersiz / WhatsApp Mesajı İstemiyor / pasif / silinmiş / Zaten Kuyrukta / Tedarikçi / Ödeme Sözü Var / Gecikmiş Borç Yok…), Durduruldu (stopped; geri yükleme,
// sıfırlama, taşınan veri). Durum bildirimi yalnız İLERİ götürür (§7a 17–18). "Durum Bilinmiyor" yok (§7a 16).
// Toplu iş: Sürüyor (running) / Duraklatıldı (paused; neden + kod) / Tamamlandı (done) / İptal Edildi (canceled) / Durduruldu (stopped).
//
// ÇİFT GÖNDERİM YOK: (1) her iletiden önce makine defterine talep (lib/whatsapp/defter.mjs claim) — önceki deneme kabul edilmiş / belirsiz / sonuçsuz ise
// istek GİTMEZ; (2) yanıtsız istek "Sonucu Belirsiz" olur, yeniden gönderilmez ("Yine de Gönder" ayrı, onaylı); (3) aynı istek kimliğiyle ikinci toplu iş
// açılmaz (çift tık, iki sekme); (4) aynı cari + aynı şablon + aynı dönem için bekleyen/gönderilmekte iş varken o cari yeni toplu işte "Zaten Kuyrukta"
// (iki kullanıcı / iki sekme; süre penceresi YOK — §7a 9); (5) geri yüklenen / taşınan veride defterde canlı olmayan toplu iş yürütülmez.
// GÜNLÜK SINIR: min(Meta basamağı, elle sınır); sayaç makine defterinde WABA kimliğine göre (kayan 24 saat, farklı kişi; geri yükleme azaltmaz).
// SAKLAMA + KVKK (2.5.0 W-3; docs/erp/W3-SAKLAMA-TASARIM.md): içerik / telefon / PDF 1 takvim yılı sonra ya da silme talebinde silinir, iz kalır (eraseJobs, sweepRetention,
// eraseAccount, reapplyRequests); silinen işin params_json'ı { icerikSilindi } işaretidir (lib/whatsapp/saklama.mjs).
import { randomUUID } from "node:crypto";
import { doubtfulOpenByAccount } from "../bank/doubtful.mjs";
import { PROBE_CLOSED, isLockError } from "../db.mjs";
import { DEVIR_YEARS_KEY, devirYearsOfSetting } from "../devir/archives.mjs";
import { HttpError } from "../http.mjs";
import { roundMoney } from "../money.mjs";
import { dayText } from "../plans.mjs";
import { statementData, statementFileName, statementPdf } from "../statement-pdf.mjs";
import { e164Of, waPresetRange } from "./alici.mjs";
import { HOOK_SEEN_KEY, HOOK_SEEN_MODE_KEY, isTokenRejectCode } from "./connection.mjs";
import { allPeriodStartOf, localDayOf, periodKeyOf, periodKeysOf, queueKeysOf, rollingSinceOf, sameKeys, sentSinceOf } from "./donem.mjs";
import { DAY_MS, hookAppOf, WA_LEDGER_BROKEN } from "./defter.mjs";
import { META_D0, META_DEFAULT_TTL_SECONDS, MetaGraphError, classifyMetaCode, createMetaTemplates, neverReachedMeta, tierInfo } from "./meta-graph.mjs";
import { deliveryTtlRules, listedDeliveryTtl, noteDeliveryTtl, noteListing, sendingVerdict } from "./templates.mjs";
import { SKIP_ERASED, SKIP_REQUEST, SKIP_RETENTION, candidateBound, checkpoint as walCheckpoint, erasedMarker, erasedOf, retentionDue, retentionStartSql, scrubDigits, wamidDigest, wamidForms, withSecureDelete } from "./saklama.mjs";

export const TEMPLATE_NAMES = Object.freeze({ statement: "destekofis_ekstre", reminder: "destekofis_odeme_hatirlatma" });
export const KIND_LABELS = Object.freeze({ statement: "Ekstre", reminder: "Ödeme Hatırlatma" });
export const JOB_STATES = Object.freeze({
  pending: "Bekliyor", preparing: "Hazırlanıyor", sending: "Gönderiliyor", accepted: "Meta Kabul Etti", sent: "Gönderildi", delivered: "Teslim Edildi", read: "Okundu",
  failed: "Başarısız", uncertain: "Sonucu Belirsiz", limited: "Sınır Nedeniyle Bekliyor", held: "Meta Bekletti (24 Saat Sonra Yeniden)", paused: "Duraklatıldı",
  canceled: "İptal", expired: "Süresi Doldu", skipped: "Atlandı", stopped: "Durduruldu",
});
export const BATCH_STATES = Object.freeze({ running: "Sürüyor", paused: "Duraklatıldı", done: "Tamamlandı", canceled: "İptal Edildi", stopped: "Durduruldu" });
// Bir kez onay (plan §1 ürün kuralı; Ayarlar'da, şirket başına; toplu ve tekli gönderimde şart, Kendime Deneme Gönder hariç — §7a 28).
export const ACK_KEY = "whatsapp.ack";
export const ACK_TEXT = "Aydınlatma metnimi okudum, carilerime ulaştıracağım.";
export const ACK_VERSION = 1;
export const SENDING_KEY = "whatsapp.sending";
// Durum bildirimi yolunun son çalıştığı an (§7a 16): bu şirketin kancasına son bildirim (anahtar lib/whatsapp/connection.mjs'te — 2.5.0 tur 2 S58: kip değişince orada sıfırlanır).
export { HOOK_SEEN_KEY };
// Türkiye utility ileti ücreti (Meta tarifesi 01.10.2026; plan §2.6) — yalnız "yaklaşık ücret" göstergesi; Meta faturası esastır.
export const UTILITY_USD = 0.0009;
export const MAX_RECIPIENTS = 5000;
// Ay sınırı Türkiye saatine göre (§7a 19; 2016'dan beri yaz saati yok, UTC+3).
const TR_OFFSET = "+03:00";
// Bekleyen / gönderilmekte (çift başlatma kuralı §7a 9 ve toplu işin bitişi). Sonucu Belirsiz bu kümede DEĞİL (bekler ama gönderilmez; "Yine de Gönder" onaylı).
const OPEN_JOB = ["pending", "preparing", "sending", "limited", "held", "paused"];
// 2.5.0 W-3 (KULLANICI KARARI S35 = A + BAŞ MİMAR KARARI Y17-6): BEKLEYEN iş = isteği Meta'ya henüz gitmemiş iş (Gönderiliyor HARİÇ — S42). Silme talebi / 1 yıl dolumu anında "Atlandı".
const WAITING_JOB = ["pending", "preparing", "limited", "held", "paused"];
// KULLANICI KARARI (31.10.2026, ek soru 1/4 "a"): yeni toplu iş, iş şirket dosyasında OLMAYAN (yalnız makine defterinde kalan) Sonucu Belirsiz denemeyle ELEMEZ.
// Test: test/whatsapp-dk8-g-ek-248.test.mjs + test/whatsapp-dk7-belirsiz-ileti-248.test.mjs.
const NEW_BATCH_LEDGER_ONLY_UNSETTLED = false;
// İş P1 (c2): makine defterinin kilit işareti anahtarı (şirket kimliğinden ayrı).
const LEDGER_LOCK_KEY = "whatsapp-gonderim-defteri";
// İş P2 (kullanıcı metni): şirket dosyası kilitliyken süren toplu işin ekranındaki neden.
// İş R3 (dar kontrol 12; 5 dk yetkisiyle KARAR Y1): makine defteri (whatsapp-gonderim.sqlite) kilitliyken de neden; iki kilit birden → şirket cümlesi.
const LOCK_NOTES = Object.freeze({
  company: "Şirket dosyası başka bir program tarafından kullanılıyor; gönderim bekliyor.",
  ledger: "WhatsApp gönderim defteri başka bir program tarafından kullanılıyor; gönderim bekliyor.",
});
// Kesin durum: medya Meta'dan silinir (S3 A). "Meta Bekletti" kesin değil (aynı medya yeniden kullanılır, §7a 14).
const FINAL = ["delivered", "read", "failed", "expired", "canceled", "skipped", "stopped"];
// Geçici hata: iş 30 sn → 2 dk → 15 dk (3 deneme), sonra Başarısız (§7a 15); toplu işte art arda 5 → duraklar.
const JOB_BACKOFF_MS = [30_000, 120_000, 900_000];
// R1: Meta'ya ulaşılamıyorken toplu işin yeniden deneme beklemesi (iş Başarısız sayılmaz; bağlantı dönünce sürer).
const OFFLINE_BACKOFF_MS = [30_000, 60_000, 120_000, 300_000];
export const OFFLINE_LABEL = "Bağlantı Bekleniyor";
const MAX_TROUBLES = 5;
const PREPARING_STUCK_MS = 30_000; // T6-B1: bakım turunda "Hazırlanıyor"da takılı sayılma eşiği
const HOUR = 3_600_000;
const HOOK_ALIVE_MS = 7 * DAY_MS; // Meta 7 güne kadar yeniden dener (plan §3)
const MEDIA_REUSE_MS = 29 * DAY_MS; // medya kimliği 30 gün geçerli (plan §2.3)
// §7a 27 + R2 (plan §7a revizyonu): şablon kategorisi başlarken, sürerken HER 100 İLETİDE ve EN GEÇ 10 DAKİKADA bir okunur (Pazarlama ücretiyle giden ileti en çok ~100).
const TEMPLATE_CHECK_MS = 10 * 60_000;
const TEMPLATE_CHECK_EVERY = 100;
const TIER_CHECK_MS = 6 * HOUR;
const STALE_BATCH_MS = DAY_MS; // §7a 24: 24 saatten eski toplu iş açılışta sorulur (sınır nedeniyle bekleyen hariç)
const LICENSE_PAUSE = "Lisans Nedeniyle Durdu: program salt okunur çalışıyor; lisans yenilenince Devam Et'e basın.";

const fail = (status, message, code, extra = {}) => {
  throw new HttpError(status, message, { code, ...extra });
};
// İş U3: wa_jobs.wamid tekil dizini çakışması (SQLITE_CONSTRAINT_UNIQUE 2067) — bildirim yazımında yutulan TEK hata.
const isUniqueWamidError = error => (Number(error?.errcode) === 2067 || /UNIQUE constraint failed/i.test(String(error?.message || ""))) && /wamid/i.test(String(error?.message || ""));
// İş U6: eşzamanlı kabulü DEFTERE yazılamamış işler (şirket dosyası ayarı; göç yok) — defter onarımı (repairPending) bunları deftere taşır.
const LEDGER_REPAIR_KEY = "whatsapp.ledgerRepair";
// İş V5 (dar kontrol 16 n4): talep yazılamadığında toplu iş nedeninin Türkçe metni (kod adı ekrana çıkmaz; günlükte durur).
const ledgerTroubleOf = error => {
  if (error?.code === "WA_LEDGER_REPAIR") return error.lock ? "gönderim defteri başka bir program tarafından kullanılıyor" : "önceki bir iletinin kabulü gönderim defterine yazılamadı";
  if (isLockError(error)) return "gönderim defteri başka bir program tarafından kullanılıyor";
  if (error?.code === "ENOSPC" || (Number(error?.errcode) & 0xff) === 13) return "disk dolu; gönderim defteri yazılamadı";
  return "gönderim defteri yazılamadı";
};
const parse = (value, fallback) => {
  try {
    const parsed = JSON.parse(value || "null");
    return parsed ?? fallback;
  } catch {
    return fallback;
  }
};
const moneyText = value => `${new Intl.NumberFormat("tr-TR", { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(Number(value) || 0)} TL`;
// D0-14: değişken tek satır, ardışık boşluk teke, en çok N karakter.
export const cleanParam = (value, max = META_D0.paramMax) => {
  // eslint-disable-next-line no-control-regex
  const text = String(value ?? "").replace(/[\r\n\t\u0000-\u001f\u007f]+/g, " ").replace(/\s{2,}/g, " ").trim();
  return text.length > max ? `${text.slice(0, max - 1)}…` : text;
};
// Bakiye metni (§7a 22): "1.234,56 TL (Borçlu)" / "1.234,56 TL (Alacaklı)" / "0,00 TL".
export const balanceText = value => `${moneyText(Math.abs(value))}${value > 0.005 ? " (Borçlu)" : value < -0.005 ? " (Alacaklı)" : ""}`;
const DATE = /^\d{4}-\d{2}-\d{2}$/;
const realDay = value => DATE.test(value) && new Date(`${value}T00:00:00Z`).toISOString().slice(0, 10) === value;

/** Toplu işin dönemi: preset (thisMonth / lastMonth / last3 / all — WhatsApp penceresiyle aynı) ya da from + to. */
export function periodOf(body, today) {
  const from = typeof body.from === "string" ? body.from.trim() : "";
  const to = typeof body.to === "string" ? body.to.trim() : "";
  if (from || to) {
    if (!realDay(from) || !realDay(to)) fail(400, "Dönemin başlangıç ve bitiş tarihini seçin.", "whatsapp-invalid", { field: "from" });
    if (from > to) fail(400, "Başlangıç tarihi bitiş tarihinden sonra olamaz.", "whatsapp-invalid", { field: "from" });
    return { from, to, preset: "" };
  }
  const preset = ["thisMonth", "lastMonth", "last3", "all"].includes(body.preset) ? body.preset : "thisMonth";
  return { ...waPresetRange(preset, today), preset };
}
// Dönem eşliği (R3 "daha önce gönderildi" anahtarı ve §7a 9 "Zaten Kuyrukta"): TEK YER lib/whatsapp/donem.mjs (T2-1 = A, kullanıcı kararı 31.10.2026).
// İletideki dönem metni ({{3}}; §7a 21): "01.10.2026 – 31.10.2026"; Tüm Hareketler: ilk hareketten dönem sonuna (bugün).
function periodText(period, lines) {
  if (period.from) return `${dayText(period.from)} – ${dayText(period.to)}`;
  // İş Q1: ilk hareket TEK KAYNAKTAN (donem.mjs allPeriodStartOf; Tüm Hareketler'in kişiye özel dönem anahtarı da buradan).
  const first = allPeriodStartOf(period, lines);
  return `${dayText(first)} – ${dayText(period.to)}`;
}
// Ödeme Hatırlatma (2.5.4 oh; ilke taslağı docs/devir/C5C-ILKE-TASLAK.md, kullanıcı onayı 27.11.2026): {{4}} = cari kartındaki "Gecikmiş Borç" (Tek Yükümlülük Kuyruğu; borcun kaynağı ne
// olursa olsun, şüpheli alacağa alınan kısım hariç), {{3}} = en eski gecikmiş açık kalemin vadesi, {{5}} = carinin bütün bakiyesi (S-C5C-10 = A).
// Alan okunamadıysa "borç yok" DENMEZ (ders 4): kişi "Gecikmiş Borç Okunamadı" ile elenir, öbür kişiler etkilenmez.
export const LABEL_DOUBTFUL = "Şüpheli Alacağı Var";
export const LABEL_PROMISE = "Ödeme Sözü Var";
// Elle seçimle ("Yine de Ekle", işteki "Yine de Gönder") aşılabilen iki etiket; sıra = eleme sırası (ilke 2.5).
const LABELS = [LABEL_DOUBTFUL, LABEL_PROMISE];
const SKIP_SUPPLIER = "Tedarikçi";
const SKIP_NO_OVERDUE = "Gecikmiş Borç Yok";
const SKIP_UNREADABLE = "Gecikmiş Borç Okunamadı";
const SKIP_NO_PHONE = "Telefon yok"; // alici.mjs'in nedeni
// Bu sürümde ilk Ödeme Hatırlatma başlatıldı mı (ilke 7.2: "bu seçimde N cari yeni" bilgi satırı o ana dek görünür); şirket ayarı.
export const REMINDER_SCOPE_KEY = "whatsapp.reminder.scopeSeen";
// 2.5.5 (S-255-6): reminderDebt* = Gecikmiş Borç, karşılığı girilmemiş ödemeler (Tedarikçi / Diğer carisine verilen avans) hariç — yalnız avansı olan cari "Gecikmiş Borç Yok" ile elenir.
function overdueOf(account) {
  const amount = roundMoney(Number(account.totals?.reminderDebt) || 0);
  return amount > 0.005 ? { dueDate: account.totals.reminderSince, amount } : null;
}
const overdueReadable = account => Number.isFinite(account.totals?.reminderDebt) && (account.totals.reminderDebt <= 0.005 || Boolean(account.totals.reminderSince));
// Carinin O ANKİ etiketleri. Tedarikçiye hatırlatma hiçbir yoldan gitmez (S-C5C-3 = A) → etiketi de yoktur (elle eklenemez).
const labelsOf = (account, doubtfulOpen) => (account.type === "supplier" ? [] : LABELS.filter(label => (label === LABEL_DOUBTFUL ? doubtfulOpen : Boolean(account.totals?.promiseActive))));
/**
 * Elle seçim izi (S-W21-2 = A: yalnız işaretlendiği andaki etiketler aşılır): wa_jobs.params_json DİZİ kalır, iz dizinin SONUNDA tek nesnedir — {"elle":["Ödeme Sözü Var"]}. Okuma / yazma
 * yalnız bu iki yardımcıdan; Meta'ya giden değişkenlere ve ekrana iz sızmaz. İçeriği silinmiş işte ({ icerikSilindi }) ve boş dizide iz yoktur (KVKK, 1 yıl, devir arşivi).
 */
export function readJobParams(json) {
  const list = parse(json, []);
  if (!Array.isArray(list)) return { params: [], manual: [] };
  const trace = list.find(item => item && typeof item === "object");
  return { params: list.filter(item => !item || typeof item !== "object"), manual: Array.isArray(trace?.elle) ? LABELS.filter(label => trace.elle.includes(label)) : [] };
}
export const writeJobParams = (params, manual = []) => JSON.stringify(manual.length ? [...params, { elle: manual }] : params);
// İstekteki elle seçim: manual: [{ id, labels }] → Map(cari → etiketler). Yalnız iki etiket tanınır.
const manualOf = body => new Map((Array.isArray(body.manual) ? body.manual : []).filter(item => item && typeof item === "object").map(item => [String(item.id || ""), LABELS.filter(label => Array.isArray(item.labels) && item.labels.includes(label))]));

/**
 * @param {object} o
 * @param {object} o.store şirketin veri tabanı
 * @param {string} o.companyId
 * @param {object} o.ledger makine defteri (lib/whatsapp/defter.mjs; ortak katmandan)
 * @param {object} o.connection lib/whatsapp/connection.mjs (read, client)
 * @param {Function} o.accounts () => cari servisi (detail, list)
 * @param {Function} o.now iş saati (config.now)
 * @param {object} [o.license] status().writable
 * @param {Function} [o.header] () => rapor başlığı pdf() (lib/report-header.mjs)
 * @param {Function} [o.fault] testlerde kesinti: fault(nokta, iş) → true ise o noktada hata (ör. "db-accept": kabul yazımı düşer)
 */
export function createWaQueue({ store, companyId, ledger, connection, accounts, now, audit = () => {}, log = console, license = null, header = () => ({}), events = null, kick = () => {}, fault = null, hookUrl = () => "", writeLock = null }) {
  const iso = (ms = now().getTime()) => new Date(ms).toISOString();
  const nowMs = () => now().getTime();
  const today = () => now.today?.() || iso().slice(0, 10);
  const newId = prefix => `${prefix}-${randomUUID()}`;
  const writable = () => {
    try {
      return !license || Boolean(license.status?.().writable ?? license.writable?.());
    } catch {
      return false;
    }
  };
  // 2.4.9 W-T (KULLANICI KARARI 03.11.2026): gönderim ayarında teslim süresi (ttlHours) YOK — Meta'nın varsayılanı 30 gün; 2.4.8'in kayıtlı değeri okunmaz.
  const settings = () => {
    const raw = parse(store.setting(SENDING_KEY, ""), {}) || {};
    const cap = Number(raw.dailyCap);
    return { dailyCap: Number.isInteger(cap) && cap > 0 ? cap : null };
  };
  const ack = () => {
    const raw = parse(store.setting(ACK_KEY, ""), null);
    return raw && raw.version === ACK_VERSION && raw.at ? raw : null;
  };
  const injected = (point, job) => {
    if (fault?.(point, job)) {
      const error = new Error(`test kesintisi: ${point}`);
      error.code = "ENOSPC";
      throw error;
    }
  };
  const notify = (batchId, extra = {}) => {
    try {
      events?.publish?.("whatsapp.changed", { batchId, ...extra });
    } catch {
      // bildirim yalnız ekranı tazeler
    }
  };
  const userFor = id => store.get("SELECT id, username, display_name, role FROM users WHERE id = ?", id) || { id, username: "", display_name: "", role: "admin" };

  // ---------- Okuma ----------
  const batchRow = id => store.get("SELECT * FROM wa_batches WHERE id = ?", id);
  const jobRow = id => store.get("SELECT * FROM wa_jobs WHERE id = ?", id);
  // 2.5.0 WhatsApp tur 3 (T16): satır hâlâ bu denemede "Gönderiliyor" mu (istek sürerken bildirim / toparlama satırı ilerletmediyse).
  const stillSending = (id, attempt) => {
    const row = store.get("SELECT state, attempt FROM wa_jobs WHERE id = ?", id);
    return Boolean(row) && row.state === "sending" && Number(row.attempt) === Number(attempt);
  };
  // 2.5.0 WhatsApp tur 2 (W-3 dk ORTA-2; tasarım §6): içeriği silinmiş işe (KVKK talebi / 1 yıl — params_json işareti '{') SONRADAN yazılan hata metni de 10+ haneli sayılardan
  // (telefon) arındırılır — failJob / retryLater / applyStatuses / toparlama, hepsi buradan. Karar AYNI UPDATE'te (SQL CASE: satırın o anki işareti; ek okuma, yarış yok).
  const updateJob = (id, fields) => {
    const keys = Object.keys(fields);
    const values = keys.flatMap(key => (key === "error_text" && fields[key] ? [scrubDigits(fields[key]), fields[key]] : [fields[key]]));
    const sets = keys.map(key => (key === "error_text" && fields[key] ? "error_text = CASE WHEN params_json LIKE '{%' THEN ? ELSE ? END" : `${key} = ?`));
    store.run(`UPDATE wa_jobs SET ${sets.join(", ")}, updated_at = ? WHERE id = ?`, ...values, iso(), id);
  };
  const updateBatch = (id, fields) => {
    const keys = Object.keys(fields);
    store.run(`UPDATE wa_batches SET ${keys.map(key => `${key} = ?`).join(", ")}, updated_at = ? WHERE id = ?`, ...keys.map(key => fields[key]), iso(), id);
  };
  // T6-B1/B2 (son aday arıza testleri): Meta DIŞI hatada (şirket dosyasına yazım düştü — disk dolu, kilit — ya da beklenmeyen hata) işin beklemesi BELLEKTE de tutulur
  // (jobId → { tries, until }); dosyaya yazılamasa da işçi aynı işi beklemesiz yeniden seçmez. Program kapanınca gider: açılışta / bakım turunda iş yeniden değerlendirilir.
  const localDefer = new Map();
  let inFlight = null; // işçinin şu an yürüttüğü iş (bakım turu "Hazırlanıyor" toparlamasında ona dokunmaz)
  function counts(batchId) {
    const out = Object.fromEntries(Object.keys(JOB_STATES).map(state => [state, 0]));
    for (const row of store.all("SELECT state, COUNT(*) AS n FROM wa_jobs WHERE batch_id = ? GROUP BY state", batchId)) out[row.state] = row.n;
    return out;
  }
  // 2.5.0 W-3: içeriği silinmiş işte (KVKK talebi / 1 yıllık saklama süresi) içerik alanları boş + contentErased; ad cari kartından (card_name: o anki kart adı — iş satırında yok).
  const erasedText = erased => (erased.kind === "sure" ? "İçerik ve telefon numarası 1 yıllık saklama süresi dolduğu için silindi." : "İçerik ve telefon numarası KVKK silme talebiyle silindi.");
  const jobView = row => {
    const erased = erasedOf(row.params_json);
    return {
      ...jobFields(row),
      accountName: row.account_name || row.card_name || "",
      ...readJobParams(row.params_json),
      contentErased: erased ? { kind: erased.kind, at: erased.at, text: erasedText(erased) } : null,
    };
  };
  const jobFields = row => ({
    id: row.id,
    accountId: row.account_id,
    accountName: row.account_name,
    phone: row.phone_e164,
    state: row.state,
    stateLabel: JOB_STATES[row.state] || row.state,
    reason: row.skip_reason || row.error_text || "",
    errorCode: row.error_code,
    attempt: row.attempt,
    nextAt: row.next_at,
    pdfName: row.pdf_name,
    wamid: row.wamid || "",
    acceptedAt: row.accepted_at,
    sentAt: row.sent_at,
    deliveredAt: row.delivered_at,
    readAt: row.read_at,
    failedAt: row.failed_at,
    billable: row.billable === null ? null : row.billable === 1,
    mediaDeleted: Boolean(row.media_deleted_at),
  });
  // İş P2: ekrandaki kilit nedeni — işçinin SON sınaması kilit gördüyse true; yalnız sonraki sınama (canWrite / markLocked) değiştirir. İşaret süresi (30 sn) dolup işçi
  // henüz yeniden sınamadıysa not sönüp yanmaz (kalıcı kilitte sürekli görünür); kilit kalkınca işçinin ilk turunda kalkar.
  let lockShown = null; // İş R3: null | "company" | "ledger"
  function batchView(row, { jobs = false } = {}) {
    if (!row) return null;
    const c = counts(row.id);
    const total = Object.values(c).reduce((sum, n) => sum + n, 0);
    // İş P2: arka plan işçisi şirket dosyasını kilitli gördü (İş P1 işareti) ve bu toplu işte gidecek ileti var → ekranda neden. Yalnız SÜREN toplu iş: duraklatılmış iş
    // kullanıcıyı bekler (gönderim kilidi beklemiyor), Devam Et'in kendi hatası görünür. İşaret kalkınca (≤ 30 sn) not da kalkar.
    const open = OPEN_JOB.reduce((sum, state) => sum + (c[state] || 0), 0);
    const lockNote = row.state === "running" && open > 0 ? (ledger.broken ? WA_LEDGER_BROKEN : LOCK_NOTES[lockShown] || null) : null;
    const actor = store.get("SELECT display_name AS name FROM users WHERE id = ?", row.created_by)?.name || "";
    return {
      id: row.id,
      kind: row.kind,
      kindLabel: KIND_LABELS[row.kind],
      template: row.template,
      period: { from: row.period_from, to: row.period_to, preset: row.preset },
      state: row.state,
      stateLabel: row.state === "running" && row.pause_code === "offline" ? OFFLINE_LABEL : BATCH_STATES[row.state],
      waitingUntil: row.state === "running" && row.pause_code === "offline" ? row.retry_at : null,
      pauseReason: row.pause_reason,
      pauseCode: row.pause_code,
      lockNote,
      createdAt: row.created_at,
      createdByName: actor,
      finishedAt: row.finished_at,
      total,
      counts: c,
      ...(jobs ? { jobs: store.all("SELECT j.*, a.name AS card_name FROM wa_jobs j LEFT JOIN accounts a ON a.id = j.account_id WHERE j.batch_id = ? ORDER BY j.rowid", row.id).map(jobView) } : {}),
    };
  }
  // WhatsApp Gönderimleri listesi (kullanıcı isteği 31.10.2026 "şimdi yap"): en yeni önce; "Daha Fazla Göster" İMLEÇLİ sayfalama — before = ekrandaki son gönderimin
  // kimliği, ondan daha eskiler (created_at, rowid) sırasıyla; OFFSET yok (araya yeni gönderim girse de sayfa kaymaz). from / to: gönderimin başladığı YEREL gün
  // (lib/clock.mjs now.today ile aynı gün tanımı; iki uç dahil). Dış girdi doğrulanır; limit en çok 200.
  const DAY_RE = /^(\d{4})-(\d{2})-(\d{2})$/;
  const dayStart = (value, field, label) => {
    const match = DAY_RE.exec(value);
    const date = match ? new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]), 0, 0, 0, 0) : null;
    if (!date || date.getFullYear() !== Number(match[1]) || date.getMonth() !== Number(match[2]) - 1 || date.getDate() !== Number(match[3])) {
      fail(400, `${label} tarihi geçersiz.`, "whatsapp-invalid", { field });
    }
    return date;
  };
  const list = ({ limit = 50, before = "", from = "", to = "" } = {}) => {
    const text = value => (typeof value === "string" ? value.trim() : "");
    const where = [];
    const args = [];
    const fromDay = text(from);
    const toDay = text(to);
    const start = fromDay ? dayStart(fromDay, "from", "Başlangıç") : null;
    const end = toDay ? dayStart(toDay, "to", "Bitiş") : null;
    if (start && end && start > end) fail(400, "Başlangıç tarihi Bitiş tarihinden sonra olamaz.", "whatsapp-invalid", { field: "from" });
    if (start) {
      where.push("created_at >= ?");
      args.push(start.toISOString());
    }
    if (end) {
      where.push("created_at < ?");
      args.push(new Date(end.getFullYear(), end.getMonth(), end.getDate() + 1, 0, 0, 0, 0).toISOString());
    }
    const cursorId = text(before);
    if (cursorId) {
      const cursor = /^[A-Za-z0-9_-]{1,80}$/.test(cursorId) ? store.get("SELECT created_at, rowid FROM wa_batches WHERE id = ?", cursorId) : null;
      if (!cursor) fail(400, "Daha eski gönderimler yüklenemedi; listeyi yeniden açın.", "whatsapp-invalid", { field: "before" });
      where.push("(created_at < ? OR (created_at = ? AND rowid < ?))");
      args.push(cursor.created_at, cursor.created_at, cursor.rowid);
    }
    return store
      .all(`SELECT * FROM wa_batches${where.length ? ` WHERE ${where.join(" AND ")}` : ""} ORDER BY created_at DESC, rowid DESC LIMIT ?`, ...args, Math.min(200, Math.max(1, Number(limit) || 50)))
      .map(row => batchView(row));
  };
  const detail = id => {
    const row = batchRow(String(id || "").slice(0, 80));
    if (!row) fail(404, "Toplu gönderim bulunamadı.", "whatsapp-batch-missing");
    return batchView(row, { jobs: true });
  };
  // Cari kartı → Son Gönderimler (API yolu): son işler.
  const historyOf = accountId =>
    store.all("SELECT j.*, b.kind, COALESCE(u.display_name, '') AS actorName, a.name AS card_name FROM wa_jobs j JOIN wa_batches b ON b.id = j.batch_id LEFT JOIN users u ON u.id = b.created_by LEFT JOIN accounts a ON a.id = j.account_id WHERE j.account_id = ? ORDER BY j.created_at DESC LIMIT 20", accountId).map(row => ({
      ...jobView(row),
      channel: "api",
      kind: row.kind,
      at: row.accepted_at || row.created_at,
      actorName: row.actorName,
    }));

  // ---------- Meta denetimleri (şablon + sınır basamağı) ----------
  const templateCache = new Map(); // `${waba}|${name}` → { at, result }
  const templateEpoch = new Map(); // waba → Şablonları Denetle sayacı (2.4.9 W-2: Denetle'den önce başlamış okuma önbelleğe yazılmaz)
  const tierCache = new Map(); // waba → { at, limit, tier }
  // 2.5.8 (KULLANICI KARARI S-258-24 = A): işçinin kendi okumalarında (watch, maintain) Meta art arda "hayır" dedikçe bekleme 1 → 2 → 4 → 8 → en çok 10 dakika; ilk başarılı
  // okuma (kim yaparsa yapsın) ve Şablonları Denetle sıfırlar. Olağan sıklıklar değişmez. Yalnız Meta'nın YANITLADIĞI ret sayılır; internet yokken
  // ve yanıtsız kalan istekte bekleme uzamaz (1 dakika).
  const readRefusals = new Map(); // `${waba}|${şablon}` / `tier|${waba}` → art arda ret sayısı
  const tierKeyOf = wabaId => `tier|${wabaId}`;
  const noteRefusal = (key, error) => {
    if (error instanceof MetaGraphError && error.httpStatus) readRefusals.set(key, (readRefusals.get(key) || 0) + 1);
  };
  // T2-7: karar ekrandaki "Gönderime Hazır" ile AYNI kuralla, tek yerde (lib/whatsapp/templates.mjs sendingVerdict: durum, kategori VE içerik).
  const judgeTemplate = (items, name) => sendingVerdict(items, name);
  // Şablon listesi Şablonlar kartıyla AYNI okumayla (createMetaTemplates.details: içerik dahil ayrıntılı alanlar; alan reddinde temel alanlara bir kez düşer).
  // note (2.4.9 W-2b): önizleme ve başlatmanın taze okuması şablon kaydına da yazılır (templates.mjs noteListing: Yönetim kartı + pencerenin varsayılan sekmesi);
  // salt okunur lisansta yazılmaz.
  async function checkTemplate(record, name, { force = false, note = false } = {}) {
    const key = `${record.wabaId}|${name}`;
    const cached = templateCache.get(key);
    if (!force && cached && nowMs() - cached.at < TEMPLATE_CHECK_MS && nowMs() >= cached.at && cached.sent < TEMPLATE_CHECK_EVERY) return cached.result;
    return (await readTemplate(record, name, { note })).result;
  }
  // checkTemplate'in TAZE okuma yolu (force): karar önbelleğe, teslim süresi günlüğe (note: şablon kaydına da) yazılır. Dönüş: { result, items, readAt } — 2.4.9 W-KÖK
  // tur 2: bakım turu (maintain) okunan listenin teslim süresini de kullanır.
  async function readTemplate(record, name, { note = false } = {}) {
    const key = `${record.wabaId}|${name}`;
    const epoch = templateEpoch.get(record.wabaId) || 0;
    const readAt = iso();
    const listing = await createMetaTemplates(connection.metaOptions(record)).details(record.wabaId);
    readRefusals.delete(key);
    const result = judgeTemplate(listing.items, name);
    const read = { result, items: listing.items, readAt };
    // W-2: okuma sürerken Şablonları Denetle bittiyse (forgetTemplates) bu okuma Denetle'ninkinden eskidir — önbelleğe ve şablon kaydına YAZILMAZ (karar yalnız bu
    // adım için; sonraki adım yeniden okur). Zorla üretildi: test/whatsapp-w2-onbellek-249.test.mjs "SÜRERKEN".
    if ((templateEpoch.get(record.wabaId) || 0) !== epoch) return read;
    templateCache.set(key, { at: nowMs(), result, sent: 0 });
    // 2.4.9 W-KÖK (kâhin A1): her taze okumada Meta'nın bildirdiği teslim süresi günlüğe — sonra kabul edilen iş bu süreyle ölçülür (templates.mjs noteDeliveryTtl).
    if (writable()) {
      try {
        noteDeliveryTtl(store, record.wabaId, listing.items, readAt);
      } catch (error) {
        log.warn?.(`WhatsApp teslim süresi günlüğe yazılamadı: ${error?.message || error}`);
      }
    }
    if (note && writable()) {
      try {
        noteListing(store, record, listing, { readAt });
      } catch (error) {
        log.warn?.(`WhatsApp şablon kaydı önizlemeden güncellenemedi: ${error?.message || error}`);
      }
    }
    return read;
  }
  async function dailyLimit(graph, record, { force = false } = {}) {
    const cached = tierCache.get(record.wabaId);
    let info = cached && !force && nowMs() - cached.at < TIER_CHECK_MS && nowMs() >= cached.at ? cached : null;
    if (!info) {
      const tier = tierInfo(await graph.phoneLimit(record.phoneNumberId));
      readRefusals.delete(tierKeyOf(record.wabaId));
      info = { at: nowMs(), tier: tier.tier, limit: tier.limit };
      tierCache.set(record.wabaId, info);
    }
    // Basamak okunamadıysa (tanınmayan değer) en küçük basamak (250) varsayılır.
    const meta = info.limit === Infinity ? Infinity : Number.isFinite(info.limit) && info.limit > 0 ? info.limit : 250;
    const cap = settings().dailyCap;
    return { limit: cap ? Math.min(cap, meta) : meta, tier: info.tier, meta, cap };
  }
  // starting (T1 P2 A, 5 dk yetkisi): toplu iş BAŞLATILIRKEN Meta'ya ulaşılamadıysa meta-graph.mjs'in "…; sonuç bilinmiyor." metni yanıltıcıdır (hiçbir ileti
  // gönderilmedi, toplu iş açılmadı) → açık ileti.
  const START_UNREACHABLE = "Meta'ya ulaşılamıyor; gönderim başlatılmadı. Bağlantı gelince yeniden başlatın.";
  const metaHttp = (error, { starting = false } = {}) => {
    if (error instanceof HttpError) return error;
    const reached = error.reason === "meta";
    return new HttpError(502, !reached && starting ? START_UNREACHABLE : error.message, { code: reached ? "whatsapp-meta" : "whatsapp-meta-unreachable", meta: error.toJSON?.() });
  };
  const usage = wabaId => ledger.windowUsage(wabaId, iso(nowMs() - DAY_MS));

  // ---------- Toplu iş açma ----------
  function selection(user, body) {
    const service = accounts();
    if (!service?.list || !service?.waFacts) fail(503, "Cari modülü hazır değil.", "whatsapp-accounts");
    let ids;
    if (body.all === true) {
      const text = value => (typeof value === "string" ? value.trim() : "");
      ids = service.list(user, { q: text(body.q).slice(0, 120), group: text(body.group), subgroup: text(body.subgroup), type: text(body.type), status: ["active", "passive", "all"].includes(text(body.status)) ? text(body.status) : "active", balance: text(body.balance) || "all" }).accounts.map(item => item.id);
      const except = new Set(Array.isArray(body.except) ? body.except.map(value => String(value || "")) : []);
      ids = ids.filter(id => !except.has(id));
    } else ids = [...new Set((Array.isArray(body.ids) ? body.ids : []).map(value => String(value || "").slice(0, 120)).filter(Boolean))];
    if (!ids.length) fail(400, "Gönderilecek carileri seçin.", "whatsapp-invalid", { field: "ids" });
    if (ids.length > MAX_RECIPIENTS) fail(400, `Tek seferde en çok ${MAX_RECIPIENTS} cariye gönderilebilir; süzgeçle daraltın.`, "whatsapp-invalid", { field: "ids" });
    return ids;
  }
  // §7a 9: aynı cari + aynı şablon + aynı dönem için bekleyen / gönderilmekte iş (süren ya da duraklatılmış toplu işte) — iki kullanıcı, iki sekme.
  // Dönem eşliği donem.mjs queueKeysOf'tan (T2-1: tek yer). ★ soru 4 (özel aralık ↔ hazır seçim): yeni gönderimin kümesi BUGÜNE, süren işinki AÇILDIĞI GÜNE göre.
  // dates (İş Q1): carinin hareket tarihleri (cari ekstresinin sırası) — "Tüm Hareketler"in kişiye özel dönemi (ilk hareket – dönem sonu) iki yanda da.
  // İş Z (2.4.8, T9 ORTA): adaylar plan() başında BİR sorguyla — süren / duraklatılmış toplu işlerin bu türdeki açık işleri, cariye göre (queuedRowsOf); kişi başı sorgu
  // yoktur. plan() eşzamanlıdır (arada await yok): satır kümesi kişi başı sorgunun göreceğiyle aynıdır; eşleşme kuralı aşağıda aynen.
  const queuedRowsOf = kind => {
    const out = new Map();
    for (const row of store.all(`SELECT j.id, j.account_id AS accountId, b.period_from, b.period_to, b.preset, b.created_at, b.key_day FROM wa_batches b JOIN wa_jobs j ON j.batch_id = b.id WHERE b.kind = ? AND b.state IN ('running', 'paused') AND j.state IN (${OPEN_JOB.map(() => "?").join(",")})`, kind, ...OPEN_JOB)) {
      if (!out.has(row.accountId)) out.set(row.accountId, []);
      out.get(row.accountId).push(row);
    }
    return out;
  };
  const queued = (rows, kind, period, day = today(), dates = []) => {
    if (!rows?.length) return null;
    const want = queueKeysOf(kind, period, day, { first: firstOfAll(period, dates) });
    return rows.find(row => {
      const rowPeriod = { from: row.period_from, to: row.period_to, preset: row.preset };
      return sameKeys(want, queueKeysOf(kind, rowPeriod, keyDayOfBatch({ ...row, kind }), { first: firstOfAll(rowPeriod, dates) }));
    }) || null;
  };
  // İş Q1 + R6: "Tüm Hareketler" döneminde carinin dönem başı (ilk hareket, yoksa dönem sonu — iletideki dönem metniyle aynı kaynak), başka seçimde "".
  // İş R6: iletideki dönemle AYNI kaynak (donem.mjs allPeriodStartOf: ilk hareket, yoksa dönem sonu).
  const firstOfAll = (period, dates) => (period?.preset === "all" ? allPeriodStartOf(period, dates) : "");
  // Dar kontrol 9 ORTA-1 (★ soru 4 "o gün" = özel aralığın kullanıldığı gün = TOPLU İŞİN AÇILIŞ GÜNÜ; BAŞ MİMAR yorumu): bir toplu işin dönem anahtar kümesi hangi
  // gün gönderilirse gönderilsin (günlük sınırla ertesi güne kalan, Meta Bekletti'nin ertesi gün 2. denemesi) AÇILDIĞI yerel güne göre — talep (runJob), Zaten Kuyrukta
  // (queued) ve taşınan veri (movedSentBefore) aynı yerden okur. YALNIZ EKSTRE: Ödeme Hatırlatma'nın "aynı gün"ü gönderim / yeniden denemenin günüdür (ek 3/4, son 2/2).
  // KULLANICI KARARI (31.10.2026, dk9 soru 1/7 "a"): Başarısızları Yeniden Dene / işteki Yine de Gönder'in açtığı işte "o gün" ASIL işin açıldığı gündür (dönem gibi
  // taşınır: wa_batches.key_day, göç v43; boşsa işin kendi açılış günü).
  function keyDayOfBatch(batch) {
    if (batch?.kind !== "statement") return today();
    return batch.key_day || localDayOf(batch.created_at) || today();
  }
  // KULLANICI KARARI (31.10.2026 ~11:30 UTC "a"; ★ soru 8): başka bilgisayara TAŞINAN veride şirket dosyasında Meta Kabul Etti / Gönderildi / Teslim Edildi / Okundu duran
  // ileti, bu bilgisayarın defterinde yoksa R3'te sayılır. Yalnız bu defterde AÇILMAMIŞ toplu işler (ledger_id başka) taranır: bu bilgisayarda açılan toplu işin
  // (aynı bilgisayara geri yüklenmiş eski veri dahil) kararı defterindir (★ soru 7) — defter yalnız kendi ledger_id'li toplu işin talebini yazar (runJob), çift sayım
  // olmaz; aynı cari birden çok kaynaktan gelirse en son kabul anı alınır. Dönem eşliği, 7 gün penceresi (since) ve asıl işin "Yine de Gönder" sınırı (after)
  // defterdeki R3 ile aynı kural (anahtar kümesi keyDayOfBatch). Dönüş: Map(cari → son kabul anı ISO).
  // Dar kontrol 9 (ölçek): başka defterde açılmış bu türde toplu iş yoksa (taşınan veri yok — olağan kurulum) iş tablosu hiç taranmaz.
  // keysOf / datesOf (İş Q1): istenen dönemin cari başına anahtar kümesi ve carinin hareket tarihleri ("Tüm Hareketler" satırının kişiye özel dönemi için).
  function movedSentBefore(ids, kind, keysOf, since, after, datesOf) {
    const out = new Map();
    if (!store.get("SELECT 1 AS found FROM wa_batches WHERE kind = ? AND ledger_id <> ? LIMIT 1", kind, ledger.id)) return out;
    for (let i = 0; i < ids.length; i += 500) {
      const part = ids.slice(i, i + 500);
      const rows = store.all(
        `SELECT j.id, j.account_id AS accountId, COALESCE(j.accepted_at, j.sent_at, j.delivered_at, j.read_at, j.sending_at) AS acceptedAt, COALESCE(j.sending_at, j.accepted_at) AS sendingAt,
          b.kind, b.period_from, b.period_to, b.preset, b.created_at, b.key_day FROM wa_jobs j JOIN wa_batches b ON b.id = j.batch_id
         WHERE b.kind = ? AND b.ledger_id <> ? AND j.state IN ('accepted', 'sent', 'delivered', 'read') AND j.account_id IN (${part.map(() => "?").join(",")})`,
        kind, ledger.id, ...part,
      );
      for (const row of rows) {
        if (!row.acceptedAt || (since && row.acceptedAt < since) || (after && !(String(row.sendingAt || "") > after))) continue;
        if (["last3", "all"].includes(row.preset) && row.acceptedAt < rollingSinceOf(nowMs())) continue; // İş L5: seçimin 7 gün penceresi
        const rowPeriod = { from: row.period_from, to: row.period_to, preset: row.preset };
        const rowKeys = periodKeysOf(kind, rowPeriod, kind === "statement" ? keyDayOfBatch(row) : localDayOf(row.sendingAt || row.acceptedAt), { first: row.preset === "all" ? firstOfAll(rowPeriod, datesOf(row.accountId)) : "" });
        if (!sameKeys(keysOf(row.accountId), rowKeys)) continue;
        if (!out.has(row.accountId) || out.get(row.accountId) < row.acceptedAt) out.set(row.accountId, row.acceptedAt);
      }
    }
    return out;
  }
  // KULLANICI KARARI (31.10.2026, "KİME KAÇ KEZ" ilkesi, S2): taşınan veride şirket dosyasında "Sonucu Belirsiz" duran iş (bu defterde açılmamış toplu işte) yeni
  // toplu işte ve Başarısızları Yeniden Dene'de kişiyi "Sonucu Belirsiz" ile eler; işteki Yine de Gönder yolu açık (iş dosyada). Eşlik defterdeki elemeyle aynı (dönem
  // kümesi keyDayOfBatch, Son 3 Ay / Tüm'de 7 gün — gönderim anından). Dönüş: Map(cari → [iş kimliği]).
  function movedUnsettled(ids, kind, keysOf, since, datesOf) {
    const out = new Map();
    if (!store.get("SELECT 1 AS found FROM wa_batches WHERE kind = ? AND ledger_id <> ? LIMIT 1", kind, ledger.id)) return out;
    for (let i = 0; i < ids.length; i += 500) {
      const part = ids.slice(i, i + 500);
      const rows = store.all(
        `SELECT j.id, j.account_id AS accountId, COALESCE(j.sending_at, j.updated_at) AS sendingAt, b.kind, b.period_from, b.period_to, b.preset, b.created_at, b.key_day
         FROM wa_jobs j JOIN wa_batches b ON b.id = j.batch_id
         WHERE b.kind = ? AND b.ledger_id <> ? AND j.state = 'uncertain' AND j.account_id IN (${part.map(() => "?").join(",")})`,
        kind, ledger.id, ...part,
      );
      for (const row of rows) {
        if (since && String(row.sendingAt || "") < since) continue;
        if (["last3", "all"].includes(row.preset) && String(row.sendingAt || "") < rollingSinceOf(nowMs())) continue; // İş L5
        const rowPeriod = { from: row.period_from, to: row.period_to, preset: row.preset };
        const rowKeys = periodKeysOf(kind, rowPeriod, kind === "statement" ? keyDayOfBatch(row) : localDayOf(row.sendingAt), { first: row.preset === "all" ? firstOfAll(rowPeriod, datesOf(row.accountId)) : "" });
        if (!sameKeys(keysOf(row.accountId), rowKeys)) continue;
        if (!out.has(row.accountId)) out.set(row.accountId, []);
        out.get(row.accountId).push(row.id);
      }
    }
    return out;
  }
  // İş Q2 (KULLANICI KARARI A; ilke 4 + 5): şirket dosyasındaki "Yine de Gönder" bağı (wa_jobs.inherit_of, göç v44) — kaynağı olduğu iş (zincirde herhangi biri) Meta
  // Kabul Etti / Gönderildi / Teslim Edildi / Okundu ise kaynak belirsiz SAYILMAZ (defterdeki anyway_links ile aynı kural; taşınan veride ve defter bağı yazılamadıysa bu
  // yol). Bağı olan iş yoksa (olağan) tek sorgu.
  function dropSettledSources(unsettled) {
    if (!unsettled.size) return;
    const links = store.all("SELECT id, inherit_of AS source, state FROM wa_jobs WHERE inherit_of <> ''");
    if (!links.length) return;
    const parent = new Map(links.map(row => [row.id, row.source]));
    const settled = new Set();
    for (const row of links) {
      if (!["accepted", "sent", "delivered", "read"].includes(row.state)) continue;
      for (let source = row.source, guard = 0; source && !settled.has(source) && guard < 1000; source = parent.get(source), guard += 1) settled.add(source);
    }
    if (!settled.size) return;
    for (const [accountId, jobIds] of [...unsettled]) {
      const left = jobIds.filter(jobId => !settled.has(jobId));
      if (left.length) unsettled.set(accountId, left);
      else unsettled.delete(accountId);
    }
  }
  // Cari, gönderim için uygun mu (toplu iş açılırken ve GÖNDERİM ANINDA aynı kural — §7a 1, 2, 6, 20). Dönüş: neden (boş = uygun) + numara.
  // labels: carinin o anki etiketleri; manual: elle seçimin aştığı etiketler — kişi ancak BÜTÜN etiketleri aşılmışsa geçer. Sıra ilke 2.5; yalnız Ödeme Hatırlatma.
  function eligibility(account, kind, { labels = [], manual = [] } = {}) {
    const phone = e164Of(account.phone);
    if (account.deletedAt || account.deleted_at) return { skip: "Cari Silinmiş", phone };
    if (Number(account.waOptOut) === 1) return { skip: "WhatsApp Mesajı İstemiyor", phone };
    if (account.status === "passive") return { skip: "Pasif Cari", phone };
    if (!phone.valid) return { skip: phone.reason, phone };
    if (kind === "reminder") {
      if (account.type === "supplier") return { skip: SKIP_SUPPLIER, phone };
      const label = labels.find(item => !manual.includes(item));
      if (label) return { skip: label, phone };
      if (!overdueReadable(account)) return { skip: SKIP_UNREADABLE, phone };
      if (!overdueOf(account)) return { skip: SKIP_NO_OVERDUE, phone };
    }
    return { skip: "", phone };
  }

  /**
   * Kişi listesi ve eleme nedenleri (önizleme ve açma aynı kuralla). Dönüş: { kind, period, people: [{ id, name, phone, skip }] }. Sıra = seçim sırası (§7a 5).
   * İçerik (bakiye, PDF, telefon) burada SAKLANMAZ — gönderim anında aynı cari okumasından (§7a 1).
   */
  // fixed (yalnız iç çağrı; dar kontrol 4 ORTA-1): "Başarısızları Yeniden Dene" / "Yine de Gönder" asıl toplu işin KAYITLI dönemini { from, to, preset } taşır — dönem
  // gövdeden yeniden hesaplanmaz (preset kaybolup "Bu Ay" özel aralık sayılmasın, "Tüm Hareketler"in boş başlangıcı 400 vermesin). Rotalar bu bağımsız değişkeni vermez.
  // fixed.sendAgainAfter (dar kontrol 5 ORTA-1; KULLANICI KARARI 31.10.2026 "a şıkkı"): asıl işte kullanıcı R3 sorusunda "Yine de Gönder" dediyse asıl işin açılış anı.
  // O zaman R3 yalnız bu andan SONRAKİ kabulleri sayar: açılıştan önceki gönderim (R3'ü doğuran) o kararla kabul edilmişti; açılıştan sonra başka bir işle aynı kişiye
  // aynı dönem giden yine "Daha Önce Gönderildi" (çift ileti yok). Yeniden denemede gövdenin sendAgain'i okunmaz (karar yalnız asıl işin kaydından).
  // options.anyway (★ soru 1): "Yine de Gönder" (sendAnyway) — kullanıcı belirsiz işi onaylayarak yeniden gönderiyor; Sonucu Belirsiz elemesi uygulanmaz.
  // options.manual (2.5.4 oh; yalnız iç çağrı): Başarısızları Yeniden Dene'nin taşıdığı elle izi Map(cari → etiketler), işe AYNEN yazılır. Yeni gönderimde istekten (manualOf); işe o an geçerli
  // etiketler yazılır. Yine de Gönder'de (anyway) o anki etiketler elle sayılır (S16, S-W21-1) ve "Gecikmiş Borç Yok" gönderim ANINDA denetlenir (S29, S34: tutar o anki).
  // Dönüşteki traces: gönderilecek kişinin işine yazılacak iz (yanıta girmez).
  function plan(user, body, fixed = null, { anyway = false, manual = null } = {}) {
    const kind = body.kind === "reminder" ? "reminder" : body.kind === "statement" ? "statement" : null;
    if (!kind) fail(400, "Gönderim türünü seçin (Ekstre ya da Ödeme Hatırlatma).", "whatsapp-invalid", { field: "kind" });
    const period = kind === "statement" ? (fixed ? { from: fixed.from || "", to: fixed.to || "", preset: fixed.preset || "" } : periodOf(body, today())) : { from: "", to: "", preset: "" };
    const ids = selection(user, body);
    const sendAgain = fixed ? false : body.sendAgain === true;
    // dk9 soru 1/7 "a": yeniden denemede / Yine de Gönder'de "o gün" asıl işin günü (fixed.keyDay); yeni gönderimde bugün (yeni işin açılış günü).
    const keyDay = kind === "statement" && fixed?.keyDay ? fixed.keyDay : today();
    const keys = periodKeysOf(kind, period, keyDay);
    const since = sentSinceOf(kind, period, nowMs());
    const after = fixed?.sendAgainAfter || "";
    const rolling = rollingSinceOf(nowMs());
    // İş Q1 (dar kontrol 10 DÜŞÜK-1; ilke 3): "Tüm Hareketler"in dönemi kişiye özel (ilk hareket – dönem sonu) → anahtar kümesi CARİ BAŞINA. Cari okuması (detail) bir kez
    // yapılır; yalnız hareket TARİHLERİ tutulur (kişi döngüsü aynı okumayı kullanır). Başka seçimlerde bugünkü gibi tek küme ve tembel okuma.
    const loaded = new Map(); // cari → okunan cari (hareket satırları tutulmaz) ya da null (silinmiş)
    const datesCache = new Map(); // cari → hareket tarihleri
    const load = id => {
      if (!loaded.has(id)) {
        let account = null;
        try {
          // İş Z (T9 ORTA): tam kart (detail) yerine kartın eleme çekirdeği (routes/accounts.mjs waFacts; alanlar detail ile birebir aynı).
          account = accounts().waFacts(id, user);
        } catch {
          account = null;
        }
        datesCache.set(id, (account?.ledger || []).map(line => line.date));
        if (account) {
          const { ledger: _lines, ...rest } = account;
          loaded.set(id, rest);
        } else loaded.set(id, null);
      }
      return loaded.get(id);
    };
    const datesOf = id => {
      if (!datesCache.has(id)) load(id);
      return datesCache.get(id) || [];
    };
    const perPerson = kind === "statement" && period.preset === "all";
    const ownKeys = new Map();
    if (perPerson) {
      for (const id of ids) {
        const first = firstOfAll(period, datesOf(id));
        if (first) ownKeys.set(id, periodKeysOf(kind, period, keyDay, { first }).filter(key => !keys.includes(key)));
      }
    }
    const keysOf = id => (perPerson && ownKeys.has(id) ? [...keys, ...ownKeys.get(id)] : keys);
    const sent = ledger.sentBefore({ companyId, kind, periodKeys: keys, since, after, rolling, accountKeys: perPerson ? ownKeys : null });
    for (const [accountId, last] of movedSentBefore(ids, kind, keysOf, since, after, datesOf)) if (!sent.has(accountId) || sent.get(accountId) < last) sent.set(accountId, last);
    // KULLANICI KARARI (31.10.2026 ~08:00 UTC "A"): "Başarısızları Yeniden Dene"de aynı cariye aynı dönem iletisi Sonucu Belirsiz kalmışsa elenir (soru sorulmadan ikinci
    // ileti gitmez; göndermek için işteki "Yine de Gönder" — "iki kez gidebilir" onayıyla). KULLANICI KARARI (31.10.2026 ~10:55 UTC "b"; ★ soru 1): YENİ toplu işte de aynı
    // kural ve eşlik (aynı tür + dönem; Son 3 Ay / Tüm'de son 7 gün, gönderim anından). Yalnız "Yine de Gönder"in kendisi (anyway) elenmez.
    // asıl işin "Yine de Gönder" sınırı (sendAgainAfter) burada UYGULANMAZ: o karar yalnız Meta'nın KABUL ETTİĞİ önceki gönderimi kapsıyordu.
    const unsettled = anyway ? null : ledger.unsettledBefore({ companyId, kind, periodKeys: keys, since, rolling, accountKeys: perPerson ? ownKeys : null });
    if (unsettled) for (const [accountId, jobIds] of movedUnsettled(ids, kind, keysOf, since, datesOf)) unsettled.set(accountId, [...(unsettled.get(accountId) || []), ...jobIds]);
    if (unsettled) dropSettledSources(unsettled);
    const people = [];
    let uncertainOpen = 0;
    const queuedRows = queuedRowsOf(kind);
    const reminder = kind === "reminder";
    // Şüpheli kaydı açık (kalanı > 0) cariler: TEK toplu okuma, yalnız seçilenler (ders 47). Gönderim anında aynı sonuç kartın özetinden (runJob: doubtful.openMinor).
    const doubtfulOpen = reminder ? doubtfulOpenByAccount(store, { parties: ids }).byAccount : null;
    const chosen = manual || (reminder ? manualOf(body) : new Map());
    const traces = new Map();
    const notes = { undated: 0, added: 0 };
    const scopeSeen = reminder && Boolean(store.setting(REMINDER_SCOPE_KEY, ""));
    for (const id of ids) {
      // 2.5.0 W-3 (S31 = A; kâhin Y16-17 "tek neden, E2 sırasından ÖNCE"): içeriği silinmiş Ekstre işinin aynı iş üzerinden yeniden gönderimi (Başarısızları Yeniden Dene /
      // işteki Yine de Gönder) — iş kendisi gönderilemez; neden "İçeriği Silindi". Yol yeni Ekstre gönderimi (İLKEYLE: R3 Yine de Gönder açık).
      if (fixed?.erased?.has(id)) {
        people.push({ id, name: "", phone: "", skip: SKIP_ERASED });
        continue;
      }
      const account = load(id);
      if (!account) {
        people.push({ id, name: "", phone: "", skip: "Cari Silinmiş" });
        continue;
      }
      const labels = reminder ? labelsOf(account, (doubtfulOpen.get(account.id)?.openMinor || 0) > 0) : [];
      const passed = anyway ? labels : chosen.get(account.id) || [];
      const check = eligibility(account, kind, { labels, manual: passed });
      const person = { id: account.id, name: account.name, phone: check.phone.e164, skip: anyway && check.skip === SKIP_NO_OVERDUE ? "" : check.skip };
      if (labels.length) person.labels = labels;
      // KULLANICI KARARI (31.10.2026, ek soru 2/4 "a"): birden çok eleme nedeninde TEK neden, sıra HER YERDE (yeni toplu iş, Başarısızları Yeniden Dene, işteki Yine de
      // Gönder'in açtığı iş): "Zaten Kuyrukta" → "Sonucu Belirsiz" → "Daha Önce Gönderildi". İlk ikisiyle elenen kişi R3 uyarısına (sayı / liste: sentBefore) GİRMEZ;
      // R3'te "Yine de Gönder" seçilse de ona gitmez (belirsizi göndermenin tek yolu işteki Yine de Gönder).
      if (!person.skip && queued(queuedRows.get(account.id), kind, period, keyDay, datesOf(id))) person.skip = "Zaten Kuyrukta";
      if (!person.skip && unsettled?.has(account.id)) {
        // Dar kontrol 7 DÜŞÜK-1: "Yine de Gönder" yalnız iş şirket dosyasında hâlâ Sonucu Belirsiz ise vardır (geri yüklemeden sonra iş dosyadan gider, defterde kalır).
        const open = unsettled.get(account.id).some(jobId => store.get("SELECT 1 AS found FROM wa_jobs WHERE id = ? AND state = 'uncertain'", jobId));
        // ★ soru 1: yeni toplu işte iş dosyadaysa (işteki "Yine de Gönder" var) elenir. KULLANICI KARARI (31.10.2026, ek soru 1/4 "a"): YALNIZ defterde kalan belirsiz
        // deneme (iş dosyada yok — geri yükleme sonrası) yeni toplu işte ELEMEZ (NEW_BATCH_LEDGER_ONLY_UNSETTLED = false). Başarısızları Yeniden Dene'de (08:00 "A") her
        // zaman elenir (ileti "yeni gönderim başlatın").
        if (fixed?.retry === true || open || NEW_BATCH_LEDGER_ONLY_UNSETTLED) {
          person.skip = "Sonucu Belirsiz";
          if (open) uncertainOpen += 1;
        }
      }
      // R3 (plan §7a revizyonu): bu cariye bu şablon + dönem daha önce Meta'ya kabul ettirildiyse açık "sendAgain" bayrağı olmadan elenir (W4 sorar: "Yine de
      // Gönder" / "Bunları Çıkar", varsayılan Bunları Çıkar). Bilgi makine defterinden (geri yükleme silmez).
      // 2.5.4 oh (onaylı ilke 2.5 — C5C-ILKE-TASLAK): sorunun sayısına başka nedenle elenen kişi girmez; ona cevap ne olursa olsun ileti gitmez. Tek istisna numarası sonradan silinen kişidir
      // (BAŞ MİMAR KARARI 06.11.2026 12:33 — kâhin Y20-14 / Y20-16).
      const last = sent.get(account.id);
      if (last && ["", SKIP_NO_PHONE].includes(person.skip)) person.sentBefore = last;
      if (!person.skip && last && !sendAgain) person.skip = "Daha Önce Gönderildi";
      if (reminder && !person.skip) {
        const trace = manual ? passed : labels;
        if (trace.length) traces.set(account.id, trace);
        if (labels.length) person.manual = true;
        if (account.overdueUndated) notes.undated += 1;
        if (!scopeSeen && !((Number(account.totals?.overdue) || 0) > 0.005)) notes.added += 1;
      }
      people.push(person);
    }
    return { kind, period, people, uncertainOpen, traces, ...(reminder ? { notes } : {}) };
  }

  // §7a 29: başlatma reddi sırası bağlı değil → yetki → lisans → onay → şablon (yetki rotada, bağlantıdan hemen sonra denetlenir: routes/whatsapp.mjs).
  function connected() {
    const record = connection.read();
    if (!record) fail(409, "WhatsApp Business API bağlantısı yok; önce Yönetim → WhatsApp'ta Elle Bağla ile bağlanın.", "whatsapp-not-configured");
    return record;
  }
  // Başlatmayı engelleyen (bağlantı ve lisanstan sonraki) ilk neden: onay → firma adı. Önizleme bunu YANITTA söyler (2.4.8 W4: önizleme onaydan önce görülür,
  // "Gönder" onay işaretlenene dek pasif kalır); toplu iş açma reddeder.
  // T2-8: aynı engel süren toplu işte de geçerlidir — Devam Et reddedilir, işçi her adımda ve ileti isteğinden hemen önce denetler (pauseCode / pauseReason).
  function startBlock() {
    if (ledger.broken) return { code: "whatsapp-ledger-broken", message: WA_LEDGER_BROKEN, pauseCode: "ledger", pauseReason: WA_LEDGER_BROKEN };
    // 2.5.0 W-1(a) / W-2: bağlantının süresi doldu (Meta 190 ya da bitiş anı geçti) ya da bağlantı kaldırılıyor — yeni gönderim başlatılamaz, süren toplu iş duraklar
    // (Yeniden Bağla → Devam Et). Neden görünür Türkçe yazı (lib/whatsapp/connection.mjs sendBlock).
    const link = connection.sendBlock?.();
    if (link) return link;
    if (!ack()) {
      return {
        code: "whatsapp-ack-required",
        message: `Gönderimden önce Yönetim → WhatsApp'ta "${ACK_TEXT}" onayını işaretleyin.`,
        pauseCode: "ack",
        pauseReason: `Gönderim onayı kaldırıldı; onay olmadan ileti gönderilmez. Yönetim → WhatsApp'ta "${ACK_TEXT}" onayını yeniden işaretleyip Devam Et'e basın.`,
      };
    }
    if (!String(store.setting("office.name", "") || "").trim()) {
      return {
        code: "whatsapp-office-missing",
        message: "Firma adı yazılmamış (iletide firmanızın adı geçer); Yönetim → Ofis Bilgileri'nde firma adını yazın.",
        pauseCode: "office",
        pauseReason: "Firma adı silinmiş (iletide firmanızın adı geçer); Yönetim → Ofis Bilgileri'nde firma adını yazıp Devam Et'e basın.",
      };
    }
    return null;
  }
  function preconditions() {
    const record = connected();
    if (!writable()) fail(403, "Program salt okunur çalışıyor; WhatsApp gönderimi başlatılamaz.", "LICENSE_READ_ONLY");
    const block = startBlock();
    if (block) fail(409, block.message, block.code);
    return record;
  }

  /**
   * Önizleme: kişiler, eleme nedenleri, bugünkü sınırdan kalan, yarına kalacak (Meta'ya yalnız okuma istekleri). 2.4.8 W4: onay ve firma adı önizlemeyi
   * ENGELLEMEZ (ekran önce kaç kişiye gideceğini gösterir); başlatma engeli `startBlock` ile yanıtta, toplu iş açma (createBatch) yine reddeder.
   */
  async function preview(user, body) {
    const record = connected();
    if (!writable()) fail(403, "Program salt okunur çalışıyor; WhatsApp gönderimi başlatılamaz.", "LICENSE_READ_ONLY");
    // 2.5.0 W-1(a): süresi dolan bağlantıda önizleme Meta'ya okuma isteği göndermeden nedeni söyler.
    const link = connection.sendBlock?.();
    if (link) fail(409, link.message, link.code);
    const kind = body.kind === "reminder" ? "reminder" : "statement";
    const { graph } = connection.client();
    let limitInfo;
    let template;
    try {
      template = await checkTemplate(record, TEMPLATE_NAMES[kind], { force: true, note: true });
      limitInfo = await dailyLimit(graph, record, { force: true });
    } catch (error) {
      if (error instanceof MetaGraphError) throw metaHttp(error);
      throw error;
    }
    // İş U6: ekranda doğru eleme. İş V3: onarılamazsa (defter kilitli: kısa sınama, bekleme yok) başlatma engeli nedeniyle — gönderim başlatılamaz.
    const repaired = repairPending();
    expireWaiting(); // 2.5.0 W-3 (Y17-6): 1 yılını doldurmuş bekleyen iş "Zaten Kuyrukta" ile kimseyi elemez

    return { ...summarize(plan(user, body), record, limitInfo, template), startBlock: startBlock() || (repaired ? null : repairBlock()), ack: ackView() };
  }
  function summarize(plotted, record, limitInfo, template) {
    const sendable = plotted.people.filter(person => !person.skip);
    const used = usage(record.wabaId);
    const hold = ledger.holdOf(record.wabaId, iso());
    const left = hold ? 0 : limitInfo.limit === Infinity ? Infinity : Math.max(0, limitInfo.limit - used.count);
    const fresh = [...new Set(sendable.map(person => person.phone))].filter(phone => !used.phones.has(phone)).length;
    const later = left === Infinity ? 0 : Math.max(0, fresh - left);
    const skipped = {};
    for (const person of plotted.people) if (person.skip) skipped[person.skip] = (skipped[person.skip] || 0) + 1;
    // R3: "N kişiye bu dönem daha önce gönderildi (son tarih)" — elenmiş de olsalar (sendAgain yokken) ya da gönderilecek de olsalar (sendAgain ile).
    const again = plotted.people.filter(person => person.sentBefore);
    const alreadySent = { count: again.length, last: again.reduce((max, person) => (person.sentBefore > max ? person.sentBefore : max), "") || null, included: again.filter(person => !person.skip).length };
    return {
      kind: plotted.kind,
      period: plotted.period,
      template,
      total: plotted.people.length,
      sendable: sendable.length,
      skipped,
      alreadySent,
      people: plotted.people,
      ...(plotted.notes ? { notes: plotted.notes } : {}),
      limit: { limit: limitInfo.limit === Infinity ? "unlimited" : limitInfo.limit, tier: limitInfo.tier, cap: limitInfo.cap, used: used.count, left: left === Infinity ? "unlimited" : left, later, holdUntil: hold },
      // Tahmini süre: iletiler arası ~1 sn (bugün gidebilenler).
      seconds: Math.max(0, sendable.length - later),
    };
  }

  // Bütün seçilenler elendiğinde ileti: nedenler sayılarıyla + "Daha Önce Gönderildi" için ne yapılacağı (cümle düzeni).
  function nothingMessage(summary, uncertainOpen = 0) {
    const reasons = Object.entries(summary.skipped || {}).map(([reason, n]) => `${reason}: ${n}`).join(", ");
    let text = `Gönderilebilecek kişi yok (seçilenlerin hepsi elendi${reasons ? ` — ${reasons}` : ""}).`;
    if (summary.skipped?.["Daha Önce Gönderildi"]) {
      text += summary.kind === "reminder"
        ? ` Bu kişilere bugün daha önce ödeme hatırlatması gönderildi; yeniden göndermek için yeni gönderimde "Yine de Gönder" seçin.`
        : ` Bu kişilere bu dönem daha önce gönderildi; yeniden göndermek için yeni gönderimde "Yine de Gönder" seçin.`;
    }
    if (LABELS.some(label => summary.skipped?.[label])) {
      text += ` Şüpheli alacağı olan ya da ödeme sözü süren kişiye yine de göndermek için yeni gönderimin önizlemesinde kişinin satırındaki "Yine de Ekle" kutusunu işaretleyin.`;
    }
    // Dar kontrol 7 DÜŞÜK-1: işteki "Yine de Gönder" yalnız o iş şirket dosyasında Sonucu Belirsiz duruyorsa söylenir (uncertainOpen); yoksa (ör. geri yüklemeden sonra)
    // yalnız yeni gönderim. Yeni gönderim "iki kez gidebilir" diye sormaz → uyarı iletide.
    // KULLANICI KARARI (31.10.2026 ~11:45 UTC "A"): iş dosyada DURURKEN yalnız onaylı yol ("Yine de Gönder" iki kez gidebileceğini sorar) önerilir; onaysız "yeni gönderim
    // başlatın" yolu bu durumda söylenmez. İş dosyada yokken başka yol olmadığından "yeni gönderim başlatın" kalır.
    if (summary.skipped?.["Sonucu Belirsiz"]) {
      text += uncertainOpen > 0
        ? ` Bu kişilerin önceki iletisinin sonucu belirsiz (ileti iki kez gidebilir); göndermek için işteki "Yine de Gönder"i kullanın.`
        : ` Bu kişilerin önceki iletisinin sonucu belirsiz (ileti iki kez gidebilir); göndermek için yeni gönderim başlatın.`;
    }
    // 2.5.0 W-3 (S31 = A): neden görünür.
    if (summary.skipped?.[SKIP_ERASED]) {
      text += " Bu ekstrelerin içeriği ve telefon numarası silindi (KVKK silme talebi ya da 1 yıllık saklama süresi); aynı ekstre yeniden gönderilemez. Gerekirse yeni Ekstre gönderimi başlatın.";
    }
    return text;
  }

  // options.inherit (T1 P6): "Yine de Gönder"in kaynağı olan Sonucu Belirsiz iş — yeni iş onun dondurulmuş içeriğini ve Meta'daki PDF'ini devralır (sendAnyway).
  // options.period (dar kontrol 4 ORTA-1): asıl toplu işin kayıtlı dönemi ve "Yine de Gönder" kararı { from, to, preset, sendAgainAfter } (retryFailed / sendAnyway);
  // yalnız iç çağrı — rota createBatch(user, body) ile çağırır, gövdedeki "period" / "sendAgainAfter" / "send_again_after" alanları okunmaz.
  async function createBatch(user, body, { inherit = null, period = null, chain = [], manual = null } = {}) {
    const record = preconditions();
    const requestId = typeof body.requestId === "string" && /^[A-Za-z0-9_-]{6,100}$/.test(body.requestId) ? body.requestId : "";
    const requestKey = requestId ? `${user.id}|${requestId}` : null;
    const existing = requestKey ? store.get("SELECT * FROM wa_batches WHERE request_key = ?", requestKey) : null;
    if (existing) return { batch: batchView(existing), reused: true };
    const kind = body.kind === "reminder" ? "reminder" : "statement";
    const { graph } = connection.client();
    let template;
    let limitInfo;
    try {
      template = await checkTemplate(record, TEMPLATE_NAMES[kind], { force: true, note: true });
      if (template.ok) limitInfo = await dailyLimit(graph, record, { force: true });
    } catch (error) {
      if (error instanceof MetaGraphError) throw metaHttp(error, { starting: true });
      throw error;
    }
    if (!template.ok) fail(409, template.reason, `whatsapp-${template.code}`, { template: template.template || null });
    // Meta'ya giden okuma isteğinin arasında aynı istek kimliğiyle ikinci istek tamamlanmış olabilir (çift tık): yeniden bakılır.
    const again = requestKey ? store.get("SELECT * FROM wa_batches WHERE request_key = ?", requestKey) : null;
    if (again) return { batch: batchView(again), reused: true };
    preconditions();
    // İş U6: deftere taşınmamış kabul varken R3 kişiyi göremez → gönderim başlatılmaz.
    if (!repairPending()) fail(503, repairBlock().message, "whatsapp-ledger");
    expireWaiting(); // 2.5.0 W-3 (Y17-6): 1 yılını doldurmuş bekleyen iş "Zaten Kuyrukta" ile kimseyi elemez
    const plotted = plan(user, body, period, { anyway: Boolean(inherit), manual });
    const summary = summarize(plotted, record, limitInfo, template);
    // §7a 31: bütün seçilenler elenince toplu iş kaydı OLUŞMAZ; nedenler yanıtta ve İLETİDE (dar kontrol 5 ORTA-1: istemci yalnız iletiyi gösterir).
    if (!summary.sendable) fail(400, nothingMessage(summary, plotted.uncertainOpen), "whatsapp-nothing", { summary });
    const batchId = newId("wab");
    const at = iso();
    // dar kontrol 5 ORTA-1: "Yine de Gönder" kararı — yeni işte gövdenin açık sendAgain'i (açılış anı), yeniden denemede asıl işin kayıtlı anı (zincirde kaymaz).
    const sendAgainAfter = period ? period.sendAgainAfter || "" : body.sendAgain === true ? at : "";
    try {
      ledger.openBatch(batchId, companyId, at);
    } catch (error) {
      fail(503, `WhatsApp gönderim defterine yazılamadı (${error.code || error.message}); disk dolu olabilir. Gönderim başlatılmadı.`, "whatsapp-ledger");
    }
    store.tx(() => {
      store.run(
        "INSERT INTO wa_batches (id, kind, period_from, period_to, preset, template, lang, phone_number_id, waba_id, ledger_id, company_id, state, request_key, send_again_after, key_day, created_by, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'running', ?, ?, ?, ?, ?, ?)",
        batchId, kind, plotted.period.from, plotted.period.to, plotted.period.preset, TEMPLATE_NAMES[kind], template.template.language, record.phoneNumberId, record.wabaId, ledger.id, companyId, requestKey, sendAgainAfter, kind === "statement" ? period?.keyDay || today() : "", user.id, at, at,
      );
      for (const person of plotted.people) {
        if (!person.id || store.get("SELECT 1 AS found FROM wa_jobs WHERE batch_id = ? AND account_id = ?", batchId, person.id)) continue;
        store.run(
          "INSERT INTO wa_jobs (id, batch_id, account_id, account_name, phone_e164, template, lang, period_from, period_to, state, skip_reason, params_json, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)",
          newId("waj"), batchId, person.id, person.name, person.phone, TEMPLATE_NAMES[kind], template.template.language, plotted.period.from, plotted.period.to, person.skip ? "skipped" : "pending", person.skip, writeJobParams([], plotted.traces.get(person.id)), at, at,
        );
      }
      // İlke 7.2: kapsam bilgisi ilk yeni hatırlatma gönderimine dek görünür (yeniden deneme / Yine de Gönder önizlemesizdir, sayılmaz).
      if (kind === "reminder" && !period && !store.setting(REMINDER_SCOPE_KEY, "")) store.setSetting(REMINDER_SCOPE_KEY, at, user.id);
      if (inherit) {
        // İş Q2: kaynağın bağı şirket dosyasında da (taşınan veride aynı kural — ilke 5; göç v44).
        store.run("UPDATE wa_jobs SET inherit_of = ? WHERE batch_id = ? AND account_id = ? AND state = 'pending'", inherit.id, batchId, inherit.account_id);
        if (kind === "statement") inheritContent(batchId, inherit.id, at);
      }
      // İş W (S9-1 c): yeniden denemede zincir bağı (yalnız bağ).
      for (const source of chain) store.run("UPDATE wa_jobs SET inherit_of = ? WHERE batch_id = ? AND account_id = ? AND state = 'pending'", source.id, batchId, source.account_id);
      // Tur 3 hız (tasarım §14): zincir kaynak kümesi bu yazımı görmez → düşürülür (işlem içinde yeniden kurulmaz; ilk bildirim kesinleşmiş veriden kurar).
      if (inherit || chain.length) forgetChainSources();
    });
    for (const source of [...(inherit ? [inherit] : []), ...chain]) {
      const target = store.get("SELECT id FROM wa_jobs WHERE batch_id = ? AND inherit_of = ?", batchId, source.id);
      if (target) ledger.anywayLink({ jobId: target.id, sourceJobId: source.id, at });
    }
    audit(user, "whatsapp.batch.created", batchId, { kind, period: plotted.period, total: summary.total, sendable: summary.sendable, skipped: summary.skipped });
    notify(batchId);
    kick();
    return { batch: batchView(batchRow(batchId)), summary, reused: false };
  }

  // ---------- Toplu iş eylemleri ----------
  const editable = id => {
    const row = batchRow(String(id || "").slice(0, 80));
    if (!row) fail(404, "Toplu gönderim bulunamadı.", "whatsapp-batch-missing");
    return row;
  };
  // Duraklayan toplu işte bekleyenler "Duraklatıldı" (§7a 13); sürünce yeniden "Bekliyor" (sınır / 24 saat bekleme zamanları korunur).
  const holdJobs = batchId => store.run("UPDATE wa_jobs SET state = 'paused', updated_at = ? WHERE batch_id = ? AND state IN ('pending', 'limited')", iso(), batchId);
  const releaseJobs = batchId => store.run("UPDATE wa_jobs SET state = 'pending', updated_at = ? WHERE batch_id = ? AND state = 'paused'", iso(), batchId);
  function pause(user, id) {
    const row = editable(id);
    if (row.state !== "running") fail(409, "Yalnız süren gönderim duraklatılır.", "whatsapp-batch-state");
    store.tx(() => {
      holdJobs(row.id);
      updateBatch(row.id, { state: "paused", pause_code: "user", pause_reason: "Kullanıcı duraklattı." });
    });
    audit(user, "whatsapp.batch.paused", row.id, {});
    notify(row.id);
    return batchView(batchRow(row.id));
  }
  function resume(user, id) {
    const row = editable(id);
    if (row.state !== "paused") fail(409, "Yalnız duraklatılmış gönderim sürdürülür.", "whatsapp-batch-state");
    if (!writable()) fail(403, "Program salt okunur çalışıyor; WhatsApp gönderimi sürdürülemez.", "LICENSE_READ_ONLY");
    // T2-8 (plan §1 + §7a 28): onay (ve firma adı) yokken Devam Et de reddedilir — başlatmayla aynı engel.
    const block = startBlock();
    if (block) fail(409, block.message, block.code);
    const state = ledger.batchState(row.id);
    if (!state.live) {
      const stop = state.opened ? ledgerStopText(state) : null;
      if (stop?.code === "devir") {
        stopBatch(row, stop.text, stop.code);
        fail(409, "Bu toplu gönderim yıl sonu devrinde durduruldu; sürdürülemez. Gerekirse yeni gönderim başlatın.", "whatsapp-batch-moved");
      }
      stopBatch(row, "Bu toplu gönderim bu bilgisayarın gönderim defterinde açık değil (veri yedekten geri yüklenmiş ya da başka bilgisayardan taşınmış olabilir); yeniden başlatılmaz. Gerekirse yeni gönderim başlatın.", stop ? stop.code : "moved");
      fail(409, "Bu toplu gönderim geri yüklenen ya da taşınan veriye ait; sürdürülemez. Gerekirse yeni gönderim başlatın.", "whatsapp-batch-moved");
    }
    const record = connection.read();
    if (!record || record.wabaId !== row.waba_id || record.phoneNumberId !== row.phone_number_id) fail(409, "WhatsApp bağlantısı bu gönderim başladıktan sonra değişti; bu gönderim sürdürülemez, yeni gönderim başlatın.", "whatsapp-batch-connection");
    store.tx(() => {
      releaseJobs(row.id);
      updateBatch(row.id, { state: "running", pause_code: "", pause_reason: "", troubles: 0, retry_at: null, offline_tries: 0 });
    });
    lockTroubles.delete(row.id); // İş O2: "art arda" sayacı sıfırlanan her yerde bellekteki kilit sayacı da
    templateCache.clear();
    audit(user, "whatsapp.batch.resumed", row.id, { from: row.pause_code });
    notify(row.id);
    kick();
    return batchView(batchRow(row.id));
  }
  function cancel(user, id) {
    const row = editable(id);
    if (!["running", "paused"].includes(row.state)) fail(409, "Bu gönderim zaten bitmiş.", "whatsapp-batch-state");
    store.tx(() => {
      store.run("UPDATE wa_jobs SET state = 'canceled', closed_at = ?, updated_at = ? WHERE batch_id = ? AND state IN ('pending', 'limited', 'preparing', 'paused', 'held')", iso(), iso(), row.id);
      updateBatch(row.id, { state: "canceled", finished_at: iso() });
    });
    ledger.stopBatch(row.id, companyId, "canceled", iso());
    audit(user, "whatsapp.batch.canceled", row.id, {});
    notify(row.id);
    kick();
    return batchView(batchRow(row.id));
  }
  // Yeniden deneme / Yine de Gönder AYNI toplu işin dönemindedir (KULLANICI KARARI T2-1 A + 31.10 "a"): kayıtlı dönem preset'iyle birlikte taşınır (dar kontrol 4 ORTA-1);
  // asıl işin "Yine de Gönder" kararı da (send_again_after; dar kontrol 5 ORTA-1, KULLANICI KARARI 31.10.2026 "a şıkkı").
  const periodOfRow = row => ({ from: row.period_from || "", to: row.period_to || "", preset: row.preset || "", sendAgainAfter: row.send_again_after || "", keyDay: row.kind === "statement" ? keyDayOfBatch(row) : "" });
  // Başarısızları Yeniden Dene: yalnız kesin Başarısız işlerin carileri YENİ toplu işle (eski işler kayıtta kalır). Kabul edilmiş iş girmez.
  async function retryFailed(user, id, body = {}) {
    const row = editable(id);
    const ids = store.all("SELECT account_id AS id FROM wa_jobs WHERE batch_id = ? AND state = 'failed' ORDER BY rowid", row.id).map(item => item.id);
    if (!ids.length) fail(400, "Bu gönderimde yeniden denenecek başarısız ileti yok.", "whatsapp-nothing");
    // İş W (KULLANICI KARARI S9-1 (c)): "Yine de Gönder" zincirindeki (inherit_of dolu) başarısız işin yeniden denemesi zincir bağını TAŞIR — kaynağın geç teslimi bu işi de
    // durdurur (içerik devralınmaz; yalnız bağ). Zincir dışı yeniden deneme değişmez.
    const chain = store.all("SELECT id, account_id FROM wa_jobs WHERE batch_id = ? AND state = 'failed' AND inherit_of <> '' ORDER BY rowid", row.id);
    // 2.5.0 W-3 (KULLANICI KARARI S31 = A): içeriği silinmiş EKSTRE işi bu yoldan yeniden gönderilmez — kişi "İçeriği Silindi" ile elenir (yol: yeni Ekstre gönderimi).
    // S37 = B: Ödeme Hatırlatma elenmez; içerik ve telefon gönderim anında karttan (yeni iş).
    const erased = row.kind === "statement" ? new Set(store.all("SELECT account_id AS id FROM wa_jobs WHERE batch_id = ? AND state = 'failed' AND params_json LIKE '{%'", row.id).map(item => item.id)) : null;
    // 2.5.4 oh (ilke 6.1): elle seçilmiş başarısız işin izi yeni işe AYNEN taşınır; arada gelen yeni etiket aşılmaz (S-W21-2).
    const manual = row.kind === "reminder" ? new Map(store.all("SELECT account_id AS id, params_json FROM wa_jobs WHERE batch_id = ? AND state = 'failed'", row.id).map(item => [item.id, readJobParams(item.params_json).manual])) : null;
    return createBatch(user, { kind: row.kind, ids, requestId: body.requestId }, { period: { ...periodOfRow(row), retry: true, erased }, chain, manual });
  }
  // YALNIZ EKSTRE (2.5.4 oh, S-C5C-8 = A): Ödeme Hatırlatma'da "Yine de Gönder" içeriği devralmaz, gönderim anındaki güncel tutarla hazırlanır.
  // T1 P6 (S3 A + §7a 15; BAŞ MİMAR KARARI): "Yine de Gönder" AYNI iletiyi yeniden gönderir — yeni iş belirsiz işin dondurulmuş değişkenlerini ve (29 gün geçerliyse)
  // Meta'daki PDF'ini devralır: PDF yeniden yüklenmez, iki ileti de aynı içeriği taşır (ikisi birden ulaşsa da çelişmez). PDF'in TEK sahibi artık yeni iştir: belirsiz
  // işin medya kaydı boşaltılır, yeni iş kesinleşince bakım turu Meta'dan bir kez siler (belirsiz iş hiç kesinleşmeyebileceği için silme ona bağlanmaz).
  function inheritContent(batchId, sourceId, at) {
    const source = jobRow(sourceId);
    const target = source ? store.get("SELECT * FROM wa_jobs WHERE batch_id = ? AND account_id = ? AND state = 'pending'", batchId, source.account_id) : null;
    // 2.5.0 W-3 (S37 = B): içeriği silinmiş kaynaktan içerik devralınmaz — yeni iş gönderim anında karttan hazırlanır.
    if (!source || !target || source.state !== "uncertain" || !source.prepared_at || erasedOf(source.params_json)) return;
    const media = mediaUsable(source);
    store.run(
      "UPDATE wa_jobs SET prepared_at = ?, params_json = ?, pdf_name = ?, media_id = ?, media_at = ?, updated_at = ? WHERE id = ?",
      source.prepared_at, source.params_json, source.pdf_name, media ? source.media_id : null, media ? source.media_at : null, at, target.id,
    );
    if (media) store.run("UPDATE wa_jobs SET media_id = NULL, media_at = NULL, updated_at = ? WHERE id = ?", at, source.id);
  }
  // 2.5.4 oh: carinin Ödeme Hatırlatma için O ANKİ durumu — etiketler, iletiye yazılacak gecikmiş (gitmeyecekse null) ve etiketler aşılmış olsa da kalan eleme nedeni.
  function reminderStanding(user, accountId) {
    let account = null;
    try {
      account = accounts().waFacts(accountId, user);
    } catch {
      return { labels: [], overdue: null, skip: "Cari Silinmiş" };
    }
    const labels = labelsOf(account, (doubtfulOpenByAccount(store, { parties: [account.id] }).byAccount.get(account.id)?.openMinor || 0) > 0);
    const { skip } = eligibility(account, "reminder", { labels, manual: labels });
    return { labels, overdue: skip ? null : overdueOf(account), skip };
  }
  // Belirsiz işin "Yine de Gönder" zincirinde bekleyen (Meta'ya henüz gitmemiş) iş.
  const waitingAfter = job =>
    store
      .all(`SELECT j.* FROM wa_jobs j JOIN wa_batches b ON b.id = j.batch_id WHERE j.account_id = ? AND j.inherit_of <> '' AND b.kind = 'reminder' AND b.state IN ('running', 'paused') AND j.state IN (${WAITING_JOB.map(() => "?").join(",")}) ORDER BY j.rowid`, job.account_id, ...WAITING_JOB)
      .find(row => sourceChainOf(row).includes(job.id)) || null;
  // Sonucu Belirsiz iş için "Yine de Gönder": kullanıcı çift gidebileceğini onaylar (confirm: true) → o cariye yeni iş.
  async function sendAnyway(user, jobId, body = {}) {
    const job = jobRow(String(jobId || "").slice(0, 80));
    if (!job) fail(404, "Gönderim bulunamadı.", "whatsapp-job-missing");
    if (job.state !== "uncertain") fail(409, "Yalnız sonucu belirsiz ileti yeniden gönderilir.", "whatsapp-job-state");
    const row = batchRow(job.batch_id);
    const standing = row.kind === "reminder" ? reminderStanding(user, job.account_id) : null;
    if (body.confirm !== true) fail(409, "İletinin Meta'ya ulaşıp ulaşmadığı bilinmiyor; yeniden gönderilirse kişiye iki kez gidebilir. Onaylıyorsanız yeniden isteyin.", "whatsapp-confirm-required", standing || {});
    // S23 = A: önceki Yine de Gönder'in işi beklerken YENİ etiket çıktı (izinde yok), kullanıcı yeniden bastı → yeni iş açılmaz; bekleyen iş o anki etiketlerle elle sayılır. S-W21-3 = A: hazır içerik
    // geçersizdir (şüpheli tutar iletide kalmasın), gönderim anında yeniden hazırlanır.
    const waiting = standing?.labels.length ? waitingAfter(job) : null;
    if (waiting && standing.labels.some(label => !readJobParams(waiting.params_json).manual.includes(label))) {
      preconditions();
      updateJob(waiting.id, { prepared_at: null, params_json: writeJobParams([], standing.labels) });
      audit(user, "whatsapp.job.send-anyway", job.id, { batchId: waiting.batch_id, manual: standing.labels });
      notify(waiting.batch_id);
      kick();
      return { batch: batchView(batchRow(waiting.batch_id)), reused: true };
    }
    // 2.5.0 W-3 (S31 = A): içeriği silinmiş EKSTRE işi aynı iş üzerinden yeniden gönderilmez ("İçeriği Silindi"); Ödeme Hatırlatma gider (S37 = B).
    const erased = row.kind === "statement" && erasedOf(job.params_json) ? new Set([job.account_id]) : null;
    const result = await createBatch(user, { kind: row.kind, ids: [job.account_id], requestId: body.requestId }, { inherit: job, period: { ...periodOfRow(row), erased } });
    audit(user, "whatsapp.job.send-anyway", job.id, { batchId: result.batch.id });
    return result;
  }

  // 2.5.0 W-2 (plan WHATSAPP-PAKETI-2.5.0 §1 W-2; İLKEYLE ilke 1): Bağlantıyı Kaldır — bu şirketin süren ve duraklatılmış toplu işleri "Durduruldu"; gönderilmemiş
  // kişilere ileti gitmedi, sayılmaz (defterde neden "removed": Meta Bekletti iş de sayılmaz — lib/whatsapp/defter.mjs R3, iptal / geri yükleme ile aynı). Gönderiliyor'daki
  // iş Meta'nın yanıtıyla kendi yolunda sonuçlanır; Meta Kabul Etti / Sonucu Belirsiz iş değişmez. Dönüş: durdurulan toplu iş sayısı.
  const REMOVED_REASON = "Bağlantı Kaldırıldı — Durduruldu: WhatsApp bağlantısı kaldırıldı; gönderilmemiş kişilere gönderilmedi. Yeniden bağlandıktan sonra gerekirse yeni gönderim başlatın.";
  function stopForRemoval() {
    const rows = store.all("SELECT * FROM wa_batches WHERE state IN ('running', 'paused') ORDER BY created_at, rowid");
    for (const row of rows) stopBatch(row, REMOVED_REASON, "removed");
    return rows.length;
  }

  // ---------- 2.5.0 W-3: saklama süresi + KVKK silme talebi (docs/erp/W3-SAKLAMA-TASARIM.md) ----------
  // KULLANICI KARARLARI (AYNEN, docs/2.5.0-IS-LISTESI.md D): S-W3 "1 yıl + anonim iz" — içerik, telefon ve PDF 1 takvim yılı sonra (son denemeden, yerel saat) ya da KVKK silme
  // talebinde HEMEN silinir; tarih, dönem, cari kimliği, şablon adı + deneme sonucu ve sayaçlar anonim iz kalır (R3 / Sonucu Belirsiz / "Bu Ay" bu izden — kime / kaç kez DEĞİŞMEZ).
  // S30 / S35 = A + Y17-6 (BAŞ MİMAR KARARI): talep / dolum ANINDA bekleyen iş gönderilmez — "Atlandı — Silme Talebi" / "Atlandı — Saklama Süresi"; Sonucu Belirsiz izi kalır.
  // S42 = A: "Gönderiliyor" işin içeriği ve telefonu HEMEN silinir, sonuç ize yazılır; yanıt yeniden gönderim gerektirirse iş o anda Atlandı (closeErasedWaiting).
  const chunked = (list, size) => Array.from({ length: Math.ceil(list.length / size) }, (_, i) => list.slice(i * size, (i + 1) * size));
  const yieldLoop = () => new Promise(resolve => setImmediate(resolve));
  /**
   * İşlerin içeriğini siler — TEK işlem, secure_delete altında; ardından WAL boşaltılır. kind: "talep" (KVKK) | "sure" (1 yıl). Bekleyen iş Atlandı; Gönderiliyor korunur (S42);
   * öbürleri yalnız içerik. Zaten silinmiş iş atlanır (eşgüçlü). Dönüş: { erased, skipped, jobIds, batches: Set }.
   */
  function eraseJobs(ids, kind, at = iso(), { flush = true } = {}) {
    const out = { erased: 0, skipped: 0, jobIds: [], batches: new Set() };
    const list = [...new Set((ids || []).map(String))];
    if (!list.length) return out;
    const marker = erasedMarker(kind, at);
    const reason = kind === "sure" ? SKIP_RETENTION : SKIP_REQUEST;
    const stops = [];
    withSecureDelete(store.db, () =>
      store.tx(() => {
        for (const part of chunked(list, 500)) {
          const marks = part.map(() => "?").join(",");
          for (const row of store.all(`SELECT id, batch_id, state, wamid, error_text FROM wa_jobs WHERE id IN (${marks}) AND params_json NOT LIKE '{%'`, ...part)) {
            const waiting = WAITING_JOB.includes(row.state);
            store.run(
              `UPDATE wa_jobs SET phone_e164 = '', account_name = '', params_json = ?, pdf_name = '', wamid = ?, error_text = ?${waiting ? ", state = 'skipped', skip_reason = ?, closed_at = ?, next_at = NULL" : ""}, updated_at = ? WHERE id = ?`,
              marker, row.wamid ? wamidDigest(row.wamid) : null, scrubDigits(row.error_text), ...(waiting ? [reason, at] : []), at, row.id,
            );
            out.erased += 1;
            if (waiting) {
              out.skipped += 1;
              stops.push(row.id);
            }
            out.jobIds.push(row.id);
            out.batches.add(row.batch_id);
          }
          store.run(`DELETE FROM wa_job_pdfs WHERE job_id IN (${marks})`, ...part);
        }
      }),
    );
    if (flush && out.erased) flushStore();
    for (const id of out.jobIds) localDefer.delete(id);
    // Kapanan bekleyen iş bir daha denenmez: Meta Bekletti'nin bırakılmış denemesi R3'te sayılmaz (K7 düzeni; kâhin Y17-9). Yazılamazsa sayılır (güvenli yön: ikinci ileti yok).
    for (const id of stops) ledger.stopJob?.({ jobId: id, reason, at });
    return out;
  }
  // Elle (wa.me) yolun kayıtları (BAŞ MİMAR KARARI, tasarım §7 (3)): telefon ve ileti metni; tür, durum, an ve cari kimliği kalır.
  function eraseManual(where, args, { flush = true } = {}) {
    let changed = 0;
    withSecureDelete(store.db, () => {
      changed = Number(store.run(`UPDATE message_sends SET phone = '', body = '' WHERE (phone <> '' OR body <> '') AND ${where}`, ...args).changes) || 0;
    });
    if (changed && flush) flushStore();
    return changed;
  }
  // 2.5.0 WhatsApp tur 2 (W-3 dk ORTA-3; tasarım §7): silmeden sonraki denetim noktası (WAL'daki / ana dosyadaki eski sayfalar) başka bağlantı dosyayı okurken düşer (200 ms
  // bekleme — saklama.mjs checkpoint) → düştüyse bayrak; bakım turu bayrak varken yeniden dener (bayraksız turda denetim noktası YOK — W-3 §2 "yalnız bir şey silindiyse").
  let flushPending = false;
  const flushStore = () => {
    const done = walCheckpoint(store.db);
    flushPending = !done;
    return done;
  };
  // Silinen işler kapatılmış olabilir: süren toplu iş bitmişse Tamamlandı; ekran tazelenir.
  function settleErased(batchIds) {
    for (const id of batchIds) {
      finishIfDone(id);
      notify(id);
    }
  }
  // Makine defteri (telefon, wamid): yazılamazsa günlük; talep makinede kayıtlı olduğundan açılışta / sonraki turda yeniden denenir.
  // 2.5.0 WhatsApp tur 2 (W-3 dk ORTA-1; tasarım §5): düşerse bayrak (ledgerRetry) — bakım turu bir sonraki turda talepleri deftere yeniden uygular (retryLedgerErasures).
  let ledgerRetry = false;
  function anonymizeLedger(jobIds, { flush = true } = {}) {
    try {
      for (const part of chunked([...new Set(jobIds)], 2000)) ledger.anonymizeJobs?.(part, { flush });
      return true;
    } catch (error) {
      ledgerRetry = true;
      log.warn?.(`WhatsApp gönderim defterinde telefon / ileti kimliği silinemedi (${error?.code || error?.message || error}); sonra yeniden denenecek.`);
      return false;
    }
  }
  /**
   * W-3 dk ORTA-1: talebin DEFTER tarafı eşgüçlü yeniden uygulanır — talep anından önce açılmış dosya işleri (silinmiş olanlar dahil) ∪ defterde talep anından önce talebi olan
   * işler; telefonu / wamid'i hâlâ açık kalanlar anonimleştirilir. Bakım turunda YALNIZ bayrak varken: talep / açılış anında defter yazılamadı (anonymizeLedger) ya da program
   * açıldı (reapplyRequests bayrağı kurar — bayrak bellektedir, yeniden açılışta kaybolmasın). Ders 47 (ölçüm docs/kanit/2026-11-06/watur2-olcum): toplu SQL; talepler ve 250'lik
   * parçalar arasında olay döngüsüne sıra verilir (200 talep × 500 iş açılışta eşzamanlı yapılınca olay döngüsü 2,3 sn tutuluyordu). Hepsi geçerse bayrak iner.
   */
  async function retryLedgerErasures() {
    let list;
    try {
      list = ledger.erasureRequests?.(companyId) || [];
    } catch (error) {
      log.warn?.(`WhatsApp silme talepleri okunamadı (${error?.code || error?.message || error}); gönderim defterine yeniden uygulanamadı, sonra yeniden denenecek.`);
      ledgerRetry = true;
      return false;
    }
    ledgerRetry = false;
    let ok = true;
    let scrubbed = 0;
    for (const request of list) {
      // 2.5.0 WhatsApp tur 3 (WhatsApp tur 2 dar kontrol DÜŞÜK-1): tur 2'den ÖNCEKİ kodun içeriği silinmiş işe SONRADAN yazdığı numaralı hata metni (eski W-3 verisi) — aynı bayraklı
      // turda (açılıştan sonraki ilk bakım turu; saatlik tam tarama YOK — WT2-5) o carinin içeriği silinmiş işlerinin metni scrubDigits'ten geçirilir. Dizinli cari okuması; yalnız
      // değişen satıra yazım (eşgüçlü), secure_delete altında; WAL turun sonunda bir kez boşaltılır.
      try {
        const dirty = store
          .all("SELECT id, error_text FROM wa_jobs WHERE account_id = ? AND params_json LIKE '{%' AND error_text <> ''", request.accountId)
          .filter(row => scrubDigits(row.error_text) !== row.error_text);
        if (dirty.length) {
          withSecureDelete(store.db, () => store.tx(() => {
            for (const row of dirty) store.run("UPDATE wa_jobs SET error_text = ? WHERE id = ? AND error_text = ?", scrubDigits(row.error_text), row.id, row.error_text);
          }));
          scrubbed += dirty.length;
        }
      } catch (error) {
        ok = false; // kilit dahil: bayrak kalır, sonraki tur yeniden dener
        log.warn?.(`WhatsApp silme talebinin eski hata metinleri temizlenemedi (${error?.code || error?.message || error}); sonra yeniden denenecek.`);
      }
      let open = [];
      try {
        const fileIds = store.all("SELECT id FROM wa_jobs WHERE account_id = ? AND created_at <= ?", request.accountId, request.at).map(row => row.id);
        const ids = [...new Set([...fileIds, ...(ledger.accountJobsUntil?.(companyId, request.accountId, request.at) || [])])];
        open = ids.length ? ledger.plainJobs?.(ids) || [] : [];
      } catch (error) {
        ok = false; // kilit dahil: tur düşmez, bayrak kalır
        log.warn?.(`WhatsApp silme talebi gönderim defterine yeniden uygulanamadı (${error?.code || error?.message || error}); sonra yeniden denenecek.`);
      }
      for (const part of chunked(open, 250)) {
        if (!anonymizeLedger(part, { flush: false })) ok = false; // WAL turun sonunda bir kez (maintain: ledger.flushPending)
        await yieldLoop();
      }
      await yieldLoop();
    }
    if (scrubbed) flushStore(); // silinen metnin eski sayfaları WAL'da kalmasın (düşerse bayrak — maintain yeniden dener)
    if (!ok) ledgerRetry = true;
    return ok;
  }
  // S42 / S35: içeriği silinmiş iş bir yanıtla yeniden BEKLEYEN duruma geçtiyse (geçici hata, Bağlantı Bekleniyor, 190, 131049, açılışta "istek gitmedi") o anda Atlandı.
  function closeErasedWaiting(jobId) {
    const row = jobRow(jobId);
    const erased = row ? erasedOf(row.params_json) : null;
    if (!erased || !WAITING_JOB.includes(row.state)) return false;
    const reason = erased.kind === "sure" ? SKIP_RETENTION : SKIP_REQUEST;
    updateJob(row.id, { state: "skipped", skip_reason: reason, closed_at: iso(), next_at: null });
    ledger.stopJob?.({ jobId: row.id, reason, at: iso() });
    localDefer.delete(row.id);
    finishIfDone(row.batch_id);
    notify(row.batch_id);
    return true;
  }
  /**
   * KVKK silme talebi (yönetici): talep ÖNCE makineye yazılır (yazılamazsa 503, hiçbir şey silinmez), sonra şirket dosyası, makine defteri ve elle yol kayıtları.
   * Dönüş: { at, jobs, skipped, manual }.
   */
  function eraseAccount(user, accountId, body = {}) {
    const id = String(accountId || "").slice(0, 120);
    if (!id) fail(400, "Silme talebi için cariyi seçin.", "whatsapp-invalid", { field: "accountId" });
    const known = Boolean(accounts()?.exists?.(id)) || Boolean(store.get("SELECT 1 AS x FROM wa_jobs WHERE account_id = ? LIMIT 1", id)) || Boolean(store.get("SELECT 1 AS x FROM message_sends WHERE account_id = ? LIMIT 1", id));
    if (!known) fail(404, "Cari bulunamadı.", "whatsapp-account-missing");
    if (body.confirm !== true) fail(409, "Bu carinin WhatsApp gönderim kayıtlarındaki ileti içeriği ve telefon numarası silinecek; işlem geri alınamaz. Onaylıyorsanız yeniden isteyin.", "whatsapp-confirm-required");
    let at = iso();
    try {
      at = ledger.addErasureRequest(companyId, id, at);
    } catch (error) {
      fail(503, `Silme talebi kaydedilemedi (${error?.code || error?.message || error}); hiçbir kayıt silinmedi. Diskte boş yer olduğunu denetleyip yeniden deneyin.`, "whatsapp-ledger");
    }
    const ids = store.all("SELECT id FROM wa_jobs WHERE account_id = ?", id).map(row => row.id);
    const result = eraseJobs(ids, "talep", iso());
    const manual = eraseManual("account_id = ?", [id]);
    anonymizeLedger([...ids, ...(ledger.jobsOfAccount?.(companyId, id) || [])]);
    settleErased(result.batches);
    audit(user, "whatsapp.kvkk.erased", id, { jobs: result.erased, skipped: result.skipped, manual });
    return { at, jobs: result.erased, skipped: result.skipped, manual };
  }
  /**
   * 2.5.0 WhatsApp tur 2 — W-3 dk ORTA-4 (BAŞ MİMAR KARARI A, 06.11.2026 12:33): Yönetim → WhatsApp → "Gönderim Kayıtları ve KVKK" araması için Silinenler'deki (deleted_at dolu)
   * ve WhatsApp kaydı (otomatik gönderim işi ya da elle wa.me kaydı) OLAN cariler — KVKK talebi cari silindikten sonra da gelebilir. Eşleşme cari aramasının kuralıyla
   * (routes/accounts.mjs rowMatches: ad / not / adres … küçük harf tr-TR içinde; telefon ve VKN/TCKN rakamla; Cari No tam). Tek SQL (EXISTS dizinli), eşleşme yalnız silinmiş + kaydı
   * olan carilerde (ders 47). Yanıt: [{ id, name, refNo, deleted: true }] — telefon YANITA GİRMEZ; en çok `limit`.
   */
  function deletedErasable(q, { limit = 10 } = {}) {
    const needle = String(q || "").toLocaleLowerCase("tr-TR").trim();
    if (!needle) return [];
    const numbers = needle.replace(/\D/g, "");
    const rows = store.all(`SELECT a.id, a.ref_no AS refNo, a.name, a.phone, a.tax_no AS taxNo, a.note, a.address, a.city, a.district, a.tax_office AS taxOffice, a.email
      FROM accounts a WHERE a.deleted_at IS NOT NULL
        AND (EXISTS (SELECT 1 FROM wa_jobs j WHERE j.account_id = a.id) OR EXISTS (SELECT 1 FROM message_sends m WHERE m.account_id = a.id))
      ORDER BY a.name COLLATE NOCASE`);
    const digits = value => String(value || "").replace(/\D/g, "");
    const matches = row => {
      const hay = `${row.name} ${row.note || ""} ${row.address || ""} ${row.city || ""} ${row.district || ""} ${row.taxOffice || ""} ${row.email || ""}`.toLocaleLowerCase("tr-TR");
      const phoneHit = numbers.length >= 3 && (digits(row.phone).includes(numbers) || (numbers.length >= 5 && String(row.taxNo || "").includes(numbers)));
      return hay.includes(needle) || phoneHit || String(row.refNo || "").toLocaleLowerCase("tr-TR") === needle;
    };
    return rows.filter(matches).slice(0, limit).map(row => ({ id: row.id, name: row.name, refNo: row.refNo || "", deleted: true }));
  }
  /**
   * S32 / S38: makinedeki talepler şirket dosyasına (geri yüklenmiş / taşınmış olabilir) yeniden uygulanır — talep anından ÖNCE açılmış işlerin içeriği silinir (talepten sonra
   * açılan kalır). Açılışta (recover) toparlamadan SONRA. Talepler okunamazsa günlük (ders 4: "talep yok" sayılmaz; sonraki açılışta yeniden).
   */
  function reapplyRequests() {
    const out = { requests: 0, jobs: 0, manual: 0 };
    let list;
    try {
      list = ledger.erasureRequests?.(companyId) || [];
    } catch (error) {
      log.warn?.(`WhatsApp silme talepleri okunamadı (${error?.code || error?.message || error}); geri yüklenen veriye bu açılışta uygulanamadı.`);
      return out;
    }
    const batches = new Set();
    for (const request of list) {
      out.requests += 1;
      const ids = store.all("SELECT id FROM wa_jobs WHERE account_id = ? AND created_at <= ? AND params_json NOT LIKE '{%'", request.accountId, request.at).map(row => row.id);
      if (ids.length) {
        const result = eraseJobs(ids, "talep", iso());
        out.jobs += result.erased;
        for (const id of result.batches) batches.add(id);
        anonymizeLedger(result.jobIds);
      }
      out.manual += eraseManual("account_id = ? AND created_at <= ?", [request.accountId, request.at]);
    }
    // 2.5.0 WhatsApp tur 2 (W-3 dk ORTA-1): dosyada daha önce silinmiş işlerin DEFTER tarafı da (talep anında defter yazılamamış olabilir) eşgüçlü yeniden uygulanır — açılıştan
    // sonraki İLK bakım turunda (retryLedgerErasures; olay döngüsüne sıra vererek — burada eşzamanlı yapılınca 200 talep × 500 işte açılışı 2,3 sn tutuyordu). Bayrak bellektedir:
    // her açılışta yeniden kurulur, program bu arada kapanırsa sonraki açılış yine dener.
    if (list.length) ledgerRetry = true;
    settleErased(batches);
    return out;
  }
  // 1 yıl dolumu: bekleyen işler (S35 / Y17-6 "dolum anında") — durum dizini üzerinden ucuz; önizleme / başlatma / yeniden deneme / Yine de Gönder ve işçi adımından önce.
  function expireWaiting() {
    const rows = store.all(`SELECT id, ${retentionStartSql("j")} AS start FROM wa_jobs j WHERE state IN (${WAITING_JOB.map(() => "?").join(",")}) AND ${retentionStartSql("j")} <= ?`, ...WAITING_JOB, candidateBound(nowMs()));
    const due = rows.filter(row => retentionDue(row.start, nowMs())).map(row => row.id);
    if (!due.length) return 0;
    const result = eraseJobs(due, "sure", iso());
    anonymizeLedger(result.jobIds);
    settleErased(result.batches);
    return result.erased;
  }
  /**
   * 1 yıl süpürmesi (açılışta + bakım turunda program saatiyle saatte bir): şirket dosyası (işler, elle yol kayıtları) ve makine defteri. Toplu SQL ön süzgeci + aday satırda
   * kesin takvim denetimi (ders 47: öğe başına ağır okuma yok); büyük ilk süpürme 2.000'lik işlemlerle, aralarda olay döngüsüne sıra verilir (her parça kendi içinde atomik).
   */
  let lastSweep = null;
  async function sweepRetention({ force = false } = {}) {
    const nowT = nowMs();
    if (!force && lastSweep !== null && nowT >= lastSweep && nowT - lastSweep < HOUR) return null;
    lastSweep = nowT;
    const out = { jobs: expireWaiting(), manual: 0, ledger: 0, digested: 0 };
    const bound = candidateBound(nowT);
    // Ölçüm (100.000 iş, docs/kanit/2026-11-06/w3-olcum-*): tek sorgu + 2.000'lik parça + parça başına WAL boşaltma olay döngüsünü ~1,3 sn tutuyordu; sayfalı sorgu da iş
    // yokken tabloyu TEK sorguda tarıyordu (~0,5 sn) → satır numarası (rowid) PENCERESİ: her sorgu en çok WINDOW satıra bakar, aralarda olay döngüsüne sıra; WAL turun sonunda
    // bir kez boşaltılır.
    const WINDOW = 4000;
    const batches = new Set();
    const lastJob = Number(store.get("SELECT COALESCE(MAX(rowid), 0) AS m FROM wa_jobs").m) || 0;
    for (let after = 0; after < lastJob; after += WINDOW) {
      // 2.5.0 WhatsApp tur 2 (W-3 dk ORTA-1; tasarım §5): AYNI pencere sorgusu içeriği silinmiş ama wamid'i ÖZET OLMAYAN satırları da getirir (tur 2'den önceki kodun S42
      // yolunda yazdığı açık wamid) — özetlenir (geç bildirim özetle eşleşir; kime / kaç kez aynı). Tek tarama, ek pencere yok (ders 47).
      const rows = store.all(
        `SELECT id, ${retentionStartSql("j")} AS start, params_json LIKE '{%' AS erased, wamid FROM wa_jobs j WHERE rowid > ? AND rowid <= ?
           AND ((params_json NOT LIKE '{%' AND ${retentionStartSql("j")} <= ?) OR (params_json LIKE '{%' AND wamid IS NOT NULL AND substr(wamid, 1, 2) <> 'h:'))`,
        after,
        after + WINDOW,
        bound,
      );
      const plain = rows.filter(row => row.erased);
      if (plain.length) {
        withSecureDelete(store.db, () => store.tx(() => {
          for (const row of plain) store.run("UPDATE wa_jobs SET wamid = ? WHERE id = ? AND wamid = ?", wamidDigest(row.wamid), row.id, row.wamid);
        }));
        out.digested += plain.length;
      }
      const due = rows.filter(row => !row.erased && retentionDue(row.start, nowT)).map(row => row.id);
      for (const part of chunked(due, 500)) {
        const result = eraseJobs(part, "sure", iso(), { flush: false });
        out.jobs += result.erased;
        anonymizeLedger(result.jobIds, { flush: false });
        for (const id of result.batches) batches.add(id);
        await yieldLoop();
      }
      await yieldLoop();
    }
    settleErased(batches);
    const lastManual = Number(store.get("SELECT COALESCE(MAX(rowid), 0) AS m FROM message_sends").m) || 0;
    for (let after = 0; after < lastManual; after += WINDOW) {
      const due = store.all("SELECT id, created_at FROM message_sends WHERE rowid > ? AND rowid <= ? AND (phone <> '' OR body <> '') AND created_at <= ?", after, after + WINDOW, bound)
        .filter(row => retentionDue(row.created_at, nowT))
        .map(row => row.id);
      if (due.length) out.manual += eraseManual(`id IN (${due.map(() => "?").join(",")})`, due, { flush: false });
      await yieldLoop();
    }
    if (out.jobs || out.manual || out.digested) flushStore();
    try {
      const lastClaim = Number(ledger.lastClaimRow?.() || 0);
      for (let after = 0; after < lastClaim; after += WINDOW) {
        const due = (ledger.expiredJobs?.(bound, { after, size: WINDOW }) || []).filter(row => retentionDue(row.last, nowT)).map(row => row.jobId);
        if (due.length && anonymizeLedger(due, { flush: false })) out.ledger += due.length;
        await yieldLoop();
      }
      if (out.jobs || out.ledger) ledger.flush?.();
    } catch (error) {
      log.warn?.(`WhatsApp gönderim defterinin saklama süresi okunamadı (${error?.code || error?.message || error}).`);
    }
    try {
      ledger.dropSetAside?.(nowT);
    } catch (error) {
      log.warn?.(`WhatsApp: kenara alınmış eski gönderim kaydı silinemedi (${error?.code || error?.message || error}); bir saat sonra yeniden denenecek.`);
    }
    return out;
  }

  // ---------- İşçi ----------
  // devirwa (2.5.4, S-C5C-9 = A): defterde açılmış ama durmuş işin adı. Neden "devir:<runId>" ve BU dosya o devri taşıyorsa (devir.years) "Devir"; taşımıyorsa (Devri Geri
  // Al'dan dönen dosya) ve öbür bütün nedenlerde "Geri Yükleme".
  function ledgerStopText(state) {
    const runId = state.reason.startsWith("devir:") ? state.reason.slice("devir:".length) : "";
    if (runId && devirYearsOfSetting(store.setting(DEVIR_YEARS_KEY, "")).some(item => item.runId === runId)) {
      return { code: "devir", text: "Durduruldu (Devir): yıl sonu devri uygulandı; gönderilmemiş kişilere gönderilmedi. Gerekirse yeni gönderim başlatın." };
    }
    return { code: "restored", text: "Durduruldu (Geri Yükleme): yedekten geri yükleme / Şirket Verisini Sıfırla sonrası eski gönderim yeniden başlatılmaz." };
  }
  function stopBatch(row, reason, code) {
    store.tx(() => {
      store.run("UPDATE wa_jobs SET state = 'stopped', skip_reason = ?, closed_at = ?, updated_at = ? WHERE batch_id = ? AND state IN ('pending', 'limited', 'preparing', 'paused', 'held')", reason, iso(), iso(), row.id);
      updateBatch(row.id, { state: "stopped", pause_code: code, pause_reason: reason, finished_at: iso() });
    });
    ledger.stopBatch(row.id, companyId, code, iso());
    log.warn?.(`WhatsApp toplu gönderim durduruldu (${row.id}): ${reason}`);
    notify(row.id);
  }
  function pauseBatch(row, code, reason) {
    // T2 dar kontrol D1: kullanıcının iptal ettiği ya da geri yüklemenin durdurduğu toplu iş (ör. istek sürerken İptal Et, sonra Meta 131031 / 190) yeniden
    // "Duraklatıldı" yapılmaz. "Tamamlandı" duraklatılabilir: tek işlik toplu işte hatayı alan iş Başarısız olunca toplu iş önce kapanır, neden yine görünmeli (§7a 13).
    if (["canceled", "stopped"].includes(batchRow(row.id)?.state)) return;
    store.tx(() => {
      holdJobs(row.id);
      updateBatch(row.id, { state: "paused", pause_code: code, pause_reason: reason });
    });
    audit(null, "whatsapp.batch.paused", row.id, { code, reason });
    log.warn?.(`WhatsApp toplu gönderim duraklatıldı (${row.id}): ${reason}`);
    notify(row.id);
  }
  // "5 kez art arda" (§7a 15): geçici hata, belirsiz sonuç ve medya yükleme hataları sayar; başarılı gönderim sıfırlar. Dönüş: duraklatıldı mı.
  function trouble(row, reason, { local = false } = {}) {
    const troubles = (row.troubles || 0) + 1;
    updateBatch(row.id, { troubles });
    if (troubles < MAX_TROUBLES) return false;
    if (local) pauseBatch({ ...row, troubles }, "local", `Gönderim art arda ${MAX_TROUBLES} kez bu bilgisayarda yürütülemedi (son: ${reason}). Diskte boş yer olduğunu denetleyip Devam Et'e basın.`);
    else pauseBatch({ ...row, troubles }, "meta-unreachable", `Meta'ya art arda ${MAX_TROUBLES} kez ulaşılamadı ya da Meta geçici hata verdi (son: ${reason}). İnternet bağlantısını denetleyip Devam Et'e basın.`);
    return true;
  }
  // T6-B1/B2: iş yürütülürken Meta DIŞI hata — ileti isteği GİTMEMİŞTİR (defter talebi "Gönderiliyor"dan sonra; o aşamadaki hatalar kendi yolunda). İş bellekte bekletilir
  // (30 sn → 2 dk → 15 dk, en çok) — yazım düşse de meşgul döngü / her turda yeni PDF yüklemesi olmaz; dosyaya da "Bekliyor" + bekleme yazılmaya çalışılır (yazılamazsa
  // "Hazırlanıyor"da kalan iş bakım turunda / açılışta Bekliyor'a döner); toplu işin "art arda" sayacı artar (5'te "Duraklatıldı").
  const DEFERRABLE = ["pending", "limited", "held", "preparing"];
  // İş N (T6 yeniden koşusu Ü2, ORTA gerileme): dosya KİLİTLİYKEN (SQLITE_BUSY / LOCKED) her yazım denemesi busy_timeout (10 sn) boyunca olay döngüsünü tutar; ilk yazım
  // kilitle düştüyse aynı turda başka yazım denenmez — bekleme bellekte (localDefer), toplu işin "art arda" sayacı bellekte artar (lockTroubles) ve kilit kalkınca ilk
  // yazılabilen sayaçla birlikte yazılır; işin başarılı yürütülmesi (troubles: 0) bellekteki sayacı da sıfırlar. Disk dolu ve öbür hatalar bugünkü gibi (T6-B1/B2).
  const lockTroubles = new Map(); // toplu iş → kilit yüzünden yazılamamış "art arda" sayısı
  const mediaDeletedPending = new Map(); // iş → Meta'da silinme anı (kayıt kilit yüzünden yazılamadı; İş O1)
  function deferLocal(batchId, jobId, error) {
    const tries = (localDefer.get(jobId)?.tries || 0) + 1;
    const waitMs = JOB_BACKOFF_MS[Math.min(tries, JOB_BACKOFF_MS.length) - 1];
    localDefer.set(jobId, { tries, until: nowMs() + waitMs });
    const reason = `şirket dosyasına yazılamadı ya da beklenmeyen hata: ${error?.code || error?.message || error}`;
    if (isLockError(error)) {
      writeLock?.mark(companyId); // İş P1: sonraki arka plan turları bu şirkete yazmayı denemez (işaret süresince)
      syncLockNote(); // İş P2: ekrandaki neden
      if (batchId) lockTroubles.set(batchId, (lockTroubles.get(batchId) || 0) + 1);
      log.warn?.(`WhatsApp işi yürütülemedi (${jobId}; şirket dosyası kilitli); ${Math.round(waitMs / 1000)} sn sonra yeniden denenecek.`);
      if (batchId) notify(batchId);
      return { did: true, deferred: true };
    }
    try {
      store.run(
        `UPDATE wa_jobs SET state = CASE WHEN state = 'preparing' THEN 'pending' ELSE state END, next_at = ?, sending_at = NULL, updated_at = ? WHERE id = ? AND state IN (${DEFERRABLE.map(() => "?").join(",")})`,
        iso(nowMs() + waitMs),
        iso(),
        jobId,
        ...DEFERRABLE,
      );
    } catch {
      // yazılamadı (disk dolu / kilit): bellekteki bekleme geçerli
    }
    try {
      const row = batchRow(batchId);
      if (row?.state === "running") {
        const pending = lockTroubles.get(batchId) || 0;
        trouble({ ...row, troubles: (row.troubles || 0) + pending }, reason, { local: true });
        lockTroubles.delete(batchId); // yazıldı (yazım düşerse yukarıdaki satır hata atar, sayaç bellekte kalır)
      }
    } catch {
      // sayaç yazılamadı
    }
    log.warn?.(`WhatsApp işi yürütülemedi (${jobId}; ${error?.message || error}); ${Math.round(waitMs / 1000)} sn sonra yeniden denenecek.`);
    if (batchId) notify(batchId);
    return { did: true, deferred: true };
  }
  // Sınır: bu WABA'nın bu şirketteki süren işlerinde, pencerede olmayan numaraya giden bekleyen işler pencere açılana dek bekler.
  // T2 dar kontrol D2: "Meta Bekletti" (held) iş de bekleme bitene dek ileri alınır (durumu korunur) — yoksa işçi aynı işi her turda yeniden seçerdi (boş döngü);
  // zaten aynı beklemedeki satır yeniden yazılmaz.
  function markLimited(wabaId, until, phones = null) {
    const rows = store.all("SELECT j.id, j.phone_e164 AS phone, j.state, j.next_at FROM wa_jobs j JOIN wa_batches b ON b.id = j.batch_id WHERE b.waba_id = ? AND b.state = 'running' AND j.state IN ('pending', 'limited', 'held')", wabaId);
    store.tx(() => {
      for (const row of rows) {
        if (phones?.has(row.phone)) continue;
        if (row.state === "held") {
          if (!row.next_at || row.next_at < until) updateJob(row.id, { next_at: until });
        } else if (!(row.state === "limited" && row.next_at === until)) updateJob(row.id, { state: "limited", next_at: until });
      }
    });
  }

  /** Sıradaki iş (şimdi yürütülebilir) ya da beklenecek süre. Sıra: toplu iş açılış sırası, içinde seçim sırası (§7a 5). */
  function next() {
    const t = iso();
    // T6-B1/B2: bellekteki beklemesi dolmamış iş seçilmez (dosyaya yazılamamış olsa da).
    const nowT = nowMs();
    const deferred = [...localDefer].filter(([, item]) => item.until > nowT).map(([id]) => id);
    const notDeferred = deferred.length ? ` AND j.id NOT IN (${deferred.map(() => "?").join(",")})` : "";
    const row = store.get(
      `SELECT j.id FROM wa_jobs j JOIN wa_batches b ON b.id = j.batch_id WHERE b.state = 'running' AND (b.retry_at IS NULL OR b.retry_at <= ?)
       AND j.state IN ('pending', 'limited', 'held') AND (j.next_at IS NULL OR j.next_at <= ?)${notDeferred} ORDER BY b.created_at, b.rowid, j.rowid LIMIT 1`,
      t,
      t,
      ...deferred,
    );
    if (row) return { jobId: row.id };
    // En yakın uyanış: işin kendi beklemesi ya da toplu işin bağlantı beklemesi (hangisi geç ise); bellekteki beklemeler de.
    const soon = store.get(
      `SELECT MIN(MAX(COALESCE(j.next_at, ''), COALESCE(b.retry_at, ''))) AS at FROM wa_jobs j JOIN wa_batches b ON b.id = j.batch_id
      WHERE b.state = 'running' AND j.state IN ('pending', 'limited', 'held') AND (j.next_at IS NOT NULL OR b.retry_at IS NOT NULL)${notDeferred}`,
      ...deferred,
    )?.at;
    const waits = deferred.map(id => localDefer.get(id).until - nowT);
    if (soon) waits.push(Math.max(0, Date.parse(soon) - nowT));
    return { jobId: null, waitMs: waits.length ? Math.min(...waits) : null };
  }

  // T2-2 (bağımsız gözden geçirme r1): bekleme noktasından (Meta okuması, PDF yükleme) sonra iş ve toplu iş YENİDEN okunur. Dönüş { job, batch } (toplu iş sürüyor,
  // iş beklenen durumda ve beklemesi dolmuş) ya da null — o zaman işe dokunulmaz: İptal Et / geri yükleme işi zaten kapatmıştır; Duraklat yalnız Bekliyor /
  // Sınır'dakileri tutar, "Hazırlanıyor"da kalan iş burada "Duraklatıldı"ya geçer (Devam Et onu yeniden Bekliyor yapar).
  function stillRunning(jobId, states) {
    const current = jobRow(jobId);
    const row = current ? batchRow(current.batch_id) : null;
    if (current && row?.state === "running" && states.includes(current.state) && !(current.next_at && current.next_at > iso())) return { job: current, batch: row };
    if (current && row?.state === "paused" && current.state === "preparing") updateJob(current.id, { state: "paused", next_at: null });
    if (row) notify(row.id);
    return null;
  }

  // T1 B3–B5 (kâhin karşılaştırması GUV-03/08, SINIR-02, SABLON-PAZARLAMA-ARADA, OLCEK-04): yürütülebilir iş yokken de SÜREN toplu işler denetlenir — sınırda /
  // 131049 beklemesinde / yeniden denemeyi bekleyen işi olanlar: lisans salt okunura düştüyse "Lisans Nedeniyle Durdu" (plan §4, §7a 25: kendiliğinden SÜRMEZ),
  // onay / firma adı / bağlantı (T2-8 ile aynı engeller), şablon kategorisi + içeriği R2 aralığıyla (her 100 iletide / en geç 10 dakikada; §7a 27), Meta sınır
  // basamağı 6 saatte bir (§6 W2) — basamak yükseldiyse sınırda bekleyenler erkenden bırakılır (yeni sınırı yine işçinin pencere denetimi uygular). "Bağlantı
  // Bekleniyor"daki toplu işte Meta okunmaz (R1). Okuma düşerse en erken 1 dk sonra yeniden (Meta reddettikçe seyrekleşir: readRefusals). Dönüş: { acted, waitMs } (en yakın denetim anı).
  const WATCH_RETRY_MS = 60_000;
  const watchTried = new Map(); // `${waba}|${şablon}` / `tier|${waba}` → son deneme (ms)
  const retryMsOf = key => Math.min(WATCH_RETRY_MS * 2 ** Math.max(0, (readRefusals.get(key) || 1) - 1), TEMPLATE_CHECK_MS);
  const triedRecently = key => {
    const since = nowMs() - (watchTried.get(key) ?? -Infinity);
    return since >= 0 && since < retryMsOf(key);
  };
  const refusedRecently = key => readRefusals.has(key) && triedRecently(key);
  // 2.4.9 W-2 (ANA OTURUM ONAYI 03.11.2026; docs/2.4.9-tasarim/W-whatsapp-sablon.md §5): "Şablonları Denetle ve Oluştur" bitince (templates.mjs ensure → routes/whatsapp.mjs
  // → scheduler.forgetTemplates: aynı WABA'yı kullanan BÜTÜN şirketlerin kuyrukları) bu WABA'nın şablon kararları unutulur — süren toplu işin sonraki adımı şablonu
  // Meta'dan TAZE okur (kart "gönderilmez" derken önbellekle 10 dk / 100 ileti sürmez). Sınır basamağı (tier|…) önbelleğine dokunulmaz. Dönüş: silinen karar sayısı.
  function forgetTemplates(wabaId) {
    const prefix = `${String(wabaId || "")}|`;
    if (prefix === "|") return 0;
    templateEpoch.set(String(wabaId), (templateEpoch.get(String(wabaId)) || 0) + 1);
    let forgotten = 0;
    for (const key of [...templateCache.keys()]) {
      if (!key.startsWith(prefix)) continue;
      templateCache.delete(key);
      forgotten += 1;
    }
    for (const key of [...watchTried.keys()]) if (key.startsWith(prefix)) watchTried.delete(key);
    for (const key of [...readRefusals.keys()]) if (key.startsWith(prefix)) readRefusals.delete(key);
    return forgotten;
  }
  async function watch() {
    let acted = false;
    let soon = null;
    const consider = at => {
      if (Number.isFinite(at)) soon = soon === null ? at : Math.min(soon, at);
    };
    const due = (key, at, span) => (!Number.isFinite(at) || nowMs() < at || nowMs() - at >= span) && !triedRecently(key);
    for (const batch of store.all("SELECT * FROM wa_batches WHERE state = 'running' ORDER BY created_at, rowid")) {
      const waiting = store.get("SELECT COUNT(*) AS n, COALESCE(SUM(CASE WHEN state = 'limited' THEN 1 ELSE 0 END), 0) AS limited FROM wa_jobs WHERE batch_id = ? AND state IN ('pending', 'limited', 'held')", batch.id);
      if (!waiting.n || !ledger.batchState(batch.id).live) continue;
      if (!writable()) {
        pauseBatch(batch, "license", LICENSE_PAUSE);
        acted = true;
        continue;
      }
      const block = startBlock();
      if (block) {
        pauseBatch(batch, block.pauseCode, block.pauseReason);
        acted = true;
        continue;
      }
      const record = connection.read();
      if (!record || record.wabaId !== batch.waba_id || record.phoneNumberId !== batch.phone_number_id) {
        pauseBatch(batch, "connection", "WhatsApp bağlantısı kaldırıldı ya da değişti; gönderim duraklatıldı.");
        acted = true;
        continue;
      }
      if (batch.pause_code === "offline") continue;
      const key = `${batch.waba_id}|${batch.template}`;
      const cached = templateCache.get(key);
      if (due(key, cached?.at, TEMPLATE_CHECK_MS) || (cached && cached.sent >= TEMPLATE_CHECK_EVERY && !refusedRecently(key))) {
        watchTried.set(key, nowMs());
        let result = null;
        try {
          result = await checkTemplate(record, batch.template, { force: true });
        } catch (error) {
          noteRefusal(key, error);
          if (!(error instanceof MetaGraphError) && !(error instanceof HttpError)) throw error;
        }
        if (result && !result.ok) {
          pauseBatch(batch, result.code, result.reason);
          acted = true;
          continue;
        }
      }
      consider(Math.max((templateCache.get(key)?.at ?? -Infinity) + TEMPLATE_CHECK_MS, (watchTried.get(key) ?? -Infinity) + retryMsOf(key)));
      if (waiting.limited) {
        const tierKey = tierKeyOf(batch.waba_id);
        const tier = tierCache.get(batch.waba_id);
        if (due(tierKey, tier?.at, TIER_CHECK_MS)) {
          watchTried.set(tierKey, nowMs());
          const before = tier?.limit;
          try {
            await dailyLimit(connection.client().graph, record, { force: true });
          } catch (error) {
            noteRefusal(tierKey, error);
            if (!(error instanceof MetaGraphError) && !(error instanceof HttpError)) throw error;
          }
          const after = tierCache.get(batch.waba_id)?.limit;
          const raised = before !== undefined && after !== undefined && (after === Infinity ? before !== Infinity : Number.isFinite(before) && Number.isFinite(after) && after > before);
          if (raised) {
            store.run("UPDATE wa_jobs SET state = 'pending', next_at = NULL, updated_at = ? WHERE state = 'limited' AND batch_id IN (SELECT id FROM wa_batches WHERE waba_id = ? AND state = 'running')", iso(), batch.waba_id);
            log.info?.(`WhatsApp sınır basamağı yükseldi (${batch.waba_id}): sınırda bekleyen iletiler sürüyor.`);
            notify(batch.id);
            acted = true;
          }
        }
        consider(Math.max((tierCache.get(batch.waba_id)?.at ?? -Infinity) + TIER_CHECK_MS, (watchTried.get(tierKey) ?? -Infinity) + retryMsOf(tierKey)));
      }
    }
    return { acted, waitMs: soon === null ? null : Math.max(0, soon - nowMs()) };
  }

  async function step() {
    const pick = next();
    if (!pick.jobId) {
      const watched = await watch();
      if (watched.acted) return { did: true };
      const waits = [pick.waitMs, watched.waitMs].filter(Number.isFinite);
      return { did: false, waitMs: waits.length ? Math.min(...waits) : null };
    }
    inFlight = pick.jobId;
    try {
      return await runJob(pick.jobId);
    } catch (error) {
      // T6-B1/B2: Meta DIŞI hata (yazım, disk, kilit, beklenmeyen) — iş henüz ileti isteği aşamasına gelmediyse güvenli duruma döner ve BEKLEMELİ yeniden denenir.
      // "Gönderiliyor" / "Sonucu Belirsiz" (istek aşaması) kendi yolunda çözülür (defter; bakım turu 5 dk kuralı) — hata yukarı gider.
      let row = null;
      try {
        row = jobRow(pick.jobId);
      } catch {
        throw error;
      }
      if (!row || !DEFERRABLE.includes(row.state)) throw error;
      return deferLocal(row.batch_id, row.id, error);
    } finally {
      inFlight = null;
    }
  }

  async function runJob(jobId) {
    let job = jobRow(jobId);
    // 2.5.0 W-3 (S35 + Y17-6): içeriği silinmiş ya da 1 yılını doldurmuş bekleyen iş gönderilmez — o anda Atlandı (Silme Talebi / Saklama Süresi).
    if (closeErasedWaiting(job.id)) return { did: true };
    if (WAITING_JOB.includes(job.state) && retentionDue(job.sending_at || job.created_at, nowMs())) {
      const result = eraseJobs([job.id], "sure", iso());
      anonymizeLedger(result.jobIds);
      settleErased(result.batches);
      return { did: true };
    }
    const batch = batchRow(job.batch_id);
    // (5) geri yüklenen / taşınan veri: defterde canlı olmayan toplu iş yürütülmez.
    const live = ledger.batchState(batch.id);
    if (!live.live || batch.ledger_id !== ledger.id || batch.company_id !== companyId) {
      const moved = !live.opened || batch.ledger_id !== ledger.id || batch.company_id !== companyId;
      const stop = moved ? { code: "moved", text: "Taşınan Veri — Durduruldu: bu toplu gönderim bu bilgisayarın gönderim defterinde yok; gönderilmemiş kişilere gönderilmedi." } : ledgerStopText(live);
      stopBatch(batch, stop.text, stop.code);
      return { did: true };
    }
    if (!writable()) {
      // §7a 25: lisans yeniden yazılabilir olunca kendiliğinden SÜRMEZ (Devam Et).
      pauseBatch(batch, "license", LICENSE_PAUSE);
      return { did: true };
    }
    const record = connection.read();
    if (!record || record.wabaId !== batch.waba_id || record.phoneNumberId !== batch.phone_number_id) {
      pauseBatch(batch, "connection", "WhatsApp bağlantısı kaldırıldı ya da değişti; gönderim duraklatıldı.");
      return { did: true };
    }
    // T2-8: Gönderim Onayı kaldırıldı / firma adı silindi → süren toplu iş duraklar (kendiliğinden SÜRMEZ; Devam Et).
    const block = startBlock();
    if (block) {
      pauseBatch(batch, block.pauseCode, block.pauseReason);
      return { did: true };
    }
    let graph;
    try {
      ({ graph } = connection.client());
    } catch (error) {
      pauseBatch(batch, "token", error.message);
      return { did: true };
    }
    // Şablon (R2: her 100 iletide / en geç 10 dk; §7a 27) ve sınır basamağı (6 saatte bir).
    let limitInfo;
    let language = batch.lang;
    let template = null;
    let checkError = null;
    try {
      template = await checkTemplate(record, batch.template);
      if (template.ok) limitInfo = await dailyLimit(graph, record);
    } catch (error) {
      if (!(error instanceof MetaGraphError)) throw error;
      checkError = error;
    }
    // T2-2: Meta okuması beklenirken kullanıcı İptal Et / Duraklat'a basmış olabilir — iş ve toplu iş YENİDEN okunur; artık yürütülemiyorsa dokunulmaz.
    const afterCheck = stillRunning(job.id, ["pending", "limited", "held"]);
    if (!afterCheck) return { did: true };
    job = afterCheck.job;
    if (checkError) {
      handleFailure(afterCheck.batch, job, checkError, { stage: "check" });
      return { did: true };
    }
    if (!template.ok) {
      pauseBatch(afterCheck.batch, template.code, template.reason);
      return { did: true };
    }
    language = template.template.language || batch.lang;
    // ---------- Hazırlanıyor: cari GÖNDERİM ANINDA okunur (§7a 1, 2) ----------
    const user = userFor(batch.created_by);
    let account = null;
    try {
      account = accounts().detail(job.account_id, user);
    } catch {
      account = null;
    }
    const manual = readJobParams(job.params_json).manual;
    const labels = account && batch.kind === "reminder" ? labelsOf(account, (account.doubtful?.openMinor || 0) > 0) : [];
    const check = account ? eligibility(account, batch.kind, { labels, manual }) : { skip: "Cari Silinmiş", phone: { e164: job.phone_e164 } };
    if (check.skip) {
      updateJob(job.id, { state: "skipped", skip_reason: check.skip, closed_at: iso(), next_at: null });
      finishIfDone(batch.id);
      return { did: true };
    }
    const phone = check.phone.e164;
    if (phone !== job.phone_e164 || account.name !== job.account_name) updateJob(job.id, { phone_e164: phone, account_name: account.name });
    job = jobRow(job.id);
    // GÜNLÜK SINIR (kayan 24 saat, farklı kişi; penceresinde zaten sayılmış alıcı GEÇER — §7a 4) ve Meta sınır beklemesi (aynı WABA'nın bütün işleri — §7a 30).
    const hold = ledger.holdOf(batch.waba_id, iso());
    if (hold) {
      markLimited(batch.waba_id, hold);
      notify(batch.id);
      return { did: true, limited: true };
    }
    const window = usage(batch.waba_id);
    if (limitInfo.limit !== Infinity && !window.phones.has(phone) && window.count >= limitInfo.limit) {
      const until = iso(Math.max(nowMs() + 1000, Date.parse(window.oldest || iso()) + DAY_MS + 1000));
      markLimited(batch.waba_id, until, window.phones);
      notify(batch.id);
      return { did: true, limited: true };
    }
    updateJob(job.id, { state: "preparing", next_at: null });
    let prepared;
    let prepareError = null;
    try {
      prepared = await prepare(batch, job, graph, record, account, user);
    } catch (error) {
      prepareError = error;
    }
    // T2-2: PDF yüklenirken İptal Et / Duraklat / geri yükleme olmuş olabilir — Meta'ya ileti isteğinden HEMEN ÖNCE iş ve toplu iş yeniden okunur (buradan
    // isteğe dek bekleme noktası yok: defter talebi ve durum yazımları eşzamanlı). İptal edilen işin yüklenmiş PDF'i işte kayıtlıdır; kesin durumda olduğu için
    // bakım turu Meta'dan siler (S3 A). Duraklatılan iş "Duraklatıldı"ya geçer; Devam Et'te aynı PDF yeniden kullanılır (§7a 15).
    const ready = stillRunning(job.id, ["preparing"]);
    if (!ready) {
      if (prepareError && !(prepareError instanceof MetaGraphError)) log.warn?.(`WhatsApp işi hazırlanamadı (${job.id}; iş artık yürütülmüyor): ${prepareError.message}`);
      return { did: true };
    }
    job = ready.job;
    // T2-8: onay PDF yüklenirken kaldırılmış olabilir — ileti isteğinden hemen önce yeniden denetlenir; iş Bekliyor'a döner, toplu iş duraklar.
    // 2.5.0 W-1(a): PDF hazırlığında Meta'nın verdiği hata kendi yolundan işlenir (applyFailure; ör. 131031 → §7a 13: hatayı alan iş Başarısız, toplu iş Meta'nın
    // nedeniyle duraklar) — hazırlık sürerken doğan "Süresi Doldu" engeli (bitiş anı geçti ya da 190 bağlantıyı tam bu adımda "Süresi Doldu" yaptı) onu ezmez. 190'ın
    // kendisi de orada işlenir (KULLANICI KARARI 05.11 ~19:15: iş Bekliyor'a döner, toplu iş duraklar). Sonraki adımda (Devam Et dahil) engel geçerlidir.
    const ownMetaError = prepareError instanceof MetaGraphError && prepareError.reason === "meta";
    const lateBlock = startBlock();
    if (lateBlock && !(ownMetaError && lateBlock.code === "whatsapp-token-expired")) {
      updateJob(job.id, { state: "pending" });
      pauseBatch(ready.batch, lateBlock.pauseCode, lateBlock.pauseReason);
      return { did: true };
    }
    if (prepareError) {
      updateJob(job.id, { state: "pending" });
      if (!(prepareError instanceof MetaGraphError)) throw prepareError;
      handleFailure(ready.batch, jobRow(job.id), prepareError, { stage: "media" });
      closeErasedWaiting(job.id);
      return { did: true };
    }
    if (prepared.skip) {
      updateJob(job.id, { state: "skipped", skip_reason: prepared.skip, closed_at: iso() });
      finishIfDone(batch.id);
      return { did: true };
    }
    // ---------- Gönderiliyor (istekten ÖNCE yazılır) ----------
    const attempt = (job.attempt || 0) + 1;
    // T2 dar kontrol ORTA-2: önceki denemenin wamid'i işte kalmaz (eski denemenin bildirimi yeni denemeyle eşleşmesin; sonucu belirsiz yeni deneme imzalı kancayla çözülebilsin).
    updateJob(job.id, { state: "sending", attempt, sending_at: iso(), wamid: null });
    let claim;
    try {
      injected("ledger-claim", job);
      // İş U6: ikinci iletinin tek kapısı — önce deftere taşınmamış kabuller onarılır; onarılamazsa talep yazılmaz (iş bekler).
      if (!repairPending()) throw Object.assign(new Error("önceki kabul deftere taşınamadı"), { code: "WA_LEDGER_REPAIR", lock: repairState.lock });
      const batchPeriod = { from: batch.period_from, to: batch.period_to, preset: batch.preset };
      const keyDay = keyDayOfBatch(batch);
      // İş Q1: "Tüm Hareketler"de talebin anahtar kümesine kişinin dönemi (ilk hareket – dönem sonu; iletideki metinle aynı kaynak) girer.
      const first = firstOfAll(batchPeriod, account?.ledger || []);
      claim = ledger.claim({ jobId: job.id, sources: sourceChainOf(job), attempt, batchId: batch.id, companyId, wabaId: batch.waba_id, phone, accountId: job.account_id, kind: batch.kind, periodKey: periodKeyOf(batch.kind, batchPeriod, keyDay), periodKeys: periodKeysOf(batch.kind, batchPeriod, keyDay, { first }), at: iso() });
    } catch (error) {
      // Defter yazılamadı (disk dolu, kilit): istek GÖNDERİLMEZ, iş bekler. Kilitse sonraki arka plan turları deftere yazmayı denemez (İş P1 işareti).
      if (isLockError(error)) {
        writeLock?.mark(LEDGER_LOCK_KEY);
        syncLockNote(); // İş R3: ekranda defter cümlesi
      }
      updateJob(job.id, { state: "pending", attempt: job.attempt || 0, sending_at: null, next_at: iso(nowMs() + JOB_BACKOFF_MS[0]) });
      // İş V5 (dar kontrol 16 n4): sorun BU BİLGİSAYARDA (Meta değil) — Türkçe neden, kod adı yalnız günlükte.
      trouble(batchRow(batch.id), ledgerTroubleOf(error), { local: true });
      log.warn?.(`WhatsApp gönderim defteri yazılamadı (${job.id}): ${error.message}`);
      return { did: true };
    }
    if (!claim.ok) {
      // İş W (KULLANICI KARARI S9-1): "Yine de Gönder" zincirinin kaynağı teslim edildi — bu işin iletisi GİTMEZ: Atlandı, neden "Daha Önce Gönderildi" (Teslim Edildi DEĞİL;
      // bu işin iletisi gitmedi). Talep yazılmadı → deneme numarası ve önceki denemenin wamid'i geri (geç teslimi gelirse K1′ satırı Teslim Edildi yapar). Bu Ay değişmez.
      if (claim.previous.outcome === "source-delivered") {
        updateJob(job.id, { state: "skipped", skip_reason: "Daha Önce Gönderildi", attempt: job.attempt || 0, wamid: job.wamid || null, sending_at: job.sending_at || null, closed_at: iso(), next_at: null });
        finishIfDone(batch.id);
        notify(batch.id);
        return { did: true };
      }
      // İş V4 (dar kontrol 16 n9; ilke 3): işin teslimi defterde (geç teslim dahil) — kişi aldı; ikinci kez gönderilmez, iş Teslim Edildi.
      if (claim.previous.outcome === "delivered") {
        const at = claim.previous.at || iso();
        const wamid = claim.previous.wamid && !store.get("SELECT 1 AS x FROM wa_jobs WHERE wamid = ? AND id <> ?", claim.previous.wamid, job.id) ? claim.previous.wamid : null;
        updateJob(job.id, { state: "delivered", attempt: claim.previous.attempt, wamid, sent_at: at, delivered_at: at, closed_at: iso(), next_at: null, error_code: null, error_text: "" });
        finishIfDone(batch.id);
        notify(batch.id);
        return { did: true };
      }
      // Önceki deneme kabul edilmiş ya da sonucu belirsiz: ikinci kez gönderilmez.
      const accepted = claim.previous.outcome === "accepted";
      // İş R4: accepted_at = SON kabul edilen denemenin anı (defterdeki o denemenin kabulü; önceki denemenin eski değeri değil).
      updateJob(job.id, accepted ? { state: "accepted", attempt: claim.previous.attempt, wamid: claim.previous.wamid || null, accepted_at: claim.previous.at || iso() } : { state: "uncertain", attempt: claim.previous.attempt, error_text: "Bu iletinin önceki gönderim denemesinin sonucu bilinmiyor; ikinci kez gönderilmedi." });
      finishIfDone(batch.id);
      return { did: true };
    }
    let sent;
    try {
      sent = await graph.sendTemplate(batch.phone_number_id, { to: phone, name: batch.template, language, components: prepared.components, bizOpaque: job.id });
    } catch (error) {
      if (!(error instanceof MetaGraphError)) {
        ledger.outcome({ jobId: job.id, attempt, outcome: "uncertain", at: iso(), companyId, wabaId: batch.waba_id });
        // 2.5.0 WhatsApp tur 3 (T16 kardeş dal): istek sürerken bildirimle kesinleşmiş satır ezilmez (applyFailure yanıtsız dalı ile aynı koruma).
        if (stillSending(job.id, attempt)) updateJob(job.id, { state: "uncertain", error_text: "Gönderim sırasında beklenmeyen hata; iletinin gidip gitmediği bilinmiyor." });
        throw error;
      }
      handleFailure(batch, jobRow(job.id), error, { stage: "send", attempt });
      closeErasedWaiting(job.id); // S42: istek sürerken içerik silindiyse yeniden deneme yok
      return { did: true };
    }
    // 2.5.0 W-3 (S42): istek sürerken içerik silindiyse kabulün izi wamid ÖZETİYLE yazılır (açık wamid dosyaya / deftere hiç girmez). Silme talebi denemenin talep telefonunu
    // AYNI ANDA anonimleştirir → bilgi DEFTERDEN okunur: şirket dosyası istek sürerken kapanmış olabilir (geri yükleme) ve defter yazımı dosyadan ÖNCE gelmelidir (İş T A7 / T35r).
    // 2.5.0 WhatsApp tur 2 (W-3 dk ORTA-1): defter ∪ dosya — talep anında defter yazılamadıysa (anonimleştirme sonra yeniden denenir) dosyadaki işaret yine özeti seçtirir;
    // dosya okunamazsa (istek sürerken kapandı) yalnız defter.
    let erasedInFlight = false;
    try {
      erasedInFlight = Boolean(ledger.jobAnonymized?.(job.id));
    } catch {
      erasedInFlight = false;
    }
    if (!erasedInFlight) {
      try {
        erasedInFlight = Boolean(erasedOf(jobRow(job.id)?.params_json));
      } catch {
        erasedInFlight = false;
      }
    }
    if (erasedInFlight) sent = { ...sent, wamid: wamidDigest(sent.wamid) };
    // Önce makine defteri (kesinti olursa açılışta defterden kabul okunur), sonra şirket dosyası. Başarılı işin hata kodu temizlenir (§7a 32).
    const recorded = ledger.outcome({ jobId: job.id, attempt, outcome: "accepted", wamid: sent.wamid, at: iso(), companyId, wabaId: batch.waba_id });
    const checked = templateCache.get(`${batch.waba_id}|${batch.template}`);
    if (checked) checked.sent += 1; // R2: her 100 iletide şablon yeniden okunur
    injected("db-accept", job);
    store.tx(() => {
      // İş S1 koşulu (a): istek Meta'dayken bu denemenin durum bildirimi (imzalı iş kimliği yolu) işi zaten ilerletmiş olabilir (Teslim Edildi / Başarısız) — "Meta Kabul
      // Etti" onu EZMEZ (durum geriye gitmez). Yalnız iş hâlâ bu denemede "Gönderiliyor" ise yazılır.
      const current = jobRow(job.id);
      // İş U4 (dar kontrol 15 b5): istek sürerken açılış toparlaması (geri yükleme / yeniden açılış) satıra bu denemede wamid'siz "Sonucu Belirsiz" yazdıysa eşzamanlı kabul
      // (Meta'nın kesin yanıtı) onu da "Meta Kabul Etti" yapar — defterde A7 ile aynı (kabul öğrenilir); işteki Yine de Gönder gerekmez.
      const mine = current && Number(current.attempt) === attempt && (current.state === "sending" || (current.state === "uncertain" && !current.wamid));
      if (mine) updateJob(job.id, { state: "accepted", wamid: sent.wamid, accepted_at: ledger.acceptanceAt?.(job.id, attempt) || iso(), error_code: null, error_text: "", next_at: null });
      // İş U6 (dar kontrol 15 b9): kabul deftere yazılamadı (kilit / disk dolu) → onarım listesine (aynı işlemde); talepten / uygunluktan / bakımdan önce deftere taşınır.
      if (!recorded) addRepair(job.id);
      updateBatch(batch.id, { troubles: 0, ...connectionBack() });
      lockTroubles.delete(batch.id);
    });
    localDefer.delete(job.id);
    finishIfDone(batch.id);
    notify(batch.id);
    return { did: true, sent: true };
  }

  // Meta'daki PDF kopyası yeniden kullanılabilir mi (§7a 15): kimliği var, 29 günü dolmadı, silinmedi.
  const mediaUsable = job => Boolean(job.media_id && job.media_at && !job.media_deleted_at && nowMs() - Date.parse(job.media_at) <= MEDIA_REUSE_MS);
  // T2-6 (bağımsız gözden geçirme r3): değişkenler ve PDF İLK HAZIRLIKTA AYNI cari okumasından üretilir ve DONDURULUR (prepared_at, params_json, pdf_name — göç v41;
  // PDF'in baytları wa_job_pdfs — 2.4.9 B3, göç v45); her yeniden deneme (131056, geçici hata, Bağlantı Bekleniyor, 131049, Duraklat → Devam Et) aynı metni ve aynı PDF'i
  // gönderir (metin = PDF, §7a 1; aynı medya, §7a 14–15). Meta'daki kopya geçerliyse (29 gün, silinmemiş) aynısı, değilse dondurulmuş baytlar yeniden yüklenir. Uygunluk
  // (İstemiyor, pasif, silinmiş, telefon; hatırlatmada gecikmiş borç) her denemede GÜNCEL okunur (§7a 2): içerik donar, gönderilip gönderilmeyeceği donmaz.
  async function prepare(batch, job, graph, record, account, user) {
    if (batch.kind !== "statement" && !overdueOf(account)) return { skip: SKIP_NO_OVERDUE };
    const { params: ready, manual } = readJobParams(job.params_json);
    let params = job.prepared_at ? ready : null;
    const frozenPdf = job.prepared_at ? store.get("SELECT pdf FROM wa_job_pdfs WHERE job_id = ?", job.id)?.pdf : null;
    let pdf = frozenPdf ? Buffer.from(frozenPdf) : null;
    let filename = job.pdf_name || "";
    // Dondurulmuş PDF baytları iş Meta'ya kabul edilince silinir (bakım); 131049 / Yine de Gönder sonrası yeniden denemede Meta'daki kopya geçerliyse o yeter.
    const frozen = Array.isArray(params) && params.length > 0 && (batch.kind !== "statement" || Boolean(filename && (pdf?.length || mediaUsable(job))));
    if (!frozen) {
      const office = cleanParam(store.setting("office.name", "") || "");
      const name = cleanParam(account.name);
      if (batch.kind === "statement") {
        const range = { from: batch.period_from, to: batch.period_to };
        const data = statementData(account, range);
        params = [name, office, periodText(range, account.ledger || []), balanceText(data.closing)];
        // eslint-disable-next-line no-control-regex
        filename = statementFileName(data, today()).replace(/[\\/:*?"<>|\u0000-\u001f]+/g, " ");
        pdf = Buffer.from(statementPdf(data, { today: today(), now: now(), userName: user.display_name || user.username || "", header: header() }));
      } else {
        const overdue = overdueOf(account);
        params = [name, office, dayText(overdue.dueDate), moneyText(overdue.amount), balanceText(account.totals.balance)];
        filename = "";
        pdf = null;
      }
      // Yeni anlık görüntü: önceki bir denemenin Meta'daki kopyası (varsa) bu içeriğe ait sayılmaz → yeniden yüklenir.
      // 2.4.9 B3: işin satırı ve PDF'i TEK işlemde (eski tek UPDATE'in eşdeğeri — ya ikisi ya hiçbiri; yarısı yazılsa yeni değişkenler eski PDF'le donabilirdi).
      // Hatırlatmada (PDF yok) satır yok.
      const preparedAt = iso();
      store.tx(() => {
        updateJob(job.id, { prepared_at: preparedAt, params_json: writeJobParams(params, manual), pdf_name: filename, ...(job.media_id ? { media_id: null, media_at: null } : {}) });
        if (pdf) store.run("INSERT OR REPLACE INTO wa_job_pdfs (job_id, pdf, created_at) VALUES (?, ?, ?)", job.id, pdf, preparedAt);
        else store.run("DELETE FROM wa_job_pdfs WHERE job_id = ?", job.id);
      });
      job = jobRow(job.id);
    }
    let document = null;
    if (batch.kind === "statement") {
      let mediaId = job.media_id;
      if (!mediaUsable(job)) {
        mediaId = await graph.uploadMedia(record.phoneNumberId, { data: pdf, filename, mime: "application/pdf" });
        try {
          updateJob(job.id, { media_id: mediaId, media_at: iso(), media_deleted_at: null, media_delete_tries: 0 });
        } catch (error) {
          // T6-B2 (S3 A): yüklenen PDF'in kimliği kaydedilemedi (disk dolu, kilit) — Meta'da sahipsiz kalmasın: bellekteki kimlikle HEMEN silinmeye çalışılır.
          try {
            await graph.deleteMedia(mediaId);
          } catch (deleteError) {
            log.warn?.(`WhatsApp: kaydedilemeyen PDF Meta'dan silinemedi (${job.id}; ${deleteError.message}); Meta 30 günde kendisi düşürür.`);
          }
          throw error;
        }
      }
      document = { id: mediaId, filename };
    }
    const components = [];
    if (document) components.push({ type: "header", parameters: [{ type: "document", document }] });
    components.push({ type: "body", parameters: params.map(text => ({ type: "text", text })) });
    return { components };
  }

  // Hata sınıfı → davranış (plan §6 W2 + §7a 10–15, 30; kod listeleri META_D0).
  function classOf(code) {
    if (!Number.isFinite(code)) return "job";
    if (META_D0.limitCodes.includes(code)) return "limit";
    if (code === META_D0.pairRateCode) return "pair";
    if (code === META_D0.ecosystemCode) return "ecosystem";
    if (META_D0.tempCodes.includes(code)) return "temporary";
    if (META_D0.pauseCodes.includes(code) || (code >= 200 && code <= 299)) return "pause";
    return "job"; // jobFailCodes ve TANINMAYAN kod: o iş Başarısız (kodlu), toplu iş sürer (§7a 12)
  }
  // R1: "Bağlantı Bekleniyor" — toplu iş SÜRER (Devam Et gerekmez) ama bekleme bitene dek bu toplu işin hiçbir işi denenmez (wa_batches.retry_at); bekleme 30 sn →
  // 1 dk → 2 dk → 5 dk (en çok). İşin deneme sayacı ve toplu işin "art arda 5" sayacı ARTMAZ (Meta yanıt vermedi; ileti gitmedi ya da yalnız okuma/yükleme düştü).
  function waitForConnection(row, job, text) {
    const tries = (row.offline_tries || 0) + 1;
    const waitMs = OFFLINE_BACKOFF_MS[Math.min(tries, OFFLINE_BACKOFF_MS.length) - 1];
    store.tx(() => {
      updateJob(job.id, { state: "pending", next_at: null, sending_at: null });
      updateBatch(row.id, { pause_code: "offline", pause_reason: `${OFFLINE_LABEL}: Meta'ya ulaşılamıyor (${text}). İnternet bağlantısı dönünce gönderim kendiliğinden sürer.`, retry_at: iso(nowMs() + waitMs), offline_tries: tries });
    });
    if (tries === 1) log.warn?.(`WhatsApp toplu gönderim bağlantı bekliyor (${row.id}): ${text}`);
    notify(row.id);
  }
  const connectionBack = () => ({ pause_code: "", pause_reason: "", retry_at: null, offline_tries: 0 });

  function handleFailure(batch, job, error, options) {
    applyFailure(batch, job, error, options);
    // T2-2: ileti isteği sürerken toplu iş iptal edildi / durduruldu: yeniden denemeye dönen iş (Bekliyor / Sınır / Meta Bekletti) kapanmış toplu işte asılı kalmaz.
    const row = batchRow(batch.id);
    if (row && ["canceled", "stopped"].includes(row.state)) {
      store.run("UPDATE wa_jobs SET state = ?, closed_at = ?, updated_at = ? WHERE id = ? AND state IN ('pending', 'limited', 'preparing', 'paused', 'held')", row.state, iso(), iso(), job.id);
    }
  }
  // 2.5.0 W-1(a) (KULLANICI KARARI 05.11 ~19:15; W TUR 2: kod 0 da — S-W4): Meta belirteci reddeden kodu (190 / 0) alan, Bekliyor'a dönen işin satırındaki neden — Meta'nın verdiği
  // gerçek kodla (Devam Et'te başarılı gönderim temizler — §7a 32).
  const tokenRejectedJob = code => `Meta erişim belirtecini reddetti (Meta hata kodu ${code}); ileti gönderilmedi. Yeniden bağlandıktan sonra Devam Et ile gönderilir.`;
  function applyFailure(batch, job, error, { stage, attempt = null }) {
    const row = batchRow(batch.id);
    const reachedMeta = error.reason === "meta";
    const record = outcome => {
      if (stage === "send" && attempt) ledger.outcome({ jobId: job.id, attempt, outcome, at: iso(), companyId, wabaId: batch.waba_id });
    };
    const failJob = (code, text) => {
      updateJob(job.id, { state: "failed", error_code: Number.isFinite(code) ? code : null, error_text: text, failed_at: iso(), closed_at: iso(), next_at: null });
      finishIfDone(batch.id);
    };
    // Geçici: iş 30 sn → 2 dk → 15 dk bekler, 3 denemeden sonra Başarısız (§7a 15).
    const retryLater = (code, text) => {
      const tries = (job.temp_tries || 0) + 1;
      if (tries > JOB_BACKOFF_MS.length) failJob(code, `${text} (${JOB_BACKOFF_MS.length} kez yeniden denendi)`);
      else updateJob(job.id, { state: "pending", temp_tries: tries, next_at: iso(nowMs() + JOB_BACKOFF_MS[tries - 1]), error_code: Number.isFinite(code) ? code : null, error_text: text });
      // T1 P4 (§7a 13): art arda 5. geçici hatada toplu iş duraklar — hatayı ALAN iş "Başarısız" (kodlu), bekleyenler "Duraklatıldı".
      if (trouble(row, text) && tries <= JOB_BACKOFF_MS.length) failJob(code, `${text} (art arda ${MAX_TROUBLES} geçici hata; toplu iş duraklatıldı)`);
    };
    // Okuma (şablon listesi, sınır basamağı) Meta'nın geçici hatasıyla yapılamadı: işin kendi deneme hakkı harcanmaz; iş bekler, toplu işin sayacı artar.
    const checkLater = text => {
      const troubles = (row.troubles || 0) + 1;
      updateJob(job.id, { state: "pending", next_at: iso(nowMs() + JOB_BACKOFF_MS[Math.min(troubles, JOB_BACKOFF_MS.length) - 1]) });
      trouble(row, text);
    };
    // Yanıtsız ileti isteği (zaman aşımı, bağlantı koptu, gövdesiz 5xx): SONUCU BELİRSİZ — kendiliğinden yeniden gönderilmez; toplu iş sürer (§7a 10).
    if (!reachedMeta && !neverReachedMeta(error) && stage === "send") {
      record("uncertain");
      // 2.5.0 WhatsApp tur 3 (T16 ürün yarışı; KAYIT 06.11 16:10 (b)): istek sürerken imzalı bildirim (iş kimliğiyle) satırı Teslim Edildi / Okundu / Başarısız yapmış olabilir —
      // yanıtsız dal YALNIZ satır hâlâ BU denemede "Gönderiliyor" ise Sonucu Belirsiz yazar ve art arda hata sayacını artırır (kesin durum ezilmez; teslim defterde — kime kaç kez aynen).
      if (stillSending(job.id, attempt)) {
        updateJob(job.id, { state: "uncertain", error_code: null, error_text: error.message });
        trouble(row, error.message);
      }
      finishIfDone(batch.id);
      return;
    }
    if (!reachedMeta) {
      if (stage === "send") {
        // İstek Meta'ya hiç ulaşmadı (ad çözülemedi, bağlantı reddedildi): ileti gitmedi; deneme defterde "gitmedi".
        record("failed");
        updateJob(job.id, { attempt });
      }
      if (["graph-off", "token"].includes(error.reason)) return pauseBatch(row, "token", error.message);
      // R1 (plan §7a revizyonu; §7a 11 + 15): Meta'ya ulaşılamıyor (internet yok) ya da okuma / PDF yükleme yanıtsız — iş Başarısız SAYILMAZ, deneme sayacı ARTMAZ:
      // toplu iş "Bağlantı Bekleniyor" diye bekler, bağlantı dönünce kendiliğinden sürer.
      return waitForConnection(row, job, error.message);
    }
    // Meta yanıt verdi: bağlantı var (Bağlantı Bekleniyor kalkar).
    if (row.pause_code === "offline") updateBatch(row.id, connectionBack());
    // Meta reddetti (ileti kabul edilmedi).
    record("failed");
    const code = Number(error.code);
    const known = classifyMetaCode(code);
    const kind = classOf(code);
    // 2.5.0 W-1(a) KULLANICI KARARI (05.11.2026 ~19:15, "Bekleyenlere dönsün"): toplu gönderim sürerken Meta belirteci reddetti (190 — süresi doldu ya da iptal) →
    // o anda iletisi gitmeyen kişinin iletisi KESİN gitmedi (ilke 1: sayılmaz; ileti isteğinde defterde bu deneme "gitmedi"): iş Başarısız DEĞİL, Bekliyor'a döner ve
    // kalan kişilerle birlikte Duraklatıldı olur; yeniden bağlanınca Devam Et ona da gönderir (aynı iş — kimseye ikinci ileti gitmez). §7a 13'ün ("hatayı alan iş
    // Başarısız") yalnız belirteç reddi için istisnası; şablon / sınır okumasında (check) iş zaten bekler. Neden yola göre ve "Devam Et"i anar (connection.tokenRejectedPause).
    // W TUR 2 (KULLANICI KARARI 05.11.2026 21:08, S-W4 = A): kod 0 ("AuthException") da aynı yoldan (connection.mjs TOKEN_REJECT_CODES — tek liste).
    if (kind === "pause" && isTokenRejectCode(error.code)) {
      if (stage !== "check") updateJob(job.id, { state: "pending", next_at: null, sending_at: null, error_code: code, error_text: tokenRejectedJob(code) });
      const pause = connection.tokenRejectedPause?.() || { pauseCode: "meta-token", pauseReason: error.message };
      return pauseBatch(batchRow(batch.id), pause.pauseCode, pause.pauseReason);
    }
    // Okuma (şablon, sınır) aşamasında alıcıya / bu iletiye özgü sınıf yoktur: geçici değilse toplu iş duraklar (iş bekler).
    if (stage === "check") {
      if (kind === "temporary") return checkLater(error.message);
      if (known?.kind === "template") templateCache.clear();
      return pauseBatch(row, known?.kind ? `meta-${known.kind}` : "meta", error.message);
    }
    if (kind === "limit") {
      // §7a 30: aynı WABA'nın BÜTÜN işleri (iki şirket de) 24 saat bekler.
      const until = iso(nowMs() + DAY_MS);
      ledger.holdWaba(batch.waba_id, until, `meta-${code}`, iso());
      updateJob(job.id, { state: "limited", next_at: until, error_code: code, error_text: error.message });
      markLimited(batch.waba_id, until);
      notify(batch.id);
      return;
    }
    if (kind === "pair") {
      updateJob(job.id, { state: "pending", next_at: iso(nowMs() + 60_000), error_code: code, error_text: error.message });
      return;
    }
    if (kind === "ecosystem") {
      // §7a 14: "Meta Bekletti (24 Saat Sonra Yeniden)", en çok bir kez; PDF silinmez, aynı medya yeniden kullanılır.
      if (job.retry_131049) return failJob(code, error.message);
      updateJob(job.id, { state: "held", next_at: iso(nowMs() + DAY_MS), retry_131049: 1, error_code: code, error_text: error.message });
      return;
    }
    if (kind === "temporary") return retryLater(code, error.message);
    if (kind === "pause") {
      // §7a 13: hatayı alan iş Başarısız (kodlu), bekleyenler Duraklatıldı.
      failJob(code, error.message);
      if (known?.kind === "template") templateCache.clear();
      pauseBatch(batchRow(batch.id), known?.kind ? `meta-${known.kind}` : "meta", error.message);
      return;
    }
    failJob(code, error.message);
  }

  function finishIfDone(batchId) {
    const row = batchRow(batchId);
    if (!row || row.state !== "running") return;
    const open = store.get(`SELECT COUNT(*) AS n FROM wa_jobs WHERE batch_id = ? AND state IN (${OPEN_JOB.map(() => "?").join(",")})`, batchId, ...OPEN_JOB).n;
    if (open) return;
    updateBatch(batchId, { state: "done", finished_at: iso() });
    ledger.stopBatch(batchId, companyId, "done", iso());
    notify(batchId, { done: true });
  }

  // ---------- Açılış (program yeniden açıldı) ----------
  // "Gönderiliyor"da kalmış işin sonucu makine defterinden: talep yok → istek gitmedi (Bekliyor); kabul → Meta Kabul Etti; talep var sonuç yok → Sonucu Belirsiz.
  // Toplu iş bu bilgisayarın defterinde AÇILMAMIŞ (recover'ın "Taşınan Veri" koşulu ile aynı).
  function movedHere(batchId) {
    const row = store.get("SELECT ledger_id, company_id FROM wa_batches WHERE id = ?", batchId);
    return !row || row.ledger_id !== ledger.id || row.company_id !== companyId || !ledger.batchState(batchId).opened;
  }
  function settleSending(jobs) {
    const out = { sendingToPending: 0, sendingToAccepted: 0, sendingToUncertain: 0 };
    for (const job of jobs) {
      // İş V2 (dar kontrol 16 n1b): denemenin teslimi defterde varsa (istek sürerken geri yükleme + sonra gelen teslim) Teslim Edildi.
      if (settleDelivered(job.id, Number(job.attempt))) {
        out.sendingToDelivered = (out.sendingToDelivered || 0) + 1;
        continue;
      }
      const attempt = ledger.attempts(job.id).find(item => item.attempt === job.attempt);
      if (!attempt && movedHere(job.batch_id)) {
        // İş Q3 (dar kontrol 10 DÜŞÜK-3; ilke 2 + 5): toplu iş bu bilgisayarın defterinde açılmamış (veri başka bilgisayardan / defteri silinmiş kurulumdan geldi) →
        // talebin yokluğu "istek gitmedi" demek DEĞİL: ileti öbür bilgisayardan gitmiş olabilir. Sonucu Belirsiz (deneme numarası korunur); kendiliğinden yeniden
        // gönderilmez, yeni gönderim kişiyi "Sonucu Belirsiz" ile eler (taşınan veri yolu), göndermek için işteki Yine de Gönder. Test: whatsapp-q3-tasinan-gonderiliyor-248.
        updateJob(job.id, { state: "uncertain", error_text: "Gönderim başka bilgisayarda sürerken veri taşındı; iletinin Meta'ya ulaşıp ulaşmadığı bilinmiyor." });
        out.sendingToUncertain += 1;
      } else if (!attempt) {
        updateJob(job.id, { state: "pending", attempt: Math.max(0, (job.attempt || 1) - 1), sending_at: null });
        out.sendingToPending += 1;
      } else if (attempt.outcome === "accepted") {
        // İş R4: kabul anı defterdeki o denemenin kabulü (2. denemede 1. denemenin accepted_at'i kalmaz); yoksa denemenin gönderim anı.
        updateJob(job.id, { state: "accepted", wamid: attempt.wamid || null, accepted_at: attempt.at || job.sending_at || iso(), error_code: null, error_text: "" });
        out.sendingToAccepted += 1;
      } else if (attempt.outcome === "failed") {
        updateJob(job.id, { state: "pending" });
        out.sendingToPending += 1;
      } else {
        // Talep var, sonuç yok (istek sürerken program kapandı / elektrik gitti): Sonucu Belirsiz — kendiliğinden yeniden gönderilmez.
        if (!attempt.outcome) ledger.outcome({ jobId: job.id, attempt: job.attempt, outcome: "uncertain", at: iso(), companyId, wabaId: store.get("SELECT waba_id FROM wa_batches WHERE id = ?", job.batch_id)?.waba_id || "" });
        updateJob(job.id, { state: "uncertain", error_text: "Gönderim sırasında program kapandı; iletinin Meta'ya ulaşıp ulaşmadığı bilinmiyor." });
        out.sendingToUncertain += 1;
      }
    }
    // 2.5.0 W-3 (S42): istek sürerken içeriği silinen iş "istek gitmedi" ile Bekliyor'a döndüyse yeniden gönderilmez — Atlandı.
    for (const job of jobs) closeErasedWaiting(job.id);
    return out;
  }
  function recover() {
    const out = { resetPreparing: 0, stopped: 0, stale: 0 };
    for (const job of store.all("SELECT id FROM wa_jobs WHERE state = 'preparing'")) {
      updateJob(job.id, { state: "pending" });
      out.resetPreparing += 1;
    }
    Object.assign(out, settleSending(store.all("SELECT * FROM wa_jobs WHERE state = 'sending'")));
    for (const row of store.all("SELECT * FROM wa_batches WHERE state IN ('running', 'paused')")) {
      const state = ledger.batchState(row.id);
      if (!state.opened || row.ledger_id !== ledger.id || row.company_id !== companyId) {
        // Bu bilgisayarın defteri bu toplu işi hiç görmedi: veri başka bilgisayardan (ya da defteri silinmiş kurulumdan) geldi.
        stopBatch(row, "Taşınan Veri — Durduruldu: bu toplu gönderim bu bilgisayarın gönderim defterinde yok (veri başka bilgisayardan taşınmış olabilir); gönderilmemiş kişilere gönderilmedi.", "moved");
        out.stopped += 1;
        continue;
      }
      if (state.stopped) {
        // §7a 26: defterde durmuş (geri yükleme, sıfırlama, bu bilgisayarda bitmiş/iptal edilmiş) ama dosyada sürüyor görünen iş: dosya ESKİ (yedekten geri yüklendi)
        // ya da yıl sonu devri uygulandı (devirwa).
        const stop = ["done", "canceled"].includes(state.reason)
          ? { code: "restored", text: "Durduruldu (Geri Yükleme): bu toplu gönderim bu bilgisayarda zaten bitmişti; yedekteki eski işler yeniden başlatılmaz." }
          : ledgerStopText(state);
        stopBatch(row, stop.text, stop.code);
        out.stopped += 1;
        continue;
      }
      // §7a 24: 24 saatten eski toplu iş — yalnız SINIR nedeniyle bekleyen iş kendiliğinden sürer; başka nedenle (program kapalı kaldı) bekleyen iş varsa sorulur.
      const waiting = store.get("SELECT COUNT(*) AS n FROM wa_jobs WHERE batch_id = ? AND state IN ('pending', 'preparing')", row.id).n;
      if (row.state === "running" && waiting && nowMs() - Date.parse(row.created_at) > STALE_BATCH_MS) {
        pauseBatch(row, "stale", "24 saatten eski toplu gönderim program açılışında kendiliğinden sürdürülmedi; Devam Et ya da İptal Et.");
        out.stale += 1;
      }
    }
    // 2.5.0 W-3 (S32 / S38 = A; Y16-23): geri yükleme / taşıma toparlamasından SONRA makinedeki silme talepleri yeniden uygulanır (bekleyen iş önce "Durduruldu" oldu, sonra
    // içeriği silinir); 1 yıl dolumu (Y15-18): dolmuş bekleyen iş hemen, içerik süpürmesi ilk bakım turunda (açılıştan hemen sonra; büyük süpürme isteği bekletmesin).
    const erasure = reapplyRequests();
    if (erasure.jobs || erasure.manual) out.erasure = erasure;
    const expired = expireWaiting();
    if (expired) out.retention = expired;
    lastSweep = null;
    return out;
  }

  // ---------- Bakım: süre dolumu (§7a 16), medya silme (S3 A), takılı "Gönderiliyor" ----------
  async function maintain() {
    const out = { expired: 0, mediaDeleted: 0, mediaFailed: 0 };
    repairPending(); // İş U6: Süresi Doldu'dan ÖNCE — deftere taşınmamış kabul önce yazılır
    settleUncertainFromLedger(); // İş U4: kabulü defterde kesin olan Sonucu Belirsiz satırlar
    // 2.5.0 W-3: 1 yıl süpürmesi (program saatiyle saatte bir; açılıştan sonraki ilk turda).
    const retention = await sweepRetention();
    if (retention && (retention.jobs || retention.manual || retention.ledger || retention.digested)) out.retention = retention;
    // 2.5.0 WhatsApp tur 2 (W-3 dk ORTA-1 / ORTA-3; tasarım §5, §7): talebin defter tarafı düştüyse ya da program yeni açıldıysa (açılıştaki reapplyRequests bayrağı kurar) bu turda
    // yeniden uygulanır (eşgüçlü); düşmüş denetim noktası (şirket dosyası / defter) bayrak varken yeniden denenir. Bayraksız turda ikisi de YOK (ders 47).
    if (ledgerRetry) await retryLedgerErasures();
    if (flushPending) flushStore();
    if (ledger.flushPending?.()) ledger.flush?.();
    // Bildirim yolu çalışıyorsa (son 7 günde bu şirkete en az bir durum bildirimi geldi) teslim edilmeyen ileti TTL + 1 saatte "Süresi Doldu"; yoksa "Meta Kabul Etti"de kalır.
    // 2.5.0 WhatsApp tur 2 — tur 1 dk ORTA-1 (tasarım §1): YALNIZ bu şirketin işareti; makine defterinin WABA düzeyi hook_seen'i (v2.4.9'un yazdığı — tanınmayan / imzasız /
    // başka şirketin bildirimi de koyuyordu) OKUNMAZ. KULLANICI KARARI S58 = A (§2): kip değişince işaret connection.save / saveEmbedded'de silinir (kip yalnız orada değişir).
    const seen = Date.parse(store.setting(HOOK_SEEN_KEY, "") || "");
    // TTL = Meta'nın şablon listesinde bildirdiği ileti ömrü, yoksa Meta'nın varsayılanı 30 gün (2.4.9 W-T: program şablona TTL yazmaz) — Meta'nın hâlâ teslim etmeye
    // çalıştığı iletiyi "Süresi Doldu" saymaz, PDF'ini önceden silmez. 2.4.9 W-KÖK: iş KABUL ANINDAKİ süreyle ölçülür (sonradan kısalan süre geriye işlemez; bilinmiyorsa
    // 30 gün; uzarsa uzun olan) — lib/whatsapp/templates.mjs deliveryTtlRules; teslim süresi günlüğü turda bir kez okunur, satır başına yalnız sayı karşılaştırması (ders 47).
    if (Number.isFinite(seen) && nowMs() - seen <= HOOK_ALIVE_MS) {
      const openRows = () => store.all("SELECT j.id, j.attempt, j.accepted_at, b.waba_id, b.template FROM wa_jobs j JOIN wa_batches b ON b.id = j.batch_id WHERE j.state IN ('accepted', 'sent') AND j.accepted_at IS NOT NULL");
      // 2.4.9 W-KÖK tur 2 (bağımsız gözden geçirme gerilemesi; S-A, 03.11 yetkisiyle İLKEYLE — ilke 2 "almış olabilirse elenir"; BAŞ MİMAR KARARI; docs/2.4.9-IS-LISTESI.md):
      // süre kabulden sonra uzayıp program bu arada Meta'yı okumadıysa (süren toplu iş / önizleme / Denetle yok) uzama bilinmiyordu → iş erken "Süresi Doldu" olup kişiye
      // aynı dönemde 2. ileti gidebiliyordu. Kural: 30 günden KISA etkin süreyle Süresi Doldu yazılacak iş varsa o WABA + şablon için bu turda BİR taze Meta okuması
      // (checkTemplate'in force yolu: süre günlüğe) → kural yeniden değerlendirilir (etkin süre = kuraldaki ile taze okunan sürenin en uzunu; kabulden sonra görülen değer).
      // Okuma düşerse (ağ, Meta hatası) / yapılamıyorsa (bağlantı yok ya da işin hesabı değil, salt okunur lisans — program Meta'dan şablon okumaz) o tur YAZILMAZ,
      // sonraki turda yeniden denenir. Meta'nın en uzun süresi (30 gün) + 1 sa geçen iş okumasız Süresi Doldu (Meta artık denemez; PDF kuralıyla aynı sınır).
      // Ders 47: tur başına WABA + şablon başına en çok bir okuma; 30 günlük işlerde okuma yok; satır başına yalnız sayı karşılaştırması.
      const LONGEST_MS = META_DEFAULT_TTL_SECONDS * 1000 + HOUR;
      const needsRead = (ttl, acceptedMs) => ttl < META_DEFAULT_TTL_SECONDS && acceptedMs + LONGEST_MS >= nowMs();
      let ttlOf = deliveryTtlRules(store);
      let rows = openRows();
      const fresh = new Map(); // `${waba}|${şablon}` → { seconds (null: şablon listede yok — yeni bilgi yok), ms } | null (okunamadı)
      const toRead = new Map();
      for (const row of rows) {
        const acceptedMs = Date.parse(row.accepted_at);
        const ttl = ttlOf(row.waba_id, row.template)(acceptedMs);
        if (acceptedMs + ttl * 1000 + HOUR < nowMs() && needsRead(ttl, acceptedMs)) toRead.set(`${row.waba_id}|${row.template}`, row);
      }
      if (toRead.size) {
        const record = writable() ? connection.read() : null;
        for (const [key, row] of toRead) {
          let read = null;
          // 2.5.8 (S-258-24): Meta reddediyorsa bu okuma da seyrekleşir; okunmayan turda Süresi Doldu yazılmaz (aşağıda).
          if (record && record.wabaId === row.waba_id && !refusedRecently(key)) {
            watchTried.set(key, nowMs());
            try {
              const got = await readTemplate(record, row.template);
              read = { seconds: listedDeliveryTtl(got.items, row.template), ms: Date.parse(got.readAt) };
            } catch (error) {
              if (isLockError(error)) throw error;
              noteRefusal(key, error);
              log.warn?.(`WhatsApp: teslim süresi Meta'dan taze okunamadı (${row.template}; ${error?.message || error}); bu turda Süresi Doldu yazılmadı, sonraki turda yeniden denenecek.`);
            }
          }
          fresh.set(key, read);
        }
        // Okuma beklenirken durum bildirimi / Denetle / geri yükleme satırları ya da günlüğü değiştirmiş olabilir: ikisi de yeniden okunur (karar döngüsünde bekleme yok).
        ttlOf = deliveryTtlRules(store);
        rows = openRows();
      }
      for (const row of rows) {
        const acceptedMs = Date.parse(row.accepted_at);
        let ttl = ttlOf(row.waba_id, row.template)(acceptedMs);
        if (acceptedMs + ttl * 1000 + HOUR >= nowMs()) continue;
        if (needsRead(ttl, acceptedMs)) {
          const read = fresh.get(`${row.waba_id}|${row.template}`);
          if (!read) continue; // bu turda okunamadı / okunmadı: Süresi Doldu yazılmaz
          if (read.seconds !== null && read.ms >= acceptedMs) ttl = Math.max(ttl, read.seconds);
          if (acceptedMs + ttl * 1000 + HOUR >= nowMs()) continue;
        }
        // İş V2: defterde bu denemenin teslimi varsa (kancanın yalnız defter yolu / geri yükleme) Süresi Doldu DEĞİL — Teslim Edildi; teslim edilemedi yazılmaz.
        if (settleDelivered(row.id, Number(row.attempt))) continue;
        updateJob(row.id, { state: "expired", closed_at: iso() });
        // KULLANICI KARARI P3 = SAYILMAZ (31.10.2026): Meta teslim edemedi → defterde "teslim edilemedi" (Başarısız gibi): "Daha Önce Gönderildi" (R3) saymaz, çift
        // gönderim kilidi çözülür. Meta sonradan "delivered" bildirirse R3 yine sayar (defter deliveries; lib/whatsapp/defter.mjs sentBefore).
        ledger.deliveryFailed({ jobId: row.id, attempt: row.attempt, at: iso() });
        out.expired += 1;
      }
    }
    // PDF Meta'dan yalnız kesin sonuçta silinir; bildirim yolu çalışmasa da Meta'nın en uzun ömrü (30 gün) + 1 saat geçen kabul edilmiş iletinin PDF'i (Meta artık
    // teslim etmeye çalışmaz; medya kimliği de 30 günde düşer) silinir.
    // 2.5.0 W-3: içeriği silinmiş işin Meta'daki PDF kopyası da bu kuralla (KULLANICI KARARI S3 A: yalnız kesin sonuçta ya da 30 gün + 1 sa sonra) — Meta Kabul Etti / Sonucu
    // Belirsiz silinmiş işin kopyası Meta'nın ömrüyle düşer (BİLİNEN SINIR; tasarım §8).
    const doomed = store.all(
      `SELECT j.id, j.media_id, j.media_delete_tries, b.waba_id FROM wa_jobs j JOIN wa_batches b ON b.id = j.batch_id
       WHERE j.media_id IS NOT NULL AND j.media_deleted_at IS NULL AND j.media_delete_tries < 5
         AND (j.state IN (${FINAL.map(() => "?").join(",")}) OR (j.state IN ('accepted', 'sent') AND j.accepted_at IS NOT NULL AND j.accepted_at < ?)) LIMIT 50`,
      ...FINAL,
      iso(nowMs() - META_DEFAULT_TTL_SECONDS * 1000 - HOUR),
    );
    if (doomed.length) {
      const record = connection.read();
      let graph = null;
      try {
        graph = record ? connection.client().graph : null;
      } catch {
        graph = null;
      }
      for (const row of doomed) {
        if (!graph || record.wabaId !== row.waba_id) break;
        // İş O1: Meta'da silinmiş ama kaydı kilit yüzünden yazılamamış PDF — Meta'ya ikinci silme isteği GİTMEZ, yalnız kayıt yazılır.
        if (mediaDeletedPending.has(row.id)) {
          updateJob(row.id, { media_deleted_at: mediaDeletedPending.get(row.id) });
          mediaDeletedPending.delete(row.id);
          out.mediaDeleted += 1;
          continue;
        }
        let deletedAt = null;
        try {
          await graph.deleteMedia(row.media_id);
          deletedAt = iso();
          updateJob(row.id, { media_deleted_at: deletedAt });
          out.mediaDeleted += 1;
        } catch (error) {
          // İş O1 (dar kontrol 11 ORTA-1, İş N kalıbı): media_deleted_at yazımı dosya KİLİDİNE takıldıysa aynı turda ikinci yazım (media_delete_tries) denenmez — tur
          // bırakılır (scheduler bu şirketin işini o turda yürütmez); PDF Meta'da silindi, kayıt kilit kalkınca bir sonraki bakımda yazılır (mediaDeletedPending).
          if (isLockError(error)) {
            if (deletedAt) mediaDeletedPending.set(row.id, deletedAt);
            throw error;
          }
          updateJob(row.id, { media_delete_tries: (row.media_delete_tries || 0) + 1 });
          out.mediaFailed += 1;
          log.warn?.(`WhatsApp: gönderilen PDF Meta'dan silinemedi (${row.id}; ${error.message}); sonra yeniden denenecek.`);
        }
      }
    }
    // T2-6 + plan §5: dondurulmuş PDF yalnız iş açıkken (yeniden denenebilirken) tutulur; kabul edilen / kesinleşen işte silinir (değişkenler ve PDF adı kalır).
    // 2.4.9 B3: PDF ayrı tabloda (wa_job_pdfs, göç v45) — SATIR silinir (sayfaları sonraki gönderimde yeniden kullanılır; işin satırında kalıcı boşluk kalmaz); işi
    // silinmiş yetim satır da gider. Tarama küçük tabloda (açık işlerin PDF'leri), iş satırı birincil anahtarla okunur.
    // 2.5.0 W-3: silinen PDF'in baytları dosyada serbest sayfada kalmasın (secure_delete; KVKK).
    const prunedPdfs = withSecureDelete(store.db, () => Number(store.run(`DELETE FROM wa_job_pdfs WHERE NOT EXISTS (SELECT 1 FROM wa_jobs j WHERE j.id = wa_job_pdfs.job_id AND j.state IN (${OPEN_JOB.map(() => "?").join(",")}))`, ...OPEN_JOB).changes) || 0);
    if (prunedPdfs) flushStore();
    // Kabul yazımı düşmüş (disk dolu) ve 5 dakikadır "Gönderiliyor"da kalan iş (tek işçi; istek 15 sn'de biter): açılıştaki kuralla defterden çözülür.
    const stuck = store.all("SELECT * FROM wa_jobs WHERE state = 'sending' AND sending_at < ?", iso(nowMs() - 5 * 60_000));
    if (stuck.length) out.repaired = settleSending(stuck);
    // T6-B1: "Hazırlanıyor"da kalan iş (hazırlık sonrası yazım disk dolu / kilit yüzünden düştü; ileti isteği gitmedi — defter talebi "Gönderiliyor"dan sonra) yalnız
    // açılışta değil bakım turunda da Bekliyor'a döner. Bakım işçi turunun içinde koşar (zamanlayıcı runOnce kilidi; aynı anda iş yürütülmez) → bu anda "Hazırlanıyor"daki
    // iş takılıdır; yine de işçinin şu anki işi ve son 30 sn'de yazılan iş hariç tutulur (yer açılınca en geç bir bakım aralığında — 60 sn — sürer).
    for (const row of store.all("SELECT id FROM wa_jobs WHERE state = 'preparing' AND updated_at < ?", iso(nowMs() - PREPARING_STUCK_MS))) {
      if (row.id === inFlight) continue;
      updateJob(row.id, { state: "pending" });
      out.resetPreparing = (out.resetPreparing || 0) + 1;
    }
    // Bellekteki beklemeler: kapanmış işlerinki silinir.
    for (const id of [...localDefer.keys()]) if (!OPEN_JOB.includes(jobRow(id)?.state)) localDefer.delete(id);
    for (const row of store.all("SELECT id FROM wa_batches WHERE state = 'running'")) finishIfDone(row.id);
    // W9 (plan §3 C): durum bildirimi adresi Meta'ya kayıtlı değilse / ofisin uzaktan adresi değiştiyse / kayıt düştüyse (saatte en çok bir kez) kaydedilir.
    // Salt okunur lisansta kaydedilmez (tünel de kapalı).
    if (writable()) {
      try {
        const hook = await connection.ensureHook?.(hookUrl());
        if (hook && !hook.skipped) out.hook = hook;
      } catch (error) {
        log.warn?.(`WhatsApp durum bildirimi adresi kaydedilemedi: ${error.message}`);
      }
    }
    // 2.5.8: "WhatsApp'ı Bağla" belirteci bitişe 30 gün kala yenilenir (günde en çok bir deneme; gelmediyse yalnız ayar satırı okunur). Lisansa kendisi bakar, hata fırlatmaz.
    const renewal = await connection.renewIfDue?.();
    if (renewal && !renewal.skipped) out.renewal = renewal;
    return out;
  }

  // T1 ayıklaması İş M: taşınan veride (bu defterde açılmamış toplu iş) wamid'in işi — kancanın sahip araması için (lib/whatsapp/hook.mjs movedOwnerOf). Dönüş: { wabaId } | null.
  // İş U6: kabulü deftere yazılamamış (onarım listesindeki) işin wamid'i de — defter onarılana dek imzasız bildirim de tanınır.
  function movedOwnerOfWamid(wamid) {
    if (!wamid) return null;
    const row = store.get("SELECT j.id, b.ledger_id AS ledgerId, b.waba_id AS wabaId FROM wa_jobs j JOIN wa_batches b ON b.id = j.batch_id WHERE j.wamid IN (?, ?) LIMIT 1", ...wamidForms(wamid));
    if (!row?.wabaId) return null;
    return row.ledgerId !== ledger.id || repairList().includes(row.id) ? { wabaId: row.wabaId } : null;
  }
  // İş U4 (dar kontrol 15 b5; geri yükleme yolu): istek sürerken geri yükleme olunca eşzamanlı yanıtı ESKİ örnek işler (defter A7 ile kabulü öğrenir), yeni örneğin satırı
  // "Sonucu Belirsiz" kalır. Bakım turu: satır wamid'siz belirsiz, deneme defterde işin SON denemesi ve kabul edilmiş (eşzamanlı ya da öğrenilen wamid; teslim edilemedi /
  // 131049 değil) → Meta Kabul Etti (wamid, defterdeki kabul anı, hata alanları temiz). Belirsiz satır az; dizinli sorgu (idx_wa_jobs_state).
  function settleUncertainFromLedger() {
    for (const job of store.all("SELECT id, attempt FROM wa_jobs WHERE state = 'uncertain' AND wamid IS NULL")) {
      const attempt = Number(job.attempt);
      // İş V2 (dar kontrol 16 n1; İLKEYLE ilke 3): satırın denemesinin TESLİMİ defterde varsa Teslim Edildi (defterdeki anla) — son deneme olması gerekmez (K1′).
      if (settleDelivered(job.id, attempt)) continue;
      const last = ledger.attempts(job.id).at(-1);
      if (!last || last.attempt !== attempt || ["failed", "released"].includes(last.outcome)) continue;
      const wamid = ledger.acceptedWamid?.(job.id, attempt);
      if (!wamid || store.get("SELECT 1 AS x FROM wa_jobs WHERE wamid = ?", wamid)) continue;
      updateJob(job.id, { state: "accepted", wamid, accepted_at: ledger.acceptanceAt?.(job.id, attempt) || iso(), error_code: null, error_text: "" });
    }
  }
  // İş V2: denemenin teslimi defterde varsa satır Teslim Edildi (delivered_at = defterdeki an; wamid kabul wamid'i). Yeniden açma yok (kapanış durumu), defter yazımı yok
  // (Bu Ay zaten sayılmış — eşgüçlü). Dönüş: yazıldı mı.
  function settleDelivered(jobId, attempt) {
    const at = ledger.deliveryOf?.(jobId, attempt);
    if (!at) return false;
    const wamid = ledger.acceptedWamid?.(jobId, attempt);
    const free = wamid && !store.get("SELECT 1 AS x FROM wa_jobs WHERE wamid = ? AND id <> ?", wamid, jobId);
    updateJob(jobId, { state: "delivered", attempt, ...(free ? { wamid } : {}), accepted_at: ledger.acceptanceAt?.(jobId, attempt) || at, sent_at: at, delivered_at: at, closed_at: iso(), next_at: null, error_code: null, error_text: "" });
    return true;
  }
  // İş W: işin şirket dosyasındaki "Yine de Gönder" kaynak zinciri (inherit_of; taşınan veride defter bağı yoksa da). Defter claim özyineli anyway_links'i ayrıca yürür.
  function sourceChainOf(job) {
    const out = [];
    for (let cur = job?.inherit_of || ""; cur && out.length < 20 && !out.includes(cur); cur = jobRow(cur)?.inherit_of || "") out.push(cur);
    return out;
  }
  // ---------- İş U6: defter onarımı ----------
  function repairList() {
    const raw = parse(store.setting(LEDGER_REPAIR_KEY, ""), []);
    return Array.isArray(raw) ? raw.map(String) : [];
  }
  function addRepair(jobId) {
    const list = repairList();
    if (!list.includes(String(jobId))) store.setSetting(LEDGER_REPAIR_KEY, JSON.stringify([...list, String(jobId)]));
  }
  // İş V3: son onarım denemesi defter KİLİDİNE mi takıldı (ekrandaki neden ve toplu iş nedeni için).
  const repairState = { lock: false };
  /** İş V3 (dar kontrol 16 n5): onarılamadığında önizleme / yeni gönderim nedeni — kilitte kilit notuyla AYNI cümle (Y1). */
  function repairBlock() {
    return repairState.lock
      ? { code: "whatsapp-ledger-locked", message: LOCK_NOTES.ledger }
      : { code: "whatsapp-ledger-repair", message: "WhatsApp gönderim defterine önceki bir iletinin kabulü yazılamadı (disk dolu olabilir); gönderim bekliyor." };
  }
  /**
   * Onarım listesindeki işlerin dosyadaki kabulünü (deneme, wamid, accepted_at) deftere yazar. Dönüş: liste boşaldı mı (boşsa maliyet tek ayar okuması).
   * İş V3: yazmadan ÖNCE defter kısa sınanır (writeLock.guard → probeWritable: busy_timeout kısa, sonra geri alınır; işlem içinde çağrılmaz) — kilitliyse 10 sn
   * beklemeden false (bütün çağıranlar: bakım, talep, önizleme, yeni gönderim).
   */
  function repairPending() {
    const list = repairList();
    repairState.lock = false;
    if (!list.length) return true;
    // İş X3 (dar kontrol 17 f3): işarete BAKILMAZ (kilit kalkınca 30 sn bayat engel olmasın) — her çağrıda doğrudan kısa sınama; kilitliyse işaret konur (işçi turları
    // için P1 davranışı: canWrite işarete bakar).
    const probed = ledger.probeWritable?.();
    if (probed === PROBE_CLOSED) return false;
    if (probed === false) {
      writeLock?.mark(LEDGER_LOCK_KEY);
      repairState.lock = true;
      return false;
    }
    const left = [];
    for (const id of list) {
      const row = jobRow(id);
      const batch = row ? batchRow(row.batch_id) : null;
      if (!row || !row.wamid || !batch) continue; // iş yok (sıfırlama / geri yükleme) ya da wamid'siz: taşınacak kabul yok
      const attempt = Number(row.attempt);
      if (!ledger.attempts(id).some(item => item.attempt === attempt)) continue; // talep bu defterde yok (taşınan veri): taşınan veri kuralı geçer
      if (ledger.outcomeOf?.(id, attempt) || ledger.attemptOfWamid?.(row.wamid)) continue; // zaten yazılmış
      const ok = ledger.outcome({ jobId: id, attempt, outcome: "accepted", wamid: row.wamid, at: row.accepted_at || row.sending_at || iso(), companyId, wabaId: batch.waba_id });
      if (!ok) left.push(id);
    }
    try {
      store.setSetting(LEDGER_REPAIR_KEY, left.length ? JSON.stringify(left) : "");
    } catch (error) {
      log.warn?.(`WhatsApp defter onarım listesi yazılamadı: ${error.message}`);
      return false;
    }
    return left.length === 0;
  }
  // ---------- Durum bildirimleri (W9; lib/whatsapp/hook.mjs) ----------
  /**
   * statuses: Meta'nın statuses[] öğeleri (D0-15). phoneNumberId: bildirimin geldiği numara (metadata). signed: Meta imzası kapıcıda doğrulandı ve istek kapıcının
   * imzasıyla geldi (Yol 2). Yalnız bu şirketin kaydındaki wamid'ler güncellenir; Sonucu Belirsiz iş YALNIZ imzalı bildirim + iş kimliği (biz_opaque_callback_data)
   * eşleşince çözülür (§7a 3); bilinmeyen / imzasız eşleşmeyen olay düşer. Durum yalnız ileri gider (§7a 17–18); yinelenen bildirim etkisizdir.
   */
  /**
   * Dar kontrol 8 DÜŞÜK-1 (P3 "geç teslim sayılır"): Meta Bekletti (131049) ile BIRAKILMIŞ eski denemenin wamid'ine sonradan "delivered" / "read" gelir; iş o arada
   * 2. denemeye geçtiği için (wamid işten silinir) wamid'le bulunamaz. Deneme bu şirketin defterindeyse ve bırakılmışsa (releases) işin durumuna DOKUNULMADAN yalnız defter
   * teslimi (deliveries) yazılır: R3 kişiyi sayar, "Bu Ay" sayacı teslimi görür. Başka şirketin / bilinmeyen / bırakılmamış denemenin wamid'i düşer.
   */
  // ===================================================================================================================================================
  // İş T (dar kontrol 14; KARAR TABLOSU — tasarım notu tasarim-t-248, onaylı): durum bildiriminin işe / denemeye / deftere uygulanması TEK karar adımından (resolveStatus)
  // geçer. Kurallar (ilke + karar metinleri): K0 kilitte 503 (yazım sırasında da); K1 yalnız ileri, teslimden sonra failed yok sayılır, Süresi Doldu'yu geç teslim geçer (P3);
  // K2 bildirim yalnız wamid'in AİT OLDUĞU denemeyi etkiler (eski — 131049 ile bırakılmış — denemenin geç teslimi deftere teslim, L3); K3 satır o denemede sonucunu bilmiyorsa
  // olağan yol (imzalı ve imzasız, S1); K4 satır o denemeyi bilmiyorsa yalnız defter; K5 bağsız: imzalı + iş kimliği → Q yolu, imzasız tanınmaz (P5); K6 accepted_at = o
  // denemenin defterdeki kabul anı; K7 başarılı duruma geçişte hata alanları temizlenir (§7a 32); K8 toparlamanın "uncertain"ı sonraki kabulü yutmaz (defter.outcome).
  // Test: test/whatsapp-t-durum-karar-tablosu-248.test.mjs (tablonun her ulaşılabilir hücresi).
  // ===================================================================================================================================================
  const billableOf = (status, fallback) => (status?.pricing && typeof status.pricing === "object" && "billable" in status.pricing ? status.pricing.billable !== false : fallback);
  // Defter yazımı ZORUNLU (A5): yazılamazsa (kilit, disk dolu) bildirim yarım kalmasın — hata yukarı gider, kanca 503 döner, Meta yeniden dener; yazımlar eşgüçlüdür.
  const ledgerMust = (ok, what) => {
    if (ok) return true;
    throw Object.assign(new Error(`WhatsApp gönderim defterine yazılamadı (${what})`), { code: "WA_LEDGER_WRITE" });
  };
  /**
   * wamid'in defterdeki sahibi (outcomes ya da learned_wamids) BU şirketteyse: { jobId, attempt, wabaId, last, isLast, row, knows }; yoksa null (bağsız / başka şirket).
   * knows = satır sahip denemede ve sonucunu henüz yazmamış (Gönderiliyor / Sonucu Belirsiz, wamid'siz).
   */
  function ledgerOwnerOf(wamid) {
    if (!wamid) return null;
    const owner = ledger.attemptOfWamid?.(wamid);
    if (!owner) return null;
    const owned = ledger.companyOfWamid?.(wamid);
    if (!owned || owned.companyId !== companyId) return null;
    const attempts = ledger.attempts(owner.jobId);
    const last = attempts.at(-1);
    const own = attempts.find(item => item.attempt === owner.attempt) || null;
    const row = jobRow(owner.jobId);
    const isLast = Boolean(last) && last.attempt === owner.attempt;
    const knows = isLast && Boolean(row) && Number(row.attempt) === Number(owner.attempt) && ["sending", "uncertain"].includes(row.state) && !row.wamid;
    return { jobId: owner.jobId, attempt: owner.attempt, wabaId: owned.wabaId, own, last, isLast, row, knows };
  }
  /**
   * KARAR ADIMI: { route, job?, owned? } — "row" (olağan durum makinesi), "old" (eski deneme: L3), "ledger" (yalnız defter), "q4" (imzalı iş kimliği, bağsız wamid),
   * "unknown". Sıra: dosyadaki wamid → defterdeki sahip → imzalı iş kimliği (YALNIZ defter wamid'i bilmiyorsa — A1).
   */
  function resolveStatus(wamid, status, signed) {
    // 2.5.0 W-3: silinen işin wamid'i özetiyle saklanır — iki biçim aranır.
    const fileJob = wamid ? store.get("SELECT * FROM wa_jobs WHERE wamid IN (?, ?)", ...wamidForms(wamid)) : null;
    if (fileJob) return { route: "row", job: fileJob };
    const owned = ledgerOwnerOf(wamid);
    if (owned) {
      if (!owned.isLast) return { route: "old", owned };
      if (owned.knows) return { route: "row", job: owned.row, owned };
      // İş U (K1′): "satır daha yeni denemede" (sahip son denemeyken ulaşılamaz) ayrı yol değil — yalnız defter (D/R sayılır, F kendi denemesine).
      return { route: "ledger", owned };
    }
    if (signed) {
      const opaque = String(status?.biz_opaque_callback_data || "").slice(0, 120);
      const candidate = opaque ? jobRow(opaque) : null;
      // İş U2 (dar kontrol 15 b2; K2 + Q4 "sonucu belli olmayan SON deneme"): aday satır yalnız defterin SON denemesindeyse (ya da defter işi hiç bilmiyorsa — taşınan veri)
      // satır yolu; satır geri yüklemeyle ESKİ denemedeyse bildirim son denemenindir → Q yolu (yalnız defter; satır değişmez).
      if (candidate && ["uncertain", "sending"].includes(candidate.state) && !candidate.wamid) {
        const last = ledger.attempts(opaque).at(-1);
        if (!last || Number(candidate.attempt) === Number(last.attempt)) return { route: "row", job: candidate };
      }
      if (opaque) return { route: "q4" };
    }
    return { route: "unknown" };
  }
  // K2 / L3 + K1′ (İş U "teslim her yolda sayılır"): eski denemenin GEÇ TESLİMİ — kesin aldı (K10:10 / K11:00): deftere O DENEMEYE teslim; satır değişmez. Başka türler etkisiz.
  // 2.5.0 WhatsApp tur 3 (S70 = A): satır (ya da ondan türeyen zincir işi) "Atlandı" ise Teslim Edildi / Okundu olur (settleSkippedChain).
  function applyOldAttempt(owned, status, value, at) {
    if (!["delivered", "read"].includes(value)) return false;
    if (ledger.deliveredAttempt?.(owned.jobId, owned.attempt)) {
      settleSkippedChain(owned.jobId, value, at, { fresh: false, self: true }); // yalnız ileri: bu kuralla Teslim Edildi olmuş iş read ile Okundu
      return false;
    }
    const billable = billableOf(status, owned.row ? owned.row.billable !== 0 : true);
    ledgerMust(ledger.delivered({ jobId: owned.jobId, attempt: owned.attempt, companyId, wabaId: owned.wabaId, billable, at }), "teslim");
    settleSkippedChain(owned.jobId, value, at, { fresh: true, self: true });
    if (owned.row) notify(owned.row.batch_id);
    return true;
  }
  // 2.5.0 WhatsApp tur 3 HIZ (docs/erp/WA-TUR3-TASARIM.md §14; ders 47 — bildirim başına cari okuması yok): "Yine de Gönder" zincirinin KAYNAK kümesi = şirket dosyasında inherit_of'u dolu
  // satırların gösterdiği iş kimlikleri (bütün cariler; tek okuma). Kimlik kümede YOKSA o işi gösteren zincir satırı KESİN yoktur. Küme ÜST KÜME kalır: kurulduğu andaki data_version
  // değişirse (başka bağlantının yazımı) yeniden kurulur; bu bağlantının inherit_of yazımı yalnız createBatch'te — ardından forgetChainSources (test/whatsapp-tur3-hiz-250 kaynak denetimi);
  // işlem İÇİNDE kurulmaz (geri alınabilir yazım saklanmasın); silinen satır kümede kalır (fazla kimlik yalnız tam okumaya döndürür). Bilinmiyorsa (data_version okunamadı) tam okuma.
  let chainSources = null;
  let chainSourcesVersion = null;
  const forgetChainSources = () => {
    chainSources = null;
    chainSourcesVersion = null;
  };
  function mayHaveChain(jobId) {
    let version = null;
    try {
      version = store.get("PRAGMA data_version")?.data_version ?? null;
    } catch {
      version = null;
    }
    if (version === null) return true;
    if (!chainSources || chainSourcesVersion !== version) {
      if (store.inTransaction) return true;
      chainSources = new Set(store.all("SELECT DISTINCT inherit_of AS id FROM wa_jobs WHERE inherit_of <> ''").map(row => String(row.id)));
      chainSourcesVersion = version;
    }
    return chainSources.has(String(jobId));
  }
  /**
   * 2.5.0 WhatsApp tur 3 — KULLANICI KARARI S70 = A (AYNEN: "K1′ genel — Atlandı olmuş işe geç teslim gelirse her Atlandı sırasında "Teslim Edildi" (zincir işin eski belirsiz iletisi;
   * İstemiyor / Şüpheli Alacağı Var nedeniyle atlanan Meta Bekletti işinin 1. iletisi dahil)."; BAŞ MİMAR Y20-3: J10 ile "Daha Önce Gönderildi" olan işin öbür eski denemesine geç teslim de;
   * tasarım docs/erp/WA-TUR3-TASARIM.md §2). X işinin bir denemesine delivered / read tanındı: X'in kendisi (self — satır yolu X'i zaten yürütür) ve X'ten türeyen "Yine de Gönder"
   * zincir işleri (aynı cari, inherit_of; dizinli cari okuması — ders 47) — durumu ATLANDI olan iş, teslim o deneme için YENİYSE (fresh; aynı denemeye yinelenen bildirim yeni teslim
   * değildir — Y20-3) S59 düzeniyle "Teslim Edildi" / "Okundu"; bu kuralla Teslim Edildi olmuş iş (skip_reason izi dolu) read ile Okundu'ya ilerler. Defter YAZILMAZ (teslim kaynağın
   * denemesinde — R3 / Bu Ay aynen); iş gönderime dönmez. İptal / Durduruldu / Başarısız / Süresi Doldu / Sonucu Belirsiz zincir işleri değişmez (Y20-5). Dönüş: değişen iş sayısı.
   */
  function settleSkippedChain(jobId, value, at, { fresh = false, self = false } = {}) {
    if (!["delivered", "read"].includes(value)) return 0;
    // Tur 3 hız (tasarım §14): X'i gösteren zincir satırı KESİN yoksa yürüyüşün ilk katmanı boştur — satır yolunda hiçbir okuma yapılmaz, öbür yollarda yalnız X'in kendisi.
    const chained = mayHaveChain(jobId);
    if (!self && !chained) return 0;
    const root = jobRow(jobId);
    if (!root) return 0;
    const rows = chained ? store.all("SELECT id, batch_id, state, inherit_of, skip_reason, sent_at, delivered_at FROM wa_jobs WHERE account_id = ? AND inherit_of <> ''", root.account_id) : [];
    const targets = self ? [root] : [];
    const seen = new Set([root.id]);
    for (let frontier = [root.id]; frontier.length && seen.size < 200; ) {
      const next = rows.filter(row => frontier.includes(row.inherit_of) && !seen.has(row.id));
      for (const row of next) seen.add(row.id);
      targets.push(...next);
      frontier = next.map(row => row.id);
    }
    let changed = 0;
    const batches = new Set();
    for (const row of targets) {
      let fields = null;
      const fromSkip = row.state === "skipped" && fresh;
      const upgrade = value === "read" && row.state === "delivered" && Boolean(row.skip_reason);
      if (fromSkip && value === "delivered") fields = { state: "delivered", delivered_at: at, sent_at: row.sent_at || at, closed_at: iso(), next_at: null, error_code: null, error_text: "" };
      else if (fromSkip || upgrade) fields = { state: "read", read_at: at, delivered_at: row.delivered_at || at, sent_at: row.sent_at || at, closed_at: iso(), next_at: null, error_code: null, error_text: "" };
      if (!fields) continue;
      updateJob(row.id, fields);
      changed += 1;
      batches.add(row.batch_id);
    }
    for (const id of batches) {
      notify(id);
      finishIfDone(id);
    }
    return changed;
  }
  // K4: satır o denemeyi BİLMİYOR (yok — sıfırlama; geri yüklenmiş / durdurulmuş eski satır) → yalnız defter. D/R → teslim (Süresi Doldu / teslim edilemedi sonrası da — P3;
  // A2); F (131026, 131049 dahil — yeniden deneme yok) → teslim edilemedi, teslimden sonra yok sayılır (§7a 18). İmzalı ve imzasız. Eşgüçlü.
  function applyLedgerOnly(owned, status, value, at) {
    // İş V1: kural defterin tek yardımcısında (kancanın kalıcı açılamama yolu da aynısını çağırır).
    const result = ledger.ledgerOnlyResult({ jobId: owned.jobId, attempt: owned.attempt, companyId, wabaId: owned.wabaId, value, billable: billableOf(status, true), at });
    ledgerMust(result !== "error", value === "failed" ? "teslim edilemedi" : "teslim");
    // 2.5.0 WhatsApp tur 3 (S70 = A): satırı (dosyadaysa) ya da zincir işi "Atlandı" ise Teslim Edildi / Okundu.
    settleSkippedChain(owned.jobId, value, at, { fresh: result === "applied", self: true });
    return result === "applied";
  }
  // K5 / Q4 (dar kontrol 10 DÜŞÜK-4): iş dosyada YOK, wamid defterde BAĞSIZ, İMZALI bildirim + iş kimliği: defterdeki sonucu belli olmayan SON deneme kapatılır (wamid öğrenilir
  // + kabul; D/R → teslim, F → teslim edilemedi). İmzasız bu yolu açmaz (P5).
  function applyQ4(status, wamid, value, at) {
    const jobId = String(status?.biz_opaque_callback_data || "").slice(0, 120);
    if (!jobId || !wamid || !["sent", "delivered", "read", "failed"].includes(value)) return false;
    const owned = ledger.companyOfJob?.(jobId);
    if (!owned || owned.companyId !== companyId || !owned.wabaId) return false;
    const last = ledger.attempts(jobId).at(-1);
    if (!last || (last.outcome && last.outcome !== "uncertain")) return false;
    // İş U2: satır dosyadaysa yalnız daha ESKİ denemedeyken (geri yükleme) Q yolu; satır son denemedeyse satır yolu onun işidir.
    const row = jobRow(jobId);
    if (row && !(Number(row.attempt) < Number(last.attempt))) return false;
    // 2.5.0 W-3: telefonu silinmiş (KVKK / saklama) işin öğrenilen wamid'i özetiyle.
    const learned = ledger.jobAnonymized?.(jobId) || erasedOf(row?.params_json) ? wamidDigest(wamid) : wamid;
    ledgerMust(ledger.learnWamid?.({ jobId, attempt: last.attempt, wamid: learned, at }), "ileti kimliği");
    ledgerMust(ledger.lateAccept({ jobId, attempt: last.attempt, wamid: learned, companyId, wabaId: owned.wabaId, at }), "kabul");
    if (["delivered", "read"].includes(value)) ledgerMust(ledger.delivered({ jobId, attempt: last.attempt, companyId, wabaId: owned.wabaId, billable: billableOf(status, true), at }), "teslim");
    else if (value === "failed" && !ledger.deliveredJob?.(jobId)) ledgerMust(ledger.deliveryFailed({ jobId, attempt: last.attempt, at }), "teslim edilemedi");
    return true;
  }
  function applyStatuses(statuses = [], { phoneNumberId = "", signed = false, via } = {}) {
    const out = { applied: 0, ignored: 0, unknown: 0 };
    // 2.5.0 WhatsApp tur 2 — KULLANICI KARARI S58 = A: işaretle birlikte o anki bağlantı kipi (yalnız değişince yazılır); kip değişince işaret sıfırlanır (connection.mjs).
    const mode = connection.read()?.mode || "";
    // 2.5.0 WhatsApp tur 3 — KULLANICI KARARI S90 = A: işareti YALNIZ şirketin şimdiki kipinin uygulamasının adresinden gelen bildirim koyar (via: kanca adresinin uygulaması —
    // lib/whatsapp/hook.mjs deliver; Yol 1'de uygulama düzeyi adres dahil). Eski yolun geç bildirimi işareti koymaz, durumları aşağıda AYNEN işler (Teslim Edildi). via verilmemiş iç
    // çağrı (araç / test) eskisi gibi.
    if (via === undefined || via === hookAppOf(mode)) {
      if (mode && store.setting(HOOK_SEEN_MODE_KEY, "") !== mode) store.setSetting(HOOK_SEEN_MODE_KEY, mode);
      store.setSetting(HOOK_SEEN_KEY, iso());
    }
    for (const status of Array.isArray(statuses) ? statuses : []) {
      const wamid = String(status?.id || "").slice(0, 200);
      const value = String(status?.status || "").toLowerCase();
      const at = Number.isFinite(Number(status?.timestamp)) && Number(status.timestamp) > 0 ? new Date(Number(status.timestamp) * 1000).toISOString() : iso();
      const resolved = resolveStatus(wamid, status, signed);
      if (resolved.route === "old") {
        if (applyOldAttempt(resolved.owned, status, value, at)) out.applied += 1;
        else out.ignored += 1;
        continue;
      }
      if (resolved.route === "ledger") {
        if (applyLedgerOnly(resolved.owned, status, value, at)) out.applied += 1;
        else out.ignored += 1;
        continue;
      }
      if (resolved.route === "q4") {
        if (applyQ4(status, wamid, value, at)) out.applied += 1;
        else out.unknown += 1;
        continue;
      }
      if (resolved.route === "unknown") {
        out.unknown += 1;
        continue;
      }
      const job = resolved.job;
      // T2 dar kontrol ORTA-2 (K2): wamid'in AİT OLDUĞU deneme defterden okunur — işin şimdiki denemesi değilse (eski denemenin yinelenen bildirimi) işin durumu DEĞİŞMEZ.
      const owner = wamid ? ledger.attemptOfWamid?.(wamid) : null;
      if (owner && (owner.jobId !== job.id || owner.attempt !== job.attempt)) {
        out.ignored += 1;
        continue;
      }
      const batch = batchRow(job.batch_id);
      if (!batch || (phoneNumberId && batch.phone_number_id !== String(phoneNumberId))) {
        out.ignored += 1;
        continue;
      }
      const current = job.state;
      const fields = {};
      let reopenedHere = false; // dar kontrol 2 DÜŞÜK-1: bu bildirim defterde toplu işi yeniden açtı mı (dosya yazımı düşerse telafi)
      const resolving = ["uncertain", "sending"].includes(current);
      // 2.5.0 W-3: içeriği silinmiş işe (KVKK / saklama) gelen geç bildirimin wamid'i ÖZETİYLE yazılır (dosya + defter); kabul / teslim izi aynen.
      const storedWamid = wamid && erasedOf(job.params_json) ? wamidDigest(wamid) : wamid;
      if (resolving && wamid) fields.wamid = storedWamid;
      // K1′ (İş U; ilke 3 "ALDIYSA aynı dönemde elenir"; KARAR 10:10 / 11:00 / P3): TESLİM HER YOLDA SAYILIR — satır bu denemedeyse delivered / read, işin durumu ne olursa
      // olsun (Meta Kabul Etti, Gönderildi, Süresi Doldu, Meta Bekletti [U1: 24 saat sonraki yeniden deneme kalkar], İptal, Durduruldu, Başarısız) Teslim Edildi / Okundu
      // yazar; iş yeniden AÇILMAZ (kapanış durumu; yeniden deneme / kuyruk yok). Yalnız ileri: Okundu'dan sonra teslim, teslimden sonra yinelenen teslim etkisiz.
      if (value === "sent") {
        if (resolving || current === "accepted") Object.assign(fields, { state: "sent", sent_at: at });
      } else if (value === "delivered") {
        if (!["delivered", "read"].includes(current)) Object.assign(fields, { state: "delivered", delivered_at: at, sent_at: job.sent_at || at, closed_at: iso(), next_at: null });
      } else if (value === "read") {
        if (current !== "read") Object.assign(fields, { state: "read", read_at: at, delivered_at: job.delivered_at || at, sent_at: job.sent_at || at, closed_at: iso(), next_at: null });
      } else if (value === "failed") {
        // §7a 18: delivered / read'den SONRA gelen failed yok sayılır.
        if (resolving || ["accepted", "sent", "expired"].includes(current)) {
          const first = Array.isArray(status.errors) ? status.errors[0] : null;
          const code = Number(first?.code);
          const known = Number.isFinite(code) ? classifyMetaCode(code) : null;
          const text = known?.title || String(first?.error_data?.details || first?.message || first?.title || "İleti teslim edilemedi.").slice(0, 300);
          const errorText = Number.isFinite(code) ? `${text} (Meta hata kodu ${code})` : text;
          // T1 B2 (plan §6 W2 + §7a 14): 131049 kancayla da gelir — ilk kez "Meta Bekletti (24 Saat Sonra Yeniden)"; ikinci 131049 Başarısız. Tamamlanmış toplu iş defterde
          // yeniden açılır (ORTA-1); açılamazsa (iptal / geri yükleme / yazılamadı) Başarısız.
          const heldBatch = batchRow(job.batch_id);
          const canHold =
            code === META_D0.ecosystemCode && !job.retry_131049 && (["running", "paused"].includes(heldBatch?.state) || (heldBatch?.state === "done" && (reopenedHere = ledger.reopenBatch(heldBatch.id, companyId, iso()))));
          if (canHold) Object.assign(fields, { state: "held", next_at: iso(nowMs() + DAY_MS), retry_131049: 1, error_code: code, error_text: errorText });
          else Object.assign(fields, { state: "failed", failed_at: at, closed_at: iso(), error_code: Number.isFinite(code) ? code : null, error_text: errorText });
        }
      }
      // K7 (§7a 32; A4): başarılı duruma geçişte önceki denemenin / belirsizliğin hata kodu ve metni kalmaz.
      if (["sent", "delivered", "read"].includes(fields.state)) Object.assign(fields, { error_code: null, error_text: "" });
      if (status?.pricing && typeof status.pricing === "object" && "billable" in status.pricing) fields.billable = status.pricing.billable === false ? 0 : 1;
      const changed = Boolean(fields.state) && fields.state !== current;
      if (!changed && !("billable" in fields && fields.billable !== job.billable)) {
        out.ignored += 1;
        continue;
      }
      // A5: DEFTER ÖNCE (eşgüçlü yazımlar; biri yazılamazsa 503 — dosyaya dokunulmadan), DOSYA SONRA. Dar kontrol 2 ORTA-A: Sonucu Belirsiz denemenin wamid'i O DENEMEYE
      // bağlanır (yinelenen bildirim sonraki denemeye yazılmaz).
      const wabaId = batch.waba_id;
      if (resolving && wamid) ledgerMust(ledger.learnWamid?.({ jobId: job.id, attempt: job.attempt, wamid: storedWamid, at }), "ileti kimliği");
      if (resolving && changed) ledgerMust(ledger.lateAccept({ jobId: job.id, attempt: job.attempt, wamid: fields.wamid || "", companyId, wabaId, at }), "kabul");
      // K6 (R4/Q5; A3): accepted_at = o denemenin defterdeki kabul anı (eşzamanlı kabul > öğrenilen wamid > bildirimin anı).
      if (resolving && ["sent", "delivered", "read"].includes(fields.state)) fields.accepted_at = ledger.acceptanceAt?.(job.id, job.attempt) || at;
      // 2.5.0 WhatsApp tur 3 (S70 = A): bu denemenin teslimi YENİ mi (defter yazımından ÖNCE; zincir işleri yalnız yeni teslimle Atlandı'dan çıkar — Y20-3).
      const freshDelivery = ["delivered", "read"].includes(fields.state) && !ledger.deliveredAttempt?.(job.id, job.attempt);
      if (["delivered", "read"].includes(fields.state)) ledgerMust(ledger.delivered({ jobId: job.id, attempt: job.attempt, companyId, wabaId, billable: fields.billable === undefined ? job.billable !== 0 : fields.billable === 1, at: fields.delivered_at || at }), "teslim");
      if (fields.state === "failed") ledgerMust(ledger.deliveryFailed({ jobId: job.id, attempt: job.attempt, at }), "teslim edilemedi");
      if (fields.state === "held") ledgerMust(ledger.released({ jobId: job.id, attempt: job.attempt, at }), "yeniden deneme izni");
      try {
        // Dar kontrol 2 DÜŞÜK-1: Meta Bekletti + "Tamamlandı" toplu işin yeniden "Sürüyor" olması şirket dosyasında TEK işlemde.
        if (fields.state === "held" && batchRow(job.batch_id)?.state === "done") {
          store.tx(() => {
            updateJob(job.id, fields);
            updateBatch(job.batch_id, { state: "running", finished_at: null });
          });
        } else updateJob(job.id, fields);
      } catch (error) {
        // Telafi: bu bildirim defterde toplu işi yeniden açtıysa defter dosyayla aynı ("Tamamlandı") kalır.
        if (reopenedHere) ledger.stopBatch(job.batch_id, companyId, "done", iso());
        // A5 (K0) + İş U3 (dar kontrol 15 b3): YALNIZ wamid tekil dizini çakışması (olmamalı; başka işin wamid'i) olay olarak düşer. Öbür her hata (kilit, kapalı dosya,
        // salt okunur, disk dolu, G/Ç) yukarı gider → kanca 503 / 500, Meta yeniden dener; defter önce yazıldığı için yineleme tamamlar.
        if (!isUniqueWamidError(error)) throw error;
        log.warn?.(`WhatsApp durum bildirimi yazılamadı (${job.id}): ${error.message}`);
        out.ignored += 1;
        continue;
      }
      out.applied += 1;
      notify(job.batch_id);
      if (fields.state && ["delivered", "read", "failed"].includes(fields.state)) finishIfDone(job.batch_id);
      // 2.5.0 WhatsApp tur 3 (S70 = A): bu işten türeyen "Yine de Gönder" zincir işleri Atlandı ise Teslim Edildi / Okundu (işin kendisi yukarıda).
      if (["delivered", "read"].includes(fields.state)) settleSkippedChain(job.id, fields.state, fields.state === "read" ? fields.read_at || at : fields.delivered_at || at, { fresh: freshDelivery, self: false });
      // 2.5.0 W-3 (S35 / S42): içeriği silinmiş iş 131049 ile "Meta Bekletti"ye düştüyse yeniden denenmez — o anda Atlandı.
      if (fields.state === "held") closeErasedWaiting(job.id);
    }
    return out;
  }

  // ---------- "Bu Ay Gönderilen İleti Sayısı" (§7a 19) ----------
  // = TESLİM edilen (Teslim Edildi + Okundu), ay = teslim zamanı (Türkiye saati), kapsam WABA (makine defteri; geri yüklemede azalmaz). Kendime Deneme sayılmaz.
  function monthStats(month = "") {
    const trNow = new Date(nowMs() + 3 * HOUR).toISOString().slice(0, 7);
    const wanted = /^\d{4}-(0[1-9]|1[0-2])$/.test(String(month)) ? String(month) : trNow;
    const [y, m] = wanted.split("-").map(Number);
    const pad = value => String(value).padStart(2, "0");
    const from = new Date(`${y}-${pad(m)}-01T00:00:00${TR_OFFSET}`).toISOString();
    const to = new Date(`${m === 12 ? y + 1 : y}-${pad(m === 12 ? 1 : m + 1)}-01T00:00:00${TR_OFFSET}`).toISOString();
    const record = connection.read();
    if (!record) return { month: wanted, configured: false, delivered: 0, billable: 0, accepted: 0, approxUsd: 0, unitUsd: UTILITY_USD };
    const result = ledger.monthCounts({ companyId, wabaId: record.wabaId, from, to });
    const usd = value => Math.round(value * UTILITY_USD * 10_000) / 10_000;
    return {
      month: wanted,
      configured: true,
      wabaId: record.wabaId,
      delivered: result.waba.delivered,
      billable: result.waba.billable,
      accepted: result.waba.accepted,
      approxUsd: usd(result.waba.billable),
      unitUsd: UTILITY_USD,
      company: { delivered: result.company.delivered, billable: result.company.billable, accepted: result.company.accepted },
      note: "Teslim edilen ileti sayısıdır (ay: Türkiye saatiyle teslim zamanı; aynı WhatsApp hesabını kullanan bütün şirketler). Yaklaşık ücret ücretli teslim × 0,0009 USD; Meta faturası esastır.",
    };
  }

  // ---------- Ayarlar (bir kez onay, sınır) ----------
  function setAck(user, value) {
    if (value === true) store.setSetting(ACK_KEY, JSON.stringify({ version: ACK_VERSION, text: ACK_TEXT, at: iso(), by: user.id, byName: user.display_name || user.username || "" }), user.id);
    else store.run("DELETE FROM settings WHERE key = ?", ACK_KEY);
    audit(user, "whatsapp.ack", "whatsapp", { ack: value === true, version: ACK_VERSION });
    return ackView();
  }
  const ackView = () => {
    const current = ack();
    return { text: ACK_TEXT, version: ACK_VERSION, acknowledged: Boolean(current), at: current?.at || null, byName: current?.byName || "" };
  };
  function setSending(user, body = {}) {
    // 2.4.9 W-T (KULLANICI KARARI 03.11.2026): teslim süresi değiştirilemez; istek bütünüyle reddedilir (birlikte gelen alan da yazılmaz).
    if (Object.hasOwn(body, "ttlHours")) fail(400, "Teslim süresi Meta'nın varsayılanıdır (30 gün); değiştirilemez.", "whatsapp-invalid", { field: "ttlHours" });
    const next = { ...settings() };
    if (Object.hasOwn(body, "dailyCap")) {
      const cap = body.dailyCap === null || body.dailyCap === "" ? null : Number(body.dailyCap);
      if (cap !== null && (!Number.isInteger(cap) || cap < 1 || cap > 1_000_000)) fail(400, "Günlük sınır 1 ile 1.000.000 arasında tam sayı olmalı (boş = Meta'nın sınırı).", "whatsapp-invalid", { field: "dailyCap" });
      next.dailyCap = cap;
    }
    store.setSetting(SENDING_KEY, JSON.stringify(next), user.id);
    audit(user, "whatsapp.sending.saved", "whatsapp", next);
    return settings();
  }

  // İş P1: arka plan işçisi bu şirkete şimdi yazabilir mi (turun başında; scheduler.mjs) ve kilit işareti (bakım turunda kilit görülünce).
  // İş P2: işaretin konması ve kalkması ekrana canlı olayla bildirilir (liste ve toplu iş ekranı nedeni hemen gösterir / kaldırır). İşçi her turda canWrite'ı çağırır.
  const syncLockNote = () => {
    const kind = writeLock?.isMarked(companyId) ? "company" : writeLock?.isMarked(LEDGER_LOCK_KEY) ? "ledger" : null;
    if (kind === lockShown) return;
    lockShown = kind;
    notify(null, { lock: kind });
  };

  // İş P1 (c2): makine defteri (whatsapp-gonderim.sqlite) de başka süreçte kilitli olabilir — işçi her işte deftere yazar; aynı kısa sınama + işaret (anahtar defter).
  const canWrite = () => {
    const ok = writeLock ? writeLock.guard(companyId, store) && writeLock.guard(LEDGER_LOCK_KEY, ledger) : true;
    syncLockNote();
    return ok;
  };
  const markLocked = () => {
    writeLock?.mark(companyId);
    syncLockNote();
  };
  return { canWrite, markLocked, connected, preview, createBatch, list, detail, pause, resume, cancel, retryFailed, sendAnyway, next, step, recover, maintain, applyStatuses, movedOwnerOfWamid, monthStats, historyOf, setAck, ackView, ack, setSending, settings, judgeTemplate, forgetTemplates, stopForRemoval, eraseAccount, deletedErasable, reapplyRequests, sweepRetention };
}
