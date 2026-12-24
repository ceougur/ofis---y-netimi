HÜKÜM: YÜKSEK / ORTA bulgu VAR (1 YÜKSEK, 2 ORTA; fark öncesinden kalan 1 ağır husus ayrıca).
Ağaç t255-birlesim-2 (89abbb2ad), önceki kod f3391ed58, 2.5.4 = v2.5.4'ün gerçek kodu. Betikler ve ham çıktı: /root/destek-ortam/dk-gunluk-3/b/*.mjs, /root/destek-ortam/dk-gunluk-3/*.log; resimler ekran-yeni/.

## Bulgular
**B1 — YÜKSEK (G3; bu turun getirdiği).** Durağın yazdığı yolla biten yenilemeden sonra, SONRAKİ yenilemede oturumda geri alınmış elle fiyatlar yeni yılın fiyatını eziyor (`devir2.mjs`, devir2.log).
1. Aralık'ta Halı'ya iki alış: 100 (doğru), 1.000 (yanlış). Devir. Yeni yılda kart elle 170.
2. Devri Yenile, oturumda elle 95 → DURUR. Yazılan yol: elle eski hâline (1.000) → biter, kart 170 (doğru).
3. İkinci Devri Yenile: yanlış Aralık alışı iptal → biter. Yeni yılın kartı **1.000** (beklenen 170); stok değeri 21 × 1.000 = **21.000** (beklenen 3.570). Hiçbir uyarı yok.
Kilim (ocak alışı 150, oturumda elle 95 → 100): 150 yerine **100**. '2.5.4 ile devredilmiş' dosyada sayılar aynı. Eski kod (f3391ed58) 2. adımda hep durduğu için bu duruma gelmiyordu.
Neden: server/lib/devir/renew.mjs `mergeCardPrices` — `byHand` yalnız bu oturumun yeni satırlarını ayıklıyor (`!shared.has`). 1. oturumun elle satırları arşivde kaldı; 2. yenilemede taban (`b`) onları da taşıyor, 'ortak' sayılıp ocak satırlarından SONRAKİ yazılış anlarıyla yeniden yürüyor.
Öneri: tabanda da bulunan, sahibi '' olan ama yeni yıl dosyasının kendi geçmişinde (`own`) olmayan satırlar da birleşime girmesin.

**B2 — ORTA (G3).** Alış düzeltmesi / iptali ile elle fiyat birlikteyken yazılan yol sonuç vermiyor (`devir.mjs`, devir-yeni.log).
Aralık alışı 1.000 (yanlış), ocak alışı 150. Oturumda alış iptal (kart 100) → elle 95 → Bitir: durur, "bu kartlara oturumda yaptığınız değişikliği (kart düzeltmesi, iade) geri alın" der → kullanıcı 95'ten önceki 100'ü yazar → Bitir: AYNI ileti, yine durur. Yalnız iptal ettiği yanlış fiyatı (1.000) yazınca biter; bunu hiçbir cümle söylemez (öbür yol: Vazgeç, oturumun bütün işi gider).
Neden: aynı işlevde koşul `near(fixed.price, base.price)`; oturumun kendi alış düzeltmesi fiyatı değiştirdiyse devirdeki fiyat artık 'geri alınmış hâl' değil.
Öneri: `fixed.price`, oturumun elle satırları çıkarılmış geçmişinin son fiyatına eşitse de durak kalksın.

**B3 — ORTA (G4; karar: 'kaydedildi' yalnız not merkeze ulaşınca).** Aynı tarayıcının iki sekmesi (`not.mjs` N1, ekran-yeni/N1.png): iki sekmede de kayıt açık (merkez "Merkez M"). 1. sekmede bağlantı kesikken "Ödeme 5 Ocak" → kaydedilemedi. 2. sekmede aynı yazı bağlıyken yazılıp basılır → "**Görüşme notu kaydedildi; tüm bilgisayarlarda görünür.**"; istek gitmedi, merkez "Merkez M", öbür kullanıcı eski notu görüyor; bir daha basınca "Not değişmedi".
Neden: client/assets/hof-boot.js `setItem` köprüsü, son dal: tarayıcıdaki değerin merkezdekiyle aynı olduğunu varsayıyor; öbür sekmenin gidemeyen yazısı da tarayıcıda durur.
Öneri: bu dalda da not merkeze gönderilsin, bildirim yanıttan sonra çıksın. (f3391ed58 de yanlış 'kaydedildi' derdi; kural bu turda kondu ve bu yolda tutmuyor.)

**B4 — DÜŞÜK (G4; f3391ed58'e göre gerileme).** Art arda iki basış yoldayken (X, sonra Y) Y'nin isteği önce, X'inki sonra düşerse (N15) gidemeyen yazı olarak X kalır: kutuda Y, bağlantı gelince basmak "Not değişmedi" der, Y gönderilemez. Y düşüp X ulaşırsa (N16) bildirimler 'kaydedilemedi' + 'kaydedildi', merkez X, kutu Y, sonraki basış "Not değişmedi". Neden: `pushNotes` başarıda yazıya bakmadan siler, hatada eski basışın yazısını yeninin üstüne koyar. Öneri: ikisi de yalnız kayıt o basışın yazısıysa / tarayıcıdaki değer hâlâ oysa.

**B5 — DÜŞÜK (G4, cümle).** "Yazınızı kopyalayın, kaydı kapatıp yeniden açın" (ekran-yeni/N4.png): kayıt kartında kapatma düğmesi yok (yan panel; başka satıra tıklanır) ve bildirimin yanındaki "Kopyala" düğmesi notu değil bildirimi kopyalar.

## FARK ÖNCESİNDEN KALAN, 2.5.5'İN KENDİ ÖZELLİĞİNDE (kural gereği bulgu sayılmadı; bu sürümde ele alınması önerilir)
**E1 — 2.5.1 ve öncesinde yazılmış alışlar (S-255-18):** iptal, fiyatı yalnız İLK üründe geri alıyor (`begin.mjs`, begin.log). 2.5.1'in gerçek koduyla üç ürüne 100, sonra yanlış 1.000 alışı; 2.5.4; bu kod; üç yanlış alış sırayla iptal: Halı 1.000→100, Kilim 1.000→**1.000**, Yolluk 1.000→**1.000**. f3391ed58'de birebir aynı. "Daha eski kalan alış yoksa" sınırı değildir: 100'lük alış duruyor. Neden: server/lib/stock-price.mjs `oldOwnersOf` `begin` = BÜTÜN ürünlerin en eski satırı; ilk ürüne eski günle eklenen satır başlangıcı geriye çeker, sonraki ürünler 'geçmiş başladıktan sonra yazılmış' sanılır. Öneri: başlangıç, sonradan eklenen satırlardan etkilenmeyen bir değerden (ör. sahipsiz / tetikleyici satırlar ya da göçün anı) okunsun.
