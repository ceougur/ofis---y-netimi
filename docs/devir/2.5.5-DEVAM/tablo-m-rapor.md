ANA YANIT HAZIR: 831b1c6d2 (zemin birleşik; ilk hâli b28cdeb7d, 03:21 UTC) — SIRA 1–6 bitti (iskelet, 3.2, 3.4, 3.3, 3.10, 3.5–3.9)
İSKELET HAZIR: d0d66d622 (02:07 UTC)

# tablo-m raporu

## Değişen davranışlar (önce → sonra)
- Raporlar › Tüm Raporlar'da yeni bölüm "Mali Tablolar": **Gelir Tablosu** ve **Bilanço** (Önceki Dönem / Cari Dönem; ekran = PDF = Excel). Önce: ekranı yoktu, yalnız hesap ucu vardı.
- Devredilmiş yılın sütunu o yılın arşivinden okunur; Önceki Dönem'in arşivi açılamazsa sütun boş + cümle, Cari Dönem'inki açılamazsa 503 `mali-tablo-arsiv`.
- Bilanço'nun yeni nedenleri: Onay Bekleyen Açılış Kaydı, Sınıflandırılmamış Tahsilat, Önceki Yıl KDV Mahsubu (artık beslenir), KDV Mahsubu Güncel Değil; bilgi satırı Biten Ay Mahsupsuz. İki tabloda: kilitsiz dosyada etkin Kural Farkı Düzeltme Fişi. Gelir Tablosu'nda: alt defter yüzünden hesaplanamayan kalan. TUTAR DEĞİŞMEDİ.
- Mali tabloların iş parçacığı Rapor Merkezi yöneticisinden (en çok 2, aynı iş paylaşılır, kapanışta gerçekten biter).
- Çek / Senet Portföyü, Çek / Senet Hareketleri, Stok Hareketleri: karışık listede yön / tür başına TOPLAM. Önce: karışıkta TOPLAM yoktu.
- Yevmiye'de "Hesap" süzgeci; Defter Türü sorusu (bir kez); ağır raporda "Kayıtlar değişti" satırı.

# tablo-m raporu (taslak)

## `tablo-b` için iskelet notları (adlar ve biçimler iş emri 3.1'deki gibi; ekler isteğe bağlı parametredir)
- `subNamesOf(store, { banka })`, `glChoices(store, { banka })`: `banka: false` → banka ve POS adı verilmez (2.4.3 C14). Verilmezse ad gelir. Büyük Defter'de: `subNamesOf(store, { banka: ctx.canUser(user, "bank.reports") })`.
- `hesapBaglami(store, { banka })`: Rapor Merkezi kullanıcının yetkisini ikinci parametreyle verir.
- Raporun `build`'i `(query, user)` alır; `ctx.financialStatements()` → `{ compute, inline }`; `compute({ kind: "account-ledger", hesap, cari, from, to })`.

## Madde tablosu (iş emri 3.x → kanıt)
| Madde | Durum | Kanıt |
|---|---|---|
| 3.1 iskelet | bitti (d0d66d622) | gl-adlari-255, banka-rapor-243 |
| 3.2 iş parçacığı, kapanış (M23) | bitti | mali-tablo-is-parcacigi-255 |
| 3.3 istemci (M12, M16, M22, M24) | bitti | e2e senaryo-mali-tablo-255 (33 denetim, masaüstü 1440 + telefon 390) |
| 3.4 PDF / Excel (M7, M25) | bitti | mali-tablo-cikti-255, rapor-cikti-esdegerlik-255 |
| 3.5 sütun, arşiv (M8–M11, M13, M27) | bitti | mali-tablo-arsiv-255, mali-tablo-rapor-255 |
| 3.6/1–5, 8 (M17–M19) | bitti | mali-tablo-rapor-255 |
| 3.6/6 (M21), 3.6/7 | bitti | mali-tablo-kural-farki-255 (v2.4.9'un gerçek fikstürü) |
| M20 | bitti (zeminle birleşti) | c6on-bulgu1 Z4 bölümü: Gelir Tablosu "681: −300,00 TL", Bilanço "255: 300,00 TL" + "681: −300,00 TL" |
| 3.7–3.9 (M1–M6, M14–M16, M26) | bitti | mali-tablo-rapor-255 |
| 3.10 (M28–M30, M29b) | bitti | rapor-toplam-255 |

## Eski kodda kırmızı (t255-taban = b1d28b5cc, ayrı kopya) ve nedeni
- mali-tablo-rapor-255 15/15 ve mali-tablo-arsiv-255 5/5 kırmızı: uç 404 "Rapor bulunamadı." (M12/M14/M27 ve M15'te beklenen kod 404 ile karşılaşır).
- mali-tablo-kural-farki-255 4/4: fiş varken neden listesi boş ([] / undefined).
- mali-tablo-is-parcacigi-255: 6'da 3 kırmızı + 1 iptal (yönetici yok; kapanış sınaması süre sınırına takılır — bu yüzden ayrı ve 40 sn sınırıyla koşuldu); 2'si eskide de yeşil (400 cümlesi, kilit önbelleği: davranışı koruyan bekçi).
- c6on-bulgu1 "KOMŞU" (2.5.1'in gerçek verisi, dört sınıf) eskiden "neden yok" bekliyordu; S-C6ON-1 = A ile fişin tersi beklenir (M21'in v2.5.1 verisiyle kanıtı).
- mali-tablo-cikti-255 2/2: girinti / kalın / uyarı yok. rapor-toplam-255 4/4: karışık listede TOPLAM yok. gl-adlari-255: modül yok (yeni modül).

## DERS 59 ve mutantlar
DERS 59 tabloları test dosyalarının başında (hangi yanlış kod hangi sayıyı verirdi). Mutant 8 / 8 YAKALANDI: arşiv sütunu canlı dosyadan · ay sonu kuralı yok · düğme 632'ye · kilitsiz fişte eşleme günü verilmez · KDV kesim günü bugün · yalnız azalış da neden · alt defter satırı süzülmez · onay bekleyen açılış tarihe bakmaz.

## KOMŞU LİSTESİ (ana oturum / CI)
- Mali tablo / KDV: devir-ktapos2, devir-p2-kdv-yil-siniri-253, devir-p2b-kdv-k2-253, devir-p2c-kdv-acilis-253, kta2-kdv-mahsup-sonrasi-252, bütün mutabakat ve güvenilirlik testleri.
- Rapor Merkezi / PDF / Excel: `git grep -lE "report-center|hof-report-center|report-files|xlsx-write|report-pdf" -- 'test/*.test.mjs'` (167 dolayında dosya; tam `npm test`).
- e2e: `git grep -lE "report-center|reportCenter|hof-rc" -- 'test/e2e/*.mjs'`; özellikle run.mjs, senaryo-211 (yazım), senaryo-mobil-247, senaryo-defter-243, senaryo-raporlar, senaryo-ui251-gorunum, senaryo-dokunmadan-fatura.
- CI listesine eklenecek: `test/e2e/senaryo-mali-tablo-255.mjs`.

## Ekran görüntüleri (bakıldı)
`docs/kanit/2026-12-24/tablo-m-ekran-*.png` (altı görüntü; koşuda on bir): Defter Türü sorusu, Gelir Tablosu (üst / alt), iki yıl uyarısı, kayıtsız yıl, Büyük Defter 770, Bilanço, "Kayıtlar değişti", telefon ×3. Bakınca bulunup düzeltilen: Bilanço'da iki toplam üst üste yapışıyordu (yalnız Pasif görünüyordu); Hesap kolonu telefonda ekranın yarısını kaplıyordu.

## KULLANICIYA SORULMALI
Yok.

## BAŞ MİMAR KARARI GEREKİYOR
Yok. Seçimlerim (değerlendirilsin): (1) yeni nedenler `balanceSheet`'e isteğe bağlı `review` ile gelir; devrin planı vermez, devir yolu aynen. (2) M21 iki veriyle: v2.4.9 fikstürü + eski kilit yolu (mali-tablo-kural-farki-255) ve v2.5.1'in gerçek koduyla üretilmiş veri (c6on-bulgu1). (3) `gl-names` işlevlerinde `banka` seçeneği (yetkisize banka adı yazılmaz; 2.4.3 C14).

## İŞ EMRİ EKSİK
Yok.

## ALAN DIŞI
- `client/assets/hof-reports.js` "sayfa birleşik" (iş emri 3.3/9b istiyor, §10 listesinde yok).
- Beklentisi değişen, §6'da adı geçmeyen: banka-210-raporlar (Yevmiye'ye Hesap süzgeci). c6h-* yalnız 3.6'nın eklediği kodlar kadar (`withoutAdded`); c6on-bulgu1 ve c6on-surum-sinif eski sürümle karşılaştırırken ayrıca dipnot 3 cümlesini ve 600 / 602 adını ayırır (`eskiSurumle`; 600 / 602 adı zeminin Z3'ü — bu iki testin zeminde tek başına durumu KOŞULMADI).
- rapor-cikti-taban-255.json zeminin koduyla yeniden üretildi: t255-taban kaydından farkı yalnız Mizan'daki 600 adı.
- İş emrinde adı geçmeyen yeni dosyalar: gl-adlari-255, mali-tablo-cikti-255, mali-tablo-kural-farki-255, fixtures/mali-tablo-255.

## SONRAKİ SÜRÜME
- Öbür çok toplamlı raporlarda (3.10'un üçü dahil) yapışkan TOPLAM satırları kaydırmadan üst üste biner, yalnız sonuncusu görünür (eskiden beri; öbür raporların ekranı dokunulmazdı).
- Öbür raporlarda değişmemiş tarihle Ön İzle dönem düğmesini söndürür; mali tablolarda söndürmez.

## DENENMEYEN / DOĞRULANMADI
- Hız (100 bin satır, §11) ana oturumda. Windows (arşiv dosyası taşınması M11, kapanışta dosya taşınması M23) CI'de. Büyük Defter'in içeriği `tablo-b`de (burada yalnız doğru hesap ve dönemle açıldığı). DOKUNMADAN KAYDET listesi: Defter Türü penceresi dolu kayıtla açılmaz (soru `Seçilmedi` iken boş gelir), listeye eklenmedi.

## Koşular (docs/kanit/2026-12-24/tablo-m-*)
- Zemin birleşik ağaç (831b1c6d2): dar liste 425/425 (cikis 0; `dar-zemin`) · ekran senaryo-mali-tablo-255 33/0 · c6on + eşdeğerlik 20/20 (`zemin2`; ilk koşu `zemin1` 77/95: beklentiler S-C6ON-1 = A, 3.6 ve Z3 adları).
- Zemin öncesi (c7cde061a): yeni testler Europe/Istanbul 39/39 ve UTC 39/39 · dar liste 352/352 · senaryo-bkt2-rapor-merkezi-252 50/0 · mutant 8/8.
- Zeminden sonra Europe/Istanbul'da yeniden koşulmadı (kapsayıcının dilimi UTC).
