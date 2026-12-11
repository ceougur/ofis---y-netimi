// 2.5.2 D4b TUR 2 — devrin TAKASI (docs/devir/2.5.2-DEVAM/d4b2-tasarim.md §1–§3): 002 canlı takas, 001 hazırlık + yeniden başlatma, iki şirkette yalnız seçilen, takas şartı (bekleyen
// değişmez kırmızıyken takas YOK), başlatma redleri (hesabı atanmamış banka, bekleyen 001 geri yüklemesi), ikinci devir isteği / bakımdaki şirket, bakım kapısının dört alanlı iletisi.
// Sayılar veri tabanından (canlı dosya, arşiv dosyası, kayıt defteri, devir.years) ve yanıt gövdesinden (ders 3). Sahte saat: K = 31.12.2026, işlem günü 05.01.2027 (ders 13).
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { after, describe, it } from "node:test";
import { removeTestDir } from "./helpers.mjs";
import { integrityOk } from "./banka-210-ortak.mjs";
import { ROOT, YEAR, K, NOW, at, basicScenario, boot, dataDigest, devirYearsOf, fileSha, must, readAll, restart, startTakas, takas, waitJob } from "./fixtures/devir-d4b2-ortak.mjs";

const routes = await import("../server/routes/devir.mjs");
const roots = [];
const servers = [];
const track = side => {
  roots.push(side.server.root);
  servers.push(side.server);
  return side;
};
after(async () => {
  for (const server of servers) await server.app.close().catch(() => {});
  for (const dir of roots) removeTestDir(dir);
});
const archiveFile = (dataDir, year = YEAR) => path.join(dataDir, "arsiv", String(year), "destekofis.sqlite");
const balanceOf = async (api, company, accountId) => {
  const value = (await must("cari", api.get(at(`/api/workspace/accounts/${accountId}`, company)))).totals.balance;
  assert.equal(typeof value, "number");
  return value;
};
const cashOf = async (api, company) => {
  const value = (await must("kasa", api.get(at("/api/workspace/cash", company)))).totals.balance;
  assert.equal(typeof value, "number");
  return value;
};

describe("D4b tur 2 — 002 canlı takas (yeniden başlatma yok), iki şirkette yalnız seçilen", () => {
  it("002 devredilir: arşiv yerinde ve kayıtlı, canlı = doğrulanan yeni yıl kopyası (bayt bayt), devir.years, Devir Raporu kalıcı (plan ↔ ölçüm), denetim izi; 001 aynen; Mutabakat iki dosyada yeşil", async () => {
    assert.ok(typeof routes.unwrittenMoney === "function", "takas yok (eski kod)");
    const side = track(await boot({ now: NOW }));
    const api = side.api;
    const second = (await must("002", api.post("/api/companies", { name: "Takas İkinci" }))).company;
    const ids = await basicScenario(api, second.id);
    await basicScenario(api, ROOT);
    const dataDir2 = side.server.app.companies.dirsOf(side.server.app.companies.get(second.id)).dataDir;
    const live2 = path.join(dataDir2, "destekofis.sqlite");
    const live1 = side.server.app.config.dbPath;
    const root1Before = dataDigest(live1);
    const cashBefore = await cashOf(api, second.id);
    const accountBefore = await balanceOf(api, second.id, ids.c);
    const { job } = await takas(api, { company: second.id });
    assert.equal(job.state, "done", `takas: ${JSON.stringify(job.nedenler || []).slice(0, 900)}`);
    assert.equal(job.mode, "takas");
    assert.equal(job.takas.yontem, "canli");
    assert.equal(job.takas.canliKopyaIleAyni, true, "canlı dosya doğrulanan kopyanın baytı baytına aynısı");
    assert.equal(job.canli.ayni, false);
    assert.equal(job.uyarilar, undefined, "uyarı yok");
    // Arşiv: yerinde, kayıtlı (özet dosyayla aynı), işareti bu çalışmanın.
    const file = archiveFile(dataDir2);
    assert.ok(existsSync(file), "arşiv dosyası yerinde");
    const entry = side.server.app.companies.archiveOf(second.id, YEAR);
    assert.equal(entry.runId, job.runId);
    assert.equal(entry.sha256, fileSha(file), "kayıttaki özet = dosya");
    assert.equal(entry.cutoff, K);
    assert.equal(entry.backup, job.yedek);
    const mark = JSON.parse(readAll(file, "SELECT value FROM settings WHERE key = 'devir.archive'")[0].value);
    assert.equal(mark.runId, job.runId);
    assert.deepEqual(devirYearsOf(live2).map(item => [item.year, item.cutoff, item.runId]), [[YEAR, K, job.runId]]);
    // Çalışma klasörü kalmadı; arşiv şirket sınırına sayılmaz (Şirketler'de iki şirket).
    assert.equal(existsSync(path.join(dataDir2, "devir-calisma", job.runId)), false, "çalışma klasörü silindi");
    assert.equal(side.server.app.companies.list().length, 2);
    // Devir Raporu kalıcı: ölçümlü rapor, Hesaplar bölümünde Plan ↔ Ölçüm farkı her satırda 0,00 TL.
    const report = JSON.parse(readFileSync(path.join(dataDir2, "arsiv", YEAR, "devir-raporu.json"), "utf8"));
    assert.equal(report.runId, job.runId);
    assert.ok(report.rapor.headers.includes("Plan ↔ Ölçüm Farkı"), report.rapor.headers.join(", "));
    const hesaplar = report.rapor.rows.filter(row => row[0] === "Hesaplar");
    assert.ok(hesaplar.length >= 3, "Hesaplar bölümü dolu");
    for (const row of hesaplar) assert.equal(row.at(-1), "0,00 TL", `plan ↔ ölçüm: ${row.join(" | ")}`);
    assert.ok(report.degismezler.every(row => row.ok), "değişmezlerin hepsi yeşil");
    // 001 aynen (yalnız seçilen devredilir).
    assert.equal(dataDigest(live1), root1Before, "001'in verisi aynen");
    assert.equal(side.server.app.companies.archivesOf(ROOT).length, 0);
    assert.deepEqual(devirYearsOf(live1), []);
    // Takastan SONRA: yeni yıl ve arşiv açılır, Mutabakat iki dosyada yeşil; devirli = devirsiz (Kasa, cari bakiyesi).
    await integrityOk({ get: url => api.get(at(url, second.id)) }, "yeni yıl");
    await integrityOk({ get: url => api.get(at(`${url}?hofArchive=${YEAR}`, second.id)) }, "arşiv");
    const cashAfter = await cashOf(api, second.id);
    assert.equal(cashAfter, cashBefore, "Kasa bakiyesi devirden önceki ile aynı");
    assert.equal(cashBefore, 50944, "Kasa: 50.000 açılış − 25 K günü − 75 Ocak + 1.000 Aralık tahsilatı + 44 Ocak tahsilatı");
    const accountAfter = await balanceOf(api, second.id, ids.c);
    assert.equal(accountAfter, accountBefore, "cari bakiyesi aynı");
    assert.equal(accountBefore, 289, "cari: 333 borç − 44 Ocak tahsilatı");
    // Yeni yılda K ve öncesine yazım yok (devir tabanı); K sonrası yazım çalışır (kip kapandı).
    assert.equal((await api.post(at("/api/workspace/cash", second.id), { kind: "out", amount: "5", date: "2027-01-05", description: "Takastan sonra" })).status, 200, "kip kapandı");
    assert.notEqual((await api.post(at("/api/workspace/cash", second.id), { kind: "out", amount: "5", date: K, description: "K günü — devir tabanı" })).status, 200, "K ve öncesi yazılamaz");
    // Denetim izi yeni yıl dosyasında.
    const audits = readAll(live2, "SELECT type, entity_id AS entity FROM audit_events WHERE type = 'devir.completed'");
    assert.deepEqual(audits, [{ type: "devir.completed", entity: job.runId }]);
    // Arşivde K sonrası satır yok, yeni yılda K ve öncesi satır yok (cari / kasa).
    assert.equal(readAll(file, "SELECT COUNT(*) AS n FROM cash_entries WHERE date > ?", K)[0].n, 0);
    assert.equal(readAll(live2, "SELECT COUNT(*) AS n FROM account_entries WHERE date <= ?", K)[0].n, 0);
  });
});

describe("D4b tur 2 — 001: hazırlık + yeniden başlatma (ortak katman canlıdan; kip yeniden başlatmaya kadar açık)", () => {
  it("001 devri: hazırlık + arşiv + kayıt yeniden başlatmadan ÖNCE; bekleyişte yazma 503 (dört alan), ortak katman yazımı açık; açılışta yeni yıl, kayıt, Mutabakat, iz; geri yükleme bildirimi yok", async () => {
    assert.ok(typeof routes.unwrittenMoney === "function", "takas yok (eski kod)");
    const side = track(await boot({ now: NOW }));
    const api = side.api;
    const ids = await basicScenario(api, ROOT);
    const restarts = [];
    side.server.app.onRestartRequest(reason => restarts.push(reason));
    const accountBefore = await balanceOf(api, ROOT, ids.c);
    const cashBefore = await cashOf(api, ROOT);
    const live = side.server.app.config.dbPath;
    const dataDir = side.server.dataDir;
    const before = dataDigest(live);
    const { job } = await takas(api);
    assert.equal(job.state, "done", JSON.stringify(job.nedenler || []).slice(0, 900));
    assert.equal(job.takas.yontem, "yeniden-baslatma");
    assert.deepEqual(job.takas.yenidenBaslatma, { gerekli: true, istendi: true });
    for (let i = 0; i < 100 && !restarts.length; i += 1) await new Promise(resolve => setTimeout(resolve, 20));
    assert.deepEqual(restarts, ["devir"], "servis yöneticisinden yeniden başlatma istendi");
    assert.equal(job.uyarilar.length, 1);
    assert.equal(job.uyarilar[0].kod, "yeniden-baslatma");
    assert.match(job.uyarilar[0].metin, /“001 · .+” şirketinin 2026 yılı devri hazırlandı ve arşivi yerine kondu/);
    // Hazırlık + arşiv + kayıt yerinde; canlı henüz ESKİ hâlinde.
    const marker = JSON.parse(readFileSync(path.join(dataDir, "geri-yukleme.json"), "utf8"));
    assert.deepEqual(marker.devir, { runId: job.runId, year: YEAR, cutoff: K });
    assert.equal(marker.devirCheck, undefined, "devir denetimi AÇIK (tasarım notu §3)");
    assert.ok(existsSync(marker.source), "hazırlanan yeni yıl dosyası");
    const stagedDigest = dataDigest(marker.source);
    assert.equal(side.server.app.companies.archiveOf(ROOT, YEAR).runId, job.runId);
    assert.equal(dataDigest(live), before, "yeniden başlatmadan önce canlı aynen");
    // Bekleyişte: şirket verisine yazma 503 (dört alanlı ileti, yeniden başlatma cümlesi); ortak katman (kullanıcı ekleme) açık.
    const blocked = await api.post("/api/workspace/cash", { kind: "out", amount: "5", date: "2027-01-05", description: "Bekleyişte" });
    assert.equal(blocked.status, 503);
    assert.equal(blocked.code, "maintenance");
    assert.equal(blocked.data.ileti.kod, "bakim-kapisi");
    assert.match(blocked.data.error, /yıl sonu devri hazırlandı, program yeniden başlatılmayı bekliyor; bu sırada kayıt girilemez/);
    assert.match(blocked.data.error, /Yapılacaklar: \(1\) Programın yeniden başlamasını bekleyin/);
    const user = await api.post("/api/admin/users", { username: "bekleyis", name: "Bekleyişte Eklenen", password: "Bekleyis-2026!", role: "personel", mustChangePassword: false });
    assert.equal(user.status, 200, `ortak katman yazımı: ${JSON.stringify(user.data).slice(0, 300)}`);
    // Bekleyişte ikinci devir isteği (öbür şirket ya da aynı şirket) — 503 (ortak katman devir yazmaları bakımda kapalı).
    const second = await api.post("/api/admin/devir/uygula", { company: ROOT, cutoff: K, option: "borc-alacak", previewId: "yok" });
    assert.equal(second.status, 503);
    // YENİDEN BAŞLATMA.
    const next = track(await restart(side));
    const staged = next.server.app.stagedRestore;
    assert.equal(staged.ok, true, staged.error);
    assert.deepEqual(staged.devir, { runId: job.runId, year: YEAR, cutoff: K });
    const live2 = next.server.app.config.dbPath;
    assert.deepEqual(devirYearsOf(live2).map(item => [item.year, item.runId]), [[YEAR, job.runId]]);
    assert.equal(dataDigest(live2), stagedDigest, "canlı = hazırlanan yeni yıl (şirket verisi)");
    assert.equal(next.server.app.companies.archiveOf(ROOT, YEAR).runId, job.runId);
    assert.equal(existsSync(path.join(dataDir, "geri-yukleme.json")), false, "hazırlık uygulandı, işaret silindi");
    assert.equal(readAll(live2, "SELECT COUNT(*) AS n FROM settings WHERE key = 'invoice.restoreNotice'")[0].n, 0, "devir geri yükleme bildirimi yazmaz");
    assert.deepEqual(readAll(live2, "SELECT username FROM users WHERE username = 'bekleyis'"), [{ username: "bekleyis" }], "bekleyişte eklenen kullanıcı korundu (ortak katman canlıdan)");
    assert.deepEqual(readAll(live2, "SELECT type, entity_id AS entity FROM audit_events WHERE type LIKE 'devir.%'"), [{ type: "devir.completed", entity: job.runId }]);
    assert.equal(JSON.parse(readAll(live2, "SELECT value FROM settings WHERE key = 'devir.lastSwap'")[0].value).ok, true);
    const maintenance = await must("bakım", next.api.get("/api/admin/maintenance"));
    assert.equal(maintenance.lastAborted, null, "devir yeniden başlatması 'yarıda kalan bakım' değildir");
    await integrityOk(next.api, "001 yeni yıl");
    await integrityOk({ get: url => next.api.get(`${url}?hofArchive=${YEAR}`) }, "001 arşiv");
    assert.equal(await cashOf(next.api, ROOT), cashBefore, "Kasa bakiyesi aynı");
    const accountAfter = await balanceOf(next.api, ROOT, ids.c);
    assert.equal(accountAfter, accountBefore, "cari bakiyesi aynı");
    assert.equal(accountBefore, 289, "cari: 333 borç − 44 Ocak tahsilatı");
    assert.equal((await next.api.post("/api/workspace/cash", { kind: "out", amount: "5", date: "2027-01-05", description: "Açılıştan sonra" })).status, 200, "kip kalktı");
  });
});

describe("D4b tur 2 — takas şartı ve başlatma redleri (canlı aynen)", () => {
  // BEKLENTİ BİLEREK DEĞİŞTİ (2.5.2 D4a TUR 3 — d4a3 rapor İş 8): TUR 2'nin örneği (açık kalemli cari: Aralık borç 10.000, tahsil 4.000) artık bütün değişmezlerde YEŞİL → takas geçer
  // (test/devir-d4a3-kuyruk.test.mjs). 'Bekleyen' sınıfı boşalmadı: K sonrası eski yıl faturasına bağlanan tahsilat (Kapatılacak Fatura → devir kalemi, BM-T2-1 = (b)) yeni yılın Mutabakat
  // Testi'nde 'Fatura kapama bağı ve mahsup fişleri' kırmızısı (lib/integrity.mjs — bu turun sınırı dışı) → örnek o veri.
  // BEKLENTİ BİLEREK DEĞİŞTİ (2.5.2 D4a TUR 4 — İş 2c, d4a4-rapor): o kırmızı kapandı (denetim devir kalemini tanır; test/devir-d4a4-bekleyen.test.mjs — aynı veriyle takas KANCASIZ geçer).
  // Açık kalan 'bekleyen' sınıfı: K'de BANKADA tahsilde olan evrak (≤K Bankaya Tahsile Ver) — yeni yılın Mutabakat Testi'nde 'Tahsildeki Çek ve Senetler' kırmızısı (verilme başlığı ≤K
  // budandı; tasarım kararı — d4a4-rapor 'D4a TUR 5'E') → örnek o veri. Takasın durma yolu (ileti, kopyaların silinmesi, canlı aynen) değişmedi.
  // 2.5.2 D4a TUR 5 (İş 4; BM-D4A4-1 (2) = (a) — BEKLENTİ BİLEREK DEĞİŞTİ): K'de bankada tahsildeki evrak artık değişmezi KIRMIZI yapmıyor (verilme kaydı yeni yılda devrin gününe taşınır —
  // test/devir-d4a5-evrak.test.mjs). Değişmezin dişi bu yüzden kopyada bozulan kasa açılışıyla (YALNIZ TEST kancası boz = "kasa"; d4b1-durma ile aynı); evrak senaryosu AYNEN durur.
  it("değişmez kırmızıyken (kopyada kasa açılışı bozuk; K'de bankada tahsilde evrak da var) takas YAPILMAZ: Devir Denetimi Tutmadı, kopyalar silindi, arşiv / kayıt / hazırlık yok", async () => {
    assert.ok(typeof routes.unwrittenMoney === "function", "takas yok (eski kod)");
    const side = track(await boot({ now: NOW }));
    const api = side.api;
    const u = (await must("uzman", api.post("/api/workspace/accounts", { name: "Uzman Müşterisi", type: "customer" }))).id;
    await api.post("/api/workspace/bank/setup/dismiss", {});
    const bank = (await must("banka", api.post("/api/workspace/bank/accounts", { bankName: "Ziraat Bankası", name: "Tahsil Hesabı", kind: "demand", currency: "TRY", useCheque: true, useNote: true, opening: { date: "2026-01-01", amount: "0", confirmed: true } }))).id;
    const cheque = await must("alınan çek", api.post("/api/workspace/cheques", { direction: "in", instrument: "cheque", accountId: u, amount: "400", issueDate: "2026-11-10", dueDate: "2027-01-25", serialNo: "TKS-1", bank: "Ziraat" }));
    await must("Aralık'ta bankaya tahsile", api.post(`/api/workspace/cheques/${cheque.id}/actions`, { action: "bank-deposit", date: "2026-12-10", bankAccountId: bank, method: "cash", cashForce: true }));
    await must("Kasa (açılışı kopyada bozulacak)", api.post("/api/workspace/cash", { kind: "in", amount: "50", date: "2026-12-01", description: "Kasa", cashForce: true }));
    const live = side.server.app.config.dbPath;
    const before = dataDigest(live);
    routes.__devirUygulamaTest.boz = "kasa";
    let job;
    try {
      ({ job } = await takas(api));
    } finally {
      routes.__devirUygulamaTest.boz = "";
    }
    assert.equal(job.state, "stopped");
    assert.equal(job.nedenler[0].kod, "degismez");
    assert.match(job.nedenler[0].neOldu, /^Devrin hazırladığı arşiv ve yeni yıl kopyaları son denetimden geçmedi: /);
    assert.equal(job.calismaSilindi, true);
    assert.equal(dataDigest(live), before);
    assert.equal(existsSync(archiveFile(side.server.dataDir)), false);
    assert.equal(side.server.app.companies.archivesOf(ROOT).length, 0);
    assert.equal(existsSync(path.join(side.server.dataDir, "geri-yukleme.json")), false);
    assert.equal((await api.post("/api/workspace/cash", { kind: "out", amount: "5", date: "2027-01-05", description: "Sonra", cashForce: true })).status, 200, "kip kapandı (Kasa'da nakit yok — eksi Kasa sorusu onaylı)");
  });

  // 2.5.2 D4a TUR 5 (2a; S-D4B2-1 = A — BEKLENTİ BİLEREK DEĞİŞTİ): hesabı atanmamış 102.00 bakiyesi artık başlatma reddi DEĞİL — yeni yıla K+1 açılışıyla yazılır (test/devir-d4a5-atanmamis.test.mjs);
  // önceden 409 'atanmamis-banka' ("… programın bu sürümünde yeni yıla açılış olarak taşınamıyor …"). 001'de bekleyen geri yükleme reddi AYNEN.
  it("başlatma: hesabı atanmamış 102.00 bakiyesi takası DURDURMAZ (S-D4B2-1 = A); 001'de bekleyen geri yükleme — 409, dört alan, yedek alınmaz, bakım açılmaz", async () => {
    assert.ok(typeof routes.unwrittenMoney === "function", "takas yok (eski kod)");
    const side = track(await boot({ now: NOW }));
    const api = side.api;
    const c = (await must("müşteri", api.post("/api/workspace/accounts", { name: "Havaleli Müşteri", type: "customer" }))).id;
    await must("borç", api.post(`/api/workspace/accounts/${c}/entries`, { kind: "debt", amount: "700", date: "2026-11-05", note: "Kasım" }));
    const transfer = await api.post(`/api/workspace/accounts/${c}/entries`, { kind: "in", amount: "700", date: "2026-11-20", note: "Havale", method: "bank" });
    assert.equal(transfer.status, 200, `hesapsız havale: ${JSON.stringify(transfer.data).slice(0, 300)}`);
    const { started } = await startTakas(api);
    assert.equal(started.status, 200, `takas başlatma: ${started.status} ${JSON.stringify(started.data).slice(0, 400)}`);
    const job = await waitJob(api, started.data.id);
    assert.equal(job.state, "done", JSON.stringify(job.error || job.nedenler || {}).slice(0, 800));

    // Bekleyen 001 geri yüklemesi.
    const side2 = track(await boot({ now: NOW }));
    await basicScenario(side2.api, ROOT);
    const backup = await must("yedek", side2.api.post("/api/admin/backups", { company: ROOT }));
    const file = path.join(side2.server.app.backups.folderOf(side2.server.app.companies.get(ROOT)), backup.name || backup.backup?.name);
    side2.server.app.backups.stageRootRestore({ id: "admin", display_name: "Yönetici" }, file);
    const refused = (await startTakas(side2.api)).started;
    assert.equal(refused.status, 409);
    assert.equal(refused.data.ileti?.kod, "bekleyen-geri-yukleme");
    assert.match(refused.data.error, /İlk şirkette \(001\) program yeniden başlayınca uygulanacak bir yedekten geri yükleme bekliyor/);
  });
});

describe("D4b tur 2 — BM-D4B1 (1): K'den sonra ters kaydedilmiş ≤K fiş (ölçüldü → ön denetimin yeni DURDURUR maddesi)", () => {
  it("Aralık fişi Ocak'ta ters kaydedildiyse devir (kuru koşu da, takas da) BAŞLAMAZ — 409, dört alanlı neden; Aralık içinde ters kaydedilen fiş devri durdurmaz", async () => {
    const side = track(await boot({ now: NOW }));
    const api = side.api;
    await basicScenario(api, ROOT);
    const user = { id: "u1", display_name: "Yönetici" };
    const post = (date, key) => side.server.app.ledger.vouchers.post(user, { type: "manual", date, description: `Fiş ${key}`, requestKey: `d4b2-fis-${key}-0001`, lines: [{ account: "770", debit: 10000 }, { account: "500", credit: 10000 }] });
    const reverse = (id, date, key) => must("ters kayıt", api.post(`/api/admin/ledger/vouchers/${id}/reverse`, { requestId: `d4b2-ters-kaydi-${key}-000001`, date }));
    const inside = post("2026-12-10", "ic");
    await reverse(inside.id, "2026-12-20", "ic");
    const late = post("2026-12-15", "gec");
    await reverse(late.id, "2027-01-03", "gec");
    const live = side.server.app.config.dbPath;
    const before = dataDigest(live);
    for (const url of ["/api/admin/devir/uygula-dene", "/api/admin/devir/uygula"]) {
      const { previewOf } = await import("./fixtures/devir-d4b1-ortak.mjs");
      const preview = await previewOf(api, {});
      const res = await api.post(url, { company: ROOT, cutoff: K, option: "borc-alacak", previewId: preview.id });
      assert.equal(res.status, 409, `${url}: ${res.status} ${JSON.stringify(res.data).slice(0, 300)}`);
      assert.equal(res.data.ileti?.nedenler?.[0]?.kod, "ters-kayit-k-sonrasi", `${url}: ${JSON.stringify(res.data).slice(0, 400)}`);
      assert.match(res.data.ileti.nedenler[0].neOldu, /^31\.12\.2026 ve öncesi tarihli 1 fiş 31\.12\.2026 tarihinden sonra ters kaydedilmiş: Fiş 2026-000003 \(15\.12\.2026\) 03\.01\.2027 tarihinde Fiş 2027-000001 ile\.$/);
      assert.match(res.data.ileti.nedenler[0].metin, /Verileriniz değişmedi\.$/);
    }
    assert.equal(dataDigest(live), before, "canlı aynen");
    assert.equal((await must("bakım", api.get("/api/admin/maintenance"))).active.length, 0);
  });
});

describe("D4b tur 2 — aynı anda ikinci devir, bakımdaki şirket (dört alanlı ileti)", () => {
  it("002'nin takası sürerken: 001'e devir isteği 503 (bakım — ortak katman), 002'ye yazma 503 dört alan; bitince ikisi de serbest", async () => {
    assert.ok(typeof routes.unwrittenMoney === "function", "takas yok (eski kod)");
    const side = track(await boot({ now: NOW }));
    const api = side.api;
    const second = (await must("002", api.post("/api/companies", { name: "Eşzamanlı İkinci" }))).company;
    await basicScenario(api, second.id);
    let release;
    const held = new Promise(resolve => (release = resolve));
    const seen = [];
    routes.__devirUygulamaTest.izle = async asama => {
      if (asama !== "takas-kapat") return;
      // Takas adımındayken (şirket kapalı, dosyalar taşınmadan): ikinci devir isteği ve yazma.
      seen.push(await api.post("/api/admin/devir/uygula", { company: ROOT, cutoff: K, option: "borc-alacak", previewId: "yok" }));
      seen.push(await api.post(at("/api/workspace/cash", second.id), { kind: "out", amount: "5", date: "2027-01-05", description: "Takas sırasında" }));
      seen.push(await api.get(at("/api/workspace/cash", second.id)));
      release();
    };
    try {
      const { started } = await startTakas(api, { company: second.id });
      assert.equal(started.status, 200);
      await held;
      const job = await waitJob(api, started.data.id);
      assert.equal(job.state, "done", JSON.stringify(job.nedenler || []).slice(0, 600));
    } finally {
      routes.__devirUygulamaTest.izle = null;
    }
    assert.equal(seen[0].status, 503, "ikinci devir isteği");
    assert.equal(seen[0].data.ileti.kod, "bakim-kapisi");
    assert.equal(seen[1].status, 503, "bakımdaki şirkete yazma");
    assert.match(seen[1].data.error, /^“002 · Eşzamanlı İkinci” şirketinde yıl sonu devri yapılıyor; bu sırada kayıt girilemez\. .+ Yapılacaklar: \(1\) Birkaç dakika sonra yeniden deneyin\. \(2\) .+ Gidilecek yer: Yönetim › Yıl Sonu Devri\. Bu istekle hiçbir kayıt yazılmadı\.$/);
    // "Açmayı denedi → sonra dosya değişti": takas sırasında gelen okuma şirketi YENİDEN AÇMAZ (meşgul — 503), takastan sonra okuma yeni yılı görür.
    assert.equal(seen[2].status, 503, `takas sırasında okuma şirketi açmadı: ${JSON.stringify(seen[2].data).slice(0, 200)}`);
    assert.equal((await api.get(at("/api/workspace/cash", second.id))).status, 200);
    assert.deepEqual(devirYearsOf(path.join(side.server.app.companies.dirsOf(side.server.app.companies.get(second.id)).dataDir, "destekofis.sqlite")).map(item => item.year), [YEAR]);
    assert.equal((await api.post(at("/api/workspace/cash", second.id), { kind: "out", amount: "5", date: "2027-01-05", description: "Sonra" })).status, 200);
  });
});
