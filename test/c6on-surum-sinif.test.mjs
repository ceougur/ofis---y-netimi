// 2.5.2 Ç6-ÖN — ESKİ SÜRÜMLE SINIF TABLOSU (ders 53 (b); KALICI): v2.5.1'in GERÇEK kodu ile güncel kod AYNI veride (2.5.1'in koduyla üretilmiş — test/fixtures/c6on-veri251.mjs) Gelir Tablosu ve
// Bilanço yanıtları. Kayıt türü (kasa, pos, stok, elle borç-alacak, satış faturası) × durum: kilitsiz (v2.4.9 kilitsiz fikstürü), fişsiz (kilitli eski yıl + açık yıl; kilit 30.06.2026),
// fiş (Kural Farkı Düzeltme Fişi 01.07.2026; okumalar fişin İÇİNDE: 2026, 01.07–20.10.2026, Bilanço 20.10.2026 — DIŞINDA: 2025, 01.01–30.06.2026, Bilanço 30.06.2026 / 31.12.2025),
// BULGU-1 (fiş → kilit 31.12.2025). KURAL: fark YALNIZ BULGU-1 durumunun fişi içeren Gelir Tablosu okumalarında ve YALNIZ neden ("kural-farki") / bilgi alanında; başka her fark bir
// karar numarasıyla açıklanmadıkça KIRMIZI (aşağıdaki AÇIKLANAN listesi — boş). Saat sahte ve sabit (ders 13); lisans servisi yok (ders 30); sayılar yanıt gövdesinden (ders 3).
import "./fixtures/surec-saati-sabah.mjs";
import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { CURRENT } from "./guvenilirlik/surumler.mjs";
import { ESKI, ESKI_VAR, kur251, oku } from "./fixtures/c6on-veri251.mjs";
import { eskiSurumle } from "./fixtures/mali-tablo-255.mjs";

process.env.HUKUK_LICENSE_URL ||= "http://127.0.0.1:9";
const skip = ESKI_VAR ? false : `${ESKI} etiketi yok`;
const FS = "/api/workspace/financial-statements";
const OKUMA = {
  gt25: `${FS}/income-statement?from=2025-01-01&to=2025-12-31`,
  gt26a: `${FS}/income-statement?from=2026-01-01&to=2026-06-30`,
  gt26: `${FS}/income-statement?from=2026-01-01&to=2026-10-20`,
  gt26b: `${FS}/income-statement?from=2026-07-01&to=2026-10-20`,
  bs1231: `${FS}/balance-sheet?date=2025-12-31`,
  bs0630: `${FS}/balance-sheet?date=2026-06-30`,
  bsNow: `${FS}/balance-sheet?date=2026-10-20`,
};
const DURUMLAR = {
  kilitsiz: { varyant: "kilitsiz", adimlar: [] },
  fissiz: { varyant: "kilitli", adimlar: [] },
  fis: { varyant: "kilitli", adimlar: ["fis"] },
  "bulgu-1": { varyant: "kilitli", adimlar: ["fis", "kilit:2025-12-31"] },
};
const SINIFLAR = ["kasa", "pos", "stok", "elle-borc-alacak", "satis-fatura"];
// BULGU-1'in beklenen fark yeri (tasarım §11.2): fişi (01.07.2026) içeren Gelir Tablosu okumaları.
const BULGU1 = new Set(["bulgu-1:gt26", "bulgu-1:gt26b"]);
// BULGU-1'in dört sınıfı (dar kontrol tablosu: kasa, pos, stok, elle borç-alacak): BULGU-1 hücreleri bunlarda FARK olmak ZORUNDA. Satış faturasında bu hücreler 2.5.1 ile AYNI
// ölçüldü (03.12.2026 tablo: fişi içeren Gelir Tablosu'nda KALAN nedeni çıkmıyor — 6 / 7 KALAN'ı yok); orada yalnız "fark yalnız BULGU-1'de" kuralı uygulanır.
const KURAL_FARKI_2026 = new Set(["kasa", "pos", "stok", "elle-borc-alacak"]);
// Karar numarasıyla açıklanan başka fark (yok): "<durum>:<okuma>" → karar.
const ACIKLANAN = {};
const yalniz = out => JSON.stringify({ ...out, kesinDegil: (out.kesinDegil || []).filter(row => row.kod !== "kural-farki"), bilgi: undefined });

describe("2.5.2 Ç6-ÖN — v2.5.1 ↔ güncel kod sınıf tablosu (Gelir Tablosu / Bilanço; 2.5.1'in koduyla üretilmiş veri)", { skip }, () => {
  for (const sinif of SINIFLAR) {
    it(`${sinif}: kilitsiz / fişsiz / fiş içinde-dışında / BULGU-1 — fark yalnız BULGU-1'in neden / bilgi alanında`, { timeout: 600_000 }, async () => {
      const tablo = [];
      for (const [durumAdi, { varyant, adimlar }] of Object.entries(DURUMLAR)) {
        const durum = await kur251(sinif, adimlar, { varyant });
        try {
          const yeni = await oku(CURRENT, durum, OKUMA);
          const eski = await oku(ESKI, durum, OKUMA);
          for (const key of Object.keys(OKUMA)) {
            assert.equal(yeni[key].status, 200, `${sinif} ${durumAdi} ${key}: güncel ${yeni[key].status}`);
            assert.equal(eski[key].status, 200, `${sinif} ${durumAdi} ${key}: 2.5.1 ${eski[key].status}`);
            // 2.5.5: yeni Bilanço nedenleri ve yalnız metin değişiklikleri (dipnot 3, 600 / 602 adı) ayrılır; tutar, satır ve öbür nedenler olduğu gibi karşılaştırılır.
            for (const taraf of [yeni, eski]) taraf[key].data = eskiSurumle(taraf[key].data);
            const hucre = `${durumAdi}:${key}`;
            const ayni = JSON.stringify(yeni[key].data) === JSON.stringify(eski[key].data);
            tablo.push(`${hucre} ${ayni ? "AYNI" : "FARK"}`);
            if (ayni) continue;
            if (ACIKLANAN[hucre]) continue;
            assert.ok(BULGU1.has(hucre), `${sinif} ${hucre}: BULGU-1 dışında fark (karar numarasıyla açıklanmadı): güncel ${JSON.stringify(yeni[key].data).slice(0, 600)} · 2.5.1 ${JSON.stringify(eski[key].data).slice(0, 600)}`);
            assert.equal(yalniz(yeni[key].data), yalniz(eski[key].data), `${sinif} ${hucre}: BULGU-1 farkı yalnız neden / bilgi alanında olmalı`);
            assert.ok(yeni[key].data.kesinDegil.some(row => row.kod === "kural-farki") && !eski[key].data.kesinDegil.some(row => row.kod === "kural-farki"), `${sinif} ${hucre}: fark = güncel kodun KALAN nedeni (2.5.1'de yok)`);
          }
        } finally {
          durum.cleanup();
        }
      }
      // BULGU-1 hücreleri gerçekten farklı olmalı (sınıfta 2026 kural farkı varsa: kasa, pos, stok, elle borç-alacak — dar kontrol tablosu) — tablo yazılır (rapor / kanıt için).
      console.log(`SINIF TABLOSU ${sinif}: ${tablo.join(" · ")}`);
      if (KURAL_FARKI_2026.has(sinif)) {
        for (const hucre of BULGU1) assert.ok(tablo.includes(`${hucre} FARK`), `${sinif} ${hucre}: güncel kod 2.5.1'den farklı olmalı (KALAN nedeni) — 2.5.1 ile AYNI (BULGU-1 düzelmemiş)`);
      }
    });
  }
});
