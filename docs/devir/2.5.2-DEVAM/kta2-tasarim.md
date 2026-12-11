# KTA-2 TASARIM (İş 0) — 10.12.2026

Taban: t252-kta2-taban = 2b5262568 (doğrulandı, `git log --oneline -1`). Ortam (başlangıç): yük 1.72 / 4 çekirdek, bellek kullanılabilir 10 GB, disk boş 47 GB.

## (i) d81 / d79 — TABANDA YENİDEN ÜRETİM (iki TZ; sürücü `test/bagimsiz/cari/kos.mjs --mutasyonsuz`, senaryolar ana oturumun yedeğinden AYNEN)
| düzen | TZ | SKF2 açık | gecikmiş | kart KS toplam / kalan / ödenen | bakiye |
|---|---|---|---|---|---|
| A d81 (kilitsiz yazıldı, kilit SONRA) | UTC | 0 | 0 | 600 / 600 / 0 | 600 |
| A d81 | İstanbul | 0 | 0 | 600 / 600 / 0 | 600 |
| B d81 kilitsiz eşi | UTC / İstanbul | 300 | 300 | 600 / 300 / 300 | 600 |
| C d79 (kilitliyken yazıldı) | UTC / İstanbul | 0 | 0 | 600 / 600 / 0 | 600 |
Ana oturumun tablosuyla (BM-KC37-D81) AYNI. Ham: docs/kanit/2026-12-10/kta2-a/d81-surucu-ozet.txt.

KÖK NEDEN (koddan, taban satırları): `server/lib/obligation-queue.mjs` 741 — iadenin asıl faturaya bağı (`ret:`) HER iadede `lockable: true`; 920 — `const lock = link.lockable ? bondLock(link.from.date) : ""` yalnız bağın TARİHİ + GÜNCEL kilit zincirine bakar; 922–929 S-KLDK-2 dalı bu `lock` doluysa uygulanır. Kart tarafı (`server/routes/invoices.mjs` 2216–2232, 4b-4) ise iadenin YAZIM ANI işaretini (`payment_json.lockAwareReturn`, `lockAwareOf`) okur — borç sırası okumuyordu. Kilitsizken yazılmış iade (işaret false), kilit sonradan konunca sırada kurala giriyordu.

## (ii) (e) S-KC37-1 dört düzen ölçümü — bkz. kta2-rapor.md §E (ölçüm sırası (e) maddesinde).

## (iii) NASIL BOZULUR
| # | madde | bozulma | sınama |
|---|---|---|---|
| a1 | iade bağı | kilit sonradan konur / kaldırılır / ileri / geri | kta2-d81 tek tablo (9 satır) |
| a2 | iade bağı | iade kilitliyken yazılır, kilit öne çekilmiş (30.11 → 31.12) | aynı |
| a3 | iade bağı | v2.5.1'de yazılmış (işaretsiz) iade; kilit 2.5.1'de / 2.5.2'de | aynı dosyanın 2.5.1 bölümü (bootVersion) |
| a4 | iade bağı | gece yarısı İstanbul ↔ UTC | iki TZ |
| a5 | iade bağı | alıştan iade (işaret yok) | returnBondGate birim testi |
| b1 | KDV | mahsuptan sonra devredilen yılın ayına satış / alış iadesi | kta2-kdv |
| b2 | KDV | önceki yılın ayı mahsuptan sonra değişti | uyarı, durdurmaz |
| c1 | G1 | Kayıt Tarihi ve yükleme günü 2.4.9 kilidinin içinde; (a) / (b) / ikisi / kilitsiz | G1 (yapılabilirse) |
| d1 | Yenile | yazma adımına 1,00 TL mutasyonu; mutasyonsuz; POS izli | kta2-yenile |
| g1 | silme | devirli dosyada ≤K hareketli, bakiyesi 0 cari; hareketsiz; ilk hareketi K'den sonra | kta2-silme |
| g2 | silme | Devri Geri Al'dan sonra (arşiv yok) | devirsiz kural |

## (iv) DERS 59 — her kalıcı testin başında yorum; rapor tablosu kta2-rapor.md.
