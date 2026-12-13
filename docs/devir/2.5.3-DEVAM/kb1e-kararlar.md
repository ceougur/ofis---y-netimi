# CARİ KÂHİNİ BAKIMI 45 — KARAR GİRDİSİ (2.5.3; bakım 44'ün sorusu KS44-1'in yanıtı; ana oturum yazdı, 13.12.2026)

Bu dosya bu bakımın TEK yeni karar kaynağıdır (CLAUDE.md ders 5, 40, 43). Önceki kararlar YALNIZ kâhinin kendi belgelerinden okunur (`test/bagimsiz/cari/KARARLAR.md` — son bakım 44 = §56).
OKUMA KURALI (bağlayıcı): §1'deki soru metni SENİN bakım 44 raporundan AYNEN alınmıştır (içindeki senaryo ve kural adları senin belgelerine işaret eder). Seçilmeyen şıkkın cümlesi
kural kaynağı DEĞİLDİR; kural, seçilen şıkkın kendi cümlesidir. "KÂHİNE DÜŞEN" satırı ana oturumun kısa yorumudur — seçilen şıkkın cümlesiyle çelişirse ŞIKKIN cümlesi geçer, farkı raporda
yaz. Kararın kendi örnek sayılarını ELLE yeniden hesaplarsın; tutmazsa kuralın metnine göre hesapladığını yaz, farkı raporda göster. Bir kuralın iki okuması çıkarsa KODLAMA — raporda
"KULLANICIYA SORULMALI" (o alanlarda SUS). Konusu modelde ya da dilde HİÇ olmayan madde yalnız belgene yazılır (DENENMEYEN, nedeniyle).

## 0. Yanıtın dayanağı (kullanıcının kendi iletisi, AYNEN)
- 13.12.2026, AYNEN: "Öenirini uygula" — KS44-1 = A (bakım 44 raporunun KULLANICIYA SORULMALI bölümündeki tek soru; ÖNERİ).

## 1. Soru metni (senin raporundan AYNEN), yanıt, KÂHİNE DÜŞEN

### 1.1 KS44-1 = A
1. **KS44-1 (uç) — sınıfı bitmiş, yeniden açık kartın 'Tahsil Edilen' göstergesi.** Durum: kapsayan Mevcut Borç kartının kilitli iadeli sınıfında 'Fazlasını Avans Yaz'lı aşan tahsilat (karta 600, avans 100), sonra iade İPTAL edilir; kart yeniden açık. Örnek (k44-01): kart 900, iade 300, borç D 150, 700 'Fazlasını Avans Yaz', iade iptal.
   - A) 700 — karttan alınan paranın tamamı (1.1'in sayısı sürer).
   - B) 600 — karta bağlanan kısım (kart artık 'Fazlasını Avans Yaz' adımıyla kapanmış değil; 'Tahsil Edilen' + Kalan = Toplam).
   - C) Uç durum böyle kalsın (BİLİNEN SINIR) — kâhin susar.
   Bakiye 350, Kalan 300, taksit Ödenen 300 / 300 / 0, gecikmiş 50 üç seçenekte AYNI; ayrışan yalnız 'Tahsil Edilen'. ÖNERİ: A (1.1 ve S154 B ile aynı gösterim: "karttan alınan paranın tamamı"). Yaygın programlarda nasıl: okunmadı.
YANIT: A (öneri).
KÂHİNE DÜŞEN: sınıfı bitmiş (iade iptal edilmiş), yeniden açık kalan kartta 'Tahsil Edilen' göstergesi KARTTAN ALINAN PARANIN TAMAMIDIR (örnekte 700) — bakım 44'teki 1.1 ve S154 B
gösterimiyle aynı ilke; sınıfın bitmesi bu göstergeyi küçültmez. Bu alandaki SUS KALKAR (k44-01'deki 'Tahsil Edilen' anahtarı ve aynı alt hâldeki anahtarlar DEĞERLE). Bakiye, Kalan, taksit
Ödenen'i, gecikmiş bakım 44'teki gibi DEĞİŞMEZ. Ayırt edici (ders 59): B'yi uygulayan yanlış kod 600 gösterir; ayrışan YALNIZ bu gösterge olduğundan senaryo bu sütunu ayrıca denetlemeli.

## 2. ANA YANITTAN SONRA (süre hedefi içinde; kalmazsa raporun SONRAKİ SÜRÜME başlığına)
- G3 tam dökümü ve TAM mutasyon (yalnız UTC, parçalı; tamamlayıcı tarama dahil — her elle senaryo × beş kip; YAŞAYAN hükmü birleşik sonuçtan).

## 3. BU BAKIMA GİRMEYENLER
- Muhasebe kâhini (`test/bagimsiz/muhasebe/**`) — DEĞİŞMEZ ve okunmaz.
- Bakım 44 raporunun SONRAKİ SÜRÜME maddeleri (rastgele üreticiye yeni sınıflar; G3 döküm aracının TAP özeti) — programın davranışını değiştirmez → sonraki sürüm. Rastgele üretici bu bakımda DEĞİŞMEZ.
- Bakım 41'in 1.3'ü (devirli dosya) — kapsam dışı AYNEN.

## 4. DİL
Yeni dil adımı ya da var olan adıma yeni alan EKLENMEZ. Eksik varsa: SUS + DENENMEYEN + raporda "SÜRÜCÜ İÇİN" satırı (adım adı, alanlar, anlamı, hangi kullanıcı işlemine denk geldiği —
programın ekranındaki adıyla). Var olan alanın anlamı değişiyorsa "SÜRÜCÜ İÇİN"de alan alan yazılır.
