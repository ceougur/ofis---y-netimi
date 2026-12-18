# KB-1f RAPORU — Cari kâhini bakımı 46 (2.5.3; iki kullanıcı kararının çelişkisi = A)

ANA YANIT HAZIR: (öz test bitince yazılacak)

SÜREN KOŞU: kb1f-oz-test-utc ve kb1f-oz-test-ist (başlangıç 05:33 UTC; kanıt /root/destek-ortam/kb1f/kanit/2026-12-18/ → docs/kanit/2026-12-18/kb1f-oz-test-*.{json,log})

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
(süren — sonuç gelince)
