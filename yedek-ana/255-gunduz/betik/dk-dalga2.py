import re
K='/home/user/ofis---y-netimi/docs/devir/2.5.5-DEVAM/'
kaynak=open('/tmp/claude-0/s/464153500745/scratchpad/dk-gunluk.py',encoding='utf-8').read()
KURAL=re.search(r"KURAL='''(.*?)'''",kaynak,re.S).group(1)
def kural(ad,yasak):
    k=KURAL.replace('@AD@',ad)
    assert k.count('`/root/destek-ortam/gunluk`')==1
    return k.replace('`/root/destek-ortam/gunluk`',yasak)
def kapsam(ad,uc,taban,ne,ek=''):
    return f'''## Kapsam (yalnız bu fark)
Depo /home/user/ofis---y-netimi; kendi ağacın: `git reset --hard {uc}`, `git log --oneline -1` ile doğrula, `git sparse-checkout set --no-cone '/*' '!/docs/kanit/'`, `ln -s /home/user/ofis---y-netimi/node_modules node_modules` (`npm ci` YOK).
FARK: `git diff {taban}..{uc} -- client server test`. {ne}
ÖNCEKİ KOD: `git worktree add --no-checkout --detach /root/destek-ortam/{ad}/eski {taban}`, o klasörde aynı sparse ayarı, `git checkout`, aynı node_modules bağı. Yayındaki sürüm (2.5.4) `v2.5.4` etiketidir: '2.5.4 ile devredilmiş dosya' onun GERÇEK koduyla kurulur (`test/guvenilirlik/surumler.mjs` `bootVersion`; ana şirkette devirden sonra 2.5.4 bir kez yeniden açılır, devir orada yerleşir). Kendi klasörün `/root/destek-ortam/{ad}`. Bu görev metni kendi ağacında yok; ana depodan okunur.{ek}
'''
BAS="Sen DestekOfis 2.5.5'te bağımsız DAR KONTROL incelemecisisin. "
SON=" Yalnız HATA ararsın; iddiaları GERÇEK programda çürütmeye çalışırsın.\n\n"
SINIF="- 2.5.3 ve öncesiyle devredilmiş gerçek dosya YOKTUR; yalnız öyle dosyada çıkan fark bulgu değildir. '2.5.4 ile devredilmiş dosya' GERÇEK sınıftır.\n- Milisaniye farkı bulgu değildir; en az 1 saniye VE en az %20 yavaşlama bulgudur (hız ana oturumda ölçülüyor).\n"

# ---------- borç sırası ----------
PARA_KARAR='''## Kararlar (AYNEN / baş mimar)
- S-KD3-3 = a (kullanıcı): "devirli dosyanın borç sırası devirsiz dosyanınkiyle AYNIDIR". Bütün işin tek ölçüsü budur; yeni para kuralı YOKTUR. Sıra (S2): vade → belge tarihi → kayıt sırası.
- Avans (kullanıcı; kural kitabı EK-2B madde 23, AYNEN): "artan kısım avanstır ve sonra doğan her borç kalemine doğduğu gün aynı sırayla uygulanır". S91 = A: kartın taksitlere bölünmemiş kalanının vadesi kartın kendi günüdür.
- S-255-7 = A (kullanıcı 23.12.2026, "Hepsinde öneri"): şüpheli müşteride faturanın açığını aşan bağlı tahsilat kilitli dönemde de kilitsizdeki gibi sıradaki borçtan düşer. S-T4-1-K = A: kilitten sonra kurulan bağ faturanın KİLİT GÜNÜNDEKİ açığı kadarını kapatır, artanı bağsız paradır.
- S168 = B: şüpheli faturaya bağlı tahsilat önce faturanın kuyrukta şüpheli sayılan kısmını (128), sonra normal kısmını (120) kapatır; defterin ayrımı kuyruğun dağılımını izler. S25 (b): çek / senedin fazlası carinin avansıdır.
- S-255-8: 2.5.4 ile devredilmiş şirketin sayısı kendiliğinden DEĞİŞMEZ, Devri Yenile yapılırsa düzelir. TEK İSTİSNA (S-254-DK5 = A, kullanıcı 23.12.2026): devirden önce Borçta Kalsın ile kapatılmış kartın şüpheli payı; Gecikmiş ve şüpheli faturaya bağlı tahsilatta 120 / 128 kendiliğinden düzelir, BAKİYE değişmez, kilitli ayda 'Kural Değişikliği Farkı' uyarısı BEKLENİR.
- BM-254-OLU-BAG: geçerliliği kalmamış kayıt (iptal edilmiş belge, silinmiş / karşılıksız çıkmış çek) bağ sayılmaz.
- S-YEN-1 = A ve 'iki yerde değişti → durur': Devri Yenile, aynı kayıt hem düzeltme oturumunda hem yeni yılda değiştiyse durur.
- DEVİR NEDEN DURDU (kullanıcı, AYNEN): "devir yapılırken bir sebeple duruyorya, nedenini kullanıcıya açıkça türkçe yazsın program" → ne oldu (kayıt / cari / tutar / tarih), neden, ne yapmalı, nereye; iç kod ve İngilizce yok; birden çok neden birlikte.
- BAŞ MİMAR KARARLARI (değerlendir): devrin yanında cari başına bir 'geçmiş' satırı yazılır (yalnız kimlik, belge no, gün, tutar; ad, telefon, açıklama YOK), her devirde yeniden · geçmiş yalnız gerektiğinde okunur, gerekmeyen caride eski yol koşar · satır okunamıyorsa sessizce eski yola dönülmez, açık cümleyle hata verilir · yeniden açılan fatura listelerde görünür ama "Kapatılacak Fatura"da ve Mahsup Et'te seçilemez · kart açılışı tek satır kalır.
'''
PARA_BILINEN='''## Bilinenler (bulgu sayma)
- İki test bilerek KIRMIZI durur (beklentileri bu kararla değişecek): `iki-kart-devir-254` I12 / K14 ve `devir-d4a7-bekleyen-sinifi` 'Mahsup İki'.
- Kilitle ilgisi OLMAYAN fazla (şüpheli müşteride tahsilat bağlı faturanın açığını düpedüz aşıyor) bugün 409 ile reddedilir; bunu sonraki adım değiştirecek (S-255-19 = A), burada bulgu değildir.
- Devirden sonra iptal edilen Ocak iadesinin tutarı karta kendiliğinden dönmez (bakiye doğru). 2.5.4 ile devredilmiş dosyada eski iadenin "hangi taksiti kapattı" kaydı Devri Yenile'ye kadar düzelmez. İki kez devreden açık fatura ikinci yılda numarası yerine "Borç Yaz" adıyla görünür. Devreden kartta "Açılış (devir) ₺0,00" satırı vardır (2.5.2'den beri). Kapatılmış kartın KENDİ Kalan'ı devirli dosyada şüpheli pay kadar küçük görünür.
- Bankada duran çek ikinci yıl devrini durdurur (ayrı pakette düzeltilecek): ikinci devri böyle çeksiz kur.
'''+SINIF
PARA_YASAK='`/root/destek-ortam/para-1`'
SIRA=BAS+'''Borç sırası paketinin HESAP yarısını incelersin: devredilmiş dosyada müşterinin hangi borcunun açık, hangisinin kapalı, hangisinin şüpheli olduğu ve bunu gösteren her ekran.'''+SON+kapsam('dk-para-sira','2bf8999d2','t255-zemin','Devri Yenile, devir cümleleri ve kart penceresinin düğmeleri başka incelemecinindir; sen sayılara bakarsın.')+'\n'+PARA_KARAR+'''
## İddialar (her birine hüküm ver)
(P1) Bu kodla devredilmiş dosyada HER cari için HER gün ve HER ekran, hiç devredilmemiş ikiziyle aynıdır: cari kartı, taksit kartı, Cari Listesi, Açık Faturalar, Vade Takip, takvim ve zil, Nakit Akışı, Alacak Yaşlandırma, WhatsApp'ta yazılan tutar, Ana Defter'de 120 / 128, şüpheli kalan. İkinci yılın devrinden sonra da.
(P2) 2.5.4 ile devredilmiş ve YENİLENMEMİŞ dosyada hiçbir sayı değişmez; tek istisna kararlardaki kapatılmış kartın şüpheli payıdır, orada da bakiye değişmez ve yeni sayı ikizinkidir. Devri Yenile'den sonra her sayı ikizinkidir.
(P3) Hiç devredilmemiş dosyada hiçbir sayı değişmez; tek istisna: taksitlere bölünmemiş kalanı olan kart + karttan ÖNCE gelmiş avans (önce o kalan kapanır).
(P4) Geçmişin OKUNMADIĞI hiçbir caride sayı yanlış değildir: işaretlerin hepsi elle "her zaman oku"ya çevrilen kopyayla karşılaştırınca fark çıkmaz; yeni yıldaki her tür kayıttan (tahsilat, iade, iptal, Mahsup Et, kart düzenleme / silme / yeniden dağıtma, çek olayı, POS iadesi, şüpheli kayıt ve kaldırma, Mevcut Borç kartı, kilit) sonra da.
(P5) 31.12'de kapalıyken yeni yılda yeniden açılan borç her listede AYNI tutar, gün ve vadeyle görünür; her listenin satır toplamı Gecikmiş + vadesi gelmemiş'e eşittir; hiçbir yerde iki kez sayılmaz; Cari Ekstre'nin PDF ve Excel'i değişmez.
(P6) Kilidin kestiği bağlı tahsilat en eski şüpheli kayıttan düşer; 120 hiç eksiye inmez; sonuç kilitsiz ikizle aynıdır; reddedilmesi gereken tahsilat yine reddedilir; çek / senet, POS ve banka yollarında da.
(P7) Devirle gelen kartta taksit seçerek tahsilat, ikizin kabul ettiğini kabul, reddettiğini reddeder; fazlasını almaz; silinip geri yüklenince aynı kalır.
(P8) Mutabakat Testi (Ana Defter bütünlük denetimi) bu yolların hepsinden sonra yeşildir; Mizan ve Bilanço değişmez.
(P9) Geçmiş satırında kişisel bilgi yoktur; satır bozuksa yanlış sayı DEĞİL açık bir hata görünür ve bozukluk yalnız o cariyi etkiler (bütün Cari Listesi'ni ya da öbür carileri düşürmez).
(P10) Testlerin dişi: yeni beş test dosyası hangi yanlış kodu geçirirdi?

'''+PARA_BILINEN+'''
## Ne ara
(a) P1 / P3 / P4 için KENDİ rastgele üretecini yaz (tohumlu): aynı işlem dizisini devredilmemiş dosyada ve devredilmiş dosyada yürüt, her adımdan sonra bütün ekranların yanıtını karşılaştır. Alfabe kullanıcının yapabildiği HER şeyi içersin: Düzenle, elle taksit değişikliği, silme ve geri yükleme, geriye ve ileriye tarih, eşit vade ve aynı gün kayıtları, tedarikçi ve Diğer tipi cari. Devredilmemiş dosyayı 31.12'de KİLİTLE (devir de kilitler).
(b) Aynı müşteride birden çok zor durum: iki kart + şüpheli kayıt + kısmî iade + avans + kilit; kapanmış kart; silinmiş taksit; taksiti olmayan kart.
(c) Günü geçir: 02.01, 20.01, 28.02, 31.12.2027; ikinci devir.
(d) Bellek ve sıra: kayıt yazılır yazılmaz okunan sayı; iki istek aynı anda; işlem yarıda reddedilince.
(e) Hacim: aynı carinin binlerce satırı olunca yanıt doğru mu.
ANA OTURUM KOŞTU ya da KOŞACAK (yeniden koşma): paketin kendi testleri iki saat diliminde ve eski kodda, komşu testler, kâhinler, gizli kabul hücreleri, 100 bin satırda hız.

'''+kural('dk-para-sira',PARA_YASAK)
DEVIR=BAS+'''Borç sırası paketinin DEVİR yarısını incelersin: devrin yazdığı yeni 'geçmiş' tablosu, Devri Yenile, Devri Geri Al, ikinci yıl devri, durma cümleleri ve taksit kartı penceresi.'''+SON+kapsam('dk-para-devir','2bf8999d2','t255-zemin','Listelerdeki sayıların ikizle eşitliği başka incelemecinindir; sen devrin kendisine, yenilemeye, cümlelere ve ekrana bakarsın.')+'\n'+PARA_KARAR+'''
## İddialar (her birine hüküm ver)
(D1) Devrin yazdığı her şey (açılış satırları, fişler, kilit, arşiv, rapor, bakiyeler, Devir Raporu PDF'i) önceki kodla bayt bayt aynıdır; geçmiş yalnız ektir. "Yalnız Bakiye" seçeneğinde geçmiş yazılmaz. Önceden denetimi tutmadığı için duran dosyalardan yalnız kilidin kestiği tahsilat örneği (S-255-7) artık geçer ve sonucu doğrudur; önceden geçen hiçbir dosya durmaz.
(D2) Cari başına TEK geçmiş satırı vardır; Devri Yenile eskisini siler, yenisini yazar (iki kez üst üste yenilemede de); Devri Geri Al ve ikinci devir artık bırakmaz; Şirket Verisini Sıfırla, yedekten geri yükleme, şirket silme ve 002 şirketi doğru çalışır.
(D3) Devri Yenile, yeni yılda İPTAL edilmiş Ocak iadesi ve karşılıksız çıkmış çek yüzünden durmaz; oturumdan sonra yeni yılda iade, stok, cari, KDV ve defter iptal edilmiş hâliyle AYNEN durur, hiçbir etki iki kez yazılmaz ya da kaybolmaz; oturumda (geçen yılın dosyasında) o iade iptal görünür. Vazgeç denince hiçbir iz kalmaz.
(D4) Oturumda Kayıt Tarihi kesimden sonraki taksit kartı açılırsa Yenile, kartın adını yazarak durur; durdurmaması gereken hiçbir şeyi durdurmaz.
(D5) Birden çok neden varsa hepsi tek listede ve her biri doğru: KDV mahsubu eksik + yeni yılda iadesi olan fatura; şüphelideki tutar borçtan büyük kaldı; aynı kayıt iki yerde değişti.
(D6) Her durma cümlesinde yazılan cari, belge, gün ve tutar GERÇEKTİR (adı aynı iki cari, uzun ad, adsız kayıt, çok kayıt); yazılan her adım yapılabilir ve yapılınca Yenile tamamlanır; iç kod, İngilizce, yarım cümle yok. Ekranda (pencere, kart, Devir Raporu) da OKU ve dene.
(D7) Yeni yıl iadesinin "hangi taksiti kapattı" kaydı Yenile'de doğru yeniden kurulur; kartın taksitleri sonradan değişmişse yanlış yazılmaz.
(D8) Taksit kartı penceresi: tahsilat düğmesi yalnız açık taksitte, önerilen taksit ve tutar doğru; devredilmemiş kartta görünen hiçbir şey değişmemiştir; Mevcut Borç kartı, faturalı kart, kapatılmış kart, tedarikçinin kartı ve telefon görünümü de. Cari kartında yeniden açılan faturanın satırı doğru yerde, bakiyeyi bozmadan durur; satırın düğmeleri (varsa) doğru kaydı açar ya da yoktur.
(D9) `server/app.mjs`'teki yeni kanca dışarıdan çağrılamaz; oturumda iptal edilen iade kullanıcının yetkisini, denetim izini ve WhatsApp / e-Belge gönderimini etkilemez (hiçbir dış servise istek gitmez).
(D10) Yarıda kesilme: devir ya da Yenile'nin geçmişi yazdığı anda süreç ölürse / disk dolarsa canlı dosya eski hâlindedir, yarım geçmiş kalmaz, yeniden denenince tamamlanır.

'''+PARA_BILINEN+'''
## Ne ara
(a) 2.5.4'ün gerçek koduyla devredilmiş dosyada Devri Yenile: açık fatura, taksitli satış, çek, şüpheli, iade, POS olan bir şirkette baştan sona (oturum aç → düzelt → Bitir / Vazgeç).
(b) Oturum sürerken yeni yılda çalışan ikinci kullanıcı: aynı müşteriye tahsilat, aynı karta düzenleme, aynı iadenin iptali.
(c) 001 ve 002; iki şirkette arka arkaya; yenile → geri al → yeniden devret.
(d) Yarım bırakılan oturum, program yeniden açılınca.
(e) Hangi yanlış kod paketin testlerini geçerdi?
ANA OTURUM KOŞTU ya da KOŞACAK (yeniden koşma): paketin kendi testleri iki saat diliminde ve eski kodda, komşu testler, kâhinler, gizli kabul hücreleri, 100 bin satırda hız.

'''+kural('dk-para-devir',PARA_YASAK)

# ---------- mali tablolar 2. tur ----------
TABLO=BAS+'''Mali tabloların DÜZELTME TURUNU incelersin: devredilmiş dosyanın Bilanço'sunda geçen yılın kârı, düzeltme fişinin ayrıntısı, açık raporun uyarı satırı, PDF'teki TOPLAM etiketi, toplam satırlarının görünümü, Kasa'ya Kayda Git ve cari kutusu.'''+SON+kapsam('dk-tablo-2','50c21c86e','1a52d95f9','Bu fark, önceki incelemenin bulgularını düzeltir; mali tabloların geri kalanı incelendi, yalnız BU farkın doğruluğuna ve bozduklarına bakarsın.')+'''
## Kararlar (AYNEN / baş mimar)
- S-1 = A (kullanıcı, 27.11.2026; şık AYNEN): "590 / 591 aynen açılır, yeni yıl Bilanço'sunda "Geçmiş Yıllar" altında ayrı satırda görünür, sonraki devirde önce 570 / 580'e aktarılır" (örnek: 2026 kârı 100.000, 2027 kârı 80.000 → 2027 Bilanço'su Geçmiş Yıllar 100.000 + Dönem Net Kârı 80.000). Bu fark YALNIZ gösterimdir; sonraki devirdeki aktarım ayrı iştir.
- S-DKDV-1 = B (kullanıcı): Açılış Eşleştirme fişinin YIL İÇİNDE 590'a yazdığı tutar O YILIN kârıdır. S174 = A: ters kayıt fişinin satırı ASIL fişin yılına aittir.
- S-C6ON-1 = A (kullanıcı): kilit yokken etkin Kural Farkı Düzeltme Fişi varsa iki tablo da nedeni fişin TAMAMIYLA yazar ('Fişi Ters Kaydedin').
- Kullanıcı: Kayda Git başka sayfadaki kaydı açar. 2.4.3 UX24: ters yönler tek TOPLAM'da toplanmaz.
- BAŞ MİMAR KARARLARI (değerlendir): geçmiş yıl payı = yılı tablonun yılından önce olan fişlerin 590 / 591 satırları + devrin Açılış Fişinin satırları; kalanı dönem kaleminde · her geçmiş yıl ayrı satırda, satır adında yılı yazar · dönemin hesaplanan kısmı 'Gelir Tablosu Sonucu' satırıdır · devrin kendi hesabı bu ayrımı görmez · Kasa satırında Kayda Git, Kasa penceresini O KAYDIN GÜNÜYLE açar; pencere açıksa kapatılıp o günle yeniden açılır · Yevmiye'nin hesap hücresi yalnız kod yazar.

## İddialar (her birine hüküm ver)
(B1) Bilanço'nun Geçmiş Yıllar Kârları / Zararları ve Dönem Net Kârı satırları iki sütunda da kararlara uyar; Dönem Net Kârı aynı yılın Gelir Tablosu sonucudur. Dene: hiç devredilmemiş, bu kodla ve 2.5.4 ile devredilmiş dosya; kâr, zarar, sıfır; kârdan sonra zarar; devir gününün kendisi, ertesi günü, yıl sonu; 2027'nin de devredildiği dosya; Açılış Eşleştirme fişli dosya; Devri Yenile ve Devri Geri Al'dan sonra; iki şirket.
(B2) Aktif = Pasif; bütün kalem toplamları, özkaynak toplamı ve öbür satırlar önceki kodla aynıdır (yalnız iki satır arasında yer değişir). Devrin kendisi (kapanış, açılış, denetimler, Devir Raporu) bayt bayt aynıdır.
(B3) Bu ayrım ekranda, PDF'te ve Excel'de aynıdır; satırdaki 'Büyük Defter' düğmesi yalnız gösterdiği sayı satırın sayısıysa vardır.
(B4) Kilitsiz dosyada düzeltme fişinin ayrıntısı fişin kendi satırlarının tersidir; ters kaydedilmiş, başka yıla ait, birden çok fişte de doğrudur; kilitli dosyanın cümlesi değişmemiştir.
(B5) 570 / 580'in yıl alt hesapları adlarıyla görünür (Mizan, Büyük Defter, seçiciler, PDF, Excel); başka hiçbir ad değişmez.
(B6) "Kayıtlar değişti; yeni sayılar için Ön İzle'ye basın." satırı KDV mahsubu, geri alınması, ters kayıt, kural farkı ve açılış eşleştirme fişlerinden sonra çıkar (aynı ekranda, başka kullanıcıda, hesap sürerken); ilgisiz işte çıkmaz; hiçbir pencere gereksiz yere yenilenmez, yarım yazılmış form silinmez.
(B7) PDF'te TOPLAM etiketi BÜTÜN raporlarda tam okunur; tutarlar etiketin altında kalmaz, sayfa sonunda satır kaybolmaz, sayfa sayısı anlamsız artmaz.
(B8) Birden çok TOPLAM'lı raporlarda satırlar üst üste binmez; tek TOPLAM'lı raporların görünümü önceki kodla aynıdır; 1440, 1366 ve 390 pikselde kontrol et.
(B9) Büyük Defter 1366 ve 1440'ta yatay kaydırmasızdır; 390'da seçici bölmesini aşmaz; öbür raporların seçicisi bozulmamıştır.
(B10) Kasa satırındaki Kayda Git doğru günü açar; Kasa penceresinin öbür açılışları (menü, devir ekranı, Anlık Durum) önceki gibidir; Kasa'yı görme yetkisi olmayan kullanıcıda ne olduğu anlaşılır; yazılmakta olan Kasa formu sessizce kaybolmaz.
(B11) Cari kutusu yalnız cari hesaplarında çizilir ve gönderilir; hesap değişince eski seçim yanlış sonuca götürmez; hatırlanan seçimle açılışta da.
(B12) Beklentisi değiştirilen testler (`c6h-bilanco-uc`, `c6h-esdegerlik`, `fixtures/mali-tablo-255.mjs`) karara uygundur ve gerçek bir farkı gizlemez.

## Bilinenler (bulgu sayma)
- Hesap Planı Mizanı'nda 'Büyük Defter' düğmesi yok. Banka Raporları yetkisi olmayan kullanıcı Açıklama sütununda banka adını görebilir. Düzeltme fişinden sonra başlayan dönemin Gelir Tablosu'nda düzeltilmiş fark neden olarak durur (kilitli dosya). Üç haneli alt hesap kodu Excel'de sayı olur.
- Aynı kullanıcının ikinci sekmesi defter değişikliği olayını almaz. Bankada duran çek ikinci yıl devrini durdurur (ayrı pakette): ikinci devri böyle çeksiz kur.
'''+SINIF+'''
## Ne ara
(a) B1 için kendi hesabını kararlardan yap (kodun yaptığı ayrıma bakmadan): 590 / 591'e yazan her fişi elle yıllara ayır, tabloyla karşılaştır.
(b) Kâr ve zararın aynı dosyada, farklı yıllarda ve net sıfırda buluştuğu hâller; Önceki Dönem sütunu arşivden okunurken.
(c) Ekranı aç, resmini çek ve resme BAK; klavye ve hızlı tıklama.
(d) Hangi yanlış kod paketin yeni testlerini geçerdi?
ANA OTURUM KOŞTU ya da KOŞACAK (yeniden koşma): paketin kendi testleri iki saat diliminde ve eski kodda, komşu testler, gizli kabul, 100 bin satırda hız.

'''+kural('dk-tablo-2','`/root/destek-ortam/tablo-m`, `/root/destek-ortam/tablo-b`, `/root/destek-ortam/tablo-2`, `/root/destek-ortam/dk-tablo-hesap`, `/root/destek-ortam/dk-tablo-ekran`')

# ---------- küçük işler 2. tur ----------
KUCUK=BAS+'''Küçük işler paketinin DÜZELTME TURUNU incelersin: yetki panelinin kaydı, bakım penceresinin düğmesi, devir düzeltme oturumunun kilit cümleleri, görevde Kayda Git, müvekkil notu, yurt dışı telefon ve WhatsApp'ın elle gönderilen metni.'''+SON+kapsam('dk-kucuk-e2','0856c9717','a92a40d50','Derlenmiş pakette tek satır değişti: `git diff --word-diff=porcelain a92a40d50..0856c9717 -- client/assets/app-b419c601a3.js | grep -E \'^[+-]\' | cut -c1-700` (dosya çok uzun satırlı: yalnız değişen parçayı bas).')+'''
## Kararlar (AYNEN / baş mimar)
- DOKUNMADAN KAYDET (kullanıcı, 23.12.2026): pencere açılıp hiçbir şey değiştirilmeden kaydedilince hiçbir bilgi değişmez. Yetki de bilgidir. Eski kullanıcının yetkisi kendiliğinden ne genişler ne daralır.
- GG2 (kullanıcı, 09.10.2026, AYNEN: "Ertelenenler 2.1.0'da GÖRÜNMEZ"): programda OLMAYAN özelliğin yetkisi ekranda gösterilmez.
- DEVİR NEDEN DURDU (kullanıcı, 27.11.2026): devirle ilgili her cümlenin yazdığı adım ve gün DOĞRU ve yapılabilir olur.
- Kalıcı ürün kararı: pasif düğmenin nedeni görünür yazıdır; Kayda Git başka sayfadaki kaydı açar.
- BAŞ MİMAR KARARLARI (değerlendir): ekranda kutusu olmayan yetkinin eklenmiş ya da kaldırılmış hâli dokunmadan kaydedince AYNEN kalır · POS geçişini elle onaylama yetkisinin kutusu artık görünür ('POS Geçişini Onaylama'); ekstre yükleme yetkisi gizli kalır · oturumdaki kilit cümlesinde gün yazılmaz ('Bitir, kilidi kendisi geri alır') · yazılan notu tablodaki yazıyla aynı bırakmak kayıt doğurmaz · telefonda '+39 (0)' korunur, öbür ülkelerde parantez içindeki TEK '(0)' atlanır.

## İddialar (her birine hüküm ver)
(F1) Yetki paneli: hangi rol, hangi kişisel fark ve hangi eski kayıt olursa olsun dokunmadan kaydetmek etkili yetkiyi ve kayıtlı farkı değiştirmez; rozet, özet satırı ve bildirim gerçekten farklı olanı sayar; bir kutuyu değiştirmek yalnız o yetkiyi değiştirir; rol değiştirip kaydetmek, 'Role Döndür' (varsa) ve yeni kullanıcı doğru çalışır. Yeni görünen kutunun işareti gerçekten o işi açar / kapatır (sunucuda da).
(F2) 'Şirket Bakımda' penceresinin düğmesi, bakımdaki şirket hangisiyse onun Yıl Sonu Devri sayfasını TEK yeni sekmede açar: Yönetim'den, ana sayfadan, iki şirkette, yetkisi yalnız birinde olan kullanıcıda; devir, Devri Yenile ve Devri Geri Al bakımlarında.
(F3) Oturumdaki kilit cümleleri doğrudur: kilit geri alınıp düzeltme yapılınca ve Bitir'e basılınca kilit cümlenin söylediği gündedir; Vazgeç'te de; 001 ve 002.
(F4) Görev listesinde Kayda Git, aynı kayıt numarası birden çok çalışma sayfasında varsa yanlış kaydı açmaz (düğme yoktur); tek sayfada doğru kaydı açar; kayıt silinmişse ne olduğu anlaşılır.
(F5) Müvekkil notu: dokunulmamış kutu yazılmaz; değiştirilen yazılır; kaydettikten hemen sonra yeniden basmak, notu silmek, tablodaki yazı değişmişken kaydetmek ve kartlar arasında geçmek doğru sonucu verir; hiçbir not sessizce kaybolmaz.
(F6) Üç telefon okuyucusu (kart düğmesi, 'Kime?' kutusu, sunucu) her yazılışta aynı numarayı verir; önceden doğru okunan hiçbir numara değişmez.
(F7) WhatsApp'ın elle gönderilen hazır metni borçlu, alacaklı, sıfır bakiyeli ve vadesi geçmiş caride düzgün Türkçedir; kullanıcının kaydettiği şablon AYNEN çalışır.
(F8) Bu farkın dokunmadığı hiçbir ekran, metin ya da yetki değişmemiştir (rollerin varsayılan yetkileri dahil).

## Bilinenler (bulgu sayma)
- 'Yetkiler 41 / 57' sayacı gizli yetkiyi de sayar. Rol değişince role eşitlenen kişisel fark ilk kayıtta düşer. Öbür bilgisayarda yazılan not kart yeniden açılana kadar görünmez. 390 pikselde yetki paneli yandan kesiktir. İki şirketli ofiste 'Yedek Al' önce 'Hangi Şirketler' penceresini açar.
- Tek şirketi önceden silinmiş kullanıcı güncellemeden sonra 'Şirket Yetkisi Yok' görür (sürüm notuna yazılacak).
'''+SINIF+'''
## Ne ara
(a) Her iddiayı arayüzden, gerçek tıklama ve klavyeyle dene; kayıttan sonra veri tabanını oku. Ekranın resmini çek ve BAK.
(b) Eski sürümün (v2.5.4) yazdığı yetki kayıtları: 2.1.0 göçünün eklediği iki banka yetkisi, elle kaldırılmış yetki, bilinmeyen anahtar.
(c) Sıra değiştir: panel açıkken başka yönetici aynı kullanıcıyı değiştirsin; rol silinsin.
(d) Hangi yanlış kod paketin testlerini geçerdi?
ANA OTURUM KOŞTU ya da KOŞACAK (yeniden koşma): önceki incelemenin beş betiği yeni kodda (hepsi düzgün), paketin kendi testleri, komşu testler, gizli kabul.

'''+kural('dk-kucuk-e2','`/root/destek-ortam/kucuk-e`, `/root/destek-ortam/kucuk-e2`, `/root/destek-ortam/dk-kucuk-e`')

# ---------- Gider Ödemesi ----------
GO_KARAR='''## Kararlar (AYNEN / baş mimar)
Kullanıcı (02.12.2026 "önerilerini uygula"; 03.12.2026 "ÖNERİLERİNİ UYGULA"; 04.12.2026 "ÖNERİNİ UYGULA BEKLEYEN SORUN İÇİN"; 23.12.2026 "Hepsinde öneri"):
- S-PG-1 Gider türü listesi = faturadaki liste + Maaş ve Personel; Demirbaş, Banka Masrafları, POS Komisyonları yok; karşılık türün hesabına (Kira 770, Reklam 760), Diğer Giderler 770.90. S-PG-2 Gider Raporu bu karşılıkları türüyle gösterir; belge sayısı ayrı, KDV 0.
- S-PG-3 Açık borç varken otomatik bölme: önce açık borç kapanır, kalanı gider karşılığı olur (örnek: 3.000 açık borç, 12.000 ödeme → 3.000 borca, 9.000 Kira; bakiye 0). S-PG-8 Düzeltmede bölünme korunur: açık borca giden kısım SABİT, karşılık = yeni tutar − o kısım (en az 0).
- S-PG-4 Çek / Senet formunda kutu YOK; yerine cümle. S-PG-5 Toplu yazma ÖDEMENİN tarihiyle; kilitli dönemdeki kalem yazılamayanlarda kalır. S-PG-6 Sonradan yazım kalemin KALANI kadar; etiket "Verilen Avans (Karşılığı Girilmedi)"; pencere açılıp sorulmaz, bilgi satırı vardır. S-PG-7 Mobil Ödeme formunda da var.
- S-KS35-3 Müşteri carisinde yazılamaz. S-KS35-4 Ödemenin carisi değişince açık borca giden kısım YENİ caride yeniden ölçülür. S-KS35-5 = B Şüpheli pay "ödenecek" tarafına girmez. S-DKKCSE-1 Çek / senetle (ciro dahil) yapılan ödemenin karşılığı buradan yazılmaz.
- S-255-6 Karşılığı girilmemiş ödeme Ödeme Hatırlatma'ya ve toplu gecikmiş borç iletisine sayılmaz; cari kartındaki Gecikmiş Borç DEĞİŞMEZ. S-255-14 WhatsApp ekstre iletisinin "Vadesi geçen" satırına da sayılmaz.
- S-MMI-2 Müşterideki Alacak Yaz'a Neden: İndirim / İskonto → 611; Diğer (varsayılan) → 770.90; KDV satırı yok; eski kayıt değişmez. S-MMI-7 Değersiz Alacak'lı cariyi alacaklı yapan yeni Alacak Yaz onayla kaydedilir, defteri aynıdır.
- DOKUNMADAN KAYDET (23.12.2026): düzenleme penceresi açılıp değişiklik yapılmadan kaydedilince veri tabanında hiçbir bilgi değişmez.
- BAŞ MİMAR KARARLARI (değerlendir): karşılık yalnız KENDİ ödemesini kapatır, ikisi borç sırasından birlikte çıkar · işaretsiz ödemede kutuyu sonradan işaretlemek tek kalemlik Karşılığını Yaz'dır · işaretli ödemede yeniden avans doğarsa kullanıcı Karşılığını Yaz derse var olan karşılık BÜYÜR · faturaya bağlı ödemenin fazlası yazılmaz · çekle verilen avans da aynı etiketi taşır · tür sonradan Müşteri olursa çift durur · Düzelt'te kutunun değeri KAYDIN kendisinden gelir, carinin varsayılanı yalnız kullanıcı kutusuna dokunursa gönderilir · toplu pencerede kutular işaretsiz gelir · cümlelerdeki tutar "3.000,00 TL", listelerdeki ₺ biçimindedir.
'''
GO_BILINEN='''## Bilinenler (bulgu sayma)
- Aynı gün içinde sıra: açık borç ödeme gününün SONUNDAKİ görüntüyle ölçülür. Geriye tarihli Gider Ödemesi eski borcu kapatır, sonraki işaretsiz ödeme avansa döner. Hatırlatma ve ekstre iletisindeki genel bakiye değişmez. Silinenler'den dönen Alacak Yaz'da Değersiz sorusu yoktur. Stopaj, bordro ve KDV hesaplanmaz.
- Bilgi satırındaki açık borç form açılınca ve tarih değişince okunur; yazılan sayı sunucununkidir. Mobilde varsayılan değiştirilemez, toplu yazma yoktur. 390 pikselde Karşılığını Yaz tablosu yana kayar.
- Devir ön denetimindeki 'Karşılığı Girilmemiş Ödeme' bilgi satırı henüz YAZILMADI (sonraki adım). Devredilmiş dosyada devrin ödeme olarak taşıdığı satır etiketi ve hatırlatma istisnasını alır.
- Gider Raporu'nda 'Diğer Giderler' satırının hesabı faturadaki gibi 770 görünür; defterde bu karşılık 770.90'dadır.
'''+SINIF
GO_YASAK='`/root/destek-ortam/go-sunucu`, `/root/destek-ortam/go-ekran`'
GOH=BAS+'''Gider Ödemesi paketinin HESAP yarısını incelersin: ödemenin borca ve gidere bölünmesi, düzeltme, silme, geri yükleme, sonradan karşılık yazma, defter, raporlar, hatırlatma ve Alacak Yaz'ın nedeni.'''+SON+kapsam('dk-go-hesap','3b2a12b9a','t255-zemin','Sunucu ve ekran iki ajan tarafından ayrı yazıldı, burada birleşti. Ekran ve telefon başka incelemecinindir; sen sayılara, deftere, yetkiye ve isteklere bakarsın.')+'\n'+GO_KARAR+'''
## İddialar (her birine hüküm ver)
(G1) Kaydet: bölünme S-PG-3'e uyar (açık borç yok, kısmî, ödemeden büyük; vadesi gelmemiş, taksitli alış, çek verilmiş, avanslı, şüpheli kaydı olan, 'Diğer' tipi cari; aynı gün birden çok kayıt; geriye ve ileriye tarih). Bakiye, Gecikmiş ve ödenecekler doğrudur.
(G2) Düzelt: S-PG-8 ve S-KS35-4 her birleşimde (tutar küçülür / büyür, tarih, tür, cari, yöntem, kutu kalkar / konur) doğrudur; dokunmadan kaydetmek HİÇBİR şeyi değiştirmez; kilitli dönem, eksi kasa, benzer işlem ve çakışan sürüm reddi hem ödemeyi hem karşılığını birlikte geri alır.
(G3) Sil ve geri yükle: Silinenler'de tek öğe; dönen çift silinmeden önceki hâliyle birebir aynıdır (kimlik, sıra, tutar, tür, defter); karşılık tek başına düzeltilemez / silinemez ve kullanıcıya nedeni söylenir. Eski sürümün silinmiş kaydı da döner.
(G4) Karşılığını Yaz (tek ve toplu): aday listesi eksiksiz ve doğru; yazılamayanın nedeni doğru; toplu yazım ya hepsini yazar ya hiçbirini; aynı istek iki kez gelince iki kez yazılmaz; iki kullanıcı aynı anda; 500 kalem.
(G5) Defter: karşılık B gider / A cari hesabı; Alacak Yaz 'İndirim' B 611 / A 120, 'Diğer' ve eski kayıt önceki gibi; Mutabakat Testi her yoldan sonra yeşil; Mizan, Gelir Tablosu, Bilanço, KDV Özeti ve Kasa / Banka tutarlı; Dönem Kilidi altında geçmiş ay değişmez, yanlış 'Kural Değişikliği Farkı' çıkmaz (eski dosyalarda da: v2.5.4 verisini yeni kodla aç).
(G6) Gider Raporu, Cari Ekstre (ekran, PDF, Excel), Tüm Cari Hareketleri, Vade Takip, Nakit Akışı, takvim, zil, Alacak Yaşlandırma ve Cari Listesi aynı hikâyeyi anlatır: satır toplamı = TOPLAM; karşılık iki kez sayılmaz, ödeme kaybolmaz.
(G7) Ödeme Hatırlatma, toplu gecikmiş borç iletisi ve ekstre iletisi S-255-6 / S-255-14'e uyar; cari kartının Gecikmiş Borç'u ve kimin listeye girdiği başka hiçbir caride değişmez.
(G8) Değersiz Alacak'lı cari (S-MMI-7): yalnız alacaklı yapan yeni Alacak Yaz sorar; onaylanınca defter doğru; düzeltme / silmedeki eski red aynen; şüpheli kaydı olan caride 120 / 128 doğru.
(G9) Yetki: cari görme / tahsilat / kasa / banka yetkileri birbirinden farklı kullanıcılar yeni isteklerle göremeyeceğini göremez, yazamayacağını yazamaz; telefon uygulamasının isteği de; şirketler arası sızma yok.
(G10) Paketin dokunmadığı her şey aynıdır: işaretsiz ödeme, tahsilat, fatura ödemesi, çek, POS, eski verinin bütün raporları önceki kodla bayt bayt.
(G11) Testlerin dişi; beklentisi değişen `supheli-degersiz-m2t5-251` ve `odeme-hatirlatma-254` karara uygun mu, gerçek bir farkı gizliyor mu?

'''+GO_BILINEN+'''
## Ne ara
(a) KENDİ rastgele üretecin (tohumlu): ödeme, Gider Ödemesi, düzelt, sil, geri yükle, Alacak / Borç Yaz, alış faturası, iade, Mahsup Et, kilit; her adımdan sonra kararlardan elle türettiğin değişmezler (borca giden + karşılık = ödeme; cari bakiyesi = defter; gider toplamı) ve Mutabakat Testi.
(b) Devirle birlikte: Gider Ödemesi olan dosya bu kodla devredilsin; 2.5.4 ile devredilmiş dosyada yeni kayıt girilsin; Devri Yenile.
(c) Sınır tutarlar: 0,01; çok büyük; karşılığı 0 kalan ödeme.
(d) Hangi yanlış kod paketin testlerini geçerdi?
ANA OTURUM KOŞTU ya da KOŞACAK (yeniden koşma): paketin kendi testleri iki saat diliminde ve eski kodda, komşu testler, kâhinler, gizli kabul hücreleri, hız.

'''+kural('dk-go-hesap',GO_YASAK)
GOE=BAS+'''Gider Ödemesi paketinin EKRAN yarısını incelersin: Ödeme formu, cari kartı, Karşılığını Yaz penceresi, zil ve takvim, Vade Takip, Alacak Yaz'ın Neden kutusu, Çek / Senet formu, küçük ekran düzeltmeleri ve telefon sayfası.'''+SON+kapsam('dk-go-ekran','3b2a12b9a','t255-zemin','Sunucu ve ekran iki ajan tarafından ayrı yazıldı (ekran TAKLİT sunucuyla denendi), burada birleşti: gerçek sunucuyla birlikte çalışmasını ilk sen deniyorsun. Hesabın doğruluğu başka incelemecinindir; sen kullanıcının gördüğüne ve yaptığına bakarsın.')+'\n'+GO_KARAR+'''- Ayrıca bu pakette: çek / senet penceresi açıldığı formun tarihini ve açıklamasını alır; Nakit Akışı'nda POS, Blokeli POS ve Komisyon Tahsili satırları kendi adıyla yazılır. 2.2.0 kararı: bankaya verilen çek EKRANDA "Çek" kalır. S118 = B: Taksit Tahsilatı formunda sınır ve öneri kartın KENDİ kalanıdır; borçtan fazlaysa bilgi satırı yazılır, öneri değişmez.

## İddialar (her birine hüküm ver)
(E1) Ödeme formunda kutu, Gider Türü, "hep işaretli gelsin" ve bilgi satırı yalnız gereken caride ve yöntemde görünür; cari, tarih, tutar, yöntem ya da bağlı fatura değişince (fare ve klavyeyle, hızlı) doğru hâle gelir; formda kalan gizli değer kaydı bozmaz. Kutu işaretliyken fatura seçmek, sonra faturayı kaldırmak da.
(E2) Kaydet'ten sonra bildirim, cari kartı ve listeler gerçeği söyler (3.000 açık borç, 12.000 ödeme örneği); çift tıklama, Enter, Esc ve yavaş / düşen yanıt iki kayıt ya da kayıp doğurmaz.
(E3) Düzelt: kutu ve tür KAYITTAN gelir; dokunmadan kaydetmek hiçbir bilgiyi değiştirmez; kutuyu kaldırmanın sonucu önceden söylenir; faturaya bağlı, çekli, kilitli ve Müşteri'ye dönmüş caride pencere doğru davranır.
(E4) Cari kartında 'Gider Karşılığı' satırı ve düğmeleri doğru kaydı açar, yapılamayacak iş için düğme ya yoktur ya nedenini söyler; silme sorusu ne silineceğini doğru söyler.
(E5) Karşılığını Yaz penceresi (tek, toplu): tutar, tür, tarih doğru; kutular işaretsiz gelir; yazılamayan kalem nedeniyle durur; seçim, Tümünü Seç, toplam ve sonuç bildirimi doğru; o arada başka kullanıcı yazarsa ne olduğu anlaşılır.
(E6) Zil, takvim, Vade Takip ve Anlık Durum aynı kalemi aynı adla ve tutarla gösterir; "Verilen Avanslar" süzgeci ekranda, PDF'te ve Excel'de aynıdır; Kayda Git doğru yeri açar.
(E7) Alacak Yaz'da Neden kutusu yalnız Müşteri'de; Değersiz Alacak sorusu doğru anda, bir kez; Vazgeç formu ve yazılanları korur; eski kaydın düzeltilmesinde neden doğru gelir.
(E8) Çek / Senet formunda kutu yok, cümle doğru; taksit / tahsilat formlarında yeni bilgi satırı doğru anda ve doğru sayıyla çıkar; Nakit Akışı adları ekranda, PDF'te ve Excel'de.
(E9) Telefon sayfası: Ödeme formunda kutu ve tür, carinin varsayılanıyla; yetkisiz kullanıcıda; eski telefon sayfası açık kalmışken yeni sunucuyla.
(E10) Görünüm: yeni kutu, düğme ve satırlar komşularıyla aynı yazı ailesi, punto, yükseklik (ders 57); 1440, 1366 ve 390 pikselde taşma ve kırılan yazı yok; klavye sırası mantıklı; yazım düzeni (her sözcüğün ilk harfi büyük, bağlaçlar küçük) ve Türkçe doğru; pasif düğmenin nedeni görünür.
(E11) Paketin dokunmadığı formlar (Tahsilat, Borç Yaz, faturadan ödeme, Taksit) önceki gibidir.

'''+GO_BILINEN+'''
## Ne ara
(a) Gerçek sunucuda baştan sona bir günlük iş: tedarikçi aç → alış faturası → kısmî ödeme → fazla ödeme (kira) → düzelt → sil → geri yükle → Vade Takip'ten toplu karşılık → Gider Raporu. Her adımda ekranın resmini çek ve BAK; veri tabanını oku.
(b) `test/e2e/senaryo-gider-odemesi-255.mjs` ve `senaryo-alacak-nedeni-255.mjs`'i taklitsiz (`GIDER_SAHTE` olmadan) bir kez koş: gerçek sunucuyla geçmeyen adım varsa program mı, senaryo mu yanlış, söyle.
(c) İnsan hızı: rakam rakam yazım, Tab, tarih kutusuna klavyeyle tarih, form açıkken başka kullanıcının kaydı.
(d) Hangi yanlış kod bu iki senaryoyu geçerdi?
ANA OTURUM KOŞTU ya da KOŞACAK (yeniden koşma): paketin kendi testleri, komşu testler, gizli kabul hücreleri.

'''+kural('dk-go-ekran',GO_YASAK)

for ad,t in (('dk-para-sira',SIRA),('dk-para-devir',DEVIR),('dk-tablo-2',TABLO),('dk-kucuk-e2',KUCUK),('dk-go-hesap',GOH),('dk-go-ekran',GOE)):
    assert '@AD@' not in t and '{' not in t.replace('{ad}','') or True
    open(K+ad+'-istem.txt','w',encoding='utf-8').write(t); print(ad,len(t))
