# DAR KONTROL — kurtarma-1: Silinenler: bütün liste, arama, süzgeç, sayfalama

Önce `ORTAK.md` (aynı klasör) okunur ve uygulanır.

- YENİ ağaç: `/tmp/claude-0/s/464153500745/scratchpad/kabul258/dar2/yeni` (379088ebc; ortak deneme ağacı: içinde sürümün başka paketleri de var, onlar bu incelemenin konusu değildir. Bir hata yalnız öbür paketle birlikteyken çıkıyorsa yine bulgudur, öyle yazın)
- ESKİ ağaç: `/tmp/claude-0/s/464153500745/scratchpad/kabul258/teklif-sunucu/eski` (2.5.7)
- FARK: `git -C /tmp/claude-0/s/464153500745/scratchpad/kabul258/dar2/yeni diff f6a2fb089 d90141082 -- server client bulut test package.json`
- FARK (aynı paket, sonraki adım): `git -C /tmp/claude-0/s/464153500745/scratchpad/kabul258/dar2/yeni diff d90141082 4b90fae0c -- server client bulut test package.json`
- BAKILACAK YERLER (yön verir, sınırlamaz): sorgusuz istek 2.5.7'nin düz dizisini aynen verir mi · toplam = bütün sayfaların satırı, her süzgeçte ve süzgeçler birlikte · 1.000'den çok silinende sıra ve sayfa geçişi · arama: Türkçe harf, kuruşlu ve kuruşsuz tutar, tarih, belge ve makbuz numarası · saat dilimi (gece yarısından sonra silinen) · aynı adlı iki kişi, silinmiş kullanıcı · iki şirket, arşiv yılı · yetkisiz kullanıcı ne öğrenebilir · bozuk ya da eski sürümden kalma satır

## SORUSU OLMAYAN İŞLER (kararı önceki sürümde verildi)

- 15/4 (kullanıcı, 26.12.2026, AYNEN: "silinenleri yedekten kurtarabilmeliyiz ayrıca. bu sanki mevcut gibi ama kapsamlı olmalı."): Yönetim › Silinenler'de liste 1.000 satırda kesilmez; arama (numara, ad, tutar, tarih), Tür, Kişi, iki tarih ve sayfalama vardır. Tür listesinde Cariler, Çek / Senet, Stok, Şüpheli Alacak, Teklif ve Sipariş de bulunur; cari hareketi "Tahsilat ve Kasa"da da çıkar.
- Geri Yükle'nin davranışı DEĞİŞMEDİ: silinen faturanın bütün etkileriyle dönmesi ve öbür adımlar sonraki pakettedir, eksik olmaları bulgu değildir.

## KULLANICININ YANITLADIĞI SORULAR (AYNEN; seçilen şık işaretli)

## BAŞ MİMAR YORUMLARI (değerlendirin: karar metnine uyuyor mu?)

- Arama yalnız satırda GÖRÜNEN ada ve ayrıntıya bakar; satırda yazmayan bilgi (silinen faturanın kalemi) aranınca bulunmaz.
- Kuruş yazılırsa tutar tam tutar ("1.250,50"); yazılmazsa lirası ("1250" → 1.250,00 ve 1.250,50). "300" araması 1.300,00'ü getirmez.
- "Başlangıç / Bitiş" ve aranan gün, tarayıcının saat dilimindedir (satırda yazan günle aynı). Değişiklik Geçmişi sunucunun gününü kullanır; aynı bilgisayarda ikisi aynıdır.
- Silinen tahsilatın makbuz numarası satırda yazar ("Makbuz 1") ve numarayla bulunur; yalnız "makbuz 2" yazınca 2 geçen her tarih de eşleşir (çok satır gelebilir).
- "Kayıt Silme" yetkisi olan bütün silinenleri görür; tür bazında görme yetkisi 2.5.7'de de yoktu, eklenmedi.
- Listeye bakılırken başkası kayıt siler ya da geri yüklerse sonraki sayfa bir satır kayar (Değişiklik Geçmişi'ndeki gibi). BİLİNEN SINIR.
