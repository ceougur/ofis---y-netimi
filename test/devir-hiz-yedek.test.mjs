// 2.5.2 A 20 (H1) — devir yedeğinin veri tabanı kopyası İŞ PARÇACIĞINDA (lib/devir/hiz-yedek.mjs createBackupInWorker) ana iş parçacığındaki createBackup ile EŞDEĞER
// (ders 47: hız düzeltmesi sonucu değiştirmez). Aynı veride, aynı seçeneklerle (aynı zaman damgası) iki yedek: ana iş parçacığı (şirketin açık bağlantısıyla — bugünkü
// yol) ve iş parçacığı (canlı dosyaya kısa süreli salt okunur bağlantı). Beklenen: dosya adı, kimlik, kullanım defteri satırları ve BÜTÜN tabloların satırları aynı;
// denetim noktası yapılmamış (WAL'da duran) son kayıt iş parçacığı yedeğinde de VAR; dosya bulunamazsa hata (yedek dosyası bırakılmaz).
// Dosyaya dokunan test (ders 48): yedek klasörleri testin kendi geçici klasöründe; Windows'ta da aynı (yol ayırıcısı path ile).
// DERS 59 — hangi yanlış kod bu testi geçerdi? (1) WAL'ı görmeyen (yalnız ana dosyayı kopyalayan) kod: son kayıt bilerek denetim noktası YAPILMADAN yazılır ve
// sayılır (WAL'daki satır sayısı > 0 doğrulanır). (2) Kimliği / kullanım defterini yazmayan kod: iki tablo ayrıca karşılaştırılır ve satır sayıları > 0.
// (3) Başka dosyadan (ör. boş şirket) yedek alan kod: cari adları ve satır sayıları karşılaştırılır. Ayırt edemediği: VACUUM INTO'nun sayfa düzeni (bayt bayt
// aynılık ölçülür ve yazılır ama şart değildir — içerik aynıdır).
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { DatabaseSync } from "node:sqlite";
import { after, before, describe, it } from "node:test";
import { boot, must } from "./banka-210-ortak.mjs";

const workerModule = await import("../server/lib/devir/hiz-yedek.mjs").catch(() => null);
const { createBackup } = await import("../server/lib/backup.mjs");

const dump = file => {
  const db = new DatabaseSync(file, { readOnly: true });
  try {
    const tables = db.prepare("SELECT name FROM sqlite_master WHERE type = 'table' AND name NOT LIKE 'sqlite_%' ORDER BY name").all().map(row => row.name);
    const out = {};
    // Satırlar sıralı metin olarak (rowid'siz tablolar da var).
    // Zaman alanı hariç (ders 47): yedek kimliğinin createdAt'i yedeğin alındığı an (iki yedek farklı anda alınır).
    for (const table of tables) out[table] = JSON.stringify(db.prepare(`SELECT * FROM "${table}"`).all().map(row => JSON.stringify(row).replace(/createdAt\\{1,3}":\\{1,3}"[0-9T:.\-Z]+/g, "createdAt")).sort());
    out.__schema = JSON.stringify(db.prepare("SELECT type, name, sql FROM sqlite_master ORDER BY type, name").all());
    return out;
  } finally {
    db.close();
  }
};
const sha = file => createHash("sha256").update(readFileSync(file)).digest("hex");

describe("A 20 (H1) — devir yedeğinin VACUUM INTO'su iş parçacığında, ana iş parçacığındakiyle eşdeğer", () => {
  let ctx;
  let dir;
  let main;
  let worker;
  let walFrames = 0;
  const options = { label: "devir-oncesi-2026", keep: 1000, company: { id: "sirket-001", code: "001", name: "Şirket Bir" }, stamp: "2027-02-10T09-00-00-000Z", usageRows: [{ company_id: "sirket-001", company_code: "001", ettn: "e-1", env: "test", kind: "efatura", month: "2026-12", invoice_id: "f-1", source: "edm", created_at: "2026-12-01" }], moveRetry: true };
  before(async () => {
    ctx = await boot({ now: { time: "2027-02-10T12:00:00+03:00", fixed: true } });
    dir = mkdtempSync(path.join(tmpdir(), "devir-hiz-yedek-"));
    for (let i = 0; i < 40; i += 1) await must(`cari ${i}`, ctx.api.post("/api/workspace/accounts", { name: `Işık Cari ${i}`, type: i % 2 ? "customer" : "supplier" }));
    // Son kayıt denetim noktası YAPILMADAN (WAL'da) durur.
    ctx.app.db.exec("PRAGMA wal_checkpoint(TRUNCATE)");
    await must("son cari", ctx.api.post("/api/workspace/accounts", { name: "Şimdi Eklenen Ğ Cari", type: "customer" }));
    walFrames = Number(ctx.app.db.prepare("PRAGMA wal_checkpoint(PASSIVE)").get()?.log ?? 0);
    main = createBackup(ctx.app.db, path.join(dir, "ana"), options);
    if (workerModule) worker = await workerModule.createBackupInWorker({ dbPath: ctx.app.config.dbPath, backupDir: path.join(dir, "is"), options });
  });
  after(async () => {
    await ctx?.server.close();
    if (dir) rmSync(dir, { recursive: true, force: true, maxRetries: 10, retryDelay: 200 });
  });

  it("iş parçacığı yedeği aynı adla, aynı kimlikle alınır", () => {
    assert.ok(workerModule, "lib/devir/hiz-yedek.mjs yok");
    assert.ok(walFrames > 0, "son kayıt WAL'da değil (test ayırt edici değil)");
    assert.equal(worker.name, main.name);
    assert.equal(worker.identity, main.identity);
    assert.deepEqual(worker.company, main.company);
    assert.equal(worker.folder, "is");
    assert.ok(worker.size > 0);
  });
  it("bütün tabloların satırları ve şema aynı (WAL'daki son kayıt dahil)", () => {
    assert.ok(workerModule, "lib/devir/hiz-yedek.mjs yok");
    const a = dump(main.path);
    const b = dump(worker.path);
    assert.deepEqual(Object.keys(b), Object.keys(a));
    for (const table of Object.keys(a)) assert.equal(b[table], a[table], `tablo farklı: ${table}`);
    assert.ok(/Şimdi Eklenen Ğ Cari/.test(b.accounts), "WAL'daki son kayıt yedekte yok");
    assert.ok(JSON.parse(b.edoc_usage_defter).length === 1 && JSON.parse(b.edoc_usage_defter).length === JSON.parse(a.edoc_usage_defter).length, "kullanım defteri yazılmadı");
    console.log(`# bayt bayt aynı: ${sha(main.path) === sha(worker.path) ? "EVET" : "HAYIR"} (${main.size} / ${worker.size} bayt)`);
  });
  it("veri dosyası yoksa iş parçacığı hata verir, yarım yedek bırakmaz", async () => {
    assert.ok(workerModule, "lib/devir/hiz-yedek.mjs yok");
    const target = path.join(dir, "yok");
    await assert.rejects(() => workerModule.createBackupInWorker({ dbPath: path.join(dir, "olmayan.sqlite"), backupDir: target, options }));
    let left = [];
    try {
      left = (await import("node:fs")).readdirSync(target);
    } catch {
      left = [];
    }
    assert.deepEqual(left.filter(name => name.endsWith(".sqlite")), []);
  });
});
