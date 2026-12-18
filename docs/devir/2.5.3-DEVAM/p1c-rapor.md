ANA YANIT HAZIR: 15c963f36 (03:37 UTC)

# 2.5.3 P1c — rapor (ajan: p1c; PARA ÇEKİRDEĞİ)

SÜREN KOŞU: yok (03:41 UTC). Sıradaki: mutantlar, B 259 yeniden üretimi, değişen alan testleri.

Taban: t253-p1c-taban (82a2dcbdc). Yedek dalı: claude/ajan-253-p1c.

## 1. Madde tablosu (ana yanıt)

| Madde | Karar | Durum | Hücre |
|---|---|---|---|
| Kapsayan Mevcut Borç kartı — sınır görünen Kalan | KS41-2 = B | YAPILDI | K1 k42-02, K2 k40-16 / k40-17 |
| Kart dışı paranın payı sınıra girer | KS42-1 = A | YAPILDI | K3 k42-03, K4 k43-01 |
| 'Fazlasını Avans Yaz' — fazla = tutar − görünen Kalan, iade belgesi açık 0 | KS42-2 = A | YAPILDI | K5 k43-02 |
| Kilit kalkınca kart iade kaydıyla küçülür (ödenenin altına da) | KS42-4 = A | YAPILDI | K6 k43-04, K5 (KS1) |
| Tahsil Edilen = alınan paranın tamamı | KS43-1 = A | YAPILDI | K5, K4 |
| İade iptali — bölünme yazıldığı gibi kalır | KS43-2 = A | YAPILDI | K7 k44-01 |
| İade iptali — Tahsil Edilen karttan alınanın tamamı | KS44-1 = A | YAPILDI | K8 k45-01 |
| B 259 devirli kart | — | (sürüyor) | — |

## 2. Taban kırmızısı → yeni kod yeşili (iki TZ)

Test: test/p1c-kapsayan-kart-253.test.mjs (9 hücre; girdi §6'nın 41 kaydı bu hücrelerde).
Taban koşusu ayrı worktree'de (git worktree add --detach t253-p1c-taban + yalnız yeni test kopyalandı; ders 23 / 54).

| Hücre | Taban UTC | Taban İstanbul | Kırmızının nedeni (ilk satır, okundu) | Yeni UTC | Yeni İstanbul |
|---|---|---|---|---|---|
| K1 k42-02 | KIRMIZI | KIRMIZI | kart toplam program 60000 ≠ beklenen 90000 (kart iadeyle küçülüyor) | YEŞİL | YEŞİL |
| K2 k40-16 | KIRMIZI | KIRMIZI | kart toplam 60000 ≠ 90000 | YEŞİL | YEŞİL |
| K2 k40-17 | KIRMIZI | KIRMIZI | kart toplam 60000 ≠ 90000 | YEŞİL | YEŞİL |
| K3 k42-03 | KIRMIZI | KIRMIZI | M4 gecikmiş 40000 ≠ 20000; kart toplam 50000 ≠ 90000; ödenen 0 ≠ 10000 | YEŞİL | YEŞİL |
| K4 k43-01 | KIRMIZI | KIRMIZI | N1 gecikmiş 40000 ≠ 20000; kart toplam 50000 ≠ 90000 | YEŞİL | YEŞİL |
| K5 k43-02 | KIRMIZI | KIRMIZI | KA1 toplam 60000 ≠ 90000; KA2 taksit2 10000 ≠ 30000 | YEŞİL | YEŞİL |
| K6 k43-04 | yeşil (koruma) | yeşil (koruma) | — (tabanda kart zaten küçülüyor; KS42-4 bu hücrede bozulmasın diye) | YEŞİL | YEŞİL |
| K7 k44-01 | KIRMIZI | KIRMIZI | P1 gecikmiş 15000 ≠ 5000; KP1 kalan 20000 ≠ 30000 (iptalde bölünme yeniden yapılıyor) | YEŞİL | YEŞİL |
| K8 k45-01 | KIRMIZI | KIRMIZI | KQ1 ödenen 80000 ≠ 70000 | YEŞİL | YEŞİL |

Kanıt (depoda): docs/kanit/2026-12-18/p1c-eski-taban-UTC.{json,log}, p1c-eski-taban-Europe-Istanbul.{json,log} (1/9 geçti, 8 başarısız);
p1c-yeni-UTC.{json,log}, p1c-yeni-Europe-Istanbul.{json,log} (9/9 geçti, 0 başarısız / iptal / atlanan).

## 3. Kabul komşuları (iki TZ)

Komut: `node --test test/p1b-iade-taksit-253.test.mjs test/kf-guncel-kilit-253.test.mjs test/p1-*.test.mjs test/p0-kilit-artimli-253.test.mjs test/devir-p345e-matris-253.test.mjs test/devir-p4a-yaslandirma-253.test.mjs`
UTC: tests 91 / pass 91 / fail 0 / cancelled 0 / skipped 0, çıkış 0. Europe/Istanbul: tests 91 / pass 91 / fail 0 / cancelled 0 / skipped 0, çıkış 0.
(DOKUNMA (c): P1b2'nin dalları — KS41-1/3/5, KS42-3, kf, WhatsApp — bu testlerde; hepsi yeşil, önce → sonra değişiklik yok.)
