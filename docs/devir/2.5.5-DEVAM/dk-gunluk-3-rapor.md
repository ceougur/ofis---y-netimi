HÜKÜM: YÜKSEK / ORTA bulgu VAR (1 YÜKSEK, 2 ORTA, 2 DÜŞÜK; fark öncesinden kalan 2 husus ayrıca).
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

**B4 — DÜŞÜK (G4; f3391ed58'e göre gerileme).** Art arda iki basış yoldayken (X, sonra Y) Y'nin isteği önce, X'inki sonra düşerse (N15) gidemeyen yazı olarak X kalır: kutuda Y, bağlantı gelince basmak "Not değişmedi" der, Y gönderilemez. Y düşüp X ulaşırsa (N16) bildirimler 'kaydedilemedi' + 'kaydedildi', merkez X, kutu Y, sonraki basış "Not değişmedi". Neden: `pushNotes` başarıda yazıya bakmadan siler, hatada eski basışın yazısını yeninin üstüne koyar. Eski kodda aynı sırada 'Y yazısı' merkeze ulaşıyordu (not-eski.log N15). Öneri: ikisi de yalnız kayıt o basışın yazısıysa / tarayıcıdaki değer hâlâ oysa.

**B5 — DÜŞÜK (G4, cümle).** "Yazınızı kopyalayın, kaydı kapatıp yeniden açın" (ekran-yeni/N4.png): kayıt kartında kapatma düğmesi yok (yan panel; başka satıra tıklanır) ve bildirimin yanındaki "Kopyala" düğmesi notu değil bildirimi kopyalar.

## FARK ÖNCESİNDEN KALAN, 2.5.5'İN KENDİ ÖZELLİĞİNDE (kural gereği bulgu sayılmadı; bu sürümde ele alınması önerilir)
**E1 — 2.5.1 ve öncesinde yazılmış alışlar (S-255-18):** iptal, fiyatı yalnız İLK üründe geri alıyor (`begin.mjs`, begin.log). 2.5.1'in gerçek koduyla üç ürüne 100, sonra yanlış 1.000 alışı; 2.5.4; bu kod; üç yanlış alış sırayla iptal: Halı 1.000→100, Kilim 1.000→**1.000**, Yolluk 1.000→**1.000**. f3391ed58'de birebir aynı. "Daha eski kalan alış yoksa" sınırı değildir: 100'lük alış duruyor. Neden: server/lib/stock-price.mjs `oldOwnersOf` `begin` = BÜTÜN ürünlerin en eski satırı; ilk ürüne eski günle eklenen satır başlangıcı geriye çeker, sonraki ürünler 'geçmiş başladıktan sonra yazılmış' sanılır. Öneri: başlangıç, sonradan eklenen satırlardan etkilenmeyen bir değerden (ör. sahipsiz / tetikleyici satırlar ya da göçün anı) okunsun.
**E2 — 2.5.4'te iptal edilmiş alış (G2'nin sınıfı):** `iptal254.mjs` — ürün 100; 2.5.4'te yanlış 1.000 iptal (kart 1.000 kalır), doğrusu 110 girilir; bu kodda 110 da iptal → kart 110'dan **1.000**'e çıkar (iptal edilmiş faturanın fiyatı); yalnız yanlış iptal edilmişse sonraki 140'lık alışın iptali de 1.000'e döner. f3391ed58'de aynı. Elle düzeltilmiş (105) kartta doğru. Fatura ve denetim izi dosyada durduğu için sahibi bulunabilir. S-255-18'in "İptal edilen faturanın fiyatı sayılmasın" sözüne aykırı; Bilinenler'de yok.

## İddialar
- **G1 TUTTU (bir ayrımla).** İkiz üreteç: 6 tohum, 72 dizi, 1.008 adım, 256 silme / iptal / toplu, 14 geri yükleme, 209 Düzenle → 0 fark (kart, stok değeri, sonraki satışın maliyeti, Mutabakat Testi). v2.5.4 ile silmesiz: 4 tohum, 422 karşılaştırma → 0 fark. AYRIM: çok kalemli belgede son kalem bedelsizken DÜZENLE artık 2.5.4'ten farklı (tohum 33: 4 dizi; ör. [3 × 356,63; 2 × 61,40; 4 × 0] → ikinci kalem 0 yapılınca 2.5.4 51,17, yeni 297,19) — bkz. Karar çelişkisi.
- **G2 KISMEN.** 2.5.4 yazımı 8 tohum, 72 dizi, 219 karşılaştırma: açılış hiçbir fiyatı değiştirmedi; 2 fark: (a) ürünü 2.5.4'te Düzenle ile belgeden çıkarılmış alışın fiyatı sonradan geri geliyor (E2 ile aynı sınıf); (b) bedelsiz son kalemli alış 2.5.4'te Düzenle'nip fiyatı karta geçmemiş, araya yanlış giriş girmiş: silinince belgenin bugünkü fiyatı (196,63) geliyor, 2.5.4'te kart 229,77 idi (DÜŞÜK, seyrek). Ayrıca E1.
- **G3 ÇÜRÜDÜ** (B1, B2). Tutan: geri alınmayan fiyat durur; yalnız elle fiyatın geri alınması 1. yenilemede yeni yılın fiyatını korur.
- **G4 ÇÜRÜDÜ** (B3, B4). Tutan (gerçek iki tarayıcı): kesik X + başkası Z → ezilmez ve söylenir; iki kesik basış; kayıt değiştirip dönme; iki kayıtta kesik; not silme; başkasının silmesi; yetkisiz kullanıcı; yanıtı kaybolan basış; sayfa yenileme. Gerçek kopmada ilk eşitleme bağlantıdan ~2,1 sn sonra geldi (Bilinenler'de "yarım saniye"); 1,2 sn'de basınca son yazan kazandı.
- **G5 TUTTU.** 3 tohum, 320 taslak, 267 karşılaştırma (166'sı tamamı ödenen; alış / satış / e-SMM, dolar, KDV dahil, tevkifat, stopaj, nakit + çek + senet + ciro karışımı, 1 kuruş eksik) → 0 fark. Kart tarafı istemcinin kendi `draftPaid` kaynağıyla hesaplandı. Ciro evrakı silinmişse kart 20.01.2027; silinmiş ya da tahsil edilmişse kaydetme zaten reddedilir (400).
- **G6 TUTTU (denenen kısım).** Ek alan formda taşınmıyor (`payFrom` / `payBody` alan listeli); yalnız API'ye yanıt olduğu gibi geri yazılırsa dosyada kalır (`endorseTotal`), okunurken yeniden hesaplanır. Stok miktarı aynı; mizan v2.5.4 ile aynı (tohum 41: 6 hesap, 24 kayıt, borç / alacak eşit).
- **G7:** `alis-fiyati-255` B1'i, B2'yi, E1'i ve E2'yi geçiriyor (geri alınan elle fiyatın ürününe 2. yenilemede dokunulmuyor; geri alma yalnız alışı düzeltilmemiş üründe deneniyor; 2.5.1 verisi ve 2.5.4'te iptal yok). `senaryo-kucuk-255` F5 iki sekmede FARKLI yazı deniyor → B3'ü, iki istek yoldayken deneme olmadığı için B4'ü geçirir. `senaryo-gunluk-255` G10 silinmiş evrakı toplama katan kodu geçirirdi (sonuç yine red olduğu için etkisi küçük).

## Karar çelişkisi
Tarama: GECMIS-KARARLAR, docs/2.*-IS-LISTESI, BANKA-MODULU-PLAN, C7B-FATURA-TASARIM ("alış fiyatı", "notu kaydet / son yazan", "vade / tamamı peşin", "iki yerde"). Eski kararla çelişki bulunmadı. Bu turun iki kararı kendi arasında çelişiyor: S-255-18 "Kimse bir şey silmediyse hiçbir fiyat 2.5.4'ten farklı olmaz." ↔ baş mimar "aynı ürün birden çok kalemdeyse kartın fiyatını fiyatlı olan SON kalem yazar" (Düzenle'de fark, G1).

## KULLANICIYA SORULMALI
1. "10 halı 150 TL + 1 halı bedelsiz" faturasını sonradan 160 TL'ye düzelttiniz. 2.5.4'te ürünün Alış Fiyatı 150 kalıyordu. A) 160 olsun (önerim: faturadaki gerçek fiyat) · B) 2.5.4'teki gibi 150 kalsın.
2. Ayşe'nin ekranında not açıkken Veli aynı kayda yeni not yazdı; Ayşe kutuya yazıp Notu Kaydet'e basınca Veli'nin notu uyarısız siliniyor (N3b; 2.5.4'te de böyle). A) Sorsun: "Bu kaydın notu bu arada değişti" (önerim, sonraki sürüm) · B) Uç durum böyle kalsın (BİLİNEN SINIR).
3. E2: 2.5.4'te iptal ettiğiniz 1.000 TL'lik faturadan sonra doğrusunu 110 TL girdiniz, onu da iptal ettiniz. A) Fiyat 100'e (iki faturadan öncesine) dönsün (önerim) · B) Uç durum böyle kalsın, 1.000 görünsün (BİLİNEN SINIR).

## SONRAKİ SÜRÜME
- N3 / N3b (soru 2). · Gidemeyen yazı ikinci sekmede kayıtlı not gibi görünür, basınca "Not değişmedi" (N1b). · İstek yoldayken ikinci basış "Not değişmedi" der, sonra 'kaydedilemedi' gelir (N2).

## DOĞRULANMADI
- İki sekmede iki AYRI şirket açıkken notların tarayıcıda karışması (kod okumasıyla kuşku; denenmedi).

## DENENMEYEN
- 001 şirketinde yenileme (yeniden başlatmalı yol; denemeler 002'de). · Mobil ekran, tekrarlayan fatura ve Kopyala ekrandan. · Taslak kartının Vade'si ekranda okunmadı (kaynak işlevle hesaplandı). · Ağ kopmasının Windows'taki davranışı. · Hız.
