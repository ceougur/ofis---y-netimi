# Büyük yük testi — tasarım notu (30 kullanıcı, 1.000.000 para satırı; GitHub'da)

Yalnız test aracı ve iş akışı; ürün kodu değişmez. Bu not koşudan ÖNCE yazıldı: ölçütler sonuç görüldükten sonra değiştirilmez (değişirse eski metin durur, altına tarih ve neden yazılır).

## 1. Nasıl bozulur? (testler ve denetimler bu listeden çıkar)

Üretim (parçalı):
1. Süre bütçesi dolunca uçuştaki istekler yarıda kalır → veri tabanında var, defterde yok. (Duruş, uçuştaki istekler yanıtlanınca; sunucu düzgün kapanır; sonra defter ve `hazir.json` yazılır.)
2. İş sert kesilir (koşucu düşer) → eski defter + yeni veri. (`yarim` işareti üretim başında konur, düzgün duruşta kalkar; işaretli klasör sürdürülmez, önceki parçanın dosyası yeniden kullanılır.)
3. Parça taşınırken dosya eksik / eski kalır (WAL dosyası unutulur, 002 klasörü gelmez, defter önceki parçadan). (`hazir.json` her dosyanın boyunu ve sha256'sını taşır; sürdürmeden önce denetlenir.)
4. Sürdürülen parça öncekinin izlerini yeniden kullanır → "bir kez" denetimi anlamsızlaşır. (Her yazımın izi artan sıra numarasıdır, sayaç defterde taşınır.)
5. 200 dönen yazım veri tabanında yok ya da iki kez; 200 dönmeyen yazım veri tabanında var.
6. Defter ile veri tabanı aynı yanlışı yapar. (Defter yalnız istekteki tutardan toplanır; programın yanıtındaki tutar okunmaz.)
7. Parçalar gerçek günün gece yarısını geçer (18 saat): "bugün" değişir. (Sabit iş günü, sahte saat; her parça bir sonraki iş gününün 06.00'sından açılır.)
8. Disk dolar (veri + WAL + yedekler + devir kopyaları). (Her aşama başında ve sonunda boş disk yazılır; alt sınır altında başlamaz.)
9. Üretim hızı veriyle düşer, zincir hedefe varmadan biter. (Son parça hedefe ulaşmadıysa kırmızı; ulaşan sayı yazılır, "1.000.000 denendi" denmez.)

Ölçüm (tek kullanıcı) ve yük:
10. Açılış, Mutabakat Testi ya da devir olay döngüsünü dakikalarca tutar; istemci zaman aşımı "çöktü" sanılır ya da gerçek çöküş "yavaş" sanılır. (Sunucu sürecinin çıkışı ayrıca izlenir; ölçülemeyen satır nedeniyle yazılır.)
11. Bellek yetmez, süreç ölür (yevmiye bütünüyle belleğe alınır). (rss en çok değeri; süreç çıkışı = kopan süreç = başarısız.)
12. Aynı anda yazan 30 kişi: kayıp ya da çift kayıt, eksi bakiye denetiminin yarışı, benzer işlem sorusu.
13. Yedek yazım sırasında alınır: yarım işlem yedeğe girer, dosya bozuk. (integrity_check + yedekteki para satırı, yedeğin başındaki ve sonundaki canlı sayı arasında.)
14. 5xx ya da kopan bağlantı "yavaş yanıt" diye geçer. (Her istek durum koduyla; 200 dışı ve beklenen 409 dışı her yanıt başarısız.)
15. Yük üreticisi açık kalan kart yerine hep aynı 500 cariyi kullanır; ekran yolları (arama, süzgeç) boş sonuçla hızlı görünür. (Arama terimi var olan carinin adından; dönen satır sayısı > 0.)
16. Devir ön denetimi durdurur, "ölçüldü" sanılır. (Devir işinin son durumu okunur; durduran nedenler aynen yazılır, satır "ölçülemedi".)

## 2. Boyut ve düzen

- Para satırı: 001'de 1.000.000; 002'de bunun %12'si (120.000; eski koşularla aynı oran). 12 ay.
- Kart sayısı hacimle: 1.000.000 satırda 10.000 cari (açılış bakiyeli), 2.000 kalem (yarısı ürün, yarısı hizmet), 100 ek vadesiz hesap (002'de 2.400 / 240 / 12). Ek hesaplardan biri "ana hesap": banka yazımlarının %4'ü ona düşer.
- Her satır programın HTTP API'sinden: önce mutabakat motorunun çeşitli işlemleri (2.000 + 1.000 işlem, bağımsız modelle uyuşmazlıksız), sonra doldurma. İstek payları: Kasa girişi %48, üç parçada peşin satış faturası %31 (nakit + iki bankaya havale), cari tahsilat nakit %7, cari tahsilat havale %5, bankalar arası transfer %5, banka masrafı %4. İstek başına ~1,67 para satırı. Kopyalama ve elle satır ekleme yok. Her yazımın içeriği yazım numarasından tohumlu üretilir.
- Karışımın 25.12.2026'da değişmesi (asıl koşudan önce, süre hesabı için; satır sayısı küçülmedi). Yazım başına sunucu işlemcisi veriyle büyüyor; ölçülen iki neden: (1) her banka yazımı hesabın bütün satırlarını toplar (~6–12 µs / satır); (2) cari kartının açılış kaydını arayan sorgu, elle girilen bütün cari hareketlerini gezer (~0,8 µs / satır). Bu yüzden hesap sayısı ve fatura / Kasa payı artırıldı, elle cari tahsilatın payı azaltıldı. İki maliyet de tek kullanıcılı ölçümde ayrıca ölçülür (ana hesapta masraf; cari tahsilat).
- Yeni hesapların açılış günü motorun hesaplarınınkiyle aynıdır (K-14: hesabı atanmamış eski havale en geç açılıştan önceyse açılışta sayılır). Farklı günle yapılan ilk denemede üreticinin denetimi 102'de 23.639,79 TL farkı yakaladı (tek eski havale satırı); ürün kurala uygundu, üretici düzeltildi.
- Yük: 30 personel (rol Muhasebe, iki şirket, %80 / %20), işlem arası 0,5–1,5 sn, 3 gerçek Chromium penceresi, otomatik ve elle yedek yük altında.
- Saat: sabit iş günü (varsayılan 16.11.2026), her parça +1 gün; ölçüm ve yük son parçanın ertesi günü; devir ölçümü 05.01.2027'de, kesim günü 31.12.2026 (bir yılın bütün hareketi devredilir).

## 3. Kabul ölçütleri

DOĞRULUK — biri tutmazsa BAŞARISIZ:
| No | Ölçüt | Sayı |
|---|---|---|
| D1 | Kasa (100), Banka (102) ve her banka hesabının bakiyesi = motorun bağımsız modeli + üreticinin defteri; üretim sonunda ve yük sonunda, iki şirkette | fark 0,00 TL |
| D2 | 200 dönen her yazım veri tabanında tam bir kez; 200 dönmeyen yazım yok | eksik 0, çift 0, fazla 0 |
| D3 | 5xx yanıt ve beklenmeyen kod | 0 (beklenen 409'lar ayrı sayılır ve yazılır) |
| D4 | Her yedek dosyasında integrity_check | ok |
| D5 | Mutabakat Testi, iki şirkette, yükten önce ve sonra | TAMAM |
| D6 | Kopan bağlantı, çöken sunucu süreci | 0 |
| D7 | Para satırı | 001 ≥ 1.000.000, 002 ≥ 120.000 |
| D8 | PDF / Excel yanıtı 200; ekrandan yazılan kayıt listede görünür | hepsi |

D8'in 25.12.2026 netleştirmesi (asıl koşudan önce; 100.000 satır, 30 kullanıcı provasında yanlış kırmızı çıktı): açık liste en yeni 50 satırı gösterir; başkasının kaydı, liste yenilenene kadar ondan yeni 50 satırın gerisine düşebilir (yeniden üretildi: kayıt sunucu listesinde 133. sıradaydı, ekrandaki liste günceldi). Hâl İşlem No'larla okunur: "göründü", "taştı", "liste geride" (süre konusu, yazılır), "KAYIP" (listede hem yenisi hem eskisi var, kendisi yok). Kırmızı yapan: KAYIP, okunamayan ve ekrandan kaydedilip veri tabanında olmayan kayıt.

SÜRE — bulgu değil ölçümdür, bütçeyle yan yana yazılır:
| Ölçüm | Bütçe (nereden) |
|---|---|
| Tek yazımda kapı | ≤ 1 sn (plan §3.11 madde 5) |
| Banka Hareketleri ve arama | < 1 sn (aynı yer) |
| Yıl sonu devri (ön denetim + devir) | ≤ 10 dk (önceden konuşulan) |
| Açılış, Mutabakat Testi, elle yedek, Cari Listesi, Gelir Tablosu, Bilanço, Büyük Defter | bütçe yazılmamış; ölçülen değer ve olay döngüsünün en çok durduğu süre yazılır |
Ölçülemeyen satır "ölçülemedi: neden" diye yazılır ve sayısı özette durur.

## 4. Araçta gerçek kurulumdan farklı olan ayarlar

Üretim ve yük ayrı değerlendirilir (ders 14). "Gerçek" = server/server.mjs'in açtığı program.
| Ayar | Gerçek | Veri üretimi | Ölçüm ve yük | Neden |
|---|---|---|---|---|
| gateVerify, moneyStrict | kapalı | kapalı | kapalı | Fark yok: bunlar testlere özgü ek denetimlerdir, kurulumda da kapalıdır. Mutabakat kapısı her yazımda açıktır. |
| legacyCasePayments, legacyTableTransfer, bankPickLegacy | kapalı | motor tohumunda açık, doldurmada kapalı | kapalı | Motorun eski sürüm verisi üreten yolları |
| integrityScan (15 dk'lık tarama), analysisWorker, reportWorker | açık | motor tohumunda kapalı, doldurmada tarama kapalı | açık | Üretimde yalnız hız |
| lisans enforce | açık | kapalı | kapalı | Gerçek lisans anahtarı teste girmez (ders 30, 61); lisans servisi 127.0.0.1:9 |
| otomatik yedek zamanlayıcısı | açık | kapalı | zamanlayıcı kapalı, turu araç tetikler | Yedeğin yükün ortasına düşmesi için |
| e-Belge, WhatsApp, mobil kapı, tablo eşitleme | açık | kapalı | kapalı | Dış servise istek gitmez |
| saat | gerçek | sahte, akan | sahte, akan | §1 madde 7 |
| servis yöneticisi (supervisor) | var | yok | yok | Çöken süreci yeniden açıp gizlemesin (D6) |

## 5. 27.12.2026 değişiklikleri (asıl koşudan ÖNCE yazıldı; kod v2.5.6; kullanıcı kararları SON-ADAY.md madde 22 ve EK'i)

Doğruluk ölçütleri (§3 D1–D8) değişmedi. Değişen, yükün düzeni ve neyin sayıldığı:
- **Dört aşama, sırayla:** `insan` (asıl sonuç; bir iş 20–40 sn; yedekler bu sırada), `aynı anda` (30 kişi aynı anda tahsilat × 5, sonra aynı anda rapor × 3), `sınır` (SINIR ÖLÇÜMÜ; bir iş 3–7 sn; ofisin hızı diye sunulmaz), `ekran` (30 kişi durur, üç gerçek pencere). Tarayıcı 30 kişiyle aynı anda koşmaz: 30 kişi gerçekte ayrı bilgisayardadır.
- **İş = yol:** sayılan, kişinin bir işte beklediği sürelerin toplamıdır (birlikte giden isteklerde en uzunu). Yol, 2.5.6 ekranının istekleri izlenerek yazıldı: Cari penceresi + stok uyarıları → arama → kart + faturaları + dönem kilidi → form (açık faturalar + banka hesapları) → Kaydet → kart + faturalar + liste. Bankada pencere → Hareketler → form → Kaydet → yenileme.
- **Arka plan:** her kayıttan sonra şirketteki yöneticilerin ana sayfa özeti (en sık 2 sn; Anlık Durum yalnız yöneticiye açık, on kişiden biri yönetici), herkesin vadeleri (4 sn), öbürlerinin açık penceresi (1,5 sn) yenilenir; kişi başına en çok iki arka plan isteği. Aralıklar ekranın kodundaki sayılardır.
- **30 sn:** ekran bir isteği 30 sn bekler, sonra "Sunucu zamanında yanıt vermedi" der. Araç isteği kesmez, 30 sn'yi aşanı sayar; sıfırdan büyükse sonuçta adıyla yazılır.
- **Rapor:** işlerin %5'i; bugün / bu ay / bu yıl karışık; 1–3 dk inceleme, sonra PDF ya da Excel; gelen satır sayısı yazılır.
- **Veri yıla yayılı:** doldurma faturaları ayrı kâğıt serisiyle (OLC) yılın başından sonuna tarih sırasıyla kesilir. Denetim: en az 12 ay, en kalabalık ayın payı en çok %20. Eski üretici bütün faturaları son günlere yığıyordu.
- **Para çıkan hesap** bakiyesi en az 100.000 TL olanlardan seçilir (eksi bakiye sorusu bu testin konusu değildir).
- **Hazır veriyle yeniden koşu:** etikete `veri=<koşu no>` eklenince üretim atlanır, o koşunun dosyası kullanılır (5 gün durur).

"Hangi yanlış test bunu geçerdi?": yalnız kaydın kendisini ölçen bir araç; ana sayfa özeti ve vadelerin her kayıtta yeniden hesaplandığını görmez, sonucu olduğundan iyi gösterirdi (bu aracın 25.12.2026 hâli öyleydi).
Benzetilmeyen: ofis ağı, 30 bilgisayarın ekran çizimi, 30 sn'de kesilen isteğin ekranca yinelenmesi, tablo (Excel) eşitlemesi.
