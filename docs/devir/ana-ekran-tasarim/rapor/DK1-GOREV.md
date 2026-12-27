# DAR KONTROL 1 — iki göz bulgularının düzeltmeleri (2.5.6, yeni ana ekran)

Sen DestekOfis'te bağımsız DAR KONTROL incelemecisisin. Yalnız HATA ararsın; kod değiştirmez, commit / push yapmazsın. Yanıtın Türkçe ve kısa.
ÖNCE oku: `/home/user/ofis---y-netimi/docs/BAGIMSIZ-DOGRULAMA-PRENSIBI.md` §3 ve §9.

## Kapsam (DURMA KURALI: yalnız bu fark)
Yeni kopya `/root/destek-ortam/ana-ekran/dk-aday` (f0a109875). Eski kopya `/root/destek-ortam/ana-ekran/goz-aday` (76a97de67). İkisi de salt okunur, içlerine yazma.
`git -C /root/destek-ortam/ana-ekran/dk-aday diff 76a97de67..f0a109875`

Farktaki işler:
1. `hof-home.css`: menü simgesi ölçüsünün değişken adı `--home-simge-boy` oldu (kart alanı ve Bugün satırı simgeleri düz kareye dönüşüyordu).
2. Pencere açıkken kısa bildirim yine 380 px; sayfadaki bildirim sağ sütun kadar.
3. Durum ya da kişi ilk kolondayken Veri Sağlığı noktası etiketi bozmaz (`::after`).
4. Karttaki resim belgesinin türü, boyutu, ekleyeni, tarihi adın altında yazar; "N kayıtta tutar" 1500 px ve üstünde görünür.
5. Sekme okları (`HOF.fitTabArrows`, `hof-export.js` fitHome sonrası) yeniden ölçümden sonra gizli kalmaz.
6. Kolon çubuğu (`hof-colops.js`) başlığın yazısını örtmez.
7. Bunların kalıcı denetimleri (`senaryo-ana-ekran-256.mjs`, `senaryo-ui251-gorunum.mjs`).

## Kullanıcı kararları (aynen)
- "Mevcut hiçbir sekmenin, modülün yeni tasarım da kaybolmaması, bağlantısının tıklanınca açılması ve programın işleyişini özellikle hesaplamasını bozmaması gerekiyor yeni tasarlanan ekranın"
- "Sol menü bazı resimlerde kapalı bazılarında açık gibi görünüyor neden" → sol menü her ekranda aynı görünür; simgenin altında ad yazar.

## Ne ara
- Yeniden adlandırılan değişken: sol menünün simge ve yazı ölçüsü eski kopyayla PİKSEL PİKSEL aynı mı (1920×1080, 1536×864, 1366×768, 1280×600, 1093×800, 768×1024, 390×844; icra takibi açık ofiste 14. kalem dahil)?
- Resim belgesinin altındaki yazı: 1, 3, 6 ve 9 belgede ızgara bozuluyor mu; resmin üstündeki dört araç, seçim kutusu, "…" ve adına basma yine doğru yerde ve tıklanır mı; uzun ekleyen adı; 1920, 1536, 1366, 390.
- Oklar: iki işlev birbirini sonsuz tetikliyor mu (boşta 5 sn ölçüm turu / DOM değişimi 0 olmalı); kullanıcı sekmeleri elle kaydırdıktan sonra bir tablo tazelenmesi ya da canlı olay şeridi geri sıçratıyor mu; serbest sayfa, tek sekme, sayfa değişimi, pencere boyu değişimi.
- Kolon çubuğu: fare başlıktan çubuğa inmeden kaybolmadan geçilebiliyor mu (insan hızında), ilk ve son kolonda, sık görünümde, tablo aşağı kaydırılmışken; tek sekmeli tabloda üstündeki düğmeyi örtüyor mu.
- Uyarı noktası: "ödenen" kolonunun çubuğu (`td[data-decor="paid"]::after`) ve `data-bad` işareti de `::after` kullanır; ilk kolonda birlikte görülünce bozuluyor mu; sık görünüm; seçili satır.
- Bildirim: 1100 px altı, Mesajlar açıkken, uzun hata bildirimi.
- `hof-home.js` / `hof-home.css` gelmezse eski ekran yine bütün mü (`HOF.home` tanımsız) — `hof-colops.js`, `hof-export.js`, `hof-tabs.js` değişikliği eski ekranı etkilemez.
- Yeni denetimlerin dişi: eski kopyada beklenen nedenle kırmızı mı; ara sıra düşebilecek bir bekleme var mı.

## Yöntem
- Her bulgu gerçek programda betikle üretilir, eski kopyayla karşılaştırılır; resme bakılır. Üretilemeyen kuşku "DOĞRULANMADI" yazılır.
- Hazır açılış: `/root/destek-ortam/ana-ekran/goz1/or.mjs` (sunucu, tarayici, sayfa). Uydurma veri `/root/destek-ortam/ana-ekran/sayim-veri/{genel,icra,bos,excelsiz,sheets}`. Kendi klasörün `/root/destek-ortam/ana-ekran/dk/`; bütün dosyaların ve veri kopyaların orada, ortak not klasörüne yazma.
- `HUKUK_LICENSE_URL=http://127.0.0.1:9`, `PLAYWRIGHT_BROWSERS_PATH=/root/destek-ortam/pw-1194`, `LANG=C.UTF-8`. Komutlar 1 dakikayı geçmez; aynı anda en çok bir tarayıcı (makinede tam test koşuyor). Tam `npm test` ve e2e yığını koşma. Yalnız kendi süreçlerini durdur; joker silme yok. Disk 5 GB'ın altına düşmez.
- Kendi arka plan işin sürerken rapor vermeden bitirme. En çok 60 dakika.
- Programın davranışını, sayılarını ya da kullanıcının gördüğünü değiştirmeyen hususlar "SONRAKİ SÜRÜME" başlığına, tek satır.

## Rapor
`/root/destek-ortam/ana-ekran/dk/RAPOR.md` (her ara sonuçta güncelle) ve yanıtında: bulgu başına sınıf (YÜKSEK / ORTA / DÜŞÜK), dosya:satır, adım, resim, kök neden, en küçük düzeltme. Bulgu yoksa "YÜKSEK / ORTA YOK". Sonra DOĞRULANMADI, DENENMEYEN.
