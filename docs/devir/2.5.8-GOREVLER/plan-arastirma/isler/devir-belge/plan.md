# Plan bölümü — devirden sonra belge ve arşiv (işler 3, 4, 5, 7)

31.12.2026 · ürün kodu v2.5.7 (yalnız okundu). Betikler ve çıktılar bu klasörde; denenen kod `deneme.patch` (5 dosya, üç iş birlikte; biçimi örnektir, olduğu gibi alınmaz).
Özet: 3, 4 ve 7 üretildi, kopyada düzeltildi, devirsiz ikizle aynı çıktı → YAPILIR. 5 için bugün çalışan yol her durumda var → ÇIKSIN. Soru yok; üç yeni bulgu en sonda.

### 3) 31.12'de karşılıklı kapanmış belge Kapatılacak Fatura ve Mahsup Et'te seçilemiyor (A24'ün kalanı)
- BUGÜN (koşuldu: `is3.mjs`, `is3.txt`): Aynı kişiye Aralık'ta 400 satış, 400 alış. Yıl devredilir. Açık Faturalar ikisini de 400 açık gösterir, ama + Tahsilat'ın Kapatılacak Fatura listesi boştur. Devredilmemiş ikizde ikisi de seçilir.
  Sayı farkı doğuran iki hâl: (C) satış 4.000 + alış 1.500; Ocak'ta 2.000'lik yeni satış alışla mahsup edilecek → devirsiz: yeni satışın kalanı 500, Gecikmiş 4.000; devirli: Mahsup Et'te belge yok, kalan 2.000, Gecikmiş 2.500.
  (F) satış 400 ve 600, alış 1.000; müşteri 600'lük faturayı öder → devirsiz 600'lük kapanır, 400'lük açık kalır; devirli bağlanamadığı için 400'lük kapanır, 600'lüğün 400'ü açık görünür. Bakiye hepsinde aynı.
  Rastgele ikizde (`is34-tara.mjs`, tohum 1, 80 cari) devirden hemen sonra listesi ayrılan 39 cari. SIKLIK: hem alıp hem sattığı kişisi olan her ofiste. KAYIP: yanlış fatura açık görünür, mahsup yapılamaz; bakiye doğru.
- NEDEN VE YERİ: devir yalnız NET açığı kalan belgeye satır yazar (`server/lib/devir/plan.mjs` accountRows :378). Tamamı netleşmiş belge yalnız geçmişte (devir_history) durur; Açık Faturalar onu geçmişten çizer (`server/lib/devir/open-items.mjs:95` reopenedRows, "bağ hedefi değildir").
  Seçiciler ise veri tabanındaki satıra bakar: `server/routes/invoices.mjs:4416` devirItemsOf, `:5335` offsetCandidates; bağ denetimi `server/routes/accounts.mjs:1371` invoiceLink.
- ÇÖZÜM (kopyada tuttu): satır, belge SEÇİLDİĞİNDE yazılır.
  1. open-items.mjs: carinin satırsız açık belgelerini veren işlev (reopenedRows'un süzgeciyle aynı yerden; ikinci süzgeç yazılmaz, geçmiş gerekmiyorsa açılmaz) → devirItemsOf ve offsetCandidates listeye ekler. Kalan tek borç sırasından (devirSideOf).
  2. open-items.mjs: `openReopened` — seçilen belgenin devir kalemini 0,00 TL tutarla yazar (kimlik, vade, açıklama historyRows'tan; run_id geçmişten). Örneği var: tamamı şüpheliye alınmış faturanın 0,00 TL'lik kalemi (S-MSUX-1 = A). Bakiye ve defter değişmez.
  3. invoiceLink yalnız DOĞRULAR; satır, tahsilat / ödeme (accounts.mjs:1607, :1713), Silinenler'den geri yükleme (:2861), çek / senet (cheques.mjs:624, :671, :1146) ve mahsup (invoices.mjs addOffset :5362) kaydının KENDİ işleminde yazılır. Denemede invoiceLink içinde yazıldı ve reddedilen istekten sonra artık satır KALDI (`is3g.txt`).
  4. Eski sürümle devredilmiş dosyada da çalışır, Devri Yenile gerekmez (`is3e.txt`: v2.5.7 ile devredilen dosya).
  SEÇİLMEYEN: devrin bütün netleşmiş belgelere 0,00 satır yazması — devredilmiş dosyada Devri Yenile ister, ekstreye boş satırlar ekler. Satırsız bağ (yalnız arşiv başvurusu) — düzeltme formu bağı göstermez.
- AYNI KODU KULLANAN YOLLAR: + Tahsilat / − Ödeme, hareket düzeltme, Silinenler, çek / senet formu, Mahsup Et, cari kartı ve ekstre (0,00 satır), Açık Faturalar, Gecikmiş / Cari Listesi / WhatsApp tutarı / mobil özet (borç sırası `obligation-queue.mjs`, `history.mjs` mergeHistory), Mutabakat Testi (`integrity.mjs:850-900`), ikinci devir (`plan-reader.mjs` linksAfter), Devri Yenile (`renew.mjs` 5. adım). İstemci değişmez (`hof-invoices.js:4305` ve :3068 listeyi olduğu gibi çizer).
- NASIL BOZULUR?: tutar eksik / fazla · bağ silinir, geri yüklenir · çek bağlanır, karşılıksız döner · mahsup kaldırılır · iki kişi aynı belgeyi aynı anda seçer (satır bir kez yazılmalı) · istek sonra reddedilir · Devri Yenile (düzeltmesiz; belge oturumda iptal) · ikinci devir · 2028'de ilk kez seçme · eski sürümün devri · taksitli fatura listeye girmez · 'Yalnız Bakiye' devri (geçmiş yok) · avukat / yetkisiz kullanıcı.
  KOŞULAN, hepsi ikizle aynı: eksik 150, fazla 1.000, çek, mahsup, Devri Yenile ×2, ikinci devir, 2028'de seçme (`is3b-yeni.txt`); oturumda iptal (`is3d.txt`); geri yükleme, aynı anda iki tahsilat, mahsup kaldırma (`is3g.txt`). Rastgele ikiz: `is34-tara.mjs` tohum 1–4 (320 cari, 327 bağlı kayıt) ve `is34m-tara.mjs` tohum 5, 6, 8 (180 cari, 110 mahsup, 79 bağlı kayıt) → fark 0; v2.5.7'de tohum 1'de 30, tohum 2'de 18 carinin adımı ayrılıyor.
  İKİZ KİLİTLİ OLMALI: devredilmiş dosya 31.12 KİLİTLİ ikizle karşılaştırılır (S-K4B2-4 = A). Kilitsiz ikizde Mahsup Et'in ertesi güne kadar Gecikmiş'i farklıdır (400 / 0, `is3k-asil.txt`); bu hata değildir.
  TUZAK: Mutabakat devirli dosyayı `account_entries`'te devir satırı arayarak tanır (integrity.mjs:855). BÜTÜN cariler 31.12'de netleşmişse satır yoktur; mahsuptan sonra Devri Yenile "Yenilemeden Sonra Mutabakat Tutmadı" ile durur (üretildi). Koşul devrin tabanından da okunmalı.
  KOŞULMADI: karşılıksız çek, yetkisiz kullanıcı, 'Yalnız Bakiye' devri, ekran.
- TESTLER: yeni `test/devir-netlesmis-belge-258.test.mjs`: is3'ün A–F hücreleri, is3b ve is3d, Mutabakat ve sahipsiz bağ. Hangi yanlış kod geçerdi? Yalnız listeye ekleyen → bağ 404 (A). Tutarı 0 yerine 400 yazan → bakiye. Kalan'ı netten okuyan → F. Satırı işlem dışında yazan → reddedilen istekten sonra satır sayısı 0 sınaması. Kısa rastgele ikiz (is34m-tara'dan, iki tohum).
  Beklentisi DEĞİŞEN tek satır: `test/devir-gecmis-255.test.mjs:142` (P23; "Kapatılacak Fatura'da seçilemez", [] → [30000], test adı da). Bu satır kullanıcı kararı değil, 2.5.5'in teknik sınırıydı.
  Üç işin farkıyla kopyada 25 komşu dosya koşuldu: 24'ü yeşil, biri yukarıdaki P23 satırı (`test-*.txt`). Kod ajanı ayrıca: mutabakat ve güvenilirlik testleri (ders 60), devir-yenile-surum-255, ikiz-geri-alma-257, e2e senaryo-d5t2-yenile ve senaryo-d5t2-v251.
- ÇELİŞKİ DENETİMİ: S-256-1 = A (2.5.6-IS-LISTESI.md:291, :343; Açık Faturalar satış ve alışı ayrı gösterir), S-KTAH-1 = A, S-KD3AF-1 = A, S-255-38 = A, S-KD3-3 = a (devirli = devirsiz), S-K4B2-4 = A (Gecikmiş net; dokunulmaz), S-MSUX-1 = A (0,00 kalem), S-255-44 = A (künye belgenin kendi yılı), S-YEN-1 = A. Aykırı karar yok; hepsi aynı yönde.
- DOSYALAR: server/lib/devir/open-items.mjs, server/lib/integrity.mjs, server/routes/invoices.mjs, accounts.mjs, cheques.mjs · yeni test, test/devir-gecmis-255.test.mjs · kılavuz: "Kapatılacak Fatura: geçen yılın açık faturaları…" satırı doğru kalır.
- BOYUT VE RİSK: orta; para çekirdeğinin girişi (borç sırası formülü değişmez, bağ yolu değişir). 4 ile aynı ajana. accounts.mjs / invoices.mjs / cheques.mjs'ye dokunan öbür işlerle aynı dalgaya konmaz.
- SONUÇ: YAPILIR.

### 4) İkinci devirden sonra Açık Faturalar'da görünmeyen küçük belge (S8)
- BUGÜN (koşuldu: `is4.mjs`, `is4.txt`, T6): Borç Yaz 300, alış 300, satış 50, alıştan 50 iade; 2027'de 250 tahsilat, 250 ödeme. Mayıs 2027'de 25.11.2026 tarihli satış 50 açık (iki dosyada da). Ocak 2028'deki ikinci devirden sonra devirsizde 50 açık, devirlide satır yok. Bakiye 100 ve Gecikmiş 100 ikisinde de aynı.
  Notun ikinci örneği (T104-14) yazılan adımlarla ÜRETİLEMEDİ (iade 50 iki dosyada da görünüyor; notta günler yazılı değil). SIKLIK: seyrek (480 caride 2; benim 240 iadeli carimde fark 0). En erken Ocak 2028'de yaşanır. KAYIP: unutulmuş 50'lik fatura.
- NEDEN VE YERİ: devir, geçmişin o caride gerekip gerekmediğini iki yolu karşılaştırarak işaretler (`server/lib/devir/history.mjs:684` writeHistory). Karşılaştırılan belgeler yalnız SATIRI YAZILMIŞ olanlardır (:750 `documents`). Satırı yazılmamış ama açık duran belge karşılaştırmaya girmez, işaret "-" kalır, geçmiş okunmaz.
- ÇÖZÜM (kopyada tuttu): `documents` kümesine geçmişteki belgeler de girer: `new Set([...documentRowIds(history), …bugünkü liste])`. Tek satır. Böyle cari "+" (her zaman okunur) işaretlenir. Bakiye ve borç sırası formülü değişmez.
- AYNI KODU KULLANAN YOLLAR: devir ve Devri Yenile (writeHistory), geçmişi okuyan her ekran (historyNeeds: Açık Faturalar, cari kartı, taksit, Gecikmiş, WhatsApp tutarı, mobil özet).
- NASIL BOZULUR?: işaret gereksiz yere çoğalırsa hız (ölçüldü: 60 caride "+" 16 → 24 ve 14 → 24; artanların hepsinde netleşme işareti `n` zaten vardı, geçmişleri bugün de okunuyor) · ilk devirde sayı değişmemeli · düzeltmesiz Devri Yenile · şüpheli cari · 'Yalnız Bakiye'.
- TESTLER: `test/devir-ikinci-yil-257.test.mjs`'e T6 hücresi (acik ["satış 50"], bakiye 100). Hangi yanlış kod geçerdi? Yalnız ilk devrin işaretine bakan → T6 kırmızı kalır; herkese "+" koyan → devir-gecmis-255 P38 kırmızı. Komşular: devir-gecmis-255 (kopyada P38 yeşil; tek kırmızı 3. işin P23 satırı), devir-gecmis-hiz-257 4, devir-gecmis-rastgele-255 8 (fark 0), devir-ikinci-yil-255.
- ÇELİŞKİ DENETİMİ: S-KD3-3 = a, S-256-1 = A, S-255-44 = A; 2.5.7-IS-LISTESI.md:235 (S8 "2.5.8'e"). Aykırı karar yok.
- DOSYALAR: server/lib/devir/history.mjs · test/devir-ikinci-yil-257.test.mjs.
- BOYUT VE RİSK: küçük; para çekirdeğinin okuma koşulu. 3 ile aynı ajana, 3'ten ÖNCE (listesi 3'ün rastgele ikizinin ön koşulu).
- SONUÇ: YAPILIR.

### 5) Atlanan KDV mahsubu sonradan yapılamıyor (S10 ucu)
- BUGÜN (koşuldu: `is5.mjs`, `is5b.mjs`): sonradan DOĞRUDAN yapılamıyor, ama program yolu söylüyor ve yol her durumda sonuna kadar yürüyor:
  | Durum | Programın dediği | Yol ve sonuç |
  |---|---|---|
  | Kasım atlandı, Aralık yapıldı | "Sonraki ay(lar) mahsup edilmiş (Aralık 2026); önceki aya mahsup yapılamaz. Önce sonraki mahsupları (en yeniden başlayarak) geri alın." | Aralık'ı geri al → Kasım → Aralık: 391 kalanı −200 → 0, 360'ta 600 |
  | Aynısı, Aralık'ın vergisi ödenmiş (Kasım'da 200 devreden) | aynı | aynı yol; ödenecek 400 → 200, fazla ödenen 200 360'ta alacak kalır, Mutabakat yeşil |
  | Aralık atlandı, Ocak yapıldı | aynı cümle; devir ön izlemesi de durur, geri alınacak ayı ve düğmeyi yazar | Ocak'ı geri al → Aralık → Ocak: 391 kalanı 0 |
  | Aynısı, 31.12 kilitli | ikinci neden: "Aralık 2026 kapanmış dönemde (31.12.2026 ve öncesi); mahsup fişi yazılamaz." | kilit kaldırılınca aynı yol |
  | 2026 devredildi, 2025 Aralık atlanmıştı | "Aralık 2025 devredilmiş yılda (…); mahsup fişi bu dosyada yazılamaz. … Yönetim › Yıl Sonu Devri'nde Devri Yenile'yi kullanın. // … KDV hareketi (391 / 191) ve devreden KDV yok; mahsup edilecek tutar yok." | oturumda Aralık ve Kasım 2026 geri, 2025 Aralık, Kasım, Aralık → Bitir "done"; 391 −600 → 0. Ocak 2027 mahsubu yapılmışken de geçti |
  | Devirden sonra Ocak atlandı, Şubat yapıldı | ilk cümle | geri al → sırayla: 391 kalanı 0 |
  Devredilen yılın atlanmış ayıyla devir zaten yapılamaz. SIKLIK: bazen. KAYIP: birkaç dakikalık geri al / yeniden yap; sayı yanlışı yok.
- NEDEN VE YERİ: `server/routes/tax.mjs:312` (sonraki ay), `:317` (devredilmiş yıl), `:318` (kilit), `:487` (geri alma sırası). Devreden KDV sonraki ayın mahsubuna girdiği için sıra zorunludur.
- ÇÖZÜM: yok. Araya mahsup yazan bir yol, sonraki fişlerin devredenini bozar; sonrakileri kendiliğinden geri alıp yeniden yapan düğme istenmedi ve ödenmiş vergide sayıyı habersiz değiştirirdi.
- AYNI KODU KULLANAN YOLLAR: Sırayla Mahsup Et, KDV Özeti, devir ön denetimi, fatura iptalinin iletisi (invoices.mjs closedVatMonths).
- NASIL BOZULUR?: değişiklik yok. TESTLER: yeni test gerekmez; var olan: iptal-kapali-257, iptal-kapali-devir-257, devir-kta-is9-mahsup, devir-ktb-sirayla-mahsup.
- ÇELİŞKİ DENETİMİ: S-D4A8-2 = B + C (GECMIS-KARARLAR.md:4224: yalnız devredilen yılın ayları durdurur, önceki yıllar uyarır; toplu sırayla mahsup düğmesi), S-255-1 = A ve S3 (2.5.7-IS-LISTESI.md:214-216), S10'un yanıtı (:240). Araya mahsup yazmak bunların dayandığı sıra kuralına aykırı olurdu. Kılavuz sırayı söylüyor ("Ayları en eskiden başlayarak sırayla mahsup edin").
- DOSYALAR: yok. BOYUT VE RİSK: yok.
- SONUÇ: ÇIKSIN — "yapılamıyor" sözü yanlıştı; altı durumun altısında da bugünkü ekranla yapıldı.

### 7) Yıl kilitliyken elle değişen fiyattan sonra devredilen arşivin stok değeri
- BUGÜN (koşuldu: `is7.mjs`, `is7-asil.txt`): 20 halı, kart 100. Aralık'ta karta yanlışlıkla 1.000 yazılır; Ocak'ta elle 100'e düzeltilip 31.12 kilitlenir, sonra devredilir. Yeni yıl açılışı 2.000 (doğru). Arşivde Stok sayfasının ve Stok Durumu raporunun Stok Değeri 20.000; arşivin Mizan'ı, Bilanço'su ve Gelir Tablosu 2.000'den, doğru.
  Zamda da: Ocak'ta elle ya da Excel'den 130 yazılıp SONRA kilitlenirse açılış 2.600, arşiv Stok Değeri 2.000. Önce kilit sonra fiyat, ya da hiç kilit yoksa fark yok. Başlıktaki "kilitliyken" sözü sırayı ters anlatıyor: fark, fiyat kilitten ÖNCE Ocak'ta değişince çıkıyor.
  SIKLIK: bazen (devirden önce geç kilit koyan ve Ocak'ta fiyat değiştiren ofis). KAYIP: arşivin stok listesi Bilanço'yla tutmaz; yeni yılın hiçbir sayısı yanlış değil.
- NEDEN VE YERİ: plan, kilidin sakladığı fiyatı okur (`server/lib/stock-valuation.mjs:151` cardAt; S236). Arşiv hazırlığı kilidi önce bir gün geri çeker, saklanan kartlar düşer, sonra fiyatı 31 Aralık'ın fiyat geçmişinden yazar (`server/lib/devir/apply.mjs:303` prepareArchive, :319 cutPricesOf).
- ÇÖZÜM (kopyada tuttu): prepareArchive, kilidi geri çekmeden ÖNCE K'yi kapsayan koşunun kartlarını okur (`frozenValuationCards`, from < K ≤ through) ve cutPrices'ın üstüne koyar (hizmet kartları hariç). Hem kart fiyatı hem arşivin devir fiyatı (writeDevirPrices) aynı listeden yazılır.
- AYNI KODU KULLANAN YOLLAR: devir, Devri Yenile (arşiv aynı işlevle kurulur), arşivin Stok sayfası / Stok Durumu / stok değerlemesi, arşivi okuyan yeni yıl kartı (alış iptalinde dönülen fiyat).
- NASIL BOZULUR?: kilit K'den sonraki bir günde · kilit iki kez konmuş (iki koşu) · kilit yok · kilit bitmeden devir · silinmiş ürün · hizmet kartı · fiyatsız kart (S-255-28) · ikinci devir · Devri Yenile (düzeltmesiz / Aralık girişiyle) · eski sürümün arşivi.
  KOŞULAN (`is7-yeni.txt`, `is7b-*.txt`): beş sıranın beşinde arşiv = açılış (2.000 · 2.600 · 2.000 · 2.600 · kilitsiz 20.000 aynen); Devri Yenile düzeltmesiz ve Aralık girişiyle doğru (2.100, 2.700); v2.5.7 ile yapılmış yanlış arşiv yeni kodla Devri Yenile'den sonra düzeliyor (20.000 → 2.000). Yeni yılda yanlış alış iptalinde kart 100 / 130 (değişmedi).
  KOŞULMADI: kilit K'den sonraki günde, silinmiş ürün, hizmet kartı, ikinci devir.
- TESTLER: `test/alis-fiyati-257.test.mjs`'e üç sıra (Aralık yanlış → Ocak elle → kilit; Ocak zam → kilit; kilit → Ocak zam): arşivin Stok Değeri = yeni yıl açılışı = arşiv 153. Hangi yanlış kod geçerdi? Bugünkü kartı arşive yazan → üçüncü sıra 2.600; yalnız donmuş kartı düzeltip Stok sayfasını bırakan → Stok Değeri okunduğu için kırmızı.
  Komşular (kopyada yeşil): alis-fiyati-257 8 + 3 atlanan (git etiketi ister, kod ajanı etiketli ağaçta koşar), devir-d4a6-stok-degeri 9, devir-d3-stok 3, c6h-degerleme-dondurma 2, devir-d4c2-yenile 13. Ayrıca alis-fiyati-ikiz-257, devir-yenile-surum-255.
- ÇELİŞKİ DENETİMİ: S236 = A (kilitten sonra değişen kart kilitli yılı değiştirmez), S-256-2 = A (kilit 31 Aralık'ın fiyatını, elle yazılmışsa onu saklar; 2.5.6-IS-LISTESI.md:302, :345), S-D4B1-1 = A (kilitsiz devir 31 Aralık'ın fiyatı; aynen), S-255-28 = A. Çözüm S-256-2'yi arşive de uygular; aykırı karar yok.
- DOSYALAR: server/lib/devir/apply.mjs · test/alis-fiyati-257.test.mjs.
- BOYUT VE RİSK: küçük; para çekirdeği değil (defter, açılış ve mizan değişmiyor). 3 ve 4 ile aynı ajana verilebilir, onları beklemez.
- SONUÇ: YAPILIR. Devredilmiş arşiv kendiliğinden düzelmez, Devri Yenile düzeltir → BİLİNEN SINIR satırı.

## YENİ BULGULAR (bu işlerin dışı; düzeltilmedi)
1. Devirden sonra iki ESKİ belge birbirine mahsup edilemiyor (`is3c.txt` ESKI, `is3f.txt`): 2026'da 400 satış + 400 alış. Devirsizde Ocak'ta Mahsup Et ikisini kapatır (Açık Faturalar 2 → 0 satır); devirlide eski faturanın kartı yok ("Fatura bulunamadı.") ve iki satır açık kalır. Bakiye doğru. Bugünkü çıkış: Devri Yenile oturumunda Mahsup Et (31.12 tarihiyle) → Bitir; iki satır kapanır (koşuldu). 3. işin çözümü bunu KAPATMAZ (iki kalem arasında mahsup düğmesi yok).
2. Mahsup Et'te geçen yılın Alacak Yaz'ı eksik görünüyor (`is3c.txt` AY, AY2): satış 400 + Alacak Yaz 600; Ocak'ta yeni satışın Mahsup Et'inde devirsiz 600, devirli 200 seçilebilir; satış da 600 ise devirli hiç yok. Belge değil elle yazılan satır olduğu için 3. işe katılmadı.
3. Kilitli dosyada (devir olmadan da) Mahsup Et'ten sonra ekranlar ayrılıyor (`is3l.txt`): 2026'da 400 satış + 400 alış, 31.12 kilitli; 10.01'de 1.000'lik yeni satış eski alışla 400 mahsup edilir. 12.01'de cari kartı Gecikmiş 400 der, Vade Takip'te gecikmiş satır yok, Alacak Yaşlandırma 0 gecikmiş / 1.000 vadesi gelmemiş yazar. Kilitsiz dosyada üçü de 400. Devredilmiş dosyada da aynı (`is3k-asil.txt`: kart 400, Vade Takip 0). Neden aranmadı; mahsubun serbest bıraktığı borç kalemi (`server/lib/obligation-queue.mjs`, `offset-cut` dalı) ilk bakılacak yer. SAYI KURALI'na girer, sorulmalı.
