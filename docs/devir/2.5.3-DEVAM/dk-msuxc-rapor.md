# DAR KONTROL dk-msuxc — RAPOR (21.12.2026; fark t253-msux-aday2..t253-msux-aday3 = 4e22e27ad)

**HÜKÜM: KARARA AYKIRI ya da GERİLEME bulgusu YOK (YÜKSEK / ORTA YOK).** Oturumda kilit × fiyat / alış / çıkış / sayım / iade / satış / tür / silme sıralarının hepsinde oturumun ekranları, arşiv, yeni yıl, koşu numaraları ve değerleme kartları kâhinle 0 fark; dondurma ortasında Bitir, Vazgeç, süre aşımı ve kapanışta da sonuç doğru, açık dosya kalmadı. Farktan ÖNCE de var olan üç program davranışı bulundu (S1–S3; t253-son-aday'da da aynı): bu farkın konusu değil ama S1 ve S2 para sayısına / yenilemenin bitirilebilmesine dokunuyor, ana oturum ve kullanıcı görmeli.

Betikler ve ham çıktılar: `docs/kanit/2026-12-21/dk-msuxc/`. Kâhin: aynı adımları devirden önce yapan ikinci kurulumun kendi devri (`ortak.mjs karsilastir`).

## Bulgular (bu farkın)
YÜKSEK / ORTA yok. DÜŞÜK iki kalem:
- **D-1 (yorum 2; DÜŞÜK).** Süren dondurmanın durmasını bekleyen bir kilit isteği (başka pencere) uçuştayken Bitir'e basılırsa istek `500 "Sunucu işlemi tamamlayamadı."` alır. Kilit uygulanmaz, Bitir doğru biter, arşivde Mutabakat yeşil, açık dosya 0 (`b1-kesilme.mjs s5`, `b1-s4s5-utc.txt`). Yalnız kancayla uzatılmış dondurmada görüldü; gerçekte pencere bir parça yazımı kadar (ms). Kök neden: `PUT period-lock` `snapshots.cancel()`'ı beklerken oturum örneği kapanıyor, sonraki işlem kapalı bağlantıda düşüyor (server/routes/ledger.mjs). Öneri: sonraki sürüm; oturum kapandıysa açık Türkçe 409.
- **D-2 (yorum 5; test).** Mutant M3 (`canWrite` oturumda HER ZAMAN açık) yeni iki kabul testinde yeşil kalıyor: "kilit değişmediyse yazmaz" koşulunu tutan test bu ikisi arasında yok. Dosyanın öbür 11 testini M3'e karşı koşmadım. Programın kendisi doğru (c1).

## NE ARA
| Madde | Sonuç |
|---|---|
| (a) yorum 1–5 | denendi: a1, a2 / b1 / c1 / d1 + e1 + b1 / m1 |
| (b) arka arkaya / aynı anda iki kilit + fiyat | denendi (b1 s2): 200 / 200 / 200; son kilit 30.11 = donmuş 30.11, bekleyen yok, Mutabakat yeşil |
| (b) dondurma sürerken kilit yeniden değişir | denendi (b1 s1): iki koşu bırakıldı, 5. koşu Bitir'de kendi numarasıyla bitti; kâhinle 0 fark |
| (b) çift Bitir | denendi (b1 s2): 200 ve 409 oturum-durumu; iş done |
| (b) büyükçe dönem, kancasız | denendi (d1): 3.000 hareket (4.510 satır). Kilit yanıtı 216 ms'de `bekleyen koşu 4` ile döndü (Bitir kesti), iş parçacığı koşu 4'ü 902 satırla bitirdi; kâhinle 0 fark |
| (b) ikinci yıl devri | denendi (e1): 2027 oturumu; 30.12.2026'ya kilit 409 devir-base-lock (kâhinle aynı); 0 fark |
| (c) devirsiz yılda kilit | denendi (d2): 12 adımlık dizi, ekranlar + koşular t253-son-aday ile bayt bayt aynı (152.834 bayt) |
| (d) oturum ↔ arşiv sayıları | denendi (g1): ara günlerin 4 raporu ve bütün stok değerleri aynı, K'de toplam aktif aynı; K'nin bilanço / gelir / mizan DÜZENİ kapanış fişleri yüzünden farklı (kâhinde de öyle). Son kilitten SONRA fiyat değişirse K'nin stok değeri değişir → S1 |

## BAŞ MİMAR YORUMLARI
1. **UYUYOR.** 5 elle dizi (tür, silme, iade, tahsilat, satış, çıkış, sayım, kilidi kaldırma) + 28 tohumlu rastgele dizi (1–10 UTC, 11–28 Europe/Istanbul): 28'inin 24'ünde Bitir tamamlandı ve bütün karşılaştırmalar 0; 4'ünde (3, 4, 20, 22) oturum ekranları 0 fark ama Bitir S2 yüzünden durdu. Karşılaştırmanın dişi: aynı betik aday2'de fark buluyor (tohum 5: 31.10 stok 272.000 ↔ 939.500 kuruş).
2. **UYUYOR.** Bitir (s1, d1), Vazgeç (1,7 sn, kopya silindi), süre aşımı, kapanış + yeniden açılış (kopya temizlendi, canlı ve arşiv aynı), temizlik sürerken Bitir (s8), başka nedenle durup sürdürme (s4): hepsi doğru, yarım satır karışmadı.
3. **UYUYOR.** Kilit değişmeden: açılış, okumalar ve 2,5 sn sonrası dosya özeti aynı; reddedilen kilit isteği yazmıyor; durmuş Bitir'den sonra yeniden açılan oturum da yazmıyor. Yenilemenin çıktısı t253-son-aday ile bayt bayt aynı (kilitli ve kilitsiz dosya).
4. **UYUYOR.** Çalışma yılının koşuları / kartları / satırları her dizide aynı; e1'de 001'inki de; s3 ve s6'da arşiv özeti aynı. Oturum kapandıktan sonra açık `yenile-*` dosyası 0 (Linux). Windows denenmedi.
5. **DİŞLİ, bir eksikle.** M1 (yalnız yıl sonu kilidinde donar) → 1.500 ≠ 1.000 kırmızı; M2 (yıl sonu kilidinde donmaz) → kırmızı; M3 yeşil (D-2).

## KULLANICIYA SORULMALI
Bu fark için yok. S1 düzeltilecekse para sayısı kuralıdır (ders 43): **A)** devir, kilit anında donmuş kartı arşivde korur (bu veride K stoku 2.720,00; yeni yılın açılışıyla tutarlı) — öneri, kararın (C) metni bunu söylüyor; **B)** bugünkü gibi devir günündeki kart (3.413,00); **C)** uç durum böyle kalsın (BİLİNEN SINIR).

## SONRAKİ SÜRÜME (farktan önce de var; t253-son-aday'da yeniden üretildi)
- **S1 — Devir, kilitli yılın stok değerini değiştiriyor** (`g2-devir-degerleme.mjs`; oturumsuz, düz devir). Kilit 31.12, kart 100 → kart 199 → devir: K'nin stok değeri devirden önce 2.720,00, arşivde 3.413,00 (ürün: 700,00 → 1.393,00); yeni yılın açılışı 700,00. İki kodda aynı. Kök neden: arşiv adımı kilidi K−1'e çekip K'yi yeniden donduruyor (server/lib/devir/apply.mjs:292 açıklaması), kart o anki hâliyle yeniden okunuyor (arşiv kartları: koşu 1 = 100, koşu 3 = 199). Karar C'ye aykırı görünüyor ("kart düzeltmesi kilitli yılı değiştirmez"). Yenileme aynı sonucu verdiği için F1'e aykırı değil.
- **S2 — Taksitli faturanın iadesi oturumda girilince Bitir hep duruyor** (`a3`, `a5`, `a6`). İleti "1 kart hem oturumda hem yeni yılda değiştirilmiş" diyor; yeni yılda kimse değiştirmedi. t253-son-aday'da kilitsiz dosyada aynı; kilitli dosyada kilit fatura tarihinin öncesine alınır ya da kaldırılırsa (aday2 ve aday3) aynı, kilit 31.10'da kalırsa geçiyor. Kâhin devrediyor. Kök neden: devir yeni yılda kartın `invoice_id`'sini boşaltıyor, server/lib/devir/renew.mjs:57 `DEVIR_TOUCHED.plans` bu sütunu saymıyor → satır "değişmiş" sanılıyor. En küçük düzeltme: sütunu listeye eklemek ve güncellemede yeni yıldaki boş değeri korumak.
- **S3 — "K sonrası" durağının 1. adımı işe yaramıyor** (`a4-ksonrasi-sil.mjs`): oturumda yanlışlıkla girilen Ocak kasa satırı silinince Bitir yine `k-sonrasi` ile duruyor; tek çıkış Vazgeç (iletinin 4. adımı). İki kodda aynı. Kök neden araştırılmadı.
- D-1 ve D-2.

## DOĞRULANMADI
S3'ün kök nedeni. D-1'in kancasız, gerçek sürede oluşup oluşmadığı.

## DENENMEYEN
Ekran (Playwright): fark ekrana dokunmuyor, uçtan uca senaryo ana oturumda. Windows'ta dosya silme / takas: ortam yok, CI'de görülmeli. b1, c1, d1, d2, e1, g1, g2 yalnız UTC'de; Europe/Istanbul yalnız 18 rastgele dizide (bu farkta bulgu iddiası yok). Devri Yenile'nin 001'in KENDİ oturumunda dondurması, 2.4.9 kurallı donmuş dosya, 100.000+ satır.

## OKUNAN DOSYALAR
CLAUDE.md, BAGIMSIZ-DOGRULAMA-PRENSIBI.md, görev metni, karar dosyası; server/lib/ledger-snapshots.mjs, server/routes/ledger.mjs, server/lib/devir/devir-worker.mjs, renew.mjs, server/routes/devir.mjs, server/app.mjs, server/routes/stock.mjs (ilgili bölümler); test/msux-oturum-kilidi-253.test.mjs, senaryo-msux-253.mjs (fark), test/helpers.mjs, test/banka-210-ortak.mjs, test/fixtures/devir-d4b1 / d4b2 / d4c1-ortak.mjs, d4c2-yenile-ortak.mjs. docs/erp/C3 ve C6 tasarım belgelerinden yalnız arama satırları.
Not: a2 çıktılarındaki `oturumArsiv=40`, oturumdaki Ocak satırlarından gelir (karşılaştırma dışı; doğrusu g1).

SÜREN KOŞU: yok. Kod kopyaları kaldırıldı.
