# T1 DENETİMİ (çürütme)

SONUÇ: açık 66 (YENİ ADAY 51, BELİRSİZ 15); sayı yanlışı 10. T1'in 62 açık satırından 8'i tümüyle, 2'sinin yarısı kapandı; 12 satır eklendi (üçü T1'in KAPANDI / DIŞARIDA satırından döndü). Depoda dosya değişmedi.

## AÇIK SATIRLAR ([EK] = T1'in açık listesinde yoktu)

| Kaynak | Kalem | Tür | Sayı yanlışı | İşaret | Neden |
|---|---|---|---|---|---|
| docs/devir/2.5.4-IS-LISTESI.md:56 | Devirden önce yazılmış Ocak iadesi devirden sonra iptal edilince geri gelen 300 TL karta dönmüyor; Gecikmiş 600 yerine 300, bakiye 900 doğru. | sayı | evet | YENİ ADAY | Koşuldu (t1d/e1.mjs, L56): 20.01 300↔0, 20.02 600↔300. Devri Yenile düzeltir. Kullanıcı kararı bulunamadı. |
| docs/devir/2.5.4-IS-LISTESI.md:46 | Kilitliyken iade ve 600 TL geri ödeme yapılan kartta Kalan 300 iken 600 TL tahsilat sorusuz kabul ediliyor; müşteri 300 alacaklı kalıyor. | sayı | evet | YENİ ADAY | Koşuldu: kilitsiz 409, kilitli 200. Kullanıcı kararı bulunamadı. |
| docs/devir/2.5.4-IS-LISTESI.md:97; docs/devir/2.5.6-IS-LISTESI.md:376; docs/2.5.5-DEGISIKLIKLER.md:258 | Aralık'ta 500 TL'si Değersiz yazılan alacak devirden sonra 'tahsil edilen 500, değersiz 0' görünüyor; kalan 400 doğru. | sayı | evet | YENİ ADAY | Koşuldu: devirsiz 0/500, devirli 500/0. T2 ve T3'te de var (A5), tek satırda birleştirilmeli. Kullanıcı kararı bulunamadı. |
| docs/devir/2.5.4-IS-LISTESI.md:135; docs/devir/2.5.6-IS-LISTESI.md:453; docs/devir/2.5.5-IS-LISTESI.md:123 | 900 TL'lik faturanın 300'ü şüpheliye alınıp devredilince cari kartında Borç/Alacak Toplamı 1.200/300; devirsizde 900/0. Bakiye aynı. | sayı | evet | YENİ ADAY | Koşuldu, bugün var. Kullanıcı kararı bulunamadı. |
| docs/devir/2.5.4-IS-LISTESI.md:62; docs/devir/2.5.4-IS-LISTESI-KAYIT.md:88 | '+49 1512 3456789 (2)' ya da '-12' yazılı yurt dışı numarada ek rakamlar numaraya katılıyor; WhatsApp yanlış numarayı geçerli sayıyor. | dış servis | evet | YENİ ADAY | Koşuldu (e7): 49151234567892 ve 491512345678912 geçerli. Seyrek. 2.5.5'te baş mimar almadı (kucuk-tasarim.md:78); kullanıcı kararı bulunamadı. |
| docs/devir/2.5.4-IS-LISTESI.md:131 | Alınan çeki düzeltirken Taksite Say 'Hayır' yapılıp kaydedilince değişiklik yazılmıyor; çek taksite sayılmış kalıyor. | sayı | evet | YENİ ADAY | API'den ekranın gönderdiği gövdeyle koşuldu (e6 cek): 200 döner, kart Kalan 200; bağ kalksa 300. Neden: hof-cheques.js boş planId'yi siler. Ekrandan denenmedi. Karar bulunamadı. |
| docs/devir/2.5.4-IS-LISTESI.md:131; docs/2.5.4-DEGISIKLIKLER.md:162 | Ciro edilmiş çekle ödenmiş alış faturası düzenlenirken çek formda görünmüyor, Kalan 949,75 yerine 1.200 yazıyor. | ekran | evet | YENİ ADAY | Kod aynı (hof-invoices.js:1428); senaryo-dokunmadan-fatura.mjs:452-453 'bilinen' diye tutuyor. Kayıt değişmiyor. Kullanıcı kararı bulunamadı. |
| docs/devir/2.5.4-IS-LISTESI.md:72 | Kilit kaldırıldıktan sonra iade iptal edilince taksitler hiç kilitlenmemiş karttakinden farklı bölünüyor; toplam aynı. | sayı | evet | BELİRSİZ: tohum 3, cari 9 dizisi yeniden koşulmalı | Tek kartta üretilemedi (e4: kilitli = kilitsiz 200/300/300). Özgün örnek üç taksitte 33 TL kayma. Kullanıcı kararı bulunamadı. |
| docs/devir/2.5.4-IS-LISTESI.md:68 | Devri Yenile'de, kalemi sürüm farkıyla kalkmış fatura iptal edilir ya da başka cariye taşınırsa program durup sormuyor. | sayı | evet | BELİRSİZ: 2.5.5 ve sonrasıyla devredilen dosyada kalem kalkıyor mu | Koşulmadı. Kaynaktaki örnek 2.5.3 ile devredilmiş dosya; yalnız ona özgüyse DEVİR BİLGİSİ ile DIŞARIDA. |
| docs/devir/2.5.4-IS-LISTESI.md:67; docs/devir/2.5.6-IS-LISTESI.md:397 | 2027 için Devri Yenile açıkken Satıştan İade araması 2026'nın aynı faturasını iki satır gösteriyor. | ekran | hayır | YENİ ADAY | Koşuldu (e6 a26). İlk Devri Yenile'de yaşanır, 2028'i beklemez. Fazla iade iki satırda da 400. İkinci satırdan yapılan İLK iade denenmedi. Karar bulunamadı. |
| docs/2.5.4-DEGISIKLIKLER.md:158 | Veri Sağlığı '+49 1512 3456789' gibi doğru yurt dışı telefonu 'geçersiz telefon' sayıyor. | ekran | hayır | YENİ ADAY | Düşük. Koşuldu (e7): geçersiz 1. BM-254-YURTDISI yalnız '+' ile tanımayı kapsar. |
| docs/devir/2.5.4-IS-LISTESI-KAYIT.md:88 | Excel'de kişi adları tam 'Kayıt Adı' başlıklı sütundaysa program o sütunu kendi sütunu sayıyor; + Yeni Cari ada dosya numarasını getiriyor. | ekran | hayır | YENİ ADAY | Düşük. Kodda (server/lib/dataset.mjs:40, 473, 535; dataset-bonds.mjs:31); ekranda koşulmadı. Karar bulunamadı. |
| docs/devir/2.5.4-IS-LISTESI.md:39; docs/2.5.4-DEGISIKLIKLER.md:168; docs/devir/2.5.4-DEVAM/TESLIM-NOTU.md:73 | 100.000 hareketli dosyada Dönem Kilidi koymak ~40, kaldırmak ~27 saniye; bu sırada program yanıt vermiyor. | hız | hayır | YENİ ADAY | Bugün ölçülmedi. Kullanıcı: 'diğer sürümde daha fazla iyileştirme olabilirmi bakarız'. 2.5.8 listesinde yok. |
| docs/devir/2.5.4-IS-LISTESI.md:61 | WhatsApp kayıt dosyası bozulursa program hiç açılmıyor; muhasebeye de girilemiyor. | dış servis | hayır | YENİ ADAY | Kodda korumasız (server/app.mjs:346, okundu); hatayı ilk ajan koşup gördü. 2.5.5'te alınmadı (kucuk-tasarim.md:77). Kullanıcı kararı bulunamadı. |
| docs/devir/2.5.4-IS-LISTESI.md:61 | WhatsApp kayıt dosyası kilitliyken ikinci şirketin devri her gönderim için 10 saniye donuyor. | hız | hayır | YENİ ADAY | Düşük, çok seyrek. Koşulmadı; 2.5.5 notu kodda olduğunu yazıyor (kucuk-tasarim.md:76). Kullanıcı kararı bulunamadı. |
| docs/devir/2.5.4-IS-LISTESI.md:74 | Silme talebiyle telefonu kaldırılan kişide Başarısızları Yeniden Dene nedeni (Telefon Yok) söylemiyor. | ileti | hayır | YENİ ADAY | Düşük, yalnız cümle (server/lib/whatsapp/queue.mjs:984). Kullanıcı kararı bulunamadı. |
| docs/devir/2.5.4-IS-LISTESI-KAYIT.md:48 | İkinci şirketin devrinde program WhatsApp işi durdurulurken kapanırsa tek yazımlık anda gönderim yarım kalabiliyor. | dış servis | hayır | YENİ ADAY | Düşük, çok seyrek; koşulmadı. 'Bilinen sınır' yalnız baş mimarın sözü; kullanıcı kararı bulunamadı. |
| docs/devir/2.5.4-IS-LISTESI.md:62 | WhatsApp penceresi: düğmeye çift tıklama pencereyi açıp kapatıyor; tek uzun resimde yazı küçük; doluluk 1 puan farklı. | ekran | hayır | BELİRSİZ: ekranda denenmeli | Düşük. Koşulmadı; 2.5.5'te alınmadı (kucuk-tasarim.md:79). |
| docs/devir/2.5.4-IS-LISTESI.md:104; docs/devir/2.5.5-IS-LISTESI.md:39 | Finans Raporları yetkisi olan muhasebeci Birleşik Rapor'u açacak düğmeyi bulamıyor; tek yol Yönetim sayfası. | yetki | hayır | YENİ ADAY | Bugün var: düğme yalnız client/admin.html:140-143. S-254-RAPOR-YETKI = A görme yetkisini verdi, düğme eklenmedi. |
| docs/devir/2.5.4-IS-LISTESI.md:131; docs/2.5.4-DEGISIKLIKLER.md:166; docs/devir/2.5.7-IS-LISTESI.md:299 | POS İadesi satırı düzenlenemiyor; yanlış yazılan iade silinip yeniden giriliyor. | ekran | hayır | YENİ ADAY | Bugün var: senaryo-dokunmadan-para.mjs:493-496. 2.5.7'de BİLİNEN SINIR; kullanıcı kararı bulunamadı. |
| docs/devir/2.5.4-IS-LISTESI.md:131; docs/devir/2.5.7-IS-LISTESI.md:299 | Kapanmış karta sayılmış senet düzeltilirken Taksite Say kutusu boş görünüyor; bağ korunuyor. | ekran | hayır | YENİ ADAY | Düşük. Bugün var: senaryo-dokunmadan-para.mjs:627-630. Kullanıcı kararı bulunamadı. |
| docs/devir/2.5.4-IS-LISTESI.md:131; docs/2.5.4-DEGISIKLIKLER.md:162 | Stoğu zaten eksi ürünün faturası değiştirilmeden kaydedilince Stok Eksiye Düşecek sorusu yeniden çıkıyor. | ileti | hayır | YENİ ADAY | Düşük. Bugün var: senaryo-dokunmadan-fatura.mjs:455. Eksi stok kararı yeni düşüş için; bu durum için karar bulunamadı. |
| docs/devir/2.5.4-IS-LISTESI.md:131 | Ülkesi boş cari değiştirilmeden kaydedilince ülkeye Türkiye yazılıyor. | ekran | hayır | YENİ ADAY | Düşük, hesap etkisi yok. Kod: hof-accounts.js:852; senaryo-dokunmadan-para.mjs:386. |
| docs/devir/2.5.4-IS-LISTESI.md:136 | Vergi numarası olmayan carinin adı düzeltilip eski faturası Düzenle ile kaydedilince belgede eski ad kalıyor. | ekran | hayır | YENİ ADAY | Düşük. Koşuldu (e3): 'Eski Ad' kaldı (server/routes/invoices.mjs:2101). Adres bölümü okunamadı. S-255-13 yalnız satıcı bilgisi için. |
| docs/devir/2.5.4-IS-LISTESI.md:136 | Belgeye özel alıcı adıyla kesilmiş faturanın iadesinde o ad gelmiyor, carinin adı yazılıyor. | ekran | hayır | BELİRSİZ: özel alıcılı faturanın iadesi ekranda denenmeli | Düşük. Kod iadede cari kartını alıyor (invoices.mjs:2101); koşulmadı, ekranın bu alanı gönderdiği görülmedi. |
| docs/devir/2.5.4-IS-LISTESI.md:136 | Sonradan pasife alınmış hesap seçili fatura taslağı kesilirken reddediliyor. | ekran | hayır | YENİ ADAY | Düşük, açık iletiyle durur (dk3-fatura raporu). Bugün koşulamadı: e8'de hesap açılamadı (409, kilitli dönem). |
| docs/devir/2.5.4-IS-LISTESI.md:138 | Pasif POS'la yapılmış satışta başka POS seçilip geri dönülünce Tek Çekim oluyor ve Kaydet reddediyor. | ekran | hayır | YENİ ADAY | Düşük, veri değişmez. Kod aynı (hof-bank-pos.js:899-905, 948); ekranda koşulmadı. |
| docs/devir/2.5.4-IS-LISTESI.md:138 | Formülle hesaplanan hücreye elle değer yazınca yanlış 'Bu alan siz bakarken değişti' sorusu çıkıyor. | ileti | hayır | YENİ ADAY | Düşük. Kodda: hof-table.js:235 gösterilen değeri, workspace.mjs:353-357 ham değeri karşılaştırıyor; ekranda koşulmadı. |
| docs/devir/2.5.4-IS-LISTESI.md:138 | Cari düzenlenirken grup boşaltılıp aynı grup seçilince alt grup boş kalıyor. | ekran | hayır | YENİ ADAY | Düşük. Kodda: hof-plans.js wireGroupFields (~563-575); ekranda koşulmadı. |
| docs/devir/2.5.4-IS-LISTESI.md:140 | Banka hesabının adı değişince aynı numaralı çek 'zaten kayıtlı' sorusu çıkmadan ikinci kez yazılabiliyor. | ileti | hayır | YENİ ADAY | Koşuldu (e3 CEKAD): önce 409, ad değişince aynı çek no 200 ile ikinci kez yazıldı (cheques.mjs:522-530). Kullanıcı kararı bulunamadı. |
| docs/devir/2.5.4-IS-LISTESI.md:147 | Excel ön izlemesinde Emlak Tipi sütunu 'Kişi · Kesin' diye tanınıyor. | ekran | hayır | YENİ ADAY | Düşük. Koşuldu: güven 0,9 (server/lib/insight/columns.mjs:383). |
| docs/devir/2.5.4-IS-LISTESI.md:107, 147 | Görünüm küçükleri: kayıt kartında tutar binlik ayraçsız (2500000); KDV Mahsup penceresinde iki öğe bitişik. | ekran | hayır | BELİRSİZ: ekran görüntüsüyle bakılmalı | Düşük. 2.5.5 yalnız DEPOZİTO/FİYAT adlarını aldı, SATIŞ bilerek bırakıldı (kucuk-e-girdi.md:76). Koşulmadı. |
| docs/devir/2.5.4-IS-LISTESI.md:107 | İçe aktarma özetinde '0 kart doğrulandı' yazısı çıkıyor. | ileti | hayır | YENİ ADAY | Düşük, yalnız yazı (hof-insight.js:1293). 2.5.5'te alınmadı (kucuk-tasarim.md:86). |
| docs/devir/2.5.4-IS-LISTESI.md:102 | Devirle gelen kartın Hareketler bölümünde 'Açılış (devir) ₺0,00' satırı görünüyor. | ekran | hayır | YENİ ADAY | Düşük, sayı etkisi yok (hof-plans.js:491); koşulmadı. |
| docs/devir/2.5.4-IS-LISTESI.md:135 | Devri Yenile'de 2026'yı düzeltirken formların tarihi bugün (2027) geliyor; elle geçen yıla çevriliyor. | ekran | hayır | YENİ ADAY | Düşük. e2 DYY: 2027 tarihli fatura oturumda kabul ediliyor, Bitir no ve tutarıyla durduruyor; yanlış yıla kayıt tamamlanmıyor. |
| docs/devir/2.5.4-IS-LISTESI.md:135 | Kaydet ve Gönder, e-Belge durumu okunana dek görünüyor; Görev Ata'da kayda bağlama kutusu işaretli geliyor. | ekran | hayır | YENİ ADAY | Düşük. hof-invoices.js:2590-2591; hof-workspace.js:386. Üçüncü madde (Nereye bağlantısı) oturum sayfasında düzelmiş (hof-devir.js:809-812). |
| docs/devir/2.5.4-IS-LISTESI.md:387; docs/2.5.4-DEGISIKLIKLER.md:160 | Hangi Taksite kutusu kapalıyken uzun nedenin sonu okunmuyor. | ekran | hayır | YENİ ADAY | Düşük, liste açılınca okunuyor. Koşulmadı; kullanıcı kararı bulunamadı. |
| docs/devir/2.5.4-IS-LISTESI-KAYIT.md:42 | Google Sheets'te sütun adı değişince programda ayarlanmış yeri kayboluyor, sütun sona gidiyor. | ekran | hayır | YENİ ADAY | Düşük, veri kaybı yok. Koşulmadı; kullanıcı kararı bulunamadı. |
| docs/devir/2.5.4-IS-LISTESI.md:365 | Operatör Merkezi'nde kayıt kaydedilirken hemen yazılan ikinci not kaybolabiliyor. | ekran | hayır | BELİRSİZ: yavaş bağlantı kurularak denenmeli | Düşük, yalnız sizin ekranınız. Koşulmadı. |
| docs/devir/2.5.4-IS-LISTESI.md:369, 87, 92 | Operatör Merkezi küçükleri: bozuk giriş saatinde 'Invalid time value'; Geri'de onay penceresi açık kalıyor; 360 pikselde Ayarlar taşıyor. | ekran | hayır | YENİ ADAY | Düşük. Saat hatası kodda (/home/user/destekofis/web/assets/admin.js:28-29); öbür ikisi koşulmadı. |
| docs/devir/2.5.4-DEVAM/TESLIM-NOTU.md:45 | Peşin bölümü olan (ve dövizli) faturada Devri Yenile denenmedi. | test | hayır | YENİ ADAY | Döviz modülü kapalı; kalan iş peşin bölüm. 2.5.8 listesinde yok. |
| docs/devir/2.5.4-DEVAM/TESLIM-NOTU.md:46; docs/devir/2.5.5-DEVAM/TESLIM-NOTU.md | Cari, fatura ve taksit kartı içeren üçüncü yıl sonu devri denenmedi. | test | hayır | YENİ ADAY | Daraltıldı: yalnız kâr aktarımı üçüncü devirde denenmiş (test/devir-ikinci-yil-255.test.mjs:568, H22). En erken 2029. |
| docs/devir/2.5.4-DEVAM/TESLIM-NOTU.md:47 | İki şirketli kurulumda düzeltmeli Devri Yenile, Excel'den yüklenmiş kart ve carisi olmayan kartla denenmedi. | test | hayır | YENİ ADAY | 2.5.8 listesinde yok; denendiğini gösteren kayıt bulunamadı. |
| docs/devir/2.5.4-DEVAM/TESLIM-NOTU.md:53 | Ekrandan yürünmedi: Sadece Bakiyeyi Aktar devri ve kullanıcı silme. | test | hayır | YENİ ADAY | Daraltıldı: sıfırlama senaryo-d5t2-v251.mjs:275, şirket silme senaryo-225.mjs:7, güncelleme guncelleme-gercek.mjs'te. İki ad test/e2e'de aranan yazımla bulunamadı. |
| docs/devir/2.5.4-DEVAM/TESLIM-NOTU.md:51 | Ekrandan yürünmedi: Toplu Taksit, Vergi Ödemesi DÜZELTME, Cari Ekstre PDF satırları. | test | hayır | YENİ ADAY | Daraltıldı: POS İadesi, Planlı İşlem, tevkifat ve fiyat farkı e2e dosyalarında geçiyor. Vergi Ödemesi yazma senaryo-defter-243.mjs:183; Ekstre PDF aranmadı. |
| docs/devir/2.5.4-DEVAM/TESLIM-NOTU.md:48, 50 | Denenmedi: gerçek uzun kilit beklemesi, kesik lisansla kart bilgileri, ekran okuyucu, yalnız klavye, koyu görünüm. | test | hayır | YENİ ADAY | Düşük. 2.5.5 teslim notunda da DENENMEYEN. |
| docs/devir/2.5.4-IS-LISTESI.md:188, 140 | Mutabakat motorunun üç bozması ile alış tarafındaki K7, K8 bozmalarını hiçbir test düşürmüyor. | test | hayır | BELİRSİZ: bozmalar bugünkü testlerle koşulmalı | İç iş. Koşulmadı. |
| docs/devir/2.5.4-IS-LISTESI.md:138 | Ödeme ekranında pasif hesabın gizlenmesini tutan test yok. | test | hayır | BELİRSİZ: ekran testlerinde aranmalı | İç iş. 'Gecikmiş Borcu Olanlar' yarısı kapandı (test/cari-listesi-gecikmis-254.test.mjs:101). |
| docs/devir/2.5.4-IS-LISTESI.md:55, 80 | WhatsApp kâhininin sürücüsü salt okunur lisansta silme talebinin açık olduğunu bilmiyor; iki senaryo yanlış kırmızı. | test | hayır | YENİ ADAY | İç iş; program doğru (test/bagimsiz/whatsapp-248/surucu.mjs:817). |
| docs/devir/2.5.4-IS-LISTESI-KAYIT.md:133 | İki küçük söz notu 'sonraya' bırakılmış; hangi cümleler olduğu yazmıyor. | belge | hayır | BELİRSİZ: ilgili bağımsız kontrol raporuna bakılmalı | Düşük. İçeriği okunamadı. |
| docs/devir/2.5.4-IS-LISTESI.md:55 | Dosyalar bölümünde resim işaretlenince klavye odağı kayboluyor olabilir. | ekran | hayır | BELİRSİZ: klavyeyle denenmeli | Düşük. 2.5.5'te de gösterilemedi (kucuk-tasarim.md:72). |
| docs/devir/2.5.4-IS-LISTESI.md:73 | Kasada eksi açılış değiştirilmeden kaydedilince program yanıtında açılış ters biçimde (giriş, eksi tutar) dönüyor. | sayı | hayır | YENİ ADAY | Düşük; kayıt değişmiyor, ekranda etkisi görülmemiş. Koşulmadı. |
| docs/devir/2.5.4-IS-LISTESI.md:129 | Serbest sayfada uzun metni birden çok satırda yazacak düzenleyici yok. | ekran | hayır | YENİ ADAY | Düşük; hata değil, öneri. |
| [EK] docs/2.5.4-DEGISIKLIKLER.md:141-142 | Şüpheli kaydı olan müşteride, Mevcut Borç kartına alınmış faturaya Ocak'ta tahsilat ya da çek bağlanınca Yıl Sonu Devri duruyor. | sayı | hayır | YENİ ADAY | Koşuldu (e8): 900 borç, 300 şüpheli, 200 bağlı → 'Devir Denetimi Tutmadı' (120: 400/600). Şüphelisiz geçiyor. Belge 'ekran sunmaz' diyor, denenmedi. S-255-36 bunu anmıyor. |
| [EK] docs/devir/2.5.4-IS-LISTESI.md:65 | Devredilmiş dosyada 'Mahsup · Alış no' yerine 'Mahsup · fatura' yazıyor. | ekran | hayır | BELİRSİZ: mahsuplu cari devredilip okunmalı | T1 KAPANDI demişti, gösterdiği testte hücre yok. Kod karşı belgeyi yalnız yaşayan dosyada arıyor (server/lib/obligation-input.mjs:48-51). Düşük. |
| [EK] docs/devir/2.5.4-IS-LISTESI.md:106 | Yeni yılda iadesi olan fatura, Devri Yenile'de Aralık tahsilatıyla tam kapatılınca Bitir duruyor; devredilmemiş dosyada izinli. | ileti | hayır | YENİ ADAY | Düşük. Koşuldu (e2 IAD): açık nedenle duruyor, veri değişmiyor. 13. işteki 4-p1.md md. 8 ile akraba, aynı değil. |
| [EK] docs/devir/2.5.4-IS-LISTESI.md:55 | 'Görev Ata' adı Hızlı Arama'da ve Görevler'de iki ayrı iş için kullanılıyor. | ekran | hayır | YENİ ADAY | Düşük (hof-workspace.js:1075). 2.5.5'te 'etkisiz' diye alınmadı (kucuk-tasarim.md:73). |
| [EK] docs/devir/2.5.4-IS-LISTESI.md:113 | Devredilmiş kartta ödenen ile şüpheli bölüşümü farklı görünebiliyor (ödenen 200 yerine 0). | sayı | evet | BELİRSİZ: şüphelili kart devirli ve devirsiz karşılaştırılmalı | Koşulmadı. Kullanıcı kararı bulunamadı. |
| [EK] docs/devir/2.5.4-IS-LISTESI.md:115 | Yalnız kart borcu olan devredilmiş caride Mahsup Et 'Borç Yaz' öneriyor, seçilince sayı değişmiyor. | ekran | hayır | BELİRSİZ: devredilmiş caride Mahsup Et denenmeli | Koşulmadı. |
| [EK] docs/devir/2.5.4-IS-LISTESI.md:109, 119 | Yazı küçükleri: '(kalan)' sözünün yeri; Alacak Yaşlandırma başlığına vadesiz borcun da yaşlandığını söyleyen cümle. | ileti | hayır | YENİ ADAY | Düşük, öneri. Sayının farklı olması kararlı tasarım (MM5). |
| [EK] docs/devir/2.5.4-IS-LISTESI.md:121 | Silinmiş Ocak tahsilatı devirden sonra geri yüklenince 'silindiği için' yazısı kalabiliyor. | ileti | hayır | BELİRSİZ: silip devredip geri yükleyerek denenmeli | Düşük. Koşulmadı. |
| [EK] docs/devir/2.5.4-IS-LISTESI.md:133, 138 | Test eksikleri: 'program salt okunur' açıklaması, evrak sırası, işareti kalkmış hesap, fiyat eşiği testle tutulmuyor. | test | hayır | YENİ ADAY | İç iş. 'salt okunur' dört komşu test dosyasında arandı, yok; öbürleri aranmadı. |
| [EK] docs/devir/2.5.4-IS-LISTESI.md:138 | Verilen çek aynı hesapla, banka adı boş gönderilince banka adı siliniyor; yalnız ekran dışından. | ekran | hayır | YENİ ADAY | Düşük. Bugün koşulamadı (e8 409, kilitli dönem). |
| [EK] docs/devir/2.5.4-IS-LISTESI.md:135 | Son incelemenin (ux-254 md. 8, 9, 11, 12, 13, 16; ms-254 D-4, D-5) ve kılavuzun iki söz farkı listede adıyla yok. | ekran | hayır | BELİRSİZ: bugünkü ekranda tek tek bakılmalı | Düşük. Koşulmadı. |

## DÜZELTİLEN İŞARETLER

- T1:14 (:541 çek geri yükleme) BELİRSİZ → KAPANDI: e5 ALC devirli 400 = devirsiz 400
- T1:16 (:102 çekli fatura küçültme) BELİRSİZ → KAPANDI: e5 CEK devirsiz dosya da kabul ediyor, bakiye −300 aynı
- T1:17 (:411, 113 Nakit Akışı günü) BELİRSİZ → KAPANDI: test/devir-p345e-matris-253.test.mjs:676-683; e1'de 8 hücre aynı
- T1:18 (:138 kuruş altı alış fiyatı) BELİRSİZ → KAPANDI: e3 FIYAT, kart 0,0912'de kaldı
- T1:19 (:393 WhatsApp kalem sayısı) YENİ ADAY → KAPANDI: aynı matris testi :677; e1'de 15 hücre eşit
- T1:20 (:131 Kasa sırası) BELİRSİZ → KAPANDI: e3 B9, sıra aynı (server/routes/invoices.mjs:1405-1409)
- T1:50 (:409 POS satışı silme) YENİ ADAY → KAPANDI: e6 pos, silme 200, Bitir tamam
- T1:54 (:119 bölünmemiş kart + iade) BELİRSİZ → KAPANDI: e1 L119 üç hücre aynı
- T1:13 (:67) ikiye bölündü: fazla iade KAPANDI (e6 a25, 8 adet 400); iki satır görünmesi YENİ ADAY, sayı yanlışı değil
- T1:65 (:119, 138) ikiye bölündü: 'Gecikmiş Borcu Olanlar' testi KAPANDI (test/cari-listesi-gecikmis-254.test.mjs:101); pasif hesap BELİRSİZ kaldı
- T1:33 (:131 Taksite Say Hayır) BELİRSİZ → YENİ ADAY, sayı yanlışı: e6 cek
- T1:23, 28, 37, 39, 40, 41, 42, 48, 49, 61, 62 BELİRSİZ → YENİ ADAY (düşük): koşu ya da kod okuması; T1:61, 62 daraltıldı
- T1:53 (:72) YENİ ADAY → BELİRSİZ: tek kartta üretilemedi (e4)
- T1:59 (TESLIM:46) daraltıldı: üçüncü devir kâr aktarımıyla denenmiş (test/devir-ikinci-yil-255.test.mjs:568)
- T1:95 (:65 Mahsup · Alış no) KAPANDI → BELİRSİZ: gösterilen testte hücre yok; kod yalnız yaşayan dosyaya bakıyor (server/lib/obligation-input.mjs:48-51)
- T1:147 (DEGISIKLIKLER:142) DIŞARIDA → YENİ ADAY: S-255-36'nın karar metni kart ile kapsanan faturayı anmıyor; e8'de devir durdu

## KAYNAKTA OLUP T1'DE OLMAYAN, KAPANMIŞ BULUNANLAR
- :106 (1), (3), :115, :133 (2), :138 (6), :140 üç kart: e1'de devirli = devirsiz.
- :102 oturum kilidi cümlesi: test/kucuk-255.test.mjs:243. :96 Ocak tarihli elle kart: test/devir-yenile-cumle-255.test.mjs (P35).
- :107 Kasa düğmelerinin 1366 pikselde kırılması: test/e2e/senaryo-kucuk-255.mjs:288 (E9).
- :131 pasif varsayılan hesap / POS: test/banka-duzelt-ayar-257.test.mjs:103, 123; çek kartı metni: test/gunluk-255.test.mjs:325-376.
- TESLIM 18 (dolu disk cümlesi): server/lib/devir/iletiler.mjs:302. TESLIM 19 (iç port çakışması): commit e2b4f0728.
- ms-254 D-1: e3 SC, 409 iletisi yolu yazıyor. :55 eski ön denetim cümleleri: DIŞARIDA, DEVİR BİLGİSİ.

## KAPANDI / DIŞARIDA DENETİMİ
- Yaklaşık 65 satırın gösterdiği yer açıldı (sayı satır satır tutulmadı); sayı, yetki, ileti türündekiler içinde. Testler yeniden KOŞULMADI; hücrenin varlığı okundu.
- Tutmayan 3: T1:95, T1:106, T1:147.
- İçeriği açılmayan: test/e2e/senaryo-kart-kalan-255.mjs, test/e2e/senaryo-onizle-255.mjs (yalnız arama sonucu görüldü).

## DENENMEYEN
- Hiçbir kalem tarayıcıda denenmedi; koşular API düzeyinde, betikler /tmp/claude-0/s/464153500745/scratchpad/plan258/tarama/t1d/ (e1–e8).
- e8'in son bölümü (pasif hesaplı taslak, verilen çekin banka adı) kurulumda 409 aldı, sonuç yok. Yük 9–10 / 4 çekirdek olduğu için yeniden koşulmadı.
- Bozma (mutant) ve hız ölçümü koşulmadı.
