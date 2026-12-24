# dk-s33-b — ana oturum 17:32 UTC 24.12.2026'da durdurdu (kullanıcı kararı: uç durum bilinen sınır); son iletisi YOK, aşağıdaki rapor TASLAĞI aynen

YÜKSEK / ORTA bulgu VAR (taslak — koşular sürüyor)

# dk-s33-b — S-255-33 ve S-255-32 düzeltmelerinin bağımsız dar kontrolü (fark 25a09cc5f..f1c49b805)

## Y1 — YÜKSEK (X4, X3): sonradan yazılan geriye tarihli tahsilat, kilitli Ocak'ın 128 / 120 sayısını değiştirir ve Mutabakat Testi kırmızı kalır
01.10.2026 Borç Yaz 500; 02.10 fatura A 1.000; 05.10 iade 400; 06.10 Şüpheliye Al 500; 14.01.2027 A'ya bağlı nakit 800; 20.01 kilit 31.12.2026; 05.02 kilit 31.01.2027; 20.02 Şüpheliden Çıkar (300);
22.02'de 10.02 tarihli bağsız nakit 200 → f1c49b805: 200 (alınır), Mutabakat Testi KIRMIZI (ledger:rule-diff, 14.01.2027 satırı). v2.5.4: 409, hiçbir şey yazılmaz. Ocak kilitli değilse kırmızı olmaz ama
31.01.2027 Mizanı kendiliğinden değişir: 128 300 → 500, 120 0 → −200. Şüpheliden Çıkar yerine Değersiz 300 ile de aynı.

## Y2 — YÜKSEK (X1, X4): 2.5.4'te temiz dosyada Değersiz satırı silinince kırmızı
Aynı başlangıç, 20.01 kilit; 06.02 Borç Yaz 1.000; 08.02 Değersiz 500 (2.5.4'te; temiz) → aynı dosya bu kodda açılır, kilit 31.01.2027, Değersiz silinir → 200, Mutabakat Testi KIRMIZI (ledger:rule-diff).

## O1 — ORTA (X3, S-255-33 = A): kilitten önce yazılmış bağlı çek / senedin tutarı kilitten sonra büyütülebiliyor
14.01 A'ya bağlı çek 300 → 20.01 kilit 31.12 → 22.01 çek 800 yapılır → bu kod 200 (bakiye 300, şüpheli 500 → 300); v2.5.4 409 "Tutarı 600,00 TL'ye indirin". Nakitte aynı düzeltme doğru reddediliyor. 800'lük çek 900'e de çıkarılabiliyor.

SÜREN KOŞU: l3 (üç sürümle yeniden üretim + devir), r2 (hedefli rastgele).
