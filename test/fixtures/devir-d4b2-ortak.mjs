// 2.5.2 D4b TUR 2 — takas testlerinin ortak senaryosu ve yardımcıları (docs/devir/2.5.2-DEVAM/d4b2-tasarim.md). Veri programın KENDİ API'sinden (ders 17); sayılar veri tabanından / yanıt
// gövdesinden (ders 3). Takas yalnız BÜTÜN değişmezler (bekleyen sınıfı dahil) yeşilken yapılır (tasarım notu §2) → senaryo tek borç sırasına bağlı farkı OLMAYAN veridir: kasa (açılış,
// K günü ve Ocak gideri), stok (K'den önce giriş / çıkış, Ocak girişi), bakiyesi K'de sıfır olan cari (K+1 borç ve Ocak tahsilatı). Tek borç sırasına bağlı veri (açık kalem, evrak) D4a TUR 2'yi
// bekler; o veride takasın YAPILMADIĞI ayrıca denenir (takas testi).
// "Süreç ölümü" benzetimi: takasOl kancasıyla iş bir adımda DURUR (temizlik çalışmaz) → test uygulamayı KAPATIR (klasör silinmeden) ve aynı klasörlerle YENİDEN AÇAR.
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { existsSync, readFileSync } from "node:fs";
import { DatabaseSync } from "node:sqlite";
import { apiOf, boot, must } from "../banka-210-ortak.mjs";
import { loginAdmin, startTestServer } from "../helpers.mjs";
import { K, NOW, previewOf } from "./devir-d4b1-ortak.mjs";

export { K, NOW, must };
export const ROOT = "sirket-001";
export const YEAR = K.slice(0, 4);
/** Şirket sorgusu (002+ için ?hofCompany=). */
export const at = (url, company = ROOT) => (company === ROOT ? url : `${url}${url.includes("?") ? "&" : "?"}hofCompany=${company}`);

/** Dosyanın bayt bayt özeti (yan -wal dahil). */
export function fileSha(file) {
  const part = name => (existsSync(name) ? createHash("sha256").update(readFileSync(name)).digest("hex") : "");
  const wal = part(`${file}-wal`);
  return wal ? `${part(file)}:${wal}` : part(file);
}
// Şirket verisinin (para / kayıt) mantıksal özeti: ortak katman tabloları (oturum her istekte yazılır) ve açılışın yazdığı ayarlar dışında. "Eski hâl" = aynı özet.
const DATA_TABLES = ["accounts", "account_entries", "cash_entries", "stock_items", "stock_moves", "plans", "plan_entries", "cheques", "cheque_events", "invoices", "invoice_lines", "fin_events", "bank_lines", "ledger_vouchers", "ledger_voucher_lines", "doubtful_receivables"];
export function dataDigest(file) {
  const db = new DatabaseSync(file, { readOnly: true });
  try {
    const hash = createHash("sha256");
    for (const table of DATA_TABLES) {
      if (!db.prepare("SELECT 1 FROM sqlite_master WHERE type = 'table' AND name = ?").get(table)) continue;
      for (const row of db.prepare(`SELECT * FROM "${table}" ORDER BY rowid`).all()) hash.update(`${table}|${JSON.stringify(row)}\n`);
    }
    for (const row of db.prepare("SELECT key, value FROM settings WHERE key IN ('devir.years', 'devir.archive', 'ledger.lockedUntil') ORDER BY key").all()) hash.update(`settings|${row.key}|${row.value}\n`);
    return hash.digest("hex");
  } finally {
    db.close();
  }
}
/** Dosyanın devir yılları (salt okunur). */
export function devirYearsOf(file) {
  const db = new DatabaseSync(file, { readOnly: true });
  try {
    return JSON.parse(db.prepare("SELECT value FROM settings WHERE key = 'devir.years'").get()?.value || "[]");
  } finally {
    db.close();
  }
}
export function readAll(file, sql, ...args) {
  const db = new DatabaseSync(file, { readOnly: true });
  try {
    return db.prepare(sql).all(...args).map(row => ({ ...row }));
  } finally {
    db.close();
  }
}

/** Takasa uygun senaryo (tek borç sırasına bağlı fark yok). Dönüş: kimlikler. */
export async function basicScenario(api, company = ROOT) {
  const ids = {};
  const post = (label, url, body) => must(label, api.post(at(url, company), body));
  ids.c = (await post("müşteri", "/api/workspace/accounts", { name: "Kapalı Müşteri", type: "customer" })).id;
  await post("kasa açılışı", "/api/workspace/cash/opening", { amount: "50000", date: "2026-01-01" });
  await post("Aralık borç", `/api/workspace/accounts/${ids.c}/entries`, { kind: "debt", amount: "1000", date: "2026-12-05", note: "Aralık satışı" });
  await post("Aralık tahsilat", `/api/workspace/accounts/${ids.c}/entries`, { kind: "in", amount: "1000", date: "2026-12-20", note: "Aralık tahsilatı", method: "cash", cashForce: true });
  await post("K+1 borç", `/api/workspace/accounts/${ids.c}/entries`, { kind: "debt", amount: "333", date: "2027-01-01", note: "K+1 borç" });
  await post("Ocak tahsilat", `/api/workspace/accounts/${ids.c}/entries`, { kind: "in", amount: "44", date: "2027-01-02", note: "Ocak tahsilatı", method: "cash", cashForce: true });
  await post("K günü gider", "/api/workspace/cash", { kind: "out", amount: "25", date: K, description: "K günü gideri" });
  await post("Ocak gider", "/api/workspace/cash", { kind: "out", amount: "75", date: "2027-01-04", description: "Ocak gideri" });
  ids.u = (await post("ürün", "/api/workspace/stock", { name: "Devir Ürünü Bir", unit: "Adet", minQty: "", unitPrice: "", openingQty: "", openingCash: false, openingDate: "" })).id;
  await post("giriş", `/api/workspace/stock/${ids.u}/moves`, { pay: "none", note: "giriş", kind: "in", qty: "10", unitPrice: "100", date: "2026-06-01" });
  await post("çıkış", `/api/workspace/stock/${ids.u}/moves`, { pay: "none", note: "çıkış", kind: "out", qty: "3", date: "2026-07-01" });
  await post("Ocak giriş", `/api/workspace/stock/${ids.u}/moves`, { pay: "none", note: "Ocak", kind: "in", qty: "2", unitPrice: "100", date: "2027-01-03" });
  return ids;
}

/** Ön izleme + takaslı devir (yanıt döner; bitişi beklemez). */
export async function startTakas(api, { company = ROOT, option = "borc-alacak" } = {}) {
  const preview = await previewOf(api, { company, option });
  assert.equal(preview.state, "done", `ön izleme: ${JSON.stringify(preview.error || {}).slice(0, 400)}`);
  return { preview, started: await api.post("/api/admin/devir/uygula", { company, cutoff: K, option, previewId: preview.id }) };
}
/**
 * İşin durumu belirli bir koşula gelene kadar. 2.5.2 D4a TUR 3 (d4a2 rapor §16, M15): süre sınırı DUVAR SAATİYLE (varsayılan 5 dk; önceden 12.000 × 25 ms döngü sayacıydı — her
 * istek yavaşladığında sınır fiilen sınırsızlaşıyor, mutant M15 asılı kaldı). Sınır dolunca işin son hâliyle hata atar (asılı kalmaz).
 */
export async function waitJob(api, id, until = job => job.state !== "running", { limitMs = 300_000 } = {}) {
  const deadline = Date.now() + limitMs;
  let last = null;
  while (Date.now() < deadline) {
    last = (await api.get(`/api/admin/devir/uygula/${id}`)).data;
    if (until(last)) return last;
    await new Promise(resolve => setTimeout(resolve, 25));
  }
  throw new Error(`devir işi süresi doldu (${Math.round(limitMs / 1000)} sn): ${JSON.stringify(last || {}).slice(0, 300)}`);
}
export async function takas(api, options = {}) {
  const { preview, started } = await startTakas(api, options);
  assert.equal(started.status, 200, `takas: ${started.status} ${JSON.stringify(started.data).slice(0, 600)}`);
  return { preview, job: await waitJob(api, started.data.id) };
}

/** Sunucuyu klasörü silmeden kapatır, aynı klasörlerle yeniden açar (süreç ölümü / yeniden başlatma benzetimi). Dönüş: yeni taraf. */
export async function restart(side, { now = NOW, whileClosed = null } = {}) {
  const { dataDir, backupDir } = side.server;
  await side.server.app.close();
  // Uygulama kapalıyken (süreç ölmüşken) dosyaların hâli okunur — yeniden açılış dosyaya dokunmadan önce.
  if (whileClosed) await whileClosed();
  const server = await startTestServer({ dataDir, backupDir, now });
  const api = apiOf(await loginAdmin(server));
  return { server, api, app: server.app, previous: side };
}
export { boot };
