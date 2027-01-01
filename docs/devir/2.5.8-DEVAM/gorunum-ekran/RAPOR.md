# 2.5.8 gorunum-ekran — görünüm turunun kalanı

## 1. Sonuç
Bitti. Taban 71aa37856, son kod commit'i 2d22fd45c (sonrası yalnız rapor). On görüntü işinden altısı, beş davranış satırı (T1-22, T1-27, T1-63, T1-66, T2-41) ile T2-62 Vazgeç ve T2-80 devirli kart düzeldi; kalanlar tabloda nedeniyle. Her satır önce tabanın ayrı kopyasında gerçek tarayıcıda (ya da gerçek sunucuda) üretildi. Para hesabı değişmedi; veri düzeni, yeni düğme ya da pencere yok.
Görüntü klasörü: `/tmp/claude-0/s/464153500745/scratchpad/kod258/gorunum-ekran/` (G = bu klasör; `once/` taban, `sonra/` bu dal).

## 2. Satır satır
| Satır | Üretildi mi | Ne yapıldı / neden bırakıldı | Sınama ya da görüntü |
|---|---|---|---|
| A1 T1-32 KDV Mahsup Fişi | Evet: cümleler ay kutusuna, tabloya ve düğmelere 4–6 piksel giriyordu | Yalnız bu pencerede üst boşluk 8–10 | yerleşim 7; G `once` ve `sonra/kdv-1366-2026-10.png`, `kdv-390-2026-10.png` |
| A2 + T2-62 telefonda fatura formu | Evet: 360, 390 ve 641'de belge no pencere dışında (içerik 497 / 352) | Başlık daralır; 640 ve altında numara başlığın altında, solda | yerleşim 7; G `once` ve `sonra/form-390-duzenle.png`, `form-641-duzenle.png` |
| A3 T2-50 / T3-36 Taksitler "Tümü" | Evet: 390'da 6, 360'ta 36 piksel dışarıda | Sığmayan düğme alt satıra iner (640 ve altı) | yerleşim 7; G `once` ve `sonra/taksitler-390.png`, `taksitler-360.png` |
| A4 T2-50 / T3-36 Ofis Adı | Evet: Kaydet kutudan 14 piksel yukarıda | Yalnız Ofis Adı satırı, Dönem Kilidi satırı gibi alta hizalı | yerleşim 7; G `once` ve `sonra/ofisadi-1366.png` |
| A5 T3-51 / T4-31 toplam ve tarih özeti | 12 satırlık tabloda hayır; 1.200 satırlık tabloda EVET, 9 haneli tutarda da: 1366'da "618.044.…", 1100'de "6…" | Tutar hiç kesilmez; önce "kayıtta tutar", sonra tarih özetinin sonu kısalır; 1279 ve altında gerekirse sayfa düğmeleri alt satıra iner. 1600'de özet tam; 1500'de yalnız "geçmiş 86" kısalır (tamamı ipucunda) | yerleşim 9 (768–1920, sekiz genişlik); G `once` ve `sonra/toplam-*.png` |
| A6 T3-51 Mesajlar açıkken bildirim | Evet: 768'de 50, 683'te 135 piksel solda dışarıda; vade uyarısı 500'de neredeyse hiç görünmüyordu | 768–1099: yanındaki yere sığar. 767 ve altı: Mesajlar'ın üstünde, yazı kutusunun yukarısında | yerleşim 7; G `once` ve `sonra/mesaj-*.png` |
| A7 T3-65 Boş Sayfa kayması | YALNIZ ÖLÇÜLDÜ (istendiği gibi kod yok): 1920 × 1080, 1536 × 864, 1536 × 730, 1366 × 768, 1280 × 720'de 0 piksel; 1366 × 650'de 52, 1280 × 600'de 102, 1100 × 700'de 109 | Soru 7/A | G `bos.log`, `once/bos-1366x650.png` |
| A8 T3-66 belge satırının yazısı | Hayır: 1366, 1536 ve 390'da üç ya da iki satıra iniyor, kesilmiyor | Kod yok | G `once/belge-1366.png`, `belge-390.png` |
| A9 T2-65 üst üste bildirim | Hayır: kısa bildirim vade uyarısının 13–16 piksel üstünde (1366, 1536, 1920) | Kod yok | G `once/bildirim-1366.png`, `once3.log` |
| A10 T1-37 Hangi Taksite listesi | Kapalı kutu 314–500 piksel, en uzun seçenek 575. Açık liste DENENMEDİ: tarayıcının kendi listesidir, başsız tarayıcı çizmez | Kod yok: seçilinin tamamı ipucunda, aynı neden pencerenin üst cümlesinde de yazılı | G `once/taksit-390.png` |
| T1-20 / T3-56 / T4-21 POS İadesi | Evet (kod: cari formunda POS İadesi alanı yok, satır kredi kartı ödemesi gibi açılıyor) | BIRAKILDI: cari kartına yeni form gerektirir | `senaryo-dokunmadan-para` bilinen diye tutuyor |
| aynı satır, Taksite Say "Hayır" | Hayır: tamamı ödenmiş kartta da kapatılmış kartta da kart seçili geliyor ("Senetli Kart · Kapatılmış Kart"), kaydedince bağ kalıyor | Kod yok, tabanda düzelmiş | G `once/b1-T1-20-duzenle.png`, `sonra/b1-T1-20k.png` |
| T1-22 eksi stok sorusu | Evet | Düzenle'de stok bu düzenlemeyle daha da eksiye düşmüyorsa sorulmaz. Miktar artınca ve yeni eklenen ürün eksiye düşünce yine sorulur | `gorunum-kalan-258` 1; `senaryo-dokunmadan-fatura` |
| T1-26 pasif hesaplı taslak | Evet: "Halkbank · Kapanan pasif; bu hesaba hareket girmek için önce Banka → Hesaplar'dan Etkinleştir." | BIRAKILDI: pasif hesaba yeni para yazılmaması kuraldır; cümle yolu söylüyor, form açık kalıyor, hesap "Pasif" diye yazılı | G `once/b1-T1-26-kes.png` |
| T1-27 pasif POS'a geri dönüş | Evet, faturada ve cari tahsilatında: 3 Taksit → Tek Çekim, Kaydet reddediliyor | Kaydın POS'una dönülünce kaydın taksiti geri gelir | `senaryo-dokunmadan-fatura` (yeni satır); G `b1s.log` (cari) |
| T1-38 Sheets'te sütun adı | Evet: elle 2. sıraya konan TELEFON, Sheets'te TELEFON NO olunca sona gidiyor | BIRAKILDI: eşitlemenin "bu, eski sütunun yeni adıdır" diye tahmin etmesi yeni kuraldır. Soru 7/B | G `sheets.log` |
| T1-63 "silindiği için" | Evet, yalnız tahsilatta (silinmiş çekte çıkmadı) | Fatura arşivdeyse "FIS… faturası 2026 yılının dosyasında kaldığı için"; iptalse "iptal edildiği için"; silinmişse eskisi gibi. Yalnız cümle | `gorunum-kalan-258` 3 |
| T1-66 son incelemenin adsız maddeleri | md. 11 EVET: kayıt ekleyince Sayfalar kutusundaki sayı F5'e kadar eski kalıyor. md. 8, 9, 12, 13, 16 ve D-5 hayır (önceki sürümlerde düzelmiş). D-4 DENENMEDİ: notta hangi adımla çıktığı yazılı değil | md. 11 düzeldi | yerleşim 9; G `t66.log`, `once/t66-*.png` |
| T2-41 / T3-22 stok satırının yeri | Evet | Stok satırı kendi ilk yazıldığı andan okunur (S-255-12 = A). Maliyet tarih ve kayıt no ile sıralandığı için değişmez | `gorunum-kalan-258` 2 |
| T2-62 Düzenle'de Vazgeç | Evet: listeye dönüyordu | Açılan faturanın kartına döner (taslaktaki gibi) | yerleşim 8 |
| T2-65 Devri Yenile yedekleri | Koddan okundu: `devir-yedekleri` klasörü bilerek hiç budanmaz | BIRAKILDI: çözüm yedek silmektir. Soru 7/C | `server/lib/devir/devir-backups.mjs` başı |
| T2-80 devirli kartta dönen çek | Evet: kartta "iade ₺300,00" yok, tamamı ödenince "fazla ₺300,00" yazıyor; devredilmemiş ikizinde doğru | İki yazı ikizle aynı; gerçekten fazla alınan 50 yine yazılır. Toplam, Tahsil Edilen, Kalan ve tahsilat sınırı değişmedi | `gorunum-kalan-258` 4; G `once` ve `sonra/cek-devirli.png` |
| T2-80 mobil Tahsilat | Koddan okundu (`client/mobil/yazma.js:86`), ekranda denenmedi | BIRAKILDI: kalanı 0 olan kartta tahsil edilecek para yok; listelemek avans kuralı ister | – |

"yerleşim N" = `test/e2e/senaryo-yerlesim-258.mjs` adım N.

## 3. Değişen dosyalar
`client/assets/hof-ui.css`, `hof-home.css`, `admin.css` (ölçüler) · `hof-invoices.js` (Vazgeç, POS taksiti) · `hof-bank-pos.js` (POS taksiti) · `hof-sessions.js` (sayı) · `hof-plans.js` (iade yazısı) · `server/routes/invoices.mjs` (T1-22, T2-41) · `server/routes/plans.mjs` (T2-80, iki satır) · `server/routes/accounts.mjs`, `server/lib/devir/open-items.mjs` (T1-63 cümlesi) · `test/gorunum-kalan-258.test.mjs` (yeni), `senaryo-yerlesim-258.mjs` (7–9. adımlar), `senaryo-dokunmadan-fatura.mjs` · `ci.yml`, `release.yml`, `package.json` (yerleşim senaryosunun satırı).
`obligation-queue.mjs` ve `invoice-settle.mjs`'ye dokunulmadı.

## 4. Beklentisi değişen sınama
`senaryo-dokunmadan-fatura`, "stoğu zaten eksi olan ürün": eski "soru BİR KEZ çıkar (bilinen)", yeni "soru çıkmaz". Karar: S-258-38 = A, satır T1-22.

## 5. Kanıt
Eski kod = 71aa37856'nın ayrı kopyası, sınama dosyaları yeni.
| Sınama | Eski kod | Yeni kod |
|---|---|---|
| `gorunum-kalan-258` | 4 sınamanın 4'ü kırmızı (409 stock-negative; stok satırı en sonda; "silindiği için"; iade 0 ≠ 300) | 4 / 4, UTC ve Europe/Istanbul |
| `senaryo-yerlesim-258` | 19 kırmızı (ölçüler, Vazgeç, toplam, Sayfalar sayısı) | 44 / 44, `tools/kanit.mjs kos` GEÇTİ |
| `senaryo-dokunmadan-fatura` | 4 kırmızı (iki kez Stok Eksiye Düşecek; taksit 1 ≠ 3; "Kapanan POS pasif…") | 585 / 585 GEÇTİ |
- On komşu ekran senaryosu daha, hepsi GEÇTİ, atlanan 0: dokunmadan-para 1.312, dokunmadan-genel 366, kucuk-258 132, form-258 120, ana-ekran-256 433, 211 61, 215 73, ekran-254 116, siparis-fatura-258 73, silinenler-258 128 (`e2e-ozet.txt`).
- Komşu sınamalar: 115 dosya, 1.748 sınama, 1.747 geçti, 1 kırmızı, iptal ve atlanan 0 (`komsu-sonuc.txt`; mutabakat, devir, iade, kaynak tarayıcılar içinde). Yedisi ayrıca Europe/Istanbul'da yeşil.
- KIRMIZI BENDEN DEĞİL, ANA OTURUMA: `banka-210-post-statik` "izinli listede olmayan para tablosu yazımı: server/lib/bank/doubtful.mjs:1305 UPDATE fin_events (followRelease)". Tabanda da aynı ad, aynı nedenle kırmızı; o dosyaya ve sınamaya dokunmadım.
- İki iş akışı dosyası YAML olarak ayrıştı; `ci-kapi-listesi` yeşil.

## 6. Denenen / denenmeyen / bilinen sınırlar
- DENENEN: 360, 390, 500, 641, 683, 768, 1024, 1100, 1200, 1280, 1366, 1499, 1500, 1536 × 864 (1920'nin %125'i), 1600, 1920 genişlikleri; eksi stokta aynı / artan / azalan miktar ve yeni ürün; arka arkaya üç düzenleme; devredilmiş ↔ devredilmemiş ikiz kart.
- DENENMEYEN: gerçek Windows; `gorunum-kalan-258` ve yerleşim senaryosu CI'de; açık "Hangi Taksite" listesi; gerçek telefon; D-4; tam `npm test` (ana oturumda).
- BİLİNEN SINIR: 1500 ve altı genişlikte çok sayfalı tabloda tarih özetinin sonu yine kısalır (tamamı ipucunda ve tıklayınca açılan ayrıntıda).

## 7. Yeni bulgular ve sorular (düzeltilmedi)
- A (T3-65; uç durum): tarayıcı penceresi 1366 × 650 iken Boş Sayfa'da sayfanın tamamı 52 piksel kayıyor; tam ekranda (1366 × 768) kaymıyor. A) Uç durum, böyle kalsın (ÖNERİ). B) Kısa ekranda yardım cümlesi kapalı gelsin. C) Tablo alanı küçülsün, en az 3 satır görünsün.
- B (T1-38; uç durum): Sheets'te TELEFON başlığı TELEFON NO yapılınca sütun sona gidiyor; yönetici Sütunları Sırala'dan yerine alır, veri kaybolmaz. A) Uç durum, böyle kalsın (ÖNERİ). B) Değerleri aynı olan yeni adlı sütun eskisinin yerine geçsin (Excel yüklemesindeki gibi). C) Program sorsun.
- C (T2-65; uç durum): yarıda kalan her Devri Yenile denemesi bir tam yedek bırakıyor. A) Hiç silinmesin, böyle kalsın (ÖNERİ: devir yedeği güvenliktir). B) Yarıda kalan denemelerin yalnız son ikisi kalsın. C) Yedekler sayfasına elle silme düğmesi.
- D (uç durum değil): telefonda fatura formunda müşteri kutusu iki düğmenin yanında eziliyor; 390'da "Ayşe D", 360'ta "Ay" okunuyor (G `sonra/form-390-duzenle.png`, `form-360-duzenle.png`). Neden: kutu ile "+ Yeni Cari" ve "Nihai Tüketici" tek satırda. A) Telefonda düğmeler kutunun altına insin (ÖNERİ). B) Böyle kalsın. C) Düğme adları telefonda kısalsın.
- E (uç durum değil): aynı formda "Fiyatlar KDV Dahil / Genel İskonto / Tüm Kalemlere KDV" üç satıra inince arkasındaki gri oval büyük bir leke gibi duruyor. A) Telefonda gri zemin kalksın (ÖNERİ). B) Böyle kalsın. C) Köşeleri küçülsün.
- F (uç durum değil): kesilmiş faturada Düzenle'yi açıp hiçbir şeye dokunmadan Vazgeç'e basınca "Girdiğiniz bilgiler kaydedilmedi" sorusu çıkıyor. A) Değişiklik yoksa sorulmasın (ÖNERİ). B) Böyle kalsın. C) Soru kalsın, sözü "Değişiklik yaptıysanız kaydedilmedi" olsun.

## 8. Ekranda değişen sözler
- Geri yükleme iletisi: "Bağlı olduğu FIS… faturası 2026 yılının dosyasında kaldığı için faturaya bağlanmadı; otomatik kapamaya girer."
- Devirli taksit kartında "Tahsil Edilen · %67 · iade ₺300,00"; yanlış "fazla ₺300,00" kalktı.
- Değişmeyen faturada "Stok Eksiye Düşecek" sorusu çıkmaz. Kılavuza yazılacak bir şey yok.
