// SQLite bağlantısı ve küçük sorgu yardımcıları (node:sqlite, bağımlılıksız).
import { existsSync, readdirSync, renameSync } from "node:fs";
import path from "node:path";
import { DatabaseSync } from "node:sqlite";

// Kullanıcı isteklerinin yazımları kilitli dosyada bu kadar bekler (sonra SQLITE_BUSY). Arka plan işleri kısa sınamayla atlar (probeWritable; İş P1).
export const BUSY_TIMEOUT_MS = 10_000;
// openDatabase'in açılış PRAGMA'ları (journal_mode / synchronous) kilitli ya da kurtarılan dosyada bu kadar bekler (2.5.0; aşağıda).
export const OPEN_BUSY_TIMEOUT_MS = 2_000;

export function openDatabase(dbPath, { readOnly = false } = {}) {
  const db = readOnly ? new DatabaseSync(dbPath, { readOnly: true }) : new DatabaseSync(dbPath);
  try {
    // 2.5.0 (CI #1007 Windows): bekleme süresi İLK ayar. journal_mode PRAGMA'sı dosyayı okur (kilit + WAL kurtarması); süre ayarlanmadan
    // koşunca başka bağlantı kilit tutarken ya da WAL'ı kurtarırken (çökme sonrası / taze -shm ile eşzamanlı ilk açılış) beklemeden
    // SQLITE_BUSY / SQLITE_BUSY_RECOVERY (261) ile düşüyordu. Açılışta kısa süre (OPEN_BUSY_TIMEOUT_MS): kurtarma ve başka bağlantının
    // kapanış denetim noktası milisaniyeler sürer; dosyayı başka program özel kilitle tutuyorsa şirket isteği (senkron açılış, olay döngüsü
    // kilitli) 10 sn değil bu kadar bekleyip 503 alır. Açılış bitince kullanıcı yazımlarının süresi (BUSY_TIMEOUT_MS).
    db.exec(`PRAGMA busy_timeout = ${OPEN_BUSY_TIMEOUT_MS};`);
    // WAL + synchronous FULL (v2.0.6): her COMMIT diske işlenir; elektrik kesilse de tamamlanmış işlem kaybolmaz, yarım
    // işlem kalmaz (geri alınır). Yerel ofis programında yazma sıklığı düşük; güvenlik hız maliyetine değer.
    if (!readOnly) db.exec("PRAGMA journal_mode = WAL; PRAGMA synchronous = FULL;");
    db.exec(`PRAGMA foreign_keys = ON; PRAGMA busy_timeout = ${BUSY_TIMEOUT_MS};`);
  } catch (error) {
    // 2.4.8 (CI #944 Windows): bozuk dosyada (SQLITE_NOTADB) PRAGMA düşerse bağlantı kapatılır; yoksa dosya süreç kapanana kadar açık
    // kalır — Windows'ta bozuk şirket dosyası silinemez / geri yüklemede değiştirilemez, her yeniden açma denemesi bir tutamak daha sızdırır.
    try {
      db.close();
    } catch {
      // kapatma hatası asıl hatayı ezmez (ders 21)
    }
    throw error;
  }
  return db;
}

/** Dosya başka bağlantıca kilitli (SQLITE_BUSY / SQLITE_LOCKED; busy_timeout dolduktan sonra) mi — 2.4.8 İş N (WhatsApp işçisi aynı turda yeniden yazmaz). */
/**
 * 2.4.8 İş P1: bağlantının dosyası şimdi yazılabilir mi — SENKRON kısa sınama (busy_timeout ms; BEGIN IMMEDIATE + ROLLBACK); busy_timeout finally'de BUSY_TIMEOUT_MS'e
 * geri alınır. Şirket dosyası (store.probeWritable) ve WhatsApp makine defteri (lib/whatsapp/defter.mjs) aynı yardımcıyı kullanır. Dönüş: true | false (kilitli) |
 * PROBE_CLOSED (bağlantı kapalı: şirket kapandı / silindi / geri yükleniyor — kilit DEĞİL; yazılmaz, işaret konmaz) | null (bilinmiyor: işlem içindeyken sınanmaz,
 * başka hata). İş R1: kapalı bağlantıda ASLA fırlatmaz (kapanan şirketin zamanlayıcısı süreci çökertiyordu).
 */
export const PROBE_CLOSED = "closed";
const isClosedError = error => error?.code === "ERR_INVALID_STATE";
export function probeWritableDb(db, ms = 150) {
  try {
    if (db.isOpen === false) return PROBE_CLOSED;
    if (db.isTransaction) return null;
  } catch (error) {
    return isClosedError(error) ? PROBE_CLOSED : null;
  }
  try {
    db.exec(`PRAGMA busy_timeout = ${Math.max(0, Math.floor(ms))}`);
    db.exec("BEGIN IMMEDIATE");
    db.exec("ROLLBACK");
    return true;
  } catch (error) {
    if (isClosedError(error)) return PROBE_CLOSED;
    return isLockError(error) ? false : null;
  } finally {
    try {
      if (db.isTransaction) db.exec("ROLLBACK");
    } catch {
      // açık işlem kalmadı (ya da bağlantı kapalı)
    }
    try {
      db.exec(`PRAGMA busy_timeout = ${BUSY_TIMEOUT_MS}`);
    } catch {
      // bağlantı kapalı: geri alınacak ayar yok
    }
  }
}
export const isLockError = error => /database is locked|database table is locked|SQLITE_BUSY|SQLITE_LOCKED/i.test(`${error?.code || ""} ${error?.message || ""}`) || [5, 6].includes(Number(error?.errcode) & 0xff);

/** Hata disk dolduğu için mi (SQLite'ın iletisi / kodu ya da işletim sisteminin ENOSPC'si). */
export const isDiskFull = error => error?.code === "SQLITE_FULL" || (Number(error?.errcode) & 0xff) === 13 || /disk is full|ENOSPC/i.test(`${error?.code || ""} ${error?.message || ""}`);
/** 2.5.7 B15: kaydı engelleyen iki bilinen nedenin kullanıcıya giden cümlesi (disk dolu, dosya uzun süre kilitli); başka hatada null. write: istek yazma isteği mi. */
export function storageFailure(error, { write = true } = {}) {
  const done = write ? "işlem kaydedilmedi" : "işlem yapılamadı";
  if (isDiskFull(error)) return { code: "disk-full", message: `Sunucu bilgisayarın diskinde yer kalmadı; ${done}. Diskte yer açıp yeniden deneyin.` };
  if (isLockError(error)) return { code: "db-busy", message: `Şirketin veri dosyası şu anda başka bir işlem ya da program tarafından kullanılıyor; ${done}. Birkaç saniye sonra yeniden deneyin.` };
  return null;
}

/** 2.5.8 (S-258-23 = A): dosyanın KENDİSİ bozuk (SQLITE_CORRUPT 11, SQLITE_NOTADB 26). Kilit, izin ve dolu disk bozukluk değildir. */
export const isBrokenFile = error => [11, 26].includes((Number(error?.errcode) || 0) & 0xff);
/** Bozuk sayfa açılışta görünmez, okunduğu anda (arka planda) programı düşürürdü: bütün sayfalar açılışta bakılır (100.000 iletilik kayıtta 0,1 sn). */
export function assertSoundFile(db) {
  const result = db.prepare("PRAGMA quick_check(1)").get()?.quick_check;
  if (result !== "ok") throw Object.assign(new Error(`dosya bozuk: ${result}`), { errcode: 11 });
}
/** Bozuk (kapalı) dosyayı yanındaki -wal / -shm ile ".bozuk-<an>" adıyla saklar; yeni ad döner (dosya yoksa ""). Yarıda düşerse adlar geri alınır: sahipsiz kalan -wal yeni dosyaya karışmaz. */
export function setAsideDatabase(file) {
  const aside = `${file}.bozuk-${new Date().toISOString().replace(/[:.]/g, "-")}`;
  const moved = [];
  try {
    for (const tail of ["-wal", "-shm", ""]) {
      if (!existsSync(file + tail)) continue;
      renameSync(file + tail, aside + tail);
      moved.push(tail);
    }
  } catch (error) {
    for (const tail of moved) renameSync(aside + tail, file + tail);
    throw error;
  }
  return moved.includes("") ? path.basename(aside) : "";
}
/** setAsideDatabase'in sakladığı dosyalar (-wal / -shm dahil): [{ path, at }]; at = saklandığı an (ISO), adından okunamazsa "". */
export function setAsideFiles(file) {
  const [dir, prefix] = [path.dirname(file), `${path.basename(file)}.bozuk-`];
  return readdirSync(dir).filter(name => name.startsWith(prefix)).map(name => {
    const at = /^(\d{4}-\d\d-\d\dT\d\d)-(\d\d)-(\d\d)-(\d{3}Z)/.exec(name.slice(prefix.length));
    return { path: path.join(dir, name), at: at ? `${at[1]}:${at[2]}:${at[3]}.${at[4]}` : "" };
  });
}

export function createStore(db) {
  const cache = new Map();
  const prepare = sql => {
    let statement = cache.get(sql);
    if (!statement) {
      statement = db.prepare(sql);
      cache.set(sql, statement);
    }
    return statement;
  };
  let depth = 0;
  // v2.0.13 — mutabakat kapısı: para taşıyan tablolara yazan her işlem, en dış COMMIT'ten hemen önce kayıtlı
  // denetimlerden (store.addCommitGuard) geçer; denetim hata fırlatırsa işlem ROLLBACK edilir (yarım/sapmalı kayıt
  // diske hiç yazılmaz). İşlem dışında (tek satır) yapılan para yazımı da kendiliğinden bir işleme alınır.
  // v2.1.0 (§5.5): banka çekirdeği tabloları da para taşır (işlem başlığı, banka fişi, hesap ve POS kartı, POS satışı ve valör
  // takvimi, bankaya tahsile verilen çek). Kur, tatil, ekstre, eşleşme, plan, iş kuyruğu ve istek kimliği kapı dışında.
  const FINANCIAL = new Set(["payments", "cash_entries", "accounts", "account_entries", "plans", "plan_items", "plan_entries", "stock_items", "stock_moves", "cheques", "cheque_events",
    "fin_events", "bank_lines", "bank_accounts", "pos_terminals", "pos_sales", "pos_items", "cheque_collections",
    // 2.3.0 İz 1: şüpheli alacak kayıtları ve karşılıkları (128/129; lib/bank/doubtful.mjs) — para dışı ama yevmiyeyi değiştirir, kapıdan geçer.
    "doubtful_receivables", "doubtful_provisions",
    // 2.5.0 Ç2: saklanan fiş defteri (lib/ledger-vouchers.mjs) — yevmiyeye satır yazar; her yazım tam kapıdan geçer (integrity-scope FULL_TABLES). Fatura ve KDV mahsubu
    // tabloları (invoices, vat_offsets) bilerek eklenmedi: 2.0.15'ten beri BİLİNEN SINIR, ayrı iş (docs/erp/C2-FIS-DEFTERI-TASARIM.md §5).
    "ledger_vouchers", "ledger_voucher_lines"]);
  const WRITE = /^\s*(?:INSERT(?:\s+OR\s+\w+)?\s+INTO|UPDATE(?:\s+OR\s+\w+)?|DELETE\s+FROM|REPLACE\s+INTO)\s+["`]?(\w+)/i;
  const guards = [];
  // v2.0.22 (yük ölçümü): carinin yalnız BİLGİ kolonlarına (ad, telefon, adres, not, grup, ek alan, vergi bilgisi…) yazan
  // UPDATE para defterini değiştirmez — Ana Defter ve mutabakat carinin yalnız id, type (120/320/336) ve deleted_at
  // kolonlarını okur. Bu yazım mutabakat kapısını (her yazmada bütün defterin yeniden denetimi) tetiklemez. Beyaz liste:
  // listede olmayan kolon (type, status, deleted_at…) ya da çözülemeyen SET ifadesi yine finansal sayılır.
  const INFO_COLUMNS = {
    accounts: new Set(["ref_no", "name", "phone", "email", "address", "registered_on", "group_id", "subgroup_id", "note", "fields_json", "case_key", "case_source", "case_title", "updated_by", "updated_at",
      "tax_no", "tax_office", "mersis_no", "trade_registry", "party_kind", "first_name", "family_name", "city", "district", "postal_code", "country", "website", "iban", "due_days", "e_invoice", "e_alias", "e_profile",
      // 2.4.8 W2: "WhatsApp Mesajı İstemiyor" (toplu WhatsApp gönderiminden çıkarır; defteri değiştirmez).
      "wa_opt_out",
      // 2.5.5 (S-PG-1): "Bu caride hep işaretli gelsin" — Ödeme formunun varsayılan gider türü (defteri değiştirmez).
      "expense_default"]),
    // v2.1.0 (§5.5): işlem başlığının açıklaması ve karşı taraf metni; hesap ve POS kartlarının adı, banka bilgisi, sırası.
    fin_events: new Set(["description", "reference", "counter_name", "counter_iban", "channel", "updated_by", "updated_at"]),
    // v2.2.0 (İz 2): hesabın kullanım işaretleri, kartın bağlı bankası ve son 4 hanesi de bilgi alanıdır (yevmiyeyi değiştirmez).
    bank_accounts: new Set(["name", "bank_name", "iban", "account_no", "branch_name", "branch_code", "swift", "holder", "description", "position", "statement_template_json", "statement_day", "due_day", "show_on_invoice", "integration", "parent_id", "card_last4", "use_card", "use_cheque", "use_note", "use_pos", "updated_by", "updated_at"]),
    pos_terminals: new Set(["name", "merchant_no", "terminal_no", "description", "updated_by", "updated_at"]),
  };
  const SET_CLAUSE = /^\s*UPDATE\s+["`]?\w+["`]?\s+SET\s+([\s\S]+?)\s+WHERE\s/i;
  const infoOnly = (table, sql) => {
    const allowed = INFO_COLUMNS[table];
    if (!allowed) return false;
    const match = SET_CLAUSE.exec(sql);
    if (!match) return false;
    const parts = match[1].split(",");
    return parts.length > 0 && parts.every(part => /^\s*["`]?\w+["`]?\s*=\s*\?\s*$/.test(part) && allowed.has(part.split("=")[0].replace(/["`\s]/g, "").toLowerCase()));
  };
  let touched = new Set();
  // Ham yazım kapsamı (v2.1.0; plan §3.3/c): göç, şirket sıfırlaması ve açılış onarımı para tablolarına bank.post dışından yazar;
  // store.raw(gerekçe, fn) bu yazımları gerekçesiyle işaretler.
  const rawScope = [];
  const writesTo = sql => {
    const match = WRITE.exec(sql);
    return match ? match[1].toLowerCase() : "";
  };
  // ---------- K6: para yazımı denetimi (v2.1.0; plan §3.3/b-c) ----------
  // policy (app kurar; lib/bank/post.mjs moneyPolicy): para tabloları, "para satırı" koşulu (lib/bank/money-lines.mjs, moneyLines'ın
  // 9 kaynağı), para alanı olmayan kolonlar ve ihlal işleyicisi. Kurulu değilse (göç kopyaları, araçlar) hiçbir denetim yok.
  //   (b) money:event — en dış işlemin başında kaynak tablolarının MAX(rowid) işareti alınır; bu işlemde eklenen (işaretten sonra ya da
  //       store.run'ın yazdığı rowid) ve para alanı değiştirilen satırlardan para satırı koşulunu sağlayıp event_id'si boş olan COMMIT'te
  //       ihlaldir.
  //   (c) money:raw — bank.post bağlamı ve store.raw kapsamı dışında para tablosuna UPDATE/DELETE (yalnız para alanı olmayan kolonlara
  //       UPDATE hariç) ihlaldir.
  // İhlaller kapı denetimlerinden SONRA, COMMIT'ten hemen önce işleyiciye verilir: test kipinde hata (ROLLBACK), üretimde günlük (iş
  // durmaz). bank.post bağlamındaki UPDATE/DELETE'in etkilediği işlem başlıkları bank.post'a bildirilir (kopya yenilenir, boşalan olay
  // iptal olur).
  let policy = null;
  // Son en dış işlemin kapı süreleri (ms): K6 işaretleri, mutabakat kapısı, K6 money:event denetimi (§3.11 ölçümü; store.lastTx).
  let txStats = { marksMs: 0, guardMs: 0, moneyMs: 0 };
  const posts = [];
  let money = null;
  let touchedEvents = new Set();
  const parsedWrites = new Map();
  // UPDATE/DELETE metnini çözer: fiil, SET kolonları, SET içindeki parametre sayısı, WHERE metni (en dış düzeyde).
  function parseWrite(sql) {
    let parsed = parsedWrites.get(sql);
    if (parsed) return parsed;
    const verb = /^\s*(\w+)/.exec(sql)[1].toUpperCase();
    const topLevel = (text, word, from = 0) => {
      let depth = 0;
      let quote = "";
      for (let k = from; k < text.length; k += 1) {
        const ch = text[k];
        if (quote) {
          if (ch === quote) quote = "";
        } else if (ch === "'" || ch === '"') quote = ch;
        else if (ch === "(") depth += 1;
        else if (ch === ")") depth -= 1;
        else if (depth === 0 && /\s/.test(text[k - 1] || " ") && text.slice(k, k + word.length).toUpperCase() === word && !/\w/.test(text[k + word.length] || "")) return k;
      }
      return -1;
    };
    const whereAt = topLevel(sql, "WHERE");
    const where = whereAt >= 0 ? sql.slice(whereAt + 5) : "";
    let set = [];
    let setParams = 0;
    if (verb === "UPDATE") {
      const setAt = topLevel(sql, "SET");
      const clause = sql.slice(setAt + 3, whereAt >= 0 ? whereAt : sql.length);
      const parts = [];
      let depth = 0;
      let start = 0;
      for (let k = 0; k < clause.length; k += 1) {
        if (clause[k] === "(") depth += 1;
        else if (clause[k] === ")") depth -= 1;
        else if (clause[k] === "," && depth === 0) {
          parts.push(clause.slice(start, k));
          start = k + 1;
        }
      }
      parts.push(clause.slice(start));
      set = parts.map(part => (/^\s*["`]?(\w+)["`]?\s*=/.exec(part)?.[1] || "?").toLowerCase());
      setParams = (clause.match(/\?/g) || []).length;
    }
    parsed = { verb, set, setParams, where };
    parsedWrites.set(sql, parsed);
    return parsed;
  }
  const freshMoney = () => ({ marks: new Map(), written: new Map(), violations: [] });
  const noteRows = (table, rowids) => {
    if (!money || !rowids.length) return;
    if (!money.written.has(table)) money.written.set(table, new Set());
    const set = money.written.get(table);
    for (const rowid of rowids) set.add(Number(rowid));
  };
  function beforeLedgerWrite(table, sql, args, before = null) {
    const parsed = parseWrite(sql);
    if (rawScope.length) return;
    if (parsed.verb === "INSERT" || parsed.verb === "REPLACE") {
      // Gözden geçirme B1 (Aşama 2): INSERT OR REPLACE / REPLACE INTO / ON CONFLICT DO UPDATE çakışan satırı (ve olayını) sessizce siler ya da
      // düzeltir — UPDATE/DELETE gibi (c) kapsamındadır: bank.post bağlamı ve store.raw dışında money-raw.
      if (!posts.length && UPSERT.test(sql)) money?.violations.push({ code: "money-raw", table, sql: sql.replace(/\s+/g, " ").trim().slice(0, 200) });
      return;
    }
    if (parsed.verb === "UPDATE" && parsed.set.length && parsed.set.every(column => policy.free[table]?.has(column))) return;
    if (!posts.length) money?.violations.push({ code: "money-raw", table, sql: sql.replace(/\s+/g, " ").trim().slice(0, 200) });
    if (!policy.sources.has(table) || table === "bank_lines") return;
    const rows = before ? before.map(row => ({ r: row.__rowid, e: row.event_id, f: row.fin_ref })) : store.all(`SELECT rowid AS r, event_id AS e, COALESCE(fin_ref, '') AS f FROM ${table}${parsed.where ? ` WHERE ${parsed.where}` : ""}`, ...args.slice(parsed.setParams));
    if (parsed.verb === "UPDATE") noteRows(table, rows.map(row => row.r));
    if (posts.length) {
      posts.at(-1).affected(rows.map(row => row.e).filter(Boolean));
      // GG2 (K4, plan §9.2/4): banka hesabına bağlı (fin_ref dolu) satır düzeltiliyor ya da siliniyor — bank.post yazımdan sonra yetkiyi ve
      // bağın yolla uyumunu denetler (önceki hâl bu andaki satırdır).
      const bound = rows.filter(row => row.f).map(row => row.r);
      if (bound.length) posts.at(-1).bound?.(table, bound);
      // Yargıç Y1 (2.1.0): hesabı atanmamış satırın önceki hâli de (Devir Kapanışı / eski bakiye aktarımı havuzu; bank.post yalnız etkin bir
      // aktarım varsa saklar).
      const loose = rows.filter(row => !row.f).map(row => row.r);
      if (loose.length) posts.at(-1).loose?.(table, loose);
    }
  }
  // ---------- Kapı kapsamı (v2.1.0, §3.11 kararı; lib/integrity.mjs "dokunulan varlıklar") ----------
  // En dış işlemde para tablolarına ve fatura tablolarına yazılan satırlar: eklenen/düzeltilen satırların rowid'i (COMMIT'te güncel hâli
  // okunur) ve UPDATE/DELETE'ten ÖNCEKİ hâli (bütün kolonlar). Kapı yalnız bu satırların dokunduğu varlıkları (cari, kart, çek, fatura,
  // ürün, para satırı) denetler. Çözülemeyen yazım (SQL ayrıştırılamadı, upsert/REPLACE) "unknown" işaretlenir: kapı tam denetime döner.
  // Kayıtlı yazımların değişen satır sayısı (tracked) SQLite'ın total_changes()'ıyla karşılaştırılır: store dışından (aynı bağlantıda
  // db.prepare/db.exec) yazım olduysa kapı bunu görür ve tam denetime döner; başka bağlantının yazımı PRAGMA data_version'dan görünür.
  const SCOPE_TABLES = new Set([...FINANCIAL, "invoices", "invoice_lines", "invoice_offsets"]);
  let scope = null;
  let trackedChanges = 0;
  // 2.5.0 Ç5-K tur 2 (dar kontrol DÜŞÜK-1): inserted = bu işlemde EKLENEN satırların rowid'i; born = önceki hâli (before) bu işlemde eklenmiş satırın hâli olan
  // rowid'ler (işlem ÖNCESİ hâl değil — lib/cash-opening.mjs "önceki hâl" eşlemesi bunları saymaz). Kesin iz: önceden cash-opening "son COMMIT'teki en büyük rowid"
  // sezgisiyle buluyordu; başka bağlantı yazınca (data_version) sezgi kabul yönünde kapanıyordu. Birleşik tur 6 (DK-D2T3 DÜŞÜK-1): rowid'i işlem başındaki en büyük
  // rowid'den büyük olan önceki hâl de born (store dışından eklenmiş satır; işaret K6'nın BEGIN'de okuduğu money.marks — para kaynağı tabloları).
  const freshScope = () => ({ rows: new Map(), before: new Map(), inserted: new Map(), born: new Map(), unknown: "" });
  const setIn = (map, table) => {
    if (!map.has(table)) map.set(table, new Set());
    return map.get(table);
  };
  const scopeRows = table => setIn(scope.rows, table);
  const UPSERT = /\bOR\s+REPLACE\b|^\s*REPLACE\s+INTO|\bON\s+CONFLICT\b/i;
  function readBefore(table, sql, args) {
    let parsed;
    try {
      parsed = parseWrite(sql);
    } catch {
      scope.unknown ||= `${table}: yazım çözülemedi`;
      return null;
    }
    if (parsed.verb === "INSERT" || parsed.verb === "REPLACE") {
      if (UPSERT.test(sql)) scope.unknown ||= `${table}: upsert`;
      return null;
    }
    if (parsed.verb !== "UPDATE" && parsed.verb !== "DELETE") {
      scope.unknown ||= `${table}: ${parsed.verb}`;
      return null;
    }
    try {
      const rows = store.all(`SELECT rowid AS __rowid, * FROM ${table}${parsed.where ? ` WHERE ${parsed.where}` : ""}`, ...args.slice(parsed.setParams));
      if (!scope.before.has(table)) scope.before.set(table, new Map());
      const before = scope.before.get(table);
      // Birleşik tur 6 (DK-D2T3 DÜŞÜK-1): işlem başındaki en büyük rowid'den (money:event işareti, BEGIN'de) BÜYÜK rowid'li satır da bu işlemde doğmuştur — store
      // dışından (aynı bağlantıda db.prepare / db.exec) eklenip sonra store ile düzeltilen satırın eklendiği hâli işlem öncesi hâl sayılmaz. Silinen en büyük
      // satırın rowid'ini alan yeni satır işaretten büyük değildir; onu inserted (store ile eklendiyse) ya da kimlik eşlemesi (cash-opening) yakalar.
      const mark = money?.marks.get(table);
      for (const row of rows) {
        if (!before.has(row.__rowid)) {
          before.set(row.__rowid, row);
          if (scope.inserted.get(table)?.has(row.__rowid) || (mark !== undefined && Number(row.__rowid) > mark)) setIn(scope.born, table).add(row.__rowid);
        }
        if (parsed.verb === "UPDATE") scopeRows(table).add(row.__rowid);
      }
      return rows;
    } catch {
      scope.unknown ||= `${table}: önceki hâl okunamadı`;
      return null;
    }
  }
  function afterScopedInsert(table, sql, result) {
    if (!/^\s*(INSERT|REPLACE)/i.test(sql)) return;
    const changes = Number(result?.changes) || 0;
    const last = Number(result?.lastInsertRowid) || 0;
    if (changes > 0 && last > 0) {
      for (let k = 0; k < changes; k += 1) {
        scopeRows(table).add(last - changes + 1 + k);
        setIn(scope.inserted, table).add(last - changes + 1 + k);
      }
    } else if (changes > 0) scope.unknown ||= `${table}: eklenen satır kimliği yok`;
  }
  function afterLedgerInsert(table, sql, result) {
    if (!policy.sources.has(table) || !/^\s*(INSERT|REPLACE)/i.test(sql)) return;
    const changes = Number(result?.changes) || 0;
    const last = Number(result?.lastInsertRowid) || 0;
    if (changes > 0 && last > 0) {
      const rowids = Array.from({ length: changes }, (_, k) => last - changes + 1 + k);
      noteRows(table, rowids);
      // GG2 (K4): eklenen satırlar (Silinenler'den geri yükleme, Taksite Aktar): bank.post bağlı olanları yetkiye göre denetler.
      if (posts.length && !rawScope.length && table !== "bank_lines") posts.at(-1).inserted?.(table, rowids);
    }
  }
  // Gözden geçirme B1 (Aşama 2): bu işlemde yazılan para satırının olayı (event_id) yalnız "boş değil" diye kabul edilmez: olay kayıtlı
  // (fin_events) VE bu işlemde bank.post'tan geçmiş (açtığı ya da bağladığı; touchEvent) olmalıdır. Önceden bank.post dışından uydurma ya
  // da BAŞKA satırın etkin olayıyla eklenen para satırı COMMIT'ten geçiyordu (ikincisi hiçbir denetimde görünmüyordu).
  function moneyViolations() {
    const out = [...money.violations];
    const passed = JSON.stringify([...touchedEvents]);
    for (const [table, where] of policy.sources) {
      const mark = money.marks.get(table) ?? Number.MAX_SAFE_INTEGER;
      const written = [...(money.written.get(table) || [])];
      for (const row of store.all(
        `SELECT ${table}.id AS id, COALESCE(${table}.event_id, '') AS eventId, EXISTS (SELECT 1 FROM fin_events f WHERE f.id = ${table}.event_id) AS known
         FROM ${table} WHERE (${table}.rowid > ? OR ${table}.rowid IN (SELECT value FROM json_each(?))) AND ${where}
           AND (COALESCE(${table}.event_id, '') = '' OR ${table}.event_id NOT IN (SELECT value FROM json_each(?)) OR NOT EXISTS (SELECT 1 FROM fin_events f WHERE f.id = ${table}.event_id)) LIMIT 5`,
        mark, JSON.stringify(written), passed,
      )) out.push({ code: "money-event", table, id: row.id, ...(row.eventId ? { eventId: row.eventId, reason: !row.known ? "olay kayıtlı değil" : "olay bu işlemde bank.post'tan geçmedi" } : {}) });
    }
    return out;
  }
  // 2.4.9 DB-TX: bağlantıda açık işlem var mı — true | false | null (bilinmiyor: isTransaction Node 22.16'dan önce yok). Kapalı bağlantıda false.
  const openTx = () => {
    try {
      const open = db.isTransaction;
      return typeof open === "boolean" ? open : null;
    } catch {
      return false;
    }
  };
  // 2.4.9 DB-TX tur 2: en dış store.tx'in geri alması düştü ve bağlantıda işlem açık kaldı (yalnız bu durum store.inTransaction'a eklenir). Başarılı geri
  // almada ve yeni en dış işlemin BEGIN'i geçince false. Dışarıdan açılan işlem (rapor / bütünlük taraması iş parçacıklarının anlık görüntü BEGIN'i) sayılmaz.
  let dangling = false;
  // Geri alma yalnız işlem açıksa (ya da bilinmiyorsa) denenir; SQLite işlemi kendiliğinden geri aldıysa (G/Ç hatası, disk dolu) denenmez. Geri alma
  // hatası asıl hatayı ezmez (ders 21): çağırana her zaman asıl hata gider.
  const undo = sql => {
    if (openTx() === false) return;
    try {
      db.exec(sql);
    } catch {
      // asıl hata yeniden fırlatılır
    }
  };
  // 2.5.0 BS-6 (2.4.9 DB-TX KÖR NOKTA; yeniden üretildi: iç store.tx'te önbellek taşması WAL'a yazarken G/Ç hatası → SQLite işlemin TAMAMINI kendiliğinden
  // geri aldı, derinlik 1 kaldı; hatayı yakalayıp süren kodun sonraki store.run yazımları işlemsiz (kendiliğinden kesinleşerek) diske gitti, dış işlem
  // "cannot commit - no transaction is active" ile düştü — işlemin ilk yarısı geri alınmış, ikinci yarısı yazılmış). Derinlik > 0 iken bağlantıda işlem
  // yoksa yazım YAPILMAZ: store.run / setSetting / iç store.tx (SAVEPOINT işlem dışında yeni işlem açar, RELEASE onu kesinleştirirdi) ve en dış COMMIT açık
  // hata fırlatır; ileti işlemi bozan ilk hatayı söyler (ders 21: asıl hata ezilmez). isTransaction bilinmiyorsa (null; Node < 22.16) bugünkü yol.
  let lostBy = null; // bu en dış işlemde, işlemi kendiliğinden geri aldıran ilk hata
  const noteLost = error => {
    if (depth > 0 && !lostBy && error?.code !== "ERR_TX_LOST" && openTx() === false) lostBy = error;
  };
  const lostTx = () =>
    Object.assign(new Error(`Veri tabanı işlemi yarıda kesildi: SQLite işlemi kendiliğinden geri aldı${lostBy?.message ? ` (ilk hata: ${lostBy.message})` : ""}. Bu yazım yapılmadı; işlemin tamamı geri alındı, yeniden deneyin.`), { code: "ERR_TX_LOST", ...(lostBy ? { cause: lostBy } : {}) });
  const assertLive = () => {
    if (depth > 0 && openTx() === false) throw lostTx();
  };
  // 2.5.0 BİRLEŞİK TUR 5 (AH dar kontrol ORTA-1): store.exec ve yazım yapabilen store.get / store.all (INSERT / UPDATE / DELETE … RETURNING, DDL, PRAGMA atama, WITH …) de
  // BS-6 korumasında — kayıptan sonra exec INSERT diske gidiyor, DROP TABLE / DROP TRIGGER (Sıfırla'nın tetikleyici yolu) ve göçün PRAGMA user_version'ı işlemsiz kesinleşiyordu,
  // ileti "yazım yapılmadı" diyordu. Yalnız açıkça okuma olan deyim (SELECT / VALUES / EXPLAIN ile başlayan, atamasız PRAGMA) denetimsiz geçer; geri kalan her deyim (WITH dahil)
  // yazım sayılır. Okuma ya da exec hatası işlemi kendiliğinden geri aldırdıysa (yeniden üretildi: işlem içindeki SELECT önbellek taşırırken G/Ç hatası) ERR_TX_LOST iletisindeki
  // "ilk hata" o hatadır.
  const READ_SQL = /^\s*(?:SELECT|VALUES|EXPLAIN)\b|^\s*PRAGMA\s+[\w.]+\s*(?:\([^)]*\))?\s*;?\s*$/i;
  const writeKinds = new Map();
  const mayWrite = sql => {
    let kind = writeKinds.get(sql);
    if (kind === undefined) {
      kind = !READ_SQL.test(sql);
      writeKinds.set(sql, kind);
    }
    return kind;
  };
  const query = (method, sql, args) => {
    if (depth > 0 && mayWrite(sql)) assertLive();
    try {
      return prepare(sql)[method](...args);
    } catch (error) {
      noteLost(error);
      throw error;
    }
  };
  const store = {
    /**
     * 2.4.8 İş P1 (lib/write-lock.mjs): dosya şimdi yazılabilir mi — SENKRON kısa sınama (busy_timeout ms; BEGIN IMMEDIATE + ROLLBACK), bitince busy_timeout
     * finally'de BUSY_TIMEOUT_MS'e geri alınır (arada başka JS çalışmaz; kullanıcı yazımları kısalmaz). Dönüş: true | false (kilitli) | null (bilinmiyor: işlem
     * içindeyken sınanmaz, başka hata) — null bugünkü yolu seçtirir.
     */
    probeWritable(ms = 150) {
      if (depth > 0) return null;
      return probeWritableDb(db, ms);
    },
    db,
    get: (sql, ...args) => query("get", sql, args),
    all: (sql, ...args) => query("all", sql, args),
    run: (sql, ...args) => {
      assertLive();
      const table = writesTo(sql);
      if (table && FINANCIAL.has(table) && !infoOnly(table, sql)) {
        if (depth === 0 && (guards.length || policy?.ledger.has(table))) return store.tx(() => store.run(sql, ...args));
        touched.add(table);
      }
      const watched = Boolean(policy && depth > 0 && table && policy.ledger.has(table));
      const scoped = Boolean(scope && depth > 0 && table && SCOPE_TABLES.has(table) && !infoOnly(table, sql));
      const before = scoped ? readBefore(table, sql, args) : null;
      if (watched) beforeLedgerWrite(table, sql, args, before);
      let result;
      try {
        result = prepare(sql).run(...args);
      } catch (error) {
        noteLost(error);
        throw error;
      }
      trackedChanges += Number(result?.changes) || 0;
      if (watched) afterLedgerInsert(table, sql, result);
      if (scoped) afterScopedInsert(table, sql, result);
      return result;
    },
    exec: sql => {
      assertLive();
      try {
        return db.exec(sql);
      } catch (error) {
        noteLost(error);
        throw error;
      }
    },
    /**
     * 2.5.8 (S-258-31 = A) — süren EN DIŞ işlemin o tablolarda değiştirdikleri: { before: işlemden önceki satırlar, added: işlemde eklenmiş (duran) satırlar }; her satırda __rowid. Silinen belgenin
     * etkileri Silinenler'e bununla yazılır (lib/invoice-restore.mjs). Kapının kapsamından okunur; kapısız ya da çözülemeyen yazım varsa null.
     */
    touchedRows(tables) {
      if (!scope || depth === 0 || scope.unknown) return null;
      const out = {};
      for (const table of tables) {
        const born = scope.born.get(table);
        const added = [...(scope.inserted.get(table) || [])];
        out[table] = {
          before: [...(scope.before.get(table) || new Map())].filter(([rowid]) => !born?.has(rowid)).map(([, row]) => ({ ...row })),
          added: added.length ? store.all(`SELECT rowid AS __rowid, * FROM ${table} WHERE rowid IN (SELECT value FROM json_each(?))`, JSON.stringify(added)) : [],
        };
      }
      return out;
    },
    /** Mutabakat denetimi ekle: fn({ tables }) — hata fırlatırsa işlem geri alınır; after() başarılı COMMIT sonrası. */
    addCommitGuard(guard) {
      guards.push(guard);
      return () => guards.splice(guards.indexOf(guard), 1);
    },
    // 2.4.9 DB-TX: store.tx'in geri alması düşüp bağlantıda açık kalan işlem de sayılır — işlem içinde saklanmayan önbellekler (plans R2, fatura
    // kapama, banka toplamları) kesinleşmemiş veriyi saklamaz. Tur 2: yalnız bu durum (dangling); derinlik 0'da dışarıdan açılan işlem false (2.4.8
    // davranışı; iş parçacıklarında önbellekler kapanmaz); kapalı bağlantıda fırlatmaz (openTx).
    get inTransaction() {
      return depth > 0 || (dangling && openTx() === true);
    },
    /** Kayıtlı yazımların değişen satır sayısı ↔ bağlantının total_changes()'ı ve data_version (store dışı yazımı görmek için). */
    changeCounters() {
      return { tracked: trackedChanges, total: Number(prepare("SELECT total_changes() AS n").get().n) || 0, version: Number(prepare("PRAGMA data_version").get().data_version) || 0 };
    },
    /** Son en dış işlemin kapı süreleri (ms): { marksMs, guardMs, moneyMs }. */
    get lastTx() {
      return { ...txStats };
    },
    /** K6 politikasını kurar (lib/bank/post.mjs moneyPolicy); null kaldırır. */
    setMoneyPolicy(next) {
      policy = next || null;
    },
    get moneyPolicy() {
      return policy;
    },
    /** bank.post bağlamı: ctx.affected(olayKimlikleri) — bu bağlamdaki UPDATE/DELETE'in dokunduğu işlem başlıkları. */
    enterPost(ctx) {
      posts.push(ctx);
    },
    leavePost(ctx) {
      const at = posts.lastIndexOf(ctx);
      if (at >= 0) posts.splice(at, 1);
    },
    get inPost() {
      return posts.length > 0;
    },
    /** Bu işlemde dokunulan işlem başlığı (plan §3.3 adım 11): kapının olay bazındaki denetimleri yalnız bunlara uygulanır. */
    touchEvent(id) {
      if (id) touchedEvents.add(id);
    },
    /** Bu işlemde şimdiye kadar dokunulan işlem başlıkları (iç bank.post'ların adım 11'i dahil; K7'nin yazım toplamı, GG2). */
    get touchedEventIds() {
      return depth > 0 ? new Set(touchedEvents) : new Set();
    },
    raw(reason, fn) {
      if (typeof reason !== "string" || !reason.trim()) throw new TypeError("store.raw: gerekçe gerekli");
      rawScope.push(reason);
      try {
        return fn();
      } finally {
        rawScope.pop();
      }
    },
    /** Etkin ham yazım kapsamının gerekçesi ("" = kapsam dışı). */
    get rawReason() {
      return rawScope.at(-1) || "";
    },
    // İç içe çağrılabilen işlem; iç seviyelerde SAVEPOINT kullanılır.
    // 2.4.9 DB-TX: derinlik her çıkışta TAM BİR KEZ azalır. Önceden COMMIT / RELEASE (ya da COMMIT sonrası after kancası) düşünce catch derinliği
    // ikinci kez azaltıyordu: −1'de "ROLLBACK TO sp_0" asıl hatayı ("disk I/O error", ertelenmiş yabancı anahtar) örtüyor, açık kalan işlem geri
    // alınmıyor, sonraki her işlem "SAVEPOINT sp_-1" söz dizimi hatasıyla düşüyordu (şirket yeniden açılana kadar her yazım 500).
    tx(fn) {
      const savepoint = `sp_${depth}`;
      if (depth === 0) {
        db.exec("BEGIN IMMEDIATE");
        dangling = false; // BEGIN geçti: önceden açık kalan işlem yok
        lostBy = null;
        touched = new Set();
        touchedEvents = new Set();
        money = policy ? freshMoney() : null;
        txStats = { marksMs: 0, guardMs: 0, moneyMs: 0 };
        scope = guards.length ? freshScope() : null;
        // money:event işareti: işlem başındaki en büyük rowid (indeksin sonu; ucuz).
        const marksAt = performance.now();
        if (money) for (const table of policy.sources.keys()) money.marks.set(table, Number(prepare(`SELECT COALESCE(MAX(rowid), 0) AS m FROM ${table}`).get().m) || 0);
        txStats.marksMs = performance.now() - marksAt;
      } else {
        // BS-6: dış işlem kendiliğinden geri alındıysa SAVEPOINT yeni bir işlem açar, RELEASE onu kapısız kesinleştirirdi.
        assertLive();
        db.exec(`SAVEPOINT ${savepoint}`);
      }
      // İç işlem (SAVEPOINT) geri alınırsa onun içinde görülen K6 ihlali de düşer.
      const violationsAt = money ? money.violations.length : 0;
      depth += 1;
      let left = false; // bu çağrının derinliği azaltıldı (COMMIT / RELEASE'e geçildi)
      try {
        const result = fn();
        if (depth === 1 && touched.size && guards.length) {
          const tables = new Set(touched);
          const guardAt = performance.now();
          try {
            for (const guard of guards) guard.check({ tables, events: new Set(touchedEvents), scope });
          } finally {
            txStats.guardMs = performance.now() - guardAt;
          }
        }
        // K6: kapı denetimlerinden sonra (kapının nedeni önce söylenir), COMMIT'ten önce.
        if (depth === 1 && money && touched.size) {
          const moneyAt = performance.now();
          const violations = moneyViolations();
          money.violations = [];
          txStats.moneyMs = performance.now() - moneyAt;
          if (violations.length) policy.onViolations(violations);
        }
        depth -= 1;
        left = true;
        // BS-6: işlem kendiliğinden geri alındıysa (yakalanıp yutulan hata) COMMIT / RELEASE "no transaction" iletisiyle asıl nedeni örtmesin.
        if (openTx() === false) throw lostTx();
        if (depth === 0) {
          db.exec("COMMIT");
          money = null;
          scope = null;
          if (touched.size) {
            const tables = new Set(touched);
            touched = new Set();
            for (const guard of guards) guard.after?.({ tables });
          }
        } else db.exec(`RELEASE ${savepoint}`);
        return result;
      } catch (error) {
        if (!left) depth -= 1;
        if (depth === 0) {
          undo("ROLLBACK");
          dangling = openTx() === true; // geri alma düştü, işlem açık kaldı
          money = null;
          scope = null;
          const tables = new Set(touched);
          touched = new Set();
          if (tables.size) for (const guard of guards) guard.rolledBack?.({ tables, error });
        } else {
          undo(`ROLLBACK TO ${savepoint}; RELEASE ${savepoint}`);
          if (money) money.violations.length = Math.min(money.violations.length, violationsAt);
          noteLost(error);
        }
        throw error;
      }
    },
    setting(key, fallback = null) {
      const row = query("get", "SELECT value FROM settings WHERE key = ?", [key]);
      return row ? row.value : fallback;
    },
    setSetting(key, value, userId = null) {
      assertLive();
      const result = prepare("INSERT INTO settings (key, value, updated_at, updated_by) VALUES (?, ?, ?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = excluded.updated_at, updated_by = excluded.updated_by")
        .run(key, String(value ?? ""), new Date().toISOString(), userId);
      trackedChanges += Number(result?.changes) || 0;
    },
  };
  return store;
}
