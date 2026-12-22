// 2.5.3 P3b — Dönem Kilidi iletileri (B 219 / B 230 — MM-2 / UX-9, B 186 (b), B 208; ÖNERİ uygulandı — iletiler; KURAL DEĞİŞMEZ).
// Beklenen (kodu görmeden yazılmış girdi metninden — 2.5.2 iş listesi B 219: "her iki iletide önce Devri Yenile (geç belge), sonra Devri Geri Al (yapısal hata). Yeni yıldaki
// kilit reddi de dört alanlı"; B 186 (b): "fişin düzelttiği gün 31.12.2025 iken 'Kilitli Dönem: 31.01.2026 ve Öncesi' yazıyor; fark sayısı DEĞİŞMEZ"; B 208: stok izi
// 'devir açılış satırıdır' değil, bekleyen POS izi) + eski kod: her red yolunda yanıt kodu ve red kararı ESKİ kodla AYNI (409, aynı code, veri tabanında değişiklik yok).
// RED YOLLARI AYRI AYRI (ders 59 — yalnız birini düzeltip öbürünü eski bırakan kod geçmez):
//   Y1 devredilmiş güne kayıt (409 devir-closed)       — Devri Yenile, SONRA Devri Geri Al (eski: yalnız Yenile → kırmızı)
//   Y2 kilidi kaldırma (409 devir-base-lock)            — Devri Yenile, SONRA Devri Geri Al (eski: yalnız Geri Al → kırmızı)
//   Y3 kilidi tabanın altına alma (409 devir-base-lock) — Y2 ile aynı kurucu, ayrı istek
//   Y4 devir gününden ileri alınan kilit → yeni yılda kayıt (409 period-locked) — dört alan (eski: kısa tek cümle, ileti yok → kırmızı)
//   Y5 devirsiz dosyada kilitli güne kayıt (409 period-locked) — dört alan (eski kısa biçim hiçbir dosyada kalmaz)
//   Y6 kilitli tahsilatın fatura bağı (409 period-locked-bond; lib/period.mjs assertBondOpen) — dört alan
// HANGİ YANLIŞ KOD GEÇERDİ? (ders 59): sırayı ters veren (Geri Al önce) — Y1/Y2'de indeks karşılaştırması kırmızı; yalnız bir yolda iki adımı veren — öbür yol kırmızı;
// dört alanı yalnız devirli dosyada kuran — Y5 kırmızı; adımdaki günü kilit günü (K) ya da kilit + 1 yazan — Y4'te 'alanına 01.01.2027' beklentisi kırmızı (tarih 02.01.2027,
// kilit 03.01.2027 — üçü de farklı gün). B 186 (b): fişin düzelttiği gün (31.12.2025) ile şimdiki kilit (31.01.2026) FARKLI AY; şimdiki kilidi yazan kod kırmızı; fark sayısı ve
// 'ok' (Düzeltildi) kararı ayrıca denetlenir (yalnız ad değişir). B 208: rolü okumayan kod 'devir açılış satırıdır' yazar → kırmızı.
// Saat sahte ve sabit (ders 13, 22); lisans servisi yok (ders 30); sayılar yanıt gövdesinden ve veri tabanından (ders 3).
import "./fixtures/surec-saati-sabah.mjs";
import assert from "node:assert/strict";
import { after, before, describe, it } from "node:test";
import { iletiDenetimi } from "../server/lib/devir/iletiler.mjs";
import { createPeriod } from "../server/lib/period.mjs";
import { devirRowIletisi } from "../server/lib/devir/kurallar.mjs";
import { loginAdmin, startTestServer } from "./helpers.mjs";
import { CURRENT, bootVersion } from "./guvenilirlik/surumler.mjs";
import { readFixture, unpackFixture } from "./guvenilirlik/fikstur.mjs";

process.env.HUKUK_LICENSE_URL ||= "http://127.0.0.1:9";
const K = "2026-12-31";
const RUN = "devir-2026";
const YEARS = JSON.stringify([{ year: "2026", cutoff: K, runId: RUN, at: "2027-01-05T07:00:00.000Z" }]);
const ISO = /\b\d{4}-\d{2}-\d{2}\b/;
const yenileIndex = steps => steps.findIndex(step => /Devri Yenile/.test(step));
const geriAlIndex = steps => steps.findIndex(step => /Devri Geri Al/.test(step));

function expect409(res, code, label) {
  assert.equal(res.status, 409, `${label}: ${res.status} ${JSON.stringify(res.data).slice(0, 400)}`);
  assert.equal(res.data.code, code, `${label}: kod`);
  assert.doesNotMatch(String(res.data.error || ""), ISO, `${label}: iletide ISO tarih yok`);
  return res.data;
}
function fourFields(data, label) {
  const ileti = data.ileti;
  assert.ok(ileti && typeof ileti === "object", `${label}: gövdede dört alanlı ileti var (${JSON.stringify(data).slice(0, 300)})`);
  assert.deepEqual(iletiDenetimi(ileti), [], `${label}: ileti denetimi`);
  assert.ok(ileti.neOldu && ileti.neden && ileti.neYapmali.length && ileti.nereye?.ekran, `${label}: dört alan dolu`);
  assert.equal(data.error, ileti.metin, `${label}: bildirimdeki cümle dört alanın birleşik metni`);
  return ileti;
}
function devirOrder(ileti, label) {
  const yenile = yenileIndex(ileti.neYapmali);
  const geriAl = geriAlIndex(ileti.neYapmali);
  assert.ok(yenile >= 0, `${label}: Devri Yenile adımı var (${JSON.stringify(ileti.neYapmali)})`);
  assert.ok(geriAl >= 0, `${label}: Devri Geri Al adımı var (${JSON.stringify(ileti.neYapmali)})`);
  assert.ok(yenile < geriAl, `${label}: önce Devri Yenile, sonra Devri Geri Al`);
  assert.match(ileti.neYapmali[yenile], /geç gelen bir belge/, `${label}: Devri Yenile = geç gelen belge`);
  assert.match(ileti.neYapmali[geriAl], /yapısal bir hata/, `${label}: Devri Geri Al = yapısal hata`);
}

describe("P3b — devirli dosyada kilit reddi yolları (Y1–Y4)", () => {
  let server;
  let api;
  const store = () => server.app.store;
  const cashCount = () => store().get("SELECT COUNT(*) AS n FROM cash_entries").n;
  const lockOf = () => store().setting("ledger.lockedUntil", "");
  before(async () => {
    server = await startTestServer({ now: { time: "2027-01-05T10:00:00+03:00", fixed: true }, env: { HUKUK_LICENSE_URL: "http://127.0.0.1:9" } });
    api = await loginAdmin(server);
    store().setSetting("devir.years", YEARS);
    store().setSetting("ledger.lockedUntil", K);
  });
  after(() => server?.close());

  it("Y1 devredilmiş güne kayıt: 409 devir-closed (eski = yeni); adımlar önce Devri Yenile, sonra Devri Geri Al", async () => {
    const before = cashCount();
    const data = expect409(await api.post("/api/workspace/cash", { kind: "in", amount: "50", date: "2026-12-31", description: "geç belge" }), "devir-closed", "Y1");
    const ileti = fourFields(data, "Y1");
    devirOrder(ileti, "Y1");
    assert.match(ileti.neYapmali[0], /^Yeni bir kayıt giriyorsanız tarihini 01\.01\.2027 ya da sonraki bir gün seçin/);
    assert.equal(cashCount(), before, "Y1: veri tabanı — kasa satırı yazılmadı");
  });

  it("Y2 kilidi kaldırma: 409 devir-base-lock; adımlar önce Devri Yenile, sonra Devri Geri Al", async () => {
    const data = expect409(await api.put("/api/admin/period-lock", { lockedUntil: "" }), "devir-base-lock", "Y2");
    const ileti = fourFields(data, "Y2");
    devirOrder(ileti, "Y2");
    assert.match(ileti.neYapmali[0], /alanına 31\.12\.2026 ya da sonrasını yazın/);
    assert.equal(lockOf(), K, "Y2: veri tabanı — kilit aynen");
  });

  it("Y3 kilidi tabanın altına alma: 409 devir-base-lock; aynı sıra", async () => {
    const data = expect409(await api.put("/api/admin/period-lock", { lockedUntil: "2026-06-30" }), "devir-base-lock", "Y3");
    const ileti = fourFields(data, "Y3");
    devirOrder(ileti, "Y3");
    assert.match(ileti.neden, /30\.06\.2026 gününe alınırsa/);
    assert.equal(lockOf(), K, "Y3: veri tabanı — kilit aynen");
  });

  it("Y4 kilit devir gününden ileri (03.01.2027) → 02.01.2027 kaydı: 409 period-locked DÖRT ALANLI; adım günü 01.01.2027 (tarihin bir önceki günü)", async () => {
    const put = await api.put("/api/admin/period-lock", { lockedUntil: "2027-01-03" });
    assert.equal(put.status, 200, JSON.stringify(put.data).slice(0, 300));
    try {
      const before = cashCount();
      const data = expect409(await api.post("/api/workspace/cash", { kind: "in", amount: "50", date: "2027-01-02", description: "yeni yıl" }), "period-locked", "Y4");
      assert.equal(data.lockedUntil, "2027-01-03", "Y4: makine alanı lockedUntil aynen");
      const ileti = fourFields(data, "Y4");
      assert.equal(ileti.neOldu, "Hareket 02.01.2027 tarihli; 03.01.2027 ve öncesi kapatılmış (kilitli) dönemdir.");
      assert.equal(ileti.nereye.ekran, "Yönetim › Sistem › Dönem Kilidi");
      // 2.5.3 P345b (dar kontrol dk-p345 ORTA-2): BEKLENTİ BİLEREK DEĞİŞTİ — 1. adım nötr (var olan kaydı değiştiren yolda da doğru yön); kod, lockedUntil, ret AYNEN.
      assert.match(ileti.neYapmali[0], /^Yeni bir kayıt giriyorsanız tarihini 04\.01\.2027 ya da sonraki bir gün seçin/);
      assert.match(ileti.neYapmali[1], /alanına 01\.01\.2027 yazıp Kilitle'yi seçmeli; değişiklikten sonra kilidi yeniden 03\.01\.2027 gününe almalı/);
      assert.equal(yenileIndex(ileti.neYapmali), -1, "Y4: yeni yılın kilidi devri önermez");
      assert.equal(cashCount(), before, "Y4: veri tabanı — kasa satırı yazılmadı");
    } finally {
      assert.equal((await api.put("/api/admin/period-lock", { lockedUntil: K })).status, 200);
    }
  });
});

describe("P3b — devirsiz dosyada kilit reddi (Y5) ve fatura bağı reddi (Y6)", () => {
  let server;
  let api;
  before(async () => {
    server = await startTestServer({ now: { time: "2026-10-20T10:00:00+03:00", fixed: true }, env: { HUKUK_LICENSE_URL: "http://127.0.0.1:9" } });
    api = await loginAdmin(server);
    assert.equal((await api.put("/api/admin/period-lock", { lockedUntil: "2026-09-30" })).status, 200);
  });
  after(() => server?.close());

  it("Y5 devirsiz: 15.09.2026 kaydı 409 period-locked DÖRT ALANLI (eski kısa biçim kalmadı)", async () => {
    const before = server.app.store.get("SELECT COUNT(*) AS n FROM cash_entries").n;
    const data = expect409(await api.post("/api/workspace/cash", { kind: "in", amount: "50", date: "2026-09-15", description: "kilitli" }), "period-locked", "Y5");
    const ileti = fourFields(data, "Y5");
    assert.doesNotMatch(data.error, /dönemdir\. Değişiklik için yönetici dönem kilidini açmalı\.$/, "Y5: eski kısa biçim yok");
    assert.match(ileti.neYapmali[1], /alanına 14\.09\.2026 yazıp/);
    assert.equal(server.app.store.get("SELECT COUNT(*) AS n FROM cash_entries").n, before, "Y5: veri tabanı aynen");
  });

  it("Y6 kilitli tahsilatın fatura bağı (assertBondOpen): 409 period-locked-bond DÖRT ALANLI; makine alanları (lockedUntil, date) aynen", () => {
    const settings = new Map([["ledger.lockedUntil", "2026-09-30"]]);
    const period = createPeriod({ store: { setting: (key, fallback) => settings.get(key) ?? fallback }, now: () => new Date("2026-10-20T10:00:00+03:00") });
    let caught = null;
    try {
      period.assertBondOpen("2026-09-15", "Fatura iptali");
    } catch (error) {
      caught = error;
    }
    assert.ok(caught, "Y6: reddedildi");
    assert.equal(caught.status, 409);
    assert.equal(caught.extra?.code ?? caught.data?.code ?? caught.code, "period-locked-bond");
    const extra = caught.extra || caught.data || {};
    assert.equal(extra.lockedUntil, "2026-09-30");
    assert.equal(extra.date, "2026-09-15");
    const ileti = extra.ileti;
    assert.deepEqual(iletiDenetimi(ileti || {}), [], "Y6: ileti denetimi");
    assert.match(ileti.neOldu, /^Fatura iptali faturaya bağlı 15\.09\.2026 tarihli tahsilatın fatura bağını düşürür; 30\.09\.2026 ve öncesi kapatılmış \(kilitli\) dönemdir\.$/);
    assert.equal(caught.message, ileti.metin);
  });
});

describe("P3b — B 208: stok izi reddi 'devir açılış satırıdır' demez (bekleyen POS izi)", () => {
  let server;
  let api;
  before(async () => {
    server = await startTestServer({ now: { time: "2027-01-05T10:00:00+03:00", fixed: true }, env: { HUKUK_LICENSE_URL: "http://127.0.0.1:9" } });
    api = await loginAdmin(server);
  });
  after(() => server?.close());

  it("devir_role 'pos' stok hareketi: 409 devir-row (eski = yeni); ileti iz olduğunu söyler; rolsüz devir satırı eski cümleyi korur", async () => {
    const store = server.app.store;
    const item = await api.post("/api/workspace/stock", { name: "Kalem", unit: "Adet" });
    assert.equal(item.status, 200, JSON.stringify(item.data).slice(0, 300));
    const itemId = (item.data.data ?? item.data).id;
    for (const note of ["iz", "açılış"]) {
      const move = await api.post(`/api/workspace/stock/${itemId}/moves`, { kind: "in", qty: "5", note });
      assert.equal(move.status, 200, JSON.stringify(move.data).slice(0, 300));
    }
    const [trace, opening] = ["iz", "açılış"].map(note => store.get("SELECT id FROM stock_moves WHERE item_id = ? AND note = ?", itemId, note).id);
    store.raw("test: devir izi işareti (devir uygulayıcısının yerine)", () => {
      store.run("UPDATE stock_moves SET devir_run = ?, devir_role = 'pos' WHERE id = ?", RUN, trace);
      store.run("UPDATE stock_moves SET devir_run = ? WHERE id = ?", RUN, opening);
    });
    const count = () => store.get("SELECT COUNT(*) AS n FROM stock_moves WHERE item_id = ?", itemId).n;
    const before = count();
    const del = expect409(await api.del(`/api/workspace/stock/${itemId}/moves/${trace}`), "devir-row", "iz");
    const ileti = fourFields(del, "iz");
    assert.doesNotMatch(ileti.neOldu, /devir açılış satırıdır/, "iz: 'devir açılış satırıdır' yok");
    assert.match(ileti.neOldu, /açılış satırı değil; kesim gününde bankaya geçmemiş bir POS kaydının yıl sonu devriyle yeni yılda bırakılan izidir/);
    const plain = expect409(await api.del(`/api/workspace/stock/${itemId}/moves/${opening}`), "devir-row", "açılış");
    assert.match(plain.ileti.neOldu, /devir açılış satırıdır/, "rolsüz devir satırı: cümle aynen");
    assert.equal(count(), before, "veri tabanı: iki hareket de silinmedi");
    assert.match(devirRowIletisi({ what: "Bu stok hareketi", rol: "pos" }).baslik, /^Devirle Taşınan POS İzi$/);
  });
});

describe("P3b — B 186 (b): Mutabakat 'Düzeltildi' adı fişin DÜZELTTİĞİ günle (izinli geri almadan sonra)", () => {
  it("kilit 31.12.2025 → fiş 01.01.2026 → kilit 31.03.2026 → izinli geri alma 31.01.2026: ad 'Kilitli Dönem: 31.12.2025 ve Öncesi — Düzeltildi (Fiş 2026-000001)'; ok ve fark sayısı aynen", { timeout: 300_000 }, async () => {
    const name = "surum-2.4.9-s127";
    const meta = readFixture(name);
    const today = meta.oncesi?.today || String(meta.now || "").slice(0, 10);
    const fixture = unpackFixture(name);
    const server = await bootVersion(CURRENT, { dataDir: fixture.dataDir, backupDir: fixture.backupDir, maxCompanies: 10, now: { time: `${today}T12:00:00+03:00`, fixed: true }, integrityScan: false });
    try {
      const app = server.app;
      await app.ledger.snapshots.runPending();
      const api = await server.login();
      const lockOf = () => app.store.get("SELECT value FROM settings WHERE key = 'ledger.lockedUntil'")?.value || "";
      assert.equal(lockOf(), "2025-12-31", "ön koşul: kilit 31.12.2025");
      const view = (await api.get("/api/admin/ledger/rule-diff-correction")).data;
      const posted = await api.post("/api/admin/ledger/rule-diff-correction", { requestId: `p3b-${process.pid}-00000001`, digest: view.digest, confirm: true });
      assert.equal(posted.status, 200, JSON.stringify(posted.data).slice(0, 300));
      assert.deepEqual([posted.data.voucher.noText, posted.data.voucher.date], ["Fiş 2026-000001", "2026-01-01"]);
      const checkOf = async () => {
        const result = (await api.get("/api/workspace/ledger/integrity")).data;
        return (result.checks || []).find(item => item.code === "ledger:rule-diff");
      };
      const first = await checkOf();
      assert.equal(first.name, "Kural Değişikliği Farkı (Kilitli Dönem: 31.12.2025 ve Öncesi) — Düzeltildi (Fiş 2026-000001)", "fişten hemen sonra (kilit = fişin günü): ad aynen");
      for (const day of ["2026-03-31", "2026-01-31"]) {
        const res = await api.put("/api/admin/period-lock", { lockedUntil: day, force: true });
        assert.equal(res.status, 200, `${day}: ${JSON.stringify(res.data).slice(0, 300)}`);
        await app.ledger.snapshots.runPending();
      }
      assert.equal(lockOf(), "2026-01-31", "veri tabanı: kilit 31.01.2026 (izinli geri alma)");
      const after = await checkOf();
      console.log(`AD: ${after.name} · ok ${after.ok} · count ${after.count} · fark ${after.difference}`);
      assert.equal(after.ok, true, "Düzeltildi kararı aynen (uyarısız)");
      assert.ok(after.corrected, "Düzeltildi");
      assert.equal(after.count, first.count, "fark sayısı aynen");
      assert.equal(after.difference, first.difference, "fark tutarı aynen");
      assert.equal(after.name, "Kural Değişikliği Farkı (Kilitli Dönem: 31.12.2025 ve Öncesi) — Düzeltildi (Fiş 2026-000001)");
      assert.doesNotMatch(after.name, /31\.01\.2026/);
    } finally {
      await server.close().catch(() => {});
      fixture.cleanup();
    }
  });
});
