# BAĞIMSIZ KONTROL — yetki: Taksit Kartlarını Görme yetkisi, boş şirket kutusu, iki sayfada aynı Dosya No

Önce `ORTAK.md` (aynı klasör) okunur ve uygulanır.

- YENİ ağaç: `/tmp/claude-0/s/464153500745/scratchpad/kabul258/dar4/yeni` (içinde sürümün öbür paketleri de var; onlar bu incelemenin konusu değildir. Bir hata yalnız öbür paketle birlikteyken çıkıyorsa yine bulgudur.)
- ESKİ ağaç: `/tmp/claude-0/s/464153500745/scratchpad/kabul258/teklif-sunucu/eski` (müşterideki 2.5.7)

## FARK (bu paketin bütün kodu; test dosyalarını da aynı aralıkta `-- test` ile okuyun)
- `git -C /tmp/claude-0/s/464153500745/scratchpad/kabul258/dar4/yeni diff 6dbd8391f e429f81cf -- server client bulut`

## BU PAKETTEKİ SATIRLAR
- hepsi

## BAKILACAK YERLER (yön verir, sınırlamaz)
- kartları görmeyen kişi, tek tek yetkilerle: her GET ve yazma ucunun yanıtı, hata iletisi, canlı olay, PDF, Excel, arama, telefon özeti; kart adıyla arama ve sıralama ipucu veriyor mu; yeni yıl ve arşiv · kısıtlı kişinin değiştirmeden kaydettiği form saklı bilgiyi siliyor mu (açıklama, plan, bağ) · yetki pencere açıkken alınınca / verilince · şirket: eski bağlantı, iki pencere, telefon, silinen şirket · notlar: numara değişimi, sayfa adı değişimi, yeniden yükleme, Kayıt Sil ve geri alma, devir; başkasının notunu düzeltme / silme yetkisi

## KULLANICININ YANITLADIĞI SORULAR (kullanıcının gördüğü hâliyle AYNEN)

### S-258-19 · Taksit yetkisi olmayan personel
Bir personelden Taksit Kartlarını Görme yetkisini kaldırdınız. Taksitler'i açamıyor; ama cari kartında müşterinin taksit kartını, tutarını ve kalanını görüyor.

- A (ÖNERİ): Taksit kartının adı, tutarı ve sıradaki taksit gizlensin; Bakiye ve Gecikmiş Borç görünsün (müşteriye borcunu söyleyebilsin).
- B: Gecikmiş Borç da gizlensin.
- C: Böyle kalsın; Yetkiler'deki açıklamaya yazılsın.

**KULLANICININ YANITI: A**

### S-258-20 · Yetkide üç küçük açık
Yönetici bir personelin bütün şirket kutularını kaldırdı; personel yine birinci şirketin carilerini görüyor. Muhasebecinin Birleşik Rapor yetkisi var ama ekranında düğmesi yok. Avukat, yıl devredilince "geçen yıl arşivde" notunu görmüyor.

- A (ÖNERİ): Üçü de düzelsin. Kutusu boş kişi hiçbir şirketi göremez; böyle bir personeliniz varsa güncellemeden sonra kutusunu işaretlersiniz.
- B: Yalnız düğme ve not gelsin.
- C: Böyle kalsın.

**KULLANICININ YANITI: A**

### S-258-21 · Aynı dosya numarası iki kişide
2026/12 numarası bir sayfada Nil Hanım'ın, başka sayfada Mehmet Bey'in. Bugün Mehmet Bey'in kartında Nil Hanım'ın görüşme notu, telefonu ve haczi de görünüyor.

- A (ÖNERİ): Yeni yazılanlar yalnız kendi kişisinde görünsün. Eskilerin sahibi bilinmiyor; ikisinde de kalsın, yanında "kime ait olduğu belli değil" yazsın.
- B: Ayrılmasın; kartın üstünde uyarı çıksın.
- C: Uç durum, böyle kalsın.

**KULLANICININ YANITI: A**

## BAŞ MİMAR YORUMLARI (değerlendirin: karar metnine uyuyor mu?)
- Kartları görmeyen kişi kartın adını, tutarını, taksitlerini ve sıradaki taksidi hiçbir yanıtta almaz; Bakiye, Gecikmiş Borç ve hareket satırlarının tutarı aynen görünür. İzinli yerler: Finans Raporları yetkisi, İşlem Geçmişi yetkisi, Kayıt Silme yetkisi (Silinenler).
- Müşteriye giden Fatura PDF'i basana göre değişmez. Kartları görmeyenin elle gönderdiği WhatsApp ekstresinde kart adı ve sıradaki taksit yazmaz; Otomatik Gönder aynen.
- Devirde kapatılmış kartın kalanı yeni yılın ekstresinde taksit taksit yazar (kart adı yok); böyle kalır.
- Kutusuna hiç dokunulmamış kişi 001'i görür; bütün kutuları kaldırılmış kişi hiçbir şirketi göremez; yönetici her zaman hepsini görür.
- Aynı adlı kişi iki sayfadaysa aynı kişi sayılır, notu ikisinde de işaretsiz görünür. Eski satır ve sayfası bugün olmayan satır "kime ait olduğu belli değil" yazısıyla görünür.
- SORULDU, bulgu değildir: 82 (yüklenen belgeler).
