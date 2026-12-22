TASLAK (inceleme sürüyor) — GERİLEME / KARARA AYKIRI bulgu: aşağıda

# Dar kontrol — 2.5.4 `ekran` paketi (t254-dalga1 = 112c03d62; eski = 2.5.3)

SÜREN KOŞU: yol (serbest sayfada Veri Sağlığı), ek (başlık okunurluğu, doğrulanmış deneme), soru-eski; betikler ve çıktılar `/root/destek-ortam/dk-ekran/`.

## Bulgular
### B1 (ORTA) Bilgisayarın saati lisans servisininkinden birkaç saniye geriyse firma bilgisi ilk açılışta SORULMUYOR
- Karar (AYNEN): "Firma bilgisi ilk açılışta da sorulur".
- Üretim (`lisans.mjs`, deneme sayfa açıkken başlıyor): saat farkı 0 sn → askContact=true, 2,6 sn'de soruldu; 2 sn → askContact=false, açık sayfada sorulmadı; 30 sn → açık sayfada da, sayfa hemen yeniden açılınca da sorulmadı.
- Neden: server/lib/license.mjs `askContact` → `now() - started >= contactAfterDays * DAY`; eşik 0 olunca `started` (servisin saati) `now()`'dan (bilgisayarın saati) ilerideyse sonuç eksi. Eski eşikte (2 gün) fark önemsizdi.
- En küçük düzeltme: eşik 0 iken süre karşılaştırmasını atlamak (`contactAfterDays <= 0 || now() - started >= …`).

### B3 (DÜŞÜK) 500'den çok açık görevde 'Verdiğim Görevler' yeni görevi göstermiyor
- Üretim (`gorev.mjs`): 520 acil açık görev varken atayan ama herkesi göremeyen kişi görev verdi → liste "Görev bulunmuyor.", vurgu yok. Neden: server/routes/workspace.mjs:667 `LIMIT 500` süzmeden önce uygulanıyor.

## Ara sonuçlar
- Görevler: çift tık → tek form; art arda iki atama → yalnız yenisi vurgulu; 120 acil görevde yeni görev görünür alana kayıyor; form açıkken gelen görev yazılanı silmiyor; Veli 'Verdiğim'de yalnız kendininkini görüyor ve tamamlayabiliyor.
- Roller (yönetici, personel, atayan personel, uzman, muhasebe): tabloda Veri Sağlığı + Özet Kartları Raporu herkese açılıyor.
- Yerleşim 480–1904: taşma yok; kartsız ↔ kartlı sekme geçişinde kutu 0 px; 20 sn'de DOM değişimi 0–2 (bildirim).
