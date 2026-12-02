// 2.5.2 D4b TUR 2 — WINDOWS DOSYA İŞLEMLERİ (docs/devir/D3-D4-TASARIM.md §4.9; tasarım notu §4; ders 18, 48). Takasın bütün taşımaları yeniden denemeli (EPERM / EBUSY / EACCES, 6 deneme,
// artan bekleme, olay döngüsü tutulmaz, her denemeden önce koruyucu). Bu dosya: (1) yardımcıların birim davranışı (sahte işlemlerle — her platformda aynı), (2) GERÇEK tutamak (dosya açık
// tutulurken taşıma — Linux'ta ilk denemede, Windows'ta tutamak kapanınca geçer; ikisinde de sonuç aynı), (3) takasın uçtan uca zorla EPERM'i (geçici → devir tamam; kalıcı → eski hâl +
// "Devir Dosyası Kullanımda"), (4) açılıştaki eşzamanlı swapInRestoredFile'ın yeniden denemesi. Windows koşusu CI'de (ana oturum).
import assert from "node:assert/strict";
import { closeSync, existsSync, mkdirSync, mkdtempSync, openSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { after, describe, it } from "node:test";
import { removeTestDir } from "./helpers.mjs";
import { ROOT, YEAR, NOW, at, basicScenario, boot, dataDigest, devirYearsOf, must, takas } from "./fixtures/devir-d4b2-ortak.mjs";

const swap = await import("../server/lib/devir/swap.mjs").catch(() => null);
const backups = await import("../server/lib/company-backups.mjs");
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
const scratch = () => {
  const dir = mkdtempSync(path.join(tmpdir(), "devir-d4b2-dosya-"));
  roots.push(dir);
  return dir;
};
const eperm = () => Object.assign(new Error("EPERM: operation not permitted (sahte)"), { code: "EPERM" });
/** Sahte işlemler: ilk n çağrı verilen hatayla düşer, sonra gerçek işlem. */
const flaky = (n, make = eperm) => {
  const calls = [];
  return {
    calls,
    rename(from, to) {
      calls.push(["rename", from, to]);
      if (calls.length <= n) throw make();
      return swap.FILE_OPS.rename(from, to);
    },
    rm(target, options) {
      calls.push(["rm", target]);
      if (calls.length <= n) throw make();
      return swap.FILE_OPS.rm(target, options);
    },
  };
};

describe("D4b tur 2 — yeniden denemeli taşıma / silme (moveIntoPlace deseni)", () => {
  it("geçici EPERM üç kez: dördüncü denemede taşınır; beklemeler artan (100, 200, 300 ms), koruyucu her denemeden ÖNCE", async () => {
    assert.ok(swap?.moveWithRetry, "yeniden denemeli taşıma yok (eski kod)");
    const dir = scratch();
    writeFileSync(path.join(dir, "a"), "veri");
    const ops = flaky(3);
    const sleeps = [];
    let guards = 0;
    const attempt = await swap.moveWithRetry(path.join(dir, "a"), path.join(dir, "b"), { ops, sleep: async ms => sleeps.push(ms), guard: () => (guards += 1), label: "deneme" });
    assert.equal(attempt, 4);
    assert.deepEqual(sleeps, [100, 200, 300]);
    assert.equal(guards, 4);
    assert.equal(readFileSync(path.join(dir, "b"), "utf8"), "veri");
    assert.equal(existsSync(path.join(dir, "a")), false);
  });

  it("altı deneme de EPERM: hata (deneme sayısı ve işlem adıyla), dosya yerinde; kalıcı hata (ENOENT) ilk denemede; koruyucu fırlatırsa taşınmaz", async () => {
    assert.ok(swap?.moveWithRetry, "yeniden denemeli taşıma yok (eski kod)");
    const dir = scratch();
    writeFileSync(path.join(dir, "a"), "veri");
    const ops = flaky(99);
    await assert.rejects(swap.moveWithRetry(path.join(dir, "a"), path.join(dir, "b"), { ops, sleep: async () => {}, label: "arsiv-tasi" }), error => error.code === "EPERM" && error.denemeler === 6 && error.devirIslem === "arsiv-tasi");
    assert.equal(ops.calls.length, 6);
    assert.ok(existsSync(path.join(dir, "a")));
    const missing = flaky(0);
    await assert.rejects(swap.moveWithRetry(path.join(dir, "yok"), path.join(dir, "b"), { ops: missing, sleep: async () => {} }), error => error.code === "ENOENT" && error.denemeler === 1);
    const guarded = flaky(0);
    await assert.rejects(swap.moveWithRetry(path.join(dir, "a"), path.join(dir, "b"), { ops: guarded, guard: () => { throw new Error("iş iptal"); } }), /iş iptal/);
    assert.equal(guarded.calls.length, 0, "koruyucu fırlatınca taşıma denenmez");
  });

  it("silme: EBUSY / ENOTEMPTY yeniden denenir; klasör tamamen gider", async () => {
    assert.ok(swap?.removeWithRetry, "yeniden denemeli silme yok (eski kod)");
    const dir = scratch();
    mkdirSync(path.join(dir, "k", "alt"), { recursive: true });
    writeFileSync(path.join(dir, "k", "alt", "f"), "x");
    const ops = flaky(2, () => Object.assign(new Error("EBUSY (sahte)"), { code: "EBUSY" }));
    assert.equal(await swap.removeWithRetry(path.join(dir, "k"), { ops, sleep: async () => {} }), true);
    assert.equal(existsSync(path.join(dir, "k")), false);
  });

  it("GERÇEK tutamak: dosya açıkken taşıma denenir, tutamak 150 ms sonra kapanır — taşıma tamamlanır (Windows'ta yeniden denemeyle, Linux'ta ilk denemede)", async () => {
    assert.ok(swap?.moveWithRetry, "yeniden denemeli taşıma yok (eski kod)");
    const dir = scratch();
    const source = path.join(dir, "arsiv.sqlite");
    writeFileSync(source, "arşiv");
    const fd = openSync(source, "r");
    const release = setTimeout(() => closeSync(fd), 150);
    try {
      const attempt = await swap.moveWithRetry(source, path.join(dir, "yerinde.sqlite"), { label: "arsiv-tasi" });
      assert.ok(attempt >= 1 && attempt <= 6);
      if (process.platform !== "win32") assert.equal(attempt, 1);
    } finally {
      clearTimeout(release);
      try {
        closeSync(fd);
      } catch {
        // zamanlayıcı kapattı
      }
    }
    assert.equal(readFileSync(path.join(dir, "yerinde.sqlite"), "utf8"), "arşiv");
    assert.equal(existsSync(source), false);
  });

  it("canlının yerine geçme (swapInRestoredFileAsync): -wal / -shm silme ve ad değişimi yeniden denemeli; eşzamanlı sürüm (açılış) de yeniden dener", async () => {
    assert.ok(backups.swapInRestoredFileAsync, "yeniden denemeli takas yok (eski kod)");
    const dir = scratch();
    const live = path.join(dir, "destekofis.sqlite");
    writeFileSync(live, "eski");
    writeFileSync(`${live}-shm`, "");
    writeFileSync(path.join(dir, "yeni"), "yeni");
    // Yan dosya silme iki kez EBUSY, ad değişimi iki kez EPERM (ayrı ayrı — mutasyon M14: ad değişiminin yeniden denemesi tek başına sınanır).
    let rmFails = 2;
    let renameFails = 2;
    const calls = [];
    const ops = {
      rm(target, options) {
        calls.push("rm");
        if (rmFails-- > 0) throw Object.assign(new Error("EBUSY (sahte)"), { code: "EBUSY" });
        return swap.FILE_OPS.rm(target, options);
      },
      rename(from, to, label) {
        calls.push(`rename:${label}`);
        if (renameFails-- > 0) throw eperm();
        return swap.FILE_OPS.rename(from, to);
      },
    };
    const attempt = await backups.swapInRestoredFileAsync(path.join(dir, "yeni"), live, { ops, sleep: async () => {} });
    assert.equal(readFileSync(live, "utf8"), "yeni");
    assert.equal(existsSync(`${live}-shm`), false);
    assert.equal(attempt, 3, "ad değişimi üçüncü denemede");
    assert.deepEqual(calls.filter(call => call.startsWith("rename")), ["rename:canli-takas", "rename:canli-takas", "rename:canli-takas"]);
    writeFileSync(path.join(dir, "yeni2"), "yeni2");
    backups.swapInRestoredFile(path.join(dir, "yeni2"), live);
    assert.equal(readFileSync(live, "utf8"), "yeni2");
  });
});

describe("D4b tur 2 — takasta zorla EPERM (uçtan uca)", () => {
  const withLock = async (kilitli, fn) => {
    routes.__devirUygulamaTest.kilitli = kilitli;
    try {
      return await fn();
    } finally {
      routes.__devirUygulamaTest.kilitli = null;
    }
  };
  it("geçici kilit (arşivin taşınması 3 kez EPERM): devir tamam, arşiv adımı 4. denemede", async () => {
    const side = track(await boot({ now: NOW }));
    const second = (await must("002", side.api.post("/api/companies", { name: "Kilit İkinci" }))).company;
    await basicScenario(side.api, second.id);
    const { job } = await withLock({ islem: "arsiv-tasi", kez: 3 }, () => takas(side.api, { company: second.id }));
    assert.equal(job.state, "done", JSON.stringify(job.nedenler || []).slice(0, 500));
    assert.deepEqual(job.takas.adimlar.find(item => item.ad === "arsiv"), { ad: "arsiv", deneme: 4 });
  });

  it("geçici kilit (canlının ad değişimi 2 kez EPERM): devir tamam, canlı adımı 3. denemede, canlı = doğrulanan kopya", async () => {
    const side = track(await boot({ now: NOW }));
    const second = (await must("002", side.api.post("/api/companies", { name: "Geçici Canlı" }))).company;
    await basicScenario(side.api, second.id);
    const { job } = await withLock({ islem: "canli-takas", kez: 2 }, () => takas(side.api, { company: second.id }));
    assert.equal(job.state, "done", JSON.stringify(job.nedenler || []).slice(0, 500));
    assert.deepEqual(job.takas.adimlar.find(item => item.ad === "canli"), { ad: "canli", deneme: 3 });
    assert.equal(job.takas.canliKopyaIleAyni, true);
  });

  it("kalıcı kilit (canlının ad değişimi 6 kez EPERM): 'Devir Dosyası Kullanımda', canlı ESKİ hâlinde, yerleşen arşiv kaldırılmış arşivlere taşındı, kayıt yok, kip kapandı", async () => {
    const side = track(await boot({ now: NOW }));
    const second = (await must("002", side.api.post("/api/companies", { name: "Kalıcı Kilit" }))).company;
    await basicScenario(side.api, second.id);
    const dataDir = side.server.app.companies.dirsOf(side.server.app.companies.get(second.id)).dataDir;
    const live = path.join(dataDir, "destekofis.sqlite");
    const before = dataDigest(live);
    const { job } = await withLock({ islem: "canli-takas", kez: 6 }, () => takas(side.api, { company: second.id }));
    assert.equal(job.state, "stopped");
    assert.equal(job.nedenler[0].kod, "kilitli-dosya");
    assert.match(job.nedenler[0].metin, /başka bir program .* tarafından kullanılıyordu; program birkaç kez bekleyip yeniden denedi/);
    assert.match(job.nedenler[0].metin, /Şirketin verisi devirden önceki hâlinde/);
    assert.equal(dataDigest(live), before);
    assert.deepEqual(devirYearsOf(live), []);
    assert.equal(side.server.app.companies.archiveOf(second.id, YEAR), null);
    assert.equal(existsSync(path.join(dataDir, "arsiv", YEAR)), false, "yarım arşiv yerinde bırakılmadı");
    assert.match(job.takas.sahipsizTasindi, /[\\/]arsiv[\\/]silinen[\\/]/);
    assert.ok(existsSync(path.join(job.takas.sahipsizTasindi, "destekofis.sqlite")), "taşındı, silinmedi");
    assert.equal((await side.api.post(at("/api/workspace/cash", second.id), { kind: "out", amount: "1", date: "2027-01-05", description: "Kilitten sonra" })).status, 200);
  });

  it("boş alan: 001'in takası 5 × dosya ister (açılışta güvenlik yedeği + hazırlık kopyası), 002'ninki 3 ×; 4 × yer varken 001 DURUR (Diskte Yer Yok), 002 devredilir", async () => {
    const apply = await import("../server/lib/devir/apply.mjs");
    assert.equal(apply.ROOT_SWAP_SPACE_FACTOR, 5, "001'in takas çarpanı yok (eski kod)");
    const side = track(await boot({ now: NOW }));
    await basicScenario(side.api, ROOT);
    const second = (await must("002", side.api.post("/api/companies", { name: "Yer İkinci" }))).company;
    await basicScenario(side.api, second.id);
    const size = file => apply.dataFileBytes(file);
    routes.__devirUygulamaTest.bosBayt = 4 * size(side.server.app.config.dbPath);
    try {
      const { job } = await takas(side.api);
      assert.equal(job.state, "stopped");
      assert.equal(job.nedenler[0].kod, "disk-dolu");
      assert.match(job.nedenler[0].neOldu, /^Devir için diskte en az .+ boş yer gerekiyor, .+ var\.$/);
      assert.equal(existsSync(path.join(side.server.dataDir, "geri-yukleme.json")), false);
      const live2 = path.join(side.server.app.companies.dirsOf(side.server.app.companies.get(second.id)).dataDir, "destekofis.sqlite");
      routes.__devirUygulamaTest.bosBayt = 4 * size(live2);
      const done = await takas(side.api, { company: second.id });
      assert.equal(done.job.state, "done", JSON.stringify(done.job.nedenler || []).slice(0, 400));
    } finally {
      routes.__devirUygulamaTest.bosBayt = null;
    }
  });

  it("001 hazırlığının taşınması kalıcı kilitli: hazırlık yazılmaz, arşiv yerleşmez, kayıt eklenmez", async () => {
    const side = track(await boot({ now: NOW }));
    await basicScenario(side.api, ROOT);
    const { job } = await withLock({ islem: "hazirlik-tasi", kez: 6 }, () => takas(side.api));
    assert.equal(job.state, "stopped");
    assert.equal(job.nedenler[0].kod, "kilitli-dosya");
    assert.equal(existsSync(path.join(side.server.dataDir, "geri-yukleme.json")), false);
    assert.equal(existsSync(path.join(side.server.dataDir, "arsiv", YEAR)), false);
    assert.equal(side.server.app.companies.archiveOf(ROOT, YEAR), null);
  });
});
