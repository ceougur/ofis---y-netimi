# DAR KONTROL dk-g1c — 2.5.3 G1c (t253-g1b-aday 816a18861 → t253-g1c-aday 27233ba09)

## SONUÇ (üç cümle)

**HÜKÜM: KARARA AYKIRI ya da GERİLEME bulgusu YOK (YÜKSEK / ORTA YOK).**

1. Program farkı yalnız `client/assets/hof-plans.js` (`editEntry`), sunucu değişmedi. 19 durumun hepsinde, iki saat diliminde, API yanıtları ve formun öbür alanları t253-g1b-aday ile t253-g1c-aday arasında AYNI çıktı. Yalnız tanıtım cümlesi değişti. Yeni cümle her durumda satırın gerçek durumunu, nedenini ve tutarını doğru söylüyor. Kullanıcının onayladığı dördüncü biçim de buna dahil.
2. P0 testinin yeni ayrım beklentisini karar metinlerinden kendim yazdım; testinkiyle aynı. Kendi kurduğum P0 benzeri dört kilit adımında program bu beklentiyi iki saat diliminde ve iki kodda verdi. Akan saatli kabul testinin beklentileri de karar metinleriyle uyumlu.
3. Bu farkın görünür kıldığı bir gerilim var: kendi kartında faturasız stok iadesi ya da Değersiz Alacak yazılınca cümle artık doğru biçimde "iade / değersiz ile kapalı" diyor. Ama A kararıyla AYNEN bırakılan kapsama notu aynı formda "Carinin avansı bu kartın 300,00 TL'sini kapatıyor." demeye devam ediyor. Bu, iki kararın birlikte uygulanmasından çıkan bir sonuç; aşağıda KULLANICIYA SORULMALI-1 olarak yazıldı.

Ortam (başta / sonda): yük 2,98 / ~3 (4 çekirdek), boş bellek 14 GB, boş disk 21 GB.

## BULGULAR

YÜKSEK / ORTA bulgu YOK. Sınıflama:

| # | Yorum | Sınıf | Önem | Özet |
|---|---|---|---|---|
| K-1 | (1) | KARARLA AÇIKLANAN (S-G1-FREN = A "sınır / öneri / not AYNEN") | — (KULLANICIYA SORULMALI-1) | Stok iadesi / değersiz satırında cümle "iade / değersiz ile", aynı formdaki not "Carinin avansı … 300,00 TL'sini kapatıyor" |
| D-1 | (3) | Test dişi eksiği (program etkilenmez) | DÜŞÜK → SONRAKİ SÜRÜME | Kabul testi kendi kartında faturasız stok iadesi / Değersiz Alacak satırını sınamıyor |

### K-1 — Kapsama notu, düzeltilen cümleyle aynı formda çelişiyor

- **Yer:** `client/assets/hof-plans.js:821`. `coverNote` değişmedi; cümle 814–820'de satırdan seçiliyor.
- **Betik:** `docs/kanit/2026-12-21/dk-g1c/dkg1c-form.mjs`.
  - Çıktılar: `g1b-UTC.json`, `g1c-UTC.json`, `g1b-IST.json`, `g1c-IST.json`. Yan yana karşılaştırma: `karsilastir.py` → `karsilastir-cikti.txt`.
  - Ekran görüntüsü: `g1c-UTC-shots/stok.png`.
- **Veri:** Kendi fatura kartı 3 × 300 (ilk vade 05.01.2027), kilitsiz, 12.01'de faturasız stok iadesi 300. Saat akan, 20.01.2027.
- **API (iki kodda aynı):**
  - Kart: Toplam 900, Tahsil Edilen 0, İade ile Kapanan 300, Kalan 600; kartın kendi kalanı 900.
  - 1. taksit satırı: kalan 0, ödenen 0, iade 300.

| | g1b | g1c |
|---|---|---|
| Cümle | "Kartın kendi tahsilatlarına göre kalanı ₺900,00 · sıradaki 1. taksit ₺300,00 (carinin avansıyla kapalı görünüyor)" | "… (iade / değersiz ile kapalı görünüyor)" |
| Not | "Carinin avansı bu kartın 300,00 TL'sini kapatıyor." | aynı not, değişmedi |

- **Aynı durumlar:**
  - Değersiz Alacak 300 (`degersiz`): aynı.
  - Stok iadesi 150 + bağsız 150 (`stokKarma`): cümle "iade / değersiz ve carinin avansıyla", not "Carinin avansı … 300,00 TL'sini" (300'ün 150'si iade).
  - Kilitli iade 150 + stok iadesi 150 (`kendiKilitStok`): cümle "₺150 … iade / değersiz ile", not "Carinin avansı … 150,00 TL'sini" (150'nin tamamı stok iadesi).
- **Eski sürüm verisi:** v2.5.2 koduyla yazılan aynı veri de aynı sonucu veriyor (`eski-g1*-*.json`).
- **Gerçekten hata mı?**
  - Cümle karar metnine uyuyor. S-G1-FREN = A: "satır iade / değersizle kapalıysa '(iade / değersiz ile kapalı görünüyor)'". S151 = B / S158 = A: "iade tahsilat değildir … Değersiz yazma … SAYILMAZ".
  - Not, A'nın açık sözü "sınır / öneri / not AYNEN" gereği değişmedi. Notun stok iadesini "carinin avansı" diye adlandırması bu farktan önce de vardı (g1b'de cümleyle birlikte yanlıştı, ama birbiriyle tutarlıydı).
  - Yani bu fark kararı yanlış uygulamıyor. İki kararın (A'nın "not AYNEN"i ile DÜŞÜK-4 / S151 = B) birlikte sonucu olarak formun içinde iki ayrı neden görünüyor.
  - Para, sınır ve öneri değişmiyor.
- **Kök neden:** `covered = ownTotalLeft − totals.queueRemaining` kartın kendi hesabı ile kuyruk arasındaki farkın tamamını "carinin avansı" sayıyor. Kuyruktaki iade / değersiz payını (`returned`) ayırmıyor.
- **En küçük düzeltme (karar gelirse):** Not yalnız avans payını yazsın. Avans payı = Σ satır max(0, ödenen − kendi ödenen) (sınırı `covered`). Avans payı 0 ise not hiç çıkmasın.

### D-1 — Kabul testinin ayırt edemediği yanlış kod

- `test/e2e/senaryo-g1-kart-253.mjs` sunucu D'deki beş kartın hiçbirinde kendi kartında faturasız stok iadesi ya da Değersiz Alacak satırı yok. "kendi" kartında iade kartı küçültüyor, satırda iade payı yok.
- Bu yüzden şu yanlış kod testi geçerdi: "nedeni yalnız sınırın kartın kendi hesabından ayrıldığı (kapsayan / kilitli) kartta iade sayan; öbür kartlarda her farkı 'carinin avansı' yazan". g1b'nin stok / değersiz cümlesi tam olarak buydu.
- Programı etkilemiyor; bu kontrolün betiği sınadı (`stok`, `degersiz`, `stokKarma`, `kendiKilitStok`).
- 20.11 kuralı: SONRAKİ SÜRÜME (test düzeni).

## KULLANICIYA SORULMALI

**KULLANICIYA SORULMALI-1 (K-1)** — kendi kartında faturasız stok iadesi ya da Değersiz Alacak satırı kapattığında '+ Tahsilat' formu.

Bugün (g1c) cümle "(iade / değersiz ile kapalı görünüyor)", alttaki not ise "Carinin avansı bu kartın 300,00 TL'sini kapatıyor." diyor. Para, sınır ve önerilen tutar iki seçenekte de aynı (Kalan 600, önerilen 300,00, sınır kartın kendi kalanı 900 — S118 = B).

- **A —** Not, nedeni satırlardan söylesin; iade / değersiz payını "carinin avansı" demesin. Bu veride (`stok` / `degersiz`) not çıkmaz; `stokKarma`'da "Carinin avansı bu kartın 150,00 TL'sini kapatıyor."; `kendiKilitStok`'ta not çıkmaz. Yeni tur açar (G1 ailesinin son turu kapandı — DÖNGÜ FRENİ (2)).
- **B (ÖNERİ) —** 2.5.3'te BİLİNEN SINIR, düzeltme 2.5.4'te. Bu veride form bugünkü gibi iki neden gösterir. Gerekçe: para değişmez; not bu farktan önce de böyleydi; A kararı notu AYNEN bıraktı.
- **C —** Uç durum böyle kalsın (BİLİNEN SINIR olarak yazılır).

Yaygın programlarda nasıl: belgesi okunmadı.

## NE ARA — maddeler

- **(a) DENENDİ.** Betik: `dkg1c-form.mjs` + `karsilastir.py`.
  - Durumlar: tam, stok, değersiz, kendi kilitli (madde 4 sınıfı), kendi kilitli + avans, kendi kilitsiz kısmi iade + avans (testte DENENMEYEN), stok + avans, düzeltme formu (kendi / kapsayan / hedefli), kapsayan kısmi + avans 300, kendi kilitli + stok iadesi. Ayrıca sınıfa giriş / çıkış: iade iptal, kilit kaldır, kilit yeniden.
  - Toplam 19 durum, UTC ve İstanbul. Ekran görüntülerine bakıldı (stok, kapsayanKismiAvans, dar-390).
- **(b) DENENDİ.** Eşdeğerlik:
  - Kimlikleri normalleştirilmiş API (kart toplamları, sıradaki taksit, satır alanları, hareketler) 19 / 19 × 2 TZ AYNI.
  - Formun gösterge, satır, önerilen tutar, kapsama notu ve 'Hangi Taksite' seçenekleri 19 / 19 (+ 3 düzeltme formu) × 2 TZ AYNI.
  - Tahsilatın kabul / ret kararı ve iletisi koşulmadı; sunucu dosyası farkta yok (`git diff --stat … -- server client` = yalnız hof-plans.js) ve `onSubmit` değişmedi, yani yapı gereği aynı.
  - Kaydın Taksit Planı ucu (forCase) yanıtı da sunucu değişmediği için aynı (koşulmadı).
- **(c) Komşular.**
  - Kart penceresinin '+ Tahsilat'ı ve düzeltme formu: DENENDİ.
  - Taksitler ₺ düğmesi (`data-pay-item`), bildirimden `pay()` ve kaydın Taksit Planı formu (`HOF.plans.collect`): kod okumasıyla aynı `editEntry`. `item` / `amount` yalnız önerilen tutarı değiştiriyor, cümleyi değil. Ekrandan DENENMEDİ.
  - Ödeme / iade formu (kind 'out'): sabit metin kullanıyor, `nextState` okunmuyor; etkilenmiyor (kod).
  - `git grep`: `ownPaid` / `returned` istemcide başka okuyucusu yok. hof-plans.js:473 / 511 ile hof-workspace.js:83 / 124 değişmedi.
- **(d) DENENDİ.** v2.5.2'nin GERÇEK koduyla (worktree v2.5.2, API) yazılan kapsayan kart + kilit + kilitten sonra iade ve kendi kartı + stok iadesi; g1b ve g1c ile ayrı kopyalarda, iki TZ'de açıldı (`dkg1c-eski.mjs`).
  - Kapsayan: v2.5.2 kartı 600'e küçültmüş (iade işaretsiz). Sayılar g1b = g1c. Cümle "(5 gün gecikti)" iki kodda da, çünkü satır gerçekten "Gecikti" — doğru.
  - Stok: sayılar aynı, cümle g1c'de doğru, not K-1.
- **(e) DENENDİ.**
  - P0: ayrım beklentisini karar metinlerinden yazdım (aşağıda (2)). `dkg1c-p0adim.mjs`, kilit 31.12 → 30.11 → kaldır → 31.12, kilitli iadeli A + kilitsiz iadeli E. Program 4 / 4 adımda beklentiyle aynı; g1b ve g1c × UTC / İstanbul (`p0adim-cikti.txt`).
  - Kabul testinin beş kartı aşağıda (3)'te.
- **(f) DENENDİ.**
  - Cümleler cümle düzeninde, para '₺1.234,56' biçiminde (₺150,00 / ₺300,00 / ₺450,00).
  - 390 px'te form taşmıyor (scrollWidth 390 = innerWidth 390; `dar-390.png`).
  - Sayfa hatası 0.

## BAŞ MİMAR YORUMLARI

### (1) Formun tanıtım cümlesi

Karar metniyle uyumlu (DÜŞÜK-4, S129 = A, S142 = A, S-G1-FREN = A biçimleri).

- **Tam / kısmi / avans:** A'nın metniyle birebir.
  - tam: "(iade / değersiz ile kapalı görünüyor)"
  - kısmi: "(₺150,00 kadarı iade / değersiz ile kapalı görünüyor)" (e2e)
  - avans: "(carinin avansıyla kapalı görünüyor)", notla birlikte.
- **Dördüncü biçim (kullanıcı onayladı, yalnız doğruluk sınandı):**

| Durum | Satır | Cümle | Doğru mu? |
|---|---|---|---|
| kapsayanKismiAvans | ödenen 150 (avans) + iade 150, kalan 0 | "(iade / değersiz ve carinin avansıyla kapalı görünüyor)" | doğru |
| stokKarma | stok iadesi 150 + avans 150 | aynı biçim | doğru |
| kendiKilitKarma (iade kartın kendi kalanına zaten düşmüş, sıradaki ₺150) | — | "(carinin avansıyla kapalı görünüyor)" | doğru: kalan 150'yi avans kapatıyor |
| kendiKarma (kilitsiz, kart küçüldü) | — | "₺150 (carinin avansıyla)" | doğru |

- **Kısmi biçimde gecikme günü yok:** Satırla çelişmiyor. Cümle "gecikmedi" demiyor; A'nın kısmi biçimi kelimesi kelimesine bu. DÜŞÜK-4'ün sözü "çelişmesin" — eksik bilgi çelişki değil. KARARLA AÇIKLANAN.
- **Nedenin paylaşılması:**
  - Kendi kartı (kilitsiz, kart küçülür): farka girmiyor, doğru.
  - Kapsayan sınıf: iade, doğru.
  - Değersiz: "iade / değersiz", doğru.
  - Bağsız tahsilat: avans, doğru.
  - İade iptali: "5 gün gecikti"ye döndü, doğru.
  - Kilit kaldır: kart 600'e küçüldü (KS42-4 = A), cümle "26 gün kaldı", doğru.
  - Kilit yeniden: tekrar "iade / değersiz ile", doğru.
  - Kendi kartı + kilitli iade: sıradaki 2. taksit "(16 gün kaldı)", 1. taksit "İade ile Kapandı", doğru.
  - Çek / senet tahsilatı: DENENMEDİ.
- **Yan etki (düzeltme formu):** g1b'de hep gün sayısı yazıyordu. g1c'de `duzelt` durumunda "Tahsilatı Düzelt Kalan ₺600,00 · sıradaki 2. taksit ₺300,00 (carinin avansıyla kapalı görünüyor)": 2. taksiti gerçekten bağsız 300 kapatıyor, düzeltilen tahsilat 1. taksitte. Doğru; DÜŞÜK-4 çelişkisi bu formda da kalktı.
  - Düzeltilen tahsilatın kapattığı satır kartın kendi hesabında sıradaki olamıyor. Kapsayan sınıfta (`duzeltKapsayan`) ve 'Hangi Taksite' = 3 (`hedefli`) cümle "gecikti" ve satır "Gecikti" — doğru, değişmedi.
  - Düzeltme formunun "Kalan ₺600,00"ı penceredeki Kalan 300'den farklı; bu önceden var (g1b'de de) → SONRAKİ SÜRÜME.
- **Öbür yollar:** (c)'de.

### (2) P0 testinin beklentisi

Karar metinlerinden. Bağımsız yazdığım kural:
- Tahsil Edilen yalnız kart tahsilatı (S-K4B3-1 = C "'Tahsil Edilen' yalnız para").
- İade ile Kapanan yalnız iade kilit VARKEN yazıldıysa (S-K4B3-2 = B) ve asıl fatura o adımdaki kilidin içindeyse (BM-K4B3-1 "kilitli döneme ait"). Bu durumda kart küçülmez.
- Öbür durumda 2B-S3 = A gereği kart küçülür, İade ile Kapanan 0.

Bu, testin `beklenenAyrim`'ine birebir uyuyor. Programa uydurma izi yok: beklenen kurulum verisinden ve kilit gününden hesaplanıyor.

Toplam karşılaştırması bir kaymayı gizlemiyor. Ayrım her adımda, her kartta tam değerle sınanıyor. Tahsil Edilen ↔ İade ile Kapanan arasında 300'lük kayma `ayrim`'de kırmızı verir; Kalan / bakiye kayması 2.5.2 karşılaştırmasında kırmızı verir. Kurulan küme, ADIMLAR ve sayaç beklentileri farkta değişmedi.

Hangi yanlış kod geçerdi? Kilit değişimi dışındaki yollar (testin kendi notu). Kilit yeniden konunca sınıfa geri girişin karar metni açıkça yazılı değil; S-K4B3-2 = B'nin "iade kilit VARKEN yazıldıysa" sözünden çıkarılıyor ve program buna uyuyor.

### (3) Akan saatli kabul testi

Beklentiler karar metinleriyle uyumlu. Bu kontrolün betiği aynı sınıfları (tam / karma / avans) aynı sayılarla üretti.

Ayırt edebildikleri:
- gecikme gününü her durumda yazan
- kısmi tutarı kartın farkından hesaplayan (kapsayan kartta fark 0)
- nedeni kartın türünden seçen (karmada kırmızı)
- farkın tamamını iadeye yazan
- tutar yerine taksit tutarını yazan

Ayırt edemedikleri:
- D-1 (kendi kartında stok iadesi / değersiz).
- `ownPaid`'i yok sayan kod (sınanan satırların hepsinde kendi ödenen 0).

DENENMEYEN kendi kartında kısmi iade + avans: bu kontrol iki türüyle de koştu.
- Kilitsiz (`kendiKarma`): "₺150 (carinin avansıyla)" — doğru.
- Kilitli (`kendiKilitKarma`): aynı — doğru.

Önemli bir boşluk değil.

### (4) Kapsayan kartta avans varken not yok

Önceden var. `kapsayanKismiAvans`'ta g1b ve g1c'de not yok, sınır görünen Kalan 450, `covered` = 0. Bu fark notu değiştirmedi (A: "not AYNEN") → SONRAKİ SÜRÜME.

## DOĞRULANMADI

- Kaydın Taksit Planı'ndan açılan form (forCase): `withHeld` uygulanmıyor, kod okuması. Kendi kartında kilitli iade varsa sıradaki taksit orada 1. taksit (iadeyle kapalı) olabilir; kart penceresinde 2. taksit. g1c cümlesi o yolda da satırla tutarlı olur ("iade / değersiz ile kapalı"), ama iki yol farklı taksiti önerir. Önceden var (forCase değişmedi); ekrandan üretilmedi.

## DENENMEYEN

- Çek / senet "Taksite Say" tahsilatı.
- Taksitler ₺ düğmesi, bildirimden `pay()` ve kaydın Taksit Planı formu ekrandan (kod okuması yapıldı).
- Tahsilat gönderiminin kabul / ret iletisi; sunucu değişmediği için koşulmadı.
- İki şirket / yedek geri yükleme: istemci metni, veri yazımı yok.
- Farktaki testlerin kendi koşuları, uçtan uca yığın, tam npm test, kâhin, hız: Z1 (ana oturumda).

## SONRAKİ SÜRÜME (20.11 kuralı, AYNEN: "yapılan işlerde döngüye girmeyelim detaylara boğulup, programı yada kullanıcıyı etkileyemem hususları 2.5.1 sürümüne bırakalım")

- D-1: kabul testine kendi kartında stok iadesi / değersiz satırı.
- Düzeltme formunun "Kalan ₺600,00"ı penceredeki Kalan'dan farklı (önceden var).
- Gözlem (Z2 ailesi, yeni veri noktası; bu farkın konusu değil, API g1b = g1c): kapsayan kartta AKAN saatte de iade son (3.) taksite yazılabiliyor. Örnek `duzeltKapsayan`: iade 10.01, kart tahsilatı 100 tarihi 15.01; iade 3. taksitte, tahsilat 1. taksitte.
- Gözlem (önceden var; kök neden okunmadı): v2.5.2 koduyla küçülen kapsayan kartta 15.02 taksiti silinmiş, 15.01 ve 15.03 kalmış. 2B-S3 = A "vadesi en önce gelen açık taksitten başlar" ile uyumu DOĞRULANMADI; v2.5.2'nin yazdığı veri, g1b = g1c.

## Okunan dosyalar

- CLAUDE.md (oturumda yüklü)
- docs/BAGIMSIZ-DOGRULAMA-PRENSIBI.md
- docs/devir/2.5.3-DEVAM/dk-g1c-istem.txt
- docs/devir/2.5.3-DEVAM/dk-g1c-girdi.md
- client/assets/hof-plans.js (760–860, 1440–1500, 473, 511)
- client/assets/hof-workspace.js (60–125, 170–190)
- server/routes/plans.mjs (280–400, 540–595, 2100–2120)
- server/lib/obligation-queue.mjs (1920–2045)
- server/lib/plans.mjs (115–160)
- test/e2e/senaryo-g1-kart-253.mjs (fark + yardımcılar)
- test/p0-kilit-artimli-253.test.mjs (1–150 + fark)
- test/banka-210-ortak.mjs, test/helpers.mjs (açılış), test/guvenilirlik/surumler.mjs (bootVersion), test/tyk-birlesik8-iade-250.test.mjs (59–66: stok iadesi / değersiz API'si)

NOT (bağımsızlık): `git diff t253-g1b-aday..t253-g1c-aday -- test/` çıktısında `test/bagimsiz/cari/YAPIM-ASAMASI.json` farkının satırları da göründü; yalnız ekrana geldi, dayanak yapılmadı.

## Kopyalar

- `/root/destek-ortam/dk-g1c/t` (t253-g1b-aday) ve `/root/destek-ortam/dk-g1c/v252` (v2.5.2): git worktree, iş sonunda kaldırıldı.
- Veri kopyaları `/root/destek-ortam/dk-g1c/eski`.

SÜREN KOŞU: yok.
