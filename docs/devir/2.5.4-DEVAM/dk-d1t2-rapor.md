# dk-d1t2 — 2.5.4 para turu D1, ikinci dar kontrol (TASLAK, 05:03 UTC)
Betikler: /root/destek-ortam/dk-d1t2/b (uret.mjs tohumlu senaryo, kos.mjs koşucu, hucre.mjs elle seçilmiş 105 müşteri, grup/tekil sürücü, kars.mjs karşılaştırma). Çıktılar ../c.
Ara sonuç: 84 elle seçilmiş müşteri (silme, düzeltme, fatura değiştirme, iade, Değersiz, Şüpheliden Çıkar, aynı gün, kuruş, eşit vade) devirli = devirsiz; ikinci yıl devri ve düzeltmeli Devri Yenile geçti. GERİLEME henüz yok.
- Avans (bağsız para faturadan ÖNCE) + sonra kesilmiş, vadesi önce fatura + şüpheli + açığı aşan bağ (AV / AW ailesi): devir duruyor; 2.5.3 de duruyor (bilinen sınıf).
- Bağı arşive dönen tahsilatın parası, bağsız paradan SONRA yazılmış ve vadesi önce gelen borca akıyor: Açık Faturalar / gecikmiş 100 TL kayıyor (YE5, YF2-YF4); 2.5.3'te de aynı.
SÜREN KOŞU: 253 (1000 tohumu), 2000-5000 tohumları, alışlı 70 müşteri, 2.5.3 dosyasının açılması, büyük dosya.
05:25 UTC — 1000 tohumu (80 müşteri): yenide duran 2 (2.5.3'te 16, ikisi dahil); 2.5.3'te geçip yenide duran YOK; devirsizden farklı müşteri yeni 14 / 2.5.3 34 (son okuma). 2.5.3 dosyası yeni kodda açılınca 68 müşteride yalnız
BORCY (Alacak Yaşlandırma + kısıtlı Nakit Akışı) ve IKIKAY4 (kısıtlı Nakit Akışı) değişti, ikisi de devirsize EŞİTLENDİ; yenileme sonrası geçti. Düzeltmeli yenileme (arşiv bağı yeniden sığıyor) devirsizle aynı. Geri Al + yeniden devir: 88 müşteri, sonuç aynı.
