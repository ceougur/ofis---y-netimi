# 15 — Silineni Kurtarma (K2) planı

Kod: v2.5.7 (534916bd0). Betikler ve ham çıktılar bu klasörde; koşu `node <betik> /home/user/ofis---y-netimi`. Tutarlar TL.
Çözüm denendi: `deneme.patch` (kod kopyası silindi). Yama ürün kodu DEĞİLDİR: engel denetimleri ve POS kolu yoktur, yalnız yolun yürüdüğünü gösterir.

## SIRA VE PARÇALAR (her parça tek başına yayımlanabilir)
| Sıra | Parça | Bekler | Boyut | Para |
|---|---|---|---|---|
| 1 | 15/4 Liste sınırı, arama, süzgeç | hiçbirini | orta | hayır |
| 2 | 15/1 Fatura etkileriyle döner | S-257-3 = A yanıtını | büyük | EVET |
| 3 | 15/2 Birlikte silinenler tek düğmeyle | 15/4 ve 15/1'i | orta | 15/1'in yolunu çağırır |
| 4 | 15/3 Eksik türler | 15/4'ü; personel kartı kendi sorusunu | orta | tek taksit ve mahsup EVET |
| ayrı | 15/6 Stok satışı borcuyla döner (yeni bulgu) | kullanıcı onayını | küçük | EVET |

K2'deki sıradan tek fark: arama (4. adım) başa alındı. Nedeni: bugün liste 1.000 satırda kesiliyor; eski kayıt ekranda hiç görünmüyorsa öbür adımlar ona ulaşamaz.

## BUGÜNKÜ DURUM TABLOSU
Yöntem: kur → bütün sayıları oku → sil → Geri Yükle → yeniden oku (bakiye, Gecikmiş Borç, ekstre sırası, kart ve taksitler, Kasa, stok, fiyat, stok değeri, Ana Defter, Mutabakat). `tablo.mjs` → `tablo.txt`, `tablo-fatura.txt`.
(`tablo.txt` süre sınırında kesildi; kesilen fatura satırları `tablo-fatura.txt`'de baştan koşuldu.)

| Kayıt | Silmeden önceki hâliyle aynı mı |
|---|---|
| Cari (hareketsiz) · tahsilat · faturaya bağlı tahsilat · ödeme · Borç Yaz (kartıyla) · Alacak Yaz | AYNI |
| Yeni Borç kartı (tahsilatlı) · Mevcut Borç kartı (ödemesiz) · taksit tahsilatı | AYNI |
| Mevcut Borç kartı, cariden 300 alınmış | DÖNMÜYOR (409 "borç bu arada azaldı") → 9. iş (A35 / G9) |
| Kasa hareketi · çek · stok ürünü · stok girişi · cariye stok satışı · şüpheli alacak · taslak fatura | AYNI |
| POS tahsilatı (`pos-tahsilat.txt`) | bankaya geçmemişse AYNI; geçmişse bakiyeler aynı, 102 / 108 / 653'te ters kayıt izi kalır |
| Kaydedilmiş fatura, 7 tür: açık, peşin + stok, taksitli, çekli, alış, bağlı tahsilatlı, iade | HİÇBİRİ (İptal Edildi, etkisiz) |
| Tek taksit · mahsup · taksit grubu · personel kartı | Silinenler'de satır YOK (koşuldu) |
| Banka hesabı · POS tanımı | satır YOK (koddan okundu; tablodaki satırı `deleted_at` ile duruyor) |

KOŞULMADI: kayıt tahsilatı, Kasa ↔ Banka transferi, şüpheli karşılığı, Değersiz Alacak satırı. Para etkisi olmayan türler (tablo kaydı, sekme, serbest sayfa…) için var olan `test/trash.test.mjs` koşuldu: 8 / 8 (deneme kopyasında).

### Engelde program ne diyor (`engel.txt`, `devir.txt`; iletilerin tamamı orada)
| Durum | Bugünkü yanıt |
|---|---|
| Dönem kilitli (fatura, cari hareketi, kart, taksit, stok, Kasa, çek) | 409: "Bu satış faturası 10.09.2026 tarihli; 30.09.2026 ve öncesi kapatılmış (kilitli) dönemdir. … Yapılacaklar: (1) … (2) … Gidilecek yer: Yönetim › Sistem › Dönem Kilidi. Verileriniz değişmedi." |
| Yıl devredilmiş (fatura, tahsilat, Borç Yaz, kart) | 409: "… bu şirketin 2026 yılı 31.12.2026 tarihinde yıl sonu devriyle arşive ayrıldı. … (2) 2026 yılına ait geç gelen bir belge girilecekse yönetici Yıl Sonu Devri'nden Devri Yenile ile devri yeniden yapmalı. …" Silinen çek yeni yılın listesine hiç gelmiyor; boş cari 200. |
| Carisi silinmiş | fatura "Belgenin carisi silinmiş. Önce cariyi geri yükleyin."; hareket "“…” carisi silinmiş. Önce cariyi geri yükleyin."; çek "Evrakın carisi silinmiş. Önce cariyi geri yükleyin."; kart 200, cariyi de getirir; **stok satışı 200, borcu yazmadan döner** (15/6) |
| Numara başkasında | "Satış Faturası FIS2026000000001 geri yüklenmez: bu numara belge silindikten sonra başka bir belgeye verildi (şimdi FIS2026000000002 numaralı, 03.10.2026 tarihli, Ali). Aynı numara iki belgede olamaz; belge Silinenler'de kalır." |
| Numara–tarih sırası bozulur | "… geri yüklenirse numara ve tarih sırası bozulur — FIS2026000000008 18.10.2026 tarihli (sonraki numara, daha eski tarih). Belge Silinenler'de kalır." |
| Çek no yeniden girilmiş | "Çek No K1 bu arada yeniden girilmiş; ikisi aynı anda duramaz." |
| Kartı silinmiş taksit tahsilatı · ürünü silinmiş stok hareketi | "“Kart” kartı silinmiş. Önce kartı geri yükleyin." · "“Vida” ürünü silinmiş. Önce ürünü geri yükleyin." |
| İki kişi aynı anda | biri 200, öbürü 404 "Bu öğe zaten geri yüklenmiş."; satır tek |

---
### 15/4) Silinenler'de arama, süzgeç ve kesilmeyen liste
- BUGÜN: 12 fatura silindi, ertesi gün 1.000 not silindi. Listede 1.000 satır var, faturalardan görünen 0; veri dosyasında 12'si de duruyor (`engel.txt`). Seyrek (1.000 silme ister) ama kullanıcı "fatura kaybolmuş" sanır.
  Arama yok. Tür süzgecinde cari, cari hareketi, stok, çek ve şüpheli alacak yok: "Tahsilat ve Kasa" seçilince cari kartından alınan tahsilat listeden düşüyor (okundu, koşulmadı).
- NEDEN VE YERİ: `server/lib/trash.mjs:37` (`LIMIT 1000`); `server/routes/trash.mjs:110` `list()` (her satırın yükünü okur); `client/assets/admin.js:748` `TRASH_GROUPS`; `client/admin.html` Silinenler bölümü.
- ÇÖZÜM: sınır kalkar. `GET /api/admin/trash?q=&type=&from=&to=&user=&page=`; yanıt satırlar, toplam, sayfa. Sorgusuz istek bugünkü diziyi döner: testler ve sürücüler onu okuyor.
  Arama numara, ad, tutar ve tarihi anlar; Değişiklik Geçmişi'nin ayıklayıcıları kullanılır (`server/lib/audit-log.mjs`: `amountOf`, `dayOf`, `globOf`). Yeni göç yok. Yük yalnız gösterilen sayfada tam okunur.
  Ekran: arama kutusu, Tür, Kişi, iki tarih, sayfalama. Bileşenler Değişiklik Geçmişi'yle aynı görünür (ders 57). Tür listesine Cariler, Çek / Senet, Stok, Şüpheli Alacak eklenir; cari hareketi "Tahsilat ve Kasa"ya girer.
- AYNI KODU KULLANAN YOLLAR: `open()` yalnız `routes/trash.mjs`'te. Destek Dosyası sayıyı kendisi okur (`server/lib/support-file.mjs:144`). Kurtarma ve `/api/admin/trash` okuyan testler / sürücüler (ikiz, mutabakat motoru, güvenilirlik).
- NASIL BOZULUR?: 1.001. satır; aynı adlı iki cari; Türkçe İ / ı; "1.250,50" ile "1250,5"; silinmiş kullanıcının sildiği; arama açıkken satırın geri yüklenmesi (sayfa boş kalır); eski yük (alan eksik); 5.000 satır.
- TESTLER: yeni `test/silinenler-arama-258.test.mjs`: 1.005 silmede en eski satır bulunur; her tür kendi süzgecinde ve "Tümü"nde; tutar / tarih / kişi; toplam = satırlar. Hangi yanlış kod geçerdi? Süzgeci yalnız ilk sayfaya uygulayan → aranan satır 2. sayfadadır.
  Yeni ekran testi `senaryo-silinenler-258`. Komşu: `trash`, `silme-kaydi-257`, `isgecmisi-230-geri-yukleme-yetki`, `yazim-duzeni`, `ci-kapi-listesi`; e2e `senaryo-217`, `senaryo-banka-210`, `senaryo-gecmis-257`. 5.000 satırda süre ölçülür (ders 47 / 53).
- ÇELİŞKİ DENETİMİ: K2 "Silinenler süresiz tutar" (`docs/devir/2.5.7-IS-LISTESI.md:69`) → ekran bunu 1.000'de bozuyor, düzeltme karara uyar. Belge 30 gün kuralı değişmez. Aykırı karar bulunmadı.
- DOSYALAR: `server/lib/trash.mjs`, `server/routes/trash.mjs`, `client/admin.html`, `client/assets/admin.js`, stil; testler; kılavuz satırı.
- BOYUT VE RİSK: orta; para çekirdeği değil. 15/2 ve 15/3 aynı dosyalara dokunur → aynı ajan, art arda.
- SONUÇ: YAPILIR.

---
### 15/1) Silinen kaydedilmiş fatura bütün etkileriyle geri gelir (S-257-3)
- BUGÜN (`ara-257.txt`, ilk örnek): 01.10'da Ali'ye 12.000'lik satış: 10 masa, 2.000 peşin, 5 × 2.000 taksit. Yanlışlıkla silindi, Geri Yükle'ye basıldı. Fatura "İptal Edildi" olarak döndü: bakiye 10.000 → 0, Gecikmiş 2.000 → 0,
  Kasa 2.000 → 0, stok 20 → 30, taksit kartı yok. 03.10'da başka satış kesildiği için elle 01.10 tarihiyle de girilemiyor: 400 "yeni belge daha eski tarihli kaydedilemez". Bazen olur.
- NEDEN VE YERİ: `server/routes/invoices.mjs:4892` `deleteInvoice` etkileri `cancel` (4128) ile geri alıyor; Silinenler'e yalnız belge ve kalemleri yazılıyor. `restoreDeleted` (4970) belgeyi bilerek `cancelled` yazıyor (v2.0.17).
- ÇÖZÜM (seçilen): "silmenin değiştirdiği satırların ÖNCEKİ hâli" yüke yazılır, geri yükleme onları yerine koyar. Hesap yeniden yapılmaz; sıra, vade, not ve bağlar aynı kalır.
  · Silmede: ilgili satırlar (cari hareketi, stok, çek ve olayları, kart ve taksitler, mahsup, öbür belgelerin iade kaydı, ürün fiyatı) iptalden önce ve sonra AYNI kimliklerle okunur; yalnız değişen satır ve alan yazılır.
  · Geri yüklemede tek `bank.post` (op `restore`): belge kendi numarası, tarihi ve `issued` durumuyla; silinen satır aynı kimlikle; değişen alan, bugün silmenin bıraktığı değerdeyse eski hâline döner.
  · Seçilmeyen yol: `writeIssued` ile yeniden kaydetmek; yeni yazım anı ve kimlik verir, ödeme sırası ve bağlar kayar.
- DENENDİ (`deneme.patch`, `patch -p1`): 7 fatura türü 7 / 7 AYNI; tam, eksik, fazla ödemeli, şüpheli ve Değersiz'li cari, tevkifatlı, dövizli, SMM 8 / 8 (`suzgec-deneme.txt`). Rastgele ikiz 120 / 120 aynı (tohum 7 ve 99); düzeltmesiz kodda 8'de 8 fark.
  Havale, ciro, Mahsup Et ve bağlı çekte iki kez üst üste AYNI. Arada yeni borç ve tahsilat girilince ikiziyle aynı (600). Kapanan Mevcut Borç kartı eski taksitleriyle açılıyor.
- YAZILACAK ENGELLER (yamada yok; hepsi yazmadan önce, nedeni ve yapılacağıyla):
  1. Mahsubu yapılmış KDV ayı → "önce o ayın mahsubunu geri alın" (S-255-3 = A'nın simetriği). Denemede 391'de 100 açık kaldı, Mutabakat görmedi.
  2. Alış numarası aynı carinin başka belgesinde → denemede 500 verdi; cümle olmalı.
  3. Ürün silinmiş → "Önce ürünü geri yükleyin" (denemede sessizce 200).
  4. Stok ya da Kasa eksiye düşüyor → sorulur, "Yine de Geri Yükle" (denemede sormadan −5 adet ve −700).
  5. İadenin aslı Silinenler'de → "Önce asıl faturayı geri yükleyin"; geri gelen iade kalan miktarı aşmaz.
  6. Çek no yeniden girilmiş ya da ciro edilen çek işlem görmüş. 7. Bağı dönecek tahsilat kilitli dönemdeyse S160 = A.
  Bugünkü sıra (numara → kilit → tarih sırası) aynen kalır. Yetki: Silinenler'e ek olarak Fatura Yönetimi; banka bağlıysa bugünkü banka yetkisi ve eksi bakiye denetimi.
  Bağlı tahsilat bu arada silinmiş ya da başka faturaya bağlanmışsa fatura DÖNER, bağ kurulmaz ve söylenir. Kart bu arada değiştiyse fatura dönmez, kartın adı yazılır.
- POS: "Kayıt Hatası" seçilerek silinen fatura denemede döndü. "Müşteriye İade Edildi" (varsayılan) ile silinende mutabakat kapısı 409 verdi: silme ayrıca bir iade satışı yazıyor, asıl satışı `cancelled` yapıyor.
  `server/lib/bank/pos.mjs:597` yalnız `void` satışı tanıyor → yeni kol: o iade satışı kaldırılır, asıl satış yeniden etkin olur; iade bankaya geçtiyse nedenli ret.
- ESKİ SİLMELER: 2.5.7 ve öncesinde silinen faturanın yükünde etkiler yok → bugünkü gibi "İptal Edildi" döner; listede satırın notu bunu söyler.
- AYNI KODU KULLANAN YOLLAR: toplu silme, Devri Yenile oturumu; ürün fiyatı (`server/lib/stock-price.mjs:213, 241` geri yüklenmiş satırı da "düşmüş belge" sayıyor; `fiyat.mjs`'te sonuç doğru çıktı, yine de yaşayan belge dışarıda bırakılır);
  Değersiz denetimi (`server/lib/bank/doubtful.mjs:722-729, 841`); Değişiklik Geçmişi; gelen e-Fatura kutusu (silmede "Yeni" oluyor → bağ geri kurulur, yeniden alınmışsa ret); tekrarlayan fatura (kapalı kalır, ileti söyler).
- NASIL BOZULUR?: yukarıdaki engeller; iki kez sil–geri yükle; iki kişi; fazla ödeme; Düzenle'den sonra sil; devredilmiş dosyada yeni yılın faturası; 2.5.7'nin sildiği; Değersiz'li cari; yarıda kesilme (tek işlem).
- TESTLER: yeni `test/fatura-geri-yukle-258.test.mjs` (7 tür + her engel + eski yük). İkiz üretecine dört yol: `fatura-`, `pesin-taksitli-`, `alis-`, `iade-sil-geri` (yamada hazır). Hangi yanlış kod geçerdi? Yalnız bakiyeyi düzelten → ekstre sırası, taksit ve defter de okunur.
  Beklentisi BİLEREK değişen: `silinenler-donem-kilidi-244` (2), `numara-silinen-244` (1), `numara-silinen-tarih-244` (1), `fatura-217` (1), `silme-kaydi-257` (1): hepsi "cancelled" bekliyor (`cikti-log/`).
  Komşu: `ikiz-geri-alma-257`, `alis-fiyati-257`, `alis-fiyati-ikiz-257`, `iptal-ters-kayit-255`, `s160-kilitli-tahsilat-bagi-250`, `ux18-cek-fatura-244`, `kart-borc-iade-257`, `degersiz-kdv-gecmis-257`, `banka-220-pos-*`, bütün mutabakat ve güvenilirlik (ders 60), e2e `senaryo-217`.
  Yamayla koşulup geçenler: üç Değersiz testi (`supheli-degersiz-siniri-m2-251`, `-m2t4-251`, `-m2t5-251`), `stok-alis-iadesi-246`, `inceleme-226`, `asama0-226`.
- ÇELİŞKİ DENETİMİ: v2.0.17 "etkisiz, İptal Edildi" (`docs/GECMIS-KARARLAR.md:319`; "DEĞİŞMEZ": `docs/devir/2.5.7-IS-LISTESI.md:24`) → A bununla çelişir; iki karar yan yana sorulur, yanıta kadar eskisi geçerlidir. 2.4.4 E6 (kendi numarasıyla döner), kilit kuralı, S-255-3 = A, S160 = A, S206 = A korunur.
- DOSYALAR: `server/routes/invoices.mjs`, `server/routes/trash.mjs`, `server/lib/bank/pos.mjs`, `server/lib/stock-price.mjs`, `client/assets/admin.js` ("Yine de" soruları), `client/assets/hof-invoices.js:3270` (silme penceresinin cümlesi), kılavuz HTML + PDF; testler.
- BOYUT VE RİSK: büyük; PARA ÇEKİRDEĞİ (mutasyon, mutabakat, dar kontrol). 9. işle aynı ajana: ikisi de kartın silinip dönmesi. Teklif ajanı `invoices.mjs`'e dokunacaksa ondan önce.
- SONUÇ: SORULUR (S-257-3, aşağıda).

---
### 15/2) Birlikte silinenler tek düğmeyle geri gelir
- BUGÜN: 12 fatura birlikte silindi; Silinenler'de 12 ayrı satır, 12 tıklama. "Birlikte silindi" bilgisi yalnız işlem geçmişinde var (1 grup), Silinenler satırında yok (`engel.txt`).
- NEDEN VE YERİ: `server/lib/audit.mjs:20` `batchUser` kimliği ize yazıyor; `server/lib/trash.mjs:16` `add` yazmıyor. Toplu geri yükleme ucu yok.
- ÇÖZÜM: `trash.add` kimliği yükün içine yazar (yeni sütun ve göç yok); 2.5.7'nin silmelerinde kimlik `invoice.deleted` izinden okunur. Yeni uç `POST /api/admin/trash/restore-batch`: `restoreItem` çağrısını her belge için kendi işleminde yineler, sonuç belge belge döner.
  Sıra: silmenin tersi (asıl belge iadeden önce, kart en son silinenle açılır). Ekran: tek grup satırı ("12 belge birlikte silindi", kişi, saat, toplam), açılınca belgeler, **Hepsini Geri Yükle**; bitince "11 belge döndü, 1 belge dönemedi: numara, neden".
  Stok / Kasa sorusu isteyenler bir kez, toplu sorulur. Yalnız toplu fatura silmede geçerlidir: programda başka gruplu silme izi yok.
- DENENDİ: aynı müşterinin, içinde Mevcut Borç kartı olan dört faturası ters sırayla geri yüklendi → AYNI (`ara-deneme.txt`). Yukarıdan aşağı sıra yeter; karışık sıra denenmedi.
- AYNI KODU KULLANAN YOLLAR: Değişiklik Geçmişi'nin grup satırı (`server/lib/audit-log.mjs:183`); toplu silme ucu (`invoices.mjs:5017`).
- NASIL BOZULUR?: yarısı daha önce tek tek geri yüklenmiş; "Yine de" ile iki istekte silinmiş grup; iki kişi aynı grubu; aslı dönemeyen iade; ortada kesilme (dönenler döner, düğme kalanı getirir); 200 belge.
- TESTLER: yeni `test/birlikte-geri-yukle-258.test.mjs`: 12 belge = ikiz; 3'ten 1'i ret → 2'si döner, neden yazılır; toplam = satırlar. Hangi yanlış kod geçerdi? Seçilen sayıyı "döndü" yazan → biri reddedilir. Komşu: `silme-kaydi-257`, `toplu-silme-penceresi-257`, `fatura-217`.
- ÇELİŞKİ DENETİMİ: K2 madde 2 (`2.5.7-IS-LISTESI.md:66`) "öbürleri döner" diyor; toplu silme de belge belge çalışıyor (v2.0.17, `GECMIS-KARARLAR.md:321`). Uyumlu.
- DOSYALAR: `server/lib/trash.mjs`, `server/routes/trash.mjs`, `client/admin.html`, `client/assets/admin.js`; testler. BOYUT VE RİSK: orta; 15/4 ve 15/1'i bekler.
- SONUÇ: YAPILIR; dönemeyen belge için soru aşağıda.

---
### 15/3) Silinenler'de olmayan türler
- BUGÜN: 900'lük kartın son taksiti silindi. Kart 900 kalıyor, taksitler 600; Gecikmiş Borç 600 → 900 (`tablo.txt`); taksit hiçbir yerde yok, elle yeniden yazılıyor. Kaldırılan mahsup ve silinen personel kartı da Silinenler'e gitmiyor (`engel.txt`).
- NEDEN VE YERİ: satır doğrudan siliniyor: tek taksit `server/routes/plans.mjs:1546`, grup `plans.mjs:213`, mahsup `server/routes/invoices.mjs:5389`, personel `server/routes/staff.mjs:259`. Banka hesabı (`server/lib/bank/accounts.mjs:664`) ve POS (`server/lib/bank/pos.mjs:378`) zaten `deleted_at` alıyor, yalnız listelenmiyor.
- ÇÖZÜM:
  · Tek taksit: yük = satır + ona bağlı tahsilat kimlikleri. Kart duruyorsa ve taksitlerin toplamı kartın tutarını aşmıyorsa aynı vade, tutar ve notla döner; aşıyorsa "taksitler bu arada yeniden düzenlendi".
  · Mahsup: aynı tarih ve tutarla, `addOffset`'in (`invoices.mjs:5362`) bugünkü denetimleriyle; kalan yetmiyorsa neden yazılır.
  · Banka hesabı: hesap döner; ters kaydedilmiş açılışı aynı gün ve tutarla yeniden yazılır (`setOpening`), kilitliyse nedenli ret. POS tanımı: `deleted_at` kalkar; hesabı silinmişse "Önce hesabı geri yükleyin".
  · Taksit grubu: yalnız boş grup silinebiliyor; ad ve alt gruplar döner, aynı ad varsa "zaten var".
  · Personel kartı: soruya bağlı (aşağıda).
- AYNI KODU KULLANAN YOLLAR: Geri Yükle dallanması (`routes/trash.mjs:254`), Değişiklik Geçmişi'nin tür listesi (`audit-catalog.mjs`), devir (`devir/apply.mjs:66`: Silinenler iki dosyaya aynen gider), Hesabı Atanmamış Eski Hareketler (bağı düşen satır kendiliğinden geri bağlanmaz; bugünkü gibi elle atanır).
- NASIL BOZULUR?: kartı silinmiş taksit; Otomatik Dağıt'tan sonra; mahsubun faturası silinmiş ya da iptal; aynı adla yeniden açılan hesap; devirle gelen kart; kilitli dönem; iki kişi.
- TESTLER: yeni `test/silinenler-yeni-turler-258.test.mjs`; ikiz üretecine `tek-taksit-sil-geri` ve `mahsup-kaldir-geri`. Komşu: `plans`, `ux18-cek-fatura-244`, `banka-220-pos-hesap`, `personel-ozluk-244`, `silme-kaydi-257`.
- ÇELİŞKİ DENETİMİ: K2 madde 3 bu türleri istiyor. 2.4.4 Personel Özlük (`GECMIS-KARARLAR.md:2329-2334`): yalnız yetkili görür, geçmişe değer yazılmaz → korunur. Banka plan §3.8 "hareketli hesap silinmez" değişmez.
- DOSYALAR: yukarıdakiler + `client/assets/hof-staff.js:208`. BOYUT VE RİSK: orta; taksit ve mahsup para çekirdeği.
- SONUÇ: YAPILIR; personel kartı SORULUR.

---
### 15/6) Cariye yapılan stok satışı, carisi silinmişse borcu yazılmadan dönüyor (YENİ BULGU)
- BUGÜN (`soru-257.txt`): Ali'ye stok ekranından 1.000'lik satış. Satış silindi, hareketsiz kalan cari de silindi. Satış geri yüklenince program "yalnız miktar olarak" deyip döndürüyor; cari de geri yüklenince stok doğru, bakiye 0 (olması gereken 1.000). Satır Silinenler'den çıktığı için borç bir daha gelmiyor. Seyrek.
- NEDEN VE YERİ: `server/routes/stock.mjs:912`: carisi yoksa ödeme şekli "Yalnız Miktar"a çevriliyor. Tahsilat, çek ve fatura aynı durumda "Önce cariyi geri yükleyin" diyor.
- ÇÖZÜM: stok hareketi de aynı cümleyle reddedilir. AYNI KODU KULLANAN YOLLAR: yalnız Silinenler. TEST: 15/1'in testine bir hücre; komşu `accounts-stock`, `izt3-stok-iade-canli-250`.
- ÇELİŞKİ DENETİMİ: "yalnız miktar olarak" arandı (`docs`, `test`): karar metni ya da onu bekleyen test bulunmadı. DOSYALAR: `server/routes/stock.mjs`. BOYUT: küçük, para; 15/1 ile aynı ajana.
- SONUÇ: SORULUR (bulgu önce sorulur; aşağıda).

---
### 15/5) Yedekten seçilen kaydı alma: gerekli mi?
GEREKMİYOR, bu sürümde yapılmaz. 15/1–15/4 bitince Silinenler, silinmiş her kaydı süresiz tutar ve bulur. Yedek yalnız üç durumda gerekir: Şirket Verisini Sıfırla sonrası, 30 günü geçmiş belge dosyası, Silinenler'de hiç olmayan kayıt.
İlkinde zaten bütün yedek geri yüklenir (silmeden önce zorunlu yedek alınıyor). Kaydı bağlarıyla taşımak ayrı bir iştir; müşteri isteği gelirse yeniden açılır. SONUÇ: ÇIKSIN.

## YENİ BELGE TÜRÜ: TEKLİF VE SİPARİŞ
Bugün iki yol var: satırı `deleted_at` alan ve listesini kendi modülü veren tür (cari, kart, stok ürünü, çek) ile satırı silinip içeriği Silinenler'e yazılan tür (fatura, hareketler). Teklif ve siparişin para, stok ve defter etkisi olmadığı için birinci yol yeter: tabloda `deleted_at` / `deleted_by`; modül `deletedList()` ve `restoreDeleted()` verir; `routes/trash.mjs`'e tür adı, süzgeç grubu ve bir dal, `audit-catalog.mjs`'e silme / geri yükleme adları eklenir.
Kurallar faturayla aynı: silinen numara yeniden verilmez, belge kendi numarasıyla döner; carisi silinmişse "Önce cariyi geri yükleyin". Belgeler arasındaki bağ (teklif → sipariş → fatura) kimlikle tutulur: fatura silinip siparişi "açık"a döndürüyorsa, sipariş satırı 15/1'in "silmenin değiştirdiği satırlar" listesine yazılır, böylece fatura dönünce sipariş yine "faturalandı" olur. Sipariş stok ayıracaksa (planda sorulacak) geri yüklenen sipariş yeniden ayırır. Teklif modülü bu iki işlevi ilk günden yazmalıdır; sonradan eklenirse ilk sürümde silinen teklif geri getirilemez.

## SORULAR (S-258-K numaraları geçicidir; ana oturum verir)
**S-257-3 — Silinen kaydedilmiş fatura nasıl dönsün?** (iki karar yan yana; yanıt beklenir)
Örnek (koşuldu): Ali'ye 1 Ekim'de 12.000 TL'lik satış: 10 masa, 2.000 TL peşin, kalanı 5 taksit. Yanlışlıkla silindi, Yönetim › Silinenler'den geri yüklendi. Bugün fatura listeye "İptal Edildi" diye döner; Ali'nin 10.000 TL borcu, Kasa'daki 2.000 TL, 10 masanın çıkışı ve taksitler geri gelmez. 3 Ekim'de başka satış kesilmişse fatura kendi tarihiyle yeniden de girilemez.
Eski karar (v2.0.17): fatura etkisiz, "İptal Edildi" döner.
- A) Kendi numarası ve tarihiyle, bütün etkileriyle döner: borç 10.000, Kasa 2.000, stok, taksitler silmeden önceki gibi. Engel varsa (kilitli dönem, numara başkasında, KDV'si mahsup edilmiş ay) dönmez, nedeni yazılır. **(ÖNERİ)** Nedeni: Silinenler'deki öbür kayıtlar zaten böyle dönüyor; denemede 120 rastgele örneğin 120'sinde sonuç hiç silinmemişle aynı çıktı.
- B) Taslak olarak döner; siz bakıp Kaydet dersiniz, yeni numara alır. Eski tarihle kaydedilemeyebilir (yukarıdaki 3 Ekim durumu), taksit ve tahsilat bağları yeniden kurulur.
- C) Bugünkü gibi kalsın.
Hangisi seçilirse seçilsin, 2.5.7 ve öncesinde silinmiş faturalar bugünkü gibi döner (etkileri saklanmamıştı).
Öneri süzgeci (`suzgec-257.txt`, `suzgec-deneme.txt`): eksik, tam ve fazla ödemeli, taksitli, iadeli, davalık müşteri iki kodda da koşuldu; bugün hepsinde borç kayboluyor (900'lük fatura, 900 ödenmiş: bakiye 0 → 900 alacaklı), denemede hepsi AYNI. Bozabileceği günlük iş: iptal etmek için silip Silinenler'den "İptal Edildi" diye geri alan ofis → onun yolu İptal Et'tir; kılavuz satırı (HTML 440) değişir.

**S-258-K1 — Birlikte silinen belgelerden biri dönemezse?**
Örnek: Yıldız Toptan'ın 4.000, 2.500 ve 1.500 TL'lik üç alış faturası birlikte silindi (borcumuz 8.000 → 0). 2.500'lük YT-102 yeniden girildi. Şimdi "Hepsini Geri Yükle"ye basılıyor.
- A) 4.000 ve 1.500 döner, borç 8.000 olur; YT-102 için "bu numara yeniden girilmiş" yazar, Silinenler'de kalır. **(ÖNERİ)** Nedeni: toplu silme de böyle çalışıyor, silinemeyeni nedeniyle yazıp öbürlerini siliyor.
- B) Biri dönemiyorsa hiçbiri dönmez; önce engel giderilir.
- C) Uç nokta: toplu düğme olmasın, belgeler tek tek geri yüklensin.

**S-258-K2 — Silinen personel kartı geri getirilebilsin mi?**
Bugün silme penceresi "kart ve bütün bilgileri (TC No, IBAN, maaş, fotoğraf) kalıcı olarak silinir; geri alınamaz" diyor ve öyle oluyor. Örnek: aynı adlı iki çalışandan yanlış olanın kartı silindi; bütün bilgiler yeniden yazılıyor.
- A) 30 gün Silinenler'de durur, sonra gerçekten silinir. Yalnız Personel Özlük Düzenleme yetkisi olan görür ve geri yükler; başkası satırı da görmez. Pencerenin cümlesi "30 gün içinde geri yüklenebilir" olur. **(ÖNERİ)** Nedeni: silinen belgelerde de süre 30 gün; kişisel bilgi süresiz tutulmaz.
- B) Süresiz durur, yalnız yetkili görür. Bilgilerinin silinmesini isteyen eski çalışanın kaydı programda kalır.
- C) Uç nokta, böyle kalsın: kalıcı silinir, geri gelmez.
Not: üç şıkta da silmeden önce alınmış yedeklerde kart durur. Yasal süre için hukuk kaynağı okunmadı; 30 gün programın kendi düzeninden gelir.

**S-258-K3 — Müşterisi de silinmiş stok satışı geri yüklenirken ne olsun?**
Örnek (koşuldu): Ali'ye 1.000 TL'lik mal satıldı; satış da Ali'nin kartı da silindi. Satış geri yüklenince mal düşüyor ama 1.000 TL borç yazılmıyor; sonra Ali geri yüklense de borcu 0.
- A) Program "Önce cariyi geri yükleyin" desin; cari gelince satış borcuyla döner. **(ÖNERİ)** Nedeni: tahsilat, çek ve fatura bugün aynı durumda böyle diyor.
- B) Satış geri yüklenince silinmiş cari de kendiliğinden dönsün (taksit kartında bugün böyle).
- C) Uç nokta, böyle kalsın: yalnız miktar döner.

## DENENMEYENLER
Tam `npm test`, e2e, mutasyon, büyük veride süre, ekran görüntüsü · e-Belge serisi · tekrarlayan ve gelen e-Fatura'dan açılan belge · "Müşteriye İade Edildi" kolunun düzeltilmiş hâli · Devri Yenile oturumu ve devredilmiş dosyada fatura geri yükleme (yamayla) · eski sürümün gerçek silme verisi · iki kişinin aynı grubu geri yüklemesi.
