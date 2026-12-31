# 2.5.8 / GÖRÜNÜM TURU — 68 küçük satır (S-258-38)

İki ajan, dosyaları ayrı: `gorunum-rapor` (Pay 1) ve `gorunum-ekran` (Pay 2) · Dal: `ajan-258-<ad>` · Taban: EKRAN, RAPOR ve YETKİ birleştikten sonraki commit (ana oturum verir). Önce `ORTAK-KOD.md` okunur. Para çekirdeği DEĞİL. GÖÇ YOK.
Liste: `docs/devir/2.5.8-EKSIK-TARAMASI.md` bölüm 3 (aynı konu iki kaynaktan iki satır olabilir; bir kez yapılır). Kaynak notun yeri bölüm 8'dedir.

## Pay
- **Pay 1 (raporlar, muhasebe, çıktılar)**: T1-34, T1-56, T1-62, T2-29 / T3-17, T2-38 / T3-15, T2-39 / T3-16, T2-40 / T3-19, T2-42 / T3-23, T2-43 / T3-25, T2-44 / T3-26, T2-45 / T3-27, T2-48 / T3-30, T2-49 / T3-35, T2-57, T2-61, T2-62'nin fiş tablosu, T2-77, T4-27.
- **Pay 2 (öbür ekranlar ve mobil)**: kalanı.
- Bu satırlar YAPILMAZ, başka pakettedir ya da düştü: T1-23, T1-24, T1-25, T2-76, T4-26.
- S-258-80'in iki satırı (KDV Mahsup Fişi penceresinde ay kutusu alttaki cümleye değiyor; 390 genişlikte fatura düzenlemede belge no sağdan kesiliyor) yalnız aşağıda yanıtı "A" yazıyorsa Pay 2'ye girer. S-258-85'in satırları ana oturumdadır, yapılmaz.

## Her satır için
1. Önce bugünkü kodda ÜRETİN (ekran görüntüsü ya da sayı). Üretilemeyen satır "üretilemedi" yazılır, kod yazılmaz.
2. En küçük düzeltme. Şunlardan biri gerekiyorsa satır BIRAKILIR ve rapora nedeniyle yazılır (kullanıcıya listesi gösterilir): yeni kural ya da soru · tutar, sıra ya da bakiye hesabının değişmesi · veri düzeni · yeni düğme / ekran (T2-43'teki tek tık bağlantısı hariç) · bir günü aşan iş · başka paketin dosyasında aynı satır.
3. Rakam gösteren hiçbir yerde TUTAR değişmez; yalnız yazım, sıra ve görünüm. Önce / sonra aynı rapor aynı toplamı verir.
Aynı ekranın satırları tek commit'te; commit iletisinde satır numaraları.

## YANITLAR (ana oturum doldurdu)
- S-258-80 = yanıt bekleniyor (ana oturum başlatmadan önce doldurur; yanıtsızsa iki satıra dokunulmaz).
- S-258-38 = A (öneri) · Görünüm küçükleri (68 satır): İkinci adımda elden geçsin; işi büyütenler bırakılır, size listesi yazılır.

## Bitti ölçüsü
- Rapor tablosu: satır · üretildi mi · ne yapıldı / neden bırakıldı · test ya da görüntü. Satır sayısı listeyle tutar.
- Davranışı değişen satırın testi (eski kodda kırmızı); yalnız yazı değişen satır için `yazim-duzeni` ve o yazıyı okuyan testler. 1366 × 768, 1920 × 1080 (%125) ve 390 × 844 görüntüleri BAKILARAK.
- DOKUNMADAN KAYDET testi yeşil; T1-22 ve T1-27 oraya satır olarak girer.
- Komşular: değişen dosyayı okuyan bütün testler (`taksit-yetkisi-258`, `rapor-*-258`, `sirket-kutusu-258` dahil); e2e senaryo-211, senaryo-215, senaryo-ana-ekran-256, senaryo-form-258, senaryo-kucuk-258, rapor senaryoları.
