# KTA-IADE — rapor taslağı (adım adım; son ileti bu taslaktan)

Taban: t252-kta2-taban (2b5262568). Yedek dalı: claude/ajan-252-ktaiade.

SÜREN KOŞU (10.12 10:40 UTC; f7b719a70 — WeakMap düzeltmesi): (1) odaklı hız ölçümü af5 (eski/yeni dönüşümlü, flock -x); (2) mutasyon M3 / M8 / M10 son kodda; (3) kâhin / sürücü sen + taban sürücü — son-kos.sh (son-kos2.out); (4) komşu beş parça UTC (komsu-kos2-UTC.out). f287 üzerindeki ilk son-kos / komşu koşuları kod değiştiği için DURDURULDU (kahin-cari UTC 29806/29806 ve komşu p00 343/343 o kodda GEÇTİ; son kodda yeniden). Kanıt /root/destek-ortam/ktaiade/.

## 0 — Tasarım ve taban yeniden üretimi
- docs/devir/2.5.2-DEVAM/ktaiade-tasarim.md (commit b3a566475); ham çıktı docs/kanit/2026-12-10/ktaiade-0/ (iki TZ sayıları aynı).

## (a) S-KTAH-1 = A — commit 5b88aec29
- Gözlenen davranış: devirli dosyada Açık Faturalar'da devir satış kaleminin Kalan'ı, aynı carinin yeni yıldaki açık alış faturasıyla düşmüyor (devirsizdeki gibi belge bazında).
  Örnek (test/devir-ktaiade-a-acik.test.mjs): ≤K satış 1.200, yeni yılda açık alış 600 + bağsız tahsilat 100 → Açık Alacak önce 1.100 (X 500 + X2 600) → sonra 1.700 (X 1.100 + X2 600)
  = devirsiz 1.700. Açık Borç 600 (değişmedi). Cari bakiyesi 500 / 600, Alacak Yaşlandırma özeti, 120 = 1.100, Mutabakat — değişmedi (devirli = devirsiz).
- Değişen dosyalar: server/lib/obligation-queue.mjs (sonuçta sayılmayan `devirSide` — fatura durumu geçişinin devir kalemi Kalan'ı), server/routes/invoices.mjs (withDevirSide —
  allSettled'in iki dönüşünde entries haritasına sayılmayan alan; entries'in kendisi değişmez), server/lib/devir/open-items.mjs (devir kalemini devirSide'dan okur),
  test/devir-kta-is9-mahsup.test.mjs (Açık Alacak eşitliği geri alındı).
- Tabanda kırmızı (ayrı kopya /dev/shm/ktaiade-eski, t252-kta2-taban, yalnız yeni test): 'devirli Açık Faturalar özeti = devirsiz' — gelen [Açık Alacak 1.100, Açık Borç 600], beklenen
  [1.700, 600]. Ham: kanıt ktaiade-a-eski-UTC.
- Yeşil: UTC (ktaiade-a-UTC 10/10), Europe/Istanbul (ktaiade-a-Istanbul 10/10); yalnız (a) commit'i (5b88aec29) ayrı kopyada UTC 10/10 (ktaiade-a-yalniz-commit-UTC).

## (b) S-DKD2-3 = A — commit'ler c4f8f5f22 (sunucu), de54f7421 (istemci + e2e), 9d83f483a (Yenile), aa1932a83 (alıştan iade), e82635dec (v2.5.1)
- Devirden sonra geçen yılın (arşivdeki) faturasına iade: arama listesinde '<yıl> (Devredilmiş Yıl)' grubu, salt okunur ayrıntı (arsiv:<yıl>:<fatura>), iade edilebilir = arşiv miktarı −
  arşivdeki iadeler − yeni yıldaki iadeler; yazımda bağ açık faturada devir kalemine, kapanmış / taksitli faturada '' + arşiv başvurusu (archive_refs, devir_run '' — kullanıcıya ait,
  Devri Yenile silmez); defter / KDV / stok iade ayında, yeni yılda; e-Belge BillingReference asıl belge no + tarih. Arşiv dosyası iadeden önce / sonra bayt bayt aynı.
- Testler (iki TZ yeşil, tabanda kırmızı — neden 'arama listesinde geçen yılın faturası yok'): devir-ktaiade-b-iade (7), -b-yenile (3), -b-alis (3), -b-v251 (2), e2e senaryo-ktaiade-iade-devir-252 (19).
- Yenile ilk yazımda kırmızı (önceki commit de54f7421: başvuru devrin çalışma kimliğiyle → Yenile'de silindi, peşin faturanın iade kartında asıl fatura no boş) → 9d83f483a ile yeşil.

## (c) D4a TUR 14 İş 3 — commit bf5806229
- Devir planı açık alıştan iade kalemini 'Devir: <no> Alıştan İade (<gün>)' yazar (önce 'Devir: Cari Kalemi (<gün>)'); open-items returns: true ile 'sale' / isReturn satırı (devirsizle aynı:
  S1 120, S2 70 — Ocak geri ödemesi 50). Varsayılan AYNEN.
- BAŞ MİMAR KARARI GEREKİYOR: Açık Faturalar çağrısı (routes/report-center.mjs, sınır dışı) returns: true vermeli — öneri yaması + kanıt (yamayla Açık Faturalar devirli = devirsiz: 120 / 70).
  Alacak Yaşlandırma dilimi devirli 1–30 (devir özet satırı K+1) ↔ devirsiz Vadesi Gelmemiş — receivable-aging (sınır dışı) kararı. Satıştan iade için devir kalemi yok (net satır).

## KURU BİRLEŞİM (10.12 05:24 UTC; git merge-tree --write-tree HEAD <hedef>, yazma yok; betik ve çıktı kanıtta)
| Hedef | Uç | Sonuç | Benim değiştirdiğim dosyalarla ortak |
|---|---|---|---|
| claude/epic-thompson-w0lc2l | 6576db1ba | ÇAKIŞMASIZ | yok |
| claude/ajan-252-ktb | 171c5ccf7 | ÇAKIŞMASIZ | yok (ortak atadan beri ortak görünen preflight.mjs / integrity.mjs tabanın geçmişinden; ben dokunmadım) |
| claude/ajan-252-kta2 | c03daada6 | ÇAKIŞMASIZ | server/lib/obligation-queue.mjs (metin çakışması yok; birleşik sınamada koşulacak) |
| claude/ajan-252-ktapos | 5ea6d43b4 | ÇAKIŞMASIZ | server/lib/devir/plan.mjs (metin çakışması yok; birleşik sınamada koşulacak) |

## Hız ölçümü ve düzeltme (f287cb4f8)
- 100 bin temiz veri, iki sıra (eski→yeni, yeni→eski) + odaklı 9'ar tekrar: devirsiz Açık Faturalar ve Alacak Yaşlandırma benim kodumda ~%10–15 yavaş
  (Açık Faturalar medyan eski 568 / 487 / 681 / 636 / 810 / 740 ↔ yeni 711 / 560 / 735 / 779 / 875 / 913 ms). Tabanın obligation-queue.mjs'iyle kurulan varyant 729 / 806 = taban
  → neden (a)'nın her carinin kuyruk sonucuna 'side' geçişini kapanışla tutan tembel okuyucusu. Düzeltme: alan yalnız devir kalemi olan caride, değer olarak. 28 test iki TZ yeşil.
- Devirsiz yanıt özetleri (sha) eski = yeni (bayt eşitliği) bütün okumalarda.

- f287cb4f8 sonrası odaklı ölçüm 4 (altı açılış, eski/yeni dönüşümlü, GEÇERLİ olan 5): Açık Faturalar ≈ eşit (yeni 626 / 646 ↔ eski 563 / 638 / 681), Alacak Yaşlandırma yeni 1580 / 1628 ↔ eski 1300 / 1440 / 1435 ms (~%10 yavaş).
  Kuşku: satır durumu haritasına (entries) eklenen getter alanı. f7b719a70: devirSide sonucun ve haritanın DIŞINDA (modül düzeyi WeakMap); 28 test iki TZ yeşil (ktaiade-wm-*). Ölçüm 5 sürüyor.