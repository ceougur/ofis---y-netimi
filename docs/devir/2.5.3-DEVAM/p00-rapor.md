# P00 — Belge yolları, kanıt aracı ve test altyapısı — RAPOR

ANA YANIT HAZIR: 3f51c9e79 (04:40 UTC) — madde 1, 2, 3, 7. SON HÂL: 33826a443 (04:59 UTC) — yedi maddenin hepsi YAPILDI.

SÜREN KOŞU: yok.

Ortam (son okuma): yük 2,21 / 4 çekirdek, bellek boş 14 GB (kullanılabilir), disk boş 30 GB.

Program kodu (`server/**`, `client/**`, `package.json`, göçler) DEĞİŞMEDİ. `tools/kanit.mjs`'in çıktı biçimi ve çıkış kodları aynı; yalnız madde 2 ve 3'ün hükmü değişti.

## Gözlenebilir davranış değişiklikleri (önce → sonra)
1. Sürüm iş listesi belge sayılır: önce yalnız adı açıkça yazılmış sürümler (2.3.0 … 2.5.2); `docs/2.5.3-IS-LISTESI.md` ve sonraki sürümlerinkiler CI'yi koşturuyordu → sonra `docs/<rakamla başlayan>-IS-LISTESI.md` ve `-IS-LISTESI-KAYIT.md` belge (ci.yml paths-ignore ve `kanit.mjs` aynı desen). `docs/2.5.3-IS-LISTESI-ESKI.md`, `docs/kanit/...`, `docs/IS-LISTESI.md` belge SAYILMAZ.
2. `kanit.mjs ci <sha>` (yalnız belge commit'i): önce en çok 30 ata, 31. ardışık belge commit'inde koşu "yok" → BELİRSİZ → sonra 500 ataya kadar arar; sınıra varırsa BELİRSİZ ve neden "yalnız belge değişen 500 ardışık commit'te koşusu olan ata bulunamadı (ata arama sınırı 500)".
3. `kanit.mjs kos`: önce atlanan describe grubu sayılmıyordu (`0 atlanan`, GEÇTİ) → sonra grup atlaması "atlanan"a eklenir ve hüküm BELİRSİZ ("N test grubu (describe) atlandı — içindeki testler koşmadı ve toplama girmedi"); çıkış kodu BELİRSİZ'in mevcut kodu (1). Gerçek örnek: git'siz kopyada 5 dosya eski araçla "GEÇTİ · 73/73 … 0 atlanan", yeni araçla "BELİRSİZ … 73/73 … 2 atlanan"; etiketli worktree'de "GEÇTİ · 75/75".
4. Test sunucusunun geçici klasörü (`destekofis-test-…`): önce `app.close()` ile kapatan / kapatmadan biten süreçte kalıyordu → sonra süreç sonunda silinir. `HOF_TEST_KLASOR_BIRAK=basarisiz` (çıkış ≠ 0 ise) ya da `=hep` bırakır ve yolu yazar; silinemeyen (kilitli) klasör uyarıyla kalır, test düşmez. Örnek küme: eski kod 16 klasör bıraktı, yeni 0.
5. Yeni araç `tools/komsu-listesi.mjs`: aday dosya ve/veya `git grep` deseninden YALNIZ var olan `test/**/*.test.mjs` listesi; elenenler nedeniyle. 10.12 aday listesinde eski süzgeç 26 test dışı yol alıyordu, yeni 0.
6. `test/ci-kapi-listesi.test.mjs`: iş akışındaki `npm run X`'in package.json'da, betiğin gösterdiği dosyanın diskte, her arayüz senaryosu betiğinin ci.yml'de ya da açık CI DIŞI listesinde olması denetlenir (adım + kapı adı birlikte silinince de düşer).
7. Yayın kapısı (`releaseGate`) ve YAPIM AŞAMASI kapısı git'i `GIT_DIR`, `GIT_WORK_TREE`, `GIT_INDEX_FILE`, `GIT_COMMON_DIR`, `GIT_OBJECT_DIRECTORY`, `GIT_ALTERNATE_OBJECT_DIRECTORIES`, `GIT_NAMESPACE` olmadan koşar: önce dışarıdan gelen `GIT_DIR` kapıyı başka depoya baktırıyordu (başka HEAD + "YAPIM AŞAMASI listesi commit'ten okunamadı") → sonra aracın kendi deposu. `kos`'un koştuğu komutun ortamı DEĞİŞMEDİ.

## Değişen dosyalar
- `tools/kanit.mjs` (madde 1, 2, 3, 7)
- `.github/workflows/ci.yml` (yalnız paths-ignore; `yaml.safe_load` geçti — ders 49)
- `tools/komsu-listesi.mjs` (YENİ, madde 5)
- `test/helpers.mjs` (madde 4)
- `test/kanit-araci.test.mjs` (madde 1), `test/kanit-araci-253.test.mjs` (YENİ, 11 test; madde 2, 3, 7)
- `test/test-gecici-klasor-253.test.mjs` (YENİ, 8 test; madde 4), `test/komsu-listesi-253.test.mjs` (YENİ, 4 test; madde 5), `test/ci-kapi-listesi.test.mjs` (+3 test; madde 6)
- Kanıt: `docs/kanit/2026-12-12/p00-*`

## Madde tablosu
| Madde | B satırı | Yapılan | Test | Durum |
|---|---|---|---|---|
| 1 | BAŞ MİMAR KARARI 12.12 | iş listesi deseni (kanit.mjs `BELGE_YOLLARI` + `belgeDeseni`, ci.yml paths-ignore); okuyan test / araç yok (git grep aşağıda) | kanit-araci: liste aynılığı, 2.5.3 / 2.6.0 / 2.10.12 doğru, YANLIŞ dosya kapsanmaz, desen alt kümesi | YAPILDI |
| 2 | B 234 | ata araması sınırsız döngü + üst sınır 500 (`ATA_SINIRI`), sınırda BELİRSİZ + neden | kanit-araci-253 B 234 (4 test) | YAPILDI |
| 3 | B 265 | TAP `# SKIP` + `type: 'suite'` ve spec `﹣` satırları (yalnız son özet bölümü) → `atlanan_grup`; hüküm BELİRSİZ | kanit-araci-253 B 265 (5 test, biri gerçek `kos` çocuğu) + gerçek 75 → 73 örneği | YAPILDI |
| 4 | B 195 | helpers süreç sonu temizliği, bırakma seçeneği, kilitte uyarı (removeTestDir'in Windows yeniden denemesi; süreç sonunda kısa deneme 3 × artan 100 ms) | test-gecici-klasor-253 (8) + test-temizlik-243 (3) | YAPILDI |
| 5 | B 218 | `tools/komsu-listesi.mjs` yalnız var olan `*.test.mjs` | komsu-listesi-253 (4) + gerçek 587'lik aday listesi | YAPILDI |
| 6 | B 182 (a) / B 190 (a) | betik + dosya varlığı; arayüz senaryosu ci.yml'de ya da CI DIŞI listesinde | ci-kapi-listesi (+3) + kurgu ağaçta 3 kırmızı | YAPILDI |
| 7 | B 139 / 2.5.1 plan §5 | AÇIKTI (kapı `process.env`'i aynen geçiriyordu) → `temizGitOrtami`, `gitIn(…, { temizOrtam: true })` | kanit-araci-253 B 139 (2, biri gerçek çocuk süreç) | YAPILDI |

Madde 1 git grep (iş listelerini okuyan test / araç YOK): `git grep -n -E "IS-LISTESI" -- test tools server client scripts package.json .github` — eşleşmelerin hepsi yorum, kâhin üst veri dizgisi ("kaynak" alanı) ya da ci.yml / kanit.mjs listeleri; `git grep -n -E "IS-LISTESI" -- test tools server client scripts package.json | grep -iE "readFileSync|existsSync|open\("` boş. Desen ayrıca `docs/2.2.0-IS-LISTESI.md` ve `docs/2.4.0-IS-LISTESI.md`'yi de kapsar (okuyan yok).

## Yeni / değişen testler — eski kodda kırmızı (NEDENİ) ve yeni kodda yeşil (iki TZ)
Eski kod: `git worktree add --detach /root/destek-ortam/p00/eski-taban t253-taban`; içine yalnız YENİ test dosyaları kopyalandı.

| Test | Eski kod (UTC ve Europe/Istanbul) | Yeni kod (iki TZ) | Kanıt |
|---|---|---|---|
| kanit-araci + kanit-araci-253 | 51/63, 12 başarısız: B 234 "bu commit için CI koşusu yok" / KIRMIZI yerine BELİRSİZ / `ATA_SINIRI` tanımsız; B 265 `atlanan_grup` yok, hüküm GEÇTİ, gerçek `kos` "GEÇTİ · 1/1 … 0 atlanan"; B 139 başka deponun HEAD'i + "YAPIM AŞAMASI listesi commit'ten okunamadı"; madde 1 2.5.3 belge değil, `belgeDeseni` yok | 63/63 | p00-kanit-{eski,yeni}-{UTC,Europe-Istanbul} |
| B 265 gerçek örnek (ud4586b/c/d/e + tyk-birlesik8-ekranlar-250) | git'siz kopyada eski araç GEÇTİ "73/73 … 0 atlanan" | yeni araç BELİRSİZ "2 test grubu atlandı … 73/73 … 2 atlanan"; worktree'de GEÇTİ 75/75 | p00-b265-* |
| test-gecici-klasor-253 + test-temizlik-243 | 5/11, 6 başarısız: "klasör kaldı: …/destekofis-test-…", çıkış 1'de klasör duruyor, `basarisiz` uyarısı yok, kilitte uyarı yok, `cleanupTestDirs` yok | 11/11 (son hâl 1e7c9f8cb ile yeniden) | p00-b195-eski-*, p00-b195-yeni2-* |
| komsu-listesi-253 | 0/1: `ERR_MODULE_NOT_FOUND tools/komsu-listesi.mjs` (araç yeni; bu kırmızı TEK BAŞINA kanıt sayılmaz — ders 38). Davranış kırmızısı: 10.12'nin gerçek süzgeci (`grep -E '^test/.*\.mjs$'`) 587 aday → 26 test dışı yol | 4/4; aynı 587 aday → 560 yol, test dışı 0, elenen 27 (26 test değil + 1 bu ağaçta dosya yok) | p00-b218-* |
| ci-kapi-listesi | kurgu ağaçta (t253-taban kopyası) eski test 3 kurguda da YEŞİL (4/4) | yeni test 3 kurguda KIRMIZI, doğru iletiyle (aşağıda); kurgusuz ağaçta 7/7; yeni kodda iki TZ 7/7 | p00-b182-kurgu.konsol, p00-b182-yeni-* |

ci-kapi-listesi kurguları: K1 ci.yml'den `e2e-senaryo-219` adımı + `--beklenen`'deki adı birlikte silindi → "arayüz senaryosu ne ci.yml'de koşuyor ne CI DIŞI listesinde … 'test:senaryo-219'"; K2 package.json'dan `test:senaryo-220-yedek` silindi → "iş akışı package.json'da olmayan betiği koşuyor … ci.yml: npm run test:senaryo-220-yedek"; K3 `test/e2e/senaryo-219.mjs` silindi → "betiğin gösterdiği dosya yok … test:senaryo-219: test/e2e/senaryo-219.mjs". Kurgular yalnız ayrı kopyada (`/root/destek-ortam/p00/kurgu-ci`) yapıldı.

Dar test (ders 58; kaynak tarayıcılar + değişen alan): lisans-servisi-izolasyonu, platform-tasinabilirlik, yazim-duzeni, ci-kapi-listesi, kanit-araci, kanit-araci-253, komsu-listesi-253, test-gecici-klasor-253, test-temizlik-243, yapim-asamasi-kapisi → UTC 117/117, Europe/Istanbul 117/117 (e19e6420c; p00-dar-*). Sonraki iki commit (0ee826c37 elenme nedeni adı, 1e7c9f8cb süreç sonu kısa deneme) yalnız kendi testleriyle iki TZ yeniden koşuldu (4/4, 11/11).

## Kabul sayıları
- B 265: 75 → 73 (git'siz kopya), atlanan 0 → 2, hüküm GEÇTİ → BELİRSİZ.
- B 195: örnek küme (app.close() ile kapatan 7 dosya, 94 test): eski 16 klasör (76K), yeni 0; iki koşu da 94/94 GEÇTİ (p00-b195-ornek-*). Bu işin başında (04:41–04:46, B 195'ten önce, eski helpers ile) koşulan B 265 örnekleri kendi TMPDIR'imde 68 klasör bıraktı; değişiklikten sonraki dar test yeni klasör bırakmadı.
- B 218: 587 aday → eski süzgeç 587 yol / 26 test dışı; yeni 560 / 0. Deponun kendisinde `--desen 'helpers\.mjs'`: 476 test dosyası, 229 elendi (205 `.mjs` ama test değil, 24 `.mjs` değil).
- B 234: 31 belge commit'i → hüküm sha(32)'den (YEŞİL); 300'lük zincir → 301'den; sınır 5 → BELİRSİZ, gh çağrısı 6.

## DERS 59 TABLOSU
| Test | Beklenen | Ayırt ettiği yanlış yollar |
|---|---|---|
| B 234 31 belge commit'i | YEŞİL, kaynak sha(32) | 30 adım sınırı (BELİRSİZ verir), en yakın yerine daha eski KIRMIZI atayı okuyan (KIRMIZI verir) |
| B 234 sınır 5 / 6 | 5 → BELİRSİZ + "arama sınırı" nedeni, gh 6 kez; 6 → YEŞİL | bir eksik / bir fazla adım sayan, nedeni yazmayan, sınırı sessizce yok sayan |
| B 234 kod commit'i koşusuz | BELİRSİZ, neden "arama sınırı" İÇERMEZ | kod commit'inde de ataya giden |
| B 265 TAP / spec | atlanan 2 (1 test + 1 grup), atlanan_grup 1, BELİRSİZ | grup satırını saymayan, iki koşulu çıktıda ilk özeti okuyan, test atlamasını grup sayan (grupsuz örnek GEÇTİ "1 atlanan/todo") |
| B 265 gerçek `kos` | çıkış 1, "BELİRSİZ (1 test grubu…", "1/1 geçti … 1 atlanan" | yalnız birim fonksiyonu düzeltip `kos` yolunu unutan |
| B 139 çocuk süreç | `{ seen: kendi HEAD'i, yapim: [] }` | kapının git'ine `process.env`'i aynen geçiren; yalnız GIT_DIR'i silip GIT_WORK_TREE / GIT_INDEX_FILE'ı bırakan |
| Madde 1 yanlış dosya | `-ESKI`, `docs/kanit`, sürümsüz, küçük harf, `.bak`, `docs/devir` dışı → belge DEĞİL | `docs/*IS-LISTESI*` gibi geniş desen, sonda `*` olan desen |
| B 195 | klasör 0 (close, app.close, çıkış 1), `basarisiz`'da başarısızda kalır başarılıda silinir, `hep` kalır, kilitte çıkış 0 | yalnız close() yolunu silen, temizlik hatasıyla testi düşüren, bırakma seçeneğini her durumda uygulayan |
| B 218 | liste tam olarak 2 yol; 9 elenen tam nedenleriyle | `^test/.*\.mjs$` (helpers / sürücü girer), yalnız sonek (docs / tools girer), varlık denetlemeyen, CRLF / ters bölü bozan, boş listeyi başarı sayan (çıkış 2) |
| ci-kapi-listesi K1–K3 | her kurgu kendi iletisiyle kırmızı | yalnız ad listelerini karşılaştıran (eski test — üçünde de yeşil) |

## Mutant tablosu
Para çekirdeğine dokunulmadı; mutasyon koşusu yapılmadı. Kurgu kırmızıları (K1–K3) ve eski kod kırmızıları mutant yerine geçer.

## KOMŞU LİSTESİ (koşulmadı — ana oturuma)
- `test/helpers.mjs` (madde 4): `node tools/komsu-listesi.mjs --desen 'helpers\.mjs'` → 476 test dosyası (`docs/kanit/2026-12-12/p00-komsu-helpers.txt`). Pratikte bütün birim testleri; tam `npm test` ile karşılanır. Ayrıca startTestServer kullanan e2e'ler (test/e2e/senaryo-is-akisi-248, senaryo-mobil-iphone-248, senaryo-mobil-ozet-247, senaryo-mobil-yazma-247, senaryo-tarih-248, senaryo-whatsapp-ayar-248) ve kâhin sürücüleri (`npm run test:kahin-cari`, `test:kahin-defter`, `test:kahin-tutar`, `test:kahin-mobil-yazma`, `test:surucu-muhasebe`). Çocuk süreçte startTestServer açanlar (test/fixtures/donma-isci.mjs, wa-surec-cocuk.mjs, test/t6-248/cocuk.mjs, devir-hiz-hazirlik.mjs) veri klasörünü kendileri verir; silinen yalnız helpers'ın açtığı kök — gözden geçirildi, koşulmadı.
- `tools/kanit.mjs` (madde 1, 2, 3, 7): `node tools/komsu-listesi.mjs --desen 'kanit\.mjs|kanit-araci|tools/release\.mjs|releaseGate|yapimAsamasiGate'` → test/bagimsiz/whatsapp-248/sahte-meta/sunucu.test.mjs, test/ci-kapi-listesi.test.mjs, test/edm-gercek-duzenek.test.mjs, test/kanit-araci-253.test.mjs, test/kanit-araci.test.mjs, test/yapim-asamasi-kapisi.test.mjs (`p00-komsu-kanit.txt`). Kullanan araç / iş akışı: `git grep -l -E "kanit\.mjs" -- tools .github .claude` → .claude/settings.json (Stop kancası), ci.yml, release.yml, uzun-dogrulama.yml, windows.yml, tools/release.mjs, tools/edm-gercek.mjs, tools/kapama-tek-gecis-esdegerlik.mjs, tools/m30-goc.mjs.
- Madde 3'ün CI etkisi okundu: master koşusu 48888121099 (bad65977a) Linux Node 22 işi TAP'ta `# SKIP` 0, `type: 'suite'` atlaması 0; Windows Node 24 işi spec'te `﹣` 0 → grup sayımı CI kapısını bugün kırmızıya çevirmez (grup atlamaları yalnız etiket / fikstür koşullu; CI etiketleri çeker).

## Ekran görüntüsü
Yok (arayüz değişmedi).

## KULLANICIYA SORULMALI
Yok.

## BAŞ MİMAR KARARI GEREKİYOR
- (bilgi) Ata arama üst sınırı 500 seçildi ("sınırsız + makul üst sınır"): her adım bir `git` + bir `gh api` sorgusu; "sayfalama" ayrı bir liste sorgusu olarak değil, adım adım ilerleyen döngü olarak yapıldı (liste tutulmaz, sorgu sayısı sınırla bağlı). Değiştirilecekse tek sabit (`ATA_SINIRI`).
- (bilgi) Yeni ortam değişkeni `HOF_TEST_KLASOR_BIRAK` (`basarisiz` / `hep`): CLAUDE.md'ye değil, iş listesine bir satır yazılması baş mimarın kararı.

## SONRAKİ SÜRÜME
- Komşu listesi üreticisini ana oturumun birleşik koşu betiklerine (`kos-birlesik.sh` türü; depo dışında, yedek dalında) bağlamak.
- `HOF_TEST_KLASOR_BIRAK`'ı kâhin sürücülerinin hata iletisine yazdırmak (test/bagimsiz/** bu pakette yazılamaz).
- `tools/komsu-listesi.mjs` için `--haric` (bilinen ağır dosyaları ayırma) seçeneği.

## DOĞRULANMADI
- Windows: B 195'in süreç sonu silmesi ve kilitli dosya yolu yalnız Linux'ta denendi (açık dosya Linux'ta silmeyi engellemez; test "silindi ya da uyarı" diye iki sonucu da kabul eder). Ders 48: CI Windows'ta görülmeli — yedek dalı CI koşturmaz; ana oturum çalışma dalına alınca Windows işini okumalı.
- Madde 3'ün spec biçimi (Windows) yalnız elle yazılmış örnek çıktı ve CI günlüğünün okunmasıyla denendi; gerçek Windows'ta grup atlamalı koşu görülmedi.
- Tam `npm test`, e2e yığını, kâhin karşılaştırması: ajana verilmedi.

## DENENMEYEN
- İkinci TZ'de geniş koşu, tohum / mutabakat, hız ölçümü, gerçek veri (görev gereği ajana verilmedi).
- 500'lük gerçek ata zinciri (yalnız sahte gh / git ile 300'lük zincir).

## CI listesine eklenecek
Yok (yeni e2e yok; yeni birim testleri `npm test`'in `test/**/*.test.mjs` deseniyle zaten koşar). CI DIŞI arayüz listesi `test/ci-kapi-listesi.test.mjs` içinde 13 ad: test:senaryo, test:senaryo-rapor, test:senaryo-taslak, test:senaryo-210 … 218, test:senaryo-whatsapp.

## Kılavuz metni önerisi
Yok (araç / test altyapısı; kullanıcıya görünmez).

## Commit listesi (t253-taban..HEAD)
6de6ce7dc çekirdek (madde 1, 2, 3, 7) · a42b6380a B 139 testi · 3f51c9e79 Kanıt · aa8ed501f rapor taslağı · 27835eac0 Kanıt B 265 · 3a219c0cd B 195 · b12c283d8 Kanıt B 195 · c23975a3a B 218 · b0ab2c565 Kanıt B 218 · 170bfa54c B 182 / 190 · e19e6420c Kanıt B 182 / 190 · 0ee826c37 B 218 neden adı · b53b93420 Kanıt dar test + komşu · 1e7c9f8cb B 195 süreç sonu kısa deneme · 33826a443 Kanıt B 195 · (bu rapor)

## Ana oturumun yeniden koşacağı komutlar
```
# yeni kod (iki TZ) — beklenen 117/117
TZ=UTC HUKUK_LICENSE_URL=http://127.0.0.1:9 node tools/kanit.mjs kos p00-dar-UTC -- node --test test/lisans-servisi-izolasyonu.test.mjs test/platform-tasinabilirlik.test.mjs test/yazim-duzeni.test.mjs test/ci-kapi-listesi.test.mjs test/kanit-araci.test.mjs test/kanit-araci-253.test.mjs test/komsu-listesi-253.test.mjs test/test-gecici-klasor-253.test.mjs test/test-temizlik-243.test.mjs test/yapim-asamasi-kapisi.test.mjs
# (aynısı TZ=Europe/Istanbul)
# eski kod kırmızısı: git worktree add --detach <yol> t253-taban; yeni test dosyalarını kopyala (kanit-araci.test.mjs → kanit-araci-yeni.test.mjs)
#   kanit-araci-yeni + kanit-araci-253 → 51/63 (12 başarısız); test-gecici-klasor-253 + test-temizlik-243 → 5/11
# B 182 / 190 kurgu: docs/kanit/2026-12-12/p00-b182-kurgu.konsol'daki K1–K3
# B 218 gerçek aday: git show origin/claude/ajan-252-ana:yedek-ana/d2/birlesik/komsu-aday.txt > a.txt
#   grep -E '^test/.*\.mjs$' a.txt | grep -cv '\.test\.mjs$'      # 26
#   node tools/komsu-listesi.mjs --aday a.txt | grep -cv '\.test\.mjs$'   # 0
# ders 49: python3 -I -c "import yaml,sys; yaml.safe_load(open(sys.argv[1]))" .github/workflows/ci.yml
# komşu: tam npm test (helpers.mjs) + kâhin sürücüleri + CI Windows (B 195)
```
