GERİLEME / KARARA AYKIRI bulgu YOK

Dar kontrol, 2.5.4 `devir` paketi. Ağaç t254-dalga1 = 112c03d62; fark t254-taban..990372f3f. Betikler ve ham çıktı: /root/destek-ortam/dk-devir (b/ betikler). Eski kod: 2.5.3 kopyası `/root/destek-ortam/dk-devir/eski` (server + client, t254-taban ile `diff -rq` farksız).

## Kanıt
- (a) CÜMLELER. Üretilen değişik neden: 39 kod (devir-d3 testlerinin kaydettiği 51 ileti, iki ağaçta da 70/70 test) + kendi betiğimle 20'den çok ret ve uyarı (ön izleme, devir, geri alma, yenileme, bakım). Eski ↔ yeni yalnız 3.1'in adımı değişti; kod, seviye, tutar, tarih, cari, nereye aynı.
  Ekranda okunan: 001'de 7, 002'de 6 kart (iki durduran neden birlikte); hepsinde dört alan var, "Yeniden Denetle" aynı ekranda, taslak silinip basılınca kart 7 → 6. PDF'te aynı cümleler tam.
  'Nereye': sihirbazda 001 ve 002'nin düğmeleri doğru şirkette doğru pencereyi açtı; ana sayfada ve düzeltme oturumunda bütün hedefler yeni sekmede, sayfa yerinde. Başka şirket seçiliyken açılan 002 oturumundan Yönetim hedefleri 002 ile açıldı. Personelde yönetim / sihirbaz hedefleri düz yazı.
- (b) SAYI VE KARAR. api.mjs, 129 kayıt: durum kodları, `code`, ön denetim nedenleri, rapor satırları aynı; fark yalnız 3.1 ve 3.3'ün sözleri (kalanı süre ve dosya özeti). redler.mjs: 20'den çok ret ve durum satırından yalnız oturumdaki kilitli fatura cümleleri değişti (3.8). Çalışma yılında cümle eski hâlinde.
- (c) GERİ AL SONUCU. Ekranda: iş sürerken sayfa yenilenir → tamam; sayfa kapalıyken biter → Durum satırı; ikinci yönetici → 002'de satır, 001'de yok; 002 yarıda kesilir → neden ve kart, yeniden geri alınca tamam; 001 yeniden başlarken sonuç ucu 3 kez 502 → bekler, tamam; 001 kendiliğinden başlayamaz → "hazırlandı", açılıştan sonra satır.
  Uçta: yeniden devir, 002 sıfırlama, 001 sıfırlama, 002 ve 001'in yedekten dönüşü → satır yok; öbür şirketin satırı durur. Diskte yer yok → iş kendi nedeniyle durdu.
- (d) DÖNEM KİLİDİ BEKLEMESİ (u-kilit.mjs, Yönetim kartı, 7 durum; ağ davranışı tarayıcıda yönlendirildi). Yavaş istek sürerken başka yönetici kilidi değiştirir → bekleme yazısı ezilmez, sonuç sunucudaki günle aynı. Yanıt kopar ve öbür yöneticinin günü okunur → o gün + belirsiz yazısı, denetimler açık; yeniden deneyince yazı silinir.
  Sekme değişir → yazı durur; kilit yazılmış ama yanıt gelmemişken açılan ikinci sayfa yeni günü gösterir; kopunca ilk sayfa da yeni günü yazar. 401 / 403 / kodlu 500 / iletili 503 → eski durum, yazılan gün korunur, denetimler açık. Hiç okunamaz → "okunamadı", üç denetim kapalı; sekme dönüşünde kendiliğinden düzelir. Takılı kalan yazı görülmedi.
- (e) PDF. 81 rapor: 77 aynı, 4 farklı (Devir Raporu ×2, Nakit Akış, KDV Özeti); dördünde de eskiden "…" ile kesilen kutu değeri ikinci satıra indi, görüntüde taşma ya da üst üste binme yok. Rastgele 400 PDF: 298 bayt bayt aynı, 102 farklı; eskide kesik değer yokken değişen 0, satır kaybı 0.
- (f) ESKİ VERİ. 2.5.3'ün ürettiği iki saklı rapor (80 ve 76 satır): tutar, toplam, özet aynı; yalnız 9 + 9 satırın adı yeni. 2.5.3'te hazırlanıp 2.5.4'te açılan 001 geri alması → tamam; 2.5.3'te yarıda kalan 002 → 'yarıda kesildi'. 2.5.3'ün 001 devri 2.5.4'te yenilendi (done).
- (g) TESTLER. devir-dz1-253 (3.3-2), senaryo-msux-253 (3.6-2), devir-d4c1-ileti (3.4-2: güvence boş) ve adım cümlesi değişen testler kararla açıklanıyor; sayı beklentisi değişen test yok.

## Baş mimar yorumları
1. İz şirketin kendi dosyasından, sonraki işlem eskitir: UYGUN (yukarıdaki (c)).
2. Yazılan gün temizlik sürerken de korunur: UYGUN (benzetilmiş 409 'ledger-cleanup-running' sonrası 31.07.2026 kutuda kaldı; gerçek temizlik sürerken denenmedi).
3. 'Belirsiz' yazısı kilit günü değişince silinir: kodda karara uygun (admin.js, yoklamanın farklı gün dalı); ekranda yalnız yeni istekte silindiği görüldü.
4. Oturum kapanınca düğmeler düz yazı: kodda karara uygun (hof-devir.js:598, 789); ekranda ben denemedim.
5. Onay kutusu her yoldan dolu: UYGUN (002'de sayfa yenilendikten sonra "002", Devri Başlat açık).

## KULLANICIYA SORULMALI
Yok.

## SONRAKİ SÜRÜME
- Yönetim sayfasında çıkan "Şirket Bakımda" penceresinin 'Nereye' düğmesi basınca bir şey yapmıyor. 2.5.3'te de aynı; iş emri Yönetim'in davranışını değiştirmiyor.
- Ana ekran hedefinde yetkisi olmayan kullanıcıda düğme yeni sekme açıyor, orada yalnız yetki bildirimi çıkıyor. Gerçek bir iletide görülmedi (bakım iletisinin hedefi Yıl Sonu Devri).

- Defter dondurulurken başka yönetici kilit gününü değiştirirse, tarih kutusuna yazılmış ama gönderilmemiş gün yeni kilit günüyle değişiyor (kutu odakta değilken). Kilitle o sırada zaten kapalı; veri etkilenmiyor. Eski sürümde koşulmadı.

## DOĞRULANMADI
Yok.

## DENENMEYEN
- Gerçekten yavaş (dakikalık) kilit ve gerçek program kapısının 503'ü. Düzeltme oturumunun kilit penceresinde bekleme. Windows. Gerçek disk dolması (kancayla üretildi).
- 39 kodun hepsi tek tek ekranda açılmadı; ekranda okunan yukarıdaki kartlardır.
- `yen.mjs` (cümle çevirisi, birkaç saniye) ortak sıradan geçirilmeden koşuldu.
