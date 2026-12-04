# 2.5.2 — DOĞRULAMA YARDIMCISI 2 (DY2): D4a TUR 9'un doğrulama koşuları (iş listesi D BM-DY1-2 (3): "DY2 = D4a TUR 9").
# NOT: aynı klasördeki dy2-uret.py / dy2-istem.txt Ç6-ÖN içindi; Ç6-ÖN sonraki sürüme alındı (BM-BILANCO-1), o metin GÖNDERİLMEDİ.
# Üretim: python3 -I docs/devir/2.5.2-DEVAM/dy2-d4a9-uret.py  →  docs/devir/2.5.2-DEVAM/dy2-d4a9-istem.txt (gönderimden önce OKUNUR — ders 56)
# CALISMA / UC / AGAC / DY1_SIN gönderim anında ana oturumca okunup buraya yazılır (aşağıdaki değerler o anki okumadır).
import os
_bu = os.path.dirname(os.path.abspath(__file__))
exec(open(os.path.join(_bu, "ortak.py"), encoding="utf-8").read())

AD = "dy2"
CALISMA = os.environ.get("DY2_CALISMA", "DOLDURULACAK")   # çalışma dalı ucu (gönderim anında)
UC = "t252-d4a9-uc"                                      # D4a TUR 9'un son ucu (rapor son hâli)
AGAC = os.environ.get("DY2_AGAC", "DOLDURULACAK")         # git merge-tree --write-tree CALISMA t252-d4a9-uc (ana oturum, çakışmasız)
TABAN9 = "t252-d4a9-taban"                               # 634d859e5 = D4a TUR 8 ucu
K = f"{SP}/{AD}"
KANIT = "docs/kanit/2026-12-04/dy2-d4a9"
assert "DOLDURULACAK" not in (CALISMA, AGAC), "CALISMA / AGAC ortam değişkeniyle verilmeli (DY2_CALISMA, DY2_AGAC)"

metin = f"""# GÖREV — 2.5.2 DOĞRULAMA YARDIMCISI 2 (DY2): D4a TUR 9'un DOĞRULAMA KOŞULARI

Sen DestekOfis'in (Türkçe muhasebe / ofis yönetimi programı; Node.js sunucu + tarayıcı istemcisi) 2.5.2 sürümünde, baş mimarın (ana oturum) yanında çalışan DOĞRULAMA YARDIMCISISIN.
KOD YAZMAZSIN, DÜZELTMEZSİN: devir yerindeki D4a TUR 9 ajanının raporunda söylediği sonuçları, kendi kurduğun kopyalarda YENİDEN KOŞARAK doğrular ya da yanlışlarsın.
Ajan raporu kanıt değildir (ders 16); senin raporun da tek başına kanıt değildir — ana oturum senin HAM çıktılarını (kanit.mjs kayıtları) kendisi okur ve en az bir parçayı kendisi yeniden koşar.

NEDEN SEN VARSIN (kullanıcı 04.12.2026, AYNEN): "Asıl darboğaz iki şey: * Haftalık kullanım sınırı yüzünden aynı anda yalnız iki ajan çalışıyor. * Ajan raporlarını yeniden koşup doğrulamam sırada bekliyor: D4a TUR 6+7+8, KC-35+SE2 ve Ç6-ÖN. Ajanlar benim doğrulayabildiğimden hızlı rapor çıkarıyor.   demişsin. 1 ajanda bunun için başlat"
(TUR 6 + 7 + 8'i DY1 doğruladı — iş listesi D BM-DY1-2; sen yalnız TUR 9'u doğrularsın. TUR 6–9 çalışma dalına TEK birleşimle girecek; senin sınama ağacın o birleşimin aynısıdır.)

## SENDE / ANA OTURUMDA (karışmasın)
- SENDE: (1) eski kod kırmızıları (TUR 9'un kendi tabanında, nedeni okunarak), (2) komşu testler (git grep taramasıyla — TUR 9'un ilk tam testindeki kırmızı, komşu koşusunun eksik kalmasından çıkmıştı; tarama ÖNEMLİ), (3) kâhin cari + defter iki saat diliminde, (4) muhasebe sürücüsü (devir senaryoları) iki saat diliminde, (5) mutasyon yeniden koşusu (M1–M9) iki saat diliminde, (6) TAM `npm test` dört parça (TAM ağaçta), (7) kaynak tarayıcılar (ders 58) iki saat diliminde, (8) devirsiz eşdeğerlik (100 bin) iki saat diliminde.
- ANA OTURUMDA (SEN YAPMAZSIN): yeni testlerin iki saat diliminde yeniden koşusu, HIZ ölçümü (yükün ölçümü bozmaması için — sen ölçüm kilidine yol verirsin), ekran yürüyüşü, çalışma dalına birleştirme, dar kontrol, baş mimar kararları (raporun §12 BM-D4A9-1 / -2 / -3) ve yeni bulgu 7a'nın değerlendirmesi. Raporun §12 öneri yamalarını (`*-oneri.patch`) UYGULAMA, KOŞMA — onlar sonraki turun işi.

## DİSK VE BELLEK (ÖNEMLİ — neden yalıtılmış çalışma kopyası verilmedi)
Kök diskte boş yer az (kullanıcı kuralı: 5 GB'ın altına düşürülmez); senin için diskte çalışma kopyası AÇILMADI. Bu yüzden:
- Bütün kopyaların /dev/shm'de (bellek; kopmada SİLİNİR): `/dev/shm/{AD}-*` adlı klasörler YALNIZ senin. Başka hiçbir /dev/shm klasörüne (dy1-sin, d4a10-*, ana-*, bkt3-*, k252-*, rclone-vfscache) DOKUNMA.
- Test geçici dosyaları da belleğe: her koşuda `TMPDIR=/dev/shm/{AD}-tmp` (kök diskteki /tmp'ye YAZMA).
- Her parçadan önce `free -g` (available) ≥ 3 GB ve `df -h /` boş ≥ 5 GB değilse YENİ PARÇA BAŞLATMA — raporda yaz, iş biten parçalarla raporlanır.
- ANA AĞAÇ ({ANA}) SALT OKUNUR: orada checkout / reset / merge / commit / dosya yazma / `npm ci` YOK. git komutlarını `git -C /dev/shm/{AD}-sin ...` gibi kendi kopyanda koş. Senin çalışma dizinin ana ağaç olarak başlayabilir — İLK işin kendi kopyana geçmek.
- Ham çıktılar not defterinde KENDİ klasörün `{K}/` (kökte küçük metin; kanıt olacak olanı depoya da koyarsın).
- Kâhin ham çıktıları (/tmp/kahin-*) ve 2.5.1 teslim klasörlerine DOKUNMA.

## Hazırlık
1. ÖNCE oku: `{ANA}/CLAUDE.md` (anayasa, test kuralı, dersler 1–59), `{ANA}/docs/BAGIMSIZ-DOGRULAMA-PRENSIBI.md`. Sonra D4a TUR 9 raporu (yalnız etiketten): `git -C {ANA} show {UC}:{DEVAM}/d4a9-rapor.md` — özellikle §3 TESTLER, §3a TARAMA, §4, §6, §7, §10, §10a, §9 DEVİRSİZ EŞDEĞERLİK, §14 MUTANT TABLOSU, §14a KÂHİN (sürücü dahil), §18 TAM npm test, §21 YENİDEN KOŞU KOMUTLARI. Kanıt betikleri raporun adını verdiği `docs/kanit/2026-12-04/d4a9-*` altında (etiketteki hâlleriyle; `betik-*.txt` içlerindeki yollar ajanın ağacıdır — kendi yollarınla koş).
2. SINAMA AĞACI (TAM; bütün klasörleriyle): `git -C {ANA} worktree add -b {AD}-sinama /dev/shm/{AD}-sin {CALISMA}` → `cd /dev/shm/{AD}-sin` → `git merge --no-ff --no-edit {UC}` (ana oturumun kuru birleşimi çakışmasız) → `git rev-parse HEAD^{{tree}}` = `{AGAC}` OLMALI; değilse DUR ve bildir. `ln -s {ANA}/node_modules node_modules` (`npm ci` YOK — ders 29). Tarayıcı gerekiyorsa `PLAYWRIGHT_BROWSERS_PATH={SP}/pw-1194` (`playwright install` YOK). Bu birleşim commit'i ürün kodu değiştirmez; kanıt commit'lerin bunun üstüne gelir ve yedek dalına gider (aşağıda).
3. ESKİ KOD KOPYASI (TUR 9'un KENDİ tabanı; ders 23, 25, 51): `git -C {ANA} worktree add --detach --no-checkout /dev/shm/{AD}-e9 {TABAN9}` → seyrek çıkış (`git sparse-checkout set --no-cone` ile en az: `/server/ /client/ /test/ /tools/ /docs/kilavuz/ /.claude/ /package.json /package-lock.json` + raporun gerektirdiği başka klasör) sonra `git checkout`; `node_modules` bağlantısı. Eski kopyaya YALNIZ TUR 9'un YENİ test dosyaları (ve onların yeni yardımcıları) `{UC}`'den kopyalanır; beklentisi BİLEREK değiştirilen var olan testler (`devir-d4a8-kdv-mahsup`, `devir-d3-plan`) eski kopyada ESKİ hâlleriyle kalır (ders 51).
4. Yedek dalı: `git -C /dev/shm/{AD}-sin push origin HEAD:refs/heads/claude/ajan-252-{AD}` (aşağıdaki YEDEK DALI kuralı).

## Koşu düzeni (her koşu)
- `cd <kopya> && TZ=<UTC|Europe/Istanbul> LANG=C.UTF-8 HUKUK_LICENSE_URL=http://127.0.0.1:9 TMPDIR=/dev/shm/{AD}-tmp KANIT_DIR={K}/kanit bash {SP}/yuk-kilit.sh timeout -k 5 <sn> node {ANA}/tools/kanit.mjs kos {AD}-<ad> -- <komut>`.
- `yuk-kilit.sh` ölçüm kilidini PAYLAŞILAN alır ve ana oturumun hız ölçümü (özel kilit) bekliyorsa ona yol verir — HER test koşusu bu sarıcıyla; düz `flock` KULLANMA; çıkış 75 = kilit alınamadı (BELİRSİZ, yeniden koş). Önce `cat /proc/loadavg`; 4'ün üstündeyse tek seferlik bekle.
- Sonuç gerçek çıkış kodu + `# tests / pass / fail / cancelled / skipped / todo` satırlarından (ders 2); tests = 0, cancelled > 0, yarıda kalan = BAŞARISIZ / BELİRSİZ. Boru arkasındaki `$?` kanıt değil. kanit.mjs'in tanımadığı biçimde çıktı veren koşu (mutasyon betiği, eşdeğerlik betiği) için kayıtta 'BELİRSİZ' görünür — o koşunun SONUÇ satırlarını raporda AYNEN ver (ana oturum ham çıktıyı okur).
- TEST BÖLME: 30 dakikayı aşacak her koşu ≤ ~30 dk'lık parçalara; her parça biter bitmez kanıtı commit + yedek dalı. Arka plan koşusunda `timeout` sınırı parçanın ölçülen süresinin 1,5 katından kısa olmasın (ders 55). DİKKAT: TUR 9'un tam test parçaları yük altında 23 dk'dan 70 dk'ya uzadı — sınırı buna göre koy ya da parçayı küçült.
- `pkill` / `killall` / joker `rm` YOK; yalnız kendi oluşturduğun TAM yol silinir (ders 36). GIT_DIR / GIT_WORK_TREE verme (ders 54).

## İŞLER (sırayla; her biri raporda AYRI tablo: 'raporda söylenen' ↔ 'senin koşun' ↔ AYNI / FARKLI)
1. ESKİ KOD KIRMIZILARI: raporun §3'ünde 'eski kopyada kırmızı' denen HER yeni test (`devir-d4a9-kg17`, `devir-d4a9-ileti`, `devir-d4a9-kdv-ileti`), eski kopyada iki TZ'de koşulur; kırmızının İLETİSİ okunur ve raporun söylediği nedenle karşılaştırılır (ders 7, 38 — beklenmeyen nedenle kırmızı kanıt DEĞİL; 'dosya bulunamadı', 'modül yüklenmedi', sözdizimi gibi nedenler FARKLI sayılır). Bekçi / kilit testleri (`devir-d4a9-sur7`, `devir-d4a9-kdv-devreden`) eski kopyada da yeşil BEKLENİR (rapor böyle diyor) — doğrula. Aynı beş test sınama ağacında iki TZ YEŞİL olmalı.
2. KOMŞULAR (ders 10 — tahminle değil): `git -C /dev/shm/{AD}-sin diff --name-only {TABAN9} {UC} -- server client` ile TUR 9'un değiştirdiği ürün dosyalarını çıkar; her birinin dışa açtığı adları / modül yolunu `git grep` ile `test/` altında tara (raporun §3a tablosuyla karşılaştır — eksik olan varsa yaz). ÖZELLİKLE: `general-ledger.mjs`'i içe aktaran BÜTÜN testler (rapor 39 diyor) ve devir kapısı / süzgeçli türetme testleri (`devir-d4a4-kapi` vb.) sınama ağacında iki TZ. Rapor §3'ün komşu koşusu (67 / 67 iki TZ) da aynı komutla.
3. KÂHİN: sınama ağacında `npm run test:kahin-cari` ve `npm run test:kahin-defter`, iki TZ (TZ başına ayrı kayıt; süreyi ölç). Raporun sayılarıyla karşılaştır (cari 29.333 / 29.333, defter 187 / 187).
4. MUHASEBE SÜRÜCÜSÜ (devir senaryoları): raporun §14a yöntemi / komutuyla, sınama ağacında iki TZ (parçalara böl). Beklenen (raporun söylediği): `ozet.say` tabanla BİREBİR (AYNI 18.836 · U 474 · P 24 · K 90 · R 24 · SINIFLANMADI 8 · ÖLÇÜLEMEDİ 422 · SUSMA 22); 171 fark.json'un 169'u bayt bayt aynı; `s04-gider-yansitma-stopaj-devir` ve `s130-kd-esmm-defter-turu-devir` yalnız KDV durdurma iletisinin yeni metniyle farklı. TABAN (ürün kodu farkı YALNIZ TUR 9 olsun diye) = çalışma dalı + TUR 6–8: `git -C {ANA} worktree add --detach /dev/shm/{AD}-t8 {CALISMA}` → `git -C /dev/shm/{AD}-t8 merge --no-ff --no-edit t252-d4a8-uc` (çakışmasız olmalı; değilse DUR ve bildir) + `node_modules` bağlantısı; sürücünün iki TZ koşusu biter bitmez bu kopyayı TAM yoluyla kaldır (bellek). DY1'in ağacı `/dev/shm/dy1-sin`'e DOKUNMA, onu taban diye KULLANMA (çalışma dalının ürün kodu DY1'den sonra değişti).
5. MUTASYON: raporun §14 betiği (`d4a9-mutasyon/betik-mutasyon.py.txt`, M1–M8) TUR 9'un UCUNDA (kopya `/dev/shm/{AD}-mut`) iki TZ; M9 (net madde kimliği ilk okunan satırdan = kimlik düzeltmesinden ÖNCEKİ kod) raporun §14 / §18 tarifiyle ayrı kopyada iki TZ. Yakalanan / yaşayan sayısı ve her kırmızının NEDENİ raporla karşılaştırılır (M2 / M3'ün 'iptal' + 'Devir Denetimi Tutmadı' nedeni dahil); yaşayan mutant = eksik test (raporda adıyla). Betik uygulanamıyorsa nedeniyle 'UYGULANAMADI'.
6. TAM `npm test` (ders 41; prensip): sınama ağacında (TAM — seyrek DEĞİL), UTC, `--test-concurrency=1`, package.json "test" ile AYNI küme (`test/**/*.test.mjs`), LC_ALL=C sıralı listeyi DÖRT parçaya böl (her biri ≤ ~30 dk; önce bir parçanın süresini ölç; yük yüksekse parçayı küçült). Her kırmızı için: (a) iletisi, (b) aynı dosya çalışma dalının kodunda ({CALISMA}; gerekirse TAM kopya `/dev/shm/{AD}-cal-tam`, işin bitince TAM yoluyla silinir) da kırmızı mı, (c) iki kez yeniden koşuda aynı mı (ara sıra kırmızı — ders 20: yeniden deneyip yeşil sayma, nedenini yaz). Toplam test sayısını DY1'in TAM testiyle (7.103; çalışma dalı 844cd66eb + TUR 6–8) karşılaştır: fark, DY1'den sonra çalışma dalına giren testlerle (`git -C /dev/shm/{AD}-sin diff --stat 844cd66eb {CALISMA} -- test`) ve TUR 9'un yeni testleriyle açıklanmalı.
7. KAYNAK TARAYICILAR (ders 58): `test/lisans-servisi-izolasyonu.test.mjs test/platform-tasinabilirlik.test.mjs test/yazim-duzeni.test.mjs test/ci-kapi-listesi.test.mjs test/kanit-araci.test.mjs` sınama ağacında iki TZ (tam testte UTC'si de var; yine ayrı kaydı olsun). Raporun §17 'CI LİSTESİ' bölümünü oku: yeni test CI listesine girmesi gerekiyorsa ci-kapi-listesi testinin ne dediğini yaz (ekleme YAPMA). AYRICA: sınama ağacında `git ls-files | sort -f | uniq -di` BOŞ olmalı (aynı klasörde yalnız harf büyüklüğüyle ayrışan iki ad — Windows'ta kapıyı kırar; iş listesi D BM-CI-2); boş değilse YÜKSEK yaz.
8. DEVİRSİZ EŞDEĞERLİK: raporun §9 betiği ve yöntemiyle, sınama ağacı ↔ {CALISMA}; veri ana oturumun `{SP}/ana-kabul` altındaki temiz-100k verisinin KOPYASI (/dev/shm'de, kopyala-kullan-TAM yoluyla sil; aslına YAZMA). Bu bir HIZ ölçümü DEĞİLDİR — yalnız sayıların aynılığı. Raporun 'Yevmiye Aralık 2026 isteği 0 satır döndü — DOĞRULANMADI' notunu da ele al: bu veride Aralık maddesi var mı (aynı veride başka bir okumayla, ör. Hesap Planı Mizanı'nın Aralık hareketi) — yanıt yalnız gözlem, ürün kodu okuyup yorum yazma.

## Bulgu çıkarsa
- Bir sonuç raporla FARKLI ise: iki kez yeniden üret, ham çıktıyı sakla, kök nedeni yaz (ders 6) — 'sınır' / 'ara sıra' deme. DÜZELTME YAPMA (ürün kodu / test YAZILMAZ); düzeltme devir yerinin sonraki turuna gider. Ana oturumun hemen bilmesi gereken YÜKSEK bulgu (para / defter sayısı yanlış, veri kaybı, göç bozulması) varsa raporun EN BAŞINA yaz ve o ana kadarki her şeyi commit + yedek dalı.
- Para / defter kuralı yorumu gerekiyorsa karar VERME — 'KULLANICIYA SORULMALI' (iki seçenek + öneri; uç durumsa üçüncü seçenek 'Uç durum böyle kalsın (BİLİNEN SINIR olarak yazılır)').

{kurallar(AD, kod=False)}

## Rapor (son iletin; Türkçe) — `{DEVAM}/{AD}-rapor.md` (adım adım yazılır, her bölüm hemen commit + yedek dalı)
EN BAŞTA üç-beş cümlelik sonuç (kaç iddia AYNI, kaç FARKLI, YÜKSEK bulgu var mı); her iş için tablo: iddia (rapor + bölüm) | senin komutun | iki TZ sayıları | çıkış | AYNI / FARKLI; tam test parça tablosu + toplam + her kırmızının tablosu; yaşayan mutantlar; komşu listesi (raporunkinden FAZLA / EKSİK olanlar); kanıt yolu `{KANIT}/` (ham kanit.mjs kayıtları + konsol çıktıları + mutasyon / eşdeğerlik betiklerinin SONUÇ satırları — hepsi depoda, ayrı 'Kanıt:' commit'iyle; harf büyüklüğü çakışması olmayan adlarla); DENENMEYEN (adıyla, nedeniyle); DOĞRULANMADI; kopyaların listesi ve sildiklerin (TAM yol); yedek dalının son commit'i (`git ls-remote origin claude/ajan-252-{AD}`); ana oturumun yeniden koşması için EN KISA parça önerisi (hangi kayıt, hangi komut).
İŞ BİTİNCE: `/dev/shm/{AD}-tmp` ve eski / mutasyon / taban kopyalarını TAM yollarıyla sil (`git -C {ANA} worktree remove --force <tam yol>` + `git -C {ANA} worktree prune`); SINAMA AĞACI `/dev/shm/{AD}-sin` KALIR (ana oturum oradan okur / yeniden koşar).

## Kullanım
Haftalık kullanım sınırı dar: gereksiz dosya okuma, uzun çıktı, tekrar eden sorgu YOK; raporu bölüm bölüm oku; koşu çıktısının yalnız son satırlarını / özet satırlarını oku (ham çıktı dosyada durur). Kendi arka plan işin sürerken rapor vermeden BİTİRME — arka plan koşusu bitince bildirimini bekle; turunu 'bekliyorum' diye KAPATMA (TUR 9 ajanı böyle kapattı, ana oturum yeniden uyandırmak zorunda kaldı).
"""

open(os.path.join(_bu, f"{AD}-d4a9-istem.txt"), "w", encoding="utf-8").write(metin)
print(f"{AD}-d4a9-istem.txt yazıldı, {len(metin)} karakter")
