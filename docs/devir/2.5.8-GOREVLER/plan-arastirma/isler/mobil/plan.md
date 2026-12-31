# İş 18 — telefonda bütün cariler ve bütün stok (S-258-2 = A)

Depo v2.5.7 (`/home/user/ofis---y-netimi`, dokunulmadı). Betikler ve çıktılar bu klasörde. Denenen çözüm: `deneme.patch` (yalnız client/mobil; kopya silindi).
Üç parça: **18/1** ofise bağlıyken (onaylı) · **18/2** ofis kapalıyken bulut özeti (soru) · **18/3** "Listeye Dön" (soru). Sonda öbür mobil listelerin tablosu.

### 18/1) Ofise bağlıyken: kaydırdıkça devamı gelir (cari + stok)
- BUGÜN: 60 carili, 60 ürünlü ofis. `ekran-60.mjs` → `ekran-60.txt`: Genel Bakış "60" der; Cari listesi `"50 kayıt"`, 50 satır, son satır "Örnek Cari 50"; en alta kaydırınca yine 50. Stok aynı: `"50 ürün"`, son "Örnek Ürün 50".
  Görüntüler: `bugun-cari-ust.png`, `bugun-cari-alt.png` (stok: `bugun-stok-ust.png`, `bugun-stok-alt.png`). 50'den çok carisi olan her ofiste. 51. cari yalnız aranırsa bulunur; "50 kayıt" yazısı da yanlış bilgi verir.
  60 / 500 / 2.000 / 10.000 carili ofiste de listede hep 50 satır (`olcum.mjs` → `olcum.txt`, programın Excel yüklemesiyle): sayfa isteği 3 / 10 / 28 / 226 ms, son sayfa 3 / 8 / 26 / 193 ms, yanıt hep 36 KB (makine yüklüydü, süreler kaba).
  Arama: 50'den çok cari varsa sunucuda, bütün carilerde arar ("Cari 60" bulundu) ama sonucun da yalnız ilk 50'si gelir ("örnek" 60 cariye uyar, "50 kayıt" yazar).
  Ayrıca sunucunun bulduğu satırı telefon bir kez daha yalnız ad / cari no ile süzüyor: "0500 111" için sunucu 1 cari buluyor, ekran `"0 kayıt"`.
- NEDEN VE YERİ: `client/mobil/app.js:52` ve `:53` `load()` `limit=50` ister, devamını istemez. `:76` `listSearch()` aynı sınırla arar. `:72` `renderAccounts` / `:73` `renderStock` gelen satırları yeniden süzer ve gelen satır sayısını "toplam" gibi yazar.
  Sunucunun sayfalama yolu HAZIR (offset; imleç yok): `server/lib/mobile.mjs:60-70` `listQuery` (limit en çok 100, offset), `:87` ve `:95`; `server/routes/accounts.mjs:743-747` `pageOf`; `server/routes/stock.mjs:177-183`. Yanıtta `total`, `offset`, `hasMore` var. Sunucu değişmez.
- ÇÖZÜM: listenin dibine yaklaşınca sonraki 50 kendiliğinden gelir; dipte masaüstündekiyle aynı düğme durur: "Daha Fazla Göster · 10 cari daha" (`client/assets/hof-accounts.js:447`). Telefonda doğal olan kaydırmadır; düğme, bağlantı kopunca yeniden denemek için gerekir (`deneme-dugme.png`).
  1. Cari ve stok TEK parça: `LISTS` tablosu + `takeFirst`, `loadMore`, `watchMore` (IntersectionObserver).
  2. Aynı sayfa iki kez gelmez: `moreBusy` kilidi. Arama, sayfa, şirket ya da kart değişince geç gelen yanıt atılır (var olan `requestGeneration`).
  3. Satır atlanmaz: her istek önceki sayfanın son 10 satırıyla örtüşür (`limit=60&offset=yüklenen-10`). Örtüşme aynıysa yeni satırlar eklenir. Farklıysa (araya cari girdi / silindi) yüklenen kısım + 50, 100'erlik isteklerle baştan okunur ve yeniden çizilir.
  4. Arama her zaman sunucuda; gelen sonuç yeniden süzülmez (yazarken ekrandaki satırlar yine hemen süzülür). Aramanın devamı da kaydırınca gelir. Sonuç: telefonda da masaüstündeki gibi telefon / adres / grup ile bulunur.
  5. Sayı "50 / 60 kayıt" yazar, hepsi gelince "60 kayıt". Sıra bugünkü gibi: cari No'ya, stok kritik ürünler önce sonra ada göre.
  6. `client/mobil/ozet.js` `data()` `hasMore`'u kendisi hesaplar. Yapılmazsa sunucu kapalıyken 60 carili özette 50'de kalır, 2.000 carilide `hasMore` hiç bitmez (`ozet-sayfa.txt`, bugünkü dosya: N=60 → `hasMore false`, N=2000 offset=500 → 0 satır, `hasMore true`).
  7. `client/mobil/sw.js:5` önbellek adı `v6` → `v7`; yoksa kurulu telefon sunucu kapalıyken eski listeyi açar (önbellek yalnız ad değişince yenilenir; okundu, koşulmadı).
  DENENDİ (`dene.txt`; 230 cari): 50 → 100 → araya cari eklenince 200 / 231, tekil 200 → 3 cari silinince 228 / 228, eksik ve fazla satır yok, sıra sunucuyla aynı. 12 hızlı kaydırma + çift dokunuş: 4 istek, yinelenen 0. Hata → düğmeyle sürdü. Stok 60 / 60.
  Yamada kalan eksik (kod ajanı tamamlar): arama isteği hata verirse `searching` açık kalıyor, düğme gelmiyor. Aynı farkla var olan testler: `mobil-247` + `mobil-ozet-247` 30/30; ekran `senaryo-mobil-247` 77 geçti 0 kaldı, `senaryo-mobil-ozet-247` 34 geçti 0 kaldı.
- AYNI KODU KULLANAN YOLLAR: Genel Bakış (`app.js:56`, yalnız `total`), kart açma / dönüş (`:83`, `:262`), kayıt sonrası kart (`client/mobil/yazma.js:273`), çevrimdışı liste (`ozet.js` `data`), rapor cari araması (`:140`, ayrı uç, değişmez). Para hesabı ve öbür modüller etkilenmez.
- NASIL BOZULUR?: araya ekleme · yüklenen kısımdan silme / pasife alma · cari No değişip satır yer değiştirme · stokta ürünün kritiğe düşüp başa geçmesi · aynı adlı iki cari (kimlikle ayrılır) · hızlı kaydırma, çift dokunuş · sayfa gelirken arama yazma, şirket değiştirme, kart açma ·
  aramayı silme · tam 50 / 51 / 100 kayıt · boş liste · yarıda bağlantı kopması ve özete geçme (canlıda 600 yüklüyken özette 500 var) · yetkisiz kullanıcı · çok hızlı kaydırmada kapıcı sınırı (cihaz başına dakikada 300 istek; 10.000 cari = 200 istek).
- TESTLER: yeni `test/e2e/senaryo-mobil-liste-258.mjs` (`dene.mjs` temel alınır; ekrandaki adlar = masaüstü API'sinin adları, sırayla; cari ve stok; arama; ekleme / silme; geciktirilmiş yanıt; şirket değişimi) + ci.yml satırı; `test/mobil-ozet-247.test.mjs`'e çevrimdışı `hasMore` denetimi.
  Hangi yanlış kod geçerdi? Örtüşmesiz offset (silme adımı düşürür), kimlikle ayıklamayıp yineleyen (ekleme), yalnız satır sayısına bakan (ad sırası düşürür), yalnız cariyi düzelten (stok adımı).
  Komşular: `mobil-247`, `mobil-ozet-247`, `mobil-ozet-olcek-247`, `mobil-yazma-247`, `yazim-duzeni`, `ci-kapi-listesi`, `kanit-araci`, `lisans-servisi-izolasyonu`, `platform-tasinabilirlik` testleri; e2e `senaryo-mobil-247`, `-ozet-247`, `-yazma-247`, `-eslesme-247`, `-tunel-247`, `-iphone-248`.
- ÇELİŞKİ DENETİMİ: `docs/devir/2.5.8-IS-LISTESI.md:48-50` (iş 18, S-258-2 = A); `docs/2.4.7-IS-LISTESI.md:171-172` (mobil özet ölçümü M-H1 / M-H2: telefona gereksiz büyük yanıt gitmez — sayfa 36 KB, korunur). 50 sınırı için kullanıcı kararı bulunmadı. Çelişki yok.
- DOSYALAR: `client/mobil/app.js`, `ozet.js`, `styles.css`, `sw.js`; testler yukarıda; `.github/workflows/ci.yml`, `package.json`.
- BOYUT VE RİSK: küçük (ürün farkı ~40 satır, sunucu değişmez). Para çekirdeği değil. 18/2 ve 18/3 ile aynı ajana; beklediği iş yok. 1.000'lerce satır yüklüyken gerçek iPhone'daki akıcılık DENENMEDİ → elle deneme listesine.
- SONUÇ: YAPILIR.

### 18/2) Ofis bilgisayarı kapalıyken: buluttaki özet
- BUGÜN: 2.000 carili ofis (`olcum.txt`): özette 500 / 2.000 cari ve ilk 50 carinin ayrıntısı var. Telefon bunun da yalnız ilk 50'sini gösterir; 18/1 ile 500'e çıkar. Arama yalnız özetteki 500 caride arar, 501. cariye "Kayıt bulunamadı" der (`ozet-sayfa.txt`: "Cari 499" 1 satır, "Cari 501" 0 satır). 60 ve 500 carili ofiste eksik yok. Seyrek (500'den çok carili ofis + ofis kapalı).
- NEDEN VE YERİ: `server/lib/mobile-sync.mjs:24-27` `carSatir 500, cariAyrinti 50, stokSatir 500, stokAyrinti 30`; `:144` ve `:152`. Kırpma `:166-170`: şifresiz metin 3 MB'ı aşınca ayrıntılar atılır (`:28` 6 MB'ın yarısı). Arama `client/mobil/ozet.js` `data()`.
- ÇÖZÜM (öneri A): listenin tamamı özete girer, ama satır yalnız ekranda görünen alanları taşır (cari: ad, no, bakiye; stok: ad, kod, kategori, miktar, birim). `kullaniciOzeti()` listeyi `hasMore` bitene dek okur (uç en çok 5.000 verir), her okumadan önce sıra verme (M-H2) sürer. Ayrıntı 50 / 30 kalır.
  Bedeli (`olcum.txt`; cari, tek kullanıcı, tek şirket; kart hareketleri az olan veri):

  | Cari | Bugün zarf / ham | Hepsi, ince satır | Hepsi, bugünkü satır |
  |---|---|---|---|
  | 500 | 42 KB / 488 KB | ~34 KB / 199 KB | — / 488 KB |
  | 2.000 | 42 KB / 488 KB | ~103 KB / 408 KB | — / 1.565 KB |
  | 10.000 | 42 KB / 488 KB | ~468 KB / 1.525 KB | — / 7.311 KB (ayrıntılar kırpılırdı) |

  Satır 735 → 142 bayt. Kabaca 2.500 cariye kadar şifresiz özet bugünkünden KÜÇÜK olur. Yükleme sıklığı değişmez (15 dakikada bir, günde en çok 40; `mobile-sync.mjs:21-23`).
  CANLI SERVİS DEĞİŞİKLİĞİ GEREKMEZ: kapıcının sınırı 8 MB (`server/lib/kapi-protokol.mjs:24`), içerik şifreli tek parçadır, kapıcı satırı bilmez. Değişiklik yalnız programda ve telefon sayfasında.
- AYNI KODU KULLANAN YOLLAR: `ozet.js` Genel Bakış (`total`), liste, arama; kapanışta son yükleme; iki şirket ve üç kullanıcı (özet kullanıcı başına ayrı, boyut çarpılır); yetkisiz bölüm özete girmez (K23).
- NASIL BOZULUR?: iki şirket × 3 kullanıcı × 10.000 cari (8 MB ve 3 MB eşiği) · eski sürüm telefon sayfası + yeni özet · 5.000'den çok caride ikinci okuma sırasında ekleme (kimlikle ayıklanır) · yükleme sürerken masaüstünün beklemesi · program kapanırken 5 sn sınırı.
- TESTLER: `test/mobil-ozet-247.test.mjs` + `test/mobil-ozet-olcek-247.test.mjs`'e: 501. cari ve ürün özette, bakiye = masaüstü; satırda adres / vergi no / not YOK; ilk 50 ayrıntı duruyor. Yanlış kod: sınırı 5.000 yapıp gerisini atan → sınır testte küçültülüp ikinci okuma zorlanır.
  Son adayda mobil özet ölçümü: `test/t9-248/mobil-ozet-olcum.mjs` (veri `tools/olcek-210.mjs --asama veri`; 3.000 cari, 100 bin satır; `flock` ile). Bu turda koşulmadı (yönerge). 29.10.2026 sonucu: kullanıcı başına 450 KB, 3 kullanıcı 1,35 MB (`docs/2.4.7-IS-LISTESI.md:171`). `docs/mobil/M3-TASARIM.md:38-39` güncellenir. Kâhin `test/bagimsiz/mobil-erisim` yeniden koşulur.
- ÇELİŞKİ DENETİMİ: `docs/mobil/M3-TASARIM.md:38-44` (500 + 50 / 30, tasarım tercihi; kullanıcı kararı değil), `docs/2.4.7-IS-LISTESI.md:69` (Q3, günde 40 yükleme) ve `:171-172`. Çelişki yok; 500 sınırı ilk kez kullanıcıya soruluyor.
- DOSYALAR: `server/lib/mobile-sync.mjs`, `client/mobil/ozet.js` + `app.js` (not satırı), iki test, `docs/mobil/M3-TASARIM.md`.
- BOYUT VE RİSK: küçük; para çekirdeği değil. 18/1'den sonra, aynı ajan. Stok satırının boyutu ayrıca ÖLÇÜLMEDİ.
- SORU: Ofiste 2.000 cariniz var ve bilgisayar kapalı. Telefonda son bilgilere bakıyorsunuz; bugün en çok 500 cari var, 501'inciyi arayınca "Kayıt bulunamadı" diyor.
  A) Bütün cariler ve ürünler ad, no ve bakiye / miktarla görünsün; hareketler yine yalnız ilk 50 cari ve ilk 30 üründe. **(Öneri: küçük iş, canlı serviste değişiklik yok, buluta giden kişi bilgisi satır başına azalır.)**
  B) 500 kalsın; listenin sonunda "500 / 2.000 — kalan cariler ofis bilgisayarı açılınca görünür" yazsın.
  C) Uç nokta, böyle kalsın.
- SONUÇ: SORULUR. Yanıt B ya da C ise 18/1 yine tek başına yapılır.

### 18/3) "Listeye Dön" listeyi baştan açıyor
- BUGÜN: `ek-listeler.txt`: "Cari 2" arandı (11 satır, kaydırma 278), kart açıldı, "← Listeye Dön" → arama kutusu boş, 30 satır, kaydırma 0. 18/1'den sonra daha çok hissedilir: 120. cariye inen kullanıcı dönüşte 1. satırdan başlar. Her ofiste, telefonda her kart açılışında; sayı kaybı yok.
- NEDEN VE YERİ: `client/mobil/app.js:262` `act==='back'` → `:42` `setPage()` `listQuery`'yi siler ve `load()` çağırır.
- ÇÖZÜM: kart açılırken kaydırma yeri saklanır; dönüşte yüklenmiş liste, arama ve yer geri çizilir. Kartın yanıtındaki güncel bakiye / miktar listedeki satıra yazılır (telefondan tahsilat girildiyse eski bakiye görünmesin). ↻ yine baştan okur.
- AYNI KODU KULLANAN YOLLAR: `detail()` `:83`, `yazma.js:273` (kayıttan sonra kart yenilenir), alt menü düğmeleri (baştan açar, değişmez).
- NASIL BOZULUR?: kartta tahsilat girip dönme (bakiye eski kalırsa hata) · kart açıkken şirket değiştirme · oturumun düşmesi · çevrimdışına geçiş.
- TESTLER: aynı e2e (`senaryo-mobil-liste-258`): 120. cari → tahsilat → dönüş; arama, yer ve yeni bakiye = API. Yanlış kod: listeyi saklayıp bakiyeyi yenilemeyen.
- ÇELİŞKİ DENETİMİ: GECMIS-KARARLAR ile 2.4.x / 2.5.x iş listelerinde "Listeye Dön" için karar bulunmadı.
- DOSYALAR: `client/mobil/app.js`. BOYUT VE RİSK: küçük; 18/1 ile aynı ajan. Denenmedi (yamada yok).
- SORU: Telefonda listede 120. müşteriye indiniz, kartını açıp geri döndünüz. Bugün liste en baştan açılıyor, arama da siliniyor.
  A) Kaldığı yere, aramasıyla dönsün. **(Öneri: müşterileri sırayla gezen kişi her seferinde baştan inmez.)**  B) Yalnız arama korunsun, liste baştan açılsın.  C) Böyle kalsın.
- SONUÇ: SORULUR.

## Öbür mobil listeler (yalnız bilgi; onaylı düzeltme cari ve stok içindir)

| Yer | Sınır | Kanıt | Kullanıcıya söyleniyor mu |
|---|---|---|---|
| Genel Bakış | 20 istenir, yalnız toplam gösterilir | `app.js:56` | eksik yok |
| Finans: Kasa | yalnız bakiye, liste yok | `mobile.mjs` `transformMobile` "cash" | eksik yok |
| Finans: Banka hesapları | telefon sınır göndermez | `app.js:55` (okundu, çok hesapla koşulmadı) | — |
| Cari kartı › Son Hareketler | son 30 (35 hareketin 30'u) | `app.js:83`, `ek-listeler.txt` | Hayır; Cari Ekstre PDF tamamını verir |
| Stok kartı › Son Hareketler | son 30 (36 hareketin 30'u) | aynı | Hayır; stok kartında PDF de yok |
| Raporlar önizleme | ilk 200 satır | `report-center.mjs:54`, `app.js:195` | Evet; PDF / Excel tamamı |
| Rapor › Cari Ara | ilk 20 (30 cariden 20'si) | `accounts.mjs:831`, `ek-listeler.txt` | Hayır; daha çok harf yazılır |
| Taksit, Fatura, Görev, Çek | mobilde liste ekranı yok (taksitler rapor olarak) | `app.js:41` sayfa listesi | — |
| Bulut özeti › kart ayrıntısı | ilk 50 cari / 30 ürün | `mobile-sync.mjs:25,27` | Evet ("ayrıntısı son özette yok") |
