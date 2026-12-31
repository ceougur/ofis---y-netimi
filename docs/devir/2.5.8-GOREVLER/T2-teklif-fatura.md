# 2.5.8 / TEKLİF 3 — siparişten fatura: bağ, kalan, kapora

Ad: `teklif-fatura` · Dal: `ajan-258-teklif-fatura` · Taban: teklif-sunucu, KART B, DEVİR-BELGE ve STOK-BANKA birleştikten sonraki commit (ana oturum verir). Önce `ORTAK-KOD.md` okunur. Fatura yazma yoluna dokunur: PARA ÇEKİRDEĞİ kuralları geçerli. GÖÇ YOK (alan 71'de açıldı).
Okunacaklar: `docs/devir/2.5.8-TEKLIF-PLANI.md` kural 3–11, 15, 16 ve bölüm 4, 5, 7 · `plan-arastirma/teklif/harita-baglar.md` (tuzak T1–T5, T9, T11) · `harita-ekran.md` (fatura formu). Para yolu DEĞİŞMEZ: dönüşüm, bugünkü fatura formunu dolu açar.

## ÖNCE İKİ KÜÇÜK İŞ (kullanıcı kararı, 31.12.2026: S-258-72 = A, S-258-74 = A; her biri kendi commit'i, "Sıra"dan önce)
- **S-258-72, düğmenin adı**: hiç faturası olmayan siparişte düğme "Siparişi İptal Et", bir kısmı faturalanmışsa "Kalanı Kapat" yazar. İŞLEYİŞ AYNI. Koşul, durum adının kuralıyla aynıdır (`server/routes/offers.mjs`: kapalı + faturalanan satır yoksa "İptal Edildi"); ikinci bir hesap yazmayın. Birlikte değişenler: düğme ve onay penceresi (`client/assets/hof-teklif.js`), "Kalanı Kapat'a basın" diyen ret cümleleri (`offers.mjs` `deleteText`, `accountBlock`, `itemBlock`), `senaryo-teklif-258` adım 10, kılavuz metniniz.
- **S-258-74, E-Posta düğmesi**: ilk basışta bir kez sorar: "Bilgisayardaki E-Posta Programı" ya da "Gmail"; seçimi o bilgisayarda hatırlar (tarayıcı deposu; sunucuya yazılmaz). Fatura, teklif ve siparişte AYNI ortak yardımcı (bugün iki ayrı kopya: `hof-teklif.js` `shareEmail`, `hof-invoices.js` `sendEmail`). Gmail yeni sekmede yeni ileti penceresini açar (alıcı, konu, metin dolu; `https://mail.google.com/mail/?view=cm&fs=1&to=…&su=…&body=…`, değerler `encodeURIComponent` ile, `noopener`). PDF bugünkü gibi indirilir, elle eklenir; bildirim seçilen yola göre bunu söyler. Seçimi sonradan değiştirmenin görünür bir yolu olur (en basiti: bildirimde ya da düğmenin yanında "Değiştir"). İletişim adresi olmayan müşteride bugünkü davranış aynı. e2e: sorunun bir kez çıktığı, seçimin hatırlandığı, Gmail adresinin alıcı / konu / metni taşıdığı (açılan adres okunur; dışarıya bağlanılmaz), değiştirme yolu; görüntüde komşu düğmelerle aynı görünüm (ders 57).

## Sıra (her adım ayrı commit)
0. **Sunucu ekleri** (planın bağımsız okumasından, `docs/devir/2.5.8-DEVAM/teklif-okuma/RAPOR.md` C5, C7): taslak faturası olan sipariş silinmez · teklifin yaşayan siparişi varsa silinmiş eski siparişi geri yüklenmez · siparişi silinmiş fatura geri yüklenirken önce sipariş istenir. Her ret nedenini ve yolunu yazar. (Bugünkü iki açık, 31.12.2026'da ana oturum okudu:) faturalanmış satırın BİRİMİ de değiştirilemez (bugün yalnız ürününe bakılıyor) · "faturalananın altına inemez" yalnız miktarı AZALTILAN satıra bakar: onayla 120 faturalanmış 100'lük satır, siparişin notu ya da başka satırı düzeltilirken engel OLMAZ (bugünkü denetim `qty < invoiced` mutlak; dokunmadan kaydet reddediliyor).
   **Eşitlik ve uç kurallar** `T2-teklif-kahin-girdi.md` bölüm 8'de (N1–N22); kod onlara uyar. Kodda ayrıca iş çıkaranlar: N5 (geri yüklenen faturanın siparişte karşılığı kalmayan satırı bağsız döner), N7 (kapalı siparişin taslağı düzenlenmez, silinir), N11 (iptal edilmişin kopyası: sipariş silinmiş ya da carisi değişmişse bağsız), N18 (siparişsiz faturanın carisi değişirse düşen avans yeniden bulunur), N19 (düşen kısım ilk taksitten önce), N22 (düzenlenen fatura sırasını korur; bekleyen avans aynı gün iki siparişli faturada yer değiştirmez).
1. **Bağ satırda** (kural 4): fatura kalemi sipariş kalemini gösterir; taşınacak beş yer T4'te. Faturayı Düzenle taşır; Kopyala, Tekrarla, iade, toplu faturalama, gelen e-Fatura ve Excel TAŞIMAZ. İstisna (A4): İPTAL EDİLMİŞ siparişli faturanın kopyası taşır, form "SIP… siparişinden" yazar. Ürünü ya da birimi değişen satır kopar, form bunu yazar; stoksuz satıra ürün seçmek koparmaz (C8).
2. **Kalan denetimi yazma işleminin İÇİNDE** (kural 6): `orderRemaining` ile; fazla → "Siparişte kalan 4, siz 6 yazdınız" sorusu, "Yine de Kaydet" geçirir. İki kişi aynı kalanı aynı anda faturalarsa biri 409. Düzenle'de faturanın kendi miktarı sayılmaz ve yalnız miktarı ARTAN satır için sorulur (onaylanmış fazla, not düzeltirken yeniden sorulmaz). Taslak kalanı düşürmez, "Taslakta 4" yazar; taslak kaydedilirken öbür taslaklar da sayılır, fatura kaydedilirken yalnız kaydedilmiş faturalar (kural 3b). Onay AYRI alandır, eksi stok onayı (`force`) bunu geçirmez; Seçilenleri Kaydet'te belge belge reddedilir (C4). Silinen fatura geri yüklenince sipariş aşılacaksa aynı soru (A5).
3. **Reddedilenler**, nedeni ve yoluyla: siparişe bağlı faturada cari değiştirme (T5) · Kapatıldı durumundaki siparişten yeni fatura, taslak ve taslağın kaydedilmesi ("Yeniden Aç"); kapalı siparişin var olan faturası düzenlenebilir, silinip geri yüklenebilir · arşiv açılamadığı için kalan hesaplanamazken dönüşüm · Devri Yenile oturumunda siparişten fatura (kural 14).
4. **Ekran**: `HOF.invoices.fromOrder(id)` formu KALANLA dolu açar (cari, kalem, fiyat, iskonto, KDV, not, Sipariş No ve Tarihi); stoklu satır varsa mal satışı (4b); dövizlide kur boş, yanında "Siparişteki kur: 40,00" (8). "Kaydet ve Hemen Faturala" buraya bağlanır. Fatura kartında "Sipariş: SIP…" bağlantısı; fatura yazılınca, iptal edilince, silinince açık sipariş ekranı yenilenir (T11).
5. **Kapora** (kural 9, 10, 11): form "Bu carinin 5.000,00 TL avansı var; fatura kaydedilince kendiliğinden düşer, Peşin'e yeniden yazmayın" der. Taksitlenecek tutar = fatura toplamı − peşin / çek − BU FATURAYA DÜŞEN AVANS; SUNUCUDA, bugünkü kapama sırasıyla hesaplanır, ekranda ikinci bir hesap yazılmaz.
   DÜŞEN AVANS = fatura tarihine kadar (o gün dahil) alınmış paradan, fatura taksitsiz ve vadesi kendi günü olsaydı ona düşecek tutar; en çok fatura toplamı − peşin. Fatura tarihinden SONRA alınan para kapora sayılmaz (S-258-55 = A). İlk kayıt da Düzenle de aynı işlevi çağırır: geç yazılan fatura ile sonradan düzeltilen fatura aynı kartı verir.
   | Avans | Eski borç | Fatura, taksit | Kart |
   |---|---|---|---|
   | 5.000 | 0 | 30.000, 5 taksit | 5 × 5.000 |
   | 5.000 | 3.000 | 30.000, 5 taksit | 2.000 düşer: 5 × 5.600 |
   | 5.000 | 6.000 | 30.000, 5 taksit | düşmez: 5 × 6.000 |
   | 30.000 | 0 | 30.000, 5 taksit | taksit yok; form nedenini yazar |
   Kart toplamı fatura toplamıdır (30.000), taksitlere 25.000'i bölünür (C2). Kart Kalan'ı = borç, Gecikmiş 0 (deneme: `plan-arastirma/ana/kapora.mjs`, `kapora2.mjs`). Fatura düzenlenince, iptal edilip yeniden kesilince ve avans araya giren başka borca gidince sayı yine tutar.
   **"Önce Avansı Düş" kutusu** (S-258-51 = A): yalnız bu faturaya düşecek avans varsa ve taksit seçiliyse görünür. Siparişten gelen faturada işaretli, siparişsiz faturada işaretsiz gelir; ikisinde de değiştirilebilir. Yukarıdaki tablo kutu İŞARETLİYKEN geçerlidir; işaretsizken bugünkü yol bayt bayt aynıdır:
   | Kutu | Avans | Fatura, taksit | Kart |
   |---|---|---|---|
   | işaretsiz | 5.000 | 30.000, 5 taksit | 5 × 6.000; avans ilk taksitten düşer, ilk ay 1.000 kalır |
   | işaretsiz | 500 | 12.000, 12 taksit | 12 × 1.000; ilk ay 500 kalır |
   | işaretli | 500 | 12.000, 12 taksit | taksitlenen 11.500; toplamı kuruşu kuruşuna 11.500 |
   Kutunun durumu taslakta ve Faturayı Düzenle'de korunur (dokunmadan kaydet); tutar, peşin, taksit planı ve kutu değişmediyse kart aynen kalır, biri değiştiyse yeniden bölünür (C3). Alış faturasında ve taksitsiz faturada kutu yoktur.
   **Fatura sonradan değişirse** (S-258-55 = A) — hepsinde kapora 01.10'da 5.000, fatura 05.10'da 30.000, 5 taksit 10.11'den:
   | Ne oldu | Kart | Borç, gecikmiş |
   |---|---|---|
   | 10.11'de carinin kartından 5.000 ödendi, 15.11'de fatura 36.000 oldu | 5 × 6.200; ilk taksitten 1.200 kalır | 26.000; 1.200 |
   | aynı, fatura 20.000 oldu | 5 × 3.000; ilk taksit kapalı, ikinciden 1.000 kalır | 10.000; 0 |
   | fatura 05.10 tarihiyle ama 15.11'de yazıldı (10.11'deki 5.000 de önceden girilmiş) | 5 × 5.000; ilk taksit kapalı | 20.000; 0 |
   | kutusuz kesilmişti (5 × 6.000), 10.11'de 1.000 ödendi, sonra kutu işaretlendi | 5 × 5.000; ilk taksitten 4.000 kalır | 24.000; 4.000 |
   | kapora silindi, faturaya dokunulmadı | 5 × 5.000 aynen; düşülmüş 5.000 yeniden borçtur, vadesi fatura günü | 30.000; 5.000 |
   | faturadan önceki tarihle 3.000 borç girildi, faturaya dokunulmadı | 5 × 5.000 aynen; kaporanın 3.000'i o borca gider, düşülmüş kısımdan 3.000 açılır | 28.000; 3.000 |
   | sonra fatura 31.000 oldu | kaporanın 2.000'i düşer: 5 × 5.800 | 29.000; 0 |
   Sayılar bugünkü programda benzetilerek denendi (`plan-arastirma/ana/kapora-kural.mjs`, `kapora-pay.mjs`); para kuyruğuna yeni kural GEREKMEZ.
   **TUZAK (denendi):** Düzenle, kartın elle değiştirilip değiştirilmediğini taksitleri kartın TOPLAMININ dağılımıyla karşılaştırarak anlıyor (`touchedCardDelta`). Kutulu kartta taksitler toplamdan azdır; karşılaştırma BÖLÜNEN tutarla yapılmazsa her kutulu kart "elle değiştirilmiş" sanılır ve fark son taksite gider (36.000'de 4 × 5.000 + 11.000). Gerçekten elle değiştirilmiş kartta bugünkü kural sürer (S-255-16 = A, S-255-20 = A, S246 = B, S249 = A; koddaki "S-255-10 = B" yorumu yanlış numaradır); kapatılmış kart S-256-4 ve S235 = B.
   İade bugünkü gibi en yakın taksitten başlayarak küçültür (6.000 iade: 10.12'de 4.000, sonra 3 × 5.000; borç 19.000 — denendi); kapora payı değişmez.
   **Taksiti ya da eski borcu olan müşteri** (S-258-56 = A; para kuralı DEĞİŞMEZ, yalnız yazı): (a) sipariş kartından açılan tahsilat penceresinde, müşterinin açık borcu varsa: "Bu müşterinin 5.000,00 TL açık borcu ve taksidi var. Alacağınız para önce onlara sayılır, artanı avans olarak bekler." (b) taksitli fatura formunda: siparişten gelende sipariş tarihinden, siparişsizde son tahsilattan bakılır; paranın hepsi ya da bir kısmı başka borca gittiyse "Alınan 5.000,00 TL'nin 3.000,00 TL'si eski borçlara sayıldı, bu faturadan 2.000,00 TL düşer. Peşin'e yeniden yazmayın." Hiç düşmüyorsa kutu görünmez, yazı görünür ve yolu söyler: "Kaporanın bu faturadan düşmesini isterseniz tahsilatı silip faturanın taksit kartından yeniden yazın."
6. **Geri alınan işler**: fatura iptal, silme, geri yükleme → kalan kendiliğinden doğru; iade kalanı AÇMAZ, iade iptali değiştirmez (kural 5). Reddedilmiş e-Fatura İptal Et'e kadar sayılır, sipariş kartı nedenini yazar.

7. **Tamamı faturalanmış sipariş** (sunucunun dar kontrolü, 31.12.2026; koddan okundu, denenmedi — bu pakette DENENİR): tamamı faturalanan siparişin saklanan durumu "açık" kalır. Cari silme engeli (`accountBlock`) saklanan duruma bakıyor, ürün engeli
   (`itemBlock`) kalana bakıyor. Devirden sonra faturası arşivde kalan caride "Kalanı Kapat'a basın" denip Kalanı Kapat'ın "tamamı faturalandı" diye reddetmesi olmamalı: cari engeli de KALANA baksın, faturası olan carinin nedeni fatura olsun.

## YANITLAR (ana oturum doldurdu)
- S-258-44 = A (öneri) · Kaporalı taksitli satış: Kapora önce düşsün, kalan 25.000 taksitlensin: 5 × 5.000.
- S-258-45 = A (öneri) · Eski borcu da olan müşterinin kaporası: Bugünkü gibi: para en eski borçtan başlasın. İsterseniz tahsilatı sonradan o faturaya bağlarsınız.
- S-258-51 = A (öneri; AYNEN "a şıkkı") · Siparişsiz satışta kapora: faturada "Önce Avansı Düş" kutusu; siparişten gelende işaretli, siparişsizde işaretsiz.

- S-258-54 = A (öneri; AYNEN "Üç soruya A") · Parça parça faturalanan siparişte kuruş farkı: böyle kalsın, kılavuza bir cümle yazılsın.
- S-258-55 = A (öneri; aynı yanıt) · Kaporası düşülmüş taksitli fatura sonradan değişirse: kapora ilk kayıttaki tutarıyla kalsın (5.000); 36.000'e çıkan fatura 5 × 6.200, ilk aydan 1.200 kalır.
- S-258-56 = A (öneri; aynı yanıt) · Taksiti süren müşteriden yeni iş için kapora: kural aynı kalsın; program kaporayı alırken ve faturayı keserken bunu açıkça yazsın.
- S-258-72 = A (öneri) · Hiç faturası olmayan siparişte düğme "Siparişi İptal Et" yazsın; bir kısmı faturalanmışsa "Kalanı Kapat" kalsın. İşleyiş aynı.
- S-258-74 = A (öneri) · E-Posta düğmesi ilk basışta bir kez sorsun: "Bilgisayardaki E-Posta Programı" ya da "Gmail"; seçimi o bilgisayarda hatırlasın. Fatura, teklif ve siparişte aynı. PDF yine elle eklenir.
- BAŞ MİMAR KARARLARI (31.12.2026, modelin son dört sorusu; T2-teklif-kahin-girdi.md N25–N28): siparişin carisi değişmişken silinen siparişli fatura geri yüklenirse siparişe BAĞSIZ döner, siparişin kalanı değişmez · bütün satırları siparişten kopmuş fatura sıradan faturadır, sonradan taksitlenirse kutu İŞARETSİZ gelir.
- KAPIDAKİ KARŞILAŞTIRMA (`npm run test:kahin-siparis`, `test:kahin-siparis-rastgele`; `test/bagimsiz/siparis/kos.mjs`): bugün 51 senaryonun 43'ü daha yazılmamış siparişten fatura adımında duruyor. Bu paket yolları açınca koşucuya o olayların çağrıları eklenir ve 51'i de sonuna kadar koşar; model değiştirilmez, fark çıkarsa ana oturuma yazılır.

## Bitti ölçüsü
- Yeni testler: `test/siparis-fatura-258.test.mjs` (parça parça, düzenle, sil, iptal, geri yükle, iade, taslak, döviz, KDV dahil, iskonto; üç parçanın kuruş toplamı), `test/siparis-fatura-yaris-258.test.mjs` (iki kişi, çift tıklama, kopan bağlantı), `test/kapora-taksit-258.test.mjs` (yukarıdaki tablo, iki kod).
- İkiz üretecine sipariş yolları (`-iptal`, `-sil`, `-iade-iptal`, `-sil-geri`) ve karşılaştırmaya "kalan"; tohumlu rastgele sipariş dizisi (en az 3 × 1.000): hiçbir an faturalanan, onaylı fazla dışında siparişi aşmaz.
- DOKUNMADAN KAYDET: siparişe bağlı taslak ve kaydedilmiş fatura (bağ düşerse kırmızı).
- e2e `senaryo-siparis-fatura-258`: mobilyacı örneği uçtan uca (teklif → kabul → kapora → yarısı faturalanır → kalanı taksitli → iade), dört yere yazılır.
- Mutasyon en az altı: denetimi işlemin dışına al · bağı Düzenle'de düşür · taslağı say · avansı eski borca bakmadan düş · faturadan sonra alınan parayı kapora say · dokunulmuşluğu kart toplamıyla ölç.
- Kılavuz metni (HTML'e DOKUNULMAZ): `docs/devir/2.5.8-DEVAM/teklif-fatura/KILAVUZ.md` — siparişten fatura, kalan, "Önce Avansı Düş" kutusu; her biri iki üç cümle, günlük örnekle. Kuruş farkı cümlesi (S-258-54 = A): "Siparişi parça parça faturalarsanız faturaların toplamı siparişten birkaç kuruş farklı çıkabilir; her fatura kendi içinde doğrudur."
- `test/kapora-taksit-258.test.mjs` iki kutu tablosunu ve "sonradan değişirse" tablosunun yedi satırını da taşır; kutusuz faturanın kartı v2.5.7'nin gerçek koduyla aynı çıkar.
- Siparişi olmayan dosyada fatura yanıtları ve çıktıları önce / sonra bayt bayt aynı.
- Komşular: bütün fatura, iade, taksitli fatura, e-Belge, ikiz, mutabakat, güvenilirlik testleri; e2e senaryo-215, senaryo-217, fatura senaryoları.
