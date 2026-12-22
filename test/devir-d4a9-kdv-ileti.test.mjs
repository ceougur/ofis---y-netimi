// 2.5.2 D4a TUR 9 — İş 4 (BM-D4A8-2 / BM-D4A8-3 (2) ve (3) AYNEN; DEVİR NEDEN DURDU): KDV mahsubu yapılmamış ay iletisi.
// (2) gidilecek yer 'Raporlar › Tüm Raporlar › KDV Özeti (Beyanname Hazırlığı) › KDV Mahsup Fişi Oluştur' (programdaki gerçek yol; 'aralik-mahsubu' uyarısı dahil — önceden "Vergi › KDV Mahsup Fişi", böyle menü yok).
// (3) uzun ay listesinde 'ne oldu' ilk üç ay + 've N ay daha', tam liste Devir Raporu'nun ayrıntısında; 'ne yapmalı' ilk ve son ayı söyler.
// 1 / 2 / 3 / 4 / 49 aylık durumlar; beklenen cümleler ELLE (ders 5). Tabanda (D4a TUR 8 ucu) BEKLENEN NEDENLE kırmızı: yer "Vergi › KDV Mahsup Fişi", 4 ve 49 ayda bütün aylar 'ne oldu'da.
import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { kdvMahsupsuzIletisi } from "../server/lib/devir/preflight.mjs";
import { DEVIR_TARGETS, iletiDenetimi } from "../server/lib/devir/iletiler.mjs";
import { devirReport } from "../server/lib/devir/report.mjs";

const YER = "Raporlar › Tüm Raporlar › KDV Özeti (Beyanname Hazırlığı) › KDV Mahsup Fişi Oluştur";
/** n ay: Aralık 2026'dan geriye (en eski önce). Her ay Hesaplanan 100,00, İndirilecek 0,00. */
const aylar = (n, extra = {}) => Array.from({ length: n }, (_, i) => {
  const at = new Date(Date.UTC(2026, 11 - (n - 1 - i), 1));
  return { ay: at.toISOString().slice(0, 7), hesaplananMinor: 10000, indirilecekMinor: 0, kilitli: false, sonrakiMahsuplar: [], ...extra };
});
const satir = ay => `${ay} KDV mahsubu yapılmamış (Hesaplanan KDV 100,00 TL, İndirilecek KDV 0,00 TL)`;

describe("D4a TUR 9 — İş 4: KDV mahsubu yapılmamış ay iletisi (yer + uzun liste)", () => {
  it("gidilecek yer: Raporlar › Tüm Raporlar › KDV Özeti (Beyanname Hazırlığı) › KDV Mahsup Fişi Oluştur (DEVIR_TARGETS ve ileti)", () => {
    assert.equal(DEVIR_TARGETS.kdvMahsup.ekran, YER);
    assert.equal(kdvMahsupsuzIletisi(aylar(1)).nereye.ekran, YER);
  });

  it("1 ay", () => {
    const item = kdvMahsupsuzIletisi(aylar(1));
    assert.equal(item.baslik, "KDV Mahsubu Yapılmamış Ay Var");
    assert.equal(item.neOldu, `${satir("Aralık 2026")}.`);
    assert.deepEqual(item.neYapmali, [`Devirden önce ${YER} ile Aralık 2026'yı mahsup edin, sonra devri yeniden başlatın.`]);
    assert.equal(item.tamListe, undefined);
    assert.deepEqual(iletiDenetimi(item), []);
  });

  it("2 ve 3 ay: bütün aylar (kısaltma yok)", () => {
    const two = kdvMahsupsuzIletisi(aylar(2));
    assert.equal(two.neOldu, `${satir("Kasım 2026")}; ${satir("Aralık 2026")}.`);
    assert.deepEqual(two.neYapmali, [`Devirden önce ${YER} ile Kasım 2026'yı ve Aralık 2026'yı sırayla mahsup edin, sonra devri yeniden başlatın.`]);
    const three = kdvMahsupsuzIletisi(aylar(3));
    assert.equal(three.neOldu, `${satir("Ekim 2026")}; ${satir("Kasım 2026")}; ${satir("Aralık 2026")}.`);
    assert.deepEqual(three.neYapmali, [`Devirden önce ${YER} ile Ekim 2026'yı, Kasım 2026'yı ve Aralık 2026'yı sırayla mahsup edin, sonra devri yeniden başlatın.`]);
    for (const item of [two, three]) {
      assert.equal(item.tamListe, undefined);
      assert.deepEqual(iletiDenetimi(item), []);
    }
  });

  it("4 ay: ilk üç ay + 've 1 ay daha'; ne yapmalı ilk ve son ay; tam liste ayrıntıda", () => {
    const item = kdvMahsupsuzIletisi(aylar(4));
    assert.equal(item.baslik, "KDV Mahsubu Yapılmamış Aylar Var");
    assert.equal(item.neOldu, `${satir("Eylül 2026")}; ${satir("Ekim 2026")}; ${satir("Kasım 2026")}; ve 1 ay daha (tam liste Devir Raporu'nun ayrıntısında).`);
    assert.deepEqual(item.neYapmali, [`Devirden önce ${YER} ile mahsubu yapılmamış 4 ayı, ilki Eylül 2026 ve sonuncusu Aralık 2026 olmak üzere en eskiden başlayarak sırayla mahsup edin, sonra devri yeniden başlatın.`]);
    assert.equal(item.tamListe, `${["Eylül 2026", "Ekim 2026", "Kasım 2026", "Aralık 2026"].map(satir).join("; ")}.`);
    assert.equal(item.ayrinti.length, 4);
    assert.deepEqual(iletiDenetimi(item), []);
  });

  it("49 ay (Aralık 2022 – Aralık 2026): kısa cümle; kilit ve sonraki mahsup adımları da ilk – son ay + sayı", t => {
    const item = kdvMahsupsuzIletisi(aylar(49, { kilitli: true, sonrakiMahsuplar: [] }).map((row, i) => (i === 48 ? { ...row, kilitli: false } : row)));
    assert.equal(item.neOldu, `${satir("Aralık 2022")}; ${satir("Ocak 2023")}; ${satir("Şubat 2023")}; ve 46 ay daha (tam liste Devir Raporu'nun ayrıntısında).`);
    assert.deepEqual(item.neYapmali, [
      "Aralık 2022 ile Kasım 2026 arasındaki 48 ay Dönem Kilidi içinde; önce Yönetim › Sistem › Dönem Kilidi'nde Son Kapalı Gün (Dahil) alanına 30.11.2022 yazıp Kilitle'yi seçin (kilit geriye alınır).",
      `Devirden önce ${YER} ile mahsubu yapılmamış 49 ayı, ilki Aralık 2022 ve sonuncusu Aralık 2026 olmak üzere en eskiden başlayarak sırayla mahsup edin, sonra devri yeniden başlatın.`,
    ]);
    assert.equal(item.tamListe.split("; ").length, 49);
    assert.deepEqual(iletiDenetimi(item), []);
    t.diagnostic(`UZUNLUK neOldu ${item.neOldu.length} · metin ${item.metin.length} · tamListe ${item.tamListe.length}`);
    assert.ok(item.metin.length < 1200, `metin ${item.metin.length}`);
  });

  it("sonraki aylar mahsuplu (5 ay): 'Sonraki ayların mahsubu yapılmış (… ile … arasındaki 5 ay)'", () => {
    const later = ["2026-03", "2026-04", "2026-05", "2026-06", "2026-07"];
    const item = kdvMahsupsuzIletisi([{ ay: "2026-02", hesaplananMinor: 10000, indirilecekMinor: 0, kilitli: false, sonrakiMahsuplar: later }]);
    assert.equal(item.neYapmali[0], "Sonraki ayların mahsubu yapılmış (Mart 2026 ile Temmuz 2026 arasındaki 5 ay); önce bu mahsupları en yeniden başlayarak geri alın.");
  });

  it("Devir Raporu: uzun listede 'Ayrıntı' satırı tam listeyle; kısa listede satır yok", () => {
    // En küçük boş plan (bütün listeler boş) — yalnız "Devri Durduran Nedenler" bölümü okunur.
    const empty = { cariler: [], baglar: [], banka: [], budama: [], digerAltDefter: [], evraklar: [], kartlar: [], kasa: { minor: 0 }, sablonlar: [], stok: [], supheli: [], vergi: [], mahsupAyirmalari: [] };
    const plan = { sayilar: {}, newYear: empty, archive: { donemSonucuMinor: 0, kapanisBakiyeleri: [], kapanisEtkisi: [], oncekiYillar: [] }, degismezler: [], meta: { yil: 2026, K: "2026-12-31" } };
    const rowsOf = item => {
      try {
        return devirReport(plan, { durdurur: [item], uyarir: [] }).rows;
      } catch (error) {
        return { hata: String(error?.message || error) };
      }
    };
    const long = rowsOf(kdvMahsupsuzIletisi(aylar(49)));
    assert.ok(Array.isArray(long), JSON.stringify(long));
    const detail = long.filter(row => String(row[2]).startsWith("Ayrıntı: "));
    assert.equal(detail.length, 1);
    assert.equal(detail[0][2].split("; ").length, 49);
    const short = rowsOf(kdvMahsupsuzIletisi(aylar(2)));
    assert.equal(short.filter(row => String(row[2]).startsWith("Ayrıntı: ")).length, 0);
  });
});
