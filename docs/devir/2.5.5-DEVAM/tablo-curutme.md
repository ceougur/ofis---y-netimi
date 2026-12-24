# `tablo` tasarımının çürütülmesi (23.12.2026)
Kod: `/root/destek-ortam/ana-yk/aday-254` = 2ea74165c. Kısaltmalar tasarımdaki gibi (FS, FSR, FSW, RC, RCC). "T §" = tasarım bölümü. Denemeler: `tablo/cz/`.
HÜKÜM: Bu hâliyle kod BAŞLAMASIN. 1.1-1.8 tasarıma işlenince başlayabilir; hepsi metin düzeltmesidir, yeni özellik istemez. Hesap (tutar) kısmı çürütülemedi.

## 1. Düzeltilmesi gerekenler
### Yanlış sayı
1.1 **Devirden sonra "Geçen Yıl" ve "Geçen Yıl Sonu" CARİ sütununda 0,00 verir.** T §2.5 arşiv kuralını yalnız ÖNCEKİ sütuna uyguluyor. 2027 dosyasında 2026'nın maddesi yoktur; programın kendi notu da "Bu dönemin
   hareketleri 2026 arşivinde" der (client/assets/hof-devir.js:262-276). Bu not yalnız EKRANDA çizilir (RCC:465); PDF ve Excel'e girmez → kâğıtta "Net Satışlar 0,00". Oysa T §2.2 ve §2.3 bu düğmeleri kendisi ekliyor
   ("Geçen Yıl", "Geçen Ay", "Geçen Çeyrek", "Geçen Yıl Sonu"); ocakta devirden sonra ilk basılacak düğmeler bunlar. T §5-2'nin "geçen yıl satış yok sanır" sakıncası cari sütunda aynen duruyor.
   DÜZELTME: kural sütun başına aynı olsun: sütunun dönem sonu ≤ `devirBase()` ise o sütun arşivden okunur. Kod zaten önceki sütun için yazılacak; ikinci yol gerekmez.
1.2 **Hangi arşiv? "openArchive(şirket, yıl)" dönemin yılıyla çağrılırsa bulunmaz.** Kayıt yıl eşitliğiyle aranır (server/lib/companies.mjs:480), yoksa 404 `archive-not-found` (app.mjs:959). İlk devir 2026 için
   yapılmışsa 2025'in kayıtları 2026 ARŞİVİNDEDİR, 2025 arşivi yoktur → "Geçen Yıl"ın önceki sütunu "2025 arşivi açılamadı" ya da T §2.5'in son cümlesiyle 0,00 olur (doğrusu 4.000).
   DÜZELTME: "yılı ≥ dönemin yılı olan EN KÜÇÜK arşiv". Aynı kural istemcide var (hof-devir.js:270 `sorted.find(y => y >= fromYear)`). "Arşivi olmayan önceki yıl 0,00'dır" yalnız daha yeni arşiv de yoksa doğrudur.
1.3 **Büyük Defter'de Devreden'in açık dönem parçası yazılmamış.** T §2.6 yalnız donmuş dönemin SQL'ini söylüyor, satırlar için `ledger.book({ from, to })` diyor. Başlangıç kapsamdan sonraysa kapsam ile başlangıç
   arasındaki maddeler de Devreden'e girmeli. `book({ from })` bunları GARANTİ ETMEZ: bekleyen eski kurallı koşu varken ara dilim düşer (server/lib/ledger-snapshots.mjs `afterCoverage`: `if (from && from > pending.through)
   return tail`; `book` başlığı: "from'dan önceki maddeler eksik olabilir … mizan için trial()"). DÜZELTME: Devreden = donmuş toplam (tarih < başlangıç, ≤ kapsam) + `book({ from: kapsam + 1 gün, to })` içinden tarih < başlangıç
   (FS `incomeStatementOf`'un kullandığı çağrı). Kapsam yoksa bütün `book({ to })`.

### Bozulan kullanım
1.4 **Kapanış düzeltmesi yanlış yere yazılıyor; EBUSY sürer.** T §2.8 ve §3 yalnız `undo.push(() => …close())` diyor. `undo` yalnız AÇILIŞ HATASINDA çalışır (app.mjs:155 "yalnız hatada, tersten — rollbackOpen"). Gerçek kapanış
   `close()` içindedir ve oradaki koşucu elle beklenir (app.mjs:1694 `await reportRunner?.close({ reason })`). Yeni koşucu oraya eklenmezse geri yükleme dosyayı iş parçacığı açıkken kapatır.
   DÜZELTME: iki satır da yazılsın (:745'in ve :1694'ün yanına, `{ reason }` ile). K22 bunu Windows'ta yakalar, Linux'ta yakalamaz: Linux için "kapanıştan sonra canlı iş parçacığı 0" (`stats.live`) denetimi eklensin.
1.5 **Girinti ekranda ve PDF'te görünmez.** T §2.1 "metnin içinde boşluk; üç çıktıda aynı" diyor. PDF bölücüsü boşlukları atar (server/lib/pdf-write.mjs:300 `split(/\s+/).filter(Boolean)`; DENENDİ, `cz/pdf-girinti.mjs`, çıkış 0:
   "      770.90 …" → "770.90 …"). Ekranda HTML boşluğu birleştirir; hazır girinti yalnız İLK kolonda ve `   › ` ile başlayan metinde çalışır (RCC `cellHtml`). Örnek alınan raporda PDF'te görünen şey boşluk değil "›" işaretidir.
   Yalnız Excel korur (xlsx-write.mjs:174). DÜZELTME: girinti `rowMarks`'tan (hesap / alt hesap adı) ekranda CSS, PDF'te x kaydırma; ya da metne "›" konur.
1.6 **Açık ekran her kayıtta raporu yeniden hesaplatır.** RCC:664: kasa, cari, taksit, stok, çek, banka ya da fatura değişince açık ön izleme kendiliğinden `run({ quiet: true })` yapar (en sık 2 sn). Her yazım
   önbellek anahtarını da değiştirir (FSR `keyOf`). Bilanço açık duran ekran, başkası kayıt girdikçe büyük dosyada 5-7 sn'lik işi art arda başlatır. Tasarımda hiç geçmiyor. DÜZELTME: bu üç raporda kendiliğinden yenileme olmasın
   (Ön İzle ile yenilenir) ya da pencereye "Kayıtlar değişti" notu; hangisi seçilirse yazılsın.
1.7 **Defter Türü sorusu unutulmuş — verilmiş karar.** MUHASEBE-CEKIRDEGI-PLANI.md:65-67: "Seçilmedi" ise ilk Bilanço / Gelir Tablosu açılışında SORULUR; öteki türlerde üst başlıkta "Bilgi Amaçlı". 2.5.0-IS-LISTESI.md:43: pencere yalnız
   `invoices.settings` yetkilisine, öbürlerine "Seçilmedi — Bilgi Amaçlı". Plan §10 e2e'si de ister. Tasarımda ne soru ne başlık var; tasarımcının denemesi de "Seçilmedi" ile koşmuş (`yil.txt`: her raporda `bilgi-amacli`).
   Ayrıca T §2.2'nin "Durum: Kesin Değil — N Neden" sayımına "Bilgi Amaçlı"nın girip girmediği yazılmalı; girerse Seçilmedi şirkette rapor hiçbir zaman "Kesin" olmaz.

### Bölünme
1.8 **Ortak dosya kalıyor (üç yer).**
   a) FSW, FS'ten `incomePairOf` / `balancePairOf`'u alacak; FSW'yi Ö, FS'i M yazıyor. Ö'nün "ilk commit iskeleti" listesinde FS YOK → olmayan ad içe aktarılınca iş parçacığı hiç açılmaz (üç rapor da düşer). İki işlevin boş hâli
      Ö'nün ilk commit'ine konmalı ya da FSW'deki iki satır M'ye verilmeli.
   b) T §3 RC için "ayrı bölümler" diyor; DOĞRU DEĞİL: `fatura` Yevmiye'nin aynı satır kurucusuna dönem etiketi yazıyor (fatura/tasarim.md:103) ve etiketi BÜYÜK DEFTER'de de istiyor (:91 "191 (KDV İndirim Dönemi: Ocak 2027)").
      Büyük Defter B'nin yeni dosyası → etiketi kimin yazacağı belirsiz. ÖNERİ: etiket tek küçük işlev; `fatura` yazar, iki rapora ana oturum bağlar. `go` da RC'de (Gider Raporu, go/tasarim.md:133), ama başka bölümde.
   c) P-3 için tax.mjs'e dokunma → 1.9 ile tamamen kalkar.

### Daha dar yol / metin
1.9 **vat-stale.mjs gereksiz; tanım zaten saf işlev olarak var.** "Mahsuptan sonra değişti" ölçüsü server/lib/devir/preflight.mjs:683 `kdvMahsupSonrasiAylar({ months, active, K, lock, opening })`; girdisini `kdvMahsupsuzAylar`'ın `tablo`
   çıktısı verir (plan-reader.mjs:763-765 ikisini art arda çağırır). T §2.4'ün son iki KDV satırı aynı çağrıdan çıkar. T'nin "tax.mjs'te tek çağrı satırı" cümlesi de yanlış: `stale`, tax.mjs:190'daki `figureTable`'a bağlı
   (~50 satır, `fatura` onu değiştiriyor). DİKKAT: plan-reader.mjs:13 FS'i içe aktarır → FS'ten çağrılırsa döngü olur; çağrı FSW / FSR'de yapılıp sonuç olgu olarak FS'e verilsin.
1.10 **P-1, P-2, P-3 kararda BİLANÇO'nun nedenidir** (BILANCO.md §4 BM-C6ON-1 (7)). T §2.4 başlığı "(iki tablo)". K21 Gelir Tablosu'nda nedenin çıkıp çıkmayacağını söylemiyor. "Yalnız Bilanço" diye yazılsın; iki kural farkı satırı iki tabloda.
1.11 **"Ekran → PDF → Excel önbellekten" (T §8 (c)) Excel için yanlış.** PDF işlem izi yazar (RC:3464 `audit(… "report.exported")`), iz anahtardaki sayacı artırır. DENENDİ (`cz/onbellek.mjs`, çıkış 0): ön izlemeden sonra aynı sonuç, PDF'ten
   sonra YENİDEN hesap. Sayı bozulmaz, yalnız süre. Önbelleği değiştirmek önerilmez; cümle düzeltilsin, hız kabulü bununla ölçülsün.
1.12 **Büyük Defter FSR önbelleğine bütün satırlarıyla girerse** en çok 8 sonuç (FSR `CACHE_SIZE = 8`) × on binlerce satır bellekte kalır ve mali tabloyu dışarı iter. Büyük Defter önbelleğe konmasın ya da ayrı ve tek sonuçluk olsun.
1.13 "Tamamı PDF / Excel'de" (T §2.6): PDF en çok 20.000 satır yazar (RC `PDF_ROWS`; ekran notu bunu söyler). Toplamlar `footers` ile bütün satırlardan → sayı doğru.
1.14 Mali tablodan Büyük Defter'e geçişte `params`'a `preset: ""` de konmalı: RCC `select()` hatırlanan dönemin üstüne yazar; `preset` kalırsa "Bu Yıl" düğmesi yanık görünür, "Tüm Zamanlar" hatırlanmışsa Başlangıç boş görünür.
1.15 Bilanço'nun gizli Başlangıç'ı: RCC `typedRange()` `from > to` ise reddeder → geçmiş tarih yazılınca "Başlangıç tarihi bitiş tarihinden sonra olamaz" çıkar. `typedRange`, `applyRange` ve `syncControls` tek tarih kipini bilmeli.
1.16 29 Şubat yalnız BİTİŞ için yazılmış; başlangıç 29.02.2028 ise önceki yıl 29.02.2027 olur, FS `checkRange` 400 verir. Kural: 28.02'ye çekilir.
1.17 T §1.2 "adayın 168 satırı": çakışma bloğunda adayın 108 satırı var (işaretler 71 / 83 / 192). Dalın 11 satırı = 7 C6ON + 4 eski; bu doğru.
1.18 T §1.1 "SIRADAN dosyada kendiliğinden kurulur" fazla: etkin Kural Farkı fişi de gerekir; o yalnız önceden kural farkı çıkmış dosyada yazılır.

## 2. Atlanan komşular
Aramalar: `grep -n "undo.push\|close(" server/app.mjs` · `grep -n "onLedger\|refresher" client/assets/hof-report-center.js` · `grep -rn "kdvMahsupsuzAylar(\|kdvMahsupSonrasiAylar" server` · `grep -n "report-center" 255-hazirlik/*/tasarim.md`
- app.mjs `close()` (1.4) · RCC canlı yenileme (1.6) · preflight `kdvMahsupSonrasiAylar` (1.9) · `fatura`nın dönem etiketi (1.8 b) · hof-devir.js `arsivNotu` (1.2).
- `rowMarks` verilen her tablo ekranda sık düzene geçer (RCC `is-dense`, hof-ui.css 11,5 px) → iki mali tablo öbür raporlardan küçük yazıyla görünür (ders 57); `kalem` / `ara` için ayrı kural gerekir.
- Yetki: Yönetici `overview.view`'i kişiye verebilir (permissions.mjs:294 `GRANTABLE`) → T §2.9'un "Personel ve Avukat görmez"i yalnız izin verilmemişse doğru.

## 3. Kabul hücreleri
Elle yeniden hesaplandı, DOĞRU: K1-K11, K16, K21 ve F1-F5 (K6 pasif: 21.600 + 1.000 + 20.000 + 4.000 + 0 = 46.600; K11: 3 + 3 + 4 + 3 = 13; F4: 500 + 500 + KDV 200 = 1.200). F6 `go`nun kararına bağlı.
Düzeltilecek hücreler:
- K12 "satır satır aynı metin": ekran "₺1.234,56", PDF "1.234,56 TL" yazar (RCC `screenMoney`) → "aynı sayı" olmalı. Girinti burada denetlenmiyor (1.5'i bu hücre geçirir).
- K14: arşiv örneği bir kez açıldıysa bellekte kalır (`archiveChildren`), dosyanın alındığı görülmez. Dosya, rapor ilk kez istenmeden ÖNCE alınmalı.
- K18: finans izni verilmiş Personel (200) eklenmeli.
EKSİK hücreler:
| # | Adım | Beklenen | Yakaladığı yanlış |
|---|---|---|---|
| E1 | 2026 devredilmiş; 2027 dosyasında "Geçen Yıl", ekran + PDF + Excel | Cari Dönem Net −200, Önceki 4.000 | canlı dosya: 0 ve 0; arşiv 2025 diye aranırsa önceki boş / 0 |
| E2 | E1'de "Geçen Yıl Sonu" | Cari Aktif = Pasif 46.400; Önceki 4.800 | canlı dosya: 0 |
| E3 | Büyük Defter 120, 01.07-31.12.2026: kilitsiz · kilit 31.12.2025 · kilit 31.03.2026 | üçünde de Devreden 18.000 B, Dönem 1.200 / 1.200, Bakiye 18.000 B | yalnız donmuş toplam: 0 · 4.800 · 18.000 (üçüncü kilit tek başına hatayı GÖSTERMEZ) |
| E4 | E3, bekleyen (bitmemiş) dondurma koşusu varken | aynı sayılar | `book({ from })` ara dilimi düşürür |
| E5 | Aynı gün önce satış 1.200, sonra iade 200, sonra satış 300; kilitsiz ve kilitli | satır sırası Yevmiye'ninkiyle aynı; ara bakiyeler +1.200, +1.000, +1.300 | kimlikle / tutarla sıralama. Tasarımda sıra kuralı YAZILMAMIŞ: "sınıf → yazım sırası" (GL `journalSort`; donmuşta `run, run_seq`) eklensin |
| E6 | Defter Türü Seçilmedi: yetkili / yetkisiz kullanıcı ilk açılış | soru / "Seçilmedi — Bilgi Amaçlı" | soru hiç yok (bugünkü tasarım) |
| E7 | 200'den çok satırlı Büyük Defter | Dönem Toplamı ve son bakiye = Mizan; ekran 200 satır | toplam yalnız görünen satırlardan |

## 4. Sorular
- Para / kapama / defter kuralı sorusu GEREKMİYOR; katılıyorum. Yetki, karşılaştırma tarihleri, iki yıla taşan aralık (S208 = B) ve kilitsiz fiş (S-C6ON-1 = A) kararları okundu. Defter Türü de sorulmaz: karar var (1.7), uygulanır.
- BM-1 (hız): KALAN = 0 iken bile okuma yapıldığı koddan doğru (dalın `else` kolu). Birleşmeden önce ana oturum ölçmeli; tahminle kabul edilmesin.
- BM-2: uygun. BM-3: uygun; `fatura`nın dönem etiketi aynı satırlara geleceği için ona da bildirilsin.
- Hız sınırı "≤ 5 / ≤ 7 sn" planın "≤ 3 sn"sinden (MUHASEBE-CEKIRDEGI-PLANI §8) gevşektir. S224 = A yalnız bugünkü tek sütunlu süreyi kabul etmişti → yeni sayı baş mimar kararı diye gösterilmeli.

## 5. Çürütülemeyen ana iddialar
- Kuru birleşim yinelendi (nesneler `cz/obj`'ye yazıldı, depoya değil): aynı ağaç 07724028, çıkış 1, çakışan iki dosya aynı; FS temiz ve birleşen server + client farkı yalnız FS +13 / −1.
- Ç6-ÖN bugün de gerekli: FS'in `else` kolunda düzeltme fişi hiç okunmuyor; `kural-aday.txt` ↔ `kural-dal.txt` farkı bunu gösteriyor. Etkisi yalnız eksik NEDEN satırı, tutar değil; ortaya çıkması için fişten sonra bir kural değişikliği daha gerekir.
- Hesap ekransız ve istemciden çağrılmıyor; ekran, PDF ve Excel tek `run()`'dan; `queryOf` listede olmayanı düşürüyor; `notes` üstte; `rowMarks` PDF / Excel'e gitmiyor; istemci süresi 30 sn (hof-core.js:592).
- Cari taşıyan hesaplar 120, 127, 128, 320, 336 (general-ledger.mjs:289) → cari süzgecinin listesi tam. 336.90 cari taşımaz.
- Yeni sütun / göç gerekmiyor. Banka ve POS alt hesap adları bugün boş (`PLAN_SUBS[hesap] || ""`), önerilen kaynak doğru (bank/accounts.mjs `subTrialData`).

## 6. GÖSTERİLEMEDİ / OKUNMADI
- 1.1, 1.2 ve E1-E2 koddan okundu; devredilmiş dosya üretilip DENENMEDİ. 1.4'ün EBUSY sonucu Windows'ta DENENMEDİ. 1.6'nın süresi ölçülmedi. E3-E5 sayıları elle.
- K13'ün arşiv sayıları (591 200, 46.400), K19 (dalın koduyla yeniden koşu), K20'nin −450'si ve K22: yeniden üretilmedi. Tasarımcının `yil.txt`'si okundu, yeniden koşulmadı.
- `para` ve `kucuk` notları yalnız dosya adıyla tarandı; e2e senaryoları ve T §7'nin test listesi okunmadı.

## ÖNERİ (kapsam dışı)
- Arşiv notunun öbür Ana Defter raporlarının PDF / Excel'inde de çıkması (Mizan ve Yevmiye bugün de yalnız ekranda yazıyor).
