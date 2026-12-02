# KDV-7 TUR 2 (2.5.2) — S-KDV7-1 = B: rapor (TASLAK — koşular sürüyor)

Taban `t252-kdv7t2-taban` (ca796460 = KDV-7 ucu). Yedek dalı `claude/ajan-252-kdv7t2`. Tasarım notu `docs/devir/2.5.2-DEVAM/kdv7t2-tasarim.md` (İş 0, koddan önce).

## Durum
- İş 0 tasarım notu: commit 2ed5e3cc1.
- İş 1 kod + İş 2 testler + ekran adımı D: commit 66458ee77. Deterministik test yeni kodda UTC 22 / 22; tabanda 14 / 22 (8 kırmızı — beklenen nedenlerle).
  Rastgele 3. sınıf yeni kodda 1 / 1 (60 tohum, sapma 0); tabanda 60 tohumda 37 sapma. Ekran senaryosu yeni kodda 22 / 22, tabanda 19 / 22.
- Sürüyor: kanıt koşuları (parça 1), mutantlar (parça 2), KDV ekran senaryoları (parça 3), rastgele dosyanın tamamı iki TZ (parça 4 / 5).
