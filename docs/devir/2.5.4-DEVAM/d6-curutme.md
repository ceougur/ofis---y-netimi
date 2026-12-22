# D6 — ÇÜRÜTME NOTU (22.12.2026; yalnız okuma: program, test, tarayıcı, ölçüm koşulmadı)
Kod: /root/destek-ortam/ana-yk/son4. Aşağıdaki "senaryo"lar koddan okundu, ekranda üretilmedi. Süreler 2.5.3 kaydından alıntıdır, bu incelemede ölçülmedi.

SONUÇ: Kök neden (varsayılan 30 sn) ve yön (yalnız ekran) çürütülemedi. Ama §2(a) yazıldığı gibi kodlanırsa ekran yanlış bilgi yazar (1–4) ve 2.5.2'nin bir kararını bozar (3).

## 1. DÜZELTİLMESİ GEREKENLER
### Yanlış bilgi
1. **"Bu sırada program kimseye yanıt vermez" en sık kullanımda yanlış.** Kilidi ileri almada iş arka planda yürür: tasarımın kendi sayısı 5,0 sn, döngü en çok 44 ms (§1.1).
   Bekleme settleWithin'dir (ledger.mjs:739, 892), dondurma ayrı iş parçacığında (ledger-snapshots.mjs:242). Üstelik kart hemen ardından tersini yazar: "Bu sırada çalışmaya
   devam edebilirsiniz" (admin.js freezeText, 1061). "Pencereyi kapatmayın" da gereksiz: istek okunduktan sonra uç, istemcinin kopmasına bakmıyor (ledger.mjs:833–893).
   → "Bu sırada program geç yanıt verebilir; pencereyi kapatsanız da işlem sunucuda sürer."
2. **Süren yoklama 'uygulanıyor' yazısını ezer.** Dondurma ya da temizlik sürerken Kilidi Kaldır AÇIKTIR (senaryo-donem-kilidi-ilerleme-250.mjs:206–211 tam bunu yapıyor) ve
   watchFreeze zamanlayıcısı çalışır (admin.js:1144). savePeriod zamanlayıcıyı durdurmuyor; dönen yanıt renderLock ile #adm-period-status'a ESKİ kilit gününü yazar (1123–1131).
   PUT'un beklemeli bölümünde (cancel, purgeStale: ledger.mjs:850–864) sunucu yoklamaya yanıt verir. Tasarımın "sunucu yoklamaya da yanıt vermez" (1.4) cümlesi bu bölümde yanlış.
   Aynı kapı: Sistem sekmesine dönmek (loadSystem → loadPeriod, 1474) ve hof:rule-diff-changed (1237).
   → İstekten önce freezeTimer temizlenir; lockSaving iken renderLock durum yazısına dokunmaz; ret / hata sonunda yoklama yeniden kurulur.
3. **Ret sonrası eski yazının nasıl döneceği yazılmamış; akla gelen yol (loadPeriod) kararı bozar.** Bugün rette durum yazısı hiç değişmediği için sorun yok; yeni yazı onu ezecek.
   loadPeriod içinde renderLockRefused("") var (1169) ve tarih alanını eski kilide çeker (1165). finally'de çağrılırsa S-KLDK-1 = A'nın kartta kalan ret yazısı silinir
   (admin.js:1100–1103 açıklaması, 1228) ve kullanıcının yazdığı gün kaybolur.
   → Son okunan görünüm saklanır; başarı dışındaki HER sonuçta ağ isteği yapmadan ondan yeniden çizilir (yazı + adm-warn-text sınıfı), ret yazısı SONRA yazılır.
4. **"Durum 0'da loadPeriod → güncel durum" her zaman güncel değil.** Bağlantı PUT'un beklemeli bölümünde koparsa (850–864, en çok 5 sn; istek gövdesi okunmuş) GET araya girer ve
   ESKİ günü okur; kilit sonra uygulanır. Tasarım bu durumda "Güncel durum aşağıda" der, yani kart yanlış günü kesinmiş gibi gösterir. Eşzamanlı bölümde (869–876) sorun yok, GET sırada bekler.
   → Okunan gün istenen günden farklıysa "işlem sürüyor olabilir" yazılır ve birkaç saniye sonra yeniden okunur (sınırlı deneme).
5. **Belirsiz sonuç yalnız durum 0 değil.** Uygulama süreci kapanırsa kapı 503 MAINTENANCE döner (supervisor.mjs proxy → upstream "error" → maintenance). İşlem kesinleştikten sonra
   audit / adoptLock / afterLock düşerse 500 döner ama kilit yazılmıştır (ledger.mjs:885–892). İkisi de tasarımın dalına girmez. Devir ekranı aynı sorunu
   `status === 0 || status >= 500` ile çözüyor (hof-devir.js:1293, 1428, 1795). → Aynı koşul kullanılsın.
6. **"Okunamadı, eski gün yazılmaz" bugünkü loadPeriod ile yapılamaz.** loadPeriod hatayı yutar, çağırana bildirmez; yalnız durum yazısını error.message yapar (1172–1174). Tarih alanı ve
   Kilidi Kaldır eski hâliyle kalır. → loadPeriod başarıyı döndürsün; okunamadıysa tarih ve düğme durumu da belirsiz gösterilsin.
### Bozulan kullanım
7. **Üç denetim Mutabakat Testi bitene kadar nedensiz kapalı kalır.** savePeriod `await loadPeriod()` yapar, o da `await loadIntegrity()` (1175, 1221). lockSaving ancak sonra düşer. Bugün yalnız
   Kilitle kapalı; tasarımla Kilidi Kaldır ve tarih de. Yazı o sırada "… kilitli." olduğundan pasifliğin nedeni görünmez (kalıcı ürün kararı). → Kilit durumu okununca lockSaving düşer, Mutabakat ayrıca yüklenir.
8. **renderUnlock kapalı düğmeyi erken açar.** Koşulsuz `clear.disabled = Boolean(reason)` (1088) yazar ve savePeriod'un içinden çağrılır. → `lockSaving || Boolean(reason)`; tek yerden hesap.
9. **Devir oturumu penceresinde çift istek açık kalıyor.** Pencere beklerken kapanabilir: Kapat düğmesi doğrudan modal.close() çağırır (hof-devir.js:631–632), × ve Esc için de beforeClose verilmemiş (610). Yeniden açılınca
   `kaydediyor` yeni ve false'tur (hof-devir.js:615): ikinci PUT gider. Kapatılmış pencerede hata da GÖRÜNMEZ (yalnız `hata` alanına yazılır, 649).
   → `kaydediyor` pencere dışına alınır, beforeClose beklerken kapatmaz (ya da kapanmışsa sonuç bildirimle verilir).
10. **Form gönderimi yalnız lockBusy'ye bakıyor** (1240); lockSaving denetimi yok. Pasif düğme Enter'ı durdurur, requestSubmit() durdurmaz (var olan senaryo onu kullanıyor: ilerleme-250.mjs:112).
    → savePeriod'un ilk satırı `if (lockSaving) return`.
### Metin
11. "Güncel durum aşağıda" bildirimde yanlış olur: hata toast ile veriliyor (1223), yeri kartın üstü değil. İleti kartta kalıcı yazı olmalı.

## 2. ATLANAN KOMŞULAR
Aramalar: `loadPeriod|lockSaving|freezeTimer|adm-period` (client); `client-timeout|status === 0` (client/assets); `HOF.api(` + POST/PUT/DELETE (admin, hof-devir*, hof-kural-farki, hof-acilis*).
- admin.js:1474 (sekme) ve 1237 (kural farkı olayı): aynı kartı bekleme sırasında yeniden çizer (madde 2).
- admin.js:765, 855: yedek ve geri yükleme zaten 180 sn; değişiklik onları bozmaz.
- hof-devir.js:1265 (uygula), 1178, 1221: iş kimliği dönüp yoklanıyor, uzun süre isteğe binmiyor. AMA kilit değişirken sunucu kilitliyse uygula'nın POST'u da 30 sn'de düşer; catch kolu
  durum 0'ı ayırmaz, S.job = "stopped" yazar: devir başlamış olabilir. 1851 (geri al) da aynı: form yeniden açılır. D6'yla bozulmuyor; önceden var. Bitir (1584) ve yoklamalar doğru düzende.
- hof-kural-farki.js:100 ve hof-acilis-eslestirme.js:215 (Ters Kaydet): kardeş POST'ları 120 sn iken bunlar 30 sn. hof-acilis-olabilir.js:104–105 ve admin.js:1796 (Veriyi Sıfırla) da 30 sn. Süreleri ÖLÇÜLMEDİ.
- Testler: senaryo-donem-kilidi-ilerleme-250 bölüm 5–6 (dondurma / temizlik sürerken Kilidi Kaldır) madde 2'nin, senaryo-kilit4a-252 ve senaryo-kilit-iletileri-253 madde 3'ün doğrudan komşusu.
  ilerleme-250'nin durum yazısı beklentileri 'Kilitli dönem yok' / '… öncesi kilitli' metinlerini bekleyerek okuyor; önerilen yeni yazı bu kalıplara uymuyor, okuduğum satırlarda çakışma görmedim.

## 3. KABUL HÜCRELERİ
- H1: ayırt edici; iki yer ayrı ölçülüyor. Aynen kalsın.
- H2: yazı içeriği de denetlenmeli; bugünkü hâliyle madde 1'in yanlış cümlesi ve madde 2'nin ezilen yazısı bu hücreyi geçer (dondurma sürmüyor).
- H3: 'ret nedeni görünür' bildirimi de kabul eder. Şart: #adm-period-refused dolu KALIR ve yazılan gün tarih alanında KALIR.
- H4: "sunucu yazar, sonra kesilir" yalnız kolay yarıyı sınar. Beklemeli bölümde kesilen kol eklenmeli (madde 4). Kapatma / 500 kolu da yok (madde 5).
- H5: **dayanak yanlış.** S-P1C-1 = B KAPSAYAN Mevcut Borç kartının kararıdır (2.5.3 iş listesi satır 340: "kayıtla küçülen kapsayan kart … k1 900, k2 600, k3 900").
  Hücredeki kart faturanın KENDİ kartı; onun geri büyümesi S-UD4586-4 = A, kayıttan küçülmesi S-DKUD4586E-1 / KS42-4 = A (invoices.mjs:3064–3068; iş listesi satır 205). Sayılar aynı çıkıyor; dayanak düzeltilmeli.
  'İsteği iki kez gönderen ekran' bu hücreyi GEÇER: aynı güne ikinci kilitte relockCards hemen döner (ledger.mjs:713). Onu yakalayan H2'dir.
  Tarih: kilit 05.01.2027 bugünden ileri; period.checkLock gelecek günü 400 ile reddeder (period.mjs:141) → sahte saat şart (ders 13), hücrede yazmıyor.
- EKSİK: (E1) dondurma sürerken Kilidi Kaldır → yazı ezilmez; (E2) beklerken sekme değiştir / geri dön; (E3) devir penceresini beklerken kapat, yeniden aç → PUT = 1, hata görünür;
  (E4) 500 ve 503 sonucu; (E5) başka ret türleri: 409 ledger-cleanup-running ve bank-pending-before-lock → 'uygulanıyor' kalmaz; (E6) Mutabakat okuması geciktirilir → denetimler açılır.

## 4. ÇÜRÜTÜLEMEYENLER
- 30 sn varsayılanı ve iki çağrının süre vermediği (hof-core.js:592; admin.js:1219; hof-devir.js:645); client-timeout kodu (617).
- Bu yolda 30 sn koyan başka katman bulunmadı: kapının proxy'sinde yanıt süresi yok (supervisor.mjs proxy; headersTimeout 70 sn ve app.mjs:1262'deki 5 dk isteğin ALINMASI içindir).
  Servis yöneticisinin sağlık denetimi yalnız güncelleme denemesinde koşuyor; kilitlenen süreci öldürmüyor.
- Uzak bağlantı ve mobil: tasarımın "OKUNMADI" dediği konu KAPANIR. Uzak istek yalnız /mobil/ ve /api/mobil/ yollarına girer (mobile-remote.mjs:91); /api/admin/period-lock oradan çağrılamaz.
  Servis çalışanı yalnız client/mobil/app.js:271'de; masaüstü sayfasında yok.
- Zaman aşımında sunucunun işi sürdürmesi: kapı bağlantıyı keser ama uç bunu dinlemiyor. Sayfa yenilemek işi durdurmaz ve PUT'u yinelemez.
- Aynı güne yinelenen PUT zararsız (ledger.mjs:713). Bugünkü asıl çift işlem tehlikesi: Kilitle beklerken açık duran Kilidi Kaldır'a basmak; (a)3 bunu kapatır.
- §1.1 / §1.2'nin yerleri doğru: ledger.mjs:712–715, 869–876; integrity.mjs:1162; invoices.mjs:962, 2404, 2471, 3004; plans.mjs:2186–2188; account-lines.mjs:46. (Satır 889 adoptLock; audit 885'te.)
- (b)'nin kesilmesi. EN KÜÇÜK MÜ: evet, iki istemci dosyası yeter; ama gereken iş maddeler 2–6 ve 9 ile "süreyi uzat + yazı koy"dan büyük.

## 5. GÖSTERİLEMEDİ / OKUNMADI
- 180 sn'nin yavaş ofis makinesine yetip yetmeyeceği (elde yalnız bu makinenin süreleri var); /ledger/integrity'nin 100 binlik dosyadaki süresi (madde 7'nin ağırlığı buna bağlı).
- Tarayıcının kendi üst süre sınırı ve aradaki ofis vekili: koddan görülemez.
- Kuyrukta bekleyen, istemcisi vazgeçmiş PUT'un sunucu açılınca yine de işlenip işlenmediği (Node'un soket davranışı; koşularak görülmeli).
- senaryo-msux-253, senaryo-213 / 224'ün tamamı ve (b)'nin test listesi okunmadı. Adım başına saniye payı: tasarım gibi, profil yok.
- 0,5 gün tahmini: ölçülmüş dayanak yok; maddeler 2–6, 9 ve E1–E6 eklenince iyimser.

## ÖNERİ (kapsam dışı)
- POS reddinin iletisi "Yine de Kilitle" diyor (bank/pos.mjs:1057) ama client/assets'te böyle bir düğme yok; kullanıcı Yönetim kartında bu yolu bulamaz.
- hof-devir.js:1265 ve 1851'de durum 0'ın "başlamış olabilir" diye ayrılması.
