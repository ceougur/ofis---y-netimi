TASLAK (inceleme sürüyor) — GERİLEME / KARARA AYKIRI bulgu: aşağıda

# Dar kontrol — 2.5.4 `ekran` paketi (t254-dalga1 = 112c03d62; eski = 2.5.3)

SÜREN KOŞU: yerlesim, gorev, yol, soru (yeni → eski); betikler ve çıktılar `/root/destek-ortam/dk-ekran/`.

## Bulgular
### B1 (ORTA) Bilgisayarın saati lisans servisininkinden birkaç saniye geriyse firma bilgisi ilk açılışta SORULMUYOR
- Karar (AYNEN): "Firma bilgisi ilk açılışta da sorulur".
- Üretim (`lisans.mjs`, deneme sayfa açıkken başlıyor): saat farkı 0 sn → askContact=true, 2,6 sn'de soruldu; 2 sn → askContact=false, açık sayfada sorulmadı; 30 sn → açık sayfada da, sayfa hemen yeniden açılınca da sorulmadı.
- Neden: server/lib/license.mjs `askContact` → `now() - started >= contactAfterDays * DAY`; eşik 0 olunca `started` (servisin saati) `now()`'dan (bilgisayarın saati) ilerideyse sonuç eksi. Eski eşikte (2 gün) fark önemsizdi.
- En küçük düzeltme: eşik 0 iken süre karşılaştırmasını atlamak (`contactAfterDays <= 0 || now() - started >= …`).
