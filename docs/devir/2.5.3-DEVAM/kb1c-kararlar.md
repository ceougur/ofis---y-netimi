# CARİ KÂHİNİ BAKIMI 43 — KARAR GİRDİSİ (2.5.3; bakım 42'nin soruları KS42-1 … KS42-4'ün yanıtı; ana oturum yazdı, 12.12.2026)

Bu dosya bu bakımın TEK yeni karar kaynağıdır (CLAUDE.md ders 5, 40, 43). Önceki kararlar YALNIZ kâhinin kendi belgelerinden okunur (`test/bagimsiz/cari/KARARLAR.md` — son bakım 42 = §54).
OKUMA KURALI (bağlayıcı): §1'deki soru metinleri SENİN bakım 42 raporundan AYNEN alınmıştır (içlerindeki senaryo ve kural adları senin belgelerine işaret eder). İçlerindeki "2.5.1 …", "bugün …" sözleri
seçilmeyen bir şıkkın gerekçesidir — kural kaynağı DEĞİLDİR; kural, seçilen şıkkın kendi cümlesidir. "KÂHİNE DÜŞEN" satırları ana oturumun kısa yorumudur — seçilen şıkkın cümlesiyle
çelişirse ŞIKKIN cümlesi geçer, farkı raporda yaz. Kararların kendi örnek sayılarını ELLE yeniden hesaplarsın; tutmazsa kuralın metnine göre hesapladığını yaz, farkı raporda göster. Bir kuralın
iki okuması çıkarsa KODLAMA — raporda "KULLANICIYA SORULMALI" (o alanlarda SUS). Konusu modelde ya da dilde HİÇ olmayan madde yalnız belgene yazılır (DENENMEYEN, nedeniyle).

## 0. Yanıtların dayanağı (kullanıcının kendi iletisi, AYNEN)
- 12.12.2026 ~10:50 UTC, AYNEN: "1A 2A 3A 4A" — KS42-1 = A, KS42-2 = A, KS42-3 = A (bakım 42 raporunun KULLANICIYA SORULMALI bölümündeki üç soru; hepsinde ÖNERİ) ve KS42-4 = A
  (bakım 42 raporunun BAŞ MİMAR KARARI GEREKİYOR maddesi kullanıcıya soru olarak soruldu — soru metni §1.4'te; seçilen şık bugünkü kuralın AYNEN kalmasıdır).

## 1. Soru metinleri (senin raporundan AYNEN), yanıt, KÂHİNE DÜŞEN

### 1.1 KS42-1 = A
1. **KS42-1 — Kapsayan Mevcut Borç kartında, kart seçilmeden alınan paranın karta düşen payı varken Taksit Tahsilatı sınırı.**
   Örnek (k42-03 M4): satış F 900 (3 × 300), Mevcut Borç kartı 900, Dönem Kilidi 31.12; 05.01 kart seçilmeden 100 tahsilat (kartın 1.
   taksitine düşer); 10.01 F'ye 300 iade (kilit varken; kart küçülmez). Kartın görünen Kalan'ı 900 − 100 − 300 = **500**; "2.5.1'deki gibi"
   sınır (kart dışı pay sınırı küçültmez) 900 − 300 = **600**. 20.01 karttan 550 Taksit Tahsilatı:
   - A) Görünen Kalan sınırdır (500) → 550 'Kalanı Aşan Tutar', RET; bakiye 500.
   - B) Kart dışı pay sınırı küçültmez (600) → 550 KABUL; bakiye −50 (50 avans).
   - C) Uç durum böyle kalsın (BİLİNEN SINIR olarak yazılır) — kâhin susar.
   ÖNERİ: A (kullanıcının KS41-2'de seçtiği "görünen Kalan" cümlesi; ekranda görünen sayıyla tutarlı). Yaygın programlarda nasıl: okunmadı.
YANIT: A (öneri).
KÂHİNE DÜŞEN: bakım 42'nin 1.2 (b) alt hâlinde (kapsayan Mevcut Borç kartı, kilit faturayı hâlâ kapsıyor, kart seçilmeden alınan paranın karta düşen payı Kalan'ı düşürmüş) karttan Taksit
Tahsilatının sınırı kartın GÖRÜNEN Kalan'ıdır (kart seçilmeden alınan paranın payı DAHİL düşülmüş sayı): aşan tutar 'Kalanı Aşan Tutar', yanıtsız RET, hiçbir satır yazılmaz; eşit tutar KABUL.
Bu alt hâldeki SUS KALKAR (k42-03 M4 ve aynı sınıftaki anahtarlar DEĞERLE). 1.2'nin ana sınıfı ve (a) / (d) alt hâlleri DEĞİŞMEZ. Ayırt edici (ders 59): B'yi uygulayan yanlış kod iki sayının
ARASINDAKİ tutarı (örnekte 550) KABUL eder (bakiye −50, Kasa +550); sınır kenarında görünen Kalan'a EŞİT tutar KABUL, bir kuruş fazlası RET — ikisi de senaryoda olmalı.

### 1.2 KS42-2 = A
2. **KS42-2 — Aynı sınıfta 'Fazlasını Avans Yaz'lı aşan tutarda fazlanın ölçüsü.** Örnek (k42-03 M5): kart 900, iade 300 (görünen Kalan
   600), karttan 700 'Fazlasını Avans Yaz':
   - A) Fazla = tutar − görünen Kalan = 100 avans; kart 600 tahsilatla kapanır, iade kartta kalır; iade belgesi açık 0.
   - B) Tek kuyruk bağ sırası: 700 kartın taksitlerine önce (kart dolar, Ödenen 700), iadenin karta sığmayan 100'ü iade belgesinde açık.
   - C) Uç durum böyle kalsın (BİLİNEN SINIR).
   Bakiye (−100), Kasa, kart Kalan iki yolda AYNI; ayrışan iade belgesi açığı, taksit Ödenen'i, avans. ÖNERİ: A (KS41-1 B ile tutarlı: kilitli
   iadenin artanı avans, belgede açık yok). Yaygın programlarda nasıl: okunmadı.
YANIT: A (öneri).
KÂHİNE DÜŞEN: bakım 42'nin 1.2 (c) alt hâlinde 'Fazlasını Avans Yaz'lı aşan Taksit Tahsilatında fazla = tutar − kartın GÖRÜNEN Kalan'ı (KS42-1 ile aynı sayı) ve carinin AVANSIDIR (S118 B'nin
tek kuyruk sırasıyla açık borçlara); kart görünen Kalan kadar tahsilatla kapanır, iade kartta kalır, iade belgesinde açık 0. Bu alt hâldeki SUS (carinin kuyruğu, iade belgesi açığı, taksit
Ödenen'i, avans) KALKAR — DEĞERLE. Bakiye / Kasa / adım durumu bakım 42'de zaten değerliydi, DEĞİŞMEZ. Ayırt edici (ders 59): B'yi uygulayan yanlış kod iade belgesinde 100 açık, taksit
Ödenen'i 700 gösterir; bakiye iki okumada aynı olduğu için iade belgesi açığı ve kart sütunları denetlenmeden ayırt EDİLMEZ; verinde avansın kapatacağı başka açık borç varsa sıra da.

### 1.3 KS42-3 = A
3. **KS42-3 — Kartı Kapat görmüş, sonra Yeniden Aç ile açılmış kendi karta Taksit Tahsilatı (uç).**
   - A) Kart artık açık → normal sınırla KABUL (S165 A).
   - B) Kartı Kapat görmüş karta hiç girilemez → RET.
   - C) Uç durum böyle kalsın (BİLİNEN SINIR) — kâhin susar.
   ÖNERİ: A (şıkkın parantezi "(kart kapalı)" nedeni söylüyor; yeniden açılmış kartta neden kalkar). Yaygın programlarda nasıl: okunmadı.
YANIT: A (öneri).
KÂHİNE DÜŞEN: Kartı Kapat görmüş, sonra Yeniden Aç ile açılmış kendi kart AÇIKTIR — Taksit Tahsilatı normal sınırla (S165 A; kapsayan kart sınıfındaysa bakım 42'nin 1.2'si ve bu bakımın 1.1'i)
KABUL. Bakım 42'nin 1.5 (c) SUS'u KALKAR. 1.5 (a) (Yeniden Aç görmemiş kapalı kart → RET) ve 1.5 (b) DEĞİŞMEZ. Yeniden Aç adımı dilde YOKSA yeni adım EKLENMEZ (§4): DENENMEYEN + 'SÜRÜCÜ İÇİN'.
Ayırt edici (ders 59): B'yi uygulayan yanlış kod Yeniden Aç görmüş karta tahsilatı RET eder (Kasa ve kart Kalan ayrışır); Yeniden Aç'ı görmezden gelen yanlış kod için aynı senaryoda Yeniden Aç'tan
ÖNCEKİ bir tahsilat denemesi de RET beklenmeli.

### 1.4 KS42-4 = A (bugünkü kural AYNEN)
Senin bakım 42 raporunun 'BAŞ MİMAR KARARI GEREKİYOR' maddesi (AYNEN):
- 1.3 ile Y41-1 (d) arasındaki komşuluk: KS41-3 A "ödenmiş taksit kartta kalır" kilit YOKKEN yazılan iade için; kilit sonradan KALKMIŞ
  hâlde (Y41-1 (d), bakım 41 kararı) kayıttan küçülme ödenmiş taksiti karttan çıkarabiliyor (k41-08 Toplam 0). Kâhin Y41-1 (d)'yi AYNEN
  tuttu (soru kapsamı dışı; öz testin Y40-3 değişmezi bu iki değeri 'değer ↔ değer' kabul eder). İki hâlin aynı olması isteniyorsa kullanıcıya
  sorulmalı (para kuralı — ders 43); kâhinde kodlanmadı.
Kullanıcıya sorulan şıklar (ana oturumun sorusu; örnek senin k41-08 senaryon): A — böyle kalsın: kilit VARKEN yazılmış iade, kilit sonradan KALKINCA kartı iade KAYDINA göre küçültür (Y41-1 (d);
örnekte Toplam 0, kart seçilmeden alınmış 300 avans); B — kilitsiz iadedeki gibi (KS41-3 = A): ödenmiş 300'lük taksit kartta kalır (Toplam 300, Ödenen 300). Avans 300 ve bakiye −300 iki
yolda da aynı.
YANIT: A.
KÂHİNE DÜŞEN: model ve beklentiler DEĞİŞMEZ (Y41-1 (d) AYNEN; k41-08 Toplam 0 AYNEN). Yalnız §55'e tek satır: iki hâlin (KS41-3 = A — kilitsiz yazılmış iade; Y41-1 (d) — kilitliyken yazılmış,
sonra kilidi kalkmış iade) FARKLI olması kullanıcı kararıdır (KS42-4 = A); öz testin bu iki değeri birbirine bağlayan bir değişmezi varsa bu kararla tutarlı olduğu yazılır. Bu madde için yeni
senaryo / mutant GEREKMEZ (476 ve 443 bakım 41 / 42'de zaten var — hâlâ öldüklerini TAM mutasyon gösterir).

## 2. ANA YANITTAN SONRA (süre hedefi içinde; kalmazsa raporun SONRAKİ SÜRÜME başlığına)
- G3 tam dökümü ve TAM mutasyon (yalnız UTC, parçalı; bakım 41'deki tamamlayıcı taramayla birlikte — her elle senaryo × beş kip; YAŞAYAN hükmü birleşik sonuçtan). Yalnız süre kalırsa
  KARARLAR'ın DENENMEYEN / BİLİNEN SINIRLAR'ı.

## 3. BU BAKIMA GİRMEYENLER
- Muhasebe kâhini (`test/bagimsiz/muhasebe/**`) — DEĞİŞMEZ ve okunmaz.
- Bakım 42 raporunun SONRAKİ SÜRÜME maddeleri (rastgele üreticiye 1.2 / 1.4 / 1.5 sınıfları; G3 döküm aracının TAP özeti) — programın davranışını değiştirmez → sonraki sürüm (kullanıcının 20.11
  'döngüye girme' kuralı). Rastgele üretici bu bakımda DEĞİŞMEZ.
- Bakım 41'in 1.3'ü (devirli dosya) — kapsam dışı AYNEN.

## 4. DİL
Yeni dil adımı ya da var olan adıma yeni alan EKLENMEZ. Eksik varsa: SUS + DENENMEYEN + raporda "SÜRÜCÜ İÇİN" satırı (adım adı, alanlar, anlamı, hangi kullanıcı işlemine denk geldiği —
programın ekranındaki adıyla). Var olan alanın anlamı değişiyorsa "SÜRÜCÜ İÇİN"de alan alan yazılır.
