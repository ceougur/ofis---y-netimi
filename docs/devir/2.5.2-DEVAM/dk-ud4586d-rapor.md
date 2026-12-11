# dk-ud4586d — 'kilit değişince kart' düzeltmesinin (S-UD4586-3 = A) TEK dar kontrolü — RAPOR TASLAĞI

Fark: e8f58a955..4a40408b3 (program: server/app.mjs, server/routes/invoices.mjs, server/routes/ledger.mjs; testler: test/ud4586d-kilit-degisimi-252.test.mjs, test/ud4586b-iade-kart-252.test.mjs).

SÜREN KOŞU: yok (taslak 1 — ilk bulgu yazıldı; öbür NE ARA maddeleri sürüyor).

## BULGU 1 — ORTA (para sayısı: Gecikmiş Borç, Alacak Yaşlandırma) — GERİLEME (e8f58a955'te yok, v2.5.1'de yok)

Kilit kaldırılıp (ya da faturanın gününden önceye geri alınıp) aynı güne YENİDEN konunca kart "kilitteki hâline" DÖNMÜYOR: toplamı ve açığı aynı,
ama kilit kalkarken kesilen taksitler geri büyürken ESKİ vadelerine değil SON taksite yığılıyor → açık taksit daha geç vadeye kayıyor → Gecikmiş Borç
ve Alacak Yaşlandırma dilimleri kilitli hâlden FARKLI (BM-SORU-38 (4) 'kart kilitteki hâline döner (bugünkü kilitli sayılar)' ve testin kendi
'DEĞİŞMEZ İDDİA'sı — gecikmiş kilitli hâldekiyle AYNI — bozuluyor).

Betik: docs/kanit/2026-12-11/dk-ud4586d/sonda.mjs, kurgu K2n (ve K2n2 — iki adım 30.11 → 31.12). Veri: D 01.11.2026 1.000; F 01.12.2026 900 = 3 × 300
(01.02 / 01.03 / 01.04.2027); kart tahsilatı YOK; kilit 31.12.2026; 10.01.2027 F'ye 1 adet iade (300, işaretli); bugün 15.03.2027 (sahte saat).
Komut: `ROOT=<kod> NOW=2027-03-15T10:00:00+03:00 TZ=<UTC|Europe/Istanbul> node sonda.mjs K2n` — ham çıktı s1-*.jsonl (iki TZ aynı).

| kod | adım | kart taksitleri (veri tabanı) | açık taksit | F | D | bakiye | gecikmiş | yaşlandırma (gecikmiş dilimler / toplam gecikmiş) |
|---|---|---|---|---|---|---|---|---|
| 4a40408b3 | kilitli | 01.02:300 01.03:300 01.04:300 | 01.03:300 01.04:300 | 600 | 1.000 | 1.600 | **1.300** | 300 + 1.000 = 1.300 |
| 4a40408b3 | kilit kaldır | 01.03:300 01.04:300 | 01.03:300 01.04:300 | 600 | 1.000 | 1.600 | 1.300 | 1.300 |
| 4a40408b3 | yeniden 31.12 | 01.03:300 **01.04:600** | **01.04:600** | 600 | 1.000 | 1.600 | **1.000** | **1.000** (300 gecikmişten çıktı) |
| 4a40408b3 | yeniden açılış | aynı | 01.04:600 | 600 | 1.000 | 1.600 | 1.000 | 1.000 |
| e8f58a955 | yeniden 31.12 | 01.02:300 01.03:300 01.04:300 | 01.03:300 01.04:300 | 600 | 1.000 | 1.600 | 1.300 | — |
| v2.5.1 | her adım | 01.03:300 01.04:300 | 01.03:300 01.04:300 | 600 | 1.000 | 1.600 | 1.300 | — |

Kilitli hâlde ve 2.5.1'de 01.03 taksiti (300) 15.03'te GECİKMİŞ; kaldır → yeniden koy döngüsünden sonra açık 300 01.04'e kaydı, Gecikmiş Borç 1.300 → 1.000,
yaşlandırma 300 TL'yi gecikmiş dilimden çıkarıyor. Bakiye, F açığı, D doğru. Kalıcı: yeniden açılışta da aynı (açılış onarımı toplamı doğru bulduğu için dokunmuyor).
İki yol (BM-SORU-38 (4)'ün (i) ve (ii)) bu veride AYNI doğru sayıyı (1.300) verir; program ikisinden de farklı.

Kök neden: routes/invoices.mjs relockOwnCards → ownCard (~2464): kilit kalkınca shrinkPlan kartı 'due' sırasıyla keser (01.02 taksiti silinir), kesilen
taksitler HİÇBİR yere yazılmaz (iade yazımındaki ownCutItems günlüğü yok — `log` verilmiyor); kilit yeniden konunca growForInvoice (routes/plans.mjs ~1942)
`items` olmadan çağrılır → büyümenin tamamı SON taksite eklenir (01.04: 300 → 600). İade kuralı (kilitliyken iade en eski açık taksiti kapatır) bu kez 01.03'ü
kapatıyor; açık kalan 300'ün vadesi 01.03 değil 01.04.
Aynı mekanizma: işaretli iadenin kilit kalkmışken İPTALİ / Düzenle'si de (ownCutItems boş — kilitliyken kesim olmadı) kartı son taksite büyütür (sınaması aşağıda, sürüyor).

Testin dişi (ders 59): test/ud4586d (e) bu yanlış yolu AYIRT ETMİYOR — verideki 10.12 kart tahsilatı 01.02'yi kapattığı için hem doğru hem yanlış kodda açık
taksit 01.04'te kalıyor (K2: '2027-04-01:30000' iki yolda aynı; B2 tamamen ödenmiş). Taksit vadelerini (veri tabanı dağılımı) ya da vadesi geçmiş taksitli bir
'bugün' iddia etmiyor.

En küçük düzeltme önerisi: relockOwnCards'ta küçültme kesilen taksitleri günlüğe alsın (ownCard'ın `log`'u — S238 = A düzeni) ve bu günlük kalıcı yazılsın
(ör. işaretli iadenin ödeme alanında ayrı bir alan); kilit yeniden konunca büyüme `restore` ile AYNI taksitlere geri yazılsın (iade iptalindeki 'aynı
taksitlere geri' yolu). Ya da (ii) yolu (kilit kalkınca kural o iade için kalıcı kalkar — BM-SORU-38 (4)'te tanımlı). Para / kapama kuralı GEREKMEZ
(beklenen sayı kilitli hâlin ve v2.5.1'in kendi sayısı); sınıf S-BITIS-1 = A ölçüsüyle (2) — FREN SORUSU ana oturumda.
