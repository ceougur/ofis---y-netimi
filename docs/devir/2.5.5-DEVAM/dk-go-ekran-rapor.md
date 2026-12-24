# DAR KONTROL — Gider Ödemesi, ekran yarısı (fark t255-zemin..3b2a12b9a) — TASLAK
HÜKÜM: sürüyor (son satır yazılana kadar kesin değildir).

## (b) Senaryolar taklitsiz
- senaryo-gider-odemesi-255: çıkış 1; 72 geçti, 2 kaldı. Adım 12: SENARYO yanlış — `api.raw()` yanıtı `buffer` döner (test/helpers.mjs `raw`), senaryo `.body` okur → `pdfText(undefined)`;
  adım 11 bunun ardılı (hata, Vade Takip penceresini kapatır). Kendi düzeltilmiş kopyam ayrıca koşulur.
