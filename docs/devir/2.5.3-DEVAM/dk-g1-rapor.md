# DAR KONTROL — 2.5.3 G1 (KART GÖRÜNÜMÜ) — RAPOR TASLAĞI

SÜREN KOŞU: yok (madde 1 / 4 / 5 / 7 sondaları bitti; sıradaki madde 3, madde 6, ekran)

## Ara sonuç (madde 4 / 5)
- Betik: docs/kanit/2026-12-21/dk-g1/p4-iade-okuyucular.mjs (senaryolar temel, tam, iptal, kilitac, kapsayan, coklu, sil); karşılaştırma cikti/p4-karsilastirma.txt; UTC ve Europe/Istanbul aynı.
- Para (bakiye, Kalan, Gecikmiş, Geciken, Taksitten Kalan, Cari Listesi, Tahsilat Takvimi, Vade Takip, Nakit Akış, Kasa, kart tahsilatları raporu, Mutabakat Testi 62 denetim) taban = aday.
- Tahsil Edilen'i okuyan her yer (pencere, cari özeti, Taksitler listesi, Taksit Kartları / Vadeleri / Performansı raporları) aday'da tutarlı (yalnız para).
- Madde 5: taban seçicisi 700 öneriyor, sunucu 400 / plan-paid reddediyordu; aday seçici = sunucu sınırı (400 / 0 / 100) — önerilen kabul, +0,01 ret.

## BULGU B1 (madde 7) — KARARA AYKIRI (eksik uygulama), ORTA
- Betik docs/kanit/2026-12-21/dk-g1/p7-kilit-notu.mjs (kilit3-zincir G3 'Selim' + Mevcut Borç kartına 600 tahsilat); çıktı cikti/p7-*.json (UTC = İstanbul).
- Taban / aday yan yana: kart tahsilatından ÖNCE taban alan yok / aday lockCutRest true (düzeldi). Mevcut Borç kartı 15.01'de 600 ile kapanınca aday'da da alan YOK →
  not yeniden 'bağlı olduğu fatura kilitli dönemde kapandığı için…' der; oysa SKF'nin kilitli dönemde kapanan kısmı yalnız kart dışı 300'dü, kalan 600 15.01'de (kilitten sonra) kapandı.
  Kısmi 200'de alan kalıyor (doğru).
- Karar (B 179, AYNEN): "G3 sınıfındaki bağ notu 'bağlı olduğu fatura kilitli dönemde kapandığı için…' diyor; faturanın yalnız kart dışı kısmı kapanmıştı".
- Kök neden: server/routes/invoices.mjs:1085 lockCutRestOf ve server/routes/accounts.mjs:292-301 restOf faturanın BUGÜNKÜ açığına bakıyor (open > 0); kart kısmı sonradan kapanınca yanlış cümle geri gelir.
- En küçük düzeltme: ölçüyü "faturanın kart kısmı kilitli dönemde kapanmamıştı" yap (kart payı — kendi kartı ya da kapsanan kısım — kilit gününde açıktı / kesim anındaki durum), bugünkü açıktan değil.
