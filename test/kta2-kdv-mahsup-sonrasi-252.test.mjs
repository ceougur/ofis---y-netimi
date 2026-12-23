// 2.5.2 KTA-2 (b) — S-DKD2-2 = A (KULLANICI 10.12.2026 03:46 UTC, AYNEN: "devam et, ajanları kaldığı yerden devam ettir. soruların için önerilerini uygula." — BM-SORU-21): "devredilen yılın
// mahsuptan SONRA değişmiş ayı da devri DURDURUR — S-D4A8-2'nin uzantısı; ileti dört alanlı: ne oldu (ay, fark tutarı), neden duruyor, ne yapmalı (KDV Mahsup Fişi'nde o ayın mahsubunu geri al →
// yeniden mahsup et → Yeniden Denetle), nereye". S-D4A8-2 = B (KULLANICI 04.12.2026 05:56 UTC): yalnız devredilen yılın ayı DURDURUR, önceki yılların ayı UYARIR.
// Ölçü: KDV Mahsup Fişi listesinin 'Mahsuptan Sonra Değişti' durumu (routes/tax.mjs listOf): Hesaplanan KDV fiştekinden farklı ya da İndirilecek KDV (önceki mahsuplardan sonra girilen AZALTAN
// kayıtlar — S4 — düşülerek) fiştekinden BÜYÜK. Sayılar görev metninin örneğinden (Kasım 1.000 + 200; Aralık satış 500 + 100, alış 300 + 60; mahsuptan sonra 28.12 satış 100 + 20).
// Ders 59 — hangi yanlış kod bu testi geçerdi?
//   "yalnız mahsupsuz ay denetlenir" (taban) → bayat satırı çıkmaz (kırmızı); "önceki yıl da durdurur" → 2025-12 satırı durdurur listesinde (kırmızı; uyarı olmalı);
//   "İ'nin her değişimi 'değişti' sayılır" → karşılanmış azalışta satır çıkar (kırmızı; 2.5.2 son-o1: K'ye kadar karşılanmamış azalış ise S-DKSON-1 = A ile azalış satırıdır); "S4 taşıması unutulur" → taşınan azalmalı satırda yanlış sonuç (kırmızı);
//   "Hesaplanan yalnız artınca" → azalan Hesaplanan satırı çıkmaz (kırmızı); "Geri Al sırası yazılmaz" → sonraki mahsuplu satırda adım yok (kırmızı).
//   AYIRT EDİLEMEYEN: olgunun Ana Defter'den okunması (plan-reader) bu dosyada yok — uçtan uca ölçüm kanıtta (BAŞ MİMAR KARARI GEREKİYOR: olgu okuyucusu KTA-POS'un dosyasında).
import assert from "node:assert/strict";
import { describe, it } from "node:test";
import * as preflight from "../server/lib/devir/preflight.mjs";
import { iletiDenetimi } from "../server/lib/devir/iletiler.mjs";

const fn = name => {
  assert.equal(typeof preflight[name], "function", `${name} yok (mahsuptan sonra değişmiş ay denetimi kodlanmamış)`);
  return preflight[name];
};
const K = "2026-12-31";
const months = rows => new Map(Object.entries(rows));
// 2.5.3 P2 (B 215 D-2, B 241): satır yeniden yapılacak mahsubu da taşır (yenidenMahsup — değişen ayın kendisi; azalışta düşecek mahsup).
const ROW = { ay: "2026-12", eskiHesaplananMinor: 10000, hesaplananMinor: 12000, eskiIndirilecekMinor: 6000, indirilecekMinor: 6000, kilitli: false, sonrakiMahsuplar: [], yenidenMahsup: ["2026-12"] };

describe("KTA-2 (b) — mahsuptan sonra değişmiş KDV ayı (S-DKD2-2 = A)", () => {
  it("ölçü KDV ekranınınkiyle aynı: Hesaplanan değişti / İ arttı → var; İ azaldı ve K'ye kadar karşılanmadı → azalış satırı (O-1, S-DKSON-1 = A); karşılanmış azalış, mahsupsuz ay ve K sonrası ay → yok", () => {
    const aylar = fn("kdvMahsupSonrasiAylar");
    const active = [{ month: "2026-11", outMinor: 20000, inMinor: 0 }, { month: "2026-12", outMinor: 10000, inMinor: 6000 }];
    assert.deepEqual(aylar({ months: months({ "2026-11": { out: 20000, input: 0 }, "2026-12": { out: 12000, input: 6000 } }), active, K }), [ROW], "geç satış (S-DKD2-2'nin örneği)");
    assert.deepEqual(aylar({ months: months({ "2026-11": { out: 20000, input: 0 }, "2026-12": { out: 16000, input: 6000 } }), active, K }).map(r => [r.ay, r.hesaplananMinor]), [["2026-12", 16000]], "alıştan iade (KDV'si 391'e — Hesaplanan arttı)");
    assert.deepEqual(aylar({ months: months({ "2026-11": { out: 20000, input: 0 }, "2026-12": { out: 10000, input: 9000 } }), active, K }).map(r => [r.ay, r.indirilecekMinor]), [["2026-12", 9000]], "geç alış (İ arttı)");
    // 2.5.2 son-o1 (O-1; S-DKSON-1 = A — kullanıcı 11.12.2026 03:47 UTC, AYNEN: "önerilerini uygula"): ekran 'Etkin' der (S4 sonraki aya taşır) ama Aralık devredilen yılın SON mahsubu —
    // azalış K'ye kadar hiçbir mahsupta düşülmez, devri DURDURUR (önceki beklenti [] bu kararla değişti). Beklenen elle: İ 6.000 → 4.000.
    // 2.5.3 P2 (B 243): azalış satırı azalışın TAM tutarını da taşır (tutarMinor).
    assert.deepEqual(aylar({ months: months({ "2026-11": { out: 20000, input: 0 }, "2026-12": { out: 10000, input: 4000 } }), active, K }), [{ ...ROW, hesaplananMinor: 10000, indirilecekMinor: 4000, azalis: true, tutarMinor: 2000 }], "İ AZALDI ve K'ye kadar karşılanmadı: azalış satırı");
    assert.deepEqual(aylar({ months: months({ "2026-11": { out: 18000, input: 0 }, "2026-12": { out: 10000, input: 6000 } }), active, K }).map(r => [r.ay, r.eskiHesaplananMinor, r.hesaplananMinor]), [["2026-11", 20000, 18000]], "Hesaplanan AZALDI da değişikliktir");
    // S4: Kasım'ın İ'si mahsuptan sonra 1.000 azaldı → Aralık'ın İ'sinden düşülür; Aralık'a sonradan 500 İ girdi → 6.000 + 500 − 1.000 = 5.500 ≤ 6.000 → 'değişti' (artış) satırı YOK;
    // ama 500 TL karşılanmamış azalış Aralık'ta (son mahsup) kalır → son-o1 (S-DKSON-1 = A) azalış satırı 5.500 (önceki beklenti [] bu kararla değişti).
    // 2.5.3 P2 (S-O1K-1 = A, BM-253-P2-OKU (2) — 'reddin ay listesi azalışın ayıdır'): satırın ayı AZALIŞIN ayı (Kasım), İ'si fişteki 5.000 − düşülmemiş 500 = 4.500, yeniden Aralık
    // (önceki beklenti [["2026-12", 5500, true]] — L'nin satırı — bu kararla değişti).
    assert.deepEqual(aylar({ months: months({ "2026-11": { out: 20000, input: 4000 }, "2026-12": { out: 10000, input: 6500 } }), active: [{ month: "2026-11", outMinor: 20000, inMinor: 5000 }, { month: "2026-12", outMinor: 10000, inMinor: 6000 }], K }).map(r => [r.ay, r.indirilecekMinor, r.azalis, r.tutarMinor, r.yenidenMahsup]), [["2026-11", 4500, true, 500, ["2026-12"]]], "S4 taşıması düşülür; kalan 500 azalış");
    // Karşılanmış azalış: Kasım'ın 1.000 azalışı Aralık mahsubunda düşülmüş (fişte 5.000, ayın kendi İ'si 6.000) → satır yok.
    assert.deepEqual(aylar({ months: months({ "2026-11": { out: 20000, input: 4000 }, "2026-12": { out: 10000, input: 6000 } }), active: [{ month: "2026-11", outMinor: 20000, inMinor: 5000 }, { month: "2026-12", outMinor: 10000, inMinor: 5000 }], K }), [], "karşılanmış azalış");
    assert.deepEqual(aylar({ months: months({ "2027-01": { out: 500, input: 0 } }), active: [{ month: "2027-01", outMinor: 0, inMinor: 0 }], K }), [], "K'den sonraki ay");
  });
  it("devredilen yılın ayı DURDURUR, önceki yılınki UYARIR; dört alan temiz, sayılar ve adımlar", () => {
    const old = { ay: "2025-12", eskiHesaplananMinor: 2000, hesaplananMinor: 3000, eskiIndirilecekMinor: 0, indirilecekMinor: 0, kilitli: false, sonrakiMahsuplar: ["2026-11", "2026-12"] };
    const out = preflight.devirPreflight({ K, kdvMahsupSonrasi: [ROW, old] }, null, { today: "2027-01-05" });
    const stop = out.durdurur.filter(x => x.kod === "kdv-mahsup-sonrasi-degisti");
    const warn = out.uyarir.filter(x => x.kod === "onceki-yil-kdv-mahsup-sonrasi");
    assert.equal(stop.length, 1, JSON.stringify(out.durdurur.map(x => x.kod)));
    assert.equal(warn.length, 1, JSON.stringify(out.uyarir.map(x => x.kod)));
    assert.ok(!out.durdurur.some(x => /2025/.test(x.neOldu)), "önceki yıl durdurmaz");
    const s = stop[0];
    assert.equal(s.baslik, "Mahsuptan Sonra Değişen KDV Ayı Var");
    assert.match(s.neOldu, /Aralık 2026 KDV mahsubundan sonra .*Hesaplanan KDV 100,00 TL iken 120,00 TL oldu \(20,00 TL arttı\)/);
    assert.match(s.neden, /hiçbir mahsupla kapanamaz, bu yüzden devir duruyor/);
    assert.deepEqual(s.neYapmali.length, 3);
    assert.match(s.neYapmali[0], /KDV Mahsup Fişi Oluştur penceresinin mahsup listesinde Aralık 2026 satırında Geri Al/);
    assert.match(s.neYapmali[1], /Aralık 2026'yı yeniden mahsup edin/);
    assert.match(s.neYapmali[2], /Ön Denetim adımında Yeniden Denetle'ye basın/);
    assert.equal(s.nereye.ekran, "Raporlar › Tüm Raporlar › KDV Özeti (Beyanname Hazırlığı) › KDV Mahsup Fişi Oluştur");
    assert.deepEqual(iletiDenetimi(s), [], "iç kod / İngilizce / undefined / NaN yok");
    const w = warn[0];
    assert.match(w.neOldu, /Aralık 2025 .*Hesaplanan KDV 20,00 TL iken 30,00 TL oldu \(10,00 TL arttı\)/);
    assert.match(w.neYapmali.join(" "), /Sonraki ayların mahsubu yapılmış \(Kasım 2026 ve Aralık 2026\); Geri Al yalnız en son mahsupta açıktır/);
    assert.deepEqual(iletiDenetimi(w), []);
  });
  it("kilitli ay ve sonraki mahsup: önce kilit, sonra en yeniden geri alma", () => {
    const ileti = fn("kdvMahsupSonrasiIletisi");
    // 2.5.3 P2: satırın yeniden yapılacak mahsubu kendi ayı (Kasım) — ROW'un Aralık'ı taşınmasın.
    const s = ileti([{ ...ROW, ay: "2026-11", yenidenMahsup: ["2026-11"], kilitli: true, sonrakiMahsuplar: ["2026-12"] }]);
    assert.match(s.neYapmali[0], /Kasım 2026 Dönem Kilidi içinde; önce Yönetim › Sistem › Dönem Kilidi'nde .*31\.10\.2026/);
    assert.match(s.neYapmali[1], /Sonraki ayın mahsubu yapılmış \(Aralık 2026\)/);
  });
  it("olgu yoksa madde çıkmaz (eski okuyucu)", () => {
    const out = preflight.devirPreflight({ K }, null, { today: "2027-01-05" });
    assert.ok(!out.durdurur.some(x => x.kod === "kdv-mahsup-sonrasi-degisti"));
  });
});
