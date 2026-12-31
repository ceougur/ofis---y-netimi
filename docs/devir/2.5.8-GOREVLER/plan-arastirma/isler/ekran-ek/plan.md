# EKRAN paketi — yanıltan küçük yazı ve davranışlar (31.12.2026)

Kaynak: 2.5.8-EKSIK-TARAMASI.md bölüm 2 (29 satır) + ET-29, ET-32, ET-33, ET-43. Birleşince 40 kalem: 13 yazı (K1-a), 13 küçük davranış (K1-b), 11 böyle kalsın (K1-c), 3 ayrı soru (K2, K3, K4).
Çözümlerin hepsi kopyada yazıldı: `deneme.patch` (20 ürün dosyası). Göç yok. Para çekirdeği yok (K2 kayıt reddidir, tutar hesaplamaz).
Koşu: `dene.mjs` (API; 257 ↔ kopya: dene-257.txt, dene-yeni.txt), `ekran.mjs`, `ekran2.mjs`, `ekran3.mjs` (ekran-257/, ekran-yeni/, *.txt). Mutabakat Testi iki tarafta temiz.
Durum sözcükleri: ÜRETİLDİ = bugünkü programda görüldü, kopyada düzeldiği görüldü. OKUNDU = kod okundu, çözüm yamada, ekranda koşulmadı.
Satır numaraları yayındaki koddandır (v2.5.7).

## ET-K1-a) Yalnız yazı ve gösterim (13) — öneri: YAPILSIN, hepsi küçük

| # | Ne yanlış | Bugün | En küçük düzeltme (yeni yazı AYNEN) | Dosya | Yanlış anlaşılırsa |
|---|---|---|---|---|---|
| a1 | Havaleyle satılan halının satırında "Kasa'ya tahsil edildi" yazıyor (T2-55, T3-47) | ÜRETİLDİ; hof-stock.js:203, stock.mjs:669 (PDF) | "Havale / EFT ile tahsil edildi" · "POS ile tahsil edildi" · "… ile ödendi" · "… ile iade edildi"; nakitte bugünkü yazı | hof-stock.js, stock.mjs | Kasa sayımında olmayan nakit aranır |
| a2 | Mahsup edilen alışın kartında karşı fatura yerine kendi numarası (T3-44) | ÜRETİLDİ: alış kartında "Mahsup · Alış DNZ-117"; invoice-settle.mjs:476 tek ad kullanıyor | Kartta "Mahsup · Satış FIS2026000000006" (invoices.mjs numberedClosers, yalnız gösterim; kuyruğun girdisi değişmez) | invoices.mjs | Hangi faturayla mahsup edildiği bulunamaz |
| a3 | Büyük Defter'in Kasa satırında kim olduğu yok (T2-37, T3-14) | ÜRETİLDİ: 700 TL tahsilatta Cari boş; reports-defter.mjs:120; account-ledger.mjs satıra yalnız kendi carisini yazıyor | Cari sütununda "Ayşe Demir · 7". Maddede tek cari varsa. Cari süzgeci ve bakiye aynı | account-ledger.mjs, reports-defter.mjs | Müşavir her satırı ayrı arar |
| a4 | KDV Özeti belge sayısı iptali ikinci belge sayıyor (ET-43) | ÜRETİLDİ: 3 satış, 1 iptal → TOPLAM Satış 4; report-center.mjs:2329 | İptal satırında belge "-1" → TOPLAM Satış 2. Tutarlar aynı | report-center.mjs | Beyannameye yanlış belge adedi |
| a5 | Çek / Senet listesinin alt toplamı alınanla verileni topluyor (ET-33) | ÜRETİLDİ: "2 evrak · ₺800,00"; hof-cheques.js:183, cheques.mjs:277, PDF :876 | "2 evrak · alınan ₺100,00 · verilen ₺700,00"; tek yön varsa bugünkü gibi tek tutar | hof-cheques.js, cheques.mjs | 800 TL alacak sanılır |
| a6 | Zilde söz günü vade diye yazıyor (ET-32) | ÜRETİLDİ: "vade 12.11.2026", gerçek vade 02.11; hof-alerts.js:235 | "söz günü 12.11.2026" | hof-alerts.js | Vade değişti sanılır |
| a7 | Fatura Sil "sayaç geri alınır" diyor, gelmiyor (T3-43) | OKUNDU (ana oturum ekranda gördü); hof-invoices.js:3276, invoices.mjs:5016 | "Belgenin numarası kullanılmış sayılır, yeni belgeye verilmez; yalnız entegratöre hiç gitmemiş son e-Belge numarası yeniden kullanılır." | hof-invoices.js | Aynı numara beklenir |
| a8 | İptal Et ipucu ters kaydı söylemiyor (T3-43) | OKUNDU; hof-invoices.js:2916 | "Bütün etkileri geri alınır; numara korunur, Ana Defter'e ters kayıt yazılır" | hof-invoices.js | Defterde iki satır görülünce hata sanılır |
| a9 | Toplu İptal penceresi ters kaydı söylemiyor (ET-43) | OKUNDU; hof-invoices.js:3380 | "… Numaralar korunur; Ana Defter'de belgelerin kaydı kalır, iptal günüyle ters kayıt yazılır. …" | hof-invoices.js | a8 ile aynı |
| a10 | Faturayla gelen çekte "faturayı iptal edin" deniyor (T3-62) | OKUNDU (ana oturum ekranda gördü); cheques.mjs:186, :649, :665 | "Tutar, cari ve tarih faturadan gelir; değiştirmek için faturayı açıp Düzenle'yi kullanın." (:665'te de aynı yönlendirme; yamada yok, eklenir) | cheques.mjs | Fatura boşuna iptal edilir |
| a11 | Kasa eksiye düşünce "başka bir kasadan" deniyor; tek Kasa var (T2-66) | OKUNDU; hof-core.js:529 | "Ödeme bankadan ya da kredi kartıyla yapıldıysa ödeme yolunu değiştirin." | hof-core.js | Olmayan kasa aranır |
| a12 | Hesabı pasife alırken gösterilen düğme ekranda yok (T2-55, T3-47) | OKUNDU; bank/accounts.mjs:647, düğme hof-bank-pos.js:147'de yalnız bağlı hesap değişince | "Önce Banka → POS'ta bu POS'un Düzenle'sinden Bağlı Banka Hesabı'nı değiştirin, sonra aynı satırda çıkan Bekleyenleri Yeni Hesaba Taşı'ya basın." | bank/accounts.mjs | Hesap pasife alınamaz, yol bulunmaz |
| a13 | Birleşik Rapor'da "Cari Alacak" portföydeki çeki de içeriyor (T2-66) | OKUNDU; companies.mjs:259, :282, overview.mjs:176 (cari + çek) | Kolon ve özet: "Toplam Alacak (Çek / Senet Dahil)", "Toplam Borç (Çek / Senet Dahil)" | companies.mjs | Cari Listesi ile tutmuyor sanılır |

## ET-K1-b) Küçük davranış değişir (13) — öneri: YAPILSIN, hepsi küçük

| # | Ne yanlış | Bugün | En küçük düzeltme | Dosya | Yanlış anlaşılırsa |
|---|---|---|---|---|---|
| b1 | Ciro çekiyle ödenmiş 1.200 TL'lik alış Düzenle'de açılınca çek görünmüyor (ET-29) | ÜRETİLDİ: Kalan 1.200,00; hof-invoices.js:731 portfolio null, :1428 | Belgenin kendi ciro çekleri açılışta işaretli gelir → Kalan 949,75. "Portföyden Ciro Et" düğmesi durur | hof-invoices.js | "Kalanın Tamamını Öde"ye basan 1.200 TL yazar, kayıt reddedilir |
| b2 | Aynı çekin tutarı düzeltilince müşteriye verilmiş makbuz 1 iken 2 oluyor (T2-66, T3-44) | ÜRETİLDİ: [1; 200] → [2; 250]; cheques.mjs:361 her yazımda yeni no | Düzeltmede eski makbuz no korunur → [1; 250], sonraki tahsilat 2 | cheques.mjs | Müşterinin elindeki makbuz programda yok |
| b3 | Alışa sonradan ciro çeki ekleyen Zeynep'in yerine faturayı ilk yazanın adı çıkıyor (T2-28, T3-13) | ÜRETİLDİ: "Ofis yöneticisi"; invoices.mjs:3906 | Yeni eklenen ciro evrakı ekleyenin adını ve anını taşır (fatura çekindeki kuralın aynısı) → "Zeynep" | invoices.mjs | "Kim yaptı" yanlış kişiyi gösterir |
| b4 | Transferde yanlış valörü boşaltıp kaydeden "Değişiklik yok" görüyor (T4-30) | ÜRETİLDİ; hof-bank.js:2064, vouchers.mjs:616 | Düzelt'te boş valör = işlem tarihi → "Düzeltildi: … ters kaydedildi" | hof-bank.js | Valör silinemez |
| b5 | Kapatılmış karta sayılmış senet Düzenle'de karta sayılmamış görünüyor (T1-21) | ÜRETİLDİ: kutu yok; hof-cheques.js:305 yalnız etkin kart | Seçili kart "Ayşe Demir · Kapatılmış Kart" diye listede; yeni seçimde kapalı kart yok | hof-cheques.js | Senet ikinci kez sayılmaya çalışılır |
| b6 | Garanti kredisinin taksitinde ödeyen hesap Ziraat geliyor (T3-40) | ÜRETİLDİ; hof-bank.js:2181 ilk vadesiz | Kredinin bankasındaki hesap önce gelir → "Garanti BBVA · Ticari"; elle değiştirilir | hof-bank.js | Taksit yanlış bankadan düşer |
| b7 | "… alanı boş bırakılamaz" yazısı kutu dolunca duruyor (T3-44) | ÜRETİLDİ; hof-core.js:1731 | Yazmaya başlanınca silinir | hof-core.js (bütün ortak formlar) | — |
| b8 | Görüşme Notu: sonunda boşluk olan kendi notu "başkası değiştirdi" diye soruluyor, birleştirilince iki kez yazılıyor (T2-36, T3-12) | ÜRETİLDİ; hof-boot.js:217 | Karşılaştırma sondaki boşluğa bakmaz → soru çıkmıyor | hof-boot.js | Not iki kez yazılır |
| b9 | Not ikinci kez çakışınca hangi kişi olduğu yazmıyor (T2-36, T3-11) | OKUNDU; hof-boot.js:192, :204 (ikinci basış o an açık kartın adını alıyor) | İlk basışın kişisi taşınır; başlık "Kaydın Notu Değişti", cümlede kişinin adı | hof-boot.js | Not başka kişinin sanılır |
| b10 | Formüllü hücreye elle değer yazınca "Bu alan siz bakarken değişti" sorusu (T1-28) | OKUNDU; hof-table.js:235, workspace.mjs:353 | Formüllü ve düzeltilmemiş hücrede eski değer gönderilmez; başkasının düzeltmesi sürüm numarasıyla yine yakalanır | hof-table.js | Olmayan çakışma aranır |
| b11 | Excel'den yüklenen cariler, eski arama durduğu için listede yok (T3-46) | OKUNDU; hof-accounts.js:2330 | Yükleme bitince arama ve süzgeçler temizlenir | hof-accounts.js | Liste bir daha yüklenir |
| b12 | 8 haneli telefon uyarısız (T3-46) | OKUNDU; hof-accounts.js:1060 | Kaydeder, bilgi verir: "Telefon 8 haneli, eksik olabilir. WhatsApp ile yazabilmek için alan koduyla 10 hane gerekir (05xx xxx xx xx)." | hof-accounts.js | Mesaj gitmez, neden bilinmez |
| b13 | Bağlı kayıt aranırken aynı adlı iki kişi ayırt edilmiyor (T2-66); WhatsApp gönderim hatası Destek Dosyası'na girmiyor (T4-23) | OKUNDU; hof-plans.js:256; whatsapp/scheduler.mjs:75 | Önerinin altında telefon da yazar; WhatsApp işçisinin hatası şirketin Hata Kaydı'na da yazılır | hof-plans.js, scheduler.mjs, app.mjs | Yanlış kişiye bağlanır; destek nedeni göremez |

## ET-K1-c) Böyle kalsın önerilenler (11)

| # | Konu | Neden |
|---|---|---|
| c1 | Excel'de tam "Kayıt Adı" başlıklı sütun programın sütunu sayılıyor (T1-12) | Program kendi Excel'ini bu başlıkla verir; tanımazsa geri yüklenen adlar kaybolur (dataset.mjs:40, :533). Başlığı değiştirmek yeter |
| c2 | Emlak Tipi sütunu "Kişi · Kesin" (T1-31) | Müşteri sütunu varsa ad doğru gelir. Kuralı değiştirmek eski tablolarda kayıt adını değiştirebilir (2.5.4-IS-LISTESI.md:147; columns.mjs:389) |
| c3 | Devri Yenile'de formlar bugünün tarihiyle geliyor (T1-35) | Unutulan 2027 tarihi Bitir'de numarası ve tutarıyla yakalanıyor. Kutu 31.12.2026 gelse unutulan yanlış gün yakalanmazdı |
| c4 | Başkasının notu kart yeniden açılana dek görünmüyor (T3-12) | Not ezilmiyor, kaydederken soruluyor |
| c5 | 519 sıfırken 590 → 570 fişi yazılmıyor; kâr payının yeri yok (T2-47, T3-29) | Kâr aktarımını yıl sonu devri kendisi yapıyor (ledger-opening.mjs:623). Kâr payı dağıtımı yeni özelliktir (331 hesap planında yok): 2.6.0 listesine |
| c6 | Toplam gelmeden "Kaydet ve Gönder" görünüyor (T3-44) | Belge türü hesaptan sonra belli olur; e-Fatura müşterisinde düğme doğrudur (hof-invoices.js:2591) |
| c7 | Taksit tahsilatının cari satırında nakit / POS yazmıyor (T3-46) | Yol taksit kartında ve Ayrıntılı Ekstre'de var; cari satırları borç sırasının girdisidir, dokunulmaz (accounts.mjs:190) |
| c8 | Hızlı Arama kişi bulmuyor (T3-61) | Tasarım gereği; Cari listesinin araması bulur |
| c9 | Büyük Defter 58 piksele sıkışıyor (T3-63) | Çürüdü: 229 piksel (ana oturum) |
| c10 | Devir hatası Destek Dosyası'nda yok (T4-23'ün yarısı) | Neden ekranda ve Devir Raporu'nda Türkçe yazıyor; devirde şirket dosyası yazıma kapalıdır |
| c11 | Cari kartında "Gecikmiş Borç · Ödeme Sözü Var (tarih)" başka borcun sözü olabiliyor (ET-32'nin yarısı) | Kutu carinin tümünü anlatıyor; her borcun kendi sözü satırında yazıyor (hof-accounts.js:622) |

SORU (K1-a, K1-b birlikte): Küçük yanlış yazılar ve davranışlar düzeltilsin mi? Örnekler: havaleyle satışta "Kasa'ya tahsil edildi" · 1.200 TL'lik alışın 250,25'lik ciro çeki Düzenle'de görünmüyor, Kalan 1.200 yazıyor · çekin tutarı düzeltilince verilmiş 1 no'lu makbuz 2 oluyor.
A = 26'sı da düzeltilsin (ÖNERİ; hiçbiri bakiye değiştirmez). B = yalnız 13 yazı. C = hiçbiri.
SORU (K1-c): 11 konu böyle kalsın mı? A = evet (ÖNERİ). B = kâr payı dağıtımı 2.6.0 listesine yazılsın, öbürleri kalsın. C = istediğinizi söyleyin, o düzeltilsin.

## ET-K2) Banka hesabının adı değişince aynı no'lu çek ikinci kez yazılıyor (T1-30)
- BUGÜN (ÜRETİLDİ): 777 no'lu 100 TL çek verildi. İkinci deneme "zaten kayıtlı" diye reddedildi. Hesabın adı "Vadesiz"den "Ticari Hesap"a çevrildi; aynı çek kabul edildi. Kopyada reddediliyor: "Çek No 777 (Ziraat Bankası · Ticari Hesap) zaten kayıtlı." Başka bankanın 777'si iki tarafta da kabul. Sıklık: seyrek; bedeli tedarikçiye 100 TL fazla ödenmiş görünmesi.
- NEDEN: cheques.mjs:520 assertUnique banka ADINI karşılaştırıyor; verilen çekte ad hesaptan kopyalanıyor (:497), sonra değişmiyor.
- ÇÖZÜM: verilen ÇEKTE ad ya da hesap aynıysa aynı çek. Senette değil (senet no'su hesaba bağlı değil). Aynı sorgu iki yerde daha: Silinenler'den geri yükleme (:1127) — aynı koşul eklenir, yamada YOK; Excel'den yükleme (:989) hesap taşımaz, değişmez.
- AYNI KODU KULLANANLAR: çek formu (:626, :655), faturanın çekleri (:1184), "Yine de" yolu (allowDuplicate) değişmez.
- NASIL BOZULUR: hesap silinip yeniden açıldı; iki hesap aynı adda; çek düzeltilip no değişti; eski hesapsız çek (bank_account_id boş → bugünkü kural); çek silinip yeniden yazıldı; devredilmiş dosya.
- TESTLER: yeni test/cek-no-hesap-adi-258 (yukarıdaki dizi + senette aynı no serbest; "yalnız adı karşılaştıran" ve "her hesabı aynı sayan" kod kırılır). Komşu: banka-220-cek-hesabi, cek-istek-kimligi-247, ux18-cek-fatura-244, duzenle-korunur-254, ice-aktarma-istek-kimligi-248.
- ÇELİŞKİ: 2.5.4-IS-LISTESI.md:140 yalnız "2.5.5'e kalan" diyor; aykırı karar yok. Devredilmiş dosyada da kendiliğinden geçerli; önceden iki kez yazılmış çek silinmez, elle silinir.
- BOYUT: küçük, göç yok, para çekirdeği değil. SONUÇ: SORULUR. A = reddedilsin (ÖNERİ), B = sorsun, isterse kaydetsin, C = uç nokta, böyle kalsın.

## ET-K3) KDV mahsubu yapılmış ayın faturası düzeltilirken uyarı yok (T2-52, T3-41)
- BUGÜN (ÜRETİLDİ): Mart'ın mahsubu yapıldı. Alış 1.000'den 1.500'e çıkarıldı (KDV 200 → 300). Form hiçbir şey söylemeden kaydetti; KDV Özeti sonradan "mahsup fişi güncel değil" diyor. Bu ay yıl sonu devrini de durdurur (devir/preflight.mjs:490). Sıklık: geç gelen ya da düzeltilen alışı olan her ofiste.
- NEDEN: invoices.mjs:4312 docWarnings bu durumu bilmiyor ve alışta hiç uyarı vermiyor (":own" değilse çıkıyor). İptal tarafında denetim var (:4077).
- ÇÖZÜM: formun Toplamlar kutusunda uyarı; kayıt engellenmez. Cümle: "Ekim 2026 KDV mahsubu yapılmış. Kaydederseniz o ayın KDV'si değişir, yapılmış mahsup fişi eski tutarla kalır. Kayıttan sonra Raporlar › KDV Özeti › KDV Mahsup Fişi Oluştur penceresine bakın; ay “Mahsuptan Sonra Değişti” görünüyorsa mahsubu geri alıp yeniden yapın." Ekranda görüldü (ekran-yeni/fatura-duzenle.png).
  Yalnız KDV'si ya da ayı değişen belgede çıkar (değişmeden: uyarı yok). O aya yeni yazılan faturada da çıkar; mahsupsuz Nisan'da çıkmaz.
- NASIL BOZULUR: KDV İndirim Dönemi başka aya alındı (iki ay da yazar); KDV azaldı (S4 kuralı: sonraki mahsupta düşer, ay eskimez — cümle bu yüzden "görünüyorsa" der); KDV'siz fatura; KDV ile tevkifat birlikte; Devri Yenile oturumu; dövizli fatura; taslak.
- TESTLER: yeni test/kdv-mahsup-uyari-258 (değişmedi / arttı / azaldı / ay değişti / yeni belge / mahsup geri alındı → uyarı yok). Komşu: fatura-244-numara-tarih-onay, iptal-kapali-257, kdv-ozeti-mahsup-sonrasi-251, kdv-ozeti-s4-guncel-degil-251.
- ÇELİŞKİ: S4 (KDV azalışı sonraki mahsupta; lib/vat-carry.mjs:7) ve S-MMI-1 okundu; hesap değişmiyor, uyumlu. Devredilmiş dosyada kendiliğinden geçerli.
- BOYUT: küçük; invoices.mjs DEVİR, KART ve DEĞERSİZ ile ortak → onlardan sonra. SONUÇ: SORULUR. A = formda uyarı (ÖNERİ), B = ayrıca kaydederken onay sorusu, C = böyle kalsın.

## ET-K4) Kart borcunu aşan ödeme sorusuz (T3-40, T2-51)
- BUGÜN (ÜRETİLDİ): kartın borcu 40 TL, 100 TL Kart Borcu Ödemesi sorusuz kaydedildi; kart 60 TL alacaklı oldu. Sayı doğru; yanlış yazılmış tutar fark edilmiyor. Sıklık: bazen.
- NEDEN: vouchers.mjs:412 guardNegative yalnız kredi hesabında fazlayı durduruyor; hof-bank.js:2077 sormuyor.
- ÇÖZÜM: yalnız ekranda soru. Başlık "Kart Borcundan Fazla Ödeme"; "Ziraat Bankası · World (ZIR-KART) kartının borcu ₺40,00. Ödeme kaydedilirse ₺60,00 kartta alacak olarak kalır." + eklenir: "Karttan yapılan harcamalar girilmemiş olabilir." Düğmeler: Yine de Kaydet / Vazgeç. Sunucu değişmez, bu yüzden kâhin ve sürücü testleri etkilenmez.
- ÖNERİ SÜZGECİ: kart harcamasını programa girmeyip yalnız ekstre ödemesini yazan ofiste soru her ay çıkar; ek cümle nedenini söyler. Eksik ve tam ödemede soru yok. Planlı işlem, Gerçekleştir ve Düzelt'te sorulmaz.
- NASIL BOZULUR: aynı anda ikinci ödeme (ekrandaki borç eski kalır, soru çıkmayabilir; kayıt doğru); eksi bakiye sorusuyla art arda; kart alacaklıyken ödeme; bakiyesi doğrulanmamış kart.
- TESTLER: senaryo-gunluk-255 / senaryo-banka-210b'nin kart ödemesi adımı soruyu bekler; yeni adım: 40 borç, 40 → soru yok, 100 → soru, Vazgeç → kayıt yok.
- ÇELİŞKİ: BANKA-MODULU-PLAN.md:358 ve :362 (Kart Borcu Ödemesi geçen satırlar) ve GECMIS-KARARLAR.md:1382–1386 okundu; fazla ödeme kuralı bulunamadı, aykırı karar yok. Devirle ilgisi yok.
- BOYUT: küçük. SONUÇ: SORULUR. A = sorsun (ÖNERİ), B = kaydettikten sonra yalnız bilgi versin, C = uç nokta, böyle kalsın.

## Testler, komşular, sıra
- Koşuldu (kopya): komsu1.txt 71 / 71; komsu3.txt 41 / 41 (yazim-duzeni, gl-adlari-255, whatsapp-w2-cekirdek-248, hata-kaydi-257); komsu2.txt 140 testten 138 geçti, özet satırında 1 atlandı (dosyada 3 SKIP: v2.1.0, v2.4.3, v2.5.3 etiketi kopyada yok), 1 düştü: inceleme-226-2:258 eski cümleyi ("faturayı iptal edin") bekliyor — a10 ile beklentisi değişir. komsu1 ve komsu2 yamanın son dört küçük ekinden (kapalı kart yazısı, telefon bilgisi, WhatsApp hata kaydı, Birleşik Rapor özeti) önce koştu.
- Yeni test: test/kucuk-yazilar-258 (a1–a5, b2, b3 API'den) ve test/e2e/senaryo-kucuk-258 (a6–a9, b1, b4–b12, K3, K4). Eski kodda kırmızı: dene-257.txt ve ekran-257.txt'teki hâller.
- Beklentisi değişecek: senaryo-dokunmadan-fatura:452 ("BİLİNEN" ciro çeki → görünür), senaryo-dokunmadan-para:627 (kapalı kart), inceleme-226-2:258; muhtemelen esc-kapat-ozet, senaryo-fatura-iptal-255 (cümleler) — koşulmadı.
- Koşulacak komşular: buyuk-defter-255, yevmiye-hesap-suzgeci-255, kdv-ozeti-* , rapor-cikti-esdegerlik-255, cheques-overview, gorusme-notu-255, senaryo-kucuk-255, senaryo-211 (yazım).
- Sıra: EKRAN, STOK-BANKA, DEVİR ve KART birleştikten sonra başlar (ortak dosyalar: invoices.mjs, stock.mjs, cheques.mjs, bank/accounts.mjs). kart-sayi ve devir-belge planlarının işlevlerine dokunulmaz (plans.mjs, obligation-queue.mjs, devir/* yamada yok).
- Kılavuz: yeni cümle gerekmez; 542. satır (Fatura silinmiyor) doğru kalır.

## DENENMEYEN
a7–a13, b9–b13 ekranda koşulmadı (kod okundu, yama sözdizimi denetlendi). e2e senaryoları koşulmadı. Devredilmiş dosyada koşu yok: bu paketteki hiçbir kalem devrin yazdığı kayda dokunmuyor (kod okundu).
