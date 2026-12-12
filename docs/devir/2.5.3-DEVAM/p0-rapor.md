ANA YANIT HAZIR: 3b0b4517f (04:44 UTC, 12.12.2026; yedek dalı claude/ajan-253-p0; düzeltme c4a700e15, test 685664932, kanıt 3b0b4517f)

# P0 — Dönem Kilidi hızı (B 268 + B 159 iskeleti) — RAPOR

SÜREN KOŞU: yok (bütün koşular bitti; ham çıktılar docs/kanit/2026-12-12/p0-*).
Ortam (rapor anı): yük 1,7 / 4 çekirdek, bellek kullanılabilir 14 GB, disk boş 29 GB.

## Değişen gözlenebilir davranış (önce → sonra)
- Dönem Kilidi'ni değiştirme (Ana Defter → Dönem Kilidi; fiş kapanışıyla kilit yolu da aynı işlevden geçer): 2.5.2 kilit altında yazılmış (işaretli) iadesi olan
  BÜTÜN taksitli faturaların kartını her değişimde yeniden kuruyordu; 2.5.3 YALNIZ iadelerinden birinin "kural içi" durumu bu değişimle değişen faturaların
  kartını kurar (+ kural içinde kalıp kendi kesim kalemi taşıyan iadeler + aynı caride, kartı yazılan faturadan SONRA gelen adaylar).
  Testteki 6 adayla: 31.12 → 30.11: 6 → 5 kart; 30.11 → 10.12: 6 → 4; kilit kaldır: 6 → 5; yeniden 31.12: 6 → 6; aynı gün (31.12 → 31.12): 6 → 0.
  Tohumlu rastgele 3 × 300 işlem: tohum 253'te toplam yeniden kurma 470 → 147.
- Açılış: kilit ve iade girdileri değişmediyse 2.5.2 bütün adayları kuruyordu; 2.5.3 hiçbir kartı kurmaz (tek SQL ile işaretli iadeleri okur, işareti karşılaştırır).
  Program kapalıyken kilit değiştiyse (eski sürüm, devir, yarıda kesilme) yalnız kurala girişi değişenler kurulur (testte 6 aday → 5).
- Para sonucu DEĞİŞMEZ: her adımda artımlı sonuç = baştan kurma (aynı veri tabanında `full: true`) ve 2.5.2'nin GERÇEK kodu (t253-taban, ayrı kopya) ile ad ad aynı.
- Ekranda görünen hiçbir sayı / metin değişmez; ekran değişikliği yok. Hız ölçümü ana oturumda (BM-HIZ-K8-1 / olc-k8).
- YENİ AYAR ANAHTARI: `invoices.relockBond` (settings tablosu; JSON {v:1, chain}) kart kurmayla AYNI veri tabanı işleminde yazılır; göç YOK; yedekle birlikte
  taşınır. → Şema kapısı (sema-kapisi-bs7) ve geri yükleme testleri KOMŞUDUR (ana oturum koşar).
- Tanılama: açılış onarımı bilgisi (`ownCardRelock`) artık `{touched, rebuilt, candidates, mode: "tam" | "artimli" | "yok"}` taşır (önce yalnız touched).

## Değişen dosyalar
- server/routes/invoices.mjs — relockOwnCards artımlı; yeni yardımcılar relockStored / relockPick / bondChainOf / bondOfChain; `full` ve `previous` seçenekleri.
- server/routes/ledger.mjs — relockCards değişimden ÖNCEKİ kilit gününü (`previous`) geçirir.
- server/app.mjs — DEĞİŞMEDİ (açılış çağrısı aynı; işaret yoksa / bozuksa baştan kurma yolu).
- test/p0-kilit-artimli-253.test.mjs — YENİ (4 test).
- docs/kanit/2026-12-12/p0-* — kanıtlar; bu rapor.

## Tasarım ve karmaşıklık (ders 47)
- Gözlem (koddan): kartın hedefi = kapanış durumu (lib/invoice-settle settleInvoices kilidi OKUMAZ) + kilit altında tutulan iade payı (yalnız işaretli iadelerin
  "kural içi" kümesine bağlı). Kilidin karta etkisi YALNIZ kural içi kümeler üzerinden → kural içi durumu değişmeyen faturanın kartı aynı kalır.
- Kalıcı işaret `invoices.relockBond` = son kart kurmanın dayandığı etkin kilit zinciri. Kilit değişiminde seçilen küme: saklanan zincirde (ve değişimden önceki
  zincirde) kural içi olup yeni zincirde olmayan ya da tersi iadelerin faturaları; kural içinde kalıp `ownCutItems` taşıyanlar (2.5.2 her kurmada bunları geri
  koyup yeniden kesiyordu — aynı davranış korunur); kartı yazılan faturanın carisinde rowid sırasıyla sonraki adaylar ("kirli cari"; 2.5.2'nin sıralı kurma
  etkisini korumak için tutucu). İşaret yok / okunamıyor / `full: true` → 2.5.2'nin yolu (bütün adaylar).
- Maliyet: seçim TEK SQL (işaretli iadeler ⨝ asıl fatura; M iade için O(M · zincir uzunluğu)), öğe başına okuma yok; kurma O(değişen kart). Açılışta değişmemiş
  kilitte kart kurulmaz, yazım yok (işaret değişmemişse yazılmaz). Atomik yazım bölünmez; işaret aynı işlemin sonunda yazılır (olay döngüsüne sıra verilmez).
- Yarıda kesilme: işaret kurmayla aynı işlemde → işlem düşerse ne kart ne işaret yazılır (PUT yolunda kilit de yazılmaz); kilit başka yoldan yazılıp kurma düştüyse
  açılışta saklanan zincir ≠ etkin zincir → yalnız etkilenenler kurulur (test 2).
- Kilit yazıp kart kurmayı çağırmayan yollar (devir uygula / geri al, şirket sıfırlama / devir tabanı): işaret eski zinciri gösterdiği için açılışta ya da sonraki
  kilit değişiminde fark kurulur (bir ince durum DOĞRULANMADI'da).

## Madde tablosu
| B satırı | Yapılan | Test | Durum |
|---|---|---|---|
| B 268 kilit değişiminde yalnız değişen kart | relockPick + kirli cari; ledger `previous` | p0 (1), ud4586d/e | YAPILDI; yeni kodda yeşil, eski kodda sayaçla kırmızı |
| B 268 açılışta değişmemiş kilitte kurma yok | relockBond işareti | p0 (1) açılış 0 / kapalıyken değişen 5; ud4586d/e açılış | YAPILDI |
| B 268 uç: yarıda kesilme | işaret aynı işlemde | p0 (2) | YAPILDI |
| B 268 uç: iki kullanıcı aynı anda, kilitliyken iade iptali, yedekten geri yükleme | — | p0 (3) | YAPILDI |
| B 268 uç: aynı gün, eski güne dönüş, iki iadeli fatura, kilit günüyle aynı günlü fatura | — | p0 (1) | YAPILDI |
| B 268 uç: 2.5.1 dosyası (işaretli iade 0) | aday yok → yalnız işaret | gerçek v2.5.1 dosyasıyla koşulmadı | DOĞRULANMADI |
| B 159 iskeleti (tohumlu rastgele eşdeğerlik) | her adımdan sonra artımlı = baştan; ilk tohum 2.5.2 koduyla | p0 (4): 3 × 150 varsayılan, 3 × 300 ayrıca | YAPILDI |

## Yeni testler: eski kodda kırmızı NEDENİ, yeni kodda yeşil
- Eski kod: t253-taban (2b3282a3a) ayrı worktree'de (ders 23); yalnız yeni test dosyası kopyalandı (ders 51).
  - p0-eski-kirmizi-utc (test 1–3, 0/3): (1) para karşılaştırması GEÇTİ, sonra sayaç: yeniden kurulan `[A,B,C,G1,G2,S]` ≠ beklenen `[B,C,G1,G2,S]` (31.12 → 30.11);
    (2) `undefined !== 5` (2.5.2 açılış tanılamasında `rebuilt` yok, bütün adayları kurar); (3) `undefined !== 0` (geri yüklemeden sonraki açılış). Neden =
    sayaç / artımlı davranış yok (para farkı DEĞİL) — beklenen neden. Kanıt docs/kanit/2026-12-12/p0-eski-kirmizi-utc.log.
  - p0-eski-tam-utc (tam dosya, 1/4): test 4 (rastgele eşdeğerlik — para) eski kodda da yeşil (beklenen: kâhin 2.5.2'nin kendisi); 1–3 sayaçla kırmızı.
  - Eski kod tanılaması: her kilit değişiminde 6/6 kart; kapalıyken değişen kilitte açılış 5 dokunuş.
- Yeni kod: p0-yeni-utc / p0-yeni-ist (p0 + ud4586d + ud4586e): 23/23 GEÇTİ (UTC, Europe/Istanbul). p0-tam-utc / p0-tam-ist (tam dosya 3 × 150): 4/4 iki TZ.
- Kaynak tarayıcılar (ders 58): p0-tarayicilar 73/73 GEÇTİ.

## Kabul sayıları
- (1) 6 aday A, B, C, G1, G2, S; N iadesiz, E işaretsiz iade. Yeniden kurulan: 31.12→30.11: 5 {B,C,G1,G2,S}; →10.12: 4 {B,G1,G2,S}; →kaldır: 5 {A,B,G1,G2,S};
  →31.12: 6; 31.12→31.12: 0; açılış (değişmemiş): 0; kapalıyken 30.11'e değişen kilitle açılış: 5; yeniden açılış: 0. Her adımda baştan kurma veri tabanını
  DEĞİŞTİRMEZ; 2.5.2 kodunun aynı adımlardaki fatura / cari durumu ad ad aynı.
- (2) kesilen PUT → durum ≥ 400; kilit, işaret, kart, iade yazılmadı; doğrudan kilit + kesilen kurma → hiçbir şey yazılmadı; açılış 5 kart, kâhinle aynı.
- (3) aynı anda kilit + iade + iade iptali sonrası artımlı = baştan; yedek → kilit kaldır → geri yükle → açılış 0 kart, ham veri yedekle aynı.
- (4) tohum 253 / 2531 / 25302 × 150: yeniden kurma 28 / 39 / 42 (eski kod tohum 253: 89); 3 × 300: 147 / 210 / 252 (eski 253: 470); her adımda baştan kurma
  hiçbir şey değiştirmedi; tohum 253 sonu 2.5.2 koduyla istek durum dağılımı + fatura / cari ad ad aynı (docs/kanit/2026-12-12/p0-rastgele-3x300-utc.txt).

## DERS 59 TABLOSU
| Test · adım | Beklenen | Ayırt ettiği yanlış yollar | Ayırt edemediği / neden |
|---|---|---|---|
| (1) 31.12→30.11 (geri) | {B,C,G1,G2,S} = 5 | yalnız kurala GİRENİ seçmek (mutant a); bütün adayları kurmak (2.5.2: 6); kural içinde kalan kesimsiz A'yı seçmek | — |
| (1) 30.11→10.12 (S kilit günüyle aynı gün) | {B,G1,G2,S} = 4 | sınırda `<` (mutant c1); kural dışı kalan C'yi seçmek; kirli cari yok (G2 eksik — mutant c2) | c2 yalnız sayaçla: bu veride G1 ve G2 kartları bağımsız, para farkı üreten veri bulunamadı |
| (1) kaldır | {A,B,G1,G2,S} = 5 | boş kilidi "değişmedi" saymak; C'yi seçmek | — |
| (1) aynı gün | 0 | işareti karşılaştırmadan kurmak | — |
| (1) açılış değişmemiş / kapalıyken değişen | 0 / 5 | açılışta hiç bakmamak (mutant b); açılışta hep kurmak (2.5.2) | — |
| (1) E (işaretsiz iade, kilitten önce) | hiç seçilmez | işaretsiz iadeyi aday saymak | — |
| (1) B (iki iade 10.01, 12.01) | her değişimde seçilir | bir faturada yalnız ilk iadeye bakmak | iki iadenin aynı anda karşıt yöne geçtiği veri yok |
| (2) yarıda kesilme | 0 yazım; açılış 5 | işareti kurmadan ÖNCE / ayrı işlemde yazmak (mutant d); kesilen değişimin açılışta atlanması | — |
| (3) geri yükleme | açılış 0, ham = yedek | işareti dosya dışında tutmak (yedekle dönmez) | — |
| (4) rastgele | her adım artımlı = baştan | seçimde para farkı doğuran her eksik (a, c1 adım 42) | para farkı doğurmayan eksik seçim (c2 gibi) sayaçsız yakalanmaz |

## Mutant tablosu (ayrı kopya /root/destek-ortam/p0/mutant, sonra silindi; kanıt docs/kanit/2026-12-12/p0-mutant-*.log)
| Mutant | Öldüren test | İleti |
|---|---|---|
| a: yalnız kurala GİREN kart seçilir | (1), (2), (3), (4) | "31.12 → 30.11 (geri): baştan kurma ... DEĞİŞTİRMEMELİ"; "kesilen kilit değişimi reddedilmeli: 200"; (4) "tohum 253 · adım 42" |
| b: açılışta (previous yok) hiçbir şey seçilmez | (1), (2) | "açılış (kapalıyken değişti): baştan kurma ..."; "Missing expected exception." |
| c1: sınırda `<` (bir gün kayması) | (1), (4) | "30.11 → 10.12 (ileri; kilit günüyle aynı günlü F-S): baştan kurma ..."; (4) adım 42 |
| c2: kirli cari yayılımı yok (komşu kart) | (1) yalnız sayaç | "30.11 → 10.12 ...: yeniden kurulan kartlar YALNIZ kurala girişi değişenler" |
| d: işaret kurmadan önce ayrı işlemde | (2) | "kesilen açılış kurması işareti yazmadı" |
5/5 öldü.

## KOMŞU LİSTESİ (ana oturum koşar; ders 10 / 60)
Dar: `git grep -l -E "relockOwnCards|ownCardRelock|lockAwareReturn|ownCutItems|ownCardHeld|relockBond" -- 'test/*.test.mjs' 'test/e2e/*.mjs'`
→ test/kilit4b3-iade-kart-252, kilit4b4-iade-kart-252, ud4586b-iade-kart-252, ud4586c-devirli-iade-252, ud4586d-kilit-degisimi-252, ud4586e-kilit-kaydi-252,
t3hiz-esdegerlik-250, p0-kilit-artimli-253 (.test.mjs); test/e2e/senaryo-kilit4b3-252.mjs.
Geniş (period-lock + sale_return + installments): `for f in $(git grep -l "period-lock" -- 'test/*.test.mjs'); do grep -q sale_return $f && grep -q installments $f && echo $f; done`
→ ek: devir-d4a14-iade-kart, devir-ktaiade-b-iade, ertelenen-224, izt2-izleyen-tur-250, obligation-input-250 (`period-lock` geçen test dosyası toplam 147).
Zorunlu ek: `npm run test:mutabakat`, `npm run test:guvenilirlik` (ders 60); `npm run test:kahin-cari`, `npm run test:kahin-defter`; test/sema-kapisi-bs7.test.mjs
ve geri yükleme testleri (yeni ayar anahtarı); acilis-onarimi-hiz-250; e2e senaryo-donem-kilidi-ilerleme-250, senaryo-kilit3-takvim-252.

## Ekran görüntüleri
Yok — ekran değişikliği yok.

## KULLANICIYA SORULMALI
Yok (para / kapama kuralı değişmedi; kâhin 2.5.2'nin kendi sonucu).

## BAŞ MİMAR KARARI GEREKİYOR
- (Bilgilendirme; öneri KABUL) Kalıcı işaret için göç yerine mevcut settings tablosunda `invoices.relockBond` (görev metninin göçsüz yolu). Ortak ayar alanı →
  şema kapısı + geri yükleme ana oturumda.
- Kirli cari yayılımı: A) tut (ÖNERİ — 2.5.2'nin sıralı kurma etkisi kanıtsız bırakılmaz; bedeli aynı caride birkaç kart); B) kaldır (daha az kart; para
  eşdeğerliği kanıtsız). Şu an A uygulanmış.

## SONRAKİ SÜRÜME
- c2 yayılımının gerekli olup olmadığını gösteren / çürüten veri (aynı caride iki taksitli fatura, ortak kesim) — test düzeni.
- Tohumlu rastgele eşdeğerliğin uzun hâli (daha çok tohum / işlem, devir uygula / geri al işlemleriyle) — B 159'un tam hâli.

## DOĞRULANMADI
- Gerçek v2.5.1 dosyası (işaretli iade 0) ile açılış: kod okumasına göre aday yok → yalnız işaret yazılır; bootVersion("2.5.1") ile koşulmadı.
- Kilidi kart kurmadan yazan yollar (devir uygula + geri al) arada program açılmadan kilidi eski güne döndürürse işaret = etkin zincir görünür; bu yolların kart
  kurmadığı (kartı ara zincirle bırakmadığı) kod okumasından, testle gösterilmedi.
- 100 binlik veride süre (hız ölçümü ana oturumun).

## DENENMEYEN
Hız ölçümü, 100k veri, Windows CI, uçtan uca yığın, tam `npm test`, komşu taraması, mutabakat / güvenilirlik / kâhin koşuları (görev gereği ana oturum / CI);
v2.5.1 dosyası.

## CI listesine eklenecek
Yok (yeni uçtan uca dosyası yok; yeni birim test `test/*.test.mjs` deseniyle npm test'e girer; ci-kapi-listesi yeşil).

## Kılavuz metni önerisi
Yok — kullanıcı açısından yalnız hız değişti. İstenirse tek satır: "Dönem Kilidi'ni değiştirdiğinizde yalnız etkilenen taksit kartları yeniden hesaplanır."

## Commit listesi
c4a700e15 (düzeltme), 685664932 (test), 3b0b4517f (kanıt), f9269d1b4 (rapor taslağı), 8d22eefd3 (rastgele eşdeğerlik), 5ae67aa0d (kanıt: mutant, iki TZ,
tarayıcılar), + bu rapor commit'i.

## Ana oturumun yeniden koşacağı komutlar
- Yeni kod, iki TZ: `TZ=UTC HUKUK_LICENSE_URL=http://127.0.0.1:9 bash /root/destek-ortam/yuk-kilit.sh node tools/kanit.mjs kos p0-yeni-utc -- node --test
  test/p0-kilit-artimli-253.test.mjs test/ud4586d-kilit-degisimi-252.test.mjs test/ud4586e-kilit-kaydi-252.test.mjs` (aynısı `TZ=Europe/Istanbul`, ad p0-yeni-ist).
- Rastgele uzun: `P0_TOHUMLAR=253,2531,25302 P0_ISLEM=300 node --test --test-name-pattern tohumlu test/p0-kilit-artimli-253.test.mjs`.
- Eski kod kırmızısı: `git worktree add --detach <yol> t253-taban`, yeni test dosyasını kopyala, aynı komut → (1)–(3) sayaçla kırmızı, (4) yeşil.

## Yedek dalının ucu
237218188 (rapor commit'i; `git ls-remote origin claude/ajan-253-p0` → 237218188ab4cadb0b44264b284d5aac0426dfa5). Bu satırı ekleyen commit de yedek dalına gönderildi.
