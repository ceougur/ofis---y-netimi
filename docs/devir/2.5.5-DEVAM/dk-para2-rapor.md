TASLAK (sürüyor) — dar kontrol dk-para2, inceleme ucu 84b0e6e35, fark t255-birlesim-6..aaa74fe77

## Şimdiye dek
- Y1: 5 şirketlik (25 ay) aynı dosyada eski ↔ yeni kod, ilk devir + Geri Al + yeniden devir + Devri Yenile. 27.248 değer / satır karşılaştırıldı. Dört şirkette gerçek fark YOK. Beşincisinde (2025 tarihli Açılış Eşleştirme ile 590'a 10.000) FARK VAR: ilk devirde 590 yerine 570.2025.
- Bu farktan ÖNCE de var (v2.5.4'ün gerçek kodunda da): tedarikçiye ciro edilmiş müşteri çeki devirden sonra karşılıksız çıkarsa kayıt 409 ile REDDEDİLİYOR ("101 Alınan Çekler: -810,00 TL fark"). Devredilmemiş dosyada kabul.
- **BULGU 1 (ORTA, gerileme, Y3 / S-255-21 sınırı): çift aktarım.** 2026 kârı 100.000; 2027'de Açılış Eşleştirme fişi 590 B 100.000 / 570 A 105.000 (519 B 5.000); 2027 kârı 80.000; ikinci devir. ESKİ açılış 2028: 570 A 105.000, 590 A 80.000. YENİ: 570.2026 A 100.000 + 570 A 105.000 = 205.000, 590 B 20.000 (Bilanço 'Önceki Yıl Kârı (2027) -20.000'). Neden: financial-statements.mjs priorResultsOf yalnız type='manual' fişi düşüyor; programda 'manual' fiş yazan yol yok, tek yol 'opening-match'. Deneme düzeltmesi (IN ('manual','opening-match')) kendi kopyamda doğru sonucu verdi.
- Y6: ikinci devirde dört ayrı yerde zorlanan hata + on ayrı anda süreç öldürme: dosya devir öncesiyle aynı ya da devir tam bitmiş; mutabakat yeşil.
- Y4: elle vakalarda iade miktarı aşılmadı (ikiz karşılaştırmalı).
SÜREN KOŞU: Y4 oturum / geri yükleme, Y2 ek tohumlar, ekran / PDF
