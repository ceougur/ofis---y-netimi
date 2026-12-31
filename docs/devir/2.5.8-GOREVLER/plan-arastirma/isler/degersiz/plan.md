# Değersiz Alacak: iş 6, iş 8 ve 13. işin 7-1.11 maddeleri (31.12.2026)
"Bugün" sayıları v2.5.7 kodunda koşuldu (betikler bu klasörde); tek istisna 13/7-1.11-2 (okundu, koşulmadı). "Deneme" = kopyada denenen fark, `deneme.patch` (305 satır, 7 ürün dosyası); kopya silindi. Deneme taslaktır, ürün kodu değildir.

### 6) Değersiz yazılmış faturaya, müşterinin başka borcu varken iade (S5)
- BUGÜN: 1.200'lük fatura (KDV 200) KDV payıyla tamamen değersiz yazıldı; müşterinin ayrıca 5.000 borcu var. 600'lük mal geri geldi. Program iadeyi alıyor. `is6-tek.mjs`, çıktı `is6-tek.txt`:

| Fatura 1.200 (KDV 200) | Başka borç | İade | Bugün | Bakiye | KDV: iade + pay = toplam | Doğru sıra (önce iade, kalanı değersiz) |
|---|---|---|---|---|---|---|
| tamamı değersiz | 0 | 600 / 1.200 | ret (409) | 0 | 0 + 200 = 200 | bakiye 0, KDV 200 |
| tamamı değersiz | 300 (iadeden küçük) | 600 | ret (409) | 300 | 0 + 200 = 200 | bakiye 300, KDV 200 |
| tamamı değersiz | 600 | 600 | kabul | **0** | 100 + 200 = **300** | bakiye 600, KDV 200 |
| tamamı değersiz | 5.000 | 600 | kabul | **4.400** | 100 + 200 = **300** | bakiye 5.000, KDV 200 |
| tamamı değersiz | 5.000 | 1.200 | kabul | **3.800** | 200 + 200 = **400** | bakiye 5.000, KDV 200 |
| 960'ı değersiz | 5.000 | 600 | kabul | **4.640** | 100 + 160 = **260** | bakiye 5.000, KDV 200 |
| 600'ü değersiz | 5.000 | 300 / 600 | kabul | 5.300 / 5.000 | 150 / 200 | aynı, DOĞRU |
| 600'ü değersiz | 5.000 | 1.200 | kabul | **4.400** | 200 + 100 = **300** | bakiye 5.000, KDV 200 |
| tamamı değersiz, KDV kutusu İŞARETSİZ | 5.000 | 600 | kabul | **4.400** | 100 + 0 = 100 | bakiye 5.000, KDV 100 |

  MÜŞTERİNİN BORCU da eksik: iade, değersiz yazılmış faturadan değil öbür 5.000'den düşüyor. Değersiz gideri 500 yerine 1.000.
  Faturanın 600'ü ödenmiş, 600'ü değersizse (`is6-tahsilat.txt`): iade 600 → kabul, bakiye 4.400, KDV 200; doğrusu 5.000 ve 100. Başka borç yoksa aynı iade 409.
  Aynı sınıfın öbür yolları (`is6-yollar.txt`; tamamı değersiz + 5.000 borç): fatura İPTALİ kabul (bakiye 3.800, KDV 200 bir kez daha iniyor); DÜZENLE ile 1.200 → 600 kabul (4.400); taksitli satışa iade kabul (4.400). Devirli = devirsiz (`is6-devir.txt`).
  Sıklık: seyrek (değersiz yazılmış müşteri + aynı faturadan geri dönen mal + başka borç). Kayıp: müşteriden 600 eksik istenir, KDV 100 fazla indirilir; uyarı yok, Mutabakat Testi yeşil.
- NEDEN VE YERİ: `server/lib/bank/doubtful.mjs:926` `writeOffBalanceGuard` yalnız carinin TOPLAM bakiyesi eksiye düşerse reddeder; faturanın kendi kalanına bakan yok. Çağrıldığı yerler: `server/routes/invoices.mjs:3710` (yeni iade), `:1385` (Düzenle), `:4163` (iptal, silme, e-Belge iptali).
- ÇÖZÜM (A seçilirse): `doubtful-vat.mjs`'e `invoiceGuard(cari, fatura)`; üç yerde var olan denetimin yanında çağrılır. Kural: işlem faturayı küçültüyorsa, faturanın (Değersiz satırları yazılmamış sayılarak) kalanı, ondan değersiz yazılan tutarın altına inemez.
  İki ölçü birlikte: (a) fatura − iadeler; (b) işlem kalanı düşürdüyse tahsilat da düşülmüş açık (`holdingsOf`). Yalnız (a) "600 ödendi + 600 değersiz" örneğini kaçırır; yalnız (b), değersizden sonra bağsız tahsilat girmişse kaçırır.
  Hangi faturanın ne kadarı değersiz: saklı döküm (KDV kutusu işaretliyse `vat_detail`; işaretsiz satırda ancak iş 8'in alanıyla), geçen yıllar `pastOf`. DENENDİ: tablodaki yanlışların hepsi 409, doğru satırlar, başka faturaya iade ve davalık (değersiz yazılmamış) müşteride iade kabul; devirli = devirsiz.
  İleti (doubtful.mjs'deki dört parça düzeninde): ne oldu, neden, "önce Değersiz Alacak satırını silin, iadeyi girin, kalan için Değersiz Alacak'ı yeniden yazın". Bu yol koşuldu: iade 200, form 600 öneriyor, pay 100, bakiye 5.000.
  Geçen yılın satırında yol Devri Yenile (var olan ileti kurucusu `archiveOfLine`). SON DEVİRDEN ESKİ yılın satırı silinemez → çıkmaz olmasın: bugünkü gibi kabul + uyarı (en erken Ocak 2028; denenmedi).
  HANGİ GÜNLÜK İŞİ ZORLAR: faturanın yalnız küçük bir kısmı değersiz, gerisi tahsil edilmişse iade yine durur (m2t2 testinin verisi: 2.900'lük faturanın 23,55'i değersiz, 1.450 iade → 409); yol aynı, üç adım.
- AYNI KODU KULLANAN YOLLAR: yeni iade, iade Düzenle, satış faturası Düzenle, iptal, silme, e-Belge iptali, Banka'dan Ters Kaydet, taksitli satış, Devri Yenile oturumu; pay okuması (`writeOffVatShare`, `shareStillFree`) aynı dosyada. Rapor, WhatsApp, mobil değişmez (yalnız kayıt anı).
- NASIL BOZULUR?: iki Değersiz satırı, biri kutusuz · bir kısmı ödenmiş fatura · değersizden sonra bağsız tahsilat · iadeyi Düzenle ile büyütme / küçültme (küçültme her zaman kabul) · Düzenle'de cari değişimi (satır eski caride kalır; denemede KAPSANMADI, eski cari için faturanın kalanı 0 sayılmalı) · iki oranlı fatura · satır sil → iade → satırı Silinenler'den geri yükle · kilitli ay · mahsup edilmiş ay · arşiv okunamıyor · eski kayıt (dökümü boş).
- TESTLER: yeni `test/degersiz-fatura-iade-258.test.mjs`: yukarıdaki tablo + ödenmiş kısım + iptal + Düzenle + taksitli + devirli; sonuç "önce iade" ikiziyle karşılaştırılır. Hangi yanlış kod geçerdi: yalnız toplam bakiyeye bakan (bugünkü) → 5.000'lik satır yakalar; yalnız faturanın tutarına bakan → "600 ödendi" yakalar; her iadeyi reddeden → 600'ü değersiz + iade 300 / 600 yakalar.
  Beklentisi BİLEREK değişecek hücreler (denemede kırmızı görüldü; "başka borç varsa kabul" diyorlar): `supheli-degersiz-iptal-iade-m2t2-251` 4 ve 5 · `-m2t3-251` iki hücre · `-m2t4-251` "iki Değersiz satırı arasında silinen fatura" · `-m2t5-251` iki hücre. Son üçünde silme yalnız kurulumdur; kurulum başka yoldan yapılır, hücrenin ölçtüğü korunur.
  Komşular: `degersiz-iade-devir-257`, `degersiz-kdv-payi-255`, `supheli-degersiz-m2t6-251`, `supheli-240-k4-iptal` (dördü denemede yeşil), `devir-kucuk-257`, `e2e/senaryo-degersiz-iptal-m2t2-251`, bütün mutabakat* / guvenilirlik* (koşulmadı).
- ÇELİŞKİ DENETİMİ: S-DKM2-2 = A, S-M2T2-1 = A, S-M2T2-2 = A (doubtful.mjs:909–925): "eksiye götüren iade / iptal / tutar düşürme ret" → aynı yön, bu iş genişletir. S-255-35 = A (2.5.5-IS-LISTESI.md:49, :278): kısmi yazılmış iki oranlı faturada iade ALINIR; örneği (5.000 değersiz, 6.000 iade) denemede yine kabul, uyumlu; o kararın "uyarı yazılmaz" sözü yalnız o örnek için geçerli kalır. 2.5.7-IS-LISTESI.md:231 S5 → 2.5.8'de sorulur. 2.5.7-IS-LISTESI.md:223 S4 (eski yıl için Borç Yaz yolu) yalnız eksi bakiye için. Çelişen karar yok; değişen, m2t* testlerinin beklentisi.
- DOSYALAR: server/lib/bank/doubtful-vat.mjs, server/lib/bank/doubtful.mjs (ileti), server/routes/invoices.mjs; testler yukarıda.
- BOYUT VE RİSK: orta; PARA ÇEKİRDEĞİ (iade / iptal kabulü). İş 8'den SONRA, aynı ajan.
- SONUÇ: SORULUR (öneri A; aşağıda 6-SORU).

### 6-SORU) İş 6'nın sorusu
Bir müşteriye 1.200 TL'lik fatura kestiniz (200'ü KDV), ödemedi, KDV payıyla tamamını değersiz yazdınız. Müşterinin ayrıca 5.000 TL borcu var. Sonra bu faturanın yarısı (600 TL) geri geldi. Program bugün iadeyi alıyor: müşterinin borcu 5.000 yerine 4.400 görünüyor, KDV 200 yerine 300 indiriliyor. Başka borcu olmasaydı program iadeyi durdurup ne yapacağınızı söylüyordu.
  - A (ÖNERİ): Başka borcu olsa da dursun ve yolu yazsın: "Değersiz satırını silin, iadeyi girin, kalan 600 için yeniden yazın." Fatura iptali ve tutarın düşürülmesi de aynı. Sonuç doğru çıkıyor (borç 5.000, KDV 200). Bedeli: faturanın küçük bir kısmı değersizken de iade durur (üç adım gerekir); Değersiz'in ayı kilitliyse yöneticinin kilidi açması gerekir (başka borcu olmayan müşteride bugün de böyle).
  - B: Uyarsın, "Yine de Kaydet" denirse bugünkü gibi alsın (yanlış sayı kullanıcının onayıyla girer).
  - C: Uç nokta, böyle kalsın (sürüm notundaki "müşavirinize danışın" cümlesi durur).
  Neden A: bugünkü kuralın aynısı; "başka borç" sonucu değiştirmesin. B, bilinen yanlış sayıyı kayda alır.
- MALİ MÜŞAVİRE SORULMALI (program bilgisi değil, kesin yazılmaz): (1) Eylül'de indirilen Değersiz KDV'si beyan edildikten sonra Ekim'de mal geri gelirse düzeltme Eylül'e mi Ekim'e mi yapılır? Program bugün: Eylül mahsup edildiyse satır silinebiliyor, 200 Ekim'e "Önceki Dönem İndirilecek KDV Azalışı (Eylül 2026)" diye geri ekleniyor (`is6-mahsup.txt`). (2) Bir kısmı ödenmiş faturada payın orantılı alınması.

### 8) Değersiz satırının hangi borçtan düştüğünün saklanması
- BUGÜN: müşteride iki fatura: A 6.000 (%20, KDV 1.000), B 5.500 (%10, KDV 500). `is8.mjs`, `is8-bugun.txt`:

| Günlük iş | Sorulan | Bugün | Doğrusu | Denemede |
|---|---|---|---|---|
| B'nin kaydı değersiz; A'nın kaydı Şüpheliden Çıkar + yeniden al (ya da sil + yeniden al) | 6.000 | pay yok, nedeni yazıyor | 1.000 | 1.000 |
| A değersiz; sonra B için geriye tarihli şüpheli kayıt | 5.500 | pay yok, nedeni yazıyor | 500 | 500 |
| Önce KDV kutulu 6.000, sonra KUTUSUZ 3.000 yazılıp ilk satır siliniyor | 8.500 | **1.000 (YANLIŞ SAYI)** | 1.227,27 | 1.227,27 |
| Kutusuz değersiz yazılmış faturaya iade (iş 6) | – | hangi faturadan düştüğü bilinmiyor | 409 | 409 |

  Sıklık: seyrek (en az iki şüpheli hareket + farklı KDV oranı + KDV kutusu). Kullanıcı KDV indirimini elle hesaplar ya da kaybeder; üçüncü satırda sessizce 227,27 eksik indirir. Borç, Kasa, mizan doğru.
- NEDEN VE YERİ: satır yalnız kutu işaretliyken faturasını saklıyor (`server/routes/accounts.mjs:2575`, `vat_detail`); kutusuz satır ve faturasız borç kısmı hiçbir yerde yok. `server/lib/bank/doubtful-vat.mjs:281` `writeOffVatShare` eksikliği bugünkü sıradan tahmin ediyor; `:226` `shiftedBy` sıra kaymışsa susturuyor.
- ÇÖZÜM (en basit; DENENDİ):
  1. Göç 71 (sürümün tek göçüne bölüm): `account_entries.debt_detail TEXT NOT NULL DEFAULT ''` = [{ key, invoice, minor }]. `vat_detail` KULLANILMAZ: kutusuz satır oraya girerse birikimli yuvarlama (kural 7) onun payını sonraki satıra ekler.
  2. `writeOff` (doubtful.mjs:1408) payı her satırda hesaplar, düştüğü borçları yazar (kutu yalnız payı belirler); `doubtfulEntry.add` ve `reinsert` (accounts.mjs:2573, 2583) alanı taşır.
  3. `writeOffPieces`: saklı döküm varsa satır yalnız ondan düşer.
  4. `writeOffVatShare`: tamamı değersiz yazılmış, bütün satırları dökümlü ÖBÜR kayıtların borçları yerinde sabitlenir (`doubtfulHoldings` → `holdDoubtful`'a `pins`), kayma sayılmaz. Başka açık kayıt varken susma kuralı AYNEN kalır (ilk deneme bu şartsızdı, 12 soruda sustuğu yerde başka sayı verdi; şart konunca 0).
  Rastgele (`is8-rast.mjs`, tohum 58101–58103, 140 müşteri, 396 soru, kayıt aldığı borcu tutar modeli): susan → doğru 22, doğru → başka 0, susan → başka 0; susan kalan 38; iki kodda da modelden ayrılan 21 (iki açık kayıt arasında paylaşım; onaylı sıra kuralı).
- ESKİ KAYITLAR: boş = bilinmiyor; göç hiçbir satırı doldurmaz, tahmin yazmaz. Böyle satırı olan müşteride bugünkü yol (susma dahil) sürer. Pay okunamadığı için susulan yeni satır da boş kalır.
- DEVİR / GERİ YÜKLEME: arşiv tam kopyadır, alan arşivle gelir; eski arşivde kolon yok → `pragma_table_info` ile boş sayılır (denemede öyle). `degersiz-kdv-gecmis-257`nin 2026 → 2027 kurulumunda bu kodla devredilen dosya = ikiz, bütün satırlarda aynı (`deneme-devir-oku.txt`). Devrin kalemleri değişmez (S-BRLD-2 = A). Yedekten dönen eski dosya: göç 71, alan boş. Silinenler'deki eski satır: alan yok → boş.
- AYNI KODU KULLANAN YOLLAR: `doubtfulHoldings` yalnız KDV payı için (invoices.mjs:1069); `holdDoubtful` ORTAK: `buildObligations` (cari kartı, Açık Faturalar, Gecikmiş, WhatsApp tutarı, mobil özet) ve `doubtfulBefore` (defter) → `pins` varsayılanı boş, sonuçları birebir aynı kalmalı. Kapama sırası DEĞİŞMEZ.
- NASIL BOZULUR?: kutulu / kutusuz karışık · satır sil + geri yükle (araya yeni satır) · kayıt sil / çıkar / yeniden al · geriye tarihli kayıt ve borç · iki devir · taksitli satış (borç anahtarı taksit) · Mevcut Borç kartı · değersizden sonra tahsilat, iade, fatura iptali (saklı borç artık yok) · arşivde kolon yok · iki kişi aynı anda.
- TESTLER: yeni `test/degersiz-borc-dokumu-258.test.mjs` (tablo + kısmi yazımda susma + geri yükleme + devirli ikiz + 2.5.7 ile yazılmış satır) ve göç 71 testi. Hangi yanlış kod geçerdi: dökümü yazıp okumayan → 1.227,27 yakalar; kısmi yazılmış kaydı da sabitleyen → iki açık kayıtlı hücre yakalar; `vat_detail`'e yazan → kutusuz + kutulu yuvarlama hücresi yakalar.
  Beklentisi değişecek: `degersiz-kdv-gecmis-257` (Çıkarılan, Çıkarılan Kutulu, Silinen Kayıt 0 → 1.000 · Geriye Kayıt 0 → 500 · Aradayken Yazılan 0 → 583,33; ikinci devirde Çıkarılan 0 → 1.000) ve `degersiz-kdv-payi-devir-255` bir hücre (0 → 1.000). Eski sürümle devredilmiş hücreler değişmemeli (denemede etiket olmadığı için koşulmadı).
  Komşular: `degersiz-kdv-hesap-255` (10/10), `degersiz-kdv-payi-255` (31, 1 atlanan), `sema-kapisi-bs7` (4/4), `degersiz-bozuk-satir-257` (5/5) denemede yeşil; `goc69-255` (etiket yok, koşulamadı), sürüm numarası 70 yazan göç testleri (`devir-d4a1-goc`, `devir-d4a2-goc`, `devir-ktapos2-goc`, `devir-d4a6-v251-zincir`, `devir-d4c3-v251`), `banka-210-post-statik`, `supheli-kuyruk-defter-250`, `d1-supheli-*-254`, mutabakat* / guvenilirlik*.
- ÇELİŞKİ DENETİMİ: S-MMI-5 = A (pay faturadan, yazılınca değişmez), S-254-IKI-SUPHELI = A ve M13 (hangi borç hangi kayıtta: borç sırası; 2.5.5-IS-LISTESI.md:264), S-BRLD-2 = A (:314), S-256-9 = A (2.5.6-IS-LISTESI.md:269: bir tur izni 2.5.7'de kullanıldı; 2.5.8'de iş listesinin 8. maddesi yeni dayanak). Çelişki yok.
- DOSYALAR: server/lib/migrations.mjs, server/lib/bank/doubtful-vat.mjs, server/lib/bank/doubtful.mjs, server/lib/obligation-queue.mjs, server/routes/accounts.mjs, server/routes/doubtful.mjs, server/routes/invoices.mjs. İstemci değişmez.
- BOYUT VE RİSK: orta; ortak borç sırası dosyasına dokunur, para çekirdeği sayılır. Göç 71 öbür paketlerle ortak. İş 6 bunu bekler. Kilit izine (`integrity.mjs:343`) yeni alan EKLENMEZ (eski kilitlerin izi değişmesin).
- SONUÇ: YAPILIR.

### 13/7-1.11-1) Değersiz'den sonra sırada öne kayıt / borç girerse ya da kayıt çıkarsa pay önerilmez
- BUGÜN: iş 8 tablosunun ilk iki satırı; sayı yanlış değil, pay 0 ve nedeni ekranda. NEDEN: doubtful-vat.mjs:226 `shiftedBy`.
- ÇÖZÜM / TESTLER / DOSYALAR: iş 8. Kalan: kaydın yalnız BİR KISMI değersizse ya da başka açık kayıt varsa yine susar (`is8.mjs` 1d, 1e: "kaydın kendi borcu" ile "bugünkü sıra" başka sayı veriyor: 500 / 45,45 ve 318,18 / 583,33). Bunun için kaydın kendi borçları da saklanmalıydı; önerilmez, yanlış sayı yok.
- ÇELİŞKİ: S-256-9 = A; yok. BOYUT: iş 8'in içinde. SONUÇ: YAPILIR (iş 8 ile; kalan kısım susmaya devam eder).

### 13/7-1.11-2) 2.5.4 ve öncesiyle devredilmiş dosya
- BUGÜN: oran farklıysa susar; kalan yanlış (260, doğrusu 0) yalnız 2.5.4 ile devredilmiş dosyada. Okundu, koşulmadı; nottan (7-1.11.md:96).
- NEDEN: o devir geçmiş saklamıyordu. ÇELİŞKİ: kullanıcı kararı "DEVİR BİLGİSİ" (CLAUDE.md, 23 ve 25.12.2026): 2.5.4 ve öncesiyle devredilmiş gerçek dosya yok, böyle fark kovalanmaz, sorulmaz.
- SONUÇ: ÇIKSIN.

### 13/7-1.11-3) Başka borç varken iade (ORTA-3, S5)
- İş 6'nın kendisi. Notta yalnız KDV'li fatura ve iade yazıyor; ölçüm iptal, Düzenle, kutusuz ve bakiye farkını da gösterdi. SONUÇ: SORULUR (iş 6).

### 13/7-1.11-4) Arşiv okunamazken silinmiş Değersiz satırını geri yükleme
- BUGÜN (`is13-arsiv.mjs`): KDV'si 1.000 olan faturanın 500 payı 2026'da, 500'ü 2027'de alındı; 2027'de silinmiş bir satır daha var. Arşiv yerindeyken geri yükleme reddediliyor. Arşiv dosyası yokken KABUL: 1.000'lik KDV'den 1.500 indirilmiş, Mutabakat yeşil. Çok seyrek (arşiv taşınmış / silinmiş), ama sayı yanlış ve sessiz.
- NEDEN VE YERİ: doubtful-vat.mjs:265 `shareStillFree`: arşivden okunamayan fatura (`!fact`) "sorun yok" sayılıyor; `pastOf(...).unread` okunmuyor. Aynı durumda yeni satırda pay zaten önerilmiyor (`VAT_SHARE_WHY.past`).
- ÇÖZÜM: `unread` ise ve satırın payı varsa geri yükleme 409: "Geçen yılın arşivi okunamadı; bu satırın KDV payının daha önce alınıp alınmadığı bilinemiyor. Arşiv dosyasını yerine koyup yeniden deneyin ya da Değersiz Alacak'ı KDV payı olmadan yeniden yazın." Tek işlev + doubtful.mjs:1575'teki ileti. Denenmedi.
- AYNI KODU KULLANAN YOLLAR: yalnız Silinenler › Geri Yükle. NASIL BOZULUR?: geçmişi olmayan / devredilmemiş dosya (susmamalı) · payı olmayan satır (geri gelmeli) · arşiv bozuk / yok · 2027'de doğmuş fatura (ilgisiz arşiv eksikse de geri gelmeli; `pastOf` ilgisiz yılı açmıyor).
- TESTLER: `degersiz-kdv-gecmis-257`nin "arşiv yok ya da bozuk" hücresine geri yükleme eklenir; "her geri yüklemeyi reddeden kod" kutusuz satır hücresinde kırılır. ÇELİŞKİ: 2.5.5-IS-LISTESI.md:313 (B2: aynı KDV iki kez alınmaz), aynı yön.
- DOSYALAR: server/lib/bank/doubtful-vat.mjs, server/lib/bank/doubtful.mjs. BOYUT: küçük; iş 8 ile aynı ajan. SONUÇ: YAPILIR.

### 13/7-1.11-5) Kutulu, sonra kutusuz yazılıp ilk satırın silinmesi
- BUGÜN: 8.500 için pay 1.000, doğrusu 1.227,27 (`is8-bugun.txt`; nottaki 868,97 / 571,03 aynı sınıf). Seyrek, ama YANLIŞ SAYI ve sessiz.
- NEDEN: kutusuz satırın faturası saklanmıyor, en eski borçtan düşmüş sayılıyor (`writeOffPieces`, son `drop(loose)`). ÇÖZÜM: iş 8; denemede 1.227,27. 2.5.7 ile yazılmış kutusuz satırda bilgi yoktur, eski sayı kalır (sürüm notu).
- SONUÇ: YAPILIR (iş 8 ile).

### 13/7-1.11-6) Şüpheli kaydından sonra yazılan, vadesi daha erken borç
- BUGÜN: müşterinin iki faturası (6.000 %20 ve 5.500 %10) 1 Aralık'ta şüpheliye alındı. 12 Aralık'ta unutulmuş eski tarihli 5.000'lik borç girildi (vadesi faturalardan önce). Sonra 11.500 KDV payıyla değersiz yazılıyor: program 1.045,45 öneriyor; dava edilen iki faturanın KDV'si 1.500 (`is8-bugun.txt`, satır 6). Seyrek; 454,55 indirim sessizce kaybolur.
- NEDEN VE YERİ: kayıt hangi borçlar için alındığını saklamıyor; `holdDoubtful` (obligation-queue.mjs) her okumada bugünkü sıradan dağıtıyor. Araya Değersiz satırı girmişse program susuyor (madde 1), girmemişse susmuyor.
- ÇÖZÜM (A): `writeOffVatShare`'de, kaydın borçları arasında kayıttan SONRA yazılmış borç varsa ve oranlar farklıysa pay önerilmez, nedeni yazılır (`shiftEffect`; `is8-uygulama6.py`, 3 satır). DENENDİ: bu örnek susuyor; 142 soruluk rastgele koşuda doğruyken susan 0; `degersiz-kdv-payi-255` 31/31, öbür iki dosyada yeni kırmızı yok. Kendi cümlesi yazılmalı ("Şüpheli alacağa alındıktan sonra vadesi daha erken bir borç eklendiği için…"). Devirle gelen kayıtta uygulanmadı (kaydın alındığı an arşivden okunmalı).
- AYNI KODU KULLANAN YOLLAR: yalnız Değersiz Alacak Yaz penceresi ve kaydı. TESTLER: `degersiz-borc-dokumu-258`e hücre; bekçi: oranlar aynıysa ve borcun vadesi sonraysa susmaz.
- ÇELİŞKİ DENETİMİ: 2.5.5-IS-LISTESI.md:264 (hangi borç hangi kayıtta: onaylı borç sırası, M13 / S-254-IKI-SUPHELI = A). A bu kuralı değiştirmez, yalnız susar. B değiştirir (kayıt kendi borcunu tutar), o yüzden önerilmez.
- BOYUT: küçük (A), büyük (B). İş 8 ile aynı ajan. DOSYA: server/lib/bank/doubtful-vat.mjs.
- SORU: İki faturası (6.000 ve 5.500) dava edilen müşteriye, unutulmuş eski tarihli 5.000 TL'lik bir borç sonradan girildi. 11.500 TL'yi değersiz yazarken program KDV payı olarak 1.045 öneriyor; iki faturanın KDV'si 1.500.
  - A (ÖNERİ): Program pay önermesin, "borç sonradan eklendi, hangi faturadan geldiği ayrılamıyor" yazsın; payı müşavirle elle belirleyin. Yanlış sayı sessizce yazılmaz, küçük iş.
  - B: Program şüpheliye alınan borçları kayıt anında saklasın, 1.500 önersin. Büyük iş; hangi borcun şüpheli sayıldığı kuralına dokunur.
  - C: Uç nokta, böyle kalsın.
- SONUÇ: SORULUR (öneri A).

## Yeni bulgu (bu işlerin dışında, düzeltilmedi)
- `is8-acik.mjs`: iki fatura (A 1.200, B 1.100), ikisi ayrı şüpheli kayıtta. B'nin kaydı değersiz yazılınca (pay da B'den alınıyor) faturaların Kalan'ı A 100, B 1.100 görünüyor; değersiz yazılan B açık, dava süren A neredeyse kapalı. Toplam (1.200) ve bakiye doğru. Neden: borç sırası Değersiz satırını en eski borçtan düşüyor. Kapama kuralıdır, kullanıcıya sorulmadan değişmez; iş 8'in alanı ileride buna dayanak olur. Açık bir kullanıcı kararı bulamadım (arandı: GECMIS-KARARLAR, 2.5.x iş listeleri, docs/erp; yalnız MUHASEBELESTIRME-KURAL-KITABI-EK-1.md:305 "kalemler değersiz olarak kapanır").

## SIRA
İş 8 → iş 6 → 13/4 ve 13/6: TEK ajan, aynı dosyalar. Göç 71 öbür paketlerle ortak.

## DENENMEYEN
Ekran (tarayıcı) · tam npm test · mutabakat* / guvenilirlik* · `devir-kucuk-257` · eski sürüm etiketli testler (kopyada etiket yok) · Devri Yenile oturumunda iade · e-Belge iptali ve Banka'dan Ters Kaydet yolu (koddan okundu, aynı işlev) · Düzenle'de cari değişimi · 100 bin satırda süre (her Değersiz yazımı artık payı hesaplar; pencere bunu zaten okuyor).
