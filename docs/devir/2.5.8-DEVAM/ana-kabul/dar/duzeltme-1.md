# DAR KONTROL — duzeltme-1: Bulgu düzeltmeleri 1: yurt dışı numaranın eki, Devri Geri Al sayımı, kabulde cari önerisi, teklif ekranı

Önce `ORTAK.md` (aynı klasör) okunur ve uygulanır.

- YENİ ağaç: `/tmp/claude-0/s/464153500745/scratchpad/kabul258/duzeltme1/yeni` (1af48b506)
- ESKİ ağaç: `/tmp/claude-0/s/464153500745/scratchpad/kabul258/duzeltme1/once` (düzeltmeden önceki hâl, 8df900742)
- FARK: `git -C /tmp/claude-0/s/464153500745/scratchpad/kabul258/duzeltme1/yeni diff 8df900742 1af48b506 -- server client bulut test package.json`
- 2.5.7 ağacı (müşterideki sürüm; "ikisinde de" ayrımı için): `/tmp/claude-0/s/464153500745/scratchpad/kabul258/teklif-sunucu/eski`
- BAKILACAK YERLER (yön verir, sınırlamaz): numara: ülke kodlu ve kodsuz, 7–15 haneli, ayraçlı (boşluk, tire, nokta, eğik çizgi, parantez), bir hücrede iki numara, "dahili 12", İtalya'nın sıfırı, İskandinav ve Körfez numaraları; kısa numaranın son öbeği kesilmemeli; üç okuyucu her örnekte aynı sonucu vermeli · numarası düzelen kişide kime kaç kez ilkesi (daha önce giden ileti, işteki sıra) · sayım: 2.5.5, 2.5.6, 2.5.7 ve bu sürümle devredilmiş dosya; belge devirden önce yazılıp sonra silinmiş ya da değişmiş; numarası arşivle ortak satırlar · aday önerisi: aynı numaralı iki cari, sabit hat, yurt dışı, numarası eksik cari, cari yetkisi olmayan kişi, binlerce caride süre · form: insan hızı, Tab, fare, Enter; aynı adlı iki ürün; ürün bağlıyken adını değiştirme; yavaş ve sırası değişen yanıt; Kaydet'e yanıt beklenirken basma · tarih kutusu: yarım yazılan gün, silinen gün, 29 Şubat, Geçerlilik boş (Süresiz) kalabilmeli · her tür kayıt dolu formla açılıp dokunulmadan kaydedilince hiçbir bilgi değişmemeli (cariye bağlı, elle yazılan, carisi silinmiş, siparişi silinmiş, reddedilmiş, dövizli) · başka kişinin bu arada değiştirdiği belge · sunucuya doğrudan boş, null ya da eksik alan gönderilmesi

## SORUSU OLMAYAN İŞLER (kararı önceki sürümde verildi)

- Aşağıdaki hatalar düzeltildi. Her biri için iki soru: düzeltme gerçekten tam mı, yanında başka bir şeyi bozdu mu?
- HATA 1 (WhatsApp, üç okuyucu: sunucu, Belge Paylaş kutusu, cari kartı): yurt dışı numaranın sonundaki ek " - 12", "( 2 )", üç haneli ek ve "+(47) …" yazımında numaraya katılıyordu. Beklenen: S-258-22 = A; Türk numaralarının okunuşu hiç değişmez.
- HATA 2 (Devri Geri Al): 2.5.7 ile yapılmış devirden sonra yazılan teklif ve siparişler, geri almadan önce gösterilen "devirden sonra girilen kayıt" sayısında yoktu; kullanıcı "kayıt yok" görüp belgelerini kaybederdi. Beklenen: eklenen, değişen ve silinen kayıtlar bugünkü kurallarla, teklif ve sipariş dahil sayılır; hiçbir kayıt iki kez sayılmaz.
- HATA 3 (teklifin kabulü): "Bu Müşteri Kayıtlı Olabilir" önerisi, telefonu cari kartında başka biçimde yazılmış müşteriyi bulmuyordu. Beklenen: aynı numara hangi biçimde yazılırsa yazılsın önerilir; başka numara önerilmez.
- HATA 4 (teklif ve sipariş formu): ürün adı hızlı yazılıp Enter'a basılınca önceki harflerin listesindeki ilk ürün satıra geliyordu. HATA 5: Stok Kodu / barkod + Enter'ın yanıtı beklenirken yazılan miktarın rakamları karışıyordu. Beklenen: satırdaki ürün, fiyat ve miktar kullanıcının yazdığıdır.
- HATA 6 (form ve kabul penceresi, sunucu): 31.11.2026 gibi olmayan gün sessizce bugüne, Süresiz'e ya da boşa dönüyordu. HATA 7 (kabul): listeden seçilmemiş cari adı sessizce yeni cari açıyordu. HATA 8 (kabul): miktarı boş kalan kalem siparişten sessizce düşüyordu. Beklenen: hepsinde kaydetmez, ne yapılacağını söyler.
- HATA 9: carisi silinmiş teklif dokunulmadan kaydedilince posta kodu, ülke ve cari bağı siliniyordu. Beklenen: dokunulmadan kaydet hiçbir bilgiyi değiştirmez. HATA 10: süresi dolmuş teklif cari silmeyi engelliyordu; engel yalnız bekleyen teklif ve açık siparişte olmalı.
- HATA 11: dolu form açıkken Hızlı Arama'dan başka belgeye geçilince yazılanlar sorulmadan siliniyordu. HATA 12: 1024 genişlikte KDV "%10" yerine "%1" gibi okunuyordu.
- "Faturaya Dönüştür", "Kaydet ve Hemen Faturala" ve faturadaki kapora kutusu sonraki pakettedir; eksik olmaları bulgu değildir.

## KULLANICININ YANITLADIĞI SORULAR (AYNEN; seçilen şık işaretli)

### S-258-22 · Yurt dışı telefonun sonundaki ek
Almanya'daki müşterinin telefonunu "+49 1512 3456789 (2)" diye yazdınız. Program sondaki 2'yi de numaraya katıyor; WhatsApp iletisi yanlış numaraya gidiyor.

- A (ÖNERİ): Sondaki "(2)" ya da "-12" numaraya katılmasın, ileti doğru kişiye gitsin.
- B: Böyle numara geçersiz sayılsın, ileti gitmesin; siz düzeltin.
- C: Uç durum, böyle kalsın.

**KULLANICININ YANITI: A**

### S-258-47 · Teklifler nerede açılsın?
Sol menüde bugün 14 başlık var; Fatura penceresinde yer var.

- A (ÖNERİ): Fatura penceresinin üstünde: Faturalar · Teklifler · Siparişler. + Yeni menüsünde de Teklif olur.
- B: Sol menüde ayrı bir Teklif ve Sipariş başlığı.
- C: İkisi de.

**KULLANICININ YANITI: C**

### S-258-52 · Teklif yazmadan sipariş — YANITLANDI: A (31.12.2026, AYNEN "a şıkkı")
Siparişler'de "+ Yeni Sipariş" de olur. 2.5.8-TEKLIF-PLANI.md bölüm 8b.

**KULLANICININ YANITI: A**

## BAŞ MİMAR YORUMLARI (değerlendirin: karar metnine uyuyor mu?)

- Yurt dışı numarada tire hem ek ("- 12") hem numaranın kendi ayracı ("+7 912 345-67-89") olabilir. Tireden önceki rakamlar ülkesinin olağan numara boyundaysa sonrası ektir, kısaysa numaranın son parçasıdır.
- Kabulde miktar boşsa kaydedilmez; kalem siparişe girmeyecekse kullanıcı 0 yazar.
- Enter, önceki harflerin listesinden ürün seçmez: yazılan adla bire bir tutan tek ürün varsa o gelir, yoksa yeni liste açılır.
- Carisi silinmiş teklifte yalnız Yetkili değişirse cari bağı durur; alıcının başka bir bilgisi elle değişirse bağ kalkar. Adres, ilçe ya da il değişirse formda görünmeyen posta kodu ve ülke silinir.
- Bekleyen teklifi ya da açık siparişi olan cari silinmez; süresi dolmuş ve reddedilmiş teklif engel değildir.
