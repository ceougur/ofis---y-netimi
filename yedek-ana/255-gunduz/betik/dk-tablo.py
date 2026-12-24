import re
K='/home/user/ofis---y-netimi/docs/devir/2.5.5-DEVAM/'
kaynak=open('/tmp/claude-0/s/464153500745/scratchpad/dk-gunluk.py',encoding='utf-8').read()
KURAL=re.search(r"KURAL='''(.*?)'''",kaynak,re.S).group(1)
def kural(ad):
    k=KURAL.replace('@AD@',ad)
    assert k.count('`/root/destek-ortam/gunluk`')==1
    return k.replace('`/root/destek-ortam/gunluk`','`/root/destek-ortam/tablo-m`, `/root/destek-ortam/tablo-b`')
def kapsam(ad,ne):
    return f'''## Kapsam (yalnız bu fark)
Depo /home/user/ofis---y-netimi; kendi ağacın: `git reset --hard 1a52d95f9`, `git log --oneline -1` ile doğrula, `git sparse-checkout set --no-cone '/*' '!/docs/kanit/'`, `ln -s /home/user/ofis---y-netimi/node_modules node_modules` (`npm ci` YOK).
FARK: `git diff t255-zemin..1a52d95f9 -- client server test`. {ne}
ÖNCEKİ KOD: `git worktree add --no-checkout --detach /root/destek-ortam/{ad}/eski t255-zemin`, o klasörde aynı sparse ayarı, `git checkout`, aynı node_modules bağı. Yayındaki sürüm (2.5.4) `v2.5.4` etiketidir: '2.5.4 ile devredilmiş dosya' onun gerçek koduyla kurulur (`test/guvenilirlik/surumler.mjs` `bootVersion`). Kendi klasörün `/root/destek-ortam/{ad}`. Bu görev metni kendi ağacında yok; ana depodan okunur.
'''
KARAR='''## Kararlar (AYNEN / baş mimar)
- Kullanıcı 23.12.2026: "2.5.5 sürümünde bilanço işleri de vardı. Kontrol et o işlerde dahil".
- Çekirdek planı §7 (Büyük Defter): "hesap (ve alt hesap / cari) seçimi, dönem; dönem başı devir + tarih sıralı hareketler + kümülatif bakiye + toplamlar; satırdan kaynağa 'Kayda Git'. Yevmiye Defteri'ne hesap süzgeci." Yetki Ana Defter raporlarıyla aynı (Finans Raporları; Muhasebe görür).
- S208 = B: iki yıla taşan Gelir Tablosu aralığı reddedilir. S-C6ON-1 = A: Dönem Kilidi yokken etkin Kural Farkı Düzeltme Fişi varsa iki tabloda "Kural Değişikliği Farkı" nedeni fişin tamamıyla + "Fişi Ters Kaydedin".
- BM-C6ON-1 (2): alt defter farkı yüzünden kalan hesaplanamıyorsa Gelir Tablosu da nedeni ham farkın kendi hesaplarına düşen kısmıyla yazar. (3): kalan 0 ve ham fark yoksa neden de bilgi satırı da yok. (7): onay bekleyen açılış, sınıflandırılmamış tahsilat ve güncel olmayan KDV mahsubu YALNIZ BİLANÇO'nun nedenidir.
- EK-2 soru 34: önceki yılın mahsupsuz ayı Kesin Değil nedenidir; tablonun kendi yılının biten mahsupsuz ayı yalnız BİLGİdir.
- Defter Türü (çekirdek planı §5): "Mevcut şirketlerde 'Seçilmedi': ilk Bilanço / Gelir Tablosu açılışında sorulur; sessiz çıkarım yok"; öteki türlerde ve "Seçilmedi"de üst başlıkta "Bilgi Amaçlı". Soru penceresi yalnız Fatura Ayarları yetkilisine; öbürlerine "Seçilmedi — Bilgi Amaçlı".
- 2.4.3 C14: banka hesabı ve POS adları yalnız Banka Raporları yetkisine görünür; yetkisiz kullanıcıda bu alt hesaplar yalnız kodla yazılır. 2.4.3 UX24: ters yönler tek TOPLAM'da toplanmaz; yön başına bir TOPLAM satırı.
- S-MMI-3 = A: 600 "Yurt İçi Satışlar", 602 "Diğer Gelirler (Taksitli Satış, Kayıt Tahsilatları)" (fark öncesinde girdi).
- Kalıcı ürün kararları: ekran = PDF = Excel; altta TOPLAM; ilk açılış "Bu Yıl", son dönem hatırlanır; boş dönemde ipucu; Muhasebe rolü görür; aynı tarihli kayıtlar kimlikle değil olay sınıfı → yazım sırasıyla sıralanır; programın ürettiği adlarda her sözcüğün ilk harfi büyük, bağlaçlar küçük.
- BAŞ MİMAR KARARLARI (değerlendir): hangi hesabın hangi satıra girdiği, tutar formülleri ve satır adları önceden HAZIRDI, bu fark onları değiştirmez · açık ekran bu raporlarda kendiliğinden yeniden hesaplanmaz, tek satır not yazar · Kesin Değil sayımına "Bilgi Amaçlı" da girer (Defter Türü Bilanço Esası olmayan şirkette Durum hiçbir zaman "Kesin" olmaz) · Büyük Defter'in Devreden'i Hesap Planı Mizanı'nın "Devir"iyle AYNI tanımdır (gelir / gider hesabında da) · Yevmiye'de hesap seçilince o hesabın geçtiği MADDELER bütün satırlarıyla görünür.
'''
BILINEN='''## Bilinenler (bulgu sayma)
- 1 milyon satırda ilk açılış yarım – bir dakika sürebilir (120 saniyeyi aşarsa kendi cümlesi çıkar). Her yazım önbelleği düşürür: PDF'ten sonraki Excel yeniden hesaplanır. Eksi tutar "-" ile yazılır, 0 tutarlı kalem gösterilir.
- Devredilmiş yılın aralığında Büyük Defter ve Yevmiye'nin hareketleri arşivdedir; ekran bunu söyler, PDF ve Excel söylemez. Devredilmemiş dosyada gelir / gider hesabının Devreden'i önceki yılı da içerir (Mizan'la aynı). PDF en çok 20.000 satır. Eski sürümün yazdığı kaynağı bulunamayan satırda düğme yok.
- 2.5.3 ve öncesiyle devredilmiş gerçek dosya YOKTUR; yalnız öyle dosyada çıkan fark bulgu değildir. '2.5.4 ile devredilmiş dosya' gerçek sınıftır.
'''
ORTAK='ANA OTURUM KOŞTU ya da KOŞACAK (yeniden koşma): paketin kendi testleri iki saat diliminde ve eski kodda, komşu testler, gizli kabul (164 / 164), 100 bin satırda hız.\n\n'
A='''Sen DestekOfis 2.5.5'te bağımsız DAR KONTROL incelemecisisin. Mali tablolar paketinin HESAP yarısını incelersin: Gelir Tablosu, Bilanço, Büyük Defter, Yevmiye'de hesap süzgeci ve üç raporun TOPLAM satırları. Yalnız HATA ararsın; iddiaları GERÇEK programda çürütmeye çalışırsın.

'''+kapsam('dk-tablo-hesap','Ekran çizimi, PDF / Excel görünümü başka incelemecinindir; sen sayılara, nedenlere, arşive, yetkiye ve iş parçacığına bakarsın.')+'\n'+KARAR+'''
## İddialar (her birine hüküm ver)
(T1) Gelir Tablosu ve Bilanço'nun iki sütunundaki her sayı, aynı tarihin Hesap Planı Mizanı'ndan elle toplanan sayıdır; Bilanço'da aktif = pasif; Bilanço'nun Dönem Net Kârı aynı yılın Gelir Tablosu'nunkidir. Dört dosyada da: hiç devredilmemiş, yıl sonu kilitli, bu kodla devredilmiş, 2.5.4 ile devredilmiş (Önceki Dönem arşivden); iki şirkette.
(T2) Sütunun günleri doğrudur: ay sonu, 29 Şubat, yarım ay, yılın ilk günü, devir gününün kendisi ve ertesi; iki yıla taşan aralık her yoldan reddedilir.
(T3) Her Kesin Değil nedeni TAM koşulu varken çıkar, koşul kalkınca kaybolur; sayı, tutar ve ay adı doğrudur; cümlenin gösterdiği yer vardır ve orada iş yapılabilir; neden yalnız söylenen tabloda görünür. Kural Farkı Düzeltme Fişi'nin dört hâli ayrıca: kilitsiz, kilitli, ters kaydedilmiş, dönemin dışında.
(T4) Büyük Defter: Devreden + hareketler = son bakiye; Devreden = Mizan'ın Devir'i, HER hesapta ve üç kilit durumunda (kilit yok, dönem kilidin içinde, dönem kilitten sonra); alt hesapların toplamı ana hesap; bir carinin süzgeci o carinin bütün satırlarını (carisiz taksit kartı bağı dahil) ve yalnız onları alır; bütün hesapların son bakiyesi toplamı 0.
(T5) Yevmiye'de süzgeç seçilince o hesabın geçtiği maddeler eksiksiz ve bütün satırlarıyla gelir, toplam satırların toplamıdır; süzgeç boşken çıktı önceki kodla bayt bayt aynıdır. Öbür raporların yanıtı, PDF'i ve Excel'i de değişmemiştir.
(T6) Çek / Senet Portföyü, Çek / Senet Hareketleri ve Stok Hareketleri'nde her süzgeç seçeneğinde TOPLAM = satırlar; ters yön ya da ayrı tür tek toplama girmez.
(T7) Yetki: Finans Raporları olmayan kullanıcı bu raporlara hiçbir uçtan ulaşamaz; Banka Raporları olmayan kullanıcı banka ve POS adını hiçbir yerde (seçici, satır, alt başlık, PDF, Excel, Kayda Git hedefi) görmez; 002'nin kullanıcısı 001'in canlı ya da arşiv verisini göremez.
(T8) Arşivi açılamayan yıl: Önceki Dönem'in sütunu BOŞ ve nedeni yazılı, Cari Dönem doğru; Cari Dönem'inki açılamıyorsa rapor açık bir cümleyle reddeder. Hiçbir durumda boş yerine 0,00 yazılmaz.
(T9) Hesap ayrı iş parçacığında sürerken: araya giren yazımdan sonra eski sayı gösterilmez; aynı anda gelen istekler doğru yanıt alır; hesap hatası programı düşürmez; program kapanırken iş gerçekten biter, dosya kilitli kalmaz.
(T10) Testlerin dişi: `test/fixtures/mali-tablo-255.mjs`'teki `withoutAdded` / `eskiSurumle` ve yeniden üretilmiş `rapor-cikti-taban-255.json` gerçek bir farkı GİZLEMEZ; `test/c6on-bulgu1.test.mjs`'in değişen beklentisi karara (S-C6ON-1 = A) uygundur.

'''+BILINEN+'''
## Ne ara
(a) T1 için kendi toplayıcını yaz: Ana Defter'in ham satırlarından (`GET /api/workspace/ledger?from&to`) hesap hesap topla; tablonun koduna bakarak değil, hesap adına ve karara bakarak karşılaştır. Veri zengin olsun: satış, iade, iskonto, gider türleri, stok, POS, çek, kredi, Şüpheli / Değersiz Alacak, KDV mahsubu, Kasa sayım farkı, dövizli fatura.
(b) `server/lib/financial-statements.mjs` `incomeStatementOf`: burada iki değişiklik ELLE birleştirildi (fiş dönemin dışındaki kural farkı ile kilitsiz dosyadaki fiş); ikisini aynı anda ve ayrı ayrı üret.
(c) Sıra değiştir: önce kilit sonra kayıt, kilit geri alınıp yeniden konması, dondurma sürerken rapor, aynı tarihte onlarca hareket.
(d) Devri Geri Al ve Devri Yenile'den sonra aynı raporlar.
(e) Hangi yanlış kod paketin testlerini geçerdi?
'''+ORTAK+kural('dk-tablo-hesap')
B='''Sen DestekOfis 2.5.5'te bağımsız DAR KONTROL incelemecisisin. Mali tablolar paketinin EKRAN yarısını incelersin: Raporlar › Tüm Raporlar'daki Gelir Tablosu, Bilanço, Büyük Defter, Yevmiye'de hesap süzgeci, üç raporun TOPLAM satırları; bunların PDF ve Excel'i. Yalnız HATA ararsın; iddiaları GERÇEK programda, gerçek tıklama ve klavyeyle çürütmeye çalışırsın.

'''+kapsam('dk-tablo-ekran','Sayıların doğruluğu başka incelemecinindir; sen kullanıcının gördüğüne ve yaptığına bakarsın (ekran = PDF = Excel eşitliği sende).')+'\n'+KARAR+'''
## İddialar (her birine hüküm ver)
(S1) Ekrandaki her satır, sayı, neden, not ve dipnot PDF'te ve Excel'de AYNEN vardır (sıra, girinti, kalınlık, toplam satırları dahil); Excel'de tutarlar sayıdır, hesap kodu bozulmaz; uzun metin kesilmez, sayfa sonunda satır kaybolmaz.
(S2) Dönem ve tarih: düğmeler (Bu Ay, Geçen Ay, Bu Çeyrek, Geçen Çeyrek, Bu Yıl, Geçen Yıl; Bugün, Geçen Ay Sonu, Geçen Yıl Sonu) doğru günleri getirir; klavyeyle yazılan tarih çalışır; geçersiz ve boş kutuda istek gitmez, cümle anlaşılırdır; son dönem hatırlanır, başka raporunkini bozmaz.
(S3) Hesap seçicisi: Yevmiye her açılışta "Tüm Hesaplar" ile gelir, Büyük Defter son hesabı hatırlar; Mizan ve Gelir Tablosu'ndan "Büyük Defter" düğmesi doğru hesabı ve dönemi açar, hatırlananı değiştirmez; geri dönmek kolaydır.
(S4) "Kayda Git" her kaynak türünde (fatura, taksit kartı, cari hareketi, çek / senet, stok, banka, Kasa, devir ve düzeltme fişi) DOĞRU kaydı açar ya da düğme hiç yoktur; silinmiş, iptal edilmiş ve arşivdeki kayıtta yanlış kayıt açılmaz; yetkisi olmayan kullanıcıda ne olduğu anlaşılır.
(S5) Defter Türü sorusu: yalnız yetkiliye ve bir kez çıkar, hiçbiri seçili gelmez, seçmeden kaydedilmez, Vazgeç yeniden sordurmaz, kaydedince üst başlık değişir; Fatura Ayarları'ndaki öbür değerler değişmez.
(S6) "Kayıtlar değişti; yeni sayılar için Ön İzle'ye basın." doğru zamanda ve bir kez çıkar; ön izlemesiz alınan PDF ekrandakiyle çelişmez; hesap sürerken düğmelere üst üste basmak, raporu değiştirmek ve sayfadan çıkmak bozmaz.
(S7) Görünüm: 1440, 1366 ve 390 pikselde taşma, üst üste binme, kesik yazı yok; yeni düğme ve kutular aynı satırdaki komşularıyla aynı yazı ailesi, punto ve yüksekliktedir (ders 57); çok TOPLAM'lı raporda kaydırınca satırlar okunur; öbür raporların görünümü önceki kodla aynıdır.
(S8) Rol: Muhasebe görür; Personel ve Uzman yetkisine göre; Banka Raporları olmayan kullanıcıda ad yerine kod. Arşiv görünümünde (devredilmiş yıl) raporlar ve notları doğrudur, yazma düğmesi yoktur.
(S9) Yazım: programın ürettiği her ad kurala uyar; her cümle açık Türkçedir, gösterdiği yer vardır.
(S10) Boş şirkette, tek kayıtlı şirkette, geçmiş ve gelecek dönemde ekran doğru ipucunu verir; hata iletisi çıkmaz.

'''+BILINEN+'''
## Ne ara
(a) Ekranı aç, resmini çek ve resme BAK: sayının yanında görünümü de oku. Aynı veriyi (zengin: satış, iade, gider türleri, stok, POS, çek, Şüpheli Alacak, KDV mahsubu; uzun ad ve büyük tutar da olsun) ekrandan, PDF metninden ve Excel hücrelerinden yan yana karşılaştır.
(b) İnsan hızı ve klavye: Tab sırası, Enter, Esc, tarih kutusuna rakam rakam yazma, hızlı rapor değiştirme, iki pencere aynı anda.
(c) Yavaş ve düşen yanıt (taklidi eylemden ÖNCE kur): 120 saniye sınırının cümlesi, yeniden deneme.
(d) Rapor listesinin adını / grubunu kullanan öbür yerler: arama, sık kullanılanlar, Finans Raporları'ndan geçişler, telefon.
(e) Hangi yanlış kod `test/e2e/senaryo-mali-tablo-255.mjs`'i geçerdi?
'''+ORTAK+kural('dk-tablo-ekran')
for ad,t in (('dk-tablo-hesap',A),('dk-tablo-ekran',B)):
    assert '@AD@' not in t
    open(K+ad+'-istem.txt','w',encoding='utf-8').write(t); print(ad,len(t))
