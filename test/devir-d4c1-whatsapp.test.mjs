// 2.5.2 D4c TUR 1 — WHATSAPP DEVİRDE KABUL TESTİ (D6 ayrı tur değil; kullanıcının ikinci seçeneği, 02.12.2026 — devir için YENİ KURAL YOK, bugünkü kurallar devirli dosyada AYNEN, Devri Geri Al
// bugünkü yedekten geri yükleme yolunu kullanır ve onun kuralıyla işler — ilke 5).
// BEKLENENLER (koddan ÖNCE, CLAUDE.md 'WHATSAPP SÜRENLER' GENEL İLKESİ'nden ve kullanıcı onaylı davranışlardan; yazıldığı yer docs/devir/2.5.2-DEVAM/d4c1-tasarim.md §9):
//   (a) devirden ÖNCE kabul edilmiş ekstre → devirden sonra yeni yılda aynı dönemde "Daha Önce Gönderildi" (ilke 3: ALDIYSA aynı dönemde elenir; DEVİRLİ = DEVİRSİZ).
//   (b) devirden SONRA kabul edilmiş ekstre → Geri Al'dan sonra aynı dönemde "Daha Önce Gönderildi" (ilke 3 + 5: makine defteri dokunulmaz); "Yine de Gönder" (sendAgain) ile gider (ilke 4).
//   (c1) devirden ÖNCE Sonucu Belirsiz kalan (iş dosyada) → devirli dosyada ve Geri Al'dan sonra "Sonucu Belirsiz" ile elenir; tek yol işteki onaylı Yine de Gönder (ilke 2, 4).
//   (c2) devirden SONRA Sonucu Belirsiz kalan (iş Geri Al'dan sonra dosyada YOK, yalnız defterde) → bugünkü geri yüklemedeki gibi yeni gönderimde ELENMEZ (kullanıcı kararı 31.10.2026
//        ek soru 1/4 "a"; ilke 5) — Geri Al = geri yükleme.
//   (iii) devirde açık kalan toplu iş devir uygulanınca durur ("Durduruldu (Devir)"; 2.5.4 devirwa, S-C5C-9 = A): kişiye ileti gitmez, ALMAMIŞ sayılır (ilke 1). Geri Al'dan sonraki adı
//        bugünkü geri yüklemenin adıdır ("Durduruldu (Geri Yükleme)"). Yedek alıp geri yüklemede ise yedek işi durdurmaz: iş arada biter, kişi 1 ileti alır → E'nin alanları ayrı beklenir.
//   (e) iki şirket: yalnız seçilen şirketin toplu işleri durdurulur; öbür şirketin defter kaydı ve verisi aynen.
// KÂHİN: aynı senaryo bugünkü "Yedekten Geri Yükle" yoluyla da koşulur (devir yerine rutin yedek, Geri Al yerine geri yükleme) — sonuçlar E'nin alanları dışında BİREBİR aynı olmalı (WhatsApp kâhininin iki okumalı
// bıraktığı yer bu okumayla tekleşir; yeni kâhin bakımı açılmaz). Düzenek: gerçek program + yerel sahte Graph (aynı el — kâhin DEĞİL, ders 5); sahte saat (ders 13).
import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import path from "node:path";
import { describe, it } from "node:test";
import { ADMIN_PASSWORD } from "./helpers.mjs";
import { PNID, TOKEN, URLS, WABA, startWa } from "./whatsapp-248-ortak.mjs";
import { NOW, basicScenario, dataDigest, devirYearsOf, readAll, takas } from "./fixtures/devir-d4b2-ortak.mjs";
import { geriAl } from "./fixtures/devir-d4c1-ortak.mjs";
import { apiOf } from "./banka-210-ortak.mjs";

const undoLib = await import("../server/lib/devir/undo.mjs").catch(() => null);
const PHONES = { A: "0532 111 22 31", B: "0532 111 22 32", C: "0532 111 22 33", D: "0532 111 22 34", E: "0532 111 22 35" };
const wire = phone => `+90${phone.replace(/\D/g, "").slice(1)}`;
const skipOf = data => (data?.people || []).map(person => person.skip || "gönderilecek");

/** mode: "geri-al" (devir → Geri Al) | "geri-yukle" (rutin yedek → Yedekten Geri Yükle — bugünkü yol). Dönüş: gözlemler. */
async function run(mode) {
  const ctx = await startWa({ now: NOW, maxCompanies: 2 });
  try {
    const api = ctx.api;
    const second = (await api.post("/api/companies", { name: "WhatsApp Devir", select: false })).data.data.company;
    const q = `hofCompany=${encodeURIComponent(second.id)}`;
    const u = url => `${url}${url.includes("?") ? "&" : "?"}${q}`;
    const devirApi = apiOf(api);
    const ok = async (label, pending) => {
      const res = await pending;
      assert.equal(res.status, 200, `${mode} ${label}: ${res.status} ${JSON.stringify(res.data).slice(0, 500)}`);
      return res.data.data;
    };
    await ok("bağlantı 002", api.put(u(URLS.conn), { phoneNumberId: PNID, wabaId: WABA, token: TOKEN }));
    await ok("onay 002", api.put(u(URLS.ack), { ack: true }));
    await ok("ofis 002", api.put(u("/api/admin/office"), { name: "WhatsApp Devir" }));
    await basicScenario(devirApi, second.id);
    const ids = {};
    for (const [key, phone] of Object.entries(PHONES)) {
      ids[key] = (await ok(`cari ${key}`, api.post(u("/api/workspace/accounts"), { name: `Kişi ${key}`, phone, type: "customer" }))).id;
      await ok(`borç ${key}`, api.post(u(`/api/workspace/accounts/${ids[key]}/entries`), { kind: "debt", amount: "100", date: "2027-01-02", note: "Ocak satışı" }));
    }
    // 001'de de (aynı WhatsApp hesabı) açık bir toplu iş: Geri Al / geri yükleme 002'de yapılır, 001'inki durdurulmamalı (e).
    const rootAcc = await ctx.account("Merkez Kişisi", "0532 111 22 39", 0);
    await ok("001 borç", api.post(`/api/workspace/accounts/${rootAcc.id}/entries`, { kind: "debt", amount: "10", date: "2027-01-02", note: "Ocak" }));
    const statement = list => ({ kind: "statement", ids: list.map(key => ids[key]), preset: "thisMonth" });
    const send = async (label, list, { drop = false, extra = {} } = {}) => {
      if (drop) ctx.fake.state.dropAfter = /\/messages$/;
      const opened = await ok(label, api.post(u(URLS.batches), { ...statement(list), ...extra }));
      await ctx.drain();
      ctx.fake.state.dropAfter = null;
      return (await ok(`${label} iş`, api.get(u(`${URLS.batches}/${opened.batch.id}`)))).jobs.map(job => job.state);
    };
    const preview = async label => skipOf(await ok(label, api.post(u(URLS.preview), statement(["A", "B", "C", "D"]))));
    const out = { mode };
    // Devirden / yedekten ÖNCE: A kabul (a), D belirsiz (c1).
    assert.deepEqual(await send("A önce", ["A"]), ["accepted"]);
    assert.deepEqual(await send("D önce (belirsiz)", ["D"], { drop: true }), ["uncertain"]);
    const live2 = ctx.server.app.companies.dirsOf(ctx.server.app.companies.get(second.id)).dataDir;
    // (iii) E'ye açılmış ama yürütülmemiş toplu iş (devir / yedek anında açık).
    const openE = await ok("E açık iş", api.post(u(URLS.batches), statement(["E"])));
    const rootBatch = await ok("001 açık iş", api.post(URLS.batches, { kind: "statement", ids: [rootAcc.id], preset: "thisMonth" }));
    const rootDigestBefore = dataDigest(ctx.server.app.config.dbPath);
    let backupName = "";
    if (mode === "geri-al") {
      const { job } = await takas(devirApi, { company: second.id });
      assert.equal(job.state, "done", `devir: ${JSON.stringify(job.nedenler || []).slice(0, 600)}`);
      assert.equal(devirYearsOf(`${live2}/destekofis.sqlite`).length, 1);
      // (a) + (c1) devirli dosyada (DEVİRLİ = DEVİRSİZ — aşağıda geri-yükle koşusunun aynı anındaki ön izlemesiyle karşılaştırılır).
      out.devirliOnIzleme = await preview("devirli ön izleme");
    } else {
      backupName = (await ok("rutin yedek", api.post("/api/admin/backups", { scope: "one", companyId: second.id }))).name;
      out.devirliOnIzleme = await preview("yedekten sonra ön izleme");
    }
    // Devirden / yedekten SONRA: B kabul (b), C belirsiz (c2); E'nin açık işi yedekten sonra bu sırada yürür, devirden sonra durmuştur.
    assert.deepEqual(await send("B sonra", ["B"]), ["accepted"]);
    assert.deepEqual(await send("C sonra (belirsiz)", ["C"], { drop: true }), ["uncertain"]);
    out.eOnce = (await ok("E iş (önce)", api.get(u(`${URLS.batches}/${openE.batch.id}`)))).jobs.map(job => job.state);
    // GERİ AL / GERİ YÜKLE.
    if (mode === "geri-al") {
      const { job } = await geriAl(devirApi, { company: second.id, code: second.code });
      assert.equal(job.state, "done", `geri al: ${JSON.stringify(job.nedenler || []).slice(0, 600)}`);
      assert.deepEqual(devirYearsOf(`${live2}/destekofis.sqlite`), []);
    } else {
      await ok("geri yükle", api.post("/api/admin/backups/restore", { name: backupName, company: second.id, confirm: second.code, password: ADMIN_PASSWORD }));
    }
    await ctx.drain();
    out.sonraOnIzleme = await preview("sonra ön izleme");
    const eBatch = await ok("E iş (sonra)", api.get(u(`${URLS.batches}/${openE.batch.id}`)));
    const liveFile = path.join(live2, "destekofis.sqlite");
    const eRow = readAll(liveFile, "SELECT state, pause_code AS kod, pause_reason AS metin FROM wa_batches WHERE id = ?", openE.batch.id)[0] || {};
    out.eSonra = { durum: eRow.state || "", kod: eRow.kod || "", metin: eRow.metin || "", isler: eBatch.jobs.map(job => job.state) };
    // (b) ilke 4: Yine de Gönder ile B'ye gider.
    out.bYineDe = await send("B Yine de Gönder", ["B"], { extra: { sendAgain: true } });
    // (c1) tek yol işteki onaylı Yine de Gönder: D'nin belirsiz işi dönen dosyada → onaylı yolla gider.
    const dJob = readAll(liveFile, "SELECT id FROM wa_jobs WHERE account_id = ? AND state = 'uncertain'", ids.D)[0];
    out.dIsDosyada = Boolean(dJob);
    if (dJob) {
      const anyway = await api.post(u(`/api/workspace/whatsapp/jobs/${dJob.id}/send-anyway`), { confirm: true });
      out.dYineDe = anyway.status;
      await ctx.drain();
    }
    // İleti sayıları (kişi başına) — çift ileti yok.
    out.ileti = Object.fromEntries(Object.entries(PHONES).map(([key, phone]) => [key, ctx.messageRequests().filter(item => JSON.stringify(item.body || item).includes(wire(phone))).length]));
    // (e) 001: verisi aynen, açık toplu işi defterde durdurulmadı.
    out.rootDigestAyni = dataDigest(ctx.server.app.config.dbPath) === rootDigestBefore;
    // Makine defteri (şirket dosyalarının DIŞINDA): 001'in toplu işinin durma nedenleri — "restored" olmamalı (iş bitince "stop" yazılabilir; neden okunur).
    const ledgerFile = path.join(ctx.server.dataDir, "whatsapp-gonderim.sqlite");
    out.rootDurmaNedenleri = existsSync(ledgerFile) ? readAll(ledgerFile, "SELECT reason FROM batch_events WHERE batch_id = ? AND event = 'stop' ORDER BY rowid", rootBatch.batch.id).map(row => row.reason) : "okunamadı";
    return out;
  } finally {
    await ctx.close();
  }
}

describe("D4c tur 1 — WhatsApp devirde: bugünkü kurallar AYNEN; Devri Geri Al = bugünkü Yedekten Geri Yükle (ilke 1–5)", () => {
  it("(a) (b) (c1) (c2) (iii) (e): Geri Al ile bugünkü geri yüklemenin sonuçları BİREBİR aynı; beklenenler ilkeden", async () => {
    assert.ok(undoLib && typeof undoLib.undoTargetOf === "function", "Devri Geri Al yok (eski kod)");
    const today = await run("geri-yukle");
    const undo = await run("geri-al");
    // Kanıt için iki koşunun gözlemleri (ham çıktıya).
    console.log(`GÖZLEM geri-yukle ${JSON.stringify(today)}`);
    console.log(`GÖZLEM geri-al ${JSON.stringify(undo)}`);
    // Beklenenler (ilkeden; koddan ÖNCE yazıldı — dosya başı).
    assert.deepEqual(undo.devirliOnIzleme, ["Daha Önce Gönderildi", "gönderilecek", "gönderilecek", "Sonucu Belirsiz"], "(a) + (c1) devirli dosyada");
    assert.deepEqual(undo.sonraOnIzleme, ["Daha Önce Gönderildi", "Daha Önce Gönderildi", "gönderilecek", "Sonucu Belirsiz"], "(a) (b) (c2) (c1) Geri Al'dan sonra");
    assert.deepEqual(undo.bYineDe, ["accepted"], "(b) Yine de Gönder ile gider (ilke 4)");
    assert.deepEqual([undo.eOnce, undo.ileti.E], [["stopped"], 0], "(iii) devir E'nin açık işini durdurur: ileti yok, kişi almamış sayılır");
    assert.deepEqual([today.eOnce, today.ileti.E], [["accepted"], 1], "(iii) devirsiz geri yüklemede E'nin işi arada yürür (tek ileti)");
    assert.deepEqual([undo.eSonra.durum, undo.eSonra.kod], ["stopped", "restored"], "(iii) dönen dosyadaki açık iş bugünkü geri yüklemenin adıyla durdu");
    assert.match(undo.eSonra.metin, /^Durduruldu \(Geri Yükleme\): yedekten geri yükleme/);
    assert.match(today.eSonra.metin, /^Durduruldu \(Geri Yükleme\): bu toplu gönderim bu bilgisayarda zaten bitmişti/);
    assert.equal(undo.dIsDosyada, true, "(c1) D'nin belirsiz işi dönen dosyada");
    assert.equal(undo.dYineDe, 200, "(c1) işteki onaylı Yine de Gönder çalışır");
    assert.deepEqual(undo.ileti, { A: 1, B: 2, C: 1, D: 2, E: 0 }, "kişi başına ileti: B ve D yalnız Yine de Gönder ile ikinci kez");
    assert.equal(undo.rootDigestAyni, true, "(e) 001'in verisi aynen");
    assert.ok(Array.isArray(undo.rootDurmaNedenleri) && !undo.rootDurmaNedenleri.includes("restored"), `(e) 001'in toplu işi geri yüklemeyle durdurulmadı: ${JSON.stringify(undo.rootDurmaNedenleri)}`);
    // Geri Al = bugünkü geri yükleme (ilke 5); E'nin üç alanı yukarıda ayrı beklendi.
    const ortak = ({ mode: _mode, eOnce: _eOnce, ileti: { E: _E, ...ileti }, eSonra: { metin: _metin, ...eSonra }, ...rest }) => ({ ...rest, ileti, eSonra });
    assert.deepEqual(ortak(undo), ortak(today), "Devri Geri Al'ın WhatsApp sonuçları bugünkü geri yüklemeyle aynı");
  });

  it("(iii') devir / yedek anında açık ve Geri Al'a kadar HİÇ yürümemiş toplu iş: makine defterinde devir nedeniyle durur (ilk neden kalır), Geri Al'dan sonra kişiye ileti GİTMEZ (eski iş dirilmez)", async () => {
    assert.ok(undoLib && typeof undoLib.undoTargetOf === "function", "Devri Geri Al yok (eski kod)");
    const runOpen = async mode => {
      const ctx = await startWa({ now: NOW, maxCompanies: 2 });
      try {
        const api = ctx.api;
        const devirApi = apiOf(api);
        const second = (await api.post("/api/companies", { name: "WhatsApp Açık İş", select: false })).data.data.company;
        const u = url => `${url}${url.includes("?") ? "&" : "?"}hofCompany=${encodeURIComponent(second.id)}`;
        for (const [url, body] of [[URLS.conn, { phoneNumberId: PNID, wabaId: WABA, token: TOKEN }], [URLS.ack, { ack: true }], ["/api/admin/office", { name: "WhatsApp Açık İş" }]]) assert.equal((await api.put(u(url), body)).status, 200, url);
        await basicScenario(devirApi, second.id);
        const acc = (await api.post(u("/api/workspace/accounts"), { name: "Kişi F", phone: "0532 111 22 36", type: "customer" })).data.data;
        assert.equal((await api.post(u(`/api/workspace/accounts/${acc.id}/entries`), { kind: "debt", amount: "100", date: "2027-01-02", note: "Ocak" })).status, 200);
        const opened = (await api.post(u(URLS.batches), { kind: "statement", ids: [acc.id], preset: "thisMonth" })).data.data;
        assert.ok(opened?.batch?.id, "açık toplu iş");
        let runId = "";
        if (mode === "geri-al") {
          const { job } = await takas(devirApi, { company: second.id });
          assert.equal(job.state, "done");
          runId = job.runId;
          assert.equal((await geriAl(devirApi, { company: second.id, code: second.code })).job.state, "done");
        } else {
          const name = (await api.post("/api/admin/backups", { scope: "one", companyId: second.id })).data.data.name;
          assert.equal((await api.post("/api/admin/backups/restore", { name, company: second.id, confirm: second.code, password: ADMIN_PASSWORD })).status, 200);
        }
        await ctx.drain();
        const live = path.join(ctx.server.app.companies.dirsOf(ctx.server.app.companies.get(second.id)).dataDir, "destekofis.sqlite");
        const row = readAll(live, "SELECT state, pause_code AS kod, pause_reason AS metin FROM wa_batches WHERE id = ?", opened.batch.id)[0] || {};
        const sent = ctx.messageRequests().filter(item => JSON.stringify(item.body || item).includes("+905321112236")).length;
        // Makine defteri (şirket dosyasının DIŞINDA): geri yükleme açık işi "restored", devir "devir:<runId>" ile durdurur (lib/whatsapp/defter.mjs stopCompany).
        const ledgerFile = path.join(ctx.server.dataDir, "whatsapp-gonderim.sqlite");
        const defter = existsSync(ledgerFile) ? readAll(ledgerFile, "SELECT event || ':' || reason AS e FROM batch_events WHERE batch_id = ? ORDER BY rowid", opened.batch.id).map(item => item.e) : "okunamadı";
        return { durum: row.state || "", kod: row.kod || "", metin: row.metin || "", ileti: sent, defter, runId };
      } finally {
        await ctx.close();
      }
    };
    const today = await runOpen("geri-yukle");
    const undo = await runOpen("geri-al");
    console.log(`GÖZLEM açık iş geri-yukle ${JSON.stringify(today)} · geri-al ${JSON.stringify(undo)}`);
    // Eski iş dirilmez: makine defterinde iş devirle durdu, Geri Al ilk nedeni değiştirmez → işçi göndermez. Dosyadaki satırın durumu bugünkü geri yüklemedekiyle aynı (ikisinde de "running" — işçi
    // defterde kapalı işi dosyada güncellemiyor; bugünkü davranış, Geri Al'a özgü değil — rapor DOĞRULANMADI'da).
    assert.equal(undo.ileti, 0, "Geri Al'dan sonra eski iş dirilmez (ileti yok)");
    assert.match(undo.runId, /\S/);
    assert.deepEqual(undo.defter, ["open:", `stop:devir:${undo.runId}`], "makine defterinde iş devrin çalışma kimliğiyle durdu (ilk neden kalır)");
    assert.deepEqual(today.defter, ["open:", "stop:restored"], "bugünkü geri yükleme yolu");
    const { defter: _d1, runId: _r1, ...left } = undo;
    const { defter: _d2, runId: _r2, ...right } = today;
    assert.deepEqual(left, right, "defter nedeni dışında bugünkü geri yüklemeyle aynı");
  });
});
