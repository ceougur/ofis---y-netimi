# 2.5.8 son deneme turu: son-uclar (S-258-37'nin sekiz satırı + U7)

Taban: v2.5.7 kodu. Bakiye bütün satırlarda doğru okundu, ama "hepsi çok seyrek" ve "yalnız dağılım değişir" sözü tutmuyor: U6a ve U5 sorudaki anlatımdan büyük, U4 ile U2 eski kararın sonucu, U1 ile U7 yanlış sayı üretmiyor.

| Satır | Sonuç |
|---|---|
| U1 Kaynaksız kartlı iade | DÜŞER (yanında yeni bulgu: komisyon) |
| U2 sonraki ay iptal | KARARA UYGUN (S-MMI-1 = A, S-255-2 = A) |
| U3 aynı gün mahsup + iptal | KARARA UYGUN (S-M1-3 = C); yanında yeni bulgu |
| U4 kilit ileri, geri, ileri | KARARA UYGUN (S-T4-1-K-İ = A, S-P1E-KAHIN-2 = B) |
| U5 iki kart, sil + geri yükle | SORULUR, sorudakinden büyük |
| U6a kilit + Mahsup Et, Vade Takip | SORULUR, seyrek değil |
| U6b üç iade 1 kuruş | SORULUR (satır doğru) |
| U6c borcu silinmiş kart | SORULUR (satır doğru) |
| U7 gece yarısı | DÜŞER |

### U1) Kaynaksız kartlı iade
1. KOŞU (`u1.mjs`, `u1.txt`): Ekim'de 1.000 kartlı satış, bankaya geçmiş. Devirli dosyada 1.500 Kaynaksız iade: 200, soru yok. Bakiye +1.500 (biz 1.500 fazla para vermişiz), POS bekleyen −1.500, aktarımda bankadan düşüyor; Mutabakat geçti. DEVREDİLMEMİŞ dosyada Kaynaksız 1.500 de AYNI: 200, soru yok. Nakit 1.500 iade de sormuyor.
   Aynı gün aynı tutarda ikinci iadede "benzer işlem" sorusu çıkıyor (409). İade faturasıyla girilende 200'lük faturaya 500 yazılamıyor (400).
2. DOĞRUSU: yazılan tutar neyse bakiye ve banka o kadar değişmeli; öyle.
3. SIKLIK: yanlış tutar yazılırsa. Kaybı yok, müşteri hemen borçlu görünür.
4. ÇARE: iade faturası yolu (koşuldu, sınırı var).
5. NEDEN: `server/lib/bank/pos.mjs:686-688` Kaynaksız seçilince asıl satış yok; `:731-738` sınır yalnız asıl satış varken. Çözüm denenmedi.
6. KARAR: kullanıcı kararı bulunamadı. docs/2.5.5-DEGISIKLIKLER.md:198 ve docs/devir/2.5.5-IS-LISTESI.md:433 (baş mimar sınırı).
7. SONUÇ: DÜŞER. Devire özgü değil, sayı doğru.
YENİ BULGU (komisyon): devredilmemiş dosyada 300 iadede 6 TL komisyon geri geliyor (POS −294, 653 100 → 94). Devirli dosyada tek yol Kaynaksız ve komisyon dönmüyor (200 iadede −200; öbüründe −196). Oransal komisyon iadesi seçili POS'ta geçen yılın HER kartlı iadesinde program bankası ekstreden komisyon kadar az kalır.

### U2) Peşin ödemeli fatura sonraki ay iptal edilince
1. KOŞU (`u237.mjs` → `u2.txt`; `uek.mjs` → `uek.txt`): 28.10'da 2.400 ve 1.200'lük iki peşin fatura; 1.200'lük 03.11'de iptal. 31.10 mizanı: kasa 3.600 → 2.400, müşteri 0 → 1.200 borçlu. Ekim Satış Faturaları 3.000 → 2.000; Ekim Gelir Tablosu 3.000 kalıyor, Kasım −1.000, toplam 2.000. Ekim KDV'si 600 kalıyor. İptal gününden sonra hepsi doğru, bakiye 0.
   Tahsilat ayrı girilmişse 31.10 mizanı hiç değişmiyor (müşteri 0).
2. DOĞRUSU: faturanın ters kaydı iptal gününde olmalı; öyle. Peşin için yaygın düşünce paranın da iptal gününde kasadan çıkması olurdu; program peşini kendi gününden kaldırıyor.
3. SIKLIK: tek işlem, bazen olur (ay sonunda kesilip ay başında iptal). Görünen: geçen ayın kasası sonradan azalır; ay ortası mizanda müşteri borçlu.
4. ÇARE: tahsilatı faturanın içinde değil ayrıca girmek (koşuldu: 31.10 doğru; iptalden sonra 1.200 alacaklı kalır).
5. NEDEN: `server/routes/invoices.mjs:4055-4063` peşin satırları silinir, `:4070-4075` ters kaydın günü.
6. KARAR: S-MMI-1 = A (docs/devir/2.5.3-IS-LISTESI.md:222) "iptal tarihinde ters kayıt". S-255-2 = A (docs/devir/2.5.5-IS-LISTESI.md:98) "iptalin izi yalnız Ana Defter'de; ekstre, peşin ve kilitli ay kuralı bugünkü gibi". Soruda örnek de vardı: "28.02 kasası 6.000 → 0", B şıkkı "peşin kasadan iptal gününde çıkar" (docs/devir/2.5.5-PLAN-TASLAK.md:142).
   İki rapor arasındaki ayrışma kullanıcıya ayrıca gösterilmiş görünmüyor; ters kayıt kararının sonucudur.
7. SONUÇ: KARARA UYGUN. Tablodan çıkar; "seyrek" diye yazılmaz.

### U3) Ayın son günü mahsup, aynı gün iptal
1. KOŞU (`u237.mjs` → `u37.txt`, `u3b.txt`, `uek.txt`): Kasım satış KDV 1.600, alış 400; 30.11'de mahsup, ödenecek 1.200. Aynı gün 1.000 KDV'li satış iptal: kabul. 391'de 1.000 ters bakiye, 360 1.200 (doğrusu 200), 191 ve 190 0. KDV Özeti Kasım: Ödenecek 200 ve "Kasım 2026 (mahsup fişi güncel değil — mahsubu geri alıp yeniden mahsup edin)".
   Alış iptalinde 191 −400 kalıyor; Aralık mahsubu 400'ü kendisi düşüyor.
2. DOĞRUSU: 391 0, 360 200. Ertesi gün iptalde (ikiz) 1.000 Aralık'a yazılıyor ve devrediyor.
3. SIKLIK: yalnız ay sonu günü. Not okunmazsa 1.000 fazla KDV ödenir: Aralık mahsubu UYARISIZ kesiliyor ve 391'de 1.000 kalıyor.
4. ÇARE (koşuldu): Kasım mahsubunu geri al, yeniden yap: 391 0, 360 200. Aralık da kesildiyse önce Aralık geri alınır (program söylüyor); sonuç doğru: 391 0.
5. NEDEN: `server/routes/invoices.mjs:4081-4085` denetim yalnız 31 Aralık'ta. En küçük çözüm: iptal gününün ayı mahsupluysa reddetmek. Denenmedi. Aynı durum yalnız iptalde değil: aynı gün iade faturası, aynı gün yeni satış ve geri tarihli satış da kabul ediliyor, aynı not çıkıyor (`u3b.txt`).
6. KARAR: S-M1-3 = C (docs/2.5.1-IS-LISTESI.md:136) "Uç durum böyle kalsın (BİLİNEN SINIR) + o aya kısa not ('mahsup fişi güncel değil — mahsubu geri alıp yeniden mahsup edin')". S-M1K3-1 = A (:110) örneği de satış İptal Et. docs/devir/2.5.5-IS-LISTESI.md:145 (3) baş mimarındır.
7. SONUÇ: KARARA UYGUN. Yeni bulgu ayrı: önceki ay güncel değilken sonraki ayın mahsubu uyarmıyor (ön izleme uyarısı boş).

### U4) Kilit ileri, geri, yeniden ileri
1. KOŞU (`u46.mjs`, `u46.txt`; s160y sayıları): bakiye hep 1.525,40. Kilit yok ya da yalnız 31.12: 408. 31.03 kilidi altında: 280. 31.03 → 31.12: 280. Geri 30.06: 408. Yeniden 31.12: 280. Mutabakat geçti.
2. DOĞRUSU: karara göre ileri almak korumayı gevşetmemeli; ileri, geri, ileri sonucu "yalnız ileri" ile AYNI (280).
3. SIKLIK: 280 / 408 farkı kilit oynatmaktan değil kilidin kendisinden doğar; ayı kilitleyen ve sonra eski faturaya bağlı tahsilat giren ofiste olur.
4. ÇARE: gerekmez. Kilidi kaldırıp yalnız 31.12'ye koyunca 408 (koşuldu).
5. NEDEN: kilit günleri dizisi (`server/lib/obligation-queue.mjs:905` `lockAt`). Çözüm gerekmez.
6. KARAR: S-T4-1-K-İ = A (docs/2.5.1-IS-LISTESI.md:99) "ölçüm bağın tarihinden önceki SON kilit gününde yapılır — tohum 11 eşdeğeri sınıfta 280,00 / 1.245,40 kalır"; "kilidi ileri almak geçmiş dönemi daha çok korumalı, gevşetmemeli". S-P1E-KAHIN-2 = B (docs/devir/2.5.3-IS-LISTESI.md:370) "Uç durum böyle kalsın: kilit geri alınıp yeniden İLERİ alınınca". 408 modelin yorumuydu (docs/devir/2.5.5-IS-LISTESI.md:433).
7. SONUÇ: KARARA UYGUN. Tablodan çıkar.

### U5) İki kart, bir alış, silinip geri yüklenen iki borç
1. KOŞU (`u5.mjs`, `u5k.txt`, `u5-4.txt`). En kısa dizi: borç 800 + tek taksitli kart; alış 300; borç 300 + tek taksitli kart; birinci karttan 300, ikinciden 100 tahsilat. Bakiye 400, kartlarda 200 + 200, Gecikmiş 0. İki borç silinip birinciden başlayarak geri yüklenince bakiye 400; ikinci kart Toplam 100 / Kalan 0, kartlarda 200, Gecikmiş 200.
   Rastgele dört tohum: ölçülen 68 dizide 6 ayrı (kurulumu tutmayan 52 dizi ölçülmedi). Kart 20 ile 190 arasında eksik; Gecikmiş iki yöne de kayıyor (0 → 190, 90 → 0). "500 yerine 490" en küçük hâli.
2. DOĞRUSU: silinip geri yüklenen hiç silinmemiş gibi: 200 + 200, Gecikmiş 0.
3. SIKLIK: seyrek (aynı kişiden hem alış hem iki taksit kartı, iki borcun silinmesi). Zarar: kartta 200 TL taksit kaybolur, Gecikmiş yanlış.
4. ÇARE: son silineni ÖNCE geri yüklemek: doğru (koşuldu). Bozulduktan sonra kart tutarını büyütmek 409; yeniden sil + ters sırayla geri yükle düzeltmiyor.
   Tek borç silinip geri yüklenince ve alış yokken bozulmuyor (koşuldu).
5. NEDEN: `server/routes/plans.mjs:2543-2563` `regrowForDebt`: birinci borç dönerken büyüyen kart, öbür borç henüz silik diye yeniden kırpılıyor (`trimCovers`); kırpılan pay hiçbir yere yazılmadığından ikinci borç dönünce geri gelmiyor. Çözüm fikri: kırpılan payı hâlâ silik olan borcun kaydına eklemek. Denenmedi.
   kart-sayi yamaları (deneme.patch + deneme-soru-A.patch birlikte): dört tohumda 6 → 3. Eksik bölünmüş kartların çoğu düzeliyor, yukarıdaki kısa dizi DÜZELMİYOR (`u5k-yama.txt`).
6. KARAR: bu sıra için bulunamadı (2.5.6 ve 2.5.7 iş listelerinde "sil … geri yükle … kart" arandı). Ölçü: docs/devir/2.5.7-IS-LISTESI.md:72 "silinip geri yüklenen kayıt hiç silinmemiş gibi olur". Not: 2.5.7-DENETIM/notlar/2-p3.md:186.
7. SONUÇ: SORULUR.
SORU: Müşteride iki taksit kartı var, kendisinden alış da yaptınız. İki borcu silip Silinenler'den geri yüklediniz. Borç yine 400, ama ikinci kart 200 yerine 0 gösteriyor ve Gecikmiş 0 yerine 200 yazıyor.
 A (ÖNERİ): düzelsin, kart eski hâline dönsün. Bedeli: taksit hesabına küçük bir değişiklik; yalnız geri yüklemede çalışır. B: böyle geri yüklemede program "önce son sildiğinizi geri yükleyin" desin; bedeli bir uyarı. C: Uç durum, böyle kalsın.

### U6a) Kilit + Mahsup Et: Vade Takip borcu göstermiyor
1. KOŞU (`u46.txt`, `u6v.txt`, `u6n.txt`, `u6g.txt`): verilen örnek doğru: bakiye −2.200, Vade Takip 2.000. Ama SEYREK DEĞİL ve Alacak Yaz şart değil. Aynı firmayla alım satım: Haziran satış 12.000, alış 1.200; Haziran kilitli; Temmuz alış 12.000; programın önerdiği 12.000 Mahsup Et. Bakiye −1.200, 320 / 120 doğru, Açık Faturalar 1.200; Vade Takip 0. Kilitsiz ikizde 1.200.
   Müşteri yönü: bakiye 1.200, Gecikmiş 1.200, Vade Takip 0. Tutar 200 değil, borcun tamamı olabilir.
2. DOĞRUSU: 1.200 Vade Takip'te görünmeli (ikiz 1.200).
3. SIKLIK: ayını kilitleyen ve Mahsup Et kullanan ofiste bazen. Kaybı: ödenecek ya da tahsil edilecek borç listede yok, unutulur.
4. ÇARE (koşuldu): mahsubu kaldırıp 1.200 eksiğiyle (10.800) girmek: Vade Takip 1.200. Mahsubun ayı kilitlenince 409, çare kalmıyor.
5. NEDEN: `server/lib/obligation-queue.mjs:1191-1211` mahsubun kilitli belgeye sığmayan kısmı ayrı para kalemi (`offset-cut`) oluyor; `server/routes/accounts.mjs:2673-2674, 2694` Vade Takip bu kalemi tanımıyor, hareketi de olmadığı için atlıyor. Çözüm fikri: kalemi listeye almak (mahsubun faturasıyla). Tedarikçi yönünde kalem "alınan avans" sayıldığından ayrıca iş ister. Denenmedi.
6. KARAR: S-KS35-6 = A (docs/2.5.2-IS-LISTESI.md:305) ve S-K4B2-1 = A (:327) "kesilen kısım bağsız ödeme gibi (kalemler toplamı = bakiye; S96 = A ile tutarlı)". S96 = A: verilen avans Vade Takip'te ayrı kalem. Müşteri yönündeki 0 bu kararlara AYKIRI. S-K4B2-4 metni bu iş için "uç durum DEĞİL — Aralık alışına Ocak'ta Mahsup Et sık" diyor (:330).
7. SONUÇ: SORULUR; S-258-37'den çıkarılıp ayrı sorulmalı.
SORU: Aynı firmadan hem alıyor hem satıyorsunuz. Haziran'ı kilitlediniz, Temmuz'da 12.000'lik iki faturayı mahsup ettiniz. Firmaya 1.200 borcunuz kaldı; cari kartı doğru, Vade Takip'te bu borç yok.
 A (ÖNERİ): Vade Takip'te görünsün. Bedeli: bu tür müşterilerde listeye bir satır eklenir; bakiye ve Gecikmiş değişmez. B: Mahsup Et penceresi 12.000 yerine 10.800 önersin; bedeli eski mahsuplar düzelmez. C: böyle kalsın.

### U6b) Üç iadede 1 kuruş
KOŞU (`u46.txt`): fatura 344,85 (KDV 57,47); üç iade 114,95 (KDV 19,16 × 3 = 57,48). Bakiye 0, 120 0. DOĞRUSU: iadelerin KDV'si 57,47; ama her iade belgesi tek başına doğru yuvarlanmış. SIKLIK: KDV dahil fatura parça parça iade edilirse; kaybı 1 kuruş. ÇARE: yok (denenmedi).
NEDEN: her belge kendi yuvarlanır; satır okunmadı. KARAR: docs/devir/2.5.5-IS-LISTESI.md:123 baş mimarındır (T2-16). SONUÇ: SORULUR, tablodaki satır doğru; öneri böyle kalsın.

### U6c) Borcu silinmiş kart, iade de silinince
KOŞU (`u6c.txt`, `u6v.txt`): bakiye 0, Gecikmiş 0, kart Kapatıldı, Toplam 400 / Kalan 400. Yanında 300 kartsız borç varsa bakiye 300, kart 100 / 100. Vade Takip ve Geciken Taksitler'de yok. Taksit Kartları raporu "Tümü" süzgecinde TOPLAM Kalan'a giriyor (500).
DOĞRUSU: Kalan 0. SIKLIK: çok seyrek. ÇARE: yok (denenmedi). NEDEN: iade silinince kart büyütülüyor, borcunun silindiğine bakılmıyor (`server/routes/plans.mjs:2383` `growForInvoice`; çağıran satır okunmadı). KARAR: bulunamadı (isler/kart-sayi/plan.md:127). SONUÇ: SORULUR, tablodaki satır doğru; öneri böyle kalsın.

### U7) İptal penceresi açıkken gece yarısı
1. KOŞU (`u37.txt`): 31.12.2026 23.59'da pencere "31.12.2026 tarihiyle ters kayıt yazılır"; 01.01.2027 00.01'de onay: kayıt 31.12.2026'ya yazıldı, KDV Aralık'ta 1.000 − 1.000, Ocak boş. Pencere ile kayıt AYNI. Aralık mahsubu yapılmışsa 409 ve açık Türkçe neden.
   Ay sonu: pencere 30.11 diyor, kayıt 01.12'ye yazılıyor; KDV Aralık'ta −1.000.
2. DOĞRUSU: iptal hangi gün onaylandıysa o gün; geçen yılın faturasında 31 Aralık. Öyle. Yalnız ay içinde pencerede dünün günü kalıyor.
3-4. SIKLIK: gece yarısı çalışan ofis; kaybı yok. ÇARE gerekmez.
5. NEDEN: `server/routes/invoices.mjs:4070-4075`; pencere metni `:1628`.
6. KARAR: S-255-1 = A (docs/devir/2.5.5-IS-LISTESI.md:98) "Aralık açıksa ters kayıt 31 Aralık'a".
7. SONUÇ: DÜŞER.

## S-258-37 için sonuç
Çıkar: U1, U2, U4 (karar / doğru), U3 (karar). Ayrı sorulur: U6a (seyrek değil). Satırı değişir: U5 ("500 yerine 490" → "200 yerine 0, Gecikmiş 0 yerine 200"). Kalır: U6b, U6c. Başlıktaki "hepsinde borç ve bakiye doğru" yalnız cari bakiyesi için doğru; Vade Takip, Gecikmiş, ödenecek KDV ve kart Kalan'ı için değil.

## Denenmeyen
Ekran görüntüsü yok (sayılar API'den) · yeni çözüm yaması yok, yalnız kart-sayi yamaları denendi · U6a devirli dosyada, WhatsApp ve mobilde · U5 devirli dosyada · e-Arşiv iptali · U1'in komisyon farkı ekstreyle ay sonu mutabakatında.
