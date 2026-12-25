# 2.5.5 — Çürütücü (gider / hatırlatma): iki bulgu

Program 8499a3f30, karşılaştırma v2.5.4 (git archive). Sahte saat 05.11.2026 (otomatik gönderim 08.10.2026). Kendi betiğim; bulguyu yazanın betiği açılmadı. Üç koşunun çıkış kodu 0.

| No | Bulgu | Hüküm |
|---|---|---|
| 1 | Kutusuz ödemeden SONRA para alındıysa sonradan işaretlemek gider 0 yazar | DOGRULANDI (belge + ekran cümlesi; hesap bilinçli kural) |
| 2 | Elle gönderimde ev sahibi seçili gelir, metin borç yazar | DOGRULANDI (belge) |

## 1
| Sıra (ödeme 20.000 / 30.09, tahsilat 50.000) | Gider | Bakiye |
|---|---|---|
| Baştan kutulu, para 10.10'da | 20.000 | −50.000 |
| Para 10.09'da, kutu sonradan (belgenin örneği) | 20.000 | −50.000 |
| Kutusuz, kutu para alınmadan işaretlendi, para 10.10'da | 20.000 | −50.000 |
| Kutusuz, para 10.10'da, sonra EKRANDAN Düzelt + kutu | 0 | −30.000 |
| Aynısı, tahsilat 8.000 | 12.000 | 0 |
| Aynısı, Karşılığını Yaz | 0 ("karşılığı girilmiş ya da ödeme kapanmış") | −30.000 |
| Çıkış yolu: ödemeyi sil, kutulu yeniden gir | 20.000 | −50.000 |

- Ekran: "Bu ödeme açık borcu kapatmış; gider karşılığı yazılmaz." Bildirim: "Hareket düzeltildi; açık borcu kapattı, gider karşılığı yazılmadı." Kapanan şey borç değil, sonradan alınan paradır.
- Belgenin cümlesi kendi örneğinde (para önce) doğru; sıra koşulu yazmıyor.
- Karar: hesap bilinçli. server/lib/expense-payment.mjs markableOf açıklaması; muhasebe modelinin gp10 senaryosu ("ödemeden sonra alınan para avansın geri gelmesidir, gider değil") aynı sayıyı bekliyor.
  Dayanağı kullanıcı sözü değil, BAŞ MİMAR YORUMU (iş listesi BM-255-ALINAN-PARA). S-255-37 = A'nın metni ("alınan, geri verilmemiş para açık borç sayılmaz; işaretlenirse tamamı gider") önce / sonra ayırmıyor.
- BİLİNEN SINIRLAR'da yok. v2.5.4'te kutu yok.

## 2
- Elle: alıcı listesinde Ahmet Yılmaz 9.000 Borçlu, işaretli, kutu "Yalnız Borçlu" açıkken de. Ödeme Hatırlatma (ilk şablon): "Sayın Ahmet Yılmaz, hesabınızda güncel borcunuz ₺9.000,00. Ödemeniz için teşekkür ederiz."
- Gecikmiş Borç şablonu artık gecikme cümlesi yazmıyor ("güncel borcunuz ₺9.000,00").
- Otomatik: Ahmet Yılmaz "Gecikmiş Borç Yok" ile elendi, 0 ileti; öbür müşteriye 1.
- v2.5.4: elle Ödeme Hatırlatma metni AYNI; Gecikmiş Borç metni "1 kalem (₺9.000,00) vadesi geçmiş ödemeniz bulunmaktadır" idi. Gerileme yok.
- Karar S-255-6 = A: "hatırlatmaya sayılmaz; cari kartındaki sayı değişmez". Elle metni anmıyor; belgedeki sonraki madde ("Elle gönderilen hazır metinler bakiyeye uyar") kısmen açıklıyor ama ev sahibini söylemiyor.

## Denenmeyen
Telefondaki Düzelt; devredilmiş dosyada 1. bulgu; elle gönderimde WhatsApp sekmesinin açılması (ön izleme ve "Gönderime Başla (2 Kişi)" okundu, basılmadı). Pencere Cari Listesi düğmesinden değil aynı işlevle açıldı.
