# 2.5.5 `tablo-2` — mali tabloların iki bağımsız kontrolünde çıkan bulgular (İş Emri)

Taban: `1a52d95f9` = `tablo-m` + `tablo-b`nin birleşik son hâli. Kısaltmalar: C = `client/assets`, S = `server`, T = `test`, FS = `S/lib/financial-statements.mjs`. Önceki iş emirleri (`tablo-m-girdi.md`, `tablo-b-girdi.md`) yalnız bağlam için okunabilir; bitmiş maddelere dokunulmaz.

## 1 KARARLAR
- S-1 = A (kullanıcı, 27.11.2026, "önerini uygula"; şık AYNEN): "590 / 591 aynen açılır, yeni yıl Bilanço'sunda "Geçmiş Yıllar" altında ayrı satırda görünür, sonraki devirde önce 570 / 580'e aktarılır" (örnek: 2026 kârı 100.000, 2027 kârı 80.000 → 2027 Bilanço'su Geçmiş Yıllar 100.000 + Dönem Net Kârı 80.000). Kabul edilen gösterim: satır adı "Önceki Yıl Kârı — Dağıtılmamış (yıl)", zarar "Geçmiş Yıllar Zararları"nda; dönem kaleminde yalnız içinde bulunulan yıl. Toplamlar değişmez. BU İŞ yalnız gösterimdir; sonraki devirdeki aktarım başka pakettedir, burada YAZILMAZ.
- S-DKDV-1 = B (kullanıcı, 03.12.2026): Açılış Eşleştirme fişinin YIL İÇİNDE 590'a yazdığı tutar O YILIN kârıdır.
- S-C6ON-1 = A (kullanıcı, 04.12.2026): kilit yokken etkin Kural Farkı Düzeltme Fişi varsa iki tablo da nedeni fişin TAMAMIYLA yazar ('Fişi Ters Kaydedin').
- S174 = A: ters kayıt fişinin satırı ASIL fişin yılına aittir.
- 'Kayda Git başka sayfadaki kaydı açar' (kullanıcı). BAŞ MİMAR KARARI (24.12.2026): Kasa satırında Kayda Git, Kasa penceresini O KAYDIN GÜNÜYLE açar.
- 2.4.3 UX24: karşıt yönler tek TOPLAM'da toplanmaz (yön başına satır AYNEN). Yazım düzeni: programın ürettiği adlarda her sözcüğün ilk harfi büyük.
- HIZ: milisaniye farkı bulgu değildir; saniye düzeyi yavaşlama kabul edilmez (Bilanço 100 bin satırda ≤ 7 sn, Gelir Tablosu ≤ 5 sn).

## 2 BUGÜN NASIL (tabanda)
- **H1** Devredilmiş dosyada geçen yılın kârı 590'da durur (devrin Açılış Fişi). FS `balanceSheet` 590 / 591'in tamamını 'Dönem Net Kârı (Zararı)' kaleminde (V.F) gösterir ve üstüne yeni yılın hesaplanmış sonucunu ekler: 2026 kârı 5.000, Ocak 2027 kârı 1.000 iken 31.01.2027 Bilanço'su 'Dönem Net Kârı (Zararı) 5.000 | 6.000' ve altında yalnız '590 Dönem Net Kârı 5.000 | 5.000' yazar (satırlar kaleme toplanmıyor). Aktif = Pasif doğrudur. `S/routes/reports-mali.mjs` `sideLines` / `accountLines` hesaplanmış satırı adı kalemininkiyle aynı diye hep atlar.
- **H2** FS `unlockedCorrection`: kilitsiz dosyada etkin düzeltme fişinin ayrıntısı `ruleDiffRemainder({ diff: { balances: [] }, … day: to })` ile TABLONUN yılına göre yeniden eşlenir. Fişin yılının ertesinde tablo açılınca 6 / 7 satırları 671 / 681'e çevrilir: fiş 2026'da 600 −400 / 600.90 +400 / 610 +100 / 610.90 −100 iken 15.01.2027 Bilanço'su '671: −500,00 TL; 681: 500,00 TL' yazar.
- **H3** Büyük Defter'in, Yevmiye'nin hesap seçicisinde ve Bilanço'nun alt satırında 570.2025 / 580.2025 yalnız koduyla durur (`S/lib/gl-names.mjs` `subNamesOf` bu alt hesapları bilmez).
- **N1** Bilanço / Gelir Tablosu açıkken KDV Mahsup Fişi (ya da Kural Farkı Düzeltme Fişi, fişin ters kaydı, Açılış Eşleştirme) yazılırsa 'Kayıtlar değişti…' satırı GELMEZ, ekranda eski sayı durur: bu uçlar `workspace.changed` olayını `kind: "ledger"` ile yayınlar (`S/routes/tax.mjs` `changed`, `S/routes/ledger.mjs` üç yer), `C/hof-report-center.js` ise yalnız `HOF.onLedger([...])`i dinler; aynı ekranda yapılan mahsup için `C/hof-core.js` `LEDGER_PATHS`te satır yoktur.
- **N2** Hesap sürerken (ilk açılış ya da Ön İzle) girilen kayıt kaçar: `showChanged()` ön izleme yokken döner; `run()` yanıtı yazınca `center.changed = false` der. Ekranda kayıt girilmeden önceki toplam uyarısız kalır.
- **P1** PDF'te TOPLAM satırının etiketi iki satırda KESİLİR (`S/lib/report-pdf.mjs` ≈ :298 `lines.slice(0, 2)`): 'TOPLAM Satış İadesi', 'TOPLAM Açılış Stoku', 'TOPLAM Karşılıksız / İade' yarım basılır.
- **T1** Birden çok TOPLAM satırı olan raporlarda (Stok Hareketleri, Çek / Senet Hareketleri, Çek / Senet Portföyü …) satırlar ekranda ÜST ÜSTE biner: `C/hof-ui.css` ≈ :9008 her `tfoot td` tek tek `bottom: 0` yapışır. Çalışan örnek aynı dosyada: `.hof-rc-table.is-kdv tfoot` (≈ :9032–9046) ve `fitTable`in `is-foot-free` seçimi.
- **D1** 390 px telefonda hesap seçicisi ekrandan taşar (693 px'lik kutu 316 px'lik bölmede): `.hof-rc-param` ızgara öğesi, `min-width` yok (Büyük Defter, Yevmiye, Banka Hareketleri).
- **D2** Büyük Defter 1366 px'te sığmaz (Kayda Git sütunu 14–145 px dışarıda): Tarih 152, Hesap 170 px gereğinden geniş.
- **K1** Kasa kökenli satırda (S/routes/reports-defter.mjs `KASA`: `cash`, `transfer`) Kayda Git yalnız Kasa'yı 'Bu Ay' ile açar; kayıt başka aydaysa görünmez. (Kullanıcının eski şikâyeti: "Kayda Git deyince sadece ikinci sayfayı açıyor, o kayda gitmiyor".)
- **K2** Büyük Defter'de cari seçiliyken 100 gibi cari olmayan hesaba geçilince sunucu 400 döner, rapor kapanır ('Cari süzgeci yalnız cari hesaplarında…').

## 3 YAPILACAK
**H1.** (a) `balanceSheetOf` 590 / 591'in GEÇMİŞ YIL PAYINI fiş tablosundan bir küçük SQL ile okur (`ledger_vouchers` + `ledger_voucher_lines`, hesap 590 / 591, `v.date <= t`; tablo yoksa boş) ve `balanceSheet`'e yeni, isteğe bağlı bir girdiyle verir. Girdi verilmezse (`S/lib/devir/plan.mjs`, sınamalar) sonuç BUGÜNKÜYLE AYNIDIR. Geçmiş yıl payı: (i) yılı tablonun yılından ÖNCE olan fişin satırları — ters kayıt fişinde yıl, asıl fişin yılıdır (`reversal_of`); (ii) devrin Açılış Fişinin satırları (`type = 'opening'` ve `source` `devir:` ile başlar), tablonun yılında olsa da. Satırın yılı Y: devrin Açılış Fişinde fişin yılı − 1, öbürlerinde fişin (ters kayıtta asıl fişin) yılı. Kalanı (arşivin N-07'si, yıl içindeki Açılış Eşleştirme) V.F'de kalır.
(b) 590'ın payı → 'Geçmiş Yıllar Kârları' (V.D), satır `590 Önceki Yıl Kârı — Dağıtılmamış (Y)`; 591'in payı → 'Geçmiş Yıllar Zararları (−)' (V.E), satır `591 Önceki Yıl Zararı (Y)` (eksi). HER YIL AYRI SATIR: kalem içindeki satır anahtarı ve `reports-mali.mjs` `accountKey` yılı da taşır; iki sütunda farklı yılın payı tek satırda birleşmez. Net payı 0 olan yıl yazılmaz. Hesap başına defter ↔ bilanço denetimi (`accounts`, dağılım toplamı), Aktif = Pasif ve özkaynak toplamı değişmez.
(c) `accountLines`: kalemle aynı adlı hesaplanmış satır yalnız kalemde (iki sütunun hiçbirinde) BAŞKA hesap satırı yoksa atlanır; varsa `Gelir Tablosu Sonucu` adıyla yazılır (satırlar kaleme toplanır).
(d) 590 / 591 satırında 'Büyük Defter' düğmesi yalnız satırın Cari Dönem tutarı hesabın defter bakiyesine eşitse çizilir (bugünkü ilke: 'hesabın defteri satırdan başka sayı gösterir').
**H2.** Kilit ve kapsam yokken ayrıntı = tablonun kapsadığı ETKİN fişlerin KENDİ satırlarının tersi (Bilanço: fiş günü ≤ tablo günü, bütün hesaplar; Gelir Tablosu: fiş günü dönem içinde, `incomeRuleAccount`), hesap + alt hesap başına toplanır, 0 olan düşer, yıla göre eşleme YAPILMAZ. Cümledeki fiş listesi yalnız bu fişlerdir. Net hepsi 0 ise bugünkü gibi neden yok. Kilitli yol ve fişin kendi yılındaki tablo AYNEN.
**H3.** `subNamesOf` fiş satırlarında bulunan `570.<yıl>` → '<yıl> Yılı Kârı', `580.<yıl>` → '<yıl> Yılı Zararı' adını verir (seçiciler, Yevmiye, Bilanço alt satırı oradan alır).
**N1.** Açık rapor `live:workspace.changed` `kind: "ledger"` olayında da davranır: ağır rapor 'Kayıtlar değişti…' satırını yazar, öbür rapor bugünkü yenilemesini yapar. Aynı ekrandaki KDV mahsubu ve geri alınması için `LEDGER_PATHS`e yol eklenir (türler: yalnız gerçekten etkilenen modüller; gereksiz pencere yenilemesi doğurma).
**N2.** İstek sürerken gelen değişiklik unutulmaz: yanıt ekrana yazıldıktan sonra 'Kayıtlar değişti…' satırı görünür (ilk açılış, Ön İzle, sessiz yenileme). İstek başlamadan ÖNCE olan değişiklik satır doğurmaz. Defter Türü'nü bu pencereden kaydetmenin 3 saniyelik istisnası AYNEN.
**P1.** PDF'te TOPLAM satırı hücrelerinde satır sınırı kalkar; satırın yüksekliği en uzun hücreye göredir. Veri satırlarının iki satır kuralı AYNEN.
**T1.** Birden çok TOPLAM satırı olan HER raporda alt satırlar blok hâlinde yapışır (`is-kdv` örneği), sığmayınca `is-foot-free`. KDV Özeti ve mali tabloların görünümü AYNEN; tek TOPLAM'lı rapor AYNEN.
**D1.** Hesap / cari / kalem seçicisi bölmesini aşmaz (`min-width: 0`, `max-width: 100%`); etiketi ve kutusu aynı satır düzeninde kalır.
**D2.** Büyük Defter'de Tarih, Hesap ve Yön sütunu metni kadar; uzun açıklama ve uzun cari adıyla 1366 ve 1440 px'te yatay kaydırma YOK.
**K1.** Kasa bağlantısı satırın gününü taşır; `openCash` isteğe bağlı gün aralığı alır ve 'Tarih Aralığı' = o gün ile açılır. Kasa zaten açıksa O GÜNE geçer ve öne gelir. Argümansız çağrı bugünküyle AYNI (`C/hof-devir.js`'in çağrısı, menü). `C/hof-workspace.js`'te yalnız `openCash` ve dışa verme satırı değişir (dosyaya başka paket de dokunuyor).
**K2.** Seçili hesap cari hesabı değilse (sunucunun `PARTY_ACCOUNTS` listesi ve alt hesapları; istemcide ikinci liste YAZMA — rapor tanımıyla gelir) cari kutusu çizilmez ve cari gönderilmez (ekran, PDF, Excel). Cari hesabına dönünce kutu gelir. Sunucunun 400 cümlesi doğrudan adres için durur.

## 4 DOKUNULMAZ
Tutar hesabı ve toplamlar; devir planı ve kapanış fişleri; Ana Defter kural sürümü; kilitli yolun düzeltme fişi hesabı; Mizan; öbür raporların satırları; göç dosyaları; derlenmiş paket.

## 5 KABUL HÜCRELERİ
| No | Durum | Beklenen | Yanlış kod |
|---|---|---|---|
| H1-1 | Devredilmiş dosya: 2026 kârı 5.000, Ocak 2027 kârı 1.000; Bilanço 31.01.2027 | V.F 5.000 \| 1.000 (satırlar: 590 Dönem Net Kârı 5.000 \| 0 · Gelir Tablosu Sonucu 0 \| 1.000); V.D 0 \| 5.000 (590 Önceki Yıl Kârı — Dağıtılmamış (2026)); V.F Cari = Ocak Gelir Tablosu; Aktif = Pasif | bugünkü 6.000; payı iki kez sayan 10.000 / 11.000 |
| H1-2 | 2026 zararı 3.000, Ocak kârı 1.000 | V.E −3.000 (591 Önceki Yıl Zararı (2026)), V.F 1.000 | V.F −2.000; V.D'ye yazan |
| H1-3 | 2025 kârı 700, 2026 kârı 5.000, sonra devir | V.D 5.700: 570 satırı 700 (alt 2025 Yılı Kârı) + 590 satırı 5.000 (2026) | adı yalnız kod; tek satırda 5.700 |
| H1-4 | Arşiv, 31.12.2026 ve 30.06.2026 | bugünküyle AYNI (V.F 5.000; 590 satırı) | (ii)'yi N-07'ye uygulayan |
| H1-5 | Devredilmemiş dosya: 2026 içinde Açılış Eşleştirme 519 50.000 → 500 40.000 + 590 10.000; 2026 kârı 2.300; Bilanço 31.12.2026 | V.F 12.300: 590 10.000 + Gelir Tablosu Sonucu 2.300; V.D 0 | V.D'ye taşıyan; satırları 10.000'de kalan |
| H1-6 | Aynı dosya 31.01.2027, devir yok | 590 10.000 → V.D (2026); 2026'nın 2.300'ü 'Kapanmamış' satırında (bugünkü gibi); V.F yalnız Ocak | — |
| H1-7 | H1-5'in fişi 10.01.2027'de ters kaydedilir; Bilanço 31.01.2027 | 590 net 0: V.D'de satır yok, V.F'de −10.000 yok | tersi kendi yılına yazan: V.F −10.000, V.D 10.000 |
| H1-8 | Devredilmiş dosyada 10.01.2027 tarihli Açılış Eşleştirme 590 400; Ocak kârı 1.000 | V.F 1.400 (590 400 + Gelir Tablosu Sonucu 1.000), V.D 5.000; iki 590 satırında da düğme YOK | yıl ayırmayan |
| H1-9 | H1-1'in dosyası, devir yapılmadan 31.01.2028 | V.D 590 5.000 (2026); 2027'nin sonucu 'Kapanmamış'ta; V.F yalnız Ocak 2028 | (2027) yazan |
| H1-10 | H1-1; Ocak kilitli (donmuş) / kilitsiz | aynı satırlar, aynı sayılar | donmuş yolda payı unutan |
| H1-11 | Devri Yenile ile 2026 kârı 5.000 → 4.500 | V.D 4.500, V.F 1.000 | — |
| H1-12 | 2.5.4'ün gerçek koduyla devredilmiş dosya (etiket `v2.5.4`); ikinci şirket (002) | H1-1 ile aynı | — |
| H1-13 | H1-1 ekran, PDF, Excel | üçü aynı satırlar; 590 V.D satırında düğme VAR (defter 5.000), V.F satırında YOK | — |
| H2-1 | `T/c6on` 'stok' verisi, kilit eski sürümün yoluyla kalkmış; Bilanço 31.12.2026 ve 15.01.2027 | ikisinde de 600 −400 · 600.90 +400 · 610 +100 · 610.90 −100 | 671 −500 / 681 +500 |
| H2-2 | 'kasa' verisi, aynı iki gün | ikisinde de aynı satırlar (671 / 681 fişin kendi satırlarıdır, 770 ve 770.90 düşmez) | 770 satırları düşen |
| H2-3 | Gelir Tablosu 2026 · Ocak 2027 | 2026 bugünkü (`KAHIN` tablosu) · Ocak'ta neden yok | — |
| H2-4 | İki etkin fiş (biri 2026, biri 2027); Bilanço 31.12.2026 | yalnız 2026'nın fişi ve satırları | iki fişi de sayan |
| H2-5 | Fiş ters kaydedilmiş · kilitli dosya | neden yok · bugünküyle aynı | — |
| H3 | H1-3 dosyası; iki seçici, Yevmiye'nin hesap hücresi, Bilanço alt satırı | '570.2025 2025 Yılı Kârı', '580.2025 2025 Yılı Zararı' | — |
| N1-1 | Bilanço açık; BAŞKA kullanıcı KDV mahsubu yapar | ≤ 3 sn'de 'Kayıtlar değişti…'; sayılar Ön İzle'ye kadar eski | — |
| N1-2 | Aynı ekranda mahsup yapılır / geri alınır | satır görünür | — |
| N1-3 | Yevmiye açık (hafif rapor), başka kullanıcı mahsup yapar | rapor kendiliğinden yenilenir, fiş görünür | — |
| N2-1 | Bilanço'nun İLK hesabı sürerken 1.234 TL tahsilat girilir (yanıt yavaşlatılarak zorlanır) | tablo gelir gelmez satır görünür; Ön İzle'den sonra kalkar, yeni sayı yazılır | satırsız eski sayı |
| N2-2 | Ön İzle sürerken | aynı | — |
| N2-3 | Kayıt istekten ÖNCE girilmiş | satır YOK | hep yazan |
| P1 | Stok Hareketleri, Çek / Senet Hareketleri, Portföy PDF'i | her TOPLAM etiketi ekrandakiyle AYNEN ve tam | yarım etiket |
| T1 | Aynı üç rapor 1440 × 900, 1366 × 600, 390 px | alt satırların dikdörtgenleri kesişmez; son satır okunur | — |
| D1 | 390 px: Büyük Defter, Yevmiye, Banka Hareketleri | seçicinin sağ kenarı bölmenin içinde; sayfa yatay kaymaz | — |
| D2 | 1366 ve 1440 px, 80 karakterlik açıklama ve 45 karakterlik cari adı | tablo taşmaz, Kayda Git sütunu görünür | — |
| K1-1 | 100 Kasa'nın 05.10.2026 günlü elle kaydında Kayda Git (bugün 20.12.2026) | Kasa 'Tarih Aralığı' 05.10.2026 – 05.10.2026, kayıt listede | 'Bu Ay' |
| K1-2 | Kasa açıkken (Bu Ay) raporda Kayda Git | aynı pencere o güne geçer, üstte | hiçbir şey olmaz |
| K1-3 | Menüden Kasa | 'Bu Ay' (bugünkü) | — |
| K2-1 | 120 + cari seçili → 100 seçilir | kutu yok, 100'ün hareketleri gelir; PDF / Excel bağlantısında cari yok | 400 |
| K2-2 | 100 → 320.xx / 120 | kutu gelir, boş | — |

## 6 TESTLER
Kalıcı testler: yeni `T/mali-tablo-devir-255.test.mjs` (H1, H3), `T/mali-tablo-kural-farki-255.test.mjs` (H2), `T/buyuk-defter-255.test.mjs` (K2, H3), `T/mali-tablo-cikti-255.test.mjs` (H1-13, P1), `T/e2e/senaryo-mali-tablo-255.mjs` (N1, N2, T1, D1, D2, K1, K2; Kayda Git'e gerçekten BASILIR). Eski kod = `1a52d95f9`: H1-1, -2, -3 (ad), -5, -6, -7, -8, -9, H2-1, H2-2, H2-4, H3, N1, N2-1, N2-2, P1, T1, D1, D2, K1-1, K1-2, K2-1 beklenen nedenle kırmızı; öbürleri yeşil (H1-13'ün sayısı kırmızı). Beklentisi KARARLA değişebilecekler: `c6h-bilanco-uc` (kapanış fişleriyle kapanmış 2025, tablo 2026'da `balanceSheetOf` ile), `c6h-esdegerlik`, `c6h-tek-okuma` (eski gövdeyle karşılaştıranlar: yeni girdiyi eski gövdeye vermeden yalnız yeni alanlar / satır yeri ayrılır, toplam eşitliği aynen istenir). Her değişen beklentiyi raporda nedeniyle say.

## 7 KOMŞULAR (dar liste, sen koş)
`c6h-*`, `c6on-*`, `mali-tablo-*-255`, `gl-adlari-255`, `buyuk-defter-255`, `yevmiye-hesap-suzgeci-255`, `rapor-cikti-esdegerlik-255`, `defter-243-raporlar`, `defter-243-ux24-toplam`, `banka-210-raporlar`, `devir-p3a-rapor-253`, `p4b-devirli-raporlar-253`, `raporlar-224`, `yazim-duzeni`, `lisans-servisi-izolasyonu`, `platform-tasinabilirlik`; ekran: `senaryo-mali-tablo-255`, `senaryo-bkt2-rapor-merkezi-252`, `senaryo-iz1-kasa-acilis`, `senaryo-defter-243`. Kalan komşuları `git grep` ile çıkarıp rapora yaz.

## 8 KILAVUZ
Yok (ana oturum yazar).

## 9 BİLİNEN SINIRLAR (düzeltme)
Hesap Planı Mizanı'nda 'Büyük Defter' düğmesi yok · Banka Raporları yetkisi olmayan kullanıcı Açıklama sütununda banka adını görebilir (altı eski raporda da böyle) · düzeltme fişinden sonra başlayan dönemin Gelir Tablosu'nda düzeltilmiş fark neden olarak durur (kilitli dosya) · üç haneli alt hesap kodu Excel'de sayı olur.

## 10 DOSYA ALANI
FS, `S/routes/reports-mali.mjs`, `S/routes/reports-defter.mjs`, `S/lib/gl-names.mjs`, `S/lib/report-pdf.mjs` (yalnız TOPLAM hücresi), `C/hof-report-center.js`, `C/hof-core.js` (yalnız `LEDGER_PATHS`), `C/hof-workspace.js` (yalnız `openCash` ve dışa verme satırı), `C/hof-ui.css` (yalnız rapor merkezinin kuralları), §6'daki testler.

## 11 HIZ
H1'in SQL'i tablo başına bir kez; büyük dosyada Bilanço süresi yerelde önce / sonra bir kez ölçülür (fark < 0,2 sn beklenir). N1 / N2 kendiliğinden yeni hesap başlatmaz (ağır rapor yalnız satır yazar).

## 12 SIRA
H1 → H2 → H3 → N1 + N2 → P1 → T1 + D1 + D2 → K1 + K2 → ekran senaryosu → rapor. Her adım ayrı commit; H1 + H2 + H3 bitince 'ANA YANIT HAZIR'.
