# fatura — İptalde ters kayıt, hesap adları, finansman gideri, Değersiz Alacak'ta KDV payı, KDV indirim dönemi — 2.5.5 TASARIM NOTU

Kod: `/root/destek-ortam/ana-yk/aday-254` (dosya:satır oradan). Kısaltma: INV = server/routes/invoices.mjs, LED = server/routes/ledger.mjs, GL = server/lib/general-ledger.mjs, TAX = server/routes/tax.mjs,
RC = server/routes/report-center.mjs, DBT = server/lib/bank/doubtful.mjs, DGL = server/lib/doubtful-gl.mjs, ISC = server/lib/integrity-scope.mjs, INT = server/lib/integrity.mjs, PR / PL / AP = server/lib/devir/plan-reader / plan / apply.mjs.
"ÖLÇÜLDÜ" = 56 satırlık prototip (`prototip.diff`) + `deneme.mjs`, atılacak kopyada, programın API'siyle, sahte saatle; ham çıktı `olcum-ciktisi.txt`. Prototip ürün kodu DEĞİLDİR.
Kararlar: S-MMI-1, 3, 4, 5 = A (docs/devir/2.5.3-DEVAM/mmi-rapor.md:250–308). Mali müşavirin aynı konudaki metni: `../mm/MUHASEBELESTIRME-KURAL-KITABI-EK-3.md` (E3-S1…S5; yalnız ilgili satırları okundu).

## 1. Bugünkü durum
### 1.1 İptal
- Defter maddesi saklanmaz, her okumada faturadan türetilir. Okuyucu yalnız `status = 'issued'` alır (LED:293), madde GL:686–737'de yazılır. İptal `status = 'cancelled'` yapınca (INV:3893) madde kaybolur; iptal günü yalnız `cancelled_at` damgasında.
- İptal ayrıca SİLER: cari satırı ve formdaki peşin satırları (`invoiceEntry.removeFor`), stok hareketleri, kendi taksit kartı, kendi çeki (`reverseEffects`, INV:3812–3832). Ayrı girilmiş tahsilat kalır, bağı düşer; mahsup fişleri silinir.
- Kilitli dönemdeki fatura iptal edilemez, 409 (`assertOpen`, INV cancel içinde); kilitli dönemde bağlı tahsilat varsa yine 409.
- ÖLÇÜLDÜ (10.02 satış 5.000 + 1.000, 12.02 alış 2.000 + 400, Şubat mahsubu 600, 05.03 iptal): 28.02 mizanı 120 = 0, 391 = 1.000 BORÇ, 600 yok; Şubat fişi "güncel değil".
- Defter Mutabakatı cari toplamını BÜTÜN zamanlarla karşılaştırır (LED:698–699), tarih aralığıyla değil.
### 1.2 Öbürleri
- Hesap adları GL:199 ("Yurt İçi Satışlar (Stok)") ve GL:202'de; ad saklanmaz, `CHART`'tan okunur (GL:242). 2.4.9 kopyası kendi adını taşır (ledger-rule-249/general-ledger.mjs:45–46).
- Gider türleri `EXPENSES` (server/lib/invoice-math.mjs:65–85), 17 tür. Tanınmayan / boş tür sunucuda "other" olur → 770 (INV:2079); `lineAccount` yedeği de 770 (invoice-math.mjs:94).
- Değersiz Alacak satırı `account_entries` (source 'doubtful'); madde B 659 / A 120 (GL:566–569), ayırıcı alacağı 128'e, borcu karşılık kadar 129'a çevirir (DGL:317–352).
- KDV İndirim Dönemi alanı ZATEN VAR: `invoices.vat_period` (göç 52; migrations.mjs:1675), formda "KDV İndirim Dönemi" (client/assets/hof-invoices.js:835), sınır fatura ayı … izleyen yılın Aralık'ı (INV:187–197).
  KDV Mahsup Fişi (TAX:186–223), KDV Özeti (RC `vatDay`) ve devir (PR:811, PR:873) dönem ayını okur. Eksik olan: 191 satırı fatura gününde durur ve defterde dönemi görünmez.

## 2. Çözüm
### 2.1 S-MMI-1 — en küçük değişiklik
1. **Veri:** `invoices.cancel_date` (ters kaydın günü; boş = eski iptal ya da iptal değil). Eski / yeni ayrımı YALNIZ bununla; `cancelled_at` kullanılmaz (eski iptallerde de dolu).
2. **İptal Et:** gün = bugün; fatura ileri tarihliyse fatura günü (ters kayıt asıldan önce olamaz). Yıl sınırı S-F-1'e bağlı. Yazmadan önce `assertOpen(gün, "Fatura iptali")`.
3. **Okuma (LED:293):** `issued` YA DA (`cancelled` ve `cancel_date <> ''`).
4. **Madde (GL:686 döngüsü):** asıl madde bugünkü gibi; ardından AYNI satırların borç / alacağı değiştirilmişi: kimlik `invoice-cancel:<id>`, tarih `cancel_date`, İşlem adı "Fatura İptali" (SMM'de "Makbuz İptali"), açıklama fatura numarası.
   Hesaplar asıldan KOPYALANIR; yeniden seçilmez. Neden: iade KDV'sinin yönü tarihe bağlıdır (`oldReturnVat`, GL:718, 734); iptal günüyle seçilirse asıl 391'de, ters kayıt 191'de kalır.
   `JOURNAL_CLASS`'a (GL:906) `"invoice-cancel": 20` eklenir; yoksa sınıf 90 olur.
5. **Şüpheli cari:** iki madde de `doubtful: { skip: true }` taşır. Ayırıcı kontrol hesabının HER alacağını tahsilat sayar (DGL:323–331). ÖLÇÜLDÜ: işaretsiz prototipte iptal 409 "120 … 6.000,00 TL fark"; işaretliyle geçti.
   Alış iptalinde ASIL maddenin alacağı da işaretlenir (müşteriden alış).
6. **Kayıt kapısı (ISC:693):** süzgeç `startsWith("invoice:")` ters kaydı görmez. ÖLÇÜLDÜ: her iptal hızlı kapıdan "bulgu: gl:391 / gl:191" ile TAM kapıya düşüyor (sonuç doğru, yavaş). Süzgece `invoice-cancel:` eklenir.
7. **KDV İndirim Dönemi olan alış:** dönem haritalarına (TAX:188, PR:811, PR:873) iptal çifti de girer; ters kaydın 191 dönemi = max(iptal ayı, indirim dönemi).
   ÖLÇÜLDÜ (yalnız `issued` okunursa): 12.02 alışı, dönem Nisan, 05.03 iptal → Şubat İndirilecek 400, Mart −400 (doğrusu 0 / 0 / 0).
8. **KDV Özeti (RC):** belge satırlarına ve başlık toplamlarına çift eklenir. Fatura kendi ayında eski adıyla kalır; iptal gününün ayında eksi tutarla yeni satır: "İptal Edilen Satış Faturası", "İptal Edilen Serbest Meslek Makbuzu",
   "İptal Edilen Satıştan İade", "İptal Edilen Alış Faturası", "İptal Edilen Alıştan İade". Alt toplamlar bu satırları kendi yönünde sayar; ay ortası notunun sorgusu da çifti görür.
   ÖLÇÜLDÜ (eklenmezse): Şubat'ta "Hesaplanan KDV 0,00" ama "Ödenecek KDV 600,00" — rapor kendi içinde çelişir.
9. **Devir:** cari toplam satırları defterden kurulur (PL:545–575). ÖLÇÜLDÜ: iptal çifti "Devir — Borç Toplamı 6.000 / Alacak Toplamı 6.000" yazıyor, kartta öyle hareket yok (bakiye doğru). Çift cari hücresinden (borç ve alacak) düşülür.
   `keepVatDetail` (AP:349) yalnız `issued` okur; çift K'den önce ve dönem K'den sonraysa net 0 → satır yazılmaz (değişiklik yok).
10. **Kilit izi:** `invoices_cancel_date_lock` (INT:329'daki desen; `since: "2.5.5"`, yalnız dolu değerler).
11. **Ekran:** İptal Et penceresinin girişine ek cümle: "Ana Defter'de faturanın kaydı kalır; iptal gününün tarihiyle ters kayıt yazılır." S-F-1 = B ise geçen yılın faturasında: "… 31.12.2026 tarihiyle ters kayıt yazılır." Karttaki iptal şeridi ve bildirim değişmez.

**Okumalar (küçük çözümde):**
| Okuma | İptalden sonra |
|---|---|
| Yevmiye, Hesap Planı Mizanı, Gelir Tablosu, Bilanço | Değişir: fatura günü ile iptal günü arasında fatura VAR, iptal gününden sonra net 0 (karar) |
| KDV Mahsup Fişi | Fatura ayının fişi "güncel" kalır; iptal ayında 391 (alışta 191) eksi. ÖLÇÜLDÜ: Mart 391 −1.000, sonraki döneme devreden 1.000 |
| Mutabakat Testi, Defter Mutabakatı | Yeşil kalır; bütün zamanlar toplanır, çift net 0. ÖLÇÜLDÜ. EK-3'teki "6.000 mutabakat farkı" programda ÇIKMAZ; fark yalnız ara tarihli iki raporun gözle karşılaştırılmasındadır |
| Cari kartı, ekstre, Cari Mizanı, Alacak Yaşlandırma, Açık Faturalar, gecikmiş borç | Bugünkü gibi: fatura hiç görünmez. 28.02 ekstresi 0, mizan 120 = 6.000 → S-F-2 |
| Stok, maliyet | Hareket silinir, miktar geçmişe dönük düzelir. Aynı yıl içinde yıl sonu sonucu doğru; ara ayın brüt kârı iptal edilen satışın maliyeti kadar yüksek (BİLİNEN SINIR) |
| Formdaki peşin | Bugünkü gibi kendi gününden silinir. ÖLÇÜLDÜ: 28.02'de kasa 6.000 → 0, 120 0 → 6.000 → S-F-3 |
| Ayrı tahsilat, bağlı çek, mahsup | Bugünkü gibi: tahsilat kalır, bağı düşer, cari alacaklı olur |
| Satış / Alış Faturaları, Ba-Bs, Anlık Durum | Bugünkü gibi yalnız kaydedilmiş belgeler. Şubat satış raporu ile Gelir Tablosu iptal kadar ayrışır (BİLİNEN SINIR) |

**Durumlar:** taslak iptal edilmez, silinir (defterde hiç yok). Aynı ay: iki madde, net 0. e-Belge: sıra ve onaylar değişmez; `cancel_date` programdaki iptal günüdür, "Yalnız Programda İptal Et" dahil.
"Listeden Sil" yalnız Gönderilecekler'den çıkarır, ilgisi yok. **Sil** (Silinenler'e): silme iptali kendisi çağırır (INV:4573) → `cancel_date` BOŞ bırakılır; yoksa Silinenler'den "etkisiz" dönen belge deftere iki madde yazar.

### 2.2 Yıl sınırı — üç okuma (28.12.2026 satış 5.000 + 1.000; 03.01.2027 iptal)
| | A: ters kayıt iptal gününde (kararın sözü) | B: ters kayıt fatura yılının son günü (31.12) | C: bugünkü silme |
|---|---|---|---|
| Hiç devredilmemiş dosya | 2026: 600 +5.000, 391 +1.000; Ocak 2027: −5.000 / −1.000. ÖLÇÜLDÜ, mutabakat yeşil | 2026 net 0, Ocak etkilenmez. ÖLÇÜLDÜ, yeşil | 2026 net 0, iz yok |
| Ocak'ta iptal, SONRA devir | **Devir durur.** ÖLÇÜLDÜ: ön denetim hiçbir şey demiyor, uygulama "Arşivde Kesim Gününden Sonra Ana Defter Maddesi Yok" ve "Devirli = Devirsiz" (120: 1.200 yerine 7.200) denetiminde kalıyor. Nedeni: fatura yeni yıl dosyasından budanır (AP:506), ters kayıt da onunla gider, cari 6.000 fazla borçlu açılır | Geçer. ÖLÇÜLDÜ: cari 1.200. Aralık mahsubu iptalden ÖNCE yapıldıysa ön denetim bugünkü açık cümleyle durdurur ("Hesaplanan KDV 1.200,00 TL iken 200,00 TL oldu"); mahsup geri alınıp yeniden yapılır | Geçer (bugün) |
| Devirden SONRA, fatura arşivde | İptal yok (preflight.mjs:548 "Arşivde iptal yapılamaz"); yol iade ya da Devri Yenile | Aynı | Aynı |
| Devri Yenile oturumunda iptal | Bugünün tarihi K'den sonra → yukarıdaki denetimde takılır (koddan; DENENMEDİ) | 31.12 tarihli → aynı denetimden geçmesi beklenir (DENENMEDİ) | Bugünkü gibi |
| Stoklu satış (maliyet 3.000) | Stok hareketi silindiğinden 2026 kârı 2.000 değil 5.000 fazla; stok iadesi de iptal gününe alınmadıkça yanlış | 0 | 0 |

A'nın ek işi: ters kaydı yeni yıla taşıyan yeni tablo, yeni yıl kartına −6.000 satırı, 391'in dönemi, stok girişinin iptal günü, Devri Yenile / Geri Al. `para` paketinin dosyalarına girer.

### 2.3 S-MMI-3
GL:199 → "Yurt İçi Satışlar"; GL:202 → "Diğer Gelirler (Taksitli Satış, Kayıt Tahsilatları)". Ekran, PDF, Excel `CHART`'tan okur. 2.4.9 kopyası DEĞİŞMEZ; donmuş dönemde ad güncel plandan mı geliyor DOĞRULANMADI, parçanın ilk işi.
Değişecek beklentiler: test/hesap-plani-sinif-250, test/devir-d3-ileti, test/devir-d3-ileti-tum, test/kta2-g1-252. test/fixtures/devir-dz1-252-sakli-rapor.json eski sürümün gerçek çıktısıdır, DEĞİŞMEZ.
Muhasebe kâhininde 600 zaten "Yurt İçi Satışlar" (test/bagimsiz/muhasebe/model.py:159). Kullanıcı kılavuzunda bu adlar bulunamadı (aranan: "600").

### 2.4 S-MMI-4
- `EXPENSES`'e `finance: { label: "Finansman Gideri (Faiz, Kredi, Leasing, Faktoring)", account: "780" }`; liste ekrana sunucudan gelir (INV:4042).
- Tanınmayan / boş tür → 770.90. **TUZAK 1:** ekran, kullanıcı dokunmazsa seçili görünen "Diğer Giderler" yerine BOŞ gönderir (hof-invoices.js:600, 1193, 1829). İstemci "other" göndermezse dokunulmamış her gider 770.90'a düşer. Aynı kural gelen e-Fatura, tekrarlayan fatura ve kopyada.
- **TUZAK 2:** `postLines` (GL:677) alt hesap bilmez; "770.90" ana hesap sanılır. Satır { hesap 770, alt 770.90 } diye bölünür. **TUZAK 3:** alıştan iade hesabı asıl kalemin `gl_account`'undan alınır (INV:2061); yoksa eski türsüz faturanın iadesi 770.90'a, aslı 770'e düşer.

### 2.5 S-MMI-5
- Formda işaretsiz kutu: "KDV Payını İndirilecek KDV'ye Al (KDVK 29/4)"; altında pay ve uyarı: "Yalnız kazai hüküm ya da kanaat verici vesikayla değersiz hâle gelen alacakta (VUK 322)." Pay 0 ise kutu pasif, nedeni görünür: "Bu alacak faturadan doğmadığı için KDV payı yok."
- **Hangi fatura:** tek borç sırasının şüpheli payları (`item.doubtful`), devrin kullandığı dağıtımla aynı (PL:252 `doubtfulShares`, kayıtlara kayıt sırasıyla). Değersiz tutar payları bu sırayla tüketir; önce yazılmış Değersiz satırlarının tükettiği düşülür. İkinci sıra kuralı yazılmaz.
- **Pay:** fatura başına tutar × (KDV − tevkif edilen KDV) ÷ faturanın cariye yazılan tutarı, kuruşa yuvarlanır. Faturanın SON parçasında pay = faturanın KDV'si − önce yazılan paylar. Tevkifatsız faturada karar metninin formülüyle aynı; tevkifatlıda EK-3 §B3 dayanak.
- **Saklama:** pay yazım anında satırda saklanır, sonradan yeniden hesaplanmaz.
- **Madde:** B 659 (tutar − pay) + B 191 (pay) / A 120; ayırıcı bugünkü gibi 128 / 129'a çevirir. **TUZAK 4:** karşılık 659'da kalandan büyükse `loss.debit -= provisionUsed` (DGL) EKSİ borç yazar → S-F-5.
- 191 satırı mahsuba kendiliğinden girer (TAX figureTable her maddenin 191'ini okur). Elle eklenecekler: `expected()` 191 toplamı (LED:633 bloğu), KDV Özeti'nde yazıldığı ayda "Değersiz Alacak KDV İndirimi (KDVK 29/4)" satırı ve başlık toplamı.
- **Devredilmiş fatura:** pay satırının eki faturanın kimliğini taşır (`i.<fatura>`, lib/devir/doubtful-piece.mjs); KDV'si arşivden salt okunur okunur (`readArchiveInvoice`). Fatura bilinmiyorsa ya da arşiv açılamıyorsa pay 0 ve neden: "Alacağın faturası geçen yılın arşivinden okunamadı; KDV payı ayrılamaz."
- **Geri alma:** Değersiz satırı silinince pay da gider. **TUZAK 5:** Silinenler'den dönüş sütunları tek tek yazar (server/routes/accounts.mjs:2404–2408); yeni sütunlar eklenmezse pay kaybolur.

### 2.6 KDV indirim dönemi
Kaynak cümle: "alış faturası KDV indirim dönemi alanının defter satırına taşınması" (docs/erp/BILANCO.md:104). Okumam: SATIRIN GÜNÜ değil ETİKETİ taşınır. Madde fatura gününde kalır (gider faturanın yılında, madde dengede), 191 satırı dönemini taşır.
Yevmiye'de ve Büyük Defter'de hesap yanında "191 (KDV İndirim Dönemi: Ocak 2027)". Sayı değişmez. Etiket gösterim anında madde kimliğinden okunur; donmuş deftere sütun eklenmez.

## 3. Dosya tablosu
| Dosya | Ne değişir | Başka pakette de |
|---|---|---|
| server/lib/migrations.mjs | göç 69: §4'teki sütunlar | HEPSİ (tek göç, tek el) |
| server/lib/general-ledger.mjs | ters kayıt, `JOURNAL_CLASS`, iki ad, `postLines` alt hesap, Değersiz maddesi | `go`, `tablo` |
| server/routes/ledger.mjs | fatura okuması, `expected` 191, Değersiz payının okunması | `go`; `para` olası |
| server/lib/integrity-scope.mjs, integrity.mjs | süzgeç öneki; kilit izi | `go` olası |
| server/routes/invoices.mjs | `cancel` günü ve kilidi, `deleteInvoice`, gider türü yedeği, iade hesabı | `go`, `para` |
| server/lib/invoice-math.mjs | `EXPENSES`, `lineAccount` | `go` |
| server/routes/tax.mjs | dönem haritası (çift) | — |
| server/routes/report-center.mjs | KDV Özeti satırları ve toplamları; Yevmiye'de dönem etiketi | `go` (Gider Raporu), `tablo` (Yevmiye) |
| server/lib/bank/doubtful.mjs, doubtful-gl.mjs, server/routes/doubtful.mjs | pay hesabı, karşılık fazlası, yanıt alanları `vatShareMinor`, `vatShareWhy` | `go` (yalnız uyarı) |
| server/routes/accounts.mjs | `doubtfulEntry.add` / `reinsert` | `go`, `para` |
| server/lib/devir/plan-reader.mjs, plan.mjs | dönem haritaları; çiftin cari toplamından düşülmesi | `para` |
| client/assets/hof-invoices.js, hof-accounts.js | iptal cümlesi, gider türü varsayılanı; Değersiz formu | `go` |
| docs/kilavuz (HTML + PDF) | İptal, Gider Türü, Değersiz Alacak | HEPSİ (ders 42) |

## 4. Veri
| Tablo | Sütun | Tür / varsayılan | Eski veride |
|---|---|---|---|
| invoices | `cancel_date` | TEXT NOT NULL DEFAULT '' | '' → eski iptal deftere girmez, geçmiş değişmez |
| account_entries | `vat_minor` | INTEGER NOT NULL DEFAULT 0 | 0 |
| account_entries | `vat_detail` | TEXT NOT NULL DEFAULT '' ([{ fatura, tutar, pay }]) | '' |
- 2.5.3 / 2.5.4 verisi: göç hiçbir satırı doldurmaz, sayı değişmez; defter kuralının sürüm numarası yükselmez (eski veride türetme aynı).
- Yıl Sonu Devri, Devri Yenile: §2.2. Değersiz satırı kendi gününe göre budanır; payı arşivde kalır, 191'i vergi açılışına dönemiyle girer (PL vatCells).
- Yedekten dönüş: eski yedek göçle açılır. İki şirket: sütunlar şirketin kendi dosyasında.
- Dönem Kilidi: faturanın ayı kilitliyse iptal bugünkü gibi 409 (S-F-4).

## 5. Nasıl bozulur?
İptal → mahsup / mahsup → iptal; iptal ayı da mahsup edilmişse (o ayın fişi "güncel değil" olur, bugünkü yol). İptal + Sil + geri yükle; Sil + geri yükle. İade iptal → asıl fatura iptal. İki kişi aynı anda İptal Et (ikinci 409 `invoice-cancelled`).
EDM iptali tamam, program iptali yarıda (iz `invoice.e.cancelling`; `cancel_date` programa yazıldığı gün). İleri tarihli fatura. Şüpheli cari; Değersiz'li cari (ret sürer). Eski sürümde iptal edilmiş + yeni iptal aynı ayda. 2.4.9 kuralıyla bekleyen dondurma varken iptal (DENENMEDİ).
İkinci devir; aynı adlı iki cari (madde cari kimliğiyle). Değersiz payı alınan faturanın Düzenle ile oranı değişirse saklı pay kalır.

## 6. Kabul hücreleri
Ortak veri (O): 10.02.2026 satış 5.000 + 1.000; 12.02 alış (hizmet) 2.000 + 400. Tutarlar TL.
| # | Adım | Beklenen | Hangi yanlış kod ne verir |
|---|---|---|---|
| 1 | O; satış 20.02'de iptal; Şubat mahsubu | Yevmiye'de 3 madde; 120 borç 6.000 / alacak 6.000; mahsup H 0, İ 400, devreden 400 | Silme: 1 madde, 120 hareketi 0 / 0 |
| 2 | O; Şubat mahsubu; satış 05.03'te iptal | 28.02: 120 6.000, 600 5.000 A, 391 0, 360 600 A; fiş "güncel" | Silme: 120 0, 391 1.000 B, "güncel değil" |
| 3 | 2'nin devamı, Mart mahsubu | H −1.000, ödenecek 0, devreden 1.000; sonra 391 0, 190 1.000 | Tek taraflı ters kayıt 391'i açık bırakır; geçmişe yazan Şubat H'yi 0 yapar |
| 4 | 2, KDV Özeti | Şubat Hesaplanan 1.000, Ödenecek 600; Mart "İptal Edilen Satış Faturası" −1.000, devreden 1.000 | Yalnız defteri değiştiren: Şubat Hesaplanan 0 |
| 5 | O; Şubat mahsubu (devreden 400 için satışsız); alış 05.03'te iptal; Mart mahsubu | 28.02: 770 2.000, 320 2.400 A, 190 400; Mart İ −400, kullanılan devreden 400, sonuç 0; "azaltan kayıtlar" uyarısı YOK | Silme: 28.02'de 770 0, uyarı çıkar; iki kez düşen: Mart −800 |
| 6 | 12.02 alış 2.000 + 400, dönem Nisan; 05.03 iptal | İ: Şubat 0, Mart 0, Nisan 0 | Dönemi unutan 400 / −400 / 0; iptal ayına yazan 0 / −400 / 400 |
| 7 | 05.12 satış 1.000 + 200; 28.12 satış 5.000 + 1.000; 03.01 iptal; Aralık mahsubu; devir (S-F-1 = B) | 31.12: 600 1.000, mahsup 200; devir biter; yeni yılda cari 1.200 | A okuması devirsiz kodla: mahsup 1.200, devir durur, cari 7.200 |
| 8 | 7, mahsup iptalden ÖNCE (1.200) | Ön denetim durdurur, cümlede 1.200 ve 200; mahsup yinelenince 7'nin sayıları | Durdurmayan kod 391'de 1.000 bırakır |
| 9 | 7 devirden SONRA: yeni yıldan iptal; sonra Devri Yenile oturumunda iptal | Yeni yılda yol yok; oturumdan sonra yeni yıl cari 1.200, ters kayıt 31.12.2026 | Bugünün tarihini yazan: Bitir'de durur |
| 10 | O; 28.02 kilitli; 05.03 iptal (S-F-4 = A) | 409; mizan, cari, fiş değişmez | Kilidi atlayan: kilitli ayın carisi 6.000 düşer |
| 11 | 2.5.3'ün gerçek koduyla 2'nin verisi, 2.5.5'te açılır | 28.02: 120 0, 391 1.000 B (eskisi gibi) | `cancelled_at` okuyan: 120 6.000 |
| 12 | 12.01 ve 10.02'de 6.000'er satış, 20.02 şüpheli 6.000, ikinci fatura 05.03'te iptal | 28.02: 120 6.000, 128 6.000; 31.03: 120 0, 128 6.000 | İşaretsiz: 409 "6.000,00 TL fark" |
| 13 | Satış 10.000 + 2.000; 10.02 iade 5.000 + 1.000; iade 05.03'te iptal | 31.03: 610 0, 191 0, 120 12.000; 28.02: 610 5.000, 191 1.000 | 391'e yazan: 191 1.000, 391 fazladan 1.000 |
| 14 | O'nun satışı Sil ile silinir, geri yüklenir | Defterde hiç madde yok; belge "İptal Edildi" | `cancel_date` yazan Sil: Şubat 120 6.000 |
| 15 | Gider faturası: 2.500 + 500 Finansman; 1.000 + 200 türe dokunulmadan; 300 + 60 API'den tanınmayan tür | 780 2.500; 770 1.000 (770.90 değil); 770.90 300; 191 760 | İstemcisi düzeltilmemiş: 770.90 1.300 |
| 16 | Danışmanlık satışı 10.000; Mizan ekran / PDF / Excel | "600 Yurt İçi Satışlar" üçünde aynı | — |
| 17 | 8.400 + 1.680 fatura, şüpheli 10.080, karşılık 6.000, değersiz 10.080 | İşaretsiz: 129 6.000, 659 4.080. İşaretli: 129 6.000, 191 1.680, 659 2.400; KDV Özeti'nde o ay 1.680 | Tutarın %20'si: 2.016 |
| 18 | 17, karşılık 10.080 (S-F-5 = A) | 129 10.080, 191 1.680 / 128 10.080, 644 1.680 | Bugünkü çıkarma: 659 −1.680 |
| 19 | Fatura A 10.01: 5.000 + 1.000; B 10.02: 5.000 + 500; şüpheli 11.500; değersiz 8.000, sonra 3.500 | Pay 1.000 + 181,82 = 1.181,82; ikinci 318,18; toplam 1.500 | Ortalama 1.043,48; yeniden eskiye 916,67 |
| 20 | 100 + 10 fatura, değersiz 36,67 + 36,67 + 36,66 | 3,33 + 3,33 + 3,34 = 10,00 | Son parçayı ayırmayan: 9,99 |
| 21 | 20.12.2026 alış 2.000 + 400, dönem Ocak 2027 | 191 maddesi 20.12'de, etiketli; Aralık İ 0, Ocak İ 400 | Günü taşıyan: 31.12 mizanında 191 0 |
"Hangi yanlış kod geçerdi?": 1 tek başına mahsupta silmeyi ayırmaz (mahsup iki kodda aynı), bu yüzden madde sayısı okunur. 16 yalnız adı ölçer.

## 7. Komşular
`grep -rlE "<desen>" test --include=*.mjs --include=*.py --include=*.json | wc -l`: `/cancel` 138, `kdv-ozeti` 56, `vat-offset` 94, `write-off` 28, `expenseCode` 78, `vatPeriod|vat_period` 15.
İlk koşulacaklar: kdv-ozeti-mahsup-sonrasi-251, c7b-kdv-s4-250, c7b-kdv-donemi-250, banka-230-46-iade-iptal, s160-iptal-yollari-250, stopaj-tevkifat-iade-244, kilit-izi-alanlar-250, devir-d4a8-kdv-mahsup, defter-kaynak-iz-250; e2e senaryo-degersiz-iptal-m2t2-251, senaryo-kdv-mahsup-sonrasi-251.
Para çekirdeği: bütün mutabakat + güvenilirlik testleri (ders 60). Eski davranışı bekleyen test kırmızı olur; beklentisi karar numarasıyla değiştirilir.

## 8. Hız
- Her defter kuruluşu yeni iptalleri de okur (iptal başına +2 madde); etkisi iptal sayısıyla orantılı. LED:293'teki OR'un sorgu planı 100 bin satırda ölçülmedi.
- §2.1/6 yapılmazsa her iptal tam kapıya düşer; tam kapı 105 bin satırda 1.221 ms (ISC içindeki not, bu turda ölçülmedi).
- Değersiz formu: kuyruk yalnız o carinin; arşiv yalnız devredilmiş payda açılır.

## 9. Kodu görmeyenlere girdi
1. Kaydedilmiş fatura iptal edilince ilk maddesi kendi gününde kalır; iptal günü aynı hesaplarla, aynı tutarlarla ters madde yazılır. Hesaplar ilk maddenin hesaplarıdır. Güncellemeden önceki iptallerde ve silinen belgede madde yoktur.
2. Ters maddenin KDV'si iptal ayınındır; alışta iptal ayı ile KDV İndirim Dönemi'nden geç olanın. Şüpheli alacaktan düşmez.
3. Yıl sınırı, ekstre, peşin, kilitli ay, karşılık fazlası: S-F-1…5 yanıtlanmadan kâhine YAZILMAZ.
4. Gider türü "Finansman Gideri" 780; seçilmemiş / bilinmeyen tür 770.90; "Diğer Giderler" 770.
5. Değersiz alacakta kutu işaretliyse pay fatura fatura (eskiden yeniye), son parçada kalan; 191'e, yazıldığı ayda.

## 10. Bölünme ve süre
Sıra: ortak zemin (göç 69; `go` ile aynı el) → F1 → F2. İkisi de general-ledger, ledger ve report-center'a dokunduğundan aynı anda ÇALIŞMAZ; `go` ile ortak dosyalarda da sıra gerekir.
- **F1** (S-MMI-1, 3, 4, dönem etiketi; hücre 1–16, 21): yaklaşık 2–3 ajan saati. **F2** (S-MMI-5; hücre 17–20): yaklaşık 1,5–2 ajan saati. Sürenin çoğu test beklemesidir. Tam `npm test`, kâhin bakımı ve dar kontrol hariç.
- S-F-1 = A ya da S-F-2 = A ya da S-F-3 = A seçilirse iş para çekirdeğine ve `para` paketinin dosyalarına girer; ayrı parça ve ayrı tasarım ister, bu süre geçmez.
- Sıkışırsa önce F2, sonra dönem etiketi çıkar; S-MMI-1 bölünmez (§2.1'in 3–8. maddeleri birlikte girer).

## 11. SORULAR (para / KDV / defter kuralı — ders 43; yaygın program satırları GÖRÜŞ, belge okunmadı)
**S-F-1 — Aralık faturası Ocak'ta iptal edilirse ters kayıt hangi güne?** (28.12.2026: 5.000 + 1.000; iptal 03.01.2027)
- A: iptal günü. Aralık KDV'si 1.000 beyan edilir, Ocak −1.000; 2026 satışı 5.000 fazla, 2027 5.000 eksik. Kararın sözüne en yakın; bugünkü devir bunu taşıyamaz, ek iş büyük.
- **B (ÖNERİ): fatura yılının son günü (31.12.2026).** 2026 net 0, Ocak etkilenmez, devir değişmeden çalışır. Aralık mahsubu yapılmışsa geri alınıp yinelenir. e-Arşiv'in 8 günü Ocak başında biter; Aralık beyannamesinden önce olduğu DOĞRULANMADI.
  Zayıf yanı: beyanname verildikten sonra (ör. Mart'ta) iptal edilen Aralık faturası verilmiş ayı değiştirir.
- C: yıl sınırında bugünkü silme. — Uç durum böyle kalsın (BİLİNEN SINIR): devredilecek dosyada A'nın durması kaldığı için önerilmez.
- Mali müşavir metni (E3-S2) A'yı öneriyor; gerekçesi KDVK 35. Ayrılık kullanıcıya birlikte gösterilmeli. Yaygın programlarda: fiş iptali kendi döneminde ters fişle.
**S-F-2 — İptal edilen fatura cari ekstresinde görünsün mü?** (10.02 fatura 6.000, 05.03 iptal; 28.02 mizanı 120 = 6.000) — E3-S1 ile aynı soru.
- A: iki satır (+6.000, −6.000); ekstre = mizan. Borç sırası, taksit ve devir de bu satırları tanımak zorunda. **B (ÖNERİ, bu sürüm):** bugünkü gibi görünmez; 28.02 ekstresi 0. Karar metni yalnız defteri söylüyor. — Uç durum böyle kalsın (BİLİNEN SINIR) = B.
- Mali müşavir A'yı öneriyor. Yaygın programlarda: ekstrede iptal süzgeci (EK-3 §A1 Logo'yu anıyor).
**S-F-3 — Formda peşin alınmış faturanın iptali** (10.02 nakit 6.000; 05.03 iptal) — E3-S4 ile aynı soru.
- A: kasa 10.02'de kalır, 05.03'te 6.000 çıkar. **B (ÖNERİ, bu sürüm):** bugünkü gibi 10.02 girişi silinir; 28.02'de kasa 0, 120 6.000 görünür, iptalden sonra iki yolda da 0. — Uç durum böyle kalsın (BİLİNEN SINIR) = B.
**S-F-4 — Fatura ayı kilitli, iptal günü açık** (28.02 kilitli, 05.03 iptal)
- **A (ÖNERİ):** bugünkü gibi reddedilir; yol iade faturası ya da kilidi geriye almak. Neden: iptal kilitli ayın cari, kasa ve stok satırlarını da siler. B: izin ver (mali müşavirin türetmesi); ancak S-F-2 = A, S-F-3 = A ve stok iptal gününe alınırsa kilit bozulmaz. — Uç durum böyle kalsın = A.
**S-F-5 — Karşılık, KDV payı düşülünce kalan zarardan büyükse** (10.080 alacak, 10.080 karşılık, pay 1.680)
- **A (ÖNERİ):** fazla karşılık 1.680, 644 Konusu Kalmayan Karşılıklar'a gelir (EK-3 §B1 aynı sonuç). B: bu durumda kutu pasif, nedeni yazılı. — Uç durum böyle kalsın olamaz: bugünkü kod eksi borç yazar.
**S-F-6 — İptal edilmiş (ters kayıtlı) fatura Sil ile silinebilsin mi?** Bugün e-Belge izi olmayan iptal belgesi silinebilir (INV:4552); silinince 2. hücrenin Şubat'ı yeniden 391 1.000 borç verir.
- **A (ÖNERİ):** silinmez: "Bu belgenin iptali Ana Defter'e yazıldı; belge silinmez, “İptal Edildi” olarak kalır." Eski iptaller bugünkü gibi. B: silinir, iki madde de kalkar. — Uç durum böyle kalsın = B. Kaydedilmiş faturayı doğrudan Sil bugünkü gibi iz bırakmaz.

## 12. DOĞRULANMADI / OKUNMADI / DENENMEDİ
- Mevzuat (KDVK 29/3 sınırı, 29/4, 35; Aralık beyannamesinin son günü): ben doğrulamadım, mali müşavirde.
- DENENMEDİ: Devri Yenile oturumunda iptal, ikinci devir, POS'lu ve çekli fatura iptali, entegratörlü iptal, stoklu satış, S-MMI-3 / 4 / 5'in hiçbiri (yalnız kod okundu), ekran. Prototipte KDV Özeti, dönem haritası ve devir cari toplamı düzeltilmedi; onların sayıları HATAYI gösterir.
- OKUNMADI: Dönem Kilidi dondurmasının ad ve etiket saklaması, Kural Farkı'nın 2.4.9 kopyasıyla yeni iptalde davranışı, POS / banka masrafı faturasının ters kayıt günü, mobil özet, `para`, `tablo`, `kucuk` notları; `go` notunun yalnız başlıkları.
- SONRAKİ SÜRÜME: Satış Faturaları raporunda iptal edilenlerin ayrı bilgi satırı.
