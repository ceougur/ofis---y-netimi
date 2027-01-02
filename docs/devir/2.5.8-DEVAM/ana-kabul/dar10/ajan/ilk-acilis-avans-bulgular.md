# Bulgular (dar10 ilk-acilis-avans)
1. S-258-140 eksik: iki kartlı müşteride güncellemeden önceki Düzenle ile düşürme / TAM iade / aynı tutarlı (coverSame) kart `changed` sayılmıyor; kartlardan biri borcunu biliyor, öbürü bilmiyor → Gecikmiş 2.5.7'den fazla.
   Betik: m140e.mjs (tohum 5, 200 müşteri), çıktı m140e-5.txt; adlandırılmış: m140g.mjs
   Ör. eski 600, iş1 900 kart 3x300, iş2 300 kart 2x150, iş2 300→220: 15 Kasım E 450, Y 750.
   m140g.txt: "Ayşe iş2 300→220": 15 Kasım E 450 / Ö 750 / Y 750 (iz f1,boş); "Ayşe iş2 TAM iade" aynı; "Mehmet (eski borç 300 = iş1 300) iş2 iade 200": 25 Kasım E 400 / Ö 700 / Y 700 (iz boş,AYNI).
2. S-258-141 düzeltmesi S-258-124 korumasını kartlı faturada kaldırdı (YALNIZ YENİDE). m141b.mjs / m141b.txt:
   "2": 900 fatura kartlı, 10.11 öde 300, 12.11 aynı 300 geri verildi; doğru düğme 900 son 0 | E 900/0 | Ö 900/0 | Y 600 / son 300.
   "3": eski 3.000@25.11, 05.11 öde 500, aynı gün 1.000 fatura, 06.11 kart 3.500; doğru 1000 | E 1000 | Ö 1000 | Y 500 / son 3000 (doğru 2500).
   yer: server/lib/invoice-advance.mjs:48 (last = carded ? "" : …)
3. S-258-141 eksik: faturanın kayıtlı Peşin'i varsa (900 = 200 peşin + 700 kart) düğme yine eksik. m141c.mjs / m141c.txt "6": doğru 700/0 | E 700/0 | Ö 400/300 | Y 500 / son 200.
4. Kartlı faturada Alacak Yaz / İndirim artık düşülmüyor (YALNIZ YENİDE, S-258-111 = A'ya aykırı). m141d.mjs / m141d.txt "14": 900 kartlı, 100 Alacak Yaz; doğru 800/0 | E 900/-100 | Ö 800/0 | Y 900 / son -100. "14b kartsız" Y 800.
   kök: invoice-advance.mjs reached yalnız closuresOf(inv:PROBE) — kartın taksitini kapatan alacak orada yok.
5. (GERİ ÇEKİLDİ: oturum hiç açılmadan API ile 'bitir' verilince çıkıyor; ekranda Bitir oturum sayfasında. m140dv3 oturumda bir iş yapınca 400 = doğru. Kalan: iki kart + düşürme 300→600, bulgu 1'in kolu.) S-258-140 Devri Yenile'de: m140dv.mjs (ağaç argümanı), m140dv-*.txt: "tek iade 300" (S-258-140'ın müşterisi) Devri Yenile sonrası 10.01.2027 Gecikmiş E 400 / Ö 700 / Y 700 (Yenile'den önce üçünde 400); iki kartta 300 → 900.
   Bulgu 1 ek kol: kart2 2.5.7'de silinmiş, faturasından iade var; yenide geri yüklenince 300 600 750 750 (E 0 300 450 450) — m140t.mjs / m140t.txt.
