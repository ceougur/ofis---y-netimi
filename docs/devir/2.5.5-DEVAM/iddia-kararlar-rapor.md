# 2.5.5 — İDDİA SINAMASI "kararlar" (25.12.2026)
Kod 8499a3f30. Betikler ve ham çıktı: /root/destek-ortam/iddia-255/kararlar/ (a, b, c, d, e, f2, g, h, i, j; .mjs / .log). Koşu gerçek programla, sahte saatle; ekran Playwright ile (g, h).
SONUÇ: 41 kararın 38'i DOĞRU, 1'i YANILTICI, 2'si DENENMEDİ. Para sayısını, veriyi ya da deviri bozan aykırılık bulunmadı. Beş DÜŞÜK bulgu var, biri bu YANILTICI karar.

| Karar | Hüküm | Kanıt |
|---|---|---|
| S-254-DK5 = A | DOĞRU | iki örnek: Gecikmiş 150 ve 130, devirsiz = 2.5.5 devri = 2.5.4 devri (e2) |
| S-254-KART-KALAN = B | DOĞRU | 900'lük kart, 100 Alacak Yaz → Kalan 800 (a) |
| S-255-1 = A | DOĞRU | 28.12 ve 20.11 faturaları 03.01'de iptal → ters kayıt 31.12; mahsupluysa 409 + yol; mahsup geri alınınca iptal oluyor (a2); pencere 31.12.2026 yazıyor (h) |
| S-255-2 = A | DOĞRU | ekstre boş, peşin Kasa 6.000 → 0, kilitli ayda 409 (a, a2) |
| S-255-3 = A | DOĞRU | iptal edilmiş, mahsuplu satış ve KDV dönemi mahsuplu alış: Sil 409; dönemi açık alış 200 (a) |
| S-255-6 = A | DOĞRU | 9.000 kira: hatırlatmada elenir, kartta Gecikmiş 9.000 (d) |
| S-255-7 = A | DOĞRU | 500 → 300; 31.12 kilidinden sonra 300, Mutabakat temiz (2.5.4: 500, kırmızı) (c) |
| S-255-9 = A | DOĞRU | 900 / 100 alış → 800; 700 / 110 → 590; kart, cari, liste aynı (a) |
| S-255-10 = A | DENENMEDİ | iş bölümü kararı, programda karşılığı yok |
| S-255-11 = A | DOĞRU | iadenin yalnız notu değişince taksitler aynı (c2) |
| S-255-12 = A | DOĞRU | aynı gün iki fatura; düzenlemeden sonra 0 / 700 (c2) |
| S-255-13 = A | DOĞRU | düzenlenen yeni ünvan, dokunulmayan eski ünvan; sınır belgede yazılı (c2) |
| S-255-14 = A | DOĞRU | ekstrede yalnız avansı olanda 'Vadesi geçen' yok (d) |
| S-255-16 = A | DOĞRU | 960 → 300 · 300 (söz verdi) · 360; dokunulmamış 320 × 3 (a2) |
| S-255-17 = A | DOĞRU | kutu 400, cümle ₺300 / ₺100; Mahsup Et sonrası fatura 300 (g, h) |
| S-255-18 = A | DOĞRU | S-255-30 ile sonraki sürüme kaldı; sınır belgede yazılı, 10 × 5.000 devrediliyor (f2) |
| S-255-19 = A | DOĞRU | S-255-31 ile çıktı; 800 kabul edilmiyor (a2) |
| S-255-20 = A | DOĞRU | 900 → 500 → 900 ve 250 → 550 → 1.000: vade ve not geri geliyor (a2) |
| S-255-21 = A | DOĞRU | 570.2026 120.000, 590 90.000; zararda 580.2026 40.000 (f); kısmi aktarmada kalan 70.000 (f2) |
| S-255-22 = A | DOĞRU | 300 geri ödeme 2. taksiti açar: 0 / 300 / 300 (c2) |
| S-255-28 = A | DOĞRU | 15 × 30 = 450, 20 × 40 = 800, hiç fiyatsız 0 (f2) |
| S-255-29 = A | YANILTICI | B4: 128 = 500, 120 = 200 doğru; ama 400'lük faturanın Kalan'ı 200 değil 400 (b) |
| S-255-30 = A | DOĞRU | iptal edilen alışın fiyatı kartta kalıyor (500), 2.5.4'teki gibi (c2) |
| S-255-31 = A | DOĞRU | 800 → 409 "Tutarı 600,00 TL'ye indirin"; 600 + 200 ya da faturasız 800 → 0 / 300 (a2) |
| S-255-32 = A | DOĞRU | kilit + Şüpheliden Çıkar sonrası borç 300, Mutabakat temiz (c) |
| S-255-33 = A | DOĞRU | kilitliyken 800 → 409, 600 + 200 kabul, davalık 300 (c) |
| S-255-36 = A | DOĞRU | tarih 1,1 sn arayla tuş tuş yazılırken işaret duruyor (g) |
| S-255-37 = A | DOĞRU | 50.000 alındı, 20.000 ödeme: gider 20.000, borç 50.000; işaretsiz 30.000; sonradan işaret aynı (d) |
| S-255-39 = A | DOĞRU | baştan ve sonradan: 12.000, 20.000 × 3; iadeli 2.000 (d) |
| S-255-40 = A | DOĞRU | yanlış tarih → kalkar, düzelince döner; elle kaldırılan dönmez (g) |
| S-255-42 = A | DOĞRU | not 409 case-note-stale (API); ürün Tab / fare / büyük harfle bağlanıyor; Tümünü Seç iadeyi seçmiyor (g, h); bkz. B5 |
| S-DKDV-1 = B | DOĞRU | 519 B 5.000'li fiş: 570 55.000 + 570.2026 70.000, 590 90.000 (f2) |
| S-KD3-3 = a | DOĞRU | 14 hücrenin 13'ü üç tarihte bütün ayrıntısıyla aynı; fark belgede yazılı sınır (satış + alış) (e, e2) |
| S-MMI-1 = A | DOĞRU | Şubat mizanı aynı, ters kayıt 05.03 (a) |
| S-MMI-3 = A | DOĞRU | 600 Yurt İçi Satışlar (a); 602'nin adı okunmadı |
| S-MMI-4 = A | DOĞRU | boş ve tanınmayan tür 770.90, finansman 780 (a) |
| S-MMI-5 = A | DOĞRU | işaretsiz pay 0; işaretli 659 8.400 + 191 1.680 (a) |
| S-PG-1 = A | DOĞRU | listede Maaş ve Personel var; Demirbaş, Banka Masrafları, POS Komisyonları yok (g) |
| S-PG-3 = A | DOĞRU | 3.000 borç, 12.000 ödeme → gider 9.000 (d) |
| S-PG-8 = A | DENENMEDİ | karar metni üç kaynakta yok (yalnız numarası) |
| S-PG-9 = B | DOĞRU | Ön Denetim bildiriyor, devir tamamlanıyor (f2); bkz. B3 |

## Bulgular
- B1 (BELGE, DÜŞÜK) §8 "Açılış Eşleştirme ile kendisi aktardıysa": 590 B 120.000 / 570 A 120.000 → 400 "519'u değiştirmeyen fiş yazılmaz". Yalnız 519'da bakiye varken yazılıyor.
- B2 (PROGRAM, DÜŞÜK) Aralık KDV'si mahsuplu fatura Ocak'ta: "Sil kapalı: … İptal Et'i kullanın … ters kayıt iptal gününe yazılır"; İptal Et 409 veriyor ve tarih 31.12.
- B3 (BELGE, DÜŞÜK) §8 "cari, gün ve tutarıyla bildirir": iki ödemede yalnız adet, toplam ve cari adları yazıyor.
- B4 (BELGE, DÜŞÜK) S-255-29'un "400'lük 200 kalır" sözü defterde doğru, faturada değil: 500'lük davalık fatura 300, 400'lük 400. 2.5.4 aynı.
- B5 (PROGRAM, DÜŞÜK) Karşılığını Yaz: 300 TL'lik tek alış iadesi iki ödeme satırında da "300 iade alacağınız olabilir" diye yazıyor (toplam 600).

## İki kararın birbirine değdiği yerler
- S-255-31'in gerekçesi ("fatura neyse o yazılsın") ↔ S-255-29: normal borcu olan davalık müşteride 600'lük faturaya 800 kabul ediliyor, normal borcu yoksa reddediliyor. 2.5.4'teki gibi.
- S-255-1 ↔ S-255-3: KDV dönemi Ocak olan Aralık alışı, Aralık mahsupluyken iptal edilemiyor (409) ama siliniyor (j). S-255-1'in sözüne uygun.

## Denenmeyenler
S-255-10, S-PG-8; 602'nin adı; görüşme notu penceresinin ekranı (yalnız API); 2.5.4 devrinden sonra ikinci devir; telefondaki Ödeme Gir; S-255-31…33'ün belgede yazılı üç seyrek sınırı.
