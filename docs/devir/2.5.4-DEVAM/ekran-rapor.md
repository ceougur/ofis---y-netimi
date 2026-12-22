# 2.5.4 `ekran` paketi — rapor

ANA YANIT HAZIR: aşağıdaki "Commit'ler" bölümündeki kod ucu (13:58 UTC)

SÜREN KOŞU: `ekran-sen-UTC`, `ekran-sen-Istanbul`, `ekran-birim-1`, `ekran-s211`, `ekran-s210`, `ekran-s225`, `ekran-iz5`, `ekran-cari243`, `ekran-uiux217`, `ekran-sen-eski` (yük yeri sırasında)

## 1 Değişen davranış (önce → sonra)
| Ekran | Önce | Sonra |
|---|---|---|
| Ana ekran, özet kartları | 4 kart, 96 px yüksek: Toplam Kayıt 24 · Tutar Toplamı ₺435.000 · Son Ödeme Tarihi · 7 Gün İçinde 3 · Veri Sağlığı İyi · %100 | 2 kart, tek satır, 44 px: Tutar Toplamı ₺435.000 24 kayıtta tutar · Son Ödeme Tarihi · 7 Gün İçinde 3 …; tıklayınca aynı pencere |
| Kart çıkmayan tablo (tek kayıtlı araç listesi) | Toplam + Veri Sağlığı kartları; ANLIK DURUM → Takvim 128 px | satır yok; 18 px (küçültülmüş ANLIK DURUM'da da 18) |
| İki sekmeli sayfa, 2. sekmede kart yok | 2 kart | kart yok, 44 px yer boş durur; sekme düğmesi 0 px kayar |
| Tablo başlığı | Yeni Kayıt · Dışa Aktar · Yenile · Sık Görünüm | Dışa Aktar ile Yenile arasında Veri Sağlığı düğmesi (34 × 34, sağ üstte uyarı sayısı; ipucu "Veri Sağlığı: İyi · %98" + "1 uyarı · 2 bulgu · 1 akıllı denetim bulgusu") |
| Veri Sağlığı penceresi | rapora yol yok ('Toplam' kartından açılırdı) | 'Özet Kartları Raporu' bağlantısı; rapor üstte açılır |
| Tek sekmeli sayfa | 'Sheet Sekmeleri / Kategoriler' kutusu (~115 px) | kutu yok; tablo başlığında 'Dosya Listesi  Dosyalar ✎'; ikinci sekmede kutu döner; tek sekme serbest sayfaysa eskisi gibi |
| Sol menü | Görevler, Mesajlar, Görev Ata … | 'Görev Ata' yok (kalem penceresinde de); eski özel ad ("İş Ver") hiçbir yerde görünmez, sunucuda durur |
| Görevler penceresi | altta 'Yeni Görev', pencereyi kapatırdı | süzgeçlerle aynı satırda sağda '+ Görev Ata'; form üstte; Vazgeç / Esc listeye döner; kaydedince 'Tüm Açık Görevler' (ya da 'Verdiğim Görevler') ve yalnız yeni görev vurgulu |
| Görev atayan ama herkesi göremeyen kişi | 'Açık Görevlerim / Tamamladıklarım' | arada 'Verdiğim Görevler' (yalnız açık olanlar) |
| Hızlı Arama | 'Görev Ata' menü düğmesine tıklardı | ayrı işlem kaydı, form doğrudan açılır; 'yeni görev' de bulur |
| Deneme, firma bilgisi | 3. günde, "DENEMENİN 3. GÜNÜ / DestekOfis'i kullanmaya devam ettiğiniz için teşekkürler" | ilk açılıştan; "ÜCRETSİZ DENEME / Firma Bilgilerinizi Bırakın"; açık pencerenin üstüne çıkmaz, kapanınca sorar; deneme program açıkken başlarsa yenilemeden sorar; 'Daha Sonra' 3 gün susturur |

Örnek kazanç: dört kartlı tek sekmeli tabloda tablo başlığı 169 px yukarıda (1904 × 1040; 752 → 583).

## 2 Değişen dosyalar
Program: client/assets/hof-insight.js, hof-workspace.js, hof-tabs.js, hof-license.js, hof-ui.css; server/lib/license.mjs, server/routes/license.mjs (yorum).
Test: YENİ test/e2e/senaryo-ekran-254.mjs, YENİ test/ekran-bilgi-254.test.mjs; beklentisi karardan değişen test/e2e/run.mjs, senaryo-210.mjs, senaryo-211.mjs, test/license.test.mjs. Belge aracı: docs/kilavuz/ekran-cek.mjs (iki seçici).
ALAN DIŞI: yok.

## 3 Madde tablosu
| Madde (iş emri §3) | Yapılan | Denetim (hücre) |
|---|---|---|
| 1–5 iki kart, ince satır, yer, boşluk | `kpiCards`, `renderKpis`, `.hof-summary*`, `.welcome-row:has(> #hof-pulse) + *` | 1, 2, 3, 6, 11, 12 |
| 6–11 Veri Sağlığı düğmesi | `renderHealth` | 4, 5, 7, 8, 9 |
| 12–13 rapor bağlantısı, cümle | `openQuality`, `openScopeReport` | 10 |
| 14–17 tek sekmede kutu | css + `singleTab`, `placeSingle`, `place` | 13–16 |
| 18–25 Görev Ata | `SIDE_ITEMS`, Hızlı Arama kaydı, `openTasks`, `actions.task({ onSaved })` | 17–22 |
| 26–30 firma bilgisi | `contactAfterDays = 0`, `askContactSoon` / `askContact`, `refresh` | 23–26 |

## 4 DERS 59 tablosu
| Test verisi | Beklenen | Ayırt ettiği yanlış yol |
|---|---|---|
| 24 kayıt, 1.450 × (1…24) TL; 3 tarih 7 gün içinde; durum, sorumlu | iki kart: ₺435.000 ve 3 | dört kartı gösteren (3. ve 4. kart 'yalnızca raporda' 2 kez); ızgarada bırakan (yükseklik) |
| Durum 12 / 5 / 3 | tek kart '12 Açık', Kapalı → 5 | yalnız tutar / tarih kartını tutan |
| tek geçersiz telefon (bilgi) | sayı yok, ipucu '1 bulgu' | bütün bulguları sayan (1 yazardı) |
| 1. sekme 1 uyarı + 1 bilgi + 1 tutarsız satır; 2. sekme temiz | 2 → 1 | bütün bulgular 3 → 1; yalnız sekme 1 → 0; yalnız puan sayı vermez |
| atayan kişiye başkasının verdiği görev de var | 'Verdiğim' önce boş, sonra 1 | süzmeyen (2 gösterirdi) |
| 2 gün 23 saat / 3 gün 1 saat | sorulmaz / sorulur | her açılışta soran; yalnız eşiği değiştiren |

## 5 Kırmızı → yeşil
- `test/ekran-bilgi-254.test.mjs`: eski kod 0/2 — "denemenin ilk anı" ve ön koşul `askContact` false (beklenen true); yeni kod 2/2, TZ=UTC ve Europe/Istanbul.
- `test/e2e/senaryo-ekran-254.mjs`: eski kod 22 geçti / 50 kaldı; nedenler okundu: dört kart (`total,money,deadline,quality`, 96 px), 128 px, `#hof-toolbar-health` yok, menüde 'Görev Ata' / 'İş Ver', 'Yeni Görev|Kapat', soru gelmedi. Yeni kod: bölüm 7.
- Beklentisi değişen: run.mjs yeni kodda 50/50 (çıkış 0).
