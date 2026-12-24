# fatura — ÇÜRÜTME NOTU (tasarim.md'nin 12:11 hâli)

Kod: `/root/destek-ortam/ana-yk/aday-254` (2ea74165c). Kısaltmalar tasarımınki; FS = server/lib/financial-statements.mjs, SV = server/lib/stock-valuation.mjs, EK-3 = `../mm/MUHASEBELESTIRME-KURAL-KITABI-EK-3.md`.
"ÖLÇTÜM" = tasarımın kendi prototipi (`prototip.diff`) atılacak kopyaya uygulandı, betik `cz/cz-dene.mjs`, ham çıktı `cz/cikti.txt` (çıkış 0, T1–T6). Kopya silindi. Prototip ürün kodu değildir; sayılar tasarımın tarif ettiği yolun sonucudur.

## 1. Düzeltilmesi gerekenler (önem sırasıyla)

**1.1 YANLIŞ SAYI — KDV payında "son parça" kuralı fazla KDV indirir (§2.5 Pay).**
"Faturanın SON parçasında pay = faturanın KDV'si − önce yazılan paylar" yalnız faturanın TAMAMI değersiz yazılırsa doğrudur. Bir kısmı tahsil ya da iade edilmişse son (çoğu kez tek) parça KDV'nin tamamını alır.
- Fatura 10.000 + 2.000; 6.000 tahsil; kalan 6.000 değersiz. Karar metni (mmi-rapor.md S-MMI-5: değersiz tutar × KDV ÷ KDV dahil toplam): 6.000 × 2.000 ÷ 12.000 = **1.000**. Tasarımın kuralı: 2.000 − 0 = **2.000**.
- Doğru kural EK-3 B3 madde 3'te yazılı (tasarım okumamış): pay = yuvarla(faturadan bugüne kadar değersiz yazılan TOPLAM × KDV ÷ tutar) − önceki paylar. Tam yazımda kendiliğinden KDV'nin tamamına varır; ayrı "son parça" kuralı gerekmez.
- Hücre 20 bu kuralla 3,33 + 3,34 + 3,33 = 10,00 olur (73,34 × 10 ÷ 110 = 6,667 → 6,67). Beklenen değiştirilmeli. Hücre 17 ve 19 aynı kalır (elle yeniden hesaplandı).

**1.2 YANLIŞ SAYI — iadeli faturada pay (§2.5).** EK-3 B3 madde 1: bağlı satıştan iade varsa hem KDV hem tutar iade düşülmüş hâliyle. Tasarımda yok.
- 5.000 + 1.000 (%20) ve 5.000 + 500 (%10), toplam 11.500; %20'lik kalem iade (6.000); kalan 5.500 değersiz. Doğru 500. İadeyi düşmeyen orantı 5.500 × 1.500 ÷ 11.500 = 717,39; "son parça" kuralı 1.500.

**1.3 YANLIŞ SAYI, bugün yok — STOKLU ALIŞ iptali ara dönem kârını düşürür (§2.1 okuma tablosu "Stok, maliyet").**
Tasarım yalnız satış yönünü sayıyor. Satışların maliyeti = dönem başı stok + 153'ün defter hareketi − dönem sonu stok (FS:102–122); dönem sonu stok `stock_moves`'tan okunur (SV loadValuationInput). İptal hareketi siler, ama artık 153'te madde kalır.
- ÖLÇTÜM (T1): 12.02 mal alışı 2.000 + 400, hiç satış yok, 05.03 iptal. 1 Ocak–28 Şubat Gelir Tablosu: iptalden önce maliyet 0, kâr 0; sonra maliyet **2.000**, kâr **−2.000** ve `stok-153-farki` uyarısı (FS:309). 05.03'te kâr 0.
- Bugünkü silmede bu fark doğmaz (153 maddesi de kalkar): yeni bir yanlış sayıdır, ekranı `tablo` paketiyle aynı sürümde görünür olur.
- ÖLÇTÜM (T2, satış yönü): aynı dönemin kârı iptalden önce 2.000, sonra 5.000. Yani iki yönde de "28.02 Gelir Tablosu değişmez" iddiası stoklu faturada doğru değil.
- Dar yol önerisi (GÖSTERİLEMEDİ, denenmedi): stok ekranı ve hareketler aynen kalır; yalnız değerleme okuması, `cancel_date` dolu faturanın stoklu kalemlerini `invoice_lines`'tan fatura gününde giriş / çıkış, iptal gününde tersi olarak ekler. Alınmazsa İKİ yön de BİLİNEN SINIR'a sayısıyla yazılmalı ve `tablo` paketine bildirilmeli.

**1.4 GEÇMİŞ DEĞİŞİYOR — şüpheli caride İADE iptali (§2.1/5 "asıl maddenin alacağı da işaretlenir").**
İşaret, iadenin şüpheliden düştüğü payı geriye dönük kaldırır; "fatura günü ile iptal günü arasında değişmez" sözü burada tutmaz.
- ÖLÇTÜM (T3): 10.01 satış 12.000; 20.02 şüpheli 12.000 ve karşılık 12.000; 25.02 iade 6.000; iade 05.03'te iptal. 28.02 mizanı önce 120 0, 128 6.000, 129 −6.000, **644 −6.000**; sonra 120 **−6.000**, 128 12.000, 129 −12.000, **644 0**. Şubat kârı 6.000 azalır.
- İkinci yükleyici de yalnız kaydedilmiş iadeyi okuduğundan (doubtful.mjs:160) işaretsiz bırakmak çözüm değildir. En dar yol: BİLİNEN SINIR + hücre + tasarımda açık cümle. Hücre 12 yalnız satış yönünü sınadığı için bunu göstermez.

**1.5 YIL SINIRI — önerilen B, mahsubu yapılmış Aralık'ta kararın düzelttiği hatayı geri getirir (§2.2, S-F-1).**
Tasarımın kendi ölçümü ("B 31 Aralik, mahsup once"): iptalden sonra 31.12 mizanında 391 = **1.000 BORÇ**, 360 = 1.200. S-MMI-1'in "Bugün" bölümündeki hatanın aynısı; A'nın karar gerekçesi "verilmiş beyannameyi bozmaz" idi.
Soru metnindeki B satırına bu sayı yazılmalı. Yalnız "geri alınıp yinelenir" demek yetmez: Aralık beyannamesi verildiyse yinelenen mahsup (200) beyan edilenle (1.200) tutmaz.

**1.6 SIRA — aynı gün iptalde ters kayıt asıl maddeden ÖNCE görünür (§2.1/4).** İki madde aynı sınıf (20) ve aynı `seq` taşır; `journalSort` sonra kimliğe bakar, "invoice-cancel:" < "invoice:" ("-" < ":"; node ile denendi).
EK-3 A0 "önce asıl, sonra ters madde" der. Çözüm: sınıf 20 değil, 22 ile 31 arasında boş bir sayı (ör. 23). S-F-1 = B'de 31.12 tarihli faturada da görülür.

**1.7 METİN — "Finansman Gideri" Gider raporunda "Diğer Giderler" adıyla çıkar (§2.4 "liste ekrana sunucudan gelir").** Rapor Merkezi'nin kendi elle yazılmış ad listesi var (RC:2569) ve bilinmeyen koda "Diğer Giderler" yazar (RC satırı `EXPENSE[row.code] || "Diğer Giderler"`).
Aynı ayda iki "Diğer Giderler" satırı görünür (780 ve 770). Liste `EXPENSES`'ten okunmalı; hücre 15'e rapor adı eklenmeli.

## 2. Atlanan komşular
Arama: `grep -rnE "status *(=|<>|IN) *\(?'(issued|cancelled)'" server`, `grep -rn "ledger()…(build|book|check|expected)" server`, `grep -rln "try_vat\|try_withheld\|try_stoppage" server`, `grep -rn "EXPENSES\b" server`, `grep -rn "fromBank\|journalLines(" server`.
1. **Stopaj ve Tevkifat Özeti** (`stopaj-tevkifat`, RC:2592–2640; yalnız `issued`). Kendi notu "defterle (193 / 360 hareketi) ve KDV Özeti'yle aynı sayıyı verir" der. ÖLÇTÜM (T4): 12.02 alış 5.000 + 1.000, tevkifat 900, 05.03 iptal →
   28.02 mizanı 360 = 900 kalır, Şubat raporu 900 → **0**, Mart raporunda eksi satır yok. KDV Özeti'nin "Alıcı Olarak Kesilen Tevkifat" satırı §2.1/8'le düzelince iki rapor birbirini de tutmaz. Çift bu rapora da girmeli.
2. **KDV'li banka masrafında Ters Kaydet** (vouchers.mjs:558 → `cancel(fromBank)`). ÖLÇTÜM (T6): 10.02 masraf 120, 05.03 Ters Kaydet → 28.02'de 102 geri gelir (100.000), ama 770 100 + 191 20 kalır ve **320 = −120** (bankaya hiç olmamış borç).
   Diğer banka fişlerinin ters kaydı kilit yoksa ASIL günde yazılır (vouchers.mjs reverseInside). Tasarım §12'de "okunmadı" diyor; karar gerekir: bu yolda `cancel_date` = masrafın günü yazılırsa iki yan aynı günde kapanır (en dar yol; iz kalır). İşlem Kartı da (movements.mjs:345) iptal edilen masrafta artık çift maddeyi gösterir.
3. **Sil, S-MMI-1'i dolanır.** Kaydedilmiş fatura Sil ile silinince `cancel()` çağrılır, `cancel_date` boş kalır (INV:4571–4574); silme engellerinde KDV mahsubu denetimi yok (`deleteBlock`). Mahsubu yapılmış Şubat faturası Sil'lenince 391 1.000 BORÇ aynen çıkar. Tasarım bunu S-F-6'nın son cümlesine gömüyor; ayrı soru olmalı (bkz. 4).
4. **Arşiv okuması (tuzak):** `INVOICE_SQL` (INV:617) göç görmemiş arşiv dosyasına salt okunur koşulur (`readArchiveInvoice`; INV:674). Sütun listesine `cancel_date` eklenirse eski arşivde sorgu hata verir, `withArchiveDb` null döner: arşiv faturasına iade ve yeni KDV payı "arşiv açılamadı"ya düşer. Tasarıma "INVOICE_SQL'e eklenmez" yazılmalı.
5. **LED:293 sütun denetimi:** `cancel_date` okuması `hasColumn` ile korunmalı (prototipte var, §2.1/3'te yazmıyor).
6. **KDV Özeti'nde 0 / 0 ay:** tek faturası aynı ay iptal edilen ayda çift 391 satırı bırakır; `vatView` ayları net 0'ı süzmeden alır (tax.mjs:548–550), mahsup ise "KDV hareketi yok" diye reddeder (preview). "Mahsup Edilmemiş Ay" notunda çözülemeyen bir ay çıkabilir: GÖSTERİLEMEDİ (not metni denenmedi); kod ajanı baksın. Devir ön denetimi 0 / 0 ayı süzüyor (PR `kdvMahsupsuzAylar`), orada sorun yok.
7. **Serbest Meslek defteri:** EK-3 J(5) kutu kapalı ve nedeni yazılı olsun der; tasarımda yok (Defter Türü `accounting.bookType` okunabilir, INV:46). Vesika açıklaması için EK-3 B2 yazı alanı ister; bu yeni alan, baş mimar karar versin.
8. SMM'de stopaj: tasarımın paydası cariye yazılan tutar (stopaj düşülmüş), karar metni "KDV dahil toplam". 10.000 + 2.000, stopaj 2.000, alacak 10.000: pay 2.000 ya da 1.666,67. Tasarım yalnız tevkifatı anıyor; madde 7 kabul edilirse konu düşer.

## 3. Kabul hücreleri
Elle yeniden hesaplandı, DOĞRU: 1, 2, 3, 4, 5, 6, 7, 8, 11, 12, 13, 15, 17, 18, 19, 21. Hücre 3'ün Mart mahsubu tasarımda "ÖLÇÜLDÜ" yazıyor ama ham çıktıda yalnız KDV Özeti var; ÖLÇTÜM (T5): H −1.000, devreden 1.000, 190 1.000, 391 0 — sonuç doğru.
- **20:** beklenen 1.1'e göre değişir. 19 ve 20 "KDV − önceki paylar" yanlışını GEÇİRİR (ikisinde de fatura tümüyle değersiz yazılıyor).
- **12:** iade yönünü görmez (1.4). **15:** ana hesap 770 iki kodda da 1.300; hücre alt hesabı (770.90) ayrı okumalı.
- **1:** maddelerin SIRASI da okunmalı (1.6).

Eksik hücreler (beklenenler karar metninden ya da kural kitabından):
| # | Adım | Beklenen | Yanlış kod |
|---|---|---|---|
| E1 | 10.000 + 2.000; 6.000 tahsil; 6.000 değersiz, kutu işaretli | 191 1.000, 659 5.000 (karşılıksız) | "son parça" 2.000 |
| E2 | 1.2'deki iadeli iki oranlı fatura | pay 500 | 717,39 / 1.500 |
| E3 | Borç Yaz 2.000 (vadesi önce) + fatura 5.000 + 1.000; şüpheli 8.000; değersiz 5.000 (EK-3 B3.2) | pay 500 | bütün tutara orantı 625 (5.000 × 1.000 ÷ 8.000); yalnız faturaya yazan 833,33 |
| E4 | 17 → Değersiz satırını sil → Silinenler'den geri yükle | 191 1.680 → 0 → 1.680 | TUZAK 5: dönüşte 0 (tasarımda hücresi YOK) |
| E5 | 17'nin faturası 2026'da, devir, 2027'de değersiz | pay 1.680, arşivden; Şubat 2027 KDV Özeti'nde | 0 |
| E6 | 12.02 mal alışı 2.000 + 400, satış yok, 05.03 iptal; 28.02 Gelir Tablosu | kâr 0 | bugünkü tasarım −2.000 |
| E7 | 12.02 alış 5.000 + 1.000, tevkifat 900; 05.03 iptal | Stopaj ve Tevkifat: Şubat 900, Mart −900; 360 28.02'de 900 A, 31.03'te 0 | Şubat 0 |
| E8 | T3 (şüpheli caride iade iptali) | karar gerekir ya da BİLİNEN SINIR sayısı | — |
| E9 | T6 (KDV'li masraf, Ters Kaydet) | 28.02'de 320 = 0 | 320 −120 |

## 4. Sorular
- **S-F-1:** gerçek soru; karar yıl sınırını söylemiyor (2.5.4-PLAN-TASLAK.md:290 da sorulmasını istiyor). Eksik: 1.5'teki sayı ve mali müşavirin B'si (EK-3 E3-S2: fatura ayı AÇIKSA 31.12, değilse iptal günü). O karma yolun "değilse" kolu devirde durur (tasarımın A ölçümü) — soruda söylenmeli. A seçilirse **E3-S3** (600 / 610 / 681) de sorulur; tasarımda hiç anılmıyor.
- **S-F-2, S-F-3:** gerçek soru. S-F-3'e KDV'li banka masrafı (2.2) eklenmeli.
- **S-F-4:** karar metni kısmen yanıtlıyor: "geçmiş ve kilitli dönem değişmez" ve "yeni engel getirmez". Bugünkü ret yeni engel değildir; S-F-2 = B ve S-F-3 = B iken izin vermek kilitli ayın cari, kasa, stok satırını siler. Bağımsız soru değil, S-F-2 / S-F-3'ün SONUCU olarak gösterilmeli; mali müşavir (EK-3 A0) aksini türetmiş, ayrılık yazılmalı.
- **S-F-5:** iki seçenek de geçerli; EK-3 B1 A'yı 29/4 parantezinden türetiyor. Öneri değişmez.
- **S-F-6:** gerçek soru, ama eksik soruluyor.
- **SORULMAMIŞ (defter / KDV kuralı):**
  1. Mahsubu yapılmış aydaki KAYDEDİLMİŞ fatura doğrudan Sil'lenebilsin mi (2.3)? Örnek: Şubat mahsubu 600; Sil → 391 1.000 borç. Seçenekler: ret + İptal Et'e yönlendir / bugünkü gibi / uç durum böyle kalsın.
  2. **E3-S5:** KDV payı indirilen değersiz alacak sonradan tahsil edilirse (10.080; pay 1.680; tahsilat 3.024). EK-3 "bu sürümde normal tahsilat, BİLİNEN SINIR" öneriyor; F2 ile aynı anda doğan bir durum, tasarımda yok.

## 5. Çürütülemeyen ana iddialar
Koddan: defter faturayı yalnız `issued` okur (LED:293); iptal cari satırını, peşini, stoğu, kartı, çeki siler (INV:3812–3832); Defter Mutabakatı bütün zamanlarla karşılaştırır (LED:697–699), bu yüzden çift yeşil kalır;
hesapların asıldan kopyalanması gereği (`oldReturnVat`, GL:718, 734); ISC:693 süzgeci; `postLines` alt hesap bilmez (GL:677); istemci dokunulmamış türü boş gönderir (hof-invoices.js:600, 1193, 1829); `reinsert` sütunları tek tek yazar (accounts.mjs:2404); `vat_period` zaten var ve üç yerde okunur.
Çıktıdan (yeniden KOŞULMADI, okundu): A'da devrin durması, B'de geçmesi, mahsup önceyse ön denetimin durdurması.
Bakıp sorun bulmadığım: iptalden sonra carinin silinmesi (fatura iptal de olsa hareket sayılır, account-movements.mjs:22 → 409, çift defterden düşmez); eksi Hesaplanan KDV'li mahsup fişi (`vatOffsetLines` GL:333).
Bölünme (F1 → F2, `go` ile sıralı) doğru: ikisi de GL, LED ve RC'ye yazar. Stopaj raporu ve RC:2569 F1'e girer.

## 6. GÖSTERİLEMEDİ / OKUNMADI
- Denenmedi: Devri Yenile oturumunda iptal, ikinci devir, POS / çekli iptal, entegratörlü iptal, S-MMI-3 / 4 / 5'in kodu (yok), ekran, 100 bin satır hızı, 2.4.9 kuralıyla bekleyen dondurma varken iptal (ledger-rule-249/ledger-rows.mjs:111 yalnız `issued` okur).
- Okunmadı: kaynak sırasında iade bağlı faturanın şüpheli payının nasıl düştüğü (E2'nin 5.500'ü kuyruktan doğrulanmalı); e2e dosyaları; `para`, `tablo`, `go`, `kucuk` notları.

## ÖNERİ (kapsam dışı)
- KDV Özeti'ne "beyannamede İndirimler 103" ipucu (EK-3 A0).
