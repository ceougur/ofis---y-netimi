# DAR KONTROL P1f — rapor (t253-p1e..t253-p1f-aday = 56b8dbc6f)

SÜREN KOŞU: yok (bütün koşular bitti, çıktılar docs/kanit/2026-12-21/dk-p1f/ altında).

## SONUÇ

HÜKÜM: KARARA AYKIRI ya da GERİLEME bulgusu YOK (YÜKSEK / ORTA YOK).
P1f'nin beş değişikliğini (B1 WhatsApp / Ödeme Hatırlatma gecikmişi, göç 68 aday kayıt + bağsız para B yolu, B4 kapalı kart büyütme reddi, P1e madde 2'nin geri alınması, B 259 hız yolu) gerçek programda, t253-p1e ve c030d1351 ile yan yana, v2.5.2'nin gerçek koduyla yazılmış dosyalarla denedim; her hücrede sayılar karar metinleriyle uyuştu, t253-p1e'ye göre farklar yalnız kararın doğrudan sonucu.
Bir KULLANICIYA SORULMALI (uç; devirli ≠ devirsiz WhatsApp tutarı, BİLİNEN FARK hücrelerinde) ve üç DÜŞÜK / görünüm notu (SONRAKİ SÜRÜME) var.

## BULGULAR

YÜKSEK / ORTA YOK.

### KULLANICIYA SORULMALI (uç — devirli = devirsiz ilkesi ↔ S-P1-FREN = A'nın B1 metni)
- Sınıf: KARARLA AÇIKLANAN ama iki karar çekişiyor. Kaynak: test/devir-p345e-matris-253.test.mjs BILINEN_FARK M74 / M75 (testin kendi beklentisi; matris ana oturumda koşuluyor — ben yeniden koşmadım).
- Durum: P1e'ye kadar devirli ve devirsiz dosyada WhatsApp hedefi AYNIYDI; P1f'de M74'te devirsiz "Vadesi geçen: 2 taksit, 2.000 TL / sıradaki 20.10.2026 · 1.000", devirli "2 taksit, 1.000 TL / 500" (M75: 1.800 ↔ 800). Ekrandaki Gecikmiş Borç ikisinde de 1.500, bakiye aynı. Yani müşteriye giden tutar devirliyle devirsiz arasında farklı ve ikisi de ekranın Gecikmiş Borç'undan farklı (fark, zaten bilinen kart penceresi farkından ve şüpheli payından).
- Karar metinleri: S-P1-FREN = A / KARAR 08:58 — "WhatsApp / Ödeme Hatırlatma'nın eski anlam gecikmişi kartın görünen dağılımını kullanır; ekranlar AYNEN". Devirli = devirsiz ilkesi (GECMIS-KARARLAR, D bölümü).
- Seçenekler: A (ÖNERİ) Uç durum böyle kalsın (BİLİNEN SINIR olarak yazılır): ileti kart penceresinin söylediğini söyler; fark yalnız kart penceresinin zaten farklı olduğu BİLİNEN FARK hücrelerinde (bu veride devirsiz 2.000, devirli 1.000). B: bu hücrelerde devirli dosya da devirsizin sayısını söylesin (devirsiz 2.000 / devirli 2.000) — yeni kural, kart penceresi farkı kapanmadan yapılamaz.

## NE ARA — satır satır
- (a) DENENDİ — docs/kanit/2026-12-21/dk-p1f/b1-wa.mjs (+ b1-wa-{aday,t,c}-{UTC,Europe}.json). Hücreler ve aday sonucu (kart penceresi / WhatsApp / Ödeme Hatırlatma):
  - A alış faturasıyla bize alacaklı (F 900 = 3 × 300, alış 1.000; bakiye −100): kart penceresi gecikmiş 0 → WhatsApp 0, "Vadesi geçen" yok, önizleme "Gecikmiş Borç Yok", yeni hatırlatma 400. t253-p1e ve c030d1351: WhatsApp 3 taksit / 900 TL ve Ödeme Hatırlatma "01.02.2027, 900,00 TL, 100,00 TL (Alacaklı)" GİDİYORDU — P1f düzeltiyor.
  - D bağsız 450 (kısmi): kart 450 / 2 taksit, sıradaki 01.03 · 150 → WhatsApp 2 / 450, {{3}} 01.03.2027, {{4}} 450. (t253-p1e: 3 / 900 / 01.02.)
  - E iki açık kart + bağsız 600: kartlar 300 + 300 → WhatsApp 2 / 600, sıradaki 15.03.2027 · 300. (t253-p1e: 4 / 1.200 / 01.02.)
  - C kapalı kart (Borçta Kalsın, kart penceresi 600 gecikmiş) + kart dışı açık fatura + bağsız 300: WhatsApp 3 / 900 (yalnız açık kartın taksitleri; kapalı kart ve kart dışı kalem sayılmıyor), Gecikmiş Borç 1.700 — üç sürümde aynı.
  - B kapsayan Mevcut Borç kartı + kilitli tam iade: kart 0 → WhatsApp 0, hatırlatma elenir (t253-p1e: 3 / 900, bakiye 0'a "900,00 TL" hatırlatma gidiyordu).
  - B2 kapsayan kart + kilitli 300 iade: kart 600 / 2, sıradaki 01.03 → WhatsApp 2 / 600, {{3}} 01.03.2027 (t253-p1e: 3 / 900 / 01.02).
  - İki TZ'de birebir aynı. Hücre sayıları yanlış dağılımlarda farklı (ders 59: kendi hesap D 900 ↔ görünen 450; kapalı kart sayılsa C 1.500; kart dışı kalem sayılsa C 1.100).
  - Devirli / devirsiz: matris testinin beklentisi okundu (yukarıdaki soru); ayrı devir koşusu yapılmadı (DENENMEYEN).
- (b) DENENDİ — b2-goc.mjs (v2.5.2 gerçek kodu ayrı worktree'de yazar → aday aynı klasörü açar → aday ikinci kez açar; aynı işlemler adayda canlı). Çıktılar b2-goc-aday-UTC.json, b2-goc2-aday-{UTC,Europe}-{2027-02-15,2027-03-15}.json, b2-goc3-{aday,p1e}-UTC-2027-02-15.json. Kayıt / açık taksit / kart kalanı / fatura açığı / bakiye / Gecikmiş Borç / Mutabakat Günlüğü:
  - V1 bağsız iadeden SONRA: 2.5.2 = göç = canlı (açık 01.04, gecikmiş 0); göç B yoluna düştü, cümle yazdı (sayı aynı) — aşağıda DÜŞÜK.
  - V2 bağsız 05.01, iade 10.01, sonra 02.01 tarihli elle borç: göç = canlı (kayıt t1), cümle yok.
  - V3 kart tahsilatı kilitten sonra + iade: göç = canlı (t2), cümle yok.
  - V4 G8 + iki iade + ilki iptal: 15.02'de üçü 1.000; 15.03'te canlı 1.300, göç = 2.5.2 = 1.000 + cümle — F-5 = A'nın B yolu, KARAR 10:35'in "S3 canlı 1.300, göç 1.000 (B yolu, kullanıcıya cümle)" sonucu (KARARLA AÇIKLANAN).
  - V5 / V5b kilidi kaldırılmış 2.5.2 dosyası: açılışta sayılar eşit; açıldıktan SONRA bağsız tahsilat silinince canlı 1.300 (kayıt t2, açık t1), göç = 2.5.2 = 1.000 (kayıt t1, açık t2) — cümle var (B yolu, KARARLA AÇIKLANAN). t253-p1e'de göç AYNI sayıyı (1.000, kayıt t1) CÜMLESİZ veriyordu — P1f gerileme değil, cümle ekliyor.
  - V6 bağsız kilitten sonra / iadeden önce, V7 (+ ikinci iade + iptal), V8 bağsız 1.200 (kart tamamen + avans): sayılar 2.5.2 = göç = canlı; göç B'ye düşüp cümle yazdı (V7'de göç kaydı t1, canlıda t2 — sayıya yansımıyor). DÜŞÜK.
  - İkinci açılışta yeni cümle yok (her hücrede). Cümle tam: ne oldu (cari, fatura no / tarihi, iade no / tarihi), neden, ne yapıldı (taksit + tutar), ne yapmalı; iç kod / İngilizce yok; Mutabakat Günlüğü raporu (report-center satır 887) özet sütununu kesmeden gösteriyor.
- (c) DENENDİ — b4-kapali.mjs (+ b4-aday.txt, b4-p1e.txt; TZ İstanbul). Kapalı kartta (300 + 200 tahsilat, Borçta Kalsın): büyüt 300→500, 'Fazlasını Avans Yaz' ile 500, 300→300,01 → 409 plan-closed, ileti açık Türkçe ("…kapalı karta tahsilat girilmez, tahsilat tutarı büyütülmez. Parayı cari kartından … ya da kartı önce Yeniden Aç ile açın."); her retten sonra satırlar, kartın Ödenen'i, cari bakiyesi ve işlem geçmişi sayısı DEĞİŞMEDİ (veri tabanından). Aynı tutar + not / tarih, küçültme, silme serbest; yeni tahsilat 409 (önceki gibi); Yeniden Aç'tan sonra büyütme kabul. t253-p1e'de üç büyütme de 200 ile kabul ediliyordu (B4 kapanmış). Silinenler'den geri yükleme: betikte öğe kimliği bulunamadı (400 "Geri yüklenecek öğe seçilmedi") — DENENMEYEN; P1f bu yola dokunmadı (op 'restore' önceden de ret).
- (d) DENENDİ — d-iade.mjs (+ d-iade-{aday,t,c}.json). Kilitsiz kendi kartlı iade: d82 tipi (900 tahsil, 1 adet iade) iade açığı aday 0 / p1e 300 / c030 300, bakiye −300 üçünde; k40 tipi (1.000 tahsil) 0 / 300 / 300, bakiye −400; KS41-3 (300 tahsil, D 1.000, tam iade) kart 300 / 300 / 0, bakiye 700, iade açığı 0 üçünde. Aday satırı t253-p1d ile karakter karakter aynı. Kararlarla (2B-S3 = A, S-D82-1 = A, KS41-1 = B, KS41-3 = A) uyumlu. Devirli = devirsiz: matris testi okundu (yalnız M74 / M75'te WhatsApp farkı — soru yukarıda).
- (e) DENENDİ (kod taraması + f-liste karşılaştırması). Okuyucular: cari ayrıntısının totals.overdue / overdueCount'unu yalnız WhatsApp okuyor (routes/whatsapp.mjs 145, lib/whatsapp/queue.mjs overdueOf); masaüstü istemcisi bu alanı değil Gecikmiş Borç'u gösteriyor; mobil uç /api/mobil/accounts/:id aynı yanıtı geçiriyor ama mobil istemci bu alanı okumuyor. Kipsiz detail() çağıranları (plans.mjs 770 / 977, plan-transfer 160, stock 498, overview 330, report-center 1928, queue 1593) yalnız totals.balance / plans[].totals okuyor (değişmedi) — next yalnız WhatsApp'ın gönderim anı okuyor. assertRoom çağıranları: plans.mjs create / update ve trash.mjs restore. ownCardHeld / heldOwnRemaining / heldInvoicesOf: yalnız Cari Listesi yolu ve plans.mjs. settleLegacyHeld: açılış. Ekran / rapor tarafında t253-p1e'ye göre açıklanmamış yeni fark görmedim.
- (f) DENENDİ — f-liste.mjs (+ f-liste-{aday,p1e}.json; 11 hücre: kilitli iade, kilitsiz iade, iade iptal, iadesiz, açık hesap iadesi, iki iade, kart tahsilatı + kilitli iade, bağsız + kilitli iade, kapsayan kart + kilitli iade, iki iade biri iptal, kilit kaldırılıp yeniden konmuş). Cari Listesi (iki sıralama) satırları t253-p1e ile BİREBİR aynı; WhatsApp alıcı listesi ve cari ayrıntısında farklar YALNIZ B1 alanları (overdue / overdueCount / next / ileti satırları). Silinmiş kart, kimliği boş kart, aynı karta iki fatura: kurulmadı (DENENMEYEN; program aynı karta iki etkin fatura kurmuyor — kod okuması). Hız ölçülmedi (ana oturumda).

## BAŞ MİMAR YORUMLARI — değerlendirme
- (1) B1: karar metnine uyuyor. Sıradaki taksit / {{3}} tarihinin de görünen dağılımdan alınması ve kart dışı geç kalemin dışarıda tutulması kararın "kartın görünen dağılımı" ve Ç5-C "eski anlam (taksit)" metinleriyle tutarlı; hücrelerde ekranla çelişen tarih / tutar görmedim. Alacaklı müşteri (alış faturasıyla da), kapsayan kart, bağsız para, iki kart, kapalı kart: doğru. Devirli: yukarıdaki soru.
- (2) Göç: F-5 = A, S-DKP1-B2 = B ve KARAR 10:35 ile uyumlu; canlı ≠ güncellenen hücrelerin hepsi (V4, V5b) B yolu + cümle ve 2.5.2'nin sayısını koruyor. Yanlış negatif bulamadım (V2: sonradan karta değmez olan para canlıyla aynı sonucu verdi, çünkü canlı kesim kilit günündeki durumu okuyor). Yanlış pozitif var ama sayıya yansımıyor (DÜŞÜK).
- (3) B4: karar metnine uyuyor; ret iletisi açık, reddedilen istekte hiçbir şey yazılmıyor. Eski sürümden gelen kapalı kart ayrıca denenmedi (DENENMEYEN; ret yalnız durum alanına bakıyor).
- (4) Madde 2 geri: P1d satırının aynısı, sayılar kararlarla uyumlu.
- (5) Matris: başka hücrede devirli ≠ devirsiz WhatsApp farkı testin "farklı alanlar YALNIZ bunlar" denetimine göre yok (test ana oturumda; ben koşmadım).
- (6) P1f kilit geçmişi mantığına dokunmuyor (fark okundu); genişletme görmedim — yalnız kod okuması.
- (7) Toplu okuma: koşullar aynı; f-liste'de 11 hücrede Cari Listesi sayıları t253-p1e ile aynı. Seçim sırası (ORDER BY i.kind, i.rowid) yalnız aynı karta iki etkin fatura olunca fark eder — kurulamadı.

## DOĞRULANMADI
- M74 / M75'te t253-p1e'nin WhatsApp gecikmişinin değeri (testin yorumu "P1e'ye kadar AYNI" diyor; sayıyı ben üretmedim). WhatsApp gecikmişinin şüpheli payını içermesi (Gecikmiş Borç içermiyor) P1e'de de var mıydı — kuşku, üretilmedi.

## DENENMEYEN
- Devir koşusu (devirli dosya) ve matris testi; Silinenler'den geri yükleme (betikte öğe kimliği okunamadı); eski sürümden gelen kapalı kart; göçte mahsup / çek / senet / başka faturanın kartı / 'Fazlasını Avans Yaz'lı kart tahsilatı hücreleri; WhatsApp'ta kuyruğa önceden alınmış hatırlatmanın sonradan değişen veriyle gönderimi (yalnız aynı anda kuyruğa alıp boşaltma — W1 testi ana oturumda); hız ölçümü; tam npm test, kâhin, mutabakat, e2e (ana oturumda). DEVİR NEDEN DURDU: devir koşulmadığı için cümle okunmadı.

## SONRAKİ SÜRÜME (20.11 kuralı)
- DÜŞÜK / görünüm — göçte yanlış pozitif cümle: bağsız para iadeden sonra gelmiş (V1), iadeden önce ama kilitten sonra gelmiş (V6, V7) ya da kartı tamamen kapatmış (V8) dosyada sayılar canlıyla aynı olduğu hâlde Mutabakat Günlüğü'ne "yeniden kurulamadı … o ödemenin iadenin yazıldığı gün hangi taksiti kapattığı okunamıyor" cümlesi yazılıyor (V7'de kayıt t1 ↔ canlı t2, sayıya yansımıyor). Kök neden: server/routes/invoices.mjs settleLegacyHeld'in `outside` denetimi güncelleme anındaki dağıtıma bakıyor (kilit günündeki değil). KARAR 10:35'in "karta dışarıdan para değmişse … B" metninin harfiyle uyumlu.
- B4 kullanıcı yolu: kapalı kartta yanlışlıkla küçültülen tahsilat eski tutarına geri büyütülemiyor (250 → 300 ret); kararın doğrudan sonucu, Yeniden Aç ile yapılabiliyor.
- WhatsApp gecikmişi şüpheli payını içeriyor, ekrandaki Gecikmiş Borç içermiyor (M74 devirsiz 2.000 ↔ 1.500) — P1f öncesinden (DOĞRULANMADI).

## Okunan dosyalar
CLAUDE.md, docs/BAGIMSIZ-DOGRULAMA-PRENSIBI.md, docs/devir/2.5.3-DEVAM/dk-p1f-istem.txt, docs/devir/2.5.3-DEVAM/dk-p1f-girdi.md; fark (server/lib/held-replay.mjs, server/lib/obligation-queue.mjs, server/routes/accounts.mjs, server/routes/invoices.mjs, server/routes/plans.mjs); farktaki testler (p1f-whatsapp-gecikmis-253, p1f-tutulan-kart-hiz-253 baş kısmı, p1-goc68-253 baş kısmı ve fark, devir-p345e-matris-253 / iade-kapama-k1 / izt-izleyen-tur-250 farkı); komşular (server/routes/plans.mjs withQueue / queueSummaryOf / assertRoom / güncelleme yolu, server/lib/accounts.mjs accountLedger sonu, server/lib/whatsapp/queue.mjs overdueOf / prepare, server/routes/whatsapp.mjs targets, server/routes/trash.mjs restore, server/routes/plan-transfer.mjs, server/lib/mobile.mjs, server/lib/mobile-sync.mjs, server/routes/report-center.mjs ilgili satırlar, client/assets istemci taraması), test yardımcıları (whatsapp-248-ortak.mjs, guvenilirlik/surumler.mjs, helpers.mjs).

## Betikler ve koşu düzeni
Hepsi docs/kanit/2026-12-21/dk-p1f/ altında; `HUKUK_LICENSE_URL=http://127.0.0.1:9`, akan sahte saat, sahte Meta (test/whatsapp-248-ortak.mjs), `bash /root/destek-ortam/yuk-kilit.sh timeout …`, TMPDIR=/root/destek-ortam/dk-p1f/tmp. Eski kodlar: git worktree /root/destek-ortam/dk-p1f/{t=t253-p1e, c=c030d1351, v252=v2.5.2}.
