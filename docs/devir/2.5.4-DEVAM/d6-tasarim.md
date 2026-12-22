# 2.5.4 D6 — Dönem Kilidi kaldırma / yeniden koymada bekleme: tasarım notu

Okunan kod: 1b62dd023 (/root/destek-ortam/ana-yk/son3). Hiçbir program, test ya da ölçüm koşulmadı; süreler 2.5.3 kaydından (D BM-253-KAPI-SON-4,
yedek-ana/d3/son/hiz/k8-*.out). Kod dosya:satır'ları o ağaçtan okundu; "DOĞRULANMADI" yazılanlar çıkarımdır.

## ÖZET VE ÖNERİ
- Yalnız (a) EKRAN yapılsın: istek süresi uzatılır, 'uygulanıyor' yazısı ve düğme kilidi gelir. Dar, para koduna dokunmaz, yaklaşık yarım gün.
- (b) HIZLANDIRMA bu pakette KESİLSİN; yalnız bir CPU profili saniye düzeyinde kazanç gösterirse ayrıca açılır.
- Asıl bulgu hız değil: büyük dosyada istek 30 saniyeyi aşınca ekran HATA yazıyor, oysa sunucu kilidi uyguluyor (aşağıda 1.4).

## 1. KÖK NEDEN
### 1.1 Uç: PUT /api/admin/period-lock — server/routes/ledger.mjs:833
| # | Adım | Yer | Büyük dosyada |
|---|---|---|---|
| 1 | tarih denetimi, assertUnlockAllowed, beforeLock (POS) | 844–845 | adım başına süre ölçülmedi |
| 2 | süren dondurmayı durdurma, bayat satır temizliği | 850–864 | beklemeli, bütçeli; uzarsa 409 ledger-cleanup-running |
| 3 | store.tx AÇILIR: assertUnlockAllowed, period.setLock, snapshots.lockChanged | 869–876 | kısa (yalnız koşu kaydı; sync verilmiyor) |
| 4 | **relockCards → relockOwnCards (aynı işlemde)** | 712–715; invoices.mjs:3004 | **işaretli iadeli kart sayısıyla büyür; asıl yer** |
| 5 | **COMMIT kapısı: para tablosuna yazıldıysa TAM kapı** ("kilit değişti") | integrity.mjs:1162; db.mjs:521 | sabit ek yük; payı ölçülmedi |
| 6 | audit, adoptLock(digest: null) | 889 | kısa |
| 7 | kilit izi ve dondurma (arka iş); yanıt en çok 5 sn bekler | 739, 761, 892 | olay döngüsü boş |

- 3–5 tek ve EŞZAMANLI işlemdir. Ölçüm bunu doğruluyor: 'kaldır' 23,5 sn, olay döngüsü en çok 23,5 sn; 'yeniden koy' 34,9 sn, döngü en çok 37,8 sn.
- 'Kilit ileri' 5,0 sn'nin karşılığı 7. adımın bekleme bütçesidir (LOCK_WAIT_MS = 5000); döngü en çok 44 ms. Bu yüzden defteri dondurma suçlu DEĞİL.

### 1.2 Kart başına iş neden pahalı
- relockOwnCards adayları relockPick ile seçer (invoices.mjs:2913): kurala girişi değişen iadenin faturası. Kilidi TAMAMEN kaldırıp yeniden koyarken
  işaretli iadelerin hemen hepsinin durumu değişir. P0'ın kirli kümesi burada küçülmez; 'yalnız değişen kartlar' zaten yapılıyor.
- Her kartta coverState → settledFor carinin bütün defterini ve kapamasını kurar (2404, 979, 963). Önbellek işlem içinde kapalı: memoKey "" döner (962).
- lockKeptOf → keptParts (2487, 2471) aynı carinin AYNI sonucunu tutulan iade başına bir kez daha kurar; arada yazım yok. N iadede 1 + N kurma.
  Yeniden koymada bu yol ownTarget'tan (2514) her kartta geçer. Kaldırmada takers için de keptParts var, ama yalnız kartı ownCard kestiyse (cutLog dolu).
- plans.forAccount her defter kurmada returnCuts() çağırır (plans.mjs:2186–2188); işlem içinde önbelleksizdir ve ŞİRKETİN bütün iadelerini tarar
  (account-lines.mjs:46–55). Kart sayısı × şirketteki iade sayısı kadar büyür.
- DOĞRULANMADI: bu üç payın ve 5. adımdaki tam kapının saniye olarak dağılımı. CPU profili yok (2.5.2 kaydı da 'profil yok' diyor).
  1 + N açıklaması yeniden koymanın kaldırmadan yavaş olmasıyla uyumlu, ama kanıtı değil.

### 1.3 Ölçüm verisi gerçeği abartıyor
- Veri sentetik: 2.532 iadenin hepsi kilit altında yazılmış. 2.5.1'den gelen dosya 0 işaretli iadeyle başlar; sayı yalnız 'kilit konmuş dönemin taksitli
  faturasına sonradan iade' yazıldıkça büyür. Onlarca iadeli ofiste süre 1–2 sn mertebesinde beklenir (TAHMİN: eski ~40 ms / fatura; gerçek dağılım bilinmiyor).

### 1.4 Ekranda bugün ne oluyor
- admin.js savePeriod (1215) isteği timeoutMs vermeden yollar; varsayılan 30 sn (hof-core.js:592). Süre dolunca "Sunucu zamanında yanıt vermedi." (617).
  Yeniden koyma 34,9 sn sürdüğü için o dosyada kullanıcı hata görür; sunucu işi eşzamanlı sürdürdüğünden kilit uygulanır.
- Bu hatada loadPeriod çağrılmaz (yalnız ledger-cleanup-running'de, 1225): kart eski kilidi göstermeye devam eder.
- Beklerken yalnız Kilitle kapanır (syncLockButton 1067–1069). Kilidi Kaldır ve tarih alanı açık kalır, 'uygulanıyor' yazısı yok.
- watchFreeze yoklaması (1133) ilerleme gösteremez: sunucu o sırada yoklamaya da yanıt vermez. Yazı istekten ÖNCE konmalı ve sabit olmalı.
- Aynı eksik devir düzeltme oturumunun kilit penceresinde de var: hof-devir.js:645 (30 sn; hata "Kilit Değiştirilemedi" diye yazılır, kilit değişmiş olsa bile).

## 2. EN KÜÇÜK DÜZELTME
### (a) Ekran — ÖNERİ
1. admin.js savePeriod: `timeoutMs: 180000` (aynı dosyada yedekte örneği var, satır 765).
2. İstekten önce #adm-period-status: "Kilit uygulanıyor… Büyük dosyada yarım dakikayı bulabilir. Bu sırada program kimseye yanıt vermez; pencereyi kapatmayın."
   Kaldırmada "Kilit kaldırılıyor…" ile başlar. Kesin süre yazılmaz: küçük dosyada iş anında biter. Yazı yalnız ~1 sn'yi aşan beklemede de
   gösterilebilir; bu durumda zamanlayıcı istekten önce kurulur (tarayıcıda çalışır, sunucuya bağlı değil).
3. lockSaving sürerken Kilitle + Kilidi Kaldır + tarih kapalı; `finally` içinde syncLockButton / loadPeriod'un verdiği duruma döner (Kilidi Kaldır'ın
   kural farkı nedeniyle kapalı olması 1086'da ayrıca yönetiliyor; onu yanlışlıkla AÇMAMALI).
4. Durum 0 hatasında (client-timeout, ağ) loadPeriod çağrılır ve ileti şu olur: "Yanıt gecikti; kilit uygulanmış olabilir. Güncel durum aşağıda."
   Güncel kilit de okunamazsa "kilit durumu okunamadı" yazılır, eski gün gösterilmez (ders 4).
5. hof-devir.js:645 aynı süre, aynı yazı ve durum 0'da /api/workspace/ledger/lock'u yeniden okuma.
- DEĞİŞMEYEN: sunucu, kart hesabı, kapı, işlem sınırı, GET kilit uçları. Bekleme süresi kısalmaz; yalnız açıklanır ve yanlış hata kalkar.

### (b) Süre — dar biçimi var, bu pakette KESİLSİN
- Ne olurdu: yalnız relockOwnCards'ın kart döngüsünde yaşayan bellek. Aynı carinin settledFor sonucu iki yazım arasında bir kez kurulur; returnCuts döngü
  boyunca bir kez okunur (döngüde yalnız ownCutItems yazılıyor; coverCuts'ı relockCovers döngüden ÖNCE yazar, 2942). Her yazımda bütünüyle atılır, çıkışta ve hatada silinir.
- P0'ın yöntemi uygulanabilecek tek yer budur (kart SEÇİMİ değil, cari başına KURMA). İşlem bölünmez, olay döngüsüne sıra verilmez (ders 47).
- Neden kesilsin: kazanç ölçülmedi; bayat bellek YANLIŞ KART tutarı demektir (para çekirdeği: eşdeğerlik testi + tam test + dar kontrol + hız ölçümü); gerçek
  ofiste beklenen süre zaten 1–2 sn (HIZ İLKESİ). Bellek tam kapının payını (5. adım) azaltmaz.
- Açma ölçütü: ana oturum 100 bin veride TEK CPU profili alır. (b) ancak tekrar kurma + returnCuts payı 'yeniden koy'da en az ~10 sn ise açılır.

### (c) KESİLSİN: işlemi parçalara bölmek, kartları arka planda kurmak, toplu kapama yazmak
- İlk ikisi bölünmezliği bozar (kilit yeni, kart eski görünür); üçüncüsü para çekirdeğinde yeni hesap yolu demektir.

### Eski dosya ve göç
- 2.5.2 / 2.5.3 dosyası ve devredilmiş dosya: (a) veriye dokunmaz, davranış aynı, GÖÇ YOK. Devirli dosyada kilidin devir gününün altına inmesi yine reddedilir
  (assertUnlockAllowed, ledger.mjs:815); red anında gelir, 'uygulanıyor' yazısı kalkmalı.

## 3. KOMŞULAR
Aramalar: `grep -rnE "period-lock|setLock|lockedUntil" server client`; `grep -rn "relockOwnCards|returnCuts|inTransaction" server`;
`grep -rlE "adm-period-save|adm-period-clear|adm-period-status|Kilidi Kaldır|data-renew-lock" test`; `grep -rn "client-timeout" client test`.
- Kilidi değiştiren öbür yollar: ledger-vouchers onLockChanged (ledger.mjs:899), açılış onarımı (app.mjs:657). Ekranları bu uçtan geçmiyor; (a) onları değiştirmez.
- (a) e2e: senaryo-donem-kilidi-ilerleme-250, senaryo-msux-253 (devir oturumu kilidi), senaryo-kilit-iletileri-253, senaryo-kilit-kural-farki-251,
  senaryo-kilit4a / 4b1 / 4b2-252, senaryo-213, senaryo-224.
- (a) birim: kilit2-ileti-adimlari-251, kilit-s-kd2-3-251, kilit-bm-t5-3-251, devir-d4c4-kilit-tek-yer, donmus-defter-kilit-ucu-250.
- Kaynak tarayıcılar (ders 58): yazim-duzeni, lisans-servisi-izolasyonu, platform-tasinabilirlik, ci-kapi-listesi, kanit-araci.
- (b) açılırsa ek olarak: p0-kilit-artimli-253, ud4586* , kilit4b3 / 4b4-iade-kart-252, p1-* / p1c-* / p1e-* / p1f-* -253, ks413-iade-taksit-253,
  g1-iade-kapanan-253, izt-hiz-esdegerlik-250, obligation-input-250, iade-kesinti-tarama-249, acilis-onarimi-hiz-250 / -savunma-250, banka-210-kapi-kapsam,
  sema-kapisi-bs7 + geri yükleme.
- Zorunlu (ders 60): bütün mutabakat ve güvenilirlik testleri + test:kahin-cari, test:kahin-defter. (a) para çekirdeğine dokunmadığı için bunlar aday kapısında
  bir kez yeter; (b) açılırsa kendi turunda koşulur.

## 4. KABUL HÜCRELERİ
Veri (H3–H6): 02.01.2027 satış 900 TL, 3 taksit × 300 (vade 01.02, 01.03, 01.04); kilit 05.01; 08.01'de 300 TL'lik iade (kilit altında).
Burada iade tam bir taksit kadar; ayırt edici olsun diye H6'ya 1.000 TL'lik ikinci fatura ve 170 TL'lik iade eklenir (ders 59).

(a) için:
- H1 Uzun yanıt başarıdır. PUT yanıtı testte 35 sn geciktirilir (ya da sahte saatle 30 sn sınırı geçilir). Beklenen: hata yok, "… kilitlendi." bildirimi,
  kart yeni günü gösterir. Yanlış kod: süre 30 sn'de kaldı. İki yer ayrı ayrı: Yönetim kartı ve devir oturumu penceresi (biri unutulursa yakalanır).
- H2 Beklerken. Yanıt tutulurken: yazı görünür, ÜÇ denetim kapalı, Kilitle'ye ve Enter'a ikinci basış ikinci PUT göndermez (PUT sayısı = 1).
  Yanlış kod: yalnız Kilitle'yi kapatan bugünkü hâl; yazıyı yanıttan sonra koyan kod.
- H3 Reddedilen kaldırma (etkin kural farkı fişi / devir günü). Beklenen: yazı kalkar, eski kilit günü ve ret nedeni görünür, Kilidi Kaldır'ın önceki kapalı durumu
  AYNEN kalır. Yanlış kod: finally içinde bütün düğmeleri koşulsuz açan.
- H4 Kopan yanıt. Sunucu kilidi yazar, istemci yanıtı alamaz (istek sunucuya ulaştıktan sonra kesilir). Beklenen: kart YENİ kilidi gösterir, ileti
  'uygulanmış olabilir' der. İkinci kol: güncel kilit de okunamaz → 'okunamadı', eski gün yazılmaz. Yanlış kod: yalnız bildirimi değiştirip loadPeriod çağırmayan.
- H5 Sayılar değişmedi. Kilit kaldır → yeniden koy, ekrandan. Beklenen KARAR METNİ'nden (S-P1C-1 = B): kart 900 → 600 → 900; kilit kalkıkken kart, aynı iadenin
  kilitsiz dosyada yazılmış hâliyle aynı. Yanlış kod: isteği iki kez gönderen ya da tarihi boş yollayan ekran.

Yalnız (b) açılırsa:
- H6 Aynı caride iki kartlı fatura (900 / iade 300 ve 1.000 / iade 170), her birinde birden çok iade. Beklenen: her adımda aynı işlemin kilitsiz / tam kurma
  (`full: true`) sonucuyla kuruşu kuruşuna aynı. Yanlış kod: ilk karta yazdıktan sonra belleği atmayan.
- H7 Tek faturada 3 işaretli iade, yeniden koyma: iki yazım arasında cari kurma sayısı 1 (bugün 1 + 3). Yanlış kod: hızlandırmanın hiç devreye girmediği kod.
- H8 Döngü ortasında hata: kilit, kart, işaret yazılmamış; ikinci deneme H5'in sayılarını verir. Yanlış kod: belleği geri alınan işlemden sonraya taşıyan.

Ekran yürüyüşü: H2'nin görüntüsü alınıp BAKILIR (yazı taşması, düğme görünümü — ders 57). Süre kabulü yok: (a) süreyi değiştirmez.
Not: H5'in 900 / 600 / 900'ü karar metnindendir; taksit taksit dökümü kodu görmeyen elden (kâhin) alınmalı.

## 5. RİSK
- (a) DÜŞÜK. Para kuralı yok, KULLANICIYA SORULMALI maddesi yok. Dikkat: gerçekten takılan sunucuda kullanıcı hatayı 30 sn yerine 3 dk sonra görür.
- Kalan sınır (BİLİNEN SINIR olarak yazılır): büyük dosyada işlem sürerken ofisteki HERKES bekler. Öbür ekranların isteği 30 sn'yi aşarsa onlar da "yanıt vermedi"
  görür; o isteklerden biri kayıtsa sunucu sonradan yazmış olabilir (DOĞRULANMADI: her kayıt formunun yinelenme koruması okunmadı).
- (b) ORTA–YÜKSEK: bayat bellek yanlış kart tutarı üretir; kapı bunu yakalamayabilir (DOĞRULANMADI).

## 6. SÜRE
- (a) ~0,5 gün: iki istemci dosyası + bir e2e (H1–H5) + eski kodda kırmızı + ekran görüntüsü + dar kontrol.
- (b) açılırsa ek ~1 gün: profil, bellek, eşdeğerlik testi, mutant, tam test, hız ölçümü, dar kontrol. Dayanak: 2.5.3 P0 / P1f turlarının büyüklüğü; ölçülmüş süre değil.

## OKUNMADI / DOĞRULANMADI
- Adımların saniye payı (profil yok); tam kapının bu dosyadaki süresi; 23,5 / 34,9 sn'lik koşularda kaç kartın yeniden kurulduğu.
- Gerçek müşteri dosyasındaki işaretli iade sayısı (müşteri verisine erişilmez).
- period.setLock, checkLock ve POS beforeLock'un içi; doubtful özetinin çağrı başına bedeli.
- senaryo-donem-kilidi-ilerleme-250'nin tamamı: yeni 'uygulanıyor' yazısı onun #adm-period-status beklentisini değiştirebilir; kodlamadan önce okunmalı.
- Vekil / tünel üzerinden (mobil) kilit değiştirmede ara katmanın kendi süre sınırı.

## ÖNERİ (kapsam dışı)
- Öbür ekranlarda da durum 0'da 'kaydedilmiş olabilir' cümlesi (bugün yalnız içe aktarmada var: hof-core.js importApi).
- Kilit değişirken öbür bilgisayarlara 'kilit uygulanıyor' bildirimi.
