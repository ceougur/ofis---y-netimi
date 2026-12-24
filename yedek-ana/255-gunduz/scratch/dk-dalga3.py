import re
K='/home/user/ofis---y-netimi/docs/devir/2.5.5-DEVAM/'
kaynak=open('/tmp/claude-0/s/464153500745/scratchpad/dk-gunluk.py',encoding='utf-8').read()
KURAL=re.search(r"KURAL='''(.*?)'''",kaynak,re.S).group(1)
AD='dk-gunluk-2'
YASAK='`/root/destek-ortam/gunluk`, `/root/destek-ortam/kucuk-e`, `/root/destek-ortam/kucuk-e2`, `/root/destek-ortam/dk-gunluk-para`, `/root/destek-ortam/dk-gunluk-ekran`, `/root/destek-ortam/dk-kucuk-e`, `/root/destek-ortam/dk-kucuk-e2`'
k=KURAL.replace('@AD@',AD)
assert k.count('`/root/destek-ortam/gunluk`')==1
k=k.replace('`/root/destek-ortam/gunluk`',YASAK)
metin=f'''Sen DestekOfis 2.5.5'te bağımsız DAR KONTROL incelemecisisin. İki küçük düzeltme turunu incelersin: (1) silinen / iptal edilen alışın fiyatı ile dört küçük fatura ve banka düzeltmesi, (2) müvekkil notunun yeniden gönderilmesi ve görevde Kayda Git. Yalnız HATA ararsın; iddiaları GERÇEK programda çürütmeye çalışırsın.

## Kapsam (yalnız bu iki fark)
Depo /home/user/ofis---y-netimi; kendi ağacın: `git reset --hard t255-fatura` (iki düzeltmenin de içinde olduğu birleşik kod), `git log --oneline -1` ile doğrula, `git sparse-checkout set --no-cone '/*' '!/docs/kanit/'`, `ln -s /home/user/ofis---y-netimi/node_modules node_modules` (`npm ci` YOK).
FARK 1: `git diff 2714df1aa..eded8bbdf -- client server test`. FARK 2: `git diff 0856c9717..ad1dbef87 -- client test`; derlenmiş pakette tek koşul değişti: `git diff --word-diff=porcelain 0856c9717..ad1dbef87 -- client/assets/app-b419c601a3.js | grep -E '^[+-]' | cut -c1-500` (dosya çok uzun satırlı: yalnız değişen parçayı bas). Birleşik kodda başka paketler de var; onlar başka incelemecilerindir.
ÖNCEKİ KOD: yayındaki sürüm `v2.5.4` etiketidir: `git worktree add --no-checkout --detach /root/destek-ortam/{AD}/eski v2.5.4`, o klasörde aynı sparse ayarı, `git checkout`, aynı node_modules bağı. '2.5.4 ile yazılmış / devredilmiş dosya' onun GERÇEK koduyla kurulur (`test/guvenilirlik/surumler.mjs` `bootVersion`; ana şirkette devirden sonra 2.5.4 bir kez yeniden açılır, devir orada yerleşir). Kendi klasörün `/root/destek-ortam/{AD}`. Bu görev metni kendi ağacında yok; ana depodan okunur.

## Kararlar (AYNEN / baş mimar)
- S-255-18 = A (kullanıcı 23.12.2026, "Hepsinde öneri"; şık AYNEN): "İptal edilen faturanın fiyatı sayılmasın, halılar 2.000 TL ile geçsin." (faturasız 20 halı 100 TL'den; 28 Aralık'ta yanlışlıkla 1.000 TL'den yazılan alış 5 Ocak'ta iptal; yıl sonu devri).
- S-D4B1-1 = A (kullanıcı 03.12.2026): faturasız girişli ürün yıl sonunda 31.12'deki KART FİYATIYLA değerlenir. 2.5.4 kuralı: Düzenle yeni bir alış değildir — kartın Alış Fiyatı yalnız belgedeki fiyat değiştiyse ve kart hâlâ belgenin önceki fiyatını taşıyorsa yenilenir.
- S-YEN-1 = A ve 'iki yerde değişti → durur': Devri Yenile, aynı kart alanı hem düzeltme oturumunda hem yeni yılda ELLE değiştiyse durur.
- DOKUNMADAN KAYDET (kullanıcı 23.12.2026): düzenleme penceresi açılıp hiçbir şey değiştirilmeden kaydedilince hiçbir bilgi değişmez.
- DEVİR NEDEN DURDU (kullanıcı, AYNEN): "devir yapılırken bir sebeple duruyorya, nedenini kullanıcıya açıkça türkçe yazsın program".
- Kalıcı ürün kararı: Kayda Git başka sayfadaki kaydı açar; pasif düğmenin nedeni görünür yazıdır.
- BAŞ MİMAR KARARLARI (değerlendir): her alış fiyat geçmişine KENDİ satırını yazar (sahibi, fiyatı, Düzenle'de önceki fiyatı); alış silinince satırı çıkar, kalanlar baştan yürütülür, sonuç 'belge hiç yazılmamış' ikizidir · Devri Yenile iki dosyanın geçmişini yazılış sırasıyla birleştirir, yeni yılda alınmış ürün oturumdaki iptali DURDURMAZ · eski sürümün sahipsiz satırının sahibi denetim izinden bulunur · fiyatsız ya da ürün yetkisi olmayan kullanıcının girişi karta geçmez · Dosya No açık sayfada birden çok satırdaysa görevde Kayda Git çizilmez · merkeze ulaşmamış not, kutu değişmeden yeniden basılınca da gönderilir.

## İddialar (her birine hüküm ver)
(K1) İKİZ: hangi sırayla hangi işlem yapılırsa yapılsın, iptal edilen / silinen alışlardan sonra ürünün Alış Fiyatı, stok değeri, SONRAKİ satışların maliyeti ve HER günün sonundaki fiyat, o belgeler hiç yazılmamış ikiziyle aynıdır. Alfabe kullanıcının yapabildiği HER şey: alış faturası (iskontolu, dövizli, aynı ürün iki kalemde, ileri / geri tarihli), Stok › Giriş (fiyatlı, fiyatsız), Düzenle (fiyat, miktar, ürün çıkar / ekle, cari), Stok hareketini Düzelt, ürün kartından ve Excel'den elle fiyat, alıştan iade, tek ve toplu iptal / silme, Silinenler'den geri yükleme, ürünün silinip geri yüklenmesi, yeni ürün faturayla açılınca.
(K2) KİMSE BİR ŞEY SİLMEDİYSE (belgeden ürün çıkarmak da silmektir) hiçbir şey değişmemiştir: aynı işlem dizisi v2.5.4'ün gerçek kodunda ve bu kodda her adımdan sonra aynı Alış Fiyatı, stok değeri ve yıl sonu açılışı verir.
(K3) v2.5.4 ile yazılmış dosya bu kodda açılıp eski alış iptal edilince de K1 geçerlidir (Bilinenler (1) dışında); açılışın kendisi hiçbir fiyatı değiştirmez.
(K4) YIL SONU: 31.12'deki stok açılış değeri K1'in ikizinindir (iki örnek: 21 Adet 99,10 + yanlış 6 × 971 → açılış 2.081,10; 20 × 100 fiyatsız Giriş'li ürün + yanlış 1 × 1.000 → 2.000,00); iptal Ocak'ta, Aralık'ta, devirden önce ve sonra.
(K5) DEVRİ YENİLE: oturumda düzeltilen / iptal edilen eski alış, ocakta aynı ürün alınmış olsa da Yenile'yi durdurmaz; sonunda kart fiyatı ve açılış, her şeyin tek dosyada yazıldığı ikizinkidir; sonra ocak alışı da iptal edilince yine. Oturumda VE yeni yılda ELLE fiyat verilmişse durur, cümle ürünün adını yazar ve yazdığı yol sonuç verir. Vazgeç denince iz kalmaz; ikinci kez yenileme aynı sonucu verir.
(K6) Başka hiçbir şey değişmez: stok miktarı, geçmiş satışların maliyeti, mizan, kilitli dönem ve kilit izi, Mutabakat Testi, Şirket Verisini Sıfırla, yedekten geri yükleme, 002 şirketi; açık duran ürün kartı fiyat değişince eski fiyatla kaydedilemez.
(K7) Düzenle'de EDM beklenirken faturanın kendi çeki kendi kartından değişirse fatura kaydı 409 alır, çekin düzeltmesi durur; olağan Düzenle, Kasa / stok sorusunun onayı ve aynı kullanıcının ardışık kayıtları reddedilmez.
(K8) Kredi Kartına İade formunda açılış gününden önceki tarihte cümle tarihi düzeltmeyi söyler ve gerçekten kaydedilemez; öbür banka formlarının cümleleri değişmemiştir. Tamamı peşin / evrakla ödenen taslağın Vade'si belge günüdür ve kaydedilince de odur; kısmen ödenen, taksitli ve ödemesiz taslakta eskisi gibi. Kuruş altı birim fiyat stok listesi PDF'inde, fatura Excel'inin Kalemler sayfasında ve Stok formunun yardım yazısında dört haneye kadar yazılır; toplamlar değişmez.
(K9) Müvekkil notu: bağlantı kesikken basılan Notu Kaydet, bağlantı gelince aynı yazıyla yeniden basılınca merkeze yazılır; başarılı yazımdan sonra yeniden basmak kayıt doğurmaz; başkasının sonradan yazdığı not ezilmez; iki kayıt arasında geçiş, sayfa yenileme, not silme ve iki sekmede de.
(K10) Görevde Kayda Git: çok sekmeli Excel'de, tek sekmede, iki çalışma sayfasında, silinmiş kayıtta ve boş Dosya No'da yanlış kaydı hiç açmaz; tek ve kesin kayıtta her zaman vardır ve doğru kartı açar.
(K11) Testlerin dişi: `alis-fiyati-255`, `gunluk-255` ve değişen ekran senaryoları hangi yanlış kodu geçirirdi?

## Bilinenler (bulgu sayma)
- (1) 2.5.4 ve öncesinde yazılmış geçmişte iki belgenin fiyatı AYNIYSA eski satırın sahibi seyrek olarak yanlış bulunabilir. (2) Fiyat geçmişi tutulmadan (2.5.2'den) önce yazılmış alışta daha eski kalan alış yoksa fiyat değişmez.
- `senaryo-gunluk-255`'te tek beklenen kırmızı: [G9-1] "üst açıklama kartın borcuna yazıldığını söylemez" (o satırı ana oturum ayrı yamayla yazacak).
- Silinmiş çalışma sayfasındaki numaraya verilmiş görev, açık sayfada aynı numara varsa onu açar (görev sayfasını saklamaz; sonraki sürüm). Aynı faturayı iki kişinin düzenlemesinde: form açıkken Durum Sorgula yapılırsa ya da yanıt yolda kaybolursa ikinci kayıt da ret alır.
- Bankada duran çek ikinci yıl devrini durdurur (ayrı pakette düzeltilecek): ikinci devri böyle çeksiz kur.
- 2.5.3 ve öncesiyle devredilmiş gerçek dosya YOKTUR; '2.5.4 ile devredilmiş dosya' GERÇEK sınıftır. Milisaniye farkı bulgu değildir; en az 1 saniye VE en az %20 yavaşlama bulgudur (200 belgelik toplu silme dahil).

## Ne ara
(a) K1 ve K2 için KENDİ rastgele üretecini yaz (tohumlu, gerçek programın API'siyle; en az 150 dizi, birden çok ürün); beklenen = silinenler hiç yazılmadan aynı dizi. Yalnız fiyatı değil stok değerini, satış maliyetini ve 31.12 fiyatını da karşılaştır.
(b) Aynı ürün aynı faturada iki kalemde ve Düzenle ile biri çıkarılınca; Düzenle ile aynı ürün çıkarılıp sonra yeniden eklenince; belge silinip Silinenler'den dönünce ve dönen belge yeniden silinince.
(c) Aynı milisaniyede / aynı anda iki istek; kullanıcı yetkileri farklı iki kişi (biri ürün yetkisiz).
(d) Ekranları gerçek tıklama ve klavyeyle aç, resmini çek ve BAK.
ANA OTURUM KOŞTU ya da KOŞACAK (yeniden koşma): paketin kendi testleri iki saat diliminde ve eski kodda, mutantlar, devir komşuları, gizli kabul hücreleri, hız.

'''+k
open(K+AD+'-istem.txt','w',encoding='utf-8').write(metin.strip()+'\n')
print(len(metin))
