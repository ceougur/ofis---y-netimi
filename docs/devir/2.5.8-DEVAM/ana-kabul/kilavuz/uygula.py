#!/usr/bin/env python3
"""uygula.py <depo kökü>: 2.5.8'in kılavuz değişikliklerini docs/kilavuz/DestekOfis-Kullanim-Kilavuzu.html'e uygular (son adayda, bir kez).
Her eski söz dosyada TAM BİR KEZ bulunmalı; bulunmazsa hiçbir şey yazılmaz. Sonra: pdf-uret.mjs, pdf-denetle.mjs, metin-denetle.mjs, test/kilavuz*.
metin-denetle.mjs'in NOT_LABEL listesine girecek madde başları: Pazarlıkla indirim, Eski sürümden kalan kartlar, Teklif verin, Gönderin, Müşteri kabul edince, Faturaya çevirin, Teklifsiz sipariş, Kalan mal gitmeyecekse, Stokta ne kaldı?
  (01.01.2027 eki) Değersiz yazdıktan sonra iade, iptal ya da silme · Teklif ve sipariş
  (01.01.2027 akşam eki) Hızlı Arama'da kişi, bankayı ve faturayı kullanan uzman rolü, tek faturayı şüpheliye alma, avanslı müşteride Kalanın Tamamını Tahsil Et, silinen faturanın dönüşü
BEKLEYEN: sol menülü ekran görüntüleri (üst satırda "canlı" yazısı yok); S-258-122'nin yanıtı kılavuzu değiştirmez."""
import sys
from pathlib import Path

DEGIS = [
    # Sürüm
    ('Sürüm 2.5.7 · Yalnızca bilmeniz gerekenler', 'Sürüm 2.5.8 · Yalnızca bilmeniz gerekenler'),
    ('DestekOfis 2.5.7 · Kısa Kullanım Kılavuzu', 'DestekOfis 2.5.8 · Kısa Kullanım Kılavuzu'),
    # 3. Ana Ekran
    ('(ör. <b>alış f</b> → Alış Faturaları). Kişi ve cari adları tablonun kendi arama kutusunda aranır.</li>', '(ör. <b>alış f</b> → Alış Faturaları). Kişi adının başını yazarsanız (en az iki harf) kayıtlar ve cariler listenin sonunda, <i>Kişi</i> başlığıyla çıkar.</li>'),
    ('yeni cari, fatura, çek / senet, taksit kartı, ürün, banka hesabı, kayıt ya da görev', 'yeni cari, fatura, teklif, çek / senet, taksit kartı, ürün, banka hesabı, kayıt ya da görev'),
    # 6. Uyarılar
    ('<b>Cariyi Aç</b>: kalemin kaynağını açar.</li>', '<b>Cariyi Aç</b>: kalemin kaynağını açar. Kişi tabloda bulunamazsa program o numaradaki kişinin adını gösterip sorar; doğru kişiyse <b>Yine de Aç</b>.</li>'),
    # 5. Kayıt Kartı
    ('<b>WhatsApp</b> kayıttaki numaraya yazar.', '<b>WhatsApp</b> kayıttaki numaraya yazar; yurt dışı numarayı başında + ile, yanına not yazmadan girin (nerede bittiği belli olmazsa düğme çıkmaz).'),
    # 7. Banka
    ('<li><b>Kimler kullanır:</b> yönetici ve muhasebe. Başka birine', '<li><b>Kimler kullanır:</b> yönetici ve muhasebe; uzman rolü de (sektörünüze göre avukat, hekim, emlak danışmanı…) hesap ve POS tanımlama ile ayarlar dışında kullanır. Başka birine'),
    # 9. Cari
    ('faturasız indirimde <b>Alacak Yaz</b> → <b>Neden</b>: <i>İndirim / İskonto</i>.', 'taksit kartı varsa karttaki <b>İndirim</b> (10. bölüm); faturasız indirimde taksit kartı yoksa <b>Alacak Yaz</b> → <b>Neden</b>: <i>İndirim / İskonto</i>.'),
    ('formda <b>Normal Cari Hesaba İşle</b>\'yi işaretleyin.</li>', 'formda <b>Normal Cari Hesaba İşle</b>\'yi işaretleyin. Şüpheliye almadan önce aynı gün girdiğiniz tahsilat düşmez; eski bir kayıtta düşmüşse o ödemeyi <b>Düzenle</b> ile açıp kutuyu işaretleyin.</li>'),
    ('(karşılıksız çek, protestolu senet, dava, icra). Bakiye değişmez;', '(karşılıksız çek, protestolu senet, dava, icra). Tek bir faturayı alacaksanız tutara o faturanın açığını yazın; değersiz yazdığınızda tutar ve KDV o faturadan düşer. Bakiye değişmez;'),
    ('<b>Şüpheliden Çıkar</b> kalan tutarı normal alacağa geri alır.</li>', '<b>Şüpheliden Çıkar</b> kalan tutarı normal alacağa geri alır.</li>\n  <li><b>Değersiz yazdıktan sonra iade, iptal ya da silme:</b> program durur, stok kartındaki Müşteri İadesi\'nde de. Önce cari kartındaki <i>Değersiz Alacak</i> satırını silin, iadeyi girin (ya da borcu silin, düşürün), kalan tutarı yeniden değersiz yazın.</li>'),
    # 10. Taksitler
    ('Taksitleri sonra <b>Otomatik Dağıt</b> ya da <b>+ Taksit</b> ile de kurabilirsiniz.</li>', 'Taksitleri sonra <b>Otomatik Dağıt</b> ya da <b>+ Taksit</b> ile de kurabilirsiniz. Yeni borçta <b>Borç Tarihi</b> borcun yazılacağı gündür; boş bırakırsanız bugün.</li>'),
    ('  <li><b>Taksit numarası:</b> vade sırasına göredir;', '  <li><b>Pazarlıkla indirim:</b> kartta <b>İndirim</b> → tutarı yazın → <b>Kalan Taksitlere Eşit Böl</b> ya da <b>Son Taksitten Düş</b>. Toplam Tutar değişmez; <b>Kalan</b> ve müşterinin borcu düşer, ayrıca Alacak Yaz girmeyin. Vazgeçerseniz cari kartındaki <i>Taksit indirimi</i> satırını silin; kartı silmek ya da faturayı iptal etmek için de önce bu satırı silin.</li>\n  <li><b>Taksit numarası:</b> vade sırasına göredir;'),
    ('ilk vadeyi ya da aralığı da değiştirirseniz taksitler yeniden bölünür.</li>', 'ilk vadeyi ya da aralığı da değiştirirseniz taksitler yeniden bölünür; program kaydetmeden önce bunu söyler.</li>\n  <li><b>Eski sürümden kalan kartlar:</b> <b>Raporlar → Tüm Raporlar → Kontrol Edilecek Taksit Kartları</b>, eski sürümün iadeden sonra küçülttüğü kartları listeler. Kartı açıp taksitlerin tutar ve vadesini <b>✎</b> ile düzeltin; düzenlenen kart listeden düşer.</li>'),
    # 11. Stok
    ('elle ya da Excel\'den yazdığınız fiyat kalır.</li>', 'elle ya da Excel\'den yazdığınız fiyat kalır. Güncellemeden sonra <b>Alış Fiyatı Yanlış Kalmış Ürünler</b> penceresi çıkarsa ürünleri işaretleyip <b>Seçilenleri Düzelt</b>\'e basın; pencereyi kapatırsanız sonraki girişte yine sorulur.</li>'),
    # 13. Fatura
    ('(alışta <b>Kalanın Tamamını Öde</b>). Ödenmeyen kısım', '(alışta <b>Kalanın Tamamını Öde</b>). Müşterinin avansı ya da alacağı varsa düğme onu düşüp kalanı yazar; düşülen alacağı faturaya saymak için kaydettikten sonra fatura kartında <b>Mahsup Et</b>\'e basın. Ödenmeyen kısım'),
    ('<li><b>Kimler görür:</b> yönetici ve muhasebe; başka birine <b>Yönetim → Kullanıcılar → Yetkiler → Fatura</b> ile açılır.</li>', '<li><b>Kimler görür:</b> yönetici, muhasebe ve uzman rolü; başka birine <b>Yönetim → Kullanıcılar → Yetkiler → Fatura</b> ile açılır.</li>'),
    ('son hâlini görüp düzeltmenizi yazın.</li>', 'son hâlini görüp düzeltmenizi yazın. Müşterinin adını ya da adresini cari kartında düzelttiyseniz faturayı <b>Düzenle</b> ile yeniden kaydedin; belge yeni bilgiyi alır.</li>'),
    ('<h3>e-Fatura, e-Arşiv ve e-SMM</h3>', '''<h3>Teklif ve Sipariş</h3>
<p>Sol menüde <b>Teklif</b>: teklifleriniz ve siparişleriniz buradadır; Fatura penceresinin üstündeki <b>Teklifler</b> ve <b>Siparişler</b> de aynı yeri açar. Teklif ve sipariş borç yazmaz, stok düşmez; bunlar fatura kaydedilince olur.</p>
<ol class="steps">
  <li><b>Teklif verin:</b> <b>+ Yeni Teklif</b> → alıcıyı yazın ya da <b>Cariden Seç</b>; elle yazdığınız firma için cari açılmaz. Ürünü adıyla ya da barkoduyla seçin; stokta olmayan işi (özel ölçü, montaj) doğrudan yazın, ölçüyü satırın sonundaki <b>⋯</b> ile ekleyin.</li>
  <li><b>Gönderin:</b> <b>PDF</b>, <b>Excel</b>, <b>Yazdır</b>, <b>WhatsApp</b> ya da <b>E-Posta</b>. WhatsApp ve E-Posta'da PDF iner, hazır metinli pencere açılır; dosyayı siz eklersiniz. Yeni teklif 15 gün geçerlidir; süreyi <b>Teklif Ayarları</b>'ndan değiştirin.</li>
  <li><b>Müşteri kabul edince:</b> <b>Kabul Edildi</b> → azını istediyse miktarı düşürün, 0 yazılan kalem siparişe girmez. Elle yazılmış firmayı program carilerde arar: listeden seçin ya da <b>Yeni Cari Aç</b>'ı işaretleyin. İstemezse <b>Reddedildi</b>; vazgeçerse <b>Reddi Geri Al</b>.</li>
  <li><b>Faturaya çevirin:</b> siparişte <b>Faturaya Dönüştür</b>; form siparişte kalan miktarla dolu açılır. 10 dolabın 5'ini teslim ettiyseniz miktara 5 yazıp kaydedin: sipariş <i>Kısmen Faturalandı</i> olur, kalan 5'i sonra faturalarsınız.</li>
</ol>
<ul>
  <li><b>Teklifsiz sipariş:</b> <b>Siparişler</b> → <b>+ Yeni Sipariş</b>.</li>
  <li><b>Kapora:</b> siparişte <b>+ Tahsilat</b> ile alın; fatura kesilince kendiliğinden düşer, faturada yeniden yazmayın. Müşterinin eski borcu varsa para önce ona sayılır.</li>
  <li><b>Önce Avansı Düş:</b> taksitli faturada işaretliyse kapora düşülür, kalan eşit bölünür (30.000 TL'lik satış, 5.000 TL kapora, 5 taksit: her taksit 5.000 TL).</li>
  <li><b>Kalan mal gitmeyecekse</b> siparişte <b>Kalanı Kapat</b>; geri almak için <b>Yeniden Aç</b>. Fatura iptal edilir ya da silinirse miktar siparişe geri döner; iade siparişi yeniden açmaz.</li>
  <li><b>Stokta ne kaldı?</b> Açık siparişi olan ürünün yanında <i>Elde 10 · Siparişte 8 · Kalır 2</i> yazar; yalnız bilgidir, satışı durdurmaz.</li>
</ul>

<h3>e-Fatura, e-Arşiv ve e-SMM</h3>'''),
    ('notundaki ilk aydan başlayarak geri alın ve sırayla yeniden mahsup edin.</li>', 'notundaki ilk aydan başlayarak geri alın ve sırayla yeniden mahsup edin. Mahsubu yapılmış ayın faturasını değiştirirken program da uyarır.</li>'),
    ('her ay düzenlenen faturada her dönem taslak hazır gelir.</li>', 'her ay düzenlenen faturada her dönem taslak hazır gelir. Yıl sonu devrinden sonra da sürer; yeni yılda yeniden kurmayın.</li>'),
    # 15. Raporlar
    ('<i>Büyük Defter</i> ve <i>Defter Mutabakatı</i>. Mutabakatta', '<i>Büyük Defter</i> ve <i>Defter Mutabakatı</i>. Mizanda hesabın satırındaki <b>Büyük Defter</b> o hesabın hareketlerini açar. Mutabakatta'),
    ('<i>Gider Raporu (Türüne Göre)</i>; gider faturaları ve <b>Gider Ödemesi</b>\'ni gösterir. Faturasız öbür giderler (Kasa çıkışı, banka masrafı, Banka\'daki <i>Diğer Gider</i>, <b>Alacak Yaz</b>) yalnız <i>Gelir Tablosu</i>\'ndadır.</li>', '<i>Gider Raporu (Türüne Göre)</i>; gider faturalarını, <b>Gider Ödemesi</b>\'ni ve faturasız giderleri (Kasa çıkışı, banka masrafı, <i>Diğer Gider</i>, <b>Alacak Yaz</b>) birlikte gösterir.</li>'),
    ('<li><b>Taksitler:</b> <i>Taksit Kartları</i>; gecikenler', '<li><b>Taksitler:</b> <i>Taksit Kartları</i> (iade, alış ya da Alacak Yaz ile kapanan tutar kendi sütununda); gecikenler'),
    # 17. Yönetici İçin
    (' Silinen fatura ise <i>İptal Edildi</i> olarak döner; gerekiyorsa yeniden girin.</li>', ' Silinen fatura kendi numarası ve tarihiyle geri gelir; birlikte sildiklerinizi <b>Hepsini Geri Yükle</b> ile getirin. Belge ve personel kartı 30 gün saklanır.</li>'),
    ('<b>Yönetim → Silinenler</b>\'dedir; <b>Geri Yükle</b> eski yerine getirir.', '<b>Yönetim → Silinenler</b>\'dedir; numara, ad, tutar ya da tarihle arayın, türe, kişiye ve güne göre süzün. <b>Geri Yükle</b> eski yerine getirir.'),
    ('<li>Bağlantının süresi dolarsa <b>Yeniden Bağla</b>, sonra duraklayan gönderimi <b>Devam Et</b> ile sürdürün.</li>', '<li><b>WhatsApp\'ı Bağla</b> ile kurulan bağlantı kendiliğinden yenilenir; yenilenemezse <b>Yönetim → WhatsApp</b> nedenini yazar. Bağlantının süresi dolarsa <b>Yeniden Bağla</b>, sonra duraklayan gönderimi <b>Devam Et</b> ile sürdürün.</li>\n  <li><i>Gönderim Kapalı</i> yazıyorsa <b>Bozuk Kaydı Kenara Al</b>\'a basın; yarım kalan kişilere yeniden gönderin.</li>'),
    ('  <li><b>Arşiv:</b> devredilen yıl yalnız görüntülenir.', '  <li><b>Teklif ve sipariş:</b> kendi numarasıyla yeni yıla geçer; siparişin kalanı, geçen yıl kesilen faturalar düşülmüş gelir.</li>\n  <li><b>Arşiv:</b> devredilen yıl yalnız görüntülenir.'),
    # 9. Gider Ödemesi (S-258-136, S-258-137, S-258-146 = A)
    ("<li><b>Düzeltmek için</b> karşılık satırındaki <b>Ödemeyi Aç</b>'a basın; ödemeyi silerseniz karşılığı da silinir.</li>", "<li><b>Düzeltmek için</b> karşılık satırındaki <b>Ödemeyi Aç</b>'a basın; ödemeyi silerseniz karşılığı da silinir. Kutuyu koyunca ya da kaldırınca aynı kişinin sonraki ödemesinin gideri de değişecekse, kaydetmeden önce formda yazar.</li>\n  <li><b>Ödediğiniz borcun</b> tarihini sonradan ileri alırsanız ya da o borcu silerseniz ödemenin gideri kendiliğinden değişmez: ödemeyi açıp kutuyu kaldırın, kaydedin; sonra kutuyu yeniden koyun. Aynı kişiye birden çok <b>Gider Ödemesi</b> yaptıysanız ve bakiye beklediğiniz gibi çıkmıyorsa son ödemede de aynısını yapın.</li>"),
    # 17. WhatsApp (uygulamada rolü olmayan sıradan bir Facebook hesabıyla denendi, çalışıyor: kullanıcı, 01.01.2027)
    ("<b>WhatsApp'ı Bağla</b> (Facebook hesabınızla) Meta'nın DestekOfis'e onayından sonra çalışır; o zamana dek <b>Elle Bağla</b>'yı kullanın.", "<b>WhatsApp'ı Bağla</b>: işletmenizin WhatsApp Business numarasını Facebook hesabınızla bağlar; <b>Elle Bağla</b>'nın Meta adımları gerekmez. Ofisteki bilgisayardan yapın, açılan pencerede işletmenizi ve numaranızı seçin. Meta'daki WhatsApp hesabınızda ödeme yöntemi (kart) tanımlı olmalı."),
    # 18. Telefondan Kullanım
    ('<b>Müşteri Raporları</b>. Yalnız yetkiniz olan bilgiler görünür.</li>', '<b>Müşteri Raporları</b>. Yalnız yetkiniz olan bilgiler görünür. Liste aşağı kaydırdıkça sürer; arama bütün listede yapılır.</li>'),
    ('<b>Son Özeti Göster</b>\'e basın; son bilgiler salt okunur görünür.</li>', '<b>Son Özeti Göster</b>\'e basın; bütün cariler bakiyesiyle, bütün ürünler miktarıyla salt okunur görünür. Hareketler ilk 50 caride ve 30 üründe durur.</li>'),
    # 19. Bir Sorun mu Var?
    ('\'nde numarasını, adını ya da tutarını arayın; silinmişse kimin, ne zaman sildiği yazar.</td>', '\'nde numarasını, adını, telefonunu ya da tutarını arayın; silinmişse kimin, ne zaman sildiği, silinmemişse nerede durduğu yazar.</td>'),
    ('    <tr><td>Fatura silinmiyor</td>', '    <tr><td>Notun yanında “kime ait olduğu belli değil” yazıyor</td><td>Eski sürümde yazılmış not; aynı numara iki kişide olduğu için ikisinde de görünür. Kimin olduğunu biliyorsanız o kişinin kartına yeniden yazın, eskisini silin.</td></tr>\n    <tr><td>Fatura silinmiyor</td>'),
]


def main():
    yol = Path(sys.argv[1]) / 'docs/kilavuz/DestekOfis-Kullanim-Kilavuzu.html'
    metin = yol.read_text(encoding='utf8')
    eksik = [(metin.count(eski), eski[:90]) for eski, _ in DEGIS if metin.count(eski) != 1]
    if eksik:
        for adet, eski in eksik:
            print(f'{adet} kez: {eski}')
        raise SystemExit('Yazılmadı.')
    for eski, yeni in DEGIS:
        metin = metin.replace(eski, yeni)
    yol.write_text(metin, encoding='utf8')
    print(f'{len(DEGIS)} değişiklik yazıldı.')


if __name__ == '__main__':
    main()
