// 2.5.2 D4c TUR 3 (İş 1) — 001 DEVRİ YENİLE'NİN KESME NOKTALARI (d4c2-yenile-kesinti deseni; ders 20 — her nokta ZORLA üretilir). Hâl ya "onceki" (canlının veri özeti, arşiv dosyası ve
// kayıt defterindeki kayıt Yenile'den önceki gibi — kayıt AYNEN, yenilemenin alanları kalmadan) ya "yeni" (canlıda ve kayıtta yeni çalışma, düzeltilmiş Aralık arşivde, kaynak arşiv klasöründe);
// iki hâlde de günlük ve hazırlık işareti kalkmış — ARA DURUM YOK. 001'de canlı YALNIZ yeniden başlatmada değişir: her kesinti yeniden açılışla sonuçlandırılır.
// Ayrıca: UYGULAMA SIRASINDA kesinti (hazırlık açılışta uygulanamaz — bozuk hazırlık dosyası) → önceki çift + dört alanlı cümle (durum yanıtının sonYenile'si).
import assert from "node:assert/strict";
import { existsSync, writeFileSync } from "node:fs";
import path from "node:path";
import { after, describe, it } from "node:test";
import { removeTestDir } from "./helpers.mjs";
import { NOW, ROOT, dataDigest, devirYearsOf, fileSha, must, readAll, restart } from "./fixtures/devir-d4b2-ortak.mjs";
import { YIL, read, yenileBaslat, yenileBekle } from "./fixtures/d4c2-yenile-ortak.mjs";
import { duzeltmeler001, renewStatus, rootWithDevir } from "./fixtures/d4c3-ortak.mjs";
import { archiveFileOf } from "../server/lib/devir/archives.mjs";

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
  for (const dir of [...new Set(roots)]) removeTestDir(dir);
});

async function cutAt(kind, point) {
  const { side, ids } = await rootWithDevir({ now: NOW, track });
  const dataDir = side.server.dataDir;
  const live = side.server.app.config.dbPath;
  const entry = side.server.app.companies.archiveOf(ROOT, YIL);
  const before = { ozet: dataDigest(live), arsiv: fileSha(archiveFileOf(dataDir, YIL)), runId: devirYearsOf(live)[0].runId, kayit: JSON.stringify(entry) };
  const job = await yenileBaslat(side.api, ROOT);
  await duzeltmeler001(side.api, ROOT, ids, job);
  if (kind === "ol" || kind === "kes") Object.assign(hooks, kind === "ol" ? { takasOl: point } : { takasKes: point });
  let result;
  try {
    const started = await side.api.post(`/api/admin/devir/yenile/${job.id}/bitir`, {});
    assert.equal(started.status, 200, JSON.stringify(started.data).slice(0, 300));
    result = await yenileBekle(side.api, job.id, item => (kind === "ol" ? item.asama === `yenile-takas-${point}` || item.state !== "running" : item.state !== "running"));
  } finally {
    Object.assign(hooks, { takasOl: "", takasKes: "" });
  }
  if (kind === "ol") assert.equal(result.state, "running", `iş ${point} noktasında durmalıydı: ${result.state} ${JSON.stringify(result.nedenler || []).slice(0, 300)}`);
  return { side, dataDir, live, before, job, result };
}
function stateOf(cut, app) {
  const years = devirYearsOf(cut.live).map(item => item.runId);
  const entry = app.companies.archiveOf(ROOT, YIL);
  const file = archiveFileOf(cut.dataDir, YIL);
  const facts = {
    ozet: dataDigest(cut.live) === cut.before.ozet ? "onceki" : "farkli",
    arsiv: existsSync(file) ? (fileSha(file) === cut.before.arsiv ? "onceki" : "farkli") : "yok",
    years,
    kayit: entry?.runId || null,
    kayitAyni: JSON.stringify(entry) === cut.before.kayit,
    gunluk: existsSync(path.join(cut.dataDir, "devri-yenile.json")),
    isaret: existsSync(path.join(cut.dataDir, "geri-yukleme.json")),
    kaynak: existsSync(path.join(cut.dataDir, "arsiv", YIL, "devir-kaynagi.sqlite")),
  };
  if (facts.ozet === "onceki" && facts.arsiv === "onceki" && years.join() === cut.before.runId && facts.kayitAyni && !facts.gunluk && !facts.isaret) return "onceki";
  const yeni = years.length === 1 && years[0] !== cut.before.runId && facts.kayit === years[0] && facts.arsiv === "farkli" && facts.kaynak && !facts.gunluk && !facts.isaret;
  if (yeni && read(file, "SELECT COUNT(*) AS n FROM invoices WHERE issue_date = '2026-12-20'")[0].n === 1) return "yeni";
  return `ARA DURUM ${JSON.stringify(facts)}`;
}

// [tür, nokta, hâl, iş durumu (hata), açılışta hazırlık denendi mi]
const CASES = [
  ...["kapat", "hazirlik", "eski-arsiv", "arsiv"].map(point => ["kes", point, "onceki", "stopped", false]),
  ["kes", "kayit", "yeni", "done", true],
  ["ol", "kapat", "onceki", null, false],
  ...["hazirlik", "eski-arsiv", "arsiv"].map(point => ["ol", point, "onceki", null, true]),
  ["ol", "kayit", "yeni", null, true],
];

describe("D4c TUR 3 — 001 Devri Yenile kesme noktaları: YA önceki çift YA yenilenmiş çift (yeniden başlatmadan sonra)", () => {
  for (const [kind, point, hal, state, tried] of CASES) {
    it(`${kind === "ol" ? "ölüm" : "hata"} @ ${point} → ${hal}`, async () => {
      const cut = await cutAt(kind, point);
      if (kind === "kes") {
        assert.equal(cut.result.state, state, JSON.stringify(cut.result.nedenler || []).slice(0, 400));
        if (state === "stopped") {
          // 2.5.2 D4c TUR 4 (İş 2 — BM-D5T3-1 (3)): takas kancası dosya kullanımı DEĞİL — önceden yanlış nedenle 'yenile:kilitli-dosya' bekleniyordu.
          assert.equal(cut.result.nedenler[0].kod, "yenile:takas-kesildi", JSON.stringify(cut.result.nedenler).slice(0, 400));
          // Aynı süreçte önceki çift (yeniden başlatma gerekmez); bakım kipi kalktı.
          assert.equal(stateOf(cut, cut.side.server.app), "onceki");
          assert.equal((await must("bakım", cut.side.api.get("/api/admin/maintenance"))).active.length, 0);
        }
      }
      const next = track(await restart(cut.side));
      assert.equal(stateOf(cut, next.server.app), hal);
      assert.equal(Boolean(next.server.app.stagedRestore), tried, `hazırlık açılışta ${tried ? "denenmeliydi" : "olmamalıydı"}`);
      if (tried) assert.equal(next.server.app.stagedRestore.ok, hal === "yeni", next.server.app.stagedRestore.error);
      const status = await renewStatus(next.api);
      if (tried && hal === "onceki") {
        // Kullanıcıya dört alanlı cümle (Yıl Sonu Devri durum yanıtı — sonYenile).
        assert.equal(status.sonYenile?.ok, false);
        assert.equal(status.sonYenile.ileti.kod, "yenile:hazirlik-uygulanmadi");
        assert.match(status.sonYenile.ileti.metin, /devrinin yenilemesi program açılırken uygulanamadı/);
        assert.ok(status.sonYenile.ileti.neYapmali.length && status.sonYenile.ileti.nereye.ekran && status.sonYenile.ileti.guvence);
      }
      assert.deepEqual(status.row?.yenile, { mumkun: true, durum: "hazir", neden: null }, "sonra yeniden yenilenebilir");
      const maintenance = await must("bakım", next.api.get("/api/admin/maintenance"));
      assert.equal(maintenance.active.length, 0);
    });
  }

  it("UYGULAMA SIRASINDA kesinti (hazırlık dosyası okunamıyor) → önceki çift, dört alanlı cümle, devir.renew_failed izi; ikinci açılış değiştirmez", async () => {
    const cut = await cutAt("tam", "");
    assert.equal(cut.result.state, "done", JSON.stringify(cut.result.nedenler || []).slice(0, 400));
    const marker = path.join(cut.dataDir, "geri-yukleme.json");
    const next = track(await restart(cut.side, {
      whileClosed: async () => {
        // Ön koşul betikle (ders 20): hazırlanan yeni yıl dosyası bozulur (yarıda kalmış yazım / okunamayan dosya).
        const { source } = JSON.parse((await import("node:fs")).readFileSync(marker, "utf8"));
        writeFileSync(source, "bozuk");
      },
    }));
    assert.equal(next.server.app.stagedRestore.ok, false);
    assert.equal(stateOf(cut, next.server.app), "onceki");
    const status = await renewStatus(next.api);
    assert.equal(status.sonYenile.ileti.kod, "yenile:hazirlik-uygulanmadi");
    assert.deepEqual(readAll(cut.live, "SELECT type FROM audit_events WHERE type LIKE 'devir.renew%' ORDER BY id").map(row => row.type), ["devir.renew_failed"]);
    const digest = dataDigest(cut.live);
    const again = track(await restart(next));
    assert.equal(again.server.app.stagedRestore, null, "hazırlık iki kez denenmez");
    assert.equal(dataDigest(cut.live), digest);
    assert.equal(stateOf(cut, again.server.app), "onceki");
  });
});
