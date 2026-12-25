YÜKSEK / ORTA VAR (2) — YÜKSEK yok, ORTA 2; ikisi de 2.5.4'te var, bu sürüm getirmedi. Defter, bakiye, stok, taksit ve devrin açılış sayıları doğru.

# s10 para2 — mali müşavir gözü, 2.5.5 son aday (t255-aday = yerel aday)

## BULGULAR
### B1 · ORTA · Banka ve Kasa › Vergi Ödemesi · devirden sonra geçen yılın vergi borcu 0,00 görünüyor
- Adımlar: 2026'da KDV'li satışlar, Ocak–Aralık KDV Mahsup Fişleri (ödenecek toplam 2.347,55), Nisan'da bankadan 161,15, Mayıs'ta kasadan 200 (+5 gecikme) ödendi → 360 = 1.986,40.
  05.01.2027 Yıl Sonu Devri (Borç ve Alacakları Aktar). Banka › Ziraat Ana › + Vergi Ödemesi › 28.01.2027 › KDV › 1.986,40.
- Beklenen (devredilmemiş ikizde böyle): kayıt sorusuz. Görülen: "Ödenecek vergi (360) toplamı ₺0,00", "KDV (Ödenecek ₺0,00)"; kaydederken "Ödenecek Vergiyi Aşıyor … Tahakkuk programa
  girilmemiş olabilir … Yine de kaydedilsin mi?". Aynı dosyanın Mizan'ında 360 = 1.986,40 Alacak. Resim: b1-vergi-odemesi.jpg
- Muhtasar da öyle: 10.12.2026 kira faturası 10.000, stopaj %20 → 360 = 2.000; devirden sonra 26.01.2027 Kasa › Vergi Ödemesi › Muhtasar 2.000: "Ödenecek ₺0,00", aynı soru.
- Yine de Kaydet'ten sonra Mizan 360 = 0 (doğru), form −₺1.986,40 yazar ve yıl boyu düzelmez: 05.01.2028'de Mizan 360 = 825,00 Alacak iken form −₺1.161,40 (ikizde ₺825,00).
  Resim: b1b-yil-sonunda-eksi.jpg
- 2.5.4'te: yayında da var (2.5.4 ile kurulup devredilen dosyada aynı 0,00 ve aynı soru). 2.5.4 devri 2.5.5'te Devri Yenile ile yenilenince de sürüyor (1.841,40). Şubat'ta yapılan geç devirde de var.
- Sıklık: Aralık KDV'si ya da muhtasarı çıkan her devirli şirkette her Ocak; ilk ödemeden sonra formdaki tutar yıl boyu yanlış. Etkisi: kullanıcı doğru tutarı girerken durdurulur;
  Vazgeç derse ödeme deftere girmez, banka ile program ayrışır.
- En küçük öneri: formdaki bakiye, devir açılışının 360 satırını (KDV / muhtasar türüyle) da saysın.

### B2 · ORTA · Cari kartı › Şüpheli Alacak ve Raporlar › Şüpheli Alacaklar · geçen yılın Değersiz Alacak'ı devirden sonra "Tahsil Edilen" oluyor
- Adımlar: müşteriye 31.12.2026 satış 3.000 + %20 = 3.600; Şüpheli Alacağa Al 3.000 (Dava), Karşılık Ayır 1.000, Değersiz Alacak Yaz 500 (KDV payı 83,33 — elle 500 / 3.600 × 600). 05.01.2027 devir;
  28.01.2027 tahsilat 700.
- Beklenen (ikiz): Tahsil Edilen 700 · Değersiz 500 · Kalan 1.800. Görülen: 1.200 · 0 · 1.800; rapor TOPLAM'ı 1.900 / 0 (doğrusu 1.400 / 500). Bakiye, Kalan, Mizan 128 / 129 ve kalanın KDV payı (300,00) doğru.
  Resim: b2-degersiz-tahsil-gorunuyor.jpg
- 2.5.4'te: yayında da var (3.600 / 3.000 / 500 ile yeniden üretildi). 2.5.5'te ikinci şirketin Şubat'taki devrinde de aynı.
- Sıklık: çok seyrek (kaydın bir kısmı değersiz yazılıp kalanı devredilince). Etkisi: zarar yazılan alacak "tahsil edilmiş" okunur; müşavirin değersiz alacak / KDV izlemesi yanlış sayıya dayanır.
- En küçük öneri: devir, şüpheli kaydın önceki azalışını tahsilat / değersiz / çıkarılan diye ayrı taşısın.

## §10 SATIRLARI
Veri: 22 cari, 2 banka hesabı, kart, kredi, POS (tek %2, 3 taksit %5), 2–3 ürün; şirket 001 devredildi, 002 devredilmemiş ikiz. Karşılaştırma: 20–32 rapor, satır satır.
| Satır | Yürünen | Elle hesap ↔ ekran | Dokunmadan kaydet |
|---|---|---|---|
| 6 Kasa ve banka | Açılış, giriş / çıkış, virman (iki yön), masraf, faiz (stopajlı), diğer gelir / gider, transfer (ücretli), kart borcu, kredi kullanımı + 2 taksit, planlı işlem (31 → 28 → 31), ters kayıt, POS geçişi, POS iptal ve iadesi | Ziraat 92.759,00 · yıl sonu Mizan 100 = 20.663,67 · 102 = 137.557,91 · 108 = 1.045 · 300 = 50.000 · 309 = 40 · 653 = 86,94 · 780 = 1.750 — hepsi tutuyor. Ekstre içe aktarma ekranı programda yok | Kasa tahsilat / ödeme / açılış / iki virman, hesap, hesap açılışı, kart, POS, 5 banka işlemi (Düzelt): değişen yok |
| 7 Stok | Ürün, açılış, alış, satış, iade, sayım eksiği / fazlası, eksi stok sorusu (−5), üç ödeme yolu (yalnız miktar, nakit, açık hesap), alış fiyatı 42 → 45 | Maliyet 2.580,03 → 2.730,03; 153 = 5.624,50 → 3.044,47 — tutuyor. Eksi stok 0 TL ile devrediyor (ön denetim söylüyor) | Ürün kartı, giriş, çıkış: değişen yok |
| 8 Raporlar | 20 raporun ekran = PDF = Excel'i; toplamı olan bütün raporlarda satırlar = toplam (47'si doğrudan; Cari Mizanı, Cari Listesi ve Gelir Tablosu'nda alacaklı / ara satır işaretiyle); Büyük Defter kapanışı = Mizan (28 hesap, iki dönem); Birleşik Rapor, Vade Takip, Nakit Akış | Aktif = Pasif 179.719,45; dönem zararı 26.529,30 elle hesapla aynı; Şubat faturasının Aralık iptali iki ayda da doğru | — |
| 9 (yalnız tutar) | 6 müşteride Ödeme Hatırlatma ve elle ekstre / mesaj metni (kısmi, taksitli, şüpheli, avans, iadeli, tedarikçi) | 866,67 / 149,50 / 540,00 ve bakiyeler doğru; avanslı, şüpheli ve tedarikçi hatırlatmada eleniyor | — |
| 10 Kilit | 30.11 kilidi; 15 tür kayıt / düzeltme / silme denemesi (API'den) | Hepsi reddedildi, ileti yol gösteriyor; kilit öncesi = kilitli = kilitsiz | — |
| 10 Yedek | Yedek → düzeltme, silme, 3 çek, fiyat ve stok değişikliği (10'dan çok işlem) → Geri Yükle → yeniden çalış | 20 rapor yedek anıyla birebir | — |
| 10 Devir | 2026 devri (3 veri), 2.5.4 devri + 2.5.5'te Devri Yenile, geç Aralık faturası, Ocak–Şubat işleri (çek tahsil, taksite sayılmış ve ciro çekin karşılıksızı, iade, avans, gider ödemesi), Devri Geri Al, ikinci yıl devri (zararlı ve müşavir fişli kârlı), 2027 Devri Yenile, 5 devir açılışını değiştirme denemesi | Açılış = kapanış farkı 0,00; ikizle bakiye, Gecikmiş, taksit satırları aynı; Geri Al = devir öncesi; 570.2026 = 8.660,70, 580.2026 = 26.529,30, 591 = 27.602,40 elle hesapla aynı; açılış satırları değişmiyor | — |
| Ek | Cari tahsilat (nakit, POS), gider ödemesi, borç / alacak yaz, cari kartı, taksit, taksit tahsilatı, taksit kartı, 7 çek, 8 fatura (peşin 4 yollu dahil; tahsilatlı taksitli fatura düzenlemeye kapalı, nedeni yazıyor); 8 hareketi sil + Silinenler'den geri yükle | Geri yükleme sonrası 20 rapor aynı | Hepsinde değişen yok |
Fazla tutar: taksit kartı ve POS iadesi reddediyor; cari tahsilatta fazlası avans; borcu aşan Gider Ödemesi'nde yalnız kalan gider (3.500 − 2.995,35 = 504,65); şüpheli müşteride alınabilecek tutar söyleniyor.

## DÜŞÜK
- Devirden sonra karşılıksız çıkan çek Alacak Yaşlandırma'da çekin gününden yaşlanır (1–30 gün 1.555), ikizde eski fatura vadesinden (90+); toplam aynı. POS İadesi'nin borcu da yalnız iade günü gecikmiş sayılmaz.
- İade Faturaları raporunda devredilmiş yılın faturasına kesilen iadenin asıl fatura no'su boş (ikizde FIS2026000000003).
- Şüphelisi olan caride devirden sonra Borç / Alacak Toplamı şişer (6.000 / 700 → 9.300 / 4.000); bakiye aynı.
- Vergi Ödemesi'nde "KDV" ve "Diğer Vergi" aynı tutarı gösterir (825 / 825).
- Açılış Eşleştirme yalnız 590 → 570 aktaran fişi yazmaz ("519'u değiştirmeyen fiş yazılmaz"); 519 satırı eklenince yazılır. Devir aktarımı kendisi yapıyor.
- Kart borcunu aşan ödeme sorusuz kaydedilir (borç 40, ödeme 100). Kredi işleminde ilk gelen hesap kredinin bankası değil.
- Çek / Senet listesinin alt toplamı alınan ile verileni toplar (4 evrak 3.522).
- KDV mahsubu yapılmış ayın alışı düzeltilirken kaydetmeden önce uyarı yok; KDV Özeti ve devir ön denetimi söylüyor.
- Bir taksit küçültülüp fark dağıtılmadan bırakılırsa önceki ödenmiş taksit kısmen açık görünür; kart farkı yazıyor, dağıtılınca düzelir.
- Kasa'da Vergi Ödemesi satırının ✎ düğmesi açılır, kaydederken reddeder. Çek Düzenle'de tutar "1234,5" biçiminde.

## DOĞRULANMADI
- İkinci yıl devrinden sonra taksit kartının "Tahsil Edilen"de iade (Banu: 1.876, ikizde 1.480) BİLİNEN SINIR'daki kilitli dönem iadesi sayıldı; bakiye, Kalan ve Gecikmiş doğru.

## DENENMEYEN
- Banka ekstresi içe aktarma (ekranda böyle bir yol bulunmadı). "Sadece Bakiyeyi Aktar" ile devir. Gelir Tablosu'nun PDF / Excel'i (Defter Türü sorusu araya girdi). Kalan 46 raporun PDF / Excel'i.
- ANLIK DURUM kutuları (tablosuz şirkette görünmedi). KDV'li POS komisyonu, KMH, Elle Onay, döviz, tevkifat, SMM. Gerçek Windows kurulumunda devirden sonra kendiliğinden yeniden başlama (elle açıldı).
- Verinin çoğu kullanıcıya açık API ile girildi; ikiz şirketin işlemleri ekrandan değil API'den.

## OKUNAN DOSYALAR
s10-para2-255-istem.txt · docs/2.5.5-DEGISIKLIKLER.md · docs/2.5.4-DEGISIKLIKLER.md (yalnız kelime araması) · kılavuz PDF'i (7, 8, 9'un gider / şüpheli kısmı, 11–15, 17, Yıl Sonu Devri) ·
MALI-MUSAVIR-AJANI.md §2, §3, §5 · s10/arac/{s10.sh, yard.js, kit.mjs}. Program kodu, test, git geçmişi ve başka raporlar okunmadı. Lisanslı SMMM görüşü yerine geçmez.
