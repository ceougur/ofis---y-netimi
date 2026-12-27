# G — Eksik arayıcı

Eski = 2.5.5 (829b13f76, `/root/destek-ortam/ana-yk/tasarim-255`). Yeni = o an elde olan aday (`/root/destek-ortam/ana-ekran/aday1`, 5c1ba3978). Görev verildiğinde yeni ekran yoktu, şimdi var; bu yüzden her eksiği ikisinde de denedim.
`U` = `client/assets/hof-ui.css`, `H` = adayın `client/assets/hof-home.css`. Betik, çıktı ve görüntüler: `/root/destek-ortam/ana-ekran/g/`.

## 1. Sonuç
- Kaybolmuş düğme, sekme ya da modül bulmadım. Kaybolan tek BİLGİ: tablo aramasının kısayol ipucu (E1).
- Yeni ekranda bugünkünden kötüleşen iki örtme: "Yenile" şeridi (E2) ve Mesajlar penceresi (E3).
- Kılavuzda yanlış ya da eksik kalacak 13 yer (§4). C raporunun resim listesinde `k15-taslak-excel.jpg` yok; o da eski ana ekranı gösteriyor.

## 2. Eksikler
| # | Ne | Nerede | Ne zaman | Denenen | Öneri |
| --- | --- | --- | --- | --- | --- |
| E1 | Tablo aramasının "Enter · ilk sonuca git · Ctrl+Shift+F" yazısı ve kısayol rozeti | `hof-search.js:20` (eski); H:2867-2870 gizliyor, yanındaki not "kısayol kutunun ipucundadır" diyor | Her zaman | Eskide görünür. Yenide görünmüyor; kutunun `title`'ı boş, sayfadaki hiçbir öznitelikte geçmiyor. Not DOĞRU DEĞİL. Hızlı Arama'da ipucu var ("Hızlı Arama (Ctrl+K)") | `fitHint` içinde `title` her zaman yazılsın: ipucu metni + "Enter: ilk sonuca git · Ctrl+Shift+F" |
| E2 | "DestekOfis … sürümüne güncellendi · Yenile" şeridi | U:619 (`top:14px`, ortada, z 99970); H'de kuralı yok | Güncellemeden sonra açık kalan ekranda; lisans durumu değişince (`hof-license.js:145`) | 1366: Kutuları Küçült %100, arama %58, tarih %52 örtülü (eskide yalnız sayfa başlığı). 390: ☰, şirket ve zil ~%90 örtülü (eskide ☰ %100). 1920: örtme yok | Üst satırın altına, kutuların önüne kendi satırı; ya da alt şeritlerin yanına (hof-home.js:165-174'teki yer ayırma) |
| E3 | Mesajlar penceresi | U:1373; `body.hof-chat-open` | Mesajlar açıkken | 1536'da örttüğü denetim: eski 14, yeni 39: sağ sütunun tamamı, Yeni Kayıt, Rapor Al, + Yeni, zil. Kapatınca hepsi geri gelir | KARAR: pencere açıkken içerik 420 px daralsın ya da BİLİNEN SINIR yazılsın. Plan §3b "hiçbir düğmenin üstünü örtmez" bugünkü adayda doğru değil |
| E4 | Zilden ✕ ile kaldırılan son tarih "Bugün" sekmesinde yine çıkar | `hof-alerts.js:267` süzer; adayda `hof-promises.js:420` süzmüyor | Kişi zilden bir son tarihi kaldırdıysa | Yalnız koddan. Eskide son tarihler zilden başka yerde liste hâlinde çıkmıyordu | KARAR: F raporu "bilerek seçilir" demişti, YAPIM-TASARIMI K14 seçmemiş |
| E5 | "ANLIK DURUM" ve "Operasyon Merkezi" adları ekranda artık yazmıyor, program içinde duruyor | "ANLIK DURUM Kartı" `server/lib/permissions.mjs:278`, `client/admin.html:69`; "Operasyon Merkezini Düzenle" `hof-workspace.js:1106` (aday) | Yetkiler, Roller, menü kalemi | Görünen metinde ikisi de yok (eskide var) | Kullanıcı bu adı ekranda bulamaz: kutu satırına ad verilsin ya da kılavuzda "üstteki kutular (ANLIK DURUM)" diye tanıtılsın |
| E6 | Dosya sürüklerken yalnız Belgeler bölümü kabul ediyor | `hof-documents.js:344` (`wireDrop`) | "Bugün", "Görevler" ya da "Başlarken" açıkken bırakılacak yer hiç görünmez | Eski ve yeni: Belgeler kabul; kart başlığı ve alanlar kabul etmiyor. Yenide Bugün açıkken hiçbir yer kabul etmiyor | Pencereye dosya girince Kart Özeti kendiliğinden açılsın (Ş7 madde 3) |
| E7 | Devir Düzeltme Oturumu şeridi (Dönem Kilidi, Bitir, Vazgeç) | `hof-devir.js:553-568` | Devri Yenile oturumunda | DENENMEDİ. Plan yalnız "arşiv yılı" diyor; aynı kap ve yükseklik değişkeni kullanılıyor | Sayım durumlarına eklensin; dar ekranda şerit iki satıra iner |
| E8 | "Bu Şirket Yalnız Görüntülenir" şeridi (B'de adı var, yeri yazılmamıştı) | `hof-license.js:153-166` | Veri daha yeni sürümle açılmışsa; kapatılamaz | Yeni: örttüğü denetim 0 (eski: 2) | Tamam, iş yok |

Denendi, sağlam: seçili satırın telefonuna ikinci tık WhatsApp'ı açıyor; Sheets'te silinmiş, şüpheli ve kırmızı hücre işaretlerinin rengi duruyor; "bağlantı bekleniyor" yazısı çıkıyor; yazdırma 20 satırın hepsini veriyor (eski 3, yeni 2 sayfa).

## 3. Çelişen iddialar
| İddialar | Doğrusu | Kanıt |
| --- | --- | --- |
| B: Yönetici menüsü `fixed` olursa tıklanır · F: `body`'ye eklenmeli | B doğru | Aday, 1536 / 1366 / 390: Profil, Parola, Yönetim, Başlarken, Çıkış tıklanır |
| C: "bu ay" aylık ücreti sayar, metin kısaltılmaz · E: "bu ay" yalnız test ayarında oluşur | İkisi de doğru. Üründe "bu ay" kalemi oluşmaz; metin yalnız test için gerekli | `server/routes/dues.mjs:22-25`, `test/e2e/run.mjs:1286-1288` |
| Plan §3b: sohbet hiçbir düğmeyi örtmez · B: sağ sütunu örter | B doğru | E3 |
| Plan §3a madde 3 ve kılavuz: belge "kartın üzerine" sürüklenir · kod: yalnız Belgeler bölümü | Kod | E6 |

## 4. Kılavuzda yanlış ya da eksik kalacak cümleler
Dosya `docs/kilavuz/DestekOfis-Kullanim-Kilavuzu.html`; adayda henüz değişmemiş (Y7'nin işi).
| Satır | Bugünkü cümle | Yeni ekranda |
| --- | --- | --- |
| 62 | "Başlarken listesi çıkar … kullanıcı kartındaki Başlarken'den" | Sağda Başlarken sekmesi; sol alttaki Yönetici düğmesinin içinden |
| 83 | "Sol üstte Şirket" | Üst satırın solunda |
| 84 | "Ara kutusuna" | Üst satırda; ipucu "Sayfa, işlem, rapor ara…" |
| 85 | "Sol menü · Operasyon Merkezi" | Bu ad ekranda yazmıyor |
| 86 | "Kullanıcı kartı: Profil … Altındaki Ayarlar" | Dördü düğmenin içinde; Ayarlar ÜSTÜNDE |
| 88 | "ANLIK DURUM … ve özet kartları" | Sekiz kutu; özetler tablonun alt satırında |
| 89 | "Tahsilat Takvimi şeridi" | Doğru, eksik: Bugün ve Görevler sekmeleri |
| 90 | "Sayfalar şeridi (ortada)" | Tablonun başındaki sayfa düğmesi |
| 92 | "altında arama kutusu" | Aynı satırda |
| 93 | "Sağda detay kartı" | Kart Özeti sekmesi |
| 98-99 | Resim altları "+ Sayfa", "Sol üstte şirket seçici" | Yerleri değişti |
| 387 | Beş kutu sayılıyor; Rapor Al kutuların içinde | Fatura, Çek / Senet, Taksitler eklendi; Rapor Al üst satırda |
| 429 | "dosyaları kartın üzerine sürükleyin" | Bugün de yalnız Belgeler bölümü |

Hiç anlatılmayanlar: + Yeni, Kutuları Küçült, sağdaki sekmeler, Başlıkları Düzenle.
Resimler: k04, k05, k10, k19, k25 (C'de var) + **k15-taslak-excel** (eski menü ve açılış ekranı). k06'da kartın parçası, k13'te bulanık arka plan eski.
Çekim betiği: `docs/kilavuz/ekran-cek.mjs:267-268` `#hof-pages [data-add]` görünür olsun diye bekliyor; düğme artık kapalı kutuda, k19 adımı takılır (koddan; koşulmadı). C yalnız `ekran-banka.mjs`'i saymıştı.
Program dışı belge: `docs/KURULUM-VE-KULLANIM.md:66, 113, 189` eski yerleri anlatıyor (113 ve 189 bugün de eski).

## 5. Kanıt
| Koşu | Çıkış |
| --- | --- |
| `durum.mjs` eski / yeni (şeritler, sohbet, satır işaretleri, görünen adlar; 1536) | 0 / 0, sayfa hatası 0 |
| `dene2.mjs` eski / yeni (kısayol, örtme yüzdesi, menü, telefon, sürükleme, yazdırma, Excel'siz) | 0 / 0, sayfa hatası 0 |

Benzetim olanlar: Yenile ve şema şeridi programın kendi işleviyle elle açıldı; satır işaretleri elle kondu; sürükleme yapay olayla sınandı.
Güvenlik denetimi bir komutumu durdurdu (açılış betiği kendi geçici kopyasını siliyordu); koşulmadı. Silmesiz betikle (`or2.mjs`) yeniden yazdım. `g/gecici` altındaki uydurma veri kopyaları bu yüzden duruyor. Önceki `durum.mjs` koşuları yalnız kendi geçici kopyalarını silmişti.

## 6. Denenmeyen / okunmadı
- E7 ve gerçek arşiv yılı; E4 ekranda; lisansı bitmiş salt okunur kip; yönetici olmayan kullanıcı; tanıtım kartı (`#hof-intro`) yeni ekranda; Windows, Edge, Firefox.
- CHANGELOG (896 satır) ana ekran sözcükleriyle tarandı, satırlar kesilerek okundu; baştan sona okunmadı. Kılavuzun modül bölümleri de sözcükle tarandı.
- `hof-ui.css`'te raporlarda geçmeyen 443 sınıf adı çıktı; adlarına bakıldı, yalnız ana ekranla ilgili görünenler izlendi.
- Site (ceougur/destekofis) sayfaları okunmadı.

## SONRAKİ SÜRÜME (2.5.5'te de böyle)
- Açık sayfa boş, başka sayfa doluysa sayfa seçici çıkmıyor (benzetim); Excel'siz ofiste açılan Boş Sayfa da görünmüyor. Eskide de yeni ekranda da aynı; yol Ayarlar'dan.
- Arşivde takvim "gecikmiş" gösteriyor (`docs/devir/2.5.3-IS-LISTESI.md:65`, bilinen); Bugün sekmesi bunu daha görünür yapar.
- Cari formunda "Bağlı kaydın kartında … carinin bakiyesi görünür" yazıyor (`hof-accounts.js:1095`); o kutu 2.0.18'de kaldırıldı.
