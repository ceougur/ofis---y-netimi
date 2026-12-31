# Teklif / sipariş kâhini: kural dizini, yorumlar, sorular

Kaynak yalnız `docs/devir/2.5.8-GOREVLER/T2-teklif-kahin-girdi.md` (G + satır). Programın kodu, öbür testler ve öbür belgeler görülmedi; yalnız biçim için `test/bagimsiz/cari/uretici.py` ve `oz-test.py`'nin
ilk satırlarına bakıldı.

## Kural dizini
| Kural | Girdi | Özet | Senaryo |
|---|---|---|---|
| K1.1 | G8 | Alıcısı yazılmış teklif cari açmaz | e01 |
| K1.2 | G9 | Doğrudan siparişte cari zorunlu, var olan caridir | e05 |
| K1.3 | G10 | Teklif / sipariş cari borcunu değiştirmez | e01 e05 |
| K2.1 | G15 | Geçerlilik gününün kendisi geçerli; Süresi Doldu; onaysız kabul red | e01 |
| K2.2 | G16 | Ret, ret geri alma, reddedilmişte kapalı işler | e02 |
| K2.3 | G17 | Siparişe dönmüş teklif kilitli; Siparişi Yok; yeniden kabul | e03 |
| K2.4 | G18 | Kabulde azaltma, artırma reddi, boş kabul reddi, teklifin aslı | e04 |
| K3.1 K3.2 | G21 | Faturalanan, kalan, eksi kalan 0 | e06 e07 e18 |
| K3.3 | G22 | Taslak ayrı sayılır | e08 e29 |
| K3.4 | G23 | İptal / silme / geri yükleme | e11 |
| K3.5 | G24 | Fatura düzenleme, satır silme, bağsız satır | e09 e10 |
| K3.6 | G25 | İade kalanı değiştirmez | e12 |
| K3.7 K3.8 | G26 | Kopya ve tekrar; ürün / birim değişince kopma | e13 e10 |
| K3.9 | G27–29 | Fazla sorusu: fatura ve taslak | e06 e07 e08 |
| K3.10 | G30 | Düzenlemede yalnız artan satır | e09 |
| K3.11 | G31 | Geri yüklemede fazla sorusu | e11 e15 |
| K3.12 | G32 | Tek sipariş, aynı satır toplanır, cari değişmez | e07 e09 |
| K4.1 K4.2 K4.3 | G35 | Durumlar, Kalanı Kapat, Yeniden Aç | e06 e07 e14 e15 |
| K4.4 | G36 | Kapatılmış siparişte neler yapılır | e14 e15 |
| K4.5 | G37 | Sipariş düzenleme sınırları | e16 |
| K4.6 | G38 | Sipariş silme / geri yükleme | e03 e17 |
| K4.7 | G39 | Siparişte miktarı | e14 e18 |
| K5.1–K5.4 | G42 | Numara: belge yılı, silinen, geri gelen, tarih düzeltme | e19 e03 |
| K6.1 | G45 | Yıl sonu, devirsiz ikiz | e20, rastgele |
| K6.2 | G46 | Yenileme çalışması | e20, rastgele |
| K7.1 | G50 | Kapora cari alacağıdır | e21 |
| K7.2 K7.3 | G51 | Paranın sırası; açılmama; aynı gün; geriye dönük | e22 e24 e28 |
| K7.4 | G52 | Seçimin geliş değeri | e21 |
| K7.5 | G53–54 | Taksitlenecek tutar | e21 e26 |
| K7.6 | G55 | Düşen avans | e21–e26 |
| K7.7 | G56 | Düşen kısmın vadesi fatura günü | e23 e25 e29 |
| K7.8 | G57 | Taksit yoksa kart yok; bölme | e23 e27 |
| K7.9 | G58 | Fatura sonradan değişirse | e25 e29 |
| K7.10 | G59 | Cari borcu = borç − tahsilat | bütün kapora senaryoları |
Örnek tablosu: G64 e21 · G65 e21 · G66, G67 e22 · G68 e23 · G69 e24 · G70 e25.

## Yorumlar (girdiden çıkarıldı, ayrıca yazılı değil; ana oturum onaylamalı)
- Y1 Bağlı satırlarının hepsi silinen ya da kopan fatura artık siparişin faturası değildir: sipariş Açık'a döner (e10).
- Y2 Taslak her kaydedilişinde G29'daki soruya girer; miktarı artmasa da. "Yalnız artan satır" istisnası G30'da kaydedilmiş fatura için yazılı.
- Y3 Reddedilen olay numara harcamaz.
- Y4 Sipariş silinip geri yüklenince kapalıysa kapalı döner. İptal Edildi durumundaki sipariş silinebilir.
- Y5 Süresi dolmuş teklif düzenlenir, silinir, reddedilir (G15'te Bekliyor'un görünüşüdür).
- Y6 Siparişten faturada siparişinkinden başka cari seçilemez (G32'nin yazılışa uygulanması).
- Y7 Taslağın düşen avansı taslak yazılırken değil faturaya çevrilirken, taslağın kendi tarihiyle bulunur.
- Y8 İptal edilen / silinen fatura para hesabında hiç yokmuş gibidir; bağsız tahsilat sıraya göre öbür borçlara gider ya da avans olur.
- Y9 İptal edilmiş faturanın kopyası da yeni fatura gibi fazla sorusuna ve kapalı sipariş yasağına girer.
- Y10 Fatura ile aynı gün alınan para, o gün yazılış sırasına bakılmadan faturaya da gider (G51 "borç önce sayılır"): önce eski kartı kapatmış görünen para, aynı gün kesilen fatura vadesi önce olduğu için faturaya kayar (e24 M3).
- Y11 Yenileme çalışmasında "yazılmaz": yeni teklif, yeni sipariş, kabul, siparişten fatura / taslak, taslağı kaydetme.

## SORU listesi (model bu durumlarda SUSAR)
1. G17: Siparişi silinmiş ("Kabul Edildi, Siparişi Yok") teklif düzenlenebilir, silinebilir, reddedilebilir mi; geçerliliği geçmişse yeniden kabulde süre sorusu gelir mi?
2. G16: Reddedilmiş teklif silinebilir mi? (Yalnız kabul ve değiştirme yasak yazılı.)
3. G15: Geçerlilik bugüne göre mi, siparişe yazılan tarihe göre mi denetlenir? (Bugün 12.10, geçerlilik 10.10, sipariş tarihi 09.10.)
4. G37: "Açık sipariş düzenlenebilir": Tamamlandı durumundaki sipariş düzenlenip miktarı artırılabilir mi (100 → 120, Kısmen'e döner)?
5. G37–38: Yalnız iptal edilmiş / silinmiş faturada geçen sipariş satırı silinebilir mi, silindiyse o fatura geri yüklenince ne olur? Faturada geçen sipariş satırının ürünü / birimi değiştirilebilir mi?
6. G37: 100'lük satırdan onayla 120 faturalandı. Başka satır düzenlenirken bu satır 100 kalabilir mi, yoksa 120'ye çıkarmadan kaydedilmez mi?
7. G23, G26: İptal edilmiş fatura düzenlenebilir, silinebilir mi? Tekrarlatılırsa bağ taşır mı? Siparişi silinmişse ya da siparişin carisi sonradan değişmişse kopyası ne olur? Taslak iptal edilebilir mi?
8. G36, G31: Kapatılmış siparişin duran taslağı düzenlenebilir, silinebilir, geri yüklenebilir mi? Silinmiş taslak geri yüklenirken fazla sorusu taslak kuralıyla mı gelir?
9. G51, G57: (a) Vadesi de belge tarihi de aynı iki borçtan hangisi önce kapanır? (b) Eşit taksit payı aşağı mı en yakına mı yuvarlanır (100,00 ÷ 6: 16,66 × 5 + 16,70 mi, 16,67 × 5 + 16,65 mi)? (c) İlk vade ayın
   29–31'iyse kısa ayda ve sonrasında gün ne olur?
10. G24, G32: Kaydedilmiş faturaya sonradan siparişin başka satırı (ya da koparılmış satırı) bağlı olarak eklenebilir mi?
11. G45–46: Devirden sonra geçen yılın faturası, taslağı ya da tahsilatı yenileme çalışması dışında değiştirilmek istenirse red mi? Geçen yıldan kalan taslak yeni yılda faturaya çevrilebilir mi?
12. G46: Yenileme çalışmasında teklif / sipariş düzenleme, silme, ret, kapatma da kapalı mı? Fatura düzenleme, silme, geri yükleme ve siparişsiz fatura?
13. G58: Yalnız fatura tarihi (ya da siparişsiz faturanın carisi) değişirse, ve silinen fatura araya başka kayıt girdikten sonra geri yüklenirse düşen avans eski hâliyle mi kalır, yeniden mi bulunur? (Yalnız iki okuma ayrı sayı
    veriyorsa susar.)
14. G23, G54: Peşin alınmış fatura iptal edilir ya da silinirse peşin para müşterinin alacağı olarak mı kalır, faturayla birlikte mi gider?

## Kapsam dışı (girdi)
Kalemden toplama kuruş hesabı (G12); iade, değersiz alacak, çek / senet, karttan alınan tahsilat, taksitleri elle değiştirilmiş kart (G49): iade girilen carinin borcu ve taksitleri `null` olur, siparişi karşılaştırılır.
Stok miktarı, Kasa, KDV, defter: model yalnız "teklif ve sipariş cari borcunu değiştirmez" der; ötekilerin değişmediğini koşucu ayrıca okumalıdır.
Bu öz testte devirli dizi ile devirsiz ikizi modelde yapı gereği aynıdır (model tek kayıt tutar); asıl kanıt iki dizinin PROGRAMDA yürütülmesidir (`uretici.py --devirsiz`).
