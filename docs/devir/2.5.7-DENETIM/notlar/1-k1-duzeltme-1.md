# K1 düzeltme 1 (2.5.7) — ana oturumun ekranda gördüğü beş kusur
Taban: 3d3e95e4e (1-k1'in son commit'i). Son commit: e968fe1b0 (tek commit). Göç, sürüm, paket, ci.yml değişmedi. Para, kapama, defter kuralına dokunulmadı.

## Yapılan
| No | Önce → sonra | Kabul | Komut |
|---|---|---|---|
| 1 | Senaryonun 5. adımı Yönetim sayfasında geçmişi bekliyordu, geçemezdi → `#adm-denied` ve `#adm-denied-audit` beklenir; geçmiş Raporlar › Tüm Raporlar › İşlem Geçmişi'nden açılır. Kullanıcı yalnız "geçmişi görme" yetkili özel rol: raporlarda tek rapor, izde yazmayan cari adı ve tutar okunmaz, izde yazan okunur | adımın sunucu yarısı aynı verilerle API'den yürütüldü: rapor listesi `["islem-gecmisi"]`, eski biçimdeki satır yalnız numara | **KOŞULMADI** (tarayıcı yok); `node --check` geçti |
| 2 | Sıra numarası yok → `list-style: decimal` | css bekçisi | `toplu-silme-penceresi-257` 13/13 |
| 3 | Liste 220 px sabit → `clamp(96px, 18vh, 220px)` | aşağıdaki hesap; css bekçisi | aynı dosya |
| 4 | Belge ve satırları ayrı ayrı → üst belgesi aynı yanıtta söylenen satır yazılmaz; yalnız satır bulunduysa belgesi söylenir | peşin + banka + çek + stok satırlı faturanın numarası: 6 yanıt → 1; 1.313,13 (peşin) → 1 yanıt, "Satış Faturası … belgesinin satırıdır." | `silme-kaydi-257` 49/49 |
| 5 | "3 belgeyle birlikte silindi" → "silindi; aynı seferde toplam 3 belge silindi" | liste, "nerede", Excel, Destek Dosyası; iptalde de | aynı dosya |
| Küçük | Tarih kutuları 46 → 44 px; arama kutusunun tabanı 260 → 300 px | css bekçisi | `toplu-silme-penceresi-257` |

**3'ün hesabı** (içerik genişliği 502 px; açıklama satırı programın DM Sans dosyasıyla ölçüldü): kenar ve iç boşluk 58, küçük başlık 21, başlık 39,6, açıklama 6 satır 136,9, Silme Nedeni 68,3, Silinecek Belge Sayısı 68,3, neden 18, düğmeler 46, beş ara 70 = **526 px**. Pencere ekrandan 36 px kısa.
| Ekran | Yer | Liste | Pencere | 20vh olsaydı |
|---|---|---|---|---|
| 1366 x 768 | 732 | 138 | 664 | 680 |
| 1100 x 700 | 664 | 126 | 652 | 666 (2 px kaydırma çıkardı) |
"Pencere açıkken … kaydedildi" notu bir satır ekler (672): düğmeler yine görünür. POS İşlemi sorusu yaklaşık 140 px ekler, iki ekrana da sığmaz: yalnız o durumda düğmeler pencerenin altına yapışır.
**820 px:** arama kutusu hesapla 262 px'ti; büyüteç payı (48 px) ve silme düğmesi düşünce ipucuna (188 px) sınırda yer kalıyordu. Şimdi satırda üç kutu, arama yaklaşık 363 px. Kesilmenin nedeni ekranda ölçülmedi, senaryonun 7. adımı ölçer.

## Eski uçta kırmızı (3d3e95e4e'nin ayrı kopyası, yeni testlerle: 57 geçti, 5 kaldı)
- `silme-kaydi-257`: toplu silme ("3 belge birlikte silindi · 4 belge seçilmişti …") · toplu iptal ("2 belge birlikte iptal edildi …") · belgenin satırı ("6 !== 1").
- `toplu-silme-penceresi-257`: liste sıra numaralı ("list-style: decimal" yok) · süzgeç satırı ("height: 44px" yok).

## Beklentisi değişen testler
Yalnız bu paketin kendi dosyaları: `silme-kaydi-257` (iki sınavın sözü), `toplu-silme-penceresi-257` (örnek metin), `senaryo-gecmis-257` (2, 3, 5. adım; yeni 7. adım). Dayanak: ana oturumun 28.12.2026 iletisi, madde 1–5. Eski testlerin beklentisi değişmedi.

## Ekranda değişen her söz
- Liste: "Aynı seferde toplam 3 belge silindi · 4 belge seçilmişti · …"; iptalde "Aynı seferde toplam 2 belge iptal edildi · …".
- Aranan Kayıt: "SAT… (cari, tutar) … tarafından … bilgisayardan silindi; aynı seferde toplam 3 belge silindi." · geri yüklendiyse ardından "Bu belge … tarafından Silinenler'den geri yüklendi." · toplu iptalde "… iptal edildi; aynı seferde toplam 2 belge iptal edildi. Bu belge silinmedi, Faturalar › İptal Edilenler sekmesinde duruyor." · tek belgede sözler eskisi gibi.
- Aranan Kayıt, yalnız satır bulunduysa: "Cari hareketi (…) silinmedi; kayıtlı. Satış Faturası SAT… belgesinin satırıdır." Çekte "Çek … belgesinin satırıdır.", stoktan cariye satışta "Stok hareketi (…) kaydının satırıdır.", POS kesintisinde "Banka işlemi BNK-… kaydının satırıdır.".
- Excel'de toplu işlemin her satırının Ayrıntı'sına aynı söz eklendi (önce hiç yoktu). Destek Dosyası'nda "Birlikte İşlenen" sütunu (yalnız sayı) → "Toplu İşlem" (aynı söz). İki dosyada da sayı süzgeçten değil işlemin bütününden.

## Seçimler
- Taksit kartı ile çek kendi kaydıdır (adı / numarası, kendi ekranı var): faturasıyla birlikte çıksa da yazılır. Onların satırları (taksit, tahsilat, çekin cari satırı) kart, çek ya da fatura söylendiyse yazılmaz.
- Kullanıcının elle girdiği tahsilat "Kapatılacak Fatura" seçilmiş olsa da kendi kaydıdır; bir belgenin satırı sayılmaz.
- Eleme SQL'dedir ama yalnız o yanıtta söylenen belgeler için; tür başına beş sınırı elenenlerle dolmaz. Belgeler önce, satırları sonra sıralanır.
- Bir türde beşten çok kayıt varsa artık her durumda "başka kayıt da var" yazılır (önce yalnız toplam sekizi aşınca).
- Kasa penceresinden girilen hareketin üst belgesi yoktur; faturanın peşini programda cari satırıdır, Kasa'yı ve bankayı o satır besler.
- Belgeyi görme yetkisi olmayana satırın belgesi söylenmez.

## DENENEN
- `*-257` dosyalarının tamamı (11) + `yazim-duzeni`, `disa-aktarim-dugmeleri`, `yetki-gorunurluk`, `lisans-servisi-izolasyonu`, `platform-tasinabilirlik`, `ci-kapi-listesi`, `kanit-araci`, `kullanici-yetki-210`, `raporlar-224`: 272/272. CSS / kaynak okuyan komşular `ui-tur-a-249`, `banka-210-arayuz`, `personel-ozluk-244`, `kapi-para-245`: 54/54. `tools/check-syntax.mjs`: 1955/1955.
- `TZ=Europe/Istanbul`: `silme-kaydi-257`, `toplu-silme-penceresi-257`, `destek-dosyasi-257` 67/67.
- Hız: 100 bin izli dosyada toplu işlem sözü 10 bin Excel satırına 35 ms ekler; "nerede" 0,3–0,6 sn (makine başka işlerle doluyken).

## DENENMEYEN
- `senaryo-gecmis-257` **KOŞULMADI** (tarayıcı yok): 5. adım, yeni 7. adım (iki ekranda düğmeler, sıra numarası, 820 px süzgeç satırı) ve POS sorusundaki yapışık düğmeler ekranda görülmedi; piksel sayıları hesaptır.
- Tam `npm test` koşulmadı (ana oturumda).

## BİLİNEN SINIRLAR
- Bu işin dışında görüldü, düzeltilmedi: faturada arama `party_json`'ın bütününe bakıyor, içindeki cari kimliği (rastgele harf ve rakam) de eşleşiyor. Üç haneli yalın bir sayı ("93", "300") ilgisiz faturaları getirebilir; koşuda "93" üç ilgisiz fatura verdi. Kuruşlu yazım ("300,00") etkilenmez. Liste süzgeci de aynı kaynağı kullanıyor. Çözümü adı ayrı okumak (`json_extract … '$.name'`); istenirse ayrı iş.
- Raporlar › İşlem Geçmişi belge başına satır yazar; toplu işlemin sözü orada yoktur (önce de yoktu).
