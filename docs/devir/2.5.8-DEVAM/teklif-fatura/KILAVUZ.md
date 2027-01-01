# Kılavuz metni: Siparişten Fatura (HTML'e ana oturum koyar)

## Siparişi Faturaya Dönüştür
Sipariş kartında "Faturaya Dönüştür"e basın: fatura formu müşteri, ürünler, fiyatlar ve siparişte kalan miktarlarla dolu açılır. Kaydedene kadar hiçbir şey yazılmaz. Teklifi kabul ederken "Kaydet ve Hemen Faturala" derseniz aynı form hemen açılır.

Siparişi bir kerede faturalamak zorunda değilsiniz. Örnek: 10 dolaplık siparişten bugün 5'ini teslim ettiniz; miktara 5 yazıp kaydedin. Sipariş "Kısmen Faturalandı" olur, Kalan 5 yazar. Kalan teslim edilince yeniden "Faturaya Dönüştür"e basın.

## Siparişte Kalan
Her satırın altında siparişte kaç adet kaldığı yazar. Kalandan fazla yazarsanız program kaydederken sorar; "Yine de Kaydet" derseniz fatura yazılır, siparişte fazlası görünür. Taslak fatura kalanı düşürmez, sipariş kartında "Taslakta" yazar.

Fatura iptal edilir ya da silinirse miktar siparişe geri döner. İade siparişi yeniden açmaz: müşteri 1 dolabı geri verdi ve yenisini istiyorsa yeni fatura kesin.

Satırdaki ürünü başka bir ürünle değiştirirseniz o satır siparişten kopar; siparişin kalanından düşmez. Siparişi parça parça faturalarsanız faturaların toplamı siparişten birkaç kuruş farklı çıkabilir; her fatura kendi içinde doğrudur.

## Kapora ve "Önce Avansı Düş"
Kaporayı sipariş kartındaki "+ Tahsilat" ile alın. Fatura kesilince kendiliğinden düşer; faturada Peşin'e yeniden yazmayın. Müşterinin eski borcu ya da taksidi varsa para önce onlara sayılır, artanı bu faturadan düşer; program ikisini de yazar.

Faturayı taksitlendirirken "Önce Avansı Düş" işaretliyse avans düşülür, kalan taksitlere eşit bölünür. Örnek: 30.000 TL'lik satış, 5.000 TL kapora, 5 taksit: her taksit 5.000 TL olur. İşareti kaldırırsanız her taksit 6.000 TL olur, kapora ilk taksitten düşer. Kutu siparişten gelen faturada işaretli, öbür faturalarda işaretsiz gelir.

## Dövizli Sipariş
Dövizli siparişte faturanın kur kutusu boş gelir; o günün kurunu siz yazarsınız. Siparişteki kur kutunun altında yazar.
