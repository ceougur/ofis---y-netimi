// 2.5.2 D4a TUR 9 — İş 3 (S-SUR7-2 = A, BM-SORU-3 (1)): Excel / Sheets'ten yüklenen taksit kartının "Excel'de ödenmiş" kısmının YEDİ okumada hangi tarihte göründüğü (TABLO; docs/devir/
// 2.5.2-DEVAM/d4a9-tasarim.md §3). KARAR A: Cari Ekstre / Cari Mizanı / tarihli bakiye / Vade Takip kartın KAYIT TARİHİ'nde; Tahsilat raporları (Cari Bazında Tahsilat, Taksit Tahsilatları, Cari
// ekranının Tahsilat'ı) bugünkü gibi YÜKLEME GÜNÜNDE (03.10.2026 kararı aynen). Bu dosya A'nın DEĞİŞMEYEN yarısını (Tahsilat raporları yükleme gününde) bekçi olarak tutar ve öbür okumaları
// döker; A'nın defter yarısı dosya sınırı yüzünden bu turda KODLANMADI (BAŞ MİMAR KARARI GEREKİYOR — Cari Bazında Tahsilat cari defter satırlarını Cari Mizanı ile AYNI çağrıdan okuyor;
// öneri yaması ve öneri testi docs/kanit/2026-12-04/d4a9-is3/).
// Örnek (d4a6-rapor §6 ile aynı): Kayıt Tarihi 15.06.2026, kart 12.000,00 (3 taksit, ilk vade 15.07.2026), Excel'de ödenmiş 4.000,00, yükleme 03.12.2026. Beklenen sayılar ELLE (ders 5).
import assert from "node:assert/strict";
import { after, before, describe, it } from "node:test";
import { boot, must } from "./banka-210-ortak.mjs";
import { yediOkuma } from "./fixtures/devir-d4a9-ortak.mjs";

const UPLOAD = "2026-12-03T10:00:00+03:00";
const HEAD = ["Ad Soyad", "Toplam", "Taksit Sayısı", "İlk Vade", "Ödenen", "Kayıt Tarihi"];
const ROLES = { 0: "name", 1: "total", 2: "count", 3: "firstDue", 4: "paid", 5: "registered" };
describe("D4a TUR 9 — İş 3: Excel'de ödenmiş kısmın yedi okumadaki tarihi (S-SUR7-2 = A — Tahsilat raporları YÜKLEME GÜNÜNDE)", () => {
  let side;
  let accountId;
  let tablo;
  let kilitli;
  before(async () => {
    side = await boot({ now: { time: UPLOAD, fixed: true } });
    await side.api.post("/api/workspace/bank/setup/dismiss", {});
    const imported = await must("Excel kartı", side.api.post("/api/workspace/plans/import", { matrix: [HEAD, ["Excel Müşterisi", "12000", "3", "15.07.2026", "4000", "15.06.2026"]], headerAt: 0, roles: ROLES, fileName: "kart.xlsx", linkRecords: false }));
    assert.equal(imported.created, 1, JSON.stringify(imported));
    accountId = side.store.get("SELECT p.account_id AS id FROM plans p JOIN accounts a ON a.id = p.account_id WHERE a.name = 'Excel Müşterisi'").id;
    tablo = await yediOkuma(side.api, accountId, "Excel Müşterisi");
    // Kilitli döneme düşen Kayıt Tarihi (kilit 30.06.2026; Kayıt Tarihi 15.06.2026; yükleme 03.12.2026): yükleme yanıtı ve veri tabanı (ders 3).
    await must("kilit", side.api.put("/api/admin/period-lock", { lockedUntil: "2026-06-30" }));
    const locked = await side.api.post("/api/workspace/plans/import", { matrix: [HEAD, ["Kilitli Müşteri", "6000", "2", "15.07.2026", "1000", "15.06.2026"]], headerAt: 0, roles: ROLES, fileName: "kart2.xlsx", linkRecords: false });
    kilitli = { durum: locked.status, created: locked.data?.created ?? null, skipped: locked.data?.skipped || null, metin: locked.data?.error || "", kart: side.store.get("SELECT COUNT(*) AS n FROM plans p JOIN accounts a ON a.id = p.account_id WHERE a.name = 'Kilitli Müşteri'").n };
  });
  after(async () => side?.server.close());

  it("ölçüm dökümü (S-SUR7-2 TABLOSU; her zaman geçer)", t => {
    t.diagnostic(`TABLO ${JSON.stringify(tablo)}`);
    t.diagnostic(`KILITLI ${JSON.stringify(kilitli)}`);
  });

  it("veri tabanı: ödenmiş satırı açılış (opening = 1), tarihi YÜKLEME GÜNÜ; kartın Kayıt Tarihi 15.06.2026", () => {
    const row = side.store.get("SELECT e.date, e.amount, e.opening, p.registered_on AS registered FROM plan_entries e JOIN plans p ON p.id = e.plan_id WHERE p.account_id = ? AND e.kind = 'in'", accountId);
    assert.deepEqual({ ...row }, { date: "2026-12-03", amount: 4000, opening: 1, registered: "2026-06-15" });
  });

  it("Tahsilat raporları YÜKLEME GÜNÜNDE (A — değişmez): Cari Bazında Tahsilat, Taksit Tahsilatları, Cari ekranının Tahsilat'ı Aralık 4.000,00, Haziran yok", () => {
    assert.deepEqual(tablo.cariTahsilatAralik, { acilis: 4000, toplam: 4000 });
    assert.equal(tablo.cariTahsilatHaziran, null);
    assert.equal(tablo.taksitTahsilatAralik, 4000);
    assert.equal(tablo.taksitTahsilatHaziran, 0);
    assert.equal(tablo.cariEkraniAralik?.acilis, 4000);
    assert.ok(!tablo.cariEkraniHaziran || !(tablo.cariEkraniHaziran.acilis > 0), JSON.stringify(tablo.cariEkraniHaziran));
  });
});
