# fatura-1 — RAPOR (kod ajanı)

ANA YANIT HAZIR: 8a44395c7 (11:21 UTC) — SIRA 0–6'nın kodu, çekirdek testleri, beklentisi değişen testler, mutantlar.
ADIM 0 HAZIR: e18fb0f53 (10:27 UTC).

## 1. Değişen gözlenebilir davranış (önce → sonra)
| Ekran | Önce | Sonra |
|---|---|---|
| Fatura kartı, Açık Faturalar, taksit kartı | Aynı gün, aynı vadeli iki faturadan ilkinin açıklaması düzeltilince bağsız ödeme öbürüne geçiyordu: 300 / 2.400 → 1.200 / 1.500 | 300 / 2.400 kalır; tutar 1.300 yapılırsa 400 / 2.400 |
| Cari kartı, Kasa, stok kartı | Düzeltilen faturanın satırları günün sonuna kayıyordu (−500 → −500, +1.200 → 700; stok −3 → −3, +10 → 7) | Yerinde: +1.200 → 1.200, −500 → 700; +10 → 10, −3 → 7. Stok kartında düzeltilen alış satırı "· düzeltildi" yazar (updated_at artık dolu) |
| Yevmiye, Büyük Defter, Mizan, Gelir Tablosu, Bilanço | İptal edilen faturanın maddesi kendi gününden kayboluyordu (28.02: 120 0, 391 1.000 B) | Asıl madde durur (28.02: 120 6.000, 391 0); iptal gününde "Fatura İptali" / "Makbuz İptali", açıklama "İptal — <no> (10.02.2026)" |
| KDV Özeti | İptal edilen belge hiçbir ayda yoktu (Şubat Hesaplanan 0) | Şubat 1.000; Mart'ta "İptal Edilen Satış Faturası" −1.000, devreden 1.000 (beş tür adı iş emrindeki gibi) |
| KDV Mahsup Fişi | Mahsuptan sonraki iptal fişi "Güncel Değil" yapıyor ya da "azaltan kayıtlar" uyarısı doğuruyordu | Fiş güncel; azalış iptal ayının kendi satırı |
| Stopaj ve Tevkifat Özeti | İptal edilen belge yoktu | Şubat 900; Mart "TDR-1 (İptal)" −900 |
| Fatura › İptal Et | Yıl dönmüş ve Aralık mahsubu yapılmışken iptal oluyordu | 409 `invoice-cancel-year-closed`, iş emrindeki cümle; mahsup yapılmamışsa ters kayıt 31.12 |
| İptal Et / Yalnız Programda İptal Et penceresi | — | Son cümle: "Ana Defter'de faturanın kaydı kalır; 05.03.2026 tarihiyle ters kayıt yazılır." |
| Fatura kartı › Sil | Mahsup edilmiş ayın faturası ve iptal edilmiş fatura siliniyordu | İkisi de silinmez; nedeni kartta görünür yazı ("Sil kapalı: …"), iptal belgesinde de |
| Banka › Ters Kaydet (KDV'li masraf) | Fatura maddesi kayboluyordu | Masrafın gününde asıl + ters; o günün sayıları önceki gibi (102, 320, 770, 191). İşlem Kartı'nda fatura maddeleri önceki gibi görünmez |
| Gelir Tablosu / Bilanço (stoklu belge) | — | İptalden önceki ara tarih aynı kalır (28.02 kârı 2.000), iptalden sonra 0 |
| Fatura kalemi › Gider Türü; Ödeme › Gider Ödemesi | Finansman yok; tanınmayan / boş tür 770 | "Finansman Gideri (Faiz, Kredi, Leasing, Faktoring)" → 780; boş / tanınmayan 770.90, Gider Raporu'nda "Sınıflandırılmamış" |
| Yevmiye, Büyük Defter › Hesap | 191 | "191 (KDV İndirim Dönemi: Ocak 2027)" (yalnız dönemi maddenin ayından farklı satırda) |

DEVİR cümlesi değişmedi. Devri Yenile oturumunda yeni ret yalnız İptal Et'in yıl cümlesi: önce (cümle yok, iptal oluyordu) → sonra "Bu fatura 28.12.2026 tarihli; geçen yılın faturası olduğu için iptali 31.12.2026 tarihiyle yazılır, ama Aralık 2026 KDV mahsubu yapılmış. …".

## 2. Madde tablosu
| Madde | Yapılan | Test | Durum |
|---|---|---|---|
| 3.0 | `editInvoice` ilk cari satırının anını / yazanını okur; `first` (cari değişmediyse) ve `firstMove` (hep) aynı INSERT'te | fatura-duzenle-sira-255 (0a–0s + ciro) | tamam |
| 3.1 | LED sorgusu, GL ters madde, sınıf 23, skip | iptal-ters-kayit-255 1–6, 15, 16 | tamam |
| 3.2 | `cancelDayOf`, `assertCancelYear` | 8, 9, 9b, 10, 11 | tamam |
| 3.3 | kod yok; yarıda kalan e-Arşiv | ebelge-244-gonderim-izi K11b (hücre 25) | tamam |
| 3.4 | `silent`, `deleteBlock` iki ret | 21, 22, 14 | tamam |
| 3.5 | hızlı kapı iki önek, kilit izi | saglam(): hızlı kapı "bulgu" 0; kilit-izi-alanlar-250 | tamam |
| 3.6, 3.7 | tek küme `server/lib/invoice-cancel.mjs` | 5, 6, 7, 16, 19 | tamam |
| 3.8 | `loadValuationInput(store, { cancelled })` | 17, 18, iadeler, dövizli alış | tamam |
| 3.9 | `finance`, 770.90, istemci "other" | gider-turu-255 (23) | tamam |
| 3.10 | reports-defter iki kapı | kdv-donem-etiketi-255 (24, 7) | tamam |
| 3.11 | Kayda Git zaten hazırdı (tablo-b); `cardOf` süzgeci | 20 | tamam |
| 3.12 | `chByParty` | iptal-ters-kayit-devir-255 (8, 12 × 2, ikinci devir) | tamam |
| 3.13 | `cancelEntryNotice`, `blocksHtml` | e2e senaryo-fatura-iptal-255 | tamam |

## 3. Kırmızı / yeşil
- Eski kod (t255-fatura, ayrı kopya): sira 10 / 13 kırmızı (sayılar iş emrinin "bugünkü" sütunuyla aynı: 1.200 / 1.500 · 0 / 2.000 / 300 · −500, 700 · 1.200 / 1.200 · 650 + 650); yeşil kalanlar 0c, 0k, 0p ('değişmez' hücreler). iptal 15 / 18 kırmızı (28.02: 391 1.000, 600 yok; iptal 200 döner); yeşil kalanlar 13, 14, 21. Devir 3 / 4, gider 3 / 3, etiket 2 / 2 kırmızı; devir 8 eski kodda da yeşil ('değişmez': §3.12'nin dişi mutant P1).
- Yeni kod: bütün yeni testler UTC ve Europe/Istanbul'da yeşil (bkz. KOŞULAR).

## 4. DERS 59 ve mutantlar (kopya ağaç; 21 / 21 öldü)
Her hücrenin yanlış yol sayısı testin iletisinde yazar. Mutantlar: S1 issued_at → 300 / 2.400 · S2 cari koşulsuz → 1.000 / 300 · S3 stokta cari koşulu → −3, 7 · S4 çek unutulur → 900 / 400 · S5 updated_at yok · D1 sınıf 20 → ters sıra · D2 skip yok → kapı gl:120, gl:128 · D3 yıl sınırı yok → 03.01.2027 · D4 yalnız çekildiyse → 9b iptal olur · D5 dönemi unutan → 0 / −400 / 400 · D6 Sil deftere yazar · D7 cancelled_at okunur → 6.000 · D8 hızlı kapı tek önek → "bulgu" (önce YAŞADI, sınama eklendi) · D9 masrafta iptal günü → 320 −120 · V1 → −2.000 · V2 kur uygulanmaz → 937,87 · P1 → 6.000 / 6.000 toplam satırı · G1 → 1.300 · G2 istemci boş · G3 eski kalem 770.90'a (önce YAŞADI, sınama eklendi) · E1 her 191 etiketli.

## 5. Ekran görüntüleri
docs/kanit/2026-12-24/fatura-1-ekran-*.png: gider türü listesi, Sil kapalı, İptal Et penceresi, iptal kartı, KDV Özeti, Yevmiye, Stopaj, telefon kartı ve penceresi (390), yıl reddi. Hepsine bakıldı; telefon genişliğinde kart üst başlığında "Belge Tutarı" sağda kesik (bu pakette değişmedi).

## 6. KOMŞU LİSTESİ (ana oturum için)
`git grep -lE '/cancel' -- 'test/*.test.mjs'` 104 · `kdv-ozeti|vat-offset|stopaj-tevkifat|gider-raporu|invoice-locked|deleteBlock|vatPeriod|770.90|"770"` 144 · `expenseCode|expense_purchase` 61. Beklentisi değişip güncellenenler: kdv-ozeti-* (10 dosya), c7b-kdv-s4-250, devir-d4a8-kdv-mahsup (azalış artık Düzenle ile: test/fixtures/kdv-azalt-255.mjs), c7b-kdv-donemi-250, c7b-eski-surum-sinif-250 (Kasım 300 → 400, ödenecek 100 → 200), silinenler-donem-kilidi-244, stopaj-tevkifat-iade-244, gider-odemesi-255 ve -toplu-255 (15 → 16 tür), hesap-plani-sinif-250, c7b-kabul-250-mutasyon, test/mutabakat/motor.mjs (KDV Özeti beklentisi).

## 7. KULLANICIYA SORULMALI / BAŞ MİMAR KARARI GEREKİYOR
Yok.

## 8. İŞ EMRİ EKSİK
- Banka › Ters Kaydet, masrafın günü 31.12 ve Aralık mahsubu yapılmışsa: metin "ters kaydın günü 31-12 ise 409" der, §9 ise masrafta "bugün de aynı" der. AYNEN ilki uygulandı: 31.12 masrafı 409 alır, 30.12 masrafı almaz.
- 9b'nin cümlesi ("geçen yılın faturası olduğu için") iptal 31.12'nin kendisindeyken de aynen yazılır (iş emri böyle istiyor).

## 9. BAŞ MİMAR YORUMLARI (iş emrinden, teslim notu için)
(0) satırlar düzenlemeden ÖNCE durdukları yeri korur (2.5.4'te kaymış fatura kendiliğinden dönmez); cari değişirse cari satırları sona, stok yerinde · (a) masraf ters kaydı masrafın gününde · (b) Stopaj ve Tevkifat'a iptal satırı · (c) değerleme okuması iptali tanır · (d) etiket günü değil yazıyı değiştirir · (e) 191'in dönemi = iptal ayı ile dönemden geç olan.

## 10. ALAN DIŞI
- server/lib/invoice-cancel.mjs (YENİ): deftere giren belge kümesi ve KDV dönem haritası tek yerde (TAX, PR, LED, RC, reports-defter okur). §3.10'un `vatPeriodLabels()` servisi yerine bu yardımcı okunur (iki kapı yalnız `store` alıyor).
- Türsüz (770.90) kayıtlı kalem Düzenle'de "Sınıflandırılmamış" seçeneğiyle açılır; yoksa dokunmadan kaydet hesabı 770'e çevirirdi.
- test/banka-210-post-statik.test.mjs TABANDA (t255-fatura) kırmızı: go-sunucu'nun server/lib/expense-payment.mjs'teki beş yazımı test/bank-post-izinli.json'da yok; bu paket dokunmadı.

## 11. SONRAKİ SÜRÜME
- Telefon genişliğinde fatura kartının üst başlığında tutar sağda kesiliyor (eskiden de öyle; bu pakette ölçülmedi, yalnız görüldü).

## 12. CI listesine eklenecek
test/e2e/senaryo-fatura-iptal-255.mjs (ci.yml ve package.json'a yazılmadı).

