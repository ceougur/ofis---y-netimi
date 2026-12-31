# Teklif ve Sipariş — kural özeti (bağımsız model için girdi)

Yazan: ana oturum. KESİNLEŞTİ: 31.12.2026 11.00 (planın denetimi ve kullanıcının S-258-54, 55, 56 yanıtları işlendi). NETLEŞTİRME: 31.12.2026 12.00, bölüm 8 (modelin 14 sorusu ve ikinci gözün raporu yanıtlandı).
Bu dosya programın dosya, alan ve uç adını, iç davranışını ANLATMAZ; yalnız kullanıcının gördüğü kuralı yazar. Etiket: [KULLANICI] karar · [PLAN] baş mimar kuralı (kullanıcıya gösterildi).
Miktar en çok 3, tutar 2 ondalıktır. Sıralama ve "önce / sonra" her yerde TARİHE göredir, kaydın ne zaman yazıldığına göre değil; başka türlüyse yazılıdır.

## 1. Belgeler
- Teklif: alıcı (kayıtlı cari ya da yalnız yazılmış bilgiler), tarih, geçerlilik günü, kalemler (ürün ya da serbest satır, miktar, birim, birim fiyat, satır iskontosu %, KDV %), KDV dahil / hariç, genel iskonto, para birimi. Alıcısı yazılmış teklif cari AÇMAZ. [KULLANICI]
- Sipariş: kabul edilen tekliften doğar ya da teklif yazılmadan doğrudan açılır; doğrudan açılanda cari zorunludur ve var olan caridir. Sonrası ikisinde aynıdır. [KULLANICI, S-258-52 = A]
- Teklif ve sipariş cari bakiyesini, taksiti, Kasa'yı, bankayı, stok miktarını, KDV'yi ve defteri DEĞİŞTİRMEZ. [KULLANICI]
- Belge toplamı, aynı kalemlerle kesilmiş TEK faturanın toplamıyla kuruşu kuruşuna aynıdır (tevkifat ve istisna teklifte yoktur, faturada seçilir). Parça parça faturalanan siparişte her fatura kendi içinde yuvarlanır; toplam birkaç kuruş ayrılabilir ve böyle kalır. [PLAN; KULLANICI, S-258-54 = A]
- Kalemden toplama giden kuruş hesabı bu modelin KAPSAMI DIŞIDIR: model faturanın toplamını olaydan hazır alır.

## 2. Teklifin durumu
- Bekliyor → Kabul Edildi ya da Reddedildi. Geçerlilik günü geçen Bekliyor teklif "Süresi Doldu" görünür (günün kendisi dahil geçerlidir; günü boşsa süresizdir); yine de kabul edilebilir, program önce sorar, onaysız kabul reddedilir. [PLAN]
- Ret geri alınabilir (yeniden Bekliyor / Süresi Doldu). Reddedilmiş teklif kabul edilemez ve değiştirilemez; önce ret geri alınır. [PLAN]
- Siparişe dönmüş teklif değiştirilemez, silinemez, reddedilemez, ikinci kez kabul edilemez. Siparişi silinirse durumu "Kabul Edildi, Siparişi Yok" olur ve yeniden kabul edilebilir; yeni sipariş yeni numara alır. [PLAN]
- Kabulde miktar DÜŞÜRÜLEBİLİR (sıfıra inen satır siparişe girmez), artırılamaz; bütün satırları sıfıra inen kabul reddedilir; teklifin aslı değişmez. Teklifin carisi yoksa cari açılır ya da var olan seçilir; ikisi de bakiyeyi değiştirmez. [KULLANICI + PLAN]

## 3. Siparişin kalanı (asıl model)
- Her sipariş satırı için: faturalanan = o satırdan yazılmış, KAYDEDİLMİŞ ve yaşayan faturalardaki miktarların toplamı. Kalan = sipariş miktarı − faturalanan. Kalan eksiye düşerse 0 gösterilir, faturalanan olduğu gibi yazılır (artanı "fazla"dır). [PLAN]
- Taslak fatura faturalanan sayılmaz; ayrıca "taslakta" miktarı olarak gösterilir. Taslak kaydedilince (fatura olunca) taslaktan çıkar, faturalanana girer. [PLAN]
- Fatura iptal edilir ya da silinirse miktarı kalana döner. Silinen fatura geri yüklenirse yeniden düşer. İptal geri alınmaz. [PLAN; geri yükleme: KULLANICI]
- Fatura düzenlenince yeni miktar geçerlidir; satırı silinirse o satırın miktarı kalana döner; siparişe bağlı olmayan yeni satır siparişi etkilemez. [PLAN]
- İade kalanı DEĞİŞTİRMEZ; iadenin iptali de. [PLAN]
- Faturayı kopyalamak ya da tekrarlatmak siparişe bağ taşımaz; İPTAL EDİLMİŞ siparişli faturanın kopyası taşır. Ürünü ya da birimi değiştirilen satır siparişten kopar (miktarı kalana döner). [PLAN]
- FAZLA SORUSU: siparişten fazla yazmak ancak kullanıcı "Yine de Kaydet" derse olur; onaysızsa reddedilir. [PLAN]
  - Fatura kaydedilirken: öbür kaydedilmiş faturalar + bu fatura > sipariş miktarı ise. (Taslaklar sayılmaz.)
  - Taslak kaydedilirken: kaydedilmiş faturalar + ÖBÜR taslaklar + bu taslak > sipariş miktarı ise.
  - Kaydedilmiş fatura düzenlenirken: yalnız o sipariş satırının bu faturadaki miktarı ARTIYORSA aynı denetim; miktarı artmayan satır için soru gelmez.
  - Silinen fatura geri yüklenirken: öbür kaydedilmiş faturalar + bu fatura > sipariş miktarı ise.
- Bir faturadaki bağlı satırların hepsi aynı siparişindir; aynı sipariş satırı bir faturada birden çok satırda geçebilir, toplanır. Siparişe bağlı faturanın carisi değiştirilemez. [PLAN]

## 4. Siparişin durumu
- Açık (yaşayan kaydedilmiş faturası yok) · Kısmen Faturalandı · Tamamlandı (her satırın kalanı 0) · Kapatıldı (kullanıcı "Kalanı Kapat" dedi; yaşayan kaydedilmiş faturası yoksa adı "İptal Edildi"). "Kalanı Kapat" yalnız Açık ve Kısmen Faturalandı durumunda yapılır; "Yeniden Aç" ile kaldığı yerden sürer. [PLAN]
- Kapatılmış siparişten yeni fatura ve taslak yazılmaz, taslağı faturaya çevrilmez, sipariş düzenlenmez. Var olan faturası düzenlenebilir, iptal edilebilir, silinebilir, silinen faturası geri yüklenebilir (fazla sorusu aynen); sipariş kapalı kalır. [PLAN]
- Açık sipariş düzenlenebilir; bir satırın miktarı faturalananın altına inemez, faturalanmış ya da taslak faturada geçen satır silinemez. Yaşayan faturası ya da taslağı olan siparişin carisi ve para birimi değiştirilemez. [PLAN]
- Yaşayan faturası ya da taslağı olan sipariş silinemez (iptal edilmiş ve silinmiş fatura engel değildir). Silinen sipariş geri yüklenebilir; teklifin yaşayan başka siparişi varken eskisi geri yüklenemez. Siparişi silinmiş fatura, sipariş geri yüklenmeden geri yüklenemez. [PLAN]
- "Siparişte" miktarı (ürün başına) = kapatılmamış ve silinmemiş siparişlerin o üründeki kalanlarının toplamı. [KULLANICI, S-258-46 = A]

## 5. Numara
Teklif ve sipariş ayrı sıradadır; her takvim yılında 1'den başlar, belgenin yazıldığı güne değil belge tarihinin yılına göre. Silinen numara yeniden verilmez; geri yüklenen belge kendi numarasıyla döner; belge tarihi sonradan başka yıla düzeltilirse numara değişmez. [PLAN]

## 6. Yıl sonu
- Devirden sonra teklif ve siparişler iki dosyada da aynı numarayla durur; yeni yılda kalan, geçen yıl kesilmiş faturalar da sayılarak bulunur: 100'ün 60'ı Aralık'ta faturalandıysa yeni yılda 40. Devirsiz yürütülen ikiz dosyayla her sayı aynıdır. [PLAN]
- Devri yenileme çalışmasında teklif / sipariş yazılmaz, siparişten fatura kesilmez (reddedilir); o çalışmada geçen yılın faturası iptal edilirse çalışma bitince yeni yılın kalanı ona uyar. [PLAN]

## 7. Kapora
KAPSAM: tahsilat (karta ya da faturaya bağlanmadan), taksitsiz borç, süren taksit kartı, taksitli fatura; ilk kayıt ve sonradan değiştirme. İade, değersiz alacak, çek / senet, karttan alınan tahsilat ve taksitleri elle değiştirilmiş kart KAPSAM DIŞIDIR (başka modeller bakar): model onları üretmez.
- Kapora cariye yazılan bir tahsilattır; siparişin kendisinde para tutulmaz. Sipariş iptal edilse de para müşterinin alacağı olarak durur. [KULLANICI ilkesi + PLAN]
- PARANIN SIRASI: tahsilat, kendi gününde açık olan borçları (GÜNÜ GELMEMİŞ taksitler dahil) vadesi en önce gelenden başlayarak kapatır; vadeler eşitse belge tarihi eski olan önce gelir. Artan para avans olarak bekler ve sonraki günlerde doğan borca, o borcun gününde, aynı sırayla gider. Kapanmış borç, sonraki tarihli bir borç yüzünden yeniden açılmaz. Aynı günde hem borç hem tahsilat varsa borç önce sayılır. Vadesiz borcun vadesi kendi günüdür. Geriye dönük tarihle girilen borç, o tarihte varmış gibi sıraya girer. [KULLANICI: 2.5.0 kararları; S-258-45 = A; S-258-56 = A: taksiti süren müşterinin yeni iş için verdiği kapora da bu sıraya uyar]
- "Önce Avansı Düş" seçimi yalnız taksitli satış faturasında vardır; siparişten kesilende işaretli, siparişsiz kesilende işaretsiz gelir, kullanıcı ikisinde de değiştirebilir. [KULLANICI, S-258-51 = A]
- İşaretsizken: fatura toplamı − peşin alınan, taksitlere bölünür; avans kayıttan sonra yukarıdaki sırayla borçlara gider. [KULLANICI]
- İşaretliyken: taksitlenecek tutar = fatura toplamı − peşin alınan − DÜŞEN AVANS. [KULLANICI, S-258-44 = A]
- DÜŞEN AVANS = fatura tarihine kadar (o gün DAHİL) alınmış paradan, bu fatura taksitsiz ve vadesi kendi günü olan tek bir borç olsaydı yukarıdaki sırayla ona düşecek tutar; en çok fatura toplamı − peşin. Fatura tarihinden SONRA alınan para kapora sayılmaz, taksitlere gider. [KULLANICI, S-258-44 ve S-258-55 = A; tarih sınırının sözü PLAN]
- Düşen avans faturanın kendi gününe vadeli, taksitlere bölünmemiş kısmıdır; borcun geri kalanı taksitlerdedir. O parayı sonradan başka şey götürürse (tahsilat silinir, araya daha eski borç girer) açılan kısım yeniden borçtur, vadesi fatura günüdür. [PLAN]
- Taksitlenecek tutar 0 ise taksit kartı yoktur. Bölme: son taksit dışındaki taksitler eşittir, kuruş farkı son taksittedir, toplamları kuruşu kuruşuna taksitlenecek tutardır. [PLAN]
- FATURA SONRADAN DEĞİŞİRSE: toplam, peşin, taksit planı (adet, ilk vade, aralık) ya da "Önce Avansı Düş" seçimi değiştiyse düşen avans AYNI tanımla yeniden bulunur ve kart yeniden bölünür; hiçbiri değişmediyse kart AYNEN kalır (araya başka kayıt girmiş olsa da). [KULLANICI, S-258-55 = A; PLAN]
- Cari borcu her an = borçların toplamı − tahsilatların toplamı; kapora kuralı bunu hiç değiştirmez.

Kullanıcıya gösterilmiş örnekler (30.000'lik fatura, 5 taksit, peşin yok, seçim işaretli; yazılı değilse fatura 05.10, ilk vade 10.11):
| Durum | Taksitler | Cari borcu |
|---|---|---|
| kapora 5.000 (01.10), başka borç yok | 5 × 5.000 | 25.000 |
| aynı, seçim işaretsiz | 5 × 6.000; ilk taksitten 1.000 kalır | 25.000 |
| kapora 5.000, vadesi geçmiş eski borç 3.000 | 2.000 düşer: 5 × 5.600 | 28.000 |
| kapora 5.000, vadesi geçmiş eski borç 6.000 | düşmez: 5 × 6.000 | 31.000 |
| kapora 30.000 | taksit yok | 0 |
| kapora 5.000 (01.10); eski kart 5 × 1.000, ilk vadesi 10.11 | kapora eski kartı kapatır, düşmez: 5 × 6.000 | 30.000 |
| kapora 5.000 düştü; 10.11'de 5.000 ödendi; 15.11'de fatura 36.000 oldu | 5 × 6.200; ilk taksitten 1.200 kalır | 26.000 |

## 8. Netleştirmeler (31.12.2026)
Burada yazılan, yukarıdaki genel cümlenin önüne geçer. [BUGÜN] = yayındaki sürümün gerçek davranışı; ana oturum programda denedi, 2.5.8'de değişmez. Tek tırnaktaki adlar modelin kendi red sınıflarıdır.

### Teklif ve sipariş
- N1 (SORU 1). Siparişi silinmiş teklif ("Kabul Edildi, Siparişi Yok"), Bekliyor teklif gibi düzenlenir, silinir, reddedilir ve yeniden kabul edilir. Geçerlilik günü geçmişse kabulde süre sorusu yine gelir. [PLAN]
- N2 (SORU 2). Reddedilmiş teklif silinebilir; geri yüklenince yine Reddedildi'dir. [PLAN]
- N3 (SORU 3). Geçerlilik BUGÜNE göre denetlenir; siparişe yazılan tarihe göre değil. Geçerlilik günü teklif tarihinden önce olamaz ('gecerlilik_once'); teklif tarihi geçerliliğin ötesine çekilirse de. [PLAN]
- N4 (SORU 4). Tamamlandı durumundaki sipariş düzenlenebilir: miktarı artırılınca ya da yeni satır eklenince Kısmen Faturalandı'ya döner (100 faturalandı, 120 yapıldı → kalan 20). Sınırları Kısmen Faturalandı'nınkiyle aynıdır. [PLAN]
- N5 (SORU 5). Yaşayan faturada ya da taslakta geçen sipariş satırı silinemediği gibi ürünü ve birimi de değiştirilemez ('faturali_satir_urunu'); fiyatı değişebilir, yazılmış faturayı etkilemez. YALNIZ iptal edilmiş ya da silinmiş faturada geçen satır serbesttir. Sonra o silinmiş fatura geri yüklenirse, siparişte karşılığı kalmayan satırı (silinmiş, ürünü ya da birimi değişmiş) siparişe BAĞSIZ döner: kalanı etkilemez, fazla sorusuna girmez. [PLAN]
- N6 (SORU 6). "Faturalananın altına inemez" yalnız miktarı AZALTILAN satıra bakar. 100'lük satırdan onayla 120 faturalandıysa: 100 olduğu gibi kalır (başka satır düzenlenebilir), 110 yapılabilir, 90 yapılamaz. [PLAN]
- N7 (SORU 8). Kapatılmış siparişin duran taslağı düzenlenemez, faturaya çevrilemez ('siparis_kapali'); silinebilir, silinen taslak geri yüklenebilir. Silinmiş taslak geri yüklenirken fazla sorusu TASLAK kuralıyla gelir (kaydedilmiş + öbür taslaklar + bu taslak). [PLAN]
- N8 (SORU 10). Düzenlenen faturaya eklenen satır siparişe bağsızdır; kopmuş satır yeniden bağlanmaz. Tersinin yolu yoktur, üretici üretmez. [PLAN]

### Yıl sonu
- N9 (SORU 11). Devirden sonra, yenileme çalışması dışında, kesim gününe kadarki (o gün dahil) tarihli fatura, tahsilat ve borç yeni yılın dosyasında yazılmaz, değiştirilmez, iptal edilmez, silinmez, geri yüklenmez ('kapanmis_yil'). Teklif ve sipariş bu yasağa GİRMEZ: iki dosyada da durur, yeni yılda düzenlenir, kapatılır, faturalanır. Kesim gününe kadarki tarihli taslak fatura varken devir yapılmaz ('kesim_oncesi_taslak'): önce kaydedilir ya da silinir. [BUGÜN]
- N10 (SORU 12). Yenileme çalışmasında teklif ve siparişte HİÇBİR değişiklik yapılmaz (yazma, düzenleme, silme, geri yükleme, kabul, ret, ret geri alma, Kalanı Kapat, Yeniden Aç); siparişten fatura ve taslak yazılmaz, taslak faturaya çevrilmez ('yenileme'). Geçen yılın faturası iptal edilebilir, silinebilir, geri yüklenebilir, miktarı azaltılabilir; siparişsiz fatura, tahsilat ve borç (kesim gününe kadarki tarihle) yazılıp düzeltilebilir; çalışma bitince yeni yıl ona uyar. Bağlı satırın miktarını ARTIRAN düzenleme bu çalışmada modelin kapsamı dışıdır, üretici üretmez. [PLAN]

### Fatura
- N11 (SORU 7). İptal edilmiş fatura düzenlenemez, silinemez, tekrarlanamaz ('iptal_edilmis'), yeniden iptal edilemez ('zaten_iptal'); kopyalanabilir. Taslak iptal edilemez, silinir ('taslak_iptal'). Yaşayan iadesi olan fatura düzenlenemez, iptal edilemez, silinemez ('iade_var'); önce iade iptal edilir. [BUGÜN]
  İptal edilmiş siparişli faturanın kopyası: kaynağın siparişi silinmişse ya da siparişin carisi artık kaynağınkinden başkaysa kopya bütünüyle BAĞSIZDIR; siparişte karşılığı kalmayan satırı (N5) bağsızdır; öbür satırları bağlıdır ve yeni fatura gibi fazla sorusuna, kapalı sipariş yasağına girer. [PLAN]
- N12. Numara sırası ile tarih sırası uyuşur ('numara_tarih_sirasi'): yeni fatura ve faturaya çevrilen taslak, son numaralı faturadan eski tarihli kaydedilmez; düzenlenen ya da geri yüklenen faturanın tarihi, numarası bir önceki ile bir sonraki faturanın tarihleri arasında kalır (eşit olabilir) ve başka yıla alınmaz. Numara kaydedilirken verilir, taslağın numarası yoktur; silinen numara yeniden verilmez. İptal edilmiş fatura sıradaki yerini korur, silinmiş fatura SAYILMAZ, iadeler ayrı sıradadır. Sıra bütün müşteriler için tektir, her yıl baştan başlar. [BUGÜN]
  Örnek: 05.10 ve 10.10 faturaları varken 08.10 tarihli yenisi reddedilir; 10.10'luk iptal edilmişse yine reddedilir, silinmişse kaydedilir. 06.10 tarihli taslak, 10.10 faturasından sonra o tarihle kaydedilmez; önce taslağın tarihi değiştirilir.
- N13. İlk vade fatura gününden önce olamaz, aynı gün olabilir; taksitsiz faturanın ve borcun vadesi de kendi gününden önce olamaz ('vade_once'). Fatura tarihi vadenin ötesine çekilirse de aynı red. Taslak yazılırken bakılmaz, faturaya çevrilirken bakılır. [BUGÜN]
- N14 (SORU 14). Peşin alınan para faturayla birlikte gider: fatura iptal edilince ya da silinince müşterinin alacağı olarak KALMAZ; geri yüklenince peşin de döner. [BUGÜN]

### Taksit ve kapora
- N15 (SORU 9b). Taksit payı = taksitlenecek tutar ÷ adet, kuruşun altı ATILIR; fark son taksittedir. 100,00 ÷ 6: 16,66 × 5 + 16,70 · 200,00 ÷ 3: 66,66 × 2 + 66,68 · 1.000,00 ÷ 7: 142,85 × 6 + 142,90. [BUGÜN]
- N16 (SORU 9c). Taksit vadesi ilk vadenin ay GÜNÜNÜ korur; o gün ayda yoksa ayın son günüdür, sonraki ayda asıl güne döner: 31.01, 28.02, 31.03, 30.04. [BUGÜN]
- N17 (yeni). Taksitsiz kaydedilmiş faturaya KENDİ peşini dışında para sayılmışsa (avans ya da sonra alınan tahsilat ona gitmişse; düzenlemeden önceki hâline bakılır) fatura sonradan taksitlendirilmez ('odeme_sayilmis'). [BUGÜN] Sayılmamışsa taksitlendirilir; "Önce Avansı Düş" ilk kayıttaki gibi gelir: siparişten kesilende işaretli, siparişsizde işaretsiz. [KULLANICI, S-258-51 = A] Taksitli faturayı taksitsize çevirmek serbesttir.
- N18 (SORU 13). Bölüm 7'deki "hiçbiri değişmediyse kart AYNEN kalır" olduğu gibi okunur: yalnız tarihi değişen fatura (N12 ve N13 içinde) ile silinip geri yüklenen fatura kartını ve düşen avansını aynen korur, araya başka kayıt girmiş olsa da; düşen kısmın vadesi faturanın yeni günüdür. [KULLANICI, S-258-55 = A] Siparişsiz faturanın CARİSİ değişirse düşen avans yeni carinin parasından aynı tanımla yeniden bulunur, kart yeniden bölünür. [PLAN]
- N19. Düşen kısım, vadesi aynı güne denk gelse de, kendi faturasının ilk taksitinden ÖNCE gelir: 05.10 faturası, ilk taksit 05.10, 5.000 kapora düştü → düşen kısım kapalı, ilk taksitin tamamı açık. [PLAN]

### Paranın sırası (bölüm 7'deki PARANIN SIRASI'nın eşitlik hâlleri)
- N20 (SORU 9a). Vadesi ve belge tarihi eşit iki borçtan önce YAZILAN önce kapanır. [BUGÜN]
- N21. BEKLEYEN avans (o günden ÖNCE alınmış, artmış para) aynı GÜN doğan birden çok borca YAZILIŞ sırasıyla gider: önce yazılan belge bütünüyle (taksitli faturada düşen kısım, sonra taksitleri vade sırasıyla), sonra öbürü; vadesi önce gelen öne GEÇMEZ. O gün ya da sonra alınan tahsilat ise açık borçlara her zamanki gibi vade sırasıyla gider. [KULLANICI: 2.5.0 kararları; BUGÜN]
  Avans 450 (30.09); 01.10'da önce 300 (vade 01.12), sonra 400 (vade 01.11) yazıldı → 300 kapanır, 400'den 250 kalır. Aynı para 01.10'da alınsaydı 400 kapanır, 300'den 250 kalırdı.
  Avans 13.000 (01.10); 05.10'da önce 12.000, sonra 24.000'lik taksitli iki fatura, seçim ikisinde de işaretsiz → ilkinin bütün taksitleri kapanır, ikincisinin ilk taksitinden 1.000 düşer.
- N22. Yazılış sırası kaydın İLK yazıldığı sıradır: düzenlenen fatura, borç ve tahsilat yerini korur [KULLANICI, S-255-12 = A]; silinip geri yüklenen, hiç silinmemiş gibi yerindedir [KULLANICI, S-258-31 = A]; taslak, faturaya çevrildiği anda yazılmış sayılır; carisi değişen fatura yeni caride o an yazılmış gibi sona girer. [BUGÜN]

### Beklenen çıktı
- N23. `nedenler` aynı anda geçerli BÜTÜN nedenlerdir; model ilk nedende durmaz.
- N24. Bu bölümden sonra modelin SORU listesi boşalır. Yine de iki türlü okunan bir yer bulunursa uydurulmaz, SORU yazılır ve model yalnız orada susar.

### Son dört soru (31.12.2026; BAŞ MİMAR KARARI, kullanıcıya gösterilecek; model bakımı teklif-fatura paketiyle toplu)
- N25 (SORU 1). Siparişli fatura silindi, sonra siparişin carisi başka müşteriye çevrildi; fatura geri yüklenirse kendi carisiyle ve siparişe BAĞSIZ döner (N11'in kopya için söylediği gibi). Siparişin kalan miktarı değişmez.
- N26 (SORU 2). Siparişi silinmiş teklif reddedildi ya da silindi; eski sipariş geri yüklenirse kabul edilir ve teklif yeniden "Kabul Edildi" olur (silinmiş teklif silinmiş kalır, siparişin teklif numarası yazılı durur). Program bunu iletisinde söyler.
- N27 (SORU 3). Siparişi silinmiş teklifin reddi geri alınırsa durumu, geçerlilik tarihine göre "Bekliyor" ya da "Süresi Doldu"dur.
- N28 (SORU 4). Bütün satırları siparişten kopmuş fatura sıradan faturadır; sonradan taksitlenirse "Önce Avansı Düş" İŞARETSİZ gelir (siparişsiz faturadaki gibi).
