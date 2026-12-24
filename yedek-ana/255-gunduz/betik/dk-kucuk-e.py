import re
K='/home/user/ofis---y-netimi/docs/devir/2.5.5-DEVAM/'
kaynak=open('/tmp/claude-0/s/464153500745/scratchpad/dk-gunluk.py',encoding='utf-8').read()
KURAL=re.search(r"KURAL='''(.*?)'''",kaynak,re.S).group(1)
AD='dk-kucuk-e'
k=KURAL.replace('@AD@',AD)
assert k.count('`/root/destek-ortam/gunluk`')==1
k=k.replace('`/root/destek-ortam/gunluk`','`/root/destek-ortam/kucuk-e`')
t='''Sen DestekOfis 2.5.5'te bağımsız DAR KONTROL incelemecisisin. `kucuk-e` paketini incelersin: şirket yetkisi, görev listesi, yönetim sayfasının formları, devir cümleleri, telefon okuyucuları, WhatsApp'ın elle gönderilen metinleri ve ekran küçükleri. Yalnız HATA ararsın; iddiaları GERÇEK programda çürütmeye çalışırsın.

## Kapsam (yalnız bu fark)
Depo /home/user/ofis---y-netimi; kendi ağacın: `git reset --hard ccc2fc040`, `git log --oneline -1` ile doğrula, `git sparse-checkout set --no-cone '/*' '!/docs/kanit/'`, `ln -s /home/user/ofis---y-netimi/node_modules node_modules` (`npm ci` YOK).
FARK (iki parça): (1) `git diff t255-kucuk..ccc2fc040 -- client server test`; (2) derlenmiş pakete ana oturumun elle yaptığı beş küçük yama: `git diff --word-diff=porcelain t255-taban..t255-kucuk -- client/assets/app-b419c601a3.js | grep -E '^[+-]' | cut -c1-600` (dosya çok uzun satırlı: yalnız değişen parçayı bas).
ÖNCEKİ KOD: `git worktree add --no-checkout --detach /root/destek-ortam/dk-kucuk-e/eski t255-taban`, o klasörde aynı sparse ayarı, `git checkout`, aynı node_modules bağı. Kendi klasörün `/root/destek-ortam/dk-kucuk-e`. Bu görev metni kendi ağacında yok; ana depodan okunur.

## Kararlar (AYNEN / baş mimar)
- Kullanıcı (23.12.2026): "Hepsinde öneri" (plandaki küçük maddeler).
- Şirket yetkisi (kullanıcı 14.11.2026: "bana sorun varsa önerilerini uygula"; öneri uygulandı): yetkili olduğu tek şirket silinen kullanıcı ilk şirkete düşmez, 'Yetkili olduğunuz şirket yok; yöneticinize başvurun.' görür. Yönetici ve ana şirkete yetkili kullanıcı etkilenmez.
- DEVİR NEDEN DURDU (kullanıcı 27.11.2026, AYNEN): "devir yapılırken bir sebeple duruyorya, nedenini kullanıcıya açıkça türkçe yazsın program" → devirle ilgili her cümle açık Türkçe, yazdığı adım DOĞRU ve yapılabilir olur.
- Kalıcı ürün kararı: pasif düğmenin nedeni görünür yazıdır.
- KİME KAÇ KEZ (kullanıcı 31.10.2026 "a"; WhatsApp): (1) kesin ALMADIYSA sayılmaz; (2) ALMIŞ OLABİLİRSE elenir, tek yol onaylı Yine de Gönder; (3) ALDIYSA aynı dönemde elenir. Bu paket kuralı DEĞİŞTİRMEZ.
- BAŞ MİMAR KARARLARI (değerlendir): oturumdaki kilit cümlesinde gün yazılmaz · telefonda yalnız ülke kodundan hemen sonraki, parantez içindeki TEK '(0)' atlanır · tutar biçimine yalnız 'depozito' adı eklenir · 'Notu Kaydet' dokunulmamış kutuyu yazmaz · bütün şirket kutuları ELLE kaldırılan kullanıcı bugünkü gibi 001'dedir · kişiye göre süzülen görev listesinde süzgeç 500 sınırından önce uygulanır · ekranda kutusu olmayan yetki kişinin kaydında AYNEN taşınır.

## İddialar (her birine hüküm ver)
(K1) Yetkili olduğu bütün şirketler silinmiş kullanıcı HİÇBİR yoldan başka şirketin verisini okuyamaz, yazamaz, indiremez, canlı olayını almaz: masaüstü istekleri, `hofCompany` / `hofArchive` ile gelen istek, rapor / PDF / Excel, belge ve mesaj arşivi indirme, telefon sayfası, uzaktan görüntüleme, olay akışı, yönetim sayfası (yönetim yetkisi verilmiş ama yönetici olmayan rol). Ekranda kartı ve iki düğmesini görür; yönetici şirket atayınca yeniden giriş yapmadan çalışır.
(K2) Şirketi olan hiç kimsenin gördüğü değişmez: yönetici, 001'e ya da birden çok şirkete yetkili, yetki kaydı hiç olmayan / bozuk olan, bütün kutuları elle kaldırılmış kullanıcı; kimlik doğrulanmadan çağrılan uçlar da önceki yanıtı verir.
(K3) Görevler: ofiste 500'den çok açık görev varken de herkes kendisine verilen VE kendisinin verdiği görevlerin tamamını önceki sırayla görür; rozet ve acil uyarı doğru sayar; `tasks.viewAll` yetkisi olmayan kişi `given=1`, `mine=1` ya da başka parametreyle başkasının görevini göremez.
(K4) Sütun ekleme, gizleme, geri alma ve Silinenler'den sütun geri getirme öbür bilgisayarda açık tabloyu yeniler; açık kart, yazılmakta olan hücre, süzgeç ve sıralama bozulmaz; başka olaylar değişmez.
(K5) Devir düzeltme oturumunda cümlelerin söylediği her adım yapılabilir ve sonucu doğrudur: kilit geriye alınır, düzeltilir, Bitir'e basılır → kilit oturumdan ÖNCEKİ günündedir (kullanıcı kilidi oturumda birden çok kez, ileri ya da geri oynatmışsa da; 001 ve 002). Vazgeç'ten sonraki kart 'Neden Duruyor' demez; süre dolunca der; 0 nedende kırmızı rozet yok; Yönetim'deki 'Şirket Bakımda' penceresinin düğmesi doğru şirketin doğru yerini TEK yeni sekmede açar.
(K6) Üç telefon okuyucusu (kart düğmesi, 'Kime?' kutusu, sunucu) her yazılışta aynı numarayı verir; önceden doğru okunan hiçbir numara değişmez.
(K7) Yönetim'in üç formu (Ofis Adı, Eksi Bakiye Denetimi, Ağ): kayıtlı değer okunmadan Kaydet'e hiçbir yoldan (fare, Enter, hızlı sekme değiştirme, yavaş ya da düşen yanıt) basılamaz; okununca açılır; dokunmadan kaydetmek hiçbir değeri değiştirmez.
(K8) Yetkiler: bir kullanıcının yetki paneli açılıp dokunmadan kaydedilince yetkileri bayt bayt aynı kalır; rolü ne olursa olsun yeni kullanıcı rolünün yetkilerini eksiksiz alır; kutu işaretlemek / kaldırmak yalnız o yetkiyi değiştirir.
(K9) Görev satırı, Kaydı Sil onayı ve reddedilen belge bildirimi doğru kaydın / dosyanın adını söyler; iç kod görünmez; Kayda Git doğru kaydı açar (aynı kimlik iki sekmede, kayıt silinmiş, kayıt başka sekmede).
(K10) WhatsApp'ın ELLE gönderilen metinleri borçlu, alacaklı, sıfır bakiyeli, vadesi geçmemiş ve şüpheli alacağı olan caride duruma uygun ve düzgün Türkçedir; kullanıcının önceden değiştirip kaydettiği şablon AYNEN çalışır; kimin listeye girdiği değişmez.
(K11) Paketteki beş yama: DEPOZİTO sütunu öbür para sütunları gibi biçimlenir, değer değişmez; 'Notu Kaydet' dokunulmamış kutuyu yazmaz, dokunulmuşu yazar, silinen notu siler, tablodaki sonraki değişiklik görünür; paketin geri kalanı bayt bayt aynıdır.
(K12) Küçük ekran: Kasa, Cari, Taksitler ve Stok penceresinin üst satırı 1366 ve 390 pikselde taşmaz, düğme yazısı kırılmaz; komşu düğmelerle aynı görünür.

## Bilinenler (bulgu sayma)
- Kişiye göre süzülmeyen görev listeleri 500 satırla sınırlıdır. Tire ile bitişik yazılmış dosya no numaraya katılır.
- 'DEPOZİTO' sütununa ay sayısı yazılmışsa '2' → '2,00' görünür (FİYAT'ta da böyle). SATIŞ gibi adlar biçimlenmez.
- Bütün şirket kutuları elle kaldırılan kullanıcı 001'i görür. Açık duran pencere, şirketi silinince 'Bu pencerenin şirketi artık yok' der; yenileyince kart gelir.
- Taksitler penceresi 390 pikselde 7 piksel taşar; şirketi olmayan hesapta telefondaki şirket kutusu boştur (önceden de).
- '2.5.4 ile devredilmiş dosya' gerçek bir sınıftır, sınanır; 2.5.3 ve öncesiyle devredilmiş gerçek dosya YOKTUR.

## Ne ara
(a) K1 / K2: `server/` altında şirket seçen HER yolu listele (`selectedFor`, `accessOf`, `companies.get`, `hofCompany`, telefon oturumu, zamanlayıcılar, olay yayını) ve yetkisiz kullanıcıyla GERÇEK istek at; şirket silinirken açık olan oturum, silinen şirket Silinenler'den / yedekten geri gelirse, yeni şirket açılırsa.
(b) K3: 520+ görev, tamamlanmış / silinmiş görev, devre dışı kullanıcı, aynı anda atama; hız: 10.000 görevle rozet isteği.
(c) K5: gerçek devir + Devri Yenile (2.5.4 ile devredilmiş dosyada da); kilit yokken, kilit K'den önceyken, oturum süresi dolunca, Bitir reddedilince.
(d) K6: en az 60 yazılış (boşluk, tire, nokta, iki numara, '00', parantezli ülke kodu, '(0)' başta / ortada / sonda, dahili no, harf); üç okuyucu yan yana, önceki kodla farkı.
(e) K8: her rol × yeni kullanıcı × var olan kullanıcı; 2.1.0 göçünden geçmiş kullanıcı; özel rol.
(f) Yavaş yanıt ve düşen yanıt taklidini eylemden ÖNCE kur.
(g) TESTLERİN DİŞİ: `test/kucuk-255.test.mjs` hangi yanlış kodu geçirirdi?
ANA OTURUM KOŞTU ya da KOŞACAK (yeniden koşma): paketin kendi testleri iki saat diliminde ve eski kodda, komşu testler, gizli kabul (98 / 98), dokunmadan kaydet taraması.

'''+k
assert '@AD@' not in t
open(K+AD+'-istem.txt','w',encoding='utf-8').write(t)
print(len(t)); print(t[t.index('## Kurallar'):][:5200])
