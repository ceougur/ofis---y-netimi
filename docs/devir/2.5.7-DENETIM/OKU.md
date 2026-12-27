# 2.5.7 plan denetiminin betikleri (27.12.2026)
Sonuçlar ve hükümler `docs/devir/2.5.7-IS-LISTESI.md` → "PLAN DENETİMİ". Hepsi geçici sunucuda, sahte adlarla koşar; ürün kodunu değiştirmez.
Koşu: kod kopyasının içinden, `HUKUK_LICENSE_URL=http://127.0.0.1:9 TMPDIR=<geçici> node <bu klasör>/<betik> <kod kopyasının tam yolu> [örnek başı]`.

| Betik | Ne gösterir | 2.5.6'da |
|---|---|---|
| tek-kart.mjs | A41: tek kart + kart seçmeden alınan para + iade / Alacak Yaz / iptal / silme | Gecikmiş Borç 400 · 0 · 350 · 350 (doğrusu 50 · 0 · 50 · 50) |
| kart-iptal-ikiz.mjs | başka faturanın iptali, ikiziyle yan yana (S örneği = S-257-4) | S: 500, ikizi 300 |
| iade-sirasi.mjs | A41: aynı iş, yalnız iadenin günü değişir (L21 örneği) | Ocak'ta Gecikmiş 50 · 0 · 0 · 50 (dördü aynı olmalı: 0) |
| sil-geri.mjs | toplu silme ve Silinenler'den geri yükleme | bakiye 1.400 → −400 → −400 |
| ekran-tek-kart.mjs | A41 gerçek ekranda; `PLAYWRIGHT_BROWSERS_PATH` ve `EKRAN_DIR` ister | 50 → 400 ve 50 → 350 |

DİKKAT: ekrandaki Gecikmiş Borç `totals.overdueDebt`'tir. `totals.overdue` eski alandır, ekran okumaz; iki kez yanlış sonuca götürdü.
