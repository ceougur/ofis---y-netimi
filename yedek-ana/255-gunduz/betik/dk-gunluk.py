# İki bağımsız kontrol metni: gunluk paketinin para / sunucu yarısı ve ekran yarısı.
K='/home/user/ofis---y-netimi/docs/devir/2.5.5-DEVAM/'
KURAL='''## Kurallar
- CLAUDE.md bağlamında yüklü; yeniden okuma. `docs/BAGIMSIZ-DOGRULAMA-PRENSIBI.md` §3 senin kuralların: oku.
- YALNIZ HATA ARARSIN: düzeltme yok, programın / testlerin dosyasına commit yok. Fark öncesinde de aynen var olan davranış bulgu değildir ('SONRAKİ SÜRÜME').
- Bulgu ancak GERÇEK programda betikle üretilip sayıyla / metinle gösterilirse bulgudur; üretilemeyen 'DOĞRULANMADI'. Eski kod AYRI kopyada yan yana koşulur (ders 23).
- BAĞIMSIZLIK: `docs/devir/2.5.5-DEVAM/` altında bu metin DIŞINDAKİLER, `docs/devir/2.5.5-*.md`, `docs/devir/2.5.4-*`, commit iletilerinin gövdesi, `/root/destek-ortam/255-*/`, `/root/destek-ortam/254-hazirlik/`, `/root/destek-ortam/ana-yedek/`, `/root/destek-ortam/guvenlik/`, `/root/destek-ortam/gunluk`, `/root/destek-ortam/ana-yk/ek-tmp/`, öbür ajanların ağaçları ve yedek dalları AÇILMAZ. Farktaki testleri ve `test/fixtures/` yardımcılarını kullanabilirsin ama kanıt sayma: kendi betiğini yaz.
- Koşular `HUKUK_LICENSE_URL=http://127.0.0.1:9 PLAYWRIGHT_BROWSERS_PATH=/root/destek-ortam/pw-1194 TMPDIR=<kendi klasörün>/tmp ONCELIK=4 YER_BEKLE=7000 bash /root/destek-ortam/yuk-yer.sh timeout -k 5 <sn> <komut>`, arka planda (makine ortak ve dolu: aynı anda en çok 2 koşun; yer yoksa kendisi bekler; çıkış 75 = koşu YAPILMADI → yeniden başlat). Tek koşu en çok 5 dakika. Birkaç hücreyi TEK betikte topla. pkill / joker silme yok; tam `npm test` yok. Dosya `mv … /dev/null` ile ATILMAZ (aygıtın yerine geçer): kendi dosyanı tam yoluyla `rm` ile sil.
- Her bölüm biter bitmez rapor taslağını commit et ve YALNIZ kendi yedek dalına gönder: `git push origin HEAD:refs/heads/claude/ajan-255-@AD@` (ağ hatasında 2 / 4 / 8 / 16 sn; zorlama yok). `git add <tam yol>`; `-A` / `-u` yok. Commit sonundaki iki satır CLAUDE.md 'Güvenlik ve süreç'teki gibi; model adı hiçbir yere yazılmaz.
- Kendi arka plan işin sürerken rapor vermeden bitirme. ANA YANIT en geç 60 dakikada; YÜKSEK / ORTA bulduğun an taslağa yazıp gönder.
- SONRAKİ SÜRÜME BIRAK (kullanıcı, AYNEN: "yapılan işlerde döngüye girmeyelim detaylara boğulup, programı yada kullanıcıyı etkileyemem hususları 2.5.1 sürümüne bırakalım").
- KARAR ÇELİŞKİSİ (kullanıcı 23.12.2026, AYNEN: "eskiden verdiğimiz doğru kararlarla yeni kararların çelişmemesine de dikkat edelim."): iddiaların her biri için eski kararları ara (`docs/GECMIS-KARARLAR.md`, `docs/2.*-IS-LISTESI.md` C / D, `docs/BANKA-MODULU-PLAN.md`, `docs/erp/C7B-FATURA-TASARIM.md`, koddaki karar numaraları); aykırı olan varsa kararın metnini AYNEN yaz.

## Rapor (`docs/devir/2.5.5-DEVAM/@AD@-rapor.md`; son iletin özeti, ≤ 35 satır)
İLK SATIR hüküm: 'YÜKSEK / ORTA bulgu VAR ya da YOK'. Her bulgu: önem (YÜKSEK = para, veri, yetki, güvenlik · ORTA = kullanıcının gördüğü yanlış sayı / cümle / açılmayan ekran · DÜŞÜK), hangi iddiaya aykırı, en küçük örnek adım adım, eski ↔ yeni çıktı, dosya:satır, en küçük düzeltme önerisi. Sonra her iddia için tek satır hüküm; karar çelişkisi sonucu; KULLANICIYA SORULMALI (günlük işten örnek + A / B + önerin); SONRAKİ SÜRÜME; DOĞRULANMADI; DENENMEYEN; yedek dalının ucu.
'''
AGAC='''kendi ağacın: `git reset --hard 348032878`, `git log --oneline -1` ile doğrula, `git sparse-checkout set --no-cone '/*' '!/docs/kanit/'`, `ln -s /home/user/ofis---y-netimi/node_modules node_modules` (`npm ci` YOK).
ÖNCEKİ KOD: `git worktree add --no-checkout --detach /root/destek-ortam/@AD@/eski t255-taban`, o klasörde aynı sparse ayarı, `git checkout`, aynı node_modules bağı. Kendi klasörün `/root/destek-ortam/@AD@`. Bu görev metni kendi ağacında yok; ana depodan okunur.'''
KARAR='''- Kullanıcı (23.12.2026): "Önerini uygula, 2.5.5 e bırak, tasnif et ve sıralamasını ve yapacak ajanı, betiğini belirle" · "Hepsinde öneri" · "Sorularına önerilerini uygula. …". Seçilen şıkların metni AYNEN aşağıda.'''

para='''Sen DestekOfis 2.5.5'te bağımsız DAR KONTROL incelemecisisin. `gunluk` paketinin SUNUCU ve PARA yarısını incelersin (ekran yarısı başka bir incelemecide). Yalnız HATA ararsın; iddiaları GERÇEK programda çürütmeye çalışırsın.

## Kapsam (yalnız bu fark)
Depo /home/user/ofis---y-netimi; '''+AGAC+'''
FARK: `git diff t255-taban..348032878 -- server test/bank-post-izinli.json` (`server/routes/{invoices,stock,cheques}.mjs`, `server/lib/bank/money-lines.mjs`, yeni `server/lib/stock-price.mjs`). İstemci dosyaları kapsam dışı.

## Kararlar (AYNEN / baş mimar)
'''+KARAR+'''
- S-255-11 = A: "Miktar, fiyat, tarih ve müşteri aynıysa taksitlere dokunulmasın." (iade kaydı ya da iade faturası düzeltilince)
- S-255-16 = A: "Elle değiştirdiğiniz taksitler kalsın, fark son taksite yazılsın: 300, 300 (25 Ocak), 360. Elle dokunulmamış taksitler bugünkü gibi eşit bölünsün; bu, önceki kararınızla aynı." (tutar azalınca da: 900 → 840'ta 300, 300 (25 Ocak), 240). Dokunulmamış kartta S246 = B ve S249 = A geçerlidir.
- S-255-17 = A: "Kutuda 400 kalsın, altında “Müşterinin borcu 300 TL, 100 TL'yi Mahsup Et ile bu faturadan düşebilirsiniz” yazsın. Taksit kartında da böyle karar vermiştiniz."
- S-255-18 = A: "İptal edilen faturanın fiyatı sayılmasın, halılar 2.000 TL ile geçsin." (faturasız 20 halı 100 TL'den; 28 Aralık'ta yanlışlıkla 1.000 TL'den yazılan alış 5 Ocak'ta iptal; yıl sonu devri).
- BAŞ MİMAR KARARLARI (değerlendir): fiyat geçmişi belge hiç yazılmamış gibi yeniden yürütülür, satır silinmez · düzenleme çakışmasının ölçüsü faturanın ve KENDİ evrakının en yeni değişme anıdır, e-Belge durumu değişmişse de ret verilir · son taksit azalışa yetmezse geriye doğru kesilir · fatura tarihi değişse de elle verilen taksitler kalır (kalan bir vade yeni tarihten önceyse yeni plan) · elle değiştirilmiş kart adı da taşınır.

## İddialar (her birine hüküm ver)
(P1) Bir alış faturası iptal edilir / silinir (tek ya da toplu) ya da Stok › Giriş hareketi silinirse ürünün Alış Fiyatı ve HERHANGİ bir gündeki fiyatı, o belge hiç yazılmamış gibi olur: arada başka alış, aynı alışın iki kez girilmesi, elle fiyat değişikliği, Düzenle ile fiyatı değişen ya da belgeden çıkan ürün, iki kalemde aynı ürün, silme sırası fark etmez. Yıl sonu devrinin stok açılış değeri de buna uyar (iki örnek: 21 Adet 99,10 + yanlış 6 × 971 → açılış 2.081,10; 20 × 100 + yanlış 1 × 1.000 → 2.000,00).
(P2) P1 başka hiçbir şeyi değiştirmez: satışların yazılmış maliyeti, stok miktarı, mizan, kilitli dönem ve kilit izi, Mutabakat Testi. Silinenler'den geri yüklenen fatura 'İptal Edildi' döner ve fiyatı yazmaz; geri yüklenen Stok › Giriş fiyatını (kart hâlâ dönülen fiyattaysa) geri yazar.
(P3) Çek / senedin no, banka ya da vadesi kendi kartından düzeltilince cari ekstresindeki, taksit kartındaki ve banka hareketindeki yazı yeni bilgiyle yazılır; yalnız YAZI değişir (tutar, tarih, sıra, yazılma anı, bakiye, kilit izi aynı); kullanıcının notu ve faturanın eki durur; elle değiştirilmiş yazıya dokunulmaz. Alındı, verildi, ciro, karşılıksız, tahsile verme.
(P4) İadenin (Stok iadesi ya da iade faturası) yalnız açıklaması / numarası düzeltilince taksitler, ödenmiş paylar ve sonraki iptalin sonucu hiç düzeltilmemiş ikiziyle aynı kalır; miktar, fiyat, tarih, cari, ürün ya da peşin geri ödeme değiştiyse önceki kodun sonucu AYNEN.
(P5) Banka özetinde (Genel Bakış, Anlık Durum) POS geçişinin komisyonu ayrıca Çıkış sayılmaz; ters kaydı da. Başka hiçbir satır değişmez (bankalar arası ücret, kredi, faiz, düzeltilmiş fiş); sayılar Banka Bakiye Raporu'yla aynı.
(P6) Taksitli faturanın tutarı düzeltilince: elle değiştirilmiş kart korunur, fark son taksite yazılır / sondan geriye kesilir; dokunulmamış kart eskisi gibi eşit bölünür ama kart no, ad, not, telefon, grup ve kayıt bağı taşınır; cari değişirse hiçbiri taşınmaz. Kartın toplamı = faturanın kalanı, bakiye ve defter = aynı tutarla baştan yazılmış ikiz.
(P7) Mahsup edilmiş faturanın tutarı mahsup toplamının ALTINA düşürülemez ve carisi değiştirilemez (409, cümle tutarları ve yolu söyler); eşit ya da üstü serbest; mahsup yokken hiçbir şey değişmez.
(P8) İki kişi aynı faturayı / taslağı açmışsa ikinci kaydeden 409 alır, birincinin düzeltmesi durur; numara verilmez, evrak ve taksit değişmez. Bağ değişikliği (tahsilat, mahsup, Kapatılacak Fatura) ret nedeni DEĞİLDİR; `updatedAt` göndermeyen istek (toplu kaydetme, eski istemci) eskisi gibi çalışır; Kasa / stok sorusunu onaylayan ikinci istek reddedilmez.
(P9) Tahsilat formuna giden bilgi (`payHint`) yalnız ekrana kart döndüren tekil yanıtlarda, satış yönünde, taksit kartı olmayan, açığı olan belgede ve cari görme yetkisi olan kullanıcıda dolar; sayılar cari kartının bakiyesi ve gerçekten mahsup edilebilecek tutardır; toplu yollar cari defterini belge başına okumaz.

## Bilinenler (bulgu sayma)
- P8: form açıkken başkası Durum Sorgula yaparsa, e-Belge gönderimi başarısız olursa ya da kaydın yanıtı yolda kaybolursa ikinci kayıt da ret alır; kart yeniden açılınca düzelir.
- P1: (1) fiyatı ürün kartından elle yine silinen belgenin fiyatına getirilmiş kart da geri alınır (arada başka alış varsa durur); (2) yanlış alışın üstüne başka alış girildikten sonra yanlış alışın fiyatı yeniden düzeltilip silinirse ara fiyat kalabilir; (3) fiyat geçmişi tutulmadan (2.5.2'den) önce yazılmış alışta daha eski kalan alış yoksa fiyat değişmez; (4) geri yüklenen stok hareketinin fiyatı geri yüklendiği günden sayılır; (5) bu sürümden önce yazılmış, aynı ürünü iki kalemde taşıyan belgede ara fiyat kalabilir.
- P3: önceki sürümde düzeltilmiş çekin eski yazısı kendiliğinden düzelmez. P6: faturada taksit sayısı, ilk vade ya da aralık da değiştirilirse yeni plan kurulur (kullanıcı yeni plan istemiştir).
- Devirden önce yazılmış belge arşivdedir, yeni yılda düzenlenemez. '2.5.4 ile devredilmiş dosya' gerçek bir sınıftır, sınanır; 2.5.3 ve öncesiyle devredilmiş gerçek dosya YOKTUR.
- Faturadan yazılan stok hareketinin birim fiyatı kayıtta iki hanedir (değişmez).

## Ne ara
(a) P1 / P2: kendi modelinle rastgele diziler (GERÇEK sunucuda; en az 150 dizi, faturalı ve faturasız alış, Düzenle, elle fiyat, toplu silme, geri yükleme, kilit) ↔ silinenleri hiç yazılmamış ikiz dosya: kart fiyatı, birkaç gündeki fiyat, devir açılış değeri, mizan.
(b) P6: 900 → 960 → 840 → 900 arka arkaya; üç hanesi yuvarlanan tutar; karttan ödeme alınmış, iade edilmiş, Kartı Kapat görmüş, borç kapsayan kart; kilitli dönem; çekle peşinatlı; iki kart; 2.5.4 ile devredilmiş dosyada yeni yıl faturası. Fatura, kart, cari, defter ve Mutabakat birlikte okunur.
(c) P4: iadeden önce / sonra tahsilat, iki iade, iadesi kilitli dönemde, arşivdeki faturaya iade, sonra iptal ya da Sil.
(d) P3: aynı carinin iki çeki (no'ları biri öbürünün başlangıcı: 12 ve 123), no'su boş çek, uzun banka adı, 300 karakter sınırı, notunda " · " geçen kullanıcı yazısı.
(e) P8: gerçekten aynı anda iki istek; e-Belge taslağı (sahte servis); yarıda kesilen kayıt.
(f) Her işlemden sonra Mutabakat Testi temiz mi; kilitli dönemin izi aynı mı.
(g) TESTLERİN DİŞİ: `test/gunluk-255.test.mjs` hangi yanlış kodu geçirirdi?
ANA OTURUM KOŞACAK / KOŞTU (yeniden koşma): yeni test iki saat diliminde ve eski kodda, komşu testler, gizli kabul, 200 belgelik toplu silmenin hızı.

'''
ekran='''Sen DestekOfis 2.5.5'te bağımsız DAR KONTROL incelemecisisin. `gunluk` paketinin EKRAN yarısını incelersin (sunucu ve para yarısı başka bir incelemecide). Yalnız HATA ararsın; iddiaları GERÇEK programda, gerçek tarayıcıda çürütmeye çalışırsın.

## Kapsam (yalnız bu fark)
Depo /home/user/ofis---y-netimi; '''+AGAC+'''
FARK: `git diff t255-taban..348032878 -- client server/routes/stock.mjs` (`client/assets/{hof-invoices,hof-bank,hof-stock}.js`; stock.mjs'te yalnız birim fiyatın yazılışı). Öbür sunucu dosyaları kapsam dışı ama yanıtlarını kullanırsın.

## Kararlar (AYNEN / baş mimar)
'''+KARAR+'''
- S-255-17 = A: "Kutuda 400 kalsın, altında “Müşterinin borcu 300 TL, 100 TL'yi Mahsup Et ile bu faturadan düşebilirsiniz” yazsın. Taksit kartında da böyle karar vermiştiniz."
- BAŞ MİMAR KARARLARI (değerlendir): programın doldurduğu vade ve 'İlk Vade' fatura tarihini izler, elle yazılan durur · açılıştan önceki tarihte cümle yolun yönüne göre 'ödeme' / 'tahsilat' der ve sunucunun GERÇEKTEN yapacağını söyler · reddedilen kayıtta form kapanmaz, yazılanlar durur.

## İddialar (her birine hüküm ver)
(E1) Fatura kartı › + Tahsilat Ekle'de POS seçilince cari formundaki ile AYNI kutular çıkar (POS, POS Taksit Sayısı, Provizyon No, son 4 hane, önizleme); seçilen POS, taksit ve komisyon kayda gider. Aynı form Takvim'den, zilden ve serbest meslek makbuzundan açılınca da öyle. Nakit, havale, alışta kredi kartı, Çek / Senet yolu eskisi gibi.
(E2) Kutunun tutarı faturanın açığıdır (değişmez); müşterinin borcu bundan küçükse tek cümle görünür ("Müşterinin borcu …, …'yi Mahsup Et ile bu faturadan düşebilirsiniz." / borç yoksa "Müşterinin borcu yok, …"), yol değişince de durur; alışta, taksitli faturada ve fark yokken yoktur.
(E3) Aynı faturayı ya da taslağı iki kişi açarsa ikinci kaydeden formdaki hata yerinde "Bu fatura siz bakarken değişti. Kartı yenileyip yeniden deneyin." görür, form kapanmaz, yazdıkları durur; kartı yeniden açıp kaydedebilir. Tek kişi art arda kaydettiğinde, Kasa / stok sorusunu onayladığında, taslağı kaydedip hemen kestiğinde bu ret ÇIKMAZ.
(E4) Programın koyduğu Vade Tarihi fatura tarihini ve seçilen carinin vade gününü izler (cari → ayarlardaki varsayılan → boş); elle yazılan, kayıtlı faturadan ve kayıtlı taslaktan gelen vade durur. 'İlk Vade' de öyle.
(E5) Seçilen tarih hesabın / kartın açılışından önceyse hesabın yanında tek cümle görünür ve doğruyu söyler: hesapsız yazılacaksa "…; Banka › Hesabı Atanmamış Eski Hareketler'de görünür.", kayıt reddedilecekse "…; listeden “Hesapsız (Açılıştan Önce)” seçin." ya da "…; tarihi düzeltin.". Açılış günü ve sonrasında eski satır döner. Banka görme yetkisi olmayan kullanıcı da cümleyi görür. Fatura formunun peşin satırında da öyle.
(E6) Birim fiyat fatura kartında, gelen belge ön izlemesinde, stok listesi ve kartında, stok kartı PDF'inde ve stok Excel'inde en az iki, en çok dört hane yazılır (₺0,0745); tutar ve toplamlar iki hane.
(E7) Taslak kartı girilen ödemeyi söyler ("Taslakta girilen ödeme: Nakit 500,00 TL · 1 senet 700,00 TL (vade 10.01.2027). Kaydedilince işlenir."), Vade satırı dolar; boş taslakta eski cümle. 'N iade' iptal edilen iadeyi saymaz. Vadesi boş çek / senet satırı onay sorusundan ÖNCE cümleyle söylenir, odak o kutuya gider; taslak vadesiz de kaydedilir.
(E8) Bunların hiçbiri başka formu bozmaz: cari tahsilat / ödeme, taksit tahsilatı, çek ödeme, Kasa, stok girişi / çıkışı, faturayı dokunmadan kaydetme.

## Bilinenler (bulgu sayma)
- Cari formunun ÜST açıklaması ("… kartın borcuna yazılır") açılıştan önceki tarihte de eski cümleyi söyler: tek satırlık düzeltmesi ana oturumda (`hof-accounts.js`, başka paketin dosyası). Çek / Senet yolunda tarih ve not yeni pencereye taşınmaz: alan taraf başka pakettedir.
- Stok Durumu listesinin PDF'inde ve fatura Excel'inin Kalemler sayfasında birim fiyat iki hane kaldı (ana oturum düzeltecek). Faturadan yazılan stok hareketinin birim fiyatı kayıtta iki hanedir.
- Kayıtlı taslağın vadesi, taslak yeniden açılınca tarihi izlemez. Form açıkken başkası Durum Sorgula yaparsa ya da kaydın yanıtı yolda kaybolursa ret yine çıkar.
- Telefonda fatura kartının sağ üstündeki toplam ekranın dışına taşar (önce de böyleydi).

## Ne ara
(a) Her iddiayı GERÇEK tıklama ve klavyeyle yürü (yazma gecikmesi ~25 ms, Tab ile geçiş, Enter ile kaydetme), 1360 × 900 ve 390 × 844; ekran görüntüsüne BAK: yeni cümle ve kutular komşusuyla aynı yazı, punto, yükseklik (ders 57), taşma ve üst üste binme yok.
(b) E1: tek POS, iki POS, pasif POS, oran satırı eksik taksit sayısı; form açıkken yol değiştir (POS → Nakit → POS → Havale); tutar değişince önizleme; kaydettikten sonra veri tabanındaki satırı oku.
(c) E4: tarihi yazarken yarım kalan tarih; tarih kutusunu boşaltma; cari değiştir, sonra geri; peşin → açık → taksitli → açık; Kopyala; Düzenle'de tarih değiştir; iade ve alış; vadeyi elle yazıp sonra silme.
(d) E5: iki kart / iki banka, varsayılanı olan ve olmayan; yalnız satış ya da yalnız cari yetkisi olan kullanıcı; tarih, yol, hesap sırayla değişince cümlenin gelmesi ve gitmesi; sonsuz yenilenme ya da titreme; kaydın gerçekten cümlenin dediği yere yazılması.
(e) E3: iki ayrı tarayıcı oturumu; ret sonrası ikinci kez kaydet; Esc ve odak.
(f) TESTLERİN DİŞİ: `test/e2e/senaryo-gunluk-255.mjs` hangi yanlış kodu geçirirdi?
ANA OTURUM KOŞACAK / KOŞTU (yeniden koşma): yeni ekran senaryosu, dokunmadan kaydet taramaları, banka / POS / fatura ekran senaryoları, gizli kabul.

'''
for ad,govde in (('dk-gunluk-para',para),('dk-gunluk-ekran',ekran)):
    t=(govde+KURAL).replace('@AD@',ad)
    assert '@' not in t.replace('@AD@','') , 'yer tutucu'
    open(K+ad+'-istem.txt','w',encoding='utf-8',newline='').write(t)
    print(ad,len(t),t.count('\n'))
