# 2.5.2 — DOĞRULAMA YARDIMCISI 2 (DY2): Ç6-ÖN'ün (Gelir Tablosu / Bilanço BULGU-1 + sürücü mali eşlemesi) doğrulama koşuları
# (kullanıcı 04.12.2026 ~05:57 UTC isteği; iş listesi D BM-DY1; kuyruk KAYIT 04.12 07:38: DY1 → DY2 Ç6-ÖN → DY3 D4a TUR 9; karar D BM-C6ON-1).
# Üretim: python3 -I docs/devir/2.5.2-DEVAM/dy2-uret.py  →  docs/devir/2.5.2-DEVAM/dy2-istem.txt (gönderimden önce OKUNUR — ders 56)
import os
_bu = os.path.dirname(os.path.abspath(__file__))
exec(open(os.path.join(_bu, "ortak.py"), encoding="utf-8").read())

AD = "dy2"
SINAMA = "t252-c6on-sinama1"   # 33a62aa2e = t252-kcse-sinama1 + Ç6-ÖN (t252-c6on-uc) + BM-C6ON-1 (6) c6h-tek-okuma yaması (ana oturum, 04.12)
AGAC = "650a44d2b304a5789c9ec7bbd3a555ec7e9898ef"   # git rev-parse t252-c6on-sinama1^{tree}
ESKI = "t252-kcse-sinama1"    # fe09d95d2 — sınama ağacının Ç6-ÖN'süz hâli (aynı kod, Ç6-ÖN yok); ağacı e94d7bbae51327b091d307555e01981d603a821d
UC = "t252-c6on-uc"           # 575ebee66 — Ç6-ÖN ajanının ucu (rapor + kanıt betikleri buradan)
TABAN_AJAN = "t252-c6on-taban"  # 04cd95816 — ajanın kendi tabanı (raporun 'tabanda' sayıları buna göre)
K = f"{SP}/{AD}"
KANIT = "docs/kanit/2026-12-04/dy2-c6on"
RAPOR = f"{DEVAM}/c6on-rapor.md"

metin = f"""# GÖREV — 2.5.2 DOĞRULAMA YARDIMCISI 2 (DY2): Ç6-ÖN'ün DOĞRULAMA KOŞULARI (Gelir Tablosu / Bilanço BULGU-1 düzeltmesi + muhasebe sürücüsünün mali tablo eşlemesi)

Sen DestekOfis'in (Türkçe muhasebe / ofis yönetimi programı; Node.js sunucu + tarayıcı istemcisi) 2.5.2 sürümünde, baş mimarın (ana oturum) yanında çalışan DOĞRULAMA YARDIMCISISIN.
KOD YAZMAZSIN, DÜZELTMEZSİN: Ç6-ÖN ajanının raporunda söylediği sonuçları, kendi kurduğun kopyalarda YENİDEN KOŞARAK doğrular ya da yanlışlarsın.
Ajan raporu kanıt değildir (ders 16); senin raporun da tek başına kanıt değildir — ana oturum senin HAM çıktılarını (kanit.mjs kayıtları) kendisi okur ve en az bir parçayı kendisi yeniden koşar.

NEDEN SEN VARSIN (kullanıcı 04.12.2026, AYNEN): "Asıl darboğaz iki şey: * Haftalık kullanım sınırı yüzünden aynı anda yalnız iki ajan çalışıyor. * Ajan raporlarını yeniden koşup doğrulamam sırada bekliyor: D4a TUR 6+7+8, KC-35+SE2 ve Ç6-ÖN. Ajanlar benim doğrulayabildiğimden hızlı rapor çıkarıyor.   demişsin. 1 ajanda bunun için başlat"

## SENDE / ANA OTURUMDA (karışmasın)
- SENDE: (1) eski kod kırmızıları (nedeni okunarak) ve beklentisi BİLEREK değişen testin üç yönü (ders 28), (2) komşu A / B / C listeleri + kendi `git grep` taraman (ders 10), (3) kâhin cari + defter iki saat diliminde, (4) muhasebe sürücüsü (81 senaryo) yeni ↔ Ç6-ÖN'süz iki saat diliminde + gerileme, (5) eşdeğerlik (513 hücre) iki saat diliminde, (6) raporun mutantları iki saat diliminde, (7) kaynak tarayıcılar (ders 58) iki saat diliminde.
- ANA OTURUMDA (SEN YAPMAZSIN): yeni testlerin ana oturumca ayrıca yeniden koşusu, HIZ ölçümü ((iii) dahil — ölçüm kilidine sen yol verirsin), çalışma dalına birleştirme, dar kontrol. Ç6-ÖN EKRANSIZDIR (ekran işi Ç6-EKRAN turunda) — ekran yürüyüşü yok. TAM `npm test` bu işte YOK (Ç6-ÖN yapısal değil — ders 41; CI her kod gönderiminde tam koşar); isteme, koşma.

## NE DOĞRULANIYOR (iş listesi D, BM-C6ON-1 — ana oturumun okuması; raporun kendisi `git -C {ANA} show {UC}:{RAPOR}`)
- BULGU-1: 2.5.1'den gelen veride etkin Kural Farkı Düzeltme Fişi varken kilit fişin yılının başından önceye çekilmişse Gelir Tablosu da 'Kural Değişikliği Farkı' nedenini KALAN tutarla, aynı tarihteki Bilanço ile AYNI hesaplarla yazar; tutarlar, Bilanço ve öbür bütün durumlar önceki kodla AYNEN (raporda eşdeğerlik 513 hücre, fark yalnız 12 beklenen neden hücresi).
- Durum 2.5.2'de YENİDEN OLUŞAMAZ (2.5.2 kilidi fişin düzelttiği günden önceye almayı reddeder — 409); yalnız 2.5.1'in GERÇEK koduyla üretilmiş veride oluşur → yeni testler v2.5.1 etiketini ister (ders 54: eski sürüm etiketi isteyen test `git worktree add --detach` kopyasında koşar; GIT_DIR / GIT_WORK_TREE VERİLMEZ). Etiket yerelde var (`git -C {ANA} tag -l v2.5.1`).
- Muhasebe sürücüsü: mali tablo eşlemesi (gelir tablosu, bilanço, değerleme), sınıflama, gerileme aracında Defter Türü ayarı farkının ayrı sayılması (BM-C6ON-1 (5) = (a)).
- BM-C6ON-1 (6): ajanın önerdiği yama (`{DEVAM}/c6on-oneri-c6h-tek-okuma.patch`) sınama ağacına ANA OTURUMCA uygulandı (ayrı commit; `git -C {ANA} show {SINAMA} --stat`).

## DİSK VE BELLEK (ÖNEMLİ — neden yalıtılmış çalışma kopyası verilmedi)
Kök diskte boş yer ~5,7 GB (kullanıcı kuralı: 5 GB'ın altına düşürülmez); senin için diskte çalışma kopyası AÇILMADI. Bu yüzden:
- Bütün kopyaların /dev/shm'de (bellek; kopmada SİLİNİR): `/dev/shm/{AD}-*` adlı klasörler YALNIZ senin. Başka hiçbir /dev/shm klasörüne (dy1-*, bkt3-*, d4a9-*, d4a10-*, kcse-*, se2-*, k252-*, rclone-vfscache) DOKUNMA.
- Test geçici dosyaları da belleğe: her koşuda `TMPDIR=/dev/shm/{AD}-tmp` (kök diskteki /tmp'ye YAZMA).
- Her parçadan önce `free -g` (available) ≥ 3 GB ve `df -h /` boş ≥ 4,5 GB değilse YENİ PARÇA BAŞLATMA — raporda yaz, iş biten parçalarla raporlanır.
- ANA AĞAÇ ({ANA}) SALT OKUNUR: orada checkout / reset / merge / commit / dosya yazma / `npm ci` YOK. git komutlarını `git -C /dev/shm/{AD}-sin ...` gibi kendi kopyanda koş. Senin çalışma dizinin ana ağaç olarak başlayabilir — İLK işin kendi kopyana geçmek.
- Ham çıktılar not defterinde KENDİ klasörün `{K}/` (kökte küçük metin; kanıt olacak olanı depoya da koyarsın).
- Kâhin ham çıktıları (/tmp/kahin-*), 2.5.1 teslim klasörleri ve kökteki `/c6on-rapor-uc.md` dosyasına DOKUNMA.

## Hazırlık
1. ÖNCE oku: `{ANA}/CLAUDE.md` (anayasa, test kuralı, dersler 1–58), `{ANA}/docs/BAGIMSIZ-DOGRULAMA-PRENSIBI.md`. Sonra Ç6-ÖN raporu (yalnız etiketten, bölüm bölüm): `git -C {ANA} show {UC}:{RAPOR}` — özellikle EN BAŞTA, §0 (kesintiden sonra), §2 (sürücü sonuçları), §3.2 (yeni testler, eski kodda kırmızı), §3.3 (eski sürüm sınıf tablosu), §3.4 (eşdeğerlik), §3.5 (mutantlar), §3.6 (409 reddi), §4 (tarama), §10, §11, §12 (yeniden koşu komutları ve beklenen sayılar). Kanıt betikleri `docs/kanit/2026-12-03/c6on-betik/` ve komşu listeleri `docs/kanit/2026-12-03/c6on-komsu-{{A,B,C}}-liste.txt` (sınama ağacında da var).
2. SINAMA AĞACI (TAM; bütün klasörleriyle): `git -C {ANA} worktree add -b {AD}-sinama /dev/shm/{AD}-sin {SINAMA}` → `git -C /dev/shm/{AD}-sin rev-parse HEAD^{{tree}}` = `{AGAC}` OLMALI; değilse DUR ve bildir. `ln -s {ANA}/node_modules /dev/shm/{AD}-sin/node_modules` (`npm ci` YOK — ders 29). Tarayıcı gerekiyorsa `PLAYWRIGHT_BROWSERS_PATH={SP}/pw-1194` (`playwright install` YOK). Kanıt commit'lerin bu ağacın üstüne gelir ve yedek dalına gider (aşağıda).
3. ESKİ KOD (Ç6-ÖN'SÜZ) KOPYASI (ders 23, 25, 51): `git -C {ANA} worktree add --detach --no-checkout /dev/shm/{AD}-eski {ESKI}`; seyrek çıkış (`git sparse-checkout set --no-cone` ile en az: `/server/ /client/ /test/ /tools/ /docs/kanit/2026-12-03/ /.claude/ /package.json /package-lock.json` + raporun gerektirdiği başka klasör) sonra `git checkout`; `node_modules` bağlantısı. Bu kopya hem 'eski kod kırmızısı' hem sürücü / eşdeğerlik TABANI içindir. Eski kopyaya YALNIZ Ç6-ÖN'ün YENİ test dosyaları (`test/c6on-bulgu1.test.mjs`, `test/c6on-surum-sinif.test.mjs`, `test/fixtures/c6on-veri251.mjs`) {SINAMA}'dan kopyalanır; var olan `test/c6h-tek-okuma.test.mjs`'in iki hâli aşağıda (1c) ayrıca.
4. Yedek dalı: `git -C /dev/shm/{AD}-sin push origin HEAD:refs/heads/claude/ajan-252-{AD}` (aşağıdaki YEDEK DALI kuralı).

## Koşu düzeni (her koşu)
- `cd <kopya> && TZ=<UTC|Europe/Istanbul> LANG=C.UTF-8 HUKUK_LICENSE_URL=http://127.0.0.1:9 TMPDIR=/dev/shm/{AD}-tmp KANIT_DIR={K}/kanit bash {SP}/yuk-kilit.sh timeout -k 5 <sn> node {ANA}/tools/kanit.mjs kos {AD}-<ad> -- <komut>`.
- `yuk-kilit.sh` ölçüm kilidini PAYLAŞILAN alır ve ana oturumun hız ölçümü (özel kilit) bekliyorsa ona yol verir — HER test koşusu bu sarıcıyla; düz `flock` KULLANMA; çıkış 75 = kilit alınamadı (BELİRSİZ, yeniden koş). Önce `cat /proc/loadavg`; 4'ün üstündeyse tek seferlik bekle.
- Sonuç gerçek çıkış kodu + `# tests / pass / fail / cancelled / skipped / todo` satırlarından (ders 2); tests = 0, cancelled > 0, skipped > 0 (etiket bulunamadı gibi), yarıda kalan = BAŞARISIZ / BELİRSİZ. Boru arkasındaki `$?` kanıt değil.
- TEST BÖLME: 30 dakikayı aşacak her koşu ≤ ~30 dk'lık parçalara; her parça biter bitmez kanıtı commit + yedek dalı. Arka plan koşusunda `timeout` sınırı parçanın ölçülen süresinin 1,5 katından kısa olmasın (ders 55).
- `pkill` / `killall` / joker `rm` YOK; yalnız kendi oluşturduğun TAM yol silinir (ders 36). GIT_DIR / GIT_WORK_TREE verme (ders 54).

## İŞLER (sırayla; her biri raporda AYRI tablo: 'raporda söylenen' ↔ 'senin koşun' ↔ AYNI / FARKLI)
1. YENİ TESTLER VE ESKİ KOD KIRMIZISI (ders 7, 28, 38):
   (a) `test/c6on-bulgu1.test.mjs` ve `test/c6on-surum-sinif.test.mjs` sınama ağacında iki TZ YEŞİL olmalı (rapor §12: 13 / 13 ve 5 / 5; atlanan 0).
   (b) Aynı iki test eski kopyada iki TZ: raporun dediği kırmızı (§12: 5 / 13, ileti "gt26: fişi içeren Gelir Tablosu'nda Kural Değişikliği Farkı nedeni yok (BULGU-1)"; 1 / 5) ve NEDENİ okunur — beklenmeyen nedenle kırmızı ('dosya bulunamadı', 'modül yüklenmedi', 'etiket yok', sözdizimi) kanıt DEĞİL, FARKLI yazılır. Not: raporun 'tabanda' sayıları ajanın kendi tabanına ({TABAN_AJAN}) göredir; senin eski kopyan Ç6-ÖN'süz SINAMA hâlidir ({ESKI}) — sayı farklıysa nedenini yaz.
   (c) Beklentisi BİLEREK değişen `test/c6h-tek-okuma.test.mjs` (ders 28): YAMALI hâli sınama ağacında iki TZ YEŞİL; YAMALI hâli eski kopyada KIRMIZI ve iletisi "BULGU-1: Gelir Tablosu'nun nedeni KALAN ile (Bilanço ile aynı)" olmalı (yamanın eklediği denetim); YAMASIZ hâli ({ESKI}'deki) sınama ağacının koduyla KIRMIZI ve iletisi "yeni = tur 4" içermeli (rapor §12 komşu A: 97 / 98 — yamanın neden gerektiğinin kanıtı; bunun için yamasız dosyayı sınama ağacının GEÇİCİ bir kopyasına koy ya da `/dev/shm/{AD}-yamasiz` seyrek kopyasında koş — sınama ağacının kendisini DEĞİŞTİRME).
2. KOMŞULAR (ders 10 — tahminle değil): `git -C /dev/shm/{AD}-sin diff --name-only {ESKI} HEAD -- server client` ile değişen ürün dosyalarını çıkar (beklenen yalnız server/lib/financial-statements.mjs); dışa açtığı adları / modül yolunu `git grep` ile `test/` altında tara; çıkan listeyi raporun A / B / C listeleriyle karşılaştır (eksik olan varsa yaz). A / B / C listeleri sınama ağacında iki TZ (beklenen: A 98 / 98 — yama uygulandığı için; B 150 / 150; C 226 / 226).
3. KÂHİN: sınama ağacında `npm run -s test:kahin-cari` ve `npm run -s test:kahin-defter`, iki TZ (kâhin cari TZ başına ayrı kayıt; süreyi ölç). Karşılaştırma: defter 187 / 187 (rapor); cari için Ç6-ÖN'süz ağacın sayıları ana oturumun koşusunda: `{SP}/k252-se2/kanit/` altındaki `kcse-kahin-cari-U` / `-I` kayıtları (okunur; o klasöre YAZMA) — Ç6-ÖN cari kâhinini değiştirmemeli: sayılar AYNI olmalı. YAPIM AŞAMASI listesi (`test/bagimsiz/cari/YAPIM-ASAMASI.json`) değişmedi mi — kâhin cari 'YAPIM AŞAMASI DEĞİŞTİ / KAPANDI' satırı veriyorsa FARKLI.
4. MUHASEBE SÜRÜCÜSÜ (81 senaryo): rapor §2 ve §12'nin betiği `docs/kanit/2026-12-03/c6on-betik/surucu.sh <kök> <etiket> <TZ> <çıktı>` (senaryolar81.txt) — sınama ağacında VE eski kopyada, iki TZ (dört koşu; uzunsa senaryo listesini ikiye böl). Raporun sayıları (yeni: 7737 / 8004, 17 başarısız = tabanın 4'ü + mali P 9 + K 4, SINIFLANMADI 0) ajanın ESKİ tabanında üretildi; senin asıl ölçütün: sınama ağacı ↔ eski kopya farkı YALNIZ Ç6-ÖN'ün mali satırları (P 9 + K 4) ve tabanın başarısızları iki tarafta aynı. Gerileme aracının (`test/bagimsiz/muhasebe-surucu/gerileme.py`) çıktısını oku: Defter Türü ayarı farkı ayrı sayılıyor mu (BM-C6ON-1 (5)). SINIFLANMADI > 0 ya da beklenmeyen fark = FARKLI.
5. EŞDEĞERLİK: `node docs/kanit/2026-12-03/c6on-betik/esdeger.mjs <sınama kökü> <eski kök> <çıktı.json>` iki TZ — beklenen 513 hücre, AYNI 501, FARK 12 (yalnız beklenen neden hücreleri; hangi hücreler olduğunu raporun §3.4'üyle karşılaştır). Bu bir HIZ ölçümü DEĞİLDİR.
6. MUTANTLAR: raporun §3.5'te tarif ettiği her mutant, sınama ağacının ayrı seyrek kopyasında (`/dev/shm/{AD}-mut`; sınama ağacının kendisinde DEĞİL), iki TZ; her mutant için hangi testin yakaladığı ve raporla AYNI / FARKLI. Yaşayan mutant = eksik test (adıyla). Mutant raporun tarifinden kurulamıyorsa 'UYGULANAMADI' + nedeni.
7. KAYNAK TARAYICILAR (ders 58 — Ç6-ÖN yeni test ve fikstür dosyası ekledi): `test/lisans-servisi-izolasyonu.test.mjs test/platform-tasinabilirlik.test.mjs test/yazim-duzeni.test.mjs test/ci-kapi-listesi.test.mjs test/kanit-araci.test.mjs` sınama ağacında iki TZ. Rapor §11'in CI notunu oku: yeni testler v2.5.1 etiketi yoksa ATLANIYOR — CI'de etiketin bulunduğunu söyleyen kanıt var mı (komşu c7b-eski-surum-sinif-250 / kilit4b1 testlerinin CI'deki sonucu) yaz; ekleme / değişiklik YAPMA (ana oturumun işi).

## Bulgu çıkarsa
- Bir sonuç raporla FARKLI ise: iki kez yeniden üret, ham çıktıyı sakla, kök nedeni yaz (ders 6) — 'sınır' / 'ara sıra' deme. DÜZELTME YAPMA (ürün kodu / test YAZILMAZ); düzeltme sonraki tura gider. Ana oturumun hemen bilmesi gereken YÜKSEK bulgu (para / defter / mali tablo sayısı yanlış, veri kaybı) varsa raporun EN BAŞINA yaz ve o ana kadarki her şeyi commit + yedek dalı.
- Para / defter / mali tablo kuralı yorumu gerekiyorsa karar VERME — 'KULLANICIYA SORULMALI' (iki seçenek + öneri; uç durumsa üçüncü seçenek 'Uç durum böyle kalsın (BİLİNEN SINIR olarak yazılır)').

{kurallar(AD, kod=False)}

## Rapor (son iletin; Türkçe) — `{DEVAM}/{AD}-rapor.md` (adım adım yazılır, her bölüm hemen commit + yedek dalı)
EN BAŞTA üç-beş cümlelik sonuç (kaç iddia AYNI, kaç FARKLI, YÜKSEK bulgu var mı); her iş için tablo: iddia (rapor + bölüm) | senin komutun | iki TZ sayıları | çıkış | AYNI / FARKLI; yaşayan mutantlar; komşu listesi (raporunkinden FAZLA / EKSİK olanlar); kanıt yolu `{KANIT}/` (ham kanit.mjs kayıtları + konsol çıktıları — hepsi depoda, ayrı 'Kanıt:' commit'iyle); DENENMEYEN (adıyla, nedeniyle); DOĞRULANMADI; kopyaların listesi ve sildiklerin (TAM yol); yedek dalının son commit'i (`git ls-remote origin claude/ajan-252-{AD}`); ana oturumun yeniden koşması için EN KISA parça önerisi (hangi kayıt, hangi komut).
İŞ BİTİNCE: `/dev/shm/{AD}-tmp`, `/dev/shm/{AD}-mut`, `/dev/shm/{AD}-yamasiz` ve eski kopyayı TAM yollarıyla sil (`git -C {ANA} worktree remove --force <tam yol>` + `git -C {ANA} worktree prune`); SINAMA AĞACI `/dev/shm/{AD}-sin` KALIR (ana oturum oradan okur / yeniden koşar).

## Kullanım
Haftalık kullanım sınırı dar: gereksiz dosya okuma, uzun çıktı, tekrar eden sorgu YOK; raporu bölüm bölüm oku; koşu çıktısının yalnız son satırlarını / özet satırlarını oku (ham çıktı dosyada durur). Kendi arka plan işin sürerken rapor vermeden BİTİRME.
"""

open(os.path.join(_bu, f"{AD}-istem.txt"), "w", encoding="utf-8").write(metin)
print(f"{AD}-istem.txt yazıldı, {len(metin)} karakter")
