# KB-1f RAPORU — Cari kâhini bakımı 46 (2.5.3; iki kullanıcı kararının çelişkisi = A)

ANA YANIT HAZIR: a3b42abec (09:39 UTC) — model 8504ab0'daki hâliyle; öz test iki TZ yeşil. (Hedef 30 dk aşıldı: ilk öz test 05:41'de 4 kırmızı verdi, düzeltme sırasında kapsayıcı yenilendi / kullanım sınırı beklendi.)

SÜREN KOŞU: yok (bütün koşular bitti, kanıtları gönderildi).

## Sonuç (kısa)
- d78 k2 artık kararın sayısını verir: TF2 açığı **408,00**, Borç (tb) Kalanı **1.117,40**, gecikmiş **408,00**; bakiye 1.525,40 ve k0 / k1 DEĞİŞMEDİ.
- Kural: GERİ almada zincirde kalan eski kilit gününe kalıcı **eşik** (e(z) = geri alınmış kilit). Eski gün, tarihi eşiğin içindeki bağın sınırı olmaz. Kilit sonra yeniden İLERİ alınsa da eşik sürer (§46 Y34-6 (ç) değişmezi).
- Girdinin istediği ikinci örnek ("bağın günü güncel kilidin DIŞINDA, eski geri alınmamış günün içinde") bir arada KURULAMAZ: geri alınmamış eski gün tanım gereği yeni kilitten önce. Yerine k46-01 yazıldı: geri alma → yeniden ileri alma. "Yalnız güncel kilit" yanlış kodu (mutant 424) burada k3'te ayrışıyor.
- Yeni mutantlar 497 (03.12 okuması) ve 498 (eşik kalıcı değil) değerle yakalandı; 424 ve 441 de. Eski kâhinde iki senaryo da beklenen nedenle kırmızı (iki TZ).
- 497 elle senaryolardan YALNIZ d78 ve k46-01'i kırmızıya çeviriyor: alt hâli taşıyan başka elle senaryo yok (G3 ayrıca sayar).

## Madde madde yorum
- **1.1 (Y46-1) — tek okuma, A.** Geri almada (yeni kilit g < zincirin sonu) zincirde kalan her eski gün z için e(z) = max(e(z), g). L_b = max {z ∈ Z : z < bağın tarihi ve (e(z) yok ya da bağın tarihi > e(z))}. L_b yoksa bağ olağan (madde 24 — tek kilitteki "tarihi ≤ L bağ" ile aynı; "bağın sınırı güncel kilit"). Kaldırma ve ilk kilit eşikleri siler. Yeni konan günün eşiği yok. Bütün bağ türlerinde (fatura bağı, iade asıl fatura bağı — kldk2 ve Y40-3'ün "kapsıyor mu" ölçüsü dahil, kart tahsilatı, S255). SK-65'in okuma (ii) listesinde de eşik geçerli (eşik geri alınMAMIŞ günün kuralı; SK-65'in konusu geri alınAN gün).
- **Y35-12'nin süren kolu:** zincirin biçimi aynı (eski günler kalır); bağın günü güncel kilidin dışında (> g) olan bağın L_b'si yine zincirden (= g). Değişen tek alt hâl: geri almadan sonra tarihi (z, g] aralığındaki bağ (d78: 31.03 < 15.05 ≤ 30.06).
- **§2:** G3 + TAM mutasyon ana yanıttan sonra (aşağıda).
- **§3:** muhasebe kâhini okunmadı / yazılmadı; rastgele üretici değişmedi; bakım 45'in SONRAKİ SÜRÜME maddeleri dokunulmadı.
- **§4:** yeni dil adımı / alanı yok.

## Okuma tek mi iki mi — TEK (gerekçe)
1. Şıkkın cümlesi d78 k2 sayısını veriyor (408,00 / 408,00). tb 1.117,40 elle bulundu (girdinin "03.12 sorusunun B sayısı" ile aynı).
2. Eşiğin KALICI olması: §46 Y34-6 (ç) "kilidi, kilitli dönemden sonraki bütün bağların tarihinden sonraya İLERİ almak hiçbir denetimi değiştirmez". Eşik ileri almada silinseydi 30.06 → 31.08 (30.06'dan sonra bağ yokken) 15.05 bağını 408 → 280'e çevirirdi — değişmez bozulurdu.
3. Alt halkadaki aynı bağ: Y34-6 (b) "KENDİ L'leriyle" — bir bağın tek sınırı var; ana hesapta ve alt halkada aynı.
Bunlar BAŞ MİMAR değerlendirir (soru değil).

## KÂHİNE DÜŞEN ile fark
- KÂHİNE DÜŞEN'in ikinci örnek tarifi kurulamaz (yukarıda). Yalnız-geri-alma kolunda Y35-12'nin eski günü artık hiçbir bağın sınırını belirlemiyor: > g bağda g daha yakın gün, ≤ g bağda eşik var. "Yalnız güncel kilit" kodunu ayıran örnek ancak geri almadan sonra yeniden ileri alınan zincirde kurulabiliyor (k46-01).
- d78 sayıları girdiyle aynı (408,00 / 1.117,40 / 408,00; 497 280,00 / 1.245,40).

## SÜRÜCÜ İÇİN
- Anlamı değişen alan YOK. `donem_kilitle {tarih}` aynı işlem (Dönem Kilidi tarihinin değiştirilmesi). Yalnız geri almadan sonraki bir alt hâlin beklenen DEĞERİ değişti.

## SUS'tan çıkan / SUS'a dönen anahtarlar
- Yok (d78 k2 önce de değerle, şimdi de değerle). Tam liste G3'te (aşağıda).

## Yeni / değişen elle senaryolar
| Senaryo | Ne değişti | Beklenen (ELLE, kâhin koşulmadan) |
|---|---|---|
| d78-c5c-s-k3-2-geri-alinmamis-kilit-gunu (değişti) | k2 üç anahtar | k2 TF2 28000 → **40800**, tb Kalan 124540 → **111740**, gecikmiş 28000 → **40800**; TF 0, bakiye 152540, k0 / k1 aynı |
| k46-01-c5c-y46-1-geri-alma-sonra-ileri-alma-ic-ve-dis-bag (yeni) | 31.03 → 31.12 → k1 → 30.06 → k2 → 31.08 → k3 | k1: UF 0, UF2 0, UB 200, UD 150, bakiye 350, gecikmiş 150 · k2 = k3: UF 0, UF2 0, UB **300**, UD **50**, bakiye 350, gecikmiş **50** |

Hesaplar: KARARLAR §58 "Elle sayılar" ve senaryonun `aciklama`'sı; yazıcı `docs/kanit/2026-12-18/kb1f-elle.py`. İlk koşuda tuttu.

## DERS 59 TABLOSU
| Test | Beklenen | Ayırt ettiği yanlış yollar | Ayırt edemediği |
|---|---|---|---|
| d78 k2 | TF2 408,00 · tb 1.117,40 · gecikmiş 408,00 | 03.12 okuması / eşik yok (497): 280 / 1.245,40 / 280 · bakım 34 okuması (441): SK-65 SUS | yalnız güncel kilit (424) k2'de 408 verir → onu d78 k1 (424: 408) ve k46-01 k3 ayırır |
| d78 k1 | TF2 280,00 · tb 1.245,40 · gecikmiş 280,00 (değişmedi) | 424: 408 · eşiği ileri almada da yazan yol yok (geri alma yok) | — |
| k46-01 k2 | UB 300 · UD 50 · gecikmiş 50 | 497: UB 350, UD 0, gecikmiş 0 · 441: SUS · vade yerine belge tarihi sırası: UF2 100, UB 100, UD 150, gecikmiş 250 · dıştaki bağı kırpmayan (Y32-4 yok): UB 200, UD 150, gecikmiş 150 · 'bugün'ü 14.01 okuyan (ders 13): gecikmiş 0 (elle denendi) | 498 ve 424 k2'de doğru (k3 ayırır) |
| k46-01 k3 | k2 ile aynı | 498: UB 350, UD 0, gecikmiş 0 · 424: UB 200, UD 150, gecikmiş 150 · 497 / 441 aynı | bilinen yok |
| k46-01 k1 | UB 200 · UD 150 · gecikmiş 150 | 'bugün' 14.01: 0 · vade / tarih sırası karışıklığı | geri alma öncesi: bütün dünyalarda aynı (bilerek — bağlam) |

## Mutant tablosu (yeni / ilgili; iki TZ ayrı koşu, `kb1f-yeni-mutant.py`, 143 elle senaryo)
| Mutant | UTC | İstanbul | Yakalayan (beklenen nedenle) |
|---|---|---|---|
| 497 (Y46-1 tersi — eşik yok) | YAKALANDI | YAKALANDI | d78 k2 TF2 28000 / tb 124540 / gecikmiş 28000; k46-01 k2 / k3 UB 35000, UD 0, gecikmiş 0 |
| 498 (eşik kalıcı değil) | YAKALANDI | YAKALANDI | k46-01 k3 UB 35000, UD 0, gecikmiş 0 (k2 doğru) |
| 424 (yalnız güncel kilit — VAR) | YAKALANDI | YAKALANDI | d75 k2, d78 k1 (408), k46-01 k3 UB 20000, UD 15000, gecikmiş 15000 |
| 441 (bakım 34 okuması — VAR) | YAKALANDI | YAKALANDI | d78 k2 ve k46-01 k2 / k3 ANAHTAR YOK (SK-65 SUS — bugünkü ölüm nedeni AYNEN: okuma (ii)'de 31.03 eşiksiz) |

Kanıt: `docs/kanit/2026-12-18/kb1f-yeni-mutant-{utc,ist}.{json,log}` — 4/4, çıkış 0 (commit bbec0f4).

## Eski kâhin kırmızısı (eski = bakım 45, `git archive 064532442`, /root/destek-ortam/kb1f/eski; her senaryo AYRI süreç)
Koşulan senaryo sayısı **2** = yeni 1 (k46-01) + değişen 1 (d78).
| Senaryo | UTC | İstanbul | Neden |
|---|---|---|---|
| d78 | KIRMIZI | KIRMIZI | k2 TF2 eski 28000 (elle 40800), tb eski 124540 (111740), gecikmiş eski 28000 (40800) — 31.03 sınır sayılıyor |
| k46-01 | KIRMIZI | KIRMIZI | k2 / k3 UB eski 35000 (30000), UD eski 0 (5000), gecikmiş eski 0 (5000) — içteki bağ 31.03'le kırpılıyor; k1 yeşil (değişmeyen kol — geri alma yok) |

Kanıt: `docs/kanit/2026-12-18/kb1f-eski-kirmizi-{utc,ist}.{json,log}` — 2/2, çıkış 0. "İkinci örnek eski modelde yeşil" DEĞİL: k46-01'in içteki bağı d78'in alt hâlini de taşıyor.

## Öz test
- İlk koşu (commit bbec0f4): iki TZ 21642 / 21646, **4 kırmızı** — hepsi k46-01'in saf TYK / saf net çapraz denetimi (saf ub 20000 · model 30000; saf ud 15000 · model 5000). Neden (okundu — ders 38): öz testin saf hesabı yalnız GÜNCEL kilidi biliyordu (zincirsiz); k46-01 zincirin önemli olduğu ilk 'basit' cari (d75 / d78'in carileri iade / kart taşıdığı için bu denetimin dışındaydı). Kâhinin modeli değil, saf denetimin kapsamı eksikti. Kanıt `kb1f-oz-test-ilk-kirmizi-{utc,ist}`.
- Düzeltme (8504ab0): §3 saf TYK ve §4 saf net, senaryonun kilit adımlarından kurulan `saf_zincir` ile (model.py'den ayrı formül: geri alma zinciri yeniden başlatır — Y35-12 + Y46-1 ile L_b'de eşdeğer, gerekçe saf_zincir belgesinde). Zincir yoksa davranış aynı.
- Yeniden koşu (8504ab0): UTC **21646 / 21646** çıkış 0, İstanbul **21646 / 21646** çıkış 0. Mutantlar 424, 441, 497, 498 öz testte de DEĞERLE yakalandı. Kanıt `kb1f-oz-test-{utc,ist}`.

## G3 (taban 064532442 ↔ bakım 46; 241 senaryo — 196 elle + 45 rastgele — × beş kip = 1205 koşu; `kb1f-g3.py`)
- Fark yalnız **2 senaryo, yalnız 2.5.0 kipi**: d78 k2 (6 anahtar) ve yeni k46-01 (16 anahtar; eski model yeni senaryoda). DEĞER 22 · ÇIKAN 0 · DÖNEN 0 · ETİKET 0 · BELİRSİZ± 0 · ÇÖKÜŞ 0. Öbür kipler ve bütün rastgele kümeler 0 fark.
- d78 k2: `cari:T:gecikmis` 28000 → 40800, `fatura:TF2:acik` 28000 → 40800, `fatura:TF2:gosterilen` ve `liste:gosterilen` 28000 → 40800 (TF2 açığından türeyen — §35 Y23-4), `hareket:tb:kalan` 124540 → 111740, `takvim:fatura:TF2` tutarı 28000 → 40800 (madde 4 — açıktan türeyen).
- k46-01 k2 / k3: `hareket:ub:kalan` 35000 → 30000, `hareket:ud:kalan` 0 → 5000, `cari:U:gecikmis` 0 → 5000 ve UD'den türeyen `projeksiyon:cari`, `projeksiyon:hareket:ud`, `takvim:cariKalemSayisi`, `takvim:hareket:ud`, `vadeTakip:hareket:ud`.
- **BEKLENMEYEN 0** — hepsi Y46-1'in alt hâlinde (açık / Kalan ve onlardan türeyen gösterimler). kanit.mjs özet satırını tanımadı ('BELİRSİZ (özet satırı tanınmadı)' — döküm aracı, çıkış 0; bakım 45'te de böyle).

## TAM mutasyon (yalnız TZ=UTC, 4 parça, commit e91a11d; `kb1f-tam-mutasyon.py`)
| Parça | Sonuç |
|---|---|
| p1 | 114 / 114 yakalandı (498 dahil) |
| p2 | 113 / 113 |
| p3 | 113 / 113 |
| p4 | 113 / 113 (497 dahil) |
Toplam **453 / 453**; tamamlayıcı taramada (her elle senaryo × beş kip) ayrıca yakalanan 0, **yakalanmayan 0** — YAŞAYAN mutant yok. Önceki bakımların mutantları hâlâ ölü (bakım 45: 451 / 451 + yeni 2).
Mutant 441'in hükmü: hâlâ ölü, NEDENİ aynı — okuma (i)'de doğru sayıyı verir ama okuma (ii)'nin bütün günler listesinde 31.03 eşiksiz kalır → SK-65 SUS (d78 k2, k46-01 k2 / k3 anahtar yok).

## Ders 58 kaynak tarayan testler
Yeni test / araç dosyası `test/` altında yok (yalnız senaryo JSON'u ve `docs/kanit/` araçları). Beş kaynak tarayıcı yine koşuldu: **73 / 73**, çıkış 0 (`kb1f-ders58-kaynak-tarayan`). CI LİSTESİ: değişiklik yok.

## Komşu listesi (ders 10 / 60 — `git grep`; koşan ana oturum)
- model.py içinde `_lb` / `_zincir250` / `_zincir250_ii` / `_kilit_esik` kullanan yerler: satır 1778, 1814 (`_sk65_bag`), 2024–2062 (`_alacak_govde250` halkaları, SK-65), 2104, 2608–2618 (`_borc_tarafi_250`), 2954–2973 (`_net_satirlar`), 4653–4674 (`donem_kilitle`), 4719–4723 (`_kc40_kilit`), 4783–4785 (`_lb`). Hepsi öz test + G3 + TAM mutasyonda koşuldu.
- Kâhin klasörünü kullanan program testleri (ana oturum koşar; içerikleri okunmadı): `npm run test:kahin-cari`, `test/yapim-asamasi-kapisi.test.mjs`, `test/izt-izleyen-tur-250.test.mjs`, `test/supheli-degersiz-s264-250.test.mjs`, `test/supheli-degersiz-siniri-m2-251.test.mjs`; ci.yml / uzun-dogrulama.yml adımları. Ders 60: mutabakat + güvenilirlik testleri (kâhin değişikliği program kodunu değiştirmez; yine de listede).

## KULLANICIYA SORULMALI
- **Yok.** Kararın söylemediği alt durumlar tek okumaya bağlandı (gerekçeler aşağıda BAŞ MİMAR'da): eşiğin kalıcılığı (§46 Y34-6 (ç) değişmezi), alt halkadaki aynı bağın sınırı (Y34-6 (b) "KENDİ L'leriyle"), bağ türü (Y34-6 (b) "S255 bağı ve iade bağı aynı"). Bakım 41–45'te sorulanlar yinelenmedi.

## BAŞ MİMAR KARARI GEREKİYOR / değerlendirir (soru değil)
1. Eşik KALICI (kilit sonra yeniden İLERİ alınsa da eski gün o bağ için sınır olmaz) — dayanak §46 Y34-6 (ç). Seçilmezse (mutant 498) 30.06 → 31.08 ileri alma 15.05 bağını 408 → 280'e çevirir.
2. Kural bütün bağ türlerinde (iade asıl fatura bağı kldk2 ve §52 Y40-3 'kapsıyor mu' ölçüsü dahil). Bugünkü elle senaryolarda bu türde değişen sayı yok (G3 0).
3. KÂHİNE DÜŞEN'in ikinci örnek tarifi kurulamaz; yerine k46-01. Sonuç olarak Y35-12'nin zincirde tuttuğu eski gün artık hiçbir sayıyı belirlemiyor (okuma (i) bakım 34'ün hesabıyla aynı; fark yalnız SK-65'te). Kullanıcıya gösterilirken "03.12 kararı yalnız bir alt hâlde değil, pratikte tümüyle sonraki kararla yer değiştirdi" denmeli.

## SONRAKİ SÜRÜME
- Rastgele üreticiye geri alma + yeniden ileri alma + iç / dış bağ kurgusu (üretici bu bakımda değişmedi — girdi §3).
- Eşiğin iade asıl fatura bağı (kldk2) ve kart tahsilatı bağı üzerindeki etkisi için elle senaryo.
- Kodda Y35-12'nin artık sayı belirlemeyen zincir biçimi sadeleştirilebilir (davranış değişmez — kovalanmadı).

## DOĞRULANMADI
- Yok (bütün sayılar elle hesap + iki TZ koşu ile).

## DENENMEYEN
- İkinci saat diliminde TAM mutasyon (görev: yalnız UTC). İki ardışık geri alma elle kurulmadı. Muhasebe kâhini okunmadı. Kâhin ↔ program karşılaştırması (`npm run test:kahin-cari`) ana oturumun. Devirli dosya kapsam dışı.

## Commit listesi (yedek dalı `claude/ajan-253-kb1f`)
bed9de8be (§58 yorum — koddan önce) · 7da40e2c5 (§47 notları) · bbec0f4f5 (model, mutantlar 497 / 498, d78, k46-01, araçlar) · 8bdf37ab5 (Kanıt: mutantlar + eski kırmızı) · 631e927e4 (rapor taslağı) · d9227e825 (Kanıt: G3) · aea7f7fdc (Kanıt: ilk öz test kırmızısı) · 8504ab09c (öz test saf zinciri) · a3b42abec (Kanıt: öz test yeşil) · e91a11d15 (rapor) · b1dc78925 (Kanıt: TAM mutasyon) · 401f6f197 (§58 netleşen + DENENMEYEN; Kanıt: ders 58) · (bu rapor commit'i)

## Ana oturumun yeniden koşacağı komutlar (kökten; `TMPDIR` ve `KANIT_DIR` kendi klasörü)
- Öz test: `TZ=UTC node tools/kanit.mjs kos kb1f-oz-test-utc -- python3 -I -B test/bagimsiz/cari/oz-test.py` ve `TZ=Europe/Istanbul … kb1f-oz-test-ist …` (≈ 10 dk her biri; beklenen 21646 / 21646).
- Yeni mutantlar: `python3 -I -B docs/kanit/2026-12-18/kb1f-yeni-mutant.py test/bagimsiz/cari/model.py test/bagimsiz/cari/senaryolar 497 498 424 441` (iki TZ; 4 / 4).
- Eski kâhin kırmızısı: `git archive 064532442 test/bagimsiz/cari | tar -x -C <kendi klasörün>` sonra `python3 -I -B docs/kanit/2026-12-18/kb1f-eski-kirmizi.py <kopya>/test/bagimsiz/cari/model.py test/bagimsiz/cari/senaryolar/d78-c5c-s-k3-2-geri-alinmamis-kilit-gunu.json test/bagimsiz/cari/senaryolar/k46-01-c5c-y46-1-geri-alma-sonra-ileri-alma-ic-ve-dis-bag.json` (iki TZ; 2 / 2 kırmızı).
- G3: `python3 -I -B docs/kanit/2026-12-18/kb1f-g3.py <kopya>/test/bagimsiz/cari/model.py test/bagimsiz/cari/model.py test/bagimsiz/cari/senaryolar test/bagimsiz/cari/uretici.py`.
- TAM mutasyon: `TZ=UTC python3 -I -B docs/kanit/2026-12-18/kb1f-tam-mutasyon.py test/bagimsiz/cari/model.py test/bagimsiz/cari/senaryolar test/bagimsiz/cari/uretici.py <1..4> 4` (her parça ≈ 2 dk).
- Elle tablo yazıcısı (yeniden üretim): `python3 -I -B docs/kanit/2026-12-18/kb1f-elle.py test/bagimsiz/cari/senaryolar` (idempotent).

## Okunan dosyalar (ders 5 beyanı)
- Okunan: CLAUDE.md, `docs/BAGIMSIZ-DOGRULAMA-PRENSIBI.md`, girdi `docs/devir/2.5.3-DEVAM/kb1f-kararlar.md`, görev metni `kb1f-istem.txt`; `test/bagimsiz/cari/KARARLAR.md` (başlıklar, §57 tamamı, §46 Y34-6 bölgesi, §47'nin S-K3-2 / Y35-12 / d78 satırları, C13.4, Y34-6 / Y35-12 geçen satırlar); `model.py` (`donem_kilitle`, `_kc40_kilit`, `_zincir250`, `_zincir250_ii`, `_lb`, MUTASYONLAR sonu); `oz-test.py` (başlık, `saf_zincir`, `saf_tyk`, `saf_net`, `basit`, §3 / §4 / §12 denetimleri); `senaryolar/` d78, k45-01 (biçim); bakım 45 araçları `docs/kanit/2026-12-13/kb1e-{eski-kirmizi,yeni-mutant,g3,tam-mutasyon}.py` ve kb1e kanıt özetleri; `/root/destek-ortam/yuk-kilit.sh`.
- OKUNMAYAN: `server/`, `client/`, `bulut/`, `packaging/`, `tools/` (kanit.mjs yalnız çalıştırıldı), program testleri (ders 58'deki beş test yalnız ÇALIŞTIRILDI), e2e / mutabakat / güvenilirlik / fixtures, öbür kâhinler, muhasebe kâhini, YAPIM-ASAMASI.json, BILINEN.json, kos.mjs, iş listeleri, öbür `docs/devir/**`, git geçmişinin içeriği. Kural kayması: YOK — kural yalnız girdinin A şıkkı + 12.12 şıkkının cümlesi ve kâhinin kendi belgelerinden.
- Ortam: yük ≈ 1–2,5 / 4 çekirdek, bellek grubu boş ≈ 13 GB, disk boş 11 GB. Kapsayıcı iş ortasında yenilendi (ana oturum bildirdi); kesilen koşu yoktu (öz test o an bitmişti; ilk sonucu kanıta girdi), commit'siz öz test düzeltmesi diskte korunmuştu.
