// 2.5.2 D4a TUR 2 — EKSİK YOLLAR (BM-DKDV (1)–(4); d4a2-tasarim.md §8) ve defter rotasının Kilidi Aç / Açılış Eşleştirme tabanı (KD2-8).
// Yeni yıl dosyasında devir satırı ve devir tabanı (K) şu yollardan da korunur: Dönem Kilidi'nin K altına alınması / kaldırılması, Açılış Eşleştirme fişinin ≤K tarihi,
// cari türünün değişmesi (S-D4A1-1 = A), Cari Düzenle'nin 'Açılış Bakiyesi Vade' alanı, Kasa Açılışı formu, Excel / Sheets çek ve
// taksit yüklemesinde ≤K satır (satır atlanır, kalan yazılır). Devir kartının silinme / tutar / cari korumaları gerçek devirle: test/devir-d4a2-defter.test.mjs. Devir ayarı ve devir satırının işareti (devir_run) D4b'nin işidir — burada test yazar (uygulayıcının yerine geçmez).
// Sayılar veri tabanından ve yanıt gövdesinden (ders 3, 12). Eski kodda (t252-d4a2-taban) bu yolların hepsi 200 döner (kırmızı).
import assert from "node:assert/strict";
import { after, before, describe, it } from "node:test";
import { iletiDenetimi } from "../server/lib/devir/iletiler.mjs";
import { loginAdmin, startTestServer } from "./helpers.mjs";

const K = "2026-12-31";
const RUN = "devir-2026";
const NOW = "2027-01-05T10:00:00+03:00";
const YEARS = JSON.stringify([{ year: "2026", cutoff: K, runId: RUN, at: "2027-01-05T07:00:00.000Z" }]);
const ISO = /\b\d{4}-\d{2}-\d{2}\b/;
const CHEQUE_ROLES = { 0: "direction", 1: "instrument", 2: "serial", 3: "bank", 4: "drawer", 5: "amount", 6: "due", 7: "issue" };
const CHEQUE_HEAD = ["Yön", "Tür", "Seri No", "Banka", "Keşideci", "Tutar", "Vade", "Tarih"];
const PLAN_ROLES = { 0: "name", 1: "total", 2: "count", 3: "firstDue", 4: "paid", 5: "registered" };
const PLAN_HEAD = ["Ad Soyad", "Toplam", "Taksit Sayısı", "İlk Vade", "Ödenen", "Kayıt Tarihi"];

describe("D4a tur 2 — eksik yollar: devir satırı ve devir tabanı her yoldan korunur", () => {
  let server;
  let api;
  const ids = {};
  const store = () => server.app.store;
  // Devir işareti (D4b uygulayıcısının yazdığı alan) test yazarınca konur — para alanı değişmez; merkezi denetime gerekçesiyle bildirilir.
  const mark = fn => store().raw("test: devir satırı işareti (D4b uygulayıcısının yerine)", fn);
  const must = async (label, promise) => {
    const res = await promise;
    assert.equal(res.status, 200, `${label}: ${res.status} ${JSON.stringify(res.data).slice(0, 400)}`);
    return res.data.data ?? res.data;
  };
  const expect409 = (res, code, label) => {
    assert.equal(res.status, 409, `${label}: ${res.status} ${JSON.stringify(res.data).slice(0, 400)}`);
    assert.equal(res.data.code, code, `${label}: kod`);
    assert.doesNotMatch(String(res.data.error || ""), ISO, `${label}: iletide ISO tarih yok`);
    return res.data;
  };
  before(async () => {
    server = await startTestServer({ now: { time: NOW, fixed: true }, env: { HUKUK_LICENSE_URL: "http://127.0.0.1:9" } });
    api = await loginAdmin(server);
    ids.a = (await must("cari", api.post("/api/workspace/accounts", { name: "Devirli Müşteri", type: "customer" }))).id;
    // Devrin cari açılış satırı (D4b yazar; burada test işaretler): K+1 tarihli borç, açılış, devir_run dolu.
    await must("açılış satırı", api.post(`/api/workspace/accounts/${ids.a}/entries`, { kind: "debt", amount: "100", date: "2027-01-01", note: "Devir açılışı" }));
    ids.entry = store().get("SELECT id FROM account_entries WHERE account_id = ? ORDER BY rowid DESC LIMIT 1", ids.a).id;
    mark(() => store().run("UPDATE account_entries SET is_opening = 1, devir_run = ? WHERE id = ?", RUN, ids.entry));
    // Devrin kasa açılışı.
    await must("kasa açılışı", api.post("/api/workspace/cash/opening", { amount: "500", date: "2027-01-01" }));
    ids.cash = store().get("SELECT id FROM cash_entries ORDER BY rowid DESC LIMIT 1").id;
    mark(() => store().run("UPDATE cash_entries SET devir_run = ? WHERE id = ?", RUN, ids.cash));
    store().setSetting("devir.years", YEARS);
    store().setSetting("ledger.lockedUntil", K);
  });
  after(() => server?.close());

  it("ön koşul (veri tabanı): taban 31.12.2026; devir satırları işaretli", () => {
    assert.equal(server.app.period.devirBase(), K);
    assert.equal(store().get("SELECT COUNT(*) AS n FROM account_entries WHERE devir_run = ?", RUN).n, 1);
    assert.equal(store().get("SELECT COUNT(*) AS n FROM cash_entries WHERE devir_run = ?", RUN).n, 1);
  });

  it("Kilidi Aç / Kilidi Kaldır: kilit K'nin altına alınamaz, kaldırılamaz (409 devir-base-lock); K ve sonrası serbest; ekran nedeni görür", async () => {
    const off = expect409(await api.put("/api/admin/period-lock", { lockedUntil: "" }), "devir-base-lock", "kilidi kaldır");
    assert.equal(off.ileti.baslik, "Kilit Devredilmiş Yılın Altına İnemez");
    assert.deepEqual(iletiDenetimi(off.ileti), [], "ileti DEVİR NEDEN DURDU düzeninde");
    assert.equal(off.error, off.ileti.metin);
    assert.match(off.ileti.neOldu, /2026 yılı 31\.12\.2026 kesim günüyle devredildi/);
    const down = expect409(await api.put("/api/admin/period-lock", { lockedUntil: "2026-06-30" }), "devir-base-lock", "kilidi K altına al");
    assert.match(down.ileti.neden, /30\.06\.2026 gününe alınırsa/);
    assert.equal(store().setting("ledger.lockedUntil", ""), K, "veri tabanı: kilit aynen");
    await must("kilit K+2", api.put("/api/admin/period-lock", { lockedUntil: "2027-01-02" }));
    await must("kilit K'ye geri", api.put("/api/admin/period-lock", { lockedUntil: K }));
    assert.equal(store().setting("ledger.lockedUntil", ""), K);
    const view = await must("kilit görünümü", api.get("/api/workspace/ledger/lock"));
    assert.equal(view.devirBase, K);
    assert.equal(view.unlock.allowed, false);
    assert.equal(view.unlock.code, "devir-base-lock");
    assert.match(view.unlock.reason, /Yıl Sonu Devri/);
  });

  it("Açılış Eşleştirme: fiş tarihi K ve öncesi olamaz (409 devir-closed)", async () => {
    const res = await api.post("/api/admin/ledger/opening-match/preview", { date: K, lines: [] });
    expect409(res, "devir-closed", "açılış eşleştirme K");
    assert.match(res.data.error, /2026 yılı devredildi; 31\.12\.2026 ve öncesi bu dosyada kapalıdır/);
  });

  it("cari türü (S-D4A1-1 = A): devirli carinin türü değişmez (409 devir-account-type); ileti DEVİR NEDEN DURDU düzeninde", async () => {
    const res = await api.put(`/api/workspace/accounts/${ids.a}`, { name: "Devirli Müşteri", type: "supplier" });
    const data = expect409(res, "devir-account-type", "tür değişimi");
    assert.deepEqual(iletiDenetimi(data.ileti), [], "ileti temiz");
    assert.equal(data.ileti.baslik, "Devirli Carinin Türü Değiştirilemez");
    assert.match(data.ileti.neOldu, /Devirli Müşteri carisinin 2026 yılından devreden açılış bakiyesi var/);
    assert.equal(store().get("SELECT type FROM accounts WHERE id = ?", ids.a).type, "customer", "veri tabanı: tür aynen");
    await must("aynı türle bilgi düzeltmesi serbest", api.put(`/api/workspace/accounts/${ids.a}`, { name: "Devirli Müşteri", type: "customer", note: "not" }));
  });

  it("Cari Düzenle 'Açılış Bakiyesi Vade': devir açılış satırının vadesi değişmez (409 devir-row)", async () => {
    const before = store().get("SELECT due_date AS due FROM account_entries WHERE id = ?", ids.entry).due;
    expect409(await api.put(`/api/workspace/accounts/${ids.a}`, { name: "Devirli Müşteri", type: "customer", openingDueDate: "2027-03-01" }), "devir-row", "açılış vadesi");
    assert.equal(store().get("SELECT due_date AS due FROM account_entries WHERE id = ?", ids.entry).due, before, "veri tabanı: vade aynen");
  });

  it("Kasa Açılışı formu: devrin kasa açılış satırı değişmez (409 devir-row)", async () => {
    expect409(await api.post("/api/workspace/cash/opening", { amount: "600", date: "2027-01-01" }), "devir-row", "kasa açılışı");
    assert.equal(Number(store().get("SELECT amount FROM cash_entries WHERE id = ?", ids.cash).amount), 500, "veri tabanı: tutar aynen");
  });

  it("Excel / Sheets çek yüklemesi: ≤K satır nedeniyle atlanır, K+1 satır yazılır", async () => {
    const before = store().get("SELECT COUNT(*) AS n FROM cheques").n;
    const report = await must("çek yükle", api.post("/api/workspace/cheques/import", { matrix: [CHEQUE_HEAD, ["Alınan", "Çek", "DV-1", "Akbank", "Eski", "800", "15.02.2027", "15.12.2026"], ["Alınan", "Çek", "DV-2", "Akbank", "Yeni", "300", "15.02.2027", "02.01.2027"]], headerAt: 0, roles: CHEQUE_ROLES, fileName: "cek.xlsx", post: false }));
    assert.equal(report.created, 1);
    assert.equal(report.skippedTotal, 1);
    assert.match(report.skipped[0].reason, /Alış Tarihi \(15\.12\.2026\) devredilmiş yılda; 2026 yılı 31\.12\.2026 tarihinde devredildi/);
    assert.doesNotMatch(report.skipped[0].reason, ISO);
    assert.equal(store().get("SELECT COUNT(*) AS n FROM cheques").n, before + 1, "veri tabanı: yalnız K+1 evrak");
  });

  it("Excel / Sheets taksit yüklemesi: Kayıt Tarihi ≤K satır nedeniyle atlanır", async () => {
    const before = store().get("SELECT COUNT(*) AS n FROM plans").n;
    const report = await must("kart yükle", api.post("/api/workspace/plans/import", { matrix: [PLAN_HEAD, ["Eski Kart Sahibi", "900", "3", "15.01.2027", "0", "15.12.2026"]], headerAt: 0, roles: PLAN_ROLES, fileName: "kart2.xlsx", linkRecords: false }));
    const skipped = report.skipped || report.report?.skipped || [];
    assert.equal(skipped.length, 1, JSON.stringify(report).slice(0, 400));
    assert.match(skipped[0].reason, /devredilmiş yılda \(2026 yılı 31\.12\.2026 tarihinde devredildi/);
    assert.equal(store().get("SELECT COUNT(*) AS n FROM plans").n, before, "veri tabanı: kart açılmadı");
  });
});
