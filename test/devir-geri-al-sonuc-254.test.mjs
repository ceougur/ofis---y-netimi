// 2.5.4 DEVİR (iş emri 3.4; kabul hücreleri 9–14b) — Devri Geri Al'ın SONUCU: GET /api/admin/devir/geri-al/sonuc. İş belleği program yeniden başlayınca boşalır; sonuç şirketin kendi
// dosyasındaki izden okunur, okunamayan / bekleyen / yarıda kesilen iş "geri alındı" sayılmaz. Kesintiler ZORLA üretilir (ders 20), saat sahte (ders 13), veri programın kendi API'sinden.
// DERS 59 — HANGİ YANLIŞ KOD BU TESTİ GEÇERDİ?
//   - Yalnız 001'i okuyan / şirketi ayırmayan: 002'nin izi 002'de var, 001'de yok (9); 404'ü başarı ya da genel hata sayan: kesinti ayrı neden, arşiv durur (10).
//   - İş bitti / yeniden başladı = geri alındı diyen: 001'de bekliyor (11) ve uygulanamadi (12). Durmuş işin nedenini 'sonucu okunamadı' ile ezen: Diskte Yer Yok (14a).
//   - İzi hiç gizlemeyen: yeniden devir / geri yükleme / sıfırlama (13); sıfırlama izini şirkete göre süzmeyen: 002 sıfırlanınca 001'in satırı durur (14b).
import assert from "node:assert/strict";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { after, afterEach, describe, it } from "node:test";
import { createUser, removeTestDir } from "./helpers.mjs";
import { apiOf } from "./banka-210-ortak.mjs";
import { NOW, ROOT, YEAR, at, basicScenario, boot, must, readAll, restart, takas } from "./fixtures/devir-d4b2-ortak.mjs";
import { ADMIN_PASSWORD, dataDirOf, geriAl, liveOf, onBilgi, startGeriAl, waitUndo } from "./fixtures/devir-d4c1-ortak.mjs";
import { devirGeriAlIletisi, devirYenileIletisi, iletiDenetimi } from "../server/lib/devir/iletiler.mjs";

const routes = await import("../server/routes/devir.mjs");
const hooks = routes.__devirUygulamaTest;
const resetHooks = () => Object.assign(hooks, { geriAlKes: "", geriAlOl: "", kilitli: null, bosBayt: null });
const roots = [];
const servers = [];
const track = side => {
  roots.push(side.server.root);
  servers.push(side.server);
  return side;
};
afterEach(resetHooks);
after(async () => {
  for (const server of servers) await server.app.close().catch(() => {});
  for (const dir of roots) removeTestDir(dir);
});
const sonucOf = (api, company, is = "") => must("sonuç", api.get(`/api/admin/devir/geri-al/sonuc?company=${encodeURIComponent(company)}${is ? `&is=${encodeURIComponent(is)}` : ""}`));
const lastUndo = file => readAll(file, "SELECT value FROM settings WHERE key = 'devir.lastUndo'")[0]?.value || "";
/** İki şirket; which devredilir (001'de yeniden başlatmayla). */
async function devirli(which) {
  let side = track(await boot({ now: NOW }));
  const iki = (await must("002", side.api.post("/api/companies", { name: "Sonuç Şirketi" }))).company.id;
  const company = which === "001" ? ROOT : iki;
  await basicScenario(side.api, company);
  const { job } = await takas(side.api, { company });
  assert.equal(job.state, "done", JSON.stringify(job.nedenler || []).slice(0, 400));
  if (which === "001") side = track(await restart(side));
  side.server.clock.advance(60_000);
  return { side, company, iki, code: which, devir: job };
}
async function kes({ side, company, code }, point) {
  hooks.geriAlOl = point;
  const info = await must("ön bilgi", onBilgi(side.api, company));
  const started = await startGeriAl(side.api, { company, code, kayitSayisi: info.sonrakiKayit?.toplam ?? 0 });
  assert.equal(started.status, 200, JSON.stringify(started.data).slice(0, 400));
  const job = await waitUndo(side.api, started.data.id, item => item.asama === point || item.state !== "running");
  assert.equal(job.state, "running", `iş ${point} noktasında durmalıydı`);
  return job;
}

describe("2.5.4 devir 3.4 — Devri Geri Al'ın sonucu", { timeout: 600_000 }, () => {
  it("9, 13 (yeniden devir, sıfırlama), 14, 14a: 002 tamam → 002'de satır, 001'de yok; bilinmeyen iş; yetkisiz 403; yeniden devirden ve sıfırlamadan sonra satır yok", async () => {
    const f = await devirli("002");
    const { side, company } = f;
    assert.deepEqual(await sonucOf(side.api, company), { company, sonuc: null, goster: false, is: null }, "iz yokken");
    // 14a: disk dolu → iş durur; lastUndo yazılmaz; neden işin kendi nedeni.
    hooks.bosBayt = 1024;
    const info = await must("ön bilgi", onBilgi(side.api, company));
    const dolu = await startGeriAl(side.api, { company, code: "002", kayitSayisi: info.sonrakiKayit?.toplam ?? 0 });
    assert.equal(dolu.status, 200, JSON.stringify(dolu.data).slice(0, 300));
    const durdu = await waitUndo(side.api, dolu.data.id);
    assert.equal(durdu.state, "stopped");
    hooks.bosBayt = null;
    const s14a = await sonucOf(side.api, company, dolu.data.id);
    assert.equal(s14a.is.durum, "uygulanamadi");
    assert.equal(s14a.is.ileti.baslik, "Diskte Yer Yok");
    assert.deepEqual(s14a.is.ileti, durdu.nedenler[0]);
    assert.equal(s14a.sonuc, null, "durmuş işin izi yazılmaz");

    side.server.clock.advance(60_000);
    const { job } = await geriAl(side.api, { company, code: "002" });
    assert.equal(job.state, "done", JSON.stringify(job.nedenler || []).slice(0, 400));
    const tamam = await sonucOf(side.api, company, job.id);
    assert.deepEqual(tamam.is, { durum: "tamam" });
    assert.equal(tamam.goster, true);
    assert.equal(tamam.sonuc.id, job.id);
    assert.equal(tamam.sonuc.yil, YEAR);
    assert.equal(tamam.sonuc.ok, true);
    assert.match(tamam.sonuc.an, /^2027-01-05T/);
    assert.equal(tamam.sonuc.ileti, undefined);
    assert.deepEqual(await sonucOf(side.api, ROOT, job.id).then(({ sonuc, goster, is }) => [sonuc, goster, is.durum]), [null, false, "bilinmiyor"], "001'de satır yok, 002'nin işi 001'in sonucu değil");

    // 14: bilinmeyen iş
    const yok = (await sonucOf(side.api, company, "geri-al-2026-0badc0de")).is;
    assert.equal(yok.durum, "bilinmiyor");
    assert.equal(yok.ileti.baslik, "Geri Almanın Sonucu Okunamadı");
    assert.match(yok.ileti.neOldu, /^2026 yılının devrini geri alma işinin sonucu okunamadı \(program yeniden başlamış olabilir\)/);
    assert.equal(yok.ileti.neYapmali.length, 3);
    assert.match(yok.ileti.neYapmali[0], /Durum kutusunda 2026 yılının arşiv listesinde olup olmadığına bakın/);
    assert.equal(yok.ileti.guvence || "", "");
    // yetkisiz
    const personel = apiOf(await createUser(side.server, side.api.client, { username: "devirpersonel" }));
    assert.equal((await personel.get(`/api/admin/devir/geri-al/sonuc?company=${company}`)).status, 403);

    // 13: yeniden devir → satır eskidi
    side.server.clock.advance(60_000);
    const { job: yeniden } = await takas(side.api, { company });
    assert.equal(yeniden.state, "done", JSON.stringify(yeniden.nedenler || []).slice(0, 400));
    assert.equal((await sonucOf(side.api, company)).goster, false, "yeniden devirden sonra");
    side.server.clock.advance(60_000);
    await geriAl(side.api, { company, code: "002" });
    assert.equal((await sonucOf(side.api, company)).goster, true, "ön koşul: ikinci geri almadan sonra satır");
    // 13: sıfırlama
    side.server.clock.advance(60_000);
    await must("sıfırla", side.api.post(`/api/companies/${company}/reset`, { confirm: "002", password: ADMIN_PASSWORD, mode: "movements" }));
    const sifir = await sonucOf(side.api, company);
    assert.equal(sifir.goster, false, "sıfırlamadan sonra");
    assert.equal(sifir.sonuc.ok, true, "iz durur (sıfırlama devir anahtarlarını tutar)");
  });

  it("10: 002 geri alma yarıda kesilir → 'uygulanamadi' + yarıda kesildi (dört alan), arşiv durur; sonraki geri alma satırı 'tamam' yapar", async () => {
    const f = await devirli("002");
    const job = await kes(f, "gunluk");
    assert.equal((await sonucOf(f.side.api, f.company, job.id)).is.durum, "suruyor");
    resetHooks();
    const side = track(await restart(f.side));
    const s = await sonucOf(side.api, f.company, job.id);
    assert.equal(s.is.durum, "uygulanamadi");
    assert.equal(s.goster, true);
    assert.equal(s.sonuc.ok, false);
    assert.deepEqual(s.sonuc.ileti, JSON.parse(JSON.stringify(devirGeriAlIletisi("kesinti", { yil: YEAR }))));
    assert.deepEqual(s.is.ileti, s.sonuc.ileti);
    assert.equal(side.server.app.companies.archiveOf(f.company, YEAR).runId, f.devir.runId, "arşiv durur");
    side.server.clock.advance(600_000);
    const { job: ikinci } = await geriAl(side.api, { company: f.company, code: "002" });
    assert.equal(ikinci.state, "done");
    assert.deepEqual(await sonucOf(side.api, f.company, job.id).then(x => [x.sonuc.id, x.sonuc.ok, x.goster, x.is.durum]), [ikinci.id, true, true, "bilinmiyor"], "eski işin kimliği yeni işin sonucunu almaz");
  });

  it("11, 14b: 001 hazırlandı → 'bekliyor'; bakım iletisi geri almanın sonucunu söyler; açılıştan sonra 'tamam'; 002 sıfırlanınca 001'in satırı durur", async () => {
    const f = await devirli("001");
    const { job } = await geriAl(f.side.api, { company: ROOT, code: "001" });
    assert.equal(job.state, "done", JSON.stringify(job.nedenler || []).slice(0, 400));
    assert.equal(job.sonuc.yenidenBaslatma.gerekli, true);
    const bekler = await sonucOf(f.side.api, ROOT, job.id);
    assert.deepEqual(bekler.is, { durum: "bekliyor" });
    assert.equal(bekler.sonuc, null);
    const ikinci = await f.side.api.post("/api/admin/devir/yenile", { company: ROOT, gerekce: "Bekleyişte", uyari: true });
    assert.ok(ikinci.status >= 400, `bekleyişte yenileme: ${ikinci.status}`);
    assert.doesNotMatch(JSON.stringify(ikinci.data), /sonucu ve Devir Raporu'nu kontrol edin/);
    const side = track(await restart(f.side));
    const s = await sonucOf(side.api, ROOT, job.id);
    assert.deepEqual([s.is.durum, s.goster, s.sonuc.ok], ["tamam", true, true]);
    side.server.clock.advance(60_000);
    await must("002'yi sıfırla", side.api.post(`/api/companies/${f.iki}/reset`, { confirm: "002", password: ADMIN_PASSWORD, mode: "movements" }));
    assert.ok(readAll(liveOf(side, ROOT), "SELECT entity_id FROM audit_events WHERE type = 'company.reset'").some(row => row.entity_id === f.iki), "ön koşul: 002'nin izi 001'in dosyasında");
    assert.equal((await sonucOf(side.api, ROOT)).goster, true, "002'nin sıfırlanması 001'in satırını gizlemez");
  });

  it("12: 001 yeniden başlar ama hazırlık uygulanamaz → 'uygulanamadi'; 'tamam' değil, arşiv durur", async () => {
    const f = await devirli("001");
    const { job } = await geriAl(f.side.api, { company: ROOT, code: "001" });
    assert.equal(job.state, "done");
    const dataDir = dataDirOf(f.side, ROOT);
    const side = track(await restart(f.side, {
      whileClosed: () => {
        const isaret = path.join(dataDir, "geri-yukleme.json");
        assert.ok(existsSync(isaret), "ön koşul: hazırlık işareti");
        const marker = JSON.parse(readFileSync(isaret, "utf8"));
        const hazir = Object.values(marker).find(value => typeof value === "string" && /\.(sqlite|yeni|hazir|tmp)/.test(value));
        assert.ok(hazir, `hazırlanan dosya: ${JSON.stringify(marker).slice(0, 400)}`);
        writeFileSync(path.isAbsolute(hazir) ? hazir : path.join(dataDir, hazir), "bozuk");
      },
    }));
    const s = await sonucOf(side.api, ROOT, job.id);
    assert.equal(s.is.durum, "uygulanamadi", JSON.stringify(s).slice(0, 400));
    assert.equal(s.sonuc.ok, false);
    assert.equal(s.goster, true);
    assert.equal(side.server.app.companies.archiveOf(ROOT, YEAR).runId, f.devir.runId);
  });

  it("13 (yedekten geri yükleme): iz taşıyan yedek geri yüklenince satır görünmez", async () => {
    const f = await devirli("002");
    const { side, company } = f;
    await geriAl(side.api, { company, code: "002" });
    assert.ok(lastUndo(liveOf(side, company)), "ön koşul: canlıda iz");
    side.server.clock.advance(60_000);
    const oncekiler = new Set((await must("yedekler", side.api.get("/api/admin/backups"))).map(item => item.name));
    await must("yedek", side.api.post("/api/admin/backups", { company }));
    const name = (await must("yedekler", side.api.get("/api/admin/backups"))).find(item => item.companyId === company && !oncekiler.has(item.name))?.name;
    assert.ok(name, "yeni yedek listede yok");
    side.server.clock.advance(60_000);
    await must("geri yükle", side.api.post("/api/admin/backups/restore", { name, company, confirm: "002", password: ADMIN_PASSWORD }));
    const s = await sonucOf(side.api, company);
    assert.deepEqual([s.sonuc, s.goster], [null, false]);
    assert.equal(lastUndo(liveOf(side, company)), "");
  });

  it("iletiler: 'sonuc-okunamadi' dört alanlı; 'yeniden başlatma bekliyor'un ikinci adımı bekleyen işe göre", () => {
    const okunamadi = devirGeriAlIletisi("sonuc-okunamadi", { yil: "2026" });
    assert.deepEqual(iletiDenetimi(okunamadi), []);
    assert.equal(devirYenileIletisi("yeniden-baslatma-bekliyor", { sirket: "001 · A", bekleyen: "devri-geri-al" }).neYapmali[1], "Açılışta Yıl Sonu Devri'nde geri almanın sonucunu kontrol edin.");
    for (const bekleyen of ["devir", "devri-yenile", undefined]) assert.equal(devirYenileIletisi("yeniden-baslatma-bekliyor", { sirket: "001 · A", bekleyen }).neYapmali[1], "Açılışta Yıl Sonu Devri'nde sonucu ve Devir Raporu'nu kontrol edin.");
  });
});
