# dk-ud4586d — 'kilit değişince kart' düzeltmesinin (S-UD4586-3 = A) TEK dar kontrolü — RAPOR TASLAĞI

Fark: e8f58a955..4a40408b3 (program: server/app.mjs, server/routes/invoices.mjs, server/routes/ledger.mjs; testler: test/ud4586d-kilit-degisimi-252.test.mjs, test/ud4586b-iade-kart-252.test.mjs).

SÜREN KOŞU: yok (taslak 3 — sonda3 / sonda4 koşuları bitti; son rapor yazılıyor).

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
Aynı mekanizmanın ikinci yolu BULGU 2'de (kilit kalkmışken iadenin İPTALİ).

Testin dişi (ders 59): test/ud4586d (e) bu yanlış yolu AYIRT ETMİYOR — verideki 10.12 kart tahsilatı 01.02'yi kapattığı için hem doğru hem yanlış kodda açık
taksit 01.04'te kalıyor (K2: '2027-04-01:30000' iki yolda aynı; B2 tamamen ödenmiş). Taksit vadelerini (veri tabanı dağılımı) ya da vadesi geçmiş taksitli bir
'bugün' iddia etmiyor.

En küçük düzeltme önerisi: relockOwnCards'ta küçültme kesilen taksitleri günlüğe alsın (ownCard'ın `log`'u — S238 = A düzeni) ve bu günlük kalıcı yazılsın
(ör. işaretli iadenin ödeme alanında ayrı bir alan); kilit yeniden konunca büyüme `restore` ile AYNI taksitlere geri yazılsın (iade iptalindeki 'aynı
taksitlere geri' yolu). Ya da (ii) yolu (kilit kalkınca kural o iade için kalıcı kalkar — BM-SORU-38 (4)'te tanımlı). Para / kapama kuralı GEREKMEZ
(beklenen sayı kilitli hâlin ve v2.5.1'in kendi sayısı); sınıf S-BITIS-1 = A ölçüsüyle (2) — FREN SORUSU ana oturumda.

## BULGU 2 — ORTA (Gecikmiş Borç, Alacak Yaşlandırma) — GERİLEME (e8f58a955'te ve v2.5.1'de yok) — BULGU 1 ile AYNI KÖK

Kilit kaldırıldıktan sonra kilit altında yazılmış (işaretli) iade İPTAL edilince kart iadesiz faturanın takvimine DÖNMÜYOR: kilit kalkarken silinen
01.02 taksiti geri gelmiyor, 300 TL 01.04'e ekleniyor. Bu durum iade iptal edildiği için KALICI (kart artık relock adayı değil; yeniden kilit ve yeniden
açılış düzeltmiyor — b3iptalKilit).

Betik: docs/kanit/2026-12-11/dk-ud4586d/sonda2.mjs, kurgular b1iptal / b1taban / b3iptalKilit (aynı veri: D 1.000, F 900 = 3 × 300, tahsilat yok, kilit 31.12,
10.01 iade 1 adet; bugün 15.03.2027). Ham çıktı: s2-yeni-utc.jsonl, s2-yeni-ist.jsonl (iki TZ aynı), s2-eski-utc.jsonl, s2-v251-utc.jsonl.

| kod | adım | kart taksitleri | açık taksit | F | bakiye | gecikmiş | yaşlandırma (gecikmiş dilimler) |
|---|---|---|---|---|---|---|---|
| taban (iade yok, 4a40408b3) | — | 01.02 / 01.03 / 01.04 × 300 | üçü | 900 | 1.900 | **1.600** | vadesi gelmemiş 300 / 0–30: 300 / 31–60: 300 / 90+: 1.000 — gecikmiş 1.600 |
| 4a40408b3 | kaldır → iade iptal | 01.03:300 **01.04:600** | 01.03:300 01.04:600 | 900 | 1.900 | **1.300** | vadesi gelmemiş 600 / 0–30: 300 / 31–60: 0 / 90+: 1.000 — gecikmiş 1.300 |
| 4a40408b3 | + yeniden 31.12, yeniden açılış | aynı | aynı | 900 | 1.900 | 1.300 | aynı |
| e8f58a955 | kaldır → iade iptal | 01.02 / 01.03 / 01.04 × 300 | üçü | 900 | 1.900 | 1.600 | — |
| v2.5.1 | kaldır → iade iptal | 01.02 / 01.03 / 01.04 × 300 (ownCutItems'tan geri) | üçü | 900 | 1.900 | 1.600 | — |

Kök neden: BULGU 1 ile aynı — relockOwnCards'ın küçültmesi kesilen taksitleri günlüğe yazmıyor; iade iptali (routes/invoices.mjs ~2777–2783) kartı iadenin
ownCutItems'ına göre geri büyütür, işaretli iadede bu alan BOŞ (kilitliyken kesim olmadı) → growForInvoice büyümeyi son taksite koyar. 2.5.1'de iade kartı
yazılırken kesip ownCutItems'a yazdığı için iptal aynı taksitlere döner.
En küçük düzeltme: BULGU 1 ile aynı tek değişiklik (kilit kalkınca kesilen taksitler kalıcı günlüğe — iade iptali ve yeniden kilit o günlükten 'aynı taksitlere
geri' büyür). Para / kapama kuralı GEREKMEZ (beklenen = iadesiz faturanın kendi takvimi, v2.5.1 ve e8f58a955 aynı).
