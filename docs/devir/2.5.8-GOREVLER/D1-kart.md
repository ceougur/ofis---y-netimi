# 2.5.8 / KART — taksit kartı: Kalan, silip geri yükleme, plan değişince uyarı, pazarlık indirimi (1, 2, 13/2-p3.184, 9, 10, 21 + ET-06, ET-14, ET-16, ET-17, ET-28)

Ad: `kart` · Dal: `ajan-258-kart` · Taban: ana oturumun verdiği commit (ürün kodu v2.5.7). Önce `docs/devir/2.5.8-GOREVLER/ORTAK-KOD.md` okunur. PARA ÇEKİRDEĞİ. GÖÇ YOK.
Bu iş İKİ PARÇADIR ve iki ayrı ajanla yapılır (ders 46: tur başına temiz ajan): parça A ilk dalgada, parça B ondan sonra yeni ajanla.

## PARÇA A (ilk dalga; soru beklemez) — sıra SABİT, her adım ayrı commit
Planlar: `docs/devir/2.5.8-GOREVLER/plan-arastirma/isler/kart-sayi/plan.md` (1 ve 2) · `…/isler/sinirlar/plan.md` (13/2-p3.184) · `…/isler/kart-ekran/plan.md` (10).
1. **1**: iki kartı da kısmen bölünmüş müşteride kartların Kalan'ı (toplam bakiyeyi aşmaz, 1.000 olması gereken 700 görünmez).
2. **1-İ ve 1-K** (soru; 1 ile AYNI turda, yanıtı "YANITLAR"da yazılıysa): stoktan iade bir kartı bitirince artanın iki kez düşmesi · karttan alınan paranın iki kartta birden sayılması. 1-İ'ye hayır denirse `deneme-soru-I-B.patch` hâli.
   2. iş ÇIKTI (2.5.7'de düzelmiş): yalnız M1–M7 hücreleri yeni teste girer.
3. **13/2-p3.184**: kart açıldığı gün indirim yazılmışsa borç silinince kart da küçülür (`server/routes/plans.mjs` debtCovers).
4. **10**: faturada plan değişince elle verilen vade ve notun silineceğini pencere söyler (davranış değişmez).

## PARÇA B (yanıtlardan ve A birleştikten sonra, yeni ajan) — sıra SABİT
Planlar: `…/isler/kart-ekran/plan.md` (9) · `…/isler/indirim/plan.md` (21) · `…/isler/kart-ek/plan.md` (ET-06, 14, 16, 17, 28).
5. **9** (soru): silinen kart geri gelir. 1'den ÖNCE yapılmaz: Kalan zaten bakiyeyi aşan iki kartta toplam denetimi haksız reddeder.
6. **ET-06, ET-14, ET-28, ET-16, ET-17** (soru): yanıtı "YANITLAR"da yazılı olanlar.
7. **21** (soru, S-258-5'in biçimi): taksitte pazarlık indirimi. En son yapılır; borç sırasının girdisine dokunur.

## YANITLAR (ana oturum doldurur)
_(kullanıcı yanıtı bekleniyor)_

## Bitti ölçüsü
- Her iş için plandaki yeni test: eski kodda beklenen nedenle kırmızı, yeni kodda yeşil; en az üç elle mutasyon.
- Rastgele dizi (ders 64): düzelen ve BOZULAN sayısı; bozulan 0. Üç ölçü birlikte okunur: kartların Kalan toplamı ≤ bakiye · her taksitin kalanı · Gecikmiş Borç.
- Borçta Kalsın ile kapatılmış kart, şüpheli kayıtlı cari, avanslı müşteri, iki kart, devredilmiş kart her işte ayrı hücre.
- Komşular: planlardaki listeler + bütün mutabakat ve güvenilirlik testleri (ders 60) + `test/ikiz/kos.mjs --tohum 3 --adet 40` (5'ten sonra `--kapsam kart-sil-geri` de).
- 21'de ayrıca: üç kart türü (Mevcut Borç, Yeni Borç, fatura) × (eşit böl, son taksitten düş) × (ödenmiş, gecikmiş, elle vadeli, kısmi); satır silinince kart eski hâline döner; devirli = devirsiz; tahsilat formunun önerdiği tutar indirimli kalan.
- Ekran görüntüsü: taksit kartı (indirimden önce / sonra), İndirim penceresi, fatura Düzenle onay penceresindeki yeni cümle.
