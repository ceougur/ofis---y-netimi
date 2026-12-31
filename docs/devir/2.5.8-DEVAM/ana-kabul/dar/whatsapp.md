# DAR KONTROL — whatsapp: WhatsApp bağlantısı kendiliğinden yenilensin; üç küçük düzeltme

Önce `ORTAK.md` (aynı klasör) okunur ve uygulanır.

- YENİ ağaç: `/tmp/claude-0/s/464153500745/scratchpad/kabul258/whatsapp/yeni` (102521863)
- ESKİ ağaç: `/tmp/claude-0/s/464153500745/scratchpad/kabul258/teklif-sunucu/eski` (2.5.7)
- FARK: `git -C /tmp/claude-0/s/464153500745/scratchpad/kabul258/whatsapp/yeni diff 5e0fc9d3e 102521863 -- server client bulut test package.json`
- BAKILACAK YERLER (yön verir, sınırlamaz): kime kaç kez ilkesi (kesin almadıysa sayılmaz · almış olabilirse elenir · aldıysa aynı dönemde elenir) her yeni yolda aynen mi · yenileme yarıda kesilirse, iki süreç aynı anda yenilerse, saat geri alınırsa, bilgisayar uyursa · süresi bitmiş bağlantıda ileti ne oluyor · kod ya da gizli bilgi günlüğe, Destek Dosyası'na, yanıta sızıyor mu · yedekten geri yüklenen eski bağlantı · yetkisiz kullanıcı · yurt dışı ve yurt içi numara biçimleri

## SORUSU OLMAYAN İŞLER (kararı önceki sürümde verildi)

- 16/1: bağlı WhatsApp hesabının Meta izni süresi dolmadan kendiliğinden yenilenir; kullanıcı her 60 günde bir yeniden bağlanmaz.
- 16/2: yeniden bağlanınca geçmiş iletilerin eşitlenmesi sürerken ekranda ne olduğu yazar.

## KULLANICININ YANITLADIĞI SORULAR (AYNEN; seçilen şık işaretli)

### S-258-24 · Meta'ya günde 2.000 soru
Bir ofisin Meta'ya günde yaklaşık 2.000 soru gönderdiği bildirilmişti. Programı bir gün boyunca izledim: olağan kullanımda günde 24-35 soru gidiyor, yani o sayının nedeni bu değil ve henüz bulunamadı. Yalnız tek durumda çok soruyor: günlük sınır dolmuşken Meta da arızalıysa, ertesi güne kalan ileti yüzünden dakikada iki kez (22 saatte 2.294). İleti kaybolmuyor.
Nedeni bulabilmem için iki bilgi gerekiyor; en alttaki kutuya yazabilirsiniz: WhatsApp › Gönderimler'de "Sürüyor" yazan eski bir iş var mı? Meta panelindeki kullanım dökümünde sayı hangi adresin yanında yazıyor?

- A (ÖNERİ): Meta "hayır" dedikçe program daha seyrek sorsun, en çok 10 dakikada bir. Asıl neden, bilgiler gelince ayrıca aranır.
- B: A'ya ek olarak, yarını bekleyen ileti varken hiç sormasın.
- C: Uç durum, böyle kalsın.

**KULLANICININ YANITI: A**

### S-258-22 · Yurt dışı telefonun sonundaki ek
Almanya'daki müşterinin telefonunu "+49 1512 3456789 (2)" diye yazdınız. Program sondaki 2'yi de numaraya katıyor; WhatsApp iletisi yanlış numaraya gidiyor.

- A (ÖNERİ): Sondaki "(2)" ya da "-12" numaraya katılmasın, ileti doğru kişiye gitsin.
- B: Böyle numara geçersiz sayılsın, ileti gitmesin; siz düzeltin.
- C: Uç durum, böyle kalsın.

**KULLANICININ YANITI: A**

### S-258-23 · Bozulan kayıt yüzünden program açılmıyor
Elektrik kesildi, WhatsApp'ın ya da e-Fatura'nın gönderim kaydı bozuldu. Ertesi sabah program hiç açılmıyor; cariye, kasaya da giremiyorsunuz. Çok seyrek, ama olursa iş durur.

- A (ÖNERİ): Program açılsın. WhatsApp kaydı bozulduysa yalnız gönderim kapalı dursun, nedeni yazsın; yönetici tek düğmeyle açsın, kimseye ikinci kez ileti gitmez (tek istisna: aynı gün şirket eski bir yedekten de geri yüklendiyse). e-Fatura sayacı bozulduysa program onu kayıtlarınızdan yeniden kursun.
- B: Program bozuk kaydı kendisi kenara alıp gönderimi sormadan sürdürsün.
- C: Uç durum, böyle kalsın.

**KULLANICININ YANITI: A**

## BAŞ MİMAR YORUMLARI (değerlendirin: karar metnine uyuyor mu?)

- Süresi dolmak üzere olan bağlantı anahtarı, yenilenmek için DestekOfis'in kapıcısına şifreli bağlantıyla (HTTPS) gider; kapıcı onu saklamaz, yeni anahtarı programın kendi anahtarına şifreleyip döner.
- Yenileme bitişe 30 gün kala başlar, günde en çok bir kez denenir; Meta kabul etmezse eski anahtar ve eski bitiş günü aynen kalır, kartta kısa neden yazar.
- "Bozuk Kaydı Kenara Al" programı yeniden başlatmaz. Kayıt bozukken yalnız gönderim kapalıdır; bağlantı, KVKK silmesi, geri yükleme ve yıl sonu devri açıktır.
- Bozuk e-Belge sayacı düğme istemeden kendiliğinden yeniden kurulur; yöneticiye bir kez bildirilir.
