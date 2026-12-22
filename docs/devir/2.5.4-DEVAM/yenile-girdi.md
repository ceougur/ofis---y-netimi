# 2.5.4 `yenile` paketi — iş emri: Devri Yenile'nin gereksiz iki durağı ve dört küçük eksiği (plan B.2 D2; tasarım + çürütme tek metinde birleştirildi)

Taban `t254-birlesik4`: 2.5.3 + 2.5.4'ün ilk dalgası (devir ekranı, Dönem Kilidi beklemesi, WhatsApp durması) + para taslakları (devir iadesi, eksi kasa, şüpheli fatura, kart ailesi, tahsilat formu). Onların koduna dokunma; `renew.mjs` 5. adımı (kullanıcının bağı) D1b'nindir. K = devrin kesim günü (31.12). Taban = oturum açılırken alınan geçen yıl kopyası.

## 1 KARARLAR (kullanıcı; yeniden tartışılmaz)
- S-254-D2-1 = A: devirden sonra Ocak'ta 'Hangi Taksite' ile tahsilat alınmış, sonra oturumda o taksiti BİTİREN iade giriliyor → Bitir DURUR, doğru nedeni yazar; iade yeni yıldan girilir (BİLİNEN SINIR).
- S-254-D2-2 = A: oturumda girilen Aralık POS'unun valörü Ocak'taysa Bitir DURUR, doğru nedeni yazar (BİLİNEN SINIR).
- S-YEN-1 = A: Devri Yenile, kullanıcının devirden sonra değiştirdiğini korur. S-KD3-3 = a: devirli dosya = devirsiz dosya.
- DEVİR NEDEN DURDU (CLAUDE.md): her durma nedeni ne oldu (kart / cari / tutar / tarih) + neden + ne yapmalı + nereye; birden çok neden BİRLİKTE.

## 2 BUGÜN NASIL (2.5.2'den beri; bağımsız kontrol üretti)
- **S2** Taksitli faturaya oturumda iade (ya da iptal, kart adı / notu değişikliği) girilince Bitir hep "Aynı Kayıt İki Yerde Değişti" der. Neden: devir, yeni yılda kalan kartın `invoice_id` bağını boşaltır; `renew.mjs` `DEVIR_TOUCHED.plans` bu alanı bilmez → tabandaki dolu bağ ≠ yeni yıldaki boş bağ.
- **S2'nin örttüğü iki sessiz yanlış** (durak kalkınca ortaya çıkar, AYNI commit'te kapanır): (a) iade bir taksiti bitirirse satırı oturumda SİLİNİR, yenileme silinenleri yeni yılda bırakır → kart 300 iken altında 700 + 300 taksit kalır; (b) taksitleri yeni yılda yeniden dağıtılmış kartta (Otomatik Dağıt satırları silip yeni kimlikle yazar) oturumda değişen satır yeni yılda YOKTUR → bugün `yeniYildaKalan` listesine yazılıp geçilir, listeyi kimse okumaz.
- **S3** Oturumda girilip SİLİNEN Ocak kaydı Bitir'i durdurur: satır gider ama `fin_events` başlığı `cancelled` olarak Ocak tarihiyle kalır; `sessionDiff` 'geç' sayımı ölü ize bakmaz.
- **S4 — çıkış yolu açılmıyor (ana oturum üretti, 17.47 UTC)**: 'iki yerde' iletisi "oturumda yaptığınız değişikliği geri alın, Bitir'e yeniden basın" der; kullanıcı iadeyi iptal eder, kart eski hâline döner ama Bitir YİNE durur: `sessionDiff` satırı `updated_at` / `updated_by` farkı yüzünden değişmiş sayar. Tek yol Vazgeç kalır (oturumdaki bütün düzeltmeler gider).
- Küçükler: oturumda geriye alınan kilit kendiliğinden geri konmuyor (Bitir onayında yalnız hatırlatma var — `hof-devir.js` `kilitNotu`); başka pencereden gelen kilit isteği Bitir oturumu kapatırken genel 500 alıyor; program kapanırken açık düzeltme oturumunun şirket örneği kapanmıyor (`app.mjs` close: `children`, `archiveChildren` var, `renewChildren` yok).

## 3 YAPILACAK
1. `DEVIR_TOUCHED.plans`'a `"invoice_id"`. Karşılaştırma ve yazma AYNI listeden (`compare`) okur: yeni yıldaki boş bağ boş KALIR (dirilmez).
2. YALNIZ `plan_items` için: oturumda değişen satır yeni yılda YOKSA → 'iki yerde' durağı. Oturumda silinen satır: yeni yıldaki hâli tabandakiyle aynıysa ve ona bağlı yeni yıl tahsilatı (`plan_entries.item_id`) yoksa yeni yılda da SİLİNİR; yeni yılda değişmiş ya da yoksa 'iki yerde'; bağlı tahsilat varsa YENİ neden (madde 4). Öbür tablolarda (cari, ürün, banka hesabı) 'silinen yeni yılda kalır' DEĞİŞMEZ.
2b. ÇIKIŞ YOLU: oturum ↔ taban karşılaştırması yalnız DAMGA farkını (`updated_at`, `updated_by`) değişiklik SAYMAZ (`sessionDiff`'in bütün tabloları: 'değişen', 'geç' ve A sınıfı 'taşınan' sayımları); gerçekten değişen satır yazılırken damgaları da taşınır. Yeni yıldaki satırın tabanla karşılaştırması (`sameRow`) da damgaya bakmaz: yeni yılda açılıp değiştirilmeden kaydedilen kart 'iki yerde' olmaz. İletinin 'geri alın' dediği HER durakta geri alınca Bitir geçmeli (Y19–Y21); geçmeyen durak kalırsa iletisi Vazgeç yolunu yazar ve raporda söylenir.
3. 'Geç' sayımından yalnız şu satır çıkar: tabanda YOK, oturumda VAR ve ölü iz — `fin_events` / `bank_plans` / `doubtful_receivables` / `doubtful_provisions` status = 'cancelled'; `pos_sales` / `pos_items` void (kalemde satışı da void); silinmiş (`deleted_at` dolu) çekin `cheques` / `cheque_events` satırı. Bu olaylara bağlı satır tabloları (ör. `bank_lines`) da aynı ölçüyle. Ters kayıtlı (iki gerçek kayıt) fiş, iptal edilen fatura (numarası kullanılmıştır) ve TABANDA olan her kayıt DURDURMAYA DEVAM EDER. Çıkarılan iz yeni yıla da arşive de girmez.
4. İletiler (`iletiler.mjs`, oturum açıkken gösterilen adım listeleri dahil):
   - 'iki yerde': kaydın adı yazılır — "“<kart>” taksit kartı (cari “<ad>”)", cari / ürün / banka hesabı adıyla; en çok 5, sonra "ve N kart daha".
   - YENİ 'taksit-tahsilati': hangi kartın hangi vadeli kaç TL'lik taksiti oturumda kalkıyor, ona yeni yılda hangi gün kaç TL tahsilat bağlanmış; ne yapmalı: oturuma dön, bu kartı küçülten düzeltmeyi (iade / iptal) geri al, Bitir'e bas; düzeltmeyi oturum bittikten sonra yeni yılda gir.
   - Valörü K'den sonraya düşen Aralık POS'u: bugün "kesim gününden sonra tarihli kayıt" diyor (yanlış); 'tasinan-kalem' (bekleyen POS satışı) iletisi gösterilir. Gün fişi de yazılmışsa (valör ≤ bugün) fişin satırları ayrı kayıt diye SAYILMAZ, neden yine POS'tur. Yanında gerçekten Ocak tarihli başka kayıt varsa iki neden BİRLİKTE.
5. Kilit: Bitir'de oturumun kilidi, oturum açılırken devralınandan (`job.kilit`) GERİDEYSE program onu geri koyar — oturum örneği KAPANMADAN ÖNCE (`runRenew` → `closeRenewSession`), o örneğin kendi kilit yoluyla (PUT period-lock ile aynı sıra: POS ön adımı onaylı, süren dondurma durdurulur, kilit + `lockChanged` + `relockCards` tek işlemde; donma iş parçacığındaki `finishSessionFreeze`'de tamamlanır). Kilit geride değilse HİÇBİR ŞEY yazılmaz. Sonuç 'kilidi elle geri koyup Bitir' ile aynı sayılar olmalı; aynı çıkmıyorsa bu maddeyi geri al, yalnız hatırlatma kalsın, raporda 'BAŞ MİMAR KARARI GEREKİYOR'. Tutarsa `kilitNotu` cümlesi: "… Bitir, kilidi yeniden <gün> gününe alır." Kilit konamazsa (409) Bitir başlamaz, neden gösterilir, oturum açık kalır.
6. PUT period-lock: `await`ten sonra örnek kapanmışsa 409 + "Düzeltme oturumu bitirildiği için Dönem Kilidi değiştirilmedi."; genel 500 yok.
7. `app.mjs` close: `renewChildren` de kapatılır ve boşaltılır.

## 4 DOKUNULMAZ
Devrin kendisi (`plan.mjs`, `apply.mjs`), borç sırası, `renew.mjs` 5. adım ve `bonds`, şema numarası, arşiv; gerçek 'iki yerde' ve 'kesim gününden sonra' durakları; çakışma (S-YEN-1) kuralları.

## 5 KABUL HÜCRELERİ (kâhin: AYNI düzeltme devirden ÖNCE yapılmış ikiz kurulumun kendi devri + elle sayı; dosya KİLİTSİZ, aksi yazılıysa o)
| No | Veri | Beklenen | Ayırdığı yanlış kod |
|---|---|---|---|
| Y1 | satış 1.200 = 3 × 400 (15.12, 15.02, 15.03); 15.12'de 400 tahsil; oturumda 31.12 tarihli 300 iade | Bitir tamam; kart 900, kalan 500; ikizle aynı taksitler; cari 500 borçlu | yalnız toplamı okuyan |
| Y2 | Y1 | yeni yılda kartın fatura bağı BOŞ, arşiv künyesi tek satır; Mutabakat yeşil | bağı yazmada bırakan |
| Y3 | 1.000 = 700 (15.01) + 300 (15.02), tahsilatsız; 700 iade | yeni yılda TEK taksit: 300, Şubat | silineni bırakan |
| Y4 | Y3'ün kartında Şubat taksiti yeni yılda 28.02'ye alınmış; oturumda 800 iade | durur: 'iki yerde', kartın adıyla | karşılaştırmayı kaldıran |
| Y5 | Y3; yeni yılda 700'lük taksite 'Hangi Taksite' ile 50 tahsilat | durur: 'taksit-tahsilati' (kart, vade, 700, 50, gün); taksit ve tahsilat duruyor | bağa bakmadan silen |
| Y6 | faturanın oturumda iptali: (a) tahsilatsız, (b) 400 tahsilatlı | Bitir tamam; ikizle aynı kart ve cari | yalnız iadeyi tanıyan |
| Y7 | oturumda 05.01 tarihli 10 TL gider gir + sil | Bitir tamam; yeni yıl kasası aynı; iz yeni yılda ve arşivde yok | izi taşıyan |
| Y8 | Y7, silinmeden | 'kesim gününden sonra', 1 kayıt | durağı kaldıran |
| Y9 | devirden ÖNCE girilmiş 05.01 gideri (25): oturumda (a) 35 yapılır, (b) silinir | ikisi de durur; yeni yılda 25 | tabana bakmayan |
| Y10 | oturumda Ocak tarihli çek, POS (valör > bugün), Şüpheliye Al ve planlı banka işlemi gir + sil | Bitir tamam (dördü de) | yalnız kasa başlığını tanıyan |
| Y11 | 30.12 POS, valör 02.01: (a) valör geçmiş (gün fişi yazılmış), (b) bugünden sonra, (c) yanında 05.01 gideri | durur: POS nedeni; (c)'de iki neden | tarih sayan |
| Y12 | oturumda kilit 30.11'e; (a) 10.12 kaydı düzeltilir, (b) 10.12 tarihli iade; kilit geri konmadan Bitir | (a) ve (b): 'elle 31.12 konup Bitir' ile AYNI sayılar; saklanan oturum kaynağının kilidi 31.12 | kilidi kartı yeniden kurmadan yazan |
| Y13 | kilide dokunulmamış oturum | bu adım oturum dosyasına hiç yazmaz | her Bitir'de yazan |
| Y14 | kart 1.000 = 2 × 500; yeni yılda 4 × 250 dağıtılmış; oturumda bir taksiti yalnız KÜÇÜLTEN 300 iade | durur: 'iki yerde', kartın adıyla; yeni yılda 4 × 250 aynen | yalnız silineni ele alan |
| Y15 | kilit isteği beklerken Bitir | 409 + cümle; 500 yok | — |
| Y16 | oturum açıkken program kapanır | oturum dosyası serbest (Windows'ta CI görür) | — |
| Y17 | Mevcut Borcu Taksitlendir kartı; oturumdaki iade bir taksitini siler | yeni yılda da silinir; kart toplamı = taksitlerin toplamı | yalnız faturalı kartı ele alan |
| Y18 | Y1, Y3, Y6, Y7'den sonra düzeltmesiz İKİNCİ Devri Yenile | tamam; bütün sayılar aynı | ilk yenilemede bozulanı ikincide patlatan |
| Y19 | Y4'teki durak; oturumda iade İPTAL edilir, Bitir'e yeniden basılır | Bitir tamam; yeni yıldaki 28.02 vadesi duruyor, kart 1.000 | damgayı değişiklik sayan |
| Y20 | Y5'teki durak; iade iptal edilir, Bitir | Bitir tamam; taksit, 50 tahsilat ve bağı duruyor | geri gelen satırı yeni sayan |
| Y21 | Y9a'daki durak; gider yeniden 25 yapılır, Bitir | Bitir tamam ya da (iz geri alınamıyorsa) ileti Vazgeç yolunu yazar; yeni yılda 25 | — |
| Y22 | Y1 + yeni yılda kart seçilerek ve seçilmeden alınmış tahsilatlar (taksite bağlanmamış) | Bitir tamam; ikizle aynı | her yeni yıl tahsilatında duran |
Eski kod kırmızısı: Y19–Y21 (yeniden basışta durur), Y1, Y2, Y3, Y6, Y7, Y10 'durdu' iletisiyle; Y11, Y12, Y15, Y17 kendi nedeniyle. Y4, Y5 (durma), Y8, Y9, Y14 eskide de durur → dişleri mutasyonla.

## 6 TESTLER
- YENİ `test/d2-yenile-durak-254.test.mjs` (gerekirse `-kilit` diye ikinci dosya). Yardımcılar: `test/fixtures/d4c2-yenile-ortak.mjs` (`yenileBaslat`, `bitir`, `oturum`), `test/fixtures/devir-d4b2-ortak.mjs` (`takas`), `test/fixtures/para-254-ortak.mjs` (`islemler`, `saat`).
- Beklentisi değişebilecek: `devir-ktapos2` (POS'ta 'kesim gününden sonra' bekleyen hücre), `son-mm1-ileti`, `son-mm1-yenile-durma`, `devir-d4c1-ileti`, `devir-metin-254`; her birinde önce → sonra raporda.
- Ekran: `test/e2e/senaryo-d5-devir-252.mjs` ya da `senaryo-msux-253.mjs`'e adım: Bitir'in durma iletisi (kart adı görünür) ve kilit cümlesi; ekran görüntüsüne bak.

## 7 KOMŞULAR
`git grep -lE "renewNewYear|sessionDiff|yenile-k-sonrasi|yenile-iki-yerde|DEVIR_TOUCHED|yenile/bitir|period-lock" -- test server client`.

## 8 KILAVUZA GİRECEK CÜMLE (sen yazma)
Devri Yenile: "Düzeltme oturumunda kilidi geriye aldıysanız Bitir, kilidi kendiliğinden eski gününe alır." (madde 5 tutarsa)

## 9 BİLİNEN SINIRLAR
Bölüm 1'deki iki durak; K ve öncesindeki kaydın tarihi oturumda Ocak'a alınıp sonra silinirse yine durur (tabanda var).

## 10 DOSYA ALANI
`server/lib/devir/renew.mjs` (sessionDiff + 3. adım) · `server/lib/devir/devir-worker.mjs` (runRenewDry'nin durak kısmı) · `server/lib/devir/iletiler.mjs` (yenileme iletileri) · `server/routes/devir.mjs` (runRenew, RENEW_STOP) · `server/routes/ledger.mjs` (PUT period-lock ve kilidi geri koyan dar işlev) · `server/app.mjs` (close) · `client/assets/hof-devir.js` (yalnız `kilitNotu`) · bölüm 6'daki testler.
Aynı anda `ikikart` paketi `plan.mjs`, `apply.mjs` (5. adım), `plan-reader.mjs`, `obligation-queue.mjs`'i değiştiriyor; oralara dokunma.
