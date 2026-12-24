YÜKSEK / ORTA bulgu VAR (taslak; koşular sürüyor)

B-1 · YÜKSEK · GERİLEME (84b0e6e35'te yok) · G2 / S-PG-3 / BAŞ MİMAR YORUMU (d)
Şart (2): (1) caride birbirini kapatmış karşı yönlü iki eski kayıt var, bakiye 0 (Borç Yaz ↔ Alacak Yaz; ya da Mahsup Et yapılmamış satış ↔ alış) · (2) o cariye kutulu gider ödemesi.
Adım: "Diğer" cari · 01.09 Borç Yaz 5.000 · 05.09 Alacak Yaz 5.000 (bakiye 0, Vade Takip boş) · 10.10 kira ödemesi 3.000.
  önceki kod: açık borç 0 → kutu görünür, gider 3.000, bakiye 0, Vade Takip boş.
  yeni kod : açık borç 5.000 → kutu GÖRÜNMEZ; gider 0, bakiye +3.000, Vade Takip'te 01.09 tarihli "Tahsil Edilecek Borç 3.000".
  Ödeme 8.000: önceki gider 8.000 / bakiye 0; yeni gider 3.000 / bakiye +5.000. Tedarikçi, satış 5.000 ↔ alış 5.000: aynı (gider 3.000 → 0, bakiye 0 → +3.000).
Yer: server/lib/expense-payment.mjs payableAt (PROBE → spentOn), server/lib/obligation-queue.mjs arrive → unnet; client/assets/hof-accounts.js `covered`.

SÜREN KOŞU: devirli / devredilmemiş ikizler (devir2), ekran doğrulaması.
