# 2.5.4 `ekran` paketi — rapor

ANA YANIT HAZIR: 8b778d1cc (13:58 UTC; koşuların tamamı bu commit'te 14:28 UTC'de bitti, ayrık olan §7'de yazılı)

SÜREN KOŞU: yok.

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
- `test/e2e/senaryo-ekran-254.mjs`: eski kod 22/73 geçti, 51 kaldı (çıkış 1); nedenler okundu: dört kart (`total,money,deadline,quality`, 96 px), 128 px boşluk, `#hof-toolbar-health` yok, menüde 'Görev Ata' / 'İş Ver', altta 'Yeni Görev|Kapat', 'Verdiğim Görevler' yok, firma sorusu gelmedi. Birkaç hücre ilk kırmızıdan sonra 'yarıda kaldı': o hücrelerin kalan adımları eski kodda görülmedi. Yeni kod 89/89, TZ=UTC ve Europe/Istanbul.

## 6 Ekran görüntüleri (bakıldı)
Önce: iki kartlı tablo (eski dört kart). Sonra: kartsız tablo, tek sekme başlıkta, iki kart, 1366 px, 390 px, rozet, Veri Sağlığı (personel, bağlantı 13 px), Görevler'de form, vurgulu görev, 'Verdiğim Görevler', serbest tek sekme (kutu durur), firma bilgisi. Düğme komşusuyla (Yenile) aynı boy ve çerçeve. BAKILMADI: iki sekmeli sayfa (14), yer durur (6), Görevler ilk hâl (17); denetimleri yeşil.

## 7 Koşular (kanıt: docs/kanit/2026-12-22/ekran-*)
| Koşu | Sonuç | Commit |
|---|---|---|
| ekran-sen-UTC / ekran-sen-Istanbul | 89/89, 89/89 (çıkış 0) | 8b778d1cc |
| ekran-birim-1 (12 dosya; ci-kapi-listesi dahil) | 204/204 (çıkış 0), yalnız TZ=UTC | 8b778d1cc |
| ekran-bilgi-yeni-UTC / -Istanbul | 2/2, 2/2 (çıkış 0) | ed401d3c7 + test değişikliği |
| ekran-s211, s225, iz5, cari243, uiux217 | 60/60, 57/57, 44/44, 70/70, 407/407 (çıkış 0), TZ=UTC | 8b778d1cc |
| ekran-run-yeni-2 (run.mjs) | 50/50 (çıkış 0) | 303f11e03 + 9f32faa26'nın test değişikliği; kullanılmayan bir simge satırı silinmeden önce |
| ekran-sen-eski, ekran-bilgi-eski | 22/73, 0/2 (çıkış 1; beklenen kırmızı) | 0643dcaa1 |
Ara kırmızılar (kanıtta duruyor): sen-yeni-1 ve -2 test verisi / ölçütü; run-yeni ilk açılışta 'Ücretsiz deneme henüz başlamadı' penceresi önce geldi, test onu kapatıp soruyu bekleyecek biçimde düzeltildi.
Kapsam daraltması 14:27'de okundu: s225, iz5, cari243, uiux217 o ana kadar bitmişti, s211 başlamıştı (bitmesi beklendi); s210 başlamadan çıkarıldı.

## 8 Komşu listesi (`git grep`, ana oturum / CI)
test/e2e: run, senaryo-210, 211, 225, banka-210, tyk-tur2a-250; test: insight, license, ekran-bilgi-254. Lisansı açık (enforce) e2e'ler: is-akisi-248, mobil-ozet-247, mobil-iphone-248, whatsapp-ayar-248, whatsapp-gonder-248 — deneme belirteci kullanan bulunmadı (is-akisi ve mobil-iphone `kind: "license"`; öbürleri tür yazmıyor), koşulmadı.
Kılavuz metni 'Görev Ata' / kart anlatımını içeriyor (DestekOfis-Kullanim-Kilavuzu.html); kılavuz bu paketin yasağında, dokunulmadı.

## 9 KULLANICIYA SORULMALI / BAŞ MİMAR KARARI GEREKİYOR
Yok. Bilgi: run.mjs'deki 'ilk gün iletişim penceresi açılmaz' denetimi iş emrinin satır listesinde yoktu; S-OM-BILGI=A ile çeliştiği için "'Daha Sonra' sonrası sorulmaz" oldu.

## 10 SONRAKİ SÜRÜME
- Sekme adı değişince analiz yenilenene dek Veri Sağlığı düğmesi kısa süre kaybolur (eski kart da böyleydi).
- Deneme sayfa açıkken başlarsa 'Lisans durumu değişti' yenileme önerisi de görünür (eskiden var).

## 11 DENENMEYEN / DOĞRULANMADI
- senaryo-210 (beklentisi DEĞİŞTİRİLDİ, koşulmadı: ders 28 açık; ana oturum / CI yeşilini görmeli).
- docs/kilavuz/ekran-cek.mjs (iki seçici değişti, koşulmadı). Tam `npm test`, Windows, hız ölçümü, mutant tablosu yapılmadı.

## 12 CI LİSTESİNE EKLENECEK
test/e2e/senaryo-ekran-254.mjs (~2–3 dk).

## 13 Commit'ler
ed401d3c7, fff6146ca, 303f11e03, 9f32faa26, 8b778d1cc (son kod) + rapor ve kanıt; dal claude/ajan-254-ekran.
