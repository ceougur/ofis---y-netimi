# CARİ KÂHİNİ BAKIMI 44 — KARAR GİRDİSİ (2.5.3; bakım 43'ün soruları KS43-1 ve KS43-2'nin yanıtı; ana oturum yazdı, 12.12.2026)

Bu dosya bu bakımın TEK yeni karar kaynağıdır (CLAUDE.md ders 5, 40, 43). Önceki kararlar YALNIZ kâhinin kendi belgelerinden okunur (`test/bagimsiz/cari/KARARLAR.md` — son bakım 43 = §55).
OKUMA KURALI (bağlayıcı): §1'deki soru metinleri SENİN bakım 43 raporundan AYNEN alınmıştır (içlerindeki senaryo ve kural adları senin belgelerine işaret eder). Seçilmeyen şıkkın cümlesi
kural kaynağı DEĞİLDİR; kural, seçilen şıkkın kendi cümlesidir. "KÂHİNE DÜŞEN" satırları ana oturumun kısa yorumudur — seçilen şıkkın cümlesiyle çelişirse ŞIKKIN cümlesi geçer, farkı raporda
yaz. Kararların kendi örnek sayılarını ELLE yeniden hesaplarsın; tutmazsa kuralın metnine göre hesapladığını yaz, farkı raporda göster. Bir kuralın iki okuması çıkarsa KODLAMA — raporda
"KULLANICIYA SORULMALI" (o alanlarda SUS). Konusu modelde ya da dilde HİÇ olmayan madde yalnız belgene yazılır (DENENMEYEN, nedeniyle).

## 0. Yanıtların dayanağı (kullanıcının kendi iletisi, AYNEN)
- 12.12.2026, AYNEN: "hepsinde önerin" — KS43-1 = A, KS43-2 = A (bakım 43 raporunun KULLANICIYA SORULMALI bölümündeki iki soru; ikisinde de ÖNERİ).

## 1. Soru metinleri (senin raporundan AYNEN), yanıt, KÂHİNE DÜŞEN

### 1.1 KS43-1 = A
1. **KS43-1 (uç) — kapsayan kartın kilitli iadeli sınıfında 'Fazlasını Avans Yaz'lı aşan tahsilatta kartın 'Tahsil Edilen' göstergesi.** Örnek (k42-03 M5): kart 900, iade 300 (görünen Kalan 600), 700 'Fazlasını Avans Yaz' → kart 600 tahsilatla kapanır, 100 avans.
   - A) 700 — normal Mevcut Borç kartındaki S154 B gibi ("kendi kalanını aşan 'Fazlasını Avans Yaz' adımıyla kapanan kartta karttan alınan paranın tamamı").
   - B) 600 — kartı kapatan kısım ("kart 600 tahsilatla kapanır").
   - C) Uç durum böyle kalsın (BİLİNEN SINIR) — kâhin susar (bugünkü S144 = C).
   Bakiye (−100), Kalan (0), taksit Ödenen (300 / 300 / 0), gecikmiş, iade açığı üç seçenekte AYNI; ayrışan yalnız kartın 'Tahsil Edilen' sayısı. ÖNERİ: A (normal kartla aynı gösterim). Yaygın programlarda nasıl: okunmadı.
YANIT: A (öneri).
KÂHİNE DÜŞEN: kapsayan Mevcut Borç kartının kilitli iadeli sınıfında 'Fazlasını Avans Yaz'lı, görünen Kalan'ı aşan tahsilatta kartın 'Tahsil Edilen' göstergesi KARTTAN ALINAN PARANIN TAMAMIDIR
(örnekte 700) — normal kartın S154 B gösterimiyle aynı. Bu alandaki SUS KALKAR (k42-03 M5 ve aynı sınıftaki anahtarlar DEĞERLE). Bakiye, Kalan, taksit Ödenen'i, gecikmiş, iade açığı bakım 43'teki
gibi DEĞİŞMEZ. Ayırt edici (ders 59): B'yi uygulayan yanlış kod 600 gösterir; ayrışan YALNIZ bu gösterge olduğundan senaryo bu sütunu ayrıca denetlemeli.

### 1.2 KS43-2 = A
2. **KS43-2 (uç) — avanslı aşan tahsilattan SONRA sınıf biterse (kilit kaldırılır ya da iade iptal edilir).** Örnek (k43-04): yukarıdaki M5 + 25.01 kilit kaldırılır (kart 600'e küçülür).
   - A) Yazıldığı andaki ölçü kalır: karta 600, avans 100 (kayıt bir kez bölünür).
   - B) Sınıfsız hâlin kuralı (S118 B — sınır kart tutarı − karttan alınan) yeniden uygulanır.
   - C) Uç durum böyle kalsın (BİLİNEN SINIR) — kâhin susar.
   Kilit kaldırma örneğinde iki okuma aynı sayıları verir (bakiye −100, Kalan 0); iade İPTALİNDE ve carinin başka açık borcu varken ayrışır (A: avans önce o borcu kapatır, kartta 300 açık; B: 700 karta, Kalan 200, borç açık). ÖNERİ: A (kayıt yazıldığı anda bölünür — programın 'Fazlasını Avans Yaz'ı iki satır yazması). Yaygın programlarda nasıl: okunmadı.
YANIT: A (öneri).
KÂHİNE DÜŞEN: avanslı aşan tahsilat YAZILDIĞI ANDA bir kez bölünür (karta görünen Kalan kadar, fazlası avans); sınıf sonradan biterse (kilit kaldırılır ya da iade iptal edilir) bölünme DEĞİŞMEZ.
Bu alandaki SUS KALKAR (k43-04 ve aynı sınıf DEĞERLE). İade İPTALİNDE ve carinin başka açık borcu varken soru metnindeki A sayıları geçer (avans S118 B'nin tek kuyruk sırasıyla o borcu kapatır,
kartta iade kadar açık kalır) — ELLE yeniden hesapla. Ayırt edici (ders 59): kilit kaldırma örneğinde iki okuma aynı sayıyı verir → kabul verisinde iade İPTALİ + başka açık borç hâli ZORUNLU
(B'yi uygulayan yanlış kod 700'ü karta yazar, Kalan 200, borç açık).

## 2. ANA YANITTAN SONRA (süre hedefi içinde; kalmazsa raporun SONRAKİ SÜRÜME başlığına)
- G3 tam dökümü ve TAM mutasyon (yalnız UTC, parçalı; tamamlayıcı tarama dahil — her elle senaryo × beş kip; YAŞAYAN hükmü birleşik sonuçtan).

## 3. BU BAKIMA GİRMEYENLER
- Muhasebe kâhini (`test/bagimsiz/muhasebe/**`) — DEĞİŞMEZ ve okunmaz.
- Bakım 43 raporunun SONRAKİ SÜRÜME maddeleri (rastgele üreticiye yeni sınıflar; G3 döküm aracının TAP özeti) — programın davranışını değiştirmez → sonraki sürüm. Rastgele üretici bu bakımda DEĞİŞMEZ.
- Bakım 41'in 1.3'ü (devirli dosya) — kapsam dışı AYNEN.

## 4. DİL
Yeni dil adımı ya da var olan adıma yeni alan EKLENMEZ. Eksik varsa: SUS + DENENMEYEN + raporda "SÜRÜCÜ İÇİN" satırı (adım adı, alanlar, anlamı, hangi kullanıcı işlemine denk geldiği —
programın ekranındaki adıyla). Var olan alanın anlamı değişiyorsa "SÜRÜCÜ İÇİN"de alan alan yazılır.
