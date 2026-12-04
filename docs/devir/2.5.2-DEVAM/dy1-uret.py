# 2.5.2 — DOĞRULAMA YARDIMCISI 1 (DY1): D4a TUR 6 + 7 + 8'in doğrulama koşuları (kullanıcı 04.12.2026 ~05:57 UTC isteği; iş listesi D BM-DY1).
# Üretim: python3 -I docs/devir/2.5.2-DEVAM/dy1-uret.py  →  docs/devir/2.5.2-DEVAM/dy1-istem.txt (gönderimden önce OKUNUR — ders 56)
import os
_bu = os.path.dirname(os.path.abspath(__file__))
exec(open(os.path.join(_bu, "ortak.py"), encoding="utf-8").read())

AD = "dy1"
CALISMA = "844cd66eb"        # çalışma dalı ucu (04.12 05:58 UTC okundu)
UC = "t252-d4a8-uc"          # 634d859e5 — D4a TUR 6 → 7 → 8 zincirinin ucu
AGAC = "eb3c2c7cc7b5840c7b60556d0e92ac34601c7698"   # git merge-tree --write-tree 844cd66eb t252-d4a8-uc (ana oturum, çakışmasız)
K = f"{SP}/{AD}"
KANIT = "docs/kanit/2026-12-04/dy1-d4a678"

metin = f"""# GÖREV — 2.5.2 DOĞRULAMA YARDIMCISI 1 (DY1): D4a TUR 6 + 7 + 8'in DOĞRULAMA KOŞULARI

Sen DestekOfis'in (Türkçe muhasebe / ofis yönetimi programı; Node.js sunucu + tarayıcı istemcisi) 2.5.2 sürümünde, baş mimarın (ana oturum) yanında çalışan DOĞRULAMA YARDIMCISISIN.
KOD YAZMAZSIN, DÜZELTMEZSİN: devir yerindeki ajanların (D4a TUR 6, 7, 8) raporlarında söyledikleri sonuçları, kendi kurduğun kopyalarda YENİDEN KOŞARAK doğrular ya da yanlışlarsın.
Ajan raporu kanıt değildir (ders 16); senin raporun da tek başına kanıt değildir — ana oturum senin HAM çıktılarını (kanit.mjs kayıtları) kendisi okur ve en az bir parçayı kendisi yeniden koşar.

NEDEN SEN VARSIN (kullanıcı 04.12.2026, AYNEN): "Asıl darboğaz iki şey: * Haftalık kullanım sınırı yüzünden aynı anda yalnız iki ajan çalışıyor. * Ajan raporlarını yeniden koşup doğrulamam sırada bekliyor: D4a TUR 6+7+8, KC-35+SE2 ve Ç6-ÖN. Ajanlar benim doğrulayabildiğimden hızlı rapor çıkarıyor.   demişsin. 1 ajanda bunun için başlat"

## SENDE / ANA OTURUMDA (karışmasın)
- SENDE: (1) eski kod kırmızıları (her turun kendi tabanında, nedeni okunarak), (2) komşu testler (git grep taramasıyla), (3) şema kapısı + geri yükleme komşuları (göç 60–64), (4) kâhin cari + defter iki saat diliminde, (5) muhasebe sürücüsü (devir senaryoları) iki saat diliminde, (6) mutasyon yeniden koşuları, (7) TAM `npm test` dört parça (TAM ağaçta), (8) kaynak tarayıcılar (ders 58), (9) zaman kalırsa devirsiz eşdeğerlik.
- ANA OTURUMDA (SEN YAPMAZSIN): yeni testlerin iki saat diliminde yeniden koşusu (prensip belgesi: "yeni testleri ana oturum kendisi yeniden koşar"), HIZ ölçümü (yükün ölçümü bozmaması için — sen ölçüm kilidine yol verirsin), ekran yürüyüşü, çalışma dalına birleştirme, dar kontrol.

## DİSK VE BELLEK (ÖNEMLİ — neden yalıtılmış çalışma kopyası verilmedi)
Kök diskte boş yer ~4,9 GB (kullanıcı kuralı: 5 GB'ın altına düşürülmez); senin için diskte 1,2 GB'lık çalışma kopyası AÇILMADI. Bu yüzden:
- Bütün kopyaların /dev/shm'de (bellek; ~10 GB boş, kopmada SİLİNİR): `/dev/shm/{AD}-*` adlı klasörler YALNIZ senin. Başka hiçbir /dev/shm klasörüne (bkt3-*, d4a2345-*, d4a9-*, dk-d4a2345-*, k252-*, rclone-vfscache) DOKUNMA.
- Test geçici dosyaları da belleğe: her koşuda `TMPDIR=/dev/shm/{AD}-tmp` (kök diskteki /tmp'ye YAZMA — orada eski test artıkları diski dolduruyor).
- Her parçadan önce `free -g` (available) ≥ 3 GB ve `df -h /` boş ≥ 4 GB değilse YENİ PARÇA BAŞLATMA — raporda yaz, iş biten parçalarla raporlanır.
- ANA AĞAÇ ({ANA}) SALT OKUNUR: orada checkout / reset / merge / commit / dosya yazma / `npm ci` YOK. git komutlarını `git -C /dev/shm/{AD}-sin ...` gibi kendi kopyanda koş. Senin çalışma dizinin ana ağaç olarak başlayabilir — İLK işin kendi kopyana geçmek.
- Ham çıktılar not defterinde KENDİ klasörün `{K}/` (kökte küçük metin; kanıt olacak olanı depoya da koyarsın).
- Kâhin ham çıktıları (/tmp/kahin-*) ve 2.5.1 teslim klasörlerine DOKUNMA.

## Hazırlık
1. ÖNCE oku: `{ANA}/CLAUDE.md` (anayasa, test kuralı, dersler 1–58), `{ANA}/docs/BAGIMSIZ-DOGRULAMA-PRENSIBI.md`. Sonra D4a TUR 6 / 7 / 8 raporları (yalnız etiketlerden): `git -C {ANA} show {UC}:{DEVAM}/d4a6-rapor.md`, `...d4a7-rapor.md`, `...d4a8-rapor.md` — özellikle: TUR 6 §3 TARAMA, §4 KIRMIZI / YEŞİL, §10 MUTASYON, §13 GÖÇ, §14 KÂHİN, §15 TAM npm test, §24 YENİDEN KOŞU KOMUTLARI; TUR 7 §6, §7, §14, §15, §16a; TUR 8 §4, §5, §6, §14b, §15, §16, §24. Kanıt betikleri raporların adını verdiği `docs/kanit/2026-12-03/d4a6-*`, `d4a7-*`, `docs/kanit/2026-12-04/d4a7d-*`, `d4a8-*` altında (etiketteki hâlleriyle).
2. SINAMA AĞACI (TAM; bütün klasörleriyle): `git -C {ANA} worktree add -b {AD}-sinama /dev/shm/{AD}-sin {CALISMA}` → `cd /dev/shm/{AD}-sin` → `git merge --no-ff --no-edit {UC}` (ana oturumun kuru birleşimi çakışmasız) → `git rev-parse HEAD^{{tree}}` = `{AGAC}` OLMALI; değilse DUR ve bildir. `ln -s {ANA}/node_modules node_modules` (`npm ci` YOK — ders 29). Tarayıcı gerekiyorsa `PLAYWRIGHT_BROWSERS_PATH={SP}/pw-1194` (`playwright install` YOK). Bu birleşim commit'i ürün kodu değiştirmez; kanıt commit'lerin bunun üstüne gelir ve yedek dalına gider (aşağıda).
3. ESKİ KOD KOPYALARI (her turun KENDİ tabanı; ders 23, 25, 51): `git -C {ANA} worktree add --detach --no-checkout /dev/shm/{AD}-e6 t252-d4a6-taban` (85ca5a7b9), `/dev/shm/{AD}-e7 t252-d4a7-taban` (d30be786e), `/dev/shm/{AD}-e8 t252-d4a8-taban` (5eb8ca81b); her birinde seyrek çıkış (`git sparse-checkout set --no-cone` ile en az: `/server/ /client/ /test/ /tools/ /docs/kilavuz/ /.claude/ /package.json /package-lock.json` + raporun gerektirdiği başka klasör) sonra `git checkout`; `node_modules` bağlantısı. Eski kopyaya YALNIZ o turun YENİ test dosyaları (ve onların yeni yardımcıları) `{UC}`'den kopyalanır; düzeltme var olan bir testin İÇİNDEYSE eski kopyaya ESKİ test kalır (ders 51).
4. Yedek dalı: `git -C /dev/shm/{AD}-sin push origin HEAD:refs/heads/claude/ajan-252-{AD}` (aşağıdaki YEDEK DALI kuralı).

## Koşu düzeni (her koşu)
- `cd <kopya> && TZ=<UTC|Europe/Istanbul> LANG=C.UTF-8 HUKUK_LICENSE_URL=http://127.0.0.1:9 TMPDIR=/dev/shm/{AD}-tmp KANIT_DIR={K}/kanit bash {SP}/yuk-kilit.sh timeout -k 5 <sn> node {ANA}/tools/kanit.mjs kos {AD}-<ad> -- <komut>`.
- `yuk-kilit.sh` ölçüm kilidini PAYLAŞILAN alır ve ana oturumun hız ölçümü (özel kilit) bekliyorsa ona yol verir — HER test koşusu bu sarıcıyla; düz `flock` KULLANMA; çıkış 75 = kilit alınamadı (BELİRSİZ, yeniden koş). Önce `cat /proc/loadavg`; 4'ün üstündeyse tek seferlik bekle.
- Sonuç gerçek çıkış kodu + `# tests / pass / fail / cancelled / skipped / todo` satırlarından (ders 2); tests = 0, cancelled > 0, yarıda kalan = BAŞARISIZ / BELİRSİZ. Boru arkasındaki `$?` kanıt değil.
- TEST BÖLME: 30 dakikayı aşacak her koşu ≤ ~30 dk'lık parçalara (`-p<n>`); her parça biter bitmez kanıtı commit + yedek dalı. Arka plan koşusunda `timeout` sınırı parçanın ölçülen süresinin 1,5 katından kısa olmasın (ders 55).
- `pkill` / `killall` / joker `rm` YOK; yalnız kendi oluşturduğun TAM yol silinir (ders 36). GIT_DIR / GIT_WORK_TREE verme (ders 54).

## İŞLER (sırayla; her biri raporda AYRI tablo: 'raporda söylenen' ↔ 'senin koşun' ↔ AYNI / FARKLI)
1. ESKİ KOD KIRMIZILARI: üç turun raporunda 'eski kodda kırmızı' denen HER yeni test, kendi turunun eski kopyasında iki TZ'de koşulur; kırmızının İLETİSİ okunur ve raporun söylediği nedenle karşılaştırılır (ders 7, 38 — beklenmeyen nedenle kırmızı kanıt DEĞİL; 'dosya bulunamadı', 'modül yüklenmedi', sözdizimi gibi nedenler FARKLI sayılır). Aynı testler sınama ağacında iki TZ YEŞİL olmalı (bunu ana oturum da koşacak; sen yine koş, sayıları yaz).
2. KOMŞULAR (ders 10 — tahminle değil): `git -C /dev/shm/{AD}-sin diff --name-only {CALISMA} HEAD -- server client` ile değişen ürün dosyalarını çıkar; her birinin dışa açtığı adları / modül yolunu `git grep` ile `test/` altında tara; komşu test dosyası listesi (raporların §3 / §16a taramalarıyla karşılaştır — eksik olan varsa yaz) sınama ağacında iki TZ. Değişen ortak katman / ayar / yedek / göç varsa şema kapısı (`sema-kapisi-bs7`) ve geri yükleme testleri komşudur (göç 60–64 — TUR 6 §13).
3. KÂHİN: sınama ağacında `npm run test:kahin-cari` ve `npm run test:kahin-defter`, iki TZ (kâhin cari uzunsa parçalara bölünemiyorsa TZ başına ayrı kayıt; süreyi ölç). Raporların sayılarıyla karşılaştır (TUR 8: cari 29.333 / 29.333, defter 187 / 187).
4. MUHASEBE SÜRÜCÜSÜ (devir senaryoları): TUR 8 §16 ve TUR 7 §14'ün yöntemi / komutuyla, sınama ağacında iki TZ (parçalara böl). Beklenen (TUR 8'in söylediği): 171 senaryonun 169'u tabanla bayt bayt aynı; s04 ve s130 KDV mahsubu ön denetimiyle DURUYOR. Tabanı raporun söylediği gibi kur (gerekirse `{CALISMA}`'nın seyrek kopyası `/dev/shm/{AD}-cal`).
5. MUTASYON: her turun mutasyon betiği (TUR 6 §10, TUR 7 §7, TUR 8 §5'in verdiği yol) KENDİ TURUNUN UCUNDA (t252-d4a6-uc, t252-d4a7-uc, t252-d4a8-uc; seyrek kopya `/dev/shm/{AD}-m6` vb.) iki TZ; yakalanan / yaşayan sayısı raporla karşılaştırılır; yaşayan mutant = eksik test (raporda adıyla). Betik TUR'un ucunda uygulanamıyorsa nedeniyle 'UYGULANAMADI'.
6. TAM `npm test` (ders 41; prensip): sınama ağacında (TAM — seyrek DEĞİL; TUR 8 §14b'de seyrek kopyada 43 kırmızı + 14 iptal çıkmıştı, ajanın kendi hatası), UTC, `--test-concurrency=1`, package.json "test" ile AYNI küme (`test/**/*.test.mjs`), LC_ALL=C sıralı listeyi DÖRT parçaya böl (her biri ≤ ~30 dk; önce bir parçanın süresini ölç). Her kırmızı için: (a) iletisi, (b) aynı dosya çalışma dalının kodunda ({CALISMA}; gerekirse TAM kopya `/dev/shm/{AD}-cal-tam`, işin bitince TAM yoluyla silinir) da kırmızı mı, (c) iki kez yeniden koşuda aynı mı (ara sıra kırmızı — ders 20: yeniden deneyip yeşil sayma, nedenini yaz).
7. KAYNAK TARAYICILAR (ders 58): `test/lisans-servisi-izolasyonu.test.mjs test/platform-tasinabilirlik.test.mjs test/yazim-duzeni.test.mjs test/ci-kapi-listesi.test.mjs test/kanit-araci.test.mjs` sınama ağacında iki TZ (tam testte UTC'si de var; yine ayrı kaydı olsun). Üç turun 'CI LİSTESİNE EKLENECEK' bölümlerini oku: yeni senaryo / test CI listesine girmemişse ci-kapi-listesi testinin ne dediğini yaz (ekleme YAPMA — ana oturumun işi).
8. (zaman kalırsa) DEVİRSİZ EŞDEĞERLİK: TUR 8 §15'in betiği ve yöntemiyle, sınama ağacı ↔ {CALISMA}; veri ana oturumun `{SP}/ana-kabul` altındaki temiz-100k verisinin KOPYASI (/dev/shm'de, kopyala-kullan-TAM yoluyla sil; aslına YAZMA). Bu bir HIZ ölçümü DEĞİLDİR — yalnız sayıların aynılığı.

## Bulgu çıkarsa
- Bir sonuç raporla FARKLI ise: iki kez yeniden üret, ham çıktıyı sakla, kök nedeni yaz (ders 6) — 'sınır' / 'ara sıra' deme. DÜZELTME YAPMA (ürün kodu / test YAZILMAZ); düzeltme devir yerinin sonraki turuna gider. Ana oturumun hemen bilmesi gereken YÜKSEK bulgu (para / defter sayısı yanlış, veri kaybı, göç bozulması) varsa raporun EN BAŞINA yaz ve o ana kadarki her şeyi commit + yedek dalı.
- Para / defter kuralı yorumu gerekiyorsa karar VERME — 'KULLANICIYA SORULMALI' (iki seçenek + öneri).

{kurallar(AD, kod=False)}

## Rapor (son iletin; Türkçe) — `{DEVAM}/{AD}-rapor.md` (adım adım yazılır, her bölüm hemen commit + yedek dalı)
EN BAŞTA üç-beş cümlelik sonuç (kaç iddia AYNI, kaç FARKLI, YÜKSEK bulgu var mı); her iş için tablo: iddia (rapor + bölüm) | senin komutun | iki TZ sayıları | çıkış | AYNI / FARKLI; tam test parça tablosu + toplam + her kırmızının tablosu; yaşayan mutantlar; komşu listesi (raporlarınkinden FAZLA / EKSİK olanlar); kanıt yolu `{KANIT}/` (ham kanit.mjs kayıtları + konsol çıktıları — hepsi depoda, ayrı 'Kanıt:' commit'iyle); DENENMEYEN (adıyla, nedeniyle); DOĞRULANMADI; kopyaların listesi ve sildiklerin (TAM yol); yedek dalının son commit'i (`git ls-remote origin claude/ajan-252-{AD}`); ana oturumun yeniden koşması için EN KISA parça önerisi (hangi kayıt, hangi komut).
İŞ BİTİNCE: `/dev/shm/{AD}-tmp` ve eski / mutasyon kopyalarını TAM yollarıyla sil (`git -C {ANA} worktree remove --force <tam yol>` + `git -C {ANA} worktree prune`); SINAMA AĞACI `/dev/shm/{AD}-sin` KALIR (ana oturum oradan okur / yeniden koşar).

## Kullanım
Haftalık kullanım sınırı dar: gereksiz dosya okuma, uzun çıktı, tekrar eden sorgu YOK; raporları bölüm bölüm oku; koşu çıktısının yalnız son satırlarını / özet satırlarını oku (ham çıktı dosyada durur). Kendi arka plan işin sürerken rapor vermeden BİTİRME.
"""

open(os.path.join(_bu, f"{AD}-istem.txt"), "w", encoding="utf-8").write(metin)
print(f"{AD}-istem.txt yazıldı, {len(metin)} karakter")
