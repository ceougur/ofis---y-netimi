# İddia sınaması — gider (§1, §7, BİLİNEN SINIRLAR 169–180) · aday 8499a3f30

ARA RAPOR (ekran iddiaları sürüyor). SÜREN KOŞU: yok. Betikler ve ham çıktılar /root/destek-ortam/iddia-255/gider/ (a, b, c, d, g, h).

## Bulgular (API ile üretildi)
1. YANILTICI · satır 180: "Sadece Bakiyeyi Aktar" sınırı 2.5.4 ile "Borç ve Alacakları Aktar" seçilerek devredilmiş dosyada da var (6.000 iade borcu, 10.000 Gider Ödemesi → gider 10.000,
   bakiye −6.000; 2.5.5 devrinde 4.000 / 0). Yazılan çıkış yolu işliyor; Devri Yenile de düzeltiyor.
2. YANILTICI · satır 21–24: kutuyu sonradan işaretlemek, ödemeden SONRA o kişiden para alındıysa aynı sonucu vermiyor (30.09 maaş 20.000 kutusuz, 10.10 tahsilat 50.000, 30.09 ödemesine
   kutu → gider 0, bakiye −30.000; baştan işaretli 20.000 / −50.000).
3. YANLIS · satır 171: 2.5.5'in "Borç ve Alacakları Aktar" devrinde kutusuz ödeme devredilmemiş dosyadaki gibi en eskiyi kapatıyor; anlatılan sıra yalnız 2.5.4 devrinde ve "Sadece Bakiyeyi Aktar"da.
4. YANILTICI · satır 21: satışın tahsilatı hesaba giriyor (5.000 satış, 8.000 alış, 5.000 tahsilat, 10.000 ödeme → gider 2.000).
