# `para` paketi — not
Koşu kökü son3 (1b62dd023), `--bugun`, hepsi çıkış 0: kabul-d1 59 hücre (20 / 39), kabul-d1-yenile 8 (3 / 5), kabul-p1 74 (57 / 17), kabul-d4 39 (21 / 18), kabul-d4-ekran 17 (10 / 7); hata 0. Betikler `ortak.mjs`'e bağlı.
kabul-d1-yenile düzeltilmiş kodda `ESKI=<son3>` ile koşulur (devri eski kod yapar); ESKI verilmezse N0 hücresi düzeltilmiş kodda tutmaz.
DENEME YAMALARI (`deneme/yama-d1|d5|p1|d4.py`, yalnız kendi kopyamda, dördü birlikte): beş betikte 197 / 197 hücre yeşil. 215 komşu test dosyasında 2.020 test: 1.992 geçti, 13 atlandı, 15 kırmızı satır — hepsi iki dosyada, beklentisi değişecek alan / kimlik biçimi (devir-p4a-yaslandirma-253, g1-tahsilat-siniri-253). Ayrı koşuda whatsapp-onizleme-olcek-248'de 1 (alan listesi).

## Dişi (kopyada bozma → bugün yeşil olup kırmızıya dönen hücreler)
1. Yaşlandırma kalıbında `k` parçası düşürüldü → S1c, S2c, S3c, S4c, S6c, S8c, S9c, S9bc, S10c, S14c (yalnız `t.`'yi düşüren bozma YAKALANMADI — kart kapsamı var olan testlerde).
2. `trimCovers` boş döndü → T7a. İlk yazımda bu bozma neredeyse bütün P1 hücrelerini geçiyordu; T7 bunun için eklendi.
3. Kilit geçişinde kayıt anı eşitliği hep doğru → K1a, K1b, K1d, K5a, K5b, K5d.
4. Formun sınır okuyucusu yanlış ada bağlandı → E8, E12, E13, E14, E15.
5. Devir bağının türü ters çevrildi → G4.

## Çelişkiler ve seçimim
- D1: tasarım (grup + başvuru) ↔ çürütme (üç yolu bozar). Üçüncü yol seçildi: 0 tutarlı kalem + `i.<fatura>` eki + kuyrukta birleştirme. Tasarımın reddettiği "parçayı kaleme katma" yalnız kuyruk girdisinde yapılır; ilk hâli P345e matrisinde M44 / M46 / M48'i bozdu, kalem parçanın yerine alınınca yeşil.
- D5: tasarım A (boş başlat) ↔ çürütmenin dar adayı → dar aday. Tasarımın "kart toplamı / kalanı değişmez" cümlesi yanlış: daha eski başka borçta Kalan değişir (K6: 500 → 600, K7: 500 → 800).
- D4 not metni: Seçenek 2 (yalnız avans). Avans ölçüsü net fark (çürütme). Tasarımın 17. hücresi alınmadı (beklenen programın çıktısı).
- S-254-D1 cümlesindeki yer: ekranda bölüm "Yıl Sonu Devri" → cümle "Yönetim › Yıl Sonu Devri › Devri Yenile".

## BAŞ MİMAR KARARI GEREKİYOR
1. D1'in biçimi: (a) 0 tutarlı kalem — ÖNERİ, koşuldu; (b) grup + başvuru — çürütmenin üç kusuru ayrıca kapatılmalı.
2. P1: ikinci olaydan sonra KİLİTLİ kartın Toplam'ı 600 yerine 900 kalır (Kalan 600 aynı, Gecikmiş 300 → 0). ÖNERİ: kabul (KS42-1 = A).
3. D4: netleşmede söz "carinin alacağıyla kapalı görünüyor". ÖNERİ: kabul. Not metnine iade payı eklenmez.
4. D1b yazma tarafında (plan "mümkünse okuma" diyordu). ÖNERİ: yazma; eski devirler Devri Yenile ile düzelir.

## KULLANICIYA SORULMALI
1. İki Mevcut Borç kartı + kilitliyken iki iade + kart seçilmeden 100 tahsilat, sonra kilit kalkar: toplam 1.100 doğru; 100 hangi karttan düşsün? (A) hiç kilitsizdeki gibi yeni karttan (600 + 500), (B) uç durum böyle kalsın — eski karttan (500 + 600), BİLİNEN SINIR. ÖNERİ: B.
2. Aynı faturaya kilitliyken iki kez 300 iade, sonra kilit kalkar: kalan 300'lük taksit 01.03'te kalıyor, hiç kilitsizde 01.04 (15.03'te Gecikmiş 300 ↔ 0; bugün de böyle). (A) kilitsizle aynı yapılsın, (B) uç durum böyle kalsın (BİLİNEN SINIR). ÖNERİ: B; istenirse 2.5.5.

## DENENMEYEN
- D1b düzeltmesi yazılıp denenmedi; hazır ölçümü D1 yamalı kopyada da bugünkü farkları verdi (V1, V2, V5 aynı). Alış tarafı (alıştan iade, alış faturası devri) ayrıca ölçülmedi.
- Açık Faturalar cümlesinin ekranda / PDF / Excel'de görünmesi, seçicinin ekranı, zil / Vade Takip'ten önerilen tutarın kırpılması, mobil; Yenile'de kalemden şüpheliye kayan pay (yanlış çakışma).
- Hız / büyük veri, tam npm test, mutabakat ve güvenilirlik koşuları, kâhin; gerçek 2.5.2 koduyla yapılmış devir (son adayın koduyla yapıldı); ikinci devir yalnız deneme betiğiyle görüldü, kabul hücresi yok.
SONRAKİ SÜRÜME: ikinci devirde fatura no yerine "Borç Yaz" görünmesi (şüphelisiz faturada da bugün böyle).
