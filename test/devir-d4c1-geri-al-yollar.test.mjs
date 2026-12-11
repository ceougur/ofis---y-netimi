// 2.5.2 D4c TUR 1 — DEVRİ GERİ AL'ın öbür yolları (docs/devir/2.5.2-DEVAM/d4c1-tasarim.md §2, §7): 001 (hazırlık + yeniden başlatma), redler (DEVİR NEDEN DURDU), Geri Al → yeniden devir,
// Geri Al'dan sonra genel geri yükleme, belgeler / mesaj arşivi / secret.key, disk dolu, kilitli dosya (Windows benzetimi — ders 48). Veri programın KENDİ API'sinden (ders 17); sayılar veri
// tabanından (canlı dosya, arsiv/, arsiv/silinen/, kayıt defteri, devir.years, yedek listesi) ve yanıt gövdesinden (ders 3). Sahte saat: K = 31.12.2026, işlem günü 05.01.2027 (ders 13).
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, renameSync, rmSync, writeFileSync } from "node:fs";
import path from "node:path";
import { after, describe, it } from "node:test";
import { removeTestDir } from "./helpers.mjs";
import { integrityOk } from "./banka-210-ortak.mjs";
import { ROOT, YEAR, K, NOW, at, basicScenario, boot, dataDigest, devirYearsOf, readAll, restart, takas } from "./fixtures/devir-d4b2-ortak.mjs";
import { ADMIN_PASSWORD, dataDirOf, devirBackupsOf, geriAl, liveOf, must, onBilgi, startGeriAl, tablesOf, trashedArchives, waitUndo } from "./fixtures/devir-d4c1-ortak.mjs";

const routes = await import("../server/routes/devir.mjs");
const undoLib = await import("../server/lib/devir/undo.mjs").catch(() => null);
const hooks = routes.__devirUygulamaTest;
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
const resetHooks = () => Object.assign(hooks, { geriAlKes: "", geriAlOl: "", kilitli: null, bosBayt: null });
const sha = file => createHash("sha256").update(readFileSync(file)).digest("hex");
const normalReport = (dir, runId) => {
  const value = JSON.parse(readFileSync(path.join(dir, "devir-raporu.json"), "utf8"));
  // Ön izlemenin hazırlandığı an (saat) iki devirde farklıdır; açılışlar ve sayılar aynı olmalı.
  return JSON.parse(JSON.stringify(value.rapor).split(runId).join("RUN").replace(/\d{2}\.\d{2}\.\d{4} saat \d{2}:\d{2}/g, "AN"));
};
/** Devirden sonra (saat ilerletilerek) iki kayıt girilir, bir cari güncellenir: beklenen sayım eklenen 2, değişen 1. */
async function afterDevirRecords(side, api, company, ids) {
  side.server.clock.advance(60 * 60_000);
  await must("devirden sonra kasa", api.post(at("/api/workspace/cash", company), { kind: "out", amount: "12", date: "2027-01-05", description: "Devirden sonra gider" }));
  await must("devirden sonra cari", api.post(at(`/api/workspace/accounts/${ids.c}/entries`, company), { kind: "debt", amount: "7", date: "2027-01-05", note: "Devirden sonra borç" }));
  await must("devirden sonra cari adı", api.put(at(`/api/workspace/accounts/${ids.c}`, company), { name: "Kapalı Müşteri (Yeni Ad)", type: "customer" }));
}

describe("D4c tur 1 — 001 Devri Geri Al (hazırlık + yeniden başlatma)", () => {
  it("001: devir (yeniden başlatma) → devirden sonra 3 kayıt → Geri Al hazırlanır (kip açık, 'Program Yeniden Başlatılacak') → yeniden başlatmada devir öncesi hâl; kayıt / klasör / iz açılışta", async () => {
    hasUndo();
    const first = track(await boot({ now: NOW }));
    const ids = await basicScenario(first.api, ROOT);
    const live1 = first.server.app.config.dbPath;
    const dataDir1 = path.dirname(live1);
    const before = dataDigest(live1);
    const tablesBefore = tablesOf(live1);
    const { job } = await takas(first.api, { company: ROOT });
    assert.equal(job.state, "done", JSON.stringify(job.nedenler || []).slice(0, 600));
    const side = track(await restart(first));
    assert.deepEqual(devirYearsOf(live1).map(item => item.runId), [job.runId], "ön koşul: 001 devirli");
    await afterDevirRecords(side, side.api, ROOT, ids);
    const info = await must("ön bilgi", onBilgi(side.api, ROOT));
    assert.deepEqual(info.nedenler, []);
    assert.equal(info.yenidenBaslatma, true);
    assert.equal(info.sonrakiKayit.toplam, 3);
    const started = await startGeriAl(side.api, { kayitSayisi: 3 });
    assert.equal(started.status, 200, JSON.stringify(started.data).slice(0, 600));
    const undo = await waitUndo(side.api, started.data.id);
    assert.equal(undo.state, "done", JSON.stringify(undo.nedenler || []).slice(0, 600));
    assert.deepEqual(undo.uyarilar.map(item => item.kod), ["geri-al:yeniden-baslatma"]);
    assert.match(undo.uyarilar[0].metin, /program yeniden başlarken devreye girer/);
    assert.equal(undo.canli.ayni, true, "001'de canlı yeniden başlatmaya kadar DEĞİŞMEZ");
    const marker = JSON.parse(readFileSync(path.join(dataDir1, "geri-yukleme.json"), "utf8"));
    assert.deepEqual([marker.geriAl.id, marker.geriAl.devirRunId, marker.geriAl.yil, marker.devirCheck], [undo.id, job.runId, YEAR, false]);
    assert.ok(existsSync(path.join(dataDir1, "devri-geri-al.json")), "günlük yazıldı (açılışta tamamlanır)");
    assert.equal(side.server.app.companies.archiveOf(ROOT, YEAR).runId, job.runId, "kayıt açılışa kadar durur (hazırlık uygulanmadan kalkmaz)");
    const blocked = await side.api.post("/api/workspace/cash", { kind: "out", amount: "1", date: "2027-01-05", description: "Bekleyişte" });
    assert.equal(blocked.status, 503, "kip yeniden başlatmaya kadar açık");
    assert.match(blocked.error, /devri geri alma hazırlandı, program yeniden başlatılmayı bekliyor/);
    // Yeniden başlatma.
    const next = track(await restart(side));
    assert.equal(next.server.app.stagedRestore?.ok, true);
    assert.equal(next.server.app.stagedRestore.geriAl.id, undo.id);
    assert.equal(dataDigest(live1), before, "canlı devir öncesi (veri özeti)");
    assert.deepEqual(tablesOf(live1), tablesBefore, "tablo tablo sayı + para toplamları devir öncesiyle aynı");
    assert.deepEqual(devirYearsOf(live1), []);
    assert.equal(next.server.app.companies.archiveOf(ROOT, YEAR), null, "arşiv kaydı açılışta kaldırıldı");
    assert.equal(existsSync(path.join(dataDir1, "arsiv", YEAR)), false);
    assert.equal(trashedArchives(dataDir1).length, 1, "arşiv klasörü arsiv/silinen'e taşındı");
    assert.equal(existsSync(path.join(dataDir1, "devri-geri-al.json")), false, "günlük silindi");
    assert.equal(existsSync(path.join(dataDir1, "geri-yukleme.json")), false, "hazırlık uygulandı");
    const audits = readAll(live1, "SELECT type, entity_id AS entity, payload_json AS p FROM audit_events WHERE type = 'devir.undone'");
    assert.equal(audits.length, 1);
    assert.equal(audits[0].entity, undo.id);
    assert.equal(JSON.parse(audits[0].p).completedOn, "acilis");
    assert.equal(JSON.parse(readAll(live1, "SELECT value FROM settings WHERE key = 'devir.lastUndo'")[0].value).acilistaTamamlandi, true);
    assert.equal((await next.api.post("/api/workspace/cash", { kind: "out", amount: "5", date: K, description: "K günü" })).status, 200, "kip kapandı");
    await integrityOk(next.api, "001 geri alındı");
    const list = await devirBackupsOf(next.api, ROOT);
    const geriAlYedek = list.find(item => item.label === "devri-geri-al-oncesi-2026");
    assert.ok(geriAlYedek, "geri-al-öncesi yedeği listede");
    const backupDb = path.join(next.server.app.backups.folderOf(next.server.app.companies.get(ROOT)), "devir-yedekleri", geriAlYedek.name, geriAlYedek.database);
    assert.equal(readAll(backupDb, "SELECT COUNT(*) AS n FROM cash_entries WHERE description = 'Devirden sonra gider'")[0].n, 1, "devirden sonraki gider geri-al-öncesi yedeğinde");
  });
});

describe("D4c tur 1 — redler (DEVİR NEDEN DURDU: dört alanlı Türkçe ileti; veri ve yedek aynen)", () => {
  it("devir yok / onay / gerekçe / parola / yedek yok / yedek bozuk / ikinci istek ve bakımda (nedenler birlikte)", async () => {
    hasUndo();
    const side = track(await boot({ now: NOW }));
    const api = side.api;
    const second = (await must("002", api.post("/api/companies", { name: "Red İkinci" }))).company;
    await basicScenario(api, second.id);
    await basicScenario(api, ROOT);
    const none = await must("ön bilgi (devir yok)", onBilgi(api, second.id));
    assert.deepEqual(none.nedenler.map(item => item.kod), ["geri-al:arsiv-yok"]);
    const noneStart = await startGeriAl(api, { company: second.id, code: second.code });
    assert.equal(noneStart.status, 409);
    assert.equal(noneStart.code, "geri-al:arsiv-yok");
    const { job } = await takas(api, { company: second.id });
    assert.equal(job.state, "done");
    const live2 = liveOf(side, second.id);
    const digest = dataDigest(live2);
    const expectRefusal = async (body, status, kod, pattern = null) => {
      const res = await startGeriAl(api, { company: second.id, code: second.code, ...body });
      assert.equal(res.status, status, `${kod}: ${JSON.stringify(res.data).slice(0, 400)}`);
      assert.equal(res.code, kod);
      if (pattern) assert.match(res.error, pattern);
      assert.match(res.error, /Yapılacaklar: \(1\)/, "dört alan: ne yapmalı");
      assert.doesNotMatch(res.error, /undefined|null|NaN|Error|ENOENT|EPERM/);
      return res;
    };
    await expectRefusal({ code: "999" }, 400, "geri-al:onay-eksik", new RegExp(`şirket kodu \\(${second.code}\\) ve “GERİ AL” sözcüğü eksik`));
    await expectRefusal({ onay: "GERI AL" }, 400, "geri-al:onay-eksik");
    await expectRefusal({ gerekce: " " }, 400, "geri-al:gerekce-eksik");
    await expectRefusal({ password: "yanlis-parola" }, 403, "geri-al:parola");
    // Yedek yok (klasör listeden çıktı) → yedek bozuk (bir dosya değişti).
    const backupRoot = path.join(side.server.app.backups.folderOf(side.server.app.companies.get(second.id)), "devir-yedekleri");
    const backupDir = path.join(backupRoot, job.yedek);
    const hidden = path.join(path.dirname(backupRoot), "saklanan-devir-yedegi");
    renameSync(backupDir, hidden);
    await expectRefusal({}, 409, "geri-al:yedek-yok", /2026 devrinden önce alınan kalıcı yedek yedek klasöründe bulunamadı/);
    renameSync(hidden, backupDir);
    const dbName = (await devirBackupsOf(api, second.id)).find(item => item.name === job.yedek).database;
    const victim = path.join(backupDir, dbName);
    const saved = readFileSync(victim);
    writeFileSync(victim, Buffer.concat([saved, Buffer.from("x")]));
    const info = await must("ön bilgi (bozuk)", onBilgi(api, second.id));
    assert.deepEqual(info.nedenler.map(item => item.kod), ["geri-al:yedek-bozuk"]);
    assert.match(info.nedenler[0].metin, /denetimden geçmedi \(1 dosya değişmiş\)/);
    await expectRefusal({}, 409, "geri-al:yedek-bozuk");
    writeFileSync(victim, saved);
    assert.equal(dataDigest(live2), digest, "redlerde veri aynen");
    assert.equal((await devirBackupsOf(api, second.id)).length, 1, "redlerde yedek alınmadı");
    // İkinci istek: Geri Al "kip" adımında bekletilir (YALNIZ TEST) → ikinci Geri Al (iki şirkette de) ve devir 409; ön bilgide nedenler BİRLİKTE.
    hooks.geriAlOl = "kip";
    try {
      const started = await startGeriAl(api, { company: second.id, code: second.code });
      assert.equal(started.status, 200, JSON.stringify(started.data).slice(0, 400));
      await waitUndo(api, started.data.id, item => item.asama === "kip");
      // Yazma istekleri D2'nin ortak bakım kapısında durur (herhangi bir şirket bakımdayken admin/devir yazmaları 503 + dört alanlı ileti) — rota hiç çalışmaz.
      for (const [label, res] of [
        ["ikinci Geri Al", await startGeriAl(api, { company: second.id, code: second.code })],
        ["öbür şirkette Geri Al", await startGeriAl(api, { company: ROOT, code: "001" })],
        ["devir", await api.post("/api/admin/devir/uygula", { company: ROOT, cutoff: K, option: "borc-alacak", previewId: "yok" })],
      ]) {
        assert.equal(res.status, 503, `${label}: ${JSON.stringify(res.data).slice(0, 300)}`);
        assert.equal(res.code, "maintenance", label);
        assert.match(res.error, /devir geri alınıyor; bu sırada kayıt girilemez/);
      }
      const both = await must("ön bilgi (sürerken)", onBilgi(api, second.id));
      const kods = both.nedenler.map(item => item.kod);
      assert.ok(kods.includes("geri-al:geri-al-suruyor") && kods.length >= 2, `nedenler birlikte: ${kods}`);
    } finally {
      resetHooks();
    }
  });
});

describe("D4c tur 1 — Geri Al → yeniden devir; Geri Al'dan sonra genel geri yükleme", () => {
  it("002: Geri Al → aynı K ile yeniden devir → ilk devirle AYNI Devir Raporu; devirden SONRAKİ rutin yedek reddedilir, devirden ÖNCEKİ yüklenir", async () => {
    hasUndo();
    const side = track(await boot({ now: NOW }));
    const api = side.api;
    const second = (await must("002", api.post("/api/companies", { name: "Yeniden Devir" }))).company;
    await basicScenario(api, second.id);
    const dataDir2 = dataDirOf(side, second.id);
    const live2 = liveOf(side, second.id);
    const preBackup = (await must("devir öncesi rutin yedek", api.post("/api/admin/backups", { scope: "one", companyId: second.id }))).name;
    const { job: first } = await takas(api, { company: second.id });
    assert.equal(first.state, "done");
    const firstReport = normalReport(path.join(dataDir2, "arsiv", YEAR), first.runId);
    side.server.clock.advance(60_000);
    const postBackup = (await must("devir sonrası rutin yedek", api.post("/api/admin/backups", { scope: "one", companyId: second.id }))).name;
    const { job: undo } = await geriAl(api, { company: second.id, code: second.code });
    assert.equal(undo.state, "done", JSON.stringify(undo.nedenler || []).slice(0, 600));
    // Geri Al'dan sonra genel geri yükleme: devirden sonraki rutin yedek K yılını kaybettirirdi → 409; devirden önceki yedek yüklenir.
    const refused = await api.post("/api/admin/backups/restore", { name: postBackup, company: second.id, confirm: second.code, password: ADMIN_PASSWORD });
    assert.equal(refused.status, 409, JSON.stringify(refused.data).slice(0, 400));
    assert.equal(refused.code, "devir-sonrasi-yedek");
    const restored = await api.post("/api/admin/backups/restore", { name: preBackup, company: second.id, confirm: second.code, password: ADMIN_PASSWORD });
    assert.equal(restored.status, 200, JSON.stringify(restored.data).slice(0, 400));
    // Yeniden devir: ön denetim "aynı yıl ikinci kez" demez, taşınmış klasör engellemez; açılışlar ilk devirle aynı.
    const { job: again } = await takas(api, { company: second.id });
    assert.equal(again.state, "done", JSON.stringify(again.nedenler || []).slice(0, 600));
    assert.notEqual(again.runId, first.runId);
    assert.deepEqual(normalReport(path.join(dataDir2, "arsiv", YEAR), again.runId), firstReport, "Devir Raporu (açılışlar, sayılar) ilk devirle aynı");
    assert.equal(side.server.app.companies.archiveOf(second.id, YEAR).runId, again.runId);
    assert.deepEqual(devirYearsOf(live2).map(item => item.runId), [again.runId]);
    assert.equal(trashedArchives(dataDir2).length, 1, "ilk devrin arşivi kaldırılmış arşivlerde duruyor");
    await integrityOk({ get: url => api.get(at(url, second.id)) }, "yeniden devir");
  });
});

describe("D4c tur 1 — belgeler / mesaj arşivi / secret.key; disk dolu; kilitli dosya (Windows benzetimi)", () => {
  it("belgeler: yedekten ÜZERİNE yazılmaz, yalnız eksikler tamamlanır; mesaj arşivi birleşir (canlıdaki büyümüş dosya korunur); secret.key canlı kalır", async () => {
    hasUndo();
    const side = track(await boot({ now: NOW }));
    const api = side.api;
    const second = (await must("002", api.post("/api/companies", { name: "Belge İkinci" }))).company;
    await basicScenario(api, second.id);
    const dataDir2 = dataDirOf(side, second.id);
    const doc = content => {
      const digest = createHash("sha256").update(content).digest("hex");
      const file = path.join(dataDir2, "belgeler", digest.slice(0, 2), digest);
      mkdirSync(path.dirname(file), { recursive: true });
      writeFileSync(file, content);
      return file;
    };
    const kept = doc("devir öncesi belge — kalır");
    const removedLater = doc("devir öncesi belge — devirden sonra temizlendi");
    const msgDir = path.join(dataDir2, "mesaj-arsivi");
    mkdirSync(msgDir, { recursive: true });
    writeFileSync(path.join(msgDir, "a.txt"), "ilk");
    writeFileSync(path.join(msgDir, "c.txt"), "silinecek");
    const keyFile = path.join(dataDir2, "secret.key");
    const { job } = await takas(api, { company: second.id });
    assert.equal(job.state, "done");
    // Devirden sonra: bir belge temizlendi, yeni belge eklendi; mesaj arşivi büyüdü / yeni dosya / bir dosya silindi; secret.key değişti.
    rmSync(removedLater);
    const added = doc("devirden sonra eklenen belge");
    writeFileSync(path.join(msgDir, "a.txt"), "ilk + devirden sonra");
    writeFileSync(path.join(msgDir, "b.txt"), "devirden sonra");
    rmSync(path.join(msgDir, "c.txt"));
    if (existsSync(keyFile)) writeFileSync(keyFile, Buffer.concat([readFileSync(keyFile), Buffer.from("-devirden-sonra")]));
    const keyAfter = existsSync(keyFile) ? sha(keyFile) : "";
    const { job: undo } = await geriAl(api, { company: second.id, code: second.code });
    assert.equal(undo.state, "done", JSON.stringify(undo.nedenler || []).slice(0, 600));
    assert.ok(existsSync(kept) && existsSync(added), "devirden sonra eklenen belge KORUNDU");
    assert.ok(existsSync(removedLater), "eksik belge devir öncesi yedekten tamamlandı");
    assert.equal(sha(removedLater), path.basename(removedLater), "tamamlanan belgenin özeti adıyla aynı");
    assert.equal(undo.sonuc.belgeler.kopyalanan, 1);
    assert.equal(readFileSync(path.join(msgDir, "a.txt"), "utf8"), "ilk + devirden sonra", "canlıdaki büyümüş mesaj dosyası korundu");
    assert.equal(readFileSync(path.join(msgDir, "b.txt"), "utf8"), "devirden sonra");
    assert.equal(readFileSync(path.join(msgDir, "c.txt"), "utf8"), "silinecek", "eksik mesaj dosyası tamamlandı");
    assert.equal(undo.sonuc.mesaj.kopyalanan, 1);
    assert.equal(existsSync(keyFile) ? sha(keyFile) : "", keyAfter, "secret.key canlı (yedekten yazılmadı)");
  });

  it("disk dolu → 'Diskte Yer Yok', canlı / kayıt aynen; kilitli dosya: kalıcı kilitte 'Dosya Kullanımda', kısa kilitte yeniden deneyerek GEÇER; arşiv klasörü taşınamazsa uyarı + kayıtsız arşiv (yeniden devir taşır)", async () => {
    hasUndo();
    const side = track(await boot({ now: NOW }));
    const api = side.api;
    const make = async name => {
      const company = (await must(name, api.post("/api/companies", { name }))).company;
      await basicScenario(api, company.id);
      const { job } = await takas(api, { company: company.id });
      assert.equal(job.state, "done");
      return { company, job, live: liveOf(side, company.id), dataDir: dataDirOf(side, company.id) };
    };
    const a = await make("Disk İkinci");
    const digest = dataDigest(a.live);
    try {
      hooks.bosBayt = 1024;
      const { job } = await geriAl(api, { company: a.company.id, code: a.company.code });
      assert.equal(job.state, "stopped");
      assert.deepEqual(job.nedenler.map(item => item.kod), ["geri-al:disk-dolu"]);
      assert.match(job.nedenler[0].metin, /boş yer gerekiyor, 0,00 MB var/);
      assert.equal(dataDigest(a.live), digest, "canlı aynen");
      assert.equal(side.server.app.companies.archiveOf(a.company.id, YEAR).runId, a.job.runId, "kayıt aynen");
      assert.equal(existsSync(path.join(a.dataDir, "devri-geri-al.json")), false);
      resetHooks();
      hooks.kilitli = { islem: "canli-takas", kez: 1000 };
      const { job: locked } = await geriAl(api, { company: a.company.id, code: a.company.code });
      assert.equal(locked.state, "stopped");
      assert.deepEqual(locked.nedenler.map(item => item.kod), ["geri-al:kilitli-dosya"]);
      assert.equal(dataDigest(a.live), digest, "kalıcı kilitte canlı aynen");
      assert.equal(side.server.app.companies.archiveOf(a.company.id, YEAR).runId, a.job.runId);
      resetHooks();
      hooks.kilitli = { islem: "canli-takas", kez: 2 };
      const { job: retried } = await geriAl(api, { company: a.company.id, code: a.company.code });
      assert.equal(retried.state, "done", `kısa kilit yeniden denemeyle geçer: ${JSON.stringify(retried.nedenler || []).slice(0, 400)}`);
      assert.deepEqual(devirYearsOf(a.live), []);
      assert.equal(side.server.app.companies.archiveOf(a.company.id, YEAR), null);
      resetHooks();
      // Kurulumda en çok 2 şirket: aynı şirket yeniden devredilir.
      const { job: redo } = await takas(api, { company: a.company.id });
      assert.equal(redo.state, "done");
      const b = { ...a, job: redo };
      hooks.kilitli = { islem: "sahipsiz-arsiv", kez: 1000 };
      const { job: parked } = await geriAl(api, { company: b.company.id, code: b.company.code });
      assert.equal(parked.state, "done");
      assert.deepEqual(parked.uyarilar.map(item => item.kod), ["geri-al:arsiv-tasinamadi"]);
      assert.equal(side.server.app.companies.archiveOf(b.company.id, YEAR), null, "kayıt kalktı");
      assert.deepEqual(devirYearsOf(b.live), [], "canlı devir öncesi");
      assert.ok(existsSync(path.join(b.dataDir, "arsiv", YEAR, "destekofis.sqlite")), "klasör yerinde (kayıtsız)");
      assert.ok(side.server.app.companies.orphanArchives().some(item => item.companyId === b.company.id && String(item.year) === YEAR), "kayıtsız arşiv listede");
      resetHooks();
      const { job: again } = await takas(api, { company: b.company.id });
      assert.equal(again.state, "done", JSON.stringify(again.nedenler || []).slice(0, 400));
      assert.equal(trashedArchives(b.dataDir).length, 2, "ilk Geri Al'ın taşıdığı + yeniden devrin kaldırılmış arşivlere taşıdığı kayıtsız klasör");
    } finally {
      resetHooks();
    }
  });
});
