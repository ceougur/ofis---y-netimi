# Cari kâhini bakımı 45 (kb1e) — rapor taslağı

ANA YANIT HAZIR: 80834b78f (03:58 UTC)

SÜREN KOŞU: kb1e-tam-mutasyon-p1 … p4 (TZ=UTC, 04:00 UTC başladı; kanıt `docs/kanit/2026-12-13/kb1e-tam-mutasyon-p*`). Öz test BİTTİ: UTC 21576/21576 (çıkış 0, 03:47–03:57), İstanbul 21576/21576 (çıkış 0, 03:48–03:58) — `docs/kanit/2026-12-13/kb1e-oz-test-{utc,ist}.*` (bakım 44: 21560; +16 = iki senaryonun denetimleri + mutant 496).

## Sonuç (kısa)
- KS44-1 = A işlendi: sınıfı bitmiş (iade iptal edilmiş), yeniden açık kartın 'Tahsil Edilen'i = karttan alınan paranın TAMAMI. SUS kalktı.
- Okuma TEK (gerekçe aşağıda). Bakiye, Kalan, taksit Ödenen, gecikmiş, Kasa DEĞİŞMEDİ.
- k44-01'in tek SUS anahtarı değere döndü (700); yeni k45-01 ikinci ayırt edici örnek (700; B 500, kuyruk 800).
- Yeni mutant 496 (şık B) iki TZ'de beklenen nedenle (600 / 500) yakalandı; 494 / 495 hâlâ ölüyor.
- Eski kâhin (8d7e09aef) iki senaryoda iki TZ'de KIRMIZI: 'eski modelde SUS — değer yok'.

## Madde madde yorum
- 1.1 KS44-1 = A (Y45-1): 'Tahsil Edilen' = karttan alınan paranın tamamı (Y44-1 / S154 B ile aynı gösterge). Kart seçilmeden alınan paranın payı ve iadenin kapattığı sayılmaz (S158 A, Y44-1 KA2 satırı). Avans kartın kendi taksitine dönse de ikinci kez sayılmaz. S101 istisnası (S144 = C) AYNEN. Sınıfın nasıl bittiği ayırmaz; bu kurguda kilit kaldırma kartı KAPATIR (k43-04 — zaten değerle), yeniden açık hâl iade iptaliyle kurulur.
- §2 (Y45-2): G3 + TAM mutasyon + tamamlayıcı tarama — ana yanıttan sonra.
- §3 (Y45-3): muhasebe kâhini okunmadı / yazılmadı; üretici değişmedi; devirli dosya kapsam dışı.
- §4 (Y45-4): yeni adım / alan yok.

## Okuma tek mi iki mi
TEK. Şıkkın cümlesi sayıyı verir ("700 — karttan alınan paranın tamamı (1.1'in sayısı sürer)"); KÂHİNE DÜŞEN aynı ("sınıfın bitmesi bu göstergeyi küçültmez"). k45-01'deki kart seçilmeden alınan pay için kural zaten §56 Y44-1'de (KA2 — KS43-1 = A) yazılı. KÂHİNE DÜŞEN ile şık arasında çelişki yok.

## SÜRÜCÜ İÇİN
- Yeni adım / alan YOK. Alan anlamları DEĞİŞMEDİ.
- `k1:kart:<no>:odenen` ('Tahsil Edilen'): sınıfı bitmiş, yeniden açık kartta artık DEĞERLE yazılır (bakım 44'te bu hâlde yazılmıyordu). Anlamı aynı: karttan alınan paranın tamamı (S154 B).
- Belirsiz satırı 'KS44-1' artık üretilmez.

## SUS'tan çıkan anahtarlar (TAM liste)
| Senaryo | Anahtar | Madde | Eski → yeni |
|---|---|---|---|
| k44-01 | `k1:kart:KP1:odenen` | 1.1 (Y45-1) | SUS (KS44-1) → 70000 |
| k44-01 | belirsiz 'KS44-1' + 'KP1' | 1.1 (Y45-1) | var → yok |
SUS'a dönen: yok.

## Yeni / değişen elle senaryolar ve DERS 59 TABLOSU
- Değişen: `k44-01-c5c-ks43-2-iade-iptal-baska-acik-borc.json` (elleYok / elleBelirsiz kalktı; `k1:kart:KP1:odenen` 70000 eklendi).
- Yeni: `k45-01-c5c-ks44-1-iade-iptal-kart-disi-pay-avans-karta-doner.json` (bugün 02.04.2027).
- Elle sayıların hepsi model koşulmadan yazıldı (KARARLAR §57 'Elle sayılar'), ilk koşuda tuttu.

| Test | Beklenen | Ayırt ettiği yanlış yollar | Ayırt edemediği |
|---|---|---|---|
| k44-01 KP1 'Tahsil Edilen' | 700 | B / 496 karta bağlanan 600; kuyruk ödeneni 600; kart tutarı 900; SUS (bakım 44) | avansın nereye düştüğünü sayan yol bu veride ayrışmaz (avans D'ye gitti) → k45-01 tutar |
| k44-01 Kalan / t3 / gecikmiş | 300 / 0 / 50 | 495 (200 / 100 / 150); bugünü bir gün geri okuyan yol (gecikmiş 0) | bakiye (350 iki okumada) |
| k45-01 KQ1 'Tahsil Edilen' | 700 | B / 496 500; kart seçilmeden 100'ü sayan ya da 'Tahsil Edilen' + Kalan = Toplam 800; kart tutarı 900; 495 800; SUS (bakım 44) | — |
| k45-01 gecikmiş | 100 | bugünü bir gün geri okuyan yol 0 (elle denendi: bugün 01.04 → 0); iade iptalini görmeyen yol | — |
| k45-01 taksit Ödenen | 300 / 300 / 200 | iade iptalini görmeyen yol | dağıtım sırası (bağlar önce ↔ tarih sırası aynı toplam) |

## Mutantlar (iki TZ)
| Mutant | Kural | UTC | İstanbul | Yakalayan (ileti) |
|---|---|---|---|---|
| 496 (yeni) | Y45-1 tersi (B) | DEĞERLE | DEĞERLE | k44-01 KP1 odenen elle 70000 · mutant 60000; k45-01 KQ1 odenen elle 70000 · mutant 50000 |
| 494 | Y44-1 tersi (yalnız sınıf içi / kapanmış kart) | DEĞERLE | DEĞERLE | k42-03 KM5, k43-02 KA1 / KA2, k43-04 KS1 (600 / 500) |
| 495 | Y44-2 tersi | DEĞERLE | DEĞERLE | k44-01 gecikmiş 15000 / Kalan 20000 / t3 10000; k45-01 KQ1 odenen 80000 |
Kanıt: `docs/kanit/2026-12-13/kb1e-yeni-mutant-{utc,ist}.*`.

## Eski kâhin kırmızısı (eski = 8d7e09aef, `git archive` → `/root/destek-ortam/kb1e/eski/`)
Koşulan senaryo sayısı 2 = yeni 1 + değişen 1. Her senaryo ayrı süreçte.
| Senaryo | UTC | İstanbul | Neden |
|---|---|---|---|
| k44-01 | KIRMIZI | KIRMIZI | eski modelde SUS — değer yok: `k1:kart:KP1:odenen` |
| k45-01 | KIRMIZI | KIRMIZI | eski modelde SUS — değer yok: `k1:kart:KQ1:odenen` |
Kanıt: `docs/kanit/2026-12-13/kb1e-eski-kirmizi-{utc,ist}.*`.

## Komşu listesi (ders 10 / 60 — `git grep`, koşan ana oturum)
`package.json` `test:kahin-cari` (kos.mjs), `test/bagimsiz/cari/kos.mjs`, `test/bagimsiz/SENARYO-DILI.md`, `test/bagimsiz/defter/KARARLAR.md` (yalnız ad geçiyor), uretici.py (değişmedi). Programın testleri kâhini çağırmıyor (git grep: test/ altında başka eşleşme yok).
