import os
T=os.environ['T']
open('/home/user/ofis---y-netimi/docs/devir/2.5.5-DEVAM/DURUM.md','w',encoding='utf-8').write(f"""# 2.5.5 — KALDIĞIM YER (ana oturum; {T} UTC 25.12.2026; her iş sınırında yenilenir, eskisi silinir)

Önce: `docs/devir/2.5.5-IS-LISTESI.md` A tablosu ve en alttaki D kayıtları (BM-255-SON-1 … -SON-5, S-255-40 … -42). Son aday kapısının sırası: `SON-ADAY.md` (§4 bitti, dar kontrol sırada).

## Kullanıcının süren sözü
- 20:55, AYNEN: "Ekran başında olmadığım sürede soruna 5 dk içinde cevap vermezsem baş mimar kararını, önerini uygula" (sınırlar: master, yayın, canlı servisler, müşteri / kimlik bilgisi, para kuralı ve fren sorusu HARİÇ).
- 05:49, AYNEN: "artık durma devam et, ajanlarıda başlat". 04:01 (25.12), AYNEN: "Önerinş uygula" → S-255-40 = A → BİTTİ.
- YANIT BEKLEYEN: **S-255-42** (fren sorusu, üç madde: Görüşme Notu, Stoktan Satış, İade Alacağı; öneri A: üçü de şimdi) · S-255-38 (öneri A: 2.5.6'da) · ayrı güvenlik işinin canlıya alınacağı gün · iki yayın metnini GitHub'da yapıştırması (görev #130).

## AĞAÇLAR (`/root/destek-ortam/ana-yk/`)
- `aday9-255` = BİRLEŞİK AĞAÇ, dal claude/ajan-255-aday-ana (uç bf8579915). Son incelemenin bütün düzeltmeleri burada.
- `yama-255` = aday + ONAY BEKLEYEN üç madde (belge cümleleri dahil), dal claude/ajan-255-not-stok-ana. **A gelirse** bu dal adaya alınır; **B gelirse** bırakılır, `docs/2.5.5-DEGISIKLIKLER.md` §9'daki Görüşme Notu cümlesi ve kılavuz s. 6 gerçeğe göre düzeltilir.
- `son-eski` = 400441c28'in kopyası (eski kod kırmızıları); iş bitince tam yolla silinir. `yerel9` yalnız yerel (gönderilmez). `kahin-255` = modeller (bbff3edd9), birleşti.

## Bitti
- Altı inceleme · altı bulgunun düzeltmesi (taksit ✎, vergi, planlı kredi, liste, KDV işareti, çek) testli · komşular 786.

## Sırayla
1. TEK dar kontrol (400441c28 → yeni uç; yeni ajan) → birleşik tam test (İstanbul, 21:00 UTC'den önce).
2. SON-ADAY.md §5: iki saat dilimi, 172 ekran adımı (`yedek-ana/255-kapi/ci-e2e.tsv`), DOKUNMADAN KAYDET üçü, gerçek veri, yedek tatbikatı, modeller (vergi devir açılışına dokunduğu için defter ve muhasebe modeli yeniden) → §6 GitHub → §7 paket (kullanıcı onayıyla).
""")
print('durum',T)
