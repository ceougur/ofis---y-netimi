# 2.5.5 — İŞLEYİŞ SÜZGECİ (ana oturum; 24.12.2026)

Dayanak: CLAUDE.md şikâyet 5 (kullanıcı, 24.12.2026: "BİR ÖNERİ YADA YENİLİK YAPARKEN PROGRAMIN GENEL İŞLEŞİYİNİ BİLMEK GEREKİYOR AMA, BEN YAKALAYAMAM Kİ HER SEFERİNDE BÖYLE").
Kaynak liste: `taslak/DEGISIKLIKLER-taslak.md`. Her satırda üç soru: (1) aynı iş bugünkü programda (2.5.4) ne veriyor, (2) eksik / tam / fazla tutar, taksitli, iadeli, davalık caride ne oluyor, (3) hangi günlük işi bozar ya da yanıltır.
Yöntem: aynı adımlar, aynı sırayla, 2.5.4'ün yayındaki koduyla ve `t255-birlesim-5` ile (betik ana yedekte: `255-ara1/suzgec/adim.mjs`; sonunda iki sürümde de Mutabakat Testi temiz). Ekran ayağı son adayın günlük iş yürüyüşünde.

## Sonuç
| No | Bulgu | Karar |
|---|---|---|
| İS-1 | "Bu caride hep işaretli gelsin" seçili caride TEK ödeme işaretsiz kaydedilince seçim kapanıyor; sonraki ayın kirası işaretsiz geliyor. "Hep" sözüne uymuyor, telefon da böyle davranmıyor. | DÜZELTİLİR: tek ödemenin kutusu seçimi değiştirmez; "hep" kutusu görünür kalır, seçim yalnız ondan kapanır |
| İS-2 | Ayşe'nin kestiği faturaya Mehmet Düzenle ile 400 TL peşin ekleyince Kasa Hareketleri raporunda 400'ü Ayşe almış görünüyor (2.5.4'te tersi: Ayşe'nin aldığı 100 de Mehmet'e geçiyordu). S-255-12'nin yan etkisi. | DÜZELTİLİR: değişmeyen peşin satır ilk alanda, eklenen ya da tutarı değişen satır düzenleyende; stok satırı da böyle. Yer (sıra) kuralı aynen |
| İS-3 | "2.5.3 ya da 2.5.4 ile devir yaptıysanız" cümlesi: 2.5.3 ile yapılmış gerçek devir yok (kullanıcı, 23.12.2026). | Belgede "2.5.4 ile" yazılır |
| İS-4 | Kiranın bir kısmı gelecek ayın avansıysa (kira 9.000, ödenen 10.000) kutu 10.000'in hepsini gider yazar. | Kod aynı (form tutarı önceden söyler); kılavuza cümle: "Bir kısmı avanssa iki ayrı ödeme girin: gider olanı kutuyla, avansı kutusuz" |
| İS-5 | Diğer türündeki kişiye ÖDÜNÇ verilen para da "Verilen Avans" görünür ve ona hatırlatma gitmez (S-255-6 = A'nın sonucu). Müşteri türündeki caride davranış bugünkü gibi. | Kod aynı; kılavuza cümle: "Ödünç verdiğiniz kişiyi Müşteri türüyle açın, hatırlatma listesine girer" |

## Kod yazılmadan önce süzülenler
| Paket | Bugün (2.5.4, denendi) | Süzgecin bulduğu | Sonuç |
|---|---|---|---|
| `para-3`: kartın Kalan'ı ve yeni kart sınırı | Müşteriyle yeniden anlaşma: "Yeni Borç" kartı kapatılıp aynı borca Mevcut Borç kartı açılabiliyor; iki kart 700 + 700 görünüyor, bakiye 700. Mevcut Borç kartında zaten reddediliyor. Doğru yol ikisinde de çalışıyor: Yeniden Aç + Otomatik Dağıt (5 × 180, Gecikmiş 0) | İS-6: yeni sınır birinci yolu kapatıyor, ret cümlesi yol göstermiyordu | İş emrine yol cümlesi ve L24–L26 eklendi |
| `para-3`: kartın üstündeki Kalan 900 → 800 | Taksit satırları zaten 200 · 300 · 300 yazıyor, üstteki toplam 900 kalıyordu | Tahsilat formu birinci taksiti 300 önermeyi sürdürür (S118 = B) ve yanında 100'ünün kapalı göründüğünü yazar | Değişiklik iki sayıyı aynı yapar; L26 bunu tutar |

## Tablo
"Aynı" = 2.5.4 ile kuruşu kuruşuna aynı çıktı.

| Yeni davranış | Bugün (2.5.4) | Eksik / tam / fazla · taksitli · iadeli · davalık | Bozar mı, yanıltır mı? | Dayanak |
|---|---|---|---|---|
| Gider Ödemesi kutusu | Ödeme borcu aşarsa fazlası avans | Kutusuz: borç yok, az, kadar, çok → bakiye ve sonra gelen 12.000'lik alışın açığı AYNI. Kutu yalnız ödeme borcu aşınca görünür | Avans veren etkilenmez (kutu işaretsiz gelir). İS-1, İS-4 | S-PG-1…9 |
| Karşılığı Girilmedi (zil, Vade Takip) | "Tahsilat alınmadı", "Tahsil Edilecek Borç" | Yalnız Tedarikçi / Diğer; tutar AYNI, adı değişir. Müşteride aynı | İS-5 | S-PG-6, S-255-6 |
| Alacak Yaz'da Neden | Alan yok | 200 / 1.000 / 1.300 (borç 1.000) → bakiye ve fatura açığı AYNI | Hayır; seçilmezse Diğer | S-MMI-7 |
| Değersiz Alacak Var sorusu | Sorulmadan yazılırdı (bakiye −100) | Davalıkta sıradan Alacak Yaz AYNI; yalnız Değersiz'den sonra cariyi alacaklı yapan tutarda sorar; Yine de Kaydet geçer. Tahsilat sorulmaz | Hayır; ret değil soru | S-MMI-7 |
| İptal Et: ters kayıt | Asıl maddeyi de silerdi | Tahsilat 600 / 1.000 / 1.300 iken iptal: cari −600 / −1.000 / −1.300, sonraki 1.500'lük faturanın açığı 900 / 500 / 200 → AYNI. Peşinli iptalde Kasa AYNI. Aynı numarayla doğrusunu girmek AYNI | Hayır | S-MMI-1, S-255-1, S-255-2 |
| Sil: iptal edilmiş ya da KDV mahsubu yapılmış ayın faturası silinmez | Silinirdi (mahsuplu ayda Mizan'da 391'de 200 kalıyordu) | Yanlış girilen alış: Sil → aynı numarayla yeniden giriş AYNI | "İptal ettim, listeden de sileyim" artık olmaz; kart nedenini ve belgenin durduğu sekmeyi yazar | S-255-3 |
| Taksitli faturanın tutarı değişince | Hep eşit bölünürdü, elle verilen vade ve not silinirdi | Dokunulmamış kart: 0 / 100 / 300 / 350 / 900 / 1.000 tahsilatla 960 ve 840 → AYNI. Elle vade verilmiş kart: 300 · 300 (25 Ocak, "söz verdi") · 360 ya da 240; ödenenler taksit sırasıyla, bakiye ve açık AYNI | Hayır; toplam ve bakiye değişmez | S-255-16, S-255-20 |
| İadenin yalnız açıklaması | Taksitler yeniden bölünürdü | 900 / 3, 200 iade; açıklama düzeltilir → taksitler ve bakiye AYNI kalır | Hayır | S-255-11 |
| Aynı gün iki fatura, biri düzenlenince | Ödeme öbürüne geçerdi | 1.200 ve 2.400; tahsilat 900 → 300 / 2.400 (önce 1.200 / 1.500); 1.200 → 0 / 2.400; 1.500 → 0 / 2.100; 4.000 → avans AYNI. Bakiye her hâlde aynı | İS-2 | S-255-12 |
| Mahsuplu faturada ret | Yine reddedilirdi, cümlesi anlaşılmazdı ("defterler arasında sapma") | Mahsubun üstünde (700) düzeltilir, altında (300) ve cari değişince reddedilir → sonuç AYNI, yalnız cümle | Hayır | G10 |
| Vadesiz çek | "1. evrakın vade tarihini seçin." | AYNI ret; ekranda evrak daha erken gösterilir | Hayır | — |
| Çek kartında düzeltilen numara / vade | Ekstrede eski numara kalırdı | Bakiye ve açık AYNI; ekstre yeni numara | Hayır | G6 |
| Faturadan POS ile tahsilat | POS ve taksit bilgisi düşerdi | Tutar kuralı cari kartındaki formla aynı (eksik / tam / fazla değişmez) | Hayır | G1 |
| "Müşterinin borcu ₺300,00…" satırı | Yazmazdı | Kutudaki tutar AYNI (400); yalnız bilgi | Hayır; kendiliğinden doldurma yok | S-255-17, S118 |
| Seçilen faturadan fazlası (davalık) | Reddedilir | 2.5.4'teki gibi; faturasız tahsilat vadesi en önce gelenden, fazlası avans | Hayır | S-255-31 |
| Aynı faturayı iki kişi düzenlerse | İkinci kayıt ilkini silerdi | Tahsilat, mahsup ve bağlanan çek uyarı nedeni DEĞİL (test G2-1) | Hayır | G2 |
| Fatura tarihi değişince vade | Vade eski tarihe göre kalırdı | Yalnız formda, programın doldurduğu kutu izler; kayıtlı belgenin vadesi ve elle yazılan vade değişmez | Hayır | G5 |
| Gelir Tablosu, Bilanço, Büyük Defter | Yoktu | Yeni rapor; başka ekranın sayısını değiştirmez | Defter Türü sorusu yalnız bu raporu ilk açan yetkiliye bir kez | plan |
| Karışık raporlarda TOPLAM satırları | Alınan ile verilen toplanırdı | Satırlar AYNI, toplam ikiye ayrılır | Hayır | TB |
| Hatırlatma ve ekstre iletisi | Kira ödemesi "borç" sayılırdı | Kartın Gecikmiş Borç'u AYNI; Müşteri türünde AYNI | İS-5 | S-255-6, S-255-14 |
| Hazır metinler | Herkese aynı cümle | "Teşekkür" metni DEĞİŞMEDİ; yalnız hatırlatma ve ekstrenin kapanışı bakiyeye uyar | Hayır | küçük işler |
| Yıl Sonu Devri: borç sırası | Devredilen carinin taksit sırası kayardı | Devredilmemiş ikizle karşılaştırılır (8 tohum, 500 cari, fark 0) | Hayır; 2.5.4 ile devreden Devri Yenile'yi bir kez çalıştırır. İS-3 | S-255-8 |
| Fiyatı olmayan ürünün devri | 0 TL | Kartında fiyat olan üründe AYNI | Hayır | S-255-28 |
| Karşılığı Girilmemiş Ödeme (Ön Denetim) | Yazmazdı | Bilgi satırı, devir durmaz | Hayır | S-PG-9 |
| Görüşme Notu, Görevler, yetkiler, Sistem ekranı | — | Para ve sayı yok | Not merkeze ulaşmadan "kaydedildi" yazılmaz | D |

| Değersiz Alacak'ta KDV payı kutusu | Kutu yoktu; bütün tutar gider yazılırdı | Kutu işaretsiz gelir; dokunulmazsa sayılar AYNI. Kısmi (4.032 + 6.048), taksitli, iadeli, tevkifatlı, devredilmiş dosyada pay elle hesapla aynı (gizli kabul 37 / 37) | Sonradan tahsil edilen değersiz alacağın KDV'sini program düzeltmez → sürüm belgesinde 'müşavirinize sorun' | S-MMI-5 |

| Taksit kartının Kalan'ı (`para-3`; ana oturum, 120 adım, betik ana yedekte `255-ara1/suzgec/kart.mjs`) | Alacak Yaz ya da müşteriden alış olunca kartın üstündeki Kalan, taksit satırlarının toplamını tutmuyordu (150 indirimde satırlar 1.050, üstte 1.200) | Eksik 100 / bir taksit 300 / fazla 500 / tamamı 1.200 / tamamından fazla 1.500, karttan ve cariden: AYNI. İndirim ve alış 150 · 300 · 1.200 · 1.500: Kalan artık satırların toplamı, liste ve cari kartı da aynı sayı. İadeli, davalık, çekli kart: bakiye AYNI | Hayır. Aynı borca ikinci kart (1.000'lik borç iki kartta 1.900 görünüyordu) artık açılmaz; ret cümlesi yolu söyler (Yeniden Aç, Otomatik Dağıt) | S-254-KART-KALAN, S-255-9, S-C5C-4 |

| Kart varken Mahsup Et, aynı gün Alacak Yaz (ana oturum, `255-ara1/kart-esit2.mjs`) | Mahsup Et'ten sonra üstteki Kalan satırların toplamını tutmazdı (satırlar 590, üstte 700) | Eksik / yarım / tam mahsup, sonra tahsilat, yeni kart, devredilmiş dosya: bakiye ve satırlar AYNI, üstteki Kalan satırların toplamı | Hayır; tutarın adı yazar ("Alış ile Kapanan") | S-254-KART-KALAN, S-255-9 |
| Geçen yıl kapatılmış kartın borcuna ocakta yeni kart | Kabul görünürdü ama taksitler 0, Gecikmiş aynı kalırdı | Yeni kart açılmaz; cümle Devri Yenile yolunu söyler (denendi: 700 beş taksitte, Gecikmiş 0) | Dört şartlı durum; yol uzun ama sonuç verir | BM-255-KAPALI-KART |
| İkinci yıl devri (`para-2`): geçen yılın kârı, bekleyen POS, bankada tahsildeki çek | İkinci devir bekleyen POS'ta ve tahsildeki çekte dururdu; kâr 590'da birikirdi | Eksik / tam / fazla, taksitli, iadeli, davalık müşteri `para-2` raporunda yan yana (gizli kabul 44 / 44, çek 12 / 12) | Hayır; ilk kez Ocak 2028'de görülür, günlük ekran değişmez. Müşavirin elle aktardığı kâr ikinci kez aktarılmaz | S-255-21, S-1 |

Kapsam TAMAM (24.12.2026): 2.5.5'in kullanıcının göreceği her yeni davranışı bu tablodadır. Yeni davranış eklenirse satırı aynı gün yazılır.
