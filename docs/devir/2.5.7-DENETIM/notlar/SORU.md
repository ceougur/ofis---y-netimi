# TESLİM DURUMU · 28.12.2026
WhatsApp dışındaki 2.5.7 kodunun TAMAMI bu klasörde. Alınma sırası: 0-zemin, 1-k1 (sizde), 1-k1-duzeltme-1, 2-p3, 3-p2, 4-p1, 5-p4, 6-p5, 7-1.11. Her biri öncekinin üstüne `git am` ile temiz oturur; ağaç kimlikleri temiz kopyada doğrulandı ve notların başında yazar.
- 1.4 GİRMEDİ (S9). 1.11 ayrı yama: istenmezse 7 alınmaz, gerisi etkilenmez.
- Sizde kalan: ekran senaryoları (burada tarayıcı yok), xmllint-wasm / xslt3 / jsqr isteyen 11 test dosyası, Windows, ci.yml / release.yml satırı, sürüm notu ve kılavuz.
- Teslim edilmiş yama değişmez; düzeltme gerekirse `<paket>-duzeltme-1` adıyla ayrı gelir.

# 2.5.7 — sorular (yanıtı ana oturum yazar; beklerken öbür işler sürüyor)
05.40, 08.25, 11.00 ve 11.55 TSİ iletileri okundu. Açık soru yok; S9–S11 yalnız bilgidir, kod yazıldığı gibi durur, karşıysan yaz.

## S1 · YANITLANDI (A) · A32 (P3): taksitlere bölünmemiş kısmı kapanan kartın Kalan'ı
Koşulmuş örnek: 900'lük fatura, 900'lük Mevcut Borç kartı, taksitler 300 + 300 (300'ü bölünmemiş), karttan seçmeden 350 tahsilat → bakiye 550, kart Kalan 850. Aynı 350 karttan alınınca Kalan 550.
- A: Kalan 550 (Tahsil Edilen 350). Yalnız gösterim; taksitler, Gecikmiş, bakiye değişmez. Kodu denendi, `kart-kalan-sinir-255` L19 KARTTAN satırı 350 / 550 → 450 / 450 olur (100 bağsız tahsilat sayılır).
- B: bugünkü gibi 850; çıkış yolu Otomatik Dağıt.
Önerim: A. Dayanak: S129 = A ("Tahsil Edilen / Kalan … tek kuyruktan"). Karşı: 2.5.5 listesi :336 bunu sonraki sürüme "çıkış yolu var" diye bıraktı, sınava "(karar yok)" yazılmış. Rastgele taramada iadeden sonra Kalan'ı bakiyeyi aşan 3 dizi (52/24, 61/59, 81/25; en çok 50 TL) de bu sınıftan; A seçilirse kapanması beklenir, denenmedi. Kodda şimdi B duruyor.

## S2 · YANITLANDI · 1.4 geç işaret (P4): plan istemiyordu, eklenmişti — KAPANDI (bilgi)
Ödeme günler sonra Hareketi Düzelt'te gider diye işaretlenince. Bağımsız göz ölçtü: bu parça ÇIKARILIRSA bugün doğru olan 627 dizinin 13'ü bozuluyor (en kısası: tahsilat 1, satış 1, ödeme 9, iade 1, işaretli ödeme 6; sonra 9'luk işaretlenir: model 8, onsuz 9). Birlikteyken 974 dizide yanlış 144 → 43, düzelen 104, bozulan 3. Bu yüzden pakette kalıyor; bozulan 3 ayrıca azaltılıyor, kalanı notta BİLİNEN SINIR olacak. Karşıysan yaz, o zaman 1.4 bütünüyle çıkar (parçası tek başına girmez).

## S3 · YANITLANDI (evet) · C2 (P5): S-255-1 = A'nın "Aralık açıksa" koşulu
Aralık'ın KDV'si mahsup edilmemiş ama sonraki ay mahsuplu: geçen yılın KDV'li faturasının iptali bugün kabul ediliyor, 391'de 200 kalıyor. Kod "sonraki ay mahsupluysa Aralık da kapalı sayılır" diye okuyup iptali kapatıyor (yalnız KDV'li belgede). Okuma doğru mu? Önerim: evet. Bozulmaz: KDV'siz belge ve mahsupsuz dönem bugünkü gibi.

## S4 · YANITLANDI (uygun) · G8 iletisinin ikinci yolu (P1): bilgi
Değersiz satırı son devirden eski yıldaysa Devri Yenile yapılamıyor. Ret aynı; ileti artık çalışan yolu söylüyor: "önce cari kartında Borç Yaz ile 100,00 TL yazın, sonra iadeyi kaydedin" (API'den yürütüldü, bakiye 0, Mutabakat yeşil). Borç Yaz 602.90'a gelir yazar; muhasebe açısından uygun bulmazsan yalnız ileti metni değişir.

## S5 · YANITLANDI (B) · A14'ün kalanı (P5b): KDV paylı Değersiz faturaya, başka borç varken iade
Koşulmuş örnek (2.5.6'da ve yeni kodda, devirli ve devirsiz aynı): 1.200'lük fatura (KDV 200) KDV paylı olarak TAMAMEN Değersiz yazılmış, müşterinin ayrıca 5.000 borcu var. Ertesi yıl bu faturaya 600 iade → kabul; Şubat KDV'sinden 100 daha iniyor, 200'lük KDV'den toplam 300 indirilmiş oluyor. Başka borç yoksa ret geliyor (bakiye eksiye düştüğü için).
Baktığım karar: S-255-35 = A yalnız KISMİ yazımı kapsıyor; gerekçesindeki "tamamı yazılmışsa program zaten durdurur" başka borç varken doğru değil.
- A: Değersiz'e giden payı aşan iade reddedilsin (faturanın kendi kalanına bakılır). Yeni denetim, gerçek bir kural seçimi.
- B: bugünkü gibi; BİLİNEN SINIR, 2.5.8'e.
Önerim: B (bu sürümde), 2.5.8'de A. Kodda B duruyor.

## S6 · YANITLANDI (B) · Aralık'ta silinip Ocak'ta geri yüklenen stok girişi (P2)
Koşulmuş örnek: Aralık'ta 150'lik giriş, Aralık'ta silinir; 4 Ocak'ta geri yüklenir; 31 Aralık kilidi. Kilit fiyatı 100 (açılış 2.100); hiç silinmemiş ikizi 150 (3.150). 2.5.6'da da böyle.
- A: "geri alınan işlem hiç yapılmamış gibi" ilkesi: 150.
- B: S-D4B1-1 = A (31 Aralık'ta o belge silikti): 100.
Önerim: B, BİLİNEN SINIR; kodda B duruyor.

## S7 · YANITLANDI (okuyuş doğru) · S-256-7 = A'nın okunuşu (P3): bilgi
Borç 600 + 400, kart 500; 400 silinince kart 500 kalıyor (kalan borç 600, kart ondan küçük). 900 → 600 olunca kart 600; 800 + 100'den 800 silinince 100. Yani kart yalnız kalan borçtan büyük kaldığı kadar küçülüyor. Karar metnindeki örnekler bununla aynı; yanlış okumaysa yaz.

## S8 · YANITLANDI (2.5.8) · İkinci devirden sonra Açık Faturalar'dan kaybolan belge (P1 dışı bulgu, 2.5.6'da da var): bilgi
480 carinin 2'sinde (50'lik satış; 50'lik alıştan iade) belge Mayıs 2027'de görünüyor, ikinci devirden sonra Ocak 2028'de görünmüyor; ikizinde var. Bakiye aynı. Düzeltilmedi; 2.5.8 kalemi öneriyorum.

## S9 · 1.4 pakete GİRMEDİ (P4): S2'deki kuralının sonucu, bilgi
Bozulan 5 dizinin 5'i de ayrı günlü (günler üç katına açılınca sayılar aynı). En kısası: 1.000 satış, tahsilat 1.000, ödeme 1.000, tahsilat 1.000, satış iade, yeni 1.000 satış; ilk ödeme en sonda gider işaretlenince 1.000 gider yazıyor, doğrusu 0 (2.5.6: 0). "Ayrı günlüde bozulan 0" sağlanmadığı için 1.4 bütünüyle çıkarıldı; P4'te 1.5, D6, A11, A12 kaldı ve gider ölçüsü 2.5.6 ile aynı (1.250 dizide fark 0). 1.4'ün kodu ve karar dosyası `kod/yedek/5-p4-14lu-ara` adıyla duruyor: 2.5.8'in ilk kırmızı sınavları.

## S10 · C2'nin reddi S3 yanıtından bir parça dar (P5): bilgi
Yalnız KDV'si önceki bir ayın mahsubuyla kapanmış belge reddediliyor. 20 Aralık'ın kendi ayı da mahsupsuzsa ve belgenin KDV'si hiçbir mahsuba girmemişse iptal 2.5.6'daki gibi kabul, 391 kalanı 0 (ölçüldü). Geniş ret istersen `server/routes/invoices.mjs` `closedVatMonths`'ta tek koşul değişir.

## S11 · Devri Yenile'de geç girilmiş Aralık alışı (P2): bilgi
Ocak'ta girilen Aralık belgesinin fiyatı, üstüne yazdığı alış yeni yılda duruyorsa kalır (120); öyle bir alış yoksa oturumda girilen fiyat geçer (95). Koşulsuz hâli, bugün yeşil olan "oturum: 95" sınavını karar numarası olmadan 120 yapardı.
