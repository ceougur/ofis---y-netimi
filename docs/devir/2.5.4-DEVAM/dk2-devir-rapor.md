TASLAK — SÜREN KOŞU. Bu farkın (t254-son1..t254-son3) getirdiği GERİLEME şu ana kadar YOK; ama 2.5.4'ün GETİRDİĞİ, farkın DIŞINDA kalan ORTA bulgu VAR (aşağıda S-1).

## S-1 (ORTA; farkın dışında: eski = yeni; ama 2.5.3 ve devredilmemiş dosya DOĞRU) — tek devirde Gecikmiş 150 yerine 0
Adımlar (hepsi API'den, tek müşteri): 01.10.2026 satış faturası 400 vade 10.06.2028 · 10.10 Şüpheliye Al 400 · 01.11 satış faturası 300 vade 10.01.2027 · 10.12 Şüpheliye Al 150 · 05.01.2027 yıl sonu devri. 20.01.2027 cari kartı:
Gecikmiş ikiz 150 · 2.5.3 150 · eski 0 · yeni 0 (Bakiye 700 ve Şüpheli 550 dördünde aynı; Mutabakat TAMAM). İkinci devirle de aynı (ilk borç Borç Yaz ya da kart olunca da): N_ikiYil* hücreleri, 20.02.2028 150 / 150 / 0 / 0.
Kök: lib/obligation-queue.mjs holdDoubtful — devirsizde "kayıt gününden sonra doğan kalem atlanır" (item.born > record.date); devirden sonra bütün kalemlerin doğumu devrin günü, bölünmüş paylar tek faturada birleşince (joinInvoiceShares)
ilk kaydın 400'ü vadesi önce gelen 300'lük faturayı bütünüyle tutar. Betik: dk2-devir-betik/seri.mjs --ozel 1 --yalniz N_. CHANGELOG'daki BİLİNEN SINIR yalnız "bağlı tahsilat öbür kaydı düşürebilir" der; tahsilatsız Gecikmiş farkını söylemez.

## Ara sonuç
- Tohum 1, 2, 3 (75 müşteri, iki devir): 'ikiz = eski, yeni farklı' 0 satır. Mutabakat hep TAMAM; mizan eski = yeni. (Tohum 2'de 2.5.3 devri 519 / 770.90 450 farkıyla kendisi durdu — 2.5.3 karşılaştırması yok.)
- Tek devir (tohum 1–3): devir satırları (metin + yazım sırası), Devir Raporu, 20.01.2027 okuması eski = yeni.
