// 2.5.2 D4c TUR 1 — DEVRİ GERİ AL'ın KESME NOKTALARI (docs/devir/2.5.2-DEVAM/d4c1-tasarim.md §4–§5; D3-D4-TASARIM §4.2 deseni; ders 20 — her nokta ZORLA üretilir). İki tür kesinti:
//   ölüm (geriAlOl): iş o adımda DURUR, hiçbir temizlik çalışmaz → uygulama kapatılır (klasör silinmez), aynı klasörlerle yeniden açılır (süreç ölümü / elektrik kesintisi benzetimi);
//   hata (geriAlKes): o adımda hata (aynı süreç sürer).
// Her satırda şirket YA DEVİRLİ (veri özeti devirden sonraki hâliyle aynı, devir.years bu devir, arşiv kayıtlı, arsiv/<yıl> yerinde, kaldırılmış arşiv yok) YA DEVİR ÖNCESİ (veri özeti devirden
// önceki hâliyle aynı, devir.years boş, kayıt yok, klasör arsiv/silinen'de) — ARA DURUM YOK; günlük her durumda kalkmış olur. "Devirli" kalanda Geri Al yeniden denenir ve tamamlanır.
// Sayılar dosyalardan ve kayıt defterinden (ders 3). Sahte saat (ders 13).
import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import path from "node:path";
import { after, describe, it } from "node:test";
import { removeTestDir } from "./helpers.mjs";
import { integrityOk } from "./banka-210-ortak.mjs";
import { ROOT, YEAR, NOW, at, basicScenario, boot, dataDigest, devirYearsOf, must, readAll, restart, takas } from "./fixtures/devir-d4b2-ortak.mjs";
import { dataDirOf, geriAl, liveOf, onBilgi, startGeriAl, trashedArchives, waitUndo } from "./fixtures/devir-d4c1-ortak.mjs";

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

/** Şirketi kurar, devreder (001: yeniden başlatmayla), Geri Al'ı verilen noktada keser. */
async function cutAt({ which, kind, point }) {
  assert.ok(undoLib && typeof undoLib.undoTargetOf === "function", "Devri Geri Al yok (eski kod)");
  let side = track(await boot({ now: NOW }));
  let company = ROOT;
  if (which === "002") company = (await must("002", side.api.post("/api/companies", { name: "Geri Al Kesinti" }))).company.id;
  await basicScenario(side.api, company);
  const dataDir = dataDirOf(side, company);
  const live = liveOf(side, company);
  const before = dataDigest(live);
  const { job: devir } = await takas(side.api, { company });
  assert.equal(devir.state, "done", JSON.stringify(devir.nedenler || []).slice(0, 400));
  if (which === "001") side = track(await restart(side));
  const devirli = dataDigest(live);
  assert.deepEqual(devirYearsOf(live).map(item => item.runId), [devir.runId], "ön koşul: devirli");
  const code = side.server.app.companies.get(company).code;
  Object.assign(hooks, kind === "ol" ? { geriAlOl: point } : { geriAlKes: point });
  let job;
  try {
    const info = await must("ön bilgi", onBilgi(side.api, company));
    const started = await startGeriAl(side.api, { company, code, kayitSayisi: info.sonrakiKayit?.toplam ?? 0 });
    assert.equal(started.status, 200, JSON.stringify(started.data).slice(0, 400));
    job = kind === "ol" ? await waitUndo(side.api, started.data.id, item => item.asama === point || item.state !== "running") : await waitUndo(side.api, started.data.id);
  } finally {
    Object.assign(hooks, { geriAlOl: "", geriAlKes: "" });
  }
  if (kind === "ol") assert.equal(job.state, "running", `iş ${point} noktasında durmalıydı: ${job.state} ${JSON.stringify(job.nedenler || []).slice(0, 300)}`);
  return { side, company, code, dataDir, live, before, devirli, devir, job };
}
/** Hâl: "devirli" | "oncesi" — ara durum varsa ayrıntıyla düşer. */
function stateOf(cut, app) {
  const digest = dataDigest(cut.live);
  const years = devirYearsOf(cut.live).map(item => item.runId);
  const entry = app.companies.archiveOf(cut.company, YEAR);
  const inPlace = existsSync(path.join(cut.dataDir, "arsiv", YEAR, "destekofis.sqlite"));
  const trashed = trashedArchives(cut.dataDir).length;
  const facts = { ozet: digest === cut.devirli ? "devirli" : digest === cut.before ? "oncesi" : "BAŞKA", years, kayit: entry?.runId || null, yerinde: inPlace, silinen: trashed };
  if (facts.ozet === "devirli" && years.join() === cut.devir.runId && facts.kayit === cut.devir.runId && inPlace && trashed === 0) return "devirli";
  if (facts.ozet === "oncesi" && years.length === 0 && facts.kayit === null && !inPlace && trashed === 1) return "oncesi";
  return `ARA DURUM ${JSON.stringify(facts)}`;
}

// Beklenen (tasarım notu §5). state: aynı süreçteki iş durumu (yalnız "kes").
const CASES_002 = [
  ...["kip", "yedek", "alan", "sayim", "gunluk"].map(point => ["ol", point, { hal: "devirli" }]),
  ...["geri-yukle", "kayit", "arsiv", "belgeler", "iz"].map(point => ["ol", point, { hal: "oncesi" }]),
  ...["kip", "yedek", "alan", "sayim", "gunluk"].map(point => ["kes", point, { hal: "devirli", state: "stopped" }]),
  ...["geri-yukle", "kayit", "arsiv", "belgeler", "iz"].map(point => ["kes", point, { hal: "oncesi", state: "done" }]),
];
const CASES_001 = [
  ...["kip", "yedek", "alan", "sayim", "gunluk"].map(point => ["ol", point, { hal: "devirli" }]),
  ["ol", "geri-yukle", { hal: "oncesi" }],
  ...["kip", "yedek", "alan", "sayim", "gunluk", "geri-yukle"].map(point => ["kes", point, { hal: "devirli", state: "stopped" }]),
];

for (const [which, cases] of [["002", CASES_002], ["001", CASES_001]]) {
  describe(`D4c tur 1 — ${which} Devri Geri Al'ın kesme noktaları (her noktada devirli YA devir öncesi; devirli kalanda yeniden deneme tamamlanır)`, () => {
    for (const [kind, point, want] of cases) {
      it(`${which} · ${kind === "ol" ? "ölüm" : "hata"} · ${point}`, async () => {
        const cut = await cutAt({ which, kind, point });
        const markerFile = path.join(cut.dataDir, "geri-yukleme.json");
        if (kind === "kes") {
          assert.equal(cut.job.state, want.state, JSON.stringify(cut.job.nedenler || []).slice(0, 400));
          if (want.state === "stopped") {
            assert.equal(cut.job.nedenler[0].kod, "geri-al:kesinti");
            assert.match(cut.job.nedenler[0].metin, /şirket devirli hâlinde bırakıldı/);
            assert.equal(cut.job.canli.ayni, true, "aynı süreçte canlı aynen");
            assert.equal(existsSync(markerFile), false, "001 hazırlığı geri alındı");
          }
          // Aynı süreçte hâl (001 yeniden başlatmaya kadar devirli).
          assert.equal(stateOf(cut, cut.side.server.app), want.hal === "oncesi" && which === "002" ? "oncesi" : "devirli");
        }
        // Yeniden açılış (ölümde zorunlu, hatada da: açılış hiçbir şeyi bozmamalı).
        const next = track(await restart(cut.side));
        assert.equal(stateOf(cut, next.server.app), want.hal === "oncesi" ? "oncesi" : "devirli", `${which} ${kind} ${point}`);
        assert.equal(existsSync(path.join(cut.dataDir, "devri-geri-al.json")), false, "günlük kalmadı");
        assert.equal(existsSync(markerFile), false, "bekleyen hazırlık kalmadı");
        const audit = type => readAll(cut.live, "SELECT COUNT(*) AS n FROM audit_events WHERE type = ? AND entity_id = ?", type, cut.job.id)[0].n;
        if (want.hal === "oncesi") assert.equal(audit("devir.undone"), 1, "iz bir kez");
        if (kind === "ol" && point === "gunluk") {
          assert.equal(audit("devir.undo_failed"), 1, "yarım kalan geri alma izi");
          assert.equal(JSON.parse(readAll(cut.live, "SELECT value FROM settings WHERE key = 'devir.lastUndo'")[0].value).neden, "kesinti");
        }
        // Kip kapalı: yazım çalışır; Mutabakat yeşil.
        const api = next.api;
        assert.equal((await api.post(at("/api/workspace/cash", cut.company), { kind: "out", amount: "1", date: "2027-01-05", description: "Kesintiden sonra" })).status, 200, "kip kapandı");
        await integrityOk({ get: url => api.get(at(url, cut.company)) }, `${which} ${kind} ${point}`);
        if (want.hal !== "oncesi") {
          // YENİDEN DENEME: Geri Al baştan yapılır ve tamamlanır.
          const { job } = await geriAl(api, { company: cut.company, code: cut.code });
          assert.equal(job.state, "done", JSON.stringify(job.nedenler || []).slice(0, 400));
          const final = which === "001" ? track(await restart(next)) : next;
          assert.deepEqual(devirYearsOf(cut.live), [], "yeniden denemede devir geri alındı");
          assert.equal(final.server.app.companies.archiveOf(cut.company, YEAR), null);
          assert.equal(trashedArchives(cut.dataDir).length, 1);
        }
      });
    }
  });
}
