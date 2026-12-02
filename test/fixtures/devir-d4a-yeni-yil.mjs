// 2.5.2 D4a TUR 1 — TEST YARDIMCISI: devirsiz şirketten "devirli yeni yıl dosyası" kurar (docs/devir/2.5.2-DEVAM/d4a1-tasarim.md §7).
// D4b'NİN UYGULAYICISININ YERİNE GEÇMEZ ve ÜRÜN KODUNA GİRMEZ: yalnız D4a'nın kurallarını (devir tabanı, devir satırı koruması, raporların açılışı tanıması, çek 'devir' olayı, banka
// açılış günü) sınamak için, D3'ün ön izleme planını (programın kendi hesabı) ayrı bir KOPYAYA yazar:
//   1. devirsiz sunucunun veri dosyası VACUUM INTO ile kopyalanır (canlı dosya değişmez);
//   2. kopyada ≤K satırlar budanır (B sınıfı tablolar; açık evrakın ≤K olayları; kapanmış ≤K evrak) — bağ yönlendirme, şablon taslağı, N-13 fişi, KDV / şüpheli açılışı, donmuş defter
//      budaması YOK (D4b; G-3 göçü TUR 2);
//   3. plan satırları SIRAYLA yazılır (BM-T2-2: cari satırları vade → belge tarihi sırasıyla), her biri devir_run = planın çalışma kimliği; stok ürün ürün, taksit kartı tek açılış,
//      evrak tek 'devir' olayı (created_at = K+1 gün başı — K sonrası olaylardan ÖNCE sıralanır);
//   4. settings: devir.years (taban) — isteğe bağlı kilit K;
//   5. kopyayla İKİNCİ sunucu açılır; Kasa ve banka açılışları programın KENDİ API'siyle yazılıp devir_run ile işaretlenir (banka açılış günü K+1).
import { mkdirSync, mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { DatabaseSync } from "node:sqlite";
import { loginAdmin, startTestServer } from "../helpers.mjs";
import { apiOf } from "../banka-210-ortak.mjs";

/** Kuruş → Türk biçimli tutar metni ("1234,50"; binlik ayırıcı yok). */
export const trAmount = minor => (Number(minor) / 100).toFixed(2).replace(".", ",");

export const nextDayOf = day => {
  const date = new Date(`${day}T00:00:00Z`);
  date.setUTCDate(date.getUTCDate() + 1);
  return date.toISOString().slice(0, 10);
};

/** Ön izleme planı (programın API'si; ders 3: iş bitene kadar bekler). */
export async function planOf(api, { company = "sirket-001", cutoff, option = "borc-alacak" }) {
  const started = await api.post("/api/admin/devir/preview", { company, cutoff, option });
  if (started.status !== 200) throw new Error(`ön izleme: ${started.status} ${JSON.stringify(started.data).slice(0, 400)}`);
  for (let i = 0; i < 1200; i += 1) {
    const job = (await api.get(`/api/admin/devir/preview/${started.data.id}`)).data;
    if (job.state !== "running") {
      if (job.state !== "done") throw new Error(`ön izleme bitmedi: ${JSON.stringify(job.error || job).slice(0, 400)}`);
      return job.result.plan;
    }
    await new Promise(resolve => setTimeout(resolve, 50));
  }
  throw new Error("ön izleme süresi doldu");
}

const PRUNE = [
  ["account_entries", "date"], ["cash_entries", "date"], ["stock_moves", "date"], ["plan_entries", "date"], ["payments", "date"], ["invoice_offsets", "date"], ["vat_offsets", "date"],
];

/**
 * @param {{ server, api }} source devirsiz sunucu (startTestServer) ve apiOf istemcisi
 * @param {{ K: string, option?: string, now?: object, lock?: boolean }} options
 * @returns {Promise<{ server, api, store, plan, run: string, counts: object }>}
 */
export async function devirliKur(source, { K, option = "borc-alacak", now, lock = false }) {
  const plan = await planOf(source.api, { cutoff: K, option });
  const run = plan.meta.calismaKimligi;
  const next = nextDayOf(K);
  const root = mkdtempSync(path.join(tmpdir(), "d4a1-devirli-"));
  const dataDir = path.join(root, "data");
  mkdirSync(dataDir, { recursive: true });
  const file = path.join(dataDir, path.basename(source.server.app.config.dbPath));
  source.server.app.db.exec(`VACUUM INTO '${file.replaceAll("'", "''")}'`);
  const db = new DatabaseSync(file);
  const counts = { cari: 0, stok: 0, kart: 0, evrak: 0, atlanan: [] };
  const at = `${next}T00:00:00.000Z`;
  db.exec("BEGIN");
  try {
    for (const [table, column] of PRUNE) db.prepare(`DELETE FROM ${table} WHERE ${column} <= ?`).run(K);
    db.prepare("DELETE FROM bank_lines WHERE event_id IN (SELECT id FROM fin_events WHERE date <= ?)").run(K);
    db.prepare("DELETE FROM fin_events WHERE date <= ?").run(K);
    db.prepare("DELETE FROM invoice_lines WHERE invoice_id IN (SELECT id FROM invoices WHERE issue_date <= ?)").run(K);
    db.prepare("DELETE FROM invoices WHERE issue_date <= ?").run(K);
    db.prepare("DELETE FROM ledger_voucher_lines WHERE voucher_id IN (SELECT id FROM ledger_vouchers WHERE date <= ?)").run(K);
    db.prepare("DELETE FROM ledger_vouchers WHERE date <= ?").run(K);
    // Evrak: plandaki (K'de açık) evrakın ≤K olayları → tek 'devir' olayı; plana girmeyen ≤K evrak (kapanmış) budanır.
    const open = new Map(plan.newYear.evraklar.map(row => [row.evrak, row]));
    db.prepare("DELETE FROM cheque_events WHERE date <= ?").run(K);
    for (const row of db.prepare("SELECT id FROM cheques WHERE issue_date <= ?").all(K)) {
      if (!open.has(row.id)) {
        db.prepare("DELETE FROM cheque_events WHERE cheque_id = ?").run(row.id);
        db.prepare("DELETE FROM cheques WHERE id = ?").run(row.id);
      }
    }
    for (const row of plan.newYear.evraklar) {
      db.prepare("INSERT INTO cheque_events (id, cheque_id, kind, date, amount, account_id, from_status, to_status, note, effects_json, created_by, created_at, devir_run) VALUES (?, ?, 'devir', ?, ?, '', '', ?, ?, '[]', 'devir', ?, ?)")
        .run(row.kimlik, row.evrak, row.tarih, row.minor / 100, row.durum, `Devir · ${row.seriNo || ""}`.trim(), at, run);
      counts.evrak += 1;
    }
    // Cari satırları (planın satırları; vade → belge tarihi sırası — BM-T2-2).
    for (const account of plan.newYear.cariler) {
      const own = account.cari;
      if (!db.prepare("SELECT 1 AS found FROM accounts WHERE id = ?").get(own)) {
        counts.atlanan.push(`${own}:${account.hesap}`);
        continue;
      }
      const lines = [...account.satirlar].sort((a, b) => String(a.vade || "").localeCompare(String(b.vade || "")) || String(a.belge?.tarih || "").localeCompare(String(b.belge?.tarih || "")));
      lines.forEach((line, index) => {
        db.prepare("INSERT INTO account_entries (id, account_id, kind, amount, date, note, source, source_id, due_date, created_by, created_at, devir_run) VALUES (?, ?, ?, ?, ?, ?, '', '', ?, 'devir', ?, ?)")
          .run(`${run}-cari-${own}-${index + 1}`, own, line.yon === "debt" ? "debt" : "credit", line.tutarMinor / 100, line.tarih || next, line.aciklama || "Devir", line.vade || "", at, run);
        counts.cari += 1;
      });
    }
    // Stok (ürün ürün; miktar eksi dahil, değer yearEnd).
    for (const row of plan.newYear.stok) {
      db.prepare("INSERT INTO stock_moves (id, item_id, kind, qty, unit_price, amount, date, note, pay, is_opening, created_by, created_at, devir_run) VALUES (?, ?, ?, ?, ?, ?, ?, 'Devir Açılışı', 'none', 1, 'devir', ?, ?)")
        .run(row.kimlik, row.urun, row.miktar >= 0 ? "in" : "out", Math.abs(row.miktar), row.birimMaliyet, row.degerMinor / 100, row.tarih, at, run);
      counts.stok += 1;
    }
    // Taksit kartı: ≤K tahsilat tek açılış (K+1).
    for (const row of plan.newYear.kartlar) {
      if (!row.odenenMinor) continue;
      db.prepare("INSERT INTO plan_entries (id, plan_id, item_id, kind, amount, date, note, opening, created_by, created_at, devir_run) VALUES (?, ?, NULL, 'in', ?, ?, 'Devir Açılışı', 1, 'devir', ?, ?)")
        .run(row.kimlik, row.kart, row.odenenMinor / 100, row.tarih, at, run);
      db.prepare("UPDATE plans SET devir_run = ?, devir_open_minor = ? WHERE id = ?").run(run, row.kalanMinor, row.kart);
      counts.kart += 1;
    }
    const years = [{ year: String(plan.meta.yil), cutoff: K, runId: run, at: new Date().toISOString() }];
    db.prepare("INSERT INTO settings (key, value, updated_at) VALUES ('devir.years', ?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value").run(JSON.stringify(years), at);
    db.prepare("INSERT INTO settings (key, value, updated_at) VALUES ('ledger.lockedUntil', ?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value").run(lock ? K : "", at);
    db.exec("COMMIT");
  } catch (error) {
    db.exec("ROLLBACK");
    throw error;
  } finally {
    db.close();
  }
  const server = await startTestServer({ dataDir, backupDir: path.join(root, "backups"), ...(now ? { now } : {}), env: { HUKUK_LICENSE_URL: "http://127.0.0.1:9" } });
  const api = apiOf(await loginAdmin(server));
  const store = server.app.store;
  // İşaretleme store'un para kapısının DIŞINDAN (D4b kopyada kendi bağlantısıyla yazar; burada yalnız devir_run / açılış günü — tutar değişmez).
  const mark = (sql, ...args) => server.app.db.prepare(sql).run(...args);
  try {
  // Kasa açılışı (programın API'si) → devir satırı.
  if (plan.newYear.kasa.minor) {
    const res = await api.post("/api/workspace/cash/opening", { amount: trAmount(plan.newYear.kasa.minor), date: plan.newYear.kasa.tarih });
    if (res.status !== 200) throw new Error(`kasa açılışı: ${res.status} ${JSON.stringify(res.data).slice(0, 300)}`);
    mark("UPDATE cash_entries SET devir_run = ? WHERE is_opening = 1 AND date = ?", run, plan.newYear.kasa.tarih);
  }
  // Banka açılışları: K'de var olan HER hesap (tasarım §1.3 / G3: opening_date K+1) — tutar planın satırı, satırı yoksa (K bakiyesi 0) 0; programın API'si → devir satırı.
  const bankMinor = new Map(plan.newYear.banka.filter(row => row.bankaHesabi).map(row => [row.bankaHesabi, row.minor]));
  for (const account of store.all("SELECT id FROM bank_accounts WHERE opening_date <= ? ORDER BY id", K)) {
    mark("UPDATE bank_accounts SET opening_date = ? WHERE id = ?", next, account.id);
    const res = await api.post(`/api/workspace/bank/accounts/${account.id}/opening`, { date: next, amount: trAmount(bankMinor.get(account.id) || 0), confirmed: true });
    if (res.status !== 200) throw new Error(`banka açılışı: ${res.status} ${JSON.stringify(res.data).slice(0, 300)}`);
    mark("UPDATE fin_events SET devir_run = ? WHERE bank_ref = ? AND type = 'opening' AND status = 'active'", run, account.id);
  }
  } catch (error) {
    await server.close();
    throw error;
  }
  return { server, api, store, plan, run, counts, root };
}
