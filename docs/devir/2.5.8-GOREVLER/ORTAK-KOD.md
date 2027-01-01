# 2.5.8 kod ajanları — ortak yönerge

Ana oturum yazdı (31.12.2026). Kullanıcı yanıtları 31.12.2026 07.47'de verdi; ilk dalga saat 10.00'da başlar. Kararı S-258-6 = B: bütün işler TEK SÜRÜMDE (2.5.8) çıkar. Bağlamınızdaki CLAUDE.md aynen geçerli; burada yalnız bu sürüme özgü olan yazılı.
Okunacaklar, sırayla: görev metniniz → görevinizde adı geçen plan bölümü (`docs/devir/2.5.8-GOREVLER/plan-arastirma/isler/<ad>/plan.md`, yalnız kendi işinizin başlığı) → `docs/BAGIMSIZ-DOGRULAMA-PRENSIBI.md` §5.

## Çalışma yeri
- Kendi worktree'niz ve dalınız: `ajan-258-<ad>`; taban commit görev metninde. Her commit'ten sonra ve iş bitince YALNIZ `git push origin HEAD:refs/heads/claude/ajan-258-<ad>` (ağ hatasında artan beklemeyle 4 kez; zorla gönderme yok). Çalışma dalına, master'a, etiketlere gönderme yok.
- Yarım iş uzun durmaz: anlamlı her adımda, en geç yarım saatte bir commit + gönder (yarımsa iletisi "ara:" ile başlar). Ana oturum ayrıca 10 dakikada bir ağacınızdaki commit edilmemiş işi `claude/ajan-258-<ad>-anlik` dalına yedekler; ağacınıza dokunmaz. Bu yüzden ağacınıza yalnız depoya girebilecek dosya yazın; ara çıktı kendi not klasörünüze.
- `node_modules` ana depodan bağlanır (`ln -s /home/user/ofis---y-netimi/node_modules node_modules`); `npm ci` / `npm install` YOK, yeni paket YOK.
- Not, betik ve ara çıktı kendi klasörünüzde: `/tmp/claude-0/s/464153500745/scratchpad/kod258/<ad>/`. Eski sürüm kopyası gerekiyorsa orada `git archive <etiket> client server bulut test tools package.json | tar -x`; iş bitince yalnız kendi tam yolunuzla silinir.
- Commit yalnız kendi yollarınızla (`git add <yol>`). Commit iletisi Türkçe; sonunda iki satır, aynen: `Co-Authored-By: Claude <noreply@anthropic.com>` ve `Claude-Session: https://claude.ai/code/session_01EhegDvmPQ9hx2ibfitm6og`. Model adı koda, commit'e, rapora yazılmaz.

## İkinci dalga (31.12.2026 15.00'ten sonra başlayanlar)
- Taban ORTAK DENEME AĞACI'dır (`claude/ajan-258-birlesim2`; commit görev iletisinde). İçinde: Teklif ve Sipariş (göç 71), WhatsApp yenilemesi, Devir Sayıları, Taksit Kartı A, Devir (belge ve bağ), Silinenler 1. adım. Plandaki satır numaraları kaydı; yer işlev adıyla aranır. "Eski kod" kırmızısı TABAN commit'in kopyasında görülür; müşterideki sürümle (v2.5.7) karşılaştırma ayrıca yazılır.
- Hata sandığınız şeyi önce `docs/devir/2.5.8-SORULAR-2.md`'de arayın: oradaysa kullanıcıya sorulacak listededir, yeni bulgu değildir ve düzeltilmez; bir adımınız onun sayısını değiştirirse raporda yazılır.
- Birleşmiş paketlerin raporları `docs/devir/2.5.8-DEVAM/{devir,devir-sayi,kart,kurtarma,teklif-sunucu,teklif-ekran,whatsapp}/RAPOR.md`: değiştirdiğiniz işlevin orada anlatılan kuralı bozulmaz. Hepsinin yeni testleri (`test/*-258.test.mjs`) komşunuzdur.
- RASTGELE DİZİNİN KARIŞIMI değişen işlevi çağıran HER işlemi içerir (silme, stoktan iade, faturadan iade, iptal, geri yükleme, karttan ve çekle tahsilat). Taksit Kartı A'da ajanın karışımında bozulan 0'dı; ana oturum stoktan iade + borç silme ekleyince gerileme çıktı.
- ÜÇ GİZLİ KOMŞU (ortak ağacın tam testinde çıktı): para tablosuna yazan her yeni SQL `test/banka-210-post-statik` + `test/bank-post-izinli.json`'a girer · yeni göç ya da yetki `test/banka-210-goc` · banka hesabına bağlı ödemeye dokunan yol, BANKA YETKİSİ OLMAYAN kullanıcıyla da denenir (`bank.move` yok, cari yetkileri var): 2.5.7'de yapabildiğini yapabilmelidir.
- Kâhin bakımı 1 birleşene kadar iki adım zaten kırmızıdır, sizin işiniz değildir: kahin-cari'de d62 A12 / A15 / A16; muhasebe sürücüsünde s27, s50, s52, s204a, s232. Bunların DIŞINDA bir fark görürseniz sizindir.

## Üçüncü dalga (31.12.2026 19.00'dan sonra başlayanlar; "İkinci dalga"nın bütün maddeleri de geçerlidir, yalnız taban değişti)
- Taban görev iletisindeki commit'tir (`teklif-fatura`: ortak ağaç `claude/ajan-258-birlesim3`; `kart-c`: `claude/ajan-258-iade-62`). İkinci dalganın tabanına ek olarak içinde: onaylanan düzeltmeler (S-258-57 … 60, 66, 67), Raporlar, Mobil 1–3, Stok-Banka 1–2, Devir-Fatura, Taksit Kartı B, WhatsApp, taksitli faturada indirim (S-258-14). Bu tabanın tam `npm test`'i 31.12.2026'da koştu: 10.912 test, üç eski beklenti düzeltildi, kalan kırmızı yok.
- Aynı anda yazılan komşular: `kart-c` (`obligation-queue.mjs`), `teklif-fatura` (`offers.mjs`, `invoices.mjs`, `hof-invoices.js`, `hof-teklif.js`), ana oturumda S-258-68 (`stock.mjs`, `invoices.mjs`'nin iade yolu, `plans.mjs`), öbür oturumda YETKİ (yetki denetimleri, düğme görünürlüğü). Onların işlevlerine dokunmanız gerekiyorsa en küçük satırla dokunun ve raporun 3. bölümünde yazın.
- Şüpheli alacağın aynı gün kuralı (S-258-11 ve 59 = A): ödeme, kendisinden SONRA yazılan şüpheli kaydı kapatmaz. Komşu testi `test/supheli-ayni-gun-bagli-258.test.mjs`.
- Ortak ağaçta kahin-cari'de iki yer kırmızıdır, sizin işiniz değildir: d62'nin S-258-59 hücreleri ve yeni k54 senaryoları (cari modelinin 55. bakımı daha birleşmedi; `kart-c`'nin tabanında birleşik). Bunların DIŞINDA bir fark görürseniz sizindir.

## Dördüncü dalga (01.01.2027'den sonra başlayanlar; önceki iki bölümün maddeleri de geçerlidir, yalnız taban değişti)
- Taban görev iletisindeki commit'tir (ortak ağaç: Teklif → Sipariş → Fatura, Taksit Kartı A–C, iade ve indirim düzeltmeleri, YETKİ, Raporlar, Ekran, Devir üçlüsü, Mobil, Stok-Banka, WhatsApp). Plandaki satır numaraları kaydı; yer işlev adıyla aranır.
- YETKİ artık ağaçtadır. Kartları görmeyen kişiye giden HER yanıtta kart adı, tutarı ve taksiti yazmaz: yeni yanıt alanı, hata iletisi, PDF / Excel sütunu ya da canlı olay ekliyorsanız `test/taksit-yetkisi-258.test.mjs`'e satır eklenir. Kutusu kaldırılmış şirket (`test/sirket-kutusu-258.test.mjs`) ve notun kişisi (`test/not-sayfasi-258.test.mjs`) da komşudur.
- Taksitli müşteride kurallar: iade ve borç silme yalnız kendi işinin kartından düşer (S-258-62), karttan alınan para önce vadesi gelen kısma yazılır (64), silinen iade hiç yazılmamış gibidir (68), indirim ayrı satırdır ve indirim dururken kart silinmez, faturası iptal edilmez (S-258-7), Mahsup Et ilk açık taksitten düşer (S-258-9). Kart ya da iade yoluna dokunan işte komşu: `iade-kendi-karti-258`, `iade-silinince-258`, `kart-iki-kismen-258`, `taksit-indirim-258`, `mahsup-ilk-taksit-258`, `kart-geri-yukleme-258`, `borc-geri-yukle-iade-258`.
- Kullanıcıya sorulmuş ya da sorulacak konular `docs/devir/2.5.8-SORULAR-5.md`, `-6.md` ve `-7.md`'dedir (S-258-75 … 91): bulgu değildir, düzeltilmez; bir adımınız onlardan birinin sayısını değiştirirse raporda yazılır.
- Bu tabanın tam `npm test`'i 01.01.2027'de koştu: 11.324 sınama, kalan kırmızı yok (yılın ilk günlerine takılan beş eski sınama tabanda düzeltildi). Sınamalarınız 31 Aralık'ta da 2 Ocak'ta da yeşil kalır: yıl sabit yazılmaz ya da sahte saat verilir (ders 13).
- KÂHİN: `npm run test:kahin-cari`'nin taksit kartı senaryoları (d62, d70, d73, k50, k51, k54) bekleyen model bakımı nedeniyle tam yeşil değildir. Aynı satır taban kopyasında da kırmızıysa sizin değildir; raporda "taban N, benim N" diye sayıyla yazılır.
- Aynı anda yazılan komşular: `degersiz` (borç sırası, şüpheli / değersiz, göç 72) · `teklif-devir` (yıl sonu devri, teklif ve sipariş) · ana oturumda kaporalı faturanın düzeltmeleri (`invoices.mjs`'nin iade iptali ve Düzenle yolu, `plans.mjs`'de kartın durumu, `invoice-advance.mjs`, `hof-plans.js`'nin uyarısı). `invoice-advance.mjs`'ye dokunmayın; öbürlerine gerekirse en küçük satırla dokunun, raporun 3. bölümünde yazın.
- SAYIM: koşu çıktısı boruya değil DOSYAYA verilir; `--test-force-exit` ile boruya verilen çok kırmızılı koşuda sınama sayısı eksik okunuyor. Sayı, dosyanın kendi sınama sayısıyla karşılaştırılır.

## Beşinci dalga (01.01.2027 08.03'den sonra başlayanlar; önceki bölümlerin maddeleri de geçerlidir, yalnız taban değişti)
- Taban görev iletisindeki commit'tir (ortak ağaç `claude/ajan-258-y7`). Dördüncü dalganın tabanına ek olarak içinde: Teklif ve Sipariş'in yıl sonu devri ve S-258-76 … 97'nin onaylı düzeltmeleri. Yanıtların tamamı A'dır, metinleri `docs/devir/2.5.8-SORULAR-5.md`, `-6.md`, `-7.md`'de. Kodda değişmeyen beşi (75, 78, 79, 86, 90) BİLİNEN SINIR'dır: bulgu değildir, düzeltilmez.
- Silme, iptal, düzeltme ve geri yükleme yollarında artık şunlar var; yeni yazdığınız yol bunları ÇAĞIRIR, kopyasını yazmaz: geri alınan ya da geri yüklenen kayıttan SONRAKİ iadeler yeniden paylaştırılır, kayıt eski sırasını korur (S-258-77 = A; `server/lib/return-recut.mjs`, `server/lib/as-of.mjs`) · yıl kapandıktan sonra yazılan iade de kendi işinin kartından düşer (76) · borç azalınca yalnız kendi kartı küçülür (87) · kaporalı taksitli faturada düşen avans (97) · Tekrarla kuralı yeni yılda sürer (94) · okunamayan arşivin cümlesi `ARCHIVE_HELP` (96).
- Komşu sınamalar (yenileri): `iade-kilitten-sonra-258`, `odeme-silinince-iade-258`, `kapora-taksit-258`, `taksit-indirim-uc-258`, `tekrar-devir-258`, `cek-ocak-devir-258`, `siparis-devir-258`.
- Aynı anda yazılan komşular: `degersiz` (borç sırası, şüpheli / değersiz, göç 72) · öbür oturum (raporların görünümü, üç raporun hazır gelmesi) · ana oturum (bağımsız kontrolün bulguları). Bu tabanın tam testi (yedincisi) aynı saatlerde koşar; kırmızısını ana oturum düzeltir.

## Kapsam
- Yalnız görevinizdeki iş yazılır. Planın "ÇÖZÜM"ünden ayrılmanız gerekirse en basit yolu seçin, nedenini rapora yazın. Söylenenden geniş iş yok.
- YENİ BULGU düzeltilmez: örneği (gerçek programda koşulmuş sayıyla), nedeni ve üç şıklı kısa soruyla rapora yazılır; kararı kullanıcı verir. Kendi değişikliğinizin getirdiği gerileme bulgu değildir, düzeltilir.
- Bekleyen soru varsa (görev metninde "BEKLER" yazan parça) o parçaya dokunulmaz.
- Kapalı konular: 1.4 Gider Ödemesi · S-257-6a / 6b · S-257-9 · çok kişili ofiste hız · davalık müşteri 1.2 / 1.3.
- DOKUNULMAZ: CLAUDE.md, `docs/devir/*IS-LISTESI*`, `docs/devir/2.5.8-PLAN.md`, kılavuz HTML / PDF, sürüm numarası, CHANGELOG, imza / lisans / güncelleyici, `test/bagimsiz/**` (koşulur; değişmesi gereken beklenti raporda yazılır). `.github/workflows` ve `package.json`'da yalnız yeni testin / ekran senaryosunun satırı.
- GÖÇ YOK: bu dalgada veri tabanı düzeni DEĞİŞMEZ; yeni tablo / kolon / göç açılmaz. İşiniz göçsüz yapılamıyorsa durun, raporda yazın. (Göç yalnız iki pakette açılır, numaraları ayrılmıştır: 71 = Teklif, 72 = DEĞERSİZ; kuralı o paketlerin görev metnindedir.)

## Yazım ve ekran
- Ürettiğiniz her ad (düğme, başlık, kolon, seçenek) her sözcüğü büyük harfle; cümleler cümle düzeninde. Hata ve soru cümlesi: ne oldu, neden, ne yapmalı; iç kod ve İngilizce yok.
- Ekrana dokunan işte ekran görüntüsü alınır ve BAKILIR (1366 × 768 ve 390 × 844); yeni düğme / kutu komşusuyla aynı görünür (ders 57).

## Test ve kanıt
- "Nasıl bozulur?" listesi önce; testler ondan. Her yeni test eski kodda (taban commit'in ayrı kopyası) BEKLENEN NEDENLE kırmızı, yeni kodda yeşil; "hangi yanlış kod bu testi geçerdi?" sorusu yanıtlanır. Para çekirdeğinde ayrıca elle mutasyon (en az üç) ve tohumlu rastgele dizi: düzelen ve BOZULAN sayısı yazılır, bozulan 0 değilse iş bitmemiştir (ders 64).
- Komşu testler planda yazılı; bir de değişen işlevin adı `test/` içinde aranır. Hepsi tek tek dosya olarak koşulur: `HUKUK_LICENSE_URL=http://127.0.0.1:9 TMPDIR=<kendi klasörünüz> TZ=UTC node --test <dosya>`; para işlerinde bir de `TZ=Europe/Istanbul`.
- Ekran senaryosu: `PLAYWRIGHT_BROWSERS_PATH=/root/destek-ortam/pw-1194`. Yeni senaryo ci.yml'deki satırıyla (`node tools/kanit.mjs kos …`) yerelde koşulur, "GEÇTİ" görülür (ders 66); yanında ci-kapi-listesi, kanit-araci, lisans-servisi-izolasyonu, platform-tasinabilirlik, yazim-duzeni (ders 58).
- KOŞMAYIN: tam `npm test`, bütün e2e yığını, mutasyon koşucusu, 5.000+ mutabakat, 100 binlik ölçüm. Bunları ana oturum koşar.
- YÜK: makine 4 çekirdek, başka ajanlar da çalışıyor. Aynı anda TEK node süreci; bir dakikayı aşan koşu `bash /root/destek-ortam/yuk-kilit.sh <komut>` ile. Koşudan önce `cut -d' ' -f1 /proc/loadavg`: 6'nın üstündeyse 60 saniye bekleyip yeniden bakın (en çok 10 kez). `pkill` / `killall`, joker silme, `git stash`, GIT_DIR / GIT_WORK_TREE yok.

## Rapor: `docs/devir/2.5.8-DEVAM/<ad>/RAPOR.md` (kendi dalınızda, commit edilir; en çok ~8.000 karakter)
1. SONUÇ: ne yapıldı, tek paragraf; taban ve son commit. 2. Kabul tablosu: örnek · eski sayı · yeni sayı · beklenen. 3. Değişen dosyalar ve neden. 4. Beklentisi değişen test: ad, eski, yeni, KARAR NUMARASI (numarası olmayan beklenti değişmez).
5. Eski kodda kırmızı görülen testler ve iletisi; mutasyonlar; rastgele dizi sayıları. 6. DENENEN / DENENMEYEN / BİLİNEN SINIRLAR. 7. Yeni bulgular (soruyla). 8. Kılavuz ve sürüm notu için, ekranda değişen her söz.
Raporu taslak olarak baştan açın, her bölümü bitince commit + gönderin. Kendi arka plan işiniz sürerken rapor verip bitirmeyin. Son iletiniz 15 satırı geçmesin: sonuç, sayılar, son commit, açık kalan.
