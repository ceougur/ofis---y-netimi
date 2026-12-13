ANA YANIT HAZIR: e1dbfa8e3 (13:09 UTC)

# 2.5.3 P4a — rapor taslağı (devirli Alacak Yaşlandırma = devirsiz; B 235, B 236, B 228)

SÜREN KOŞU: değişen alanın testleri (UTC, 78 dosya, kanit.mjs kos p4a-alan-utc) — sonuç gelince yazılacak.

## Durum
- Düzeltme + çekirdek test (test/devir-p4a-yaslandirma-253.test.mjs) + 2.5.2 BİLİNEN SINIR testinin kullanıcı kararına güncellenmesi (test/birlesik-d-ktb-supheli-252.test.mjs): commit e1dbfa8e3.
- Yeni kod: iki dosya, 13 test, UTC ve Europe/Istanbul GEÇTİ (docs/kanit/2026-12-13/p4a-yeni-*.log/json).
- Eski kod (t253-p2-brl, ayrı kopya /root/destek-ortam/p4a/eski-taban): 13 testin 10'u KIRMIZI, nedenleri beklenen (docs/kanit/2026-12-13/p4a-eski-t253-p2-brl-*.log):
  - devirsiz T1 (16.12 açık alıştan iade 120): 'Vadesi Gelmemiş' 120 (beklenen '1–30 Gün');
  - devirli D1 (1.000 20.08 + 1.000 20.11, şüpheli 1.500): 90+ 1.500 / 31–60 500 (beklenen 1.000 / 1.000);
  - devirli D2 / D3 (faturalı şüpheli) 'Faturasız Alacak' 1.500 / 1.400 (beklenen 0); 252 testinde S2 '600,00 TL' (beklenen boş);
  - veri tabanında şüpheli devir satırı tek (1.500), beklenen iki parça.
  - Mizan 120 / 128 / 129 eski = yeni (4.100 / 4.400 / yok) — test eski kodda da yeşil (sayılar değişmedi).
