ANA YANIT HAZIR: d0600b03f (kod + testler; kanıt 5b87315c5) (2026-12-14 ~UTC, taslak)

# P345b raporu — dar kontrol dk-p345'in iki bulgusu (2.5.3; ajan p345b)

Taban: t253-p345 = d1e6a4dd3 (doğrulandı). Yedek dalı: claude/ajan-253-p345b.

SÜREN KOŞU: alan testleri parça 1/4 UTC (p345b-alan-p1-UTC), başlangıç 2026-12-14 (UTC), kanıt docs/kanit/2026-12-14/p345b-alan-*

## 1. Değişen gözlenebilir davranış (önce → sonra)

### Madde 1 — YÜKSEK-1 (P4a; S-BRLD-2 = A, F-4 = A)
- Ekran: Raporlar › Alacak Yaşlandırma (yıl sonu devri yapılmış dosya), Yıl Sonu Devri › Devir Raporu (Şüpheli Alacak satırı), Devri Yenile.
- Girdinin örneği (S1 — kart 3.000, Kayıt Tarihi 01.09.2026, taksitler 20.09 / 20.10 / 20.11; şüpheli 2.000 (10.12.2026); K 31.12.2026; rapor günü 05.01.2027):
  - ÖNCE (devirli): 90+ 2.000 · 61–90 0 · 31–60 1.000, Vade Gecikme 126; veri tabanında TEK parça `:1k` 2.000 (Vade 01.09.2026 = kartın kayıt günü); Devir Raporu'nda kırılım yok.
  - SONRA (devirli): 90+ 1.000 · 61–90 1.000 · 31–60 1.000, Vade Gecikme 107 = devirsiz; iki parça `:1k` 1.000 (20.09.2026) + `:2k` 1.000 (20.10.2026);
    Devir Raporu: "Kalemler: 1.000,00 TL (20.09.2026), 1.000,00 TL (20.10.2026)".
- İkinci veri (S2 — kart 2.000, Kayıt 01.06.2026, elle taksitler 10.07 / 25.11 (1.000'er) + satış faturası 1.000 (belge 01.09, vade 20.10); şüpheli 2.500 (10.12.2026)):
  - ÖNCE (devirli): 90+ 1.500 · 61–90 1.000 · 31–60 500, Vade Gecikme 218; parçalar 1.500 (01.06.2026) + 1.000 (20.10.2026).
  - SONRA: 90+ 1.000 · 61–90 1.000 · 31–60 1.000, Vade Gecikme 179 = devirsiz; parçalar 1.000 (10.07) + 1.000 (20.10) + 500 (25.11).
- Değişmeyen: toplam, Şüpheli sütunu, cari kartı bakiye / gecikmiş, Mizan 120 / 128 / 129 devirli = devirsiz (testte).
- Hangi taksitin şüpheli payına girdiği programın KENDİ borç sırasındaki payından (item.doubtful) okunur; ajan seçmedi. Göç yok (gün satırın Vade Tarihi'nde).

### Madde 2 — ORTA-2 (P3b; ileti)
- Ekran: dönem kilidi reddi (409 period-locked) gelen her yol — yeni kayıt, fatura iptali, kart aktarımı, Silinenler'den geri getirme, düzenleme, silme.
- ÖNCE: "Yapılacaklar: (1) Kaydı 01.10.2026 ya da sonraki bir tarihle girin. (2) Kilitli dönemde değişiklik gerekiyorsa …"
- SONRA: "Yapılacaklar: (1) Yeni bir kayıt giriyorsanız tarihini 01.10.2026 ya da sonraki bir gün seçin. (2) Kilitli dönemde değişiklik gerekiyorsa …" (2. adım, Gidilecek yer, "Verileriniz değişmedi." AYNEN).
- Yanıt kodu (409), `code` (period-locked / period-locked-bond), `lockedUntil`, ret kararları ve bağlı tahsilat (bond) iletisi eski = yeni (kilit-iletileri-p3b-253 Y4 ve silinenler-donem-kilidi-244 kod / lockedUntil / veri tabanı denetimleriyle).
- DEVİR NEDEN DURDU kuralı: değişen cümle önce → sonra yukarıda; devrin kendi iletileri (devir/iletiler, devir/kurallar) DEĞİŞMEDİ.

## 2. Değişen dosyalar
- server/lib/devir/plan.mjs (doubtfulShares: taksit kartı kalemi (planId) de kalemin vadesiyle)
- server/lib/period.mjs (periodLockedIletisi: 1. adım nötr — tek yardımcıda, yol başına bayrak yok)
- test/devir-p4a-yaslandirma-253.test.mjs (yeni describe 'P345b' — S1 + S2; Devir Raporu, Devri Yenile, Mizan)
- Beklentisi BİLEREK güncellenen (ders 28): test/kilit-iletileri-p3b-253.test.mjs (Y4), test/devir-d4a9-ileti.test.mjs, test/fatura-244-numara-tarih-onay.test.mjs,
  test/silinenler-donem-kilidi-244.test.mjs, test/e2e/gg244-numara-tarih-onay.mjs

(devamı koşular bitince)
