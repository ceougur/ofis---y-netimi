<!-- TASLAK. Son adayda docs/2.5.8-DEGISIKLIKLER.md olur. [?] işaretli satırlar S-258-122 / 123'ün, gider sırasının ve altıncı incelemenin sonucuna bağlıdır. -->
# DestekOfis 2.5.8 — Değişiklikler

Sürüm notu (CHANGELOG / GitHub) kısadır; ayrıntı bu belgede, kullanıcının göreceği diliyle. Nasıl yapılır bilgisi Kullanım Kılavuzu'nda.

Özet: 2.5.8 Teklif ve Sipariş'i getirir, silinen kayıtların tamamını geri yükletir, taksit ve Gecikmiş Borç hesabındaki hataları düzeltir. Tablolarınız, kayıtlarınız ve ayarlarınız olduğu gibi kalır.
Güncellemeden sonra yapmanız gereken bir şey yoktur. Hiçbir carinin bakiyesi değişmez; bazı müşterilerde Gecikmiş Borç ve taksitlerin Kalan'ı değişebilir, nedeni 3. bölümdedir.

## 1. Ne Yeni

- **Teklif ve Sipariş:** sol menüde ve Fatura penceresinin üstünde. Teklifi kendi tabelanızla PDF ya da Excel olarak verin; kabul edilince siparişe, siparişi tek düğmeyle faturaya çevirin. Parça parça teslimde kalanı program izler. Borç ve stok ancak fatura kaydedilince değişir.
- **Kapora:** siparişe alınan kapora fatura kesilince kendiliğinden düşer; taksitli satışta kalan eşit bölünür.
- **Taksit kartında İndirim:** pazarlıkla yaptığınız indirimi kalan taksitlere eşit bölün ya da son taksitten düşün. Toplam Tutar değişmez, Kalan ve müşterinin borcu düşer.
- **Silinenler:** silinen fatura (kendi numarası ve tarihiyle), taksit, mahsup, banka hesabı, POS ve personel kartı da geri yüklenir; birlikte silinenler tek tuşla döner. Numara, ad, tutar, kişi ve tarihle aranır.
- **Telefon:** cari ve ürün listesi bütünüyle gelir; arama bütün listede yapılır. Bağlantı koptuğunda son özet bütün carileri bakiyesiyle gösterir.
- **WhatsApp:** WhatsApp'ı Bağla ile kurulan bağlantı kendiliğinden yenilenir; yenilenemezse nedeni yazar. Gönderim kaydı bozulsa da program açılır.
- **Hızlı Arama** kişileri de bulur. **Değişiklik Geçmişi** telefonla da aranır.

## 2. Düzeltilenler

- **Taksit kartı:** aynı işin iki kartı tek kart gibi çalışır (önce vadesi gelen taksitten düşer); iade, Mahsup Et ve indirim kendi işinin taksitinden düşer; yanlış girilen ödeme silinince sonraki iade taksitlere yeniden paylaştırılır; borç sonradan büyürse artan kısım kendi vadesiyle durur.
- **Fatura:** Kalanın Tamamını Tahsil Et müşterinin avansını ve alacağını yeniden istemez; düzeltilen müşteri adı faturaya geçer; değişmeyen faturada stok sorusu çıkmaz; her ay düzenlenen faturanın tekrarı yıl sonu devrinden sonra da sürer.
- **Dar pencere:** fatura ve teklif kalemleri kesilmeden alt alta görünür; telefonda ve küçük pencerede müşteri kutusunun yanındaki düğmeler alta iner.
- **Şüpheli ve Değersiz Alacak:** değersiz yazılan tutar ve KDV payı kendi faturasından düşer. Değersiz yazılmış borca iade (stok kartından da), iptal ya da silme girerken program durur ve ne yapacağınızı yazar.
- **Hem alıp hem sattığınız müşteri:** iki tarafta iade varken ödenmiş faturalar "Ödendi" kalır. [?] Ödenmiş fatura ya da taksit gecikmiş görünmez.
- **Yıl sonu devri:** Mahsup Et'te ve Kapatılacak Fatura'da geçen yılın faturası kendi numarası ve tarihiyle çıkar; yeni yılda gelen iade kendi işinin kartından düşer; kapora, indirim, teklif ve siparişler yeni yıla doğru geçer.
- **Raporlar:** Gider Raporu kasa, banka ve kart giderlerini de gösterir; Taksit Kartları'nda iade, alış ya da Alacak Yaz ile kapanan tutar kendi sütunundadır; belgelerde ve raporlarda kişi ekranda görünen adıyla yazar; Mizan'dan Büyük Defter açılır.
- **Kayda Git** doğru kişiyi açar; kişi tabloda yoksa program sorar.
- **Banka ve çek:** aynı çek, hesabın adı değişse de ikinci kez girilmez; borçtan fazla kart ödemesinde program uyarır.
- **WhatsApp düğmesi:** nerede bittiği belli olmayan yurt dışı numarada çıkmaz.
- Üst satırdaki "canlı" yazısı ve saat kalktı.

## 3. Sayılar Neden Değişebilir

- Birden çok taksit kartı olan müşteride kartların Kalan'ı artık borcuyla aynıdır; bazı müşterilerde Gecikmiş Borç artar, önceden eksik yazıyordu.
- Taksitlendirdiğiniz borca Mahsup Et yaptıysanız tutar artık ilk açık taksitten düşer.
- Yıl kapandıktan sonra mal iadesi girdiyseniz iade artık kendi işinin taksitinden düşer.
- Değersiz Alacak'ta yeni kural yalnız güncellemeden sonra yazdıklarınızda geçerlidir; eskiler değişmez.
- [?] Hem alıp hem sattığınız müşteride ödenmiş satış gecikmiş görünüyorsa düzelir.

## 4. Bilinen Sınırlar

(son adayda iş listesinin BİLİNEN SINIRLAR'ından günlük işte karşılaşılabilecek olanlar yazılır; uç durumlar tek satırda)
