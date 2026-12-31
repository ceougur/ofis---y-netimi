# Teklif ve Sipariş — kural özeti (bağımsız model için girdi)

Yazan: ana oturum. KESİNLEŞTİ: 31.12.2026 11.00 (planın denetimi ve kullanıcının S-258-54, 55, 56 yanıtları işlendi).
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
