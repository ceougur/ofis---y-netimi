# DAR KONTROL — Gider Ödemesi, ekran yarısı (fark t255-zemin..3b2a12b9a) — TASLAK
HÜKÜM: sürüyor (son satır yazılana kadar kesin değildir).

## (b) Senaryolar taklitsiz
- senaryo-gider-odemesi-255: çıkış 1; 72 geçti, 2 kaldı. Adım 12: SENARYO yanlış — `api.raw()` yanıtı `buffer` döner (test/helpers.mjs `raw`), senaryo `.body` okur → `pdfText(undefined)`;
  adım 11 bunun ardılı (hata, Vade Takip penceresini kapatır). Kendi düzeltilmiş kopyam ayrıca koşulur.
- Düzeltilmiş kopya (yalnız `.body` → `.buffer`, 2 satır): çıkış 0, 83 geçti, 0 kaldı. senaryo-alacak-nedeni-255: çıkış 0, 37 geçti.

## Bulgular (gerçek sunucuda üretildi; betikler dk-go-ekran/)
- B1 ORTA (E3): İşaretli ödemenin Düzelt'inde kutu kaldırılınca form HİÇBİR ŞEY söylemez (bilgi satırı boş); Kaydet 6.000'lik karşılığı siler, cari 6.000 borçlu olur. a-gun A2.
  hof-accounts.js mainLine `if (!data.expense) return "";`.
- B2 ORTA (E1): Geriye tarihli, işaretsiz ödemede iki satır birbirine ters: "Bu ödeme açık bir borcu kapatmıyor … verilen avans yazılır" + "Bu ödeme … açık borcundan başlayarak kapatır".
  Borç 3.000 (01.11), ödeme 3.000 (16.10): sonuç bakiye 0, takvimde avans yok → yeni satır yanlış. b-hiz B6.
- B3 (E4): Tamamı açık borcu kapatan işaretli ödemede karşılık satırı yokken silme sorusu "Gider karşılığı da birlikte silinir." der. a-gun A4.
- B4 DÜŞÜK (E3): Tutar açık borç payının altına inince satır "Ödemenin 3.000,00 TL'si açık borcu kapattı; kalan 0,00 TL" (ödeme 2.000). a-gun A4.
