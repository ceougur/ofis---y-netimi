// 2.5.2 D4c TUR 3 (İş 1 — YAYIN KAPISI): 001'İN DEVRİ YENİLE'Sİ takasın 001 deseniyle (yeni yıl dosyası program yeniden başlarken uygulanır; tasarım docs/devir/2.5.2-DEVAM/d4c3-tasarim.md §a).
// KABUL (sayılarla): 001'de devir → Yenile → oturumda Aralık düzeltmesi → Bitir → yeniden başlatma (testte aynı createApp yolu, aynı klasörler — ders 14) → yeni yılın açılışları devirsiz eşdeğerle
// (aynı düzeltmeler devirden ÖNCE girilmiş 001'in programın KENDİ devri) birebir; Vazgeç → canlı ve arşiv bayt bayt aynı; Yenile → Geri Al ilk devrin yedeğine; durum yanıtı (yenile alanı).
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { after, before, describe, it } from "node:test";
import { removeTestDir } from "./helpers.mjs";
import { NOW, ROOT, dataDigest, devirYearsOf, fileSha, must, readAll, restart } from "./fixtures/devir-d4b2-ortak.mjs";
import { ADMIN_PASSWORD, geriAl } from "./fixtures/devir-d4c1-ortak.mjs";
import { YIL, acilislar, bag, read, yenileBaslat } from "./fixtures/d4c2-yenile-ortak.mjs";
import { bitir001, duzeltmeler001, renewStatus, rootWithDevir } from "./fixtures/d4c3-ortak.mjs";
import { archiveFileOf } from "../server/lib/devir/archives.mjs";

const roots = [];
const servers = [];
const track = side => {
  roots.push(side.server.root);
  servers.push(side.server);
  return side;
};
after(async () => {
  for (const server of servers) await server.app.close().catch(() => {});
  for (const dir of [...new Set(roots)]) removeTestDir(dir);
});
const liveOf = side => side.server.app.config.dbPath;
const dataDirOf = side => side.server.dataDir;
const archiveSha = side => fileSha(archiveFileOf(dataDirOf(side), YIL));
const balances = async api => {
  const data = await must("cariler", api.get("/api/workspace/accounts"));
  const rows = data.accounts || data.items || data.rows || [];
  return rows.map(row => [row.name, Math.round(Number(row.balance) * 100)]).sort((a, b) => (a[0] < b[0] ? -1 : 1));
};

describe("D4c TUR 3 — 001'in Devri Yenile'si: yeniden başlatmada uygulanır, açılışlar devirsiz eşdeğerle aynı (kâhin)", () => {
  let kahin;
  let side;
  let ids;
  let onceki;
  let job;
  let done;
  before(async () => {
    const ref = await rootWithDevir({ now: NOW, corrected: true, track });
    kahin = { ...acilislar(liveOf(ref.side)), bag: bag(liveOf(ref.side), ref.ids.pay), bakiye: await balances(ref.side.api) };
    const made = await rootWithDevir({ now: NOW, track });
    side = made.side;
    ids = made.ids;
    onceki = { ...acilislar(liveOf(side)), runId: devirYearsOf(liveOf(side))[0]?.runId, canli: dataDigest(liveOf(side)), arsiv: archiveSha(side), bakiye: await balances(side.api) };
  });

  it("ön koşul (ders 59): yenilemeden önceki açılışlar ve cari bakiyeleri kâhinden FARKLI", () => {
    assert.notDeepEqual(onceki.cari, kahin.cari);
    assert.notDeepEqual(onceki.stok, kahin.stok);
    assert.notDeepEqual(onceki.kdv, kahin.kdv);
    assert.notDeepEqual(onceki.bakiye, kahin.bakiye);
  });

  it("durum yanıtı: 001 arşivi yenilenebilir (yenile.mumkun, neden yok); oturum sürerken 'suruyor' + iş kimliği", async () => {
    const ready = await renewStatus(side.api);
    assert.deepEqual(ready.row?.yenile, { mumkun: true, durum: "hazir", neden: null });
    assert.equal(ready.sonYenile, null);
    job = await yenileBaslat(side.api, ROOT);
    const running = await renewStatus(side.api);
    assert.equal(running.row.yenile.mumkun, false);
    assert.equal(running.row.yenile.durum, "suruyor");
    assert.equal(running.row.yenile.is, job.id);
    assert.equal(running.row.yenile.neden.kod, "yenile:devir-suruyor");
  });

  it("oturumda düzeltme canlıya ve arşive dokunmaz; Bitir → done + yeniden başlatma uyarısı; canlı yeniden başlatmaya kadar AYNEN, hazırlık yenile alanlı", async () => {
    const restarts = [];
    side.server.app.onRestartRequest(reason => restarts.push(reason));
    await duzeltmeler001(side.api, ROOT, ids, job);
    assert.equal(dataDigest(liveOf(side)), onceki.canli, "oturum canlıya yazmaz");
    assert.equal(archiveSha(side), onceki.arsiv, "oturum arşive yazmaz");
    done = await bitir001(side.api, job);
    assert.equal(done.state, "done", JSON.stringify(done.nedenler || done).slice(0, 900));
    assert.deepEqual(done.sonuc.yenidenBaslatma, { gerekli: true, istendi: true });
    assert.equal(done.asama, "yeniden-baslatma-bekliyor");
    assert.equal(done.uyarilar.at(-1).kod, "yenile:yeniden-baslatma");
    assert.equal(done.uyarilar.at(-1).seviye, "uyarir");
    assert.match(done.uyarilar.at(-1).metin, /devri yenilendi; düzeltilmiş arşiv yerine kondu, düzeltilmiş açılışlarla yeni yıl dosyası program yeniden başlarken devreye girer/);
    for (let i = 0; i < 100 && !restarts.length; i += 1) await new Promise(resolve => setTimeout(resolve, 20));
    assert.deepEqual(restarts, ["devri-yenile"]);
    const marker = JSON.parse(readFileSync(path.join(dataDirOf(side), "geri-yukleme.json"), "utf8"));
    assert.deepEqual(marker.devir, { runId: done.yeniCalisma, year: YIL, cutoff: `${YIL}-12-31`, yenile: job.id });
    assert.equal(dataDigest(liveOf(side)), onceki.canli, "canlı yeniden başlatmaya kadar aynen");
    assert.equal(side.server.app.companies.archiveOf(ROOT, YIL).runId, done.yeniCalisma, "kayıt yeni çalışmada");
    assert.notEqual(archiveSha(side), onceki.arsiv, "arşiv yeni dosya");
    assert.equal(existsSync(path.join(dataDirOf(side), "devri-yenile.json")), true, "günlük açılışta çözülür");
    // Bekleyişte: şirkete yazma 503 (bakım kapısı); durum yanıtı 'yeniden başlatılınca uygulanacak'.
    const blocked = await side.api.post("/api/workspace/cash", { kind: "out", amount: "5", date: "2027-01-05", description: "Bekleyişte" });
    assert.equal(blocked.status, 503);
    const pending = await renewStatus(side.api);
    assert.equal(pending.row.yenile.durum, "yeniden-baslatma-bekliyor");
    assert.equal(pending.row.yenile.neden.kod, "yenile:yeniden-baslatma-bekliyor");
    assert.match(pending.row.yenile.neden.metin, /program yeniden başlatılınca uygulanacak/);
  });

  it("yeniden başlatma: yeni yılın açılışları, bağ ve cari bakiyeleri kâhinle BİREBİR; iz, sonuç, kip kalktı; ikinci açılış hiçbir şeyi değiştirmez", async () => {
    side = track(await restart(side));
    const staged = side.server.app.stagedRestore;
    assert.equal(staged.ok, true, staged.error);
    assert.equal(staged.devir.yenile, job.id);
    const live = liveOf(side);
    assert.deepEqual(devirYearsOf(live).map(item => item.runId), [done.yeniCalisma]);
    const now = acilislar(live);
    for (const key of ["cari", "kasa", "stok", "kdv", "fis", "kdvDetay"]) assert.deepEqual(now[key], kahin[key], key);
    assert.deepEqual(bag(live, ids.pay), kahin.bag, "Ocak tahsilatının bağı devir kalemine, kalem tutarı aynı");
    assert.deepEqual(await balances(side.api), kahin.bakiye, "cari bakiyeleri (API)");
    // Düzeltilmiş Aralık arşivde, kaynak arşiv klasöründe, günlük kalktı, hazırlık işareti yok.
    assert.equal(read(archiveFileOf(dataDirOf(side), YIL), "SELECT COUNT(*) AS n FROM invoices WHERE issue_date = '2026-12-20'")[0].n, 1);
    assert.equal(existsSync(path.join(dataDirOf(side), "arsiv", YIL, "devir-kaynagi.sqlite")), true);
    assert.equal(existsSync(path.join(dataDirOf(side), "devri-yenile.json")), false);
    assert.equal(existsSync(path.join(dataDirOf(side), "geri-yukleme.json")), false);
    const audits = readAll(live, "SELECT type, entity_id AS entity FROM audit_events WHERE type IN ('devir.renewed', 'devir.renew_applied', 'devir.renew_failed') ORDER BY type");
    // Kimlik sırası rastgele (ders 31 — sıralama türe göre): yenileme izi (Bitir anı, yeni yıl dosyasında) + uygulama izi (açılış).
    assert.deepEqual(audits, [{ type: "devir.renew_applied", entity: done.yeniCalisma }, { type: "devir.renewed", entity: done.yeniCalisma }]);
    const status = await renewStatus(side.api);
    assert.deepEqual(status.sonYenile && { ok: status.sonYenile.ok, yil: status.sonYenile.yil, calisma: status.sonYenile.calisma }, { ok: true, yil: YIL, calisma: done.yeniCalisma });
    assert.deepEqual(status.row.yenile, { mumkun: true, durum: "hazir", neden: null }, "yenilenen devir yeniden yenilenebilir");
    const maintenance = await must("bakım", side.api.get("/api/admin/maintenance"));
    assert.equal(maintenance.active.length, 0);
    assert.equal(maintenance.lastAborted, null, "yenileme yeniden başlatması 'yarıda kalan bakım' değildir");
    assert.equal((await side.api.post("/api/workspace/cash", { kind: "out", amount: "5", date: "2027-01-05", description: "Açılıştan sonra" })).status, 200, "kip kalktı");
    // Uygulama iki kez koşmaz: yeniden açılış dosyayı değiştirmez.
    const digest = dataDigest(live);
    const archive = archiveSha(side);
    side = track(await restart(side));
    assert.equal(side.server.app.stagedRestore, null);
    assert.equal(dataDigest(liveOf(side)), digest);
    assert.equal(archiveSha(side), archive);
  });

  it("Yenile → Geri Al: ilk devrin yedeğine döner (001: yeniden başlatmalı); arşiv kaydı kalkar, Aralık ilk hâlinde", async () => {
    const { job: undo } = await geriAl(side.api, { company: ROOT, code: "001" });
    assert.equal(undo.state, "done", JSON.stringify(undo.nedenler || undo).slice(0, 800));
    side = track(await restart(side));
    const live = liveOf(side);
    assert.deepEqual(devirYearsOf(live), []);
    assert.equal(side.server.app.companies.archiveOf(ROOT, YIL), null);
    assert.equal(read(live, "SELECT ROUND(amount, 2) AS a FROM account_entries WHERE id = ?", ids.debt)[0].a, 700, "ilk devrin öncesindeki tutar");
    assert.equal(read(live, "SELECT COUNT(*) AS n FROM invoices WHERE issue_date = '2026-12-20'")[0].n, 0);
  });
});

describe("D4c TUR 3 — 001 Yenile: Vazgeç / başlatma redleri", () => {
  let side;
  before(async () => {
    side = (await rootWithDevir({ now: NOW, track })).side;
  });

  it("Vazgeç: canlı ve arşiv BAYT BAYT aynı, hazırlık yok, kip kalktı", async () => {
    const live = fileSha(liveOf(side));
    const archive = archiveSha(side);
    const job = await yenileBaslat(side.api, ROOT);
    const cancelled = await must("vazgeç", side.api.post(`/api/admin/devir/yenile/${job.id}/vazgec`, {}));
    assert.equal(cancelled.state, "stopped");
    assert.equal(cancelled.nedenler[0].kod, "yenile:vazgecildi");
    assert.equal(archiveSha(side), archive);
    assert.equal(fileSha(liveOf(side)), live, "canlı (WAL dahil değil; ana dosya) aynı");
    assert.equal(cancelled.canli.ayni, true);
    assert.equal(existsSync(path.join(dataDirOf(side), "geri-yukleme.json")), false);
    assert.equal((await must("bakım", side.api.get("/api/admin/maintenance"))).active.length, 0);
  });

  it("bekleyen başka 001 hazırlığı varken: 409 yenile:bekleyen-hazirlik (dört alan); durum yanıtı 'engel'", async () => {
    // Ön koşul ZORLA (ders 20): devirden SONRA alınan elle yedek 001'e geri yüklenir → hazırlık (yeniden başlatmada uygulanacak).
    const made = await must("elle yedek", side.api.post("/api/admin/backups", { scope: "one", companyId: ROOT }));
    const name = made.name || made.primary?.name || made.backups?.[0]?.name || made.results?.[0]?.name;
    assert.ok(name, `yedek adı: ${JSON.stringify(made).slice(0, 300)}`);
    const staged = await must("geri yükleme hazırlığı", side.api.post("/api/admin/backups/restore", { name, company: ROOT, confirm: "001", password: ADMIN_PASSWORD }));
    assert.equal(staged.staged, true);
    assert.ok(existsSync(path.join(dataDirOf(side), "geri-yukleme.json")), "hazırlık kuruldu");
    const refused = await side.api.post("/api/admin/devir/yenile", { company: ROOT, gerekce: "Aralık düzeltmesi", uyari: true });
    assert.equal(refused.status, 409);
    assert.equal(refused.data.code, "yenile:bekleyen-hazirlik");
    assert.match(refused.data.error, /yeniden başlatılınca uygulanacak başka bir işlem/);
    const status = await renewStatus(side.api);
    assert.equal(status.row.yenile.durum, "engel");
    assert.equal(status.row.yenile.neden.kod, "yenile:bekleyen-hazirlik");
  });
});
