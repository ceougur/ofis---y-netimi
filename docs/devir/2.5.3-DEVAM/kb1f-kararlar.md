# CARİ KÂHİNİ BAKIMI 46 — KARAR GİRDİSİ (2.5.3; iki kullanıcı kararının çelişkisinin yanıtı; ana oturum yazdı, 18.12.2026)

Bu dosya bu bakımın TEK yeni karar kaynağıdır (CLAUDE.md ders 5, 40, 43). Önceki kararlar YALNIZ kâhinin kendi belgelerinden okunur (`test/bagimsiz/cari/KARARLAR.md` — son bakım 45 = §57).
OKUMA KURALI (bağlayıcı): §1'deki soru metni ana oturumun kullanıcıya sorduğu metnin kâhin diline çevrilmiş hâlidir (senaryo ve kural adları SENİN belgelerine işaret eder). Seçilmeyen şıkkın
cümlesi kural kaynağı DEĞİLDİR; kural, seçilen şıkkın kendi cümlesidir. "KÂHİNE DÜŞEN" satırı ana oturumun kısa yorumudur — seçilen şıkkın cümlesiyle çelişirse ŞIKKIN cümlesi geçer, farkı
raporda yaz. Örnek sayıları ELLE yeniden hesaplarsın; tutmazsa kuralın metnine göre hesapladığını yaz, farkı raporda göster. Bir kuralın iki okuması çıkarsa KODLAMA — raporda
"KULLANICIYA SORULMALI" (o alanlarda SUS). Konusu modelde ya da dilde HİÇ olmayan madde yalnız belgene yazılır (DENENMEYEN, nedeniyle).

## 0. Yanıtın dayanağı (kullanıcının kendi iletisi, AYNEN)
- 18.12.2026, AYNEN: "Önerilerini uygula" — aşağıdaki sorunun ÖNERİSİ (A) seçildi.

## 1. Soru metni, yanıt, KÂHİNE DÜŞEN

### 1.1 İki kullanıcı kararının çelişkisi = A
SORU (ders 43 — iki kararın çelişkisi): senin senaryon d78'in kurgusu — kilit 31.03 → 31.12 → 30.06'ya GERİ alınır; 15.05 tarihli tahsilat faturaya (TF) bağlıdır; TF2 408,00.
- 03.12.2026 kararı S-K3-2 = A (senin §47 Y35-12): hiç geri alınmamış 31.03 kilit günü zincirde kalır ve 15.05 bağının sınırında SAYILIR → k2'de TF2 açığı 280,00, gecikmiş 280,00.
- 12.12.2026 kararı S-K32-TEYIT = A (kullanıcı AYNEN "hepsinde önerin"; şıkkın cümlesi: "güncel kilit bağın gününü kapsar … kilit 30.06 → fatura açığı 408,00, gecikmiş 408,00"; seçilmeyen
  B: "eski sayı (kilit 31.03) 280,00"): GÜNCEL kilit (geri alınmış hâli, 30.06) bağın gününü (15.05) kapsıyorsa bağın sınırı güncel kilittir → TF2 açığı 408,00, gecikmiş 408,00.
- İki kararda da cari bakiyesi aynı.
ŞIKLAR: A (ÖNERİ) sonraki karar geçerli — 408,00; B 03.12 kararı geçerli — 280,00; C Uç durum böyle kalsın (BİLİNEN SINIR).
YANIT: A (öneri).
KÂHİNE DÜŞEN: kilit ileri alınıp sonra GERİ alındığında, bir bağın günü güncel (geri alınmış) kilidin İÇİNDEYSE o bağın sınırı GÜNCEL kilittir; hiç geri alınmamış daha eski kilit günü
(örnekte 31.03) o bağ için sınır OLMAZ. Y35-12'nin zinciri (eski günlerin zincirde kalması) bağın günü güncel kilidin DIŞINDA kalan durumlar için AYNEN sürer — yalnız bu çelişen alt hâl değişir;
değişikliğin kapsamını (hangi bağlar, hangi senaryolar) Y46-… yorumunda açıkça yaz. d78 k2: TF2 açığı 408,00, cari gecikmişi 408,00; 128,00'lik bağlı tahsilatın düştüğü yer buna göre değişir
(03.12 sorusunun B sayısı: TF2 408,00 / borç kalemi tb kalanı 1.117,40 — ELLE yeniden hesapla); cari bakiyesi DEĞİŞMEZ; k0 ve k1 (kilit henüz geri alınmamış) DEĞİŞMEZ. Ayırt edici (ders 59):
03.12 okumasını (eski günü sayan) uygulayan yanlış kod 280,00 / 1.245,40 verir; kilidin geçmişini hiç tutmayan (yalnız güncel kilide bakan) yanlış kod d78'de de 408 verir → onu ayıran
ikinci bir örnek gerekir (bağın günü güncel kilidin DIŞINDA, eski geri alınmamış günün içinde — Y35-12'nin sürdüğü kol).

## 2. ANA YANITTAN SONRA (süre hedefi içinde; kalmazsa raporun SONRAKİ SÜRÜME başlığına)
- G3 tam dökümü ve TAM mutasyon (yalnız UTC, parçalı; tamamlayıcı tarama dahil — her elle senaryo × beş kip; YAŞAYAN hükmü birleşik sonuçtan).

## 3. BU BAKIMA GİRMEYENLER
- Muhasebe kâhini (`test/bagimsiz/muhasebe/**`) — DEĞİŞMEZ ve okunmaz.
- Bakım 45 raporunun SONRAKİ SÜRÜME maddeleri — programın davranışını değiştirmez → sonraki sürüm. Rastgele üretici bu bakımda DEĞİŞMEZ.
- Bakım 41'in 1.3'ü (devirli dosya) — kapsam dışı AYNEN.

## 4. DİL
Yeni dil adımı ya da var olan adıma yeni alan EKLENMEZ. Eksik varsa: SUS + DENENMEYEN + raporda "SÜRÜCÜ İÇİN" satırı (adım adı, alanlar, anlamı, hangi kullanıcı işlemine denk geldiği —
programın ekranındaki adıyla). Var olan alanın anlamı değişiyorsa "SÜRÜCÜ İÇİN"de alan alan yazılır.
