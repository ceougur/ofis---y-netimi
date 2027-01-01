# 2.5.8 / GÖRÜNÜM TURU — 68 küçük satır (S-258-38)

İki ajan, dosyaları ayrı: `gorunum-rapor` (Pay 1) ve `gorunum-ekran` (Pay 2) · Dal: `ajan-258-<ad>` · Taban: EKRAN, RAPOR ve YETKİ birleştikten sonraki commit (ana oturum verir). Önce `ORTAK-KOD.md` okunur. Para çekirdeği DEĞİL. GÖÇ YOK.
Liste: `docs/devir/2.5.8-EKSIK-TARAMASI.md` bölüm 3 (aynı konu iki kaynaktan iki satır olabilir; bir kez yapılır). Kaynak notun yeri bölüm 8'dedir.

## Pay
- **Pay 1 (raporlar, muhasebe, çıktılar)**: T1-34, T1-56, T1-62, T2-29 / T3-17, T2-38 / T3-15, T2-39 / T3-16, T2-40 / T3-19, T2-42 / T3-23, T2-43 / T3-25, T2-44 / T3-26, T2-45 / T3-27, T2-48 / T3-30, T2-49 / T3-35, T2-57, T2-61, T2-62'nin fiş tablosu, T2-77, T4-27.
- **Pay 2 (öbür ekranlar ve mobil)**: kalanı.
  - 01.01.2027 11.20 TSİ: Pay 1 teslim edildi. Pay 2'nin 15 satırı öbür oturumda (`OBUR-OTURUM.md` BEŞİNCİ İŞ): T1-29, T1-32 (kart), T1-33, T1-36 (Görev Ata), T1-59, T2-50 / T3-36 (iki söz), T2-56 / T3-48 (köşe uyarısı), T2-78, T3-50 / T4-31 (zil, Hızlı Arama), T4-22, T4-24, T4-25, T4-28, T4-29, T4-35. Burada YAPILMAZ; satırların parantez dışında kalan parçaları Pay 2'dedir.
  - 01.01.2027 13.36 TSİ: o 15 satır teslim edildi (14'ü yapıldı; T4-24 bırakıldı, T4-22'nin personel parçası soruda). Yerleşim olan 12 satır daha öbür oturumda (`OBUR-OTURUM.md` ALTINCI İŞ): T1-32 (KDV Mahsup), S-258-80'in iki satırı, T1-36 (Kaydet ve Gönder), T1-37, T1-52, T2-50 / T3-36 (Tümü, Ofis Adı), T3-50 / T4-31 (kart alanları, 12 haneli toplam), T3-51, T3-64, T3-65, T3-66, T2-65 (telefon). Burada YAPILMAZ.
- Bu satırlar YAPILMAZ, başka pakettedir ya da düştü: T1-23, T1-24, T1-25, T2-76, T4-26.
- S-258-80'in iki satırı (KDV Mahsup Fişi penceresinde ay kutusu alttaki cümleye değiyor; 390 genişlikte fatura düzenlemede belge no sağdan kesiliyor) Pay 2'ye girer (yanıtı A). S-258-85'in satırları ana oturumdadır, yapılmaz.

## Her satır için
1. Önce bugünkü kodda ÜRETİN (ekran görüntüsü ya da sayı). Üretilemeyen satır "üretilemedi" yazılır, kod yazılmaz.
2. En küçük düzeltme. Şunlardan biri gerekiyorsa satır BIRAKILIR ve rapora nedeniyle yazılır (kullanıcıya listesi gösterilir): yeni kural ya da soru · tutar, sıra ya da bakiye hesabının değişmesi · veri düzeni · yeni düğme / ekran (T2-43'teki tek tık bağlantısı hariç) · bir günü aşan iş · başka paketin dosyasında aynı satır.
3. Rakam gösteren hiçbir yerde TUTAR değişmez; yalnız yazım, sıra ve görünüm. Önce / sonra aynı rapor aynı toplamı verir.
Aynı ekranın satırları tek commit'te; commit iletisinde satır numaraları.

## YANITLAR (ana oturum doldurdu)
- S-258-80 = A (01.01.2027) · İki küçük görünüm kusuru: "İkisi de bu sürümün görünüm düzeltmelerine eklensin."
- S-258-38 = A (öneri) · Görünüm küçükleri (68 satır): İkinci adımda elden geçsin; işi büyütenler bırakılır, size listesi yazılır.

## Bitti ölçüsü
- Rapor tablosu: satır · üretildi mi · ne yapıldı / neden bırakıldı · test ya da görüntü. Satır sayısı listeyle tutar.
- Davranışı değişen satırın testi (eski kodda kırmızı); yalnız yazı değişen satır için `yazim-duzeni` ve o yazıyı okuyan testler. 1366 × 768, 1920 × 1080 (%125) ve 390 × 844 görüntüleri BAKILARAK.
- DOKUNMADAN KAYDET testi yeşil; T1-22 ve T1-27 oraya satır olarak girer.
- Komşular: değişen dosyayı okuyan bütün testler (`taksit-yetkisi-258`, `rapor-*-258`, `sirket-kutusu-258` dahil); e2e senaryo-211, senaryo-215, senaryo-ana-ekran-256, senaryo-form-258, senaryo-kucuk-258, rapor senaryoları.
