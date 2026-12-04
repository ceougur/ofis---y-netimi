// 2.5.2 D4a TUR 6 — İş 5 (D4a TUR 3 İş 9; BM-K4A-2): Tablodan Aktar'da Kayıt Tarihi devredilmiş yıla (≤ devir tabanı K) düşen satır ATLANIR (nedeni aktarım raporunda), K+1 satır kart açar.
// Kod D4a TUR 2'de yazıldı (plans.mjs lockedStartReason — "eksik yol"); bu dosya o yolun KALICI testidir (devir-d4a2-eksik-yol.test.mjs Excel / Sheets yüklemesini sınıyor, Tablodan
// Aktar'ı sınamıyordu). Tablodan Aktar programda kapalı (2.4.5; yalnız eski aktarımların Geri Al'ı açık) — test eski veriyi üretebilmek için açar (test/helpers.mjs varsayılanı).
// Devir tabanı: devir.years ayarı + kilit K (D4b'nin yazdığı alanlar; devir-d4a2-eksik-yol.test.mjs ile aynı düzen). Sayılar veri tabanından ve yanıt gövdesinden (ders 3, 12).
import assert from "node:assert/strict";
import { after, before, describe, it } from "node:test";
import { loginAdmin, startTestServer } from "./helpers.mjs";

const K = "2026-12-31";
const NOW = "2027-01-05T10:00:00+03:00";
const YEARS = JSON.stringify([{ year: "2026", cutoff: K, runId: "devir-2026", at: "2027-01-05T07:00:00.000Z" }]);

describe("D4a TUR 6 — İş 5: Tablodan Aktar, Kayıt Tarihi ≤K satırı atlar", () => {
  let server;
  let api;
  const store = () => server.app.store;
  const must = async (label, promise) => {
    const res = await promise;
    assert.equal(res.status, 200, `${label}: ${res.status} ${JSON.stringify(res.data).slice(0, 400)}`);
    return res.data.data ?? res.data;
  };
  before(async () => {
    server = await startTestServer({ now: { time: NOW, fixed: true }, env: { HUKUK_LICENSE_URL: "http://127.0.0.1:9" } });
    api = await loginAdmin(server);
    const matrix = [
      ["Ad Soyad", "Telefon", "Kayıt Tarihi", "Ocak 2027 taksiti", "Şubat 2027 taksiti", "Toplam", "Ödenen"],
      ["Eski Yıl Kişisi", "0532 111 22 33", "15.12.2026", "1.000", "1.000", "2.000", ""],
      ["Yeni Yıl Kişisi", "0532 444 55 66", "03.01.2027", "700", "700", "1.400", ""],
    ];
    const staged = await must("yükle", api.post("/api/workspace/dataset/stage", { kind: "excel", fileName: "okul.xlsx", sheets: [{ name: "Okul", matrix }] }));
    await must("onayla", api.post("/api/workspace/dataset/commit", { stageId: staged.stageId, mode: "replace" }));
    store().setSetting("devir.years", YEARS);
    store().setSetting("ledger.lockedUntil", K);
  });
  after(() => server?.close());

  it("ön koşul: devir tabanı 31.12.2026; tabloda iki kişi; kart yok", () => {
    assert.equal(server.app.period.devirBase(), K);
    assert.equal(store().get("SELECT COUNT(*) AS n FROM plans").n, 0);
  });

  it("aktarım: ≤K satır nedeniyle atlanır (rapor), K+1 satır kart açar; veri tabanında yalnız bir kart ve onun borcu", async () => {
    const preview = await must("ön izleme", api.get("/api/workspace/plans/from-table"));
    const keys = (preview.rows || preview.records || []).map(row => row.key).filter(Boolean);
    assert.equal(keys.length, 2, `ön izlemede iki kişi: ${JSON.stringify(preview).slice(0, 600)}`);
    const result = await must("aktar", api.post("/api/workspace/plans/from-table", { keys, fingerprint: preview.fingerprint }));
    assert.equal(result.created, 1, JSON.stringify(result).slice(0, 600));
    assert.equal(result.skipped.length, 1);
    assert.equal(result.skipped[0].name, "Eski Yıl Kişisi");
    assert.match(result.skipped[0].reason, /^Kartın Kayıt Tarihi \(15\.12\.2026; ilk vade ya da kayıt günü\) devredilmiş yılda \(2026 yılı 31\.12\.2026 tarihinde devredildi/);
    assert.doesNotMatch(result.skipped[0].reason, /\b\d{4}-\d{2}-\d{2}\b/, "iletide ISO tarih yok");
    const plans = store().all("SELECT name, registered_on AS day, total FROM plans ORDER BY name");
    assert.deepEqual(plans.map(row => [row.name, row.day, Number(row.total)]), [["Yeni Yıl Kişisi", "2027-01-01", 1400]], "veri tabanı: yalnız K+1 kartı (Kayıt Tarihi ilk vadeye çekilir)");
    assert.equal(store().get("SELECT COUNT(*) AS n FROM accounts WHERE name = 'Eski Yıl Kişisi' AND deleted_at IS NULL").n, 0, "atlanan kişiye cari açılmadı");
    assert.equal(store().get("SELECT COUNT(*) AS n FROM account_entries WHERE date <= ?", K).n, 0, "veri tabanı: ≤K tarihli cari satırı yazılmadı");
    const integrity = await must("Mutabakat", api.get("/api/workspace/ledger/integrity"));
    assert.equal(integrity.ok, true, JSON.stringify(integrity.failures || integrity).slice(0, 600));
  });
});
