// 2.5.2 D4b TUR 2 — TAKASIN KESME NOKTALARI (docs/devir/2.5.2-DEVAM/d4b2-tasarim.md §5; D3-D4-TASARIM §4.2; ders 20 — her nokta ZORLA üretilir). İki tür kesinti:
//   ölüm (takasOl): iş o adımda DURUR, hiçbir temizlik çalışmaz → uygulama kapatılır (klasör silinmez), aynı klasörlerle yeniden açılır (süreç ölümü / elektrik kesintisi benzetimi);
//   hata (takasKes): o adımda hata (aynı süreç sürer — kilitli dosya / beklenmeyen hata benzetimi).
// Her satırda: canlı ya ESKİ hâlinde (şirket verisinin özeti devirden öncekiyle aynı, devir.years boş) ya YENİ YILDA (canlı = doğrulanan kopya bayt bayt ya da hazırlanan dosya; devir.years bu
// çalışma) — ARA DURUM YOK; arşiv kaydı, sahipsiz arşiv ve kaldırılmış arşivler (arsiv/silinen) ayrıca okunur. Sayılar dosyalardan ve kayıt defterinden (ders 3).
import assert from "node:assert/strict";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { after, describe, it } from "node:test";
import { removeTestDir } from "./helpers.mjs";
import { integrityOk } from "./banka-210-ortak.mjs";
import { ROOT, YEAR, NOW, at, basicScenario, boot, dataDigest, devirYearsOf, fileSha, must, readAll, restart, startTakas, takas, waitJob } from "./fixtures/devir-d4b2-ortak.mjs";

const routes = await import("../server/routes/devir.mjs");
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
const trashOf = dataDir => {
  const root = path.join(dataDir, "arsiv", "silinen");
  return existsSync(root) ? readdirSync(root).flatMap(stamp => readdirSync(path.join(root, stamp)).map(year => path.join(root, stamp, year))) : [];
};

/** Bir şirkette senaryoyu kurar, takası verilen noktada keser. Dönüş: { side, company, dataDir, live, before, job }. */
async function cutAt({ company: which, kind, point }) {
  assert.ok(typeof routes.unwrittenMoney === "function", "takas yok (eski kod)");
  const side = track(await boot({ now: NOW }));
  const api = side.api;
  let company = ROOT;
  if (which === "002") company = (await must("002", api.post("/api/companies", { name: "Kesinti İkinci" }))).company.id;
  await basicScenario(api, company);
  const dataDir = side.server.app.companies.dirsOf(side.server.app.companies.get(company)).dataDir;
  const live = path.join(dataDir, "destekofis.sqlite");
  // Şirket açık (son yazımdan) — özet salt okunur bağlantıdan (WAL dahil).
  const before = dataDigest(live);
  Object.assign(hooks, kind === "ol" ? { takasOl: point } : { takasKes: point });
  let job;
  try {
    const { started } = await startTakas(api, { company });
    assert.equal(started.status, 200, JSON.stringify(started.data).slice(0, 400));
    job = kind === "ol" ? await waitJob(api, started.data.id, item => item.asama === `takas-${point}` || item.state !== "running") : await waitJob(api, started.data.id);
  } finally {
    Object.assign(hooks, { takasOl: "", takasKes: "" });
  }
  if (kind === "ol") assert.equal(job.state, "running", `iş ${point} noktasında durmalıydı: ${job.state} ${JSON.stringify(job.nedenler || []).slice(0, 300)}`);
  return { side, api, company, dataDir, live, before, job };
}
const isOld = (live, before) => dataDigest(live) === before && devirYearsOf(live).length === 0;

// Beklenen (tasarım notu §5): hal "eski" | "yeni"; kayit: arşiv kayıtlı mı; sahipsiz: arsiv/<yıl> kayıtsız duruyor mu; silinen: kaldırılmış arşivlere taşınan var mı.
const CASES_002 = [
  ["ol", "kapat", { hal: "eski", kayit: false, sahipsiz: false, silinen: 0 }],
  ["ol", "sahipsiz", { hal: "eski", kayit: false, sahipsiz: false, silinen: 0 }],
  ["ol", "arsiv", { hal: "eski", kayit: false, sahipsiz: true, silinen: 0 }],
  ["ol", "canli", { hal: "yeni", kayit: true, sahipsiz: false, silinen: 0 }],
  ["ol", "kayit", { hal: "yeni", kayit: true, sahipsiz: false, silinen: 0 }],
  ["ol", "rapor", { hal: "yeni", kayit: true, sahipsiz: false, silinen: 0 }],
  ["kes", "kapat", { hal: "eski", kayit: false, sahipsiz: false, silinen: 0, state: "stopped" }],
  ["kes", "sahipsiz", { hal: "eski", kayit: false, sahipsiz: false, silinen: 0, state: "stopped" }],
  ["kes", "arsiv", { hal: "eski", kayit: false, sahipsiz: false, silinen: 1, state: "stopped" }],
  ["kes", "canli", { hal: "yeni", kayit: true, sahipsiz: false, silinen: 0, state: "done", uyari: "kayit-diskten" }],
  ["kes", "kayit", { hal: "yeni", kayit: true, sahipsiz: false, silinen: 0, state: "done" }],
  ["kes", "rapor", { hal: "yeni", kayit: true, sahipsiz: false, silinen: 0, state: "done" }],
];

describe("D4b tur 2 — 002 takasının kesme noktaları (ölüm → yeniden açılış; hata → aynı süreç): eski hâl ya da yeni yıl, ara durum yok", () => {
  for (const [kind, point, want] of CASES_002) {
    it(`002 · ${kind === "ol" ? "ölüm" : "hata"} · ${point}`, async () => {
      const cut = await cutAt({ company: "002", kind, point });
      let { side, api } = cut;
      const { company, dataDir, live, before, job } = cut;
      if (kind === "ol") {
        // Süreç öldü: canlının o anki hâli (uygulama kapalıyken) okunur, sonra yeniden açılır.
        let closedSha = "";
        const next = track(await restart(side, { whileClosed: () => (closedSha = fileSha(live)) }));
        if (want.hal === "yeni") assert.equal(closedSha, job.sonuc.dosyalar.yeniYil.sha256, "canlı = doğrulanan yeni yıl kopyası (bayt bayt)");
        side = next;
        api = next.api;
        assert.equal(existsSync(path.join(dataDir, "devir-calisma", job.runId)), false, "yarım çalışma klasörü açılışta silindi");
        assert.equal((await must("bakım", api.get("/api/admin/maintenance"))).active.length, 0, "kip açılışta kalktı");
      } else {
        assert.equal(job.state, want.state, JSON.stringify(job.nedenler || []).slice(0, 400));
        if (want.state === "stopped") assert.equal(job.nedenler[0].kod, "takas-kesildi");
        assert.deepEqual((job.uyarilar || []).map(item => item.kod), want.uyari ? [want.uyari] : []);
        assert.equal(existsSync(path.join(dataDir, "devir-calisma", job.runId)), false, "çalışma klasörü silindi");
      }
      if (want.hal === "eski") assert.equal(isOld(live, before), true, "canlı ESKİ hâlinde");
      else assert.deepEqual(devirYearsOf(live).map(item => [item.year, item.runId]), [[YEAR, job.runId]], "canlı YENİ YILDA");
      const entry = side.server.app.companies.archiveOf(company, YEAR);
      assert.equal(Boolean(entry), want.kayit, `arşiv kaydı: ${JSON.stringify(entry)}`);
      if (entry) {
        assert.equal(entry.runId, job.runId);
        if (kind === "ol" && point === "canli") assert.equal(entry.recovered, true, "kayıt diskten tanındı (işaret + devir.years aynı runId)");
      }
      const archives = await must("arşivler", api.get("/api/admin/devir/archives"));
      assert.equal(archives.orphans.some(item => item.companyId === company && item.year === YEAR), want.sahipsiz, JSON.stringify(archives.orphans));
      assert.equal(trashOf(dataDir).length, want.silinen, `kaldırılmış arşivler: ${trashOf(dataDir).join(", ")}`);
      // Kip kapalı: K sonrası yazım çalışır; Mutabakat yeşil (eski hâlde de yeni yılda da).
      assert.equal((await api.post(at("/api/workspace/cash", company), { kind: "out", amount: "1", date: "2027-01-05", description: "Kesintiden sonra" })).status, 200);
      await integrityOk({ get: url => api.get(at(url, company)) }, `${kind} ${point}`);
      if (want.hal === "yeni") await integrityOk({ get: url => api.get(at(`${url}?hofArchive=${YEAR}`, company)) }, `${kind} ${point} arşiv`);
    });
  }

  it("8(a)–8(b) arası ölümden sonra YENİDEN DENEME: aynı yılın sahipsiz arşivi arsiv/silinen/<zaman>/<yıl>/'a TAŞINIR (silinmez), devir baştan yapılır", async () => {
    const cut = await cutAt({ company: "002", kind: "ol", point: "arsiv" });
    const next = track(await restart(cut.side));
    const orphanMark = JSON.parse(readAll(path.join(cut.dataDir, "arsiv", YEAR, "destekofis.sqlite"), "SELECT value FROM settings WHERE key = 'devir.archive'")[0].value);
    assert.equal(orphanMark.runId, cut.job.runId);
    const { job } = await takas(next.api, { company: cut.company });
    assert.equal(job.state, "done", JSON.stringify(job.nedenler || []).slice(0, 600));
    assert.match(job.takas.sahipsiz, /[\\/]arsiv[\\/]silinen[\\/][^\\/]+[\\/]2026$/);
    const parked = path.join(job.takas.sahipsiz, "destekofis.sqlite");
    assert.ok(existsSync(parked), "sahipsiz arşiv silinmedi, taşındı");
    assert.equal(JSON.parse(readAll(parked, "SELECT value FROM settings WHERE key = 'devir.archive'")[0].value).runId, cut.job.runId, "taşınan, önceki yarım devrin arşivi");
    assert.equal(next.server.app.companies.archiveOf(cut.company, YEAR).runId, job.runId);
    assert.deepEqual(devirYearsOf(cut.live).map(item => item.runId), [job.runId]);
    assert.equal((await must("arşivler", next.api.get("/api/admin/devir/archives"))).orphans.length, 0);
  });
});

// 001: hazırlık → sahipsiz park → arşiv → kayıt (→ rapor); yeni yıl YENİDEN BAŞLATMADA.
const CASES_001 = [
  ["ol", "kapat", { hal: "eski", kayit: false, silinen: 0, hazirlik: false }],
  ["ol", "hazirlik", { hal: "eski", kayit: false, silinen: 0, hazirlik: true }],
  ["ol", "sahipsiz", { hal: "eski", kayit: false, silinen: 0, hazirlik: true }],
  ["ol", "arsiv", { hal: "eski", kayit: false, silinen: 1, hazirlik: true }],
  ["ol", "kayit", { hal: "yeni", kayit: true, silinen: 0, hazirlik: true }],
  ["ol", "rapor", { hal: "yeni", kayit: true, silinen: 0, hazirlik: true }],
  ["kes", "kapat", { hal: "eski", kayit: false, silinen: 0, state: "stopped" }],
  ["kes", "hazirlik", { hal: "eski", kayit: false, silinen: 0, state: "stopped" }],
  ["kes", "sahipsiz", { hal: "eski", kayit: false, silinen: 0, state: "stopped" }],
  ["kes", "arsiv", { hal: "eski", kayit: false, silinen: 1, state: "stopped" }],
  ["kes", "kayit", { hal: "yeni", kayit: true, silinen: 0, state: "done" }],
  ["kes", "rapor", { hal: "yeni", kayit: true, silinen: 0, state: "done" }],
];

describe("D4b tur 2 — 001 takasının kesme noktaları (hazırlık devir denetimiyle; açılışta uygulanamayan hazırlığın kaydı geri alınır)", () => {
  for (const [kind, point, want] of CASES_001) {
    it(`001 · ${kind === "ol" ? "ölüm" : "hata"} · ${point}`, async () => {
      const cut = await cutAt({ company: "001", kind, point });
      const { dataDir, live, job } = cut;
      let { before } = cut;
      const markerFile = path.join(dataDir, "geri-yukleme.json");
      if (kind === "kes") {
        assert.equal(job.state, want.state, JSON.stringify(job.nedenler || []).slice(0, 400));
        if (want.state === "stopped") {
          assert.equal(job.nedenler[0].kod, "takas-kesildi");
          assert.equal(existsSync(markerFile), false, "hazırlık geri alındı");
          assert.equal(isOld(live, before), true, "canlı ESKİ hâlinde (aynı süreç)");
          assert.equal((await cut.api.post("/api/workspace/cash", { kind: "out", amount: "1", date: "2027-01-05", description: "Kesintiden sonra" })).status, 200, "kip kapandı");
          before = dataDigest(live);
        } else {
          assert.equal(existsSync(markerFile), true, "hazırlık bekliyor");
          assert.equal((await cut.api.post("/api/workspace/cash", { kind: "out", amount: "1", date: "2027-01-05", description: "Bekleyişte" })).status, 503, "kip yeniden başlatmaya kadar açık");
        }
        assert.equal(trashOf(dataDir).length, want.silinen, `kaldırılmış arşivler (aynı süreç): ${trashOf(dataDir).join(", ")}`);
      } else {
        assert.equal(existsSync(markerFile), want.hazirlik, "ölüm anında hazırlık");
      }
      // Yeniden başlatma (her iki türde de): açılışta hazırlık ya uygulanır ya reddedilip kayıt geri alınır.
      const next = track(await restart(cut.side));
      const staged = next.server.app.stagedRestore;
      if (want.hal === "eski") {
        assert.equal(isOld(live, before), true, "canlı ESKİ hâlinde");
        if (staged) {
          assert.equal(staged.ok, false);
          assert.deepEqual(staged.devir, { runId: job.runId, year: YEAR, cutoff: "2026-12-31" });
          assert.equal(readAll(live, "SELECT COUNT(*) AS n FROM audit_events WHERE type = 'devir.swap_failed' AND entity_id = ?", job.runId)[0].n, 1);
          const last = JSON.parse(readAll(live, "SELECT value FROM settings WHERE key = 'devir.lastSwap'")[0].value);
          assert.equal(last.ok, false);
          assert.match(last.ileti.metin, /devri program açılırken uygulanamadı/);
        }
      } else {
        assert.equal(staged?.ok, true, staged?.error);
        assert.deepEqual(devirYearsOf(live).map(item => [item.year, item.runId]), [[YEAR, job.runId]], "canlı YENİ YILDA");
      }
      assert.equal(existsSync(markerFile), false, "hazırlık işareti kalmadı");
      const entry = next.server.app.companies.archiveOf(ROOT, YEAR);
      assert.equal(Boolean(entry), want.kayit, JSON.stringify(entry));
      if (entry) assert.equal(entry.runId, job.runId);
      const archives = await must("arşivler", next.api.get("/api/admin/devir/archives"));
      assert.equal(archives.orphans.length, 0, JSON.stringify(archives.orphans));
      assert.equal(trashOf(dataDir).length, want.silinen, `kaldırılmış arşivler: ${trashOf(dataDir).join(", ")}`);
      for (const trashed of trashOf(dataDir)) assert.ok(existsSync(path.join(trashed, "destekofis.sqlite")), "taşınan arşiv silinmedi");
      assert.equal((await next.api.post("/api/workspace/cash", { kind: "out", amount: "1", date: "2027-01-05", description: "Açılıştan sonra" })).status, 200);
      await integrityOk(next.api, `${kind} ${point}`);
      if (want.hal === "yeni") await integrityOk({ get: url => next.api.get(`${url}?hofArchive=${YEAR}`) }, `${kind} ${point} arşiv`);
    });
  }
});

describe("D4b tur 2 — Devir Raporu kalıcı (arsiv/<yıl>/devir-raporu.json) ve yan dosya", () => {
  it("rapor ve kaydın kopyası (arsiv-kaydi.json) arşiv klasöründe; rapor iş parçacığının metni (ölçümlü), çalışma kimliği ve değişmezler", async () => {
    const side = track(await boot({ now: NOW }));
    await basicScenario(side.api, ROOT);
    const { job } = await takas(side.api);
    assert.equal(job.state, "done");
    const dir = path.join(side.server.dataDir, "arsiv", YEAR);
    const sidecar = JSON.parse(readFileSync(path.join(dir, "arsiv-kaydi.json"), "utf8"));
    assert.equal(sidecar.runId, job.runId);
    assert.equal(sidecar.sha256, fileSha(path.join(dir, "destekofis.sqlite")));
    const report = JSON.parse(readFileSync(path.join(dir, "devir-raporu.json"), "utf8"));
    assert.equal(report.runId, job.runId);
    assert.equal(report.yil, YEAR);
    assert.equal(report.rapor.title, "Devir Raporu");
    assert.doesNotMatch(report.rapor.subtitle, /Ön İzleme/, "ölçümlü rapor (ön izleme değil)");
    assert.equal(report.rapor.headers.length, 8);
    assert.equal(report.rapor.rows.every(row => row.length === 8), true, "ekran = PDF = Excel: her satır 8 hücre");
  });
});
