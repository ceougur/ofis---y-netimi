// Hata Kaydı (2.5.7 K1): beklenmeyen program hatası (500) ve kullanıcıya reddedilen silme şirketin KENDİ veri dosyasına yazılır; yedekle birlikte gelir. En çok 1 MB (eskisi düşer), aynı hata
// yeni satır yerine sayacını artırır. İstek gövdesi, parola ve anahtar yazılmaz. Yazılamazsa (disk dolu, kilitli dosya, açık işlem) sessizce geçilir: asıl işin yanıtı değişmez.
import { createHash, randomUUID } from "node:crypto";
import { REQUEST_TRACE } from "./audit.mjs";
import { systemClock } from "./clock.mjs";
import { HttpError } from "./http.mjs";

export const ERROR_LOG_MAX_BYTES = 1_048_576;
const MESSAGE_MAX = 400;
// Satırın metin dışı yükü (tarihler, sayılar, iki dizin girdisi).
const ROW_OVERHEAD = 260;
const DELETE_ROUTES = new Set(["/api/workspace/deleted", "/api/workspace/sessions/delete", "/api/workspace/dataset/missing", "/api/workspace/invoices/bulk-delete", "/api/workspace/invoices/bulk-cancel", "/api/workspace/invoices/:id/cancel", "/api/companies/:id/reset"]);
const REFUSED = new Set([403, 409, 423]);
// Kullanıcıya "yine de" diye sorulan yanıtlar ret değildir (onaylanınca silme sürer).
const QUESTIONS = new Set(["cash-negative", "stock-negative", "bonds-unmatched", "confirm", "einvoice-local-confirm"]);

/** İstek silme (ya da silme gibi sonuç veren) istek mi? */
export const isDeleteRequest = (method, route) => method === "DELETE" || (method === "POST" && DELETE_ROUTES.has(route));

const SCREENS = [["invoices", "Faturalar"], ["accounts", "Cari"], ["plans", "Taksitler"], ["cheques", "Çek / Senet"], ["stock", "Stok"], ["cash", "Kasa"], ["bank", "Banka"], ["payments", "Tahsilat"], ["documents", "Belgeler"], ["free", "Serbest Sayfalar"], ["report-center", "Rapor Merkezi"], ["overview", "Finans Raporları"], ["ledger", "Ana Defter"], ["tax", "Vergi"], ["whatsapp", "WhatsApp"], ["staff", "Personel Özlük"], ["sessions", "Sayfalar"], ["dataset", "Tablo"], ["deleted", "Tablo"], ["notes", "Kayıt Kartı"], ["phones", "Kayıt Kartı"], ["liens", "Kayıt Kartı"]];
/** İsteğin ekrandaki yeri ("/api/workspace/invoices/:id" → "Faturalar"); bilinmiyorsa "Program". */
export function screenOf(route) {
  const [, area = "", first = ""] = /^\/api\/(\w+)\/?([\w-]*)/.exec(String(route || "")) || [];
  if (area === "admin" || area === "companies") return "Yönetim";
  return SCREENS.find(([key]) => key === first)?.[1] || "Program";
}

/** İletide geçebilecek parola, anahtar, belirteç ve istek parçası gizlenir; satır sonları tek boşluk. */
export function scrubMessage(message) {
  return String(message ?? "")
    .replace(/\s+/g, " ")
    .replace(/((?:parola|şifre|sifre|password|passwd|secret|token|belirteç|api[-_ ]?key|anahtar[ıi]?|authorization|cookie)["']?\s*[:=]\s*)("[^"]*"|'[^']*'|[^\s,;}]+(?: [A-Za-z0-9._~+/=-]{16,})?)/giu, "$1•••")
    .replace(/\bBearer\s+\S+/gi, "Bearer •••")
    .replace(/(Unexpected (?:token|end|non-whitespace)[^,]*),.*$/i, "$1")
    .replace(/[A-Za-z0-9_~+/=-]{32,}/g, value => (/^[0-9a-f-]{36}$/i.test(value) || !/\d/.test(value) ? value : "•••"))
    .trim()
    .slice(0, MESSAGE_MAX);
}

/** Hatanın programdaki yeri: yığının sunucu dosyaları ("routes/invoices.mjs:4810"), en çok `count`. Yığının iletisi alınmaz. */
export function placeOf(error, count = 4) {
  const out = [];
  for (const line of String(error?.stack || "").split("\n")) {
    const found = /^\s+at .*[\\/]server[\\/]([\w\\/.-]+\.mjs):(\d+)/.exec(line);
    if (found) out.push(`${found[1].replace(/\\/g, "/")}:${found[2]}`);
    if (out.length >= count) break;
  }
  return out.join(" < ");
}

const plain = message => message.replace(/[0-9a-f]{8}-[0-9a-f-]{27}/gi, "*").replace(/\d+/g, "#");
const hashOf = parts => createHash("sha256").update(parts.join("\u0000")).digest("hex").slice(0, 24);

export function createErrorLog(store, { now = systemClock, canWrite = () => true, version = "", maxBytes = ERROR_LOG_MAX_BYTES } = {}) {
  let ready = null;
  const hasTable = () => (ready ??= Boolean(store.get("SELECT 1 AS found FROM sqlite_master WHERE type = 'table' AND name = 'error_log'")));

  function write(row) {
    const at = now().toISOString();
    const found = store.get("SELECT id FROM error_log WHERE sig = ?", row.sig);
    if (found) {
      store.run("UPDATE error_log SET count = count + 1, last_at = ?, actor_id = ?, actor_name = ?, ip = ?, message = ?, version = ? WHERE id = ?", at, row.actorId, row.actorName, row.ip, row.message, version, found.id);
      return;
    }
    const bytes = ROW_OVERHEAD + Buffer.byteLength([row.sig, row.actorId, row.actorName, row.ip, row.route, row.code, row.message, row.place, row.entityId].join(""));
    store.run(
      "INSERT INTO error_log (id, sig, kind, first_at, last_at, count, actor_id, actor_name, ip, method, route, status, code, message, place, entity_id, version, bytes) VALUES (?, ?, ?, ?, ?, 1, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)",
      `error-${randomUUID()}`, row.sig, row.kind, at, at, row.actorId, row.actorName, row.ip, row.method, row.route, row.status, row.code, row.message, row.place, row.entityId, version, bytes,
    );
    let total = store.get("SELECT COALESCE(SUM(bytes), 0) AS n FROM error_log").n;
    if (total <= maxBytes) return;
    // Yeni yazılan satır en yenidir; son satıra dokunulmaz.
    for (const old of store.all("SELECT id, bytes FROM error_log WHERE sig <> ? ORDER BY last_at, rowid", row.sig)) {
      store.run("DELETE FROM error_log WHERE id = ?", old.id);
      total -= old.bytes;
      if (total <= maxBytes) break;
    }
  }

  /**
   * @param {unknown} error
   * @param {{ user?: object | null, method?: string, route?: string, entity?: string }} request  gövde ve sorgu metni bilerek yok
   * @returns {boolean} yazıldı mı
   */
  function record(error, { user = null, method = "", route = "", entity = "" } = {}) {
    try {
      const refused = error instanceof HttpError && error.status < 500;
      if (refused && (!isDeleteRequest(method, route) || !REFUSED.has(error.status) || QUESTIONS.has(error.extra?.code))) return false;
      if (!canWrite() || store.inTransaction || !hasTable()) return false;
      // Kilitli dosyada kullanıcı isteği bir kez daha 10 sn beklemesin.
      if (store.probeWritable(50) === false) return false;
      const message = scrubMessage(error?.message || error);
      const code = String(error?.extra?.code || error?.code || (refused ? "" : error?.name) || "").slice(0, 80);
      const actorId = String(user?.id || "");
      const entityId = String(entity || "").slice(0, 200);
      const place = placeOf(error, refused ? 1 : 4);
      const kind = refused ? "refused" : "error";
      const row = {
        kind, method, route: String(route || "").slice(0, 200), code, message, place, entityId, actorId,
        actorName: String(user?.display_name || user?.name || ""),
        ip: String(user?.[REQUEST_TRACE]?.ip || ""),
        status: error instanceof HttpError ? error.status : 500,
        // Ret kişiye ve belgeye göre ayrılır (kim neyi silmek istedi); program hatası yere ve iletinin sayısız hâline göre.
        sig: refused ? hashOf([kind, method, route, code, message, actorId, entityId]) : hashOf([kind, method, route, code, plain(message), place]),
      };
      store.tx(() => write(row));
      return true;
    } catch {
      return false;
    }
  }
  return { record };
}
