# DAR KONTROL dk-p1g — S-P1F-KARTSIZ düzeltmesi (t253-p1f-aday 56b8dbc6f → t253-p1f-aday2 0ef61d15d) — RAPOR

SÜREN KOŞU: yok (bütün koşular bitti; ham çıktılar docs/kanit/2026-12-21/dk-p1g/).

## SONUÇ VE HÜKÜM
v2.5.2'nin GERÇEK koduyla API'den yazılıp üç kodla açılan 13 hücrede (iki saat dilimi; gerçek v2.5.2 devri ve 2.5.2 yedeğinin geri yüklenmesi dahil) iadenin ödeme alanı, iade açığı, fatura açığı,
kart kalanı / açık taksitleri, cari bakiyesi ve gecikmiş borç c030d1351 = t253-p1f-aday = t253-p1f-aday2 çıktı; fark YALNIZ kartsız (ya da kartı Düzenle ile kaldırılmış) faturanın kilit altındaki
iadesi için t253-p1f-aday'ın yazdığı yanlış Mutabakat Günlüğü cümlesinin ve işlem geçmişindeki 'invoice.held.legacy' kaydının kalkması. Arşiv yolu (gerçek devirde) ve kartlı faturanın yolu
(aday kayıt ve B yolu + cümle) AYNEN kaldı; G13 aşırı atlamayı yakalıyor (mutant M2 → G13 kırmızı, beklenen nedenle).
**KARARA AYKIRI ya da GERİLEME bulgusu YOK.** Bir 'KULLANICIYA SORULMALI' (uç durum): kartsız ama kapsayan Mevcut Borç kartı olan faturada (aşağıda S-DKP1G-1).

## BULGULAR
YÜKSEK: yok. ORTA: yok. DÜŞÜK: yok (test boşlukları 'SONRAKİ SÜRÜME'de).

### KARARLA AÇIKLANAN (iii)
- Kartsız fatura + kilit altında iade (a1–a4, a6, a7'nin kartsız tarafı, a8'in kartsız tarafı, c1, a9): t253-p1f-aday her yürürlükteki iade için 1 cümle yazıyor ("Kartsiz Tek carisinin FIS2026000000001
  numaralı 01.12.2026 tarihli satış faturasına … çünkü iadenin bağlı olduğu satış faturası bu dosyada yok (devirle arşive taşınmış olabilir) … iadeyi iptal edip yeniden yazın.") + 1 işlem geçmişi kaydı;
  t253-p1f-aday2'te 0 / 0; c030d1351 0 / 0; 2.5.3'te sıfırdan 0 / 0. Sayılar ve ödeme alanı hepsinde AYNI. Karar metni (AYNEN): "göç 68 'fatura var, kartı yok' durumundaki işaretli iadeyi ATLAR
  (canlı kesim kaydı da kartsız faturada kayıt tutmaz; iadenin ödeme alanı ve sayılar AYNI kalır, yalnız yanlış Mutabakat Günlüğü cümlesi kalkar)" — uyuyor.
- Arşiv yolu (gerçek v2.5.2 devri, devir-UTC.txt): devir kartsız F2'nin iadesinin bağını devir kalemine ('devir-2026-kalem-inv:…'), kartlı F1'inkini boşa ('') çevirdi; iki iade de t ve a'da AYNI cümleyi
  aldı ("bir satış faturasına 10.01.2027 / 11.01.2027 günü yazılmış IAD… … bu dosyada yok (devirle arşive taşınmış olabilir) …"; cari adı yok), ikinci açılışta 2 satır (tekrar yok). Karar: "fatura dosyada
  YOKSA (devir arşivi) 'arşiv' nedeni AYNEN" — uyuyor. Arşivlenmiş KARTSIZ F2'nin iadesi de bu cümleyi alıyor (yorum (2) — bulgu değil).

### KULLANICIYA SORULMALI
- **S-DKP1G-1 (uç durum; ders 43 değil, bildirim kuralı) — kartsız fatura + kapsayan Mevcut Borç kartı + kilit altında 2.5.2 iadesi** (hücre v9; kos2-UTC.txt, kos3-Istanbul.txt):
  güncellenen dosyada (v2.5.2 = c = t = a) Mevcut Borç kartının açık taksitleri 01.02 + 01.04.2027, 15.02'de gecikmiş 300,00; aynı işlemler 2.5.3'te SIFIRDAN girilince (t = a) açık taksitler 01.03 + 01.04,
  gecikmiş 0 (canlı yazım iade belgesine keptCovers / keptCoverItems yazıyor; 2.5.2 kartı coverCuts ile kesmiş). Bakiye 600 ve kart kalanı 600 hepsinde aynı. Bu fark göç 68'den önce de var (c ve t'de
  aynı) — bu düzeltmenin GETİRDİĞİ bir sayı farkı değil. Bu düzeltmenin etkisi: t253-p1f-aday bu iade için (yanlış nedenli: "fatura bu dosyada yok") 'Taksit kartını açıp taksitleri denetleyin' cümlesi
  yazıyordu; t253-p1f-aday2 HİÇBİR cümle yazmıyor. Karar metninin dayanağı ("canlı kesim kaydı da kartsız faturada kayıt tutmaz"; baş mimar yorumu "güncellenen dosya = 2.5.3'te sıfırdan girilen dosya")
  bu alt durumda tutmuyor; karar kapsayan kartı anmıyor (susuyor). Seçenekler:
  - A: kapsayan Mevcut Borç kartı olan kartsız faturanın işaretli iadesi atlanmasın; DOĞRU nedenle cümle yazılsın (ör. "faturayı kapsayan Mevcut Borç kartının iadenin yazıldığı günkü taksitleri yeniden
    kurulmadı; güncelleme anındaki dağıtım bırakıldı"). Bu veride: sayılar aynı (gecikmiş 300), Mutabakat Günlüğü'nde 1 doğru cümle. Bedel: yeni neden metni + test + dar kontrol; P1 ailesi tur tavanında.
  - B (ÖNERİ): Uç durum böyle kalsın (BİLİNEN SINIR olarak yazılır): cümle yok, sayılar 2.5.2'deki gibi (gecikmiş 300; sıfırdan girilseydi 0; fark 01.03 vadesi geçince kapanır). Gerekçe: 2.5.2 bir gün
    yayında, kilitli dönemde kartsız fatura + Mevcut Borç kartı + kilit altında iade seyrek; kullanıcı güncellemeden önce gördüğü sayıyı görür; eski cümle zaten yanlış nedenliydi.
  Kök neden (sayı farkı, bu farkın dışında): göç 68 yalnız faturanın KENDİ kartının kesim kaydını kurar; 2.5.2'nin kapsayan karttaki kesimini (coverCuts) 2.5.3'ün keptCovers düzenine çeviren adım yok.

## NE ARA — maddeler
- (a) DENENDİ — hucre.mjs (kos1-UTC, kos2-UTC, kos3-Istanbul, duman-a1-UTC): tek iade (a1), iki iade (a2), iptal edilmiş + yürürlükte (a3; iptal edilmişe t'de de cümle yoktu), nakit geri ödemeli (a4),
  çek geri ödemeli (a5 — v2.5.2 REDDEDİYOR: 400 "İade faturasında çek/senet alınmaz ya da verilmez; iade Kasa'dan ya da cariden mahsupla yapılır." — programda üretilemez), iadeden sonra kilit kaldırılmış (a6),
  aynı caride kartlı + kartsız (a7: kartlı iade t ve a'da AYNI kesim kaydı 01.02.2027 300, cümle yok), kartlı B yolu + kartsız (a8: kartlı 'bagsiz-para' cümlesi ve kaydı 01.04 300 t = a AYNEN, kartsız cümle
  yalnız t'de), 2.5.2 yedeğinin t253-p1f-aday2'te geri yüklenmesi (a9: geri yüklemeden sonra göç yeniden koştu — t 1 cümle, a 0; 2.5.3'te yazılan kartsız iadenin ödeme alanı göçün atladığı 2.5.2 iadesiyle
  aynı biçimde). Sayılar (kuruş) örnek a1: ödeme alanı aynı, iade açığı 0, fatura açığı 60000, bakiye 60000, gecikmiş 60000 — c = t = a = sıfırdan. Sıfırdan giriş (t ve a) her hücrede güncellenenle AYNI
  (v9 hariç — S-DKP1G-1).
- (b) DENENDİ — b-duzenle.mjs (b-duzenle-UTC.txt): güncellemeden sonra (t ve a) kartsız faturayı Düzenle ile taksitli yapmak kilitliyken de kilit kaldırılınca da 409 "Bu faturanın 1 iade faturası var;
  düzenlenmez. Önce iadeleri iptal edin." — program faturaya kart açtırmıyor; '/plans' ile invoiceId verilerek açılan kart faturaya bağlanmıyor (faturanın kart bağı ''), iadenin ödeme alanı değişmiyor (t = a).
- (c) DENENDİ — c1: kart iadeden ÖNCE Düzenle ile kaldırıldı (v2.5.2 faturanın kart bağını boşaltıyor, kartı siliyor) → kartsız yol, t'de yanlış cümle, a'da yok, sayılar ve sıfırdan aynı. c2: kart iadeden
  SONRA kaldırılamıyor (v2.5.2 409 — yukarıdaki ileti), kartlı yol t = a (kayıt 01.02 300). c3 (BENZETİM, SQL ile; kanıt değil): kart kimliği dolu ama kart satırı yok → t = a ('gecmis-yok' cümlesi + boş kayıt) —
  bu farkın dokunduğu yol değil.
- (d) DENENDİ — devir.mjs (devir-UTC.txt): v2.5.2'nin GERÇEK koduyla ön izleme + uygula (takas, 'done'; devir DURMADI → 'DEVİR NEDEN DURDU' cümlesi yok) + 001 yeniden açılış. Cümleler t = a (yukarıda).
  Testteki G13 benzetimi (bağ dosyada olmayan bir fatura kimliği) kartsız faturanın gerçek devir biçimiyle (devir kalemi kimliği — faturalar tablosunda yok) AYNI dala giriyor; kartlı arşivlenmiş faturanın
  gerçek biçimi (bağ '') ayrı (değişmeyen) dala giriyor — G13 onu kapsamıyor (SONRAKİ SÜRÜME).
- (e) DENENDİ (okuyarak + koşu) — git grep: held-replay.mjs yalnız göç 68'den içe aktarılıyor; heldLegacy / heldReplay yalnız routes/invoices.mjs settleLegacyHeld okuyor; context.heldLegacy'yi okuyan yok;
  integrity_log 'repair' satırlarını yalnız Mutabakat Günlüğü (report-center, integrity.recent) okuyor, devir ön denetimi / zil okumuyor (devir integrity_log'u 'aynen' taşır). İkinci açılışta tekrar yok
  (her hücrede 2. açılış = 1. açılış). Ekran / rapor sayılarında açıklanmamış yeni fark yok (bütün sayılar t = a).
- (f) DENENDİ — mutant-m2.sh (mutant-m2-UTC.txt): M2 'faturası dosyada olmayanı da atla' → G13 kırmızı ("bir Açılış Onarımı satırı" expected 1, actual 0), G12 yeşil. Okuyarak: G12 ödeme alanını deepEqual,
  bakiyeyi ve cümle yokluğunu iki açılışta denetliyor — ödeme alanına anahtar yazan ya da cümle yazan kod kırmızı. Geçecek "yanlış" kod: cümleyi açılışta bastıran (davranışça eşdeğer — yanlış sayılmaz);
  yalnız tek iadeli kartsız faturayı atlayan kod (G12 tek iade; a2 programda doğru — test boşluğu DÜŞÜK, SONRAKİ SÜRÜME).

## BAŞ MİMAR YORUMLARI — değerlendirme
- (1) UYUYOR: ödeme alanı, bakiye, fatura / iade açığı t = a = c (iki TZ); fark yalnız cümle + işlem geçmişi kaydı. Atlanan iadeyi bekleyen başka okuyucu yok (e). Atlama koşulu: kartı silinmiş fatura
  programda yalnız Düzenle'de kart kaldırılınca oluşuyor ve faturanın kart bağı boşalıyor (gerçekten kartsız — doğru); kart kimliği dolu / kart yok programda üretilemedi (benzetimde t = a); kartı sonradan
  açılan fatura iadesi varken üretilemiyor (409). DAR DEĞİL / GENİŞ: yalnız kapsayan Mevcut Borç kartlı kartsız faturada dayanak tutmuyor → S-DKP1G-1.
- (2) UYUYOR: gerçek devirde arşiv yolu t = a, cümle AYNEN, cari adı yok.
- (3) KISMEN: G12 / G13 dişli (M2 kırmızı); G13'ün benzetimi kartsız arşiv biçimiyle aynı dalda, kartlı arşiv biçimi ('' bağ) kapsanmıyor; çok iadeli / iptal edilmiş / kapsayan kartlı kartsız fatura testte yok.
- (4) UYUYOR: 2.5.3'te yazılan iadeye dokunmuyor (a9); program farkı yalnız göç 68'in modülünde.

## DOĞRULANMADI
- S-DKP1G-1'in sayı farkının (v2.5.2 coverCuts ↔ 2.5.3 keptCovers) kaynağı ve hangi kararın beklediği — bu farkın kapsamı dışında, okunmadı.

## DENENMEYEN
- c030d1351'de sıfırdan giriş (güncellenen ile c'nin karşılaştırması yapıldı; c sıfırdan koşulmadı).
- Çek / senetle geri ödemeli iade: program iadede çek / senedi reddediyor.
- Gerçek devirli dosyada TZ=Europe/Istanbul yinelemesi ve geri yükleme (a9) / c1–c3'ün Istanbul yinelemesi (a1, a3, a7, a8, v9, c1 Istanbul'da koşuldu — UTC ile aynı).
- İki kullanıcı aynı anda / yarıda kesilen göç (bu fark göçün işlem sınırına dokunmuyor).
- Farktaki testin t253-p1f-aday'da ve iki TZ'de koşusu, tam npm test, kâhin, mutabakat / güvenilirlik — görev gereği ana oturumda.

## SONRAKİ SÜRÜME
- G13 yalnız 'bağ dosyada olmayan fatura' biçimini kapsıyor; gerçek devirdeki kartlı arşivlenmiş faturanın biçimi (bağ '') testsiz (dal değişmedi).
- G12 tek iadeli; iki iade / iptal edilmiş / nakit geri ödemeli / kapsayan kartlı kartsız fatura testte yok (programda a2–a4 doğru).
- Gerçek devirde arşivlenmiş faturanın kartı yeni yıla taşınmışken (archive_refs plans.invoice_id) göç 68 yeniden kurmayı denemiyor, 'fatura bu dosyada yok' cümlesi yazıyor (canlı yazımda captureArchivedHeld var) — bu farktan önce de böyle (t = a).
- Kapsayan Mevcut Borç kartında 2.5.2 kesiminin (coverCuts) 2.5.3 düzenine (keptCovers) çevrilmemesi — S-DKP1G-1 B seçilirse BİLİNEN SINIR'a.

## OKUNAN DOSYALAR
CLAUDE.md (oturum yüklemesi), docs/BAGIMSIZ-DOGRULAMA-PRENSIBI.md, docs/devir/2.5.3-DEVAM/dk-p1g-istem.txt, docs/devir/2.5.3-DEVAM/dk-p1g-girdi.md, fark (server/lib/held-replay.mjs, test/p1-goc68-253.test.mjs),
server/lib/held-replay.mjs, server/routes/invoices.mjs (lockAware / captureHeld / captureArchivedHeld / settleLegacyHeld / relockPick bölümleri), server/lib/migrations.mjs (göç 68), server/app.mjs (açılış onarımı),
server/routes/admin.mjs (yedek / geri yükleme), server/routes/plans.mjs ve v2.5.2 sürümü (kart silme / removeForInvoice), v2.5.2 server/lib/devir/apply.mjs (9 / 9b), renew.mjs, archive-invoices.mjs (bağ biçimi),
v2.5.2 server/routes/devir.mjs (uçlar), test/guvenilirlik/surumler.mjs, test/helpers.mjs (parola), test/devir-d3-bag.test.mjs, test/fixtures/devir-d4b2-ortak.mjs, test/fixtures/devir-d4b1-ortak.mjs (devir yardımcıları).

## BETİKLER VE HAM ÇIKTILAR (docs/kanit/2026-12-21/dk-p1g/)
hucre.mjs (a1–a9, v9, c1–c3) → duman-a1-UTC.txt, kos1-UTC.txt, kos2-UTC.txt, kos3-Istanbul.txt; devir.mjs → devir-UTC.txt; b-duzenle.mjs → b-duzenle-UTC.txt; mutant-m2.sh → mutant-m2-UTC.txt.
Komut: `TMPDIR=/root/destek-ortam/dk-p1g/tmp TZ=<UTC|Europe/Istanbul> bash /root/destek-ortam/yuk-kilit.sh timeout -k 5 1700 node docs/kanit/2026-12-21/dk-p1g/hucre.mjs <hücreler>`; saat AKAN 2027-02-15T10:00:00+03:00.
Kod kopyaları: t = /root/destek-ortam/dk-p1g/t (56b8dbc6f), c = /root/destek-ortam/dk-p1g/c (c030d1351), m = mutant (0ef61d15d + tek satır) — git worktree, seyrek (server client test tools); v2.5.2 surumler.mjs önbelleğinden.
