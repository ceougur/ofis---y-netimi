// 2.5.2 D4c TUR 2 — DEVRİ YENİLE kabul testi (d4c2-istem: "Aralık'ta düzeltilmiş fatura / tahsilat / stok / KDV → Yenile → açılışlar = devirsiz"; S-YEN-1 durdurur, hiçbir sayı değişmez;
// Vazgeç / süre aşımı bayt bayt; Yenile → Geri Al ilk devrin öncesine; kesme noktaları YA önceki çift YA yenilenmiş çift).
// KÂHİN (ders 5, 59): aynı düzeltmeler devirden ÖNCE girilmiş ikinci kurulumun programın KENDİ devriyle ürettiği açılışlar. Yenilemeden önceki açılışlar kâhinden FARKLI (cari 700 ≠ 900,
// fatura kalemi 1.200 ≠ 1.200 + 600 ayrı kalem, stok 7 ≠ 6, KDV 200 ≠ 300) — hiçbir şey yapmayan, yalnız arşivi yenileyen ya da açılışları ikiler yazan kod kırmızı.
import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import path from "node:path";
import { after, before, describe, it } from "node:test";
import { removeTestDir } from "./helpers.mjs";
import { K, NOW, boot, dataDigest, devirYearsOf, restart, takas } from "./fixtures/devir-d4b2-ortak.mjs";
import { dataDirOf, geriAl, liveOf, must } from "./fixtures/devir-d4c1-ortak.mjs";
import { YIL, acilislar, bag, bitir, duzeltmeler, oturum, read, yenileBaslat, yenileBekle, yenileVerisi } from "./fixtures/d4c2-yenile-ortak.mjs";
import { archiveFileOf } from "../server/lib/devir/archives.mjs";
import { fileSha } from "./fixtures/devir-d4b2-ortak.mjs";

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
const ikinci = async (side, name) => (await must("002", side.api.post("/api/companies", { name }))).company;
const archiveSha = (side, company) => fileSha(archiveFileOf(dataDirOf(side, company), YIL));

describe("D4c TUR 2 — Devri Yenile: açılışlar devirsiz devirle aynı (kâhin)", () => {
  let side;
  let company;
  let ids;
  let kahin;
  let job;
  let onceki;
  before(async () => {
    // Kâhin: düzeltmeler devirden önce, programın kendi devri.
    const ref = track(await boot({ now: NOW }));
    const refCo = await ikinci(ref, "Yenile Şirketi");
    const refIds = await yenileVerisi(ref.api, refCo.id, { corrected: true });
    const refDone = await takas(ref.api, { company: refCo.id });
    assert.equal(refDone.job.state, "done", JSON.stringify(refDone.job.nedenler || []).slice(0, 600));
    kahin = { ...acilislar(liveOf(ref, refCo.id)), bag: bag(liveOf(ref, refCo.id), refIds.pay) };
    // Yenilenecek şirket: düzeltmesiz devir.
    side = track(await boot({ now: NOW }));
    company = (await ikinci(side, "Yenile Şirketi")).id;
    ids = await yenileVerisi(side.api, company);
    const done = await takas(side.api, { company });
    assert.equal(done.job.state, "done", JSON.stringify(done.job.nedenler || []).slice(0, 600));
    onceki = { ...acilislar(liveOf(side, company)), bag: bag(liveOf(side, company), ids.pay), runId: devirYearsOf(liveOf(side, company))[0]?.runId };
  });

  it("ön koşul (ders 59): yenilemeden önceki açılışlar kâhinden FARKLI (cari, stok, KDV)", () => {
    assert.notDeepEqual(onceki.cari, kahin.cari);
    assert.notDeepEqual(onceki.stok, kahin.stok);
    assert.notDeepEqual(onceki.kdv, kahin.kdv);
    assert.equal(onceki.bag.bagli, true, "Ocak tahsilatı devir kalemine bağlı");
  });

  it("oturum: düzeltme ekranları oturum kopyasına yazar; canlı ve arşiv oturum boyunca DEĞİŞMEZ; izinsiz uç 403", async () => {
    const live = liveOf(side, company);
    const liveBefore = dataDigest(live);
    const archiveBefore = archiveSha(side, company);
    job = await yenileBaslat(side.api, company);
    assert.match(job.uyari, /^Bu yılın beyannamesi verildiyse ya da e-Defter beratı yüklendiyse/);
    assert.ok(job.oturum?.adres.includes(`yenile=${job.id}`));
    await duzeltmeler(side.api, company, ids, job);
    const refused = await side.api.post(oturum("/api/workspace/notes", company, job), { text: "x" });
    assert.equal(refused.status, 403, `${refused.status} ${JSON.stringify(refused.data).slice(0, 200)}`);
    assert.equal(dataDigest(live), liveBefore, "canlı oturumda değişmedi");
    assert.equal(archiveSha(side, company), archiveBefore, "arşiv oturumda değişmedi");
  });

  it("Bitir: yeni yılın açılışları kâhinle AYNI; Ocak tahsilatının bağı korunur; yeni çalışma; önceki rapor saklı", async () => {
    const result = await bitir(side.api, job);
    assert.equal(result.state, "done", JSON.stringify(result.nedenler || result).slice(0, 1200));
    const live = liveOf(side, company);
    const now = { ...acilislar(live), bag: bag(live, ids.pay) };
    assert.deepEqual(now.cari, kahin.cari, "cari açılışları");
    assert.deepEqual(now.kasa, kahin.kasa, "kasa açılışı");
    assert.deepEqual(now.stok, kahin.stok, "stok açılışı");
    assert.deepEqual(now.kdv, kahin.kdv, "KDV açılışı");
    assert.deepEqual(now.fis, kahin.fis, "açılış fişi");
    assert.deepEqual(now.bag, kahin.bag, "Ocak tahsilatının bağı ve kalem tutarı");
    const years = devirYearsOf(live);
    assert.equal(years.length, 1);
    assert.notEqual(years[0].runId, onceki.runId, "yeni çalışma kimliği");
    const entry = side.server.app.companies.archiveOf(company, YIL);
    assert.equal(entry.runId, years[0].runId);
    assert.deepEqual(entry.renewedFrom, [onceki.runId]);
    assert.ok(existsSync(path.join(dataDirOf(side, company), "arsiv", YIL, `devir-raporu-${onceki.runId}.json`)), "önceki Devir Raporu saklı");
    assert.equal(result.rapor.onceki, `devir-raporu-${onceki.runId}.json`);
    // Önceki devrin satırı kalmadı (N-14).
    assert.equal(read(live, "SELECT COUNT(*) AS n FROM account_entries WHERE devir_run = ?", onceki.runId)[0].n, 0);
    assert.equal(read(live, "SELECT COUNT(*) AS n FROM ledger_vouchers WHERE source = ?", `devir:${onceki.runId}`)[0].n, 0);
  });

  it("arşiv: düzeltilmiş Aralık arşivde (yeni fatura ve 900,00 borç), Ocak kaydı arşivde yok", () => {
    const file = archiveFileOf(dataDirOf(side, company), YIL);
    assert.equal(read(file, "SELECT COUNT(*) AS n FROM invoices WHERE issue_date = '2026-12-20'")[0].n, 1);
    assert.equal(read(file, "SELECT ROUND(amount, 2) AS a FROM account_entries WHERE id = ?", ids.debt)[0].a, 900);
    assert.equal(read(file, "SELECT COUNT(*) AS n FROM account_entries WHERE date > ?", K)[0].n, 0);
  });

  it("Yenile → Geri Al: İLK devrin öncesine döner (düzeltmeler gider, devir yok)", async () => {
    const { info, job: job2 } = await geriAl(side.api, { company, code: "002" });
    assert.match(info.yedek.ad, /-devir-oncesi-2026$/, "ilk devrin öncesi yedeği (Yenile öncesi yedeği değil)");
    assert.equal(job2.state, "done", JSON.stringify(job2.nedenler || job2).slice(0, 800));
    const live = liveOf(side, company);
    assert.deepEqual(devirYearsOf(live), []);
    assert.equal(read(live, "SELECT ROUND(amount, 2) AS a FROM account_entries WHERE id = ?", ids.debt)[0].a, 700, "ilk devrin öncesindeki tutar");
    assert.equal(read(live, "SELECT COUNT(*) AS n FROM invoices WHERE issue_date = '2026-12-20'")[0].n, 0);
  });
});

describe("D4c TUR 2 — Devri Yenile iletileri (DEVİR NEDEN DURDU: dört alan, Türkçe, iç kod / ISO tarih / dosya adı yok)", () => {
  it("her neden ayrıntılı ve ayrıntısız üretilir, iletiDenetimi temiz; tablo adı ve İngilizce yok", async () => {
    const iletiler = await import("../server/lib/devir/iletiler.mjs");
    const ayrinti = { sirket: "002 · Örnek", yil: "2026", kesim: "2026-12-31", adet: 2, tablolar: [{ tablo: "cash_entries", adet: 1 }], kirmizi: ["kasa"], kalemler: [{ tur: "evrak", yeni: 1, simdiki: 2 }], kayitlar: [{ tablo: "accounts", satir: "a", neden: "iki-yerde-degisti" }], cakisma: [{ satirlar: [{ tablo: "account_entries", tarih: "2027-01-10", tur: "in", minor: 80000 }], bagliMinor: 80000, yeniMinor: 60000, eskiMinor: 100000, kalem: "devir-2026-kalem-inv:x", neden: "tutar-dustu" }], faturalar: [{ no: "FIS1", tarih: "2026-12-01", cari: "Örnek", neden: "miktar", iadeler: [{ no: "IAD1", tarih: "2027-01-08", ad: "Hizmet", miktar: 3, birim: "Adet" }], asan: { ad: "Hizmet", birim: "Adet", faturada: 10, once: 8, sonra: 3 } }] };
    assert.ok(iletiler.DEVIR_YENILE_KODLARI.length >= 20);
    for (const kod of iletiler.DEVIR_YENILE_KODLARI) {
      for (const extra of [{}, ayrinti]) {
        const ileti = iletiler.devirYenileIletisi(kod, extra);
        assert.deepEqual(iletiler.iletiDenetimi(ileti), [], `${kod}: ${ileti.metin}`);
        assert.doesNotMatch(ileti.metin, /cash_entries|account_entries|accounts|devir-2026-kalem|undefined|NaN|\d{4}-\d{2}-\d{2}/, `${kod}: ${ileti.metin}`);
        assert.ok(ileti.nereye?.ekran && ileti.neYapmali.length >= 1 && ileti.guvence, kod);
      }
    }
    const cakisma = iletiler.devirYenileIletisi("cakisma", ayrinti);
    assert.match(cakisma.metin, /10\.01\.2027 tarihli tahsilat 800,00 TL, düzeltilen kalem 600,00 TL \(önceki 1\.000,00 TL\)/);
    assert.match(iletiler.devirYenileIletisi("k-sonrasi", ayrinti).metin, /31\.12\.2026 tarihinden sonra tarihli 1 kayıt/);
  });
});

describe("D4c TUR 2 — Devri Yenile: durdurma ve vazgeçme (hiçbir sayı değişmez)", () => {
  let side;
  let company;
  let ids;
  before(async () => {
    side = track(await boot({ now: NOW }));
    company = (await ikinci(side, "Durdurma Şirketi")).id;
    ids = await yenileVerisi(side.api, company);
    const done = await takas(side.api, { company });
    assert.equal(done.job.state, "done");
  });

  it("S-YEN-1: kalem bağlı tutarın altına inerse DURUR, liste cümleyle; canlı ve arşiv bayt bayt aynı", async () => {
    const live = liveOf(side, company);
    // Devirden SONRA yeni yılda Ocak tahsilatı 1.000,00'e düzeltilir (bağ devir kalemi 1.200,00'de kalır — B1).
    const kalem = `devir-${YIL}-kalem-inv:${ids.inv}`;
    await must("Ocak tahsilatı 1.000,00", side.api.put(`${`/api/workspace/accounts/${ids.c3}/entries/${ids.pay}`}?hofCompany=${company}`, { kind: "in", amount: "1000", date: "2027-01-03", note: "Ocak tahsilatı", method: "cash", invoiceId: kalem, cashForce: true }));
    assert.deepEqual(bag(live, ids.pay), { bagli: true, tutar: 1000, kalem: 120000 });
    const liveBefore = dataDigest(live);
    const archiveBefore = archiveSha(side, company);
    const job = await yenileBaslat(side.api, company);
    // Oturumda unutulan Aralık tahsilatı 600,00 girilir → faturanın K'deki kalanı (yeni kalem) 600,00 < bağlı 1.000,00.
    await must("Aralık tahsilatı (oturumda)", side.api.post(oturum(`/api/workspace/accounts/${ids.c3}/entries`, company, job), { kind: "in", amount: "600", date: "2026-12-20", note: "Unutulan Aralık tahsilatı", method: "cash", cashForce: true, invoiceId: ids.inv }));
    // son-mm1 (S-MS-1 = A): takas başlamadan duran Bitir oturumu AÇIK bırakır (düzeltmeler durur); sonraki sınama tek kilidi beklediği için oturum Vazgeç ile kapatılır.
    const result = await bitir(side.api, job);
    assert.equal(result.state, "oturum");
    assert.equal(result.nedenler[0].kod, "yenile:cakisma", JSON.stringify(result.nedenler).slice(0, 600));
    assert.match(result.nedenler[0].metin, /03\.01\.2027 tarihli tahsilat 1\.000,00 TL, düzeltilen kalem 600,00 TL \(önceki 1\.200,00 TL\)/);
    assert.equal(result.cakisma.length, 1);
    assert.equal(result.cakisma[0].bagliMinor, 100000);
    assert.equal(dataDigest(live), liveBefore, "canlı aynı");
    assert.equal(archiveSha(side, company), archiveBefore, "arşiv aynı");
    assert.equal(result.canli.ayni, true);
    assert.equal((await side.api.post(`/api/admin/devir/yenile/${job.id}/vazgec`, {})).status, 200, "oturum Vazgeç ile kapanır");
  });

  it("K sonrası değişiklik oturumda DURDURUR (yeni yılın kaydı oturumda düzeltilmez)", async () => {
    const live = liveOf(side, company);
    const liveBefore = dataDigest(live);
    const job = await yenileBaslat(side.api, company);
    await must("Ocak gideri oturumda", side.api.post(oturum("/api/workspace/cash", company, job), { kind: "out", amount: "10", date: "2027-01-04", description: "oturumda Ocak" }));
    // son-mm1 (S-MS-1 = A): takas başlamadan duran Bitir oturumu AÇIK bırakır (düzeltmeler durur); sonraki sınama tek kilidi beklediği için oturum Vazgeç ile kapatılır.
    const result = await bitir(side.api, job);
    assert.equal(result.state, "oturum");
    assert.equal(result.nedenler[0].kod, "yenile:k-sonrasi", JSON.stringify(result.nedenler).slice(0, 600));
    assert.equal(dataDigest(live), liveBefore);
    assert.equal((await side.api.post(`/api/admin/devir/yenile/${job.id}/vazgec`, {})).status, 200, "oturum Vazgeç ile kapanır");
  });

  it("Vazgeç: oturum kapanır, canlı ve arşiv bayt bayt aynı, bakım kipi kalkar; ikinci Vazgeç reddedilir", async () => {
    const live = liveOf(side, company);
    const liveBefore = dataDigest(live);
    const archiveBefore = archiveSha(side, company);
    const job = await yenileBaslat(side.api, company);
    await duzeltmeler(side.api, company, ids, job);
    const cancel = await side.api.post(`/api/admin/devir/yenile/${job.id}/vazgec`, {});
    assert.equal(cancel.status, 200);
    assert.equal(cancel.data.state, "stopped");
    assert.equal(cancel.data.nedenler[0].kod, "yenile:vazgecildi");
    assert.equal(dataDigest(live), liveBefore);
    assert.equal(archiveSha(side, company), archiveBefore);
    const again = await side.api.post(`/api/admin/devir/yenile/${job.id}/vazgec`, {});
    assert.equal(again.status, 409);
    const gone = await side.api.get(oturum("/api/workspace/accounts", company, job));
    assert.equal(gone.status, 404, "kapanan oturum açılmaz");
    const maintenance = await must("bakım", side.api.get("/api/admin/maintenance"));
    assert.equal(maintenance.active.length, 0);
  });

  it("süre aşımı: oturum kendiliğinden kapanır (Vazgeç gibi)", async () => {
    const live = liveOf(side, company);
    const liveBefore = dataDigest(live);
    routes.__devirUygulamaTest.yenileSure = 300;
    let job;
    try {
      job = await yenileBaslat(side.api, company);
    } finally {
      routes.__devirUygulamaTest.yenileSure = 0;
    }
    // Kapanırken iş kısa süre "running" görünür (oturum örneği kapanır, kopya silinir) — bitmiş durumu beklenir (İstanbul koşusunda yarış görüldü).
    const closed = await yenileBekle(side.api, job.id, item => item.state !== "oturum" && item.state !== "running", { limitMs: 30_000 });
    assert.equal(closed.state, "stopped");
    assert.equal(closed.nedenler[0].kod, "yenile:sure-doldu");
    assert.equal(dataDigest(live), liveBefore);
  });

  it("başlatma redleri: 001, gerekçe, uyarı; tek kilit (oturum açıkken devir / Geri Al / ikinci Yenile 409)", async () => {
    const root = await side.api.post("/api/admin/devir/yenile", { company: "sirket-001", gerekce: "Aralık düzeltmesi", uyari: true });
    // 2.5.2 D4c TUR 3: 001 artık yenilenir (yeniden başlatmalı — test/devir-d4c3-001-yenile.test.mjs); bu şirket kümesinde 001'in devri yok → arşiv yok reddi (genel 001 reddi kalktı).
    assert.equal(root.status, 409);
    assert.equal(root.data.code, "yenile:arsiv-yok");
    const noReason = await side.api.post("/api/admin/devir/yenile", { company, gerekce: "a", uyari: true });
    assert.equal(noReason.data.code, "yenile:gerekce-eksik");
    const noWarn = await side.api.post("/api/admin/devir/yenile", { company, gerekce: "Aralık düzeltmesi" });
    assert.equal(noWarn.data.code, "yenile:uyari-onayi");
    // Kural farkı (Y-7): ilk devir arşivin donduğu defter kuralını kayıt defterine yazar; kural programınkinden farklıysa Yenile durur, hiçbir dosya değişmez.
    const registry = side.server.app.companies;
    const rule = registry.archiveOf(company, YIL).ledgerRule;
    assert.ok(rule, "ilk devir defter kuralını yazar");
    const liveBefore = dataDigest(liveOf(side, company));
    const archiveBefore = archiveSha(side, company);
    registry.updateArchive(company, YIL, { ledgerRule: "eski-kural" });
    try {
      const ruleRefused = await side.api.post("/api/admin/devir/yenile", { company, gerekce: "Aralık düzeltmesi", uyari: true });
      assert.equal(ruleRefused.status, 409);
      assert.equal(ruleRefused.data.code, "yenile:kural-farki");
      assert.match(ruleRefused.data.error, /2026 arşivi programın şimdiki defter kuralından farklı/);
    } finally {
      registry.updateArchive(company, YIL, { ledgerRule: rule });
    }
    assert.equal(dataDigest(liveOf(side, company)), liveBefore);
    assert.equal(archiveSha(side, company), archiveBefore);
    const job = await yenileBaslat(side.api, company);
    try {
      const second = await side.api.post("/api/admin/devir/yenile", { company, gerekce: "Aralık düzeltmesi", uyari: true });
      // Oturum bakım kipinde sürer: ikinci başlatma bakım kapısında durur (Türkçe, dört alan; "devir yenileniyor").
      assert.equal(second.status, 503);
      assert.equal(second.data.code, "maintenance");
      assert.match(second.data.error, /devir yenileniyor/);
      const takasAgain = await side.api.post("/api/admin/devir/uygula", { company, cutoff: K, option: "borc-alacak" });
      assert.equal(takasAgain.status, 503, "oturum açıkken devir başlatılamaz");
      const undo = await side.api.get(`/api/admin/devir/geri-al/on-bilgi?company=${company}`);
      assert.ok((undo.data.nedenler || []).length > 0, "Geri Al ön bilgisi süren işi görür");
    } finally {
      await side.api.post(`/api/admin/devir/yenile/${job.id}/vazgec`, {});
    }
  });

  // Y-5 TEK devir işlemi kilidi ŞİRKETLER ARASI: bakım kapısı bir şirket bakımdayken bütün devir uçlarını tutar; kilit, kapının KURULMADIĞI aralıkta da (Yenile işi kilidi aldı,
  // bakım kipi henüz açılmadı — güncelleme yöneticisi tutması beklenirken) başka şirketin devrini / Geri Al'ını durdurur. Aralık testte bakım kipinin açılışı bekletilerek kurulur
  // (ders 20: ön koşul zorla). Kilidi Yenile işine yazmayan kod burada 409 'devir sürüyor' yerine önizleme / geri alma reddine düşer.
  it("tek kilit şirketler arası: Yenile işi bakım kipini açmayı beklerken 001'in devri ve Geri Al'ı 409 (devir sürüyor)", async () => {
    const registry = side.server.app.maintenance;
    const realEnter = registry.enter;
    let reached;
    const waiting = new Promise(resolve => { reached = resolve; });
    let release;
    const gate = new Promise(resolve => { release = resolve; });
    registry.enter = async (id, options) => {
      if (options?.reason === "devri-yenile") {
        reached();
        await gate;
      }
      return realEnter(id, options);
    };
    let started;
    try {
      started = side.api.post("/api/admin/devir/yenile", { company, gerekce: "Aralık düzeltmesi", uyari: true });
      await waiting;
      assert.deepEqual(registry.list(), [], "ön koşul: bakım kipi henüz açılmadı (kapı tutmuyor)");
      const otherTakas = await side.api.post("/api/admin/devir/uygula", { company: "sirket-001", cutoff: K, option: "borc-alacak" });
      assert.equal(otherTakas.status, 409, JSON.stringify(otherTakas.data).slice(0, 300));
      assert.equal(otherTakas.data.code, "devir-suruyor");
      assert.match(otherTakas.data.error, /002/, "ileti süren işin şirketini adlandırır");
      const otherInfo = await side.api.get("/api/admin/devir/geri-al/on-bilgi?company=sirket-001");
      assert.equal(otherInfo.status, 200, JSON.stringify(otherInfo.data).slice(0, 300));
      const nedenler = otherInfo.data.data?.nedenler || otherInfo.data.nedenler || [];
      assert.ok(nedenler.some(item => item.kod === "geri-al:geri-al-suruyor"), JSON.stringify(nedenler).slice(0, 400));
      const otherUndo = await side.api.post("/api/admin/devir/geri-al", { company: "sirket-001" });
      assert.equal(otherUndo.status, 409, JSON.stringify(otherUndo.data).slice(0, 300));
      assert.equal(otherUndo.data.code, "geri-al:geri-al-suruyor");
    } finally {
      release();
      registry.enter = realEnter;
    }
    const res = await started;
    assert.equal(res.status, 200, JSON.stringify(res.data).slice(0, 400));
    const job = res.data.state === "oturum" ? res.data : await yenileBekle(side.api, res.data.id, item => item.state !== "running");
    assert.equal(job.state, "oturum");
    const closed = await side.api.post(`/api/admin/devir/yenile/${job.id}/vazgec`, {});
    assert.equal(closed.status, 200, JSON.stringify(closed.data).slice(0, 300));
    await yenileBekle(side.api, job.id, item => item.state !== "oturum" && item.state !== "running");
  });

  // Y-6 ikinci onay: yılın beyan dönemi (izleyen yılın 30 Nisan'ı) geçtiyse Yenile ikinci onaysız başlamaz. Sınır günü 30.04 onaysız başlar, 01.05 başlamaz
  // (sınırı bir gün kaydıran ya da denetimi atlayan kod kırmızı). Bu bölümün SON testi: sunucu yeni saatle yeniden açılır.
  it("ikinci onay: 30.04.2027'de onaysız başlar; 01.05.2027'de ikinci onaysız durur, onayla başlar", async () => {
    side = track(await restart(side, { now: { time: "2027-04-30T23:30:00+03:00", fixed: true } }));
    const border = await yenileBaslat(side.api, company);
    await must("vazgeç", side.api.post(`/api/admin/devir/yenile/${border.id}/vazgec`, {}));
    side = track(await restart(side, { now: { time: "2027-05-01T09:00:00+03:00", fixed: true } }));
    const live = liveOf(side, company);
    const liveBefore = dataDigest(live);
    const archiveBefore = archiveSha(side, company);
    const refused = await side.api.post("/api/admin/devir/yenile", { company, gerekce: "Aralık düzeltmesi", uyari: true });
    assert.equal(refused.status, 409);
    assert.equal(refused.data.code, "yenile:ikinci-onay");
    assert.match(refused.data.error, /2026 yılının yıllık beyan dönemi geçti \(30\.04\.2027 sonrası\)/);
    assert.equal(dataDigest(live), liveBefore);
    assert.equal(archiveSha(side, company), archiveBefore);
    const job = await yenileBaslat(side.api, company, { ikinciOnay: true });
    await must("vazgeç", side.api.post(`/api/admin/devir/yenile/${job.id}/vazgec`, {}));
    assert.equal(dataDigest(live), liveBefore);
  });
});
