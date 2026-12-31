# T4 denetimi

T4.md değiştirilmedi. Depo ucu 72dbe0e18, depoda dosya değişmedi. notlar/ = docs/devir/2.5.7-DENETIM/notlar/.

Sonuç: 37 açık satırdan 4'ü kapandı, 33'ü kaldı; 3 yeni satır eklendi; açık toplam 36 (29 YENİ ADAY, 7 BELİRSİZ). Kapanan / dışarıda 55 satırın 54'ünün kanıtına bakıldı: işareti değişen yok, 5 kaynak satırı yanlıştı.

## Açık satırlar

"Koşuldu" = bugünkü kodda, küçük betikle, programın kendi API'sinden (UTC).

| # | Kaynak | Kalem | Tür | Sayı yanlışı | İşaret | Neden |
|---|---|---|---|---|---|---|
| 1 | 2-p3.md:184 | Taksit kartıyla aynı gün Alacak Yaz varken bir Borç Yaz silinince kart fazla borç gösteriyor | sayı | evet | YENİ ADAY | Koşuldu: bakiye 470, kart Kalan 590, Gecikmiş 395; ikizinde 470 / 335. Alacak Yaz ertesi günse doğru. Karar yok |
| 2 | 2-p3.md:187 | Borç silinip geri yüklenmeden araya stoktan iade girerse Gecikmiş Borç yanlış | sayı | evet | YENİ ADAY | Koşuldu: 126 ikizde 55 dağılım, 17 Gecikmiş farkı; bakiye 120 iken Gecikmiş 20, ikizi 120. Araya tahsilat girince fark görülmedi. Karar yok |
| 3 | 4-p1.md:132 (c) | İkinci devirden sonra çekli ve taksitli müşteride kart ve açık fatura devirsiz ikizinden farklı | sayı | evet | YENİ ADAY | Koşuldu: 16 / 16 çeşitlemede kart Kalan 400 ↔ 350, açık fatura 550 ↔ 600; 4'ünde Gecikmiş 550 ↔ 600; bakiye aynı. C-4 kapatmamış. İkinci devir en erken Ocak 2028 |
| 4 | 2.5.7-IS-LISTESI.md:290 | Devirden sonra Fatura kutusu devredilen açık faturaları saymıyor | sayı | evet | YENİ ADAY | Koşuldu: devirden önce Açık 2.720, sonra 0; müşterinin bakiyesi ve açık faturası 800 duruyor. Kullanıcı kararı yok |
| 5 | 2-p3.md:182, 188; 2.5.7-DEGISIKLIKLER.md:37 | Eski sürümün fazla kestiği kart kendiliğinden düzelmiyor (Kalan 0, bakiye 370) | sayı | evet | YENİ ADAY | Yalnız "kartı kontrol edin" deniyor; kullanıcı kararı yok. Koşulmadı |
| 6 | 6-p5.md:147 | İleri tarihli banka tahmininde transfer ücreti, faiz stopajı, masraf vergisi yok | sayı | evet | YENİ ADAY | Kodda var: bank/vouchers.mjs:792, ~801. Yalnız tahmin; gerçekleşen kayıt doğru |
| 7 | 2-p3.md:186 | İki ödenmiş kartlı müşteride iki borç silinip geri yüklenince kart 500 yerine 490 | sayı | evet | BELİRSİZ: notun kendi tohumuyla yeniden koşulmalı | Koşuldu, çıkmadı: 244 dizide fark 0. Notta 108'de 1. Düşük |
| 8 | vat-carry.mjs:18; obligation-queue.mjs:162, 470 | Kod yorumunda sınır diye bırakılmış üç uç durum | sayı | evet | BELİRSİZ: üçü tek tek kurulmalı | Koşulmadı. Beşten ikisi çıktı (aşağıda) |
| 9 | invoice-settle.mjs:617 | Hem satış hem alış iadesi açıkken hangi belgenin açık kaldığı yaklaşık | ekran | hayır | BELİRSİZ: Açık Faturalar'daki belge adı doğru mu | Koşuldu: 12 dizide Alacak ve Borç tutarları beklenenle aynı, belge adı beklediğimden farklı (Satış ↔ Alıştan İade). Öneriyi ajan kabul etmiş (2.4.6-IS-LISTESI.md:75) |
| 10 | 2.0.24-KANIT.md | Faturasız stok iadesinin parası çekle verilince iadeye bağlanamıyor | ileti | hayır | YENİ ADAY | Düşük. Program söyleyerek reddediyor: hof-accounts.js:1681-1683. Kullanıcı kararı yok |
| 11 | 1-k1.md:92 | 200'den çok fatura seçilince yalnız ilk 200'ü işleniyor, kalanı söylenmiyor | ekran | hayır | YENİ ADAY | Koşuldu: 205 fatura iptalinde 200 sonuç, bakiye 50 kaldı; toplu silme 205 yazılınca da 200. invoices.mjs:4767. Karar yok |
| 12 | 6-p5.md:143 | Banka yetkisi olmayan, İşlem Geçmişi'nde ve Çek / Senet'te banka adını görüyor | yetki | hayır | YENİ ADAY | Çekte kodda var: cheques.mjs:123. Bakiye görünmüyor. İşlem Geçmişi denenmedi |
| 13 | 2.5.6-IS-LISTESI.md:491-493 | Yeniden Bağla'dan sonra 135000 iletisi | ileti | hayır | YENİ ADAY | Kodda var: connection.mjs:396-411, meta-graph.mjs:132. Doğal yeri 16. iş, orada adı yok |
| 14 | 2.5.6-IS-LISTESI.md:411 (A40) | Değişmeyen rapor ön bellekten açılsın (kullanıcı isteği) | hız | hayır | BELİRSİZ: kullanıcıya sorulmalı | Akıbeti hiçbir listede yazmıyor |
| 15 | 2.5.1-IS-LISTESI.md:187, 223; 2.5.2-IS-LISTESI.md:139 | Devir ön izlemesi ~15-18 sn, Değersiz Yaz ve geri yükleme ~6 sn, Tüm Cari Hareketleri ~1,8 sn | hız | hayır | BELİRSİZ: 100 bin satırda bugün ölçülmeli | Kullanıcı sonraki sürüme bırakmış (S-KAPSAM-1 = A); kapandığına dair kayıt yok. Bugün ölçülmedi |
| 16 | 0-zemin.md:18 (G18) | Ekran testi aracı yenilenecekti | test | hayır | YENİ ADAY | package.json:227 hâlâ 1.56.0 |
| 17 | GECMIS-KARARLAR.md:1320, 4178 | 2.1.0 kapsam ölçümü yapılmadı | test | hayır | YENİ ADAY | 2.2.0 ve 2.3.0 kanıtlarında da "yapılmadı" |
| 18 | 2.0.24-KANIT.md:66-72 | 2.0.24'ün denenmeyen yolları | test | hayır | YENİ ADAY | Yapılmayan Testler'de adıyla yok |
| 19 | CLAUDE.md BEKLEYEN | EDM birim kodu, Edge kaydetme önerisi, telefon ile masaüstü sayıları | dış servis | hayır | YENİ ADAY | Düşük. Elle deneme listesine eklenmeli |
| 20 | db.mjs:104-105 | Yalnız fatura / KDV mahsubu yazan işlemde anlık para denetimi yok | kural | hayır | YENİ ADAY | Kodda var; 2.4.4-IS-LISTESI.md:386 "SONRAYA". Bilinen yanlış sayı yok |
| 21 | 2.5.7-IS-LISTESI.md:299; 2.5.4-IS-LISTESI.md:131 | POS İadesi düzenlenemiyor; kapanmış kart Taksite Say'da yok | ekran | hayır | YENİ ADAY | Düşük. Karar yok |
| 22 | 1-k1.md:90 | Kaydım Nerede not, telefon, haciz, personel kartında aramıyor | ekran | hayır | YENİ ADAY | Düşük. Ekranda söyleniyor: audit-log.mjs:660 |
| 23 | 1-k1.md:91 | WhatsApp ve devir arka plan hataları Destek Dosyası'na girmiyor | ileti | hayır | YENİ ADAY | Düşük. Kodda var: hata kaydı çağrısı yalnız app.mjs ve invoices.mjs'te |
| 24 | 1-k1.md:88 | Eski toplu silmeler tek satırda toplanmıyor | ekran | hayır | YENİ ADAY | Düşük. Eski kayıtta grup bilgisi yok |
| 25 | 1-k1-duzeltme-1.md:54 | İşlem Geçmişi raporunda "aynı seferde toplam N belge" yok | ekran | hayır | YENİ ADAY | Düşük. report-center.mjs:3294, audit-log.mjs:342 |
| 26 | 6-p5.md:144 | Sayfa silinip yeniden yüklenince eski görev görünmüyor; Kayda Git başka sekmedeki aynı numarayı açabiliyor | ekran | hayır | YENİ ADAY | Düşük. Koşulmadı |
| 27 | 6-p5.md:145 | Devir Raporu'nda iç ad (devir-2026) | ekran | hayır | YENİ ADAY | Düşük. devir/report.mjs:383 |
| 28 | 6-p5.md:146 | Sekmesiz eski kayıt gizli sekmedeyse sayaca giriyor | ekran | hayır | YENİ ADAY | Düşük. Koşulmadı |
| 29 | 2.5.6-IS-LISTESI.md:605 | Montajda ile Ölçü Alındı aynı renkte | ekran | hayır | YENİ ADAY | Düşük. Sekiz sabit renk var |
| 30 | 6-p5.md:150 | Banka Düzelt'te valör boşaltılamıyor | ekran | hayır | YENİ ADAY | Düşük. hof-bank.js:2064 boşu göndermiyor, vouchers.mjs:621 eskisini koyuyor |
| 31 | 2.5.6-IS-LISTESI.md:558, 569; 2.5.7-IS-LISTESI.md:96 | Beş küçük görünüm | ekran | hayır | BELİRSİZ: dördüne ekranda bakılmalı | Düşük. Hızlı Arama'nın kişi bulmadığı kodda doğrulandı (hof-palette.js:3-139) |
| 32 | config.mjs:94; plan-transfer.mjs:45 | Kapanan eski yolların kodu duruyor | belge | hayır | YENİ ADAY | Düşük. Kullanıcı görmüyor |
| 33 | import-request.mjs:17-18 | Atlanan satır listesi sınırsız | hız | hayır | YENİ ADAY | Düşük. Kod yorumu "sonraki sürüm" diyor |
| 34 YENİ | 2.5.2-IS-LISTESI.md:41, 117-118, 139 | 2.5.2'den kullanıcı kararıyla ertelenen küçük düzeltmeler (K1-K5), iç işler, 2.5.1 B listesinin kalanı | ekran | hayır | BELİRSİZ: 2.5.1-PLAN-TASLAK.md §4-§5 madde madde bugünkü kodla karşılaştırılmalı | Bir parçası 2.5.3'te bitti (İade ile Kapanan, CHANGELOG.md:29); kalanın toplu kapanış kaydı bulunmadı |
| 35 YENİ | 1-k1-duzeltme-1.md:53 | Faturalar aramasına kısa sayı yazınca ilgisiz faturalar çıkıyor | ekran | hayır | YENİ ADAY | Düşük. Koşuldu: "93" iki ilgisiz fatura getirdi. Gizli ETTN'de de arıyor: invoices.mjs:1814 |
| 36 YENİ | devir/plan.mjs:282; devir/archive-open.mjs:12; cheques.mjs:553; invoices.mjs:906; whatsapp/hook.mjs:338; whatsapp/queue.mjs:2257; migrations.mjs:1709, 1869 | T4'ün saymadığı "bilinen sınır" kod yorumları | belge | hayır | YENİ ADAY | Düşük. Yalnız yorumlar okundu; yanlış sayı söyleyen görülmedi. plan.mjs:282 eski sürümle devredilmiş dosya (DEVİR BİLGİSİ) |

## Düzeltilen işaretler

- 2.5.7-IS-LISTESI.md:317-318 (a) fatura iptali: BELİRSİZ → KAPANDI. 330 rastgele ikizde devirli ↔ devirsiz fark 0. Üretilemedi demektir; hiç olmadığının ispatı değil.
- (b) alış kalanı 410 ↔ 240: BELİRSİZ → KAPANDI. Aynı 330 ikizde açık alış farkı 0. Aynı kayıtla.
- (c) Şüpheli Alacak önerisi ile sınırı: BELİRSİZ → KAPANDI. 166 Şüpheliye Al ve 63 Değersiz Yaz denemesinde öneri kabul, bir kuruş fazlası ret. Devirli dosyada denenmedi.
- (d) açılış stoku Açık Hesap'a çevrilip geri alınınca: BELİRSİZ → KAPANDI. Dört çeşit dokunulmamış ikiziyle aynı (2.5.7 G13, routes/stock.mjs ~597).
- Satır 8'den çıkanlar: doubtful.mjs:767-773 yalnız denetimi gevşetiyor, yanlış sayı yazmıyor; invoices.mjs:1425 tek senaryoda koşuldu (900 → 600, sonra cari değişti), ikiziyle aynı.
- 2-p3.md:186: YENİ ADAY → BELİRSİZ (244 dizide çıkmadı).
- invoice-settle.mjs:617: sayı yanlışı evet → hayır (12 dizide tutarlar doğru).
- 4-p1.md:132 (c): "C-4 kapatmış olabilir" → kapatmamış.
- Kaynak satırı düzeltmeleri: Devir sınırı 3 = 4-p1.md:110 (107 değil); A14 = :111 (108 değil); Gider Ödemesi notu = 5-p4.md:45-46 (74-75 yok); toplu silme sözü = 1-k1-duzeltme-1.md:54 (84 değil); 13. işin devir sınırları = :105, 110, 112-115, 117, 120-121.
- T4.md:115 "ayrıca denenmedi" → denendi, satır 35.

## Kapanan / dışarıda satırları

55 satırın 54'üne bakıldı; bakılmayan T4.md:138 (Tutar kolonu ve küçük görünümler, 2.5.7 P5). Bir bölümünde kanıt belgedeki kayıttır (CHANGELOG, iş listesi, CLAUDE.md), kod yeniden koşulmadı. S-KDVB-1'de CHANGELOG.md:29 kuralı anlatıyor, karar numarasını yazmıyor.

## Koşulan betikler

T4-ara/den/ içinde: aynigun.mjs (1; son iki hücresi testin saat denetiminde durdu), kart2-4.mjs (2, 7), devir.mjs (3 ve 317-318 a, b), supheli.mjs, stok.mjs, cesit.mjs (11, 35), son.mjs (4, 9, invoices:1425).

## Okunmadı / denenmedi

- 2.5.7 planının kendisi (depoda yok); 2.5.6-IS-LISTESI.md 1-379 ve 461 sonrası (yalnız gereken satırlar)
- Notların yapılanlar bölümleri: 1-k1.md 1-59, 2-p3.md 1-59, 3-p2.md 1-84, 4-p1.md 1-59, 7-1.11.md 1-74; .patch dosyaları; sonraki-surum/ betikleri ve bundle
- 2.5.1-PLAN-TASLAK.md §4-§5 madde madde karşılaştırılmadı (satır 34)
- Tarayıcıda hiçbir ekran açılmadı; hız ölçülmedi (makine yükü 7-16 / 4 çekirdek); İstanbul saat dilimi koşulmadı
- Koşulmayan sayı kalemleri: satır 5, 6 (yalnız kod), 8
