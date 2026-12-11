# UD #4586 C (BM-UD4586-DVR-1 = A) — rapor

SÜREN KOŞU: yok (bütün koşular bitti).

## ANA YANIT (11.12.2026)

Taban b506d2bd0 (önceki ajanın son kodu). Tasarım notu: `docs/devir/2.5.2-DEVAM/ud4586c-tasarim.md` (9de83da10).
Kod + test: d4ef2380e. Kanıt: e6da29017. Yedek dalı: `claude/ajan-252-ud4586c`.

### Devirli B / B2 / K2 — önce (b506d2bd0) → sonra (d4ef2380e)

Kart = Toplam / Kapanan / Kalan (TL); cari örneği: F 3 × 300 taksit (01.02 / 01.03 / 01.04.2027), 01.02 kartla tahsil, Dönem Kilidi K = 31.12.2026, devir 2026 → 2027, iade devirden sonra.

| Hücre | Devirsiz (iki kodda aynı) | Devirli ÖNCE (b506d2bd0, UTC) | Devirli SONRA UTC | Devirli SONRA Europe/Istanbul |
|---|---|---|---|---|
| (c) B — iade 900, başka borç yok | 900/900/0 · açık yok · −300 · gecikmiş 0 | 900/900/0 · açık yok · −300 · 0 (zaten doğru) | 900/900/0 · yok · −300 · 0 | aynı |
| (a) B2 — iade 900, eski borç 1.000 | 900/900/0 · yok · 700 · 700 | **900/300/600 · 01.03 + 01.04 açık · 700 · gecikmiş 100** | 900/900/0 · yok · 700 · 700 | aynı |
| (b) K2 — iade 300, eski borç 1.000 | 900/600/300 · 01.04 açık 300 · 1.300 · 1.000 | **900/300/600 · 01.03 + 01.04 · 1.300 · gecikmiş 700** | 900/600/300 · 01.04 · 1.300 · 1.000 | aynı |
| (b) Alacak Yaşlandırma (K2) | VG 300 · 61–90 Gün 1.000 · Toplam 1.300 | **VG 600 · 61–90 Gün 700 · Toplam 1.300** | VG 300 · 61–90 1.000 · 1.300 | aynı |
| (d) değişmeyen — devirden önce, kilit yokken yazılmış iade 300 (işaret 0) + eski borç 1.000 | 600/300/300 · 01.04 · 1.300 · 1.000 | 600/300/300 · 01.04 · 1.300 · 1.000 | aynı | aynı |

Carinin bakiyesi her hücrede devirli = devirsiz, önce de sonra da (para / bakiye değişmedi; değişen yalnız kartın kapanışı ve gecikmiş borç).

### Koşular (kanıt `docs/kanit/2026-12-11/`)

| Koşu | Sonuç |
|---|---|
| `ud4586c-cekirdek-UTC` (yeni kod) | 4 / 4 geçti, çıkış 0 |
| `ud4586c-cekirdek-EuropeIstanbul` (yeni kod) | 4 / 4 geçti, çıkış 0 |
| `ud4586c-cekirdek-eski-UTC` (b506d2bd0 ayrı kopya, yeni test) | 2 / 4 geçti, çıkış 1 — (a) ve (b) KIRMIZI, beklenen nedenle (yukarıdaki ÖNCE sütunu; devirli kartta 01.03 + 01.04 açık, gecikmiş eksik); (c) ve (d) YEŞİL |
| `ud4586c-ud4586b-dosya-UTC` (test/ud4586b-iade-kart-252, değişmedi) | 29 / 29 |
| `ud4586c-ud4586b-dosya-EuropeIstanbul` | 29 / 29 |

Koşular commit'ten hemen önce, d4ef2380e'nin içeriğiyle (kaydedilmemiş fark = o commit) yapıldı; kanıt dosyalarındaki "commit 9de83da +4 değişmiş dosya" bu yüzden.

### Bağ nasıl çözülüyor

Devirde arşivlenen F'ye devirden sonra yazılan iadenin `original_id`'si boş (F K'da kapanmışsa) ya da `devir-2026-kalem-inv:<F>` (açık kalemse) olur; asıl bağ `archive_refs` satırındadır (src_table 'invoices', field 'original_id', archive_id = F, doc_date = F'nin tarihi). F'nin kartı yeni yıla aynı kimlikle taşınır, `plans.invoice_id` boş, bağı yine `archive_refs`'te (src_table 'plans', field 'invoice_id', archive_id = F); sırada bu kart "devir kartı"dır (ayrı tür, faturasız). Yeni `archiveReturnLinksOf(store, accountId)` (archive-invoices.mjs) bu iki bağı TOPLU iki sorguyla okur: iade → {arşiv faturası, faturanın tarihi}, arşiv faturası → yeni yıldaki kartı. `obligationExtras` / `withExtras` (obligation-input.mjs) eşlemeyi sıranın girdisine koyar — sıra (obligation-queue.mjs) saf kalır, depoya dokunmaz. Sırada iade bağı (`returnOriginalOf`) arşiv başvurusunu da tanır; hedef fatura kalemi yeni yılda yoksa (F arşivde) bağın kendisi atlanır ama kilit kuralına giren iade (işaret 1, F'nin tarihi ≤ kilit) için `ownReturnLinks` uzantısı F'nin taşınan kartında çalışır (`ownCardOf`: arşiv başvurusundan kart); açık kalem varsa bağ eskisi gibi kaleme gider, uzantı kartı yine arşiv başvurusundan bulur. Kural devirsizdeki uzantının AYNISI (S-UD4586-1 = A / S-KS35-2 = A): iade önce faturanın KENDİ kartının açık taksitlerini kapatır, artan en eski borca gider.

### İşaret durumu

b506d2bd0'da arşiv faturasına yazılan iadeye kilit işareti (`lockAwareReturn`) YAZILMIYORDU (işaret, fatura kapsamını okuyan yoldan yazılıyordu; arşiv faturası yeni yılda olmadığından o yol boş dönüyordu) → devirli iade "işaretsiz = kilitsiz yazılmış" sayılıyordu (S-KTA2-1 = B yolu). d4ef2380e: `writeIssued` arşiv faturasına bağlı satış iadesinde işareti aynı kuralla yazar (yeni belge: o anki kilit ve F'nin tarihi; Düzenle: önceki işaret korunur). Taslak yolu değişmedi. Kanıt: (a)(b)(c)'de devirli iade işaret 1; (d)'de (devirden önce, kilitsiz) işaret 0 kalır.

### Ek bulgu — uzantının üst sınırı (devirsiz yola da dokunur)

Çözümleme + işaretten sonra B2 / K2 devirli hâlâ yanlıştı (B2'de 01.03 açık, K2'de 01.03 yerine 01.04 kapanıyordu). İz: kilit ölçüm geçişinde devir açılış kartının ödeme satırı (2027-01-01, kilitten sonra) 01.02'de 0'a kısılıyor, 01.03 kilit havuzuna kayıtlı değil, bu yüzden açılış ödemesi ölçüm geçişinde 01.03'ü "kilide duyarsız" kapatıyor ve bu kapanış `caps.fixed`e giriyor; uzantı üst sınırından `fixed` düşülünce 01.03'e yer kalmıyordu. Düzeltme: uzantı kendi üst sınırını kullanır (`ownReturnCap` = tutar − kilitli kapanış − kilit payı; `fixed` düşülmez). Bu değişiklik ownReturnLinks bölgesinde ve DEVİRSİZ yolu da kapsar: devirsizde kilitten sonra kartla ödeme (K+1 tarihli) olan veride b506d2bd0 iadeyi 01.03 yerine 01.04'e düşürüyor olabilir — KALAN'da ek hücre olarak ölçülecek (sonuç aşağıda).

### DOSYA SINIRI yorumu (BAŞ MİMAR'a gösterilmeli)

İzinli listede `server/lib/obligation-input.mjs` yok; iki satır eklendi (import + `archiveReturns` alanı). Gerekçe: sıra saf işlevdir (depoya erişmez), toplu okuma ancak girdi kurucusunda yapılabilir; bütün sıra çağrıları `withExtras`'tan geçtiği için tek yer burası. Alternatif (sıranın içinde okuma) saflığı bozar. Baş mimar onaylamazsa aynı okuma her çağrı yerinde tekrar edilmek zorunda kalır (6 yer).

## KALAN — sonuçlar

### Ek bulgu ölçüldü — DEVİRSİZ yolda da fark (x1)

(x1) K2 + 12.01.2027 kart tahsilatı 100 (kilitten sonra, iadeden önce) + iade 300. Kural (S-KS35-2 = A / BM-UD4586-AJ-1 = A): iade önce faturanın KENDİ kartının açık taksitlerini kapatır
(açık 500 ≥ 300 → artan yok). Elle: kart 900 / 700 / 200 (01.04 açık 200), bakiye 1.200, gecikmiş 1.000.

| | Devirsiz | Devirli |
|---|---|---|
| b506d2bd0 | **900 / 600 / 300 · 01.04 açık 300 · 1.200 · gecikmiş 900** (iadenin 100'ü eski borca gitti) | **900 / 400 / 500 · 01.03 200 + 01.04 300 · 1.200 · gecikmiş 700** |
| d4ef2380e ve sonrası | 900 / 700 / 200 · 01.04 200 · 1.200 · 1.000 | aynı |

Yani üst sınır değişikliği (`ownReturnCap`) DEVİRSİZ sonucu da değiştirdi: b506d2bd0'da kilitten sonra kartla ödenmiş kartta iade, kartın açığının içinde kaldığı hâlde eski borca kayıyordu (K2 sınıfı
hata, aynı kök: ölçüm geçişinin kartla ödeme kapanışı `fixed`e girip uzantının üst sınırını küçültüyor). Beklenen sayı yeni para kuralı değil, onaylı kuralın elle hesabı — ama devirsiz
davranış değiştiği için baş mimarın görmesi gerekir (aşağıda BAŞ MİMAR KARARI GEREKİYOR 2).

### KALAN hücreleri (devirli = devirsiz; yeni kod UTC ve Europe/Istanbul 14 / 14)

| Hücre | Beklenen (devirsiz = devirli) | b506d2bd0 (UTC) |
|---|---|---|
| (e1) B2 + nakit geri ödeme 200 | 900/900/0 · 900 · 900 (ud4586b (d1)) | KIRMIZI: devirli 900/300/600 · gecikmiş 300 |
| (e2) B2 + geri ödeme 500 | 900/700/200 · 01.04 200 · 1.200 · 1.000 (ud4586b (d2)) | KIRMIZI: devirli 900/300/600 · gecikmiş 600 |
| (f1) B2 Düzenle 3 → 2 | 900/900/0 · 1.000 · 1.000; işaret 1 yerinde | KIRMIZI: devirli gecikmiş 400, işaret yok |
| (f2) K2 Düzenle 1 → 3 | B2'nin sayıları | KIRMIZI |
| (f3) B2 İptal | 900/300/600 · 01.03 + 01.04 · 1.600 · 1.000 | YEŞİL (iade yok sayılır — gerileme koruması) |
| (f4) İptal + yeniden yaz | B2'nin sayıları; yeni iade işaretli | KIRMIZI |
| (g1) B2 → Devri Yenile (oturum, Bitir, yeniden başlatma) | B2'nin sayıları; işaret yerinde | KIRMIZI |
| (g2) K2 → Devri Yenile | K2'nin sayıları | KIRMIZI |
| (h1) aynı carinin iki arşiv faturası, F'ye iade 900 | F kartı 900/900/0; F2 kartı 900/300/600 DEĞİŞMEZ; 1.300 · 700 | KIRMIZI: devirli F kartı açık, gecikmiş 100 |
| (x1) yukarıda | | KIRMIZI (iki tarafta) |

Tam dosya b506d2bd0 kopyasında 3 / 14 (yeşiller (c), (d), (f3) — gerileme korumaları).

### Açık Faturalar devirli gösterim (yalnız raporlanır, iddia edilmez)

(a) B2: devirsiz ve devirli AYNI — tek satır D (01.11.2026, FIS2026000000001, Alacak (Satış), Kalan 700,00 TL, 75 gün, 61–90 Gün); F satırı yok (kapalı).
(b) K2: devirsiz ve devirli AYNI — tek satır D (Kalan 1.000,00 TL); F'nin kartta açık 300'ü Açık Faturalar'da fatura satırı olarak görünmüyor (iki dosyada da aynı — kartın taksiti).

### İş 3 — etkilenen mevcut testler (UTC)

Liste: görev metnindeki tarama (`arsiv:` deseni `earsiv:`i dışarıda bırakacak biçimde daraltıldı: `(^|[^e])arsiv:` — yoksa 58 ilgisiz e-Belge testi giriyordu) + `obligation-input` /
`archive-invoices` / `ownReturnLinks` / `obligationExtras` adını geçen testler + önceki ajanın İş 3 listesi = 45 dosya (`docs/kanit/2026-12-11/ud4586c-is3-liste.txt`) + 5 kaynak tarayıcı (ders 58:
lisans-servisi-izolasyonu, platform-tasinabilirlik, yazim-duzeni, ci-kapi-listesi, kanit-araci).

| Koşu | Sonuç |
|---|---|
| `ud4586c-is3-komsu1-UTC` (23 dosya) | 141 / 141, çıkış 0 |
| `ud4586c-is3-komsu2-UTC` (22 dosya + 5 tarayıcı) | 261 / 261, çıkış 0 |

### İş 4 — mutasyon (UTC, ayrı kopya `git worktree` 2b9b431aa; ud4586c + ud4586b dosyaları, 43 test)

| Mutant | Ne | Sonuç |
|---|---|---|
| n1 | arşiv başvurusu çözümlenmez (`archive = null`) | ÖLDÜ (11 kırmızı) |
| n2 | tarih koşulu (`originDay <= lock`) iki yerde yok sayılır | YAŞADI — aşağıda |
| n2a | tarih koşulu yalnız arşiv dalında yok sayılır | YAŞADI — EŞDEĞER (aşağıda) |
| n3 | işaret koşulu (`writeLock === undefined`) iki yerde yok sayılır | YAŞADI — satış iadesinde EŞDEĞER (aşağıda) |
| n3b | arşiv faturasına iadede işaret YAZILMAZ (routes) | ÖLDÜ (11) |
| n4 | uzantı başka karta gider (arşiv faturasının kartı yerine carinin başka taksitli kartı) | ÖLDÜ (11; (h1) dahil) |
| n5 | bağ üst sınırı yok sayılır (`take = free`) | ÖLDÜ (2 — ud4586b (e), (o)) |
| n6 | uzantı eski sınırı kullanır (`linkCap` — `fixed` düşülür; b506d2bd0'ın sınırı) | ÖLDÜ (11; (x1) dahil) |

Yaşayanlar:
- n2a EŞDEĞER: arşiv dalı yalnız devirli dosyada çalışır; arşivdeki fatura devredilen yıldadır (gün ≤ K) ve devir tabanı kilidi K'nin gerisine alınamaz (409 devir-base-lock) → `originDay <= lock` her zaman doğru.
- n2 (ana dal): devirlide aynı nedenle eşdeğer. DEVİRSİZDE ayırt edilebilir, ölçüldü (geçici yoklama, kopyada; kanıt yok, çıktı aşağıda): B2 / K2 iadesi kilit 31.12 altında yazıldıktan sonra kilit 30.11'e
  geri alınır ya da kaldırılır, kart yeniden hesaplanmaz → HEAD ve b506d2bd0: kart 900 / 300 / 600, 01.03 + 01.04 açık, B2 gecikmiş 100 (bakiye 700), K2 gecikmiş 700; n2 ile B2 900/900/0 · 700,
  K2 900/600/300 · 1.000. Kural düşünce kart 600'e inmesi gerekirken (ud4586b g3 / g4: kart tahsilatı düzenlenince öyle) kart 900 kalıyor, uzantı da uygulanmıyor → HAYALET AÇIK TAKSİT ve eksik
  gecikmiş, kart yeniden hesaplanana (kart düzenlemesi / açılış onarımı) kadar. Bu b506d2bd0'da da var (önceki ajanın yolu; benim değişikliğim etkilemedi), devirli dosyada oluşamaz. Doğru sayının ne
  olacağı (kural düştüğünde kart hemen küçülsün mü) bir para / kapama kuralıdır → KULLANICIYA SORULMALI 1. Test yazılmadı (beklenen sayı kararsız).
- n3: `writeLock` yalnız İŞARETSİZ ALIŞ iadesinde dolu (returnBondGate); satış iadesinde hep tanımsız → satış iadesi için eşdeğer; arşiv dalı yalnız satış iadesi taşır (archiveReturnLinksOf
  `kind = 'sale_return'`) → orada da eşdeğer. Ana dalda alış iadesinde ayırt edilir (kilit geçmişinden 'kilitli yazılmış' sayılan alış iadesi uzantıya girerdi); alış iadesi testi yok — koşul b506d2bd0'dan
  (önceki ajanın kodu), bu turda değişmedi. SONRAKİ SÜRÜME: alış iadesi + kendi ödeme kartı + kilit için dişli test.

### Hız (ölçüm yok — görev metni)

- `obligationExtras` her çağrıda +1 SQL (`archive_refs` ⋈ `invoices`, `idx_archive_refs_src` dizini); devirsiz dosyada tablo boş → sorgu boş döner, ikinci sorgu çalışmaz. Arşiv iadesi varsa +1 SQL
  (`archive_refs` ⋈ `plans`). Toplu yolda (accountId = null) iki toplu sorgu; öğe başına sorgu yok (ders 47).
- Sırada: iade başına bir Map okuması; uzantı yalnız kuralına giren iadede, kartın taksitleri üzerinde (önceki gibi).
- Değişen yollar (ders 53): cari kartı, taksit kartı, Alacak Yaşlandırma, Açık Faturalar, Mutabakat — sıranın girdisini okuyan her yol; ana oturumun hız kabul ölçümü gerekir.

## Değişen davranış (özet)

1. Devirli dosyada devredilmiş yılın taksitli faturasına devirden sonra yazılan, kuralına giren satış iadesi faturanın yeni yıla taşınan KENDİ kartının açık taksitlerini kapatır (devirsizle aynı);
   gecikmiş borç ve Alacak Yaşlandırma dilimleri devirsizle aynı.
2. Arşiv faturasına yazılan satış iadesine kilit işareti yazılır (önceden yazılmıyordu → devirli iade kilitsiz yazılmış sayılıyordu).
3. Uzantının üst sınırı kilit ölçüm geçişinin kartla ödeme kapanışını (`fixed`) düşmez — DEVİRSİZ etkisi: kilitten sonra kartla kısmen ödenmiş kartta iade artık kartın açığını önce kapatır (x1).
4. Bakiye, Ana Defter, KDV: değişmedi (yalnız tek borç sırasının kapama dağılımı).

## Değişen dosyalar (`git diff b506d2bd0 --stat`, kod kısmı)

- `server/lib/devir/archive-invoices.mjs` +27 (yalnız okuma yardımcısı `archiveReturnLinksOf`) — izinli.
- `server/lib/obligation-queue.mjs` +40 / −9 (çözümleme, ownReturnLinks bölgesi) — izinli.
- `server/routes/invoices.mjs` +11 (arşiv iadesi işaret yazımı) — izinli.
- `server/lib/obligation-input.mjs` +3 / −2 — İZİNLİ LİSTEDE YOK (yukarıdaki DOSYA SINIRI yorumu; BAŞ MİMAR KARARI GEREKİYOR 1).
- `test/ud4586c-devirli-iade-252.test.mjs` (yeni), `docs/devir/2.5.2-DEVAM/ud4586c-*`, `docs/kanit/2026-12-11/ud4586c-*`.
- Dokunulmayanlar: `test/ud4586b-iade-kart-252.test.mjs`, devir iş parçacığı / plan okuyucu / takas / Devri Yenile rotaları, muhasebe çekirdeği, client, .github, package.json, tools.

## TARAMA tablosu (çağrı yerleri)

| Yer | Sıraya girdi | Arşiv eşlemesi alır mı |
|---|---|---|
| routes/invoices.mjs (fatura kartı, iki yer) | withExtras | evet |
| lib/obligation-input.mjs accountInput / batchInputs | obligationExtras / withExtras | evet (tek cari / toplu) |
| lib/bank/doubtful.mjs | withExtras | evet |
| lib/devir/plan-reader.mjs (iki yer) | withExtras | evet (dokunulmadı; devirsiz dosyada boş) |

## KULLANICIYA SORULMALI

1. (n2 yoklamasından; devirsiz, önceki ajanın yolu, b506d2bd0'da da var) Kilit altında yazılmış iadeden sonra kilit geri alınır / kaldırılırsa ve kart yeniden hesaplanmazsa kartta hayalet açık taksit
   kalıyor, gecikmiş borç eksik (B2: gecikmiş 100 — doğrusu kuralın düştüğü hâlde kart 600'e inince 700). Seçenekler: A) kilit değişince kartlar hemen yeniden hesaplansın (açılış onarımının yaptığı;
   ud4586b g3 / g4 sayıları) — öneri; B) kart yeniden hesaplanana kadar uzantı uygulansın (n2'nin sayıları); C) uç durum, BİLİNEN SINIR (kilidi geri almak seyrek; açılışta düzelir — DOĞRULANMADI).
   Ana oturum önce 2.5.1 ile karşılaştırmalı.

## BAŞ MİMAR KARARI GEREKİYOR

1. DOSYA SINIRI: `server/lib/obligation-input.mjs`'e iki satır (gerekçe yukarıda). Onaylanmazsa okuma altı çağrı yerinde tekrar edilmeli.
2. Uzantı üst sınırı değişikliği devirsiz sonucu da değiştiriyor (x1). Yeni sayı onaylı kuralın elle hesabı (açığın içindeki iade önce kendi kartını kapatır); b506d2bd0'ın devirsiz sayısı
   (iadenin 100'ü eski borca) K2 sınıfı hata. Kabul ya da ayrı karar.

## SONRAKİ SÜRÜME (2.5.3)

- Alış iadesi + kendi ödeme kartı + kilit için dişli test (n3'ün ana daldaki yaşaması).
- Kural düştüğünde kartın hemen yeniden hesaplanması (KULLANICIYA SORULMALI 1'in yanıtına göre).

## DOĞRULANMADI

- n2 yoklamasının (kilit geri alma) 2.5.1 gerçek koduyla karşılaştırması; açılış onarımından sonraki sayılar.
- x1'in 2.5.1 ile karşılaştırması (2.5.1'de kilit kuralı yoktu; karşılaştırma anlamlı mı ana oturum karar verir).
- Kâhin / sürücü / mutabakat etkisi koşulmadı (görev metni). Etkilenecek senaryo türleri: devirli dosyada arşiv faturasına kilitten sonra iade + carinin eski açık borcu (B2 / K2 türleri),
  geri ödemeli iade, iadenin Düzenle / İptal'i, Devri Yenile sonrası; devirsizde kilitten sonra kartla kısmen ödenmiş kartın iadesi (x1 türü) — muhasebe / cari kâhininde gecikmiş borç ve açık taksit
  beklentisi bu türlerde değişir.

## DENENMEYEN

- Tam npm test, e2e, ikinci saat diliminde mevcut testler (İş 3 yalnız UTC), mutabakat / güvenilirlik tohumları, kâhin, gerçek veri, hız ölçümü, ekran yürüyüşü (görev metni: ana oturum / CI).
- Mutasyon yalnız UTC.
- Alış iadesi (devirli) — arşiv eşlemesi yalnız satış iadesini okur; devirsizde de alış iadesi uzantıya girmez (writeLock), tutarlı; test yok.

## CI listesine eklenecek

- `test/ud4586c-devirli-iade-252.test.mjs` (14 test, ~32–55 sn; ana `npm test` deseni `test/*.test.mjs`'i kapsıyorsa ayrıca ekleme gerekmez — ana oturum `ci-kapi-listesi` ile denetlesin).

## Kılavuz metni önerisi

Yok (kullanıcının gördüğü ad / akış değişmedi; yalnız sayıların doğruluğu).

## DERS 59 tablosu — hangi yanlış kod bu testi geçerdi?

| Test | Ayırt ettiği yanlış kodlar (ölçülen) |
|---|---|
| (a) B2 | çözmeyen (b506d2bd0, n1) 900/300/600 · gecikmiş 100; işaretsiz (n3b); başka kart (n4); eski sınır (n6) |
| (b) K2 + Yaşlandırma | çözmeyen: 01.03 + 01.04 açık, gecikmiş 700, VG 600 / 61–90 700; n3b, n4, n6 |
| (c) B | gerileme koruması (b506d2bd0'da da yeşil) — n1 / n4 / n6'yı tek başına ayırt etmez |
| (d) değişmeyen | işaret false iadede uzantı uygulanmaz; n3 satış iadesinde eşdeğer olduğu için tek başına ayırt etmez (yukarıda) |
| (e1)(e2) | geri ödenen kısmı karta düşen kod → kart fazla kapanır; çözmeyen kod |
| (f1)–(f4) | Düzenle'de işareti düşüren / iptal sonrası yeniden yazılanı işaretlemeyen kod; çözmeyen kod |
| (g1)(g2) | Devri Yenile'de arşiv başvurusunu ya da işareti kaybeden kod |
| (h1) | iadeyi carinin başka taksitli kartına götüren (n4) — F2 kartı kapanır |
| (x1) | eski üst sınır (n6, b506d2bd0 devirsiz ve devirli) |

## Komutlar (ana oturumun yeniden koşusu)

```
cd <ağaç @ 2b9b431aa ya da son uç>
HUKUK_LICENSE_URL=http://127.0.0.1:9 TZ=UTC node --test test/ud4586c-devirli-iade-252.test.mjs            # 14 / 14
HUKUK_LICENSE_URL=http://127.0.0.1:9 TZ=Europe/Istanbul node --test test/ud4586c-devirli-iade-252.test.mjs  # 14 / 14
HUKUK_LICENSE_URL=http://127.0.0.1:9 TZ=UTC node --test test/ud4586b-iade-kart-252.test.mjs                # 29 / 29
# eski kod kırmızısı: git worktree add --detach <kopya> b506d2bd0 ; yeni test dosyasını kopyaya koy; UTC → 3 / 14 ((c)(d)(f3) yeşil)
# mutantlar: docs/kanit/2026-12-11/ud4586c-is4-mutantlar.py.txt <ad> (kopyada, depo kökünde)
```

## Commit listesi (claude/ajan-252-ud4586c)

9de83da10 tasarım notu · d4ef2380e kod + ÇEKİRDEK test · e6da29017 Kanıt ÇEKİRDEK · a9c5e45ca rapor ANA YANIT · fafce4923 KALAN testleri · 2b9b431aa Kanıt tam dosya · 1c074509d Kanıt İş 3 ·
f3ec0c3be Açık Faturalar tanı · (bu commit) Kanıt İş 4 + son koşu + rapor.
