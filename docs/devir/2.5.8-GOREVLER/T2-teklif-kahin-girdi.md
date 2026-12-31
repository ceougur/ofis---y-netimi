# Teklif ve Sipariş — kural özeti (bağımsız model için girdi)

Yazan: ana oturum, 31.12.2026. TASLAK: planı okuyan bağımsız ajanın bulguları ve kullanıcının varsa yeni yanıtları işlenince kesinleşir; kesinleştiği gün bu satır silinir.
Bu dosya programın dosya, alan ve uç adını, iç davranışını ANLATMAZ; yalnız kullanıcının gördüğü kuralı yazar. Etiket: [KULLANICI] karar · [PLAN] baş mimar kuralı (kullanıcıya gösterildi).

## 1. Belgeler
- Teklif: alıcı (kayıtlı cari ya da yalnız yazılmış bilgiler), tarih, geçerlilik günü, kalemler (ürün ya da serbest satır, miktar, birim, birim fiyat, satır iskontosu %, KDV %), KDV dahil / hariç, genel iskonto, para birimi. Alıcısı yazılmış teklif cari AÇMAZ. [KULLANICI]
- Sipariş: kabul edilen tekliften doğar ya da teklif yazılmadan doğrudan açılır; doğrudan açılanda cari zorunludur ve var olan caridir. Sonrası ikisinde aynıdır. [KULLANICI, S-258-52 = A]
- Teklif ve sipariş cari bakiyesini, taksiti, Kasa'yı, bankayı, stok miktarını, KDV'yi ve defteri DEĞİŞTİRMEZ. [KULLANICI]
- Belge toplamı, aynı kalemlerle kesilmiş TEK faturanın toplamıyla kuruşu kuruşuna aynıdır (tevkifatsız faturada; tevkifat ve istisna teklifte yoktur, faturada seçilir). Parça parça faturalanan siparişte her fatura kendi içinde yuvarlanır; toplam birkaç kuruş ayrılabilir. [PLAN; S-258-54 yanıtı bekleniyor]

## 2. Teklifin durumu
Bekliyor → Kabul Edildi ya da Reddedildi. Geçerlilik günü geçen Bekliyor teklif "Süresi Doldu" görünür (günün kendisi dahil geçerlidir); yine de kabul edilebilir, program önce sorar. Ret geri alınabilir. Kabul edilmiş teklif değiştirilemez, ikinci kez kabul edilemez. Siparişi silinirse yeniden kabul edilebilir ("Kabul Edildi, Siparişi Yok"). [PLAN]
Kabulde miktar DÜŞÜRÜLEBİLİR (sıfıra inen satır siparişe girmez), artırılamaz; teklifin aslı değişmez. Kabul edilen teklifin carisi yoksa cari açılır ya da var olan seçilir; ikisi de bakiyeyi değiştirmez. [KULLANICI + PLAN]

## 3. Siparişin kalanı (asıl model)
- Her sipariş satırı için: faturalanan = o satırdan yazılmış, KAYDEDİLMİŞ ve yaşayan faturalardaki miktarların toplamı. Kalan = sipariş miktarı − faturalanan. Kalan eksiye düşerse 0 gösterilir, faturalanan olduğu gibi yazılır. [PLAN]
- Taslak fatura faturalanan sayılmaz; ayrıca "taslakta" miktarı olarak gösterilir. [PLAN]
- Fatura iptal edilir ya da silinirse miktarı kalana döner. Silinen fatura geri yüklenirse yeniden düşer (bu sürümden sonra silinenler etkisiyle döner). [PLAN; geri yükleme: KULLANICI]
- Fatura düzenlenince yeni miktar geçerlidir; satırı silinirse o satırın miktarı kalana döner; siparişe bağlı olmayan yeni satır siparişi etkilemez. [PLAN]
- İade kalanı DEĞİŞTİRMEZ; iadenin iptali de. [PLAN]
- Faturayı kopyalamak ya da tekrarlatmak siparişe bağ taşımaz; İPTAL EDİLMİŞ siparişli faturanın kopyası taşır. Ürünü ya da birimi değiştirilen satır siparişten kopar. [PLAN]
- Kalandan fazla fatura ancak kullanıcı "Yine de Kaydet" derse yazılır; silinen faturanın geri yüklenmesi siparişi aşıyorsa o da ancak onayla yapılır. [PLAN]
- Bir faturadaki bağlı satırların hepsi aynı siparişindir; aynı sipariş satırı bir faturada birden çok satırda geçebilir, toplanır. [PLAN]

## 4. Siparişin durumu
Açık (hiç faturalanmadı) · Kısmen Faturalandı · Tamamlandı (her satırın kalanı 0) · Kapatıldı (kullanıcı "Kalanı Kapat" dedi; hiç faturası yoksa "İptal Edildi"). Kapatılan siparişten fatura kesilmez; "Yeniden Aç" ile kaldığı yerden sürer. Kapatılmış siparişin faturası silinirse sipariş kapalı kalır. [PLAN]
Sipariş düzenlenebilir; bir satırın miktarı faturalananın altına inemez, faturalanmış satır silinemez. Faturası (taslak dahil) olan sipariş silinemez. Teklifin yaşayan siparişi varken silinmiş eski siparişi geri yüklenemez; siparişi silinmiş fatura, sipariş geri yüklenmeden geri yüklenemez. [PLAN]
"Siparişte" miktarı (ürün başına) = kapatılmamış siparişlerin o üründeki kalanlarının toplamı. [KULLANICI]

## 5. Numara
Teklif ve sipariş ayrı sıradadır; her takvim yılında 1'den başlar, belgenin KAYIT tarihine değil belge tarihinin yılına göre. Silinen numara yeniden verilmez. [PLAN]

## 6. Yıl sonu
Devirden sonra teklif ve siparişler iki dosyada da aynı numarayla durur; yeni yılda kalan, geçen yıl kesilmiş faturalar da sayılarak bulunur: 100'ün 60'ı Aralık'ta faturalandıysa yeni yılda 40. Devirsiz yürütülen ikiz dosyayla her sayı aynıdır. Devri yenileme çalışmasında teklif / sipariş yazılmaz, siparişten fatura kesilmez; o çalışmada geçen yılın faturası iptal edilirse çalışma bitince yeni yılın kalanı ona uyar. [PLAN]

## 7. Kapora
- Kapora cariye yazılan bir tahsilattır; siparişin kendisinde para tutulmaz. Sipariş iptal edilse de para müşterinin alacağı olarak durur. [KULLANICI ilkesi + PLAN]
- Kapora bugünkü kuralla en eski borçtan başlayarak kapatır. [KULLANICI, S-258-45]
- Taksitli faturada "Önce Avansı Düş" seçimi vardır; siparişten kesilende işaretli, siparişsiz kesilende işaretsiz gelir, kullanıcı değiştirebilir. [KULLANICI, S-258-51 = A]
- İşaretsizken fatura toplamı (peşin düşülmüş) bölünür, avans kayıttan sonra bugünkü sırayla borçlara gider: avans 5.000, 30.000'lik 5 taksit → 5 × 6.000, ilk taksitte 1.000 kalır. [KULLANICI]
- İşaretliyken taksitlenecek tutar = fatura toplamı − peşin alınan − avansın o faturaya gerçekten düşen kısmı. [KULLANICI, S-258-44] Örnekler (30.000'lik fatura, 5 taksit): kapora 5.000, borç yok → 5 × 5.000 · kapora 5.000, eski borç 3.000 → 5 × 5.600 · kapora 5.000, eski borç 6.000 → 5 × 6.000.
- Kaporası düşülmüş taksitli fatura sonradan değişirse kaporanın kaç sayılacağı ve süren (günü gelmemiş) taksitleri olan müşterinin kaporası: [S-258-55 ve S-258-56 yanıtı bekleniyor; yanıt işlenmeden kâhin başlatılmaz]
