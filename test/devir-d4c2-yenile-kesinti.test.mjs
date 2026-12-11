// 2.5.2 D4c TUR 2 — DEVRİ YENİLE'nin KESME NOKTALARI (d4c2-istem Y: "her kesme noktasında YA önceki çift YA yenilenmiş çift"; d4c1-kesinti deseni; ders 20 — her nokta ZORLA üretilir).
// İki tür kesinti: ölüm (takasOl — iş o adımda DURUR, temizlik çalışmaz → uygulama kapatılıp aynı klasörlerle yeniden açılır) ve hata (takasKes — aynı süreç sürer).
// Hâl "onceki": canlının veri özeti, arşiv dosyasının özeti ve kayıt defterindeki çalışma Yenile'den önceki gibi. Hâl "yeni": canlıda ve kayıtta YENİ çalışma, arşiv yeni dosya, düzeltilmiş
// Aralık arşivde, devir kaynağı arşiv klasöründe. Her iki hâlde günlük (devri-yenile.json) kalkmış — ARA DURUM YOK.
import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import path from "node:path";
import { after, describe, it } from "node:test";
import { removeTestDir } from "./helpers.mjs";
import { NOW, boot, dataDigest, devirYearsOf, fileSha, must, restart, takas } from "./fixtures/devir-d4b2-ortak.mjs";
import { dataDirOf, liveOf } from "./fixtures/devir-d4c1-ortak.mjs";
import { YIL, duzeltmeler, read, yenileBaslat, yenileBekle, yenileVerisi } from "./fixtures/d4c2-yenile-ortak.mjs";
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
  for (const dir of roots) removeTestDir(dir);
});

async function cutAt(kind, point) {
  const side = track(await boot({ now: NOW }));
  const company = (await must("002", side.api.post("/api/companies", { name: "Kesinti Şirketi" }))).company.id;
  const ids = await yenileVerisi(side.api, company);
  const done = await takas(side.api, { company });
  assert.equal(done.job.state, "done");
  const dataDir = dataDirOf(side, company);
  const live = liveOf(side, company);
  const before = { ozet: dataDigest(live), arsiv: fileSha(archiveFileOf(dataDir, YIL)), runId: devirYearsOf(live)[0].runId };
  const job = await yenileBaslat(side.api, company);
  await duzeltmeler(side.api, company, ids, job);
  Object.assign(hooks, kind === "ol" ? { takasOl: point } : { takasKes: point });
  let result;
  try {
    const started = await side.api.post(`/api/admin/devir/yenile/${job.id}/bitir`, {});
    assert.equal(started.status, 200, JSON.stringify(started.data).slice(0, 300));
    result = await yenileBekle(side.api, job.id, item => (kind === "ol" ? item.asama === `yenile-takas-${point}` || item.state !== "running" : item.state !== "running"));
  } finally {
    Object.assign(hooks, { takasOl: "", takasKes: "" });
  }
  if (kind === "ol") assert.equal(result.state, "running", `iş ${point} noktasında durmalıydı: ${result.state} ${JSON.stringify(result.nedenler || []).slice(0, 300)}`);
  return { side, company, ids, dataDir, live, before, job, result };
}
function stateOf(cut, app) {
  const years = devirYearsOf(cut.live).map(item => item.runId);
  const entry = app.companies.archiveOf(cut.company, YIL);
  const file = archiveFileOf(cut.dataDir, YIL);
  const facts = {
    ozet: dataDigest(cut.live) === cut.before.ozet ? "onceki" : "farkli",
    arsiv: existsSync(file) ? (fileSha(file) === cut.before.arsiv ? "onceki" : "farkli") : "yok",
    years,
    kayit: entry?.runId || null,
    gunluk: existsSync(path.join(cut.dataDir, "devri-yenile.json")),
    kaynak: existsSync(path.join(cut.dataDir, "arsiv", YIL, "devir-kaynagi.sqlite")),
  };
  if (facts.ozet === "onceki" && facts.arsiv === "onceki" && years.join() === cut.before.runId && facts.kayit === cut.before.runId && !facts.gunluk) return "onceki";
  const yeni = years.length === 1 && years[0] !== cut.before.runId && facts.kayit === years[0] && facts.arsiv === "farkli" && facts.kaynak && !facts.gunluk;
  if (yeni && read(file, "SELECT COUNT(*) AS n FROM invoices WHERE issue_date = '2026-12-20'")[0].n === 1) return "yeni";
  return `ARA DURUM ${JSON.stringify(facts)}`;
}

const CASES = [
  ...["kapat", "eski-arsiv", "arsiv"].map(point => ["kes", point, "onceki", "stopped"]),
  ...["canli", "kayit"].map(point => ["kes", point, "yeni", "done"]),
  ...["kapat", "eski-arsiv", "arsiv"].map(point => ["ol", point, "onceki"]),
  ...["canli", "kayit"].map(point => ["ol", point, "yeni"]),
];

describe("D4c TUR 2 — Devri Yenile kesme noktaları: YA önceki çift YA yenilenmiş çift", () => {
  for (const [kind, point, hal, state] of CASES) {
    it(`${kind === "ol" ? "ölüm" : "hata"} @ ${point} → ${hal}`, async () => {
      const cut = await cutAt(kind, point);
      if (kind === "kes") {
        assert.equal(cut.result.state, state, JSON.stringify(cut.result.nedenler || []).slice(0, 400));
        // 2.5.2 D4c TUR 4 (İş 2 — BM-D5T3-1 (3)): takas kancası dosya kullanımı DEĞİL — önceden yanlış nedenle 'yenile:kilitli-dosya' bekleniyordu.
        if (state === "stopped") assert.equal(cut.result.nedenler[0].kod, "yenile:takas-kesildi", JSON.stringify(cut.result.nedenler).slice(0, 400));
        assert.equal(stateOf(cut, cut.side.server.app), hal);
        return;
      }
      const next = track(await restart(cut.side));
      assert.equal(stateOf(cut, next.server.app), hal);
      // Açılıştan sonra bakım kipi kalkmış, yeni Yenile başlatılabilir.
      const maintenance = await must("bakım", next.api.get("/api/admin/maintenance"));
      assert.equal(maintenance.active.length, 0);
    });
  }
});
