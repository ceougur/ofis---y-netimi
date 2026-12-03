# D4b TUR 2 — kısa tasarım ve "Nasıl bozulur?" (2.5.2, devir yeri; TAKAS)

Görev metni `docs/devir/2.5.2-DEVAM/d4b2-istem.txt`. Taban `t252-d4b2-taban` (0dbe74ab — D4b tur 1 ucu). Bu tur: tasarım `D3-D4-TASARIM.md` §4.1'in 8–9. adımları (TAKAS), §4.2'nin takas
kesme noktaları, §4.9 Windows dosya işlemleri, §4.10 001 / 002 farkı, tur 1 raporunun "D4b TUR 2'YE" maddeleri. Devri Geri Al / Devri Yenile YOK (D4c). Tek borç sırası / defter rotası /
şüpheli defter türetmesi, plan okuyucusu, D4a tur 1'in dosyaları YALNIZ OKUNUR; GÖÇ YOK.

## 1. Uçlar (yönetici; ekran YOK — D5)
- `POST /api/admin/devir/uygula` { company, cutoff, option, previewId } → { id, state } — kuru koşunun (`uygula-dene`, tur 1) ön koşulları AYNEN + aşağıdaki başlatma redleri; sonra kopyada
  üret → doğrula (tur 1'in iş parçacığı) → TAKAS ŞARTI → TAKAS. `GET /api/admin/devir/uygula/:id` iş durumu (`takas` alanıyla). Kuru koşu ucu (`uygula-dene`) aynen kalır (takas yapmaz).
- BAŞLATMA REDLERİ (409, DEVİR NEDEN DURDU; bakım açılmaz, yedek alınmaz): ön izleme yok / bayat / ön denetim durdurur (tur 1); hesabı atanmamış 102.00 / 108.00 bakiyesi; bekleyen POS
  tahsilatı (108.NN — N-11 açılışı D4a TUR 2); 001'de bekleyen yedekten geri yükleme hazırlığı (`geri-yukleme.json`); başka devir sürüyor; şirket bakımda.

## 2. TAKAS ŞARTI (kopyalar hazır, canlı dosya henüz aynen)
- Kopyalarda BÜTÜN değişmezler yeşil: kabul sınıfı (tur 1) VE "bekleyen" sınıfı (tek borç sırasına / KDV açılışına bağlı olanlar). Kuru koşuda bekleyen sınıfı durdurmaz (ölçüm); takasta
  DURDURUR — bekleyen bir fark (ör. ≤K açık evrakın çift sayımı, KDV açılışı) canlıya taşınırsa yeni yılın defteri bozulur. (BAŞ MİMAR KARARI GEREKİYOR olarak raporda; D4a TUR 2 ve G-3 / G-4
  gelince bu sınıf boşalır.)
- Yazılamayan para kalemi YOK (`yazilmadi`: vergi açılışı, öbür alt defter, mahsup ayırımı, banka / POS — tutarı ≠ 0 olan). Şablon taslağı ve arşiv başvurusu para değil: takası durdurmaz,
  Devir Raporu'nda "yazılmadı" listesinde (G-4 göç 59 bekliyor).
- Tutmazsa: kopyalar silinir, canlı aynen, DEVİR NEDEN DURDU ("Devir Denetimi Tutmadı" / "Açılışı Henüz Yazılamayan Kalem Var").

## 3. Adım sırası (D2 §2 sıra şartı + §12; `server/lib/devir/swap.mjs`)
002+ (yeniden başlatma yok):
1. `busy` (şirket örneği yeniden AÇILMAZ — GET de 503 "birkaç saniye"), ön izleme iş parçacığı (varsa) sonlandırılır (BM-4), `closeCompany` (şirket + arşiv örnekleri kapanır; tutamak yok).
2. Aynı yılın KAYITSIZ (sahipsiz) arşiv klasörü varsa `arsiv/silinen/<zaman>-<yıl>/`'a TAŞINIR (silinmez) — önceki yarım devirden.
3. (8a) `devir-calisma/<runId>/arsiv.sqlite` → `arsiv/<yıl>/destekofis.sqlite` (yeniden denemeli taşıma). Kayıt yok → `reconcileArchives` TANIMAZ (canlının `devir.years`'ı bu yılı taşımıyor) → sahipsiz.
4. (8b) `yeni-yil.sqlite` → canlı dosya (`swapInRestoredFile` yeniden denemeli: canlı -wal işlenir, -wal / -shm silinir, ad değişir).
5. (8c) `addArchive` (yıl, K, runId, sha256, boy, şema, oluşturan, devir yedeğinin adı) + yan dosya (`arsiv-kaydi.json`).
6. Devir Raporu kalıcı: `arsiv/<yıl>/devir-raporu.json` (iş parçacığında üretilmiş METİN; plan ↔ ölçüm sütunlu) — yazılamazsa takas geri alınmaz, günlük + iş sonucunda uyarı.
7. Çalışma klasörü silinir, `busy` kalkar, kip kapanır; denetim izi `devir.completed` yeni yıl dosyasına (kip kapandıktan sonra — bakımda iz yazılmaz).
001 (ortak katman aynı dosyada; yeniden başlatmalı — geri yükleme hazırlığı deseni):
1. Bekleyen geri yükleme varsa başlatılmadı (§1). Ön izleme iş parçacığı sonlandırılır.
2. HAZIRLIK: `yeni-yil.sqlite` → `<veri>/geri-yukleme/destekofis-001-<zaman>-devir-<yıl>.sqlite` (taşıma, kopya değil — olay döngüsü) + `geri-yukleme.json` { …, devir: { runId, yıl, K } }
   (atomik). Hazırlık yazılamazsa arşiv yerleşmez, kayıt eklenmez.
3. Sahipsiz arşiv park → (8a) arşiv yerleşir → (8c) `addArchive` + yan dosya → Devir Raporu.
4. Kip AÇIK KALIR (yeniden başlatmaya kadar; bellekte — süreç ölünce kalkar): araya girecek kayıt hazırlanan dosyada olmazdı. Yanıt / iş: "program yeniden başlatılacak" (DEVİR NEDEN DURDU
   düzeninde açık cümle); servis yöneticisi varsa `requestRestart("devir")`, yoksa kullanıcı yeniden başlatır.
5. AÇILIŞTA (`applyStagedRestore`): devir hazırlığı `devirCheck` AÇIK uygulanır (BAŞ MİMAR KARARI GEREKİYOR — görev metni "devirCheck: false deseni" diyor; aşağıda gerekçe): hazırlanan
   dosyanın `devir.years`'ı kayıt defteriyle tutmuyorsa UYGULANMAZ. Ortak katman canlıdan aktarılır (`transplantCommon` — bakımda değişen kullanıcı / parola / mobil eşleme korunur); "yedek geri
   yüklendi" bildirimi (fatura numarası uyarısı) YAZILMAZ (devir geri yükleme değil); WhatsApp gönderimleri "geri yükleme" diye durdurulmaz (002 ile aynı — Ç5-C'nin devir kısmı ayrı tur).
   Uygulanamazsa (kesinti, güncellemenin deneme açılışı, bozuk hazırlık) kayıt GERİ ALINIR: arşiv kaydı silinir, arşiv klasörü `arsiv/silinen/`'e taşınır → canlı eski hâlinde, devir yeniden
   yapılabilir; neden denetim izinde ve günlükte.
   GEREKÇE (devirCheck açık): kapalıyken hazırlık yazılıp arşiv yerleşmeden süreç ölürse açılışta yeni yıl canlıya geçer, K yılı hiçbir dosyada görünmez (yalnız devir yedeğinde). Açıkken aynı
   durumda hazırlık reddedilir (kayıtta K yok) → canlı eski hâl. Sıra hazırlık → arşiv → kayıt olduğundan her kesme noktası "eski hâl ya da yeni yıl" verir (§5).

## 4. Windows dosya işlemleri (§4.9; ders 18, 48)
`swap.mjs moveWithRetry` (archive-open.mjs moveIntoPlace deseni: EPERM / EBUSY / EACCES, 6 deneme, artan bekleme 100·n ms, olay döngüsü TUTULMAZ, her denemeden önce koruyucu — iş iptal
edildiyse durur). Kullananlar: arşivin taşınması, yeni yılın hazırlığa taşınması (001), `arsiv/silinen/`'e taşıma, `swapInRestoredFileAsync` (canlının yerine geçme; 002), çalışma klasörünün silinmesi
(`rm` yeniden denemeli). Açılışta (olay döngüsü yok) `swapInRestoredFile` eşzamanlı yeniden denemeli (`renameWithRetry` — D4-ÖN deseni). Tutamaklar: şirket örneği + arşiv örnekleri
`closeCompany`'de kapanır, iş parçacığının bütün bağlantıları kapanmış (bitmiş), ön izleme iş parçacığı sonlandırılır; takastan önce çalışma dosyalarında boş olmayan -wal / -journal varsa
takas yapılmaz (iş parçacığı yeni yıl dosyasında `wal_checkpoint(TRUNCATE)` yapar).

## 5. Kesme noktaları (YALNIZ TEST `__devirUygulamaTest.takasKes` / `takasOl`) ve beklenen sonuç
`takasKes`: o noktada hata (aynı süreç sürer — kilitli dosya / beklenmeyen hata benzetimi); `takasOl`: o noktada iş DURUR, hiçbir temizlik çalışmaz (süreç ölümü benzetimi) → test sunucuyu kapatır,
aynı klasörlerle yeniden açar.
| Nokta | 002 | 001 |
|---|---|---|
| kapat (örnek kapandı, dosya işlemi yok) | eski hâl | eski hâl |
| hazirlik (001: hazırlık yazıldı) | — | ölüm: açılışta hazırlık REDDEDİLİR (kayıtta K yok) → eski hâl; hata: hazırlık silinir → eski hâl |
| sahipsiz (park edildi) | eski hâl | eski hâl |
| arsiv (8a: arşiv yerinde, kayıt yok) | eski hâl + sahipsiz arşiv (yeniden denemede `arsiv/silinen/`'e) | ölüm: açılışta hazırlık reddedilir, arşiv `arsiv/silinen/`'e → eski hâl |
| canli (8b: yeni yıl canlıda, kayıt yok) | YENİ YIL (açılışta / hatada hemen `reconcileArchives` tanır — işaret + `devir.years` aynı runId) | — |
| kayit (8c sonrası) | yeni yıl | ölüm: açılışta hazırlık UYGULANIR → yeni yıl |
| rapor (Devir Raporu yazıldı) | yeni yıl | yeni yıl (açılışta) |
Her satır: canlı sha256 (eski / yeni yıl dosyası), `devir.years`, arşiv kaydı, sahipsiz listesi, açılışta Mutabakat.

## 6. Nasıl bozulur? (testler buradan)
1. Takas sırası (arşiv kayıttan önce canlı; kayıt arşivden önce) — kesme noktası tablosu. 2. `addArchive` atlanır → K yılı görünmez (canlıda yok, kayıtta yok) — açılışta tanınır mı? 3. Sahipsiz
arşiv SİLİNİR (taşınmaz) — veri kaybı. 4. Yeniden deneme kaldırılır → Windows'ta ilk EPERM'de devir düşer (zorla EPERM benzetimi + gerçek tutamak testi). 5. 001 hazırlığı atlanır / `devirCheck`
kapalı → hazırlık + ölüm = K yılı kaybolur. 6. Kip kapanmaz (002) / 001'de erken kapanır (araya kayıt girer, hazırlanan dosyada yok). 7. Tutamak kapanmaz (şirket örneği yeniden açılır —
"açmayı denedi → sonra dosya değişti": takas sırasında gelen GET şirketi yeniden açmamalı; takastan sonra GET yeni yılı görmeli). 8. Devir Raporu yazılmaz. 9. Güncelleme tutması: kip açıkken
kurulum başlamaz (D2 — aynen); 001 yeniden başlatma isteği servis yöneticisine gider. 10. İki şirket: yalnız seçilen devredilir; öbürünün dosyası / kaydı aynı; arşiv şirket sınırına sayılmaz.
11. İkinci devir isteği (aynı ya da öbür şirket) → 409 / 503. 12. Bakımdaki şirkete yazma → 503 dört alanlı ileti. 13. Bekleyen 001 geri yüklemesi devrin hazırlığıyla ezilmez. 14. Bekleyen
değişmez kırmızıyken takas YOK. 15. Disk dolu (takas aşaması aynı birimde taşımadır — yer istemez; kopya aşaması tur 1). 16. e-Belge: takas sırasında EDM'ye istek 0.
17. BM-D4B1 (1): K'den sonra Ters Kaydet ile geri alınmış ≤K saklanan fiş — ÖNCE ÖLÇÜLÜR; yeni yılda "ters kaydın asıl fişi yok" çıkıyorsa ön denetime DURDURUR maddesi.

## 7. "D4b TUR 2'YE" maddeleri (tur 1 raporu §10) — bu turdaki yer
(a) atanmamış 102.00 / 108.00 ve bekleyen POS: kararlar açılışın alt defter yerini söylemiyor → BAŞLATMA REDDİ (DEVİR NEDEN DURDU) + KULLANICIYA SORULMALI; (b) KDV açılışı: göç 58 YOK → takas
şartı (vergi tutarı ≠ 0 → durur) + BAŞ MİMAR KARARI GEREKİYOR; (c) öbür alt defter: aynı takas şartı; (d) şablon taslakları: raporda listelenir (para değil); (e) mahsup ayırımları: tek borç sırası
→ D4a TUR 2'YE; (f) G-4: göç 59 YOK → BAŞ MİMAR KARARI GEREKİYOR; (g) bakım kapısı iletisi dört alana (`app.mjs`); (h) Devir Raporu'na "Plan ↔ Ölçüm" sütunu (`report.mjs`; yalnız ölçümlü
raporda). Olay döngüsü (iş 5) ve hız (iş 6) ölçülür.
