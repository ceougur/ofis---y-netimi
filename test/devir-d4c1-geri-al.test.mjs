// 2.5.2 D4c TUR 1 — DEVRİ GERİ AL (docs/devir/2.5.2-DEVAM/d4c1-tasarim.md §1–§3): 002 canlı Geri Al (iki şirkette yalnız seçilen), 001 hazırlık + yeniden başlatma, "devirden sonra
// girilen kayıt" sayımı ve ikinci onay, onay / parola / gerekçe redleri, Geri Al → yeniden devir (ilk devirle aynı Devir Raporu), Geri Al'dan sonra genel geri yükleme, belgeler / mesaj arşivi
// (eksikler tamamlanır, üzerine yazılmaz), secret.key canlı kalır. Sayılar veri tabanından (canlı dosya, arsiv/, arsiv/silinen/, kayıt defteri, devir.years, yedek listesi) ve yanıt gövdesinden
// (ders 3). Sahte saat: K = 31.12.2026, işlem günü 05.01.2027 (ders 13). Veri takas şartını tutan senaryo (BM-D4B2-1: açık kalemsiz / evraksız / KDV'siz).
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { after, describe, it } from "node:test";
import { removeTestDir } from "./helpers.mjs";
import { integrityOk } from "./banka-210-ortak.mjs";
import { ROOT, YEAR, K, NOW, at, basicScenario, boot, dataDigest, devirYearsOf, readAll, restart, takas } from "./fixtures/devir-d4b2-ortak.mjs";
import { ADMIN_PASSWORD, dataDirOf, devirBackupsOf, geriAl, liveOf, must, onBilgi, startGeriAl, tablesOf, trashedArchives, waitUndo } from "./fixtures/devir-d4c1-ortak.mjs";

const routes = await import("../server/routes/devir.mjs");
const undoLib = await import("../server/lib/devir/undo.mjs").catch(() => null);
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
const hasUndo = () => assert.ok(undoLib && typeof undoLib.undoTargetOf === "function", "Devri Geri Al yok (eski kod)");
const cashOf = async (api, company) => (await must("kasa", api.get(at("/api/workspace/cash", company)))).totals.balance;
const archiveFile = (dataDir, year = YEAR) => path.join(dataDir, "arsiv", String(year), "destekofis.sqlite");
/** Devirden sonra (saat ilerletilerek) iki kayıt girilir, bir cari güncellenir: beklenen sayım eklenen 2, değişen 1. */
async function afterDevirRecords(side, api, company, ids) {
  side.server.clock.advance(60 * 60_000);
  await must("devirden sonra kasa", api.post(at("/api/workspace/cash", company), { kind: "out", amount: "12", date: "2027-01-05", description: "Devirden sonra gider" }));
  await must("devirden sonra cari", api.post(at(`/api/workspace/accounts/${ids.c}/entries`, company), { kind: "debt", amount: "7", date: "2027-01-05", note: "Devirden sonra borç" }));
  await must("devirden sonra cari adı", api.put(at(`/api/workspace/accounts/${ids.c}`, company), { name: "Kapalı Müşteri (Yeni Ad)", type: "customer" }));
}

describe("D4c tur 1 — 002 Devri Geri Al (canlı; iki şirkette yalnız seçilen)", () => {
  it("002: ön bilgi (yedek tamam, devirden sonra 3 kayıt), ikinci onay, Geri Al → canlı devir öncesi hâliyle BİREBİR, arşiv kaydı yok, klasör arsiv/silinen'de, iz; 001 aynen", async () => {
    hasUndo();
    const side = track(await boot({ now: NOW }));
    const api = side.api;
    const second = (await must("002", api.post("/api/companies", { name: "Geri Al İkinci" }))).company;
    const ids = await basicScenario(api, second.id);
    await basicScenario(api, ROOT);
    const dataDir2 = dataDirOf(side, second.id);
    const live2 = liveOf(side, second.id);
    const live1 = side.server.app.config.dbPath;
    const before2 = dataDigest(live2);
    const tablesBefore = tablesOf(live2);
    const root1Before = dataDigest(live1);
    const cashBefore = await cashOf(api, second.id);
    const { job } = await takas(api, { company: second.id });
    assert.equal(job.state, "done", `takas: ${JSON.stringify(job.nedenler || []).slice(0, 600)}`);
    await afterDevirRecords(side, api, second.id, ids);
    const postDevirCash = await cashOf(api, second.id);
    assert.equal(postDevirCash, cashBefore - 12, "ön koşul: devirden sonra gider yazıldı");
    // Ön bilgi: yalnız okur; sayım eklenen 2 (kasa + cari hareketi), değişen 1 (cari adı), silinen 0.
    const info = await must("ön bilgi", onBilgi(api, second.id));
    assert.deepEqual(info.nedenler, []);
    assert.equal(info.yil, YEAR);
    assert.equal(info.kesim, K);
    assert.equal(info.devirCalisma, job.runId);
    assert.equal(info.yedek.ad, job.yedek, "devir öncesi yedek = devrin aldığı yedek");
    assert.equal(info.yenidenBaslatma, false);
    assert.deepEqual([info.sonrakiKayit.toplam, info.sonrakiKayit.eklenen, info.sonrakiKayit.degisen, info.sonrakiKayit.silinen], [3, 2, 1, 0], JSON.stringify(info.sonrakiKayit));
    assert.deepEqual(info.sonrakiKayit.tablolar.map(row => [row.ad, row.eklenen, row.degisen, row.silinen]), [["Cariler", 0, 1, 0], ["Cari Hareketleri", 1, 0, 0], ["Kasa Hareketleri", 1, 0, 0]]);
    assert.equal(info.ikinciOnayGerekli, true);
    // İkinci onay: sayı verilmezse / yanlışsa 409 (dört alan, sayı iletide); veri değişmez.
    const liveMid = dataDigest(live2);
    const noSecond = await startGeriAl(api, { company: second.id, code: second.code });
    assert.equal(noSecond.status, 409);
    assert.equal(noSecond.code, "geri-al:ikinci-onay");
    assert.match(noSecond.error, /devrinden sonra şirkette 3 kayıt girildi ya da değişti \(Cariler 1, Cari Hareketleri 1 ve Kasa Hareketleri 1\)/);
    assert.match(noSecond.error, /Yapılacaklar: \(1\)/);
    const wrongSecond = await startGeriAl(api, { company: second.id, code: second.code, kayitSayisi: 2 });
    assert.equal(wrongSecond.status, 409);
    assert.match(wrongSecond.error, /onayladığınız sayı 2 idi/);
    assert.equal(dataDigest(live2), liveMid, "redlerde veri aynen");
    assert.equal((await devirBackupsOf(api, second.id)).length, 1, "redlerde yedek alınmadı");
    // GERİ AL.
    const started = await startGeriAl(api, { company: second.id, code: second.code, kayitSayisi: 3 });
    assert.equal(started.status, 200, JSON.stringify(started.data).slice(0, 600));
    const undo = await waitUndo(api, started.data.id);
    assert.equal(undo.state, "done", `geri al: ${JSON.stringify(undo.nedenler || []).slice(0, 900)}`);
    assert.equal(undo.uyarilar, undefined, `uyarı yok: ${JSON.stringify(undo.uyarilar || [])}`);
    assert.equal(undo.canli.ayni, false);
    // Canlı = devir öncesi (şirket verisinin özeti ve tablo tablo sayılar + para toplamları BİREBİR).
    assert.equal(dataDigest(live2), before2, "canlı devir öncesi hâliyle aynı (veri özeti)");
    assert.deepEqual(tablesOf(live2), tablesBefore, "tablo tablo satır sayısı + para toplamları devir öncesiyle aynı");
    assert.deepEqual(devirYearsOf(live2), [], "devir.years boş");
    assert.equal(await cashOf(api, second.id), cashBefore, "Kasa devir öncesi bakiye (devirden sonraki 12 TL gider yok)");
    // Arşiv: kayıt yok, klasör arsiv/silinen/<zaman>/2026/ (dosya + Devir Raporu klasörle birlikte), sahipsiz yok.
    assert.equal(side.server.app.companies.archiveOf(second.id, YEAR), null, "arşiv kaydı kaldırıldı");
    assert.equal(existsSync(path.join(dataDir2, "arsiv", YEAR)), false, "arsiv/2026 yerinde değil");
    const trashed = trashedArchives(dataDir2);
    assert.equal(trashed.length, 1, "arşiv klasörü kaldırılmış arşivlere TAŞINDI (silinmedi)");
    assert.ok(existsSync(path.join(trashed[0], "destekofis.sqlite")), "arşiv dosyası duruyor");
    assert.equal(JSON.parse(readFileSync(path.join(trashed[0], "devir-raporu.json"), "utf8")).runId, job.runId, "Devir Raporu klasörle birlikte taşındı");
    assert.equal(undo.sonuc.arsivTasindi, path.relative(dataDir2, trashed[0]).split(path.sep).join("/"));
    assert.deepEqual(side.server.app.companies.orphanArchives().filter(item => item.companyId === second.id), []);
    // Yedekler: devir öncesi + devri-geri-al-öncesi (kalıcı); devirden sonra girilen kayıtlar YALNIZ geri-al-öncesi yedeğinde.
    const list = await devirBackupsOf(api, second.id);
    assert.deepEqual(list.map(item => [item.label, item.state]).sort(), [["devir-oncesi-2026", "tamam"], ["devri-geri-al-oncesi-2026", "tamam"]]);
    const geriAlYedek = list.find(item => item.label === "devri-geri-al-oncesi-2026");
    assert.equal(undo.yedek, geriAlYedek.name);
    const backupDir = path.join(side.server.app.backups.folderOf(side.server.app.companies.get(second.id)), "devir-yedekleri", geriAlYedek.name);
    const backupDb = path.join(backupDir, geriAlYedek.database);
    assert.equal(readAll(backupDb, "SELECT COUNT(*) AS n FROM cash_entries WHERE description = 'Devirden sonra gider'")[0].n, 1, "devirden sonraki gider geri-al-öncesi yedeğinde");
    assert.equal(readAll(live2, "SELECT COUNT(*) AS n FROM cash_entries WHERE description = 'Devirden sonra gider'")[0].n, 0, "canlıda yok");
    assert.ok(existsSync(path.join(backupDir, "arsiv", YEAR, "destekofis.sqlite")), "geri-al-öncesi yedek arşivi de taşır");
    // İz + son durum; günlük silindi; kip kapandı (K günü yazımı da artık serbest — devir tabanı yok).
    const audits = readAll(live2, "SELECT type, entity_id AS entity, payload_json AS p FROM audit_events WHERE type LIKE 'devir.%'");
    assert.deepEqual(audits.map(row => [row.type, row.entity]), [["devir.undone", undo.id]]);
    const payload = JSON.parse(audits[0].p);
    assert.deepEqual([payload.year, payload.devirRunId, payload.reason, payload.records], [YEAR, job.runId, "Aralık faturası eksik girilmişti", 3]);
    assert.equal(JSON.parse(readAll(live2, "SELECT value FROM settings WHERE key = 'devir.lastUndo'")[0].value).ok, true);
    assert.equal(existsSync(path.join(dataDir2, "devri-geri-al.json")), false, "günlük silindi");
    assert.equal((await api.post(at("/api/workspace/cash", second.id), { kind: "out", amount: "5", date: K, description: "K günü — devir öncesi" })).status, 200, "kip kapandı; K günü yazılabilir (devir geri alındı)");
    await integrityOk({ get: url => api.get(at(url, second.id)) }, "geri alınan 002");
    // 001 aynen (yalnız seçilen).
    assert.equal(dataDigest(live1), root1Before, "001'in verisi aynen");
    assert.equal(side.server.app.companies.archivesOf(ROOT).length, 0);
  });
});
