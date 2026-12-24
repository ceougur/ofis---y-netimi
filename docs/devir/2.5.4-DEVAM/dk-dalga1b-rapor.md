GERİLEME / KARARA AYKIRI bulgu VAR (2 ORTA, 2 DÜŞÜK; YÜKSEK YOK)

# Dar kontrol: 2.5.4 dalga 1b (5d1f90d79; önceki ab68930ec; yayındaki 2.5.3)
Betikler `/root/destek-ortam/dk-dalga1b/betik/`, çıktılar bir üst klasörde (`<betik>.<sürüm>.txt`), görüntüler `ekran/`. Koşu: `bash kos.sh yeni|eski|253 <betik>`.

## B1 (ORTA) — Kartın üst satırındaki '00…' kod (tesisat, poliçe, öğrenci no) telefon sanılıyor; WhatsApp ona açılıyor
Aykırı: "telefon olmayan sütundaki '00…' koddur" (BM-254-NUMARA-00) ve iddia (1) "tesisat / dosya no olan kartta 2.5.3'ten kötü sonuç yok". ab68930ec'te de vardı: bu düzeltme kapatmıyor, 2.5.3'e göre gerileme.
Yeniden üretim (`b-baslik.mjs`): TESİSAT NO, AD SOYAD, TELEFON sütunlu tablo yükle → satırı seç → 'WhatsApp' ya da 'Telefon'.
| Tablo · hücreler | Üst satır | 2.5.3 | ab68930ec | 5d1f90d79 |
|---|---|---|---|---|
| 0012345678 · 0500 111 22 33 | KAYIT · 0012345678 | 905001112233 | 12345678 | **12345678** |
| 0012345680 · 0212 555 11 22 | KAYIT · 0012345680 | açılmaz | 12345680 | **12345680** |
| POLİÇE NO 0045123456 · 0500 111 22 33 | POLİÇE · 0045123456 | 905001112233 | 45123456 | **45123456** |
| ÖĞRENCİ NO 0020261234 · 0500 111 22 33 | KAYIT · 0020261234 | 905001112233 | 20261234 | **20261234** |
'Telefon' penceresinde ilk satır '+12345678' (ekran/yeni/b-baslik.png). Dokuz haneli '001234567' ile olmuyor; kod başka sütundayken (ör. sonda) üst satıra çıkmıyor, orada düzelmiş.
Kök: `client/assets/hof-workspace.js` cardPhones: ızgara dışındaki her parça `extractPhones(node.innerText)` ile, '00' açık okunuyor; üst satır (hof-insight.js applyDetailTitle, eyebrow) sütunun değerini tekrarlıyor. Paket testinin tablosunda kimlik '2026/1' olduğu için görünmüyor.
Aynı kök, notta: yalnız sabit hattı olan kartta 'Tesisat 0012345678 okundu' notu → 5d1f90d79 12345678, 2.5.3 açılmaz (`c2.mjs`).
En küçük öneri: `.detail-header` '00' kapalı okunur (`zeros: false`). Not için karar gerekir (aşağıda).

## B2 (ORTA) — Önünde sıra no, kat, tarih ya da saat olan '0049…' numarada başka bir Türk numarası açılıyor (bu farkla geldi)
Aykırı: "kartta yurt dışı numara varsa WhatsApp düğmesi başka bir Türk numarasını açabiliyor" (kapatılacak eski hata) ve "'00' yalnız numaranın BAŞINDA ülke kodudur" (burada numaranın başındadır).
| Sütun · hücre (`a-kart.mjs`) | 2.5.3 | ab68930ec | 5d1f90d79 |
|---|---|---|---|
| TELEFON '1. 0049 1512 3456789' | 905123456789 | 4915123456789 | **905123456789** |
| TELEFON 'Kat 3 0049 1512 3456789' | 905123456789 | 4915123456789 | **905123456789** |
| AÇIKLAMA '28.09.2026 0049 1512 3456789 arandı' | 905123456789 | 4915123456789 | **905123456789** |
| Karttaki not '28.09.2026 0049 1512 3456789 aradı' (`c2`/`c-bolum`, pencere listesi) | 905123456789 | 4915123456789 | **905123456789** |
'10:00 0049…', '1) 0049…', '1- 0049…', 'No:3 0049…' aynı (`hucre.mjs`); resim penceresinin sıkı okuyucusu bunlarda hiç numara bulmuyor. '+49' yazımında sorun yok.
Kök: hof-workspace.js insideNumber: önünde rakam + boşluk / nokta / parantez / tire olan her '00' numaranın içi sayılıyor; '00' atlanınca kalan '1512 3456789' Türk cebi gibi okunuyor.
En küçük öneri: insideNumber yalnız önceki rakam dizisi telefon / IBAN parçası olabiliyorsa doğru dönsün (kısa sıra no, tarih, saat ayırıcıdır).

## B3 (DÜŞÜK) — 90'ı unutulmuş '+50x' numaradan sonra tire ve kısa sayı gelince numaraya ekleniyor (bu farkla geldi)
Aykırı: "'+500 111 22 33' gibi 90'ı UNUTULMUŞ numara Türk cebi sayılmaya devam eder". '+505 111 22 33 - 2': 2.5.3 ve ab68930ec 905051112233, 5d1f90d79 50511122332; '+500 111 22 33 - 12' → 500111223312. Kök: foreignPhone `turkish()`; eskiden yalnız 10 haneden azken geçerli olan tire ayrıcalığı artık 10 hane dolunca da sürüyor. Öneri: tire koşuluna `digits.length < 10` geri konsun.

## B4 (DÜŞÜK) — 'TEL2' ve 'NUMARA' adlı sütundaki '0049…' artık bulunmuyor
ab68930ec 4915123456789, 5d1f90d79 'Bu kayıtta cep telefonu bulunamadı' (2.5.3 yanlış numara açıyordu: 905123456789). PHONE_COLUMN `tel\b` 'TEL2'yi tanımıyor. '+49' ve Türk cebi bu sütunlarda bulunur. Öneri: `tel\s*\d*\b`.

## İddiaların hükmü
1. Karttaki numaralar: **YANLIŞ** (B1, B2). Kaybolan bölüm yok: not, eklenen telefon, 390 / 768 / 1100 px, serbest sayfa — bütün yazıdan okumayla aynı sıra (`c-bolum`, `c2`; serbest sayfada yalnız 'Kod' sütunundaki '00…' düştü, karara uygun).
2. Kayıt Adı ↔ KAYIT ADI: **DOĞRU**. KAYIT ADI = kişi: Yeni Cari 'Ahmet Kaya' (ab68930ec '2026/1', 2.5.3 'Ahmet Kaya'); KAYIT ADI + MÜŞTERİ / MÜLK SAHİBİ: başlık KAYIT ADI, Yeni Cari kişi; elle eklenen Kayıt Adı cari adına geçmiyor (`e-ad.mjs`).
3. Başlık: **KISMEN**. 1920 → 360 → 1920 px, 40'ar px: iki yönde fark 0, taşma 0; 8.000 satırda kaydırırken ölçüm 0 kez, kare 16,9 ms (ab68930ec 16,6). Ama uzun ad yine kesiliyor: 43 harfli tek sekme 1366 px'te 64 px (2.5.3 94, ab68930ec 200); çok sekmede 37 harf 1280 px'te 35 px (2.5.3 74). Dışa Aktar'dan başka sekme adı da gizlenebiliyor ('Liste', 1280 px). Çok sekmede yalnız 1200 px'te 2.5.3'ten kötü (36 ↔ 0). Bulgu sayılmadı: önceki hâlden iyi.
4. Veri Sağlığı: **DOĞRU**. Tablo ↔ serbest sayfa 6 geçiş + 60 ms arayla 5 hızlı geçiş: hep tek düğme, doğru başlıkta, her sayfanın kendi puanı (%95 / %97); pencere açık sayfanınki (`i-saglik.mjs`). Rozetli (uyarı sayılı) hâl çıkmadı.
5. Firma bilgisi: **DOĞRU**. Saat eşit, 2 sn / 1 gün geri, 2 sn / 1 gün ileri: sorulur (ab68930ec geri olanlarda sormuyordu); personelde, bilgi verilince ve süresi bitmişte sorulmaz. 3 gün geri 'clock', 10 gün ileri 'verify' durumunda sorulmaz: deneme zaten durmuş (`f-lisans.mjs`). Lisanslı kurulum denenmedi.
6. Resim penceresi: **DOĞRU** (arşiv yılı denenmedi). Aynı numaralı kayıt iki sekmede: Satılık'ta konan EV SAHİBİ + TELEFON Kiralık'ta işaretsiz, görselde yazı 0; saklanan [EV SAHİBİ, TELEFON] / [AÇIKLAMA]; odak 'Kime?'de, kutu boş (`g-resim.mjs`). B2'nin '1) 0049…' hücresi 'Karttaki Numaralar'da hiç çıkmıyor.

## Baş mimar yorumları
- NUMARA-90: değişen kod aykırı (B3). - NUMARA-TEK: uyuyor ('3+1', '2 + 1', 'A+' hücreleri doğru). - NUMARA-00: aykırı (B1, B2).
- KAYIT-ADI: uyuyor. - S-OM-BILGI: uyuyor.
- Beklentisi değişen testler: ekran senaryosunda alan listesine 'Kayıt Adı' eklenmesi müşteri isteği (karar A) ile açıklanıyor; öbürleri yeni hücre.

## KULLANICIYA SORULMALI
- Nottaki '00…' kod mu, numara mı? Bugün numara: 'Tesisat 0012345678' notu WhatsApp'ı açıyor. Öneri: notta '00…' ancak kartta başka numara yoksa ve en az 10 haneyse sayılsın. "Uç durum böyle kalsın (BİLİNEN SINIR olarak yazılır)" da seçenek.

## SONRAKİ SÜRÜME
- Excel'in sütunu tam 'Kayıt Adı' yazılmış ve kişileri tutuyorsa Yeni Cari adı dosya no oluyor (2.5.3 kişi); ab68930ec'te de böyle, karar metni bu yazımı programın sütunu sayıyor.
- KAYIT ADI kişi sütunuyken ✎ ile ad yazmak o hücreyi değiştiriyor, Yeni Cari 'Sarı Köşk' oluyor.
- '+49 1512 3456789 (2)', '… 10.00', '… 28/09/2026', '… 28.9.26' yine numaraya ekleniyor (ab68930ec ile aynı).
- '0012 500 111 22 33' telefon sütununda 125001112233 (ab68930ec ile aynı, 2.5.3 doğru).

## DOĞRULANMADI
- '+5511 912 345 678' gibi 51–58 ile başlayıp onuncu hanede öbeği biten yurt dışı numara Türk cebine dönebilir (yalnız kod okundu).

## DENENMEYEN
Belge adındaki ve taksit bölümündeki numara (betik belge / taksit kuramadı); gizli / daraltılmış alan ve geniş kart; arşiv yılı (kart ve pencere); lisanslı kurulum; Dışa Aktar çıktısı, rapordaki ad, taksit kartı adı; başlıkta sekme adı değişmesi; Veri Sağlığı rozetinin sayısı. Paketin kendi testleri koşulmadı.

Yedek dalı: claude/ajan-254-dk-dalga1b
