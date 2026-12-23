# `kucuk` — not (iş emrini yazandan ana oturuma)

## ÇELİŞKİ / EKSİK / BELİRSİZ
1. PAKET YAMASI: görev metni yamayı `tools/patch-bundle.mjs`'e istiyordu. O araç KOŞULMAMALI: ürettiği paket depodakiyle aynı değil (`paket-fark.mjs`: araç 454.960, depo 457.250 bayt). Kopyada denendi: FİYAT '4750000' göründü, sütun sırası uygulanmadı.
   Yama doğrudan `app-b419c601a3.js`'e: `node paket-yama.mjs <kök>` (5 yama, tek eşleşme, yoksa yazmaz). E10 ile E7'nin yarısı bu yama olmadan yeşile dönmez; ajan başlamadan uygula.
2. E12 yalnız görme değil YAZMA sızıntısı: 002'si silinen, 001'e yetkisiz kullanıcı 001'e cari ekleyebildi (ölçüldü, kabul-api E12-5). İş emrinde ilk sırada.
3. E3'te tasarımın görmediği: Yönetim'de yeni sekme şirketsiz açılırsa SEÇİLİ şirketin devri gelir; adrese `?sirket=` eklendi.
4. `docs/MIMARI.md:280` cümlesi E12 ile güncellenmeli (belge, ana oturum).
5. E2'de tasarımın görmediği dördüncü yol: Silinenler'den sütun geri alma (`trash.mjs:276`).
6. Beklentisi değişecek (deneme kopyasında 32 dosyalık dar komşu koşusunda görüldü; kalan testler yeşil): `msux-oturum-kilidi-253:167`; `wa-resim-254:225` ('DEPOZİTO biçimlenmez' → 25.000,00); `senaryo-dokunmadan-genel` kart-notu 'bilinen' satırı (bilinen satır kalırsa o adım kırmızı olur).

## AYRIŞMA (tasarımdan ayrıldığım yer)
- E4: tasarım 'Bitir, kilidi yeniden <gün> gününe alır' diyordu. Kilit oturumda 25.12'ye çekilince cümle 25.12, Bitir ise 31.12 yapar → gün yazılmıyor: 'oturumdan önceki gününe kendisi geri alır'.
- E10 köprüyle değil paketle (köprü kutuya ne konduğunu bilmiyor).

## ms-254 / ux-254 DÜŞÜK MADDELERİ
Alınan: ms D-9 → E4 (ikinci cümle) · ms D-8 → E16 · ux 5 → E17 · ux 6 → E13 · ux 8 → E14 · ux 9 → E15.
Alınmayan: ms D-1…D-4, D-7 (= ux 3), ux 1, 2: para / devir davranışı, yazı değil → `para` ya da sonraki · D-5: çek formunda 'Otomatik (En Eski Açık Fatura)' → doğrusu 'Vadesi En Önce Gelen' (`hof-cheques.js:337`), dosya `go-ekran`ın → ONA VERİLSİN · D-6, ux 4: Devir Raporu iç kodları, rapor işi ·
ux 7, 11, 12: davranış değişir · ux 10: hangi sütun adı para sayılır, yeni karar ister · ux 13: 'açık veri oturumu' sözü `report-center.mjs:3162` → `tablo-m`e VERİLSİN · ux 14: Denetim Raporu kodları, daha büyük iş · ux 15: `hof-invoices.js` → `fatura` · ux 16: yalnız 390 piksel görünüm · ux 17 ve kılavuz cümleleri: belge, ana oturum.

## KULLANICIYA SORULMALI
1. Yönetim › Şirketler'de Ayşe'nin bütün şirket kutularını kaldırıp kaydettiniz. Ayşe bugün yine ilk şirketi (001) açabiliyor.
   A) Ayşe hiçbir şirketi açamasın, 'Yetkili olduğunuz şirket yok; yöneticinize başvurun.' görsün (ÖNERİ) · B) Bugünkü gibi ilk şirketi görsün · C) Uç durum böyle kalsın (BİLİNEN SINIR olarak yazılır).
   İş emri yanıt gelene kadar B / C'ye göre yazıldı (kabul hücresi E12-12 da öyle). A seçilirse: yalnız açıkça boş kaydedilmiş liste kapatılır, `test/mobil-ozet-247.test.mjs:204` beklentisi değişir.

## DENENMEYEN
- Mobil uygulamada E12 ekranı (koddan okundu: oturum açılır, şirketsiz istek 403 alır; ekrandaki görünümü denenmedi).
- E12'de canlı bağlantı (`/api/events`) davranışı; E3'te sihirbazın kendi 'Nereye' düğmeleriyle çift sekme (kodda ayrı dinleyici, hücresi yok); E2'de Silinenler'den geri alma (hücresi yok, kalıcı testte istendi).
- W3 hücresi durma nedenini veri tabanına yazarak kurar; gerçek devirden durma denenmedi. Gerçek WhatsApp gönderimi yok (kural gereği).
- Hız ölçümü, tam test, tarayıcı yığını, Windows: koşulmadı. Deneme kodu (`kopya/`, `kopya-o/`) yalnız betikleri sınamak içindi; teslim değildir.

## BETİKLER
`--bugun`: kırmızılar listeyle birebir. Deneme koduna karşı hepsi yeşil (`*-deneme.out`). Ek dosyalar: `kabul-devir.mjs` (süre için ayrıldı), `ortak.mjs`, `paket-yama.mjs`, `paket-fark.mjs`, `komsu.mjs` (dar komşu testleri).
