# 2.5.2 A 20 (H1) — Hız: devir ön izlemesi + takaslı devrin ana iş parçacığı — RAPOR

Taban: t252-hiz20-taban (e8defbaef). Yedek dalı: claude/ajan-252-hiz20. Kopyalar /dev/shm/hiz20-* (taban kopyası `hiz20-eski`, öneri kopyası `hiz20-oneri`), not defteri `scratchpad/hiz20/`.
Kanıt: `docs/kanit/2026-12-05/hiz20-olcum/` (ölçüm JSON'ları, OZET.txt, tablolar, betikler) ve `docs/kanit/2026-12-05/hiz20-oneri/` (öneri yaması + uç eşdeğerlik betiği ve çıktısı).

## SÜREN KOŞU
- YOK (05.12 ~03:55 UTC). Bütün koşular bitti; /dev/shm/hiz20-* kopyaları rapordan sonra silindi (yeniden kurulumu bölüm 18'de).

## 0. DEĞİŞEN GÖZLENEBİLİR DAVRANIŞ
- BU DALDA (H1): YOK. Program kullanıcıya aynı sayıları, aynı iletileri, aynı sırayı verir; aynı yollar çalışır. Değişen tek şey: ön izleme iş parçacığı yeni bir
  'bayt' kipini TANIR (kipi isteyen çağıran yok — routes/devir.mjs YAZILMAZ; kip verilmezse davranış AYNEN) ve devir yedeği için iş parçacığı yardımcısı EKLENDİ
  (çağıran yok). Bu dal tek başına birleşirse ölçülen durmalar DEĞİŞMEZ.
- ÖNERİ YAMASI (H2'de, YAZILMAZ dosyalarda) uygulanınca: kullanıcı açısından yine aynı ekran / sayı / ileti; yalnız devir ön izlemesinin bitişinde, Devri Başlat'ta ve
  devir öncesi yedekte programın (sunucunun) donması 100–340 ms'den ≤ ~50 ms'ye iner (aynı anda çalışan öbür kullanıcıların istekleri beklemez). Ön izleme sonucu
  bellekte metin yerine UTF-8 bayt olarak durur (100 bin satırda ~28 MB; Türkçe harfli metin V8'de iki baytlık dizgi olduğundan bellekte ~yarısı).

## 1. ÖLÇÜLEN NEDEN (aşama aşama; 100 bin temiz veri 001, K = 31.12.2026, bugün 10.01.2027; üretim ayarı yok — test sunucusu varsayılanları)
Ölçüm düzeneği `test/devir-hiz-olcum.mjs` (yeni): sunucu ana iş parçacığında, İSTEMCİ AYRI iş parçacığında (üretimde istemci tarayıcıdır; yanıtın ayrıştırılması sunucunun
ölçümüne girmez); 10 ms'lik tetik zinciriyle her 30 ms üstü durma ZAMANIYLA kaydedilir ve başladığı aşamaya yazılır (monitorEventLoopDelay aşama sınırında sıfırlanınca
uzun eşzamanlı durmayı kaçırıyordu — ilk sürümde görüldü, düzeltildi); PROFIL=… ile ana iş parçacığının 1 ms'lik CPU profili, `test/devir-hiz-profil-coz.mjs` ile dilim dilim.

| aşama | taban: olay döngüsü en çok (3 koşu, p3) | ölçülen neden (profil) |
|---|---|---|
| ön izleme (sonu) | 117 / 134 / 159 ms (p1: 250 / 113 / 149) | iş parçacığından gelen 28 MB'lık METİN iletisinin ana iş parçacığında çözülmesi ("(program)" + çöp toplama) + yanıtın `sendBody` → `writev` ile UTF-8'e çevrilip yazılması (101–137 örnek) |
| Devri Başlat | 98 / 103 / 100 ms (p1: 145 / 101 / 112) | `startApply`'ın 28 MB sonucu yeniden `JSON.parse`'ı (47–61 örnek) + çöp toplama + veri sürümü sorguları (~14) |
| devir yedeği | 268 / 333 / 334 ms (p1: 327 / 272 / 337) | `createBackup` → `VACUUM INTO` ana iş parçacığında, şirketin açık bağlantısıyla (backup.mjs exec 241–244 örnek) |
| iş parçacığı aşamaları (kopya, plan, arşiv, yeni yıl, değişmezler) | 10–35 ms | ana iş parçacığı boşta; yalnız ilerleme iletileri |
| sonuç + özet | 23–42 ms | `hashFile` (arşiv 323 MB + yeni yıl 260 MB, 1 MB'lık parçalarla — çöp toplama) + o anda gelen durum yoklamasının `send`'i |
| takas adımları + devir raporu | ≤ 27 ms | — |

BM-F-HIZ'in 650 ms (kopya) / 243 ms (yeni yıl) değerleri ESKİ ÖLÇÜM DÜZENEĞİNİN izi: eski düzenek (`test/devir-d4b2-hiz-olcum.mjs`) 28 MB'lık ön izleme yanıtını
sunucuyla AYNI iş parçacığında ayrıştırıyor; bu tabanda eski düzenekle profil (eskiduz1): iş parçacığı aşamasında 169 ms'lik dilim, 133 örnek "(garbage collector)" —
istemcinin bıraktığı çöp. Sunucunun kendisi bu aşamalarda durmuyor (yeni düzenekte ≤ ~17 ms). Ayrıntı: `hiz20-olcum/tani-*`, `eskiduz1-*`.

Ön izleme iş parçacığının kendi süreleri (100 bin): okuma 823, yevmiye 1528, tek borç sırası 6744, değerleme 316, ön denetim 1150, plan 1285, rapor 191 — toplam 12 039 ms
(iş parçacığında; olay döngüsünü etkilemez). Devir iş parçacığı: kopya ~0,5 sn, plan ~14 sn (ön izlemeyi YENİDEN koşar), arşiv ~6–7 sn, yeni yıl ~2,5–3 sn, değişmezler +
rapor ~15–16 sn. Ön izleme + devir toplam ~57–60 sn.

## 2. DÜZELTMELER (bu dalda, YAZILIR alanda) ve ÖNERİ YAMALARI (YAZILMAZ dosyalar)
Bu dalda:
1. `server/lib/devir/plan-worker.mjs` (iş parçacığı bloğu, ~58–91. satırlar): `workerData.bayt` verilirse sonuç `JSON.stringify(data)`'nın UTF-8 baytları olarak
   (`TextEncoder`) KOPYASIZ aktarılır (`postMessage(reply, [bytes.buffer])`) + başlatmanın okuduğu küçük özet (`ozetJson`) + rapor metni (aynen). Kip verilmezse eski düzen AYNEN.
2. `server/lib/devir/hiz-ozet.mjs` (yeni, 17 satır): `previewOzeti(data)` → `{ onDenetim: { durdurur }, plan: { newYear: { banka }, meta: { veriSurumu } } }` — startApply'ın
   okuduğu ÜÇ alanın aynı yapıdaki alt kümesi (olmayan alan yazılmaz).
3. `server/lib/devir/hiz-yedek.mjs` (yeni, 56 satır): `createBackupInWorker({ dbPath, backupDir, options })` — AYNI `createBackup`'ı iş parçacığında, canlı dosyaya
   kısa süreli SALT OKUNUR bağlantıyla çağırır (apply.mjs makeWorkCopies ile aynı düzen); dönüş ve hata createBackup'ınki.

ÖNERİ YAMASI — `docs/kanit/2026-12-05/hiz20-oneri/yama-uclar.patch` (bu dalın ucuna uygulanır; `yama-tabana-tam.patch` = bu dalın üç dosyası + uçlar, tabana uygulanır;
`h1-dalinda.patch` = yalnız bu dalın üç dosyası). Üreticiler `hiz20-olcum/yama.py.txt`, `yama-uret.sh.txt`.
| dosya | işlev (taban satırları) | değişiklik | kazanç (100 bin, ölçülen) |
|---|---|---|---|
| server/routes/devir.mjs | içe aktarma (27) | `SECURITY_HEADERS` eklenir | — |
| server/routes/devir.mjs | `runPreviewWorker` (128–153; değişen 133, 146) | iş parçacığına `bayt: true`; sonuç `{ bytes, ozetJson, raporJson }` | ön izleme sonu 117–159 → 40–45 ms |
| server/routes/devir.mjs | `sendJob` (229–232) | `resultBytes` varsa gövde üç parça yazılır (önek, baytlar, "}}"; birleştirilmiş kopya yok — ilk yamadaki `Buffer.concat` 28 MB ayırıp çöp toplamayı tetikliyordu, ölçüldü: 98 → 40); başlıklar sendBody'ninkiyle aynı + content-length | (aynı satır) |
| server/routes/devir.mjs | ön izleme bitişi (`finish` geri çağrısı, ~273–281) | `entry.resultBytes` (kopyasız Buffer görünümü) + `entry.ozet = JSON.parse(ozetJson)` | (aynı satır) |
| server/routes/devir.mjs | `startApply` (645–703; değişen 656, 659) | ön izleme var mı denetimi `resultJson || resultBytes`; `previewData = preview.ozet || JSON.parse(preview.resultJson)` | Devri Başlat 98–103 → 15–23 ms |
| server/lib/devir/devir-backups.mjs | içe aktarma (20); `createDevirBackup` (76–143; değişen 76, 96) | `dbPath` verilirse `await createBackupInWorker(...)`, yoksa eski yol (`db`) | devir yedeği 268–334 → 11–13 ms |
| server/lib/company-backups.mjs | `createDevirBackupFor` (816–834; değişen 823–833) | `withDb` bloğu yerine `resolveDbPath(companyDataDir)` + yoksa aynı 404 iletisi + `createDevirBackup({ dbPath, ... })` | (aynı satır; Devri Geri Al'ın yedeği de bu yoldan) |

## 3. HIZ TABLOSU (önce = taban kopyası, sonra = bu dal + öneri yaması; aynı hazır veri, her koşu TAZE kopya; sıra dönüşümlü; özel ölçüm kilidi; yük başta 1,1–2,0)
001 takaslı devir, parça 3 (son yama) — `hiz20-olcum/p3-tablo.md`:
| aşama | önce süre (ortanca ms) | önce olay döngüsü en çok | sonra süre (ortanca ms) | sonra olay döngüsü en çok |
|---|---|---|---|---|
| ön izleme | 14 193 | 117 / 134 / 159 | 14 253 | 40 / 42 / 45 |
| Devri Başlat | 422 | 98 / 103 / 100 | 478 | 15 / 23 / 18 |
| devir yedeği | 656 | 268 / 333 / 334 | 703 | 12 / 13 / 11 |
| kopya (iş parçacığı) | 523 | 10 / 11 / 11 | 651 | 11 / 17 / 11 |
| plan (iş parçacığı) | 15 753 | 18 / 16 / 13 | 14 422 | 17 / 16 / 13 |
| arşiv (iş parçacığı) | 6 735 | 13 / 35 / 12 | 7 056 | 15 / 12 / 16 |
| yeni yıl (iş parçacığı) | 2 967 | 11 / 19 / 12 | 2 955 | 11 / 11 / 11 |
| değişmezler + rapor (iş parçacığı) | 16 081 | 20 / 14 / 14 | 15 009 | 15 / 14 / 13 |
| sonuç + özet (ana) | 1 104 | 29 / 30 / 23 | 1 199 | 25 / 25 / **52** |
| takas adımları | ≤ 9 | 0 | ≤ 7 | 0 |
| devir raporu (takas) | 529 | 18 / 22 / 25 | 425 | 29 / 22 / 17 |
| TOPLAM (ön izleme + devir) | 57 606 (57 553 / 60 882 / 57 606) | en çok 268 / 333 / 334 | 58 446 (56 472 / 60 245 / 58 446) | en çok 40 / 42 / 52 |
Parça 1 (ilk yama, Buffer.concat'lı): sonra en çok 98 / 50 / 69 (ön izleme sonunda birleştirme kopyası + çöp toplama — profil `tanisonra`), toplam ortanca 58 339 → 59 595.
Toplam süre farkı (+0,8 sn ortanca, koşular arası yayılım 4 sn) iş parçacığı aşamalarında ve gürültü içinde; ana iş parçacığının değişen aşamaları (ön izleme sonu,
başlat, yedek) iş parçacığına taşınan işi kadar kısalmadı / uzamadı (yedek 656 → 703 ms: iş parçacığının açılışı + salt okunur bağlantı ~50 ms).

Devri Geri Al (komşu — yedeği aynı yoldan), parça 5, 001, × 2 (`test/devir-d4c1-hiz-olcum.mjs`, iki kopyada aynı betik):
| | önce t1 / t2 | sonra t1 / t2 |
|---|---|---|
| Geri Al toplam ms | 22 182 / 19 105 | 19 960 / 18 712 |
| olay döngüsü en çok (bütün aşamalar) | 37 / 19 | 18 / 17 |
| açılış (yeniden başlatma) ms | 18 034 / 15 544 | 16 241 / 15 193 |
Not: bu betik histogramı aşama sınırında sıfırlar (yukarıdaki düzeneğin ilk sürümündeki kusur) — tek eşzamanlı uzun durmayı kaçırabilir; 'kötüleşmedi' için yeterli, durma
ölçümü olarak değil.

## 4. KABUL
- (a) 100 bin (001) her aşamada olay döngüsü ≤ 50 ms: BU DAL TEK BAŞINA — TUTMADI (durmalar uçlarda; düzeltmesi YAZILMAZ dosyalarda). BU DAL + ÖNERİ YAMASI —
  ön izleme, Devri Başlat, devir yedeği ve bütün iş parçacığı aşamaları TUTTU (≤ 45 ms, 3/3 koşu); 'sonuç + özet' aşaması 6 koşunun birinde 52 ms (öbürleri 23–46;
  tabanda da 23–42 — yama bu aşamaya dokunmaz). Neden ölçüldü: `hashFile`'ın 583 MB'ı 1 MB'lık parçalarla okuması (çöp toplama) + aynı anda gelen durum yoklamasının
  yanıtı. Düzeltmesi routes/devir.mjs (472) + archives.mjs (YAZILMAZ) → BAŞ MİMAR KARARI GEREKİYOR (aşağıda).
- (b) 1 M para satırında toplam ≤ 5 dk: ÖLÇÜLMEDİ (DENENMEYEN — ortam). Gereken: 1 M veri ~2,7 GB + taze kopya + devir yedeği + iki çalışma kopyası + takas hazırlığı
  ≈ 13–16 GB (/dev/shm = bellek); ortamda toplam 15 GB, kullanılabilir 6–10 GB (öbür ajanlarla), disk boş 5,2 GB (5 GB tabanı). TAHMİN (100 bin ölçümünden): 001
  (82 bin para satırı, 405 bin satır) toplam ~58 sn; 002'nin ön izlemesiyle ölçülen ölçek üssü 0,87 → 1 M'de ~7,7 dk; doğrusal ölçekte ~10,7 dk. İkisi de 5 dk'nın
  ÜSTÜNDE → KULLANICIYA SORULMALI (aşağıda). Komut (ana oturum / uygun ortam): `TMPDIR=/dev/shm/<klasör> node tools/kapi-olcum.mjs --hedef 1000000 --yalniz-kur
  --klasor <klasör>` → `node test/devir-hiz-hazirlik.mjs` ile hazırlık → `bash olc.sh` (betik `hiz20-olcum/` altında).
- (c) Sonuç değişmez (eşdeğerlik): bkz. 5.
- (d) Var olan yol kötüleşmez — TUTTU (ölçülen yollarda): takaslı devir toplamı ortanca 57,6 → 58,4 sn (koşular arası yayılım 3–4 sn; gürültü içinde), Devri Geri Al
  19,1 / 22,2 → 18,7 / 20,0 sn ve olay döngüsü en çok 37 / 19 → 18 / 17 ms, Geri Al'dan sonraki açılış (yeniden başlatma) 15,5 / 18,0 → 15,2 / 16,2 sn. DEVİRSİZ AÇILIŞ
  (parça 6, `acilis.sh`, taze kopya, × 3 dönüşümlü): sunucu açılışı önce 17 335 / 18 075 / 16 250 ms (ortanca 17 335), sonra 17 681 / 16 214 / 18 058 ms (ortanca
  17 681) — fark (+0,35 sn) yayılımın (1,8 sn) içinde; yamanın açılış yoluna kodu yok (yalnız `hiz-yedek.mjs` modülünün içe aktarılması). Takaslı devir koşularındaki
  açılış alanı da (p1 + p3, 6'şar koşu) önce ortanca ~15,6 sn, sonra ~16,3 sn — aynı yayılım içinde; yük 1,1–2,0 arasında değişti (öbür ajanların ölçümleri).
  Olağan yedek / geri yükleme yolunun KODU değişmedi (yama yalnız devir yedeği sınıfının `createDevirBackupFor`'una dokunur; olağan `backup()` / `restoreCompany`
  aynen) — önce / sonra ölçülmedi; komşu testleri (sema-kapisi-bs7, geri-yukleme-uyari-244, createapp-acilis-geri-alma-249, devir-d2-yedek-250) yamalı kodda yeşil.

## 5. EŞDEĞERLİK
1. Birim (bu dal; kalıcı test) — `test/devir-hiz-onizleme.test.mjs`: ön izleme iş parçacığı AYNI veride iki kez (metin ↔ bayt): baytların UTF-8 metni = eski json (yalnız
   `zamanlama` — ölçülen ms — hariç), rapor metni aynı, özet = sonucun üç alanı bayt bayt, kopyasız aktarım (ArrayBuffer boyu = bayt sayısı), kip verilmezse eski düzen.
   `test/devir-hiz-yedek.test.mjs`: aynı veride ana iş parçacığı yedeği ↔ iş parçacığı yedeği: ad, kimlik, şirket, BÜTÜN tabloların satırları ve şema aynı (yedek
   kimliğinin `createdAt`'i hariç — alındığı an); WAL'daki (denetim noktası yapılmamış) son kayıt iş parçacığı yedeğinde VAR; dosya yoksa hata, yarım yedek yok.
   Bilgi: iki yedek dosyası bayt bayt da aynı mı — testin çıktısında `# bayt bayt aynı:` satırı (şart değil).
2. Uç (öneri yaması; `hiz20-oneri/devir-hiz-uc-esdeger.mjs`, taban kopyası ↔ öneri kopyası, UTC + İstanbul): DURDURUR'lu veride ön izleme işi + HAM gövde (durum, içerik
   türü, önbellek / güvenlik başlıkları, uzunluk başlığı gövdeyle tutarlı, içerik), Devri Başlat reddi (409 ön denetim, ileti), bayat ön izlemeyle kuru koşu reddi (409);
   DURDURUR'suz veride ön izleme, kuru koşu sonucu, devir yedeklerinin listesi + doğrulaması + yedek veri tabanının bütün tabloları, takaslı devir (001 — yeniden başlatma
   bekler), Devri Geri Al ön bilgisi. Normalleştirme: zaman / kimlik / ölçülen süre / geçici klasör adı / lisans saati / parola tuzu; dizi sırası (kimliğe göre sıralanan
   listeler rastgele uuid yüzünden koşudan koşuya değişir — sıra dahil bayt aynılığı birim testte). SONUÇ: UTC'de ve İstanbul'da taban ↔ öneri BAYT BAYT AYNI
   (sha256 UTC afd58baf…, İstanbul 9ea841b7…; `hiz20-oneri/esdeger/`). İlk iki karşılaştırma koşusu FARKLI çıktı — nedenleri tek tek okundu: (1) sıra (rastgele kimlik),
   (2) yedek tablolarında normalleştirilmemiş uuid / olay kimliği, (3) geçici klasör adı, (4) lisans saati ve parola tuzu — dördü de AYNI kodun iki koşusunda da farklı
   (taban UTC ↔ taban İstanbul aynı alanlarda farklı); normalleştirildi, başka fark kalmadı.
   DERS 59 — hangi yanlış yama bu karşılaştırmayı geçerdi? Özeti boş kuran (ret gelmezdi → `durdururBaslat` 409 yerine başlatılmış iş), baytları yanlış kodlayan (Türkçe adlar
   değişirdi), gövdeyi kesen / eksik yazan (JSON ayrıştırılamaz, uzunluk tutarsız), yedeği WAL'ı görmeden alan (K sonrası kayıt denetim noktasından SONRA yazıldı —
   yedek tablolarında satır eksik olurdu), başka dosyadan yedek alan (tablolar farklı) — hepsi FARKLI çıkardı. Ayırt edemediği: ön izleme gövdesinin SIRASI (birim test
   tutar) ve yalnız hıza etki eden yanlışlar (ör. kopyalayarak gönderme).

## 6. TESTLER, KOMŞULAR, TARAMA
Bütün koşular `tools/kanit.mjs kos` + paylaşılan ölçüm kilidi (yuk-kilit.sh), TMPDIR /dev/shm/hiz20-tmp; ham çıktı `docs/kanit/2026-12-05/hiz20-test/`.
| koşu | kod | TZ | sonuç |
|---|---|---|---|
| hiz20-yeni-UTC (2 yeni test dosyası) | dal (bc8b541) | UTC | GEÇTİ 8/8 |
| hiz20-yeni-Europe-Istanbul | dal (bc8b541) | Europe/Istanbul | GEÇTİ 8/8 |
| hiz20-eski-kirmizi-UTC (aynı 2 test) | TABAN kopyası (t252-hiz20-taban + yalnız yeni test dosyaları) | UTC | KIRMIZI 2/8 — 6 başarısız, NEDENLERİ beklenen: "bayt kipi bytes göndermedi", "hiz-ozet.mjs yok" (×2), "lib/devir/hiz-yedek.mjs yok" (×3); geçen 2: "kip verilmezse davranış aynen" ve "rapor metni iki kipte aynı" (tabanda da doğru olmalı — doğru) |
| hiz20-tarayici-UTC (ders 58: lisans-servisi-izolasyonu, platform-tasinabilirlik, yazim-duzeni, ci-kapi-listesi, kanit-araci) | dal | UTC | GEÇTİ 73/73 |
| hiz20-komsu-dal-C (plan-worker'ı kullananlar: devir-d3-ileti, -kural, -olgu, -uc, d4a7-kural-farki-etkin-fis, kilit-bm-t5-3-251, d4b2-takas, d4on-yol-251) | dal (7056b68) | UTC | GEÇTİ 52/52 |
| hiz20-komsu-oneri-B (27 devir-d3-* ön izleme / uç testi + d5-saf + t3hiz-esdegerlik-250) | ÖNERİ kopyası | UTC | GEÇTİ 256/256 |
| hiz20-komsu-oneri-A (devir yedeği / başlatma / takas / Geri Al komşuları: d4b2-takas, d4b2-ileti, d4c1-geri-al, -geri-al-yollar, -ileti, -kesinti, -whatsapp, d4on-yedek-tasima-251, d4on-yol-251, d2-yedek-250, d2-bakim-250, devir-arsiv-wal-250, d4a7-on-izleme-nedenleri, d4a8-kdv-mahsup, kilit2-devir-sonradan-kilit-251, createapp-acilis-geri-alma-249, sema-kapisi-bs7, geri-yukleme-uyari-244) | ÖNERİ kopyası | UTC | KIRMIZI 134/137 — `devir-d4on-yol-251` Y1, Y2, Y3 (öbür 134 yeşil; aynı test dalda C'de YEŞİL) |
NEDEN (okundu): bu üç test ana iş parçacığında `DatabaseSync.prototype.exec` (VACUUM INTO hedefini yakalama / günlük yerine klasör koyma) ve `fs.renameSync`'i
SARARAK enjeksiyon yapıyor; öneri yamasında VACUUM INTO ve kopyanın geçici adından asıl adına taşınması İŞ PARÇACIĞINDA (ayrı modül örneği) — enjeksiyon oraya ulaşmıyor:
Y1 yakalanan yol 0 (beklenen 3), Y2 hata enjekte edilemediği için yedek BAŞARILI (beklenen 503 devir-backup-write), Y3 yeniden deneme sayısı 3 (beklenen 6 — iş parçacığı
içindeki taşımalar sayılmadı). Bu, ÜRÜN davranışının bozulduğunu GÖSTERMEZ (iş parçacığı aynı `createBackup` / `renameWithRetry` kodunu koşar) ama Windows yol
sınırı, SQLite yazma hatasının Türkçe iletisi (DEVİR NEDEN DURDU kuralı) ve taşıma yeniden denemesi yama ile DOĞRULANMADI → H2 bu testleri iş parçacığına ulaşan
enjeksiyonla (ya da gerçek koşulla) yeniden kurmadan yamayı birleştiremez (bkz. 9 ve BAŞ MİMAR KARARI 1).
Komşu listesi taramayla (ders 10): `git grep createDevirBackupFor|createDevirBackup(|resultJson|plan-worker|runPreviewWorker|api/admin/devir/(preview|uygula)|geri-al`
→ test/ altındaki bütün eşleşmeler A / B / C'de (ölçüm betikleri ve e2e hariç — DENENMEYEN).

Mutant tablosu (`hiz20-test/MUTANT.txt`; ayrı kopyada, her mutant tek tek, iki yeni test):
| mutant | dosya | sonuç |
|---|---|---|
| M1 özet durdurur'u boş yazar | hiz-ozet.mjs | YAKALANDI |
| M2 özet banka satırlarını yazmaz | hiz-ozet.mjs | YAKALANDI |
| M3 özet veri sürümünü boş yazar | hiz-ozet.mjs | YAKALANDI |
| M4 bayt kipinde latin1 kodlama | plan-worker.mjs | YAKALANDI |
| M5 bayt kipinde sonucun sonu kesik | plan-worker.mjs | YAKALANDI |
| M6 bayt kipinde metin de gönderilir | plan-worker.mjs | YAKALANDI |
| M7 bayt kipi yok sayılır (hep metin) | plan-worker.mjs | YAKALANDI |
| M8 kopyalayarak gönderir (aktarım yok) | plan-worker.mjs | YAŞIYOR — yalnız hız / bellek etkisi; ana iş parçacığından aktarılıp aktarılmadığı gözlenemez (sonuç aynı). Hız ölçümü tutar (BİLİNEN SINIR) |
| M9 yedekte kullanım defteri yazılmaz | hiz-yedek.mjs | YAKALANDI |
| M10 yedek boş bir veri tabanından | hiz-yedek.mjs | YAKALANDI |
| M11 iş parçacığı hatası başarı sayılır | hiz-yedek.mjs | YAKALANDI |

DERS 59 tablosu (kalıcı testler):
| test | ayırt edici veri | hangi yanlış kod geçerdi? |
|---|---|---|
| devir-hiz-onizleme | DURDURUR (bankaya geçmemiş POS), banka satırları, Türkçe harfli adlar, tam metin karşılaştırma | sonucun başlatma DIŞI bir alanını özete eklemeyen kod (özet bilerek alt küme); aktarmadan kopyalayan kod (M8) |
| devir-hiz-yedek | WAL'da duran son kayıt (WAL çerçevesi > 0 doğrulanır), 41 cari + kullanım defteri satırı, Türkçe ad | VACUUM INTO'nun sayfa düzenini değiştiren ama içeriği aynı bırakan kod (içerik eşdeğerliği istenir) |

## 7. KULLANICIYA SORULMALI
S-HIZ20-1 — 1 M para satırında devir süresi (kabul (b), hız bütçesi ürün kararı; ders 43 değil ama 5 dk yetkisi YOK — görev metni).
Durum: bu ortamda ölçülemedi (bellek / disk); 100 bin ölçümünden tahmin ~7,7–10,7 dk (bütçe 5 dk). Süre ana iş parçacığında DEĞİL — iş parçacığında (ekran ve öbür
kullanıcılar donmaz; ilerleme çubuğu akar). Sürenin büyük kalemleri (100 bin): devir iş parçacığının planı ön izlemeyi YENİDEN koşuyor (~14–16 sn, toplamın ~%25'i),
değişmez denetimleri + rapor (~15–16 sn), ön izleme (~14 sn), arşiv (~7 sn).
- A) Bütçe 5 dk kalsın; H2'de (ya da ayrı hız turunda) iki yapısal kısaltma denensin: (1) devir iş parçacığı ön izlemenin planını yeniden hesaplamak yerine ön izlemenin
  sonucunu kullansın (veri sürümü aynıysa; ~%25), (2) arşiv / yeni yıl değişmez denetimleri paralel iş parçacığında (~%15–20). Tahmini 1 M: ~5–6 dk — yine sınırda;
  1 M ölçümü büyük bellekli ortamda (GitHub Uzun Doğrulama koşucusu 16 GB) yapılır. Bedeli: plan / değişmez yoluna dokunur (para çekirdeğine yakın — dar kontrol + kâhin).
- B) (ÖNERİ) 1 M için bütçe 10 dk olsun (ilerleme çubuğu ve 'ne kadar sürer' tahmini zaten gösteriliyor; devir yılda bir kez, bakım kipinde); 1 M ölçümü son adayda
  Uzun Doğrulama'da bir kez yapılır, 10 dk'yı aşarsa A'ya dönülür. Yaygın programlarda (Logo / Mikro devir sihirbazları) büyük veride devir dakikalar sürer — bu bilgi
  belgesinden doğrulanmadı, dayanak diye yazılmaz.
- C) Uç durum böyle kalsın (BİLİNEN SINIR olarak yazılır): 1 M satırlı müşteri yok sayılır; 100 bin ölçümü (~1 dk) kabul edilir.

## 8. BAŞ MİMAR KARARI GEREKİYOR
1. ÖNERİ YAMASININ DOSYALARI: `routes/devir.mjs` YAZILMAZ listesinde; `lib/devir/devir-backups.mjs` ve `lib/company-backups.mjs` HİÇBİR listede değil — kodlanmadı,
   yalnız yama olarak bırakıldı. H2'de uygulanır mı (kabul (a)'nın üç büyük durması ancak yamayla kapanıyor)? Yama `git apply --check` ile bu dalın ucuna temiz uygulanır.
2. 'Sonuç + özet' aşaması (taban 23–42, sonra 25–52 ms; bütçe sınırında): `hashFile` (archives.mjs, YAZILMAZ) 583 MB'ı ana iş parçacığında 1 MB'lık parçalarla
   okuyor. Seçenek: özeti devir iş parçacığında (dosyayı yazan yerde) almak ya da `createBackupInWorker` gibi bir `hashFileInWorker` (lib/devir/hiz-… yeni dosya).
   Kodlanmadı (çağıran YAZILMAZ dosyada; gürültü sınırında — 12 koşunun 1'i bütçe üstü).
3. offsetReservations (plan-reader.mjs) — KAPSAM DARALTMA gereği DOKUNULMADI; bu hız işi o işlevi GEREKTİRMEDİ (ölçülen durmaların hiçbiri plan-reader'da değil: plan
   iş parçacığında, olay döngüsü ≤ 18 ms).
4. Devir iş parçacığının planı ön izlemeyi yeniden koşması (~14–16 sn / 100 bin): ön izleme sonucunu yeniden kullanmak kabul (b) için en büyük kazanç; ama 'ön izlemeden
   sonra veri değişmedi' güvencesi (veri sürümü) ve plan-worker / devir-worker sözleşmesi değişir — S-HIZ20-1 A seçilirse ayrı tasarım notu.

## 9. H2 GÖREV LİSTESİ (öneri yaması uygulanırsa)
1. `yama-uclar.patch`'i bu dalın ucuna uygula (`git apply docs/kanit/2026-12-05/hiz20-oneri/yama-uclar.patch`); değişen işlevler 2. bölümün tablosunda (taban satırlarıyla).
2. Uç eşdeğerlik betiğini (`hiz20-oneri/devir-hiz-uc-esdeger.mjs`) kalıcı teste çevir (ör. `test/devir-hiz-uc-esdeger.test.mjs`): iki kopya yerine bayt kipli / kipsiz
   karşılaştırma için routes'a test kancası gerekmez — ön izleme gövdesi birim testte bayt bayt denetli; uçta ret iletileri, kuru koşu, yedek içeriği, takas, Geri Al ön bilgisi.
3. `test/devir-d4on-yol-251.test.mjs` Y1–Y3 yamalı kodda KIRMIZI (bölüm 6): enjeksiyon ana iş parçacığında, VACUUM INTO + iç taşıma iş parçacığında. Seçenekler:
   (i) `createBackupInWorker`'a yalnız testte açılan bir ön yükleme (Worker `execArgv: ["--import", <test kancası>]`, ortam değişkeniyle) — kanca iş parçacığında aynı
   sarmayı yapar ve sonucu iletiyle bildirir; (ii) gerçek koşul (Y2: günlük yolunda klasör — sabit saatte damga belirli). `devir-d4on-yedek-tasima-251` (klasör taşıması —
   ana iş parçacığında kalır) yamalı kodda YEŞİL. Testler yeniden kurulmadan yama birleşmez.
4. Ölçüm: `bash hiz-parca.sh` düzeniyle önce / sonra × 3 (`hiz20-olcum/` betikleri).
5. Kılavuz değişmez (kullanıcıya görünen davranış yok).

## 10. DEĞİŞEN DOSYALAR (t252-hiz20-taban..dal ucu)
Kod (YAZILIR alan): `server/lib/devir/plan-worker.mjs` (+13 / −2), `server/lib/devir/hiz-ozet.mjs` (yeni), `server/lib/devir/hiz-yedek.mjs` (yeni).
Kalıcı testler: `test/devir-hiz-onizleme.test.mjs`, `test/devir-hiz-yedek.test.mjs` (yeni; npm test'in `test/*.test.mjs` deseniyle koşar).
Ölçüm / tanı araçları (kalıcı test DEĞİL; .test.mjs değil): `test/devir-hiz-olcum.mjs`, `test/devir-hiz-profil-coz.mjs`, `test/devir-hiz-hazirlik.mjs`.
Belge / kanıt: bu rapor; `docs/kanit/2026-12-05/hiz20-olcum/`, `hiz20-oneri/`, `hiz20-test/`.
YAZILMAZ listesindeki hiçbir dosyaya ve `plan-reader.mjs`'e (offsetReservations dahil) dokunulmadı; `apply.mjs`, `swap.mjs`, `devir-worker.mjs`, routes, client, göç,
.github, package.json, tools değişmedi.

## 11. TARAMA TABLOSU
| tarama | komut / yöntem | sonuç |
|---|---|---|
| değişen işlevlerin kullanıcıları (ders 10) | `git grep -n "createDevirBackupFor\|createDevirBackup(\|resultJson\|createBackupInWorker\|previewOzeti"` (server, test, tools) | routes/devir.mjs 231, 261, 276, 450 (devir), 656, 659, 906 (Geri Al); company-backups 816–837; test: devir-arsiv-wal-250, devir-d2-hacim-250 (ölçüm), devir-d2-yedek-250, devir-d4on-yedek-tasima-251, devir-d4on-yol-251 |
| plan-worker kullanıcıları | `git grep -ln plan-worker -- test server` | devir-worker.mjs, routes/devir.mjs; test: d3-ileti, d3-kural, d3-olgu, d3-uc, d4a7-kural-farki-etkin-fis, kilit-bm-t5-3-251 → C |
| ön izleme / başlatma / Geri Al uçlarını kullanan testler | `git grep -ln "api/admin/devir/preview\|api/admin/devir/uygula\|geri-al" -- test` | 59 dosya: .test.mjs olanların hepsi A / B / C'de; ölçüm betikleri (d3-gercek-veri, d3-hacim, d4b2-hiz-olcum, d4c1-hiz-olcum (p5'te koşuldu), kilit2-*-olcum), e2e (senaryo-224, -acilis-olabilir-250, -d5-devir-252, -d5-v251-devir-252, -kilit4a-252, -tablodan-aktar), test/bagimsiz/muhasebe-surucu, test/mutabakat/motor.mjs → DENENMEYEN |
| ders 58 kaynak tarayıcıları | 5 dosya | GEÇTİ 73/73 |
| d4c2 dalının (8f38dc0b8) aynı dosyalara dokunuşu | `git diff --stat taban d4c2 -- routes/devir.mjs devir-backups.mjs company-backups.mjs plan-worker.mjs` | routes/devir.mjs (+493) ve devir-backups.mjs (+10) değişmiş; öneri yaması d4c2'nin dosyalarına `patch --dry-run` ile UYGULANIR (kayma + 1 fuzz); d4c2'de `createDevirBackupFor`'un ÜÇÜNCÜ kullanıcısı var (Devri Yenile, `devri-yenile-oncesi`) — yamayla o da iş parçacığına geçer; `previewData`'nın okunduğu alanlar aynı üçü |

## 12. SONRAKİ SÜRÜME
- 'Sonuç + özet' aşamasının `hashFile`'ı (bütçe sınırında; BAŞ MİMAR KARARI 2) — H2'ye alınmazsa.
- `test/devir-d4c1-hiz-olcum.mjs`'in histogramı aşama sınırında sıfırlaması (tek uzun eşzamanlı durmayı kaçırabilir) — ölçüm betiği iç bakımı (20.11 kuralı).
- Ölçüm düzeneğinin (`test/devir-hiz-olcum.mjs`) 002 için veri hazırlığı (002 tabanda ön denetimde durur — hazırlık yalnız 001'e yapıldı).

## 13. DOĞRULANMADI
- Öneri yamasıyla Windows yol sınırı, SQLite yazma hatasının Türkçe iletisi ve iç taşıma yeniden denemesi (devir-d4on-yol-251 Y1–Y3 enjeksiyonu iş parçacığına ulaşmıyor).
- Yamalı kodun Windows'ta koşusu (CI yok — dal birleşmedi; ders 18 / 48: iş parçacığında dosya yazan yol Windows'ta ayrıca görülmeli).
- Üretim ayarlarıyla (URETIM=1: rapor iş parçacığı açık, moneyStrict / gateVerify kapalı) önce / sonra — ölçümler test sunucusu varsayılanlarıyla (tanı koşularından biri
  dışında); yamanın değiştirdiği yollar bu ayarlardan bağımsız.
- Ön izleme raporunun PDF / Excel'i ('rapor' kipi) önce / sonra — yama bu uçlara dokunmaz (raporJson aynen), ölçülmedi.

## 14. DENENMEYEN
- (b) 1 M para satırı — ortam (bellek / disk; bölüm 4).
- 002 takaslı devir önce / sonra — 002 tabanda ön denetimde durur (2 DURDURUR; hazırlık yalnız 001). p4'ün koşuları 409 ile bitti (`p4-once-t1-002-devir-u0-1.log`).
- e2e senaryoları (senaryo-d5-devir-252 vb.) — yama YAZILMAZ dosyalarda ve dala girmedi; H2'de koşulur. Ölçüm betikleri, bağımsız sürücü, mutabakat motoru.
- Olağan yedek / geri yükleme önce / sonra ölçümü — kodu değişmedi (komşu testleri yeşil).
- Tam `npm test` (görev metni: yok).

## 15. CI LİSTESİNE EKLENECEK
Yeni: `test/devir-hiz-onizleme.test.mjs`, `test/devir-hiz-yedek.test.mjs` — `test/*.test.mjs` deseniyle npm test'e zaten girer; ci.yml'ye ayrı adım gerekmez. Yedek testi
dosyaya dokunur (ders 48): yedek klasörleri testin geçici klasöründe, iş parçacığı kapandıktan sonra siler — Windows CI'de erken görülmeli (dal birleşince ilk push).

## 16. KILAVUZ ÖNERİSİ
Yok (kullanıcıya görünen davranış değişmez).

## 17. VERİ HAZIRLIĞI (ölçümün ön koşulu)
`hazirla.sh` (`hiz20-olcum/hazirla.sh.txt`): ana oturumun temiz-100k verisi → /dev/shm/hiz20-hazir; programın KENDİ uçlarıyla (`test/devir-hiz-hazirlik.mjs`) K'ye kadar
taslaklar silindi (424, 0 başarısız) ve KDV mahsubu 72 ay istendi (51 ay yazıldı — D4a TUR 13'ün 100 bin hazırlığıyla aynı); ön izleme DURDURUR'suz. NEDEN: tabanda
K = 31.12.2025 ile takaslı devir ön denetimde durur (2 neden — S-D4A2-1 / S-D4A8-2); BM-F-HIZ ölçümünün (K = 31.12.2025) düzeni bu tabanda koşmaz → K = 31.12.2026,
bugün 10.01.2027.

## 18. ANA OTURUMUN YENİDEN KOŞACAĞI KOMUTLAR
(Kök: bu dalın ucu; SP = not defteri; betikler `docs/kanit/2026-12-05/hiz20-olcum/*.txt` → SP/hiz20/ altına adları `.txt`'siz kopyalanır.)
1. Yeni testler, iki TZ: `bash SP/hiz20/komsu.sh <dal kökü> hiz20-yeni-UTC UTC test/devir-hiz-onizleme.test.mjs test/devir-hiz-yedek.test.mjs` (ve `Europe/Istanbul`).
2. Eski kod kırmızısı: `git archive t252-hiz20-taban | tar -x -C /dev/shm/<klasör>` + yalnız iki yeni test dosyası + node_modules bağı → aynı komut (beklenen 2/8, nedenler bölüm 6).
3. Tarayıcılar: `... hiz20-tarayici-UTC UTC test/lisans-servisi-izolasyonu.test.mjs test/platform-tasinabilirlik.test.mjs test/yazim-duzeni.test.mjs test/ci-kapi-listesi.test.mjs test/kanit-araci.test.mjs`.
4. Öneri kopyası: dal ucunun `git archive`'ı + `python3 -I SP/hiz20/yama.py <kopya>` (ya da `git apply docs/kanit/2026-12-05/hiz20-oneri/yama-uclar.patch`); komşu A / B
   listeleri `zincir2.sh.txt` ve bölüm 6'da.
5. Uç eşdeğerlik: `devir-hiz-uc-esdeger.mjs`'i iki kopyanın test/ klasörüne koy; `TZ=UTC HUKUK_LICENSE_URL=http://127.0.0.1:9 node test/devir-hiz-uc-esdeger.mjs > <yan>.json`
   (iki TZ); `cmp` (beklenen: AYNI).
6. Ölçüm: `bash SP/hiz20/hazirla.sh` (≈ 5 dk + kilit beklemesi) → yük < 2 → `flock -x -w 1500 SP/olcum.lock bash SP/hiz20/hiz-parca.sh p3 001 devir 3` → `python3 -I
   SP/hiz20/tablo.py SP/hiz20/olcum p3`; Geri Al: `bash SP/hiz20/gerial.sh p5 001 2`; açılış: `bash SP/hiz20/acilis.sh p6 3`.
7. Mutantlar: dal ucunun ayrı kopyasında `python3 -I SP/hiz20/mutant.py <kopya> <çıktı>` (beklenen 10 YAKALANDI, M8 YAŞIYOR).
8. Kuru birleşim: `git merge-tree --write-tree HEAD <hedef>` (bölüm 19).

## 19. KURU BİRLEŞİM (05.12 ~03:40 UTC, `git fetch origin claude/epic-thompson-w0lc2l claude/ajan-252-kilit4b2 claude/ajan-252-d4c2` + `git merge-tree --write-tree HEAD <hedef>`)
| hedef | uç | sonuç |
|---|---|---|
| claude/epic-thompson-w0lc2l (çalışma dalı) | 58901d464 | ÇAKIŞMASIZ (ağaç 25e09de65) |
| claude/ajan-252-kilit4b2 | 799841471 (görev metnindeki uçla aynı) | ÇAKIŞMASIZ (ağaç 3fc1ad583) |
| claude/ajan-252-d4c2 | 8f38dc0b8 | ÇAKIŞMASIZ (ağaç 20a542035); öneri yaması d4c2'nin routes/devir.mjs + devir-backups.mjs + company-backups.mjs'ine `patch --dry-run` ile uygulanır (kayma, 1 fuzz) |
Bu bölümden sonraki commit'ler yalnız bu rapor (sonuç değişmez; son commit'ten sonra yeniden denendi — bölüm 20).

## 20. COMMIT LİSTESİ VE DAL UCU
55ee17532, e074f1818, 04ee6c81e (kod: plan-worker 'bayt' kipi, hiz-ozet, hiz-yedek, iki test), 33676e46e, b1ea58c74, 971e01aa0, 851f7f24a, 6c9997314, bc8b54189,
6b726c9e4, 7056b6836, 684caf05a, cfe81b5a0, 09c8c6cb3, 6de38cd2d + bu bölümün commit'i. Dal ucu ve `git ls-remote` teslim iletisinde.
