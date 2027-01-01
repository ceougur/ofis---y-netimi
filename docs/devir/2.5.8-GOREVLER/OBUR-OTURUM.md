# 2.5.8 — öbür oturumun iki görevi: MOBİL ve STOK-BANKA

KULLANICI (31.12.2026 09.21 TSİ, AYNEN): "sabah raporu hazırlayan oturuma mobil işini kendi kopyasında yaptırabilirsin, düzeltmeyi ana dala atmaz yine sana verir 2.5.7 deki gibi, mahsuru olmayan başka 1 ajanın işinide verebilirsin hemen aynı şartlarda. karar senin"
KULLANICI (aynı sabah, AYNEN): "whatsapp özel bilgi istiyor ben yapıyım demiştin bir önceki sefer" → WHATSAPP bu görevde YOK, ana oturumda kalır.
BAŞ MİMAR KARARI: ikinci iş STOK-BANKA. Özel bilgi ve canlı servis istemez, başka paketi beklemez; 2.5.7'nin Alış Fiyatı kodunu siz yazdınız.

KULLANICI (31.12.2026 ~18.00 TSİ, AYNEN): "diğer oturuma düzeltme işi verme teslim ettiğinde düzeltme çıkarsa kendin yap" → teslimlerde çıkan düzeltmeyi ana oturum yazar; öbür oturuma geri gönderilmez.
KULLANICI (01.01.2027, AYNEN): "diğer oturum işini bitirmiş ama gerçek ekranı olmadığından bakamamış. ekran işlerini bundan sonra oraya vermeyelim" → öbür oturuma ekran işi verilmez.

**Tek cümle:** iki işi şimdi, kendi kopyanızda yazın; her birini yama ve notla ana oturuma teslim edin; depoya, dala, GitHub'a hiçbir şey göndermeyin.

## Görevler
| İş | Görev metni | Teslim sırası |
|---|---|---|
| MOBİL | `D1-mobil.md` (bütün maddeleri; yanıtlar içinde) | `mobil-1` = 18/1 (bütün cariler ve stok) → `mobil-2` = 18/3 (kaldığı yere dönsün) → `mobil-3` = 18/2 (ofis kapalıyken bütün cariler) |
| STOK-BANKA | `D1-stok-banka.md` (bütün maddeleri; yanıtlar içinde) | her madde ayrı commit; `stok-banka-1` = 7, 13/3-p2.8, ET-64 · `stok-banka-2` = kalanı |

İkisi birbirinden bağımsızdır: iki ayrı kopya, iki ayrı yama dizisi, aynı anda yürüyebilir. MOBİL 18/1'i hazır olunca bekletmeyin, önce o gelsin.

## Şartlar
Önce `ORTAK-KOD.md` okunur ve bağlayıcıdır; yanında `docs/devir/2.5.7-KOD-GOREVI.md` §3 (ekran testi tarifi), §6, §7 ve §8 aynen sürer. Yalnız şunlar farklıdır:
1. **Taban:** ana oturumun iletisinde yazan commit (dal `claude/epic-thompson-w0lc2l`; ürün kodu v2.5.7 ile aynı). `git fetch --unshallow --tags origin` yalnız okumadır.
2. **Gönderme yok:** ORTAK-KOD'daki "yedek dalına gönderin" ve ajan dalı sizin için GEÇMEZ. Depoya, dala, GitHub'a, canlı hiçbir servise yazmazsınız.
3. **Teslim:** paket başına `git format-patch <önceki teslimin son commit'i> --stdout` + `<ad>-NOT.md`, 2.5.7'deki gibi özel sayfanıza dosya olarak (sonu `.txt`), yanında sha256; ardından ana oturuma üç satırlık ileti. NOT, ORTAK-KOD'daki rapor başlıklarıyla yazılır. Gönderilmiş yama değişmez, düzeltme üstüne yeni commit'tir.
4. **İş kaybı olmasın:** yarım iş için en geç saatte bir `ara-<ad>.patch.txt` aynı sayfaya konur (üstüne yazılır).
5. **Alt ajan:** her işi temiz bağlamlı BİR alt ajan yazar (efor `high`, sizin modelinizle); siz farkı ve testleri okuyup yeniden koşarsınız; ardından yazanın notunu görmeyen başka bir ajan yalnız hata arar. Bulgu düzelir, ikinci turdan sonra hâlâ kırmızıysa o madde çıkarılır ve yazılır.
6. **Yollar:** ORTAK-KOD'daki `/root/destek-ortam` ve `/tmp/claude-0/…` ana oturumun makinesidir; sizde kendi klasörünüz geçer. Yük kuralı kendi makineniz içindir.
7. **Tam `npm test`:** paket başına bir kez, kendi makinenizde (2.5.7'deki gibi). ORTAK-KOD'un "koşmayın" listesinin kalanı aynen: 5.000+ mutabakat, 100 binlik ölçüm, bütün e2e yığını ana oturumda.
8. **MOBİL 18/2** WhatsApp işinin birleşmesini BEKLEMEZ (`D1-mobil.md`'deki o koşul sizin için kalktı): `server/lib/mobile-sync.mjs`'de yalnız kendi satırlarınıza dokunun, çakışmayı ana oturum çözer.
9. **STOK-BANKA komşuları:** `server/routes/invoices.mjs` ve `client/assets/hof-invoices.js`'e aynı anda başka ajanlar da dokunuyor; yalnız görevde yazılı yerlere girin. GÖÇ YOK.
10. **Commit imzası:** `Co-Authored-By: Claude <noreply@anthropic.com>` + kendi oturumunuzun `Claude-Session` satırı. Model adı koda, commit'e, nota yazılmaz.
11. **Sorular ve yeni bulgular ana oturuma:** kullanıcıya sormayın. Yeni bulgu düzeltilmez; koşulmuş örnek, neden, üç şık ve önerinizle yazılır, kullanıcıya ana oturum sorar. Yanıtı beklerken öbür işe geçin.

Birleştirme, yeniden koşu, dar kontrol, 100 binlik ölçüm, GitHub, Windows ve yayın ana oturumundur.

# ÜÇÜNCÜ İŞ: YETKİ (31.12.2026 19.29 TSİ)

KULLANICI (31.12.2026 19.27 TSİ, AYNEN): "Orta büyüklükte bir işi telefon işini yapan oturuma yaptırabilirsin senin için de uygunsa" · "O oturum biraz ağır çalışıyor o yüzden büyük iş verme bence"
BAŞ MİMAR KARARI: verilen TEK iş YETKİ (`D2-yetki.md`, üç maddesi; yanıtlar içinde). Neden: orta boy, hesap çekirdeğine dokunmuyor, göç yok, başka paketi beklemiyor; az önce yazdığınız telefon ve Faturalar ekranlarına komşu. Başka iş verilmez, düzeltme geri gönderilmez.

Yukarıdaki "Şartlar" aynen geçerlidir (kendi kopyanız, gönderme yok, yama + not + sha256, ara yama). Farklı olanlar:
1. **Taban:** `6dbd8391f7768e8b8ab3faa503597ec590da0649`, dal `claude/ajan-258-birlesim3` (ortak ağaç; beş paketiniz içinde). `git fetch origin claude/ajan-258-birlesim3` yalnız okumadır. "Eski kod" kırmızısı bu tabanda görülür; müşterideki sürümle (v2.5.7) fark ayrıca yazılır. ORTAK-KOD'un "İkinci dalga" ve "Üçüncü dalga" bölümleri sizin için de geçerlidir.
2. **Başlama:** elinizdeki son tam testin sonucu sayfanıza yazıldıktan sonra ve en erken 20.00 TSİ (kullanıcı, 19.22, AYNEN: "Saat 20 ye kadar yeni ajan başlatma").
3. **Teslim üç küçük yamayla**, hazır olan beklemeden gelir: `yetki-1` = madde 1 (Taksit Kartlarını Görme) · `yetki-2` = madde 2 (şirket kutusu, Birleşik Rapor düğmesi, "geçen yıl arşivde" notu) · `yetki-3` = madde 3 (aynı dosya numarası iki sayfada).
4. **Hafif düzen:** yamaları BİR alt ajan yazar, BİR alt ajan üçüne birden tek turda yalnız hata arar; ikinci tur yalnız yetkisi olmayana bilgi sızdıran bulgu için. Tam `npm test` yalnız `yetki-3`ten sonra bir kez; öbürlerinde yeni testler ve görevde yazılı komşular.
5. **Aynı anda yazılan komşular:** TAKSİT KARTI B (`plans.mjs`, `hof-plans.js`, `accounts.mjs`, `report-center.mjs`), EKRAN (`invoices.mjs`, Ayarlar ve Faturalar ekranları), ana oturum (`client/mobil/{app,yazma}.js`, `mobile-sync.mjs`, `hof-invoices.js`, `hof-teklif.js`, `cover-scope.mjs`, `obligation-queue.mjs`). Buralara en küçük satırla dokunun, notta yazın.
6. Yetkisi olmayanın yanıtından bir alan çıkarken yetkili kişinin yanıtı bayt bayt aynı kalır; telefonun son özeti (ofis kapalıyken) de aynı kurala uyar.

# DÖRDÜNCÜ İŞ: RAPORLARIN GÖRÜNÜMÜ ve HAZIR RAPOR (01.01.2027 07.55 TSİ)

KULLANICI (01.01.2027 ~07.55 TSİ, AYNEN): "Bağımsız orta boy iş varsa öbür oturuma yine verebilirsin"
BAŞ MİMAR KARARI: verilen iş iki küçük yama, sırayla; ikisi de yalnız raporlarda. Neden: para çekirdeğine dokunmuyor, göç yok, bekledikleri paketler (EKRAN, RAPOR, YETKİ, kart C) ortak ağaçta, ana oturumun şu an yazdığı dosyalardan (`invoices.mjs`, `plans.mjs`, `obligation-queue.mjs`) ayrı.
1. `gorunum-rapor` = `D3-gorunum.md`'nin YALNIZ Pay 1'i (raporlar, muhasebe, çıktılar). Pay 2 burada kalır, dokunulmaz.
2. `hazir-rapor` = `D3-hazir-rapor.md`'nin tamamı (üç rapor ikinci açılışta hazır gelsin).

Yukarıdaki "Şartlar" aynen geçerlidir (kendi kopyanız, gönderme yok, yama + not + sha256, saatte bir ara yama, sorular ana oturuma). Farklı olanlar:
1. **Taban:** `1849c7ca6`, dal `claude/ajan-258-y7` (ortak ağaç; YETKİ dahil bütün teslimleriniz içinde). `git fetch origin claude/ajan-258-y7` yalnız okumadır. "Eski kod" kırmızısı bu tabanda görülür.
2. **Başlama:** hemen. İlk yama hazır olunca ikinciyi beklemeden gelir.
3. **Hafif düzen:** iki işi BİR alt ajan yazar; ikisi bitince BİR alt ajan tek turda yalnız hata arar. Tam `npm test` yalnız `hazir-rapor`dan sonra bir kez.
4. **Rakam:** hiçbir raporda tutar değişmez; `hazir-rapor`da eski rakam bir an bile görünmez (arada bir kayıt yazıldıysa baştan hesap).
5. **Aynı anda yazılan komşu:** DEĞERSİZ paketi (`doubtful-gl.mjs`, `bank/doubtful.mjs`, şüpheli / değersiz satırlarını gösteren rapor yerleri). O satırlara dokunmanız gerekirse en küçük satırla ve notta yazarak.
6. Üretilemeyen ya da işi büyüten satır BIRAKILIR, nedeni notun tablosuna yazılır. 100 binlik ölçüm ana oturumundur.

# BEŞİNCİ İŞ: EKRAN KÜÇÜKLERİ 1 — arama, görev, bildirim, sayfa (01.01.2027 11.20 TSİ)

KULLANICI (01.01.2027 ~11.14 TSİ, AYNEN): "başka bağımsız küçük iş varsa o oturuma yine verebilirsin kodu teslim aldıktan sonra"
BAŞ MİMAR KARARI: verilen iş TEK küçük yama, `gorunum-ekran-1`: `D3-gorunum.md` Pay 2'nin aşağıdaki 15 satırı. Neden: para hesabına ve deftere dokunmuyor, göç yok, tarayıcısız sınanabiliyor, ana oturumun yazdığı dosyalardan ayrı. Pay 2'nin kalanı ana oturumda.

| Satır | Yapılacak (kaynağı `2.5.8-EKSIK-TARAMASI.md` bölüm 3) |
|---|---|
| T1-29 | Cari düzenlenirken grup boşaltılıp aynı grup yeniden seçilince alt grup boş kalıyor |
| T1-32 | YALNIZ kayıt kartında tutarın binlik ayracı (2500000) |
| T1-33 | İçe aktarma özetinde "0 kart doğrulandı" |
| T1-36 | YALNIZ Görev Ata'da kayda bağlama kutusunun işaretli gelmesi |
| T1-59 | "Görev Ata" adının Hızlı Arama'da ve Görevler'de iki ayrı iş için kullanılması |
| T2-50 / T3-36 | YALNIZ salt okunur yedek klasörünün cümlesi ve görevde ad yerine dosya no |
| T2-56 / T3-48 | YALNIZ tamamlanan acil görevin köşe uyarısının ekranda kalması |
| T2-78 | Kayda Git'e çift tıklayınca Kasa penceresinin açılıp kapanması |
| T3-50 / T4-31 | YALNIZ zilin ilk saniyelerde bir eksik sayması ve Hızlı Arama'nın kişi bulmaması |
| T4-22 | "Kaydım Nerede" aramasının not, telefon, haciz, serbest sayfa satırı ve personel kartına bakmaması |
| T4-24 | Eski sürümlerdeki toplu silmenin Değişiklik Geçmişi'nde tek satırda toplanmaması |
| T4-25 | Raporlar › İşlem Geçmişi'nde toplu silmenin "aynı seferde toplam N belge" sözü |
| T4-28 | Sekmesiz eklenmiş kaydın gizli sekmedeyken sayfa düğmesindeki sayıya girmesi |
| T4-29 | "Montajda" ile "Ölçü Alındı" durumlarının aynı renkte görünebilmesi |
| T4-35 | Faturalar'da aramaya kısa sayı yazınca ilgisiz faturaların çıkması |

Yukarıdaki "Şartlar" ve `D3-gorunum.md`'nin "Her satır için" bölümü aynen geçerlidir (önce üretin; kural, soru, yeni ekran ya da bir günü aşan iş isteyen satır BIRAKILIR, nedeni nota yazılır). Farklı olanlar:
1. **Taban:** `bab14622e`, dal `claude/ajan-258-rapor4` (ortak ağaç + bu sabahki iki rapor tesliminiz). `git fetch origin claude/ajan-258-rapor4` yalnız okumadır. "Eski kod" kırmızısı bu tabanda görülür.
2. **Başlama:** hemen.
3. **Dokunulmayan dosyalar** (ana oturum ya da başka ajan yazıyor): `server/routes/{plans,accounts,stock,trash,doubtful,cheques}.mjs`, `server/lib/{obligation-*,return-recut,cover-scope,invoice-*}.mjs`, WhatsApp dosyaları, Silinenler ekranı. `server/routes/invoices.mjs`'de yalnız listenin arama süzgeci (T4-35). T1-29 gibi yalnız ekranda olan satır istemci dosyasında düzelir.
4. **Yetki:** aramaya eklenen her yer o kişinin görme yetkisine uyar; göremediği kaydın adı, telefonu ve sayısı aramada da çıkmaz (T4-22, Hızlı Arama). Arama büyük dosyada yavaşlamaz: satır başına ayrı sorgu yok (ders 47); 20 bin kayıtta önce / sonra süreyi nota yazın.
5. **Hafif düzen:** bir alt ajan yazar, bir alt ajan tek turda yalnız hata arar. Tam `npm test` KOŞULMAZ (ana oturumda koşulacak); yeni testler, `yazim-duzeni` ve değişen dosyayı okuyan komşular yeter.

# ALTINCI İŞ: EKRAN KÜÇÜKLERİ 2 — yerleşim (01.01.2027 13.36 TSİ)

KULLANICI (01.01.2027 13.36 TSİ, AYNEN): "diğer oturuma bağımsız küçük bir iş daha verebilirsin"
BAŞ MİMAR KARARI: verilen iş TEK küçük yama, `gorunum-ekran-2`: `D3-gorunum.md` Pay 2'nin yalnız yerleşim ve görünüm olan aşağıdaki 12 satırı. Neden: yalnız ekran dosyaları, para hesabı ve sunucu yok, ana oturumun yazdığı dosyalardan ayrı. Pay 2'nin kalanı (POS İadesi, taslak, Google Sheets, mobil Tahsilat, WhatsApp) ana oturumda.

| Satır | Yapılacak (kaynağı `2.5.8-EKSIK-TARAMASI.md` bölüm 3 ve S-258-80) |
|---|---|
| T1-32 + S-258-80 | KDV Mahsup Fişi penceresi: bitişik duran iki öğe; ay kutusunun alttaki cümleye değmesi |
| S-258-80 | 390 genişlikte fatura düzenlemede belge numarasının sağdan kesilmesi |
| T1-36 | YALNIZ Kaydet ve Gönder düğmesinin e-Belge durumu okunana dek görünmesi |
| T1-37 | "Hangi Taksite" kutusu kapalıyken uzun nedenin sonunun okunmaması |
| T1-52 | Dosyalar bölümünde resim işaretlenince klavye odağının kaybolması |
| T2-50 / T3-36 | YALNIZ telefonda Taksitler'in "Tümü" düğmesinin 6 piksel taşması ve Ofis Adı'nın Kaydet'inin hizası |
| T3-50 / T4-31 | YALNIZ satırsız Boş Sayfa'dan eski sekmeye dönünce kart alanlarının Belgeler'in altına inmesi ve 12 haneli toplam |
| T3-51 | Mesajlar açıkken bildirimin soldan taşması; 1500 pikselde uzun toplamda tarih özetinin sonunun kesilmesi |
| T3-64 | Tahsilat Ekle'de "Müşterinin borcu…" cümlesinin tutar kutusunun altında değil üstteki paragrafta durması |
| T3-65 | Boş sayfada kısa ekranda (1366 × 768 ve altı) sayfanın tamamının biraz kayması |
| T3-66 | Kayıt kartında belge satırının "PDF · boyut · ekleyen · tarih" yazısının dar ekranda kesilmesi |
| T2-65 | YALNIZ telefon: şirketi olmayan hesapta boş kutu, üst üste binen bildirimler, ikinci sekmenin yenilenmemesi |

"Şartlar" ve `D3-gorunum.md`'nin "Her satır için" bölümü aynen geçerlidir. Farklı olanlar:
1. **Taban:** kendi son commit'iniz `56c6579f2` (gorunum-ekran-1'in üstü). Yama `git format-patch 56c6579f2 --stdout` ile verilir. "Eski kod" kırmızısı bu tabanda görülür.
2. **Başlama:** hemen.
3. **Yalnız ekran:** `client/` ve test dosyaları. `server/` altında hiçbir dosya değişmez; sunucu gerektiren satır BIRAKILIR, nedeni yazılır. `client/assets/hof-ui.css`'te `.hof-modal` kuralına dokunulmaz (S-258-110 = A ana oturumda). `client/assets/hof-invoices.js`'te yalnız iki satırın yeri.
4. **Tarayıcıyla görülür:** her satır önce Chromium'da üretilir (1366 × 768, 1920 × 1080 ve 390 × 844; satırın kendi genişliği yazılıysa o da), düzeltmeden sonra aynı yer yeniden çekilir ve görüntüye BAKILIR. Üretilemeyen satır "üretilemedi" yazılır, kod yazılmaz. Önce / sonra görüntüleri yamaya girmez; nota satır başına bir cümle yeter.
5. **Kalıcı sınama:** ölçülebilen satır (taşma, hiza, odak, sıra) bir e2e dosyasında ölçüyle tutulur: `test/e2e/senaryo-yerlesim-258.mjs`; `.github/workflows/ci.yml` listesine ana oturum ekler.
6. **Hafif düzen:** bir alt ajan yazar, bir alt ajan tek turda yalnız hata arar. Tam `npm test` KOŞULMAZ; `yazim-duzeni`, `ci-kapi-listesi` dışındaki kaynak tarayıcıları (ders 58) ve değişen dosyayı okuyan komşular yeter.
