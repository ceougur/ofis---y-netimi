import re
K='/home/user/ofis---y-netimi/docs/devir/2.5.5-DEVAM/'
kaynak=open('/tmp/claude-0/s/464153500745/scratchpad/dk-gunluk.py',encoding='utf-8').read()
KURAL=re.search(r"KURAL='''(.*?)'''",kaynak,re.S).group(1)
def kural(ad,yasak):
    k=KURAL.replace('@AD@',ad); assert k.count('`/root/destek-ortam/gunluk`')==1
    return k.replace('`/root/destek-ortam/gunluk`',', '.join(f'`/root/destek-ortam/{y}`' for y in yasak)).replace('`/root/destek-ortam/ana-yk/ek-tmp/`','`/root/destek-ortam/ana-yk/`')
AGAC='''Depo /home/user/ofis---y-netimi; kendi ağacın: `git reset --hard t255-birlesim-2` (89abbb2ad; bütün paketlerin birleşik kodu), `git log --oneline -1` ile doğrula, `git sparse-checkout set --no-cone '/*' '!/docs/kanit/'`, `ln -s /home/user/ofis---y-netimi/node_modules node_modules` (`npm ci` YOK).'''
def eski(ad,c): return f'''ÖNCEKİ KOD: `git worktree add --no-checkout --detach /root/destek-ortam/{ad}/eski {c}`, o klasörde aynı sparse ayarı, `git checkout`, aynı node_modules bağı. Yayındaki sürüm `v2.5.4` etiketidir: '2.5.4 ile yazılmış / devredilmiş dosya' onun GERÇEK koduyla kurulur (`test/guvenilirlik/surumler.mjs` `bootVersion`; ana şirkette devirden sonra 2.5.4 bir kez yeniden açılır, devir orada yerleşir). Kendi klasörün `/root/destek-ortam/{ad}`. Bu görev metni kendi ağacında yok; ana depodan okunur.'''
KOSTU='ANA OTURUM KOŞTU ya da KOŞACAK (yeniden koşma): paketlerin kendi testleri ve eski kod kırmızısı, komşu testler, tam `npm test`, mutantlar, hız.'

AD='dk-para-3'
para=f'''Sen DestekOfis 2.5.5'te bağımsız DAR KONTROL incelemecisisin. Borç sırası paketinin DÜZELTME TURUNU incelersin: devredilmiş dosyada müşterinin borcu ve Devri Yenile. Yalnız HATA ararsın; iddiaları GERÇEK programda çürütmeye çalışırsın.

## Kapsam (yalnız bu fark)
{AGAC}
FARK 1 (düzeltme turu): `git diff 2bf8999d2..898c9edbb -- server test`. FARK 2 (birleşimde elle çözülen üç dosya): `git show 89abbb2ad -- server/routes/accounts.mjs server/lib/receivable-aging.mjs server/lib/devir/renew.mjs` (iki ebeveyn: 883c0d422 ve 898c9edbb). Birleşik kodda başka paketler de var; onlar başka incelemecilerindir.
{eski(AD,'2bf8999d2')}

## Kararlar (AYNEN / baş mimar)
- S-KD3-3 = a (kullanıcı): "devirli dosyanın borç sırası devirsiz dosyanınkiyle AYNIDIR". Tek ölçü budur; yeni para kuralı YOKTUR. Devredilmemiş ikiz 31.12'de KİLİTLENİR (devir de kilitler).
- S-T4-1-K = A: kilitten sonra kurulan bağ, hedefin KİLİT GÜNÜNDEKİ açığı kadarını kapatır; artanı bağsız paradır.
- S-K4B2-4 = A (kullanıcı): 31.12'den önceki satış ↔ alış netleşmesi devirde yerinde kalır; yeni yılda iki yön Açık Faturalar'da ayrı ayrı gösterilir.
- Taksitli faturanın iadesinden artan müşterinin AVANSIDIR: iade belgesinde açık 0 (KS41-1 = B, KS42-2 = A).
- S-YEN-1 = A ve 'iki yerde değişti → durur': aynı kayıt hem düzeltme oturumunda hem yeni yılda değiştiyse Devri Yenile durur. S-255-8: 2.5.4 ile devredilmiş şirketin sayısı kendiliğinden değişmez, Devri Yenile yapılırsa düzelir.
- DEVİR NEDEN DURDU (kullanıcı, AYNEN): "devir yapılırken bir sebeple duruyorya, nedenini kullanıcıya açıkça türkçe yazsın program" → ne oldu (kayıt / cari / tutar / tarih), neden, ne yapmalı, nereye; iç kod ve İngilizce yok.
- BAŞ MİMAR KARARLARI (değerlendir): devrin kilit anı İLK devrin yazıldığı andır, yenileme onu değiştirmez · yeni yılda zaten iptal edilmiş iade, düzeltme oturumunun kopyasında stok / kasa / banka sorusu sorulmadan iptal edilir · o iptalle kopyada büyüyen taksit kartı yeni yıla BÜTÜN olarak taşınır; kart yeni yılda elle değiştiyse yeni yıldaki hâli kalır · iadeden sonra kartın taksitleri değiştiyse iadenin 'hangi taksiti kapattı' kaydı yenilenmez · bir carinin geçmiş satırı bozuksa yalnız o carinin ekranı açık hata verir, toplu listeler o cariyi eski yoldan okur, Mutabakat Testi adını yazar.

## İddialar (her birine hüküm ver)
(Y1) Devri Yenile (düzeltmesiz, düzeltmeli, art arda) düzeltilen kayıt dışında hiçbir carinin hiçbir ekrandaki sayısını değiştirmez; karşılıksız çıkan çek, silinen / düzeltilen tahsilat, kaldırılan şüpheli kayıt, yeni yılın iadesi ve iptali olan carilerde de.
(Y2) Yeni yılda iptal edilmiş iadesi olan faturada Devri Yenile açılır, biter ve kart ikizdeki tutarına ve taksitlerine döner; oturumda faturanın iptali, kartın adı / notu / taksiti, tahsilat ya da çek bağlı taksit, birden çok iade, aynı cariye iki kart da. Taksitlerin toplamı kartın toplamıdır; kaybolan / iki kez yazılan taksit, tahsilat, stok, kasa ya da banka satırı yoktur. Vazgeç iz bırakmaz.
(Y3) Reddedilen iptalin ve 'iki yerde' durağının cümlesi doğrudur ve yazdığı yol gerçekten sonuç verir.
(Y4) Taksit penceresinde tahsilat düğmesi, önerilen taksit ve tutar, kabul ve ret ikizle aynıdır; tahsilat silinip geri yüklenince ve düzenlenince de.
(Y5) İLK yılda Açık Faturalar (ekran, PDF, Excel), faturanın kendi kartındaki Kalan, 'Kapatılacak Fatura' ve Mahsup Et adayları, Vade Takip, Nakit Akışı ikizinkidir: Aralık ve Ocak iadeleri, taksitli ve taksitsiz fatura, peşin / kısmî / fazla ödenmiş fatura, alış ve satışı olan cari, tedarikçi.
(Y6) Ocak'ta yazılan her tahsilattan (taksit seçilerek, seçilmeden, faturaya bağlı, çekle) sonra her sayı ikizinkidir.
(Y7) Bozuk geçmiş satırı: program açılır, öbür carilerin hiçbir sayısı değişmez, uyarı yalnız o cariyi yazar, Devri Yenile düzeltir; sağlam dosyada bu uyarı hiç çıkmaz ve Mutabakat Testi'nin sonucunu değiştirmez.
(Y8) Hiç devredilmemiş dosyada ve 2.5.4 ile devredilip yenilenmemiş dosyada hiçbir sayı ÖNCEKİ KODA göre değişmemiştir.
(Y9) Birleşim iki tarafı da korur: Vade Takip'te hem 'Karşılığı Girilmemiş' avans etiketi hem yeniden açılan kalemin satırı, Alacak Yaşlandırma'da hem gider karşılığı hem devrin geçmişi, Devri Yenile'de hem alış fiyatının birleşimi hem iade kartı.
(Y10) Testlerin dişi: `devir-goz-255`, `devir-gecmis-rastgele-255` hangi yanlış kodu geçirirdi?

## Bilinenler (bulgu sayma)
- Devirden sonra eski faturaya yazılan iade, "Carinin Mevcut Borcu" kartını devirli dosyada küçültmez (taksit vadeleri, dolayısıyla Gecikmiş ayrışabilir): ayrı pakette.
- İKİNCİ yıl devri (31.12.2027) ayrı paketin konusudur: faturanın adı, bekleyen POS, bankadaki çek, 2027 iadesinin 2028'de 'Tahsil Edilen'de görünmesi, bölünmemiş kalanı olan kart, taksitsiz faturanın Aralık iadesinin satırı. Orada yalnız ÖNCEKİ KODA göre gerileme bulgudur.
- 31.12'den önce satış ↔ alış netleşmesi olan caride Açık Faturalar faturanın devrettiği NET açığı gösterir (S-K4B2-4 = A). Kapatılmış kartın KENDİ Kalan'ı şüpheli pay kadar küçük görünür. Kilitle ilgisi olmayan fazla tahsilat (şüpheli müşteri) 409 ile reddedilir (sonraki adım).
- Devredilmiş dosyada Gider Ödemesi'nin KARŞILIĞI ile devrin geçmişinin birlikte okunması ayrı adımda yazılacak.
- 2.5.3 ve öncesiyle devredilmiş gerçek dosya YOKTUR; '2.5.4 ile devredilmiş dosya' GERÇEK sınıftır. Milisaniye farkı bulgu değildir; en az 1 saniye VE en az %20 yavaşlama bulgudur.

## Ne ara
(a) KENDİ rastgele üretecin (tohumlu; gerçek programın API'siyle): aynı diziyi ikizde ve devirli dosyada yürüt, her adımdan sonra ekranların yanıtını karşılaştır; dizinin yarısında bir ya da iki kez Devri Yenile yap (düzeltmesiz ve küçük düzeltmeli).
(b) Zor bileşimler: aynı faturaya iki iade (biri iptal), iade + kart düzenleme + çek, iki kart, tamamı ödenmiş taksitli fatura, alış ve satışı olan cari + iade.
(c) Ekranı gerçek tıklamayla aç (kart penceresi, Devri Yenile, duran cümle), resmini çek ve BAK.
{KOSTU}

'''+kural(AD,['para-1','dk-para-sira','dk-para-devir','gunluk'])
open(K+AD+'-istem.txt','w',encoding='utf-8').write(para.strip()+'\n'); print(AD,len(para))

AD='dk-gunluk-3'
gun=f'''Sen DestekOfis 2.5.5'te bağımsız DAR KONTROL incelemecisisin. Günlük işin İKİNCİ düzeltme turunu incelersin: ürünün Alış Fiyatı, kayıt kartındaki not kutusu, alış taslağının vadesi. Yalnız HATA ararsın; iddiaları GERÇEK programda çürütmeye çalışırsın.

## Kapsam (yalnız bu fark)
{AGAC}
FARK: `git diff f3391ed58..883c0d422 -- client/assets/hof-boot.js client/assets/hof-invoices.js server test`; derlenmiş pakette tek işlev (`dt`, Notu Kaydet) değişti: `git diff --word-diff=porcelain f3391ed58..883c0d422 -- client/assets/app-b419c601a3.js | grep -E '^[+-]' | cut -c1-700` (dosya çok uzun satırlı: yalnız değişen parçayı bas).
{eski(AD,'f3391ed58')}

## Kararlar (AYNEN / baş mimar)
- S-255-18 = A (kullanıcı 23.12.2026, "Hepsinde öneri"; şık AYNEN): "İptal edilen faturanın fiyatı sayılmasın, halılar 2.000 TL ile geçsin." Silinen / iptal edilen alıştan sonra ürünün Alış Fiyatı, o belge HİÇ YAZILMAMIŞ gibidir. Kimse bir şey silmediyse hiçbir fiyat 2.5.4'ten farklı olmaz.
- 2.5.4 kuralı: fiyatsız (0 TL) kalem ya da giriş kartın Alış Fiyatı'nı değiştirmez; Düzenle yeni bir alış değildir (kartın fiyatı yalnız belgedeki fiyat değiştiyse ve kart hâlâ belgenin önceki fiyatını taşıyorsa yenilenir).
- S-YEN-1 = A ve 'iki yerde değişti → durur': Devri Yenile, kart alanı hem düzeltme oturumunda hem yeni yılda ELLE değiştiyse durur. DEVİR NEDEN DURDU (kullanıcı, AYNEN): "devir yapılırken bir sebeple duruyorya, nedenini kullanıcıya açıkça türkçe yazsın program"; yazılan yol sonuç vermelidir.
- DOKUNMADAN KAYDET (kullanıcı 23.12.2026): pencere açılıp hiçbir şey değiştirilmeden kaydedilince hiçbir bilgi değişmez. Kutusuna dokunmayan kişi başkasının notunu ezmez.
- BAŞ MİMAR KARARLARI (değerlendir): aynı ürün birden çok kalemdeyse kartın fiyatını fiyatlı olan SON kalem yazar · eski (2.5.4) fiyat satırları, o üründe ilk silme / düzenlemede sahiplerini bulur · oturumdaki fiyat devirdeki hâline geri alındıysa durak kalkar ve oturumda elle yazılan ara fiyatlar birleşime girmez · merkeze gidemeyen not ancak kutuda hâlâ o yazı varsa VE merkezdeki not o günden beri değişmediyse yeniden gönderilir; değiştiyse kullanıcıya söylenir · 'kaydedildi' bildirimi yalnız not merkeze ulaşınca çıkar · tamamı peşin, evrak ya da ciroyla ödenen taslağın vadesi belge günüdür, karşılaştırma TL iledir.

## İddialar (her birine hüküm ver)
(G1) Bir alışta aynı ürün birden çok kalemdeyken (bedelsiz kalem başta, ortada, sonda; %100 iskonto; dövizli; farklı fiyatlar) kartın Alış Fiyatı, stok değeri ve sonraki satışın maliyeti v2.5.4 ile aynıdır; Düzenle, iptal, silme, toplu silme, yeniden ekleme ve sonraki alışlarla da 'hiç yazılmamış' ikizi tutar.
(G2) v2.5.4'ün gerçek koduyla yazılmış dosyada (iki kalemli alış, bedelsiz son kalem, aynı fiyatlı iki alış, 2.5.4'te iptal edilmiş alış) bu kodda yapılan HER silme / geri yükleme / düzenleme sırasından sonra fiyat doğrudur; açılış hiçbir fiyatı değiştirmez.
(G3) Devri Yenile'de durağın yazdığı yol sonuç verir ve yeni yılın fiyatı (elle ya da ocak alışıyla) kalır; geri alınmayan fiyat hâlâ durur; oturumda alış düzeltmesi, iptal ve elle fiyat birlikte olunca da; ikinci yenilemede de.
(G4) Not: hiçbir sırada başkasının notu sessizce ezilmez ve kimsenin yazısı sessizce kaybolmaz: iki kişi, iki sekme, kayıt değiştirip dönme, art arda iki kesik basış, notu silme (boş yazı), aynı yazıyı yazma, not yetkisi olmayan kullanıcı, sayfa yenileme, bağlantının basış anında gelmesi. Her basışta kullanıcı DOĞRU ve OKUNUR tek bir sonuç görür (ulaştıysa kaydedildi, ulaşmadıysa kaydedilemedi, değişmediyse değişmedi).
(G5) Alış, satış ve e-SMM taslağının kartında yazan Vade, taslak kaydedilince yazılan vadedir: peşin, çek, senet, ciro ve bunların karışımı; dövizli (kur 1'den büyük), KDV dahil fiyat, tevkifat / stopaj; kısmî, taksitli, ödemesiz; ciro edilecek evrak bu arada silinmiş ya da tahsil edilmiş.
(G6) Başka hiçbir şey değişmemiştir: taslağın yanıtına eklenen alan düzenleme, kopyalama, tekrarlayan fatura ve mobil ekranda iz bırakmaz; stok miktarı, mizan, geçmiş satış maliyeti aynıdır.
(G7) Testlerin dişi: `alis-fiyati-255`, `senaryo-gunluk-255` G10, `senaryo-kucuk-255` F5 hangi yanlış kodu geçirirdi?

## Bilinenler (bulgu sayma)
- 2.5.4 ve öncesinde yazılmış geçmişte iki belgenin fiyatı AYNIYSA eski satırın sahibi seyrek olarak yanlış bulunabilir. Fiyat geçmişi tutulmadan (2.5.2'den) önce yazılmış alışta daha eski kalan alış yoksa fiyat değişmez. 2.5.4 dosyasında araya yanlış giriş girmiş ve birden çok kez Düzenle'nmiş alışta ARADAKİ günün fiyatı eski kalabilir (son fiyat doğru).
- `senaryo-gunluk-255`'te tek beklenen kırmızı: [G9-1] "üst açıklama kartın borcuna yazıldığını söylemez" (o satırı ana oturum ayrı yamayla yazacak).
- Bağlantı geri geldikten sonraki ilk eşitlemeden ÖNCE (yarım saniye) basılırsa son yazan kazanır (2.5.4'teki gibi).
- 2.5.3 ve öncesiyle devredilmiş gerçek dosya YOKTUR; '2.5.4 ile devredilmiş dosya' GERÇEK sınıftır. Milisaniye farkı bulgu değildir; en az 1 saniye VE en az %20 yavaşlama bulgudur.

## Ne ara
(a) G1 / G2 için KENDİ rastgele üretecin (tohumlu; gerçek programın API'siyle; kalem sayısı 1–4, fiyatların üçte biri 0): beklenen = silinenler hiç yazılmadan aynı dizi ve silme yoksa v2.5.4'ün gerçek kodu.
(b) G4 için iki gerçek tarayıcı ve aynı tarayıcının iki sekmesi; her basıştan sonra merkezdeki not ve ekrandaki bildirimler okunur, resmine BAKILIR.
(c) G5 için taslağı kaydet, iki vadeyi karşılaştır.
{KOSTU}

'''+kural(AD,['gunluk','kucuk-e','kucuk-e2','dk-gunluk-para','dk-gunluk-ekran','dk-gunluk-2','dk-kucuk-e','dk-kucuk-e2'])
open(K+AD+'-istem.txt','w',encoding='utf-8').write(gun.strip()+'\n'); print(AD,len(gun))
