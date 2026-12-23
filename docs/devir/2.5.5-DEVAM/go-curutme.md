# go — ÇÜRÜTME NOTU (bağımsız inceleme; tasarim.md 23.12 12:02 hâli)

Kod: `/root/destek-ortam/ana-yk/aday-254`. Kısaltmalar tasarımdaki gibi (ACC, OI, AL, LA, GL, LED, INV); DBT = server/lib/bank/doubtful.mjs · DGL = server/lib/doubtful-gl.mjs · KAR = test/bagimsiz/cari/KARARLAR.md ·
IS252 = docs/2.5.2-IS-LISTESI.md. Denemeler: `go/cz/dene-kuyruk.mjs`, `go/cz/dene-program.mjs` → `go/cz/dene.txt` (çıkış 0; karşılık satırı benzetim: `source 'expense'` satırı doğrudan yazıldı, program kodu değişmedi).

## 1. Düzeltilmesi gerekenler

### Yanlış sayı / çıkmaz
1. **Karşılığı yazılmış ödemede yeniden avans doğarsa yol yok.** H2'den sonra 01.10 Alacak Yaz silinirse (ya da ödemenin kapattığı fatura iptal edilirse) A'nın 3.000'i açılır. Denendi (K1): kalem yokken `o:+3000` oluyor. Tasarımda:
   - satırda `avansLeft` > 0, etiket "Verilen Avans (Karşılığı Girilmedi)", düğme **Karşılığını Yaz** (§2.5);
   - ama ucun `closed` cümlesi "Bu ödemenin karşılığı girilmiş ya da ödeme kapanmış" (§2.4) ve `expense-offsets`'in İŞARETLİ ödemede ne yapacağı hiç yazılmamış. Yazan ajan ya reddeder (düğme var, iş yok) ya ikinci karşılık satırı ekler
     (`pairOf` tekil düşünülmüş; Silinenler yükü tek `expense: { id, amount }` → ikinci satır geri alınmaz).
   Yazılacak kural: işaretli ödemede var olan karşılık BÜYÜR (K' = K + kalan, A' = P − K'); K = 0 ise satır açılır; ödeme başına en çok bir karşılık. Dayanak karar: S-PG-6 / G7 "kalemin KALANI kadar" (KAR Y35-6). Yeni soru gerekmez.
2. **Şüpheli alacak karşılıktan düşer (komşu tasarımda yok).** `doubtfulCredits` "alacak" satırlarını yalnız `source <> 'invoice'` diye süzer (DBT:140) → `expense` satırı şüpheliye TAHSİLAT gibi girer. Tasarım dosya tablosunda DBT ve DGL yok.
   Yol: Diğer türlü caride çift → tür Müşteri yapılır (kilitsiz, kayıtsız caride serbest: ACC:1017–1027; tasarım §2.3 "tür sonradan Müşteri olursa çift durur" diyor) → Şüpheliye Al. Denendi: borç 1.000 (01.09), çift 9.000 (20.09), Şüpheliye Al 1.000 (10.09):
   çiftsiz kayıt "Şüpheli Alacakta", çiftli kayıt **"Tahsil Edildi"**; ikisinde de bakiye 1.000. Yani 128 boşalır, tahsilat yokken alacak tahsil edilmiş görünür.
   Düzeltme İKİ yerde birlikte: DBT:140 süzgeci + yevmiye satırına `doubtful: { skip: true }` (GL; DGL:157, 326). Yalnız biri değişirse iki yükleyici ayrışır, kapı yazımı reddedebilir (kapının tepkisi denenmedi).
3. **Kutuyu Düzelt'te işaretlerken ekran başka, sunucu başka sayı söyler.** Sunucu A'yı bugünkü dağılımdan alır (§2.3 `true`), bilgi satırı `open-payable`'ı ödeme tarihinde ölçer (§2.4, §2.5). Denendi (K2): 16.10 işaretsiz ödeme 5.000, 25.10 Alacak Yaz 4.000 →
   ödemenin avansı bugün 1.000 (yazılacak K = 1.000), 16.10 sonunda açık borç 0 → ekran "tamamı gider" (5.000) der. H11'in verisiyle de olur (ekran 9.000, sunucu 7.000).
   En dar çözüm: düzeltmede işaretsiz ödeme için satırdaki `avansLeft` yazılsın; `open-payable` yalnız yeni ödemede ve cari değişiminde.
4. **Aynı istekte `expense: true` + tutar / tarih / cari değişimi tanımsız.** "Bugünkü bağsız dağılımda kapattığı kısım" ESKİ tutar ve cariyle mi, yenisiyle mi? Yazılmalı: önce alanlar yazılır, sonra ölçülür; cari değiştiyse S-KS35-4.

### Karara aykırı / eksik kural
5. **Çek / senetle verilen avansın etiketi.** Tasarım "Çek / senet ve ciro avansı … 'Tahsil Edilecek Borç' AYNEN" diyor, dayanağı IS252:445 (03.12). Daha SONRAKİ kullanıcı kararının kaydı (S-DKKCSE-1 = A; IS252:489 ve sorunun metni :320, 04.12) örnekte aynı kalemi
   "cari 9.000 'Verilen Avans (Karşılığı Girilmedi)'" diye adlandırıyor. İki kayıt çelişiyor; kâhin "ciro avansının kalemi değişmez" der (KAR Y35-7), verilen çek için susar. Ana oturum hangisinin geçtiğini yazmalı (öneri: sonraki karar; elle Ödeme + verilen çek). Etkisi:
   zil grubu, "Verilen Avanslar" süzgeci ve S-GO-2'nin A seçeneği etikete bağlı.
6. **İşaretli ödeme Müşteri carisine taşınırsa** ne olacağı yazılmamış; `expense` gönderilmeyen PUT "değişmez" sayıldığından çift müşteriye taşınır ve 2. maddeyi doğurur. Kâhinin kuralı RET (KAR Y35-5 "Yeni cari Müşteri türlüyse → RET G9"). Sözleşmeye: 409 `expense-customer`.
7. **Varsayılanın kapanması.** Onaylı metin: "işaretsiz kaydedilirse kapanır" (pg-tasarim.md §3.2, §7.2 adım 2). Sözleşmede `expenseDefault` yoksa "değişmez" ve bu kutu yalnız Gider Ödemesi işaretliyken görünür (§2.5) → kutuyu kaldıran kullanıcıda varsayılan kapanmaz.
   Ekran ajanına açıkça: kutu görünür ve işaretsiz kaydedilirse `expense: false, expenseDefault: false`. Kutu GİZLİYSE (fatura seçildi) hiçbiri gönderilmez — bugünkü cümle yalnız `expense`'i söylüyor.
8. **`expense_open_minor` okunmuyor.** §2.6 ve dosya tablosu AL:14 / :26'ya yalnız `gl_reason` ekliyor. Yanıttaki `expense.open` ve K = 0 olan işaretli ödeme (karşılık satırı yok) ancak bu kolondan bilinir. Aynı kolonlar `entryOf`'un SELECT'inde (ACC:1401) de yok: Düzelt "önceki"yi,
   Sil de Silinenler yükünü oradan alır. İki yer tabloya girsin; yoksa geri alınan K = 0 ödeme işaretini kaybeder.
9. **`addEntry` yalnız `id` ile yetmez.** "Karşılık 1 ms önce" için `created_at` de dışarıdan verilmeli; addEntry onu kendisi `now()` yazar (ACC:1168–1196).
10. **Neden = İndirim, sonra cari türü değişir.** Madde B 611 / A 320 (ya da 336) olur; "yalnız müşteride" koşulu yalnız yazım anında. Yazılmalı: 611 kalır (kaydın nedeni değişmedi) ve Düzelt'te `reason` gönderilmez. Ayrıca `reason-invalid` yalnız `reason` DOLU gelirse;
    ekran her kayıtta `reason: ""` gönderirse tedarikçinin Alacak Yaz'ı 400 alır (cümle iki okumalı).

### Metin
11. H12'nin "Tedarikçide şüpheli 1.000" cümlesi programda kurulamaz (bkz. 3).
12. §2.2 "`openPayableAt` → `buildObligations`": girdi `withExtras`'tan geçmeli (devirli dosyanın ödeme rolündeki satırları ve kilit bilgisi yalnız orada — OI:337, 326). Süzgeç satırlara ve mahsuplara, ekten önce uygulanır.

## 2. Atlanan komşular
Aramalar: `grep -rnE "(INSERT INTO|UPDATE|DELETE FROM) +account_entries" server` · `grep -rn "source <> 'invoice'"` · `grep -rnE "accountSettleInput|batchSettleInput|buildObligations\("` · `grep -rn "\"610\"\|610.90"`.
- DBT:140 (yukarıda 2) — tek gerçek para komşusu. DBT:722 ve :732 yalnız tahsilat okur, etkilenmez.
- plan-transfer.mjs:557, 677 (cari satırını karta taşıma) yalnız `kind = 'in'` → çifte ulaşamaz. Tasarımın "denenmedi" dediği :123 yalnız önizleme netidir; yol zaten kapalı (2.4.5 madde 2).
- ledger-opening.mjs:61: `expense` süzülmüyor ama satır açılış işareti istediğinden girmez.
- `para` paketi OI:337 `withExtras`'ı ve preflight / plan-reader'ı değiştiriyor (para/tasarim.md:69–71, 116, 118): geçmiş girdisi `accountSettleInput` çıktısından yazılacak → çift ayıklaması OI:341'de kalırsa geçmişe temiz girer. Tasarımdaki
  "DOĞRULANMADI" kapatılabilir: OI iki pakette ORTAK dosya; hangi paket önce birleşirse öbürü üstüne kurulur.

## 3. Kabul hücreleri (elle yeniden hesaplandı)
Sayıları doğru: H1, H3–H11, H13, H16–H20. Sorunlular:
- **H12 kurulamaz.** Tedarikçide Şüpheliye Al 409 `doubtful-customer-only` (denendi; DBT:1135); kayıtlı carinin türü de değişmez, 409 `account-doubtful-open` (denendi; ACC:1027). S-KS35-5 yalnız 2. maddedeki yolla yaşar. Yerine: Diğer; borç 1.000 (01.09); Gider Ödemesi 9.000 (20.09);
  tür Müşteri; Şüpheliye Al 1.000 (10.09) → şüpheli kalan 1.000, bakiye 1.000. Yanlış kod: kalan 0, "Tahsil Edildi".
- **H2, H7 yanlış okunabilir.** Mizan ana hesabı toplar (trialBalance `line.account`, GL:1006–1036; denendi: Alacak Yaz 3.000 → 770 satırı +3.000, 770.90 diye satır yok). H2'de Mizan 770 = **12.000** (9.000 + 3.000) çıkar; hücre bunu "bölme yok" hatasının sayısı diye yazıyor.
  H7'de 15.000. Hücreye "Gelir Tablosu / Yevmiye'de 770 (alt hesapsız) 9.000 ve 770.90 3.000; Mizan 770 12.000; bölme yoksa Mizan 15.000" yazılmalı.
- **H15 bu tarihte koşmaz.** Bugün 05.11.2026 iken 31.12.2026 devri "Yıl Henüz Bitmedi" ile durur (devir/iletiler.mjs:212–213). Hücreye ayrı saat: ör. 05.01.2027.
- H14: gider faturasının tarihi yok; Kira satırı ay ay olduğundan 10.000 yalnız fatura da Ekim'deyse tek satırdır.
Eksik hücreler:
- E1 H2 + 01.10 Alacak Yaz silinir → avans 3.000; Karşılığını Yaz → TEK karşılık 12.000, bakiye 0, 770 (alt hesapsız) 12.000. Ret eden kod: 3.000 borçlu kalır; ikinci satır yazan: ödeme silinip geri alınınca 3.000 borçlu.
- E2 K2 verisi: Düzelt'te kutu → ekran 1.000, karşılık 1.000, bakiye 0. Tarihte ölçen: 5.000, 4.000 alacaklı.
- E3 H1'in ödemesi Müşteri carisine taşınır → 409, iki caride sayı değişmez.
- E4 kutu kaldırılıp kaydedilir → sonraki ödemede kutu işaretsiz.
- E5 kasa "Engelle" iken Gider Ödemesi → 409; cari 0 hareket (§5 madde 1 listede var, hücresi yok).
- E6 H16'dan sonra tür Tedarikçi → 611 = 1.750 kalır.
- E7 kısmen faturayla kapanan ödeme: 16.10 ödeme 9.000 (işaretsiz), 20.10 alış 4.000, Karşılığını Yaz → K 5.000; ödeme 9.000 → 6.000 → K 2.000, bakiye 0, faturanın Kalan'ı 0. A'yı 0 sayan: K 6.000, 4.000 alacaklı.

## 4. Sorular
- **S-GO-1:** gerçek soru (S-PG kararları bağlı ödemenin fazlasını söylemiyor; G9 yalnız işareti yasaklar). A, "fatura ödemesi gider değildir" gerekçesiyle (pg-tasarim.md §3.1) uyumlu. Sorulsun.
- **S-GO-2:** gerçek soru ama eksik sunulmuş. Verilmiş karar S-C5C-2 = A "'Diğer' türündeki cariye gider; yalnız Tedarikçi elenir" (docs/2.5.1-IS-LISTESI.md:275) soruda anılmalı: A bu kararı daraltır. Ayrıca kapsamı 5. maddeye bağlı: çekle ödenen kira etikete girmezse
  A seçilse bile hatırlatma gider. Kod dayanağı doğru (whatsapp/queue.mjs:158–161, 577).
- **Sorulmamış:** 5. madde (çek avansının etiketi) — para değil görünen ad; iki karar kaydı çeliştiği için ana oturum karara bağlar, kullanıcıya gösterir.
- 1. ve 2. madde soru DEĞİL: S-PG-6 / G7 ve S-KS35-5 yanıtlıyor.

## 5. Çürütülemeyen ana iddialar
- Çift ayıklamasının yeri doğru: bütün kuyruk / kapama girdileri OI:129 ve OI:341'den geçiyor (INV:844, 936, 984, 995, 2730; plan-reader:505, 917; DBT:211; yaşlandırma OI:388 üzerinden). `withExtras`'a konmaması doğru (INV:936, 984, 2730 onu çağırmıyor).
- Karşılığı tek başına değiştiren yol: PUT, DELETE ve POS silme (ACC:2445) `requireEntryRight`'tan geçer → tek 409 yeter. Mahsup hem listede hem doğrudan istekte `source = ''` arar (INV:5015, 5035). Geri yükleme kaynaklı satırı reddeder (ACC:2644 işlevi, "başka bir modülden" cümlesi).
- Kilitli dönem: çift aynı tarihi taşır; PUT eski ve yeni tarihi, POST / DELETE tarihi denetler (ACC:1174, 1588, 1593, 1660; PUT'ta yeni tarih entryInput'ta).
- 611 hesap planında yok, Gelir Tablosu eşlemesi hazır (financial-statements.mjs:47). KDV satırı doğmaz. Cari kontrol toplamı kaynağa bakmadan doğru işaretler (LED:1150–1156) → Mutabakat Testi'nde yeni beklenen gerekmez.
- Kapı tuzağı doğru: tanınmayan kaynak tam kapıya düşer (integrity-scope.mjs:211).
- `expense_open_minor` gerekli: H6 türetmeyle kurulamıyor (hesap doğru).
- Bölünme: iki ajan aynı dosyaya yazmıyor (client ↔ server). `mobile-write.mjs` + `client/mobil/yazma.js` tablo satırı ikiye ayrılmalı; bugün tek satırda.

## 6. GÖSTERİLEMEDİ / OKUNMADI
- Kapının, yalnız bir şüpheli yükleyicisi değişirse yazımı reddettiği: GÖSTERİLEMEDİ (okuma).
- Değersiz'li caride silinen Alacak Yaz'ın Silinenler'den sorusuz geri dönmesi: `restoreEntry`'de denetim yok (okuma); koşu yanlış uçla 404 aldı, sonuç yok. Karar "yeni" kaydı söylüyor → itiraz değil.
- Hız, tarayıcı, Devri Yenile, mobil yanıtın alanları (mobile.mjs:91 cari kartını iç uçtan alıyor; süzme okunmadı), hof-invoices.js, eski kural klasörü `ledger-rule-249`: OKUNMADI / denenmedi. `fatura/tasarim.md` yoktu; o paketle çakışma denetlenmedi.
