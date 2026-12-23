# go — KABUL BETİKLERİ NOTU (bağımsız okuyucu; ağaç taban-255 = 4dc6c5185, 23.12.2026)

Koşu: `bash /root/destek-ortam/255-dalga1/kos.sh go <betik> --bugun` (üçü de çıkış 0). `kabul-ortak.mjs` üçünün ortak düzeneğidir, birlikte taşınır.
kabul-para 66 hücre (bugün 11 yeşil, 55 kırmızı) · kabul-defter 28 (7 / 21) · kabul-ekran 29 (4 / 25). Yeşil olanlar DEĞİŞMEZ hücreleridir. 'HATA' yazan 17 kırmızı: yeni istek adresi bugün yok (404).
SINIR: yeşil hâl GÖRÜLMEDİ (özellik yok). Yeni ekranın kendi öğelerine dayanan seçiciler ilk koşuda betik yüzünden de kırmızı verebilir: önce tmp/ekran/<no>.png'ye bakılsın.

## ÇELİŞKİ
1. sunucu 3.10 ↔ §9: `routes/whatsapp.mjs:146`'daki tek `overdue` değeri hem toplu iletinin alanını (:163 civarı) hem ekstre iletisinin 'Vadesi geçen' satırını (:167) besler; alan değişince ekstre metni de değişir.
   ÖNERİ: "`overdue` alanı reminderDebt'ten; `statementText`'e giden değer AYRI, bugünkü overdueDebt'ten." (F7 tutar; aşağıdaki soruya bağlı.)
2. sözleşme §5 neden sırası `cheque` → `customer`: çekle ödenen MÜŞTERİYE "Alacak Yaz ile borcu girin" denir (girilirse gider yazılır); S-KS35-3 = A Müşteri için "Müşteri carisi" der, S-DKKCSE-1'in örneği ev sahibidir.
   ÖNERİ: "Sıra: devir → customer → cheque → locked → linked → pos → closed." (Hücre yazılmadı; H1 iki sırada da aynı.)
3. sunucu 3.13 ↔ S-DKKCSE-1: bilgi satırı çekle verilen avansı da sayar ama "Vade Takip'te Karşılığını Yaz ile kapatın" der; o düğme çeki reddeder.
   ÖNERİ: "Çekli kalem varsa neYapmali'ye eklenir: 'Çek / senetle ödediyseniz borcu Alacak Yaz ile girin'." Kilitli kalem için de "önce Dönem Kilidi'ni kaldırın".

## EKSİK
4. ekran 3.2 tablosunda iki durum yok: (a) YENİ, işaretli, açık borç 0; (b) YENİ, işaretsiz, 0 < açık borç < tutar (kalanı avans olur). ÖNERİ: "İkisinde de satır yok." (Karar metni satırı yalnız açık borç yokken ister.)
5. ekran hücre 5 ↔ 18: 5, 1'in carisinde varsayılanı KAPATIR ve 100 ekler; 18 aynı caride "hep işaretli" ve 770 = 10.250 bekler. ÖNERİ: "18 kendi carisiyle." Hücre 2 ↔ 3 de aynı cariyi iki ayrı borçla kullanır (3'e ayrı cari).
6. sözleşme §5 `open-payable`: Müşteri carisinde yanıtı yazılmamış. ÖNERİ: "Her türde ölçer; ekran yalnız kutu görünürken sorar."

## BELİRSİZ
7. Bilgi satırlarında tutar "3.000,00 TL"; ekranın para yazımı "₺3.000,00". ÖNERİ: "Cümle AYNEN 'TL' ile yazılır." (Betik ikisini de kabul eder.)
8. "Seçilenlerin Karşılığını Yaz": Vade Takip listesinde seçim kutusu yok, seçim pencerede. ÖNERİ: "Pencere listedeki arama / süzgeçten bağımsız, bütün karşılığı girilmemiş ödemeleri getirir."
9. "Tümünü Seç" düğme mi kutu mu yazılmamış. ÖNERİ: "Onay kutusu." (Betik görünen yazıya tıklar.)
10. `reason`: cari değişince '' oluyor; müşteriden MÜŞTERİYE taşınan indirim sessizce 611'den 770.90'a geçer (yalnız istekle olur, formda cari değiştirme yok). ÖNERİ: "Yeni cari de Müşteri ise neden korunur." (Hücre yok.)
11. ekran hücre 8'in çek kısmı: Çek / Senet'te hareket isteği hiç gitmez, evrak formu açılır; "istekte alan yok" ancak fatura kısmında denenebilir (F7 / F8 böyle ayrıldı).

## AYRIŞMA
Sayıda ayrışma YOK: iş emrinin sayıları karardan yeniden hesaplananla aynı. Sıra kusuru: iş emirlerini, kendi hesabımı bitirmeden okudum; hesap bu yüzden tam 'kör' değildir.
Kendi yanlışım (düzeltildi): X3'te bağlı ödemenin fazlasını avans saymıştım; bugünkü kural (formun yardım cümlesi) en eski açık borca gönderir → eski fatura 1.000.

## KULLANICIYA SORULMALI
S-GO-EKSTRE: Ev sahibine 9.000 kira ödediniz, karşılığını yazmadınız. Ona toplu 'Cari Ekstresi' iletisi gönderirseniz iletinin sonunda "Vadesi geçen: 1 kalem, 9.000,00 TL" yazar (bugün de böyle). Ödeme Hatırlatma artık gitmeyecek; ekstredeki bu satır ne olsun?
A (ÖNERİ): bu satır da karşılığı girilmemiş ödemeyi saymasın; bakiye ve hareketler aynen görünür. B: bugünkü gibi kalsın. C: Uç durum böyle kalsın (BİLİNEN SINIR olarak yazılır). [Yaygın programlarda: belge okunmadı.] A seçilirse F7'nin beklenen'i "1 kalem, 2.000" olur, 1. madde düşer.

## DENENMEYEN
POS İadesi'nde ret (`expense-method`) ve etiketi · havale / kredi kartıyla Gider Ödemesi · Devri Yenile · 2.5.4 verisinden güncelleme ve kilit izi (sunucu hücre 30) · Vade Takip PDF / Excel İÇERİĞİ (yalnız bağlantının süzgeci) · yetkisiz kullanıcı · telefonda belirsiz gönderim ·
Nakit Akış projeksiyonu (Alacak Yaşlandırma'yla aynı yardımcıyı okur: `reconcileReceivables`; sunucu §7'ye komşu yazılmalı) · görünüm uyumu (3.10) · hız · iki kullanıcı aynı anda.
