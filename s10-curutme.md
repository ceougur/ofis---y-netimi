# s10 bulgularının çürütme sonucu (bağımsız ajan; 23.12.2026) — AYNEN

## para1 B1 — GERÇEK
- sayilar: Kendi verim: ürün 17 adet, Alış Fiyatı 43,25; yanlış alış 8 × 512,50; sonra Sil, ardından 3 × 90 satış.
- Sil: beklenen 17 adet / 43,25 / değer 735,25 · 2.5.3: 17 / 512,50 / 8.712,50 · son kod: aynı.
- Sonraki satış: beklenen maliyet 129,75, kâr 140,25 · iki sürümde de 1.537,50 ve −1.267,50 (Ürün Bazında Satış ve Kârlılık).
- İptal Et: iki sürümde de 512,50 / 8.712,50.
- Öncesinde 61,40'lık alış faturası varsa: beklenen 61,40 / 1.350,80 · iki sürümde de 512,50 / 11.275,00.
- Toplu silme: aynı hata.
Doğru çalışan iki denetim (iki sürümde): yanlış alıştan sonra 47,80'lik doğru alış gelmişse fiyat 47,80 kalıyor; Düzenle ile 51,25 yazılınca 51,25 oluyor.
Son kodda ekrandan da üretildi: Sil penceresi 'Bütün etkileri birlikte geri alınır (stok, …)' diyor, Stok sayfası 17 adet · ₺512,50 · ₺8.712,50 gösteriyor. İncelemecinin sayıları benim verimle aynı yönde çıktı.
DENENMEDİ: Bilanço ve Gelir Tablosu'na etkisi, dövizli alış.
- betik: /root/destek-ortam/s10/c-para1/B1.mjs (kendi beklenenleriyle 3 / 8 uygun, iki sürümde aynı). İki sürümde koşma: bash /root/destek-ortam/s10/c-para1/kos.sh B1. Ekran verisi: /root/destek-ortam/s10/c-para1/ekran-kur.mjs. Resimler: /root/destek-ortam/s10/c-para1/resim/b1-sil-onay.png ve /root/destek-ortam/s10/c-para1/resim/b1-stok.png
- siklik: Tahminim yaklaşık ayda bir: fiyatı öncekinden farklı bir alış silinir ya da iptal edilir ve ardından aynı ürüne yeni alış gelmezse. Yeni alış ya da ürün kartından elle yazılan fiyat düzeltir; arada kaydedilen satışların maliyeti yanlış kalır.
- kokNeden: Yol: /root/destek-ortam/ana-yk/rest-dene.
- server/routes/stock.mjs:811 — alış girişi ürünün unit_price alanını yeni fiyatla eziyor; önceki fiyat bir yere yazılmıyor.
- server/routes/stock.mjs:815-827 (removeFor) — yalnız stock_moves satırlarını siliyor, unit_price'a dokunmuyor. Çağıran: server/routes/invoices.mjs:3864 (reverseEffects; Sil, İptal Et, toplu silme).
- Düzenle doğru, çünkü 2.5.4'te editedCardPrice eklendi (invoices.mjs:2417-2423); sil / iptal yolunda karşılığı yok.
KOMŞU, aynı hata üretildi: Stok › + Giriş ile yazılan fiyatlı hareket silinince de fiyat 512,50 kalıyor (yazan stock.mjs:490, silen stock.mjs:621).
KARAR DENETİMİ: bu davranışı isteyen eski karar bulamadım. 2.5.4 iş listesi satır 144 (5) bunu bilinen eksik olarak yazmış, 2.5.5 listesi satır 79'da G4. docs/2.5.4-DEGISIKLIKLER.md'nin okuduğum bölümlerinde ve 'Alış Fiyatı' aramasında sil / iptal hâli geçmiyor.
- duzeltme: Sil / İptal / toplu silmede (reverseEffects, edit değilken): kart hâlâ bu faturanın yazdığı fiyatı taşıyorsa (editedCardPrice'taki 0,005 ölçütü) fiyat, kalan son fiyatlı alış girişine dönsün; yoksa faturadan önceki fiyata. Önceki fiyat bugün saklanmadığı için alış yazılırken belgeye de yazılmalı; yalnız hareketlere bakmak, elle ya da Excel'le girilmiş fiyatı kaçırır. Eski belgede kayıt yoksa ve kalan alış da yoksa fiyat değişmesin, kullanıcıya 'Alış Fiyatı'nı kontrol edin' denilsin. Aynı yardımcı stok hareketi silmede de (stock.mjs:621) kullanılmalı. Kaydedilmiş satışların maliyeti değişmemeli. 2.5.3'te de olduğu için gerileme değil; 2.5.5'e (G4) bırakılabilir.

## para1 B2 — GERÇEK
- sayilar: Kendi verim: 7 × 88,50 + %10 KDV = 681,45; 4 taksit, ilk vade 20.11.2026. Kartta elle: 2. taksit 20.12 → 03.01.2027, 120,36, 'maaş gününde'; 4. taksit 220,37; kart notu, sıra no 512, telefon ve grup 'Bölge Kuzey'.
- Fiyat 88,50 → 90 (693,00): kart bilgilerinin ve 03.01 vadesinin kalması ya da pencerenin silineceğini söylemesi beklenir. 2.5.3 = son kod: 173,25 × 4, 2. taksit yine 20.12.2026; taksit açıklaması silindi, kart notu 'Satış Faturası FIS…' oldu, sıra no 512 → 513, telefon ve grup boş.
- Fiyat 88,50 → 85 (654,50): aynı kayıp; 163,62 × 3 + 163,64.
- Dokunmadan kaydet ve yalnız fatura notu: iki sürümde 0 fark, kart korunuyor.
- Karttan tahsilat alınmışsa: iki sürümde 409, Düzenle kapalı.
Son kodda ekrandan da üretildi. Onay penceresi yalnız 'Eski stok, cari, Kasa, taksit ve çek/senet kayıtları geri alınır, yenileri yazılır' diyor; elle verilen vade, not ve grubun silineceğini söylemiyor.
- betik: /root/destek-ortam/s10/c-para1/B2.mjs (farkları FARK satırlarıyla yazar). İki sürümde koşma: bash /root/destek-ortam/s10/c-para1/kos.sh B2. Ekran verisi: /root/destek-ortam/s10/c-para1/ekran-kur.mjs. Resimler: /root/destek-ortam/s10/c-para1/resim/b2-onay.png ve /root/destek-ortam/s10/c-para1/resim/b2-sonra.png
- siklik: Tahminim ayda birden seyrek: kartı elle düzenlenmiş, karttan tahsilat alınmamış taksitli faturanın tutarı sonradan düzeltilince. Fark ettiren uyarı yok.
- kokNeden: Yol: /root/destek-ortam/ana-yk/rest-dene.
- server/routes/invoices.mjs:3470-3472 (samePlanShape) — kart yalnız tutar, taksit sayısı, ilk vade ve aralık birebir aynıysa korunuyor.
- invoices.mjs:3725-3733 — aynı değilse removeForInvoice kartı siliyor (plans.mjs:2286-2305), createForAccount yenisini kuruyor. Bu işlev (plans.mjs:2220-2235) notu fatura adından, sıra no'yu sayaçtan, telefon ve grubu cariden alıyor; eski kart okunmuyor, taksitler distribute ile eşit bölünüyor.
- Onay metni: client/assets/hof-invoices.js:2578.
Koda göre fatura tarihi, cari, taksit sayısı ya da ilk vade değişince de aynı yol çalışır (denenmedi).
KARAR DENETİMİ — bulgunun bir kısmı KARARLI DAVRANIŞ: 2.5.0'daki S246 = B ve S249 = A, tutar değişince kartın yeni tutarla yeniden kurulacağını söylüyor (docs/2.5.0-IS-LISTESI.md satır 602, 605, 651; örnek 900 → 600 = 3 × 200). Yani eşit bölme tek başına hata değil. O kararlar elle verilmiş vadeyi, notu, grubu, sıra no'yu ve telefonu konuşmuyor; bunların sessizce silinmesi hata.
- duzeltme: (1) Karar gerektirmez: aynı cari için kart yeniden kurulurken eski kartın notu, sıra no'su, telefonu, grubu ve alt grubu yeni karta taşınsın (invoices.mjs:3726-3732 → createForAccount'a parametre). Not yalnız kullanıcı değiştirmişse taşınsın; yoksa program metni kalsın. (2) Elle verilen vade, tutar ve açıklamalar aşağıdaki yanıta göre. 2.5.3'te de olduğu için gerileme değil; 2.5.5'e (G3) bırakılabilir.
- soru: KULLANICIYA SORULMALI (S-255-16). DİKKAT: A şıkkı eski S246 = B ve S249 = A kararlarını (tutar değişince kart yeni tutarla yeniden kurulur) daraltır; ikisi yan yana gösterilmeli.
Örnek: 681,45 TL'lik fatura 4 taksit; müşteriyle konuşup 2. taksiti 3 Ocak'a ve 120,36 TL'ye çektiniz. Sonra faturanın fiyatını düzelttiniz, toplam 693,00 oldu (+11,55).
A (ÖNERİ): Taksit sayısı, ilk vade ve aralık aynıysa elle verdikleriniz kalır, fark son açık taksite yazılır → 170,36 · 120,36 (3 Ocak) · 170,36 · 231,92. Tutar düşerse fark sondan geriye düşülür.
B: Bugünkü gibi eşit bölünür → 173,25 × 4, 2. taksit 20 Aralık; ama pencere kaydetmeden önce 'elle verdiğiniz vade, tutar ve açıklamalar silinecek' der.
C: Uç durum böyle kalsın (BİLİNEN SINIR olarak yazılır).
Bakiye üç şıkta da aynı; değişen taksit vadeleri ve gecikmiş tutar. Kart notu, grup, sıra no ve telefon A ve B'de taşınır. Yaygın programlarda nasıl olduğu: kaynak okunmadı.

## ekran2 B1 (b) — POS valör geçişinde komisyon — GERÇEK
- sayilar: Kendi verim: 10.11.2026'da 1.840,00 POS tahsilatı, tek çekim %3,40 → komisyon 62,56, net 1.777,44; 11.11.2026'da okundu.
(1) Yalnız POS geçişi, Bugün satırı (Giriş / Çıkış / Transfer Giriş / Transfer Çıkış): beklenen 0 / 0 / 1.777,44 / 0 · 2.5.3: 0 / 62,56 / 1.777,44 / −62,56 · son kod: aynı.
(2) + bankalar arası transfer 500, ücret 12,60: beklenen 0 / 12,60 / 2.277,44 / 500,00 · 2.5.3: 0 / 75,16 / 2.277,44 / 437,44 · son kod: aynı.
Aynı anda aynı veride Banka Bakiye Raporu iki sürümde de beklenen sayıyı verdi (Çıkış 12,60, Transfer Çıkış 500,00). Günlük ve Aylık Banka Raporu da son kodda Transfer Çıkış 500,00 verdi (2.5.3'te bu ikisine bakılmadı).
İki sonuç: Transfer Çıkış komisyon kadar eksik, Çıkış komisyon kadar fazla. İncelemecinin 'Bugün' örneği yalnız Transfer Çıkış'ı yazmıştı; Çıkış'taki fazlalık da aynı hata. Eksi sayı yalnız o gün / ay başka transfer yoksa görünür; transfer varsa hata eksi işareti olmadan gizli kalır (437,44).
Hesap bakiyeleri ve net değişim doğru.
Ekranda görüldü (son kod): /root/destek-ortam/s10/c-ekran2/resim/b1-genel-bakis.png (Bugün Çıkış 585,66, Transfer Çıkış 437,44; adım 3 ve 4 de girilmiş hâli).
- betik: /root/destek-ortam/s10/c-ekran2/B1.mjs; koşma: bash /root/destek-ortam/s10/c-ekran2/kos.sh (iki sürümü sırayla baştan açar, çıkış kodları 0). Veri API'den girildi, son kodun ekranı ayrıca açılıp okundu. Betiğin verdiği hesap açılış bakiyeleri (7.300 ve 150) kaydolmadı, hesaplar 0'dan başladı; akış sayılarını etkilemez.
- siklik: POS kullanan ofiste her valör geçişinde, yani hemen her iş günü; 'Bu Ay' satırında ay boyunca birikir. POS kullanmayan ofiste hiç.
- kokNeden: server/lib/bank/money-lines.mjs:697-706, flows() içindeki 'fee' sorgusu. Sorgu, iç hareketlerin gider satırlarını işlem başlığındaki bank_ref'e göre 'gönderen hesap' sayıp Çıkış'a ekliyor, Transfer Çıkış'tan düşüyor (shape, satır 708). pos_settlement da INTERNAL_TYPES içinde (server/lib/bank/event-types.mjs:30), ama onda gönderen POS'tur (counter_ref), bank_ref alan bankadır (server/lib/bank/pos.mjs:938). Komisyon bankaya hiç girmeden kesildiği hâlde bankadan çıkmış sayılıyor.
KARAR MI: hayır. Rapor yolu bu ayrımı yapıyor (classified, satır 766: pos_settlement ise counter_ref; money-lines.mjs:90 headBank aynı) ve açıklaması 'flows ile AYNI kuralla' diyor; flows() atlanmış. Aradığım belgelerde (CLAUDE.md, GECMIS-KARARLAR, BANKA-MODULU-PLAN, iş listeleri) bunu isteyen karar yok.
KOMŞULAR: flows()'un iki çağıranı var: server/routes/bank.mjs:78 (Banka › Genel Bakış) ve server/routes/overview.mjs:127 (ANLIK DURUM Banka kutusunun verisi; API yanıtında aynı yanlış 585,66 / 437,44 okundu, kutunun ekranı açılmadı). POS geçişinin ters kaydı aynı sorgudan geçer: koddan okundu, denenmedi.
- duzeltme: Tek koşul: money-lines.mjs:704 satırının sonuna `AND COALESCE(fo.type, fe.type) <> 'pos_settlement'`. Kendi kopyamda (/root/destek-ortam/s10/c-ekran2/duz-kod) denendi: (1) 0 / 0 / 1.777,44 / 0, (2) 0 / 12,60 / 2.277,44 / 500,00; dört adımda da Banka Bakiye Raporu ile aynı. Kopyada banka-210-transfer, banka-210-raporlar ve banka-210-hiz-esdegerlik testleri 48/48 geçti (çıkış 0). Bu testler hatayı yakalamıyor; POS geçişi içeren kalıcı test eklenmeli (Genel Bakış = Banka Bakiye Raporu, transfer ücretiyle birlikte, ters kaydı da). Komisyon 'Banka Masrafları' kolonunda görünmeye devam eder (Bu Ay 171,66 = 62,56 + 12,60 + 96,50).
SÜRÜM: 2.5.4'ü durdurmaz: 2.5.3'te de aynı, bakiye ve raporlar doğru, iş listesinde (docs/devir/2.5.4-IS-LISTESI.md:144) zaten 2.5.5'e yazılı. Yalnız 2.5.4-DEGISIKLIKLER.md'deki BİLİNEN SINIRLAR'da bulamadım; bırakılacaksa oraya da yazılmalı.

## ekran2 B1 (a) — düzeltilen hareketin Giriş / Çıkış'ta sayılması — KARARLI DAVRANIŞ
- sayilar: Kendi verim, 11.11.2026, Bugün satırı. Faiz 330 → Düzelt 345, masraf 84 → Düzelt 96,50, transfer ücreti 12,60.
Ters kayıt toplama girmeseydi: Giriş 345,00, Çıkış 109,10. Defter okumasıyla: Giriş 759,00 (330 + 84 + 345), Çıkış 523,10 (330 + 84 + 96,50 + 12,60).
2.5.3 ve son kod aynı: Giriş 759,00, Çıkış 585,66 (= 523,10 + (b)'deki 62,56). Banka Bakiye Raporu iki sürümde 759,00 / 523,10; Günlük ve Aylık Banka Raporu son kodda aynı.
Bakiye doğru: 2.013,34. İncelemecinin sayıları olgu olarak doğru, ama bütün banka görünümleri aynı kuralı kullanıyor.
- betik: /root/destek-ortam/s10/c-ekran2/B1.mjs (adım 3 ve 4); koşma: bash /root/destek-ortam/s10/c-ekran2/kos.sh. Günlük / Aylık rapor ve ANLIK DURUM verisi: /root/destek-ortam/s10/c-ekran2/anlik.mjs <veri adı> (sunucu açıkken). Düzeltme API'den yapıldı, ekrandaki Düzelt düğmesine basılmadı.
- siklik: Yalnız bir banka fişi (faiz, masraf vb.) Düzelt ya da Ters Kaydet ile değiştirildiğinde; tahminen ayda birkaç kez. O ayın 'Bu Ay' satırında ay sonuna kadar kalır.
- kokNeden: Kod hatası değil. Düzelt, plana göre tek işlemde ters fiş + yeni fiştir (docs/BANKA-MODULU-PLAN.md:401 ve :1928, 'Modern denetim izi'). Dış hareketin ters kaydı internal = 0 olduğu için flows() (server/lib/bank/money-lines.mjs:680-696) ve classColumns (:740-754) onu ters yönde Giriş / Çıkış sayar.
Toplamların ters kaydı katıp katmayacağını söyleyen açık bir karar metni BULAMADIM: davranış tasarımın sonucu, ayrıca onaylanmış değil.
Tutarsızlık notu: aynı tablodaki 'Banka Masrafları' kolonu net sayıyor (171,66'nın içinde masraf 96,50), Çıkış ise 84 + 96,50 sayıyor.
- duzeltme: 2.5.4'te kod değişikliği önermiyorum; 2.5.5'e kalabilir (iş listesi :144'te yazılı) ve BİLİNEN SINIRLAR'a eklenmeli. A şıkkı seçilirse kural hem flows()'ta hem classColumns'ta (Banka Bakiye, Hareket, Günlük, Aylık raporları) birlikte değişmeli; yalnız Genel Bakış değişirse ekran ile rapor ayrışır. Ters kaydı başka güne ya da aya düşen düzeltme (kilitli dönem) ayrıca kararlaştırılmalı.
- soru: KULLANICIYA SORULMALI (2.5.5 için, 2.5.4'ü bekletmez): Bankaya 200 TL faiz yazdınız, sonra Düzelt ile 210 yaptınız. Hesabın bakiyesi her şıkta doğru. 'Bugün ve Bu Ay' tablosunda ve banka raporlarında ne görünsün?
A) Yalnız doğrusu: Giriş 210, Çıkış 0. Yanlış kayıt ile ters kaydı hareket listesinde durur, toplama girmez. (ÖNERİ; aynı gün / ay içindeki düzeltmeler için)
B) Bugünkü gibi: Giriş 410, Çıkış 200. Yanlış kayıt, ters kaydı ve doğrusu ayrı ayrı sayılır; uç durum böyle kalır, BİLİNEN SINIR olarak yazılır.
Yaygın programlarda nasıl: belgesi okunmadı, dayanak gösterilmiyor.
