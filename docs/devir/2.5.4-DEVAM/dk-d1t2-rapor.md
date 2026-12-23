GERİLEME / KARARA AYKIRI bulgu YOK (YÜKSEK 0, ORTA 0, DÜŞÜK 0).

# dk-d1t2: 2.5.4 para turu D1, ikinci dar kontrol
Kod: t254-d1t2 (71c647f21). Eski: t254-birlesik7 (312ca06dd). Karşılaştırma: 2.5.3 ve aynı verinin devirsiz ikizi. Hepsi gerçek programın API'sinden.
Karar ölçüsü (AYNEN): "devirli dosyanın borç sırası devirsiz dosyanınkiyle AYNIDIR".

## Sayılar
- Rastgele 400 müşteri (tohum 1000-5000, 80'er; son okuma):
  devri duran: yeni 3 (M1002, M1013, M3007), 2.5.3 85. 2.5.3'te GEÇİP yenide DURAN: 0. Üçünde de bağlı tahsilat 31.12 açığından fazla (bilinen sınıf); üçü 2.5.3'te ve eski kodda da duruyor.
- Yeni kodda devirsizden farklı kalanlar şu sınıflara iniyor: 31.12 açığından FAZLA bağlı tahsilat (bilinen); yalnız kısıtlı kullanıcının Nakit Akışı'nda faturasız alacağın günü;
  yalnız taksit kartının ödenen / şüpheli dağılımı (2.5.3'te denenen dördünde aynı değer); bir müşteride yalnız gün sayısı (M3063). Son ikisi aşağıda SONRAKİ SÜRÜME'de.
- Karşılaştırma aracının verdiği "gerileme adayı" 6 satır (M1019, M1046, M5002, M5021, M5042, M6020) tek tek okundu: gerileme değil (fazla bağlı tahsilat, kısıtlı gün ya da alışla netleşme).
- Alışlı 70 müşteri: duran 0. Yaşlandırma / bakiye / şüpheli kalan devirsizden farklı: yeni 1 (ilk) ve 6 (son), 2.5.3 20 ve 36; yalnız yenide farklı olan 0.
- Elle seçilmiş 84 müşteri (silme, düzeltme, iade, iptal, Değersiz, Şüpheliden Çıkar, çek, kuruş, eşit vade, aynı gün): fazla bağlı tahsilat dışında devirsizle aynı.
  2.5.3'te duran DZC, SILC, CEKKC, IKIKAY3 yenide geçiyor. İkinci yıl devri ve Devri Geri Al + yeniden devir de aynı sonuç (ikinci devirden sonraki yaş günleri dışında; bilinen).
- 2.5.3 ile devredilmiş dosya yeni kodda açıldı (68 elle seçilmiş müşteri; 64 rapor + sayfa ve cari kartları, 143 okuma). birlesik7'ye göre yalnız Alacak Yaşlandırma (BORCY) ve kısıtlı Nakit Akışı değişti; ikisi de devirsize yaklaştı.

## BAŞ MİMAR YORUMLARI
1. Doğru: 120 / 128 / bakiye devirsizle aynı. Sınırı: bağ arşive dönünce, bağsız paradan sonra yazılmış başka borç varsa fatura dağılımı kayıyor (YE5, YF2-YF4; 'fazla bağlı' sınıfının içinde, aşağıda soru).
2. Doğru: cari yeni yılda şüpheliye alınınca devir geçti, 128 eşit (SILC, DZC, CEKKC). Açığı aşan bağda (AV / AW ailesi) durabiliyor; bilinen sınıf.
3. Doğru (BORC hücreleri). İstisna BB3: tutar ve dilim doğru, gün 273 olması gerekirken 348; 2.5.3'te de aynı.
4. Doğru (BORCY; eski dosya açılınca da düzeliyor).
5. Doğru: tutarlar devirsizle aynı. Kısıtlı Nakit Akışı'nda faturasız alacağın günü bazı müşterilerde kayıyor, 2.5.3'te de var.
6. Doğru: 2.5.3 devirli dosyada (5) ve (4) dışında değişen sayı görülmedi.
7. Doğru: Devri Yenile, düzeltmeli yenileme ve ikinci yıl devri geçti. YD4 "Yeni Yıldaki Bağlı Kayıt Çakışıyor" iletisiyle açık Türkçe durdu.
8. Doğru: iki şüpheli kayıt ve eşit vade hücreleri eşit.

## KULLANICIYA SORULMALI
- Bağlı tahsilat faturanın 31.12 açığından fazlaysa ve bağsız paradan sonra yazılmış başka borç varsa dağılım devirsizden ayrılıyor. YF3: X 900, Y 600, 02.12'de bağsız 500, 05.12'de Z 300, şüpheli 600, 03.01'de X'e 500.
  Devirsiz: Y 500, Z 300, gecikmiş 300. Yeni: Y 600, Z 200, gecikmiş 200. 2.5.3: Y 600, Z 100, gecikmiş 200. Toplam borç (800) ve şüpheli (100) aynı. YF4'te 2.5.3 ve eski kod devri durduruyordu, yeni geçiyor.
  Öneri: uç durum böyle kalsın (BİLİNEN SINIR olarak yazılır). Seçenek: dağılım da devirsizle eşitlensin (yeni tur gerekir).

## SONRAKİ SÜRÜME (fark öncesinde de aynı)
- Kısıtlı Nakit Akışı günü: M1040 240 TL devirsizde 27.05.2026, devirlide 01.02.2027. Yer: server/lib/receivable-aging.mjs:72 ve 113-120 (`doubtfulInBalance` false iken kalem payı parçaları hareket sayılıyor). Öneri: o satırlar gün dayanağına da girmesin.
- BB3: borç 11.02 (vade 28.12) 300, borç 27.04 (vadesiz) 300, 10.06'da bağsız 200, şüpheli 400, 13.01'de bağsız 200. Vade Gecikme 273 yerine 348 gün; tutar 200, dilim aynı. Kodda yeri aranmadı.
- Taksit kartında ödenen / şüpheli dağılımı (M5000: kart 400, devirsizde ödenen 200, devirlide 0; 2.5.3'te de 0). Kodda yeri aranmadı.
- Şüphelisiz müşteride kapalı faturaya devirden sonra yazılan 99 TL iade Açık Faturalar'da kalıyor (M3058; 2.5.3'te de).

## DOĞRULANMADI
- İkinci devirden sonra fatura adının "Borç Yaz" görünmesi: eski kodda ve 2.5.3'te de görüldü, nedeni araştırılmadı.
- M4008, M4023'ün kart dağılımı 2.5.3'te okunamadı (devir orada duruyor); birlesik7'de yeniyle aynı.

## DENENMEYEN
- Ekran (tarayıcı), PDF ve Excel çıktısı; Windows; 5.000 carilik büyük dosya; düzeltmeli Devri Yenile'nin 2.5.3 karşılığı; alışlı müşterilerde fark tutarları tek tek okunmadı.
- Hız ölçümü. Yalnız 300 müşterilik küçük dosyada birer koşu yapıldı: devir 2.124 ms (2.5.3), 2.475 ms (yeni); yaşlandırma 190-216 / 237-387 ms. Yük denetlenmedi, ölçüm sayılmaz.

## Yeniden üretim
Betikler docs/devir/2.5.4-DEVAM/dk-d1t2-betik/ (yollar /root/destek-ortam/dk-d1t2/b'ye göre yazılı; çıktılar /root/destek-ortam/dk-d1t2/c).
`node kos.mjs <kök> <çıktı.json> on,devir,ilk,son,oku <tohum> 80`; devirsiz ikiz `on,ilk,son,oku`; karşılaştırma `node ger.mjs <devirsiz> <yeni> <2.5.3>`; müşteri `node gos.mjs M1040 son ad=<dosya>`.
