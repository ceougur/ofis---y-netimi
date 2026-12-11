# KTA-POS2 — tasarım notu (S-KTAPOS-2 = A, S-KTAPOS-1 = B, (2b); 2.5.2 devir turu)

Taban: `t252-ktapos2-taban` (a2564b477 = çalışma dalı 7d8bf76d5 + KTB 171c5ccf7 + KTA-2 bfa7d0816 + KTA-POS 8b792e41c). Yazan: KTA-POS2 kod ajanı. Bu not
kodlamadan ÖNCE yazıldı (adım 0); uygulamada değişen karar ilgili bölüme "UYGULAMADA" diye eklenir.

## 0. Tabanda yeniden üretim (iki TZ; banka POS'u ve ödeme kuruluşu; valör > K ve ≤ K)

Dünya: K = 31.12.2026, saat 05.01.2027 10:00 (sahte). "Ziraat POS" banka POS'u (%2,5 tek çekim, BSMV dahil — komisyon satış gününde) ya da aynı adla ödeme
kuruluşu (KDV hariç — komisyon aktarımda). Valör > K: satış 30.12 (valör 04.01.2027). Valör ≤ K: satış 24.12 (valör 28.12.2026, bankaya geçişi işlenmemiş).
Betik: `docs/kanit/2026-12-10/ktapos2-taban/dunya.mjs.txt`, `taban.mjs.txt`; ham çıktı `taban-kayit-stok-UTC.json`, `taban-kayit-stok-Europe-Istanbul.json`.

| Alt durum | Veri | Taban (UTC = Europe/Istanbul; 2 POS türü × 2 valör = 4 koşu her biri) |
| --- | --- | --- |
| (3) kayıt (dosya) tahsilatı | DOSYA-K1 kaydına 500 TL kartla (eski yol, `legacyCasePayments`) | ön izleme DURDURUR `pos-bekleyen-kismi`; kuru koşu 409 `on-denetim` (8 / 8) |
| (4) stok satışı | Toner 10 Adet açılış; 2 Adet × 150 = 300 TL peşin kartla | aynı — DURDURUR, 409 (8 / 8) |
| (2b) kısmi + kendi ≤K iadesi | 15.10 1.200 TL 3 taksit, iki taksit ≤K geçti, 28.12 100 TL iade | DURDURUR `kismi-iade` (KTA-POS sınaması tabanda iki TZ yeşil: `taban-iade-*.out`) |
| S-KTAPOS-1 | KTA-POS §9 örneği (taşınan 400, yeni yılda 300 iade, ikinci iade 500) | devirli 409 `pos-refund-exceeds` (`taban-tavan-*.out`) |

İletiler AYNEN (taban; neOldu'nun kalem cümlesi, valör > K):
- kayıt: "Ziraat POS: 30.12.2026 tarihli 500,00 TL tahsilat bir kayıt (dosya) tahsilatı olarak alınmış; bu tür yeni yıla bu sürümde taşınamıyor (valör 04.01.2027)."
  ne yapmalı: "Valörü son işlem tarihinden sonra olan tahsilat son işlem tarihinde bekleyen sayılır; bankaya geçmesini ya da devri beklemek bu nedeni gidermez." +
  "Kayıt tahsilatından alınmış POS tahsilatını program bu sürümde yeni yıla taşıyamıyor ve bunu ekrandan giderecek bir yol yok; destek ekibine başvurun."
- stok: "… 30.12.2026 tarihli 300,00 TL tahsilat bir stok satışında alınmış; bu tür yeni yıla bu sürümde taşınamıyor (valör 04.01.2027)." + aynı kalıp ("Stok satışından alınmış …").
- valör ≤ K (iki tür): "Valörü son işlem tarihinde ya da öncesinde olan tahsilat için: Banka › POS'ta bankaya geçişini işleyin — geçiş valör gününe yazılır ve tahsilat artık
  bekleyen sayılmaz (o gün Dönem Kilidi altındaysa önce kilidi o günün öncesine çekin)."
- S-KTAPOS-1 (devirli): "İade toplamı satışı aşıyor: satış 400,00 TL, önceki iadeler 300,00 TL, bu iade 500,00 TL." (devirsiz aynı istek 200).

## 1. Kurallar (S-D4A11-2 = A; KTA-X / KTA-POS ile AYNI)

Yeni yıl açılışı: POS alt hesabı B BRÜT / A 519 + ≤K'de yazılmış satış günü komisyonunun ters satırı (ödeme kuruluşunda 0). ≤K modül satırı (kayıt tahsilatı —
`payments`; stok satışı — `stock_moves`) ve işlem başlığı yeni yılda İZ olarak kalır: `devir_run` = bu devir, `devir_role` = 'pos'. Yeni yıl okuyucuları izi İZ sayar:
tutar 0; stokta MİKTAR 0 / değer 0 / maliyet etkisi 0 (stok açılışı K miktarını zaten taşır). Para okuyucuları (para satırı kaynağı, POS denetiminin `pos:source`'u,
Ana Defter'in devir POS maddesi, 519 beklenen) izi POS kaydının karşılığı olarak okur. Çift sayım YOK; devirli = devirsiz.

## 2. Göç 67 (BAŞ MİMAR KARARI BM-KTAPOS-R (2) — seçenek A)

- `stock_moves.devir_role TEXT NOT NULL DEFAULT ''` (+ kısmi dizin `WHERE devir_role <> ''`).
- `payments.devir_run TEXT NOT NULL DEFAULT ''` ve `payments.devir_role TEXT NOT NULL DEFAULT ''` (payments'ta 'devir koşusu' sütunu HİÇ yoktu — göç 56 onu atlamıştı;
  iz bu turda ilk kez payments'a yazılıyor: budama `notTrace`, Devri Yenile ve Geri Al aynı `devir_run` düzeniyle; + iki kısmi dizin).
- `pos_sales.devir_base TEXT NOT NULL DEFAULT ''` — S-KTAPOS-1 = B ve (2b) için: yeni yıl kopyasında kısmi taşınan kaydın ASIL değerleri (JSON: brüt, komisyon, vergi;
  yeni yılda bulunmayan ≤K iadelerinin brüt / komisyon iadesi / vergisi). '' = devirle kısmi taşınmadı (eski her satır). POS iade denetimi yalnız dolu olanda okur.
- Eski her satır '' → devirsiz dosyada hiçbir sayı / ileti değişmez. Eşgüçlü (addColumn). Numara 67 (64–66, 68 boş; 69 KTA-IADE'nin) — dizide sıralı.

## 3. OKUYUCU TABLOSU (git grep `stock_moves` / `payments` — server/**, göç dosyası hariç; tahmin değil)

İz kuralları: G = görünmez (satır süzülür), M = para kaynağı olarak OKUNUR (değişmez ya da devir POS maddesine çevrilir), — = etkilenmez (neden).

### stock_moves
| Okuyucu | dosya:satır | İz | Sınama |
| --- | --- | --- | --- |
| Stok kartı hareketleri + yürüyen miktar | routes/stock.mjs:86 movesOf | G | stok kartı devirli = devirsiz |
| Stok Listesi miktar / değer | routes/stock.mjs:120 list | G | Stok Listesi devirli = devirsiz |
| Stok kartında faturalı hareket sayımı | routes/stock.mjs:344 | — (iz faturasız) | — |
| Stok önbellek parmak izi | routes/stock.mjs:913 | — (yalnız önbellek anahtarı) | — |
| Stok Değerleme (FIFO / ortalama) | lib/stock-valuation.mjs:84 | G | Stok Değerleme devirli = devirsiz |
| Rapor Merkezi Stok Hareketleri | routes/report-center.mjs:2943 | G | rapor devirli = devirsiz |
| Rapor Merkezi stok özeti | routes/report-center.mjs:2980 | G | aynı |
| Mutabakat stok miktarı (liste ↔ ham) | lib/integrity.mjs:674 | G (iki taraf) | devirli Mutabakat yeşil |
| Mutabakat stok miktarı (kapsamlı) | lib/integrity-scope.mjs:704 | G | aynı |
| Mutabakat `NOT (qty > 0)` | lib/integrity.mjs:772, integrity-scope.mjs:722 | — (iz miktarı 2 > 0 kalır) | aynı |
| Mutabakat stok ↔ cari | lib/integrity.mjs:761 / 770 | — (iz `pay='cash'`) | — |
| Para satırı kaynağı 7 | lib/bank/money-lines.mjs:64 | M (108.POS) | Alt Hesap Mizanı = devirsiz |
| POS denetimi `pos:source` | lib/bank/pos.mjs:1375 | M (değişmez) | Mutabakat yeşil |
| Ana Defter stok satırları | routes/ledger.mjs:296 | M → devir POS maddesi (K+1 B 108.POS / A 519; 600 yazılmaz) | Ocak 108 / 519, Hesap Mizanı |
| Ana Defter açılış stoku | routes/ledger.mjs:299 | — (yalnız `is_opening = 1`) | — |
| 519 beklenen / Alt Hesap Mizanı | lib/bank/pos-commission.mjs:116 devirPosTraceOf | M (iz brütü eklenir) | Mutabakat 519, Alt Hesap |
| Devir planı K miktarı (sonraki devir) | lib/devir/plan-reader.mjs:301 | G | iki devir art arda (DENENMEYEN ise rapora) |
| Devir değişmezi (açılış miktarı) | lib/devir/apply.mjs:910 | G (yalnız açılış) | devir kuru koşusu |
| Devir değişmezi (K miktarı, canlı) | lib/devir/devir-worker.mjs:121 | G | aynı |
| Devri Yenile iz işareti / silme | lib/devir/renew.mjs:277 / 300 | rolü bilen (aşağıda §5) | Yenile sınaması |
| Devri Yenile karşılaştırması | lib/devir/renew.mjs:360 | — (iki şemada aynı iz; simetrik) | Yenile sınaması |
| Geri Al sayımı | lib/devir/undo.mjs:175 | — (`devir_run` dolu satır zaten sayılmaz) | Geri Al sınaması |
| Hareket düzenleme / silme koruması | routes/stock.mjs:536 / 604 assertNotDevirRow | — (iz `devir_run` dolu → korunur) | — |
| Cari / fatura ekstre bağları | lib/accounts.mjs:113, account-lines.mjs:11, routes/accounts.mjs:1197 / 1245, routes/invoices.mjs:767 / 3061 | — (iz carisiz kart satışı, `pay='cash'`; faturasız) | — |
| Kural 249 defteri | lib/ledger-rule-249/ledger-rows.mjs | — (YAZILMAZ; KTA-X'in cari izinde de süzülmüyor) | — |

### payments (kayıt tahsilatı)
| Okuyucu | dosya:satır | İz | Sınama |
| --- | --- | --- | --- |
| Para satırı kaynağı 1 | lib/bank/money-lines.mjs:37 | M | Alt Hesap = devirsiz |
| POS denetimi `pos:source` | lib/bank/pos.mjs:1372 | M (değişmez) | Mutabakat yeşil |
| Ana Defter kayıt tahsilatı satırı | routes/ledger.mjs:92 | M → devir POS maddesi (336.90 yazılmaz) | Ocak 108 / 519 / 336 |
| Mutabakat 336 beklenen | routes/ledger.mjs:555 | G (iz 336'ya katılmaz; ≤K tahsilatlar budandı, alt defter açılışı göç 60'tan) | Mutabakat 336 yeşil |
| 519 beklenen / Alt Hesap Mizanı | lib/bank/pos-commission.mjs:116 | M | aynı |
| Kayıt tahsilat analizi (vade / rapor girdisi) | lib/insight/case-collections.mjs:21 | G | kayıt tahsilatı toplamı devirli = budanmış |
| Kayıt listesi tahsilat sütunu | routes/workspace.mjs:98 | G | kayıt detayı |
| Kayıt detayı tahsilatları + toplam | routes/workspace.mjs:370 / 379 | G | kayıt detayı |
| Genel Bakış tahsilat sayısı | routes/workspace.mjs:700 | G | — |
| Kayıt tahsilatı düzeltme / silme | routes/workspace.mjs:456 / 463 / 496 | iz DÜZENLENEMEZ / SİLİNEMEZ (devir satırı koruması) | sınama |
| Profil (modül varlığı, kayıt ödeme zamanı) | lib/profile.mjs:180 / 428 | G | — |
| Raporlar (cari ekstre / nakit akış — kayıt) | routes/reports.mjs:143 | G | — |
| Rapor Merkezi Kayıt Tahsilatları | routes/report-center.mjs:3051 | G | rapor devirli = devirsiz (Ocak) |
| Tablodan Aktar (kapalı; 410) | routes/plan-transfer.mjs:88 / 192 / 538 | G (iz karta taşınmaz) | — |
| Vade / rapor parmak izi | routes/dues.mjs:39, routes/reports.mjs:69 | — (önbellek anahtarı) | — |
| Kayıt birleştirme | lib/dataset-bonds.mjs:584–596 | — (iz anahtarla birlikte taşınır; para dışı) | — |
| Silinenler'den geri yükleme | routes/trash.mjs:389 | — (iz silinemez → çöpe düşmez) | — |
| Kasa | lib/cash-opening.mjs:61 | — (iz `method='card'`) | Kasa tahsilat raporu = devirsiz |
| Devir planı POS kümesi | lib/devir/plan-reader.mjs:102 | kaynak olarak okunur (artık DESTEKLENİR) | ön denetim |
| Budama / Yenile / Geri Al | apply.mjs:444, renew.mjs:277 / 300, undo.mjs:175 | `devir_run` düzeni | sınama |

## 4. Uygulama yeri

- `plan-reader.mjs` posCarryOf: `kayit-tahsilati` / `stok-satisi` nedenleri kalkar; (2b) `kismi-iade` yalnız veri onarımı isteyen uçta kalır (§6).
- `apply.mjs` keepPosTrace: payments / stock_moves izini işaretler (`devir_run`, `devir_role 'pos'`); pruneNewYear `notTrace` payments / stock_moves'a genişler.
  carryPartialPos: kısmi kaydın `devir_base`'ini yazar; (2b)'de iade kaydı da aynı kuralla (yalnız ≤K bankaya geçmemiş kalemleri) taşınır.
- `routes/ledger.mjs` devir POS bloğu: payments / stock_moves izi `traceVoucher`'a (K+1 B 108.POS / A 519) ve kaynak satırlardan çıkar.
- `pos-commission.mjs` devirPosTraceOf: payments / stock_moves izini okur.
- Stok / kayıt okuyucuları: §3 tablosundaki G satırları `devir_role = ''` süzgeci (sütun yoksa süzgeç yok).
- `pos.mjs` writeRefund: `devir_base` doluysa üst sınır ve iade dağılımı asıl değerlerle (§5).

## 5. S-KTAPOS-1 = B ve Devri Yenile

- POS iade denetimi: üst sınır = asıl brüt (`devir_base.gross`), önceki iadeler = yeni yıldaki etkin iadeler + `devir_base`'teki yeni yılda olmayan ≤K iadeler; ret iletisi
  "satış 1.200,00 TL, önceki iadeler …, bu iade …" (devirsizdeki cümle). İade dağılımı (`refundSchedule`'ın `sale` ve `before` girdisi) asıl değerlerle → iade kalemleri
  devirsizle aynı. Devirsiz dosyada `devir_base` boş → denetim bayt bayt aynı (iletiler dahil).
- Devri Yenile: 3b adımı izi işaretlerken rolü süzer (`devir_role = 'pos'` olan tablolarda yalnız iz rolü); 4. adımın `devir_run` silmesi yeniden işaretlenmiş izi
  silmez (stok miktarı bozulmaz; iz bir kez). Geri Al: değişmez (yedekten dönüş).

## 6. (2b) kendi ≤K iadesi olan kısmi kayıt

Asıl satış: K ve öncesinde bankaya geçmiş taksitler eski yılda; bekleyen taksitler yeni yıla (KTA-POS kuralı). İade kaydı: kalemleri asıl satışın taksit sırasına bağlı (iade,
yapıldığı gün bekleyen taksitlere sondan başa, artanı iade valörüne). Taşıma iade kalemlerini YENİDEN DAĞITMAZ: iade kaydı da yalnız K'de bankaya geçmemiş kalemleriyle
taşınır (kısmiyse başlığı kalan kalemlere çekilir), iz tutarı aynı. Yeni yılda bulunmayan (≤K bankaya geçmiş) iade kısmı asıl satışın `devir_base`'ine yazılır (iade
denetimi için). Dağılım verinin kendisinden okunur; iki okumaya izin veren durum görülürse KODLANMAZ → KULLANICIYA SORULMALI.

## 7. NASIL BOZULUR (testler buradan)

1. Sıra: önce stok açılışı / sonra POS satışı; önce iade sonra ikinci taksit aktarımı.
2. Valör K'den önce (24.12 → 28.12, işlenmemiş) / tam K günü / K'den sonra (30.12 → 04.01).
3. Gece yarısı İstanbul ↔ UTC: bütün koşular TZ=UTC ve TZ=Europe/Istanbul.
4. İki devir seçeneği (borç-alacak / sadece bakiye).
5. Devri Geri Al → yeniden devir (iz iki kez yazılmaz); Devri Yenile (iz bir kez; stok miktarı bozulmaz); yeni yılda bankaya geçiş işlendikten sonra Yenile.
6. v2.5.1'den gelen veri (stok); 2.4.5 öncesinden gelen kayıt tahsilatı verisi (v2.4.4 gerçek kodu → v2.5.1 → bu sürüm).
7. Aynı kayıtta iki POS tahsilatı (biri bekleyen, biri ≤K bankaya geçmiş); aynı stok kartında iz + yeni yılda gerçek hareket; eksi stoklu kart.
8. İz satırının stok değerlemesine / ortalama maliyete / FIFO'ya girmesi.
9. Kısmi iade ((2b)), komisyon KDV'li (ödeme kuruluşu — ters satır 0).
10. Yedekten geri yükleme sonra devir (şema kapısı, geri yükleme, zincirleme göç — göç 67).

## 8. DERS 59 — hangi yanlış kod bu testi geçerdi?

| Sınama | Yanlış kod | Ayırt eden |
| --- | --- | --- |
| Stok Listesi / kart miktarı devirli = devirsiz (8 Adet) | iz miktara girer | 6 Adet |
| Stok Değerleme devirli = devirsiz | iz FIFO / ortalamaya girer | değer 600 ↔ 800 / birim maliyet farkı |
| Ocak 108 borç = brüt, 519 = 0 | iz 600 / 336'ya da yazılır, ters komisyon unutulur / iki kez | 108 / 519 / 600 bakiyeleri |
| Mutabakat 336 yeşil | iz 336 beklenenine girer | 336 beklenen ↔ bulunan farkı 500 |
| Kayıt detayı / Kayıt Tahsilatları raporu | iz görünür | ≤K tahsilat yeni yılda görünür |
| S-KTAPOS-1 ikinci iade 500 kabul (devirli = devirsiz 200) | üst sınır taşınan kısım (400) | 409 |
| S-KTAPOS-1 ileti "satış 1.200,00 TL, önceki iadeler 300,00 TL" | ileti taşınan kısmı / yalnız yeni yıl iadelerini yazar | "satış 400" / "önceki iadeler 0" (ikinci veri: ≤K iadeli kayıt) |
| (2b) iade kalemleri devirli = devirsiz | iade yanlış taksitten düşülür / yeniden dağıtılır | kalem valörü / brüt farkı |
| Devri Yenile sonrası stok miktarı | Yenile izi rolsüz siler / iki kez yazar | 8 ↔ 10 / 6 |
