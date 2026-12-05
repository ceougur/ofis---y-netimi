// 2.5.2 D4c TUR 3 (İş 5 (b) — BM-D4C2-1 (5)): İKİ ŞİRKET AYNI ANDA Devri Yenile / Bitir — TEK DEVİR KİLİDİ. Ön koşullar betikle ZORLA kurulur (ders 20):
//   (1) 001 ve 002'nin Yenile istekleri AYNI ANDA (Promise.all; iki sıra, beş tur) → her turda tam BİR oturum, öbürü 409 'yenile:devir-suruyor' (dört alanlı ileti);
//   (2) 002'nin Bitir'i takasın ortasında DURDURULMUŞKEN (takasOl kancası — süreç ölümü benzetimi) 001'in Yenile'si ve Devri Geri Al'ı reddedilir, aynı oturuma ikinci Bitir 409;
//       yeniden açılışta 002 önceki çiftte, 001 ve 002 yeniden yenilenebilir ('hazir').
// Veri programın API'sinden (ders 17), devir programın kendi takasıyla; sayılar yanıt gövdesinden ve veri tabanından (ders 3).
import assert from "node:assert/strict";
import { after, describe, it } from "node:test";
import { removeTestDir } from "./helpers.mjs";
import { NOW, ROOT, basicScenario, dataDigest, must, restart, takas } from "./fixtures/devir-d4b2-ortak.mjs";
import { yenileBaslat, yenileBekle } from "./fixtures/d4c2-yenile-ortak.mjs";
import { renewStatus, rootWithDevir } from "./fixtures/d4c3-ortak.mjs";
import { liveOf, startGeriAl } from "./fixtures/devir-d4c1-ortak.mjs";

const routes = await import("../server/routes/devir.mjs");
const hooks = routes.__devirUygulamaTest;
const servers = [];
const roots = [];
const track = side => {
  servers.push(side.server);
  roots.push(side.server.root);
  return side;
};
after(async () => {
  for (const server of servers) await server.app.close().catch(() => {});
  for (const dir of [...new Set(roots)]) removeTestDir(dir);
});
const yenileIstegi = (api, company) => api.post("/api/admin/devir/yenile", { company, gerekce: "Aralık düzeltmesi", uyari: true });

describe("D4c TUR 3 — iki şirket aynı anda Devri Yenile / Bitir: tek devir kilidi", () => {
  it("aynı anda iki Yenile (001 + 002, iki sıra × beş tur) → her turda tek oturum; takasın ortasında başka şirketin Yenile / Geri Al'ı reddedilir", async () => {
    const { side } = await rootWithDevir({ now: NOW, track });
    const second = (await must("002", side.api.post("/api/companies", { name: "Yarış Şirketi" }))).company.id;
    await basicScenario(side.api, second);
    const done = await takas(side.api, { company: second });
    assert.equal(done.job.state, "done", JSON.stringify(done.job.nedenler || []).slice(0, 400));
    const tur = [];
    for (let round = 0; round < 10; round += 1) {
      const order = round % 2 ? [second, ROOT] : [ROOT, second];
      const results = await Promise.all(order.map(company => yenileIstegi(side.api, company)));
      const wins = results.filter(item => item.status === 200);
      const lost = results.filter(item => item.status !== 200);
      tur.push(results.map(item => item.status));
      assert.equal(wins.length, 1, `tur ${round}: tek oturum ${JSON.stringify(results.map(item => [item.status, item.data?.code]))}`);
      assert.equal(lost[0].status, 409);
      assert.equal(lost[0].data.code, "yenile:devir-suruyor");
      assert.ok(lost[0].data.ileti?.neYapmali?.length && lost[0].data.ileti?.nereye?.ekran && lost[0].data.ileti?.guvence, JSON.stringify(lost[0].data).slice(0, 400));
      const job = wins[0].data.state === "oturum" ? wins[0].data : await yenileBekle(side.api, wins[0].data.id, item => item.state !== "running");
      assert.equal(job.state, "oturum");
      await must("vazgeç", side.api.post(`/api/admin/devir/yenile/${job.id}/vazgec`, {}));
      await yenileBekle(side.api, job.id, item => item.state !== "oturum" && item.state !== "running");
    }
    console.log(`YARIS ${JSON.stringify({ tz: process.env.TZ || "", tur })}`);

    // (2) 002'nin Bitir'i takasın 'kapat' adımında durdurulur (ölüm benzetimi — iş 'running' kalır, kilit tutulur).
    const live002 = liveOf(side, second);
    const onceki = dataDigest(live002);
    const job = await yenileBaslat(side.api, second);
    const yanit = {};
    Object.assign(hooks, { takasOl: "kapat" });
    try {
      assert.equal((await side.api.post(`/api/admin/devir/yenile/${job.id}/bitir`, {})).status, 200);
      const held = await yenileBekle(side.api, job.id, item => item.asama === "yenile-takas-kapat" || item.state !== "running");
      assert.equal(held.state, "running", `takasın ortasında durmalıydı: ${JSON.stringify(held).slice(0, 300)}`);
      const other = await yenileIstegi(side.api, ROOT);
      // Başka şirketin isteği: bakım kapısı (503 'maintenance' — 002 devir yenileniyor) ya da devir kilidi (409 'yenile:devir-suruyor'); ikisi de dört alanlı, hiçbir şey yazılmaz.
      const refusedOk = item => (item.status === 503 && item.data.code === "maintenance") || (item.status === 409 && item.data.code === "yenile:devir-suruyor");
      assert.ok(refusedOk(other), `001 Yenile reddedilmeli: ${other.status} ${JSON.stringify(other.data).slice(0, 300)}`);
      assert.ok(other.data.ileti?.neYapmali?.length && other.data.ileti?.nereye?.ekran && other.data.ileti?.guvence, JSON.stringify(other.data.ileti || {}).slice(0, 300));
      yanit.yenile001 = [other.status, other.data.code, other.data.ileti?.baslik];
      const ikinci = await side.api.post(`/api/admin/devir/yenile/${job.id}/bitir`, {});
      assert.equal(ikinci.status, 409);
      assert.equal(ikinci.data.code, "yenile:oturum-durumu");
      const undo = await startGeriAl(side.api, { company: ROOT, code: "001" });
      assert.ok([409, 503].includes(undo.status), `Geri Al reddedilmeli: ${undo.status} ${JSON.stringify(undo.data).slice(0, 300)}`);
      yanit.geriAl001 = [undo.status, undo.data.code, undo.data.ileti?.baslik];
      yanit.ikinciBitir = [ikinci.status, ikinci.data.code];
      const status = await renewStatus(side.api, ROOT);
      assert.equal(status.row.yenile.mumkun, false);
      assert.equal(status.row.yenile.durum, "engel");
    } finally {
      Object.assign(hooks, { takasOl: "" });
    }
    console.log(`YARIS-TAKAS ${JSON.stringify({ tz: process.env.TZ || "", yanit })}`);
    // Yeniden açılış: 002 önceki çiftte, iki şirket de yeniden yenilenebilir.
    const next = track(await restart(side));
    assert.equal(dataDigest(live002), onceki, "002 önceki çift (ara durum yok)");
    for (const company of [ROOT, second]) assert.deepEqual((await renewStatus(next.api, company)).row?.yenile, { mumkun: true, durum: "hazir", neden: null }, company);
  });
});
