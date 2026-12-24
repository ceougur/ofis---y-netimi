YÜKSEK / ORTA bulgu VAR (TASLAK — koşular sürüyor)

## B-1 (YÜKSEK; gerileme DEĞİL — 97186b3a4 ile aynı sayı, ama S-255-37 = A'ya ve baş mimar yorumu (a)'ya aykırı): iade edilmiş faturanın tutarı, cariden alınan paradan "açık borç" sayılıyor
- Örnek ("Diğer"): 01.09 satış 10.000 · 05.09 tamamı iade · 10.09 Tahsilat 50.000 (faturaya bağsız) · 20.09 işaretli Ödeme 20.000.
- Beklenen: açık borç 0, alınan 50.000, gider 20.000, bakiye −50.000. Program (yeni ve önceki kod): açık borç 10.000, alınan 40.000, gider 10.000, bakiye −40.000. Fatura kapalı (0), Vade Takip ve Açık Faturalar boş.
- Para önce alınıp satış + iade sonra gelince de aynı. Betik: /root/destek-ortam/dk-olcu-1/hucre.mjs, hücreler h1.txt A2, h2.txt B1–B5.
## B-2 (YÜKSEK, G3 + G4): devredilmiş dosyada geçen yılın iade borcu 'alınan para' sayılıyor; baştan ≠ sonradan
- 2026: satış 10.000, Tahsilat 6.000 (bağsız), tamamı iade. Yıl devredilir. 20.01.2027 işaretli Ödeme 12.000: BAŞTAN gider 12.000, bakiye −6.000; SONRADAN gider 6.000, bakiye 0; devirsiz dosyada ikisi de 6.000 / 0.
- B-1'in cari'si devirlide baştan 20.000, sonradan 10.000. Betik: /root/destek-ortam/dk-olcu-1/devir.mjs (çıktı devir.txt). Önceki kodla karşılaştırma sürüyor.
SÜREN KOŞU: v2.5.4 ekran karşılaştırması, günlük iş çeşitleri, rastgele tohumlar, kutusuz fark (G1), devirli dosya.
