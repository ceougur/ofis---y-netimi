// Destek Dosyası (2.5.7 K1): sorun incelemesi için Excel — Program Bilgisi, İşlem Geçmişi, Hata Kaydı. Müşteri adı, telefon, adres, vergi / kimlik no, IBAN, not ve açıklama GİRMEZ; ad yerine
// kayıt numarası yazılır. Bu yüzden alanlar tek tek seçilir (izin yükü ve hata iletisi bütün olarak hiç aktarılmaz). Dosya hiçbir yere gönderilmez, yalnız indirilir.
import os from "node:os";
import { auditLabel } from "./audit-catalog.mjs";
import { EVENT_NO_PREFIX } from "./bank/event-no.mjs";
import { stampOf } from "./audit-log.mjs";
import { parseJson } from "./http.mjs";
import { DEFAULT_SERIES } from "./invoice-math.mjs";
import { buildXlsx } from "./xlsx-write.mjs";

export const SUPPORT_ROWS_MAX = 50_000;
export const SUPPORT_DAYS = 90;
const RECORD_ID = /^[a-z][a-z-]{1,40}-[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;
const LOCAL_IP = /^(?:\d{1,3}(?:\.\d{1,3}){3}|[0-9a-f:]{3,39}|uzak)$/i;
const PLAIN = new Intl.NumberFormat("tr-TR", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const moneyCell = value => PLAIN.format(value);
const when = iso => {
  const { day, time } = stampOf(iso);
  return day ? `${day} ${time.replace(".", ":")}` : "";
};

const MASK = "•••";
/** Programın kendi numara önekleri: fatura serileri (ayarlardaki ve kullanılmış olanlar) ile Banka İşlem No öneki. */
export function ownPrefixes(store) {
  const saved = parseJson(store.setting("invoice.settings", "{}"), {})?.series || {};
  const used = store.all("SELECT DISTINCT series FROM invoices WHERE seq > 0").map(row => row.series);
  const events = store.all("SELECT DISTINCT substr(no, 1, instr(no, '-') - 1) AS prefix FROM fin_events").map(row => row.prefix);
  return { series: new Set([...Object.values(DEFAULT_SERIES), ...Object.values(saved), ...used].filter(Boolean).map(String)), event: new Set([EVENT_NO_PREFIX, ...events].filter(Boolean)) };
}
/**
 * Belge no: programın verdiği numara (kendi serisi + yıl + sıra) olduğu gibi yazılır. Elle yazılan her numarada (çek / senet no, alış faturası no) kutuya ad, telefon ya da kimlik no girilmiş olabilir:
 * harfler, yedi ve daha çok rakam taşıyan numarada rakamlar da gizlenir (ayraçla bölünmüş telefon ve doğum günü dahil). Biçime bakıp "numaraya benziyor" demek yetmez: "AYŞE-101" de benzer.
 */
export function safeDocumentNo(value, own = { series: new Set(), event: new Set() }) {
  const raw = String(value ?? "").trim();
  if (own.series.has(/^([A-Z0-9]{3})20\d{2}\d{9}$/.exec(raw)?.[1]) || own.event.has(/^([A-Z]{2,6})-20\d{2}-\d{6,9}$/.exec(raw)?.[1])) return raw;
  if (raw.replace(/\D/g, "").length >= 7) return MASK;
  return raw.replace(/[^0-9/.\-\s]+/g, MASK).slice(0, 30);
}
// Yalnız veri taşımadığı biçiminden belli olan teknik iletiler (tablo / alan adı ve değişken adı); öbür iletinin metni yazılmaz, yeri (dosya:satır) yeter.
const TECHNICAL = [
  /^(?:UNIQUE|NOT NULL|FOREIGN KEY) constraint failed(?:: \w+\.\w+(?:, \w+\.\w+)*)?$/,
  /^no such (?:table|column): [\w.]+$/,
  /^database (?:or disk is full|is locked|disk image is malformed)$/,
  /^disk I\/O error$/,
  /^Cannot (?:read|set) properties of (?:undefined|null) \((?:reading|setting) '\w{1,40}'\)$/,
  /^[\w.]{1,60} is not (?:a function|defined|iterable)$/,
];
export const technicalText = message => (TECHNICAL.some(pattern => pattern.test(String(message || ""))) ? String(message) : "");
const codeText = value => (/^[A-Za-z][\w.-]{0,59}$/.test(String(value || "")) ? String(value) : "");
const amountOf = payload => {
  const value = payload.payable ?? payload.amount ?? (payload.amountMinor === undefined ? undefined : Number(payload.amountMinor) / 100) ?? (payload.grossMinor === undefined ? undefined : Number(payload.grossMinor) / 100) ?? payload.total;
  return typeof value === "number" && Number.isFinite(value) ? moneyCell(value) : "";
};

/**
 * @param {{ store: object, log: object, from?: string, to?: string, program: Array<[string, string | number]>, now: Date }} input  log: createAuditLog; program: Program Bilgisi satırları
 */
export function buildSupportFile({ store, log, from = "", to = "", program, now }) {
  // Rastgele üretilmiş kimlik olduğu gibi; başka her değer (kayıt anahtarı, dosya / sekme adı) dosya içinde sıra numarası alır.
  const numbers = new Map();
  const recordNo = value => {
    const id = String(value ?? "");
    if (!id) return "";
    if (RECORD_ID.test(id)) return id;
    if (!numbers.has(id)) numbers.set(id, `Kayıt ${String(numbers.size + 1).padStart(5, "0")}`);
    return numbers.get(id);
  };
  const users = new Map(store.all("SELECT id, username, display_name AS name FROM users").map(row => [row.id, row.name || row.username]));
  // Bilinmeyen kullanıcı adıyla denenen girişte yazılan metin (yanlışlıkla parola olabilir) yazılmaz.
  const account = (id, name) => (id === "system" ? "Sistem" : id === "anonymous" ? "Tanınmayan Giriş" : users.get(id) || (id ? name : ""));
  const ipText = ip => (LOCAL_IP.test(String(ip || "")) ? String(ip) : "");
  const own = ownPrefixes(store);
  const history = log.all({ from, to }, SUPPORT_ROWS_MAX);
  const together = log.togetherNotes(history.rows);
  const events = history.rows.map(row => ({
    Zaman: when(row.createdAt),
    "Kullanıcı Hesabı": account(row.actorId, row.actorName),
    Bilgisayar: ipText(row.payload.ip),
    İşlem: auditLabel(row.type, row.payload),
    "Belge No": safeDocumentNo(row.payload.number ?? row.payload.serialNo ?? row.payload.no, own),
    Tutar: amountOf(row.payload),
    "Kayıt Numarası": recordNo(row.entityId),
    "Cari Kayıt Numarası": recordNo(row.payload.accountId),
    "Toplu İşlem": together(row),
  }));
  const range = log.rangeOf({ from, to }, "last_at");
  const errors = store
    .all(`SELECT * FROM error_log WHERE ${range.sql} ORDER BY last_at DESC, rowid DESC`, ...range.args)
    .map(row => ({
      "Son Zaman": when(row.last_at),
      "İlk Zaman": when(row.first_at),
      Adet: String(row.count),
      Tür: row.kind === "refused" ? "Reddedilen Silme" : "Program Hatası",
      "Kullanıcı Hesabı": account(row.actor_id, row.actor_name),
      Bilgisayar: ipText(row.ip),
      İstek: `${row.method} ${row.route}`.trim(),
      Durum: String(row.status || ""),
      "Hata Kodu": codeText(row.code),
      Yer: String(row.place || ""),
      "Teknik İleti": technicalText(row.message),
      "Kayıt Numarası": row.entity_id ? row.entity_id.split("/").map(recordNo).join(" / ") : "",
      Sürüm: String(row.version || ""),
    }));
  const info = [...program, ["İşlem Satırı", history.total], ...(history.total > events.length ? [["Dosyaya Sığmayan İşlem Satırı", history.total - events.length]] : []), ["Hata Kaydı Satırı", errors.length]];
  const sheet = (name, columns, rows) => ({ name, columns, rows });
  const buffer = buildXlsx(
    [
      sheet("Program Bilgisi", ["Bilgi", "Değer"], info.map(([Bilgi, Değer]) => ({ Bilgi, Değer: String(Değer ?? "") }))),
      sheet("İşlem Geçmişi", ["Zaman", "Kullanıcı Hesabı", "Bilgisayar", "İşlem", "Belge No", "Tutar", "Kayıt Numarası", "Cari Kayıt Numarası", "Toplu İşlem"], events),
      sheet("Hata Kaydı", ["Son Zaman", "İlk Zaman", "Adet", "Tür", "Kullanıcı Hesabı", "Bilgisayar", "İstek", "Durum", "Hata Kodu", "Yer", "Teknik İleti", "Kayıt Numarası", "Sürüm"], errors),
    ],
    { title: "Destek Dosyası", now },
  );
  return { buffer, events: events.length, errors: errors.length };
}

/** Program Bilgisi satırları: sürüm, veri sürümü, bilgisayar ve kayıt sayıları (ad ve unvan yok). */
export function programInfo({ store, config, companyCode = "", licenseState = "", from = "", to = "", now }) {
  const count = (table, where = "") => {
    const found = store.get("SELECT 1 AS found FROM sqlite_master WHERE type = 'table' AND name = ?", table);
    return found ? store.get(`SELECT COUNT(*) AS n FROM ${table}${where && ` WHERE ${where}`}`).n : 0;
  };
  const day = iso => (iso ? iso.split("-").reverse().join(".") : "");
  const lastBackup = parseJson(store.setting("backup.lastRestore", "") || "null", null);
  return [
    ["Program Sürümü", config.version || ""],
    ["Veri Sürümü", store.get("PRAGMA user_version").user_version],
    ["Şirket Kodu", companyCode],
    ["Lisans Durumu", licenseState],
    ["Hazırlanma Zamanı", when(now.toISOString())],
    ["Tarih Aralığı", from || to ? `${day(from) || "başlangıç"} – ${day(to) || "bugün"}` : "Tümü"],
    ["Bilgisayarın Saat Dilimi", Intl.DateTimeFormat().resolvedOptions().timeZone || ""],
    ["İşletim Sistemi", `${os.type()} ${os.release()} ${os.arch()}`],
    ["Çalışma Ortamı", process.version],
    ["Son Geri Yükleme", lastBackup?.at ? when(lastBackup.at) : ""],
    ["Kullanıcı", count("users")],
    ["Cari", count("accounts")],
    ["Fatura", count("invoices")],
    ["Teklif ve Sipariş", count("trade_docs")],
    ["Taksit Kartı", count("plans")],
    ["Çek / Senet", count("cheques")],
    ["Stok Ürünü", count("stock_items")],
    ["Kasa Hareketi", count("cash_entries")],
    // Silinen personel kartının sayısı da yazılmaz (KVKK; 2.5.8, S-258-34 = A).
    ["Silinenler", count("trash", "kind <> 'staff'")],
  ];
}
