> GEÇTİ (24.12.2026 16:08 UTC): bu taslak artık düzenlenmez; güncel metin `docs/2.5.5-DEGISIKLIKLER.md`, dal claude/ajan-255-kilavuz-ana (son aday kapısında birleşir).

# DestekOfis 2.5.5 — Değişiklikler

Sürüm notu (CHANGELOG / GitHub) kısadır; ayrıntı bu belgede, kullanıcının göreceği diliyle. Nasıl yapılır bilgisi Kullanım Kılavuzu'nda (Cari → "Gider Ödemesi", Taksitler,
Fatura → "Sil mi, İptal Et mi?", Raporlar → "Gelir Tablosu, Bilanço ve Büyük Defter", Yönetici İçin → "Yıl Sonu Devri").

Özet: 2.5.5 ile kira ve maaş gibi faturasız giderler cari kartından tek formla girilir; Raporlar'a Gelir Tablosu, Bilanço ve Büyük Defter gelir. İptal edilen faturanın kaydı
defterde kalır, iptal gününe ters kayıt yazılır; böylece kapanmış ayın sayıları sonradan değişmez. Aynı faturayı iki kişi düzenlerken kimsenin yazdığı kaybolmaz, taksitli
faturanın tutarı değişince elle verilen vade ve notlar kalır. Yıl sonu devrinden sonra müşterilerin Gecikmiş Borç'u ve taksitleri, hiç devredilmemiş dosyadaki gibi görünür.

## 1. Gider Ödemesi ve Karşılığını Yaz

- **Gider Ödemesi (Karşılığını da Yaz):** Tedarikçi ya da Diğer türündeki caride − Ödeme formuna bu kutu geldi. İşaretleyip Gider Türü'nü seçince program gideri de yazar.
  Örnek: ev sahibi Ahmet Yılmaz'a 9.000 TL kira ödendi; gider 9.000, cari bakiyesi 0. Önceden karşılığını ayrıca Alacak Yaz ile girmek gerekiyordu.
- **Borcunuz varsa önce o kapanır.** Deniz Yapı'ya 3.000 TL borcunuz varken 12.000 TL öderseniz 3.000'i borcu kapatır, 9.000'i gider yazılır; form bunu kaydetmeden önce söyler.
  Ödeme borcunuzu aşmıyorsa kutu görünmez.
- **Bu caride hep işaretli gelsin:** her ay ödenen kirada kutu ve gider türü sonraki ödemede hazır gelir. Tek bir ödemede kutuyu
  kaldırmanız (ör. depozito) seçimi değiştirmez; kapatmak için bu kutunun kendi işaretini kaldırın.
- **Bir kısmı avanssa** iki ayrı ödeme girin: gider olanı kutuyla, avansı kutusuz (kutu işaretliyken borcunuzu aşan tutarın hepsi gider yazılır).
- **Cari kartında** karşılık ayrı satırdır (Gider Karşılığı · Kira); düzeltmek için satırdaki Ödemeyi Aç'a basın. Ödeme silinince karşılığı da silinir, geri yüklenince birlikte döner.
- **Karşılığını Yaz:** kutuyu işaretlemeden yaptığınız ödemeler Verilen Avans (Karşılığı Girilmedi) adıyla görünür: zilde Karşılığı Girilmedi başlığında, Raporlar → Vade Takip'te
  Verilen Avanslar süzgecinde. Tek ödemede Karşılığını Yaz, hepsi için Seçilenlerin Karşılığını Yaz. Yazılamayan ödemenin nedeni aynı pencerede okunur (dönem kilitli, çekle
  ödenmiş, faturaya bağlı). Önceden bu ödemeler zilde "Tahsilat alınmadı" altında duruyordu.
- **Telefonda** Ödeme Gir formunda da aynı kutu ve Gider Türü vardır.
- **Yeni gider türleri:** Gider Ödemesi'nde Maaş ve Personel; hem orada hem gider faturasında Finansman Gideri (Faiz, Kredi, Leasing, Faktoring).
- **Gider Raporu (Türüne Göre)** faturaları ve gider ödemelerini birlikte gösterir; Belge ve Gider Ödemesi ayrı sütunlardır.
- Kutu KDV indirmez, stopaj ve bordro hesaplamaz: KDV'li faturanız varsa Fatura → Hizmet ve Gider Alışı ile girin.

## 2. Alacak Yaz, Borç Yaz ve Değersiz Alacak

- **Alacak Yaz'ın nedeni:** müşteride Neden kutusu geldi: Diğer ya da İndirim / İskonto. İndirim seçilirse tutar Gelir Tablosu'nda satış indirimi olur.
- **Uyarı:** Değersiz Alacak yazılmış müşteriye, onu alacaklı duruma getirecek bir Alacak Yaz girerseniz program Değersiz Alacak Var penceresiyle sorar: gerçekten doğmuş bir
  alacaksa Yine de Kaydet, değersiz yazılan alacağın indirimiyse Vazgeç.
- **Değersiz Alacak'ta KDV payı:** Değersiz Alacak Yaz penceresine **KDV Payını İndirilecek KDV'ye Al (KDVK 29/4)** kutusu geldi; işaretsiz gelir, dokunmazsanız önceki gibi yazılır. İşaretlerseniz
  faturanın KDV'sinden bu tutara düşen pay İndirilecek KDV'ye, kalanı gidere yazılır; KDV Özeti'nde ayrı satırdır. Örnek: KDV'si 1.680 TL olan 10.080 TL'lik faturanın tamamında pay 1.680 TL. Alacak
  faturadan doğmadıysa ya da faturada KDV yoksa kutu kapalıdır ve nedeni yazar.
- Borç Yaz ve Alacak Yaz formları artık bunların faturasız düzeltme olduğunu, KDV ayrılmadığını yazar.
- **Çek / Senet'e geçiş:** Tahsilat ya da Ödeme formunda yol olarak Çek / Senet seçilince yazdığınız tarih ve açıklama evrak penceresine geçer.
- Devredilmiş yılda faturası olan caride kart artık "Bu carinin faturası yok" demez; devreden faturanın nerede olduğunu söyler. Cari ve taksit kartında Tablodaki Kayıt'ın
  adına tıklanınca kayıt tabloda açılır.

## 3. Gelir Tablosu, Bilanço, Büyük Defter

- **Gelir Tablosu ve Bilanço:** Raporlar → Tüm Raporlar → Mali Tablolar. Gelir Tablosu'nda dönemi, Bilanço'da tarihi seçin; yanında önceki dönem durur. Ekran, PDF ve Excel aynıdır.
- **Durum** kutusunda "Kesin Değil" yazıyorsa nedenleri raporda sıralanır (ör. açılış bakiyesi tamamlanmamış, önceki yılın KDV mahsubu eksik).
- **Büyük Defter:** Ana Defter grubunda; bir hesabın devreden bakiyesi, dönem hareketleri ve her satırdan sonraki bakiyesi. Müşteri ve tedarikçi hesaplarında tek cari de seçilir.
- **Yevmiye Defteri'nde Hesap süzgeci:** yalnız seçtiğiniz hesabın geçtiği kayıtlar gelir.
- **Kayda Git:** Büyük Defter satırından faturanın, carinin, taksit kartının, evrakın, ürünün, banka işleminin ya da o günün Kasa'sının ekranı açılır. Mali tabloların hesap
  satırlarında Büyük Defter düğmesi vardır.
- Bu raporlar büyük dosyada biraz bekletebilir. Siz bakarken yeni kayıt girilirse rapor kendiliğinden değişmez, "Kayıtlar değişti" yazar; yeni sayılar için Ön İzle'ye basın.
- Defter Türü seçilmemişse program ilk açılışta bir kez sorar; sonra Fatura Ayarları'ndan değiştirilir.
- Karışık listelerde alınan ile verilen, giriş ile çıkış birbirine eklenmez; her birinin kendi TOPLAM satırı vardır (çek / senet ve stok hareketi raporları).

## 4. Fatura iptali ve silme

- **İptal Et artık iz bırakır:** faturanın kaydı defterde kalır, iptal ettiğiniz güne ters kayıt yazılır; pencere günü önceden söyler. Örnek: Şubat'ın faturasını 5 Mart'ta iptal
  ederseniz Şubat'ın sayıları değişmez, azalış Mart'a yazılır. KDV Özeti'nde "İptal Edilen Satış Faturası" gibi ayrı satırdır. Önceden iptal, mahsup edilmiş ayı da değiştiriyordu.
- **Geçen yılın faturası:** Aralık faturasını Ocak'ta iptal ederseniz ters kayıt 31 Aralık'a yazılır. Aralık'ın KDV mahsubu yapılmışsa program durur ve yolu yazar: mahsubu geri
  alın, iptal edin, mahsubu yeniden yapın ya da bu yıl iade faturası kesin.
- **Sil ile İptal Et'in ayrımı:** Sil, yanlışlıkla girilmiş faturayı defterden tamamen kaldırır (Silinenler'e gider). KDV mahsubu yapılmış ayın faturası ve bu sürümde iptal
  edilmiş fatura silinmez; İptal Edilenler sekmesinde durur. Nedeni kartta yazar.
- **KDV İndirim Dönemi:** Yevmiye ve Büyük Defter'de, KDV'si başka ayda indirilen alışın KDV satırında dönemi yazar (ör. "KDV İndirim Dönemi: Ocak 2027").
- 2.5.4 ve öncesinde iptal edilmiş faturalar için geriye dönük kayıt yazılmaz.

## 5. Fatura düzenleme, tahsilat ve taksitler

- **Faturadan POS ile tahsilat:** fatura kartındaki + Tahsilat Ekle'de yol POS seçilince POS, taksit sayısı, komisyon ve bankaya geçecek tutar görünür; cari kartındaki formla aynıdır.
- **Müşterinin borcu faturadan azsa** form bunu yazar. Örnek: fatura 400, Alacak Yaz 100: kutuda 400 durur, altında "Müşterinin borcu ₺300,00, ₺100,00'yi Mahsup Et ile
  bu faturadan düşebilirsiniz." yazar.
- **Aynı faturayı iki kişi düzenlerse** sonradan kaydeden "Bu fatura siz bakarken değişti" uyarısını alır; ilk kişinin yazdığı kaybolmaz. Önceden ikinci kayıt ilkini siliyordu.
- **Taksitli faturanın tutarı değişince** taksitlere elle verdiğiniz vade ve notlar kalır, fark son taksite yazılır. Örnek: 900 TL, 3 × 300, ikinci taksit 25 Ocak "söz verdi";
  fatura 960 olunca 300 · 300 · 360. Kartın notu, grubu ve telefonu da korunur. Taksitlerine hiç dokunmadığınız kart önceki gibi eşit bölünür.
- **Tutar yanlışlıkla küçültülüp düzeltilirse** silinen taksitler eski vadesi ve notuyla geri gelir.
- **Fatura tarihi değişince**, programın kendi doldurduğu Vade Tarihi ve İlk Vade de ona göre değişir; elle yazdığınız vade değişmez.
- **Aynı gün, aynı vadeli iki faturadan biri düzenlenince** ödeme kapattığı faturada kalır.
- **Parayı kim aldıysa onda görünür:** başkasının kestiği faturaya sonradan peşin eklerseniz Kasa Hareketleri'nde o satırda sizin adınız yazar, öncekiler alanın adında kalır. Önceden
  fatura düzenlenince bütün satırlar düzenleyenin adına geçiyordu.
- **İadenin yalnız açıklaması düzeltilince** taksitlere dokunulmaz; miktar, fiyat, tarih ya da cari değişirse taksitler yeniden hesaplanır.
- **Mahsup edilmiş faturanın** tutarı mahsubun altına indirilmek ya da carisi değiştirilmek istenirse program nedenini ve önce mahsubu kaldırmanızı söyler.
- Taslak fatura kartında girilen ödeme ve vade görünür. Vadesi yazılmamış çek kaydetmeden önce, kaçıncı evrak olduğu söylenerek bildirilir.
- **Birim fiyat** kuruşun altındaysa (0,0745) stok listesinde, kartta, PDF ve Excel'de de tam yazar.

## 6. Çek / Senet ve Banka

- **Çek kartında düzeltilen numara, banka ve vade** cari ekstresinde, taksit kartında ve faturanın ödemelerinde de yenilenir. Önceden ekstrede eski numara kalıyordu. Elle yazdığınız
  açıklamalar değişmez.
- **Hesabın açılış tarihinden önceki bir güne** ödeme ya da tahsilat girerken uyarı artık hesap kutusunun altında yazar ve ne yapacağınızı söyler.
- **Banka özetinde** POS'tan hesaba geçen paranın komisyonu ayrıca çıkış sayılmaz.

## 7. WhatsApp ve hatırlatma

- **Ödeme Hatırlatma ve Cari Ekstresi iletisi:** karşılığı girilmemiş ödemeniz "vadesi geçmiş borç" sayılmaz. Örneğin karşılığı yazılmamış kira yüzünden ev sahibinize borç
  hatırlatması gitmez. Cari kartındaki Gecikmiş Borç değişmez. Ödünç verdiğiniz kişiye hatırlatma gitsin istiyorsanız carisini Müşteri türüyle açın.
- Elle gönderilen hazır metinler bakiyeye uyar: gecikmesi olmayana gecikme cümlesi, borcu olmayana "ödemeniz için teşekkür" yazılmaz.
- "+49 (0) 1512…" gibi yazılmış yurt dışı numara doğru kişiye açılır.

## 8. Yıl Sonu Devri

- **Borç sırası:** devirden sonra Gecikmiş Borç, taksitlerin kalanı ve Alacak Yaşlandırma, hiç devredilmemiş dosyadaki gibidir. Örnek: Aralık'ta üçüncü taksitini ödeyen müşterinin
  yeni yılda da üçüncü taksiti kapalı, birinci ve ikinci taksiti açıktır (önceden birinci taksit kapanmış görünüyordu).
- **Fiyatı olmayan ürün:** 31 Aralık'ta kartında alış fiyatı bulunmayan ürün, o yılın son fiyatlı girişinin fiyatıyla devredilir. Önceden değeri 0 TL oluyordu.
- **Karşılığı Girilmemiş Ödeme:** Ön Denetim, karşılığı yazılmamış ödemeleri cari, gün ve tutarıyla bildirir. Gider ise devirden önce Karşılığını Yaz ile kapatın; gerçekten avanssa bir şey
  yapmayın. Devir durmaz.
- **Devir öncesi zorunlu yedek alınamazsa** (disk dolu, dosya kullanımda) program nedenini, ne yapacağınızı ve verinizin değişmediğini yazar; Devri Yenile'de de. Önceden "Beklenmeyen Hata" yazıyordu.
- **Devri Yenile:** 2.5.4 ile yapılmış devirler de yenilenir. Duran yenileme, nedeni olan kaydı carisi, günü ve tutarıyla söyler. Yeni yılda iptal edilmiş iade ya da
  taksitlerini değiştirdiğiniz kart yüzünden gereksiz yere durmaz.
- Devredilmiş dosyada Bilanço, geçen yılın kârını yeni yılın kârından ayrı satırda gösterir.

## 9. Küçük düzeltmeler ve yetkiler

- **Görüşme Notu:** "kaydedildi" bildirimi yalnız not sunucuya ulaşınca çıkar; ulaşmadıysa Notu Kaydet ile yeniden gönderilir. Bu arada başka biri notu değiştirdiyse onun notu
  silinmez, size haber verilir. Dokunmadığınız not kutusu başkasının notunu ezmez.
- **Görevler:** listede kaydın adı yazar; kayıt kesin belliyse Kayda Git çıkar. Çok görevli ofiste kendi görevleriniz listeden düşmez.
- Yöneticinin eklediği ya da sildiği sütun, açık olan öbür ekranlarda da hemen görünür. Yüklenemeyen belgenin adı bildirimde yazar. Silme sorusu Kayıt Adı'nı söyler.
- **e-Belge görünümü:** Entegratör Ayarları → Görünüm → Önizle, yeni tarayıcı sürümlerinde de çalışır.
- **Küçük ekran:** Kasa, Cari, Taksitler ve Stok pencerelerinin üst düğmeleri sığmayınca alt satıra geçer.
- **Yönetim → Sistem:** Ofis Adı, Eksi Bakiye Denetimi ve Ağ Bağlantısı, kayıtlı değer okunmadan kaydedilemez.
- **Şirket Yetkisi Yok:** yetkili olduğu tek şirket silinen kullanıcı artık öbür şirkete düşmez; program ona yöneticiye başvurmasını söyler. Yönetici Yönetim → Şirketler →
  Kullanıcı Yetkileri'nden şirket işaretler.
- **POS Geçişini Onaylama** yetkisi artık Yetkiler penceresinde görünür. 2.5.4'te yetkileri kaydedilmiş avukat ya da muhasebe kullanıcısında bu yetki kapanmış olabilir: POS'unuz
  Elle Onay ile çalışıyorsa kutuyu kontrol edin.

## 10. Eski sürümden güncellerken

- Güncelleme ilk açılışta veri dosyasına yeni alanlar ekler, önce tam yedek alır; tutarlar, bakiyeler ve taksitler değişmez.
- 2.5.4 ile devir yaptıysanız Yönetim → Yıl Sonu Devri → Devri Yenile'yi bir kez çalıştırın (düzeltme girmeden Bitir'e basmanız yeterlidir): borç sırası ancak o zaman
  yukarıdaki gibi düzelir.
- Daha önce kutusuz girdiğiniz kira, maaş gibi ödemeler için Vade Takip → Verilen Avanslar'a bir kez bakın.

## Teslim notu

### BİLİNEN SINIRLAR
- **Yanlış fiyatla girilip iptal edilen (ya da silinen) alış:** ürün kartındaki Alış Fiyatı kendiliğinden geri dönmez; elle düzeltin. Düzeltilmezse yıl sonu devri de o fiyatı kullanır.
- Kartında da girişinde de fiyatı olmayan ürün devirde 0 TL ile açılır.
- Gider Ödemesi: açık borç ödeme gününün sonundaki hâliyle ölçülür, o gün sonradan girilen borç gideri değiştirmez. Çekle ya da senetle ödenen gider için önce Alacak Yaz ile borç
  girilir. Faturaya bağlı ödemenin fazlası için kutu yoktur. Telefonda "Bu caride hep işaretli gelsin" değiştirilemez.
- Taksitli faturada tutarla birlikte taksit sayısı, ilk vade ya da aralık da değiştirilirse taksitler yeni plana göre yeniden bölünür. Yeni fatura tarihi bir taksitin vadesini geçerse de öyledir.
- Aynı fatura uyarısı, siz düzenlerken e-Belge durumu değişirse ya da kaydınızın yanıtı bağlantı koptuğu için gelmediyse de çıkar; kartı yeniden açın.
- Önceki sürümde düzenlenip sırası kaymış fatura kendiliğinden eski yerine dönmez (toplam borç aynı). Önceki sürümde düzeltilmiş çekin ekstredeki eski numarası da kendiliğinden yenilenmez.
- Formda peşin ödemesi girilmiş fatura sonraki ay iptal edilirse, iki tarih arasındaki mizanda müşteri borçlu görünür; iptal gününden sonra doğrudur. O ayın Satış Faturaları raporu ile
  Gelir Tablosu da iptal edilen fatura kadar ayrışır.
- Şüpheli alacağı olan müşteride satıştan iade iptal edilirse, iade günü ile iptal günü arasındaki şüpheli alacak tutarı geriye dönük değişir; iptal gününden sonra doğrudur.
- Gelir Tablosu ve Bilanço kayıtlarınızdan hazırlanır; yasal mali tablo değildir. Amortisman, reeskont ve vergi karşılığı hesaplanmaz. Çok büyük dosyada ilk açılış bir dakikayı bulabilir.
- Büyük Defter'de, devredilmemiş dosyada gelir ve gider hesabının Devreden'i önceki yılı da içerir (Mizan ile aynı).
- 31 Aralık'ta kapanmış, yeni yılda yeniden açılan fatura Kapatılacak Fatura'da ve Mahsup Et'te seçilemez; tahsilatı fatura seçmeden girin, sonuç aynıdır.
- Devirden sonra iptal edilen Ocak iadesinin tutarı taksit kartına kendiliğinden dönmez (bakiye doğru); gerekirse Mahsup Et kullanın.
- Büyük dosyada yıl sonu devri 2.5.4'e göre biraz uzun sürer (100.000 hareketli dosyada yaklaşık 15 saniye; yılda bir kez).
- Normal borcu da olan şüpheli müşteride, Ocak'ta yazılan bir tahsilat geçen yılın faturasının açığını aşıyorsa, fazlası 31 Aralık kilitliyken normal borçtan, kilitsizken sıradaki borçtan düşer
  (2.5.4'teki gibi; toplam borç aynı, yalnız şüpheli ve normal ayrımı değişir).
- İptal Et penceresi açıkken gece yarısı geçerse ters kayıt yeni günün tarihiyle yazılır; pencerede dünün günü kalır. Yazılan gün iptalden sonra fatura kartında görünür.
- Carinin Mevcut Borcu'ndan açılmış taksit kartının içindeki faturada, Değersiz Alacak'ın KDV payı hesaplanmaz.
- Düzenlenen faturada satıcı bilgisi bugünkü firma bilginizle yenilenir (2.5.4'teki gibi).
- Banka Ayarları'ndan kaldırılmış bir masraf türüyle yazılmış masraf İşlemi Düzelt'te EFT olarak açılır: kaydetmeden önce türünü seçin (2.5.4'teki gibi).
- Dosya No ile verilmiş görevde, ofiste birden çok sayfa varsa Kayda Git çıkmaz. Başka bilgisayarda yazılan not, kart yeniden açılınca görünür.
- Bütün şirket kutuları elle kaldırılmış kullanıcı ilk şirketi (001) görür.
- 2.5.4'ten süren öbür sınırlar `docs/2.5.4-DEGISIKLIKLER.md` teslim notundadır. Bu sürümde düzelenler: aynı gün kesilmiş iki faturadan birinin düzenlenmesi, iadenin yalnız açıklamasının düzeltilmesi,
  devirden sonra taksit kartı değişen müşterinin gecikmişi, kart açılmadan önce alınmış para, Kayıt Tarihi kapsadığı borçtan eski kart, elle Gecikmiş Borç metni.

### Mali müşavirle kontrol edilecekler
- Değersiz Alacak'ta KDV payı: kutuyu yalnız mahkeme kararı ya da aciz vesikası gibi belgesi olan alacakta işaretleyin. Bu alacağı sonradan tahsil ederseniz indirdiğiniz KDV'nin düzeltilmesini
  müşaviriniz yapar; program bunu kendiliğinden yazmaz.
- Gider Türü seçimleri: Kira ve Maaş ve Personel net ödemeyi kaydeder; stopaj ve bordro kaydını müşaviriniz yapar.
- Türü seçilmemiş giderler ve nedeni Diğer olan Alacak Yaz kayıtları (Sınıflandırılmamış): Gelir Tablosu'nda genel yönetim giderlerine girer; içinde demirbaş ya da kişisel çekiş varsa ayrılmalıdır.
- Aralık faturasının Ocak'ta iptali: program ters kaydı 31 Aralık'a yazar. Aralık KDV beyannamesinden önce bu kaydın uygun olduğunu müşavirinize sorun.
- Fatura Ayarları'ndaki Defter Türü: Gelir Tablosu ve Bilanço'nun başlığını ve uyarılarını belirler.
- Gelir Tablosu ve Bilanço'yu banka ya da kurumlara vermeden önce müşavirinize gösterin.

DENENEN ve DENENMEYEN listesi teslim notunda yazılacak.
