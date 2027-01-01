// 2.5.2 D4c TUR 1 — DEVRİ GERİ AL (docs/devir/DEVIR-PLANI.md §6, G5, G7; D3-D4-TASARIM §4.7; D2 §6 / §7 / §12; tasarım notu docs/devir/2.5.2-DEVAM/d4c1-tasarim.md).
//
// Akış routes/devir.mjs'te (runUndo); bu modül dosya düzeyi yardımcıları taşır (HTTP yok, şirket örneği açmaz):
//   - undoTargetOf: yalnız SON devir, kayıt ↔ canlının devir.years tutarlı;
//   - pickDevirBackup / checkDevirBackup: devir öncesi kalıcı yedek (bildirgesiyle aynı, bu şirketin, bu devrin);
//   - countAfterDevir: "devirden sonra girilen kayıt" sayımı (canlı ↔ devir öncesi yedeğin veri dosyası; ATTACH, toplam SQL'de — ders 47; iş parçacığında koşar);
//   - GÜNLÜK (devri-geri-al.json): geri yüklemenin uygulandığı DOSYADAN okunur (canlının devir.years'ı bu yılı günlükteki devir çalışmasıyla taşıyorsa geri yükleme OLMAMIŞTIR);
//     açılışta resolveUndoJournalSync yarım Geri Al'ı TAMAMLAR ya da (uygulanmamışsa) günlüğü atar → her kesme noktasında şirket YA devirli YA devir öncesi;
//   - tamamlama: arşiv kaydının kaldırılması (ÖNCE — kayıt defteri yetkili kaynak) + arşiv klasörünün arsiv/silinen/<zaman>/<yıl>/'a TAŞINMASI (silinmez) + belgeler / mesaj arşivinin
//     EKSİK dosyalarının devir öncesi yedekten tamamlanması (yedekten ÜZERİNE yazılmaz — B-10) + iz.
// WINDOWS (ders 48): taşımalar moveWithRetry (çalışan sunucu) / renameWithRetry (açılış — sunucu henüz dinlemiyor); kopyalar .tmp → ad.
import { createHash, randomUUID } from "node:crypto";
import { copyFileSync, createReadStream, existsSync, mkdirSync, readFileSync, readdirSync, rmSync, statSync, writeFileSync } from "node:fs";
import { copyFile, mkdir, readdir, stat } from "node:fs/promises";
import path from "node:path";
import { DatabaseSync } from "node:sqlite";
import { renameWithRetry } from "../app-layout.mjs";
import { readBackupIdentity } from "../backup.mjs";
import { createAudit } from "../audit.mjs";
import { createStore, openDatabase } from "../db.mjs";
import { ARCHIVE_ROOT, DEVIR_YEARS_KEY, archiveDirOf } from "./archives.mjs";
import { ARCHIVE_TRASH_DIR, FILE_OPS, moveWithRetry, parkOrphanArchive } from "./swap.mjs";
import { verifyDevirBackup } from "./devir-backups.mjs";
import { DEVIR_TABLE_CLASSES } from "./plan-reader.mjs";

/** Yarıda kalan Geri Al'ın günlüğü (şirketin veri klasöründe). */
export const UNDO_JOURNAL = "devri-geri-al.json";
/** Geri Al'ın adımları (kesme noktaları; YALNIZ TEST kancaları bu adlarla — tasarım notu §2 / §5). */
export const UNDO_STEPS = Object.freeze(["kip", "yedek", "alan", "sayim", "gunluk", "geri-yukle", "kayit", "arsiv", "belgeler", "iz"]);
/** Onay sözcüğü (plan §6: şirket kodu + "GERİ AL" yazımı + parola). */
export const UNDO_CONFIRM_WORD = "GERİ AL";
export const newUndoId = year => `geri-al-${year}-${randomUUID().slice(0, 8)}`;
export const isUndoId = value => /^geri-al-\d{4}-[0-9a-f]{8}$/.test(String(value || ""));
/** Onay sözcüğünün denetimi: Türkçe büyük harfle ve boşluklar sadeleştirilerek ("geri al", "GERİ  AL" kabul; "GERI AL" kabul değil). */
export const undoWordOk = value => String(value ?? "").trim().replace(/\s+/g, " ").toLocaleUpperCase("tr-TR") === UNDO_CONFIRM_WORD;

/**
 * Geri alınacak devir: yalnız EN SON arşiv (iki yıllık zincirde öncekinin Geri Al'ı reddedilir); kayıttaki devir çalışması canlının devir.years'ındakiyle aynı olmalı.
 * archives: kayıt defterinin girdileri; liveYears: canlının devir yılları; year: istenen yıl ("" → son). Dönüş: { entry } ya da { kod, ayrinti }.
 */
export function undoTargetOf({ archives = [], liveYears = [], year = "" } = {}) {
  const sorted = [...archives].filter(item => item && /^\d{4}$/.test(String(item.year))).sort((a, b) => String(a.year).localeCompare(String(b.year)));
  if (!sorted.length) return { kod: "arsiv-yok", ayrinti: { yil: String(year || "") } };
  const last = sorted.at(-1);
  const wanted = String(year || last.year);
  if (!sorted.some(item => String(item.year) === wanted)) return { kod: "arsiv-yok", ayrinti: { yil: wanted } };
  if (wanted !== String(last.year)) return { kod: "son-devir-degil", ayrinti: { yil: wanted, sonYil: String(last.year) } };
  const live = liveYears.find(item => String(item.year) === wanted);
  if (!live || (last.runId && live.runId !== last.runId)) return { kod: "devir-tutarsiz", ayrinti: { yil: wanted } };
  return { entry: last };
}

/** Devir öncesi yedeği seçer: kayıttaki yedek adı, yoksa aynı yılın devir-oncesi etiketli ve AYNI devir çalışmalı yedeği. Dönüş: { backup } ya da { kod, ayrinti }. */
// 2.5.2 D4c TUR 2 (Y-7): Yenile'den sonra kayıt yeni çalışmayı taşır; yedek İLK devrin çalışmasıyla alınmıştır — zincir (renewedFrom, ilkten sona) izlenir, ilk devrin yedeği seçilir.
export const runChainOf = entry => [...(Array.isArray(entry?.renewedFrom) ? entry.renewedFrom.map(String) : []), String(entry?.runId || "")].filter(Boolean);
export function pickDevirBackup({ list = [], entry, year }) {
  const label = `devir-oncesi-${year}`;
  const chain = runChainOf(entry);
  const byName = entry?.backup ? list.find(item => item.name === entry.backup) : null;
  const byRun = list.find(item => item.state === "tamam" && item.label === label && item.runId && item.runId === chain[0]) || list.find(item => item.state === "tamam" && item.label === label && item.runId && chain.includes(item.runId));
  const chosen = byName || byRun || null;
  if (!chosen) return { kod: "yedek-yok", ayrinti: { yil: String(year), ad: entry?.backup || "" } };
  if (chosen.state !== "tamam") return { kod: "yedek-bozuk", ayrinti: { yil: String(year), durum: chosen.state } };
  if (chosen.label !== label || (chosen.runId && chain.length && !chain.includes(chosen.runId))) return { kod: "yedek-baska", ayrinti: { yil: String(year), neden: "devir" } };
  return { backup: chosen };
}

/** Veri dosyasının devir yılları (okunamazsa null — "bilinmiyor"; boş dizi = devir yok). */
export function devirYearsOrNull(file) {
  if (!existsSync(file)) return null;
  let db = null;
  try {
    db = new DatabaseSync(file, { readOnly: true });
    const raw = db.prepare("SELECT value FROM settings WHERE key = ?").get(DEVIR_YEARS_KEY)?.value || "[]";
    const value = JSON.parse(raw);
    return Array.isArray(value) ? value.filter(item => item && /^\d{4}$/.test(String(item.year))).map(item => ({ year: String(item.year), runId: String(item.runId || ""), cutoff: String(item.cutoff || ""), at: String(item.at || "") })) : [];
  } catch {
    return null;
  } finally {
    try {
      db?.close();
    } catch {
      // kapalı
    }
  }
}

/**
 * Devir öncesi yedeğin denetimi (async — bildirgedeki her dosyanın özeti akışla). Dönüş: { file (yedeğin veri dosyası), manifestFiles } ya da { kod, ayrinti }.
 * consistent: (file) → hata fırlatırsa yedek kayıt defterinin öbür arşivleriyle tutarsız (lib/company-backups.mjs assertDevirConsistent, bu yıl hariç).
 */
export async function checkDevirBackup({ backup, company, year, consistent = null, verify = verifyDevirBackup }) {
  const result = await verify(backup.dir);
  if (!result.ok) return { kod: "yedek-bozuk", ayrinti: { yil: String(year), eksik: result.missing?.length || 0, degismis: result.changed?.length || 0, fazla: result.extra?.length || 0 } };
  if (backup.company?.id && backup.company.id !== company.id) return { kod: "yedek-baska", ayrinti: { yil: String(year), neden: "sirket", sirket: `${backup.company.code || ""} · ${backup.company.name || ""}` } };
  const file = path.join(backup.dir, String(backup.database || ""));
  if (!backup.database || !existsSync(file)) return { kod: "yedek-bozuk", ayrinti: { yil: String(year), eksik: 1 } };
  const identity = readBackupIdentity(file);
  if (identity && identity.id !== company.id) return { kod: "yedek-baska", ayrinti: { yil: String(year), neden: "sirket", sirket: `${identity.code || ""} · ${identity.name || ""}` } };
  const years = devirYearsOrNull(file);
  if (years === null) return { kod: "yedek-bozuk", ayrinti: { yil: String(year), okunamadi: true } };
  if (years.some(item => item.year === String(year))) return { kod: "yedek-baska", ayrinti: { yil: String(year), neden: "sonra" } };
  if (consistent) {
    try {
      consistent(file);
    } catch {
      return { kod: "yedek-baska", ayrinti: { yil: String(year), neden: "zincir" } };
    }
  }
  return { file, dosyaSayisi: result.files || 0 };
}

// ---------- "Devirden sonra girilen kayıt" sayımı (tasarım notu §3) ----------
/** Sayılan kullanıcı verisi tabloları → ekranda görünen ad (yazım düzeni). Şemada `id` sütunu olmayan atlanır. */
export const UNDO_COUNT_TABLES = Object.freeze({
  accounts: "Cariler",
  account_entries: "Cari Hareketleri",
  cash_entries: "Kasa Hareketleri",
  payments: "Ödemeler",
  stock_items: "Ürünler",
  stock_moves: "Stok Hareketleri",
  plans: "Taksit Kartları",
  plan_items: "Taksit Maddeleri",
  plan_entries: "Taksit Hareketleri",
  cheques: "Çek ve Senetler",
  cheque_events: "Çek ve Senet Hareketleri",
  invoices: "Faturalar",
  trade_docs: "Teklif ve Siparişler", // 2.5.8 (göç 71); kalemler belgesiyle bir kayıttır
  invoice_offsets: "Fatura Mahsupları",
  vat_offsets: "KDV Mahsupları",
  fin_events: "Banka ve POS Hareketleri",
  bank_accounts: "Banka Hesapları",
  pos_sales: "POS Satışları",
  doubtful_receivables: "Şüpheli Alacaklar",
  doubtful_provisions: "Şüpheli Alacak Karşılıkları",
  ledger_vouchers: "Saklanan Fişler",
  records: "Kayıtlar",
  notes: "Notlar",
  tasks: "Görevler",
  phones: "Telefonlar",
  liens: "Hacizler",
  case_documents: "Belgeler",
  staff_members: "Personel",
  wa_batches: "WhatsApp Gönderimleri",
  message_sends: "Mesaj Gönderimleri",
  dataset_rows: "Tablo Satırları",
  free_sheets: "Serbest Tablolar",
  // 2.5.2 D4c TUR 3 (G1 — d4a6 §21-2): göç 60 / 63'ün açılış tabloları. Bugün yalnız devrin satırı yazılır (devir_run dolu → sayılmaz; beklenen 0); kullanıcı satırı (devir_run = '')
  // ileride yazılırsa Geri Al onu da sayar.
  payment_openings: "Kayıt Tahsilatı Açılışları",
  vat_invoice_openings: "KDV Fatura Açılışları",
});
const qname = value => `"${String(value).replace(/"/g, '""')}"`;
const qtext = value => `'${String(value).replace(/'/g, "''")}'`;

/**
 * Canlı (yeni yıl) ↔ devir öncesi yedeğin veri dosyası. Dönüş: { toplam, eklenen, degisen, silinen, tablolar: [{ tablo, ad, eklenen, degisen, silinen }] } (yalnız sıfır olmayan tablolar).
 * devirAt: devrin bittiği an (kayıttaki createdAt) — "değişen" yalnız bu andan SONRA güncellenen satırlar. cutoff: K ("silinen" yalnız K'den sonraki tarihli satırlar).
 */
export function countAfterDevir({ livePath, backupPath, cutoff, devirAt = "" }) {
  const db = new DatabaseSync(livePath, { readOnly: true });
  try {
    db.exec(`ATTACH DATABASE ${qtext(backupPath)} AS y`);
    const columnsOf = (schema, table) => new Set(db.prepare(`PRAGMA ${schema}.table_info(${qname(table)})`).all().map(column => column.name));
    const out = { toplam: 0, eklenen: 0, degisen: 0, silinen: 0, tablolar: [] };
    for (const [table, ad] of Object.entries(UNDO_COUNT_TABLES)) {
      const live = columnsOf("main", table);
      const old = columnsOf("y", table);
      if (!live.has("id")) continue;
      // Devrin ÜRETTİĞİ satırlar sayılmaz: açılışlar / evrak devir olayı (devir_run), N-13 fişi (kaynak devir:<çalışma>).
      // Banka / POS olayının başka bir modülden doğan kopyası (kasa, cari, taksit, evrak hareketinin İşlem No'lu başlığı — src_table dolu) o modülün satırıyla zaten sayılır (bir kullanıcı işi = bir kayıt).
      // 2.5.2 D4c TUR 2 (DÜŞÜK-2): aynı ilke faturanın ve evrağın cari / kasa / stok satırında (kaynak 'invoice' / 'cheque') — fatura "Faturalar", evrak "Çek ve Senetler" adıyla BİR kez sayılır
      // (önceden silinen fatura "Cari Hareketleri" adıyla sayılıyordu).
      const mirror = (alias, cols) => [
        ...(table === "fin_events" && cols.has("src_table") ? [`COALESCE(${alias}.src_table, '') = ''`] : []),
        ...(MODULE_MIRROR_TABLES.has(table) && cols.has("source") ? [`COALESCE(${alias}.source, '') NOT IN ('invoice', 'cheque')`] : []),
      ];
      const own = (alias, cols) => [cols.has("devir_run") ? `${alias}.devir_run = ''` : "", table === "ledger_vouchers" && cols.has("source") ? `COALESCE(${alias}.source, '') NOT LIKE 'devir:%'` : "", ...mirror(alias, cols)].filter(Boolean);
      const where = (alias, cols = live) => (own(alias, cols).length ? ` AND ${own(alias, cols).join(" AND ")}` : "");
      const t = qname(table);
      // 2.5.8: devir öncesi yedekte bu tablo hiç yoksa (devir daha eski sürümle yapılmış; ör. Teklif ve Siparişler) canlıdaki her satır devirden sonra girilmiştir. Atlanırsa ofise "kayıt yok" denir, belgeler gider.
      if (!old.has("id")) {
        const eklenen = Number(db.prepare(`SELECT COUNT(*) AS n FROM main.${t} a WHERE 1 = 1${where("a")}`).get().n) || 0;
        if (!eklenen) continue;
        out.tablolar.push({ tablo: table, ad, eklenen, degisen: 0, silinen: 0 });
        out.eklenen += eklenen;
        continue;
      }
      // Yumuşak silme (cari, ürün, evrak, taksit kartı — deleted_at): devir öncesinde silinmemiş, şimdi silinmiş satır "silinen" sayılır (değişen değil).
      const soft = live.has("deleted_at") && old.has("deleted_at");
      const notSoftDeleted = soft ? " AND COALESCE(a.deleted_at, '') = ''" : "";
      const eklenen = Number(db.prepare(`SELECT COUNT(*) AS n FROM main.${t} a WHERE NOT EXISTS (SELECT 1 FROM y.${t} b WHERE b.id = a.id)${where("a")}`).get().n) || 0;
      const degisen = live.has("updated_at") && old.has("updated_at") && devirAt
        ? Number(db.prepare(`SELECT COUNT(*) AS n FROM main.${t} a JOIN y.${t} b ON b.id = a.id WHERE a.updated_at > ? AND COALESCE(a.updated_at, '') <> COALESCE(b.updated_at, '')${notSoftDeleted}${where("a")}`).get(devirAt).n) || 0
        : 0;
      // 2.5.2 D4c TUR 2 (DÜŞÜK-2): silinen satır = devir öncesi yedekte olup canlıda olmayan ve DEVRİN BUDAMADIĞI satır. Devir yeni yıldan yalnız tarih sınıflı tabloların (B / A —
      // plan-reader DEVIR_TABLE_CLASSES) K ve öncesi tarihli satırlarını budar → o tablolarda yalnız tarihi K'den sonraki eksik satır sayılır (tarih sınıfın kendi sütunuyla: fatura
      // issue_date, evrak issue_date …); devrin budamadığı tablolarda (cari, ürün, kayıt, taksit kartı …) her eksik satır silinmiştir. Önceden yalnız `date` sütunlu tablolar sayılıyordu.
      const spec = DEVIR_TABLE_CLASSES[table] || null;
      const dateExpr = spec && spec.sinif !== "D" && spec.date && !NEVER_PRUNED_IN_NEW_YEAR.has(table) && /^[a-z_]+$/.test(spec.date) && old.has(spec.date) ? `b.${spec.date}` : "";
      const pruned = spec && spec.sinif !== "D" && !NEVER_PRUNED_IN_NEW_YEAR.has(table);
      let silinen = 0;
      if (!pruned || (dateExpr && cutoff)) {
        const dateCond = pruned ? ` AND ${dateExpr} > ?` : "";
        const args = pruned ? [cutoff] : [];
        silinen = Number(db.prepare(`SELECT COUNT(*) AS n FROM y.${t} b WHERE NOT EXISTS (SELECT 1 FROM main.${t} a WHERE a.id = b.id)${dateCond}${where("b", old)}`).get(...args).n) || 0;
      }
      if (soft) silinen += Number(db.prepare(`SELECT COUNT(*) AS n FROM main.${t} a JOIN y.${t} b ON b.id = a.id WHERE COALESCE(a.deleted_at, '') <> '' AND COALESCE(b.deleted_at, '') = ''${where("a")}`).get().n) || 0;
      if (!eklenen && !degisen && !silinen) continue;
      out.tablolar.push({ tablo: table, ad, eklenen, degisen, silinen });
      out.eklenen += eklenen;
      out.degisen += degisen;
      out.silinen += silinen;
    }
    out.toplam = out.eklenen + out.degisen + out.silinen;
    db.exec("DETACH DATABASE y");
    return out;
  } finally {
    db.close();
  }
}
/** Fatura / evrak kaynaklı satırları taşıyan tablolar (o satırlar belgenin kendisiyle sayılır). */
const MODULE_MIRROR_TABLES = new Set(["account_entries", "cash_entries", "stock_moves", "payments"]);
/** Tarih sınıflı olduğu hâlde devrin yeni yıldan BUDAMADIĞI tablolar (lib/devir/apply.mjs pruneNewYear — taksit kartı ve maddeleri iki dosyada da durur). */
const NEVER_PRUNED_IN_NEW_YEAR = new Set(["plans", "plan_items"]);

// ---------- Günlük (yarıda kalan Geri Al) ----------
export const journalFileOf = companyDataDir => path.join(companyDataDir, UNDO_JOURNAL);
export function writeUndoJournal(companyDataDir, journal, { rename = renameWithRetry } = {}) {
  const file = journalFileOf(companyDataDir);
  writeFileSync(`${file}.tmp`, JSON.stringify(journal, null, 2));
  rename(`${file}.tmp`, file);
  return file;
}
export function readUndoJournal(companyDataDir) {
  try {
    const value = JSON.parse(readFileSync(journalFileOf(companyDataDir), "utf8"));
    return value && typeof value === "object" && /^\d{4}$/.test(String(value.yil || "")) ? value : null;
  } catch {
    return null;
  }
}
export function removeUndoJournal(companyDataDir) {
  for (const file of [journalFileOf(companyDataDir), `${journalFileOf(companyDataDir)}.tmp`]) rmSync(file, { force: true });
}
/** Canlının hâli (günlükteki devire göre): "devirli" (geri yükleme olmadı) | "devir-oncesi" (oldu) | "bilinmiyor" (okunamadı — hiçbir şeye dokunulmaz). */
export function liveStateOf(livePath, journal) {
  const years = devirYearsOrNull(livePath);
  if (years === null) return "bilinmiyor";
  return years.some(item => item.year === String(journal.yil) && item.runId === String(journal.devirRunId || "")) ? "devirli" : "devir-oncesi";
}

const stampOf = at => String(at || new Date().toISOString()).replace(/[:.]/g, "-");
/** Arşiv klasörünün kaldırılmış arşivlere taşınacağı (boş) yer: arsiv/silinen/<zaman>[-n]/<yıl>. */
function trashTargetOf(companyDataDir, year, at) {
  let parent = path.join(companyDataDir, ARCHIVE_ROOT, ARCHIVE_TRASH_DIR, stampOf(at));
  for (let n = 2; existsSync(path.join(parent, String(year))); n += 1) parent = path.join(companyDataDir, ARCHIVE_ROOT, ARCHIVE_TRASH_DIR, `${stampOf(at)}-${n}`);
  return { parent, target: path.join(parent, String(year)) };
}

// ---------- Eksik dosyaların tamamlanması (belgeler/, mesaj-arsivi/) ----------
const isDocBucket = name => /^[0-9a-f]{2}$/.test(name);
const isDocName = name => /^[0-9a-f]{64}$/.test(name);
function listFilesSync(root, base = root, out = []) {
  let entries = [];
  try {
    entries = readdirSync(root, { withFileTypes: true });
  } catch {
    return out;
  }
  for (const entry of entries) {
    const full = path.join(root, entry.name);
    if (entry.isDirectory()) listFilesSync(full, base, out);
    else if (entry.isFile()) out.push(path.relative(base, full));
  }
  return out;
}
/** Tamamlanacak göreli yollar: belgelerde yalnız <xx>/<64 hex> (içerik adresli), mesaj arşivinde her dosya (geçici .tmp hariç). */
function missingOf(fromDir, toDir, kind) {
  return listFilesSync(fromDir).filter(rel => {
    const parts = rel.split(path.sep);
    if (kind === "belgeler" && !(parts.length === 2 && isDocBucket(parts[0]) && isDocName(parts[1]))) return false;
    if (rel.endsWith(".tmp")) return false;
    return !existsSync(path.join(toDir, rel));
  });
}
const sha256Sync = file => createHash("sha256").update(readFileSync(file)).digest("hex");
function sha256Of(file) {
  return new Promise((resolve, reject) => {
    const hash = createHash("sha256");
    createReadStream(file, { highWaterMark: 1 << 20 })
      .on("data", chunk => hash.update(chunk))
      .on("error", reject)
      .on("close", () => resolve(hash.digest("hex")));
  });
}
/**
 * Devir öncesi yedekteki dosyalardan canlıda OLMAYANLARI kopyalar (olan dosyaya DOKUNULMAZ — devirden sonra eklenen / büyüyen dosya korunur). Belgede kopyanın özeti adıyla denetlenir.
 * Dönüş: { kopyalanan, atlanan (özeti tutmayan) }.
 */
export async function fillMissingFiles({ fromDir, toDir, kind }) {
  const out = { kopyalanan: 0, atlanan: 0 };
  if (!existsSync(fromDir)) return out;
  for (const rel of missingOf(fromDir, toDir, kind)) {
    const target = path.join(toDir, rel);
    const temp = `${target}.${process.pid}.geri-al.tmp`;
    await mkdir(path.dirname(target), { recursive: true });
    await copyFile(path.join(fromDir, rel), temp);
    if (kind === "belgeler" && (await sha256Of(temp)) !== path.basename(rel)) {
      rmSync(temp, { force: true });
      out.atlanan += 1;
      continue;
    }
    await moveWithRetry(temp, target, { label: `${kind}-tamamla` });
    out.kopyalanan += 1;
  }
  return out;
}
/** fillMissingFiles'ın eşzamanlı sürümü (açılış — sunucu henüz dinlemiyor). */
export function fillMissingFilesSync({ fromDir, toDir, kind }) {
  const out = { kopyalanan: 0, atlanan: 0 };
  if (!existsSync(fromDir)) return out;
  for (const rel of missingOf(fromDir, toDir, kind)) {
    const target = path.join(toDir, rel);
    const temp = `${target}.${process.pid}.geri-al.tmp`;
    mkdirSync(path.dirname(target), { recursive: true });
    copyFileSync(path.join(fromDir, rel), temp);
    if (kind === "belgeler" && sha256Sync(temp) !== path.basename(rel)) {
      rmSync(temp, { force: true });
      out.atlanan += 1;
      continue;
    }
    renameWithRetry(temp, target);
    out.kopyalanan += 1;
  }
  return out;
}
/** Devir öncesi yedeğin içinde kopyalanan şirket klasörleri (devir-backups.mjs DEVIR_BACKUP_ITEMS). */
export const FILL_ITEMS = Object.freeze([
  ["belgeler", "belgeler"],
  ["mesaj-arsivi", "mesaj"],
]);

// ---------- Tamamlama (geri yükleme olduktan sonra: kayıt → arşiv klasörü → eksik dosyalar) ----------
/**
 * Çalışan sunucuda (async). Kayıt ÖNCE kaldırılır (yetkili kaynak); sonra klasör kaldırılmış arşivlere taşınır. Taşıma kalıcı olarak düşerse kayıt yine kalkmıştır → klasör "sahipsiz"
 * (canlının devir.years'ında yıl yok → reconcile tanımaz); bir sonraki devir onu parkOrphanArchive ile taşır. step: YALNIZ TEST kesme noktaları ("kayit", "arsiv", "belgeler").
 * Dönüş: { kayitSilindi, arsivTasindi (yol | ""), arsivHata, belgeler, mesaj }.
 */
export async function finishUndo({ registry, companyId, companyDataDir, journal, at, step = null, ops = FILE_OPS, sleep, guard = null }) {
  const out = { kayitSilindi: false, arsivTasindi: "", arsivHata: "", belgeler: null, mesaj: null };
  const entry = registry.archiveOf(companyId, journal.yil);
  if (entry && (!journal.devirRunId || entry.runId === journal.devirRunId)) {
    registry.removeArchive(companyId, journal.yil);
    out.kayitSilindi = true;
  }
  await step?.("kayit");
  if (existsSync(archiveDirOf(companyDataDir, journal.yil)) && !registry.archiveOf(companyId, journal.yil)) {
    try {
      out.arsivTasindi = (await parkOrphanArchive({ companyDataDir, year: journal.yil, at, guard, ops, sleep })) || "";
    } catch (error) {
      out.arsivHata = String(error?.code || error?.message || error);
    }
  }
  await step?.("arsiv");
  for (const [item, kind] of FILL_ITEMS) {
    try {
      out[kind] = journal.kaynakDir ? await fillMissingFiles({ fromDir: path.join(journal.kaynakDir, item), toDir: path.join(companyDataDir, item), kind: item }) : { kopyalanan: 0, atlanan: 0, kaynakYok: true };
    } catch (error) {
      out[kind] = { kopyalanan: 0, atlanan: 0, hata: String(error?.code || error?.message || error) };
    }
  }
  await step?.("belgeler");
  return out;
}
/** finishUndo'nun eşzamanlı sürümü (açılışta; sunucu henüz dinlemiyor — rollbackRootDevirSync deseni). */
export function finishUndoSync({ registry, companyId, companyDataDir, journal, at, rename = renameWithRetry }) {
  const out = { kayitSilindi: false, arsivTasindi: "", arsivHata: "", belgeler: null, mesaj: null };
  const entry = registry.archiveOf(companyId, journal.yil);
  if (entry && (!journal.devirRunId || entry.runId === journal.devirRunId)) {
    registry.removeArchive(companyId, journal.yil);
    out.kayitSilindi = true;
  }
  const dir = archiveDirOf(companyDataDir, journal.yil);
  if (existsSync(dir) && !registry.archiveOf(companyId, journal.yil)) {
    try {
      const { parent, target } = trashTargetOf(companyDataDir, journal.yil, at);
      mkdirSync(parent, { recursive: true });
      rename(dir, target);
      out.arsivTasindi = target;
    } catch (error) {
      out.arsivHata = String(error?.code || error?.message || error);
    }
  }
  for (const [item, kind] of FILL_ITEMS) {
    try {
      out[kind] = journal.kaynakDir ? fillMissingFilesSync({ fromDir: path.join(journal.kaynakDir, item), toDir: path.join(companyDataDir, item), kind: item }) : { kopyalanan: 0, atlanan: 0, kaynakYok: true };
    } catch (error) {
      out[kind] = { kopyalanan: 0, atlanan: 0, hata: String(error?.code || error?.message || error) };
    }
  }
  return out;
}

/** Geri Al'ın izi: denetim izi + devir.lastUndo — yeni canlı dosyaya KISA SÜRELİ bağlantıyla (şirket örneği açılmadan; D4b'nin writeSwapAudit deseni). Hata fırlatmaz (dönüş: yazıldı mı). */
export function writeUndoTrace(file, { actor = null, type, entity, data = {}, lastUndo = null, now = () => new Date() }) {
  let db = null;
  try {
    db = openDatabase(file);
    const store = createStore(db);
    createAudit(store, { now: () => new Date(now()) })(actor, type, entity, data);
    if (lastUndo) store.run("INSERT INTO settings (key, value, updated_at) VALUES ('devir.lastUndo', ?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = excluded.updated_at", JSON.stringify(lastUndo), new Date(now()).toISOString());
    return true;
  } catch {
    return false;
  } finally {
    try {
      db?.close();
    } catch {
      // kapalı
    }
  }
}

/** Dosyada bu işin izi var mı (salt okunur; okunamazsa false — iz yazılır). */
export function hasTrace(file, type, entity) {
  let db = null;
  try {
    db = new DatabaseSync(file, { readOnly: true });
    return Boolean(db.prepare("SELECT 1 FROM audit_events WHERE type = ? AND entity_id = ? LIMIT 1").get(type, String(entity || "")));
  } catch {
    return false;
  } finally {
    try {
      db?.close();
    } catch {
      // kapalı
    }
  }
}

/**
 * AÇILIŞTA yarım Geri Al (tasarım notu §4). Sunucu dinlemeden önce, şirket örneği açılmadan (001'de applyStagedRestore'dan sonra) çağrılır. Hâl DOSYADAN okunur:
 *   - "devirli" (geri yükleme olmadı: süreç günlükten sonra / geri yüklemeden önce öldü, ya da 001'in hazırlığı açılışta uygulanamadı) → günlük atılır, devirli hâl aynen; iz devir.undo_failed;
 *   - "devir-oncesi" (geri yükleme oldu) → kayıt kaldırılır, klasör taşınır, eksik dosyalar tamamlanır; iz devir.undone; günlük silinir;
 *   - "bilinmiyor" → hiçbir şeye dokunulmaz (günlük kalır; uyarı).
 * Dönüş: null (günlük yok) ya da { durum, journal, sonuc? }.
 */
export function resolveUndoJournalSync({ registry, companyId, companyDataDir, livePath, now = () => new Date(), log = null, failure = "" }) {
  const journal = readUndoJournal(companyDataDir);
  if (!journal) return null;
  const durum = liveStateOf(livePath, journal);
  const at = new Date(now()).toISOString();
  const actor = journal.yapan?.id ? { id: journal.yapan.id, display_name: journal.yapan.ad || "" } : null;
  if (durum === "bilinmiyor") {
    log?.warn?.(`Yarıda kalan devri geri alma (${journal.yil}) değerlendirilemedi: şirketin veri dosyası okunamadı; günlük bırakıldı.`);
    return { durum, journal };
  }
  if (durum === "devirli") {
    removeUndoJournal(companyDataDir);
    writeUndoTrace(livePath, { actor, type: "devir.undo_failed", entity: journal.id, data: { year: journal.yil, cutoff: journal.kesim || "", devirRunId: journal.devirRunId || "", reason: failure || "kesinti" }, lastUndo: { ok: false, id: journal.id, yil: journal.yil, an: at, neden: failure ? "acilista-uygulanamadi" : "kesinti" }, now });
    log?.warn?.(`Devri geri alma (${journal.yil}) tamamlanmamıştı ve uygulanmadı${failure ? ` (${failure})` : ""}; şirket devirli hâlinde (arşiv kayıtlı, yeni yıl dosyası aynen).`);
    return { durum, journal };
  }
  const sonuc = finishUndoSync({ registry, companyId, companyDataDir, journal, at });
  // İz yazılıp günlük silinmeden süreç öldüyse iz zaten vardır — ikinci kez yazılmaz (kesme noktası "iz").
  if (!hasTrace(livePath, "devir.undone", journal.id)) writeUndoTrace(livePath, { actor, type: "devir.undone", entity: journal.id, data: { year: journal.yil, cutoff: journal.kesim || "", devirRunId: journal.devirRunId || "", reason: journal.gerekce || "", records: journal.kayitSayisi || 0, backup: journal.yedek || "", source: journal.kaynak || "", archiveMovedTo: sonuc.arsivTasindi ? path.relative(companyDataDir, sonuc.arsivTasindi).split(path.sep).join("/") : "", completedOn: "acilis" }, lastUndo: { ok: true, id: journal.id, yil: journal.yil, an: at, acilistaTamamlandi: true }, now });
  removeUndoJournal(companyDataDir);
  log?.warn?.(`Yarıda kalan devri geri alma (${journal.yil}) açılışta tamamlandı: arşiv kaydı ${sonuc.kayitSilindi ? "kaldırıldı" : "zaten yoktu"}${sonuc.arsivTasindi ? `, arşiv klasörü ${sonuc.arsivTasindi} yerine taşındı` : sonuc.arsivHata ? `, arşiv klasörü taşınamadı (${sonuc.arsivHata})` : ""}.`);
  return { durum, journal, sonuc };
}

/** Klasörün diskteki boyu (bayt; okunamayan atlanır) — boş alan hesabı için. */
export async function dirBytes(dir) {
  let total = 0;
  let entries = [];
  try {
    entries = await readdir(dir, { withFileTypes: true });
  } catch {
    return 0;
  }
  for (const entry of entries) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) total += await dirBytes(full);
    else if (entry.isFile()) total += (await stat(full).catch(() => ({ size: 0 }))).size;
  }
  return total;
}
/** Dosya boyu (yoksa 0). */
export const fileBytes = file => {
  try {
    return statSync(file).size;
  } catch {
    return 0;
  }
};
