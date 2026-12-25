# İddia sınaması — "devir" (2.5.5, program 8499a3f30) — 25.12.2026
Kapsam: docs/2.5.5-DEGISIKLIKLER.md §8, §10 ve devir sınırları. HÜKÜM: 49 iddia → 41 DOĞRU · 1 YANLIŞ · 6 YANILTICI · 1 DENENMEDİ. Para / veri bozan bulgu yok; varsayılan devir seçeneğinde devir duran örnek yok.
Betikler: /root/destek-ortam/iddia-255/devir/ (`bash calis.sh <ad>`; çıktısı <ad>.log). Dosyalar: siz = devredilmemiş, 31.12 kilitli ikiz · li = 2.5.5 devri · eski = v2.5.4'ün gerçek koduyla devir · eskiY = o + Devri Yenile · sade = 2.5.5 devri, Sadece Bakiyeyi Aktar. Aynı adımlar hepsinde; her okumada Mutabakat Testi okundu (duran devir dışında TAMAM).

## İddia tablosu
| # | Yer | İddia | Hüküm | Kanıt |
|---|---|---|---|---|
| 1 | §8 | Devirden sonra Gecikmiş, taksit kalanı, yaşlandırma devredilmemişle aynı | YANILTICI (B-2) | para K1, K1b, K1c |
| 2 | §8 | Aralık'ta 3. taksit ödenmiş: 3 kapalı, 1 ve 2 açık (önceden 1 kapalı) | DOĞRU | para K1 (eski: 1 kapalı) |
| 3 | §8 | Ocak'ta Vergi Ödemesi KDV'yi ve stopajı türüyle gösterir | DOĞRU | ekran2: KDV 10.000, Muhtasar 2.000 |
| 4 | §8 | KDV öderken vergi sorusu çıkmaz | DOĞRU | b7, ekran2 (yalnız eksi Kasa sorusu) |
| 5–6 | §8 | 2.5.4 devrinde tutar KDV satırında; Devri Yenile türüne ayırır | DOĞRU ×2 | ekran2: 12.000 → 10.000 + 2.000 |
| 7 | §8 | Davalıkta şüpheli tutar geri çıkmaz, devir durmaz | YANILTICI (B-1) | b4, b6 S25o |
| 8 | §8 | Önceden 300 → 500, Mutabakat kırmızı, devir duruyordu | DOĞRU | b4 S25o (eski) |
| 9 | §8 | Kilitliyken faturanın kalanından fazlası yazılmaz | YANILTICI (B-6) | kira2 S13 |
| 10 | §8 | Program alınabilecek tutarı söyler; artan fatura seçmeden girilir | DOĞRU | para S7b (800 → 600 + 200) |
| 11–12 | §8 | Taksite sayılmış çek dönünce taksit açılır; önceden açılmıyordu | DOĞRU ×2 | para C4 (Kalan 600 ↔ 400) |
| 13–14 | §8 | Excel'den yüklenmiş açık evrak devri durdurmaz; önceden "Devir Denetimi Tutmadı" | DOĞRU ×2 | b5 E1, E2 |
| 15–16 | §8 | Ciro edilmiş evrak kartından karşılıksız işaretlenir; önceden reddediliyordu | DOĞRU ×2 | ekran3, b6 E3, b17 (v2.5.4: 409) |
| 17 | §8 | Taksiti silinmiş kart: Tahsil Edilen 0 | DOĞRU | para T7 |
| 18 | §8 | Fiyatı olmayan ürün son fiyatlı girişin fiyatıyla devredilir | YANILTICI (B-4) | b16 U1, U7, U9 |
| 19 | §8 | Ön Denetim karşılıksız ödemeyi cari, gün ve tutarıyla bildirir | YANILTICI (B-5) | b11, ekran2 |
| 20 | §8 | Karşılığını Yaz kapatır; avans devri durdurmaz | DOĞRU | b11 V1, kira2 V3 |
| 21 | §8 | Yedek alınamazsa neden ve yapılacak yazar (Devri Yenile'de de) | DOĞRU | b12, b13 (dolu disk) |
| 22 | §8 | 2.5.4 ile yapılmış devir yenilenir | DOĞRU | gec, b10, ekran2 |
| 23 | §8 | Duran yenileme kaydı carisi, günü, tutarıyla söyler | DOĞRU | b10 X1–X3 (iadede tutar yerine miktar) |
| 24 | §8 | İptal edilmiş iade / değişen taksit yüzünden durmaz | DOĞRU | b10 D1, D1b, D2 |
| 25 | §8 | Bilanço geçen yılın kârını ayrı satırda gösterir | DOĞRU | b7 (43.600 ↔ −6.100) |
| 26 | §8 | İkinci devirden sonra devredilmemişle aynı | DOĞRU | b7, b8 (sınırdaki farklar dışında) |
| 27 | §8 | Bekleyen POS ve tahsildeki çek devri durdurmaz | DOĞRU | b7 P1, B1, B2 |
| 28 | §8 | 4 adetlik faturada beşinci iade reddedilir | DOĞRU | b7 I4 |
| 29 | §8 | İki yıl önceki fatura kendi no ve tutarıyla | DOĞRU | b7 F2 (800, kalan 500) |
| 30 | §8 | 590 → 570, 591 → 580, yılıyla | DOĞRU | b7, b9 (570.2026, 580.2026) |
| 31 | §8 | Müşavir Açılış Eşleştirme ile aktardıysa yinelenmez | YANILTICI (B-7) | b9 |
| 32 | §10 | Güncellemede tam yedek; tutar, bakiye, taksit değişmez | DOĞRU | b11 (pre-migration-v69), para (kart Kalan'ı belgenin 80. satırındaki gibi) |
| 33 | §10 | Devri Yenile düzeltmesiz Bitir ile yeter | DOĞRU | ekran2, gec |
| 34 | §10 | Yenilemeden girilen Gider Ödemesi'nde gider fazla | DOĞRU | kira2 G1 (300 ↔ 100) |
| 35 | §10 | Eski kutusuz ödemeler Vade Takip'te | DOĞRU | kira V1, V2 |
| 36–47 | 168, 171, 180, 181, 182, 184–185, 186, 189, 190, 199, 214–215, 218 | Sınırlar ve çıkış yolları | DOĞRU ×12 | b5 U3 · b4 A1 · kira2 G1, G2 · para C4, C4c · para M1–M3 · b5 Q1 · para A1, A2 · b12 · para Y1 · b6 B214 · b11 Z |
| 48 | 200 | Ocak iadesi iptalinde "gerekirse Mahsup Et kullanın" | YANLIŞ (B-3) | b4 I2m, ekran2 |
| 49 | 201 | 100.000 harekette ~15 sn | DENENMEDİ | hız koşusu kapsam süresine sığmaz |

## Bulgular
**B-1 (ORTA, PROGRAM) "Sadece Bakiyeyi Aktar" ile davalık müşteride devir hâlâ duruyor.** Fatura 500 (01.10) + 1.000 (02.10); 05.10 ikincisinden 400 iade; 06.10 şüpheli 500; 05.01.2027'de devirden önce ikinci faturaya bağlı 800 tahsilat (kabul edilir, şüpheli 300). Borç ve Alacakları Aktar: devir biter, şüpheli 300. Sadece Bakiyeyi Aktar: "Devir Denetimi Tutmadı … 128 beklenen 300,00, bulunan 500,00". Bütün veri 2.5.5'le girilse de aynı. Çıkış: öbür seçenek; ileti bunu söylemiyor.
**B-2 (ORTA, BELGE) Borç sırası "Sadece Bakiyeyi Aktar"da düzelmiyor, sınırlarda yazmıyor.** 600 TL / 3 taksitli fatura (10.11, 10.12, 10.01), Aralık'ta 3.'ye 200, 2.'ye 50. 05.01: devredilmemiş ve Borç ve Alacakları Aktar Gecikmiş 350; Sadece Bakiyeyi Aktar 150, 1. taksit kapalı görünür. Bakiye 350 aynı.
**B-3 (ORTA, BELGE) Sınır 200'ün çıkış yolu yok.** 600 / 3 taksitli fatura; 04.01 iade 200; 05.01 devir; 12.01 iade iptal. Kart Kalan 400 (ikizde 600), 200 TL 10.03.2027 vadeli devir kalemi olur; 25.01'de Gecikmiş 0 (ikizde 200). Faturanın mahsup adresi 404, cari kartında Mahsup Et düğmesi yok. İşleyen yol: Devri Yenile (kart 600, Gecikmiş 200).
**B-4 (ORTA, BELGE) Fiyatsız ürün cümlesi yalnız faturasız girişte doğru.** Kart fiyatı boş, alış faturası 10 × 5 ve 10 × 8: belgeye göre 160, program 130 (ağırlıklı ortalama 6,50). Fatura 10 × 5 + faturasız 10 × 9: belgeye göre 180, program 100. 2.5.4'te de 130 / 100 ("önceden 0" değil).
**B-5 (DÜŞÜK, BELGE) Ön Denetim gün ve tutarı yalnız TEK ödemede yazıyor.** İki ödemede: "2 ödemenin karşılığı girilmemiş (toplam 5.700,00 TL): Cari V1 ve Cari V2."
**B-6 (DÜŞÜK, BELGE) Kilitliyken faturanın kalanından fazlası bazen yazılıyor.** Fatura 500 (şüpheli 500) + 600, ikincisinden 200 iade (kalan 400). 08.01'de ona bağlı 600: kabul (normal borç 600). Sonuç doğru: bakiye 300, şüpheli 300.
**B-7 (DÜŞÜK, BELGE) Müşavir kârı Açılış Eşleştirme ile tek başına aktaramıyor.** 590 B 10.000 / 570 A 10.000: "Hedef satırların borcu alacağına eşit; 519'u değiştirmeyen fiş yazılmaz" (400). Ancak 519'u da değiştiren fişle (570 A 12.000) oluyor; o durumda yinelenmiyor.

## Denenmeyenler
Hız (201); Windows'ta kilitli dosyayla yedek; 214. satırdaki tahsilat formunun önerdiği tutar ekranda okunmadı (yalnız veride: taksitin kendi kalanı 200, Kalan 100).
