# DAR KONTROL B — P3a + P00 (taslak)

Ağaç: t253-d3b (42982336d). Eski kod: t253-taban (2b3282a3a), ayrı worktree /root/destek-ortam/dk-b/eski.
Betikler ve ham çıktılar: docs/kanit/2026-12-12/dk-b/.

SÜREN KOŞU: yok.

## Bulgular (şimdiye kadar)

### DÜŞÜK-1 (P3a) — 2.5.2 ile uygulanmış devrin SAKLI Devir Raporu yeni kodla açılınca 'Hareketler' Kod sütununda iç tablo adları kalıyor (B 211 (2) eski devirlerde düzelmiyor)
- Dosya: server/lib/devir/report.mjs:318 (tableName yalnız rapor ÜRETİLİRKEN), server/routes/devir.mjs:255–273 (/api/admin/devir/rapor, rapor.pdf, rapor.xlsx saklı satırları aynen verir).
- Betik: eski-rapor-tablo-adi.mjs → eski-rapor-tablo-adi.out. Eski kodla (t253-taban) 001'de takaslı devir + yeniden başlatma; aynı veri yeni kodla açıldı:
  YENI /rapor 200, Hareketler Kod'unda iç tablo adı 32 (account_entries, bank_lines, cash_entries …); rapor.pdf 200, PDF'te 'account_entries' VAR.
- Kök neden: Türkçe ad rapor üretiminde yazılıyor; saklı rapor (arsiv/<yıl>/devir-raporu.json) yeniden çevrilmiyor.
- Eski kodda: aynı (önceden var; gerileme değil). Sayı yok, yalnız görünüm.
- En küçük düzeltme: okurken (appliedReportOf ya da devirReportPdf / Xlsx / ekran) 'Hareketler' bölümünün Kod hücresi TABLE_NAMES'te bir iç adsa Türkçe ada çevrilir.

### DÜŞÜK-2 (P3a) — Geri Al penceresinde 'Dönülecek Yedek' artık yedeği ALAN KİŞİYİ göstermiyor (2.5.2 D4c TUR 2 D (7) başlığındaki bilgi kayboldu)
- Dosya: client/assets/hof-devir.js:1650 (yedekAdi tanınan adda sunucunun başlığının — devirBackupTitle: iş, yıl, gün / saat, alan kişi — yerine geçiyor).
- Betik: geri-al-yedek-adi.mjs → geri-al-yedek-adi.out (iki TZ). Sunucu başlığı 'Devir Öncesi Yedek · 2026 · 12.12.2026 08:29 · Ofis yöneticisi' (İstanbul);
  yeni pencerede görünen '12.12.2026 08:29 — Devir Öncesi Yedek (2026)'; alan kişi: başlıkta VAR, pencerede YOK. Saat iki TZ'de tek ve doğru (UTC 05:29, İstanbul 08:29).
- Eski kodda: alan kişi görünüyordu (başlık + ayrıca alındı saati — B 225'in çift saati). GERİLEME (yalnız görünüm, bilgi eksilmesi).
- En küçük düzeltme: yedekAdi'nin sonuna sunucunun verdiği alan kişi (baslik'in son parçası ya da ayrı alan) eklenir; ya da B 223 önerisi biçimi korunup '· <kişi>' eklenir.

### DÜŞÜK-3 (P3a komşusu; önceden var) — Devir Raporu 'Modüller' bölümünde Stok Kodu olmayan ürünün Kod hücresi ürünün iç kimliği ('Stok · stock-<uuid>')
- Dosya: server/lib/devir/report.mjs:279 (`Stok · ${item.kod || item.urun}`).
- Betik: sayi-esdeger.mjs → sayi-esdeger.out: ön izleme ve uygulanmış raporun 48. satırı 'Stok · stock-e56d1ebf-…' (eski ve yeni kodda aynı; B 211 (2)'nin aynı ailesi — iç kimlik Kod sütununda).
- En küçük düzeltme: kod yoksa 'Stok' (ad zaten Ad sütununda).
