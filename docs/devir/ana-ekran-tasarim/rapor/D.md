# D — Sayım aracı ve 2.5.5'in taban sayımı

Dal `claude/ajan-256-sayim`, son commit `8166707e5` (taban 829b13f76). Depodaki hiçbir eski dosya değişmedi; hepsi yeni dosya.

## 1. Sonuç
- Araç çalışıyor: `test/e2e/ana-ekran-sayim.mjs` (yardımcıları `ana-ekran-sayim-{veri,sayfa,tik,modul,karsilastir,dosya}.mjs`).
- Taban: `test/e2e/veri/ana-ekran-taban-255.json`, 706.598 bayt (sıkışmış 133 KB). 57 durum, 2.267 denetim, 1.517 bilgi, 895 tıklama, 487 modül ekranı, sayılamayan durum 0.
- Kararlı: ayrı ayrı üretilmiş iki uydurma veride iki tam sayım bayt bayt aynı.
- Üç bozuk kopyada kırmızı, bozulmamış 2.5.5 kopyasında yeşil.
- Yeni ekran henüz bu araçla açılmadı; ilk gerçek deneme P6'da olacak.

## 2. Mimar kararını etkileyen bulgular
Plan = `docs/devir/ana-ekran-tasarim/GECIS-PLANI.md`, tasarım = aynı klasörde `YAPIM-TASARIMI.md`. "Planda yok" = iki belgede sözcük aramasıyla bulunmadı; belgeler baştan sona okunmadı.

| # | 2.5.5'te var | Nerede görüldü | Belgede |
| --- | --- | --- | --- |
| 1 | Kartta "Bu oturum için görüşme notu..." kutusu ve "Notu Kaydet" (kayıt başına, merkeze yazılır: `client/assets/hof-boot.js:150-195`) | `ana:icra:yonetici`, `:suzgec`, `:personel` (üçü de icra takibi açık ofis) | Planda yok; tasarımda yalnız "Kaydedilmemiş not sekme değişince durur" (K1), kutunun yeri yazılı değil. Kaybolursa yazılmış notlar ekrandan görünmez |
| 2 | Kartta "Sheet'te aç" | `ana:sheets:yonetici`, `:silinmis-satir` | İkisinde de yok |
| 3 | İlk açılış: "Taslak Excel'i İndir", Google Sheets bağlantı kutusu + "Bağla", kılavuz ve destek telefonu bağlantıları | `ana:bos:yonetici`, `ana:excelsiz:yonetici` | Bu düğmelerin adları ikisinde de yok; tasarım yalnız "Excel'siz ekranın iskeleti" (Y1) diyor |
| 4 | Excel hiç yüklenmemiş ofiste Anlık Durum kutuları ÇIKMIYOR (cari ve kasa dolu olsa da) | `ana:excelsiz:yonetici` | Yeni ekranda çıkarsa araç "yeni" der, kırmızı olmaz; bilinçli karar yazılmalı |
| 5 | Bildirimler 1920×1080'de "Kayda Git" ile "Kaynak özeti" düğmesinin üstünü örtüyor | `ana:genel:bildirimler` | Plan §3b "hiçbir düğmenin üstünü örtmez" diyor; bugünkü durum bu değil |

Yeni ekranı yazana şartlar (yoksa araç denetimi "eksik" sayar):
- Menünün ya da sekmenin içine giren düğmeyi açan düğme `role=tab`, `aria-haspopup` ya da `aria-expanded` taşır.
- Şu seçiciler kalır: `.dynamic-table tbody tr[data-hof-key]`, `.category-tab`, `.hof-page-pick`, `.search-field input`, `.filter-button`, `#hof-company [data-toggle]`. Kalkarsa durum "SAYILAMADI" olur, sessizce geçmez.
- Düğmenin `data-action` / id / sınıf adı değişmez (planın 1. ilkesi).

## 3. Kanıt
| Ne | Sonuç |
| --- | --- |
| İki tam sayım, `--karsilastir` iki yönde, istisnasız | çıkış 0 ve 0; eksik 0, farklı 0; `cmp` aynı |
| Bozulmamış 2.5.5 (`tasarim-255`, `--program` ile) ↔ taban, 2 durum | çıkış 0 |
| Çek / Senet menüsü gizli ↔ taban | çıkış 1, EKSİK 3: "Çek / Senet" adıyla |
| Nakit Kasa kutusu +1 ↔ taban | çıkış 1, FARKLI 2 + EKSİK 1: 146.010 → 146.011 |
| Stok tıklaması kopuk ↔ taban | çıkış 1, FARKLI 3: iki istek gitmedi, "pencere: Stok → görünür değişiklik yok" |
| Üç parçaya bölünmüş tıklama (`--parca=1/3 --ekle`) ↔ bütün | çıkış 0, 37 = 37 tıklama; parçalar 14–20 sn |
| Kaynak tarayan 5 komşu test | çıkış 0; tests 94, pass 94, fail 0, skipped 0 |

Tabanın oluşumu (açık olsun): son düzeltmelerden sonra 57 durumun hepsi baştan koşulmadı. İki tam sayımın dosyaları son yazıcıdan yeniden geçirildi (rastgele kimlik, süre, adres sabitlendi); `modul:yonetici:yonetim` iki veride de son kodla yeniden koşuldu. Son kodla ayrıca `ana:genel:secili-dolu` ve `tik:bos:yonetici` yeniden koşuldu, tabanla aynı çıktı.

## 4. Nasıl koşulur
```
node test/e2e/ana-ekran-sayim.mjs --program=<yeni sürüm> --veri=<klasör> --durum='ana:*' --cikti=yeni.json --ekle
node test/e2e/ana-ekran-sayim.mjs --karsilastir test/e2e/veri/ana-ekran-taban-255.json yeni.json
```
Bütün durumlar tek tek toplam 1.977 sn (33 dk). 10 durum 60 sn'yi aşıyor (en uzunu `tik:genel:secili-dolu`, 222 sn); tıklama durumları `--parca` ile bölünür, `modul:*:rapor` (71 ve 63 sn) bölünmez.
Bilerek kalkanlar `test/e2e/veri/ana-ekran-istisnalar.json`: "Tabloyu değiştir kutusu", "Kaynak özeti kutusu" (plan §3). Yeni istisna adı ve nedeniyle eklenir.

## 5. Sayılan
- Ana ekran 25 durum: genel, icra, boş, Excel'siz, Google Sheets, devredilmiş ofis; yönetici, avukat, muhasebe, personel; arşiv yılı; ikinci şirket.
- Tıklama 13 durum. Veri yazan istek tutulur, adresi yazılır, sunucuya gitmez.
- Modüller 19 durum: yönetici, muhasebe, personel; her sekme, rapor, düğme; dolu / boş; sayfa hatası.

## 6. Denenmeyenler ve bilinen sınırlar
- YENİ EKRAN bu araçla açılmadı; Windows'ta koşulmadı; CI'ye bağlanmadı (ci.yml'ye dokunulmadı); tam `npm test` koşulmadı.
- Yalnız 1920×1080; dar ekran ve mobil yok.
- Yazma isteklerinin yanıt kodu bilinmiyor (sunucuya gitmiyor). Kaydetme işini öteki e2e senaryoları sınar.
- Yönetim sayfasının ve açılan alt pencerelerin içindeki düğmeler SAYILIR, tıklanmaz. Kutu ve Rapor Al pencerelerinin yalnız ilk ekranı sayılır (aynı modül menüden tam gezilir).
- Avukat yalnız ana ekranda sayıldı (modül ve tıklama yok). Özel yetkili rol, değiştirilmiş başlık / menü adları, "Yenile" şeridi, sohbet penceresinin içi sayılmadı.
- Üç bozuk kopya yalnız iki durumda denendi; modül sayımının (`modul:*`) kırmızısı ayrıca gösterilmedi.
- Zamanla gelen dört istek (Başlarken yenilemesi, WhatsApp süre uyarısı, mobil yoklama, belge önizleme resmi) yalnız kendi düğmesinde aranır; başka düğmede fark sayılmaz (`ana-ekran-sayim.mjs`, GECIKMELI).
- Şema sürümü bilerek sabitlenmedi: yeni sürüm şemayı değiştirirse kırmızı verir (plan: göç yok).

## SONRAKİ SÜRÜME
- `modul:*:rapor` durumlarını da `--parca` ile bölmek.
