# BKT-1 (2.5.2 birleşik küçük tur 1) — tasarım notu ve "NASIL BOZULUR?" listesi

Görev metni: `docs/devir/2.5.2-DEVAM/bkt1-istem.txt` (taban `t252-bkt1-taban` = 9f560d9f). Yalnız istemci / ekran; para, defter, borç sırası DEĞİŞMEZ.
Bu not koddan ÖNCE yazıldı (test kuralı: "nasıl bozulur?" listesi önce); testler buradan çıkar.

## 1. Tarih kutusuna elle yazım (kullanıcı 30.11 07:29 UTC)

Kök neden (ana oturum): Cari → Tahsilat Dönemi → Tarih Aralığı kutusunda her `change` pencereyi yeniden çiziyor; Chromium yıl yazılırken her hanede
(0002 → 0020 → 0202 → 2026) `change` verir → ilk hanede kutu yeniden kurulur, odak / kalan yazım kaybolur.

Tasarım:
- Ortak yardımcı (istemci, `hof-core.js`): `HOF.fullDate(değer)` — `YYYY-AA-GG` ve yıl 1900–2999 (makul tam tarih); `HOF.dateEntry(kök, seçici, uygula, { wait })` —
  kökteki tarih kutularında: `change`te değer TAM ve makulse (ya da gerçekten boşsa — yarım yazım `validity.badInput` boş sayılmaz) son tuştan `wait` (700 ms)
  sonra `uygula(kutu)`; ara değerlerde (0002, 0020, 0202) hiçbir şey yapılmaz; Enter ya da kutudan çıkınca (focusout; odak yeni yerine oturduktan sonra) beklemeden
  `uygula(kutu)` — yalnız kutu o arada değiştiyse. Banka (Hareketler) ve WhatsApp Gönderimler'in kendi eşdeğer kuralları ÇALIŞIYOR → dokunulmaz (görev: "bozulmayan
  dokunulmaz").
- Cari: tarih kutuları yardımcıyla; değer pencereyi yeniden çizer ama dönem satırı (`.hof-acc-period`) odak tarih kutusundayken KORUNUR (`HOF.swapKeeping`), satırın
  değişen parçaları (bekleyen seçim ipucu, kutuların min / max'ı) yerinde güncellenir; liste yanıtı gelip yeniden çizildiğinde de aynı. Yükleme ancak iki uç tam
  ve başlangıç ≤ bitiş olunca (bugünkü kural) ve bir tarih için en çok bir kez.
- KOMŞULAR (ders 10): `type="date"` geçen 12 istemci dosyasının her kutusu gerçek klavyeyle denenir (tarama tablosu raporda); bozulan her yer aynı yardımcıyla.

NASIL BOZULUR? (testler buradan)
1. Gün.ay.yıl yazımı (`15.06.2026`, insan hızı ~120 ms / tuş) — son değer `0002-…` ya da odak BODY (taban kodda beklenen kırmızı).
2. Tab ile başlangıçtan bitişe geçip `01.01.2025 → 31.12.2025` — Tab anında yeniden çizim yeni odaklanan kutuyu yok eder (focusout sırasında activeElement BODY).
3. Dolu kutunun üstüne yazım (önceki değer `02.11.2026` iken gün hanesine `1`) — her bölüm değişince değer TAM olur, her tuşta istek gidebilir → istek sayısı ≤ 1 / tarih.
4. Backspace ile bölüm silme (değer boşa düşer, `badInput`) — "boş" sayılıp liste dönemsiz yüklenmemeli.
5. Yapıştırma (Ctrl+V; Chromium tarih kutusu metin yapıştırmayı çoğunlukla yok sayar) — bozulma olmamalı; DENENMEYEN olarak yazılabilir.
6. Yarım tarih + Tab — bekleyen seçim ipucu görünür, istek gitmez, ekrandaki liste son uygulanan dönemle kalır (ekran = PDF = Excel).
7. 0002 gibi ara yılda Enter — makul değil → uygulanmaz (istek yok).
8. Bitiş < başlangıç — ipucu "Başlangıç tarihi bitiş tarihinden sonra olamaz."; istek yok.
9. Takvimden seçim (kutunun takvim düğmesi / `fill`) — tek `change`, tam değer → bir yükleme (bugünkü gibi).
10. Yazım sürerken başka bilgisayardan canlı yenileme / liste yanıtı gelir — dönem satırı kurulmaz, odak / imleç yerinde.
11. Dönem seçicisi (select) değişince satır bugünkü gibi yeniden kurulur (Tarih Aralığı kutuları görünür olmalı) — korunan satır bunu engellememeli.
12. Ağ isteği sayısı: `GET /api/workspace/accounts?…period=range…` ara yıllarda 0.

## 2. Yazı stili / punto (kullanıcı 30.11 07:35 UTC; DERS 57)

Kök neden: üst süzgeçler `.hof-plans-filters input, select` kuralıyla (36 px, `500 13px`, 1 px çerçeve, 9 px köşe, beyaz zemin, odak çizgisi);
`.hof-acc-period` satırındaki seçici ve tarih kutuları bu kuralın DIŞINDA (yalnız `min-width: 0`) → tarayıcı varsayılanı.
Tasarım: aynı ortak kural (tek kaynak) `.hof-acc-period select` ve `.hof-acc-period input[type=date]`'i de kapsar. Genel denetim: e2e yardımcısı
`test/e2e/stil-uyum.mjs` — verilen satır(lar)daki bütün görünür input / select'in hesaplanmış `font-size`, `font-family`, `height`, `border-top-width` değerleri
AYNI olmalı; farklıysa öğe öğe döker. Cari Liste + Grup Özeti (süzgeç satırı + dönem satırı birlikte), 2.5.1'in öbür yeni denetimleri (Grup Özeti, KDV Özeti'nin
yeni alanları, Değersiz Alacak Yaz penceresi) ve 12 ekranın tarih kutusu satırları taranır.

NASIL BOZULUR? telefon (390 / 360 px) satır kırılınca yükseklik farkı; odak çizgisi; tarih kutusunun takvim simgesi yüksekliği büyütmesi; karanlık tema yok (ürün
yalnız açık tema); seçeneklerin açılır penceresi işletim sistemi listesi (biçimlenmez — BİLİNEN SINIR).

## 3. Uzun bildirim (S-DKA-2 = ORTA-2 + DÜŞÜK (3)–(6))

Kök neden S-DKA-2: aynı metinli ikinci ret, var olan (gizli — `is-behind`) bildirime "×2" yazıp onu yeniler ama bildirimin pencere derinliğini yenilemez → kart
penceresi açıkken gizli kalır (görünen bildirim 0). Düzeltme: ikiz uzun bildirimde derinlik o anki pencere derinliğine çekilir, gizleme yeniden hesaplanır.
DÜŞÜK (3) telefonda kart satırlarının düğmelerini örtüyor; (4) kart açıkken ×'a Tab ile ulaşılamıyor (pencere odak kapanı bildirimi dışarıda bırakıyor);
(5) uzun azalış kartı adı 360 px'te kesiliyor; (6) Mahsup Edilen Aylar tablosu telefonda yana kayıyor.
NASIL BOZULUR? aynı ret 2. ve 3. kez (kart kapatılıp açılarak); iki farklı ret; ret + "silinsin mi?" sorusu açık / kapalı; 390 ve 360 px; Tab / Shift+Tab döngüsü;
bildirim × ile kapanınca odak geri döner mi.

## 4. WhatsApp DÜŞÜK-1 (BAŞ MİMAR KARARI 28.11 03:35)

Kök neden: Grup Özeti'nde "Bu Dönemde Ödeme Yapanlar" kaldırılıp Liste'ye geçilince Liste önce ESKİ (ödeyenler süzgeçli) listeyi çizer; yanıt gelene kadar
'Tümüne WhatsApp' görünür ve tıklanırsa istek `all: true` + bugünkü süzgeçle (ekranda görünmeyen carilere) gider.
Tasarım: listenin hangi sorguyla yüklendiği saklanır (`view.listQuery`); ekrandaki liste bugünkü sorgudan değilse (yükleniyor) 'Tümüne WhatsApp' düğmeleri ve
başlıktaki "Süzgeçteki N carinin hepsini seç" kutusu çıkmaz / pasif; toplu gönderim çağrısı da aynı denetimi yapar.
NASIL BOZULUR? yanıt yapay geciktirilir (ders 20: istek yolu sayfada bekletilir) → o anda tıklama; durum sekmesi / bakiye süzgeci değişirken aynı pencere;
"Daha Fazla Göster" ve arka plan yenilemesi (sorgu aynı → düğmeler kalır).

## 5. Grup Özeti ▸ klavye (UI/UX 2.5.1 DÜŞÜK)

Kök neden: ▸ düğmesinde Enter, satırın keydown işleyicisine de ulaşıp Liste'ye geçiriyor (alt gruplar açılmıyor); Space'ten sonra yeniden çizimde düğme
`aria-label`'ı ("göster" → "gizle") değiştiği için odak geri bulunamıyor (BODY).
Tasarım: satırın Enter'ı düğmeden gelirse satıra uygulanmaz; odak anahtarlarına `data-group-toggle` eklenir.
NASIL BOZULUR? Enter iki kez (aç / kapat), Space iki kez, sonra Tab sırası; alt grup satırında Enter (Liste'ye geçmeli — bugünkü gibi).
