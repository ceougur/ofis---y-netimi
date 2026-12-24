import re,sys
K='/home/user/ofis---y-netimi/docs/devir/2.5.5-DEVAM/'
UC=sys.argv[1]
kaynak=open('/tmp/claude-0/s/464153500745/scratchpad/dk-gunluk.py',encoding='utf-8').read()
KURAL=re.search(r"KURAL='''(.*?)'''",kaynak,re.S).group(1)
AD='dk-go-3'; yasak=['go-sunucu','go-ekran','dk-go-ekran','dk-go-hesap']
k=KURAL.replace('@AD@',AD); assert k.count('`/root/destek-ortam/gunluk`')==1
kural=k.replace('`/root/destek-ortam/gunluk`',', '.join(f'`/root/destek-ortam/{y}`' for y in yasak)).replace('`/root/destek-ortam/ana-yk/ek-tmp/`','`/root/destek-ortam/ana-yk/`')
ist=open(K+'dk-go-ekran-istem.txt',encoding='utf-8').read()
kararlar=ist[ist.index('Kullanıcı (02.12.2026'):ist.index('- Ayrıca bu pakette: çek / senet penceresi')]
bilinen=ist[ist.index('- Aynı gün içinde sıra: açık borç'):ist.index('- Bilgi satırındaki açık borç form')]
metin=f'''Sen DestekOfis 2.5.5'te bağımsız DAR KONTROL incelemecisisin. Gider Ödemesi paketinin DÜZELTME TURUNU incelersin: Ödeme formundaki kutu ve bilgi satırları, silme sorusu, bildirimler, toplu Karşılığını Yaz penceresi. Yalnız HATA ararsın; iddiaları GERÇEK programda çürütmeye çalışırsın.

## Kapsam (yalnız bu fark)
Depo /home/user/ofis---y-netimi; kendi ağacın: `git reset --hard {UC}`, `git log --oneline -1` ile doğrula, `git sparse-checkout set --no-cone '/*' '!/docs/kanit/'`, `ln -s /home/user/ofis---y-netimi/node_modules node_modules` (`npm ci` YOK).
FARK: `git diff 89abbb2ad..{UC} -- client server test` (küçük: iki istemci dosyası, sunucuda bir cümle, testler). Birleşik kodda başka paketler de var; onlar başka incelemecilerindir.
ÖNCEKİ KOD: `git worktree add --no-checkout --detach /root/destek-ortam/{AD}/eski 89abbb2ad`, o klasörde aynı sparse ayarı, `git checkout`, aynı node_modules bağı. Yayındaki sürüm `v2.5.4` etiketidir: '2.5.4 ile devredilmiş dosya' onun GERÇEK koduyla kurulur (`test/guvenilirlik/surumler.mjs` `bootVersion`; ana şirkette devirden sonra 2.5.4 bir kez yeniden açılır, devir orada yerleşir). Kendi klasörün `/root/destek-ortam/{AD}`. Bu görev metni kendi ağacında yok; ana depodan okunur.

## Kararlar (AYNEN / baş mimar)
- KUTUNUN GÖRÜNÜRLÜĞÜ (kullanıcı 28.11.2026, "önerin uygun"; onaylı madde AYNEN): "yalnız carinin bizim borcumuz olan açık kalemi yoksa ya da tutar onu aşıyorsa (aşan kısım için) görünür; gerçek avans için işaretsiz bırakılabilir". Önceki kod kutuyu borcu aşmayan ödemede de gösteriyordu; bu tur ona döndü.
{kararlar.rstrip()}
- Bu turun BAŞ MİMAR KARARLARI (değerlendir): görünürlük yalnız YENİ ödemede ölçülür (Düzelt'te ve telefonda kutu önceki gibi) · açık borç okunana dek bilinen son borca (ilkinde carinin alacağına) bakılır; okunamazsa kutu görünür · "hep işaretli gelsin" açık caride tutar yazılmışsa yanıt beklenmeden kutu görünür · gizli kutunun hiçbir değeri gönderilmez, carinin varsayılanı değişmez · kutu işaretsiz kaydedilince 'hep işaretli' kapanır (onaylı metin) · Düzelt'te karşılık değişmediyse genel bildirim yazılır · toplu pencerede liste yenilenince kalanı değişmeyen ödemelerin kutusu ve bütün Gider Türü seçimleri durur, kalanı değişen ödemenin kutusu boş gelir.

## İddialar (her birine hüküm ver)
(Z1) Yeni ödemede kutu tam olarak tutar o günün açık borcunu aşınca görünür: borçsuz, borçlu, alacaklı cari; vadesi gelmemiş borç, çek, faturaya bağlı ödeme, iade; ileri / geri tarih; tutar rakam rakam yazılırken, tarih klavyeyle değişirken, yöntem ve fatura seçilip kaldırılırken; yavaş, düşen ve geç gelen yanıtta. Kullanıcının işaretlediği kutu, seçtiği tür ve 'hep işaretli' hiçbir sırada sessizce kaybolmaz; görmediği bir değer de gönderilmez.
(Z2) Formdaki her cümle kaydettikten SONRA olanı söyler (tutar, borç, avans, silinecek karşılık): yeni ve düzeltilen ödeme; borç ödeme gününden önce, aynı gün, sonra; karşılığı olan ve 0 olan işaretli ödeme; tutar borcun altına inince; kutu kaldırılınca; fatura ya da iade seçilince; Müşteri'ye dönmüş caride. Birbirine ters iki cümle hiçbir hâlde birlikte çıkmaz.
(Z3) Silme sorusu ve kayıt bildirimi yalnız gerçekten olanı söyler; dokunmadan kaydetmek hiçbir bilgiyi değiştirmez ve öyle de yazar.
(Z4) Toplu pencere: araya giren kullanıcı, silinen ödeme, düşen yanıt, değiştirilen seçim, art arda iki kez basma, tek ödemelik pencere, 1 / çok ödeme. Hiçbir sırada çift karşılık yoktur, pencere çıkmaza girmez, yazdığı ad ve sonuç doğrudur, seçim başka ödemeye kaymaz.
(Z5) Devredilmiş dosyada (bu kodla ve 2.5.4 ile devredilmiş) geçen yılın avansında yazan iki yol da sonuç verir: Devri Yenile'de karşılığı yazmak ve bu yıl Alacak Yaz; ikisinde de bakiye, zil ve defter doğrudur.
(Z6) Tahsilat ve ödeme formunun üst açıklaması: tek banka hesabı ya da tek kredi kartı varken tarih hesabın açılışından önceyse "yazılır / çıkar" demez, öbür hâllerde önceki gibidir (nakit, POS, Kredi Kartına İade, birden çok hesap, faturadan ödeme).
(Z7) Takvim kartında yalnız verilen avansın adı değişti; başka kalemler, Tahsilat, Borç / Alacak Yaz, Çek / Senet ve telefon sayfası önceki gibidir.
(Z8) Testlerin dişi: `gider-formu-255`, `gider-odemesi-toplu-255`, `senaryo-gider-odemesi-255` hangi yanlış kodu geçirirdi?

## Bilinenler (bulgu sayma)
{bilinen.rstrip()}
- Bilgi satırındaki sayı ekranındır, yazılan tutar sunucununkidir (kayıt anında yeniden ölçer). Mobilde varsayılan değiştirilemez, toplu yazma yoktur. 390 pikselde Karşılığını Yaz tablosu yana kayar. 500'den çok kalemde Tümünü Seç yalnız uyarır.
- Vade Takip 'alınan avans'ı hiçbir caride listelemez (eski kural). `duzenleme-pencereleri` ve `tyk-birlesik8-ekranlar-250` testlerinin liste kırmızıları başka paketlerindir, birleşimde düzeltildi.
- Devir ön denetimindeki 'Karşılığı Girilmemiş Ödeme' bilgi satırı ve devredilmiş dosyada yeni yılın Gider Ödemesi çifti ayrı adımda yazılacak.
- 2.5.3 ve öncesiyle devredilmiş gerçek dosya YOKTUR; '2.5.4 ile devredilmiş dosya' GERÇEK sınıftır. Milisaniye farkı bulgu değildir; en az 1 saniye VE en az %20 yavaşlama bulgudur.

## Ne ara
(a) Z1 / Z2 için gerçek tarayıcıda, gerçek sunucuyla bir hâl tablosu (cari durumu × tarih × tutar × kutu): her satırda formun söylediği ↔ kayıttan sonra veri tabanı ve cari kartı.
(b) Z4 için iki kullanıcı ve kesilen ağ; her basıştan sonra veri tabanı okunur, pencerenin resmi çekilir ve BAKILIR.
(c) İnsan hızı: rakam rakam yazım, Tab, Enter, tarih kutusuna klavyeyle tarih.
ANA OTURUM KOŞTU ya da KOŞACAK (yeniden koşma): paketin kendi testleri ve eski kod kırmızısı, komşu birim ve ekran testleri, gizli kabul hücreleri, tam `npm test`.

'''+kural
open(K+AD+'-istem.txt','w',encoding='utf-8').write(metin.strip()+'\n'); print(AD,len(metin),'kural kalıntısı' if '@' in metin else 'temiz')
